
import os
import re
import uuid
import time
import ipaddress
import socket
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from bs4 import BeautifulSoup
from ddgs import DDGS

# ==========================================
# TIME TRAVEL AI - HISTORICAL RESEARCH API
# ==========================================

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

CORS(app, resources={r"/api/*": {"origins": "*"}})

APP_NAME = "TIME TRAVEL AI"
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()
MODEL_NAME = os.environ.get("MODEL_NAME", "qwen/qwen3.8-27b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# Temporary in-memory research sessions.
# Render Free instances can restart, so this is not permanent storage.
research_library = {}
MAX_SESSIONS = 12
SESSION_TTL = 60 * 60 * 3

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/120 Safari/537.36"
    )
}

STOP_WORDS = {
    "the", "and", "for", "with", "from", "that", "this",
    "what", "when", "where", "which", "who", "why", "how",
    "was", "were", "are", "is", "the", "about", "into",
    "their", "they", "them", "then", "than", "have", "has",
    "had", "its", "his", "her", "our", "you", "your",
    "history", "historical", "event", "tell", "explain",
    "describe", "write", "give", "please", "could", "would"
}


# ==========================================
# COMMON HELPERS
# ==========================================

def clean_text(value, limit=500):
    value = str(value or "").strip()
    value = re.sub(r"\s+", " ", value)
    return value[:limit]


def error_response(message, status=400):
    return jsonify({
        "success": False,
        "error": message
    }), status


def cleanup_sessions():
    now = time.time()

    expired = [
        key for key, value in research_library.items()
        if now - value.get("created_at", now) > SESSION_TTL
    ]

    for key in expired:
        research_library.pop(key, None)

    while len(research_library) > MAX_SESSIONS:
        oldest = min(
            research_library,
            key=lambda key: research_library[key].get("created_at", 0)
        )
        research_library.pop(oldest, None)


def is_safe_public_url(url):
    try:
        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            return False

        host = parsed.hostname

        if not host or host.lower() in ("localhost",):
            return False

        if host.lower().endswith((".local", ".internal")):
            return False

        try:
            addresses = socket.getaddrinfo(
                host, None, type=socket.SOCK_STREAM
            )

            for address in addresses:
                ip = ipaddress.ip_address(address[4][0])

                if not ip.is_global:
                    return False

        except (socket.gaierror, ValueError):
            return False

        return True

    except Exception:
        return False


# ==========================================
# HEALTH CHECK
# ==========================================

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "app": APP_NAME,
        "status": "running",
        "message": "TimeTravel AI backend is online."
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "ai_configured": bool(GROQ_API_KEY),
        "model": MODEL_NAME,
        "features": [
            "DuckDuckGo historical search",
            "Webpage evidence extraction",
            "Research sessions",
            "Groq Qwen AI",
            "Follow-up questions"
        ]
    })


# ==========================================
# DUCKDUCKGO HISTORICAL SEARCH
# ==========================================

def search_history(event):
    query = (
        f'"{event}" historical records '
        "official documents eyewitness accounts "
        "archives academic research"
    )

    try:
        results = DDGS().text(
            query,
            max_results=7
        )

        return list(results or [])

    except Exception as error:
        print("DuckDuckGo search error:", str(error))
        return []


# ==========================================
# WEBPAGE CONTENT EXTRACTION
# ==========================================

def extract_page(result):
    url = clean_text(result.get("href", ""), 1500)
    search_title = clean_text(
        result.get("title", "Historical Source"), 250
    )

    if not url or not is_safe_public_url(url):
        return None

    try:
        response = requests.get(
            url,
            headers=HEADERS,
            timeout=(4, 8),
            allow_redirects=False,
            stream=True
        )

        if response.status_code != 200:
            response.close()
            return None

        content_type = response.headers.get("Content-Type", "").lower()

        if "text/html" not in content_type:
            response.close()
            return None

        content_length = response.headers.get("Content-Length")

        if content_length and int(content_length) > 3_000_000:
            response.close()
            return None

        raw = response.raw.read(1_500_000, decode_content=True)
        response.close()

        soup = BeautifulSoup(raw, "html.parser")

        for tag in soup([
            "script", "style", "nav", "footer",
            "header", "aside", "form", "noscript",
            "svg", "iframe"
        ]):
            tag.decompose()

        title = (
            soup.title.get_text(" ", strip=True)
            if soup.title else search_title
        )

        for selector in [
            "article", "main", '[role="main"]'
        ]:
            element = soup.select_one(selector)
            if element:
                main_text = element.get_text(" ", strip=True)
                if len(main_text) > 500:
                    break
        else:
            main_text = soup.get_text(" ", strip=True)

        content = re.sub(r"\s+", " ", main_text).strip()

        if len(content) < 250:
            return None

        return {
            "title": clean_text(title, 250),
            "url": url,
            "text": content[:10000]
        }

    except Exception as error:
        print("Page extraction error:", url, str(error))
        return None


# ==========================================
# SPLIT TEXT INTO EVIDENCE PASSAGES
# ==========================================

def split_text(text, size=850, overlap=120):
    words = text.split()
    chunks = []

    step = max(1, size - overlap)

    for start in range(0, len(words), step):
        chunk = " ".join(words[start:start + size])

        if len(chunk) > 120:
            chunks.append(chunk)

        if start + size >= len(words):
            break

    return chunks


# ==========================================
# EVIDENCE RETRIEVAL
# ==========================================

def retrieve_evidence(question, documents, limit=7):
    question_words = {
        word for word in re.findall(
            r"[a-zA-Z0-9]+", question.lower()
        )
        if len(word) > 2 and word not in STOP_WORDS
    }

    scored = []

    for document in documents:
        text = document["text"].lower()

        document_words = set(
            re.findall(r"[a-zA-Z0-9]+", text)
        )

        score = len(question_words & document_words)

        if score:
            scored.append((score, document))

    scored.sort(key=lambda item: item[0], reverse=True)

    return [item[1] for item in scored[:limit]]


# ==========================================
# RESEARCH HISTORICAL EVENT
# ==========================================

@app.route("/api/research", methods=["POST"])
def research():
    data = request.get_json(silent=True) or {}
    event = clean_text(data.get("event", ""), 250)

    if not event:
        return error_response("Please enter a historical event.")

    if len(event) < 3:
        return error_response("Please enter a more specific event.")

    results = search_history(event)

    if not results:
        return error_response(
            "DuckDuckGo could not find results. Please try again.",
            503
        )

    # Extract multiple pages concurrently to reduce waiting time.
    extracted = []
    seen_urls = set()

    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = [
            executor.submit(extract_page, result)
            for result in results[:7]
        ]

        for future in as_completed(futures, timeout=18):
            try:
                page = future.result()

                if page and page["url"] not in seen_urls:
                    seen_urls.add(page["url"])
                    extracted.append(page)

            except Exception as error:
                print("Extraction task error:", str(error))

    if not extracted:
        return error_response(
            "Search results were found, but their webpages "
            "could not be accessed. Try another historical event.",
            422
        )

    documents = []

    for page in extracted:
        for chunk in split_text(page["text"]):
            documents.append({
                "title": page["title"],
                "url": page["url"],
                "text": chunk
            })

    research_id = str(uuid.uuid4())

    research_library[research_id] = {
        "research_id": research_id,
        "event": event,
        "documents": documents,
        "sources": [
            {
                "title": page["title"],
                "url": page["url"]
            }
            for page in extracted
        ],
        "created_at": time.time()
    }

    cleanup_sessions()

    return jsonify({
        "success": True,
        "research_id": research_id,
        "event": event,
        "sources": research_library[research_id]["sources"],
        "source_count": len(extracted),
        "evidence_count": len(documents),
        "message": "Historical research completed successfully."
    })


# ==========================================
# GROQ QWEN AI
# ==========================================

def ask_qwen(prompt):
    if not GROQ_API_KEY:
        raise Exception(
            "GROQ_API_KEY is missing. Check Render Environment Variables."
        )

    response = requests.post(
        GROQ_URL,
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        },
        json={
            "model": MODEL_NAME,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are Zayra, the historical investigator "
                        "of TimeTravel AI. You are an engaging, careful "
                        "and responsible history storyteller. "
                        "Use the supplied evidence as your factual basis. "
                        "Never invent historical facts, quotations, "
                        "dates, statistics or sources. Clearly distinguish "
                        "documented facts, interpretations and uncertainty. "
                        "If the sources disagree, explain the disagreement. "
                        "If evidence is insufficient, say so honestly."
                    )
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "temperature": 0.35,
            "max_tokens": 3000
        },
        timeout=(10, 100)
    )

    if response.status_code != 200:
        try:
            details = response.json().get("error", {}).get(
                "message", response.text
            )
        except Exception:
            details = response.text

        raise Exception(
            f"Groq error ({response.status_code}): "
            f"{str(details)[:400]}"
        )

    result = response.json()

    choices = result.get("choices", [])

    if not choices:
        raise Exception("The AI provider returned no answer.")

    answer = choices[0].get("message", {}).get("content", "")

    if not answer:
        raise Exception("The AI returned an empty answer.")

    return answer.strip()


# ==========================================
# ASK HISTORICAL QUESTION
# ==========================================

@app.route("/api/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}

    event = clean_text(data.get("event", ""), 250)
    question = clean_text(data.get("question", ""), 2500)
    research_id = clean_text(data.get("research_id", ""), 100)
    language = clean_text(data.get("language", "English"), 30)

    if not event or not question:
        return error_response(
            "Event and question are required."
        )

    if language not in ["English", "Hindi"]:
        language = "English"

    cleanup_sessions()

    # Prefer unique session ID. Event fallback supports the
    # previous frontend while it is being updated.
    research_data = research_library.get(research_id) if research_id else None

    if not research_data:
        matching = [
            item for item in research_library.values()
            if item["event"].lower() == event.lower()
        ]

        if matching:
            research_data = max(
                matching,
                key=lambda item: item["created_at"]
            )

    if not research_data:
        return error_response(
            "Research session not found. Please investigate the event first.",
            404
        )

    evidence = retrieve_evidence(
        question,
        research_data["documents"]
    )

    if not evidence:
        evidence = research_data["documents"][:5]

    context_parts = []

    for index, item in enumerate(evidence, start=1):
        context_parts.append(
            f"""
EVIDENCE {index}
SOURCE TITLE: {item['title']}
SOURCE URL: {item['url']}
PASSAGE: {item['text']}
"""
        )

    context = "\n".join(context_parts)

    language_instruction = (
        "Write in natural, easy-to-understand English."
        if language == "English"
        else "आसान, स्वाभाविक और स्पष्ट हिंदी में जवाब दें। "
             "उत्तर में अंग्रेज़ी का अनावश्यक प्रयोग न करें।"
    )

    prompt = f"""
HISTORICAL EVENT: {research_data['event']}

USER QUESTION:
{question}

RESPONSE LANGUAGE:
{language_instruction}

RETRIEVED HISTORICAL EVIDENCE:
{context}

AVAILABLE SOURCES:
{research_data['sources']}

YOUR TASK:

1. Begin with an engaging introduction.
2. Explain the historical background.
3. Describe the event in chronological order when relevant.
4. Identify important people, places and circumstances.
5. Explain the evidence found in the retrieved passages.
6. Compare accounts only when the supplied evidence supports comparison.
7. Identify disputed claims and missing information honestly.
8. Never invent eyewitness statements, dates, statistics or quotations.
9. Do not claim that a fact is independently verified merely because
   one webpage mentions it.
10. Mention source titles and use the supplied source URLs.
11. Make the explanation engaging but historically responsible.

USE THESE HEADINGS:

## Entering the Past
## The Historical Story
## Evidence Investigation
## Different Historical Accounts
## What We Still Don't Know
## Final Historical Verdict

Write a detailed, clear and interesting investigation.
"""

    try:
        answer = ask_qwen(prompt)

        return jsonify({
            "success": True,
            "research_id": research_data["research_id"],
            "event": research_data["event"],
            "answer": answer,
            "sources": research_data["sources"],
            "evidence_used": len(evidence),
            "language": language
        })

    except requests.Timeout:
        return error_response(
            "The AI request timed out. Please try again.",
            504
        )

    except Exception as error:
        print("AI error:", str(error))
        return error_response(
            "AI could not complete the answer: " + str(error),
            502
        )


# ==========================================
# START SERVER
# ==========================================

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
