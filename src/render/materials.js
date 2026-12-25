// Paints every surface texture on the GPU at load time.
import { gl, Program, texture, target, framebuffer, bindTarget, fullscreen, FS_VS, genMips, state } from '../core/gl.js';
import { MAT_FS, MAT2_FS, FACADE_FS, FACADE2_FS, FAC_STYLES, FAC_ROLES } from '../glsl/bake.js';

export class Materials {
  constructor(size = 512, facade = 256) { this.size = size; this.fs = facade; this.pM = new Program('mat', FS_VS, MAT_FS); this.pM2 = new Program('mat2', FS_VS, MAT2_FS); this.pF = new Program('facade', FS_VS, FACADE_FS); this.pF2 = new Program('facade2', FS_VS, FACADE2_FS); }
  *bake() {
    const S = this.size, F = this.fs, N = 32, L = FAC_STYLES * FAC_ROLES; const arr = (w, d, a) => texture({ kind: 'array', w, h: w, d, fmt: 'rgba8', mips: true, wrap: a ? 'repeat' : 'clamp', aniso: 8 });
    this.m0 = arr(S, N, true); this.m1 = arr(S, N, true); this.f0 = arr(F, L); this.f1 = arr(F, L); this.f2 = arr(F, L);
    const tm = target(S, S, ['rgba8', 'rgba16f'], { wrap: 'repeat' }); const relief = [1, 2.2, 2.4, 3.2, 1.0, 3, 2.2, 2.6, 3.4, 3.2, 1.6, 5, 2.2, 2.2, 2.2, 2.0, 6, 2.6, .4, 5, 3.4, 3, 5, 2, 5, 1, 7, 3, 1.4, 6, 4, 2];
    for (let i = 0; i < N; i++) { state.blend(null); state.depth(false, false); state.cull(null); bindTarget(tm); this.pM.use({ uId: i, uSeed: i * 1.37 + 2 }); fullscreen(); const f = framebuffer([{ t: this.m0, layer: i }, { t: this.m1, layer: i }], null); bindTarget(f); this.pM2.use({ tA: tm.tex[0], tB: tm.tex[1], uK: relief[i] * (S / 512) }); fullscreen(); gl.deleteFramebuffer(f.fb); if (i % 6 === 5) yield i / (N + L); }
    genMips(this.m0); genMips(this.m1); tm.free(); const tf = target(F, F, ['rgba8', 'rgba16f', 'rgba8']);
    for (let i = 0; i < L; i++) { state.blend(null); state.depth(false, false); state.cull(null); bindTarget(tf); this.pF.use({ uId: i, uSeed: 3.1 + i * 0.77 }); fullscreen(); const f = framebuffer([{ t: this.f0, layer: i }, { t: this.f1, layer: i }, { t: this.f2, layer: i }], null); bindTarget(f); this.pF2.use({ tA: tf.tex[0], tB: tf.tex[1], tC: tf.tex[2], uSeed: i * 1.1 }); fullscreen(); gl.deleteFramebuffer(f.fb); if (i % 10 === 9) yield (N + i) / (N + L); }
    genMips(this.f0); genMips(this.f1); genMips(this.f2); tf.free();
  }
}
