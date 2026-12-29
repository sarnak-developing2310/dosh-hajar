// The script format. Scenes are written as plain text in the chapter files and turned into flat lists of steps here, so that
// a scene can stop anywhere and carry on from a save.
//
//   == scene_id | Title
//   : if day=0 & h in 6..9 & near.sealdah        when it may play (see `compile` for the little language)
//   : on talk:raja                               only as an answer to an event (talk, wake, enter:place, job:end, call:ma ...)
//   : goal Find a bed | Before dark | mess       what the objective line says while this scene is still to come
//   raja.grin/wave: What he says.  || বাংলা      speaker . expression / animation : words  || Bengali script
//   > A thought of Arko's, or the narrator.
//   ? A question, or nothing
//   - An answer | small print | cost 10 | if has.umbrella
//     raja: Lines under an answer are played only after it, then all answers meet again.
//   if job.tea   /   elif cash<200   /   else    blocks by indentation, two spaces a level
//   ~ bablu: One of a group of ~ lines is used; the memory picks the one heard longest ago.
//   @rel raja +4                                 orders to the engine; the list is in run.js
//   # a remark for the next writer

// ------------------------------------------------------------------ expressions
// names:  day h dow cash money ...  flag names  near.place  seen.scene  rel.titir  has.item  found.12  ago.flag (hours)
// tools:  = != < > <= >=  &  |  !  ( )  + -   x in a..b   'text'   near(place,40)
const TOK = /\s*(\d+(?:\.\d+)?|\.\.|'[^']*'|[A-Za-z_][\w.]*|<=|>=|!=|[-+=<>&|!(),])/y;
export function compile(src, names) {
  const T = []; TOK.lastIndex = 0; let m; const s = src.trim();
  while (TOK.lastIndex < s.length && (m = TOK.exec(s))) T.push(m[1]);
  if (T.join('').replace(/'/g, '').length < s.replace(/[\s']/g, '').length) throw new Error('cannot read condition: ' + src);
  let i = 0; const peek = () => T[i], eat = (t) => { if (T[i] !== t) throw new Error(`expected ${t} in: ${src}`); i++; };
  const or = () => { let a = and(); while (peek() === '|') { i++; const l = a, r = and(); a = (c) => l(c) || r(c); } return a; };
  const and = () => { let a = not(); while (peek() === '&') { i++; const l = a, r = not(); a = (c) => l(c) && r(c); } return a; };
  const not = () => { if (peek() === '!') { i++; const a = not(); return (c) => !a(c); } return cmp(); };
  const cmp = () => {
    const a = sum(), o = peek();
    if (o === 'in') { i++; const lo = sum(); eat('..'); const hi = sum(); return (c) => { const v = a(c); return v >= lo(c) && v <= hi(c); }; }
    if (['=', '!=', '<', '>', '<=', '>='].includes(o)) { i++; const b = sum(); return { '=': (c) => a(c) == b(c), '!=': (c) => a(c) != b(c), '<': (c) => a(c) < b(c), '>': (c) => a(c) > b(c), '<=': (c) => a(c) <= b(c), '>=': (c) => a(c) >= b(c) }[o]; } // eslint-disable-line eqeqeq
    return a;
  };
  const sum = () => { let a = atom(); while (peek() === '+' || peek() === '-') { const o = T[i++], l = a, r = atom(); a = o === '+' ? (c) => +l(c) + +r(c) : (c) => l(c) - r(c); } return a; };
  const atom = () => {
    const t = T[i++]; if (t === undefined) throw new Error('condition ends too soon: ' + src);
    if (t === '(') { const a = or(); eat(')'); return a; }
    if (t === '-') { const a = atom(); return (c) => -a(c); }
    if (/^\d/.test(t)) { const v = +t; return () => v; }
    if (t[0] === "'") { const v = t.slice(1, -1); return () => v; }
    if (peek() === '(') { i++; const A = []; while (peek() !== ')') { A.push(T[i++]); if (peek() === ',') i++; } i++; names && names.add(t + '.' + A[0]); return (c) => c.val(t + '.' + A[0], ...A.slice(1).map(Number)); }
    names && names.add(t); return (c) => c.val(t);
  };
  const f = or(); if (i < T.length) throw new Error(`left over “${T.slice(i).join(' ')}” in: ${src}`);
  return f;
}

// ------------------------------------------------------------------ scenes
const SAY = /^([a-z_]+|"[^"]+")(?:\.([a-z]+))?(?:\/([a-z0-9_]+))?:\s+(.+)$/;
export const splitBar = (s) => s.split(/\s*(?<!\|)\|(?!\|)\s*/).map((x) => x.trim());
const bn = (t) => { const k = t.indexOf('||'); return k < 0 ? [t.trim(), ''] : [t.slice(0, k).trim(), t.slice(k + 2).trim()]; };
export function parse(src, file = '') {
  const out = [], names = new Set(); let S = null, L = [];
  const fail = (n, why) => { throw new Error(`${file}:${n + 1}: ${why}`); };
  const lines = src.replace(/\r/g, '').split('\n');
  const close = () => { if (S) { const p = { L, i: 0, code: S.code, S, names, fail }; block(p, 0); S.code.push({ k: 'end' }); S.hash = hash(S.code.map((c) => c.k + (c.t || c.a || '')).join('|')); out.push(S); } };
  lines.forEach((raw, n) => {
    const t = raw.trim(); if (!t || t[0] === '#') return;
    if (t.startsWith('== ')) { close(); const [id, title] = splitBar(t.slice(3)); S = { id, title: title || '', code: [], labels: {}, file, line: n + 1, on: [], prio: 0 }; L = []; return; }
    if (!S) return;
    if (t.startsWith(': ') && !L.length) {
      const k = t.slice(2).match(/^(\w+)\s*(.*)$/), [, key, v] = k; try {
        if (key === 'if') { S.ifs = (S.ifs ? S.ifs + ' & ' : '') + '(' + v + ')'; S.if = compile(S.ifs, names); }
        else if (key === 'open') { S.opens = v; S.open = compile(v, names); }
        else if (key === 'on') S.on.push(...v.split(/\s+/));
        else if (key === 'goal') { const [a, b, w] = splitBar(v); S.goal = { text: a, sub: b || '', where: w || '' }; }
        else if (key === 'prio' || key === 'ch' || key === 'again') S[key] = +v;
        else if (['main', 'cut', 'film', 'ride', 'quiet'].includes(key)) S[key] = true;
        else S[key] = v;
      } catch (e) { fail(n, e.message); } return;
    }
    L.push({ d: (raw.length - raw.trimStart().length) >> 1, t, n });
  });
  close(); out.names = names; return out;
}
function block(p, d) {
  const C = p.code; let base = null;
  while (p.i < p.L.length) {
    const { d: dd, t, n } = p.L[p.i]; if (dd < d) return; if (base === null) base = dd; if (dd > base) p.fail(n, 'indented without a reason: ' + t); if (dd < base) return;
    const cond = (s) => { try { return compile(s, p.names); } catch (e) { return p.fail(n, e.message); } };
    if (t[0] === '>') { const [a, b] = bn(t.slice(1)); C.push({ k: 'say', who: '', t: a, bn: b, n }); p.i++; continue; }
    if (t[0] === '~') { const G = []; while (p.i < p.L.length && p.L[p.i].d === dd && p.L[p.i].t[0] === '~') { const q = p.L[p.i], x = one(q.t.slice(1).trim()); if (!x) p.fail(q.n, 'a ~ line needs a speaker'); G.push({ ...x, n: q.n }); p.i++; } C.push({ k: 'pick', id: p.S.id + ':' + G[0].n, G }); continue; }
    if (t[0] === '@') { const m = t.match(/^@(\w+)\s*(.*)$/); if (!m) p.fail(n, 'bad order: ' + t); if (m[1] === 'label') p.S.labels[m[2].trim()] = C.length; C.push({ k: 'do', c: m[1], a: m[2], n }); p.i++; continue; }
    if (t[0] === '?') {
      const Q = { k: 'ask', t: t.slice(1).trim(), O: [], n }; C.push(Q); p.i++; const ends = [];
      while (p.i < p.L.length && p.L[p.i].d === dd && p.L[p.i].t[0] === '-') {
        const q = p.L[p.i], [text, ...rest] = splitBar(q.t.slice(1).trim()), o = { t: text, sub: '', cost: 0, n: q.n };
        for (const r of rest) { if (/^cost \d+$/.test(r)) o.cost = +r.slice(5); else if (r.startsWith('if ')) o.if = cond(r.slice(3)); else o.sub = r; }
        p.i++; o.to = C.length; block(p, dd + 1); ends.push(C.length); C.push({ k: 'jmp', to: -1 }); Q.O.push(o);
      }
      if (Q.O.length < 1) p.fail(n, 'a question without answers'); for (const e of ends) C[e].to = C.length; continue;
    }
    if (/^if /.test(t)) {
      const ends = []; let c = t.slice(3); for (;;) {
        const b = c === null ? null : { k: 'br', e: cond(c), src: c, to: -1, n }; if (b) C.push(b); p.i++; block(p, dd + 1); const nx = p.L[p.i], more = nx && nx.d === dd && /^(elif |else$)/.test(nx.t) && c !== null;
        if (more) { ends.push(C.length); C.push({ k: 'jmp', to: -1 }); } if (b) b.to = C.length; if (!more) break; c = nx.t === 'else' ? null : nx.t.slice(5);
      } for (const e of ends) C[e].to = C.length; continue;
    }
    const x = one(t); if (!x) p.fail(n, 'not a line I know: ' + t); C.push({ k: 'say', ...x, n }); p.i++;
  }
}
function one(t) { const m = t.match(SAY); if (!m) return null; const [a, b] = bn(m[4]); return { who: m[1].replace(/"/g, ''), face: m[2] || '', anim: m[3] || '', t: a, bn: b }; }
// how long a line that goes away by itself stays: long enough to be read by somebody who is also walking
export const readSecs = (t) => Math.max(2.4, 1.3 + 0.06 * t.length);
export function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h >>> 0; }

// ------------------------------------------------------------------ pools of single lines
//   * who=conductor where=bus h=7..21 if=rain>0.3      sets what follows
//   Ei, bhetore choloon!  || এই, ভেতরে চলুন!            one line each
export function pool(src, file = '') {
  const out = [], names = new Set(); let K = {};
  src.split('\n').forEach((raw, n) => {
    const t = raw.trim(); if (!t || t[0] === '#') return;
    if (t[0] === '*') { K = {}; for (const m of t.slice(1).matchAll(/(\w+)=("[^"]*"|\S+)/g)) K[m[1]] = m[2].replace(/"/g, ''); if (K.h) K.h = K.h.split('..').map(Number); if (K.if) try { K.f = compile(K.if, names); } catch (e) { throw new Error(`${file}:${n + 1}: ${e.message}`); } return; }
    const [a, b] = bn(t); out.push({ ...K, id: (K.set || K.who || 'l') + '_' + hash(a).toString(36), text: a, bn: b, n: n + 1 });
  });
  out.names = names; return out;
}
