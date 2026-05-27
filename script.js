(function () {
  "use strict";

  const CHECKLIST_KEY = "pathway-checklist-v1";

  const navToggle = document.getElementById("nav-toggle");
  const siteNav = document.getElementById("site-nav");
  const researchSearch = document.getElementById("research-search");
  const researchGrid = document.getElementById("research-grid");
  const guidelineSearch = document.getElementById("guideline-search");
  const guidelinesList = document.getElementById("guidelines-list");
  const expandAllBtn = document.getElementById("expand-all");
  const collapseAllBtn = document.getElementById("collapse-all");
  const startupChecklistEl = document.getElementById("startup-checklist");
  const checklistProgress = document.getElementById("checklist-progress");
  const resetChecklistBtn = document.getElementById("reset-checklist");

  function initNav() {
    if (!navToggle || !siteNav) return;

    navToggle.addEventListener("click", () => {
      const open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });

    const sections = document.querySelectorAll("main section[id]");
    const navLinks = siteNav.querySelectorAll('a[href^="#"]');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((a) => {
            a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
  }

  function filterCards(input, container, cardSelector) {
    if (!input || !container) return;
    const q = input.value.trim().toLowerCase();

    container.querySelectorAll(cardSelector).forEach((card) => {
      const tags = (card.dataset.tags || "").toLowerCase();
      const text = card.textContent.toLowerCase();
      const match = !q || tags.includes(q) || text.includes(q);
      card.classList.toggle("is-hidden", !match);
    });
  }

  function renderGuidelines() {
    if (!guidelinesList || typeof GUIDELINE_PILLARS === "undefined") return;

    guidelinesList.innerHTML = GUIDELINE_PILLARS.map((pillar) => {
      const items = pillar.items
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");

      return `
        <article class="guideline-card" data-pillar="${pillar.id}" id="pillar-${pillar.id}">
          <button type="button" class="guideline-card__toggle" aria-expanded="false" aria-controls="body-${pillar.id}">
            <span class="guideline-card__title">${escapeHtml(pillar.title)}</span>
            <span class="guideline-card__summary">${escapeHtml(pillar.summary)}</span>
            <span class="guideline-card__chevron" aria-hidden="true"></span>
          </button>
          <div class="guideline-card__body" id="body-${pillar.id}" hidden>
            <ol class="guideline-items">${items}</ol>
          </div>
        </article>
      `;
    }).join("");

    guidelinesList.querySelectorAll(".guideline-card__toggle").forEach((btn) => {
      btn.addEventListener("click", () => toggleCard(btn));
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toggleCard(btn, forceOpen) {
    const bodyId = btn.getAttribute("aria-controls");
    const body = document.getElementById(bodyId);
    if (!body) return;

    const open = forceOpen !== undefined ? forceOpen : btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    body.hidden = !open;
    btn.closest(".guideline-card")?.classList.toggle("is-open", open);
  }

  function setAllGuidelines(open) {
    guidelinesList?.querySelectorAll(".guideline-card__toggle").forEach((btn) => {
      toggleCard(btn, open);
    });
  }

  function filterGuidelines() {
    if (!guidelineSearch || !guidelinesList) return;
    const q = guidelineSearch.value.trim().toLowerCase();

    guidelinesList.querySelectorAll(".guideline-card").forEach((card) => {
      const text = card.textContent.toLowerCase();
      const match = !q || text.includes(q);
      card.classList.toggle("is-hidden", !match);
      if (match && q) {
        const btn = card.querySelector(".guideline-card__toggle");
        if (btn) toggleCard(btn, true);
      }
    });
  }

  function loadChecklistState() {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveChecklistState(state) {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  function renderStartupChecklist() {
    if (!startupChecklistEl || typeof STARTUP_CHECKLIST === "undefined") return;

    const state = loadChecklistState();

    startupChecklistEl.innerHTML = STARTUP_CHECKLIST.map((label, i) => {
      const id = `check-${i}`;
      const checked = Boolean(state[id]);
      return `
        <li>
          <label>
            <input type="checkbox" id="${id}" data-check-id="${id}" ${checked ? "checked" : ""}>
            <span>${escapeHtml(label)}</span>
          </label>
        </li>
      `;
    }).join("");

    startupChecklistEl.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.addEventListener("change", () => {
        const s = loadChecklistState();
        s[input.dataset.checkId] = input.checked;
        saveChecklistState(s);
        updateChecklistProgress();
      });
    });

    updateChecklistProgress();
  }

  function updateChecklistProgress() {
    if (!checklistProgress || typeof STARTUP_CHECKLIST === "undefined") return;
    const state = loadChecklistState();
    const total = STARTUP_CHECKLIST.length;
    const done = Object.values(state).filter(Boolean).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    checklistProgress.textContent = `${done} of ${total} complete (${pct}%)`;
  }

  function init() {
    renderGuidelines();

    initNav();

    researchSearch?.addEventListener("input", () => {
      filterCards(researchSearch, researchGrid, ".church-card");
    });

    guidelineSearch?.addEventListener("input", filterGuidelines);
    expandAllBtn?.addEventListener("click", () => setAllGuidelines(true));
    collapseAllBtn?.addEventListener("click", () => setAllGuidelines(false));

    renderStartupChecklist();

    resetChecklistBtn?.addEventListener("click", () => {
      if (!confirm("Reset all checklist items?")) return;
      localStorage.removeItem(CHECKLIST_KEY);
      renderStartupChecklist();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
