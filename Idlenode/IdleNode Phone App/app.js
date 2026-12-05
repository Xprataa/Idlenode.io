(() => {
  const body = document.body;
  const params = new URLSearchParams(window.location.search);
  const deviceMode = params.get("device");
  if (deviceMode === "phone") body.classList.add("mode-phone");
  if (deviceMode === "desktop") body.classList.add("mode-desktop");

  const userLabel = "User";
  const developerLabel = "Developer";
  const pages = Array.from(document.querySelectorAll("[data-page]"));
  const navButtons = Array.from(document.querySelectorAll("[data-nav]"));
  const titleNode = document.getElementById("pageTitle");
  const titleMap = { overview: "Overview", projects: "AI projects", updates: "AI updates", earnings: "Balance & earnings", device: "Device controls", help: "Help & answers", profile: "Profile" };
  let activeRole = "user";
  let activeProfile = null;
  let toastTimer;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3000);
  }

  function navigate(page) {
    if (page === "device" && activeRole !== "user") page = "projects";
    if (!titleMap[page]) return;
    pages.forEach((section) => section.classList.toggle("active", section.dataset.page === page));
    navButtons.forEach((button) => {
      const active = button.dataset.nav === page;
      button.classList.toggle("active", active);
      if (button.hasAttribute("aria-current")) button.setAttribute("aria-current", active ? "page" : "false");
    });
    if (titleNode) titleNode.textContent = titleMap[page];
    if (page === "profile") window.dispatchEvent(new CustomEvent("idlenode:open-profile", { detail: { profile: activeProfile, role: activeRole } }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  navButtons.forEach((button) => button.addEventListener("click", () => navigate(button.dataset.nav)));

  function setRole(role) {
    activeRole = role === "developer" ? "developer" : "user";
    document.querySelectorAll(".role-choice").forEach((button) => {
      const selected = button.dataset.role === activeRole;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    document.querySelectorAll("[data-user-content]").forEach((node) => { node.hidden = activeRole !== "user"; });
    document.querySelectorAll("[data-developer-content]").forEach((node) => { node.hidden = activeRole !== "developer"; });
    document.querySelectorAll("[data-show-role]").forEach((node) => { node.hidden = node.dataset.showRole !== activeRole; });
    const projectCount = document.getElementById("projectCount");
    if (projectCount) projectCount.textContent = activeRole === "developer" ? "06" : "05";
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("active", chip.dataset.filter === "all"));
    document.querySelectorAll(".project-card[data-category]").forEach((card) => card.classList.remove("filtered-out"));
    document.querySelectorAll(".role-choice").forEach((button) => {
      button.setAttribute("aria-label", (button.dataset.role === "developer" ? developerLabel : userLabel) + " mode");
    });
    window.dispatchEvent(new CustomEvent("idlenode:role-change", { detail: { role: activeRole } }));
    if (activeRole === "developer" && document.querySelector('[data-page="device"].active')) navigate("projects");
  }

  function initials(name) {
    const parts = String(name || "IdleNode").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "IN";
  }

  function renderProfile(profile) {
    const name = profile && profile.username ? profile.username : "IdleNode preview";
    const isDeveloper = Boolean(profile && profile.role === "developer");
    const hasAvatar = Boolean(profile && profile.avatar);
    const email = profile && profile.email ? profile.email : "Local demo workspace";
    const initialNode = document.getElementById("navAvatarInitials");
    const imageNode = document.getElementById("navAvatarImage");
    const nameNode = document.getElementById("navProfileName");
    const emailNode = document.getElementById("navProfileEmail");
    if (nameNode) nameNode.textContent = name;
    if (emailNode) emailNode.textContent = email;
    if (initialNode) {
      initialNode.textContent = isDeveloper ? "✳" : initials(name);
      initialNode.classList.toggle("ai-avatar", isDeveloper && !hasAvatar);
      initialNode.hidden = hasAvatar;
    }
    if (imageNode) {
      if (hasAvatar) imageNode.src = profile.avatar;
      else imageNode.removeAttribute("src");
      imageNode.alt = isDeveloper ? "AI project icon" : "Profile picture";
      imageNode.hidden = !hasAvatar;
    }
  }

  document.querySelectorAll(".role-choice").forEach((button) => button.addEventListener("click", () => setRole(button.dataset.role)));
  setRole(activeRole);
  document.querySelectorAll("[data-open-studio]").forEach((button) => button.addEventListener("click", () => {
    setRole("developer");
    navigate("projects");
    window.setTimeout(() => document.getElementById("creatorStudio")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }));
  document.getElementById("newProjectTop")?.addEventListener("click", () => {
    window.setTimeout(() => document.getElementById("creatorStudio")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((chip) => chip.classList.toggle("active", chip === button));
      document.querySelectorAll(".project-card[data-category]").forEach((card) => {
        card.classList.toggle("filtered-out", filter !== "all" && card.dataset.category !== filter);
      });
    });
  });

  const exampleRewardTerms = new Map([
    ["English language assistant", { kind: "points" }],
    ["Object recognition", { kind: "cash", amount: 0.28, currency: "EUR" }],
    ["English speech recognition", { kind: "points" }],
    ["Specialist AI tutor", { kind: "cash", amount: 0.45, currency: "EUR" }],
    ["Image descriptions", { kind: "points" }]
  ]);
  document.querySelectorAll(".project-card[data-category]").forEach((card) => {
    const projectName = card.querySelector("h3")?.textContent.trim() || "AI project";
    const reward = exampleRewardTerms.get(projectName) || { kind: "points" };
    card.dataset.rewardKind = reward.kind;
    const rewardRow = document.createElement("div");
    rewardRow.className = "project-meta project-reward-meta";
    const rewardLabel = document.createElement("span");
    rewardLabel.textContent = "Reward type";
    const rewardValue = document.createElement("strong");
    rewardValue.className = "reward-type-pill " + (reward.kind === "points" ? "is-points" : "is-cash");
    rewardValue.textContent = reward.kind === "points" ? "Points" : "Cash payback · " + formatHourlyRate(reward.amount, reward.currency);
    rewardRow.append(rewardLabel, rewardValue);
    const action = card.querySelector("[data-project-info]");
    if (action) {
      card.insertBefore(rewardRow, action);
      if (action.firstChild && action.firstChild.nodeType === Node.TEXT_NODE) action.firstChild.nodeValue = "Preview reward ";
      else action.prepend(document.createTextNode("Preview reward "));
    }
  });

  function formatHourlyRate(amount, currency) {
    const rate = Number(amount);
    if (!Number.isFinite(rate) || rate <= 0) return "Rate not set";
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(rate) + "/hr";
    } catch (_) {
      return (currency || "EUR") + " " + rate.toFixed(2) + "/hr";
    }
  }

  function showRewardPreview(card) {
    const projectName = card.querySelector("h3")?.textContent.trim() || "AI project";
    const description = card.querySelector(":scope > p")?.textContent.trim() || "Sample project reward preview.";
    const isPoints = card.dataset.rewardKind === "points";
    const label = document.getElementById("earnedTodayLabel");
    const icon = document.getElementById("earnedTodayIcon");
    const amount = document.getElementById("earnedTodayValue");
    const delta = document.getElementById("earnedTodayDelta");
    const caption = document.getElementById("earnedTodayCaption");
    const sessionAmount = document.getElementById("sessionRewardAmount");
    const sessionCaption = document.getElementById("sessionRewardCaption");
    const sessionNote = document.getElementById("sessionRewardNote");
    const sessionTitle = document.getElementById("sessionRewardSummaryTitle");
    const sessionCopy = document.getElementById("sessionRewardSummaryCopy");
    const currentProject = document.getElementById("currentSampleProject");
    const currentDescription = document.getElementById("currentSampleDescription");

    if (label) label.textContent = isPoints ? "POINTS EARNED TODAY" : "EST. EARNED TODAY";
    if (icon) icon.textContent = isPoints ? "✦" : "€";
    if (amount) {
      amount.replaceChildren(document.createTextNode(isPoints ? "420 " : "€1.84"));
      if (isPoints) {
        const unit = document.createElement("small");
        unit.textContent = "pts";
        amount.append(unit);
      }
    }
    if (delta) delta.textContent = isPoints ? "+120 pts" : "+ €0.42";
    if (caption) caption.textContent = (isPoints ? "sample points · " : "sample cash · ") + projectName;
    if (sessionAmount) sessionAmount.textContent = isPoints ? "+18 pts" : "+ €0.18";
    if (sessionCaption) sessionCaption.textContent = isPoints ? "points from your sample session" : "cash from your sample session";
    if (sessionNote) sessionNote.textContent = isPoints ? "Points are separate from cash." : "Other cash terms stay private.";
    if (sessionTitle) sessionTitle.textContent = isPoints ? "Points reward" : "Cash payback";
    if (sessionCopy) sessionCopy.textContent = isPoints
      ? "This AI uses points in the preview. Cash payback appears per hour on its project card; bonuses and other terms stay private."
      : "Your own cash total appears here. The hourly rate is shown on the project card; bonuses and other terms stay private.";
    if (currentProject) currentProject.textContent = projectName;
    if (currentDescription) currentDescription.textContent = description;
    showToast("Reward preview set to " + (isPoints ? "points" : "cash") + " for " + projectName + ". No live AI job is running.");
  }

  document.querySelectorAll("[data-project-info]").forEach((button) => {
    button.addEventListener("click", () => showRewardPreview(button.closest(".project-card")));
  });

  document.querySelectorAll(".toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const on = !toggle.classList.contains("is-on");
      toggle.classList.toggle("is-on", on);
      toggle.setAttribute("aria-checked", String(on));
      if (toggle.id === "sharingToggle") updateSharingStatus(on);
    });
  });

  function updateSharingStatus(on) {
    const modeText = document.getElementById("deviceModeText");
    const status = document.getElementById("networkStatus");
    const substatus = document.getElementById("networkSubstatus");
    const badge = document.querySelector(".device-badge");
    if (modeText) modeText.textContent = on ? "Enabled · demo" : "Paused";
    if (status) status.textContent = on ? "Sharing enabled in demo" : "Your device is paused";
    if (substatus) substatus.textContent = on ? "Selected limits are shown below · no compute runs" : "Turn it on when you want to explore the settings";
    if (badge) badge.classList.toggle("sharing", on);
    showToast(on ? "Demo sharing enabled. No device work is running." : "Sharing paused in this demo.");
  }

  const resourceSlider = document.getElementById("resourceSlider");
  const resourceValue = document.getElementById("resourceValue");
  if (resourceSlider && resourceValue) {
    const updateResource = () => {
      const value = Number(resourceSlider.value);
      resourceValue.textContent = value + "%";
      const percent = ((value - Number(resourceSlider.min)) / (Number(resourceSlider.max) - Number(resourceSlider.min))) * 100;
      resourceSlider.style.background = "linear-gradient(90deg, #789e47 0%, var(--lime) " + percent + "%, #2a342c " + percent + "%, #2a342c 100%)";
    };
    resourceSlider.addEventListener("input", updateResource);
    updateResource();
  }

  document.querySelectorAll("[data-tip]").forEach((button) => {
    let tooltip;
    const close = () => { if (tooltip) tooltip.remove(); tooltip = null; };
    const open = () => {
      close();
      tooltip = document.createElement("span");
      tooltip.className = "tooltip-pop";
      tooltip.textContent = button.dataset.tip;
      document.body.appendChild(tooltip);
      const rect = button.getBoundingClientRect();
      const left = Math.min(window.innerWidth - 235, Math.max(12, rect.left - 100));
      tooltip.style.left = left + "px";
      tooltip.style.top = Math.min(window.innerHeight - 80, rect.bottom + 8) + "px";
    };
    button.addEventListener("mouseenter", open);
    button.addEventListener("focus", open);
    button.addEventListener("mouseleave", close);
    button.addEventListener("blur", close);
    button.addEventListener("click", () => tooltip ? close() : open());
  });

  const guideBackdrop = document.getElementById("guideBackdrop");
  const guideTitle = document.getElementById("guideTitle");
  const guideCopy = document.getElementById("guideCopy");
  const guideLabel = document.getElementById("guideStepLabel");
  const guideDots = Array.from(document.querySelectorAll(".guide-dot"));
  const userGuideSteps = [
    { title: "Your power, at a glance.", copy: "The overview shows sample compute, the projects people ask for, and an example of what you could earn." },
    { title: "See what’s in demand.", copy: "AI projects groups examples by language, images, and audio. AI updates shows developer release notes and model changes." },
    { title: "Set your own limits.", copy: "Choose when a device may help and how much capacity it could use. You stay in control of participation." },
    { title: "Follow your rewards.", copy: "Balance keeps your cash and points totals separate. Project cards show hourly cash payback; bonuses and other terms remain private." }
  ];
  const developerGuideSteps = [
    { title: "Your developer overview.", copy: "See your private project count and the people training your AI when live network data is connected." },
    { title: "Manage your AI projects.", copy: "Open AI projects to add, pause, or restart your own projects. Other developers’ projects stay out of your workspace." },
    { title: "Post project updates.", copy: "Share model changes and availability on AI updates. Rates and bonuses stay in private contracts." }
  ];
  let guideSteps = userGuideSteps;
  let guideStep = 0;

  function openGuide() {
    guideSteps = activeRole === "developer" ? developerGuideSteps : userGuideSteps;
    guideDots.forEach((dot, index) => { dot.hidden = index >= guideSteps.length; });
    guideStep = 0;
    renderGuideStep();
    if (guideBackdrop) guideBackdrop.hidden = false;
  }

  function closeGuide() {
    if (guideBackdrop) guideBackdrop.hidden = true;
    try { localStorage.setItem("idlenode-guide-seen", "yes"); } catch (_) { /* local file previews can block storage */ }
  }

  function renderGuideStep() {
    const current = guideSteps[guideStep];
    if (guideTitle) guideTitle.textContent = current.title;
    if (guideCopy) guideCopy.textContent = current.copy;
    if (guideLabel) guideLabel.textContent = String(guideStep + 1).padStart(2, "0") + " / " + String(guideSteps.length).padStart(2, "0");
    guideDots.forEach((dot, index) => dot.classList.toggle("active", index === guideStep));
    const next = document.getElementById("guideNext");
    if (next) next.innerHTML = guideStep === guideSteps.length - 1 ? "Got it <span>✓</span>" : "Next <span>→</span>";
  }

  const nextGuide = document.getElementById("guideNext");
  if (nextGuide) nextGuide.addEventListener("click", () => {
    if (guideStep < guideSteps.length - 1) { guideStep += 1; renderGuideStep(); }
    else closeGuide();
  });
  document.getElementById("guideClose")?.addEventListener("click", closeGuide);
  document.getElementById("guideSkip")?.addEventListener("click", closeGuide);
  document.getElementById("replayGuide")?.addEventListener("click", openGuide);
  document.querySelector(".help-open")?.addEventListener("click", openGuide);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && guideBackdrop && !guideBackdrop.hidden) closeGuide(); });

  document.getElementById("payoutButton")?.addEventListener("click", () => showToast("Payout setup will be available when a real account is connected."));
  document.getElementById("historyInfo")?.addEventListener("click", () => showToast("This page shows sample personal activity. Hourly cash rates appear on project cards; bonus terms stay private."));

  const projectForm = document.getElementById("projectForm");
  if (projectForm) {
    const rewardTypeSelect = projectForm.elements.rewardType;
    const cashRateField = document.getElementById("cashRateField");
    const cashRateInput = projectForm.elements.cashRatePerHour;
    const syncCashRateField = () => {
      const isCash = rewardTypeSelect && rewardTypeSelect.value === "cash";
      if (cashRateField) cashRateField.hidden = !isCash;
      if (cashRateInput) cashRateInput.required = Boolean(isCash);
    };
    rewardTypeSelect?.addEventListener("change", syncCashRateField);
    syncCashRateField();
  }
  if (projectForm) projectForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!projectForm.reportValidity()) return;
    const formData = new FormData(projectForm);
    const savedProject = window.IdleNodeProjects && window.IdleNodeProjects.addFromForm(formData);
    if (!savedProject) {
      showToast("Use a Developer account to add a project to your private panel.");
      return;
    }
    projectForm.reset();
    showToast("Added to your private project panel. No AI workload is running.");
  });

  try {
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  } catch (_) { /* service workers are optional in a local preview */ }

  window.IdleNodeApp = {
    enter(role, profile) {
      const session = window.IdleNodeProfileStore && window.IdleNodeProfileStore.getRememberedSession();
      activeProfile = profile || (session && window.IdleNodeProfileStore.getProfile(session.role, session.email)) || null;
      setRole(role);
      renderProfile(activeProfile);
      body.classList.add("authenticated");
      navigate("overview");
      let guideSeen = false;
      try { guideSeen = localStorage.getItem("idlenode-guide-seen") === "yes"; } catch (_) { /* keep the guide available */ }
      if (!guideSeen) window.setTimeout(openGuide, 450);
    },
    signOut() {
      if (guideBackdrop && !guideBackdrop.hidden) closeGuide();
      if (window.IdleNodeProfileStore) window.IdleNodeProfileStore.clearRememberedSession();
      activeProfile = null;
      renderProfile(null);
      body.classList.remove("authenticated");
      window.dispatchEvent(new Event("idlenode:signout"));
    },
    currentProfile() { return activeProfile; },
    setProfile(profile) {
      if (!profile || !activeProfile) return null;
      const saved = window.IdleNodeProfileStore.saveProfile({ ...activeProfile, ...profile, role: activeProfile.role });
      activeProfile = saved.profile;
      renderProfile(activeProfile);
      window.dispatchEvent(new CustomEvent("idlenode:profile-change", { detail: { profile: activeProfile, persistent: saved.persistent } }));
      return saved;
    },
    currentRole() { return activeRole; },
    navigate(page) { navigate(page); }
  };

  document.getElementById("signOutButton")?.addEventListener("click", () => window.IdleNodeApp.signOut());
  window.setTimeout(() => body.classList.add("app-ready"), 1250);
})();

