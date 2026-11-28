
/* =========================================================
   TIMETRAVEL AI — CINEMATIC EXPERIENCE CONTROLLER
   File: assets/js/cinematic.js
   ========================================================= */

(function () {
    "use strict";

    const Cinematic = {
        overlay: null,
        progress: null,
        status: null,
        destination: null,
        destinationDescription: null,
        soundEnabled: false,
        audioContext: null,
        isRunning: false,
        timers: [],

        init() {
            this.createExperience();
            this.bindEvents();

            // Show welcome whenever the website opens.
            window.addEventListener("load", () => {
                this.showWelcome();
            }, { once: true });
        },

        createExperience() {
            if (document.querySelector(".tt-cinematic")) {
                this.overlay = document.querySelector(".tt-cinematic");
                return;
            }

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
                    <div class="tt-cinematic-logo">TIME TRAVEL AI</div>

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
                            <span class="tt-progress-label">SYSTEM ACTIVATION</span>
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
                    <button class="tt-cinematic-button skip"
                            type="button">
                        SKIP INTRO
                    </button>

                    <button class="tt-cinematic-button tt-sound-toggle"
                            type="button"
                            aria-pressed="false">
                        SOUND: OFF
                    </button>

                    <button class="tt-cinematic-button tt-exit-button"
                            type="button">
                        EXIT JOURNEY
                    </button>
                </div>
            `;

            document.body.appendChild(container);
            this.overlay = container;

            this.progress = container.querySelector(".tt-progress-fill");
            this.status = container.querySelector(".tt-system-message");
            this.destination = container.querySelector(".tt-destination-title");
            this.destinationDescription =
                container.querySelector(".tt-destination-description");
        },

        bindEvents() {
            if (!this.overlay) return;

            this.overlay.querySelector(".skip").addEventListener("click", () => {
                this.close();
            });

            this.overlay.querySelector(".tt-sound-toggle")
                .addEventListener("click", () => {
                    this.toggleSound();
                });

            this.overlay.querySelector(".tt-exit-button")
                .addEventListener("click", () => {
                    this.close();
                });

            document.addEventListener("keydown", (event) => {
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
            if (!this.overlay) this.createExperience();

            this.clearTimers();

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

            const returningVisitor =
                localStorage.getItem("tt_visited_before") === "yes";

            this.setProgress(0);

            this.setStatus(
                returningVisitor
                    ? "WELCOME BACK, EXPLORER..."
                    : "INITIALIZING YOUR TIME TRAVEL EXPERIENCE..."
            );

            this.overlay.querySelector(".tt-cinematic-title").textContent =
                returningVisitor
                    ? "READY FOR ANOTHER JOURNEY?"
                    : "EXPLORE BEYOND TIME";

            this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
                returningVisitor
                    ? "Your next discovery is waiting."
                    : "Travel through history, science and knowledge.";

            this.overlay.querySelector(".tt-destination").style.display = "none";
            this.overlay.querySelector(".tt-progress-wrapper").style.display = "none";
            this.overlay.querySelector(".tt-exit-button").style.display = "none";

            this.later(() => {
                this.setStatus("TIME SYSTEM READY");
                this.playTone(440, 0.12);
            }, 700);

            this.later(() => {
                this.close();
                localStorage.setItem("tt_visited_before", "yes");
            }, returningVisitor ? 2500 : 3800);
        },

        startTravel(destinationName, description) {
            if (!this.overlay) this.createExperience();

            this.clearTimers();

            const destination = destinationName || "UNKNOWN DESTINATION";

            this.isRunning = true;

            this.overlay.classList.remove(
                "is-welcome",
                "is-landed",
                "is-error",
                "is-exiting"
            );

            this.overlay.classList.add(
                "is-active",
                "is-investigating",
                "is-activating"
            );

            this.overlay.setAttribute("aria-hidden", "false");

            this.overlay.querySelector(".tt-cinematic-title").textContent =
                "INITIATING TIME JUMP...";

            this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
                "Preparing your journey through time and knowledge.";

            this.overlay.querySelector(".tt-progress-wrapper").style.display = "";
            this.overlay.querySelector(".tt-destination").style.display = "none";
            this.overlay.querySelector(".tt-exit-button").style.display = "";

            this.destination.textContent = destination.toUpperCase();

            this.destinationDescription.textContent =
                description || "You have reached your selected destination.";

            this.setProgress(0);
            this.setStatus("POWERING UP TIME MACHINE...");

            this.playTone(110, 0.35);

            this.later(() => {
                this.setProgress(15);
                this.setStatus("ENERGY CORE ACTIVATED...");
                this.playTone(220, 0.25);
            }, 700);

            this.later(() => {
                this.setProgress(30);
                this.setStatus("OPENING SPACE-TIME PORTAL...");
                this.overlay.classList.add("is-activating");
                this.playTone(330, 0.3);
            }, 1500);

            this.later(() => {
                this.overlay.classList.remove("is-activating");
                this.overlay.classList.add("is-travelling");
                this.setProgress(50);
                this.setStatus("TRAVELLING THROUGH TIME...");
                this.playTone(160, 0.5);
            }, 2600);

            this.later(() => {
                this.overlay.classList.add("is-warping");
                this.setProgress(75);
                this.setStatus("APPROACHING DESTINATION...");
                this.playTone(520, 0.25);
            }, 3900);

            this.later(() => {
                this.land(destination, description);
            }, 5200);

            return true;
        },

        land(destinationName, description) {
            if (!this.overlay) return;

            this.clearTimers();

            this.overlay.classList.remove(
                "is-activating",
                "is-travelling",
                "is-warping"
            );

            this.overlay.classList.add("is-landed");

            this.setProgress(100);
            this.setStatus("LANDED SUCCESSFULLY");

            this.destination.textContent =
                (destinationName || "DESTINATION").toUpperCase();

            this.destinationDescription.textContent =
                description || "Your exploration is ready to begin.";

            this.overlay.querySelector(".tt-cinematic-title").textContent =
                "WELCOME TO YOUR DESTINATION";

            this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
                "A new chapter of discovery begins now.";

            this.overlay.querySelector(".tt-destination").style.display = "";

            this.playTone(660, 0.4);

            this.later(() => {
                this.close();
            }, 2600);
        },

        setProgress(value) {
            if (!this.overlay) return;

            const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

            if (this.progress) {
                this.progress.style.width = safeValue + "%";
            }

            const number = this.overlay.querySelector(".tt-progress-number");

            if (number) {
                number.textContent = Math.round(safeValue) + "%";
            }
        },

        setStatus(message) {
            if (this.status) {
                this.status.textContent = message;
            }
        },

        setError(message) {
            if (!this.overlay) return;

            this.clearTimers();

            this.overlay.classList.remove(
                "is-activating",
                "is-travelling",
                "is-warping"
            );

            this.overlay.classList.add("is-error", "is-active");

            this.setStatus(message || "TIME SYSTEM ERROR");
            this.overlay.querySelector(".tt-cinematic-title").textContent =
                "JOURNEY INTERRUPTED";

            this.overlay.querySelector(".tt-cinematic-subtitle").textContent =
                "Please try again.";
        },

        toggleSound() {
            this.soundEnabled = !this.soundEnabled;

            const button =
                this.overlay.querySelector(".tt-sound-toggle");

            button.textContent = this.soundEnabled
                ? "SOUND: ON"
                : "SOUND: OFF";

            button.setAttribute(
                "aria-pressed",
                String(this.soundEnabled)
            );

            if (this.soundEnabled) {
                this.playTone(440, 0.15);
            }
        },

        playTone(frequency, duration) {
            if (!this.soundEnabled) return;

            try {
                const AudioContext =
                    window.AudioContext || window.webkitAudioContext;

                if (!AudioContext) return;

                if (!this.audioContext) {
                    this.audioContext = new AudioContext();
                }

                if (this.audioContext.state === "suspended") {
                    this.audioContext.resume();
                }

                const oscillator =
                    this.audioContext.createOscillator();

                const gain = this.audioContext.createGain();

                oscillator.type = "sine";
                oscillator.frequency.value = frequency;

                gain.gain.setValueAtTime(
                    0.0001,
                    this.audioContext.currentTime
                );

                gain.gain.exponentialRampToValueAtTime(
                    0.12,
                    this.audioContext.currentTime + 0.03
                );

                gain.gain.exponentialRampToValueAtTime(
                    0.0001,
                    this.audioContext.currentTime + duration
                );

                oscillator.connect(gain);
                gain.connect(this.audioContext.destination);

                oscillator.start();
                oscillator.stop(
                    this.audioContext.currentTime + duration + 0.05
                );
            } catch (error) {
                console.warn("Cinematic sound unavailable:", error);
            }
        },

        close() {
            if (!this.overlay) return;

            this.clearTimers();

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
                if (this.overlay) {
                    this.overlay.classList.remove("is-exiting");
                }
            }, 700);
        }
    };

    // Public controller for other JavaScript files.
    window.TimeTravelCinematic = {
        showWelcome: () => Cinematic.showWelcome(),
        startTravel: (destination, description) =>
            Cinematic.startTravel(destination, description),
        land: (destination, description) =>
            Cinematic.land(destination, description),
        setProgress: value => Cinematic.setProgress(value),
        setStatus: message => Cinematic.setStatus(message),
        setError: message => Cinematic.setError(message),
        close: () => Cinematic.close(),
        toggleSound: () => Cinematic.toggleSound()
    };

    // Initialize after the page DOM is ready.
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            Cinematic.init();
        });
    } else {
        Cinematic.init();
    }

})();
