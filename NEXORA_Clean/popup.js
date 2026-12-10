const byId = id => document.getElementById(id);
const message = key => chrome.i18n.getMessage(key);
const labels = {
  cache: 'ui_cached_images_and_files',
  history: 'ui_browsing_history',
  downloads: 'ui_download_history_not_files'
};
const duration = { five: 300000, '1': 3600000, '24': 86400000, '168': 604800000, all: 0 };
let pending = null;

function cancel() {
  pending = null;
  byId('confirmPanel').hidden = true;
  byId('ack').checked = false;
  byId('remove').disabled = true;
}
for (const id of ['range', ...Object.keys(labels)]) byId(id).onchange = cancel;
byId('review').onclick = () => {
  cancel();
  const range = byId('range').value;
  if (!Object.hasOwn(duration, range)) return;
  const keys = Object.keys(labels).filter(id => byId(id).checked);
  if (!keys.length) {
    byId('status').textContent = message('noType');
    return;
  }
  byId('status').textContent = '';
  pending = { range, types: Object.fromEntries(keys.map(id => [id, true])) };
  byId('summary').textContent = [byId('range').selectedOptions[0].textContent,
    ...keys.map(id => message(labels[id]))].join(' · ');
  byId('confirmPanel').hidden = false;
  byId('ack').focus();
};
byId('ack').onchange = () => { byId('remove').disabled = !pending || !byId('ack').checked; };
byId('cancel').onclick = () => { cancel(); byId('review').focus(); };
byId('remove').onclick = async () => {
  if (!pending || !byId('ack').checked) return;
  const { range, types } = pending;
  cancel();
  byId('review').disabled = true;
  try {
    await chrome.browsingData.remove({since: range === 'all' ? 0 : Date.now() - duration[range]}, types);
    byId('status').textContent = message('clearedSelection');
  } catch (error) {
    byId('status').textContent = error.message;
  } finally {
    byId('review').disabled = false;
    byId('review').focus();
  }
};
