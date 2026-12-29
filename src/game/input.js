// Keyboard, mouse, gamepad and touch, merged into named actions.
//   inp.down('run')  held     inp.pressed('act')  went down this frame     inp.move() -> [x,y]     inp.look(dt) -> [yaw,pitch]
//   inp.touch = { mx, my, lx, ly, run, act }  is filled by the UI's on-screen controls
export const KEYS = {
  fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'], stroll: ['AltLeft', 'KeyC'], act: ['KeyE', 'Enter'], hop: ['Space'], sit: ['KeyX'],
  lapse: ['KeyT'], phone: ['KeyP', 'Tab'], map: ['KeyM'], book: ['KeyN', 'KeyB'], view: ['KeyV'], camera: ['KeyF'], recentre: ['KeyR'], wear: ['KeyU'],
  pause: ['Escape'], help: ['KeyH'], up: ['KeyQ'], one: ['Digit1'], two: ['Digit2'], three: ['Digit3'], four: ['Digit4'],
};
const PAD = { act: 0, sit: 1, phone: 3, map: 2, lapse: 4, hop: 5, book: 8, pause: 9, run: 10, view: 11, camera: 12, recentre: 13 };
export class Input {
  constructor(el) {
    this.el = el; this.k = new Set(); this.hit = new Set(); this.rel = new Set(); this.mx = this.my = 0; this.btn = [0, 0, 0]; this.btnHit = [0, 0, 0]; this.wheel = 0; this.sens = 1; this.invert = false; this.locked = false; this.enabled = false; this.pad = null; this.padPrev = []; this.touch = { mx: 0, my: 0, lx: 0, ly: 0 }; this.touchHit = new Set(); this.last = 0; this.device = 'keys'; this.ax = { x: 0, y: 0, lx: 0, ly: 0, lt: 0, rt: 0 };
    addEventListener('keydown', (e) => {
      if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return; if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (this.enabled && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'AltLeft'].includes(e.code)) e.preventDefault(); this.device = 'keys'; if (e.repeat) return; this.k.add(e.code); this.hit.add(e.code); this.last = performance.now();
    });
    addEventListener('keyup', (e) => { this.k.delete(e.code); this.rel.add(e.code); }); addEventListener('blur', () => { this.k.clear(); this.btn = [0, 0, 0]; this.drag = false; });
    addEventListener('mousemove', (e) => { if (!this.enabled || !(this.locked || this.drag)) return; this.mx += Math.max(-220, Math.min(220, e.movementX || 0)); this.my += Math.max(-220, Math.min(220, e.movementY || 0)); this.last = performance.now(); });
    el.addEventListener('mousedown', (e) => { if (!this.enabled) return; if (!this.locked) this.lock(); this.drag = true; this.btn[e.button] = 1; this.btnHit[e.button] = 1; });
    addEventListener('mouseup', (e) => { this.btn[e.button] = 0; if (!this.btn.some(Boolean)) this.drag = false; }); el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('wheel', (e) => { if (this.enabled) this.wheel += Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 40); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && this.enabled && !this.letGo && this.onUnlock) this.onUnlock(); this.letGo = false; });
  }
  // pointer lock may be refused inside a frame; dragging to look around works then
  lock() { const ua = navigator.userActivation; if (this.noLock || (ua && !ua.isActive)) return; /* only a click or a key may ask for the mouse; the next click will */ try { const p = this.el.requestPointerLock && this.el.requestPointerLock(); if (p && p.catch) p.catch((e) => { if (!e || e.name !== 'NotAllowedError') this.noLock = true; }); } catch { this.noLock = true; } }
  unlock() { this.letGo = true; try { document.exitPointerLock && document.exitPointerLock(); } catch { /* not locked */ } }
  on(v) { this.enabled = v; if (!v) { this.k.clear(); this.btn = [0, 0, 0]; this.drag = false; this.mx = this.my = 0; } }
  padOn(a) { return !!(this.pad && PAD[a] !== undefined && this.pad.buttons[PAD[a]]?.pressed); }
  down(a) { return this.enabled && (KEYS[a].some((c) => this.k.has(c)) || this.padOn(a) || !!this.touch[a]); }
  pressed(a) { return this.enabled && (KEYS[a].some((c) => this.hit.has(c)) || (this.padOn(a) && !this.padPrev[PAD[a]]) || this.touchHit.has(a)); }
  released(a) { return KEYS[a].some((c) => this.rel.has(c)) || (this.pad && PAD[a] !== undefined && !this.padOn(a) && this.padPrev[PAD[a]]); }
  tap(a) { this.touchHit.add(a); }
  begin() {
    const ps = navigator.getGamepads ? navigator.getGamepads() : []; this.pad = null; for (const p of ps) if (p && p.connected && p.axes.length >= 4) { this.pad = p; break; } const dz = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), p = this.pad, a = this.ax;
    a.x = p ? dz(p.axes[0]) : 0; a.y = p ? dz(p.axes[1]) : 0; a.lx = p ? dz(p.axes[2]) : 0; a.ly = p ? dz(p.axes[3]) : 0; a.lt = p ? p.buttons[6]?.value || 0 : 0; a.rt = p ? p.buttons[7]?.value || 0 : 0; if (p && (a.x || a.y || a.lx || a.ly || p.buttons.some((b) => b.pressed))) { this.device = 'pad'; this.last = performance.now(); }
  }
  move() { if (!this.enabled) return [0, 0]; const t = this.touch; let x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0) + this.ax.x + t.mx, y = (this.down('fwd') ? 1 : 0) - (this.down('back') ? 1 : 0) - this.ax.y + t.my; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  look(dt) { const s = 0.0021 * this.sens, t = this.touch, a = this.ax, on = this.enabled ? 1 : 0; const r = [(this.mx * s + a.lx * Math.abs(a.lx) * 3 * dt + t.lx * 0.0045) * on, (this.my * s + a.ly * Math.abs(a.ly) * 2.2 * dt + t.ly * 0.0045) * (this.invert ? -1 : 1) * on]; this.mx = this.my = t.lx = t.ly = 0; return r; }
  end() { this.hit.clear(); this.rel.clear(); this.touchHit.clear(); this.btnHit = [0, 0, 0]; this.wheel = 0; if (this.pad) this.padPrev = this.pad.buttons.map((b) => b.pressed); }
}
