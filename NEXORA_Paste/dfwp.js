// Derived from Jacob Swanner's dfwp.js (MIT), modified for local-only rules and validation.
const DFWP = {};
try { DFWP.browser = browser; } catch { DFWP.browser = chrome; }
DFWP.storage = DFWP.browser.storage.local;
export default DFWP;
export class Rule {
  constructor(value) { this.value = value || ''; }
  get pattern() { return new RegExp(this.value || '(?=a)b'); }
  test(string) { try { return this.pattern.test(string || ''); } catch { return false; } }
}
export class Rules extends Set {
  static get [Symbol.species]() { return Set; }
  static deserialize(values) { const rules = values.map(v => new Rule(v)); return new Rules(rules); }
  get array() { return Array.from(this); }
  filter(cb) { return this.array.filter(cb); }
  find(cb) { return this.array.find(cb); }
  serialize() { return this.array.map(r => r.value).filter(v => v.length); }
  some(cb) { return this.array.some(cb); }
}
export function originRule(url) { const u=new URL(url); if(!['http:','https:'].includes(u.protocol)) throw new Error('Unsupported page'); return '^'+u.origin.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:/|$)'; }
