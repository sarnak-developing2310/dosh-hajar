// GPU side of people: part meshes, and the data textures every shader reads (poses, state, looks, faces).
import { gl, buffer, freeBuffer, vao, texture, bindTex, resetTexCache } from '../core/gl.js';
import { STRIDE } from './geo/kit.js';
import { NB } from './rig.js';
import { STATE_N, LOOK_N } from './shade.js';
import { HS } from './geo/hairstyles.js';
import { foldPixels, FOLD_N, FOLD_PX } from './geo/folds.js';
import { printPixels, PRINT_N, PRINT_PX } from './prints.js';

import { FACE_N } from './faces.js';
export { FACE_N };
export const MAXP = 1024, POSE_W = NB * 3;
const upload = (t, x, y, w, h, data) => { bindTex(15, gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE15); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.FLOAT, data); };

export class Bank {
  // poseRows: height of the pose texture. The first `live` rows are rewritten every frame, the rest hold baked clips.
  constructor(poseRows = 64, o = {}) {
    const T = (w, h) => texture({ w, h, fmt: 'rgba32f', filter: 'nearest' });
    this.poseRows = poseRows; this.tPose = T(POSE_W, poseRows); this.tState = T(STATE_N, MAXP); this.tLook = T(LOOK_N, MAXP); this.tFace = T(FACE_N, MAXP);
    this.state = new Float32Array(STATE_N * 4 * MAXP); this.look = new Float32Array(LOOK_N * 4 * MAXP); this.face = new Float32Array(FACE_N * 4 * MAXP);
    this.meshes = new Map(); this.whoBuf = buffer(new Float32Array(16384), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.who = new Float32Array(16384); this.whoN = 0;
    this.setHairShade([]); const arr = (n, d, data) => texture({ kind: 'array', w: n, h: n, d, data, mips: true, aniso: 4, wrap: 'repeat' }); this.tFold = arr(FOLD_PX, FOLD_N, o.folds || foldPixels()); this.tPat = arr(PRINT_PX, PRINT_N, o.prints || printPixels());
  }
  // shadow pictures of every hair style, one layer each
  setHairShade(list) {
    const S = HS.w * HS.h; if (!this.tHairSh || list.length > this.hairCap) { if (this.tHairSh) gl.deleteTexture(this.tHairSh.tex); this.hairCap = Math.max(24, list.length + 24); this.hairN = list.length; const a = new Uint8Array(S * this.hairCap); list.forEach((q, i) => a.set(q, i * S)); this.tHairSh = texture({ kind: 'array', w: HS.w, h: HS.h, d: this.hairCap, fmt: 'r8', data: a }); return; }
    gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tHairSh.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); for (; this.hairN < list.length; this.hairN++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, this.hairN, HS.w, HS.h, 1, gl.RED, gl.UNSIGNED_BYTE, list[this.hairN]); resetTexCache();
  }
  textures() { return { tHairSh: this.tHairSh, tPose: this.tPose, tState: this.tState, tLook: this.tLook, tFace: this.tFace, tFold: this.tFold, tPat: this.tPat }; }
  // d: packed Surf. Two vertex arrays: `va` for one person (attribute 7 constant), `vi` for many
  mesh(name, d, o = {}) {
    if (this.meshes.has(name)) this.drop(name); const vb = buffer(new Uint8Array(d.vb)), ib = buffer(d.ib, gl.ELEMENT_ARRAY_BUFFER), s = STRIDE; const A = [{ b: vb, loc: 0, n: 4, type: gl.SHORT, norm: true, stride: s, off: 0 }, { b: vb, loc: 1, n: 4, type: gl.INT_2_10_10_10_REV, norm: true, stride: s, off: 8 }, { b: vb, loc: 2, n: 4, type: gl.INT_2_10_10_10_REV, norm: true, stride: s, off: 12 }, { b: vb, loc: 3, n: 2, type: gl.SHORT, norm: true, stride: s, off: 16 }, { b: vb, loc: 4, n: 4, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 20 }, { b: vb, loc: 5, n: 4, type: gl.UNSIGNED_BYTE, norm: true, stride: s, off: 24 }, { b: vb, loc: 6, n: 4, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 28 }];
    const m = { name, vb, ib, n: d.n, verts: d.verts, it: d.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, va: vao(A, ib), vi: vao([...A, { b: this.whoBuf, loc: 7, n: 1, type: gl.FLOAT, stride: 4, off: 0, div: 1 }], ib), ...o }; this.meshes.set(name, m); return m;
  }
  drop(name) { const m = this.meshes.get(name); if (!m) return; gl.deleteVertexArray(m.va); gl.deleteVertexArray(m.vi); freeBuffer(m.vb); freeBuffer(m.ib); this.meshes.delete(name); }
  draw(m, who) { gl.bindVertexArray(m.va); gl.vertexAttrib1f(7, who); gl.drawElements(gl.TRIANGLES, m.n, m.it, 0); }
  // instanced: `off` and `n` index into the person list uploaded with sendWho()
  drawMany(m, off, n) { gl.bindVertexArray(m.vi); gl.bindBuffer(gl.ARRAY_BUFFER, this.whoBuf); gl.vertexAttribPointer(7, 1, gl.FLOAT, false, 4, off * 4); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, n); }
  sendWho() { if (!this.whoN) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.whoBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.who.subarray(0, this.whoN)); }
  sendPose(row, data, rows = 1) { upload(this.tPose, 0, row, POSE_W, rows, data); }
  sendState(n) { if (n) upload(this.tState, 0, 0, STATE_N, n, this.state.subarray(0, n * STATE_N * 4)); }
  sendLook(i) { upload(this.tLook, 0, i, LOOK_N, 1, this.look.subarray(i * LOOK_N * 4, (i + 1) * LOOK_N * 4)); }
  sendFace(i, n = 1) { upload(this.tFace, 0, i, FACE_N, n, this.face.subarray(i * FACE_N * 4, (i + n) * FACE_N * 4)); }
  setState(i, a) { this.state.set(a, i * STATE_N * 4); }
}
