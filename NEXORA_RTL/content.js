(() => {
  "use strict";

  // Prevent a second copy when the popup injects the script into an already-open tab.
  if (window.__IRAN_RTL_CONTENT_LOADED__) return;
  Object.defineProperty(window, "__IRAN_RTL_CONTENT_LOADED__", {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false
  });

  const PERSIAN_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;
  const EXCLUDED_SELECTOR = [
    "script", "style", "noscript", "template",
    "svg", "math", "canvas", "iframe", "object", "embed",
    "video", "audio", "pre", "code", "kbd", "samp",
    "input", "textarea", "select", "option",
    "[aria-hidden='true']", "[inert]", "[data-iran-rtl-ui]"
  ].join(",");

  const BLOCK_DISPLAYS = new Set([
    "block", "flow-root", "list-item", "table-cell", "table-caption",
    "inline-block", "flex", "inline-flex", "grid", "inline-grid"
  ]);
  const FLEX_GRID_DISPLAYS = new Set(["flex", "inline-flex", "grid", "inline-grid"]);
  const STYLE_PROPERTIES = ["text-align", "unicode-bidi", "font-family"];

  const originalStyles = new WeakMap();
  const appliedStyles = new WeakMap();
  const appliedElements = new Set();
  const activeObservers = new Map();

  let globalEnabled = false;
  let siteOverrides = {};
  let forceStyles = true;
  let overrideFont = false;
  let fontFamily = "Tahoma, Arial, sans-serif";
  let requestedFontFamily = "Tahoma, Arial, sans-serif";
  let settingsLoadVersion = 0;
  let includeEditors = true;
  let enabled = false;

  let pendingRoots = new Set();
  let scanTimer = null;

  function hasPersianText(element) {
    return PERSIAN_RE.test(element.textContent || "");
  }

  function isExcluded(element) {
    if (element.closest(EXCLUDED_SELECTOR)) return true;
    const editorRoot = element.closest("[contenteditable]:not([contenteditable='false'])");
    return Boolean(editorRoot && !includeEditors);
  }

  function getEffectiveHostname() {
    if (location.hostname) return location.hostname;

    try {
      const ancestorOrigin = window.location.ancestorOrigins && window.location.ancestorOrigins[0];
      if (ancestorOrigin) return new URL(ancestorOrigin).hostname;
    } catch (error) {}

    try {
      if (document.referrer) return new URL(document.referrer).hostname;
    } catch (error) {}

    return "";
  }

  function getDisplay(element) {
    return getComputedStyle(element).display;
  }

  function isFlexGridItem(element) {
    const parent = element.parentElement;
    if (!parent) return false;
    return FLEX_GRID_DISPLAYS.has(getDisplay(parent));
  }

  function hasPersianBlockChild(element) {
    for (const child of element.children) {
      const display = getDisplay(child);
      if (display === "none" || display === "contents") continue;
      if (display !== "inline" && (child.textContent || "").trim()) return true;
    }
    return false;
  }

  function hasDirectPersianText(element) {
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && PERSIAN_RE.test(node.nodeValue || "")) {
        return true;
      }
    }
    return false;
  }

  function isCandidate(element) {
    if (!(element instanceof Element)) return false;
    if (element === document.documentElement || element === document.body) return false;
    if (isExcluded(element)) return false;

    const style = getComputedStyle(element);
    if (style.display === "none" || style.display === "contents") return false;
    if (style.visibility === "hidden" || style.visibility === "collapse") return false;
    if (!hasPersianText(element)) return false;

    const flexGridItem = isFlexGridItem(element);
    if (!BLOCK_DISPLAYS.has(style.display) && !flexGridItem) return false;

    // Let inner text blocks handle their own alignment instead of changing an outer layout wrapper.
    if (hasPersianBlockChild(element)) return false;

    // Flex/grid containers with direct Persian text are valid text-bearing blocks.
    // Their layout properties are never changed; only text alignment is set.
    if (FLEX_GRID_DISPLAYS.has(style.display) && !hasDirectPersianText(element)) {
      const hasPersianFlexItem = [...element.children].some((child) => hasPersianText(child));
      if (hasPersianFlexItem) return false;
    }

    return true;
  }

  function getDesiredStyles() {
    const desired = {
      "text-align": "right",
      "unicode-bidi": "plaintext"
    };
    if (overrideFont) desired["font-family"] = fontFamily;
    return desired;
  }

  function saveOriginalStyles(element) {
    if (originalStyles.has(element)) return;
    const saved = {};
    for (const property of STYLE_PROPERTIES) {
      saved[property] = {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property)
      };
    }
    originalStyles.set(element, saved);
  }

  function applyFix(element) {
    saveOriginalStyles(element);
    const desired = getDesiredStyles();
    const priority = forceStyles ? "important" : "";
    const applied = {};
    const previous = appliedStyles.get(element) || {};

    // If font override was switched off, restore only the font property we previously set.
    if (!Object.prototype.hasOwnProperty.call(desired, "font-family") && previous["font-family"]) {
      const currentValue = element.style.getPropertyValue("font-family");
      const currentPriority = element.style.getPropertyPriority("font-family");
      if (currentValue === previous["font-family"].value && currentPriority === previous["font-family"].priority) {
        const original = originalStyles.get(element)["font-family"];
        if (original.value) element.style.setProperty("font-family", original.value, original.priority);
        else element.style.removeProperty("font-family");
      }
    }

    for (const [property, value] of Object.entries(desired)) {
      const currentValue = element.style.getPropertyValue(property);
      const currentPriority = element.style.getPropertyPriority(property);
      const lastApplied = previous[property];

      // If the site changed this inline property after our previous pass,
      // preserve the site's new value as the restoration target.
      if (lastApplied && (currentValue !== lastApplied.value || currentPriority !== lastApplied.priority)) {
        originalStyles.get(element)[property] = {
          value: currentValue,
          priority: currentPriority
        };
      }

      if (currentValue !== value || currentPriority !== priority) {
        element.style.setProperty(property, value, priority);
      }
      applied[property] = { value: element.style.getPropertyValue(property), priority: element.style.getPropertyPriority(property) };
    }

    appliedStyles.set(element, applied);
    appliedElements.add(element);
  }

  function restoreElement(element) {
    const saved = originalStyles.get(element);
    const applied = appliedStyles.get(element);
    if (!saved || !applied) {
      appliedElements.delete(element);
      originalStyles.delete(element);
      appliedStyles.delete(element);
      return;
    }

    for (const [property, appliedValue] of Object.entries(applied)) {
      const currentValue = element.style.getPropertyValue(property);
      const currentPriority = element.style.getPropertyPriority(property);
      if (currentValue !== appliedValue.value || currentPriority !== appliedValue.priority) continue;

      const original = saved[property];
      if (original.value) element.style.setProperty(property, original.value, original.priority);
      else element.style.removeProperty(property);
    }

    originalStyles.delete(element);
    appliedStyles.delete(element);
    appliedElements.delete(element);
  }

  function processElement(element) {
    if (!(element instanceof Element)) return;
    if (isCandidate(element)) applyFix(element);
    else if (appliedElements.has(element)) restoreElement(element);
  }

  function scheduleIdle(callback) {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(callback, { timeout: 250 });
    } else {
      setTimeout(() => callback({ timeRemaining: () => 0 }), 16);
    }
  }

  function scanRoot(root) {
    if (!enabled || !root) return;

    const inspectElement = (element) => {
      processElement(element);
      // A custom element's own shadow root is not included in querySelectorAll().
      if (element.shadowRoot && element.shadowRoot.mode === "open" && !element.hasAttribute("data-iran-rtl-ui")) {
        observeRoot(element.shadowRoot);
        scanRoot(element.shadowRoot);
      }
    };

    if (root instanceof Element) inspectElement(root);

    const elements = root.querySelectorAll ? root.querySelectorAll("*") : null;
    let index = 0;

    const finishScan = () => {
      // Re-evaluate ancestors of changed content, but never style html/body.
      let parent = root instanceof Element ? root.parentElement : null;
      while (parent && parent !== document.documentElement && parent !== document.body) {
        processElement(parent);
        parent = parent.parentElement;
      }
      cleanupDetachedElements();
    };

    if (!elements || !elements.length) {
      finishScan();
      return;
    }

    const processChunk = (deadline) => {
      if (!enabled) return;
      let processed = 0;
      while (index < elements.length && processed < 300 && (processed < 60 || deadline.timeRemaining() > 2)) {
        inspectElement(elements[index]);
        index += 1;
        processed += 1;
      }

      if (index < elements.length) scheduleIdle(processChunk);
      else finishScan();
    };

    processChunk({ timeRemaining: () => 50 });
  }

  function cleanupDetachedElements() {
    for (const element of appliedElements) {
      if (!element.isConnected) {
        appliedElements.delete(element);
        originalStyles.delete(element);
        appliedStyles.delete(element);
      }
    }

    for (const [root, observer] of activeObservers) {
      if (root instanceof ShadowRoot && !root.host.isConnected) {
        observer.disconnect();
        activeObservers.delete(root);
      }
    }
  }

  function restoreAll() {
    for (const element of Array.from(appliedElements)) restoreElement(element);
  }

  function scanDocument() {
    if (!enabled) {
      restoreAll();
      return;
    }
    if (document.body) scanRoot(document.body);
  }

  function scheduleScan(root) {
    if (!enabled || !root) return;
    let element = root;
    if (element.nodeType === Node.TEXT_NODE) element = element.parentElement;
    if (element instanceof Element || element instanceof ShadowRoot) pendingRoots.add(element);

    if (scanTimer !== null) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      const allRoots = Array.from(pendingRoots);
      pendingRoots.clear();
      const roots = allRoots.filter(item => !allRoots.some(other => other !== item && other.contains(item)));
      for (const item of roots) {
        if (item instanceof ShadowRoot || item.isConnected) scanRoot(item);
      }
    }, 75);
  }

  function observeRoot(root) {
    if (!root || activeObservers.has(root)) return;

    const observer = new MutationObserver((mutations) => {
      if (!enabled) return;
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          scheduleScan(mutation.target);
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
              scheduleScan(node);
            }
          }
        } else if (mutation.type === "characterData") {
          scheduleScan(mutation.target);
        } else if (mutation.type === "attributes") {
          scheduleScan(mutation.target);
        }
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "dir", "hidden", "aria-hidden", "contenteditable"]
    });
    activeObservers.set(root, observer);
  }

  function getSiteEnabled() {
    if (!globalEnabled) return false;
    const currentHost = getEffectiveHostname();
    return !currentHost || !Object.prototype.hasOwnProperty.call(siteOverrides, currentHost) || Boolean(siteOverrides[currentHost]);
  }

  const loadedLocalFonts = new Set();

  function decodeBase64Font(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function loadLocalFont(fontId) {
    try {
      const result = await chrome.runtime.sendMessage({ type: "getLocalFont", fontId });
      if (!result || !result.data || !result.cssFamily) return null;
      const family = result.cssFamily;
      if (!loadedLocalFonts.has(family)) {
        const bytes = decodeBase64Font(result.data);
        const face = new FontFace(family, bytes.buffer, { weight: "100 900", style: "normal" });
        await face.load();
        document.fonts.add(face);
        loadedLocalFonts.add(family);
      }
      return `"${family}", Tahoma, Arial, sans-serif`;
    } catch (error) {
      return null;
    }
  }

  async function loadSettings() {
    try {
      const settings = await chrome.storage.local.get({
        globalEnabled: false,
        siteOverrides: {},
        forceStyles: true,
        overrideFont: false,
        fontFamily: "Tahoma, Arial, sans-serif",
        includeEditors: true
      });

      const loadVersion = ++settingsLoadVersion;
      const previousStyleConfig = JSON.stringify({ forceStyles, overrideFont, fontFamily, includeEditors });
      globalEnabled = Boolean(settings.globalEnabled);
      siteOverrides = settings.siteOverrides && typeof settings.siteOverrides === "object" ? settings.siteOverrides : {};
      forceStyles = Boolean(settings.forceStyles);
      overrideFont = Boolean(settings.overrideFont);
      requestedFontFamily = typeof settings.fontFamily === "string" ? settings.fontFamily : "Tahoma, Arial, sans-serif";
      fontFamily = requestedFontFamily;
      if (overrideFont && globalEnabled && requestedFontFamily.startsWith("localfont:")) {
        const fontId = requestedFontFamily.slice("localfont:".length);
        const loadedFamily = await loadLocalFont(fontId);
        if (loadVersion !== settingsLoadVersion) return;
        if (loadedFamily) fontFamily = loadedFamily;
        else {
          fontFamily = "Tahoma, Arial, sans-serif";
          overrideFont = false;
        }
      }
      includeEditors = Boolean(settings.includeEditors);

      if (loadVersion !== settingsLoadVersion) return;
      const nextStyleConfig = JSON.stringify({ forceStyles, overrideFont, fontFamily, includeEditors });
      if (previousStyleConfig !== nextStyleConfig) restoreAll();

      enabled = getSiteEnabled();
      if (enabled) scanDocument();
      else restoreAll();
    } catch (error) {
      enabled = false;
      restoreAll();
    }
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    const relevant = ["globalEnabled", "siteOverrides", "forceStyles", "overrideFont", "fontFamily", "includeEditors"];
    if (relevant.some((key) => changes[key])) loadSettings();
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || typeof message.type !== "string") return;

    if (message.type === "getStatus") {
      sendResponse({ enabled, count: appliedElements.size, host: getEffectiveHostname() });
      return;
    }

    if (message.type === "rescan") {
      if (enabled) scanDocument();
      sendResponse({ enabled, count: appliedElements.size, host: getEffectiveHostname() });
      return;
    }

    if (message.type === "toggleCurrentSite") {
      const currentHost = getEffectiveHostname();
      if (!currentHost) {
        sendResponse({ enabled: false });
        return;
      }
      const currentPreference = Object.prototype.hasOwnProperty.call(siteOverrides, currentHost)
        ? Boolean(siteOverrides[currentHost])
        : true;
      const nextOverrides = { ...siteOverrides, [currentHost]: !currentPreference };
      chrome.storage.local.set({ siteOverrides: nextOverrides }).then(() => {
        sendResponse({ enabled: globalEnabled && !currentPreference });
      }).catch(() => sendResponse({ enabled }));
      return true;
    }

    if (message.type === "editorTool") {
      handleEditorToolMessage(message).then(sendResponse).catch(() => sendResponse({ ok: false }));
      return true;
    }

    if (message.type === "iranRtlPermissionsChanged") {
      chrome.runtime.sendMessage({ type: "checkFrameAccess" }, (response) => {
        if (chrome.runtime.lastError || !response || !response.granted) {
          enabled = false;
          restoreAll();
          if (editorHost) setEditorMode("off");
          // Stop watching a document whose host access has been revoked.
          for (const observer of activeObservers.values()) observer.disconnect();
          activeObservers.clear();
        } else {
          loadSettings();
        }
      });
      sendResponse({ received: true });
      return;
    }
  });


  // Page-local annotation tools (highlight, underline marker, pen and sticky notes).
  const EDITOR_COLORS = {
    yellow: "#FFE16A",
    green: "#79E6A8",
    blue: "#82C8FF",
    pink: "#FF9FCB"
  };
  const editorPageKey = `iranRtlEditorData:${encodeURIComponent(`${location.origin}${location.pathname}`)}`;
  let editorMode = "off";
  let editorColor = "yellow";
  let editorWidth = 4;
  let editorPageData = { highlights: [], strokes: [], notes: [] };
  let editorHost = null;
  let editorShadow = null;
  let editorCanvas = null;
  let editorContext = null;
  let editorDock = null;
  let selectionBar = null;
  let noteLayer = null;
  let savedSelectionRange = null;
  let currentStroke = null;
  let selectionTimer = null;
  const activeHighlightNames = new Set();

  function editorIcon(name, alt = "") {
    const image = document.createElement("img");
    image.src = chrome.runtime.getURL(`assets/ui-icons/${name}.png`);
    image.alt = alt;
    image.setAttribute("aria-hidden", "true");
    return image;
  }

  function editorButton(label, iconName, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.title = label;
    button.setAttribute("aria-label", label);
    if (iconName) button.append(editorIcon(iconName));
    return button;
  }

  function ensureEditorUI() {
    if (editorHost && editorShadow) return;
    editorHost = document.createElement("div");
    editorHost.id = "iran-rtl-editor-overlay";
    editorHost.setAttribute("data-iran-rtl-ui", "true");
    editorHost.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
    editorShadow = editorHost.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      :host{all:initial}
      *{box-sizing:border-box;font-family:Inter,"Segoe UI",Tahoma,Arial,sans-serif}
      #ink{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;touch-action:none;cursor:crosshair}
      #dock{position:fixed;right:16px;bottom:16px;display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid rgba(14,124,199,.40);border-radius:16px;background:rgba(15,30,46,.96);color:#f7f8ff;box-shadow:0 12px 36px rgba(0,0,0,.32),0 0 24px rgba(14,124,199,.12);pointer-events:auto;backdrop-filter:blur(16px)}
      #dock[hidden],#selection[hidden]{display:none}
      #dock .mode{display:flex;align-items:center;gap:7px;min-width:0;font-size:12px;font-weight:700;white-space:nowrap}
      #dock .mode img{width:26px;height:26px}
      button{border:0;cursor:pointer}
      .action{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,.08);color:#fff}
      .action:hover{background:rgba(255,255,255,.16)}
      .action img{width:23px;height:23px}
      .stop{width:auto;padding:0 11px;background:linear-gradient(135deg,#075D9B,#0E7CC7);font-size:11px;font-weight:700}
      #selection{position:fixed;display:flex;align-items:center;gap:7px;padding:8px 10px;border:1px solid rgba(14,124,199,.40);border-radius:13px;background:rgba(15,30,46,.97);box-shadow:0 10px 30px rgba(0,0,0,.3);pointer-events:auto;color:#fff;white-space:nowrap}
      #selection .label{font-size:11px;font-weight:700;margin-right:2px}
      .swatch{width:19px;height:19px;border:2px solid rgba(255,255,255,.75);border-radius:50%;padding:0}
      .swatch.selected{outline:2px solid #fff;outline-offset:2px}
      .apply{height:30px;padding:0 10px;border-radius:9px;background:linear-gradient(135deg,#0E7CC7,#075D9B);color:white;font-size:11px;font-weight:750}
      #toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);padding:9px 14px;border:1px solid rgba(14,124,199,.40);border-radius:12px;background:rgba(15,30,46,.97);color:#fff;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.28);pointer-events:none;opacity:0;transition:opacity .18s ease}
      #toast.show{opacity:1}
      .note-card{position:fixed;width:228px;max-width:calc(100vw - 24px);padding:10px;border:1px solid rgba(250,211,91,.65);border-radius:12px;background:rgba(255,246,190,.97);color:#283047;box-shadow:0 10px 28px rgba(0,0,0,.22);pointer-events:auto}
      .note-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;font-size:11px;font-weight:800;color:#4b4d60}
      .note-head button{padding:3px 6px;border-radius:6px;background:rgba(40,48,71,.1);color:#30364a;font-size:10px}
      .note-body{font-size:12px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;max-height:150px;overflow:auto}
      .note-editor{position:fixed;width:245px;padding:10px;border:1px solid rgba(250,211,91,.8);border-radius:13px;background:#fff5b9;color:#263047;box-shadow:0 12px 34px rgba(0,0,0,.28);pointer-events:auto}
      .note-editor textarea{display:block;width:100%;min-height:92px;resize:vertical;border:1px solid rgba(45,55,80,.2);border-radius:8px;padding:8px;background:#fffdf0;color:#25304a;font:12px/1.5 "Segoe UI",Tahoma,Arial,sans-serif;outline:none}
      .note-editor textarea:focus{border-color:#0E7CC7}
      .note-actions{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}
      .note-actions button{padding:6px 10px;border-radius:8px;background:#e8eaf3;color:#30364a;font-size:11px}
      .note-actions .save{background:#075D9B;color:white}
      @media(prefers-reduced-motion:reduce){#toast{transition:none}}
    `;
    editorCanvas = document.createElement("canvas");
    editorCanvas.id = "ink";
    editorCanvas.setAttribute("aria-label", "NEXORA RTL drawing layer");
    editorDock = document.createElement("div");
    editorDock.id = "dock";
    editorDock.hidden = true;
    selectionBar = document.createElement("div");
    selectionBar.id = "selection";
    selectionBar.hidden = true;
    noteLayer = document.createElement("div");
    noteLayer.id = "notes";
    const toast = document.createElement("div");
    toast.id = "toast";
    toast.setAttribute("role", "status");
    editorShadow.append(style, editorCanvas, editorDock, selectionBar, noteLayer, toast);
    document.documentElement.append(editorHost);
    editorContext = editorCanvas.getContext("2d");

    editorCanvas.addEventListener("pointerdown", onEditorPointerDown);
    editorCanvas.addEventListener("pointermove", onEditorPointerMove);
    editorCanvas.addEventListener("pointerup", onEditorPointerUp);
    editorCanvas.addEventListener("pointercancel", onEditorPointerUp);
    window.addEventListener("scroll", () => { renderEditorCanvas(); positionEditorNotes(); }, { passive: true });
    window.addEventListener("resize", renderEditorCanvas);
    document.addEventListener("selectionchange", scheduleSelectionToolbar);
    document.addEventListener("mouseup", scheduleSelectionToolbar);
    document.addEventListener("keyup", scheduleSelectionToolbar);
    document.addEventListener("click", onEditorDocumentClick, true);
  }

  function editorToast(message) {
    if (!editorShadow) return;
    const toast = editorShadow.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(editorToast.timer);
    editorToast.timer = setTimeout(() => toast.classList.remove("show"), 2300);
  }

  function renderEditorDock() {
    if (!editorDock) return;
    editorDock.replaceChildren();
    if (editorMode === "off") {
      editorDock.hidden = true;
      return;
    }
    editorDock.hidden = false;
    const labels = {
      highlight: "Highlighter active",
      marker: "Marker active",
      pen: "Pen active · draw on page",
      note: "Sticky note · click page"
    };
    const modeIcons = { highlight: "highlighter", marker: "marker", pen: "pen", note: "note" };
    const mode = document.createElement("span");
    mode.className = "mode";
    mode.append(editorIcon(modeIcons[editorMode]), document.createTextNode(labels[editorMode] || "Page tools"));
    const clear = editorButton("Clear annotations on this page", "eraser", "action");
    clear.addEventListener("click", clearEditorPageData);
    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "action stop";
    stop.textContent = "Finish";
    stop.addEventListener("click", () => setEditorMode("off"));
    editorDock.append(mode, clear, stop);
  }

  function showSelectionToolbar(range) {
    if (!selectionBar || !range || range.collapsed) return;
    savedSelectionRange = range.cloneRange();
    selectionBar.replaceChildren();
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = editorMode === "marker" ? "Marker" : "Highlight";
    selectionBar.append(label);
    for (const [key, color] of Object.entries(EDITOR_COLORS)) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "swatch";
      swatch.title = key;
      swatch.style.background = color;
      swatch.classList.toggle("selected", key === editorColor);
      swatch.addEventListener("mousedown", (event) => event.preventDefault());
      swatch.addEventListener("click", () => {
        editorColor = key;
        selectionBar.querySelectorAll(".swatch").forEach((item) => item.classList.toggle("selected", item === swatch));
      });
      selectionBar.append(swatch);
    }
    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "apply";
    apply.textContent = editorMode === "marker" ? "Underline" : "Highlight";
    apply.addEventListener("mousedown", (event) => event.preventDefault());
    apply.addEventListener("click", applySelectedAnnotation);
    selectionBar.append(apply);
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "action";
    cancel.textContent = "×";
    cancel.title = "Close";
    cancel.addEventListener("mousedown", (event) => event.preventDefault());
    cancel.addEventListener("click", () => { selectionBar.hidden = true; });
    selectionBar.append(cancel);

    const rect = range.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - 310, rect.left + rect.width / 2 - 150));
    const top = rect.top > 76 ? rect.top - 58 : Math.min(window.innerHeight - 55, rect.bottom + 10);
    selectionBar.style.left = `${left}px`;
    selectionBar.style.top = `${Math.max(8, top)}px`;
    selectionBar.hidden = false;
  }

  function scheduleSelectionToolbar() {
    if (editorMode !== "highlight" && editorMode !== "marker") return;
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.toString().trim()) {
        if (selectionBar) selectionBar.hidden = true;
        return;
      }
      const range = selection.getRangeAt(0);
      if (editorHost && editorHost.contains(range.commonAncestorContainer)) return;
      showSelectionToolbar(range);
    }, 100);
  }

  function getEditorTextIndex() {
    const nodes = [];
    let text = "";
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const value = node.nodeValue || "";
        const parent = node.parentElement;
        if (!value || !value.trim() || !parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest("script,style,noscript,template,svg,canvas,textarea,input,select,option,[aria-hidden='true'],[data-iran-rtl-ui]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      const start = text.length;
      text += node.nodeValue || "";
      nodes.push({ node, start, end: text.length });
    }
    return { text, nodes, map: new Map(nodes.map((item) => [item.node, item])) };
  }

  function pointToTextOffset(node, offset, index) {
    const item = index.map.get(node);
    return item ? Math.max(item.start, Math.min(item.end, item.start + offset)) : null;
  }

  function textOffsetToPoint(offset, index) {
    for (const item of index.nodes) {
      if (offset >= item.start && offset <= item.end) {
        return { node: item.node, offset: Math.max(0, Math.min(item.end - item.start, offset - item.start)) };
      }
    }
    return null;
  }

  function findAnnotationRange(annotation, index) {
    if (!annotation.text) return null;
    let cursor = 0;
    let bestIndex = -1;
    let bestScore = -1;
    while (cursor <= index.text.length) {
      const found = index.text.indexOf(annotation.text, cursor);
      if (found < 0) break;
      const before = index.text.slice(Math.max(0, found - (annotation.prefix || "").length), found);
      const after = index.text.slice(found + annotation.text.length, found + annotation.text.length + (annotation.suffix || "").length);
      let score = 0;
      if (annotation.prefix && before.endsWith(annotation.prefix)) score += 2;
      if (annotation.suffix && after.startsWith(annotation.suffix)) score += 2;
      if (score > bestScore) { bestScore = score; bestIndex = found; }
      if (score === 4) break;
      cursor = found + 1;
    }
    if (bestIndex < 0) return null;
    const start = textOffsetToPoint(bestIndex, index);
    const end = textOffsetToPoint(bestIndex + annotation.text.length, index);
    if (!start || !end) return null;
    const range = document.createRange();
    try {
      range.setStart(start.node, start.offset);
      range.setEnd(end.node, end.offset);
      return range;
    } catch (error) {
      return null;
    }
  }

  function renderStoredHighlights() {
    if (!window.CSS || !CSS.highlights || typeof window.Highlight !== "function") return;
    for (const name of activeHighlightNames) CSS.highlights.delete(name);
    activeHighlightNames.clear();
    const index = getEditorTextIndex();
    const groups = new Map();
    for (const item of editorPageData.highlights || []) {
      const range = findAnnotationRange(item, index);
      if (!range) continue;
      const name = `iran-rtl-${item.type}-${item.color}`;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(range);
    }
    for (const [name, ranges] of groups) {
      CSS.highlights.set(name, new Highlight(...ranges));
      activeHighlightNames.add(name);
    }
    let style = document.getElementById("iran-rtl-highlight-styles");
    if (!style) {
      style = document.createElement("style");
      style.id = "iran-rtl-highlight-styles";
      (document.head || document.documentElement).append(style);
    }
    const rules = [];
    for (const [key, color] of Object.entries(EDITOR_COLORS)) {
      rules.push(`::highlight(iran-rtl-highlight-${key}){background-color:${color};color:inherit;text-decoration:none}`);
      rules.push(`::highlight(iran-rtl-marker-${key}){background-color:transparent;color:inherit;text-decoration:underline 3px ${color};text-underline-offset:2px}`);
    }
    style.textContent = rules.join("\n");
  }

  async function applySelectedAnnotation() {
    if (!savedSelectionRange) return;
    const range = savedSelectionRange.cloneRange();
    const selectedText = range.toString();
    if (!selectedText.trim()) return;
    const index = getEditorTextIndex();
    const start = pointToTextOffset(range.startContainer, range.startOffset, index);
    const end = pointToTextOffset(range.endContainer, range.endOffset, index);
    const quote = selectedText.slice(0, 2000);
    const effectiveEnd = start === null ? end : start + quote.length;
    const annotation = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      type: editorMode === "marker" ? "marker" : "highlight",
      color: Object.prototype.hasOwnProperty.call(EDITOR_COLORS, editorColor) ? editorColor : "yellow",
      text: quote,
      prefix: start === null ? "" : index.text.slice(Math.max(0, start - 36), start),
      suffix: effectiveEnd === null ? "" : index.text.slice(effectiveEnd, effectiveEnd + 36)
    };
    editorPageData.highlights = [...(editorPageData.highlights || []), annotation].slice(-150);
    await chrome.storage.local.set({ [editorPageKey]: editorPageData });
    renderStoredHighlights();
    if (selectionBar) selectionBar.hidden = true;
    const selection = window.getSelection();
    if (selection) selection.removeAllRanges();
    editorToast(annotation.type === "marker" ? "Underline saved on this page" : "Highlight saved on this page");
  }

  function positionEditorNotes() {
    if (!noteLayer) return;
    for (const card of noteLayer.querySelectorAll(".note-card,.note-editor")) {
      const x = Number(card.dataset.pageX || 0);
      const y = Number(card.dataset.pageY || 0);
      card.style.left = `${x - window.scrollX}px`;
      card.style.top = `${y - window.scrollY}px`;
    }
  }

  function renderEditorNotes() {
    if (!noteLayer) return;
    noteLayer.replaceChildren();
    for (const note of editorPageData.notes || []) {
      const card = document.createElement("div");
      card.className = "note-card";
      card.dataset.pageX = String(note.x);
      card.dataset.pageY = String(note.y);
      card.style.borderColor = note.color || "#F4D56B";
      card.style.background = `color-mix(in srgb, ${note.color || "#FFE16A"} 34%, #fff8d8)`;
      const head = document.createElement("div");
      head.className = "note-head";
      const title = document.createElement("span");
      title.textContent = "NEXORA RTL · Note";
      const actions = document.createElement("span");
      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.addEventListener("click", () => openNoteEditor(note.x, note.y, note));
      const remove = document.createElement("button");
      remove.textContent = "×";
      remove.title = "Delete note";
      remove.addEventListener("click", async () => {
        editorPageData.notes = editorPageData.notes.filter((item) => item.id !== note.id);
        await chrome.storage.local.set({ [editorPageKey]: editorPageData });
        renderEditorNotes();
      });
      actions.append(edit, remove);
      head.append(title, actions);
      const body = document.createElement("div");
      body.className = "note-body";
      body.textContent = note.text;
      card.append(head, body);
      noteLayer.append(card);
    }
    positionEditorNotes();
  }

  function openNoteEditor(pageX, pageY, existing = null) {
    const editor = document.createElement("div");
    editor.className = "note-editor";
    editor.dataset.pageX = String(existing ? existing.x : pageX);
    editor.dataset.pageY = String(existing ? existing.y : pageY);
    const noteColor = existing ? (existing.color || EDITOR_COLORS.yellow) : (EDITOR_COLORS[editorColor] || EDITOR_COLORS.yellow);
    editor.style.background = `color-mix(in srgb, ${noteColor} 34%, #fff8d8)`;
    editor.style.borderColor = noteColor;
    const textarea = document.createElement("textarea");
    textarea.placeholder = "Write a note for this page…";
    textarea.value = existing ? existing.text : "";
    const actions = document.createElement("div");
    actions.className = "note-actions";
    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => editor.remove());
    const save = document.createElement("button");
    save.className = "save";
    save.textContent = "Save note";
    save.addEventListener("click", async () => {
      const text = textarea.value.trim();
      if (!text) { editor.remove(); return; }
      const note = existing
        ? { ...existing, text }
        : { id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, x: pageX, y: pageY, text, color: EDITOR_COLORS[editorColor] || EDITOR_COLORS.yellow };
      if (existing) editorPageData.notes = editorPageData.notes.map((item) => item.id === existing.id ? note : item);
      else editorPageData.notes = [...(editorPageData.notes || []), note].slice(-40);
      await chrome.storage.local.set({ [editorPageKey]: editorPageData });
      renderEditorNotes();
    });
    actions.append(cancel, save);
    editor.append(textarea, actions);
    noteLayer.append(editor);
    positionEditorNotes();
    textarea.focus();
  }

  function onEditorDocumentClick(event) {
    if (editorMode !== "note" || !editorHost) return;
    if (event.composedPath().includes(editorHost)) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest("input,textarea,select,button,a,[contenteditable='true'],[role='button']")) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openNoteEditor(event.pageX, event.pageY);
  }

  function resizeEditorCanvas() {
    if (!editorCanvas || !editorContext) return;
    const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    editorCanvas.width = Math.round(window.innerWidth * ratio);
    editorCanvas.height = Math.round(window.innerHeight * ratio);
    editorCanvas.style.width = `${window.innerWidth}px`;
    editorCanvas.style.height = `${window.innerHeight}px`;
    editorContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    renderEditorCanvas();
  }

  function drawEditorStroke(stroke) {
    if (!editorContext || !stroke.points || !stroke.points.length) return;
    const points = stroke.points;
    editorContext.beginPath();
    editorContext.strokeStyle = stroke.color || "#7A68FF";
    editorContext.lineWidth = stroke.width || 4;
    editorContext.lineCap = "round";
    editorContext.lineJoin = "round";
    editorContext.moveTo(points[0].x - window.scrollX, points[0].y - window.scrollY);
    for (let i = 1; i < points.length; i += 1) {
      editorContext.lineTo(points[i].x - window.scrollX, points[i].y - window.scrollY);
    }
    if (points.length === 1) {
      editorContext.lineTo(points[0].x - window.scrollX + 0.1, points[0].y - window.scrollY + 0.1);
    }
    editorContext.stroke();
  }

  function renderEditorCanvas() {
    if (!editorCanvas || !editorContext) return;
    if (editorCanvas.width !== Math.round(window.innerWidth * Math.max(1, Math.min(2, window.devicePixelRatio || 1)))) resizeEditorCanvas();
    const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    editorContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    editorContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const stroke of editorPageData.strokes || []) drawEditorStroke(stroke);
    if (currentStroke) drawEditorStroke(currentStroke);
  }

  function onEditorPointerDown(event) {
    if (editorMode !== "pen") return;
    event.preventDefault();
    currentStroke = {
      color: EDITOR_COLORS[editorColor] || EDITOR_COLORS.yellow,
      width: editorWidth,
      points: [{ x: event.pageX, y: event.pageY }]
    };
    try { editorCanvas.setPointerCapture(event.pointerId); } catch (error) {}
    renderEditorCanvas();
  }

  function onEditorPointerMove(event) {
    if (editorMode !== "pen" || !currentStroke) return;
    event.preventDefault();
    const previous = currentStroke.points[currentStroke.points.length - 1];
    if (Math.hypot(event.pageX - previous.x, event.pageY - previous.y) < 1.5) return;
    if (currentStroke.points.length < 1200) currentStroke.points.push({ x: event.pageX, y: event.pageY });
    renderEditorCanvas();
  }

  async function onEditorPointerUp(event) {
    if (!currentStroke) return;
    if (event) event.preventDefault();
    editorPageData.strokes = [...(editorPageData.strokes || []), currentStroke].slice(-80);
    currentStroke = null;
    await chrome.storage.local.set({ [editorPageKey]: editorPageData });
    renderEditorCanvas();
    editorToast("Drawing saved on this page");
  }

  async function clearEditorPageData() {
    editorPageData = { highlights: [], strokes: [], notes: [] };
    await chrome.storage.local.set({ [editorPageKey]: editorPageData });
    renderStoredHighlights();
    renderEditorCanvas();
    renderEditorNotes();
    if (selectionBar) selectionBar.hidden = true;
    editorToast("Page annotations cleared");
  }

  function setEditorMode(mode, options = {}) {
    const valid = new Set(["off", "highlight", "marker", "pen", "note"]);
    editorMode = valid.has(mode) ? mode : "off";
    if (Object.prototype.hasOwnProperty.call(EDITOR_COLORS, options.color)) editorColor = options.color;
    editorWidth = Math.max(2, Math.min(12, Number(options.width) || 4));
    ensureEditorUI();
    if (editorMode !== "highlight" && editorMode !== "marker" && selectionBar) selectionBar.hidden = true;
    editorCanvas.style.pointerEvents = editorMode === "pen" ? "auto" : "none";
    editorCanvas.style.cursor = editorMode === "pen" ? "crosshair" : "default";
    renderEditorDock();
    if (editorMode === "highlight" || editorMode === "marker") {
      editorToast(editorMode === "marker" ? "Select text to underline" : "Select text to highlight");
    } else if (editorMode === "pen") {
      editorToast("Draw anywhere on the page · Finish to exit");
    } else if (editorMode === "note") {
      editorToast("Click a free area to place a note");
    }
    renderEditorCanvas();
  }

  async function handleEditorToolMessage(message) {
    ensureEditorUI();
    if (message.mode === "clear") {
      await clearEditorPageData();
      return { ok: true, mode: editorMode };
    }
    setEditorMode(message.mode, { color: message.color, width: message.width });
    return { ok: true, mode: editorMode };
  }

  async function initializeEditorTools() {
    const stored = await chrome.storage.local.get(editorPageKey);
    const data = stored[editorPageKey];
    if (data && typeof data === "object") {
      editorPageData = {
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        strokes: Array.isArray(data.strokes) ? data.strokes : [],
        notes: Array.isArray(data.notes) ? data.notes : []
      };
    }
    const hasSavedAnnotations = editorPageData.highlights.length || editorPageData.strokes.length || editorPageData.notes.length;
    if (!hasSavedAnnotations && !editorHost) return;
    ensureEditorUI();
    renderStoredHighlights();
    resizeEditorCanvas();
    renderEditorNotes();
  }

  observeRoot(document.documentElement);
  loadSettings();
  initializeEditorTools().catch(() => {});
})();
