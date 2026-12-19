(function () {
  "use strict";

  const PROFILE_KEY = "busbuddy-demo-profile-v1";
  const COMFORT_KEY = "busbuddy-eye-comfort-v1";
  const pageInfo = {
    "user-home": { crumb: "OVERVIEW", title: "Welcome to simpler journeys" },
    "user-plan": { crumb: "PLAN A TRIP", title: "Plan your journey" },
    "user-trips": { crumb: "MY JOURNEYS", title: "Your saved journeys" },
    "admin-home": { crumb: "OVERVIEW", title: "Transport operations" },
    "admin-buses": { crumb: "BUS MANAGEMENT", title: "Manage buses" },
    "admin-routes": { crumb: "ROUTE MANAGEMENT", title: "Manage bus routes" },
    "admin-stops": { crumb: "STOP MANAGEMENT", title: "Manage stop data" }
  };
  const menus = {
    USER: [
      { view: "user-home", label: "Overview", icon: "grid" },
      { view: "user-plan", label: "Plan a journey", icon: "route" },
      { view: "user-trips", label: "My journeys", icon: "bookmark" }
    ],
    ADMIN: [
      { view: "admin-home", label: "Overview", icon: "grid" },
      { view: "admin-buses", label: "Manage buses", icon: "bus" },
      { view: "admin-routes", label: "Bus routes", icon: "route" },
      { view: "admin-stops", label: "Stop data", icon: "pin" }
    ]
  };
  const icons = {
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="4" rx="1"/><rect x="13.5" y="10.5" width="7" height="10" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a3 3 0 0 0 3-3v-6a3 3 0 0 1 3-3"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/></svg>',
    bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17M5 12h14M8 17v2m8-2v2M5 17h14"/><circle cx="8" cy="14.5" r=".7" fill="currentColor"/><circle cx="16" cy="14.5" r=".7" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/></svg>'
  };

  let profile = null;
  let currentView = "";
  let noticeTimer = 0;
  const loginScreen = document.getElementById("login-screen");
  const appShell = document.getElementById("app-shell");
  const loginMessage = document.getElementById("login-message");
  const roleCard = document.getElementById("role-card");
  const profileCard = document.getElementById("profile-card");
  const profileForm = document.getElementById("profile-form");
  const profileMessage = document.getElementById("profile-message");
  const screenContent = document.getElementById("screen-content");
  let selectedRole = "";

  function readProfile() {
    try {
      const saved = window.localStorage.getItem(PROFILE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      const validUser = parsed && parsed.role === "USER" && parsed.name && parsed.email && parsed.travellerType;
      const validAdmin = parsed && parsed.role === "ADMIN" && parsed.name && parsed.email && parsed.adminId && parsed.organization && parsed.team;
      if (validUser || validAdmin) return parsed;
      window.localStorage.removeItem(PROFILE_KEY);
      return null;
    } catch (error) {
      console.error("Could not read the saved BusBuddy profile.", error);
      return null;
    }
  }

  function setComfort(enabled, remember) {
    document.body.classList.toggle("comfort-mode", enabled);
    document.querySelectorAll(".comfort-toggle").forEach((button) => {
      button.setAttribute("aria-pressed", String(enabled));
      const label = button.querySelector(".comfort-label");
      if (label) label.textContent = enabled ? "Eye comfort on" : "Eye comfort mode";
    });
    document.querySelectorAll(".login-video").forEach((video) => {
      if (enabled) video.pause();
      else if (remember && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        video.play().catch((error) => {
          if (error.name !== "AbortError") console.warn("Unable to resume the decorative background video.", error);
        });
      }
    });
    if (remember) {
      try {
        window.localStorage.setItem(COMFORT_KEY, String(enabled));
      } catch (error) {
        console.warn("Eye comfort preference could not be saved in this browser.", error);
      }
    }
  }

  function announce(message, isError) {
    const notice = document.getElementById("app-notice");
    if (!notice) return;
    window.clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.classList.toggle("error", Boolean(isError));
    notice.hidden = !message;
    if (message) noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 4200);
  }

  function renderNavigation() {
    const nav = document.getElementById("app-navigation");
    nav.innerHTML = menus[profile.role].map((item) => `
      <button class="nav-button${item.view === currentView ? " active" : ""}" type="button" data-view="${item.view}"${item.view === currentView ? ' aria-current="page"' : ""}>
        <span class="nav-icon">${icons[item.icon]}</span><span class="nav-label">${item.label}</span>
      </button>`).join("");
  }

  function renderCurrentView() {
    if (!profile || !pageInfo[currentView]) return;
    const data = window.BusBuddyData.get();
    const module = profile.role === "ADMIN" ? window.BusBuddyAdmin : window.BusBuddyUser;
    screenContent.innerHTML = module.render(currentView, data, profile);
    document.getElementById("breadcrumb-current").textContent = pageInfo[currentView].crumb;
    document.getElementById("page-title").textContent = pageInfo[currentView].title;
    renderNavigation();
    const warning = window.BusBuddyData.getLoadWarning();
    if (warning) announce(warning, true);
  }

  function goTo(view) {
    const allowed = menus[profile.role].some((item) => item.view === view);
    if (!allowed) {
      announce("That section is not available for this account type.", true);
      return;
    }
    currentView = view;
    renderCurrentView();
  }

  function enterApp(nextProfile) {
    profile = nextProfile;
    loginScreen.hidden = true;
    appShell.hidden = false;
    const firstName = profile.name.trim().split(/\s+/)[0];
    document.getElementById("profile-display-name").textContent = profile.name;
    document.getElementById("profile-role").textContent = profile.role === "ADMIN"
      ? `${profile.organization} · Admin demo`
      : `${profile.travellerType} · Passenger`;
    document.getElementById("profile-avatar").textContent = firstName.slice(0, 1).toUpperCase() + (profile.name.trim().split(/\s+/)[1] || "").slice(0, 1).toUpperCase();
    currentView = profile.role === "ADMIN" ? "admin-home" : "user-home";
    renderCurrentView();
  }

  function leaveApp() {
    try {
      window.localStorage.removeItem(PROFILE_KEY);
    } catch (error) {
      console.error("Could not clear the saved BusBuddy profile.", error);
      announce("Could not clear this browser’s saved profile.", true);
      return;
    }
    profile = null;
    currentView = "";
    appShell.hidden = true;
    loginScreen.hidden = false;
    returnToRoleSelection();
    loginMessage.textContent = "";
  }

  function chooseRole(role) {
    if (role !== "USER" && role !== "ADMIN") return;
    selectedRole = role;
    const isAdmin = role === "ADMIN";
    roleCard.hidden = true;
    profileCard.hidden = false;
    const adminFields = document.getElementById("admin-profile-fields");
    const userFields = document.getElementById("user-profile-fields");
    adminFields.hidden = !isAdmin;
    adminFields.disabled = !isAdmin;
    userFields.hidden = isAdmin;
    userFields.disabled = isAdmin;
    document.getElementById("profile-kicker").textContent = isAdmin ? "ADMINISTRATOR DETAILS" : "PASSENGER DETAILS";
    document.getElementById("profile-heading").textContent = isAdmin ? "Set up your admin profile" : "Set up your passenger profile";
    document.getElementById("profile-description").textContent = isAdmin
      ? "Tell us a little about your transit organization and responsibilities."
      : "Add a few details to personalize your everyday journeys.";
    document.getElementById("profile-email-label").textContent = isAdmin ? "WORK EMAIL ADDRESS" : "EMAIL ADDRESS";
    document.getElementById("profile-submit").firstChild.textContent = isAdmin ? "Continue to admin portal " : "Continue to passenger app ";
    profileMessage.textContent = "";
    profileMessage.classList.remove("error");
    document.getElementById("profile-name").focus();
  }

  function returnToRoleSelection() {
    selectedRole = "";
    profileCard.hidden = true;
    roleCard.hidden = false;
    profileForm.reset();
    document.getElementById("admin-profile-fields").disabled = true;
    document.getElementById("admin-profile-fields").hidden = true;
    document.getElementById("user-profile-fields").disabled = true;
    document.getElementById("user-profile-fields").hidden = true;
    profileMessage.textContent = "";
    loginMessage.textContent = "";
  }

  function saveProfile() {
    const formData = new FormData(profileForm);
    const name = String(formData.get("name") || "").trim().replace(/\s+/g, " ");
    const email = String(formData.get("email") || "").trim().toLowerCase();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["USER", "ADMIN"].includes(selectedRole)) {
      profileMessage.textContent = "Enter your name, a valid email, and complete the required details.";
      profileMessage.classList.add("error");
      return;
    }
    const nextProfile = selectedRole === "ADMIN"
      ? {
          name,
          email,
          role: selectedRole,
          adminId: String(formData.get("adminId") || "").trim(),
          organization: String(formData.get("organization") || "").trim(),
          team: String(formData.get("team") || "").trim(),
          phone: String(formData.get("phone") || "").trim()
        }
      : {
          name,
          email,
          role: selectedRole,
          city: String(formData.get("city") || "").trim(),
          travellerType: String(formData.get("travellerType") || "").trim()
        };
    if (selectedRole === "ADMIN" && (nextProfile.adminId.length < 2 || nextProfile.organization.length < 2 || !nextProfile.team)) {
      profileMessage.textContent = "Enter your Admin ID and organization, then select your team.";
      profileMessage.classList.add("error");
      return;
    }
    if (selectedRole === "USER" && !nextProfile.travellerType) {
      profileMessage.textContent = "Choose a traveller type to continue.";
      profileMessage.classList.add("error");
      return;
    }
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    } catch (error) {
      console.error("Could not save the BusBuddy profile in this browser.", error);
      profileMessage.textContent = "This browser could not save the profile. Check storage permissions and try again.";
      profileMessage.classList.add("error");
      return;
    }
    profileMessage.textContent = "";
    profileMessage.classList.remove("error");
    enterApp(nextProfile);
  }

  function downloadData() {
    const data = window.BusBuddyData.get();
    const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `busbuddy-network-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    announce("Network data export started.", false);
  }

  document.querySelectorAll("[data-role-select]").forEach((button) => {
    button.addEventListener("click", () => chooseRole(button.dataset.roleSelect));
  });
  profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveProfile();
  });

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton && profile) {
      goTo(viewButton.dataset.view);
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton && actionButton.dataset.action === "back-role" && !profile) {
      returnToRoleSelection();
      return;
    }
    if (actionButton && profile) {
      const action = actionButton.dataset.action;
      if (action === "logout") leaveApp();
      else if (action === "home") goTo(profile.role === "ADMIN" ? "admin-home" : "user-home");
      else if (action === "export-data" && profile.role === "ADMIN") downloadData();
      return;
    }
    if (!profile) return;
    const moduleButton = event.target.closest("[data-admin-action], [data-user-action]");
    if (!moduleButton) return;
    const data = window.BusBuddyData.get();
    const result = profile.role === "ADMIN"
      ? window.BusBuddyAdmin.handleClick(moduleButton, data, profile)
      : window.BusBuddyUser.handleClick(moduleButton, profile, data);
    if (!result || result.handled) return;
    if (result.view) goTo(result.view);
    else renderCurrentView();
    if (result.message || result.error) announce(result.message || result.error, !result.ok);
  });

  document.addEventListener("submit", (event) => {
    if (!profile) return;
    const module = profile.role === "ADMIN" ? window.BusBuddyAdmin : window.BusBuddyUser;
    const result = module.handleSubmit(event.target, window.BusBuddyData.get(), profile);
    if (!result) return;
    event.preventDefault();
    if (!result.ok) {
      announce(result.message || result.error || "That change could not be completed.", true);
      return;
    }
    if (result.view) goTo(result.view);
    else renderCurrentView();
    if (result.message) announce(result.message, false);
  });

  document.querySelectorAll(".comfort-toggle").forEach((button) => button.addEventListener("click", () => {
    setComfort(!document.body.classList.contains("comfort-mode"), true);
  }));
  let comfort = false;
  try {
    comfort = window.localStorage.getItem(COMFORT_KEY) === "true";
  } catch (error) {
    console.warn("Eye comfort preference could not be read from this browser.", error);
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) comfort = true;
  setComfort(comfort, false);

  const savedProfile = readProfile();
  if (savedProfile) enterApp(savedProfile);
})();
