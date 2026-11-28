
import os
import re
import uuid
import time
import socket
import ipaddress
import requests

from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed

from flask import Flask, request, jsonify
from flask_cors import CORS
from bs4 import BeautifulSoup
from ddgs import DDGS

app = Flask(__name__)
CORS(app)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
MODEL_NAME = os.environ.get("MODEL_NAME", "qwen/qwen3.8-27b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

research_library = {}
SESSION_LIMIT = 15
SESSION_LIFETIME = 3 * 60 * 60

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; TimeTravelAI/1.0)"
}


def clean_text(value, limit=10000):
    value = str(value or "")
    value = re.sub(r"\s+", " ", value)
    return value.strip()[:limit]


def cleanup_sessions():
    now = time.time()

    expired = [
        key for key, value in research_library.items()
        if now - value["created_at"] > SESSION_LIFETIME
    ]

    for key in expired:
        research_library.pop(key, None)

    while len(research_library) > SESSION_LIMIT:
        oldest = min(
            research_library,
            key=lambda key: research_library[key]["created_at"]
        )
        research_library.pop(oldest, None)


def safe_public_url(url):
    try:
        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            return False

        hostname = parsed.hostname

        if not hostname or hostname.lower() == "localhost":
            return False

        if hostname.endswith((".local", ".internal")):
            return False

        addresses = socket.getaddrinfo(
            hostname, None, type=socket.SOCK_STREAM
        )

        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])
            if not ip.is_global:
                return False

        return True

    except Exception:
        return False


# ---------------- HISTORICAL SEARCH ----------------

def search_history(event):
    queries = [
        f"{event} history timeline facts",
        f"{event} historical records evidence",
        f"{event} reliable historical sources"
    ]

    results = []
    seen = set()

    try:
        with DDGS() as ddgs:
            for query in queries:
                try:
                    found = ddgs.text(query, max_results=4)

                    for item in found:
                        url = item.get("href") or item.get("url")

                        if not url or url in seen:
                            continue

                        seen.add(url)

                        results.append({
                            "title": clean_text(item.get("title"), 250),
                            "url": url,
                            "snippet": clean_text(item.get("body"), 700)
                        })

                        if len(results) >= 7:
                            return results

                except Exception as error:
                    print("Search error:", str(error))

    except Exception as error:
        print("DuckDuckGo error:", str(error))

    return results


# ---------------- PAGE EXTRACTION ----------------

def extract_page(source):
    url = source.get("url", "")

    if not safe_public_url(url):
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

        content = b""

        for chunk in response.iter_content(8192):
            content += chunk
            if len(content) > 1_000_000:
                break

        response.close()

        soup = BeautifulSoup(content, "html.parser")

        for tag in soup([
            "script", "style", "nav", "footer",
            "header", "aside", "form", "noscript"
        ]):
            tag.decompose()

        article = soup.find("article") or soup.find("main") or soup.body or soup
        text = clean_text(article.get_text(" ", strip=True), 5000)

        if len(text) < 200:
            text = source.get("snippet", "")

        return {
            "title": source.get("title", "Historical source"),
            "url": url,
            "snippet": source.get("snippet", ""),
            "content": text
        }

    except Exception as error:
        print("Extraction error:", str(error))
        return None


# ---------------- EVIDENCE RETRIEVAL ----------------

def split_text(text, chunk_size=900, overlap=100):
    words = text.split()
    chunks = []
    start = 0

    while start < len(words):
        part = " ".join(words[start:start + chunk_size])

        if len(part) > 80:
            chunks.append(part)

        start += chunk_size - overlap

    return chunks


def retrieve_evidence(chunks, question, max_chars=3500):
    question_words = set(
        re.findall(r"[a-zA-Z0-9]{3,}", question.lower())
    )

    scored = []

    for chunk in chunks:
        chunk_words = set(
            re.findall(r"[a-zA-Z0-9]{3,}", chunk.lower())
        )
        score = len(question_words.intersection(chunk_words))
        scored.append((score, chunk))

    scored.sort(key=lambda item: item[0], reverse=True)

    selected = []
    total = 0

    for score, chunk in scored:
        if total >= max_chars:
            break

        remaining = max_chars - total
        part = chunk[:remaining]

        if part:
            selected.append(part)
            total += len(part)

    return selected


def build_evidence_text(evidence):
    return "\n\n".join(
        f"Evidence {i + 1}: {item}"
        for i, item in enumerate(evidence)
    )


# ---------------- GROQ AI ----------------

def call_groq(event, question, language, evidence_text, mode):
    if not GROQ_API_KEY:
        raise Exception("GROQ_API_KEY is missing in Render environment variables.")

    system_prompt = """
You are Zayra, an intelligent, friendly historical investigation assistant.

Be accurate, engaging, clear and evidence-based.
Never invent historical facts, quotations, statistics or sources.
Clearly distinguish confirmed facts from disputed claims.
If evidence is insufficient, say so honestly.
Use the language requested by the user.
"""

    if mode == "followup":
        instruction = """
This is a FOLLOW-UP QUESTION about an existing investigation.

Answer ONLY the exact question asked.
Do not restart the investigation.
Do not rewrite the historical story.
Do not repeat all previous sections.
Give a focused answer, normally 2 to 5 paragraphs.
If the user asks a simple question, answer simply.
"""
        max_tokens = 650

    else:
        instruction = """
This is the MAIN HISTORICAL INVESTIGATION.

Create a detailed, engaging investigation with these sections:

1. Entering the Past
2. The Historical Story
3. Evidence Investigation
4. Different Historical Accounts
5. What We Still Don't Know
6. Final Historical Verdict
7. One Surprising Historical Detail

Explain events in chronological order.
"""
        max_tokens = 1300

    user_prompt = f"""
EVENT: {event}

USER QUESTION / TASK:
{question}

LANGUAGE: {language}

INSTRUCTIONS:
{instruction}

AVAILABLE HISTORICAL EVIDENCE:
{evidence_text}

Use evidence carefully. If evidence does not support a claim,
do not present that claim as a confirmed fact.
Respond entirely in {language}.
"""

    payload = {
        "model": MODEL_NAME,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": 0.4,
        "max_tokens": max_tokens
    }

    response = requests.post(
        GROQ_URL,
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        },
        json=payload,
        timeout=90
    )

    if response.status_code == 413:
        raise ValueError("INPUT_TOO_LARGE")

    if response.status_code != 200:
        try:
            message = response.json().get("error", {}).get(
                "message", response.text[:400]
            )
        except Exception:
            message = response.text[:400]

        raise Exception(f"Groq error ({response.status_code}): {message}")

    answer = (
        response.json()
        .get("choices", [{}])[0]
        .get("message", {})
        .get("content", "")
    )

    if not answer:
        raise Exception("AI returned an empty answer.")

    return answer


def generate_answer(event, question, language, chunks, mode):
    # Small context first to stay below Groq's input-token limit.
    for limit in (3000, 1800, 1000):
        evidence = retrieve_evidence(
            chunks,
            question,
            max_chars=limit
        )

        evidence_text = build_evidence_text(evidence)

        try:
            answer = call_groq(
                event,
                question,
                language,
                evidence_text,
                mode
            )
            return answer, len(evidence)

        except ValueError as error:
            if str(error) != "INPUT_TOO_LARGE":
                raise

            print("Groq input too large. Retrying with smaller evidence:", limit)

    raise Exception(
        "The AI request exceeded the model input limit. Please try a shorter question."
    )


# ---------------- API ROUTES ----------------

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "name": "TimeTravel AI",
        "status": "running",
        "message": "Historical Evidence Explorer API is online."
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "ai_configured": bool(GROQ_API_KEY),
        "model": MODEL_NAME,
        "service": "TimeTravel AI"
    })


@app.route("/api/research", methods=["POST"])
def research():
    try:
        data = request.get_json(silent=True) or {}
        event = clean_text(data.get("event"), 250)

        if not event:
            return jsonify({
                "success": False,
                "error": "Please enter a historical event."
            }), 400

        print("Research started:", event)

        sources = search_history(event)

        if not sources:
            return jsonify({
                "success": False,
                "error": "No historical sources found. Try another event."
            }), 404

        extracted = []

        with ThreadPoolExecutor(max_workers=4) as executor:
            futures = [
                executor.submit(extract_page, source)
                for source in sources
            ]

            for future in as_completed(futures):
                try:
                    result = future.result()
                    if result and result.get("content"):
                        extracted.append(result)
                except Exception as error:
                    print("Extraction task error:", str(error))

        # Keep search snippets when a page cannot be extracted.
        existing_urls = {item["url"] for item in extracted}

        for source in sources:
            if source["url"] not in existing_urls:
                extracted.append({
                    "title": source["title"],
                    "url": source["url"],
                    "snippet": source["snippet"],
                    "content": source["snippet"]
                })

        chunks = []

        for source in extracted:
            chunks.extend(split_text(source.get("content", "")))

        if not chunks:
            return jsonify({
                "success": False,
                "error": "Sources were found, but no usable evidence could be collected."
            }), 502

        research_id = str(uuid.uuid4())

        cleanup_sessions()

        research_library[research_id] = {
            "event": event,
            "sources": [
                {
                    "title": item["title"],
                    "url": item["url"],
                    "snippet": item["snippet"]
                }
                for item in extracted
            ],
            "chunks": chunks,
            "created_at": time.time()
        }

        print("Research completed:", research_id)

        return jsonify({
            "success": True,
            "research_id": research_id,
            "event": event,
            "sources": research_library[research_id]["sources"],
            "source_count": len(extracted),
            "evidence_count": len(chunks),
            "message": "Historical research completed."
        })

    except Exception as error:
        print("Research error:", str(error))
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


@app.route("/api/ask", methods=["POST"])
def ask():
    try:
        data = request.get_json(silent=True) or {}

        event = clean_text(data.get("event"), 250)
        question = clean_text(data.get("question"), 3000)
        language = clean_text(data.get("language", "English"), 20)
        research_id = clean_text(data.get("research_id"), 100)
        mode = clean_text(data.get("mode", "investigation"), 20)

        if not question:
            return jsonify({
                "success": False,
                "error": "Please enter a question."
            }), 400

        if language.lower() not in ("english", "hindi"):
            language = "English"

        if mode not in ("investigation", "followup"):
            mode = "investigation"

        cleanup_sessions()

        session = research_library.get(research_id) if research_id else None

        if not session and event:
            matching = [
                item for item in research_library.values()
                if item["event"].lower() == event.lower()
            ]

            if matching:
                session = max(
                    matching,
                    key=lambda item: item["created_at"]
                )

        if not session:
            return jsonify({
                "success": False,
                "error": "Research session expired. Please investigate this event again."
            }), 404

        event = session["event"]

        answer, evidence_used = generate_answer(
            event,
            question,
            language,
            session["chunks"],
            mode
        )

        return jsonify({
            "success": True,
            "event": event,
            "research_id": research_id,
            "answer": answer,
            "sources": session["sources"],
            "evidence_used": evidence_used,
            "language": language,
            "mode": mode
        })

    except Exception as error:
        print("Ask error:", str(error))
        return jsonify({
            "success": False,
            "error": f"AI could not complete the answer: {str(error)}"
        }), 500


@app.errorhandler(413)
def request_too_large(error):
    return jsonify({
        "success": False,
        "error": "Request is too large. Please shorten your question."
    }), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "error": "API route not found."
    }), 404


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    app.run(host="0.0.0.0", port=port, debug=False)
