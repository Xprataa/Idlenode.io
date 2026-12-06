(() => {
  const PROFILES_KEY = "idlenode-local-profiles-v1";
  const SESSION_KEY = "idlenode-remembered-session-v1";
  const memoryProfiles = {};
  let memorySession = null;

  function profileId(role, email) {
    return String(role || "user") + ":" + String(email || "").trim().toLowerCase();
  }

  function readProfiles() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILES_KEY) || "{}");
      if (saved && typeof saved === "object") return saved;
    } catch (_) { /* use in-memory preview state when storage is unavailable */ }
    return memoryProfiles;
  }

  function saveProfile(profile) {
    const clean = {
      role: profile.role === "developer" ? "developer" : "user",
      email: String(profile.email || "").trim(),
      username: String(profile.username || "").trim(),
      country: String(profile.country || ""),
      currency: String(profile.currency || ""),
      avatar: String(profile.avatar || ""),
      avatarType: profile.role === "developer" ? "ai-icon" : "personal",
      contactPhone: profile.role === "developer" ? String(profile.contactPhone || "") : "",
      aiInformation: profile.role === "developer" ? String(profile.aiInformation || "") : ""
    };
    const profiles = readProfiles();
    profiles[profileId(clean.role, clean.email)] = clean;
    Object.assign(memoryProfiles, profiles);
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
      return { profile: clean, persistent: true };
    } catch (_) {
      return { profile: clean, persistent: false };
    }
  }

  function getProfile(role, email) {
    const profile = readProfiles()[profileId(role, email)] || null;
    if (!profile) return null;
    const expectedAvatarType = profile.role === "developer" ? "ai-icon" : "personal";
    if (profile.avatarType !== expectedAvatarType) {
      // Older developer demo profiles may have used a personal photo. Start with the AI mark instead.
      if (profile.role === "developer" && !profile.avatarType) profile.avatar = "";
      profile.avatarType = expectedAvatarType;
      saveProfile(profile);
    }
    return profile;
  }

  function saveRememberedSession(role, email, remember) {
    if (!remember) {
      memorySession = null;
      try { localStorage.removeItem(SESSION_KEY); } catch (_) { /* in-memory state is cleared too */ }
      return false;
    }
    memorySession = { role: role === "developer" ? "developer" : "user", email: String(email || "").trim() };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(memorySession));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getRememberedSession() {
    try {
      const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (saved && (saved.role === "user" || saved.role === "developer") && saved.email) return saved;
    } catch (_) { /* fall back to in-memory state */ }
    return memorySession;
  }

  function clearRememberedSession() {
    memorySession = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (_) { /* ignore blocked storage */ }
  }

  async function photoToDataUrl(file) {
    if (!file) return "";
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) throw new Error("Choose a PNG, JPEG, or WebP image.");
    if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");

    let source;
    let cleanup = () => {};
    if (typeof createImageBitmap === "function") {
      source = await createImageBitmap(file);
      cleanup = () => source.close?.();
    } else {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      source = await new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("The selected picture could not be opened."));
        image.src = objectUrl;
      });
      cleanup = () => URL.revokeObjectURL(objectUrl);
    }

    try {
      const side = Math.min(source.width, source.height);
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser cannot prepare a profile picture.");
      context.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, 256, 256);
      return canvas.toDataURL("image/jpeg", 0.82);
    } finally {
      cleanup();
    }
  }

  window.IdleNodeProfileStore = Object.freeze({ saveProfile, getProfile, saveRememberedSession, getRememberedSession, clearRememberedSession, photoToDataUrl });
})();
