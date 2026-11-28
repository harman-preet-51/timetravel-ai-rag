
/* TIME TRAVEL AI — SCHOOL & COLLEGE PROFILE */

(() => {
  "use strict";

  const STORAGE_KEY = "ttai_education_profile";

  const getProfile = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch {
      return null;
    }
  };

  const saveProfile = profile => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  };

  function createProfilePage() {
    const nav = document.querySelector("nav");
    const main = document.querySelector("main");

    if (!nav || !main || document.getElementById("page-profile")) return;

    const navButton = document.createElement("button");
    navButton.className = "nav-btn";
    navButton.dataset.page = "profile";
    navButton.textContent = "🎓 My Profile";
    nav.appendChild(navButton);

    navButton.addEventListener("click", () => {
      if (typeof window.showPage === "function") {
        window.showPage("profile");
      }
    });

    main.insertAdjacentHTML("beforeend", `
      <section class="page" id="page-profile">
        <div class="tt-profile">

          <div class="tt-profile-hero">
            <div class="tag">YOUR PERSONAL LEARNING IDENTITY</div>
            <h2>Build Your Learning Profile 🎓</h2>
            <p>
              Tell Zayra about your education. Your explanations,
              examples and practice questions will be adapted
              to your learning level.
            </p>
          </div>

          <div class="tt-profile-card">
            <h3>1. Choose Your Education Level</h3>

            <div class="tt-profile-field">
              <label for="ttEducationType">I AM A</label>
              <select id="ttEducationType">
                <option value="">Select your education type</option>
                <option value="School">School Student</option>
                <option value="College">College Student</option>
              </select>
            </div>
          </div>

          <div class="tt-profile-card" id="ttSchoolFields" hidden>
            <h3>2. School Details</h3>

            <div class="tt-profile-grid">
              <div class="tt-profile-field">
                <label for="ttSchoolClass">YOUR CLASS</label>
                <select id="ttSchoolClass">
                  <option value="">Select class</option>
                  <option>Class 6</option>
                  <option>Class 7</option>
                  <option>Class 8</option>
                  <option>Class 9</option>
                  <option>Class 10</option>
                  <option>Class 11</option>
                  <option>Class 12</option>
                </select>
              </div>

              <div class="tt-profile-field">
                <label for="ttSchoolBoard">BOARD</label>
                <select id="ttSchoolBoard">
                  <option value="">Select board</option>
                  <option>CBSE</option>
                  <option>ICSE</option>
                  <option>State Board</option>
                  <option>Other</option>
                </select>
              </div>

              <div class="tt-profile-field tt-profile-wide">
                <label for="ttSchoolSubjects">YOUR SUBJECTS</label>
                <input id="ttSchoolSubjects"
                  placeholder="Example: Physics, Chemistry, Mathematics, English">
              </div>
            </div>
          </div>

          <div class="tt-profile-card" id="ttCollegeFields" hidden>
            <h3>2. College Details</h3>

            <div class="tt-profile-grid">
              <div class="tt-profile-field">
                <label for="ttCollegeCourse">COURSE</label>
                <select id="ttCollegeCourse">
                  <option value="">Select course</option>
                  <option>B.Tech</option>
                  <option>BCA</option>
                  <option>B.Sc</option>
                  <option>B.Com</option>
                  <option>BA</option>
                  <option>BBA</option>
                  <option>Diploma</option>
                  <option>M.Tech</option>
                  <option>MCA</option>
                  <option>M.Sc</option>
                  <option>Other</option>
                </select>
              </div>

              <div class="tt-profile-field">
                <label for="ttCollegeYear">YEAR</label>
                <select id="ttCollegeYear">
                  <option value="">Select year</option>
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>4th Year</option>
                  <option>5th Year</option>
                </select>
              </div>

              <div class="tt-profile-field">
                <label for="ttCollegeSemester">SEMESTER</label>
                <select id="ttCollegeSemester">
                  <option value="">Select semester</option>
                  <option>Semester 1</option>
                  <option>Semester 2</option>
                  <option>Semester 3</option>
                  <option>Semester 4</option>
                  <option>Semester 5</option>
                  <option>Semester 6</option>
                  <option>Semester 7</option>
                  <option>Semester 8</option>
                  <option>Semester 9</option>
                  <option>Semester 10</option>
                </select>
              </div>

              <div class="tt-profile-field">
                <label for="ttCollegeBranch">BRANCH / SPECIALISATION</label>
                <input id="ttCollegeBranch"
                  placeholder="Example: AI and Machine Learning">
              </div>

              <div class="tt-profile-field tt-profile-wide">
                <label for="ttCollegeSubjects">YOUR SUBJECTS</label>
                <input id="ttCollegeSubjects"
                  placeholder="Example: Python, Mathematics, Physics, C++">
              </div>
            </div>
          </div>

          <div class="tt-profile-card">
            <h3>3. Save Your Learning Profile</h3>
            <div class="tt-profile-summary" id="ttProfileSummary">
              Your education details will appear here after saving.
            </div>

            <button class="tt-profile-save" id="ttSaveProfile">
              SAVE MY LEARNING PROFILE →
            </button>

            <div class="tt-profile-message" id="ttProfileMessage">
              Your learning profile has been saved!
            </div>

            <p class="tt-profile-note">
              Your profile is currently saved in this browser.
              Cloud account syncing will be added later with Supabase.
            </p>
          </div>

        </div>
      </section>
    `);

    const type = document.getElementById("ttEducationType");
    const school = document.getElementById("ttSchoolFields");
    const college = document.getElementById("ttCollegeFields");

    type.addEventListener("change", () => {
      school.hidden = type.value !== "School";
      college.hidden = type.value !== "College";
    });

    document.getElementById("ttSaveProfile")
      .addEventListener("click", saveCurrentProfile);

    loadExistingProfile();
  }

  function saveCurrentProfile() {
    const type = document.getElementById("ttEducationType").value;

    if (!type) {
      alert("Please select School or College first.");
      return;
    }

    let profile;

    if (type === "School") {
      const studentClass = document.getElementById("ttSchoolClass").value;

      if (!studentClass) {
        alert("Please select your class.");
        return;
      }

      profile = {
        type,
        studentClass,
        board: document.getElementById("ttSchoolBoard").value,
        subjects: document.getElementById("ttSchoolSubjects").value.trim()
      };
    } else {
      const course = document.getElementById("ttCollegeCourse").value;
      const year = document.getElementById("ttCollegeYear").value;

      if (!course || !year) {
        alert("Please select your course and year.");
        return;
      }

      profile = {
        type,
        course,
        year,
        semester: document.getElementById("ttCollegeSemester").value,
        branch: document.getElementById("ttCollegeBranch").value.trim(),
        subjects: document.getElementById("ttCollegeSubjects").value.trim()
      };
    }

    saveProfile(profile);
    showProfileSummary(profile);

    const message = document.getElementById("ttProfileMessage");
    message.style.display = "block";
    message.textContent = "✓ Your learning profile has been saved!";
  }

  function showProfileSummary(profile) {
    const summary = document.getElementById("ttProfileSummary");
    if (!summary) return;

    let lines = [];

    if (profile.type === "School") {
      lines = [
        ["Education", "School"],
        ["Class", profile.studentClass],
        ["Board", profile.board],
        ["Subjects", profile.subjects]
      ];
    } else {
      lines = [
        ["Education", "College"],
        ["Course", profile.course],
        ["Year", profile.year],
        ["Semester", profile.semester],
        ["Branch", profile.branch],
        ["Subjects", profile.subjects]
      ];
    }

    summary.innerHTML = lines
      .filter(item => item[1])
      .map(item => `<div><strong>${escapeHTML(item[0])}:</strong> ${escapeHTML(item[1])}</div>`)
      .join("");
  }

  function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function loadExistingProfile() {
    const profile = getProfile();
    if (!profile) return;

    document.getElementById("ttEducationType").value = profile.type;
    document.getElementById("ttEducationType").dispatchEvent(new Event("change"));

    if (profile.type === "School") {
      document.getElementById("ttSchoolClass").value = profile.studentClass || "";
      document.getElementById("ttSchoolBoard").value = profile.board || "";
      document.getElementById("ttSchoolSubjects").value = profile.subjects || "";
    } else {
      document.getElementById("ttCollegeCourse").value = profile.course || "";
      document.getElementById("ttCollegeYear").value = profile.year || "";
      document.getElementById("ttCollegeSemester").value = profile.semester || "";
      document.getElementById("ttCollegeBranch").value = profile.branch || "";
      document.getElementById("ttCollegeSubjects").value = profile.subjects || "";
    }

    showProfileSummary(profile);
  }

  // Add the learner's saved education context to AI tutor requests.
  function connectEducationToAI() {
    if (window.__ttEducationFetchConnected) return;

    const originalFetch = window.fetch.bind(window);

    window.fetch = async function(input, init = {}) {
      const url = typeof input === "string" ? input : input.url;
      const isTutorRequest =
        url.includes("/api/tutor") &&
        init &&
        typeof init.body === "string";

      if (isTutorRequest) {
        const profile = getProfile();

        if (profile) {
          try {
            const data = JSON.parse(init.body);

            const details = profile.type === "School"
              ? `School student, ${profile.studentClass}, ${profile.board || "board not specified"}. Subjects: ${profile.subjects || "not specified"}.`
              : `College student, studying ${profile.course}, ${profile.year}, ${profile.semester || "semester not specified"}, branch: ${profile.branch || "not specified"}. Subjects: ${profile.subjects || "not specified"}.`;

            const instruction =
              `\n\nLEARNER EDUCATION PROFILE: ${details}
Adapt this answer to the learner's exact education level. Use age-appropriate vocabulary, suitable depth, relevant examples and explanations. Do not assume advanced prior knowledge. For school learners, follow their class level. For college learners, use their course and branch context.`;

            data.question = (data.question || "") + instruction;
            init = { ...init, body: JSON.stringify(data) };
          } catch (error) {
            console.warn("Education profile could not be attached:", error);
          }
        }
      }

      return originalFetch(input, init);
    };

    window.__ttEducationFetchConnected = true;
  }

  function start() {
    createProfilePage();
    connectEducationToAI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }

})();
