import { generate } from './logic.js';

const byId = id => document.getElementById(id);
const messages = {
  'Length must be 12–128': 'badLength',
  'Invalid character minimum': 'badMinimum',
  'Minimum counts exceed password length': 'tooManyRequired',
  'Select at least one character group': 'noGroup'
};
const show = key => { byId('status').textContent = chrome.i18n.getMessage(key); };
function clearOutput() {
  byId('output').value = '';
  byId('copy').disabled = true;
}
byId('generate').onclick = () => {
  clearOutput();
  try {
    const selected = ['upper', 'lower', 'digits', 'symbols'].filter(id => byId(id).checked);
    byId('output').value = generate(Number(byId('length').value), selected, byId('ambiguous').checked, {
      digits: Number(byId('minDigits').value),
      symbols: Number(byId('minSymbols').value)
    });
    byId('copy').disabled = false;
    show('generatedLocal');
  } catch (error) {
    if (messages[error.message]) show(messages[error.message]);
    else byId('status').textContent = error.message;
  }
};
byId('copy').onclick = async () => {
  try {
    if (!byId('output').value) return;
    await navigator.clipboard.writeText(byId('output').value);
    show('copied');
  } catch (error) { byId('status').textContent = error.message; }
};
byId('clear').onclick = () => { clearOutput(); show('cleared'); };
for (const input of document.querySelectorAll('input')) {
  input.addEventListener('input', () => {
    clearOutput();
    byId('minDigits').disabled = !byId('digits').checked;
    byId('minSymbols').disabled = !byId('symbols').checked;
    show('settingsChanged');
  });
}
clearOutput();
