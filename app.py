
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
    "User-Agent": "Mozilla/5.0 (compatible; TimeTravelAI/2.0)"
}

ALLOWED_LANGUAGES = ("english", "hindi")


# ---------------- BASIC HELPERS ----------------

def clean_text(value, limit=10000):
    value = str(value or "")
    value = re.sub(r"\s+", " ", value)
    return value.strip()[:limit]


def get_language(value):
    value = clean_text(value, 20).lower()
    return "Hindi" if value == "hindi" else "English"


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


def api_error(message, status=400):
    return jsonify({
        "success": False,
        "error": message
    }), status


# ---------------- URL SAFETY ----------------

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
                            "title": clean_text(
                                item.get("title"), 250
                            ),
                            "url": url,
                            "snippet": clean_text(
                                item.get("body"), 700
                            )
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

    response = None

    try:
        response = requests.get(
            url,
            headers=HEADERS,
            timeout=(4, 8),
            allow_redirects=False,
            stream=True
        )

        if response.status_code != 200:
            return None

        content_type = response.headers.get(
            "Content-Type", ""
        ).lower()

        if "text/html" not in content_type:
            return None

        content = b""

        for chunk in response.iter_content(8192):
            content += chunk

            if len(content) > 1_000_000:
                break

        soup = BeautifulSoup(content, "html.parser")

        for tag in soup([
            "script", "style", "nav", "footer",
            "header", "aside", "form", "noscript"
        ]):
            tag.decompose()

        article = (
            soup.find("article")
            or soup.find("main")
            or soup.body
            or soup
        )

        text = clean_text(
            article.get_text(" ", strip=True), 5000
        )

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

    finally:
        if response is not None:
            response.close()


# ---------------- EVIDENCE RETRIEVAL ----------------

STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from",
    "what", "when", "where", "which", "who", "how",
    "was", "were", "are", "is", "did", "does", "about",
    "tell", "explain", "give", "please", "into", "their",
    "have", "has", "had", "you", "your", "can", "could",
    "would", "should", "why", "after", "before", "there",
    "then", "them", "its", "his", "her", "our", "but"
}


def split_text(text, chunk_size=160, overlap=25):
    words = text.split()
    chunks = []
    start = 0

    while start < len(words):
        part = " ".join(words[start:start + chunk_size])

        if len(part) > 80:
            chunks.append(part)

        start += chunk_size - overlap

    return chunks


def retrieve_evidence(chunks, question, max_chars=3000):
    question_words = {
        word for word in re.findall(
            r"[a-zA-Z0-9]{3,}", question.lower()
        )
        if word not in STOP_WORDS
    }

    scored = []

    for chunk in chunks:
        chunk_words = set(
            re.findall(r"[a-zA-Z0-9]{3,}", chunk.lower())
        )

        score = len(question_words.intersection(chunk_words))

        if score > 0:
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
    if not evidence:
        return "No directly matching evidence was found."

    return "\n\n".join(
        f"Evidence {i + 1}: {item}"
        for i, item in enumerate(evidence)
    )


# ---------------- GROQ AI ENGINE ----------------

def call_groq(system_prompt, user_prompt, max_tokens=1000):
    if not GROQ_API_KEY:
        raise Exception(
            "GROQ_API_KEY is missing. Add it in Render Environment Variables."
        )

    payload = {
        "model": MODEL_NAME,
        "messages": [
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": user_prompt
            }
        ],
        "temperature": 0.35,
        "max_tokens": max_tokens
    }

    try:
        response = requests.post(
            GROQ_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json=payload,
            timeout=90
        )

    except requests.Timeout:
        raise Exception(
            "AI response timed out. Please try again."
        )

    except requests.RequestException as error:
        raise Exception(
            f"Could not connect to AI service: {str(error)}"
        )

    if response.status_code == 413:
        raise ValueError("INPUT_TOO_LARGE")

    if response.status_code == 429:
        raise Exception(
            "AI service is receiving too many requests. Please wait a little and try again."
        )

    if response.status_code >= 500:
        raise Exception(
            "AI service is temporarily unavailable. Please try again."
        )

    if response.status_code != 200:
        try:
            error_data = response.json()
            message = error_data.get(
                "error", {}
            ).get("message", response.text[:300])
        except Exception:
            message = response.text[:300]

        raise Exception(
            f"Groq error ({response.status_code}): {message}"
        )

    try:
        data = response.json()

        answer = (
            data.get("choices", [{}])[0]
            .get("message", {})
            .get("content", "")
        )

    except Exception:
        raise Exception("AI returned an invalid response.")

    if not answer or not answer.strip():
        raise Exception("AI returned an empty answer.")

    return answer.strip()


# ---------------- HISTORICAL INVESTIGATION ----------------

def generate_history_answer(
    event, question, language, chunks, mode
):
    if mode == "followup":
        system_prompt = f"""
You are Zayra, a helpful historical research assistant.

The user is continuing an existing historical investigation.

IMPORTANT RULES:
- Answer ONLY the exact question asked.
- Never restart the investigation.
- Never rewrite the entire historical story.
- Never automatically use investigation headings.
- Do not add unrelated information.
- Give a direct answer first.
- Normally answer in 2 to 5 short paragraphs.
- If the question is simple, keep the answer short.
- If evidence is uncertain, clearly say so.
- Never invent facts, dates, quotes or sources.
- Use {language} only.
"""

        max_tokens = 650

    else:
        system_prompt = f"""
You are Zayra, an intelligent historical investigation assistant.

Your task is to investigate historical events using evidence.

IMPORTANT:
- Be accurate, engaging and easy to understand.
- Explain events in chronological order.
- Separate confirmed facts from disputed claims.
- Never invent historical facts, quotations, statistics or sources.
- If evidence is insufficient, say so honestly.
- Do not present speculation as fact.
- Use {language} only.

For a main investigation, use these sections:

1. Entering the Past
2. The Historical Story
3. Evidence Investigation
4. Different Historical Accounts
5. What We Still Don't Know
6. Final Historical Verdict
7. One Surprising Historical Detail
"""

        max_tokens = 1500

    for limit in (3000, 1800, 900):
        evidence = retrieve_evidence(
            chunks, question, max_chars=limit
        )

        user_prompt = f"""
HISTORICAL EVENT: {event}

USER QUESTION:
{question}

AVAILABLE EVIDENCE:
{build_evidence_text(evidence)}

Answer in {language}.

Remember: evidence may be incomplete. Do not invent details.
"""

        try:
            answer = call_groq(
                system_prompt,
                user_prompt,
                max_tokens
            )

            return answer, len(evidence)

        except ValueError as error:
            if str(error) != "INPUT_TOO_LARGE":
                raise

            print("Reducing evidence context:", limit)

    raise Exception(
        "The request is too large. Please try a shorter question."
    )


# ---------------- STUDENT LEARNING AI ----------------

TUTOR_MODES = {
    "study": """
Act as an excellent personal study tutor.
Explain the topic step by step, using simple language.
Include definitions, examples and important points.
Do not create a fictional story unless specifically requested.
""",

    "notes": """
Create well-organized study notes.
Use clear headings, definitions, key points and examples.
Finish with a short revision summary.
Keep the notes relevant to the requested topic.
""",

    "quiz": """
Act as a quiz creator and examiner.
Create multiple-choice questions with four options.
Include the correct answer and a short explanation.
Do not reveal answers before the questions.
If the user requests a specific number, follow it.
""",

    "science": """
Act as a science teacher.
Explain scientific concepts accurately and step by step.
Include real-world examples and simple explanations.
For formulas, explain every symbol and unit.
Never invent experimental results.
""",

    "project": """
Act as an academic project guide.
Help create a useful, original and understandable project.
Use sections such as title, introduction, objectives,
methodology, explanation, applications and conclusion
when they are relevant to the user's request.
Do not fabricate research results or references.
""",

    "language": """
Act as a friendly English language tutor.
Help with vocabulary, grammar, sentence correction,
writing, reading and communication.
Explain corrections clearly with examples.
Use Hindi explanations only when requested.
""",

    "career": """
Act as a practical career and skills guide.
Give realistic beginner-friendly roadmaps.
Mention skills, learning order, projects and next steps.
Do not guarantee jobs, salaries or placements.
""",

    "general": """
Act as a helpful, accurate AI assistant.
Answer the user's actual question directly.
Use examples when useful.
Do not turn ordinary questions into fictional stories.
"""
}


def generate_tutor_answer(
    question, mode, language, topic, level, detail
):
    mode = mode.lower().strip()

    if mode not in TUTOR_MODES:
        mode = "general"

    language = get_language(language)

    system_prompt = f"""
You are Zayra, a smart and friendly AI learning assistant
inside TimeTravel AI.

YOUR ROLE:
{TUTOR_MODES[mode]}

STRICT RESPONSE RULES:
- Answer the user's actual request.
- Never write a fictional story unless explicitly requested.
- Do not turn a normal question into a story.
- Do not repeat the same introduction unnecessarily.
- Do not add unrelated sections.
- Use accurate and understandable explanations.
- If you do not know something, say so.
- Follow the requested language.
- Use {language} only.
- Do not use Punjabi.
"""

    user_prompt = f"""
SUBJECT OR TOPIC: {topic or "Not specified"}

LEARNING LEVEL: {level or "Beginner"}

REQUESTED DETAIL: {detail or "Medium"}

TASK:
{question}

Please respond in {language}.
"""

    max_tokens = 1400

    if detail.lower() == "short":
        max_tokens = 500
    elif detail.lower() == "detailed":
        max_tokens = 2200

    return call_groq(
        system_prompt,
        user_prompt,
        max_tokens
    )


# ---------------- API: HOME & HEALTH ----------------

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "name": "TimeTravel AI",
        "status": "running",
        "message": "TimeTravel AI backend is online."
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "ai_configured": bool(GROQ_API_KEY),
        "model": MODEL_NAME,
        "service": "TimeTravel AI"
    })


# ---------------- API: HISTORICAL RESEARCH ----------------

@app.route("/api/research", methods=["POST"])
def research():
    try:
        data = request.get_json(silent=True) or {}
        event = clean_text(data.get("event"), 250)

        if not event:
            return api_error(
                "Please enter a historical event."
            )

        print("Research started:", event)

        sources = search_history(event)

        if not sources:
            return api_error(
                "No historical sources found. Try another event.",
                404
            )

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

        existing_urls = {
            item["url"] for item in extracted
        }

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
            chunks.extend(
                split_text(source.get("content", ""))
            )

        if not chunks:
            return api_error(
                "No usable historical evidence could be collected.",
                502
            )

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

        return api_error(
            "Research could not be completed. Please try again.",
            500
        )


# ---------------- API: ASK ZAYRA ----------------

@app.route("/api/ask", methods=["POST"])
def ask():
    try:
        data = request.get_json(silent=True) or {}

        event = clean_text(data.get("event"), 250)
        question = clean_text(data.get("question"), 3000)
        language = get_language(data.get("language", "English"))
        research_id = clean_text(data.get("research_id"), 100)
        mode = clean_text(
            data.get("mode", "investigation"), 20
        ).lower()

        if not question:
            return api_error("Please enter a question.")

        if mode not in ("investigation", "followup"):
            mode = "investigation"

        cleanup_sessions()

        session = (
            research_library.get(research_id)
            if research_id else None
        )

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
            return api_error(
                "Research session expired. Please investigate this event again.",
                404
            )

        event = session["event"]

        answer, evidence_used = generate_history_answer(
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

        return api_error(
            f"Zayra could not answer: {str(error)}",
            500
        )


# ---------------- API: STUDY TUTOR & OTHER MODES ----------------

@app.route("/api/tutor", methods=["POST"])
def tutor():
    try:
        data = request.get_json(silent=True) or {}

        question = clean_text(
            data.get("question") or data.get("prompt"),
            5000
        )

        mode = clean_text(
            data.get("mode", "general"), 30
        ).lower()

        language = get_language(
            data.get("language", "English")
        )

        topic = clean_text(data.get("topic"), 250)
        level = clean_text(
            data.get("level", "Beginner"), 50
        )
        detail = clean_text(
            data.get("detail", "Medium"), 30
        )

        if not question:
            return api_error(
                "Please enter your question."
            )

        allowed_modes = set(TUTOR_MODES.keys())

        if mode not in allowed_modes:
            mode = "general"

        answer = generate_tutor_answer(
            question=question,
            mode=mode,
            language=language,
            topic=topic,
            level=level,
            detail=detail
        )

        return jsonify({
            "success": True,
            "answer": answer,
            "mode": mode,
            "language": language,
            "topic": topic
        })

    except Exception as error:
        print("Tutor error:", str(error))

        return api_error(
            f"Zayra could not complete this task: {str(error)}",
            500
        )


# ---------------- ERROR HANDLERS ----------------

@app.errorhandler(413)
def request_too_large(error):
    return api_error(
        "Request is too large. Please shorten your question.",
        413
    )


@app.errorhandler(404)
def not_found(error):
    return api_error(
        "API route not found.",
        404
    )


@app.errorhandler(500)
def server_error(error):
    return api_error(
        "An internal server error occurred.",
        500
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
