
/* ==========================================
   TIMETRAVEL AI — MAIN APP CONTROLLER
   Connects Zayra, animations and feature effects
========================================== */

(() => {
  "use strict";

  const APP = {
    version: "1.0.0",
    initialized: false
  };

  const $ = id => document.getElementById(id);

  // Wait until all page elements are available
  function ready(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback, {
        once: true
      });
    } else {
      callback();
    }
  }

  // Refresh visual effects
  function refreshEffects() {
    if (window.TimeTravelFeatureEffects) {
      window.TimeTravelFeatureEffects.refresh();
    }

    if (window.TimeTravelAnimations) {
      window.TimeTravelAnimations.setupScrollReveal();
    }
  }

  // Zayra assistant controls
  const Zayra = {
    ready() {
      if (window.zayraReady) window.zayraReady();
    },

    listen() {
      if (window.zayraListen) window.zayraListen();
    },

    think() {
      if (window.zayraThink) window.zayraThink();
    },

    speak() {
      if (window.zayraSpeak) window.zayraSpeak();
    }
  };

  // Connect Zayra to browser speech events
  function connectVoiceEvents() {
    if (!("speechSynthesis" in window)) return;

    // Track speech from the existing application
    const originalSpeak = window.speechSynthesis.speak.bind(
      window.speechSynthesis
    );

    if (window.speechSynthesis.__zayraConnected) return;

    window.speechSynthesis.__zayraConnected = true;

    window.speechSynthesis.speak = function (utterance) {
      Zayra.speak();

      utterance.addEventListener("end", () => {
        Zayra.ready();
      });

      utterance.addEventListener("error", () => {
        Zayra.ready();
      });

      return originalSpeak(utterance);
    };
  }

  // Observe navigation and page changes
  function observePages() {
    const pageContainer = document.querySelector("main") ||
      document.body;

    if (!("MutationObserver" in window)) return;

    let refreshPending = false;

    const observer = new MutationObserver(() => {
      if (refreshPending) return;

      refreshPending = true;

      requestAnimationFrame(() => {
        refreshEffects();
        refreshPending = false;
      });
    });

    observer.observe(pageContainer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"]
    });
  }

  // Add smooth interaction to cards
  function connectCards() {
    document.querySelectorAll(
      ".feature-card, .study-card, .project-card, .career-card"
    ).forEach(card => {
      if (card.dataset.appConnected) return;

      card.dataset.appConnected = "true";
      card.classList.add("fx-element");
    });
  }

  // Global keyboard accessibility
  function connectKeyboard() {
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }

        Zayra.ready();
      }
    });
  }

  // Global error reporting
  function connectErrorHandling() {
    window.addEventListener("error", event => {
      console.error(
        "[TimeTravel AI] Application error:",
        event.message
      );
    });

    window.addEventListener("unhandledrejection", event => {
      console.error(
        "[TimeTravel AI] Async error:",
        event.reason
      );
    });
  }

  // Public application controls
  window.TimeTravelApp = {
    version: APP.version,

    refresh: refreshEffects,

    zayra: Zayra,

    journey(topic) {
      if (window.TimeTravelAnimations) {
        window.TimeTravelAnimations.activateJourney(topic);
      }
    },

    resetJourney() {
      if (window.TimeTravelAnimations) {
        window.TimeTravelAnimations.resetPortal();
      }
    },

    status() {
      return {
        initialized: APP.initialized,
        hologram: typeof window.setZayraState === "function",
        animations: !!window.TimeTravelAnimations,
        featureEffects: !!window.TimeTravelFeatureEffects
      };
    }
  };

  // Start application controller
  function initializeApp() {
    if (APP.initialized) return;

    APP.initialized = true;

    connectVoiceEvents();
    connectKeyboard();
    connectErrorHandling();
    connectCards();
    observePages();
    refreshEffects();

    document.documentElement.classList.add(
      "timetravel-app-ready"
    );

    console.log(
      "TimeTravel AI controller initialized — v" + APP.version
    );
  }

  ready(initializeApp);

})();
