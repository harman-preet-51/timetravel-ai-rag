
/* ==========================================
   TIMETRAVEL AI — ANIMATION CONTROLLER
   Portal, cinematic transitions & effects
========================================== */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  let portalTimer = null;
  let currentTopic = "";

  // Detect preferred language
  function getLanguage() {
    const selector = $("language") || $("homeLanguage");
    return selector ? selector.value : "en";
  }

  // Speak portal announcement
  function announceJourney(topic) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const hindi = getLanguage().toLowerCase().startsWith("hi");

    const message = hindi
      ? `समय के निर्देशांक तय हो चुके हैं। ${topic} की यात्रा शुरू होने वाली है।`
      : `Temporal coordinates locked. Preparing your journey to ${topic}.`;

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = hindi ? "hi-IN" : "en-IN";
    utterance.rate = 0.94;
    utterance.pitch = 1.05;
    utterance.volume = 0.9;

    window.speechSynthesis.speak(utterance);
  }

  // Show selected topic in portal
  function updatePortalTopic(topic) {
    const label = $("portalLabel");
    if (!label) return;

    label.textContent = topic
      ? `DESTINATION · ${topic.toUpperCase()}`
      : "TIME PORTAL · STANDBY";
  }

  // Activate portal
  function activateJourney(topic, options = {}) {
    if (!topic || !String(topic).trim()) return;

    currentTopic = String(topic).trim();

    const portal = $("portalStage");
    if (!portal) return;

    clearTimeout(portalTimer);

    portal.classList.add("activating");
    updatePortalTopic(currentTopic);

    const notice = $("portalNotice");
    if (notice) {
      notice.textContent = `Temporal coordinates locked: ${currentTopic}`;
      notice.style.display = "block";
    }

    if (options.announce !== false) {
      announceJourney(currentTopic);
    }

    portalTimer = setTimeout(() => {
      portal.classList.remove("activating");
    }, options.duration || 4500);
  }

  // Stop portal animation
  function resetPortal() {
    clearTimeout(portalTimer);

    const portal = $("portalStage");
    if (portal) portal.classList.remove("activating");

    updatePortalTopic("");
  }

  // Cinematic page transition
  function cinematicTransition(callback) {
    const overlay = document.createElement("div");

    overlay.style.cssText = `
      position:fixed;
      inset:0;
      z-index:10000;
      pointer-events:none;
      opacity:0;
      background:
        radial-gradient(circle,
          rgba(25,223,245,.35),
          rgba(57,139,255,.16),
          transparent 75%);
      transition:opacity .45s ease;
    `;

    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.style.opacity = "1";

      setTimeout(() => {
        if (typeof callback === "function") callback();

        overlay.style.opacity = "0";

        setTimeout(() => overlay.remove(), 500);
      }, 450);
    });
  }

  // Floating background particles
  function createWorldParticles() {
    if (document.getElementById("worldParticles")) return;

    const layer = document.createElement("div");
    layer.id = "worldParticles";

    layer.style.cssText = `
      position:fixed;
      inset:0;
      overflow:hidden;
      pointer-events:none;
      z-index:0;
    `;

    for (let i = 0; i < 24; i++) {
      const particle = document.createElement("span");

      const size = Math.random() * 4 + 2;
      const left = Math.random() * 100;
      const delay = Math.random() * 8;
      const duration = Math.random() * 10 + 8;

      particle.style.cssText = `
        position:absolute;
        left:${left}%;
        bottom:-15px;
        width:${size}px;
        height:${size}px;
        border-radius:50%;
        background:rgba(25,190,220,.55);
        box-shadow:0 0 12px rgba(25,190,220,.3);
        animation:worldParticleFloat ${duration}s ${delay}s linear infinite;
      `;

      layer.appendChild(particle);
    }

    document.body.prepend(layer);
  }

  // Add particle animation once
  function addWorldAnimationStyles() {
    if ($("worldAnimationStyles")) return;

    const style = document.createElement("style");
    style.id = "worldAnimationStyles";

    style.textContent = `
      @keyframes worldParticleFloat {
        0% {
          transform:translateY(0) scale(.6);
          opacity:0;
        }
        15% { opacity:.8; }
        80% { opacity:.5; }
        100% {
          transform:translateY(-110vh) scale(1.3);
          opacity:0;
        }
      }

      .cinematic-active {
        filter:brightness(1.12);
      }
    `;

    document.head.appendChild(style);
  }

  // Reveal elements when they enter the screen
  function setupScrollReveal() {
    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach(el => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    elements.forEach(el => observer.observe(el));
  }

  // Connect existing history topic chips
  function connectHistoryChips() {
    document.querySelectorAll("[data-history], [data-event]").forEach(chip => {
      if (chip.dataset.animationConnected) return;
      chip.dataset.animationConnected = "true";

      chip.addEventListener("click", () => {
        const topic = chip.dataset.history || chip.dataset.event;

        if (!topic) return;

        activateJourney(topic);
      });
    });
  }

  // Connect home travel button
  function connectHomeTravel() {
    const button = $("homeTravel");

    if (!button || button.dataset.animationConnected) return;
    button.dataset.animationConnected = "true";

    button.addEventListener("click", () => {
      const input = $("homeEvent");
      if (!input || !input.value.trim()) return;

      activateJourney(input.value.trim(), {
        announce: true,
        duration: 5000
      });
    });
  }

  // Listen for main app navigation
  function connectNavigation() {
    document.querySelectorAll("[data-page]").forEach(button => {
      if (button.dataset.transitionConnected) return;
      button.dataset.transitionConnected = "true";

      button.addEventListener("click", () => {
        document.body.classList.add("cinematic-active");

        setTimeout(() => {
          document.body.classList.remove("cinematic-active");
        }, 500);
      });
    });
  }

  // Public functions for other JS files
  window.TimeTravelAnimations = {
    activateJourney,
    resetPortal,
    cinematicTransition,
    updatePortalTopic,
    createWorldParticles,
    setupScrollReveal
  };

  // Initialise after page loads
  function initialize() {
    addWorldAnimationStyles();
    createWorldParticles();
    setupScrollReveal();
    connectHistoryChips();
    connectHomeTravel();
    connectNavigation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }

})();
