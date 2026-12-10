export function isWebUrl(value) {
  if (typeof value !== 'string') return false;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch { return false; }
}

export function chooseTabs(urls, onOpen) {
  const details = document.createElement('details');
  const label = document.createElement('summary');
  label.textContent = chrome.i18n.getMessage('chooseTabs');
  details.append(label);
  details.className = 'nx-details';
  details.addEventListener('toggle', () => {
    if (!details.open || details.children.length > 1) return;
    const group = document.createElement('div');
    group.className = 'restore-selection';
    const open = document.createElement('button');
    open.textContent = chrome.i18n.getMessage('openSelected');
    open.disabled = true;
    const checkedUrls = () => [...group.querySelectorAll('input:checked')].map(input => input.value);
    for (const url of urls.filter(isWebUrl)) {
      const row = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.value = url;
      const text = document.createElement('bdi');
      text.textContent = url;
      row.append(check, text);
      group.append(row);
    }
    group.onchange = () => { open.disabled = !group.querySelector('input:checked'); };
    open.onclick = async () => {
      open.disabled = true;
      try { await onOpen(checkedUrls()); }
      finally { open.disabled = !group.querySelector('input:checked'); }
    };
    details.append(group, open);
  });
  return details;
}
