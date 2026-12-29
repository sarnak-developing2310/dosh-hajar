// Asks the graphics card which blocks of the city stand behind other houses, and leaves those out. In a street the first two rows hide nearly everything:
// a box is drawn (unseen) round each block after the picture is done; if not one dot of it would show, the block is skipped until a dot does.
// The answer comes a frame or two late, so boxes are a little larger than the blocks, a block counts as hidden only after several answers,
// and nothing counts as hidden any more once the camera has moved on by some metres without a new answer. A block that reaches beyond the edge of the
// picture was only judged by the part inside, so it comes back as soon as the camera turns.
import { gl, Program, buffer, vao, state } from '../core/gl.js';
import { FRAME } from '../glsl/common.js';
const VS = FRAME + `layout(location=0) in vec3 aP;uniform vec3 uA,uB;void main(){gl_Position=uViewProj*vec4(mix(uA,uB,aP),1.);}`, FS = `out vec4 o;void main(){o=vec4(0);}`;
const GROW = 2.6, MOVE = 5, SURE = 3, A = [0, 0, 0], B = [0, 0, 0];
export class Hidden {
  constructor() { this.on = true; this.p = new Program('hidden', VS, FS); const v = []; for (let i = 0; i < 8; i++) v.push(i & 1, (i >> 1) & 1, i >> 2); this.va = vao([{ b: buffer(new Float32Array(v)), loc: 0, n: 3, stride: 12, off: 0 }], buffer(new Uint16Array([0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]), gl.ELEMENT_ARRAY_BUFFER)); this.pool = []; this.wait = []; this.ask = []; this.k = 0; this.n = 0; this.off = false; this.f = 0; this.d = [0, 0, 1]; this.pl = []; this.cells = new Map(); }
  // o: any object kept with the block. Box in world metres. True: leave it out. Call once a frame for each block in view.
  hid(o, c, x0, y0, z0, x1, y1, z1) {
    if (!this.on || this.off) return false; const h = o.hid || (o.hid = { n: 0, q: null, x: 1e9, y: 0, z: 0, k: this.k++ & 7, at: null, edge: false, f: [0, 0, 0] });
    if (c[0] > x0 - GROW - 1 && c[0] < x1 + GROW + 1 && c[1] > y0 - 1 && c[1] < y1 + GROW + 1 && c[2] > z0 - GROW - 1 && c[2] < z1 + GROW + 1) { h.n = 0; return false; }
    const far = Math.abs(h.x - c[0]) + Math.abs(h.y - c[1]) + Math.abs(h.z - c[2]) > MOVE; if (far || (h.edge && h.f[0] * this.d[0] + h.f[1] * this.d[1] + h.f[2] * this.d[2] < 0.9998)) h.n = 0; const on = h.n >= SURE;
    // those left out are asked again in every frame, those in the picture only now and then
    if (!h.q && !h.w && (on || h.n > 0 || ((this.f + h.k) & 7) === 0)) { h.w = true; h.at = [x0 - GROW, y0, z0 - GROW, x1 + GROW, y1 + 0.6, z1 + GROW]; this.ask.push(h); } return on;
  }
  // the same for things that move about (people, vehicles, trains): whether the square of 24 m they are in is hidden. Asked once a frame for each square.
  cell(c, x, y, z, tall = 2) {
    if (!this.on || this.off) return false; const i = Math.floor(x / 24), j = Math.floor(z / 24), l = Math.floor((y + 1) / 2.5), k = ((i + 2048) * 4096 + j + 2048) * 64 + ((l & 31) << 1) + (tall > 2 ? 1 : 0); let o = this.cells.get(k); if (!o) { if (this.cells.size > 1200) this.cells.clear(); this.cells.set(k, (o = { f: -1, v: false })); }
    if (o.f === this.f) return o.v; o.f = this.f; return (o.v = this.hid(o, c, i * 24, l * 2.5 - 1.2, j * 24, i * 24 + 24, l * 2.5 + 1.5 + tall, j * 24 + 24));
  }
  // answers of earlier frames
  begin(dir, planes) { this.f++; this.pl = planes || this.pl; for (let i = 0; i < 3; i++) this.d[i] = dir[i]; let j = 0; for (const h of this.wait) { if (!gl.getQueryParameter(h.q, gl.QUERY_RESULT_AVAILABLE)) { this.wait[j++] = h; continue; } h.n = gl.getQueryParameter(h.q, gl.QUERY_RESULT) ? 0 : h.n + 1; this.pool.push(h.q); h.q = null; } this.wait.length = j; }
  // after everything solid of the picture has been drawn
  look(c) {
    if (!this.ask.length) return; this.p.use(); gl.colorMask(false, false, false, false); gl.depthMask(false); state.cull(null); gl.bindVertexArray(this.va);
    for (const h of this.ask) { const b = h.at; for (let i = 0; i < 3; i++) { A[i] = b[i] - c[i]; B[i] = b[i + 3] - c[i]; } this.p.set({ uA: A, uB: B }); h.edge = this.pl.some((p) => p[0] * (p[0] > 0 ? A[0] : B[0]) + p[1] * (p[1] > 0 ? A[1] : B[1]) + p[2] * (p[2] > 0 ? A[2] : B[2]) + p[3] < 0); for (let i = 0; i < 3; i++) h.f[i] = this.d[i]; h.w = false; h.q = this.pool.pop() || gl.createQuery(); h.x = c[0]; h.y = c[1]; h.z = c[2]; gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, h.q); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); this.wait.push(h); }
    this.n = this.ask.length; this.ask.length = 0; gl.colorMask(true, true, true, true); gl.depthMask(true); state.cull('back');
  }
}
