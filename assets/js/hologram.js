
/* ==========================================
   TIMETRAVEL AI — ZAYRA HOLOGRAM CONTROLLER
   Human-like holographic assistant interface
========================================== */

(() => {
  "use strict";

  function createZayra() {
    if (document.getElementById("zayraWidget")) return;

    const widget = document.createElement("div");
    widget.id = "zayraWidget";

    Object.assign(widget.style, {
      position: "fixed",
      right: "22px",
      bottom: "20px",
      width: "min(370px, calc(100vw - 28px))",
      zIndex: "9999",
      fontFamily: "Arial, sans-serif"
    });

    widget.innerHTML = `
      <div style="
        display:flex;
        justify-content:flex-end;
        margin-bottom:8px;
      ">
        <button id="zayraToggle" type="button" aria-label="Minimize Zayra"
          style="
            border:1px solid rgba(25,223,245,.4);
            background:rgba(255,255,255,.9);
            color:#078da9;
            border-radius:30px;
            padding:9px 16px;
            font-weight:700;
            cursor:pointer;
            box-shadow:0 5px 20px rgba(25,150,190,.12);
          ">
          ✦ Zayra AI
        </button>
      </div>

      <section id="zayraPanel" style="
        overflow:hidden;
        border:1px solid rgba(25,223,245,.35);
        border-radius:24px;
        background:rgba(245,252,255,.92);
        box-shadow:0 12px 45px rgba(20,130,180,.16);
        backdrop-filter:blur(18px);
        -webkit-backdrop-filter:blur(18px);
      ">
        <div style="
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:13px 16px 0;
          color:#078da9;
          font-size:12px;
          font-weight:800;
          letter-spacing:1.5px;
        ">
          <span>TIME TRAVEL AI</span>
          <span style="color:#18b98a;">● ONLINE</span>
        </div>

        <div class="zayra-hologram" id="zayraHologram"
          style="margin:0 auto; height:350px;">

          <div class="zayra-rings"></div>

          <div class="zayra-body"></div>

          <div class="zayra-face">
            <div class="zayra-head">
              <div class="zayra-eye left"></div>
              <div class="zayra-eye right"></div>
              <div class="zayra-nose"></div>
              <div class="zayra-mouth"></div>
            </div>
          </div>

          <div class="zayra-particles">
            <span></span><span></span><span></span><span></span>
            <span></span><span></span><span></span><span></span>
          </div>

          <div class="zayra-base"></div>

          <div class="zayra-identity">
            ZAYRA
            <span class="zayra-status" id="zayraStatus">
              HOLOGRAPHIC ASSISTANT · READY
            </span>
          </div>
        </div>

        <div style="
          display:flex;
          justify-content:center;
          gap:8px;
          padding:0 12px 15px;
        ">
          <button type="button" data-zayra-state="listening"
            style="border:1px solid #b8eaf2;background:#e9faff;color:#078da9;padding:9px 12px;border-radius:12px;cursor:pointer;font-size:12px;">
            🎙 Listen
          </button>

          <button type="button" data-zayra-state="thinking"
            style="border:1px solid #d8cafa;background:#f3efff;color:#7854c8;padding:9px 12px;border-radius:12px;cursor:pointer;font-size:12px;">
            ✧ Think
          </button>

          <button type="button" data-zayra-state="speaking"
            style="border:1px solid #b8eaf2;background:#e9faff;color:#078da9;padding:9px 12px;border-radius:12px;cursor:pointer;font-size:12px;">
            ◖ Speak
          </button>
        </div>
      </section>
    `;

    document.body.appendChild(widget);

    const panel = document.getElementById("zayraPanel");
    const toggle = document.getElementById("zayraToggle");
    const hologram = document.getElementById("zayraHologram");
    const status = document.getElementById("zayraStatus");

    let minimized = false;

    toggle.addEventListener("click", () => {
      minimized = !minimized;
      panel.style.display = minimized ? "none" : "block";
      toggle.textContent = minimized ? "✦ Open Zayra" : "✦ Zayra AI";
    });

    function setState(state) {
      const allowed = ["ready", "listening", "thinking", "speaking"];
      if (!allowed.includes(state)) state = "ready";

      hologram.classList.remove(
        "listening",
        "thinking",
        "speaking"
      );

      if (state !== "ready") {
        hologram.classList.add(state);
      }

      const labels = {
        ready: "HOLOGRAPHIC ASSISTANT · READY",
        listening: "LISTENING · RECEIVING INPUT",
        thinking: "PROCESSING · ANALYSING",
        speaking: "SPEAKING · COMMUNICATING"
      };

      status.textContent = labels[state];
    }

    widget.querySelectorAll("[data-zayra-state]").forEach(button => {
      button.addEventListener("click", () => {
        const state = button.dataset.zayraState;
        setState(state);

        if (state === "speaking") {
          window.setTimeout(() => setState("ready"), 2500);
        }
      });
    });

    // Public controls for integration with the main app
    window.setZayraState = setState;

    window.zayraSpeak = function () {
      setState("speaking");
    };

    window.zayraListen = function () {
      setState("listening");
    };

    window.zayraThink = function () {
      setState("thinking");
    };

    window.zayraReady = function () {
      setState("ready");
    };

    setState("ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createZayra, {
      once: true
    });
  } else {
    createZayra();
  }
})();
