// Programs and draw calls. Near people own two pose rows (this frame and the last); the crowd shares baked rows; far people skip the blend of rows.
import { gl, Program, state } from '../core/gl.js';
import { FRAME, UTIL, GOUT, VIEW } from '../glsl/common.js';
import { DEPTH_HEAD, DEPTH_FS } from '../world/surfaces.js';
import { VERT, FRAG } from './shade.js';

// Soft contact shadow: a dark pool on whatever lies within a hand's breadth of the feet, painted over the lit picture
const BLOB_VS = `uniform highp sampler2D tState;flat out vec4 vS;out vec3 vQ;
void main(){vec4 s=texelFetch(tState,ivec2(0,gl_InstanceID),0);vS=s;float d=length(s.xyz);vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 p=s.xyz+vec3(q.x*.62,.02,q.y*.62);vQ=p;gl_Position=s.w<=0.||d>42.?vec4(9,9,9,1):uViewProjNJ*vec4(p,1.);vS.w=smoothstep(42.,26.,d);}`;
const BLOB_FS = `uniform highp sampler2D tDepth;flat in vec4 vS;in vec3 vQ;out vec4 o;
void main(){float d=texelFetch(tDepth,ivec2(gl_FragCoord.xy),0).r;if(d<=0.)discard;vec3 P=posAt(gl_FragCoord.xy*uRes.zw,d)-vS.xyz;float r=length(P.xz)/.56,h=abs(P.y);if(r>1.||h>.2)discard;float k=(1.-r*r);k*=k*(1.-smoothstep(.03,.2,h))*.62*vS.w;o=vec4(mix(vec3(1),vec3(.30,.27,.42),k),1.);}`;
export class Painter {
  constructor(bank) {
    this.bank = bank; const vs = FRAME + UTIL + VERT('G'), fs = FRAME + UTIL + GOUT + FRAG('G'), L = { MODE_G: 1, LINEMIN: '0.55', LINEMAX: '2.6' }, dv = DEPTH_HEAD + VERT('D'), D = { DEPTH: 1, MODE_D: 1 };
    this.near = new Program('manNear', vs, fs, { ...L, NEAR: 1 }); this.nearL = new Program('manNearLine', vs, fs, { ...L, NEAR: 1, HULL: 1 }); this.mid = new Program('man', vs, fs, L); this.midL = new Program('manLine', vs, fs, { ...L, HULL: 1 }); this.farP = new Program('manFar', vs, fs, { ...L, FAR: 1 }); this.sh = new Program('manShadow', dv, DEPTH_FS, { ...D, SHADOWP: 1, FAR: 1 });
    this.blob = new Program('manFoot', FRAME + UTIL + BLOB_VS, FRAME + UTIL + VIEW + BLOB_FS); this.none = gl.createVertexArray();
  }
  begin(p) { p.use(this.bank.textures()); }
  // lists: near [{ mesh, who, line }], groups [{ mesh, off, n, line, far }]
  g(near, groups) {
    const B = this.bank; if (near.length) { this.begin(this.near); for (const q of near) B.draw(q.mesh, q.who); state.cull('front'); this.begin(this.nearL); for (const q of near) if (q.line) B.draw(q.mesh, q.who); state.cull('back'); }
    let any = 0; for (const q of groups) if (!q.far && q.n) { if (!any++) this.begin(this.mid); B.drawMany(q.mesh, q.off, q.n); } any = 0; for (const q of groups) if (q.far && q.n) { if (!any++) this.begin(this.farP); B.drawMany(q.mesh, q.off, q.n); } any = 0; for (const q of groups) if (q.line && q.n) { if (!any++) { state.cull('front'); this.begin(this.midL); } B.drawMany(q.mesh, q.off, q.n); } if (any) state.cull('back');
  }
  shadow(ctx, near, groups) { this.sh.use({ uLVP: ctx.vp, ...this.bank.textures() }); for (const q of near) this.bank.draw(q.shadow || q.mesh, q.who); for (const q of groups) if (q.n) this.bank.drawMany(q.mesh, q.off, q.n); }
  feet(ctx, n) { state.blend('mul'); state.depth(false, false); state.cull(null); this.blob.use({ tState: this.bank.tState, tDepth: ctx.depth }); gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); state.blend(null); }
}
