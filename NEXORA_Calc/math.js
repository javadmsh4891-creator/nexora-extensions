// Recursive descent with an explicit grammar and an allowlist of functions.
const functions = new Map([
  ['sqrt', Math.sqrt], ['abs', Math.abs], ['ln', Math.log], ['log', Math.log10],
  ['sin', Math.sin], ['cos', Math.cos], ['tan', Math.tan],
  ['cbrt', Math.cbrt], ['floor', Math.floor], ['ceil', Math.ceil], ['round', Math.round]
]);
const constants = new Map([['pi', Math.PI], ['e', Math.E]]);

export function calculate(source) {
  if (typeof source !== 'string' || source.length > 240 || !source.trim()) {
    throw Error('Enter 1–240 characters');
  }
  const input = source.toLowerCase().replace(/[۰-۹٠-٩]/g,
    c => String(c.charCodeAt(0) - (c <= '٩' ? 0x660 : 0x6f0)))
    .replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')
    .replaceAll('٫', '.').replaceAll('π', 'pi').replaceAll('٪', '%');
  const pattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|./gu;
  const tokens = input.match(pattern).filter(t => t.trim());
  let index = 0;
  let depth = 0;
  const peek = () => tokens[index];
  function take(symbol) {
    if (peek() !== symbol) return false;
    index++;
    return true;
  }
  function checked(n) {
    if (!Number.isFinite(n)) throw Error('Result outside the supported range');
    return n;
  }
  function group() {
    if (!take('(')) throw Error('Expected opening parenthesis');
    const value = expression();
    if (!take(')')) throw Error('Missing closing parenthesis');
    return value;
  }
  function primary() {
    if (peek() === '(') return group();
    const token = tokens[index++];
    if (constants.has(token)) return constants.get(token);
    if (functions.has(token)) return checked(functions.get(token)(group()));
    if (!token || !/^[\d.]/.test(token)) throw Error('Expected a number or function');
    return checked(Number(token));
  }
  function unary() {
    if (++depth > 40) throw Error('Too many nested operations');
    try {
      if (take('-')) return -unary();
      if (take('+')) return unary();
      let value = primary();
      if (take('%')) value /= 100;
      if (take('^')) value = checked(value ** unary());
      return value;
    } finally { depth--; }
  }
  function product() {
    let value = unary();
    while (peek() === '*' || peek() === '/') {
      const op = tokens[index++];
      const right = unary();
      if (op === '/' && right === 0) throw Error('Division by zero');
      value = checked(op === '*' ? value * right : value / right);
    }
    return value;
  }
  function expression() {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const op = tokens[index++];
      const right = product();
      value = checked(op === '+' ? value + right : value - right);
    }
    return value;
  }
  const value = expression();
  if (index !== tokens.length) throw Error('Unexpected input');
  return Number(value.toPrecision(14));
}
