
/* =========================================
   TIMETRAVEL AI — CINEMATIC EXPERIENCE
   Zayra Chat + Portal + Visual Learning
========================================= */

(() => {
  "use strict";

  const API = "https://timetravel-ai-backend-31j8.onrender.com";
  const $ = id => document.getElementById(id);

  /* ---------- FUTURISTIC VISUAL THEME ---------- */

  const css = document.createElement("style");
  css.textContent = `
    body {
      color: #18324f !important;
      background:
        radial-gradient(ellipse at 15% 15%, #d9f8ff 0%, transparent 35%),
        radial-gradient(ellipse at 85% 35%, #e9e1ff 0%, transparent 38%),
        linear-gradient(135deg,#f7fcff,#eef7ff,#f8f4ff) !important;
    }

    body::before {
      content:"";
      position:fixed;
      inset:0;
      z-index:0;
      pointer-events:none;
      opacity:.42;
      background-image:
        radial-gradient(2px 2px at 10% 20%,#48c9f0 99%,transparent),
        radial-gradient(2px 2px at 30% 70%,#8e7bff 99%,transparent),
        radial-gradient(2px 2px at 65% 25%,#48c9f0 99%,transparent),
        radial-gradient(2px 2px at 85% 75%,#8e7bff 99%,transparent),
        radial-gradient(1px 1px at 50% 50%,#42bfe8 99%,transparent);
      background-size: 240px 240px;
      animation: ttStars 18s linear infinite;
    }

    @keyframes ttStars {
      from { transform:translateY(0); }
      to { transform:translateY(-240px); }
    }

    header, nav, main, footer {
      position:relative;
      z-index:1;
    }

    .hero h2 {
      color:#12385c !important;
      background:none !important;
      -webkit-text-fill-color:#12385c !important;
      font-weight:900 !important;
      text-shadow:0 2px 15px #ffffff;
    }

    .hero p {
      color:#385572 !important;
      font-size:17px !important;
      font-weight:600 !important;
      line-height:1.85 !important;
    }

    .hero .tag {
      color:#087eaa !important;
      font-weight:900 !important;
    }

    .output,
    .chat-response {
      color:#173653 !important;
      font-size:18px !important;
      font-weight:750 !important;
      line-height:1.95 !important;
      letter-spacing:.05px;
      white-space:pre-wrap;
      overflow-wrap:anywhere;
    }

    .output h1,.output h2,.output h3,
    .output strong,.output b {
      color:#075b91 !important;
      font-weight:900 !important;
    }

    .visual-learning-map {
      margin:22px 0;
      padding:20px;
      border:1px solid #bdeafa;
      border-radius:20px;
      background:linear-gradient(130deg,#f0fcff,#f6f2ff);
      box-shadow:0 12px 32px #428bc51a;
      animation:ttVisualEnter .7s ease both;
    }

    .visual-learning-map h3 {
      color:#12618d;
      font-weight:900;
      margin:0 0 15px;
    }

    .tt-visual-grid {
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:12px;
    }

    .tt-visual-card {
      padding:15px;
      border:1px solid #d5eaf7;
      border-radius:15px;
      background:#ffffffd9;
      min-height:105px;
      animation:ttCardFloat 4s ease-in-out infinite;
    }

    .tt-visual-card:nth-child(even) {
      animation-delay:1s;
    }

    .tt-visual-card strong {
      display:block;
      color:#087eaa;
      font-size:13px;
      margin-bottom:7px;
    }

    .tt-visual-card p {
      color:#365572;
      font-size:13px;
      line-height:1.65;
      font-weight:600;
      margin:0;
    }

    @keyframes ttVisualEnter {
      from { opacity:0; transform:translateY(20px); }
      to { opacity:1; transform:translateY(0); }
    }

    @keyframes ttCardFloat {
      0%,100% { transform:translateY(0); }
      50% { transform:translateY(-4px); }
    }

    /* Full-screen time portal */

    #ttCinematicPortal {
      position:fixed;
      inset:0;
      z-index:20000;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      background:
        radial-gradient(circle at center,#172b65 0%,#090f2d 42%,#030817 100%);
      opacity:0;
      visibility:hidden;
      transition:opacity .55s ease,visibility .55s ease;
      overflow:hidden;
    }

    #ttCinematicPortal.active {
      opacity:1;
      visibility:visible;
    }

    #ttCinematicPortal .tt-portal {
      position:relative;
      width:min(65vw,390px);
      aspect-ratio:1;
      display:grid;
      place-items:center;
      filter:drop-shadow(0 0 35px #22dfff);
    }

    .tt-portal-ring {
      position:absolute;
      inset:0;
      border:3px solid #5cecff;
      border-radius:50%;
      box-shadow:0 0 25px #19dff5,inset 0 0 25px #19dff5;
      animation:ttPortalSpin 5s linear infinite;
    }

    .tt-portal-ring:nth-child(2) {
      inset:13%;
      border-color:#9b83ff;
      border-style:dashed;
      animation:ttPortalSpin 3s linear infinite reverse;
    }

    .tt-portal-ring:nth-child(3) {
      inset:27%;
      border-width:2px;
      border-color:#ffffff;
      animation:ttPortalSpin 8s linear infinite;
    }

    .tt-portal-core {
      width:48%;
      height:48%;
      border-radius:50%;
      background:radial-gradient(circle,#ffffff,#64eaff 22%,#397aff 55%,#5b35bd 75%,transparent);
      box-shadow:0 0 70px 30px #19dff5;
      animation:ttCorePulse 1.5s ease-in-out infinite alternate;
    }

    #ttPortalTitle {
      margin-top:35px;
      color:#ffffff;
      font-size:clamp(17px,3vw,26px);
      font-weight:900;
      letter-spacing:4px;
      text-align:center;
      text-shadow:0 0 20px #25dfff;
    }

    #ttPortalSubtitle {
      color:#b8d9ff;
      margin-top:10px;
      font-size:13px;
      letter-spacing:2px;
      text-align:center;
    }

    @keyframes ttPortalSpin {
      to { transform:rotate(360deg); }
    }

    @keyframes ttCorePulse {
      from { transform:scale(.78); opacity:.7; }
      to { transform:scale(1.15); opacity:1; }
    }

    #zayraChatArea {
      padding:0 15px 16px;
      border-top:1px solid #d9eef6;
    }

    #zayraChatArea textarea {
      width:100%;
      min-height:75px;
      margin-top:12px;
      padding:12px;
      border:1px solid #bfe5f0;
      border-radius:13px;
      background:#fff;
      color:#173653;
      font-size:14px;
      resize:vertical;
    }

    #zayraChatArea select {
      margin-top:10px;
      padding:9px;
      border-radius:10px;
      background:#fff;
      color:#173653;
    }

    #zayraChatArea button {
      padding:10px 14px;
      border:0;
      border-radius:11px;
      background:linear-gradient(110deg,#11bcd4,#6488f5);
      color:white;
      font-weight:800;
      cursor:pointer;
    }

    #zayraChatReply {
      display:none;
      max-height:190px;
      overflow:auto;
      padding:12px;
      margin-top:10px;
      border-radius:12px;
      background:#eafaff;
      color:#173653;
      font-size:14px;
      line-height:1.7;
      font-weight:700;
      white-space:pre-wrap;
    }

    @media(max-width:600px) {
      .tt-visual-grid { grid-template-columns:1fr; }
      #ttCinematicPortal .tt-portal { width:75vw; }
    }

    @media print {
      #ttCinematicPortal,#zayraWidget { display:none !important; }
    }
  `;
  document.head.appendChild(css);

  /* ---------- CINEMATIC PORTAL ---------- */

  function createPortal() {
    if ($("ttCinematicPortal")) return;

    const overlay = document.createElement("div");
    overlay.id = "ttCinematicPortal";
    overlay.innerHTML = `
      <div class="tt-portal">
        <div class="tt-portal-ring"></div>
        <div class="tt-portal-ring"></div>
        <div class="tt-portal-ring"></div>
        <div class="tt-portal-core"></div>
      </div>
      <div id="ttPortalTitle">TIME PORTAL ACTIVATING</div>
      <div id="ttPortalSubtitle">ALIGNING TEMPORAL COORDINATES...</div>
    `;
    document.body.appendChild(overlay);
  }

  let portalTimer;

  function openPortal(topic) {
    createPortal();

    const overlay = $("ttCinematicPortal");
    $("ttPortalTitle").textContent = "ENTERING THE PAST";
    $("ttPortalSubtitle").textContent =
      (topic || "HISTORICAL DESTINATION").toUpperCase();

    overlay.classList.add("active");
    clearTimeout(portalTimer);

    portalTimer = setTimeout(() => {
      overlay.classList.remove("active");
    }, 2800);
  }

  document.addEventListener("DOMContentLoaded", () => {
    createPortal();

    const investigate = $("investigateBtn");
    if (investigate) {
      investigate.addEventListener("click", () => {
        openPortal($("eventInput")?.value || "History");
      }, true);
    }

    const homeTravel = $("homeTravel");
    if (homeTravel) {
      homeTravel.addEventListener("click", () => {
        openPortal($("homeEvent")?.value || "History");
      }, true);
    }
  });

  /* ---------- LANGUAGE + CLEAN AI STYLE ---------- */

  const originalFetch = window.fetch.bind(window);

  window.fetch = function(input, init = {}) {
    try {
      const url = typeof input === "string" ? input : input.url;

      if (
        url &&
        (url.includes("/api/tutor") || url.includes("/api/ask")) &&
        init.body
      ) {
        const body = JSON.parse(init.body);
        const language = body.language || "English";

        const languageRule = language.toLowerCase().startsWith("hindi")
          ? "Answer entirely in natural Hindi using Devanagari script. Keep technical terms in English when useful."
          : "Answer entirely in clear, natural English.";

        const styleRule = `
          ${languageRule}
          Use clean readable formatting.
          Avoid unnecessary commas and excessive punctuation.
          Do not create very long run-on sentences.
          Use short meaningful paragraphs.
          Use clear headings and numbered steps when useful.
          Explain the actual question directly.
          Do not turn every answer into a story.
          Make the explanation accurate and student-friendly.
        `;

        body.question = (body.question || "") + "\n\n" + styleRule;
        init = { ...init, body: JSON.stringify(body) };
      }
    } catch (error) {
      console.warn("Experience request formatting skipped:", error);
    }

    return originalFetch(input, init);
  };

  /* ---------- VISUAL LEARNING MAP ---------- */

  const visualOutputs = [
    "studyOutput",
    "notesOutput",
    "scienceOutput",
    "projectOutput",
    "languageOutput",
    "careerOutput"
  ];

  function makeVisualMap(output) {
    if (!output || !output.textContent.trim()) return;

    const old = output.nextElementSibling;
    if (old?.classList.contains("visual-learning-map")) old.remove();

    const raw = output.textContent
      .split(/\n+/)
      .map(x => x.trim())
      .filter(x => x.length > 35);

    const sentences = output.textContent
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?।])\s+/)
      .map(x => x.trim())
      .filter(x => x.length > 30);

    const parts = (raw.length >= 3 ? raw : sentences).slice(0, 4);
    if (!parts.length) return;

    const titles = [
      ["💡 CORE IDEA", "Main concept"],
      ["⚙️ HOW IT WORKS", "Working and process"],
      ["🌍 EXAMPLE", "Real-world understanding"],
      ["🧠 REMEMBER", "Important takeaway"]
    ];

    const map = document.createElement("section");
    map.className = "visual-learning-map";

    const heading = document.createElement("h3");
    heading.textContent = "✦ Visual Learning Map";
    map.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "tt-visual-grid";

    parts.forEach((part, index) => {
      const card = document.createElement("article");
      card.className = "tt-visual-card";

      const title = document.createElement("strong");
      title.textContent = titles[index]?.[0] || "✦ KEY POINT";

      const paragraph = document.createElement("p");
      paragraph.textContent = part.slice(0, 280);

      card.append(title, paragraph);
      grid.appendChild(card);
    });

    map.appendChild(grid);
    output.insertAdjacentElement("afterend", map);
  }

  function observeExplanations() {
    visualOutputs.forEach(id => {
      const output = $(id);
      if (!output || output.dataset.visualObserver) return;

      output.dataset.visualObserver = "true";

      const observer = new MutationObserver(() => {
        if (output.textContent.trim()) makeVisualMap(output);
      });

      observer.observe(output, {
        childList:true,
        characterData:true,
        subtree:true
      });
    });
  }

  /* ---------- ZAYRA VOICE ANIMATION ---------- */

  function cleanSpeech(text) {
    return String(text || "")
      .replace(/\s*,\s*/g, " ")
      .replace(/\s*;\s*/g, ". ")
      .replace(/,{2,}/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function connectVoice() {
    if (!("speechSynthesis" in window)) return;

    if (speechSynthesis.__ttExperienceConnected) return;
    speechSynthesis.__ttExperienceConnected = true;

    const nativeSpeak = speechSynthesis.speak.bind(speechSynthesis);

    speechSynthesis.speak = function(utterance) {
      utterance.text = cleanSpeech(utterance.text);

      window.setZayraState?.("speaking");

      utterance.addEventListener("end", () => {
        window.setZayraState?.("ready");
      });

      utterance.addEventListener("error", () => {
        window.setZayraState?.("ready");
      });

      return nativeSpeak(utterance);
    };

    speechSynthesis.addEventListener?.("voiceschanged", () => {
      speechSynthesis.getVoices();
    });
  }

  /* ---------- ZAYRA CHAT BOX ---------- */

  function addChatBox() {
    const panel = $("zayraPanel");
    if (!panel || $("zayraChatArea")) return;

    const area = document.createElement("div");
    area.id = "zayraChatArea";

    area.innerHTML = `
      <div style="font-weight:900;color:#087eaa;font-size:13px;">
        ✦ CHAT WITH ZAYRA
      </div>

      <select id="zayraChatLanguage" aria-label="Chat language">
        <option value="English">English</option>
        <option value="Hindi">Hindi</option>
      </select>

      <textarea id="zayraChatInput"
        placeholder="Ask Zayra anything..."></textarea>

      <div style="display:flex;gap:8px;margin-top:9px;">
        <button type="button" id="zayraChatSend">Send ↗</button>
        <button type="button" id="zayraChatListen">🔊 Listen</button>
      </div>

      <div id="zayraChatReply"></div>
    `;

    panel.appendChild(area);

    let lastAnswer = "";

    async function sendMessage() {
      const question = $("zayraChatInput").value.trim();
      if (!question) return;

      const language = $("zayraChatLanguage").value;
      const send = $("zayraChatSend");
      const reply = $("zayraChatReply");

      send.disabled = true;
      send.textContent = "Thinking...";
      reply.style.display = "block";
      reply.textContent = "Zayra is thinking...";
      window.setZayraState?.("thinking");

      try {
        const response = await fetch(API + "/api/tutor", {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({
            mode:"study",
            topic:"General question",
            question,
            language,
            level:"Beginner",
            detail:"Medium"
          })
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(data.error || "Unable to get a response.");
        }

        lastAnswer = data.answer || "No answer received.";
        reply.textContent = lastAnswer;
        window.setZayraState?.("ready");

      } catch (error) {
        reply.textContent = error.message;
        window.setZayraState?.("ready");
      } finally {
        send.disabled = false;
        send.textContent = "Send ↗";
      }
    }

    $("zayraChatSend").addEventListener("click", sendMessage);

    $("zayraChatInput").addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    });

    $("zayraChatListen").addEventListener("click", () => {
      if (!lastAnswer || !("speechSynthesis" in window)) return;

      speechSynthesis.cancel();

      const language = $("zayraChatLanguage").value;
      const utterance = new SpeechSynthesisUtterance(cleanSpeech(lastAnswer));

      utterance.lang = language === "Hindi" ? "hi-IN" : "en-US";
      utterance.rate = .94;
      utterance.pitch = 1.03;

      const voices = speechSynthesis.getVoices();
      const voice = voices.find(v =>
        language === "Hindi"
          ? v.lang.toLowerCase().startsWith("hi")
          : v.lang.toLowerCase().startsWith("en")
      );

      if (voice) utterance.voice = voice;

      speechSynthesis.speak(utterance);
    });
  }

  /* ---------- INITIALISE ---------- */

  function initialize() {
    createPortal();
    observeExplanations();
    connectVoice();
    addChatBox();

    const widgetObserver = new MutationObserver(() => {
      if ($("zayraPanel") && !$("zayraChatArea")) addChatBox();
    });

    widgetObserver.observe(document.body, {
      childList:true,
      subtree:true
    });

    console.log("TimeTravel AI cinematic experience loaded.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once:true });
  } else {
    initialize();
  }

})();
