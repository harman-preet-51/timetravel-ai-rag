
import os
import tempfile
import requests
import gradio as gr

from bs4 import BeautifulSoup
from ddgs import DDGS
from gtts import gTTS

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_ollama import ChatOllama


# ---------------- CONFIGURATION ----------------

MODEL_NAME = "qwen2.5:3b"

LANGUAGES = {
    "English": "en",
    "Hindi": "hi",
    "Punjabi": "pa",
    "Bengali": "bn",
    "Tamil": "ta",
    "Telugu": "te",
    "Marathi": "mr",
}

vector_store = None
current_event = ""

embeddings = None


# ---------------- WEB SEARCH ----------------

def search_history(event):

    results = []

    query = (
        f"{event} historical accounts primary sources "
        "official reports eyewitness evidence"
    )

    try:
        with DDGS() as ddgs:
            results = list(
                ddgs.text(query, max_results=7)
            )

    except Exception as e:
        print("Search error:", e)

    return results


# ---------------- WEBPAGE EXTRACTION ----------------

def extract_page(url):

    try:
        headers = {
            "User-Agent": "Mozilla/5.0"
        }

        response = requests.get(
            url,
            headers=headers,
            timeout=12
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        for tag in soup(
            ["script", "style", "nav", "footer", "header"]
        ):
            tag.decompose()

        title = (
            soup.title.get_text(strip=True)
            if soup.title else url
        )

        text = soup.get_text(
            separator=" ",
            strip=True
        )

        return title, text[:15000]

    except Exception as e:
        print("Page extraction failed:", url, e)
        return None, None


# ---------------- HISTORICAL RESEARCH ----------------

def research_event(event):

    global vector_store
    global current_event
    global embeddings

    if not event.strip():
        return "Please enter a historical event.", "", ""

    try:

        status = "Searching historical sources..."

        results = search_history(event)

        if not results:
            return (
                "No search results found. Please try again.",
                "",
                ""
            )

        documents = []
        source_list = []

        for result in results:

            url = result.get("href", "")
            title = result.get("title", "Historical Source")

            if not url:
                continue

            page_title, page_text = extract_page(url)

            if not page_text or len(page_text) < 200:
                continue

            documents.append(
                Document(
                    page_content=page_text,
                    metadata={
                        "title": page_title or title,
                        "url": url
                    }
                )
            )

            source_list.append(
                f"- [{page_title or title}]({url})"
            )

        if not documents:
            return (
                "Could not extract readable webpages. "
                "Some websites may block automatic access.",
                "",
                ""
            )

        status = (
            f"Successfully collected {len(documents)} "
            "historical sources. Preparing RAG..."
        )

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=900,
            chunk_overlap=150
        )

        chunks = splitter.split_documents(documents)

        if embeddings is None:
            embeddings = HuggingFaceEmbeddings(
                model_name="sentence-transformers/all-MiniLM-L6-v2"
            )

        vector_store = Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            collection_name="history_" + str(abs(hash(event)))
        )

        current_event = event

        status = (
            f"Research complete! {len(documents)} sources "
            f"and {len(chunks)} evidence chunks indexed."
        )

        return status, "\n".join(source_list), event

    except Exception as e:

        return (
            f"Research error: {str(e)}",
            "",
            ""
        )


# ---------------- RAG QUESTION ANSWERING ----------------

def ask_history(question, language, event):

    global vector_store

    if vector_store is None or not event:
        return (
            "Please research a historical event first.",
            "",
            None
        )

    if not question.strip():
        return "Please enter a question.", "", None

    try:

        retriever = vector_store.as_retriever(
            search_kwargs={"k": 5}
        )

        relevant_docs = retriever.invoke(question)

        if not relevant_docs:
            return (
                "No relevant evidence was found.",
                "",
                None
            )

        context = ""
        source_links = []

        for doc in relevant_docs:

            title = doc.metadata.get(
                "title", "Historical Source"
            )

            url = doc.metadata.get("url", "")

            context += (
                f"\nSOURCE: {title}\n"
                f"URL: {url}\n"
                f"EVIDENCE: {doc.page_content}\n"
            )

            if url and url not in source_links:
                source_links.append(url)

        language_instruction = {
            "English": "Answer in English.",
            "Hindi": "उत्तर आसान और स्पष्ट हिंदी में दें।",
            "Punjabi": "ਜਵਾਬ ਸੌਖੀ ਅਤੇ ਸਪੱਸ਼ਟ ਪੰਜਾਬੀ ਵਿੱਚ ਦਿਓ।",
            "Bengali": "সহজ ও স্পষ্ট বাংলায় উত্তর দিন।",
            "Tamil": "எளிய மற்றும் தெளிவான தமிழில் பதிலளிக்கவும்.",
            "Telugu": "సులభమైన మరియు స్పష్టమైన తెలుగులో సమాధానం ఇవ్వండి.",
            "Marathi": "सोप्या आणि स्पष्ट मराठीत उत्तर द्या."
        }

        prompt = f"""
You are TimeTravel AI, a historical evidence investigator.

HISTORICAL EVENT:
{event}

USER QUESTION:
{question}

REQUIRED LANGUAGE:
{language_instruction.get(language, "Answer in English.")}

RETRIEVED HISTORICAL EVIDENCE:
{context}

INSTRUCTIONS:

1. Answer using the retrieved evidence only.
2. Compare different historical accounts when relevant.
3. Explain agreements and disagreements between sources.
4. Mention important dates, names and evidence.
5. Clearly separate established facts from disputed claims.
6. Never invent quotations, statistics or historical evidence.
7. If evidence is insufficient, clearly say so.
8. Mention source titles when discussing important claims.
9. Make the answer easy to understand.

Use this structure:

### Historical Overview
### Important Evidence
### Comparison of Historical Accounts
### What Remains Uncertain
### Conclusion
"""

        llm = ChatOllama(
            model=MODEL_NAME,
            temperature=0.2
        )

        response = llm.invoke(prompt)

        answer = response.content

        sources_output = "\n".join(
            [f"- {url}" for url in source_links]
        )

        # Generate spoken answer
        audio_file = None

        try:

            language_code = LANGUAGES.get(
                language, "en"
            )

            speech = gTTS(
                text=answer[:4500],
                lang=language_code
            )

            temp_file = tempfile.NamedTemporaryFile(
                delete=False,
                suffix=".mp3"
            )

            audio_file = temp_file.name
            temp_file.close()

            speech.save(audio_file)

        except Exception as audio_error:

            print("Voice generation error:", audio_error)

        return answer, sources_output, audio_file

    except Exception as e:

        return (
            f"AI error: {str(e)}. "
            "Check whether Ollama is running and Qwen is installed.",
            "",
            None
        )


# ---------------- GRADIO INTERFACE ----------------

with gr.Blocks(
    theme=gr.themes.Soft(),
    title="TimeTravel AI"
) as app:

    gr.Markdown(
        """
        # ⏳ TimeTravel AI
        ### Don't just learn history. Investigate it.

        Explore historical events using AI, web research,
        RAG and multilingual voice.
        """
    )

    with gr.Row():

        event_input = gr.Textbox(
            label="Historical Event",
            placeholder="Example: Jallianwala Bagh Massacre, 1919",
            scale=4
        )

        research_button = gr.Button(
            "🔎 Research Event",
            variant="primary",
            scale=1
        )

    status_box = gr.Markdown(
        "Enter a historical event to begin."
    )

    event_state = gr.State("")

    sources_box = gr.Markdown(
        label="Collected Historical Sources"
    )

    gr.Markdown("---")

    gr.Markdown("## 🌍 Ask TimeTravel AI")

    language_input = gr.Dropdown(
        choices=list(LANGUAGES.keys()),
        value="English",
        label="Choose Answer Language"
    )

    question_input = gr.Textbox(
        label="Ask your historical question",
        placeholder="Compare different historical accounts and show important evidence.",
        lines=3
    )

    ask_button = gr.Button(
        "✨ Generate AI Answer",
        variant="primary"
    )

    answer_box = gr.Markdown(
        label="AI Historical Investigation"
    )

    answer_sources = gr.Markdown(
        label="Evidence Sources"
    )

    audio_output = gr.Audio(
        label="🔊 Listen to AI Answer",
        type="filepath"
    )

    research_button.click(
        fn=research_event,
        inputs=[event_input],
        outputs=[
            status_box,
            sources_box,
            event_state
        ]
    )

    ask_button.click(
        fn=ask_history,
        inputs=[
            question_input,
            language_input,
            event_state
        ],
        outputs=[
            answer_box,
            answer_sources,
            audio_output
        ]
    )


# ---------------- LAUNCH APP ----------------

if __name__ == "__main__":

    app.launch()
