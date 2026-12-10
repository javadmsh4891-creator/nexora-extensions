import { QRCode } from './vendor/qr.js';

const levels = { L: 1, M: 0, Q: 3, H: 2 };

export function encodeQR(text, level = 'M') {
  const bytes = new TextEncoder().encode(text);
  if (!bytes.length) throw Error('Enter text or a URL');
  if (bytes.length > 1500) throw Error('Maximum 1,500 UTF-8 bytes');
  if (!Object.hasOwn(levels, level)) throw Error('Unknown correction level');
  if (level === 'H' && bytes.length > 1273) throw Error('High correction supports up to 1,273 UTF-8 bytes');
  const code = new QRCode(-1, levels[level]);
  code.addData(String.fromCharCode(...bytes));
  code.make();
  return code;
}

export function paintQR(canvas, code, size) {
  if (![256, 512, 1024].includes(size)) throw Error('Unsupported image size');
  const modules = code.getModuleCount();
  const scale = Math.floor(size / (modules + 8));
  const offset = Math.floor((size - modules * scale) / 2);
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000';
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (code.isDark(row, col)) ctx.fillRect(offset + col * scale, offset + row * scale, scale, scale);
    }
  }
}
