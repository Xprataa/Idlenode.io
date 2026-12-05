(() => {
  const nav = window.navigator;
  const catalog = Array.isArray(window.IdleNodePhoneCatalog) ? window.IdleNodePhoneCatalog : [];
  const picker = document.getElementById("phoneFamilySelect");
  const isDesktopApp = document.body.classList.contains("mode-desktop");
  const detectButton = document.getElementById("detectDeviceButton");
  let autoOptimize = true;
  let batteryManager = null;
  let lastSignals = { cores: 0, memory: 0, saveData: false, charging: null };

  const deviceTitle = document.getElementById("detectedDeviceTitle");
  if (deviceTitle && isDesktopApp) deviceTitle.textContent = "Computer specs & optimization";

  if (picker) {
    const groups = new Map();
    catalog.forEach((profile, index) => {
      if (!groups.has(profile.brand)) {
        const group = document.createElement("optgroup");
        group.label = profile.brand;
        groups.set(profile.brand, group);
        picker.appendChild(group);
      }
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = profile.family;
      groups.get(profile.brand).appendChild(option);
    });
  }

  function getPlatform(hints) {
    if (hints.platform) return hints.platform;
    const ua = nav.userAgent || "";
    if (/android/i.test(ua)) return "Android";
    if (/iphone|ipad|ipod/i.test(ua)) return "iOS / iPadOS";
    if (/windows/i.test(ua)) return "Windows";
    if (/macintosh|mac os/i.test(ua)) return "macOS";
    if (/linux/i.test(ua)) return "Linux";
    return nav.platform || "Platform not shared";
  }

  function getBrowserName(ua, hints) {
    const brands = Array.isArray(hints.brands) ? hints.brands.map((entry) => entry.brand).join(" ") : "";
    const text = (brands + " " + ua).toLowerCase();
    if (/edg\//.test(text) || /microsoft edge/.test(text)) return "Edge";
    if (/opr\//.test(text) || /opera/.test(text)) return "Opera";
    if (/firefox\//.test(text)) return "Firefox";
    if (/crios\//.test(text)) return "Chrome on iOS";
    if (/chrome\//.test(text) || /google chrome/.test(text)) return "Chrome";
    if (/safari\//.test(text)) return "Safari";
    return "Browser not identified";
  }

  function getAndroidModelFromUA(ua) {
    const match = ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]+)?(?:;|\))/i);
    if (!match) return "";
    const candidate = match[1].trim();
    if (candidate.length < 3 || /^(wv|mobile|tablet)$/i.test(candidate)) return "";
    return candidate;
  }

  function findFamily(model, ua, mobile) {
    const text = (String(model || "") + " " + String(ua || "")).toLowerCase();
    const match = catalog.find((entry) => entry.terms.some((term) => text.includes(term.toLowerCase())));
    if (match) return match;
    if (mobile && /android/i.test(text)) return catalog.find((entry) => entry.brand === "Other Android") || null;
    return null;
  }

  function formatNetwork(connection) {
    if (!connection) return "Network detail not shared";
    const exactType = String(connection.type || "").toLowerCase();
    if (exactType === "wifi" || exactType === "ethernet") return exactType === "wifi" ? "Wi-Fi" : "Ethernet";
    if (exactType === "cellular") return "Mobile data";
    if (connection.effectiveType) return connection.effectiveType.toUpperCase() + "-like link";
    return "Network type not shared";
  }

  function updatePowerReadout(connection) {
    const network = formatNetwork(connection);
    const powerValue = batteryManager ? (batteryManager.charging ? "Charging" : "On battery") + " · " + Math.round(batteryManager.level * 100) + "%" : "Charging state not shared";
    const combined = document.getElementById("networkPowerValue");
    if (combined) combined.textContent = network + " · " + powerValue;
    const charger = document.getElementById("chargerFact");
    if (charger) charger.textContent = batteryManager ? (batteryManager.charging ? "Charging" : "On battery") : "Not exposed";
    const wifi = document.getElementById("wifiFact");
    if (wifi) {
      const type = String(connection?.type || "").toLowerCase();
      wifi.textContent = type === "wifi" ? "Connected" : type === "cellular" ? "Mobile data" : "Not exposed";
    }
    const idle = document.getElementById("idleFact");
    if (idle) idle.textContent = "Not exposed";
    lastSignals.charging = batteryManager ? batteryManager.charging : null;
    updateOptimization();
  }

  function updateOptimization() {
    const cores = lastSignals.cores;
    const memory = lastSignals.memory;
    const lowPower = lastSignals.saveData || (cores > 0 && cores <= 4) || (memory > 0 && memory <= 4) || lastSignals.charging === false;
    const highCapacity = !lastSignals.saveData && lastSignals.charging !== false && cores >= 8 && memory >= 8;
    const allUnknown = cores === 0 && memory === 0;
    const profileName = lowPower ? "Efficiency" : highCapacity ? "Performance" : allUnknown ? "Conservative" : "Balanced";
    let suggestedCap = lowPower ? 5 : highCapacity ? 18 : allUnknown ? 7 : 10;
    if (lastSignals.charging === false) suggestedCap = Math.min(suggestedCap, 5);
    const label = document.getElementById("optimizationValue");
    const detail = document.getElementById("optimizationDetail");
    if (label) label.textContent = profileName + " · " + suggestedCap + "% suggested cap";
    if (detail) detail.textContent = "Based on browser-reported CPU, approximate memory, power, and data-saver signals.";
    document.body.classList.toggle("low-power-device", lowPower || allUnknown);
    document.body.classList.toggle("data-saver-device", lastSignals.saveData);
    if (autoOptimize) {
      const slider = document.getElementById("resourceSlider");
      if (slider) {
        slider.value = String(suggestedCap);
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  }

  async function readBattery() {
    if (batteryManager) return batteryManager;
    if (typeof nav.getBattery !== "function") return null;
    try {
      batteryManager = await nav.getBattery();
      const refresh = () => updatePowerReadout(nav.connection || nav.mozConnection || nav.webkitConnection || null);
      batteryManager.addEventListener("chargingchange", refresh);
      batteryManager.addEventListener("levelchange", refresh);
      return batteryManager;
    } catch (_) {
      return null;
    }
  }

  async function detectDevice(includeModel) {
    const userAgent = nav.userAgent || "";
    let hints = {};
    if (nav.userAgentData) {
      hints.mobile = nav.userAgentData.mobile;
      hints.platform = nav.userAgentData.platform;
      hints.brands = nav.userAgentData.brands;
      if (includeModel && typeof nav.userAgentData.getHighEntropyValues === "function") {
        try { hints = Object.assign(hints, await nav.userAgentData.getHighEntropyValues(["model", "platformVersion"])); } catch (_) { /* browser declined detailed hints */ }
      }
    }
    const mobile = typeof hints.mobile === "boolean" ? hints.mobile : /android|iphone|ipad|ipod|mobile/i.test(userAgent);
    const platform = getPlatform(hints);
    const platformNode = document.getElementById("platformValue");
    if (platformNode) platformNode.textContent = platform + " · " + getBrowserName(userAgent, hints);

    const modelHint = String(hints.model || getAndroidModelFromUA(userAgent) || "").trim();
    const family = findFamily(modelHint, userAgent, mobile);
    const modelNode = document.getElementById("deviceModelValue");
    if (modelNode) {
      if (modelHint && family) modelNode.textContent = family.brand + " · " + modelHint;
      else if (modelHint) modelNode.textContent = modelHint;
      else if (family) modelNode.textContent = family.brand + " " + family.family + " · exact model not shared";
      else modelNode.textContent = mobile ? "Phone · model not shared by browser" : platform + " computer";
    }

    if (picker && family) {
      const familyIndex = catalog.indexOf(family);
      if (familyIndex >= 0) picker.value = String(familyIndex);
    }
    const cores = Number(nav.hardwareConcurrency) || 0;
    const memory = Number(nav.deviceMemory) || 0;
    const cpuNode = document.getElementById("cpuValue");
    const memoryNode = document.getElementById("memoryValue");
    const gpuNode = document.getElementById("gpuValue");
    const screenNode = document.getElementById("screenValue");
    if (cpuNode) cpuNode.textContent = cores ? cores + " logical threads" : "Not shared by browser";
    if (memoryNode) memoryNode.textContent = memory ? "≈ " + memory + " GB · coarse estimate" : "Not shared by browser";
    if (gpuNode) gpuNode.textContent = nav.gpu ? "WebGPU available · model hidden" : "GPU model not shared by browser";
    if (screenNode) screenNode.textContent = window.screen ? window.screen.width + " × " + window.screen.height + " CSS px · DPR " + (window.devicePixelRatio || 1) : "Not available";

    const connection = nav.connection || nav.mozConnection || nav.webkitConnection || null;
    lastSignals.cores = cores;
    lastSignals.memory = memory;
    lastSignals.saveData = Boolean(connection && connection.saveData);
    await readBattery();
    updatePowerReadout(connection);

    const badge = document.getElementById("detectBadge");
    if (badge) badge.textContent = includeModel ? (modelHint ? "Model hint read locally" : "Exact model not exposed") : "Basic specs read locally";
    if (includeModel && detectButton) detectButton.innerHTML = "Refresh device reading <span>↻</span>";
  }

  if (detectButton) detectButton.addEventListener("click", () => detectDevice(true));

  const autoToggle = document.getElementById("autoOptimizeToggle");
  if (autoToggle) autoToggle.addEventListener("click", () => {
    autoOptimize = autoToggle.classList.contains("is-on");
    const detail = document.getElementById("optimizationDetail");
    if (detail) detail.textContent = autoOptimize ? "Suggested cap follows browser-reported device signals." : "Suggested cap is paused; adjust the slider yourself.";
    if (autoOptimize) updateOptimization();
  });

  const applyProfile = document.getElementById("applyPhoneProfile");
  if (applyProfile && picker) applyProfile.addEventListener("click", () => {
    const index = Number(picker.value);
    const profile = Number.isInteger(index) ? catalog[index] : null;
    if (!profile) {
      const toast = document.getElementById("toast");
      if (toast) { toast.textContent = "Choose a phone family first."; toast.classList.add("show"); window.setTimeout(() => toast.classList.remove("show"), 2400); }
      return;
    }
    const modelNode = document.getElementById("deviceModelValue");
    const badge = document.getElementById("detectBadge");
    if (modelNode) modelNode.textContent = profile.brand + " " + profile.family + " · family selected";
    if (badge) badge.textContent = "Manual family profile · hardware remains browser-read";
    updateOptimization();
  });

  const connection = nav.connection || nav.mozConnection || nav.webkitConnection || null;
  if (connection && typeof connection.addEventListener === "function") {
    connection.addEventListener("change", () => {
      lastSignals.saveData = Boolean(connection.saveData);
      updatePowerReadout(connection);
    });
  }

  detectDevice(false);
})();
