// Serialize backup merges across extension pages on this origin. Re-read inside
// the lock so consecutive imports see the last successful commit.
export async function mergeBackup(key, rows, normalize) {
  return navigator.locks.request('nexora.import.' + key, async () => {
    const { [key]: stored } = await chrome.storage.local.get({ [key]: [] });
    if (!Array.isArray(stored)) throw Error('Stored data is invalid. No changes were made.');
    const known = new Set(stored.map(item => item?.id));
    const merged = stored.slice();
    for (const row of rows) {
      const id = typeof row.id === 'string' && row.id ? row.id : crypto.randomUUID();
      if (known.has(id)) continue;
      merged.push(normalize(row, id));
      known.add(id);
    }
    const added = merged.length - stored.length;
    if (added) await chrome.storage.local.set({ [key]: merged });
    return { records: merged, added };
  });
}
