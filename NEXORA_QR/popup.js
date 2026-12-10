import { encodeQR, paintQR } from './encode.js';

const byId = id => document.getElementById(id);
const input = byId('text');
const canvas = byId('qr');
const messageKeys = {
  "Enter text or a URL": "enterText",
  "Maximum 1,500 UTF-8 bytes": "maxBytes",
  "High correction supports up to 1,273 UTF-8 bytes": "maxHigh",
  "Unknown correction level": "invalidLevel",
  "Unsupported image size": "invalidSize",
  "QR generated locally": "created",
  "Image copied": "copiedImage"
};
const status = message => { byId('status').textContent = messageKeys[message] ? chrome.i18n.getMessage(messageKeys[message]) : message; };
const invalidate = () => { byId('result').hidden = true; status(''); };

function generate() {
  invalidate();
  try {
    const code = encodeQR(input.value, byId('level').value);
    paintQR(canvas, code, Number(byId('size').value));
    byId('result').hidden = false;
    status('QR generated locally');
  } catch (error) {
    status(error.message);
  }
}

input.oninput = byId('size').onchange = byId('level').onchange = invalidate;
byId('generate').onclick = generate;
byId('page').onclick = async () => {
  invalidate();
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    input.value = tab?.url || '';
    generate();
  } catch (error) { status(error.message); }
};
byId('save').onclick = () => {
  if (byId('result').hidden) return;
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'nexora-qr.png';
  link.click();
};
byId('copy').onclick = async () => {
  if (byId('result').hidden) return;
  try {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    status('Image copied');
  } catch (error) { status(error.message); }
};
