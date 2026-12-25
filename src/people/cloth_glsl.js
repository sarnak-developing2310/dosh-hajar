// Cloth: folds bend the normal and add drawn shadow and line; prints use the wearer's own colours; saris know their border and end piece.
import { EXT, FOLD_N } from './geo/folds.js';
import { TILE, PRINT_N, PRINT } from './prints.js';
const f = (v) => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
export const CLOTH_HEAD = `
const vec2 FEXT[${FOLD_N}]=vec2[${FOLD_N}](${EXT.map((e) => `vec2(${f(1 / e[0])},${f(1 / e[1])})`).join(',')});
const float PTILE[${PRINT_N}]=float[${PRINT_N}](${TILE.map((v) => f(1 / v)).join(',')});
uniform highp sampler2D tLook;
vec3 weave(vec3 c0,vec3 c1,vec4 q){vec3 c=mix(c0,c1,q.r);c=mix(c,mix(c1,vec3(.92,.88,.78),.55),q.g*.9);return mix(c,c0*c0*.55+c0*.12,q.b*.8);}
`;
export const CLOTH_GLSL = `
  int l=vMat.y;vec4 f=l==0?vec4(.5,.5,0.,0.):texture(tFold,vec3(vU*FEXT[l],float(l)));vec2 sl=(f.xy-.498)*2.3*vK.y;
  vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vU),uy=dFdy(vU);float det=ux.x*uy.y-ux.y*uy.x;
  if(l>0&&abs(det)>1e-14){vec3 T=(dx*uy.y-dy*ux.y)/det,B=(dy*ux.x-dx*uy.x)/det;float tl=length(T),bl=length(B);T/=max(tl,.4);B/=max(bl,.4);s.n=normalize(N-T*sl.x-B*sl.y);}
  s.shade=min(s.shade,1.-f.b*.8*min(vK.y,1.));int pt=int(vK.x+.5);vec2 pu=vU+sl*.004;
  if(m==6){ // sari: u = metres along the cloth, v = 0..1.1 across it
    vec4 lb=texelFetch(tLook,ivec2(4,int(vK.w+.5)),0),lg=texelFetch(tLook,ivec2(5,int(vK.w+.5)),0);float bw=vK.y>1.5?vK.y-2.:.07;sl=(f.xy-.498)*2.3;
    s.col=pt>0?weave(vC0,vC1,texture(tPat,vec3(pu*PTILE[pt],float(pt)))):vC0;float e=min(vU.y,1.1-vU.y);int bp=int(lb.w+.5);
    if(e<bw)s.col=weave(lb.rgb,lg.rgb,bp>0?texture(tPat,vec3(vU.x*PTILE[bp],clamp(e/bw,.01,.99),float(bp))):vec4(0));
    else if(vU.x>4.95){float k=(vU.x-4.95)*1.5;s.col=weave(lb.rgb,lg.rgb,texture(tPat,vec3(vU.y*3.33,k*2.6,${PRINT.pallu}.)));}
    s.col=mix(s.col,s.col*.62,smoothstep(.0035,.001,abs(e-bw)));
  } else if(pt>0)s.col=weave(vC0,vC1,texture(tPat,vec3(pu*PTILE[pt],float(pt))));
  {float ua=vU.x*(l>0?FEXT[l].x:1.)*6.2832;s.col*=.965+.07*pnoise(vec2(cos(ua),sin(ua))*2.4+vU.y*vec2(5.,3.)+vK.w*3.);}s.col=mix(s.col,shadeInk(s.col,.42),f.a*.62);
`;
