"use strict";

importScripts("font-library.js");

const REGISTERED_SCRIPT_ID = "iran-rtl-auto-site-script";
const WEB_ORIGIN_PATTERN = /^https?:\/\//i;
let syncPromise = null;

function getWebOrigins(origins = []) {
  return [...new Set(origins.filter((origin) =>
    typeof origin === "string" && WEB_ORIGIN_PATTERN.test(origin)
  ))].sort();
}

async function syncRegisteredContentScript() {
  if (syncPromise) return syncPromise;

  syncPromise = (async () => {
    const permissionState = await chrome.permissions.getAll();
    const matches = getWebOrigins(permissionState.origins || []);
    const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [REGISTERED_SCRIPT_ID] });
    const existing = registered[0];
    const expectedJs = ["content.js"];
    const sameMatches = existing && JSON.stringify([...(existing.matches || [])].sort()) === JSON.stringify(matches);
    const sameScripts = existing && JSON.stringify(existing.js || []) === JSON.stringify(expectedJs);
    if (sameMatches && sameScripts) return { registered: true, matches };

    if (existing) await chrome.scripting.unregisterContentScripts({ ids: [REGISTERED_SCRIPT_ID] });
    if (!matches.length) return { registered: false, matches: [] };

    const script = {
      id: REGISTERED_SCRIPT_ID,
      matches,
      js: expectedJs,
      runAt: "document_idle",
      allFrames: true,
      persistAcrossSessions: true,
      matchOriginAsFallback: true
    };
    try {
      await chrome.scripting.registerContentScripts([script]);
    } catch (error) {
      delete script.matchOriginAsFallback;
      await chrome.scripting.registerContentScripts([script]);
    }
    return { registered: true, matches };
  })();

  try { return await syncPromise; }
  finally { syncPromise = null; }
}

async function injectIntoAlreadyOpenTabs(origins) {
  if (!origins || !origins.length) return;
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: origins }); }
  catch (error) { return; }

  await Promise.all(tabs.filter((tab) => typeof tab.id === "number").map(async (tab) => {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["content.js"] });
    } catch (allFramesError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [0] }, files: ["content.js"] });
      } catch (topFrameError) {
        // Restricted browser pages and inaccessible frames are expected to fail.
      }
    }
  }));
}

async function refreshAccessAndInject() {
  const state = await syncRegisteredContentScript();
  await injectIntoAlreadyOpenTabs(state.matches);
  return state;
}

chrome.runtime.onInstalled.addListener(() => refreshAccessAndInject().catch(() => {}));
chrome.runtime.onStartup.addListener(() => refreshAccessAndInject().catch(() => {}));
chrome.permissions.onAdded.addListener(() => refreshAccessAndInject().catch(() => {}));

chrome.permissions.onRemoved.addListener(() => {
  syncRegisteredContentScript().catch(() => {});
  chrome.tabs.query({}).then((tabs) => {
    for (const tab of tabs) {
      if (typeof tab.id !== "number") continue;
      chrome.tabs.sendMessage(tab.id, { type: "iranRtlPermissionsChanged" }, () => { void chrome.runtime.lastError; });
    }
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return;

  if (message.type === "syncAccess") {
    refreshAccessAndInject().then(sendResponse).catch(() => sendResponse({ registered: false, matches: [] }));
    return true;
  }

  if (message.type === "getLocalFont") {
    if (typeof message.fontId !== "string" || !/^[a-f0-9]{64}$/i.test(message.fontId)) {
      sendResponse(null);
      return;
    }
    IranRtlFonts.getFontData(message.fontId).then(sendResponse).catch(() => sendResponse(null));
    return true;
  }

  if (message.type === "checkFrameAccess") {
    let originPattern = null;
    try {
      const frameUrl = new URL(sender.url);
      if (frameUrl.protocol === "http:" || frameUrl.protocol === "https:") {
        originPattern = `${frameUrl.protocol}//${frameUrl.hostname}/*`;
      }
    } catch (error) {
      sendResponse({ granted: false });
      return;
    }
    if (!originPattern) {
      sendResponse({ granted: false });
      return;
    }
    chrome.permissions.contains({ origins: [originPattern] })
      .then((granted) => sendResponse({ granted }))
      .catch(() => sendResponse({ granted: false }));
    return true;
  }
});

chrome.commands.onCommand.addListener(async command => {
  if (command !== 'toggle-current-site') return;
  try {
    const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
    if (!tab?.id || !/^https?:\/\//i.test(tab.url||'')) return;
    const u=new URL(tab.url), pattern=`${u.protocol}//${u.hostname}/*`;
    if (!await chrome.permissions.contains({origins:[pattern]})) return;
    await chrome.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},files:['content.js']});
    await chrome.tabs.sendMessage(tab.id,{type:'toggleCurrentSite'},{frameId:0});
  } catch(e) { /* inaccessible or closed tab */ }
});
