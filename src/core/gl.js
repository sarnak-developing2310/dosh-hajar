// Thin WebGL2 layer: context, programs with cached uniforms, textures, render targets, vertex arrays.
export let gl = null;
export const caps = { clip: false, aniso: 0, floatLinear: false, timer: null, maxTex: 4096 };

export function initGL(canvas) {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('WebGL2 is not available in this browser.');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This graphics chip cannot render to floating-point textures.');
  caps.floatLinear = !!gl.getExtension('OES_texture_float_linear');
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  if (an) { caps.anisoExt = an; caps.aniso = gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT); }
  const cc = /[?&]noclip/.test(location.search) ? null : gl.getExtension('EXT_clip_control');
  if (cc) { cc.clipControlEXT(cc.LOWER_LEFT_EXT, cc.ZERO_TO_ONE_EXT); caps.clip = true; }
  caps.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  caps.parallel = gl.getExtension('KHR_parallel_shader_compile');
  caps.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  caps.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return gl;
}

// ---------------------------------------------------------------- programs
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp samplerCube;precision highp sampler2DArray;precision highp sampler2DArrayShadow;precision highp sampler2DShadow;precision highp usampler2D;\n';
const pending = new Set();
let blockBindings = {};
export const bindBlocks = (map) => { blockBindings = map; };

export class Program {
  constructor(name, vs, fs, defs = {}) {
    this.name = name; this.p = gl.createProgram(); this.ready = false; this.u = null;
    const d = (caps.clip ? '#define CLIP01 1\n' : '') + Object.entries(defs).filter(([, v]) => v !== false).map(([k, v]) => `#define ${k} ${v === true ? 1 : v}\n`).join('');
    this.vsrc = HEAD + d + vs; this.fsrc = HEAD + d + fs;
    this.vs = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(this.vs, this.vsrc); gl.compileShader(this.vs);
    this.fs = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(this.fs, this.fsrc); gl.compileShader(this.fs);
    gl.attachShader(this.p, this.vs); gl.attachShader(this.p, this.fs); gl.linkProgram(this.p); pending.add(this);
  }
  get compiled() { return this.ready || !caps.parallel || gl.getProgramParameter(this.p, caps.parallel.COMPLETION_STATUS_KHR); }
  finish() {
    if (this.ready) return this;
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) {
      const show = (src, log) => { const L = src.split('\n'); return (log || '').split('\n').slice(0, 8).map((m) => { const k = /ERROR: \d+:(\d+)/.exec(m); return m + (k ? '\n    ' + L.slice(Math.max(0, k[1] - 2), +k[1] + 1).join('\n    ') : ''); }).join('\n'); };
      const msg = `Shader "${this.name}" failed\nVS: ${show(this.vsrc, gl.getShaderInfoLog(this.vs))}\nFS: ${show(this.fsrc, gl.getShaderInfoLog(this.fs))}\nLINK: ${gl.getProgramInfoLog(this.p)}`;
      console.error(msg); throw new Error(msg);
    }
    this.u = {}; const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS); let unit = 0;
    gl.useProgram(this.p); cur = this;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(this.p, i); const nm = a.name.replace(/\[0\]$/, ''); const loc = gl.getUniformLocation(this.p, a.name); if (!loc) continue;
      const e = { loc, type: a.type, size: a.size, unit: -1 };
      if (SAMPLERS[a.type]) { e.unit = unit; e.target = SAMPLERS[a.type]; if (a.size > 1) { const arr = []; for (let k = 0; k < a.size; k++) arr.push(unit++); gl.uniform1iv(loc, arr); } else { gl.uniform1i(loc, unit++); } }
      this.u[nm] = e;
    }
    const nb = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORM_BLOCKS);
    for (let i = 0; i < nb; i++) { const bn = gl.getActiveUniformBlockName(this.p, i); if (bn in blockBindings) gl.uniformBlockBinding(this.p, i, blockBindings[bn]); }
    gl.deleteShader(this.vs); gl.deleteShader(this.fs); this.vsrc = this.fsrc = null; this.ready = true; pending.delete(this); return this;
  }
  use(vals) { if (!this.ready) this.finish(); if (cur !== this) { gl.useProgram(this.p); cur = this; } if (vals) this.set(vals); return this; }
  set(vals) {
    for (const k in vals) {
      const e = this.u[k]; if (!e) continue; const v = vals[k];
      if (e.unit >= 0) { bindTex(e.unit, e.target, v); continue; }
      switch (e.type) {
        case 5126: if (e.size > 1) gl.uniform1fv(e.loc, v); else gl.uniform1f(e.loc, v); break;
        case 35664: gl.uniform2fv(e.loc, v); break; case 35665: gl.uniform3fv(e.loc, v); break; case 35666: gl.uniform4fv(e.loc, v); break;
        case 5124: case 35670: gl.uniform1i(e.loc, v); break; case 5125: gl.uniform1ui(e.loc, v); break;
        case 35675: gl.uniformMatrix3fv(e.loc, false, v); break; case 35676: gl.uniformMatrix4fv(e.loc, false, v); break;
        case 35667: gl.uniform2iv(e.loc, v); break; case 35669: gl.uniform4iv(e.loc, v); break;
        default: console.warn('uniform type', e.type, k);
      }
    }
    return this;
  }
}
let cur = null;
const SAMPLERS = { 35678: 3553, 35679: 32879, 35680: 34067, 35682: 3553, 36289: 35866, 36292: 35866, 36306: 3553, 36298: 3553 };
export const pendingPrograms = () => pending;

// ---------------------------------------------------------------- textures
const bound = [], samps = [];
export function bindTex(unit, target, t) {
  const h = t && t.tex ? t.tex : t, sm = (t && t.sampler) || null; if ((samps[unit] || null) !== sm) { gl.bindSampler(unit, sm); samps[unit] = sm; } if (bound[unit] === h && h) return;
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, h || null); bound[unit] = h;
}
export const resetTexCache = () => { bound.length = 0; };
const FMT = {
  rgba8: ['RGBA8', 'RGBA', 'UNSIGNED_BYTE'], srgb8: ['SRGB8_ALPHA8', 'RGBA', 'UNSIGNED_BYTE'], r8: ['R8', 'RED', 'UNSIGNED_BYTE'], rg8: ['RG8', 'RG', 'UNSIGNED_BYTE'],
  rgba16f: ['RGBA16F', 'RGBA', 'HALF_FLOAT'], rgba32f: ['RGBA32F', 'RGBA', 'FLOAT'], r16f: ['R16F', 'RED', 'HALF_FLOAT'], rg16f: ['RG16F', 'RG', 'HALF_FLOAT'], r32f: ['R32F', 'RED', 'FLOAT'],
  r11g11b10: ['R11F_G11F_B10F', 'RGB', 'HALF_FLOAT'], rgb10a2: ['RGB10_A2', 'RGBA', 'UNSIGNED_INT_2_10_10_10_REV'],
  d32f: ['DEPTH_COMPONENT32F', 'DEPTH_COMPONENT', 'FLOAT'], d24: ['DEPTH_COMPONENT24', 'DEPTH_COMPONENT', 'UNSIGNED_INT'], d16: ['DEPTH_COMPONENT16', 'DEPTH_COMPONENT', 'UNSIGNED_SHORT'],
};
// opts: w,h,d (layers or depth), kind '2d'|'array'|'3d'|'cube', fmt, mips, filter 'linear'|'nearest', wrap 'repeat'|'clamp', data, aniso, compare
export function texture(o) {
  const kind = o.kind || '2d'; const target = { '2d': gl.TEXTURE_2D, array: gl.TEXTURE_2D_ARRAY, '3d': gl.TEXTURE_3D, cube: gl.TEXTURE_CUBE_MAP }[kind];
  const [i, f, t] = FMT[o.fmt || 'rgba8'].map((n) => gl[n]); const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(target, tex); bound[15] = tex;
  const levels = o.mips ? (o.mips === true ? 1 + Math.floor(Math.log2(Math.max(o.w, o.h))) : o.mips) : 1;
  if (kind === '2d' || kind === 'cube') gl.texStorage2D(target, levels, i, o.w, o.h); else gl.texStorage3D(target, levels, i, o.w, o.h, o.d);
  if (o.data && kind === '2d') { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!o.flip); if (ArrayBuffer.isView(o.data)) gl.texSubImage2D(target, 0, 0, 0, o.w, o.h, f, t, o.data); else gl.texSubImage2D(target, 0, 0, 0, f, t, o.data); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  if (o.data && (kind === '3d' || kind === 'array')) gl.texSubImage3D(target, 0, 0, 0, 0, o.w, o.h, o.d, f, t, o.data);
  const lin = o.filter !== 'nearest'; const wrap = o.wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, levels > 1 ? (lin ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_NEAREST) : lin ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap); if (kind === '3d') gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap);
  if (o.aniso && caps.aniso) gl.texParameterf(target, caps.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, caps.aniso));
  if (o.compare) { gl.texParameteri(target, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(target, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  if (o.data && levels > 1 && o.gen !== false) gl.generateMipmap(target);
  const bpp = { rgba8: 4, srgb8: 4, r8: 1, rg8: 2, rgba16f: 8, rgba32f: 16, r16f: 2, rg16f: 4, r32f: 4, r11g11b10: 4, rgb10a2: 4, d32f: 4, d24: 4, d16: 2 }[o.fmt || 'rgba8'], bytes = o.w * o.h * (o.d || (kind === 'cube' ? 6 : 1)) * bpp * (levels > 1 ? 1.33 : 1); mem.tex += bytes;
  return { tex, target, w: o.w, h: o.h, d: o.d, levels, fmt: o.fmt || 'rgba8', kind, bytes };
}
// the same depth texture read as plain numbers instead of compared
export function rawDepth(t) { const s = gl.createSampler(); for (const [k, v] of [['TEXTURE_MIN_FILTER', 'NEAREST'], ['TEXTURE_MAG_FILTER', 'NEAREST'], ['TEXTURE_WRAP_S', 'CLAMP_TO_EDGE'], ['TEXTURE_WRAP_T', 'CLAMP_TO_EDGE'], ['TEXTURE_COMPARE_MODE', 'NONE']]) gl.samplerParameteri(s, gl[k], gl[v]); return { ...t, sampler: s }; }
export function genMips(t) { gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(t.target, t.tex); bound[15] = t.tex; gl.generateMipmap(t.target); }
export const freeTex = (t) => { if (t) { for (let i = 0; i < bound.length; i++) if (bound[i] === t.tex) bound[i] = null; mem.tex -= t.bytes || 0; gl.deleteTexture(t.tex); } };

// ---------------------------------------------------------------- framebuffers
const fine = new Set();
// colors: list of {t, layer, level, face}; depth: same form or null
export function framebuffer(colors, depth) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  const at = (point, a) => { const t = a.t; if (t.kind === 'array' || t.kind === '3d') gl.framebufferTextureLayer(gl.FRAMEBUFFER, point, t.tex, a.level || 0, a.layer || 0); else gl.framebufferTexture2D(gl.FRAMEBUFFER, point, t.kind === 'cube' ? gl.TEXTURE_CUBE_MAP_POSITIVE_X + (a.face || 0) : gl.TEXTURE_2D, t.tex, a.level || 0); };
  colors.forEach((c, i) => at(gl.COLOR_ATTACHMENT0 + i, c)); if (depth) at(gl.DEPTH_ATTACHMENT, depth);
  if (colors.length) gl.drawBuffers(colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  // asked once for each combination of formats: the question makes the browser wait for the graphics card
  const kind = colors.map((c) => c.t.fmt).join() + (depth ? '|' + depth.t.fmt : ''); if (!fine.has(kind)) { fine.add(kind); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer incomplete 0x' + s.toString(16) + ' ' + kind); }
  const r = colors[0] || depth; const lv = r.level || 0; return { fb: f, w: Math.max(1, r.t.w >> lv), h: Math.max(1, r.t.h >> lv) };
}
export function target(w, h, fmts, o = {}) {
  const tex = fmts.map((f, i) => texture({ w, h, fmt: f, filter: (o.filters && o.filters[i]) || o.filter, wrap: o.wrap, mips: o.mips }));
  const depth = o.depth === true ? texture({ w, h, fmt: 'd32f', filter: 'nearest' }) : o.depth || null;
  const fb = framebuffer(tex.map((t) => ({ t })), depth ? { t: depth } : null);
  return { ...fb, tex, t: tex[0], depth, free() { tex.forEach(freeTex); if (o.depth === true) freeTex(depth); gl.deleteFramebuffer(fb.fb); } };
}
export function bindTarget(t, x = 0, y = 0, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(x, y, w || (t ? t.w : gl.drawingBufferWidth), h || (t ? t.h : gl.drawingBufferHeight));
}

// ---------------------------------------------------------------- buffers and vertex arrays
export const mem = { buf: 0, tex: 0 }; const sizes = new WeakMap(); // bytes held on the graphics chip
export function buffer(data, tgt = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(tgt, b); gl.bufferData(tgt, data, usage); sizes.set(b, data.byteLength); mem.buf += data.byteLength; return b; }
// an empty buffer of the right size, filled piece by piece with fillBuffer: a big mesh handed over in one go stops the picture
export function roomBuffer(size, tgt = gl.ARRAY_BUFFER) { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(tgt, b); gl.bufferData(tgt, size, gl.STATIC_DRAW); sizes.set(b, size); mem.buf += size; return b; }
export function fillBuffer(b, tgt, at, bytes) { gl.bindVertexArray(null); gl.bindBuffer(tgt, b); gl.bufferSubData(tgt, at, bytes); }
export function freeBuffer(b) { if (!b) return; mem.buf -= sizes.get(b) || 0; sizes.delete(b); gl.deleteBuffer(b); }
// attrs: [{b, loc, n, type, norm, int, stride, off, div}]
export function vao(attrs, index) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  for (const a of attrs) {
    gl.bindBuffer(gl.ARRAY_BUFFER, a.b); gl.enableVertexAttribArray(a.loc);
    if (a.int) gl.vertexAttribIPointer(a.loc, a.n, a.type, a.stride || 0, a.off || 0); else gl.vertexAttribPointer(a.loc, a.n, a.type || gl.FLOAT, !!a.norm, a.stride || 0, a.off || 0);
    if (a.div) gl.vertexAttribDivisor(a.loc, a.div);
  }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v;
}

let emptyVAO = null;
export function fullscreen() { if (!emptyVAO) emptyVAO = gl.createVertexArray(); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); }
export const FS_VS = 'out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';

// Uniform buffer that mirrors a std140 struct of vec4s and mat4s.
export class UBO {
  constructor(binding, fields) {
    this.off = {}; let n = 0; for (const [k, sz] of fields) { this.off[k] = n; n += sz; }
    this.data = new Float32Array(n); this.b = gl.createBuffer(); this.binding = binding;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferData(gl.UNIFORM_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, binding, this.b);
  }
  set(k, v, o = 0) { this.data.set(v, this.off[k] + o); return this; }
  upload() { gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.data); gl.bindBufferBase(gl.UNIFORM_BUFFER, this.binding, this.b); }
}

export const state = {
  blend(mode) {
    if (!mode) return gl.disable(gl.BLEND); gl.enable(gl.BLEND);
    if (mode === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (mode === 'alpha') gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); else if (mode === 'premul') gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); else if (mode === 'mul') gl.blendFunc(gl.DST_COLOR, gl.ZERO);
  },
  depth(test, write, fn) { if (test) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); gl.depthMask(!!write); if (fn) gl.depthFunc(fn); },
  cull(m) { if (!m) return gl.disable(gl.CULL_FACE); gl.enable(gl.CULL_FACE); gl.cullFace(m === 'front' ? gl.FRONT : gl.BACK); },
};
