(() => {
  const STORAGE_KEY = "idlenode-notifications-v1";
  const UPDATE_KEY = "idlenode-ai-updates-v1";
  const button = document.getElementById("notificationButton");
  const panel = document.getElementById("notificationPanel");
  const badge = document.getElementById("notificationBadge");
  const list = document.getElementById("notificationList");
  const markAllButton = document.getElementById("markAllNotificationsRead");
  const sampleNotice = {
    id: "preview-board-ready",
    title: "AI updates are ready",
    body: "A sample model update is available on the AI updates page.",
    createdAt: new Date().toISOString(),
    read: false,
    sample: true
  };
  let notifications = loadNotifications();
  let seenUpdateIds = getStoredUpdateIds();

  function loadNotifications() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(saved)) return saved.filter((item) => item && typeof item === "object").slice(0, 80);
    } catch (_) { /* use a session preview if local storage is unavailable */ }
    return [sampleNotice];
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, 80)));
    } catch (_) { /* notifications remain visible for this session */ }
  }

  function getStoredUpdateIds() {
    try {
      const updates = JSON.parse(localStorage.getItem(UPDATE_KEY) || "[]");
      return new Set(Array.isArray(updates) ? updates.filter((item) => item && item.id).map((item) => item.id) : []);
    } catch (_) { return new Set(); }
  }

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently";
    return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function render() {
    if (!list) return;
    const unread = notifications.filter((item) => !item.read).length;
    if (badge) {
      badge.hidden = unread === 0;
      badge.textContent = unread > 9 ? "9+" : String(unread);
    }
    list.replaceChildren();
    if (!notifications.length) {
      list.append(makeNode("p", "notification-empty", "You’re up to date. New AI notices will appear here."));
      if (markAllButton) markAllButton.hidden = true;
      return;
    }
    if (markAllButton) markAllButton.hidden = unread === 0;
    notifications.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).forEach((item) => {
      const row = makeNode("button", "notification-item" + (item.read ? " is-read" : " is-unread"));
      row.type = "button";
      const top = makeNode("span", "notification-item-top");
      top.append(makeNode("strong", "notification-title", item.title || "AI update"), makeNode("time", "notification-date", dateLabel(item.createdAt)));
      row.append(top, makeNode("span", "notification-body", item.body || "Open AI updates to see more."));
      if (item.sample) row.append(makeNode("span", "notification-sample", "PREVIEW"));
      row.addEventListener("click", () => {
        notifications = notifications.map((notice) => notice.id === item.id ? { ...notice, read: true } : notice);
        persist();
        render();
        closePanel();
        window.IdleNodeApp?.navigate("updates");
      });
      list.append(row);
    });
  }

  function openPanel() {
    if (!panel) return;
    panel.hidden = false;
    if (button) button.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    if (!panel) return;
    panel.hidden = true;
    if (button) button.setAttribute("aria-expanded", "false");
  }

  function addUpdateNotification(update) {
    if (!update || !update.id || update.sample || notifications.some((item) => item.id === "update:" + update.id)) return;
    notifications.unshift({
      id: "update:" + update.id,
      title: "AI update · " + (update.project || "New project"),
      body: update.headline || "A developer posted an update.",
      createdAt: update.createdAt || new Date().toISOString(),
      read: false,
      sample: false
    });
    notifications = notifications.slice(0, 80);
    persist();
    render();
  }

  button?.addEventListener("click", () => panel.hidden ? openPanel() : closePanel());
  markAllButton?.addEventListener("click", () => {
    notifications = notifications.map((item) => ({ ...item, read: true }));
    persist();
    render();
  });
  document.addEventListener("click", (event) => {
    if (panel && !panel.hidden && !event.target.closest(".notification-wrap")) closePanel();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closePanel(); });
  window.addEventListener("idlenode:update-posted", (event) => {
    const update = event.detail;
    if (update) seenUpdateIds.add(update.id);
    addUpdateNotification(update);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      notifications = loadNotifications();
      render();
    } else if (event.key === UPDATE_KEY) {
      let updates = [];
      try { updates = JSON.parse(event.newValue || "[]"); } catch (_) { updates = []; }
      if (Array.isArray(updates)) updates.forEach((update) => {
        if (update && update.id && !seenUpdateIds.has(update.id)) {
          seenUpdateIds.add(update.id);
          addUpdateNotification(update);
        }
      });
    }
  });

  render();
})();
