(() => {
  const store = window.IdleNodeProfileStore;
  const roleStep = document.getElementById("roleStep");
  const authStep = document.getElementById("authStep");
  const roleCards = Array.from(document.querySelectorAll("[data-auth-role]"));
  const continueButton = document.getElementById("continueToAuth");
  const backButton = document.getElementById("authBack");
  const loginFields = document.getElementById("loginFields");
  const userSignupFields = document.getElementById("userSignupFields");
  const developerSignupFields = document.getElementById("developerSignupFields");
  const authForm = document.getElementById("authForm");
  const authSuccess = document.getElementById("authSuccess");
  const enterWorkspace = document.getElementById("enterWorkspace");
  const rememberCheckbox = document.getElementById("rememberDevice");
  let selectedRole = "";
  let authMode = "login";
  let pendingDeveloperProfile = null;
  let pendingRemember = true;

  function showError(message) {
    const node = document.getElementById("authError");
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
  }

  function clearError() {
    const node = document.getElementById("authError");
    if (node) node.hidden = true;
  }

  function setBusy(busy) {
    const submit = document.getElementById("authSubmit");
    if (submit) submit.disabled = busy;
  }

  function enter(role, profile, remember) {
    store.saveRememberedSession(role, profile.email, remember);
    window.IdleNodeApp.enter(role, profile);
  }

  function setMode(mode) {
    authMode = mode === "signup" ? "signup" : "login";
    document.querySelectorAll("[data-auth-mode]").forEach((tab) => {
      const active = tab.dataset.authMode === authMode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
    const showUserSignup = authMode === "signup" && selectedRole === "user";
    const showDeveloperSignup = authMode === "signup" && selectedRole === "developer";
    loginFields.hidden = authMode !== "login";
    loginFields.disabled = loginFields.hidden;
    userSignupFields.hidden = !showUserSignup;
    userSignupFields.disabled = userSignupFields.hidden;
    developerSignupFields.hidden = !showDeveloperSignup;
    developerSignupFields.disabled = developerSignupFields.hidden;
    authForm.hidden = false;
    authSuccess.hidden = true;
    clearError();

    const heading = document.getElementById("authHeading");
    const copy = document.getElementById("authCopy");
    const submit = document.getElementById("authSubmit");
    const roleName = selectedRole === "developer" ? "Developer" : "User";
    const roleDisplay = document.getElementById("authRoleName");
    const roleIcon = document.getElementById("authRoleIcon");
    const stepNumber = document.getElementById("authStepNumber");
    const stepCaption = document.getElementById("authStepCaption");
    if (roleDisplay) roleDisplay.textContent = roleName;
    if (roleIcon) roleIcon.textContent = selectedRole === "developer" ? "⌘" : "⌂";
    if (heading) heading.textContent = authMode === "login" ? "Sign in" : "Create your account";
    if (copy) {
      if (authMode === "login") copy.textContent = "Welcome back. Sign in to open your " + roleName.toLowerCase() + " workspace.";
      else if (selectedRole === "developer") copy.textContent = "Add your AI or company details and a way for the IdleNode team to contact you.";
      else copy.textContent = "Create a local demo profile to open your User workspace.";
    }
    if (submit) {
      submit.disabled = false;
      const label = authMode === "login" ? "Sign in to demo" : selectedRole === "developer" ? "Continue with demo details" : "Create demo account";
      submit.innerHTML = label + " <span>→</span>";
    }
    if (stepNumber) stepNumber.textContent = "02";
    if (stepCaption) stepCaption.textContent = authMode === "signup" && selectedRole === "developer" ? "DEVELOPER DETAILS" : "ACCOUNT ACCESS";
  }

  function chooseRole(role) {
    selectedRole = role === "developer" ? "developer" : "user";
    roleCards.forEach((card) => {
      const selected = card.dataset.authRole === selectedRole;
      card.classList.toggle("selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    });
    const developerPortal = document.getElementById("developerPortalCta");
    if (developerPortal) developerPortal.hidden = selectedRole !== "developer";
    continueButton.disabled = false;
  }

  function openAuth(mode) {
    if (!selectedRole) return;
    roleStep.hidden = true;
    authStep.hidden = false;
    setMode(mode);
    window.setTimeout(() => authStep.querySelector("input")?.focus(), 40);
  }

  roleCards.forEach((card) => card.addEventListener("click", () => chooseRole(card.dataset.authRole)));
  continueButton.addEventListener("click", () => openAuth("login"));
  document.getElementById("startDeveloperSignup")?.addEventListener("click", () => {
    chooseRole("developer");
    openAuth("signup");
  });

  backButton.addEventListener("click", () => {
    authStep.hidden = true;
    roleStep.hidden = false;
    setMode("login");
  });

  document.querySelectorAll("[data-auth-mode]").forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.authMode)));

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();
    if (!authForm.reportValidity()) return;
    if (!store) {
      showError("Local profile storage is unavailable in this browser preview.");
      return;
    }

    if (authMode === "login") {
      const email = String(new FormData(authForm).get("loginEmail") || "").trim();
      const profile = store.getProfile(selectedRole, email);
      if (!profile) {
        showError("No local demo profile was found for this role and email. Create an account on this device first.");
        return;
      }
      enter(selectedRole, profile, rememberCheckbox.checked);
      return;
    }

    setBusy(true);
    try {
      const data = new FormData(authForm);
      const isDeveloper = selectedRole === "developer";
      const name = String(data.get(isDeveloper ? "companyName" : "userName") || "").trim();
      const email = String(data.get(isDeveloper ? "contactEmail" : "userEmail") || "").trim();
      const photoFile = data.get(isDeveloper ? "developerProfilePhoto" : "userProfilePhoto");
      const avatar = photoFile && photoFile.size ? await store.photoToDataUrl(photoFile) : "";
      const saved = store.saveProfile({
        role: selectedRole,
        email,
        username: name,
        avatar,
        country: "",
        currency: "",
        contactPhone: isDeveloper ? String(data.get("contactPhone") || "").trim() : "",
        aiInformation: isDeveloper ? String(data.get("aiInformation") || "").trim() : ""
      });

      if (isDeveloper) {
        pendingDeveloperProfile = saved.profile;
        pendingRemember = rememberCheckbox.checked;
        authForm.reset();
        authForm.hidden = true;
        authSuccess.hidden = false;
        const stepCaption = document.getElementById("authStepCaption");
        if (stepCaption) stepCaption.textContent = "LOCAL DEMO PROFILE READY";
      } else {
        enter(selectedRole, saved.profile, rememberCheckbox.checked);
      }
    } catch (error) {
      showError(error && error.message ? error.message : "The profile could not be saved on this device.");
    } finally {
      setBusy(false);
    }
  });

  enterWorkspace.addEventListener("click", () => {
    if (!pendingDeveloperProfile) {
      showError("Create a Developer demo profile first.");
      authSuccess.hidden = true;
      authForm.hidden = false;
      setMode("signup");
      return;
    }
    enter("developer", pendingDeveloperProfile, pendingRemember);
    pendingDeveloperProfile = null;
  });

  window.addEventListener("idlenode:signout", () => {
    selectedRole = "";
    authMode = "login";
    pendingDeveloperProfile = null;
    authForm.reset();
    authForm.hidden = false;
    authSuccess.hidden = true;
    authStep.hidden = true;
    roleStep.hidden = false;
    roleCards.forEach((card) => {
      card.classList.remove("selected");
      card.setAttribute("aria-pressed", "false");
    });
    continueButton.disabled = true;
    setMode("login");
    const stepNumber = document.getElementById("authStepNumber");
    const stepCaption = document.getElementById("authStepCaption");
    if (stepNumber) stepNumber.textContent = "01";
    if (stepCaption) stepCaption.textContent = "CHOOSE YOUR ROLE";
  });

  const remembered = store && store.getRememberedSession();
  if (remembered) {
    const profile = store.getProfile(remembered.role, remembered.email);
    if (profile) window.IdleNodeApp.enter(remembered.role, profile);
    else store.clearRememberedSession();
  }
})();
