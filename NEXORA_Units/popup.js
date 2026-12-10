import { units, convert } from './logic.js';

const byId = id => document.getElementById(id);
const msg = key => chrome.i18n.getMessage(key);
const number = new Intl.NumberFormat(document.documentElement.lang, {maximumSignificantDigits:12, useGrouping:false});
let result = NaN;
function options(id, keys, label = key => key) {
  byId(id).replaceChildren(...keys.map(key => new Option(label(key), key)));
}
function render() {
  const raw = byId('value').value;
  result = raw ? convert(byId('category').value,Number(raw),byId('from').value,byId('to').value) : NaN;
  byId('copy').disabled = !Number.isFinite(result);
  byId('result').textContent = !raw ? '—' : Number.isFinite(result) ? number.format(result) : msg('outsideRange');
  byId('status').textContent = '';
}
function choices() {
  const category = byId('category').value;
  const keys = Object.keys(units[category]);
  const label = key => category === 'Temperature' ? msg('unit_'+key) : key;
  options('from',keys,label);
  options('to',keys,label);
  byId('to').selectedIndex = Math.min(1,keys.length-1);
  render();
}
options('category',Object.keys(units),key => msg('category_'+key));
byId('category').onchange = choices;
byId('from').onchange = byId('to').onchange = byId('value').oninput = render;
byId('swap').onclick = () => {
  const from = byId('from');
  const to = byId('to');
  [from.value,to.value] = [to.value,from.value];
  render();
};
byId('copy').onclick = async () => {
  if (!Number.isFinite(result)) return;
  try {
    await navigator.clipboard.writeText(number.format(result)+' '+byId('to').selectedOptions[0].textContent);
    byId('status').textContent = msg('copied');
  } catch (error) { byId('status').textContent = error.message; }
};
choices();
