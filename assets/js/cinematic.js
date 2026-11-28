
/* =========================================================
   TIME TRAVEL AI — CINEMATIC JOURNEY ENGINE
   Real research controls the journey and landing.
   ========================================================= */

(function () {
  "use strict";

  const Cinematic = {
    overlay: null,
    progress: null,
    status: null,
    destination: null,
    description: null,

    audio: null,
    ambientNodes: [],
    soundEnabled: false,
    isRunning: false,
    timers: [],

    init() {
      this.createExperience();
      this.bindEvents();

      window.addEventListener("load", () => {
        this.showWelcome();
      }, { once: true });

      this.connectToResearchEngine();
    },

    createExperience() {
      const existing = document.querySelector(".tt-cinematic");

      if (existing) {
        this.overlay = existing;
      } else {
        const container = document.createElement("div");
        container.className = "tt-cinematic";
        container.setAttribute("aria-hidden", "true");

        container.innerHTML = `
          <div class="tt-space-stars"></div>
          <div class="tt-energy-glow"></div>

          <div class="tt-portal">
            <div class="tt-portal-ring"></div>
            <div class="tt-portal-ring"></div>
            <div class="tt-portal-ring"></div>
            <div class="tt-portal-core"></div>
            <div class="tt-portal-center"></div>
          </div>

          <div class="tt-travel-tunnel">
            <div class="tt-tunnel-ring"></div>
            <div class="tt-tunnel-ring"></div>
            <div class="tt-tunnel-ring"></div>
            <div class="tt-tunnel-ring"></div>
          </div>

          <div class="tt-travel-flash"></div>

          <div class="tt-hud">
            <div class="tt-hud-brand">
              <span>TIME TRAVEL AI</span>
            </div>

            <div class="tt-hud-coordinates">
              <span>TIME SYSTEM</span>
              <span>ONLINE</span>
            </div>

            <div class="tt-hud-corner top-left"></div>
            <div class="tt-hud-corner top-right"></div>
            <div class="tt-hud-corner bottom-left"></div>
            <div class="tt-hud-corner bottom-right"></div>
          </div>

          <div class="tt-cinematic-content">

            <div class="tt-cinematic-logo">
              TIME TRAVEL AI
            </div>

            <h1 class="tt-cinematic-title">
              EXPLORE BEYOND TIME
            </h1>

            <p class="tt-cinematic-subtitle">
              Your journey through knowledge begins here.
            </p>

            <div class="tt-system-status">
              <span class="tt-status-dot"></span>
              <span class="tt-system-message">
                INITIALIZING TIME SYSTEM...
              </span>
            </div>

            <div class="tt-progress-wrapper">

              <div class="tt-progress-info">
                <span class="tt-progress-label">
                  MISSION PROGRESS
                </span>

                <span class="tt-progress-number">0%</span>
              </div>

              <div class="tt-progress-track">
                <div class="tt-progress-fill"></div>
              </div>

            </div>

            <div class="tt-destination">

              <div class="tt-destination-label">
                DESTINATION CONFIRMED
              </div>

              <h2 class="tt-destination-title">
                JOURNEY COMPLETE
              </h2>

              <p class="tt-destination-description">
                Welcome to another world of discovery.
              </p>

            </div>
          </div>

          <div class="tt-cinematic-controls">

            <button class="tt-cinematic-button skip" type="button">
              MINIMIZE
            </button>

            <button
              class="tt-cinematic-button tt-sound-toggle"
              type="button"
              aria-pressed="false">
              SOUND: OFF
            </button>

            <button
              class="tt-cinematic-button tt-exit-button"
              type="button">
              EXIT JOURNEY
            </button>

          </div>
        `;

        document.body.appendChild(container);
        this.overlay = container;
      }

      this.progress =
        this.overlay.querySelector(".tt-progress-fill");

      this.status =
        this.overlay.querySelector(".tt-system-message");

      this.destination =
        this.overlay.querySelector(".tt-destination-title");

      this.description =
        this.overlay.querySelector(".tt-destination-description");
    },

    bindEvents() {
      if (!this.overlay) return;

      this.overlay
        .querySelector(".skip")
        .addEventListener("click", () => this.close());

      this.overlay
        .querySelector(".tt-sound-toggle")
        .addEventListener("click", () => this.toggleSound());

      this.overlay
        .querySelector(".tt-exit-button")
        .addEventListener("click", () => this.close());

      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && this.isRunning) {
          this.close();
        }
      });
    },

    clearTimers() {
      this.timers.forEach(timer => clearTimeout(timer));
      this.timers = [];
    },

    later(callback, delay) {
      const timer = setTimeout(callback, delay);
      this.timers.push(timer);
      return timer;
    },

    showWelcome() {
      this.clearTimers();
      this.stopSoundscape();

      this.overlay.classList.remove(
        "is-activating",
        "is-travelling",
        "is-warping",
        "is-landed",
        "is-investigating",
        "is-exiting",
        "is-error"
      );

      this.overlay.classList.add("is-active", "is-welcome");
      this.overlay.setAttribute("aria-hidden", "false");

      this.isRunning = true;

      let returning = false;

      try {
        returning =
          localStorage.getItem("tt_visited_before") === "yes";
      } catch (_) {}

      this.setProgress(0);

      this.setStatus(
        returning
          ? "WELCOME BACK, EXPLORER..."
          : "INITIALIZING YOUR TIME TRAVEL EXPERIENCE..."
      );

      this.overlay.querySelector(".tt-cinematic-title").textContent =
        returning
          ? "READY FOR ANOTHER JOURNEY?"
          : "EXPLORE BEYOND TIME";

      this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
        returning
          ? "Your next discovery is waiting."
          : "Travel through history, science and knowledge.";

      this.overlay.querySelector(".tt-destination").style.display = "none";
      this.overlay.querySelector(".tt-progress-wrapper").style.display = "none";
      this.overlay.querySelector(".tt-exit-button").style.display = "none";

      this.later(() => {
        this.setStatus("TIME SYSTEM READY");
      }, 700);

      this.later(() => {
        this.close();

        try {
          localStorage.setItem("tt_visited_before", "yes");
        } catch (_) {}

      }, returning ? 2300 : 3400);
    },

    startTravel(destination, description) {
      this.clearTimers();
      this.stopSoundscape();

      this.isRunning = true;

      this.overlay.classList.remove(
        "is-welcome",
        "is-landed",
        "is-error",
        "is-exiting",
        "is-travelling",
        "is-warping"
      );

      this.overlay.classList.add(
        "is-active",
        "is-investigating",
        "is-activating"
      );

      this.overlay.setAttribute("aria-hidden", "false");

      this.overlay.querySelector(".tt-cinematic-title").textContent =
        "INITIATING TIME JUMP";

      this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
        "Your destination is being investigated. Prepare for the journey.";

      this.overlay.querySelector(".tt-progress-wrapper").style.display = "";
      this.overlay.querySelector(".tt-destination").style.display = "none";
      this.overlay.querySelector(".tt-exit-button").style.display = "";

      this.destination.textContent =
        (destination || "UNKNOWN DESTINATION").toUpperCase();

      this.description.textContent =
        description || "Preparing your research journey.";

      this.setProgress(3);
      this.setStatus("POWERING UP THE TEMPORAL ENGINE...");

      // Audio begins directly from the user's Investigate click.
      this.soundEnabled = true;
      this.updateSoundButton();
      this.startSoundscape();

      this.playMachineTone(75, 0.9, 0.30);

      this.later(() => {
        if (!this.isRunning) return;

        this.setStatus(
          "ENERGY CORE ONLINE · PORTAL CHARGING..."
        );

        this.playMachineTone(145, 0.8, 0.20);

      }, 900);

      this.later(() => {
        if (!this.isRunning) return;

        this.overlay.classList.remove("is-activating");
        this.overlay.classList.add("is-travelling");

        this.setStatus(
          "SPACE-TIME PORTAL OPEN · ENTERING THE ARCHIVES..."
        );

        this.playMachineTone(230, 1.1, 0.18);

      }, 1900);

      this.later(() => {
        if (!this.isRunning) return;

        this.overlay.classList.add("is-warping");

        this.setStatus(
          "MOVING THROUGH THE TIME CORRIDOR..."
        );

        this.playMachineTone(420, 1.4, 0.16);

      }, 3900);

      // IMPORTANT:
      // No automatic landing timer.
      // Actual research response controls the landing.

      return true;
    },

    land(destination, description) {
      if (!this.overlay) return;

      this.clearTimers();

      this.overlay.classList.remove(
        "is-activating",
        "is-travelling",
        "is-warping",
        "is-error"
      );

      this.overlay.classList.add("is-landed", "is-active");

      this.setProgress(100);
      this.setStatus("LANDED TO THIS AREA");

      this.destination.textContent =
        (destination || "DESTINATION").toUpperCase();

      this.description.textContent =
        description || "Your investigation is ready.";

      this.overlay.querySelector(".tt-cinematic-title").textContent =
        "LANDED TO THIS AREA";

      this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
        "Your historical investigation is ready. Begin exploring.";

      this.overlay.querySelector(".tt-destination").style.display = "";

      this.playMachineTone(620, 0.75, 0.20);

      this.stopSoundscape(900);

      // Keep landing screen visible long enough to read.
      this.later(() => {
        this.close();
      }, 5200);
    },

    setProgress(value) {
      if (!this.overlay) return;

      const safeValue = Math.max(
        0,
        Math.min(100, Number(value) || 0)
      );

      if (this.progress) {
        this.progress.style.width = safeValue + "%";
      }

      const number =
        this.overlay.querySelector(".tt-progress-number");

      if (number) {
        number.textContent = Math.round(safeValue) + "%";
      }
    },

    setStatus(message) {
      if (this.status) {
        this.status.textContent = String(message || "");
      }
    },

    setError(message) {
      if (!this.overlay) return;

      this.clearTimers();

      this.overlay.classList.remove(
        "is-activating",
        "is-travelling",
        "is-warping",
        "is-landed"
      );

      this.overlay.classList.add("is-error", "is-active");

      this.setStatus(message || "TIME SYSTEM ERROR");

      this.overlay.querySelector(".tt-cinematic-title").textContent =
        "JOURNEY INTERRUPTED";

      this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
        "The investigation did not finish. No false landing was made. Please try again.";

      this.stopSoundscape(250);
    },

    updateSoundButton() {
      const button =
        this.overlay.querySelector(".tt-sound-toggle");

      button.textContent =
        this.soundEnabled ? "SOUND: ON" : "SOUND: OFF";

      button.setAttribute(
        "aria-pressed",
        String(this.soundEnabled)
      );
    },

    toggleSound() {
      this.soundEnabled = !this.soundEnabled;

      this.updateSoundButton();

      if (this.soundEnabled) {
        this.startSoundscape();
        this.playMachineTone(260, 0.3, 0.14);
      } else {
        this.stopSoundscape(180);
      }
    },

    getAudio() {
      const AudioContext =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) return null;

      if (!this.audio) {
        this.audio = new AudioContext();
      }

      if (this.audio.state === "suspended") {
        this.audio.resume().catch(() => {});
      }

      return this.audio;
    },

    startSoundscape() {
      if (!this.soundEnabled || this.ambientNodes.length) return;

      try {
        const ctx = this.getAudio();
        if (!ctx) return;

        const master = ctx.createGain();
        master.gain.value = 0.0001;
        master.connect(ctx.destination);

        master.gain.setTargetAtTime(
          0.055,
          ctx.currentTime,
          0.5
        );

        // Deep machine engine rumble.
        const engine = ctx.createOscillator();
        const engineGain = ctx.createGain();
        const engineFilter = ctx.createBiquadFilter();

        engine.type = "sawtooth";
        engine.frequency.value = 48;

        engineGain.gain.value = 0.22;

        engineFilter.type = "lowpass";
        engineFilter.frequency.value = 115;

        engine.connect(engineFilter);
        engineFilter.connect(engineGain);
        engineGain.connect(master);

        engine.start();

        // Secondary power-core vibration.
        const hum = ctx.createOscillator();
        const humGain = ctx.createGain();

        hum.type = "triangle";
        hum.frequency.value = 73;
        humGain.gain.value = 0.12;

        hum.connect(humGain);
        humGain.connect(master);

        hum.start();

        // Slow engine vibration.
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();

        lfo.type = "sine";
        lfo.frequency.value = 0.18;
        lfoGain.gain.value = 7;

        lfo.connect(lfoGain);
        lfoGain.connect(hum.frequency);

        lfo.start();

        this.ambientNodes = [
          master,
          engine,
          engineGain,
          engineFilter,
          hum,
          humGain,
          lfo,
          lfoGain
        ];

      } catch (error) {
        console.warn("Cinematic ambience unavailable:", error);
      }
    },

    stopSoundscape(fadeMs = 350) {
      if (!this.ambientNodes.length) return;

      const nodes = this.ambientNodes.slice();
      this.ambientNodes = [];

      const ctx = this.audio;

      try {
        const master = nodes[0];

        if (ctx && master && master.gain) {
          master.gain.setTargetAtTime(
            0.0001,
            ctx.currentTime,
            Math.max(0.04, fadeMs / 1000 / 3)
          );

          setTimeout(() => {
            nodes.forEach(node => {
              try {
                if (node.stop) node.stop();
                if (node.disconnect) node.disconnect();
              } catch (_) {}
            });
          }, fadeMs + 100);
        }
      } catch (_) {}
    },

    playMachineTone(startFrequency, duration, volume) {
      if (!this.soundEnabled) return;

      try {
        const ctx = this.getAudio();
        if (!ctx) return;

        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        const now = ctx.currentTime;

        oscillator.type = "sawtooth";

        oscillator.frequency.setValueAtTime(
          startFrequency,
          now
        );

        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(35, startFrequency * 1.8),
          now + duration
        );

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, now);

        filter.frequency.exponentialRampToValueAtTime(
          1500,
          now + duration
        );

        gain.gain.setValueAtTime(0.0001, now);

        gain.gain.linearRampToValueAtTime(
          volume,
          now + 0.08
        );

        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + duration
        );

        oscillator.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        oscillator.start(now);
        oscillator.stop(now + duration + 0.04);

      } catch (error) {
        console.warn("Machine sound unavailable:", error);
      }
    },

    /*
      AUTOMATIC CONNECTION WITH EXISTING BACKEND

      Existing index.html already calls:
      /api/research
      /api/ask

      We monitor these calls without changing the
      existing investigation functions.
    */

    connectToResearchEngine() {
      const originalRequest = window.apiRequest;

      if (typeof originalRequest !== "function") {
        console.warn(
          "Research engine not detected. Cinematic API connection skipped."
        );
        return;
      }

      const self = this;

      window.apiRequest = async function (
        path,
        payload,
        options
      ) {
        const isResearch = path === "/api/research";

        const isMainInvestigation =
          path === "/api/ask" &&
          payload &&
          payload.mode === "investigation";

        if (isResearch) {
          self.startTravel(
            payload.event,
            "Destination locked. Searching historical records."
          );

          self.setProgress(12);
          self.setStatus(
            "SCANNING HISTORICAL ARCHIVES..."
          );
        }

        if (isMainInvestigation) {
          self.setProgress(58);
          self.setStatus(
            "EVIDENCE ACQUIRED · ZAYRA IS ANALYSING..."
          );
        }

        try {
          const result = await originalRequest.apply(
            this,
            arguments
          );

          if (isResearch) {
            self.setProgress(42);
            self.setStatus(
              "HISTORICAL SOURCES COLLECTED · CHECKING EVIDENCE..."
            );
          }

          if (isMainInvestigation) {
            self.setProgress(90);
            self.setStatus(
              "RESEARCH VERIFIED · PREPARING LANDING..."
            );

            self.land(
              payload.event,
              "Research complete. Your historical investigation is ready."
            );
          }

          return result;

        } catch (error) {
          if (isResearch || isMainInvestigation) {
            self.setError(
              "RESEARCH INTERRUPTED · " +
              (error.message || "Please try again.")
            );
          }

          throw error;
        }
      };

      console.log(
        "Cinematic engine connected to historical research."
      );
    },

    close() {
      if (!this.overlay) return;

      this.clearTimers();
      this.stopSoundscape(180);

      this.overlay.classList.remove(
        "is-active",
        "is-welcome",
        "is-activating",
        "is-travelling",
        "is-warping",
        "is-landed",
        "is-investigating",
        "is-error"
      );

      this.overlay.classList.add("is-exiting");

      this.overlay.setAttribute("aria-hidden", "true");

      this.isRunning = false;

      this.later(() => {
        this.overlay.classList.remove("is-exiting");
      }, 700);
    }
  };

  window.TimeTravelCinematic = {
    showWelcome: () => Cinematic.showWelcome(),
    startTravel: (destination, description) =>
      Cinematic.startTravel(destination, description),
    land: (destination, description) =>
      Cinematic.land(destination, description),
    setProgress: value =>
      Cinematic.setProgress(value),
    setStatus: message =>
      Cinematic.setStatus(message),
    setError: message =>
      Cinematic.setError(message),
    close: () =>
      Cinematic.close(),
    toggleSound: () =>
      Cinematic.toggleSound()
  };

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => Cinematic.init()
    );
  } else {
    Cinematic.init();
  }

})();
