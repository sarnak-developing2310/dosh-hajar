// window.dh: how tests and builders drive the game.
export function debugApi(g) {
  const A = {
    g, ready: () => (g.ready ? Promise.resolve(true) : new Promise((r) => g.on('ready', () => r(true)))),
    async tp(x, z, yaw, y) { if (g.mode === 'title' || g.mode === 'boot') { g.setMode('walk'); } g.cam.free = null; const p = y === undefined ? [x, z] : [x, y, z]; const j = g.jump(p, yaw, { fast: true }); for (let i = 0; i < 900 && g.hold; i++) { g.tick(1 / 60); await new Promise((r) => setTimeout(r, 8)); } await j; g.fade = 0; A.step(3); return g.player.p; },
    time(day, h) { g.clock.set ? g.clock.set(day, h) : (g.clock.t = day * 86400 + h * 3600); }, weather(k) { g.env.set(k, true); },
    look(yaw, pitch = 0, dist) { g.cam.yaw = yaw; g.cam.pitch = pitch; if (dist !== undefined) { g.cam.first = dist === 0; g.cam.zoom = dist / 3.6 || 1; } g.cam.piv = null; },
    async free(x, y, z, yaw, pitch = 0, fov = 50) { g.cam.free = { p: [x, y, z], fixed: true, fov }; const c = Math.cos(pitch); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.basis([Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]); g.player.p[0] = x; g.player.p[2] = z; if (y < 60) g.player.p[1] = Math.max(-1, g.world.floor(x, z, y)); g.player.vis = g.player.p.slice(); for (let i = 0; i < 700; i++) { g.tick(1 / 60); if (i > 12 && g.city.readyAround([x, y, z], 700) && !g.city.pending.size) break; await new Promise((r) => setTimeout(r, 8)); } A.step(6); },
    unfree() { g.cam.free = null; g.cam.snap(g.player.yaw); },
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) g.tick(dt); return g.clock.str; }, stop() { g.stopped = true; }, go() { g.stopped = false; g.last = performance.now(); },
    // averages n frames with the graphics-card timers on
    async perf(n = 60) { g.R.profile = true; g.profiling = true; const t0 = performance.now(); for (let i = 0; i < n; i++) { g.tick(1 / 60); await new Promise((r) => requestAnimationFrame(r)); } const s = g.stats(); g.R.profile = false; g.profiling = false; return { ms: +((performance.now() - t0) / n).toFixed(2), gpuTotal: +Object.values(s.gpu).reduce((a, b) => a + b, 0).toFixed(2), ...s, gpu: Object.fromEntries(Object.entries(s.gpu).map(([k, v]) => [k, +v.toFixed(2)])) }; },
    // walks the player by keys for a time; returns the path length
    async walk(sec, code = 'KeyW', run) { const k = g.input.k, on = g.input.enabled; g.input.on(true); k.add(code); if (run) k.add('ShiftLeft'); const d0 = g.player.dist; A.step(Math.round(sec * 60)); k.delete(code); k.delete('ShiftLeft'); g.input.on(on); return +(g.player.dist - d0).toFixed(2); },
    stats: () => g.stats(), at: () => ({ p: g.player.p.map((v) => +v.toFixed(2)), yaw: +g.player.yaw.toFixed(2), street: g.streetName, mode: g.mode, clock: g.clock.str, on: g.player.surface }),
  };
  return A;
}
