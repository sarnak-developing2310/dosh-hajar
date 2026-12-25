// A small forward renderer that shows people with their cel shading directly: portraits for dialogue, and the lab sheets.
import { gl, Program, texture, bindTarget, state, vao, buffer, caps } from '../core/gl.js';
import { VERT, FRAG, CEL } from './shade.js';
import { m4Mul, norm, cross, dot, viewFromBasis, DEG } from '../core/math.js';

export const LIGHTS = {
  day: { L: [0.55, 0.62, 0.62], key: [1.0, 0.97, 0.9], amb: [0.80, 0.86, 1.06], rim: 1 },
  noon: { L: [0.25, 0.9, 0.35], key: [1.02, 1.0, 0.95], amb: [0.78, 0.87, 1.05], rim: 0.7 },
  dusk: { L: [-0.75, 0.22, -0.35], key: [1.15, 0.72, 0.48], amb: [0.78, 0.62, 0.92], rim: 1.5 },
  back: { L: [-0.45, 0.45, -0.78], key: [1.1, 1.0, 0.82], amb: [0.74, 0.80, 1.02], rim: 1.5 },
  night: { L: [0.5, 0.5, 0.4], key: [0.52, 0.40, 0.30], amb: [0.34, 0.42, 0.66], rim: 0.8 },
};
export class Studio {
  constructor(bank) {
    this.bank = bank; const D = { MODE_S: 1, LINEMIN: '1.1', LINEMAX: '3.2' };
    this.p = new Program('peopleS', VERT('S'), FRAG('S'), D); this.pl = new Program('peopleSL', VERT('S'), FRAG('S'), { ...D, HULL: 1 });
    this.pBg = new Program('peopleBg', 'out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,CLIPFAR,1.);}', 'in vec2 u;out vec4 o;uniform vec4 uA,uB;void main(){o=mix(uA,uB,smoothstep(0.,1.,u.y));}', { CLIPFAR: '0.' });
  }
  // Opens a multisampled canvas of w x h pixels
  begin(w, h, clear = [0, 0, 0, 0]) {
    if (!this.fb || this.w !== w || this.h !== h) { this.free(); this.w = w; this.h = h; this.fb = gl.createFramebuffer(); this.rc = gl.createRenderbuffer(); this.rd = gl.createRenderbuffer(); const n = Math.min(8, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT32F, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rd); this.res = gl.createFramebuffer(); this.rt = texture({ w, h, fmt: 'rgba8' }); gl.bindFramebuffer(gl.FRAMEBUFFER, this.res); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.rt.tex, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); state.blend(null); state.depth(true, true, gl.GREATER); gl.clearColor(...clear); gl.clearDepth(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  free() { if (!this.fb) return; gl.deleteFramebuffer(this.fb); gl.deleteFramebuffer(this.res); gl.deleteRenderbuffer(this.rc); gl.deleteRenderbuffer(this.rd); gl.deleteTexture(this.rt.tex); this.fb = null; }
  // view: { rect:[x,y,w,h] pixels from the top left, eye, at, fov, light, bg:[a,b], parts:[{mesh, who}] }; positions in the state texture must be relative to eye
  camera(v) { const f = norm([v.at[0] - v.eye[0], v.at[1] - v.eye[1], v.at[2] - v.eye[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f); const asp = v.rect[2] / v.rect[3], ty = Math.tan((v.fov * DEG) / 2), near = 0.05; const p = new Float32Array(16); p[0] = 1 / (ty * asp); p[5] = 1 / ty; p[11] = -1; if (caps.clip) p[14] = near; else { p[10] = 1; p[14] = 2 * near; } return { vp: m4Mul(p, viewFromBasis(r, u, f)), focal: v.rect[3] / 2 / ty, f, r, u }; }
  draw(v) {
    const [x, y, w, h] = v.rect, yy = this.h - y - h; gl.viewport(x, yy, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, yy, w, h); const li = typeof v.light === 'string' ? LIGHTS[v.light] : v.light || LIGHTS.day; const cam = this.camera(v);
    if (v.bg) { state.depth(false, false); state.cull(null); this.pBg.use({ uA: v.bg[1], uB: v.bg[0] }); gl.bindVertexArray(this.empty || (this.empty = gl.createVertexArray())); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // light directions of the studio are given relative to the camera heading, so every angle is lit the same way
    let L = norm(li.L); if (v.lightCam !== false) { const fw = norm([cam.f[0], 0, cam.f[2]]), rt = [-fw[2], 0, fw[0]]; L = norm([rt[0] * L[0] - fw[0] * L[2], L[1], rt[2] * L[0] - fw[2] * L[2]]); }
    const U = { uVP: cam.vp, uRes2: [w, h], uFocal: cam.focal, uL: L, uKey: li.key, uAmb: li.amb, uRim: [0, 0, 0, li.rim], ...this.bank.textures() }; state.depth(true, true, gl.GREATER);
    state.cull('back'); this.p.use(U); for (const p of v.parts) this.bank.draw(p.mesh, p.who); if (!v.noLines) { state.cull('front'); this.pl.use(U); for (const p of v.parts) if (!p.mesh.noLine) this.bank.draw(p.mesh, p.who); } state.cull(null); gl.disable(gl.SCISSOR_TEST);
  }
  resolve() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.res); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  // Copies the picture into a 2D canvas
  toCanvas(cv) { this.resolve(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.res); const w = this.w, h = this.h, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = cv || document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return c; }
  toScreen() { this.resolve(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.res); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
}
