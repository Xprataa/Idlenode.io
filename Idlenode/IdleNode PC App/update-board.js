(() => {
  const STORAGE_KEY = "idlenode-ai-updates-v1";
  const form = document.getElementById("updateForm");
  const feed = document.getElementById("updateFeed");
  const count = document.getElementById("updateCount");
  const status = document.getElementById("updateFormStatus");
  const sampleUpdates = [{
    id: "sample-update-1",
    project: "English language assistant",
    type: "Model update",
    headline: "A model update is being prepared",
    details: "This sample notice shows how developers can tell users about model changes, new capabilities, or a release timeline.",
    author: "IdleNode demo team",
    createdAt: new Date().toISOString(),
    sample: true
  }];
  let updates = loadUpdates();

  function loadUpdates() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(saved)) return saved.filter((item) => item && typeof item === "object").slice(0, 100);
    } catch (_) { /* keep the example card available when storage is blocked */ }
    return sampleUpdates.slice();
  }

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently posted";
    return date.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function visibleUpdates() {
    const app = window.IdleNodeApp;
    const profile = app && app.currentProfile();
    if (!app || app.currentRole() !== "developer") return updates;
    if (!profile || profile.role !== "developer") return [];
    return updates.filter((update) => update.authorEmail && update.authorEmail.toLowerCase() === profile.email.toLowerCase());
  }

  function render() {
    if (!feed) return;
    feed.replaceChildren();
    const visible = visibleUpdates();
    const number = visible.length;
    if (count) count.textContent = number + (number === 1 ? " UPDATE" : " UPDATES");
    if (!number) {
      const profile = window.IdleNodeApp && window.IdleNodeApp.currentProfile();
      const isDeveloper = window.IdleNodeApp && window.IdleNodeApp.currentRole() === "developer";
      feed.append(makeNode("article", "panel update-empty", isDeveloper && profile && profile.role === "developer" ? "Your projects have no updates yet. Post an update about one of your own AI projects." : isDeveloper ? "Create or sign in with a Developer account to view your own projects." : "There are no AI updates yet. Check back when a developer posts a change."));
      return;
    }
    visible.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).forEach((update) => {
      const card = makeNode("article", "panel update-card");
      const header = makeNode("div", "update-card-header");
      const tags = makeNode("div", "update-tags");
      tags.append(makeNode("span", "update-type", update.type || "AI update"));
      if (update.sample) tags.append(makeNode("span", "update-sample-tag", "SAMPLE"));
      header.append(tags, makeNode("time", "update-date", dateLabel(update.createdAt)));
      const project = makeNode("p", "update-project", update.project || "AI project");
      const headline = makeNode("h3", "update-headline", update.headline || "Project update");
      const details = makeNode("p", "update-details", update.details || "");
      const footer = makeNode("div", "update-card-footer");
      let mark = makeNode("span", "update-author-mark", "✳");
      const authorProfile = update.authorEmail && window.IdleNodeProfileStore ? window.IdleNodeProfileStore.getProfile("developer", update.authorEmail) : null;
      if (authorProfile && authorProfile.avatar) {
        mark = makeNode("img", "update-author-image");
        mark.src = authorProfile.avatar;
        mark.alt = "AI project icon";
      }
      footer.append(mark, makeNode("span", "update-author", "Posted by " + (update.author || "AI developer")));
      card.append(header, project, headline, details, footer);
      feed.append(card);
    });
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const profile = window.IdleNodeApp && window.IdleNodeApp.currentProfile();
    const projectName = String(data.get("project") || "").trim();
    const ownedProjects = profile && window.IdleNodeProjects ? window.IdleNodeProjects.getProjects(profile) : [];
    const matchingProject = ownedProjects.find((project) => project.name.toLowerCase() === projectName.toLowerCase());
    if (!profile || profile.role !== "developer" || !matchingProject) {
      if (status) status.textContent = "Add one of your own AI projects in the project panel before posting its update.";
      return;
    }
    const update = {
      id: "update-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      project: projectName,
      type: String(data.get("type") || "Model update"),
      headline: String(data.get("headline") || "").trim(),
      details: String(data.get("details") || "").trim(),
      author: profile && profile.username ? profile.username : "IdleNode developer",
      authorEmail: profile && profile.role === "developer" ? profile.email : "",
      createdAt: new Date().toISOString(),
      sample: false
    };
    updates.unshift(update);
    render();
    let saved = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updates.slice(0, 100)));
      saved = true;
    } catch (_) { /* keep the post in this page session */ }
    window.dispatchEvent(new CustomEvent("idlenode:update-posted", { detail: update }));
    form.reset();
    if (status) status.textContent = saved ? "Posted to this browser’s preview board." : "Posted for this session; browser storage is unavailable.";
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    updates = loadUpdates();
    render();
  });
  window.addEventListener("idlenode:role-change", render);
  window.addEventListener("idlenode:profile-change", render);
  window.addEventListener("idlenode:signout", render);
  window.addEventListener("idlenode:profile-change", render);

  render();
})();
