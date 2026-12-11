// All edits and imports use the same lock and read the latest stored records.
export async function updateRecords(key, change) {
  return navigator.locks.request('nexora.import.' + key, async () => {
    const { [key]: stored } = await chrome.storage.local.get({ [key]: [] });
    if (!Array.isArray(stored)) throw Error('Stored data is invalid. No changes were made.');
    const records = change(stored);
    if (records !== stored) await chrome.storage.local.set({ [key]: records });
    return records;
  });
}

export function editRecord(records, id, patch, expected = {}) {
  const index = records.findIndex(item => item.id === id);
  if (index < 0) throw Error('This item was deleted in another window.');
  const current = records[index];
  if (Object.entries(expected).some(([key, value]) => current[key] !== value)) {
    throw Error('This item changed in another window. Reopen it before editing.');
  }
  const next = records.slice();
  next[index] = {...current, ...patch};
  return next;
}

export async function mergeBackup(key, rows, normalize) {
  let added = 0;
  const records = await updateRecords(key, stored => {
    const known = new Set(stored.map(item => item?.id));
    const merged = stored.slice();
    for (const row of rows) {
      const id = typeof row.id === 'string' && row.id ? row.id : crypto.randomUUID();
      if (known.has(id)) continue;
      merged.push(normalize(row, id));
      known.add(id);
    }
    added = merged.length - stored.length;
    return added ? merged : stored;
  });
  return { records, added };
}
