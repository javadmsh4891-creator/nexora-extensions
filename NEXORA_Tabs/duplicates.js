// Plan against one current-window snapshot. Keep pinned, active and non-web tabs.
export function duplicates(tabs) {
  const found = new Set();
  const result = [];
  const sorted = tabs.slice().sort((a, b) =>
    Number(b.pinned) - Number(a.pinned) || Number(b.active) - Number(a.active) || a.index - b.index);
  for (const tab of sorted) {
    if (!/^https?:\/\//i.test(tab.url || '') || tab.pendingUrl) continue;
    if (found.has(tab.url) && !tab.pinned && !tab.active) result.push(tab);
    found.add(tab.url);
  }
  return result;
}

export function stillApproved(approved, fresh) {
  const urls = new Map(approved.map(tab => [tab.id, tab.url]));
  return duplicates(fresh).filter(tab => urls.get(tab.id) === tab.url).map(tab => tab.id);
}
