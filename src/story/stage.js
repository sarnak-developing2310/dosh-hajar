// The people of the story in the street: who stands where at what hour, and the acting and camera work of a scene.
// Everything is soft: without g.people the scene is only words, without g.cam it is only seen from where you stand.
import { WHERE, dist } from './where.js';
import { CAST, RESIDENTS } from './cast.js';

export class Stage {
  constructor(st) { this.st = st; this.g = st.g; this.A = new Map(); this.t = 0; this.shotOn = false; this.talking = null; this.ceded = new Set(); }
  hero() { return this.g.people && this.g.people.hero; }
  get(id) { if (id === 'arko') return this.hero(); const e = this.A.get(id); return e ? e.a : null; }
  spawn(id, p, yaw, anim, extra) {
    const P = this.g.people; if (!P || !P.spawn) return null; let e = this.A.get(id); const look = (CAST[id] && CAST[id].look) || id;
    if (e && e.a) { try { if (extra && !extra.res) { e.scene = true; } if (e.a.p && dist([e.a.p[0], e.a.p[2]], [p[0], p[2]]) > 0.05) { e.a.p[0] = p[0]; e.a.p[1] = p[1]; e.a.p[2] = p[2]; } if (yaw !== undefined) e.a.yaw = yaw; if (anim && e.a.play) { if (e.a.seat && e.a.sit) e.a.sit(null); if (anim !== 'idle') e.a.play('idle'); e.a.play(anim); } } catch { /* gone */ } return e.a; }
    let a = null; try { a = P.spawn({ id: 'st_' + id, look, p, yaw: yaw || 0, anim: anim || 'idle' }); } catch (err) { console.warn('story spawn', id, err); } if (a) this.A.set(id, { a, ...extra }); return a;
  }
  // where a named place really is: inside, if the interior has a point of that name
  spot(r) { const w = WHERE[r.at]; if (!w) return null; let p = [w.x + (r.dx || 0), 0, w.z + (r.dz || 0)], yaw = r.yaw ?? w.yaw; const pl = w.in && this.g.places && this.g.places.get ? this.g.places.get(w.in) : null, k = pl && pl.anchors && (pl.anchors[r.anchor] || null); if (k) { p = (k.p || k).slice(0, 3); if (k.yaw !== undefined) yaw = k.yaw; } else if (r.anchor && r.only) return null; else if (this.g.world && this.g.world.floor) { const y = this.g.world.floor(p[0], p[2], 1); if (y > -2 && y < 3) p[1] = y; } return { p, yaw, inside: !!k }; }
  on(r) { const c = this.g.clock, h = c.h; if (r.off && r.off.includes(c.dow)) return false; if (r.days && (c.day < r.days[0] || c.day > r.days[1])) return false; const [a, b] = r.h; if (!(a < b ? h >= a && h < b : h >= a || h < b)) return false; return !r.f || !!r.f(this.st); }
  // residents come and go with the hours; the player finds them where their life puts them
  residents() {
    const pl = this.g.player; if (!pl) return; const p = pl.p, busy = this.st.run;
    for (const r of RESIDENTS) {
      const key = r.id + '@' + r.at + '@' + r.h[0], w = WHERE[r.at]; if (!w) continue; const d = dist([w.x, w.z], [p[0], p[2]]), e = this.A.get(r.id), here = d < 75 && this.on(r) && !this.ceded.has(r.id);
      if (here && (!e || e.key !== key)) { if (e && (e.scene || busy)) continue; if (e) this.drop(r.id); const s = this.spot(r); if (!s) continue; const a = this.spawn(r.id, s.p, s.yaw, r.anim, { res: true, key }); if (!this.A.get(r.id)) this.A.set(r.id, { a, res: true, key }); const rec = this.A.get(r.id); rec.p = s.p; rec.yaw = s.yaw; rec.anim = r.anim; rec.off = this.talkSpot(r.id, () => (rec.a && rec.a.p) || s.p); if (r.hold && a && a.hold) a.hold(r.hold); }
      else if (e && e.key === key && e.res && !e.scene && (d > 95 || !this.on(r) || this.ceded.has(r.id)) && !busy) this.drop(r.id);
    }
  }
  talkSpot(id, p) { const S = this.g.spots, c = CAST[id], e = { t: 0, v: 0.2 }; if (!S || !S.add) return null; return S.add({ id: 'talk_' + id, p, r: 2.1, label: c.call ? 'Talk to ' + c.call : 'Talk', sub: c.does || '', bn: c.bn || '', when: () => !this.st.run && (this.g.mode === 'walk' || this.g.mode === 'ride'), prio: () => { const n = this.g.time; if (!(e.t > n)) { e.t = n + 1.5; try { e.v = this.st.find('talk:' + id) ? 1.4 : 0.2; } catch { e.v = 0.2; } } return e.v; }, fn: () => this.st.talk(id) }); }
  here(id) { const e = this.A.get(id); return !!e; }
  drop(id) { const e = this.A.get(id); if (!e) return; if (e.off) e.off(); try { e.a && e.a.remove && e.a.remove(); } catch { /* gone */ } this.A.delete(id); }
  // jobs or places may want to run a character themselves for a while
  cede(id, on) { if (on) { this.ceded.add(id); const e = this.A.get(id); if (e && !e.scene) this.drop(id); } else this.ceded.delete(id); }

  // ---- for scenes.   @cast raja mess 1.2 0.5 yaw 3.1 anim wave     positions are metres east and south of the named place;
  // `me` as a place means in front of Arko (1.2 0 = 1.2 m ahead, 0 to the side)
  point(where, a, b) { const P = this.g.player; if (where === 'me' && P) { const f = [Math.sin(P.yaw), Math.cos(P.yaw)]; return [P.p[0] + f[0] * a - f[1] * b, P.p[1], P.p[2] + f[1] * a + f[0] * b]; } if (CAST[where] || where === 'arko') { const q = this.get(where) || (where === 'arko' ? P : null); return q && q.p ? [q.p[0] + a, q.p[1], q.p[2] + b] : null; } const w = WHERE[where]; if (!w) return null; const p = [w.x + a, 0, w.z + b]; if (w.in && this.g.s.in === w.in && P) return [P.p[0] + a * 0.4 + 0.9, P.p[1], P.p[2] + b * 0.4 + 0.6]; if (this.g.world && this.g.world.floor) { const y = this.g.world.floor(p[0], p[2], 1); if (y > -2 && y < 3) p[1] = y; } return p; }
  opts(a) { const o = { v: [] }; for (let i = 0; i < a.length; i++) { if (/^-?[\d.]+$/.test(a[i])) o.v.push(+a[i]); else if (['yaw', 'speed', 'sec', 'fov'].includes(a[i])) o[a[i]] = +a[++i]; else if (a[i] === 'anim' || a[i] === 'hold' || a[i] === 'face') o[a[i]] = a[++i]; else o.w = o.w || a[i]; } return o; }
  cast(a) { const [id, where, ...r] = a, o = this.opts(r), p = this.point(where || 'me', o.v[0] ?? 1.3, o.v[1] ?? 0); if (!p) return; const P = this.g.player; let yaw = o.yaw; if (yaw === undefined && P && P.p) yaw = Math.atan2(P.p[0] - p[0], P.p[2] - p[2]); const was = this.A.get(id); if (was && was.res) was.scene = true; this.spawn(id, p, yaw, o.anim || 'idle', { scene: true, res: was && was.res, key: was && was.key, off: was && was.off }); const e = this.A.get(id); if (e) e.scene = true; if (o.hold) this.hold(id, o.hold); if (o.face) this.face(id, o.face); if (this.st.m.cur) (this.st.m.cur.cast = (this.st.m.cur.cast || []).filter((q) => q[0] !== id)).push(a); }
  async move(a) { const [id, where, ...r] = a, o = this.opts(r), p = this.point(where, o.v[0] ?? 0, o.v[1] ?? 0); if (!p) return; if (id === 'arko') { const P = this.g.player; if (P && P.goTo) await Promise.race([P.goTo(p, { speed: o.speed || 1.4, yaw: o.yaw }), this.st.wait(9)]); return; } const x = this.get(id); if (x && x.walkTo) await Promise.race([x.walkTo(p, { speed: o.speed || 1.3 }), this.st.wait(9)]); }
  off(id) { if (!id || id === 'all') { for (const k of [...this.A.keys()]) this.leave(k); return; } this.leave(id); }
  leave(id) { const e = this.A.get(id); if (!e) return; if (e.res) { e.scene = false; if (e.a && e.p) { try { e.a.p[0] = e.p[0]; e.a.p[1] = e.p[1]; e.a.p[2] = e.p[2]; e.a.yaw = e.yaw; e.a.play && e.a.play(e.anim || 'idle'); } catch { /* gone */ } } return; } this.drop(id); }
  // ---- somebody walks with him: Ma, through the city he was lost in. She keeps a step behind and to the left, and sits when he sits.
  follow(id, on) { this.st.m.with = on ? id : null; if (!on) { const e = this.A.get(id); if (e && !e.scene) this.drop(id); else if (e) e.pal = false; } this.palT = 0; }
  companion(dt) {
    const id = this.st.m.with, P = this.g.player; if (!id || !P || !P.p || !this.g.people) return;
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), at = (back, left) => [P.p[0] - s * back + c * left, P.p[1], P.p[2] - c * back - s * left];
    let e = this.A.get(id); if (!e) { this.spawn(id, at(1.4, 0.7), P.yaw, 'idle', { pal: true }); e = this.A.get(id); if (!e) return; }
    if (e.scene || !e.a || !e.a.p) return; const a = e.a;
    if (P.frame) { const q = at(0, 0.62); for (let i = 0; i < 3; i++) a.p[i] = q[i]; a.yaw = P.yaw; const n = P.seat ? 'sit' : 'stand_hold'; if (e.now !== n && a.play) a.play((e.now = n)); return; }
    if ((this.palT = (this.palT || 0) - dt) > 0) return; this.palT = 0.45; const q = at(1.1, 0.6), d = dist([a.p[0], a.p[2]], [q[0], q[2]]);
    if (e.now) { e.now = ''; a.play && a.play('idle'); }
    if (d > 16) { a.p[0] = q[0]; a.p[1] = q[1]; a.p[2] = q[2]; } else if (d > 1.3 && a.walkTo) a.walkTo(q, { speed: Math.max(1.15, Math.min(3.4, (P.speed || 0) * 1.02 + (d - 1.3) * 0.5)) }); else if ((P.speed || 0) < 0.2 && a.lookAt) a.lookAt(P);
  }
  anim(id, n) { const a = this.get(id); try { a && a.play && a.play(n || 'idle'); } catch { /* soft */ } }
  face(id, n) { const a = this.get(id); try { a && a.face && a.face(n || 'calm'); } catch { /* soft */ } }
  look(id, t) { const a = this.get(id), b = this.get(t) || (t === 'arko' ? this.g.player : null) || (WHERE[t] ? [WHERE[t].x, 1.5, WHERE[t].z] : null); try { a && a.lookAt && a.lookAt(b); } catch { /* soft */ } }
  hold(id, n) { const a = this.get(id); try { a && a.hold && a.hold(n); } catch { /* soft */ } }
  speak(who, face, anim) { const a = who && this.get(who); if (a) { try { if (face && a.face) a.face(face); if (anim && a.play) a.play(anim, { loop: false }); a.talk && a.talk(true); } catch { /* soft */ } } const cam = this.g.cam; if (cam && cam.two && who) { cam.two.focus = who === 'arko' ? 'a' : 'b'; const e = this.get(who); if (e && who !== 'arko' && cam.two.b !== e && e.p) cam.two.b = e; } this.talking = who; }
  quiet(who) { const id = who || this.talking, a = id && this.get(id); if (a) try { a.talk && a.talk(false); } catch { /* soft */ } this.talking = null; }

  // @shot two raja | @shot from bridge 10 4 6 to bridge 14 5 2 look bridge 0 1 0 sec 6 fov 40 | @shot up 5 | @shot free
  async shot(a) {
    const cam = this.g.cam; this.g.emit && this.g.emit('story:shot', { kind: a[0], who: a[1] || '' }); if (!cam || !cam.shot) return; const P = this.g.player;
    if (a[0] === 'free' || a[0] === 'off') { this.shotOn = false; if (P && P.faceTo) P.faceTo(null); if (cam.talk) cam.talk(null); if (cam.release) cam.release(+(a[1] || 1.2)); return; }
    if (a[0] === 'two') { const b = this.get(a[1]); if (b && b.p && P) { if (P.faceTo && !P.seat) { P.faceTo(b); if (cam.sc && P.p) P.yaw = Math.atan2(b.p[0] - P.p[0], b.p[2] - P.p[2]); } cam.talk(P, b); this.shotOn = true; } return; }
    const pt = (w, x, y, z) => { const b = this.point(w, +x, +z); return b ? [b[0], b[1] + +y, b[2]] : null; };
    if (a[0] === 'up') { const p = P.p, y = P.yaw; this.shotOn = true; return cam.shot({ from: [p[0] - Math.sin(y) * 2.4, p[1] + 1.1, p[2] - Math.cos(y) * 2.4], to: [p[0] - Math.sin(y) * 2.6, p[1] + 0.9, p[2] - Math.cos(y) * 2.6], look: { from: [p[0] + Math.sin(y) * 6, p[1] + 3, p[2] + Math.cos(y) * 6], to: [p[0] + Math.sin(y) * 10, p[1] + 14, p[2] + Math.cos(y) * 10] }, sec: +(a[1] || 5), fov: 48, hold: true, blend: 1 }); }
    const o = { sec: 5, fov: 42, hold: true }; for (let i = 0; i < a.length; i++) { if (a[i] === 'from' || a[i] === 'to') { o[a[i]] = pt(a[i + 1], a[i + 2], a[i + 3], a[i + 4]); i += 4; } else if (a[i] === 'look') { if (/^-?[\d.]+$/.test(a[i + 2] || '')) { o.look = pt(a[i + 1], a[i + 2], a[i + 3], a[i + 4]); i += 4; } else { o.look = this.get(a[i + 1]); i++; } } else if (a[i] === 'sec' || a[i] === 'fov' || a[i] === 'blend') o[a[i]] = +a[++i]; else if (a[i] === 'go') o.go = true; }
    if (!o.from || !o.look) return; this.shotOn = true; const pr = cam.shot(o); return o.go ? undefined : pr;
  }
  // after a scene: hand the camera and the street back
  clear() { const cam = this.g.cam; if (this.g.player && this.g.player.faceTo) this.g.player.faceTo(null); if (this.shotOn && cam) { if (cam.talk) cam.talk(null); if (cam.release) cam.release(1.1); } this.shotOn = false; for (const [k, e] of [...this.A]) if (e.scene) this.leave(k); }
}
