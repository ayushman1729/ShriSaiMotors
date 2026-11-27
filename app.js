(function () {
  const cfg = window.APP_CONFIG || {};
  const allComments = window.REVIEW_COMMENTS || [];

  // Allow overriding the Google Review URL via ?reviewUrl=... query parameter
  const params = new URLSearchParams(window.location.search);
  const queryReviewUrl = params.get("reviewUrl");
  const targetReviewUrl =
    (queryReviewUrl && queryReviewUrl.trim()) ||
    (cfg.googleReviewUrl && cfg.googleReviewUrl.trim()) ||
    cfg.fallbackMapsUrl;

  // Populate business header
  if (cfg.businessName) {
    document.getElementById("biz-name").textContent = cfg.businessName + " - Hero MotoCorp";
  }
  if (cfg.address) {
    document.getElementById("biz-address").textContent = cfg.address;
  }

  let activeLang = "all";
  let activeCat = "all";
  let selectedId = allComments[0]?.id || null;

  const commentsListEl = document.getElementById("comments-list");
  const commentCountEl = document.getElementById("comment-count");
  const textareaEl = document.getElementById("selected-comment");
  const toastEl = document.getElementById("toast");
  const modalEl = document.getElementById("redirect-modal");
  const openGoogleLinkEl = document.getElementById("open-google-link");

  const CATEGORY_LABELS = {
    sales: "New Bike",
    service: "Servicing",
    staff: "Staff & Support",
    parts: "Genuine Parts",
  };

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // Fallback below
    }
    try {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(temp);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function getFilteredComments() {
    return allComments.filter((item) => {
      const langMatch = activeLang === "all" || item.lang === activeLang;
      const catMatch = activeCat === "all" || item.category === activeCat;
      return langMatch && catMatch;
    });
  }

  function scrollToActionCard() {
    document.querySelector(".bottom-dock")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function selectComment(item) {
    selectedId = item.id;
    textareaEl.value = item.text;
    renderComments();
  }

  function renderComments() {
    const filtered = getFilteredComments();
    commentCountEl.textContent = `${filtered.length} comments`;
    commentsListEl.innerHTML = "";

    if (filtered.length === 0) {
      commentsListEl.innerHTML =
        '<div class="comment-card"><p class="comment-text">No comments in this filter. Try selecting "All".</p></div>';
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement("div");
      card.className = "comment-card" + (item.id === selectedId ? " selected" : "");
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");

      const label = CATEGORY_LABELS[item.category] || item.category;
      const langBadge = item.lang === "hi" ? "हिंदी" : "EN";

      card.innerHTML = `
        <div class="comment-meta">
          <span class="comment-tag">${label} • ${langBadge}</span>
          <span class="select-indicator">${item.id === selectedId ? "✓ Selected" : "Tap to pick"}</span>
        </div>
        <p class="comment-text"></p>
      `;
      card.querySelector(".comment-text").textContent = item.text;

      card.addEventListener("click", () => {
        selectComment(item);
        showToast("Comment selected! Ready to post.");
        scrollToActionCard();
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectComment(item);
        }
      });

      commentsListEl.appendChild(card);
    });
  }

  // Initialize with first comment
  if (allComments.length > 0) {
    textareaEl.value = allComments[0].text;
  }
  renderComments();

  // Language filter buttons
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeLang = btn.dataset.lang;
      renderComments();
    });
  });

  // Category filter pills
  document.querySelectorAll(".cat-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".cat-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeCat = pill.dataset.cat;
      renderComments();
    });
  });

  // Shuffle / Random good comment picker
  document.getElementById("shuffle-btn").addEventListener("click", () => {
    const filtered = getFilteredComments();
    if (!filtered.length) return;
    const pool = filtered.length > 1 ? filtered.filter((c) => c.id !== selectedId) : filtered;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    selectComment(pick);
    showToast("🎲 New comment picked!");
    scrollToActionCard();
  });

  // Bike model chips
  document.querySelectorAll(".bike-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const bike = chip.dataset.bike;
      const current = textareaEl.value.trim();
      if (!current.includes(bike)) {
        textareaEl.value = current ? `${current} (${bike})` : `Great experience with my ${bike} at Shri Sai Motors!`;
        showToast(`Added ${bike}`);
      }
    });
  });

  // Copy only button
  document.getElementById("copy-only-btn").addEventListener("click", async () => {
    const ok = await copyText(textareaEl.value.trim());
    showToast(ok ? "📋 Comment copied!" : "Select & copy the text manually");
  });

  // Main CTA: Copy + Open Google Review
  document.getElementById("submit-review-btn").addEventListener("click", async () => {
    const text = textareaEl.value.trim();
    if (!text) {
      showToast("Please select or write a comment first!");
      return;
    }

    await copyText(text);
    openGoogleLinkEl.href = targetReviewUrl;
    modalEl.classList.remove("hidden");

    // Attempt immediate open in new tab (works directly on user click)
    window.open(targetReviewUrl, "_blank", "noopener,noreferrer");
  });

  document.getElementById("close-modal-btn").addEventListener("click", () => {
    modalEl.classList.add("hidden");
  });
})();
