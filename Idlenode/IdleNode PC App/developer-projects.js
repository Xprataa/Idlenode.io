(() => {
  const STORAGE_KEY = "idlenode-developer-projects-v1";
  const memoryDatabase = {};
  const listNode = document.getElementById("developerProjectList");
  const countNode = document.getElementById("ownedProjectCount");
  let database = readDatabase();

  function readDatabase() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved && typeof saved === "object" && !Array.isArray(saved)) return saved;
    } catch (_) { /* use session-only project data if storage is blocked */ }
    return memoryDatabase;
  }

  function writeDatabase() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
      return true;
    } catch (_) {
      Object.assign(memoryDatabase, database);
      return false;
    }
  }

  function profileKey(profile) {
    return profile && profile.role === "developer" ? String(profile.email || "").trim().toLowerCase() : "";
  }

  function getProjects(profile) {
    const key = profileKey(profile);
    return key && Array.isArray(database[key]) ? database[key] : [];
  }

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function saveProjects(profile, projects) {
    const key = profileKey(profile);
    if (!key) return false;
    database = readDatabase();
    database[key] = projects;
    return writeDatabase();
  }

  function formatHourlyRate(project) {
    const rate = Number(project.cashRatePerHour);
    if (!Number.isFinite(rate) || rate <= 0) return "Rate not set";
    const allowedCurrencies = ["EUR", "USD", "GBP", "RON"];
    const currency = allowedCurrencies.includes(project.cashCurrency) ? project.cashCurrency : "EUR";
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(rate) + "/hr";
    } catch (_) {
      return currency + " " + rate.toFixed(2) + "/hr";
    }
  }

  function getSampleTrainerCount(project) {
    const savedCount = Number(project.sampleTrainerCount);
    if (Number.isFinite(savedCount) && savedCount >= 0) return savedCount;
    const earlierCount = Number(project.participantCount);
    return Number.isFinite(earlierCount) && earlierCount > 0 ? earlierCount : 24;
  }

  function render() {
    if (!listNode || !window.IdleNodeApp) return;
    const profile = window.IdleNodeApp.currentProfile();
    const projects = getProjects(profile);
    const number = projects.length;
    if (countNode) countNode.textContent = number + (number === 1 ? " PROJECT" : " PROJECTS");
    const projectMetric = document.getElementById("developerProjectMetric");
    if (projectMetric) projectMetric.textContent = String(number);
    const trainingMetric = document.getElementById("developerTrainingCount");
    if (trainingMetric) trainingMetric.innerHTML = projects.reduce((total, project) => total + (project.active ? getSampleTrainerCount(project) : 0), 0) + " <small>people</small>";
    listNode.replaceChildren();
    if (profile && profile.role !== "developer") {
      listNode.append(makeNode("div", "owned-project-empty", "Create or sign in with a Developer account to manage your own AI projects."));
      return;
    }
    if (!number) {
      listNode.append(makeNode("div", "owned-project-empty", "You have no local AI projects yet. Add one below to see it in this private project panel."));
      return;
    }
    projects.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()).forEach((project) => {
      const card = makeNode("article", "owned-project-card" + (project.active ? " is-running" : " is-paused"));
      const top = makeNode("div", "owned-project-top");
      const category = makeNode("span", "owned-project-category", project.category || "AI project");
      const state = makeNode("span", "owned-project-status", project.active ? "ACTIVE PREVIEW" : "SHUT DOWN");
      top.append(category, state);
      const title = makeNode("h3", "owned-project-title", project.name || "Untitled AI");
      const purpose = makeNode("p", "owned-project-purpose", project.purpose || "No project description added.");
      const meta = makeNode("div", "owned-project-meta");
      const activeTrainers = project.active ? getSampleTrainerCount(project) : 0;
      meta.append(makeNode("span", "owned-project-count", activeTrainers + (activeTrainers === 1 ? " sample person training" : " sample people training")));
      const rewardKind = project.rewardType === "cash" ? "cash" : "points";
      meta.append(makeNode("span", "owned-project-contract", rewardKind === "points" ? "Reward · Points" : "Cash payback · " + formatHourlyRate(project)));
      const footer = makeNode("div", "owned-project-footer");
      const note = makeNode("small", "owned-project-note", "Project state only · no AI workload is running in this preview.");
      const toggle = makeNode("button", project.active ? "button button-outline project-shutdown" : "button button-quiet project-shutdown", project.active ? "Shut down AI" : "Restart AI");
      toggle.type = "button";
      toggle.addEventListener("click", () => toggleProject(project.id));
      footer.append(note, toggle);
      card.append(top, title, purpose, meta, footer);
      listNode.append(card);
    });
  }

  function toggleProject(projectId) {
    const profile = window.IdleNodeApp.currentProfile();
    const projects = getProjects(profile).map((project) => project.id === projectId ? { ...project, active: !project.active, updatedAt: new Date().toISOString() } : project);
    saveProjects(profile, projects);
    render();
  }

  function addFromForm(formData) {
    const profile = window.IdleNodeApp && window.IdleNodeApp.currentProfile();
    if (!profile || profile.role !== "developer") return null;
    const rewardType = String(formData.get("rewardType") || "points") === "cash" ? "cash" : "points";
    const project = {
      id: "project-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      name: String(formData.get("name") || "").trim(),
      category: String(formData.get("category") || "AI project"),
      purpose: String(formData.get("purpose") || "").trim(),
      rewardType,
      cashRatePerHour: rewardType === "cash" ? Number(formData.get("cashRatePerHour")) : null,
      cashCurrency: rewardType === "cash" ? String(formData.get("cashCurrency") || "EUR") : "",
      sampleTrainerCount: 24,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const projects = getProjects(profile).slice();
    projects.push(project);
    saveProjects(profile, projects);
    render();
    return project;
  }

  window.IdleNodeProjects = Object.freeze({ addFromForm, render, getProjects });
  window.addEventListener("idlenode:role-change", render);
  window.addEventListener("idlenode:profile-change", render);
  window.addEventListener("idlenode:signout", render);
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    database = readDatabase();
    render();
  });
  render();
})();
