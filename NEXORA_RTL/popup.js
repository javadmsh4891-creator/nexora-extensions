const ALL_WEB_ORIGINS = ["http://*/*", "https://*/*"];
const DEFAULTS = {
  globalEnabled: false,
  siteOverrides: {},
  forceStyles: true,
  overrideFont: false,
  fontFamily: "Tahoma, Arial, sans-serif",
  includeEditors: true,
  theme: "light"
};

const powerButton = document.getElementById("powerButton");
const powerStatus = document.getElementById("powerStatus");
const siteToggle = document.getElementById("siteToggle");
const forceToggle = document.getElementById("forceToggle");
const fontToggle = document.getElementById("fontToggle");
const editorToggle = document.getElementById("editorToggle");
const fontSelect = document.getElementById("fontSelect");
const siteName = document.getElementById("siteName");
const siteModeText = document.getElementById("siteModeText");
const siteBadge = document.getElementById("siteBadge");
const accessCard = document.getElementById("accessCard");
const enableAllSites = document.getElementById("enableAllSites");
const forgetSite = document.getElementById("forgetSite");
const rescanButton = document.getElementById("rescanButton");
const statusText = document.getElementById("statusText");
const openOptions = document.getElementById("openOptions");
const openFontLibrary = document.getElementById("openFontLibrary");
const popupFontCount = document.getElementById("popupFontCount");
const themeChoices = [...document.querySelectorAll("[data-theme-choice]")];
const editorToolButtons = [...document.querySelectorAll("[data-editor-mode]")];
const editorColorButtons = [...document.querySelectorAll("[data-editor-color]")];
const clearAnnotations = document.getElementById("clearAnnotations");
const editorToolStatus = document.getElementById("editorToolStatus");
let selectedEditorColor = "yellow";

const tabButtons = [...document.querySelectorAll(".tab-chip")];
const panels = {
  controls: document.getElementById("panel-controls"),
  utilities: document.getElementById("panel-utilities"),
  features: document.getElementById("panel-features"),
  tools: document.getElementById("panel-tools"),
  theme: document.getElementById("panel-theme"),
  fonts: document.getElementById("panel-fonts")
};

let activeTab = null;
let host = null;
let currentOriginPattern = null;
let supportedPage = false;
let hasCurrentSiteAccess = false;
let hasAllSitesAccess = false;
let permissionBusy = false;
let settings = { ...DEFAULTS };
let animationTimer = null;
let importedFonts = [];

function hasSiteOverride() {
  return Boolean(host) && Object.prototype.hasOwnProperty.call(settings.siteOverrides, host);
}

function siteEnabledBySetting() {
  return !hasSiteOverride() || Boolean(settings.siteOverrides[host]);
}

function siteEnabled() {
  return Boolean(settings.globalEnabled && siteEnabledBySetting());
}

function setStatus(message) {
  statusText.textContent = message;
}

function applyTheme(theme) {
  const validThemes = new Set(["midnight", "ocean", "forest", "sunset", "light"]);
  const selected = validThemes.has(theme) ? theme : DEFAULTS.theme;
  document.documentElement.dataset.theme = selected;
  themeChoices.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === selected));
  });
}

function updateFontOptions() {
  fontSelect.querySelectorAll("[data-imported-font]").forEach((option) => option.remove());
  for (const font of importedFonts) {
    const option = document.createElement("option");
    option.value = `localfont:${font.id}`;
    option.textContent = font.name;
    option.dataset.importedFont = "true";
    fontSelect.append(option);
  }
  popupFontCount.textContent = `${importedFonts.length.toLocaleString()} فونت واردشده · رایگان`;
}

function render() {
  const masterOn = Boolean(settings.globalEnabled);
  powerButton.setAttribute("aria-pressed", String(masterOn));
  powerButton.setAttribute("aria-label", masterOn ? "Disable NEXORA RTL" : "Enable NEXORA RTL");
  powerButton.title = masterOn ? "RTL active · click to return to L" : "RTL paused · click to switch to R";
  powerButton.classList.toggle("is-active", masterOn);
  powerButton.classList.toggle("is-off", !masterOn);
  powerStatus.textContent = masterOn ? "R · Right to left" : "L · Left to right";

  applyTheme(settings.theme);

  siteToggle.checked = Boolean(supportedPage && hasCurrentSiteAccess && siteEnabled());
  siteToggle.disabled = !supportedPage || !masterOn || permissionBusy;
  forceToggle.checked = Boolean(settings.forceStyles);
  fontToggle.checked = Boolean(settings.overrideFont);
  editorToggle.checked = Boolean(settings.includeEditors);

  const selectedFont = settings.fontFamily || DEFAULTS.fontFamily;
  const hasFont = [...fontSelect.options].some((option) => option.value === selectedFont);
  fontSelect.value = hasFont ? selectedFont : DEFAULTS.fontFamily;
  fontSelect.disabled = !settings.overrideFont || permissionBusy;
  forgetSite.disabled = !supportedPage || !hasSiteOverride() || permissionBusy;
  rescanButton.disabled = !supportedPage || !hasCurrentSiteAccess || !siteEnabled() || permissionBusy;

  siteBadge.textContent = hasCurrentSiteAccess ? "ALLOWED" : "LOCKED";
  siteBadge.classList.toggle("is-allowed", hasCurrentSiteAccess);
  siteModeText.textContent = !supportedPage
    ? "Browser page is restricted"
    : (!hasCurrentSiteAccess
      ? "Permission needed for automatic access"
      : (hasSiteOverride() ? "Custom rule for this site" : "Using default rules"));

  accessCard.hidden = hasAllSitesAccess;
  enableAllSites.disabled = permissionBusy;
  enableAllSites.textContent = permissionBusy ? "Waiting…" : "Enable all";
  editorToolButtons.forEach((button) => {
    button.disabled = !supportedPage || permissionBusy;
    button.title = !supportedPage ? "Open a regular website first" : "Activate this editor tool on the current page";
  });
  clearAnnotations.disabled = !supportedPage || permissionBusy;


  statusText.textContent = !supportedPage
    ? "This browser page cannot be modified"
    : (!hasCurrentSiteAccess
      ? "Allow access to this site or all websites"
      : (siteEnabled() ? "RTL correction is active on this site" : "RTL correction is paused on this site"));
}

async function refreshFontOptions() {
  importedFonts = await IranRtlFonts.listFonts();
  updateFontOptions();
}

function getPatternFromUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return `${parsed.protocol}//${parsed.hostname}/*`;
  } catch (error) {
    return null;
  }
}

async function checkPermissions() {
  hasAllSitesAccess = await chrome.permissions.contains({ origins: ALL_WEB_ORIGINS });
  hasCurrentSiteAccess = Boolean(currentOriginPattern) && await chrome.permissions.contains({ origins: [currentOriginPattern] });
}

async function persist(patch) {
  settings = { ...settings, ...patch };
  await chrome.storage.local.set(patch);
  render();
  const contentKeys = ["globalEnabled", "siteOverrides", "forceStyles", "overrideFont", "fontFamily", "includeEditors"];
  if (Object.keys(patch).some((key) => contentKeys.includes(key))) await refreshContentState();
}

function sendTabMessage(message) {
  return new Promise((resolve) => {
    if (!activeTab || typeof activeTab.id !== "number") { resolve(null); return; }
    chrome.tabs.sendMessage(activeTab.id, message, (response) => {
      if (chrome.runtime.lastError) resolve(null);
      else resolve(response || null);
    });
  });
}

async function syncBackgroundAccess() {
  try { await chrome.runtime.sendMessage({ type: "syncAccess" }); }
  catch (error) { /* The service worker will sync on startup. */ }
}

async function injectCurrentTab() {
  if (!supportedPage || !activeTab || typeof activeTab.id !== "number" || !hasCurrentSiteAccess || !siteEnabled()) return false;
  try {
    await chrome.scripting.executeScript({ target: { tabId: activeTab.id, frameIds: [0] }, files: ["content.js"] });
    return true;
  } catch (error) {
    return false;
  }
}

async function injectEditorContentScript() {
  if (!supportedPage || !activeTab || typeof activeTab.id !== "number" || !hasCurrentSiteAccess) return false;
  try {
    await chrome.scripting.executeScript({ target: { tabId: activeTab.id, frameIds: [0] }, files: ["content.js"] });
    return true;
  } catch (error) {
    return false;
  }
}

async function activateEditorTool(mode) {
  if (!supportedPage) {
    editorToolStatus.textContent = "Open a normal website to use the editor.";
    return;
  }
  if (!hasCurrentSiteAccess) {
    const granted = await enableCurrentSite();
    if (!granted) {
      editorToolStatus.textContent = "Site access is required for page editing.";
      return;
    }
  }
  const injected = await injectEditorContentScript();
  if (!injected) {
    editorToolStatus.textContent = "Could not access this page. Try refreshing it.";
    return;
  }
  const response = await sendTabMessage({
    type: "editorTool",
    mode,
    color: selectedEditorColor,
    width: 4
  });
  if (response && response.ok) {
    const labels = { highlight: "Select text; the highlight toolbar will appear.", marker: "Select text to underline.", pen: "Draw directly on the page. Press Finish to exit.", note: "Click anywhere on the page to add a sticky note.", clear: "All annotations on this page were cleared." };
    editorToolStatus.textContent = labels[mode] || "Editor updated.";
  } else {
    editorToolStatus.textContent = "The editor could not start. Refresh the page and try again.";
  }
}

async function refreshContentState() {
  if (!supportedPage || !hasCurrentSiteAccess) return;
  await injectCurrentTab();
  const response = await sendTabMessage({ type: "getStatus" });
  if (!response) {
    setStatus("Access granted · refresh this page if it stays unchanged");
    return;
  }
  setStatus(response.enabled ? `Active · ${response.count} corrected block(s)` : "RTL correction is paused on this site");
}

function selectTab(name) {
  tabButtons.forEach((button) => {
    const active = button.dataset.tab === name;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  Object.entries(panels).forEach(([key, panel]) => {
    panel.hidden = key !== name;
    panel.classList.toggle("is-active", key === name);
  });
}

function animateMasterSwitch(turningOn) {
  if (animationTimer !== null) clearTimeout(animationTimer);
  powerButton.classList.remove("is-animating", "will-activate", "will-pause");
  void powerButton.offsetWidth;
  powerButton.classList.add("is-animating", turningOn ? "will-activate" : "will-pause");
  animationTimer = setTimeout(() => {
    powerButton.classList.remove("is-animating", "will-activate", "will-pause");
    animationTimer = null;
  }, 650);
}

async function requestAllSitesAccess() {
  if (permissionBusy) return;
  permissionBusy = true;
  let finalMessage = "";
  render();
  try {
    const granted = await chrome.permissions.request({ origins: ALL_WEB_ORIGINS });
    if (!granted) { finalMessage = "All-sites permission was not granted"; return; }
    await checkPermissions();
    await syncBackgroundAccess();
    await injectCurrentTab();
    render();
    await refreshContentState();
  } catch (error) {
    finalMessage = "Could not request all-sites access";
  } finally {
    permissionBusy = false;
    render();
    if (finalMessage) setStatus(finalMessage);
  }
}

async function enableCurrentSite() {
  if (!currentOriginPattern || permissionBusy) return false;
  permissionBusy = true;
  let finalMessage = "";
  let succeeded = false;
  render();
  try {
    const granted = await chrome.permissions.request({ origins: [currentOriginPattern] });
    if (!granted) { finalMessage = "Permission for this site was not granted"; return false; }
    hasCurrentSiteAccess = true;
    const siteOverrides = { ...settings.siteOverrides };
    delete siteOverrides[host];
    await chrome.storage.local.set({ siteOverrides });
    settings.siteOverrides = siteOverrides;
    await syncBackgroundAccess();
    await injectCurrentTab();
    succeeded = true;
    return true;
  } catch (error) {
    finalMessage = "Could not enable this site";
    return false;
  } finally {
    permissionBusy = false;
    render();
    if (succeeded) await refreshContentState();
    if (finalMessage) setStatus(finalMessage);
  }
}

async function initialize() {
  tabButtons.forEach((button) => button.addEventListener("click", () => selectTab(button.dataset.tab)));
  document.querySelector(".tab-bar").addEventListener("keydown", event => {
    const index = tabButtons.indexOf(event.target);
    if (index < 0) return;
    const last = tabButtons.length - 1;
    const step = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const next = {Home: 0, End: last,
      ArrowRight: (index + step + tabButtons.length) % tabButtons.length,
      ArrowLeft: (index - step + tabButtons.length) % tabButtons.length};
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    const button = tabButtons[next[event.key]];
    selectTab(button.dataset.tab);
    button.focus();
  });
  themeChoices.forEach((button) => {
    button.addEventListener("click", async () => {
      const theme = button.dataset.themeChoice;
      if (!theme || theme === settings.theme) return;
      await persist({ theme });
    });
  });

  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    activeTab = tabs[0] || null;
  } catch (error) {
    activeTab = null;
  }

  supportedPage = Boolean(activeTab && activeTab.url && /^https?:\/\//i.test(activeTab.url));
  if (supportedPage) {
    currentOriginPattern = getPatternFromUrl(activeTab.url);
    try {
      host = new URL(activeTab.url).hostname;
      siteName.textContent = host;
    } catch (error) {
      supportedPage = false;
    }
  }

  if (!supportedPage) {
    siteName.textContent = "Restricted browser page";
    siteModeText.textContent = "Switch to a regular website";
  }

  const stored = await chrome.storage.local.get(DEFAULTS);
  settings = {
    globalEnabled: typeof stored.globalEnabled === "boolean" ? stored.globalEnabled : DEFAULTS.globalEnabled,
    siteOverrides: stored.siteOverrides && typeof stored.siteOverrides === "object" ? stored.siteOverrides : {},
    forceStyles: typeof stored.forceStyles === "boolean" ? stored.forceStyles : DEFAULTS.forceStyles,
    overrideFont: Boolean(stored.overrideFont),
    fontFamily: typeof stored.fontFamily === "string" ? stored.fontFamily : DEFAULTS.fontFamily,
    includeEditors: typeof stored.includeEditors === "boolean" ? stored.includeEditors : DEFAULTS.includeEditors,
    theme: typeof stored.theme === "string" ? stored.theme : DEFAULTS.theme
  };

  try { await refreshFontOptions(); } catch (error) { popupFontCount.textContent = "Font library unavailable"; }
  await checkPermissions();
  render();
  await refreshContentState();
}

powerButton.addEventListener("click", async () => {
  const nextState = !settings.globalEnabled;
  powerButton.disabled = true;
  animateMasterSwitch(nextState);
  try { await persist({ globalEnabled: nextState }); }
  finally { powerButton.disabled = false; }
});

siteToggle.addEventListener("change", async () => {
  if (!host || !settings.globalEnabled) return;
  if (siteToggle.checked && !hasCurrentSiteAccess) { await enableCurrentSite(); return; }
  const siteOverrides = { ...settings.siteOverrides };
  if (siteToggle.checked) delete siteOverrides[host];
  else siteOverrides[host] = false;
  await persist({ siteOverrides });
});

forceToggle.addEventListener("change", async () => persist({ forceStyles: forceToggle.checked }));
fontToggle.addEventListener("change", async () => persist({ overrideFont: fontToggle.checked }));
editorToggle.addEventListener("change", async () => persist({ includeEditors: editorToggle.checked }));
fontSelect.addEventListener("change", async () => persist({ fontFamily: fontSelect.value }));
enableAllSites.addEventListener("click", requestAllSitesAccess);

forgetSite.addEventListener("click", async () => {
  if (!host || !hasSiteOverride()) return;
  const siteOverrides = { ...settings.siteOverrides };
  delete siteOverrides[host];
  await persist({ siteOverrides });
});

rescanButton.addEventListener("click", async () => {
  if (!hasCurrentSiteAccess || !siteEnabled()) return;
  await injectCurrentTab();
  const response = await sendTabMessage({ type: "rescan" });
  if (response) setStatus(`Rescanned · ${response.count} corrected block(s)`);
  else setStatus("Could not rescan this page");
});

editorToolButtons.forEach((button) => {
  button.addEventListener("click", () => activateEditorTool(button.dataset.editorMode));
});
editorColorButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedEditorColor = button.dataset.editorColor;
    editorColorButtons.forEach((item) => item.classList.toggle("is-selected", item === button));
  });
});
clearAnnotations.addEventListener("click", () => { if(confirm("Clear all annotations on this page?")) activateEditorTool("clear"); });

openOptions.addEventListener("click", () => chrome.runtime.openOptionsPage());
openFontLibrary.addEventListener("click", () => chrome.runtime.openOptionsPage());

initialize().catch(() => setStatus("Popup failed to initialize"));
