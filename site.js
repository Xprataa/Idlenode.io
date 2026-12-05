(() => {
  const toastNode = document.getElementById("toast");
  let toastTimer;

  function showToast(message) {
    if (!toastNode) return;
    toastNode.textContent = message;
    toastNode.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastNode.classList.remove("show"), 3600);
  }

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  menuToggle?.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    mainNav?.classList.toggle("is-open", open);
  });
  mainNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
    mainNav.classList.remove("is-open");
  }));

  document.querySelectorAll("[data-project-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.projectFilter;
      document.querySelectorAll("[data-project-filter]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      document.querySelectorAll(".project-card[data-category]").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    });
  });

  function marketplaceKey() {
    let identity = "demo";
    try {
      const session = JSON.parse(localStorage.getItem("idlenode-remembered-session-v1") || "null");
      if (session && session.role === "user" && session.email) identity = session.email.trim().toLowerCase();
    } catch (_) { /* use the browser's anonymous sample account */ }
    return "idlenode-marketplace-v1:" + identity;
  }

  function readMarketState() {
    try {
      const value = JSON.parse(localStorage.getItem(marketplaceKey()) || "null");
      if (value && Number.isFinite(Number(value.points)) && Array.isArray(value.activity)) {
        return { points: Math.max(0, Math.floor(Number(value.points))), activity: value.activity.slice(-50) };
      }
    } catch (_) { /* keep a usable local preview if storage is unavailable */ }
    return { points: 2450, activity: [] };
  }

  function pointsText(points) {
    return Number(points || 0).toLocaleString();
  }

  function updateMarket() {
    const state = readMarketState();
    const balance = document.getElementById("pointsBalance");
    if (balance) balance.textContent = pointsText(state.points);
    const count = document.getElementById("activityCount");
    if (count) count.textContent = String(state.activity.length);
    document.querySelectorAll(".redeem-button").forEach((button) => {
      const cost = Number(button.dataset.cost || 0);
      const available = state.points >= cost;
      button.disabled = !available;
      button.classList.toggle("unavailable", !available);
      button.textContent = available ? "Redeem sample  ↗" : "Need " + pointsText(cost - state.points) + " more points";
    });
    renderActivity(state.activity);
  }

  function renderActivity(activity) {
    const list = document.getElementById("activityList");
    if (!list) return;
    list.replaceChildren();
    if (!activity.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = "<span>✦</span><strong>No activity yet</strong><p>Redeem a sample reward to see it appear here.</p>";
      list.append(empty);
      return;
    }
    activity.slice().reverse().forEach((item) => {
      const row = document.createElement("div");
      row.className = "activity-row";
      const marker = document.createElement("span");
      marker.className = "activity-row-icon";
      marker.textContent = "✦";
      const copy = document.createElement("div");
      copy.className = "activity-row-copy";
      const name = document.createElement("strong");
      name.textContent = item.name || item.reward || "Sample reward";
      const date = document.createElement("small");
      const parsed = item.redeemedAt ? new Date(item.redeemedAt) : null;
      date.textContent = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleString() : "Demo redemption";
      copy.append(name, date);
      const amount = document.createElement("b");
      amount.textContent = "−" + pointsText(item.cost) + " pts";
      row.append(marker, copy, amount);
      list.append(row);
    });
  }

  document.querySelectorAll("[data-market-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.marketTab;
      document.querySelectorAll("[data-market-tab]").forEach((tab) => {
        const active = tab === button;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      document.getElementById("offersPanel")?.toggleAttribute("hidden", target !== "offers");
      document.getElementById("activityPanel")?.toggleAttribute("hidden", target !== "activity");
    });
  });

  document.querySelectorAll("[data-reward-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.rewardFilter;
      document.querySelectorAll("[data-reward-filter]").forEach((chip) => {
        const active = chip === button;
        chip.classList.toggle("active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
      document.querySelectorAll(".reward-card[data-reward-type]").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.rewardType !== filter;
      });
    });
  });

  document.querySelectorAll(".redeem-button").forEach((button) => {
    button.addEventListener("click", () => {
      const state = readMarketState();
      const cost = Number(button.dataset.cost || 0);
      if (cost <= 0 || state.points < cost) {
        showToast("You need more points for this sample reward.");
        return;
      }
      state.points -= cost;
      state.activity.push({ name: button.dataset.reward || "Sample reward", cost, redeemedAt: new Date().toISOString() });
      state.activity = state.activity.slice(-50);
      try { localStorage.setItem(marketplaceKey(), JSON.stringify(state)); } catch (_) { /* the current render still reflects the sample redemption */ }
      updateMarket();
      showToast("Sample redemption saved here. No real reward was issued.");
    });
  });

  const developerForm = document.getElementById("developerForm");
  const developerStatus = document.getElementById("developerStatus");
  if (developerForm) {
    try {
      const saved = JSON.parse(localStorage.getItem("idlenode-website-developer-profile-v1") || "null");
      if (saved) Object.entries(saved).forEach(([name, value]) => {
        const field = developerForm.elements.namedItem(name);
        if (field && typeof value === "string") field.value = value;
      });
    } catch (_) { /* form remains available for this visit */ }
    developerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!developerForm.reportValidity()) return;
      const draft = Object.fromEntries(new FormData(developerForm).entries());
      try {
        localStorage.setItem("idlenode-website-developer-profile-v1", JSON.stringify(draft));
        if (developerStatus) developerStatus.textContent = "Your developer profile draft is saved in this browser only. To contact the team, continue to Customer Service.";
        showToast("Developer profile draft saved on this device.");
      } catch (_) {
        if (developerStatus) developerStatus.textContent = "The browser could not save this draft. No information has been sent.";
      }
    });
  }

  document.getElementById("supportForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const status = document.getElementById("supportStatus");
    if (status) status.textContent = "Message draft prepared in this browser. This preview does not send it to the team.";
    showToast("Your message is ready as a local preview; it was not sent.");
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }), { threshold: 0.08 });
    document.querySelectorAll(".section-intro,.step-row,.project-card,.update-card,.faq-list details").forEach((node) => {
      node.classList.add("reveal");
      observer.observe(node);
    });
  }

  updateMarket();
})();
