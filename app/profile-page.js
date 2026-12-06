(() => {
  const countryCurrency = [
    ["Argentina", "ARS"], ["Australia", "AUD"], ["Austria", "EUR"], ["Bangladesh", "BDT"], ["Belgium", "EUR"],
    ["Brazil", "BRL"], ["Canada", "CAD"], ["Chile", "CLP"], ["China", "CNY"], ["Colombia", "COP"],
    ["Croatia", "EUR"], ["Cyprus", "EUR"], ["Czechia", "CZK"], ["Denmark", "DKK"], ["Egypt", "EGP"],
    ["Estonia", "EUR"], ["Finland", "EUR"], ["France", "EUR"], ["Germany", "EUR"], ["Greece", "EUR"],
    ["Hong Kong", "HKD"], ["Hungary", "HUF"], ["Iceland", "ISK"], ["India", "INR"], ["Indonesia", "IDR"],
    ["Ireland", "EUR"], ["Israel", "ILS"], ["Italy", "EUR"], ["Japan", "JPY"], ["Kenya", "KES"],
    ["Latvia", "EUR"], ["Lithuania", "EUR"], ["Luxembourg", "EUR"], ["Malaysia", "MYR"], ["Malta", "EUR"],
    ["Mexico", "MXN"], ["Netherlands", "EUR"], ["New Zealand", "NZD"], ["Nigeria", "NGN"], ["Norway", "NOK"],
    ["Pakistan", "PKR"], ["Peru", "PEN"], ["Philippines", "PHP"], ["Poland", "PLN"], ["Portugal", "EUR"],
    ["Romania", "RON"], ["Saudi Arabia", "SAR"], ["Serbia", "RSD"], ["Singapore", "SGD"], ["Slovakia", "EUR"],
    ["Slovenia", "EUR"], ["South Africa", "ZAR"], ["South Korea", "KRW"], ["Spain", "EUR"], ["Sweden", "SEK"],
    ["Switzerland", "CHF"], ["Taiwan", "TWD"], ["Thailand", "THB"], ["Turkey", "TRY"], ["Ukraine", "UAH"],
    ["United Arab Emirates", "AED"], ["United Kingdom", "GBP"], ["United States", "USD"], ["Vietnam", "VND"]
  ];
  const currencyNames = {
    AED: "UAE dirham", ARS: "Argentine peso", AUD: "Australian dollar", BDT: "Bangladeshi taka", BRL: "Brazilian real",
    CAD: "Canadian dollar", CHF: "Swiss franc", CLP: "Chilean peso", CNY: "Chinese yuan", COP: "Colombian peso",
    CZK: "Czech koruna", DKK: "Danish krone", EGP: "Egyptian pound", EUR: "Euro", GBP: "British pound",
    HKD: "Hong Kong dollar", HUF: "Hungarian forint", IDR: "Indonesian rupiah", ILS: "Israeli new shekel",
    INR: "Indian rupee", ISK: "Icelandic króna", JPY: "Japanese yen", KES: "Kenyan shilling", KRW: "South Korean won",
    MXN: "Mexican peso", MYR: "Malaysian ringgit", NGN: "Nigerian naira", NOK: "Norwegian krone", NZD: "New Zealand dollar",
    PEN: "Peruvian sol", PHP: "Philippine peso", PKR: "Pakistani rupee", PLN: "Polish złoty", RON: "Romanian leu",
    RSD: "Serbian dinar", SAR: "Saudi riyal", SEK: "Swedish krona", SGD: "Singapore dollar", THB: "Thai baht",
    TRY: "Turkish lira", TWD: "New Taiwan dollar", UAH: "Ukrainian hryvnia", USD: "US dollar", VND: "Vietnamese đồng",
    ZAR: "South African rand"
  };
  const countrySelect = document.getElementById("profileCountry");
  const currencySelect = document.getElementById("profileCurrency");
  const form = document.getElementById("profileForm");
  const usernameInput = document.getElementById("profileUsername");
  const emailInput = document.getElementById("profileEmail");
  const developerPhoneInput = document.getElementById("profileDeveloperPhone");
  const developerInfoInput = document.getElementById("profileAIInformation");
  const photoInput = document.getElementById("profilePhotoInput");
  const photoImage = document.getElementById("profilePhotoImage");
  const photoInitials = document.getElementById("profilePhotoInitials");
  const photoPreview = document.getElementById("profilePhotoPreview");
  const photoEyebrow = document.getElementById("profilePhotoEyebrow");
  const photoTitle = document.getElementById("profilePhotoTitle");
  const photoDescription = document.getElementById("profilePhotoDescription");
  const photoChoose = document.getElementById("profilePhotoChoose");
  const photoRemove = document.getElementById("removeProfilePhoto");
  const status = document.getElementById("profileSaveStatus");
  let pendingAvatar = "";
  let openRole = "user";
  let accountRole = "user";

  function option(value, label) {
    const node = document.createElement("option");
    node.value = value;
    node.textContent = label;
    return node;
  }

  if (countrySelect && currencySelect) {
    countrySelect.replaceChildren(option("", "Choose your country"));
    countryCurrency.forEach(([country]) => countrySelect.append(option(country, country)));
    currencySelect.replaceChildren(option("", "Choose your currency"));
    const codes = [...new Set(countryCurrency.map(([, code]) => code))].sort();
    codes.forEach((code) => currencySelect.append(option(code, code + " · " + (currencyNames[code] || code))));
  }

  function initials(name) {
    return String(name || "IdleNode").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "IN";
  }

  function renderPhoto() {
    const hasPhoto = Boolean(pendingAvatar);
    if (photoImage) {
      if (hasPhoto) photoImage.src = pendingAvatar;
      else photoImage.removeAttribute("src");
      photoImage.hidden = !hasPhoto;
    }
    if (photoInitials) {
      photoInitials.textContent = accountRole === "developer" ? "✳" : initials(usernameInput && usernameInput.value);
      photoInitials.hidden = hasPhoto;
    }
    if (photoPreview) photoPreview.classList.toggle("ai-icon-preview", accountRole === "developer" && !hasPhoto);
  }

  function renderProfile(profile, role) {
    if (!profile) return;
    openRole = role || profile.role || "user";
    accountRole = profile.role === "developer" ? "developer" : "user";
    if (usernameInput) usernameInput.value = profile.username || "";
    if (emailInput) emailInput.value = profile.email || "";
    if (developerPhoneInput) developerPhoneInput.value = profile.contactPhone || "";
    if (developerInfoInput) developerInfoInput.value = profile.aiInformation || "";
    if (countrySelect) countrySelect.value = profile.country || "";
    if (currencySelect) currencySelect.value = profile.currency || "";
    pendingAvatar = profile.avatar || "";
    renderPhoto();
    if (photoEyebrow) photoEyebrow.textContent = accountRole === "developer" ? "AI PROJECT ICON" : "PROFILE PICTURE";
    if (photoTitle) photoTitle.textContent = accountRole === "developer" ? "Your AI’s identity." : "Make it yours.";
    if (photoDescription) photoDescription.textContent = accountRole === "developer" ? "This icon appears as your Developer profile picture. It stays in this browser in the prototype." : "Choose an image from this device. It stays in this browser in the prototype.";
    if (photoChoose) photoChoose.textContent = accountRole === "developer" ? "Choose AI icon" : "Choose picture";
    if (photoRemove) photoRemove.textContent = accountRole === "developer" ? "Remove AI icon" : "Remove picture";
    if (photoImage) photoImage.alt = accountRole === "developer" ? "AI project icon" : "Profile picture";
    const accountName = document.getElementById("profileAccountName");
    const roleValue = document.getElementById("profileRoleValue");
    const rememberValue = document.getElementById("profileRememberValue");
    if (accountName) accountName.textContent = profile.username || "Your account";
    if (roleValue) roleValue.textContent = openRole === "developer" ? "Developer" : "User";
    if (rememberValue) {
      const session = window.IdleNodeProfileStore && window.IdleNodeProfileStore.getRememberedSession();
      const remembered = session && session.role === profile.role && session.email.toLowerCase() === profile.email.toLowerCase();
      rememberValue.textContent = remembered ? "On" : "Off";
    }
    if (status) status.textContent = "";
  }

  countrySelect?.addEventListener("change", () => {
    const match = countryCurrency.find(([country]) => country === countrySelect.value);
    if (match) currencySelect.value = match[1];
  });
  usernameInput?.addEventListener("input", renderPhoto);

  photoInput?.addEventListener("change", async () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    try {
      pendingAvatar = await window.IdleNodeProfileStore.photoToDataUrl(file);
      renderPhoto();
      if (status) status.textContent = accountRole === "developer" ? "AI icon ready. Save your profile to keep this change." : "Picture ready. Save your profile to keep this change.";
    } catch (error) {
      if (status) status.textContent = error && error.message ? error.message : "This picture could not be opened.";
      photoInput.value = "";
    }
  });

  document.getElementById("removeProfilePhoto")?.addEventListener("click", () => {
    pendingAvatar = "";
    if (photoInput) photoInput.value = "";
    renderPhoto();
    if (status) status.textContent = (accountRole === "developer" ? "AI icon" : "Picture") + " removed from this preview. Save your profile to keep the change.";
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const current = window.IdleNodeApp.currentProfile();
    if (!current) {
      if (status) status.textContent = "Sign in to edit a profile.";
      return;
    }
    const result = window.IdleNodeApp.setProfile({
      username: usernameInput.value.trim(),
      country: countrySelect.value,
      currency: currencySelect.value,
      avatar: pendingAvatar,
      contactPhone: accountRole === "developer" && developerPhoneInput ? developerPhoneInput.value.trim() : current.contactPhone || "",
      aiInformation: accountRole === "developer" && developerInfoInput ? developerInfoInput.value.trim() : current.aiInformation || ""
    });
    if (!result) return;
    const accountName = document.getElementById("profileAccountName");
    if (accountName) accountName.textContent = result.profile.username;
    if (status) status.textContent = result.persistent ? "Saved on this device." : "Saved for this session; browser storage is unavailable.";
  });

  document.getElementById("profileSignOut")?.addEventListener("click", () => window.IdleNodeApp.signOut());
  window.addEventListener("idlenode:open-profile", (event) => renderProfile(event.detail && event.detail.profile, event.detail && event.detail.role));
  window.addEventListener("idlenode:role-change", (event) => {
    if (event.detail && event.detail.role) {
      openRole = event.detail.role;
      const roleValue = document.getElementById("profileRoleValue");
      if (roleValue) roleValue.textContent = openRole === "developer" ? "Developer" : "User";
    }
  });
  window.addEventListener("idlenode:profile-change", (event) => {
    if (event.detail && event.detail.profile) renderProfile(event.detail.profile, openRole);
  });
  window.addEventListener("idlenode:signout", () => { pendingAvatar = ""; });
})();
