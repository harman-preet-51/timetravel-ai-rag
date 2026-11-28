
import os
import re
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from bs4 import BeautifulSoup
from ddgs import DDGS

# ==========================================
# TIME TRAVEL AI - CLOUD BACKEND
# ==========================================

app = Flask(__name__)
CORS(app)

APP_NAME = "TIME TRAVEL AI"
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
MODEL_NAME = os.environ.get("MODEL_NAME", "qwen/qwen3.8-27b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# Temporary research memory
research_library = {}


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
        "model": MODEL_NAME
    })


# ==========================================
# DUCKDUCKGO HISTORICAL SEARCH
# ==========================================

def search_history(event):
    query = (
        f"{event} historical records official reports "
        "eyewitness accounts academic research"
    )

    try:
        results = DDGS().text(
            query,
            max_results=8
        )

        return list(results)

    except Exception as error:
        print("DuckDuckGo error:", error)
        return []


# ==========================================
# EXTRACT WEBPAGE CONTENT
# ==========================================

def extract_page(url):
    try:
        response = requests.get(
            url,
            headers={"User-Agent": "Mozilla/5.0"},
            timeout=12
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        for tag in soup([
            "script", "style", "nav",
            "footer", "header", "aside"
        ]):
            tag.decompose()

        title = (
            soup.title.get_text(strip=True)
            if soup.title else url
        )

        content = soup.get_text(
            separator=" ",
            strip=True
        )

        content = re.sub(r"\s+", " ", content)

        return title, content[:12000]

    except Exception as error:
        print("Extraction error:", error)
        return None, None


# ==========================================
# SPLIT CONTENT INTO EVIDENCE PASSAGES
# ==========================================

def split_text(text, size=1000, overlap=150):
    words = text.split()
    chunks = []

    start = 0

    while start < len(words):
        end = start + size
        chunk = " ".join(words[start:end])

        if len(chunk) > 100:
            chunks.append(chunk)

        start += size - overlap

    return chunks


# ==========================================
# SIMPLE EVIDENCE RETRIEVAL
# ==========================================

def retrieve_evidence(question, documents, limit=6):
    question_words = set(
        re.findall(r"\w+", question.lower())
    )

    scored = []

    for document in documents:
        text = document["text"]

        document_words = set(
            re.findall(r"\w+", text.lower())
        )

        score = len(question_words & document_words)

        if score > 0:
            scored.append((score, document))

    scored.sort(
        key=lambda item: item[0],
        reverse=True
    )

    return [
        item[1] for item in scored[:limit]
    ]


# ==========================================
# RESEARCH HISTORICAL EVENT
# ==========================================

@app.route("/api/research", methods=["POST"])
def research():

    data = request.get_json(silent=True) or {}
    event = str(data.get("event", "")).strip()

    if not event:
        return jsonify({
            "error": "Please enter a historical event."
        }), 400

    results = search_history(event)

    if not results:
        return jsonify({
            "error": "No search results found. Try another event."
        }), 404

    documents = []
    sources = []
    seen_urls = set()

    for result in results:

        url = result.get("href", "")
        search_title = result.get(
            "title", "Historical Source"
        )

        if not url or url in seen_urls:
            continue

        seen_urls.add(url)

        title, content = extract_page(url)

        if not content or len(content) < 250:
            continue

        final_title = title or search_title

        sources.append({
            "title": final_title,
            "url": url
        })

        for chunk in split_text(content):
            documents.append({
                "title": final_title,
                "url": url,
                "text": chunk
            })

    if not documents:
        return jsonify({
            "error": "Websites could not be extracted. Some websites block automatic access."
        }), 422

    research_library[event.lower()] = {
        "event": event,
        "documents": documents,
        "sources": sources
    }

    return jsonify({
        "success": True,
        "event": event,
        "sources": sources,
        "source_count": len(sources),
        "evidence_count": len(documents),
        "message": "Historical research completed successfully."
    })


# ==========================================
# QWEN CLOUD AI
# ==========================================

def ask_qwen(prompt):

    if not GROQ_API_KEY:
        raise Exception(
            "GROQ_API_KEY is missing. Add it in Render Environment Variables."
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
                        "You are TimeTravel AI, an engaging "
                        "historical storyteller and evidence investigator. "
                        "Use only the supplied evidence. Never invent "
                        "historical facts, quotations, dates or sources."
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
        timeout=100
    )

    if response.status_code != 200:
        raise Exception(
            f"AI provider error ({response.status_code}): "
            f"{response.text[:500]}"
        )

    result = response.json()

    return result["choices"][0]["message"]["content"]


# ==========================================
# ASK HISTORICAL QUESTION
# ==========================================

@app.route("/api/ask", methods=["POST"])
def ask():

    data = request.get_json(silent=True) or {}

    event = str(data.get("event", "")).strip()
    question = str(data.get("question", "")).strip()
    language = str(data.get("language", "English")).strip()

    if not event or not question:
        return jsonify({
            "error": "Event and question are required."
        }), 400

    if language not in ["English", "Hindi"]:
        language = "English"

    research_data = research_library.get(event.lower())

    if not research_data:
        return jsonify({
            "error": "Please research this historical event first."
        }), 400

    evidence = retrieve_evidence(
        question,
        research_data["documents"]
    )

    if not evidence:
        evidence = research_data["documents"][:5]

    context = ""

    for index, item in enumerate(evidence, start=1):
        context += f"""
EVIDENCE {index}
SOURCE: {item['title']}
URL: {item['url']}
PASSAGE: {item['text']}
-------------------------
"""

    language_instruction = (
        "Write in natural, easy-to-understand English."
        if language == "English"
        else "आसान, स्वाभाविक और स्पष्ट हिंदी में जवाब दें।"
    )

    prompt = f"""
Historical Event: {event}

User Question: {question}

Response Language: {language_instruction}

Retrieved Historical Evidence:
{context}

Your task:

1. Begin with an engaging historical introduction.
2. Explain the background of the event.
3. Describe events in chronological order.
4. Highlight important historical evidence.
5. Compare different source accounts.
6. Explain disagreements between sources.
7. Separate verified facts from disputed claims.
8. Never invent quotations, dates or statistics.
9. Admit when the available evidence is insufficient.
10. Mention source titles and their URLs.

Use these headings:

## Entering the Past
## The Historical Story
## Evidence Investigation
## Different Historical Accounts
## What We Still Don't Know
## Final Historical Verdict

Make the answer detailed, interesting and easy to understand.
"""

    try:
        answer = ask_qwen(prompt)

        return jsonify({
            "success": True,
            "event": event,
            "answer": answer,
            "sources": research_data["sources"],
            "evidence_used": len(evidence),
            "language": language
        })

    except Exception as error:
        print("AI error:", error)

        return jsonify({
            "error": str(error)
        }), 500


# ==========================================
# START SERVER
# ==========================================

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))

    app.run(
        host="0.0.0.0",
        port=port
    )
