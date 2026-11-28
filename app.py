
import os
import re
import hashlib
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


# =========================================================
# TIME TRAVEL AI - CONFIGURATION
# =========================================================

APP_NAME = "TIME TRAVEL AI"
MODEL_NAME = "qwen3:0.6b"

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


# =========================================================
# STORYTELLER AVATAR
# =========================================================

def make_avatar(speaking=False):

    state = "talking" if speaking else "idle"

    return f"""
    <div class="avatar-stage {state}">
        <div class="avatar-glow"></div>

        <div class="avatar-card">
            <div class="avatar-top">
                <span>TIME TRAVELLER</span>
                <span class="live-dot">● LIVE</span>
            </div>

            <svg class="avatar-face"
                 viewBox="0 0 240 250"
                 xmlns="http://www.w3.org/2000/svg">

                <defs>
                    <linearGradient id="skin" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#d6eaff"/>
                        <stop offset="55%" stop-color="#8da9d8"/>
                        <stop offset="100%" stop-color="#526caa"/>
                    </linearGradient>

                    <linearGradient id="hair" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#243456"/>
                        <stop offset="100%" stop-color="#090f22"/>
                    </linearGradient>
                </defs>

                <!-- Hair -->
                <path d="M40 115 Q25 12 120 12 Q215 12 200 115
                         L195 180 Q180 45 120 45
                         Q60 45 45 180 Z"
                      fill="url(#hair)"/>

                <!-- Face -->
                <ellipse cx="120" cy="125" rx="72" ry="91"
                         fill="url(#skin)"/>

                <!-- Hair sides -->
                <path d="M49 90 Q20 115 45 190
                         L65 170 L61 100 Z"
                      fill="#111c35"/>

                <path d="M191 90 Q220 115 195 190
                         L175 170 L179 100 Z"
                      fill="#111c35"/>

                <!-- Eyebrows -->
                <path d="M75 105 Q92 95 105 105"
                      stroke="#263654" stroke-width="6"
                      fill="none" stroke-linecap="round"/>

                <path d="M135 105 Q150 95 165 105"
                      stroke="#263654" stroke-width="6"
                      fill="none" stroke-linecap="round"/>

                <!-- Eyes -->
                <ellipse cx="91" cy="120" rx="11" ry="7" fill="white"/>
                <ellipse cx="149" cy="120" rx="11" ry="7" fill="white"/>

                <circle cx="92" cy="120" r="4" fill="#18243d"/>
                <circle cx="149" cy="120" r="4" fill="#18243d"/>

                <!-- Nose -->
                <path d="M119 121 L111 151 Q120 158 129 151"
                      stroke="#617ba8" stroke-width="3"
                      fill="none" stroke-linecap="round"/>

                <!-- Mouth -->
                <ellipse class="avatar-mouth"
                         cx="120" cy="177"
                         rx="17" ry="4"
                         fill="#542b48"/>

                <!-- Neck -->
                <path d="M95 203 L95 230 L145 230 L145 203"
                      fill="#7892c2"/>

                <!-- Clothing -->
                <path d="M95 220 Q120 210 145 220
                         L185 250 L55 250 Z"
                      fill="#172947"/>

            </svg>

            <div class="avatar-status">
                <span class="avatar-pulse"></span>
                { "NARRATING YOUR JOURNEY" if speaking else "READY FOR YOUR JOURNEY" }
            </div>
        </div>
    </div>
    """


# =========================================================
# SEARCH HISTORICAL SOURCES
# =========================================================

def search_history(event):

    query = (
        f"{event} historical records official reports "
        "eyewitness accounts academic research"
    )

    try:

        with DDGS() as ddgs:

            results = list(
                ddgs.text(
                    query,
                    max_results=8
                )
            )

        return results

    except Exception as error:

        print("Search error:", error)
        return []


# =========================================================
# EXTRACT WEBPAGE CONTENT
# =========================================================

def extract_page(url):

    try:

        headers = {
            "User-Agent": "Mozilla/5.0"
        }

        response = requests.get(
            url,
            headers=headers,
            timeout=15
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        for tag in soup(
            ["script", "style", "nav", "footer",
             "header", "aside"]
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

        text = re.sub(
            r"\s+",
            " ",
            text
        )

        return title, text[:16000]

    except Exception as error:

        print("Extraction failed:", url, error)

        return None, None


# =========================================================
# RESEARCH EVENT AND BUILD RAG
# =========================================================

def research_event(event):

    global vector_store
    global current_event
    global embeddings

    if not event or not event.strip():

        return (
            "Please enter a historical event.",
            "",
            "",
            make_avatar(False)
        )

    try:

        yield (
            "⏳ Opening the time machine...",
            "",
            "",
            make_avatar(False)
        )

        results = search_history(event)

        if not results:

            yield (
                "❌ No search results found. Try another event.",
                "",
                "",
                make_avatar(False)
            )

            return

        documents = []
        source_list = []

        for index, result in enumerate(results, start=1):

            url = result.get("href", "")
            title = result.get("title", "Historical Source")

            if not url:
                continue

            yield (
                f"🔎 Investigating source {index}/{len(results)}...",
                "",
                "",
                make_avatar(False)
            )

            page_title, page_text = extract_page(url)

            if not page_text or len(page_text) < 250:
                continue

            final_title = page_title or title

            documents.append(
                Document(
                    page_content=page_text,
                    metadata={
                        "title": final_title,
                        "url": url
                    }
                )
            )

            source_list.append(
                f"{len(source_list)+1}. "
                f"[{final_title}]({url})"
            )

        if not documents:

            yield (
                "❌ Websites could not be extracted. "
                "Some websites block automatic access.",
                "",
                "",
                make_avatar(False)
            )

            return

        yield (
            "🧠 Building the historical evidence library...",
            "",
            "",
            make_avatar(False)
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

        collection_id = hashlib.md5(
            event.lower().encode()
        ).hexdigest()[:16]

        vector_store = Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            collection_name="history_" + collection_id
        )

        current_event = event

        final_status = f"""
        <div class="success-panel">
            <h3>✓ Historical research complete</h3>
            <p>Event: {event}</p>
            <p>Web sources collected: {len(documents)}</p>
            <p>Evidence passages indexed: {len(chunks)}</p>
            <p>Your time machine is ready.</p>
        </div>
        """

        yield (
            final_status,
            "\n\n".join(source_list),
            event,
            make_avatar(False)
        )

    except Exception as error:

        yield (
            f"❌ Research error: {str(error)}",
            "",
            "",
            make_avatar(False)
        )


# =========================================================
# ASK QWEN USING RETRIEVED EVIDENCE
# =========================================================

def ask_history(question, language, event):

    global vector_store

    if vector_store is None or not event:

        return (
            "First research a historical event.",
            "",
            None,
            make_avatar(False)
        )

    if not question.strip():

        return (
            "Please enter your question.",
            "",
            None,
            make_avatar(False)
        )

    try:

        retriever = vector_store.as_retriever(
            search_kwargs={"k": 6}
        )

        relevant_docs = retriever.invoke(question)

        if not relevant_docs:

            return (
                "No relevant evidence was found.",
                "",
                None,
                make_avatar(False)
            )

        context = ""
        source_links = []

        for doc in relevant_docs:

            title = doc.metadata.get(
                "title",
                "Historical Source"
            )

            url = doc.metadata.get("url", "")

            context += f"""
            SOURCE TITLE: {title}
            SOURCE URL: {url}
            EVIDENCE:
            {doc.page_content}

            -------------------------
            """

            if url and url not in source_links:
                source_links.append(url)

        instructions = {
            "English": "Speak and write in natural English.",
            "Hindi": "आसान, स्वाभाविक और स्पष्ट हिंदी में जवाब दें।",
            "Punjabi": "ਸੌਖੀ, ਕੁਦਰਤੀ ਅਤੇ ਸਪੱਸ਼ਟ ਪੰਜਾਬੀ ਵਿੱਚ ਜਵਾਬ ਦਿਓ।",
            "Bengali": "সহজ, স্বাভাবিক ও স্পষ্ট বাংলায় উত্তর দিন।",
            "Tamil": "எளிய, இயல்பான தமிழில் பதிலளிக்கவும்.",
            "Telugu": "సహజమైన, సులభమైన తెలుగులో సమాధానం ఇవ్వండి.",
            "Marathi": "सोप्या, नैसर्गिक मराठीत उत्तर द्या."
        }

        prompt = f"""
/no_think

You are TIME TRAVEL AI, a brilliant historical storyteller
and evidence investigator.

You are not a boring textbook.
You are a cinematic documentary narrator.

HISTORICAL EVENT:
{event}

USER QUESTION:
{question}

RESPONSE LANGUAGE:
{instructions.get(language, "Natural English.")}

RETRIEVED EVIDENCE:
{context}

YOUR TASK:

Tell the historical story in an engaging and natural way.

1. Start with an interesting storytelling introduction.
2. Explain the historical background.
3. Describe what happened in chronological order.
4. Highlight important evidence and historical records.
5. Compare what different sources report.
6. Explain disagreements and conflicting accounts.
7. Clearly separate facts from disputed claims.
8. Never invent facts, quotations, dates or statistics.
9. If evidence is insufficient, openly admit it.
10. Mention the source title when discussing evidence.

IMPORTANT:

Do not pretend to be an actual historical eyewitness.
Do not create fictional quotations.
Do not claim certainty when sources disagree.

Use this format:

## 🎬 Entering the Past
An engaging introduction.

## 📜 The Historical Story
Explain the event step by step.

## 🔍 Evidence Investigation
Important evidence from retrieved sources.

## ⚖️ Different Historical Accounts
Compare agreements and disagreements.

## ❓ What We Still Don't Know
Mention uncertainties.

## ⏳ Final Historical Verdict
A balanced conclusion.

Keep the answer detailed, interesting and easy to understand.
Write in a natural narration style suitable for text-to-speech.
"""

        llm = ChatOllama(
            model=MODEL_NAME,
            temperature=0.35
        )

        response = llm.invoke(prompt)

        answer = response.content

        if not isinstance(answer, str):
            answer = str(answer)

        # Create spoken narration
        audio_file = None

        try:

            language_code = LANGUAGES.get(
                language,
                "en"
            )

            speech_text = answer[:4500]

            speech = gTTS(
                text=speech_text,
                lang=language_code,
                slow=False
            )

            temp_file = tempfile.NamedTemporaryFile(
                delete=False,
                suffix=".mp3"
            )

            audio_file = temp_file.name
            temp_file.close()

            speech.save(audio_file)

        except Exception as audio_error:

            print("Voice error:", audio_error)

        sources_output = "\n\n".join(
            [
                f"{i+1}. [{url}]({url})"
                for i, url in enumerate(source_links)
            ]
        )

        return (
            answer,
            sources_output,
            audio_file,
            make_avatar(True)
        )

    except Exception as error:

        return (
            f"❌ AI error: {str(error)}",
            "",
            None,
            make_avatar(False)
        )


# =========================================================
# CINEMATIC USER INTERFACE
# =========================================================

CUSTOM_CSS = """

.gradio-container {
    background:
        radial-gradient(circle at 15% 10%, #142d50 0%, transparent 35%),
        radial-gradient(circle at 85% 20%, #281849 0%, transparent 35%),
        #080d1c !important;
    color: #edf4ff !important;
    max-width: 1450px !important;
}

#main-title {
    text-align: center;
    padding: 25px 10px;
}

#main-title h1 {
    font-size: 48px;
    font-weight: 900;
    letter-spacing: 5px;
    color: #8be9ff;
    text-shadow: 0 0 25px #1689d9;
}

#main-title p {
    color: #a7b9d7;
    font-size: 17px;
}

.panel {
    background: rgba(19, 30, 55, 0.88);
    border: 1px solid rgba(91, 173, 255, 0.25);
    border-radius: 18px;
    padding: 18px;
}

button.primary {
    background: linear-gradient(90deg, #087fca, #7139bb) !important;
    border: none !important;
    color: white !important;
    font-weight: bold !important;
}

.avatar-stage {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 15px;
    min-height: 320px;
    position: relative;
}

.avatar-card {
    width: 280px;
    max-width: 100%;
    background: linear-gradient(145deg, #152747, #101426);
    border: 1px solid #428dc7;
    border-radius: 24px;
    text-align: center;
    padding: 14px;
    box-shadow: 0 0 35px rgba(33, 150, 243, .25);
    position: relative;
    z-index: 2;
}

.avatar-top {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    letter-spacing: 2px;
    color: #8feaff;
}

.live-dot {
    color: #55f3b0;
}

.avatar-face {
    width: 225px;
    max-width: 100%;
    filter: drop-shadow(0 0 14px rgba(75, 177, 255, .3));
}

.avatar-glow {
    position: absolute;
    width: 260px;
    height: 260px;
    border-radius: 50%;
    background: #1789ff;
    opacity: .12;
    filter: blur(45px);
}

.avatar-status {
    color: #8feaff;
    font-size: 11px;
    letter-spacing: 2px;
    padding: 8px;
}

.avatar-pulse {
    display: inline-block;
    width: 8px;
    height: 8px;
    background: #43f4b4;
    border-radius: 50%;
    margin-right: 7px;
}

.talking .avatar-card {
    animation: avatarGlow 1.6s infinite alternate;
}

.talking .avatar-mouth {
    animation: mouthMove .23s infinite alternate;
    transform-box: fill-box;
    transform-origin: center;
}

.talking .avatar-face {
    animation: faceMove 2s infinite ease-in-out;
}

.talking .avatar-pulse {
    animation: pulse 0.7s infinite alternate;
}

@keyframes mouthMove {
    from { transform: scaleY(0.7); }
    to { transform: scaleY(4); }
}

@keyframes faceMove {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
}

@keyframes avatarGlow {
    from { box-shadow: 0 0 20px #087fca; }
    to { box-shadow: 0 0 45px #a34dff; }
}

@keyframes pulse {
    from { opacity: .3; }
    to { opacity: 1; }
}

.success-panel {
    background: rgba(16, 130, 100, .15);
    border: 1px solid #31d6a0;
    border-radius: 14px;
    padding: 15px;
}

.success-panel h3 {
    color: #58efbd;
}

"""

# =========================================================
# BUILD GRADIO APP
# =========================================================

with gr.Blocks(
    theme=gr.themes.Soft(
        primary_hue="cyan",
        secondary_hue="purple",
        neutral_hue="slate"
    ),
    css=CUSTOM_CSS,
    title="TimeTravel AI - Historical Explorer"
) as app:

    gr.HTML(
        """
        <div id="main-title">
            <h1>⏳ TIME TRAVEL AI</h1>
            <p>Don't just learn history. Investigate it.</p>
            <p>AI • Historical Evidence • RAG • Indian Languages</p>
        </div>
        """
    )

    event_state = gr.State("")

    with gr.Row():

        with gr.Column(scale=2):

            gr.Markdown("## 🌌 Your Time Machine")

            event_input = gr.Textbox(
                label="Choose a historical event",
                placeholder="Jallianwala Bagh Massacre, 1919",
                lines=2
            )

            research_button = gr.Button(
                "🚀 TRAVEL INTO HISTORY",
                variant="primary"
            )

            status_box = gr.Markdown(
                "### Ready to begin your journey..."
            )

        with gr.Column(scale=1):

            gr.Markdown("## 🤖 AI Storyteller")

            avatar_box = gr.HTML(
                value=make_avatar(False)
            )

    gr.Markdown("---")

    gr.Markdown(
        """
        ## 🔍 Historical Investigation

        Choose your language and ask anything about the event.
        """
    )

    with gr.Row():

        language_input = gr.Dropdown(
            choices=list(LANGUAGES.keys()),
            value="English",
            label="🌍 Answer language"
        )

    question_input = gr.Textbox(
        label="Ask your question",
        placeholder="Compare different historical accounts and show the important evidence.",
        lines=3
    )

    ask_button = gr.Button(
        "✨ INVESTIGATE & TELL THE STORY",
        variant="primary"
    )

    with gr.Tabs():

        with gr.Tab("🎬 AI Story"):

            answer_box = gr.Markdown(
                "Your historical story will appear here."
            )

        with gr.Tab("📚 Evidence Sources"):

            answer_sources = gr.Markdown(
                "Sources used in the answer will appear here."
            )

        with gr.Tab("🌐 Research Library"):

            sources_box = gr.Markdown(
                "Research sources will appear here."
            )

    gr.Markdown("## 🎧 Listen to Your AI Story")

    audio_output = gr.Audio(
        label="AI Storyteller Voice",
        type="filepath",
        autoplay=False
    )

    research_button.click(
        fn=research_event,
        inputs=[event_input],
        outputs=[
            status_box,
            sources_box,
            event_state,
            avatar_box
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
            audio_output,
            avatar_box
        ]
    )

    gr.HTML(
        """
        <div style="
            text-align:center;
            padding:25px;
            color:#8ca5c9;
            border-top:1px solid #263958;
            margin-top:30px;
        ">
            <h3>⏳ TIME TRAVEL AI</h3>
            <p>History is not just a story. It is evidence waiting to be explored.</p>
            <small>Powered by Qwen • Ollama • LangChain • ChromaDB</small>
        </div>
        """
    )


# =========================================================
# START APPLICATION
# =========================================================

if __name__ == "__main__":

    app.queue()

    app.launch(
        server_name="127.0.0.1",
        server_port=7860,
        share=False
    )
