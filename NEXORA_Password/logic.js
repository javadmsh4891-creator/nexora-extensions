const groups = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]:,.?'
};

export function generate(length, selected, excludeAmbiguous = false, minimum = {}) {
  if (!Number.isInteger(length) || length < 12 || length > 128) throw Error('Length must be 12–128');
  const sets = Object.keys(groups).filter(key => selected.includes(key)).map(key => {
    const chars = excludeAmbiguous ? groups[key].replace(/[O0Il1o]/g, '') : groups[key];
    const count = minimum[key] ?? 1;
    if (!Number.isInteger(count) || count < 1 || count > 128) throw Error('Invalid character minimum');
    return { chars, count };
  });
  if (!sets.length) throw Error('Select at least one character group');
  if (sets.reduce((sum, group) => sum + group.count, 0) > length) throw Error('Minimum counts exceed password length');

  const pool = new Uint32Array(length * 2);
  let index = pool.length;
  function pick(n) {
    const limit = 2 ** 32 - (2 ** 32 % n);
    let sample;
    do {
      if (index === pool.length) {
        crypto.getRandomValues(pool);
        index = 0;
      }
      sample = pool[index++];
    } while (sample >= limit);
    return sample % n;
  }

  const output = [];
  const all = sets.map(({ chars }) => chars).join('');
  for (const { chars, count } of sets) {
    for (let i = 0; i < count; i++) output.push(chars[pick(chars.length)]);
  }
  while (output.length < length) output.push(all[pick(all.length)]);
  for (let i = output.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [output[i], output[j]] = [output[j], output[i]];
  }
  pool.fill(0);
  return output.join('');
}
