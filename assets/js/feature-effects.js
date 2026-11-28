
/* ==========================================
   TIMETRAVEL AI — FEATURE EFFECTS ENGINE
   Individual animations for every feature
========================================== */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  // Add animation styles dynamically
  function addFeatureStyles() {
    if ($("featureEffectsStyles")) return;

    const style = document.createElement("style");
    style.id = "featureEffectsStyles";

    style.textContent = `
      .fx-element {
        position:relative;
        transition:transform .35s ease, filter .35s ease;
      }

      .fx-element:hover {
        transform:translateY(-5px);
        filter:drop-shadow(0 8px 14px rgba(25,190,220,.18));
      }

      .fx-glow {
        animation:fxGlow 2.5s ease-in-out infinite alternate;
      }

      @keyframes fxGlow {
        from { filter:drop-shadow(0 0 3px rgba(25,223,245,.2)); }
        to { filter:drop-shadow(0 0 13px rgba(25,223,245,.65)); }
      }

      .fx-float {
        animation:fxFloat 3.5s ease-in-out infinite;
      }

      @keyframes fxFloat {
        0%,100% { transform:translateY(0); }
        50% { transform:translateY(-9px); }
      }

      .fx-spin {
        animation:fxSpin 12s linear infinite;
      }

      @keyframes fxSpin {
        to { transform:rotate(360deg); }
      }

      .fx-pulse {
        animation:fxPulse 1.8s ease-in-out infinite;
      }

      @keyframes fxPulse {
        0%,100% { transform:scale(1); opacity:.8; }
        50% { transform:scale(1.08); opacity:1; }
      }

      .fx-correct {
        animation:fxCorrect .45s ease;
      }

      @keyframes fxCorrect {
        0% { transform:scale(.92); }
        65% { transform:scale(1.07); }
        100% { transform:scale(1); }
      }

      .fx-shake {
        animation:fxShake .35s ease;
      }

      @keyframes fxShake {
        0%,100% { transform:translateX(0); }
        25% { transform:translateX(-5px); }
        75% { transform:translateX(5px); }
      }

      .fx-page {
        animation:fxPage .55s ease both;
      }

      @keyframes fxPage {
        from { opacity:0; transform:translateY(15px) rotate(-1deg); }
        to { opacity:1; transform:translateY(0) rotate(0); }
      }

      .fx-ripple {
        position:relative;
        overflow:hidden;
      }

      .fx-ripple::after {
        content:"";
        position:absolute;
        width:10px;
        height:10px;
        left:50%;
        top:50%;
        border-radius:50%;
        background:rgba(25,223,245,.25);
        transform:translate(-50%,-50%) scale(0);
        opacity:0;
        pointer-events:none;
      }

      .fx-ripple:active::after {
        animation:fxRipple .55s ease-out;
      }

      @keyframes fxRipple {
        0% { transform:translate(-50%,-50%) scale(0); opacity:.8; }
        100% { transform:translate(-50%,-50%) scale(22); opacity:0; }
      }

      .fx-atom {
        position:relative;
        display:inline-flex;
        align-items:center;
        justify-content:center;
      }

      .fx-atom::before,
      .fx-atom::after {
        content:"";
        position:absolute;
        width:150%;
        height:65%;
        border:1px solid rgba(25,190,220,.55);
        border-radius:50%;
        pointer-events:none;
      }

      .fx-atom::before { transform:rotate(35deg); }
      .fx-atom::after { transform:rotate(-35deg); }

      .fx-typing::after {
        content:"";
        display:inline-block;
        width:6px;
        height:1em;
        margin-left:4px;
        vertical-align:middle;
        background:currentColor;
        animation:fxCursor .8s steps(2) infinite;
      }

      @keyframes fxCursor {
        50% { opacity:0; }
      }

      @media (prefers-reduced-motion:reduce) {
        .fx-element,
        .fx-glow,
        .fx-float,
        .fx-spin,
        .fx-pulse,
        .fx-correct,
        .fx-shake,
        .fx-page {
          animation:none !important;
          transition:none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // Apply an animation to an element
  function animate(element, className) {
    if (!element) return;

    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);

    if (className !== "fx-glow" &&
        className !== "fx-float" &&
        className !== "fx-spin" &&
        className !== "fx-pulse") {
      element.addEventListener("animationend", () => {
        element.classList.remove(className);
      }, { once: true });
    }
  }

  // Add visual effects to feature icons
  function setupFeatureIcons() {
    const selectors = [
      ".feature-icon",
      ".atom-icon",
      ".book-icon"
    ];

    document.querySelectorAll(selectors.join(",")).forEach((icon, index) => {
      icon.classList.add("fx-element");

      if (index % 3 === 0) icon.classList.add("fx-float");
      else if (index % 3 === 1) icon.classList.add("fx-glow");
      else icon.classList.add("fx-pulse");
    });
  }

  // Quiz Arena effects
  function setupQuizEffects() {
    document.querySelectorAll(
      ".quiz-option, .answer-option, .quiz-card"
    ).forEach(option => {
      option.classList.add("fx-ripple");
    });

    document.querySelectorAll(
      ".correct, .answer-correct"
    ).forEach(item => animate(item, "fx-correct"));

    document.querySelectorAll(
      ".incorrect, .answer-wrong"
    ).forEach(item => animate(item, "fx-shake"));
  }

  // Study Room effects
  function setupStudyEffects() {
    document.querySelectorAll(
      ".study-card, .study-panel, .lesson-card"
    ).forEach(card => {
      card.classList.add("fx-element");
    });

    document.querySelectorAll(
      ".book-icon, .study-icon"
    ).forEach(icon => {
      icon.classList.add("fx-float");
    });
  }

  // Notes Studio effects
  function setupNotesEffects() {
    document.querySelectorAll(
      ".note-card, .note-item, .saved-note"
    ).forEach(note => {
      note.classList.add("fx-page");
    });
  }

  // Science Lab effects
  function setupScienceEffects() {
    document.querySelectorAll(
      ".atom-icon, .science-icon, .molecule-icon"
    ).forEach(atom => {
      atom.classList.add("fx-atom", "fx-glow");
    });
  }

  // Project Studio effects
  function setupProjectEffects() {
    document.querySelectorAll(
      ".project-card, .project-panel"
    ).forEach(project => {
      project.classList.add("fx-element");
    });
  }

  // Language Lab effects
  function setupLanguageEffects() {
    document.querySelectorAll(
      ".language-card, .language-icon"
    ).forEach(item => {
      item.classList.add("fx-float");
    });
  }

  // Career Hub effects
  function setupCareerEffects() {
    document.querySelectorAll(
      ".career-card, .career-panel"
    ).forEach(card => {
      card.classList.add("fx-element");
    });
  }

  // Run all feature effects
  function refresh() {
    setupFeatureIcons();
    setupQuizEffects();
    setupStudyEffects();
    setupNotesEffects();
    setupScienceEffects();
    setupProjectEffects();
    setupLanguageEffects();
    setupCareerEffects();
  }

  // Observe dynamically created content
  function observeChanges() {
    if (!("MutationObserver" in window)) return;

    const observer = new MutationObserver(() => {
      refresh();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Public controls
  window.TimeTravelFeatureEffects = {
    refresh,
    animate,
    correct: element => animate(element, "fx-correct"),
    incorrect: element => animate(element, "fx-shake"),
    float: element => animate(element, "fx-float"),
    glow: element => animate(element, "fx-glow"),
    pulse: element => animate(element, "fx-pulse")
  };

  function initialize() {
    addFeatureStyles();
    refresh();
    observeChanges();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, {
      once: true
    });
  } else {
    initialize();
  }

})();
