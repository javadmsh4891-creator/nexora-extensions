const globalToggle = document.getElementById("globalToggle");
const forceToggle = document.getElementById("forceToggle");
const fontToggle = document.getElementById("fontToggle");
const fontSelect = document.getElementById("fontSelect");
const editorToggle = document.getElementById("editorToggle");
const themeSelect = document.getElementById("themeSelect");
const resetButton = document.getElementById("resetButton");
const saveStatus = document.getElementById("saveStatus");
const fontZipInput = document.getElementById("fontZipInput");
const fontFilesInput = document.getElementById("fontFilesInput");
const importZipButton = document.getElementById("importZipButton");
const importFilesButton = document.getElementById("importFilesButton");
const fontRightsConfirm = document.getElementById("fontRightsConfirm");
const fontImportProgress = document.getElementById("fontImportProgress");
const fontImportStatus = document.getElementById("fontImportStatus");
const fontImportPercent = document.getElementById("fontImportPercent");
const fontImportProgressBar = document.getElementById("fontImportProgressBar");
const fontLibraryCount = document.getElementById("fontLibraryCount");
const fontLibraryList = document.getElementById("fontLibraryList");
const fontSearch = document.getElementById("fontSearch");
const clearFontLibrary = document.getElementById("clearFontLibrary");

const DEFAULTS = {
  globalEnabled: false,
  siteOverrides: {},
  forceStyles: true,
  overrideFont: false,
  fontFamily: "Tahoma, Arial, sans-serif",
  includeEditors: true,
  theme: "light"
};
const VALID_THEMES = new Set(["midnight", "ocean", "forest", "sunset", "light"]);
let currentSettings = { ...DEFAULTS };
let importedFonts = [];
let importing = false;

function applyTheme(theme) {
  document.documentElement.dataset.theme = VALID_THEMES.has(theme) ? theme : DEFAULTS.theme;
}

function updateFontSelect() {
  fontSelect.querySelectorAll("[data-imported-font]").forEach((option) => option.remove());
  let group = fontSelect.querySelector("#importedFontOptions");
  if (group) group.remove();
  if (importedFonts.length) {
    group = document.createElement("optgroup");
    group.id = "importedFontOptions";
    group.label = `فونت‌های واردشده (${importedFonts.length})`;
    for (const font of importedFonts) {
      const option = document.createElement("option");
      option.value = `localfont:${font.id}`;
      option.textContent = `${font.name} · ${font.format}`;
      option.dataset.importedFont = "true";
      group.append(option);
    }
    fontSelect.append(group);
  }
}

function render(settings) {
  globalToggle.checked = Boolean(settings.globalEnabled);
  forceToggle.checked = Boolean(settings.forceStyles);
  fontToggle.checked = Boolean(settings.overrideFont);
  editorToggle.checked = settings.includeEditors !== false;
  const selectedFont = settings.fontFamily || DEFAULTS.fontFamily;
  const exists = [...fontSelect.options].some((option) => option.value === selectedFont);
  fontSelect.value = exists ? selectedFont : DEFAULTS.fontFamily;
  fontSelect.disabled = !settings.overrideFont || importing;
  themeSelect.value = VALID_THEMES.has(settings.theme) ? settings.theme : DEFAULTS.theme;
  applyTheme(themeSelect.value);
  importZipButton.disabled = importing;
  importFilesButton.disabled = importing;
  clearFontLibrary.disabled = importing || importedFonts.length === 0;
}

async function save(patch) {
  await chrome.storage.local.set(patch);
  currentSettings = { ...currentSettings, ...patch };
  render(currentSettings);
  saveStatus.textContent = "ذخیره شد";
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function makeButton(label, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

async function applyImportedFont(font) {
  const family = await IranRtlFonts.loadFontIntoDocument(font.id);
  if (!family) {
    saveStatus.textContent = `بارگذاری فونت «${font.name}» ناموفق بود.`;
    return;
  }
  await save({ fontFamily: `localfont:${font.id}`, overrideFont: true });
  saveStatus.textContent = `فونت «${font.name}» انتخاب شد.`;
  renderFontLibrary();
}

async function deleteImportedFont(font) {
  if (!confirm(`فونت «${font.name}» از کتابخانه محلی حذف شود؟`)) return;
  await IranRtlFonts.removeFont(font.id);
  if (currentSettings.fontFamily === `localfont:${font.id}`) {
    await save({ fontFamily: DEFAULTS.fontFamily, overrideFont: false });
  }
  await refreshFontLibrary();
  saveStatus.textContent = `فونت «${font.name}» حذف شد.`;
}

let previewObserver;
function renderFontLibrary() {
  previewObserver?.disconnect();
  previewObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      previewObserver.unobserve(entry.target);
      const target = entry.target;
      IranRtlFonts.loadFontIntoDocument(target.dataset.fontId).then(family => {
        if (family && target.isConnected) target.style.fontFamily = `"${family}", Tahoma, Arial, sans-serif`;
      }).catch(() => {});
    }
  }, { rootMargin: "100px" });
  const query = fontSearch.value.trim().toLocaleLowerCase();
  const visible = importedFonts.filter((font) =>
    `${font.name} ${font.fileName} ${font.subfamily}`.toLocaleLowerCase().includes(query)
  );
  fontLibraryCount.textContent = `${importedFonts.length.toLocaleString()} فونت`;
  fontLibraryList.replaceChildren();

  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "font-empty-state";
    empty.textContent = importedFonts.length
      ? "فونتی با این عبارت پیدا نشد."
      : "هنوز فونتی وارد نشده است. فایل ZIP یا فایل‌های فونت را از بالا اضافه کن.";
    fontLibraryList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const font of visible) {
    const card = document.createElement("article");
    card.className = "font-card";
    const head = document.createElement("div");
    head.className = "font-card-head";
    const titleWrap = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = font.name;
    const meta = document.createElement("small");
    meta.textContent = `${font.fileName} · ${font.format} · ${formatSize(font.size)}`;
    titleWrap.append(title, meta);
    const selected = currentSettings.fontFamily === `localfont:${font.id}`;
    const state = document.createElement("span");
    state.className = selected ? "font-selected-pill" : "font-format-pill";
    state.textContent = selected ? "انتخاب‌شده" : font.subfamily || font.format;
    head.append(titleWrap, state);

    const preview = document.createElement("div");
    preview.className = "font-card-preview";
    preview.dir = "rtl";
    preview.style.fontFamily = `"${font.cssFamily}", Tahoma, Arial, sans-serif`;
    preview.textContent = "نمونه متن فارسی؛ NEXORA RTL — English 123";
    preview.dataset.fontId = font.id;
    previewObserver.observe(preview);

    const actions = document.createElement("div");
    actions.className = "font-card-actions";
    const apply = makeButton(selected ? "فونت فعال" : "اعمال فونت", "font-action-button primary", () => applyImportedFont(font));
    apply.disabled = selected;
    const remove = makeButton("حذف", "font-action-button danger", () => deleteImportedFont(font));
    actions.append(apply, remove);
    card.append(head, preview, actions);
    fragment.append(card);
  }
  fontLibraryList.append(fragment);
}

async function refreshFontLibrary() {
  importedFonts = await IranRtlFonts.listFonts();
  updateFontSelect();
  render(currentSettings);
  renderFontLibrary();
}

function setImportProgress(done, total, current, added, skipped) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  fontImportProgress.hidden = false;
  fontImportProgressBar.value = percent;
  fontImportPercent.textContent = `${percent}%`;
  fontImportStatus.textContent = `${done}/${total} · ${current || ""} · ${added || 0} افزوده · ${skipped || 0} ردشده`;
}

function beginImport() {
  importing = true;
  fontImportProgress.hidden = false;
  fontImportProgressBar.value = 0;
  fontImportPercent.textContent = "0%";
  fontImportStatus.textContent = "در حال وارد کردن فونت‌ها…";
  render(currentSettings);
}

function endImport() {
  importing = false;
  render(currentSettings);
}

function verifyImportRights() {
  if (!fontRightsConfirm.checked) {
    saveStatus.textContent = "برای ادامه، تأیید مجوز استفاده از فونت‌ها را فعال کن.";
    return false;
  }
  return true;
}

async function importZipPack() {
  const file = fontZipInput.files && fontZipInput.files[0];
  if (!file || importing || !verifyImportRights()) return;
  beginImport();
  try {
    const result = await IranRtlFonts.importZip(file, (progress) =>
      setImportProgress(progress.done, progress.total, progress.current, progress.added, progress.skipped)
    );
    await refreshFontLibrary();
    await chrome.storage.local.set({ fontLibraryVersion: Date.now() });
    saveStatus.textContent = `${result.added} فونت اضافه شد؛ ${result.skipped} مورد رد شد.`;
    if (result.errors.length) console.warn("NEXORA RTL font import warnings:", result.errors);
  } catch (error) {
    saveStatus.textContent = `وارد کردن بسته ناموفق بود: ${error.message}`;
  } finally {
    endImport();
    fontZipInput.value = "";
  }
}

async function importSelectedFiles() {
  const files = fontFilesInput.files;
  if (!files || !files.length || importing || !verifyImportRights()) return;
  beginImport();
  try {
    const result = await IranRtlFonts.importFiles(files, (progress) =>
      setImportProgress(progress.done, progress.total, progress.current, progress.added, progress.skipped)
    );
    await refreshFontLibrary();
    await chrome.storage.local.set({ fontLibraryVersion: Date.now() });
    saveStatus.textContent = `${result.added} فونت اضافه شد؛ ${result.skipped} مورد رد شد.`;
    if (result.errors.length) console.warn("NEXORA RTL font import warnings:", result.errors);
  } catch (error) {
    saveStatus.textContent = `وارد کردن فایل‌ها ناموفق بود: ${error.message}`;
  } finally {
    endImport();
    fontFilesInput.value = "";
  }
}

async function initialize() {
  const settings = await chrome.storage.local.get(DEFAULTS);
  currentSettings = { ...DEFAULTS, ...settings };
  await refreshFontLibrary();
  render(currentSettings);
}

globalToggle.addEventListener("change", () => save({ globalEnabled: globalToggle.checked }));
forceToggle.addEventListener("change", () => save({ forceStyles: forceToggle.checked }));
fontToggle.addEventListener("change", () => save({ overrideFont: fontToggle.checked }));
editorToggle.addEventListener("change", () => save({ includeEditors: editorToggle.checked }));
fontSelect.addEventListener("change", () => save({ fontFamily: fontSelect.value }));
themeSelect.addEventListener("change", () => save({ theme: themeSelect.value }));
importZipButton.addEventListener("click", importZipPack);
importFilesButton.addEventListener("click", importSelectedFiles);
fontSearch.addEventListener("input", renderFontLibrary);

clearFontLibrary.addEventListener("click", async () => {
  if (importing || !importedFonts.length) return;
  if (!confirm(`تمام ${importedFonts.length} فونت واردشده از حافظه محلی افزونه حذف شوند؟`)) return;
  for (const font of importedFonts) await IranRtlFonts.removeFont(font.id);
  if (String(currentSettings.fontFamily).startsWith("localfont:")) {
    await save({ fontFamily: DEFAULTS.fontFamily, overrideFont: false });
  }
  await refreshFontLibrary();
  await chrome.storage.local.set({ fontLibraryVersion: Date.now() });
  saveStatus.textContent = "کتابخانه فونت محلی پاک شد.";
});

resetButton.addEventListener("click", async () => {
  await chrome.storage.local.set(DEFAULTS);
  currentSettings = { ...DEFAULTS };
  render(DEFAULTS);
  saveStatus.textContent = "تنظیمات بازنشانی شد؛ کتابخانه فونت‌ها حفظ شد.";
});

initialize().catch((error) => {
  saveStatus.textContent = `راه‌اندازی تنظیمات ناموفق بود: ${error.message}`;
});
