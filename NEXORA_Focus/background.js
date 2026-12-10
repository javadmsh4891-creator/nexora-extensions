// Copyright 2022 Google LLC
// Licensed under the Apache License, Version 2.0 (the "License");
// http://www.apache.org/licenses/LICENSE-2.0
// Modified 2026: independent derivative, not an official Google product.
chrome.runtime.onInstalled.addListener(()=>chrome.action.setBadgeText({text:'OFF'}));
chrome.tabs.onUpdated.addListener((tabId,change)=>{if(change.status==='loading')chrome.action.setBadgeText({tabId,text:'OFF'});});
