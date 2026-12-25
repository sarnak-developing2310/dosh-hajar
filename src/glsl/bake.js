// Procedural texture painting. Everything here runs once at load to fill texture arrays.
import { UTIL } from './common.js';
const PI = '\n#ifndef PI\n#define PI 3.14159265359\n#endif\n#ifndef sat\n#define sat(x) clamp(x,0.,1.)\n#endif\n';

// Periodic noise so every material tiles
const PER = PI + UTIL + `
float pn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define PH(o) hash12(mod(i+o,n)+vec2(uSeed*3.7,uSeed*1.3))
 return mix(mix(PH(vec2(0)),PH(vec2(1,0)),f.x),mix(PH(vec2(0,1)),PH(vec2(1,1)),f.x),f.y);}
float pf(vec2 u,float n,int o){float a=.5,s=0.,t=0.;for(int i=0;i<o;i++){s+=a*pn(u*n+float(i)*3.1,n);t+=a;n*=2.;a*=.52;}return s/t;}
vec3 pv(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,n);vec2 q=g+hash22(c+uSeed)*.9+.05-f;float d=dot(q,q);if(d<a){b=a;a=d;id=hash12(c*1.7+uSeed);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
`;

// ------------------------------------------------------------------ general materials (tileable, u in 0..1)
export const MAT_IDS = { PAINT: 0, PLASTER: 1, CONCRETE: 2, BRICK: 3, MARBLE: 4, SANDSTONE: 5, ASPHALT: 6, PAVER: 7, GRASS: 8, DIRT: 9, STEEL: 10, TIN: 11, ROOFGREY: 12, ROOFRED: 13, ROOFDARK: 14, ROOFLIME: 15, CLAYTILE: 16, WOOD: 17, GLASS: 18, BALLAST: 19, MUD: 20, GHAT: 21, TERRACOTTA: 22, FABRIC: 23, BARK: 24, RUBBER: 25, GRILLE: 26, CARBON: 27, BRUSHED: 28, HEXWEAVE: 29, LITTER: 30, SAND: 31 };
// metres covered by one repeat of each material
export const MAT_SCALE = [3, 4, 5, 2.4, 6, 5, 7, 3.2, 6, 6, 4, 3, 9, 9, 9, 9, 2.4, 2.4, 4, 4, 7, 4, 2.2, 2, 1.2, 1, .5, .12, .6, .10, 5, 6];

export const MAT_FS = `uniform float uSeed;uniform int uId;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
` + PER + `
void main(){vec2 u=vUv;float h=.5,ro=.9,me=0.;vec3 a=vec3(1);float n=pf(u,4.,6),f=pf(u,32.,4),g=pf(u,90.,2);
 if(uId==0){h=.5+.04*f;a=vec3(.97+.05*n);ro=.48+.12*n;}
 else if(uId==1){float c=pv(u+.02*vec2(n,f),5.).y-pv(u+.02*vec2(n,f),5.).x;float cr=smoothstep(.02,.0,c)*smoothstep(.45,.75,n);h=.55+.25*f*g+.12*n-cr*.5;a=vec3(.93)*(.84+.22*n)*(1.-cr*.5);a*=mix(vec3(1.),vec3(.92,.90,.84),smoothstep(.45,.75,pf(u+.3,3.,5)));ro=.93;}
 else if(uId==2){vec2 q=u*vec2(4.,2.);float l=min(abs(fract(q.x)-.5),abs(fract(q.y)-.5));float j=smoothstep(.485,.5,.5-0.*l)*0.;vec2 e=abs(fract(q)-.5);j=smoothstep(.488,.497,max(e.x,e.y));float pr=smoothstep(.72,.8,pn(u*70.,70.))*.5;h=.6+.12*n+.1*g-j*.35-pr*.35;a=vec3(.60,.585,.55)*(.72+.5*n)*(1.-j*.35)*(1.-pr*.35);ro=.88;}
 else if(uId==3){vec2 q=u*vec2(10.,32.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 c=floor(q),e=fract(q);vec2 cw=vec2(mod(c.x,10.),c.y);float m=smoothstep(0.,.045,min(e.x,1.-e.x))*smoothstep(0.,.14,min(e.y,1.-e.y));vec3 k=hash32(cw+uSeed);h=mix(.25,.62+.18*k.x+.15*f,m);a=mix(vec3(.62,.58,.52)*(.8+.3*f),mix(vec3(.50,.19,.12),vec3(.68,.33,.21),k.y)*(.75+.35*f)*(.85+.3*k.z),m);ro=.9;}
 else if(uId==4){vec2 w=u+.06*vec2(pf(u,3.,5),pf(u+.5,3.,5));float v=abs(pn(w*5.,5.)-.5)*2.;v=pow(1.-v,9.);float v2=pow(1.-abs(pf(w+.2,7.,5)-.5)*2.,14.);vec2 q=u*vec2(3.,6.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=abs(fract(q)-.5);float j=smoothstep(.493,.4995,max(e.x*.5+.25,e.y));float id=hash12(mod(floor(q),vec2(3.,6.))+uSeed);h=.7-j*.16+.02*n;a=vec3(.93,.915,.88)*(.965+.05*id)-.05*v*vec3(1.,.95,.9)-.06*v2;a*=1.-j*.13;a*=mix(1.,.90,smoothstep(.5,.8,n));ro=.34+.22*n;}
 else if(uId==5){vec2 q=u*vec2(3.,8.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=abs(fract(q)-.5);float j=smoothstep(.475,.497,max(e.x*.38+.31,e.y));float id=hash12(mod(floor(q),vec2(3.,8.))+uSeed);h=.65+.15*f-j*.4;a=mix(vec3(.72,.60,.42),vec3(.62,.50,.36),id)*(.8+.35*n)*(1.-j*.35);ro=.9;}
 else if(uId==6){vec2 w=u+.05*vec2(pf(u+.3,5.,3),pf(u+.7,5.,3));float s=pf(w,3.,3),d=pn(w*18.,18.),e=pn(w*11.+.4,11.);float z=.5*smoothstep(.44,.48,s)+.5*smoothstep(.55,.59,s);h=.5+.05*z+.03*g;a=mix(vec3(.128,.120,.142),vec3(.186,.176,.184),z);a*=1.+.09*smoothstep(.66,.72,d)-.10*smoothstep(.70,.76,e);a+=.012*(g-.5);ro=.86-.06*z;}
 else if(uId==7){vec2 q=u*8.,c=floor(q),e=fract(q);vec3 k=hash32(mod(c,8.)+uSeed);vec2 m=min(e,1.-e);float j=1.-smoothstep(.018,.045,min(m.x,m.y));float s=pf(u+.04*vec2(n,f),3.,3);float z=smoothstep(.45,.49,s);h=.6+.05*k.x-j*.3;a=mix(vec3(.335,.310,.320),vec3(.455,.420,.385),.35+.45*z+.35*(k.x-.5));a=mix(a,vec3(.30,.275,.29),step(.90,k.z)*.7);a*=1.+.10*smoothstep(.10,.05,m.x)*step(e.x,.5)-.07*smoothstep(.10,.05,m.y)*step(.5,e.y);a*=1.-j*.38;ro=.88;}
 else if(uId==8){vec2 w=u+.05*vec2(pf(u+.2,6.,3),pf(u+.6,6.,3));vec3 v=pv(vec2(w.x,w.y+w.x)+.05*vec2(f,g),44.),v2=pv(w+.06*vec2(g,f)+.37,23.);float s=pf(w,4.,3);float z=.5*smoothstep(.42,.47,s)+.5*smoothstep(.55,.60,s);a=mix(mix(vec3(.058,.112,.050),vec3(.112,.186,.050),smoothstep(0.,.5,z)),vec3(.190,.255,.066),smoothstep(.5,1.,z));float t=smoothstep(.40,.30,v.x)*step(.62,v.z),t2=smoothstep(.36,.28,v2.x)*step(.70,v2.z);a=mix(a,a*1.25+vec3(.010,.012,0.),t*.6);a=mix(a,a*.74,t2*.5);a=mix(a,vec3(.36,.31,.13),smoothstep(.62,.66,pf(u+.4,5.,3))*.45);h=.45+.2*t-.15*t2;ro=.96;}
 else if(uId==9){vec2 w=u+.06*vec2(pf(u+.2,5.,3),pf(u+.6,5.,3));float s=pf(w,3.,3);float z=.5*smoothstep(.43,.47,s)+.5*smoothstep(.55,.59,s);a=mix(vec3(.268,.208,.178),vec3(.420,.330,.232),z);vec3 v=pv(u,17.);float p=smoothstep(.20,.15,v.x)*step(.80,v.z);a=mix(a,vec3(.50,.45,.40),p*.7);a*=1.-.10*smoothstep(.68,.74,pn(w*13.,13.))+.07*smoothstep(.68,.74,pn(w*16.+.5,16.));h=.5+.08*z+.12*p;ro=.96;}
 else if(uId==10){float r=smoothstep(.60,.76,pf(u,6.,6));float r2=smoothstep(.55,.62,pf(u+.4,14.,4))*r;vec2 e=abs(fract(u*4.)-.5);h=.55+.05*f-r2*.12;a=mix(vec3(.86),mix(vec3(.42,.22,.12),vec3(.24,.13,.09),f),r*.75);a*=.86+.22*n;ro=mix(.46,.92,r);me=.0;}
 else if(uId==11){float w=sin(u.x*6.28318*20.);h=.5+.42*w;float r=smoothstep(.42,.70,pf(u*vec2(1.,1.),5.,6));float j=smoothstep(.985,.995,fract(u.y*2.));a=mix(vec3(.60,.60,.585),mix(vec3(.44,.23,.13),vec3(.27,.15,.10),f),r*.85);a*=(.82+.25*n)*(1.-j*.5);ro=mix(.42,.9,r);me=(1.-r)*.55;}
 else if(uId>=12&&uId<=15){float pt=smoothstep(.50,.515,pn(u*4.+.7,4.));vec2 q=u*3.;vec2 e=abs(fract(q)-.5);float j=smoothstep(.492,.499,max(e.x,e.y));float st=smoothstep(.40,.72,pf(u+.15,3.,6)),al=smoothstep(.46,.70,pf(u+.55,5.,6)),pu=smoothstep(.66,.74,pf(u+.8,2.,4));vec3 cr=pv(u+.03*vec2(n,f),5.);float ck=smoothstep(.02,.0,cr.y-cr.x)*step(.55,n);
  vec3 b=uId==12?vec3(.46,.44,.405):uId==13?vec3(.47,.235,.165):uId==14?vec3(.235,.23,.21):vec3(.70,.69,.65);b*=.80+.36*n;b=mix(b,b*1.16+.02,pt*.45);b=mix(b,vec3(.115,.115,.095),al*(uId==14?.75:.52));b=mix(b,b*.72,st*.5);b*=1.-j*.22-ck*.35;b=mix(b,b*.62,pu*.6);a=b;h=.55+.1*f+.06*pt-j*.2-ck*.2;ro=mix(.94,.42,pu*.55);}
 else if(uId==16){vec2 q=u*vec2(12.,8.);float r=floor(q.y);float w=sin(fract(q.x)*3.14159);float st=1.-fract(q.y);h=.25+.45*w*(.7+.3*st)+.2*st;vec3 k=hash32(vec2(mod(floor(q.x),12.),r)+uSeed);a=mix(vec3(.50,.22,.13),vec3(.33,.15,.10),k.x)*(.7+.45*n);a=mix(a,vec3(.12,.12,.09),smoothstep(.55,.75,pf(u+.3,5.,5))*.7);a*=.55+.45*smoothstep(0.,.15,fract(q.y));ro=.9;}
 else if(uId==17){float s=floor(u.x*8.);float gr=pf(vec2(u.x*1.,u.y*.12)+hash11(s+uSeed),64.,3);float j=smoothstep(.46,.5,abs(fract(u.x*8.)-.5));h=.6+.15*gr-j*.5;a=mix(vec3(.36,.22,.12),vec3(.22,.13,.075),gr)*(.8+.4*hash11(s*3.+uSeed))*(1.-j*.6);ro=.72;}
 else if(uId==18){h=.5;a=vec3(.06,.08,.09);ro=.06+.05*n;me=.0;}
 else if(uId==19){vec3 v=pv(u,64.);float t=floor(v.z*3.99)/3.;h=1.-v.x*1.1;a=mix(vec3(.200,.182,.210),vec3(.430,.400,.375),t)*mix(.50,1.,smoothstep(.62,.42,v.x));a=mix(a,vec3(.27,.17,.12),.45*smoothstep(.52,.58,n));ro=.95;}
 else if(uId==20){float s=pf(u+.05*vec2(n,f),3.,3);float z=.5*smoothstep(.43,.47,s)+.5*smoothstep(.55,.59,s);h=.45+.15*z;a=mix(vec3(.185,.150,.128),vec3(.318,.262,.192),z);ro=mix(.32,.8,smoothstep(.2,.6,z));}
 else if(uId==21){vec2 q=u*vec2(4.,8.);q.x+=mod(floor(q.y),2.)*.5;vec2 c=mod(floor(q),vec2(4.,8.)),e=fract(q),m=min(e,1.-e)*vec2(2.,1.);vec3 k=hash32(c+uSeed);float j=1.-smoothstep(.03,.09,min(m.x,m.y)+.03*(f-.5));float z=smoothstep(.46,.51,pf(u+.04*vec2(n,f),4.,3));h=.65+.06*k.x-j*.4;a=mix(vec3(.300,.272,.272),vec3(.470,.420,.365),.55*k.x+.45*z);a*=1.+.10*smoothstep(.20,.12,m.y)*step(e.y,.5);a=mix(a,vec3(.105,.140,.070),smoothstep(.60,.65,pf(u+.6,4.,3))*.5);a*=1.-j*.5;ro=.86;}
 else if(uId==22){vec2 q=u*6.;vec2 e=fract(q)-.5;float r=length(e);float an=atan(e.y,e.x);float fl=.26+.09*cos(an*8.);float m=smoothstep(.02,0.,r-fl)-smoothstep(.02,0.,r-.09);float fr=smoothstep(.43,.46,max(abs(e.x),abs(e.y)));h=.4+.3*m+.35*fr+.1*f;a=mix(vec3(.55,.27,.16),vec3(.67,.36,.22),n)*(.6+.6*h);ro=.92;}
 else if(uId==23){vec2 q=u*96.;float w=.5+.5*sin(q.x*6.283)*sin(q.y*6.283);h=.5+.2*w+.3*n;a=vec3(.9)*(.75+.35*n)*(.9+.1*w);ro=.88;}
 else if(uId==24){float r=pf(vec2(u.x,u.y*.25)+.04*n,14.,5);h=smoothstep(.25,.75,r);a=mix(vec3(.13,.10,.075),vec3(.33,.27,.205),h)*(.75+.4*f);ro=.96;}
 else if(uId==25){h=.5+.06*g;a=vec3(.055+.02*n);ro=.72;}
 else if(uId==26){float s=abs(fract(u.y*8.)-.5)*2.;h=smoothstep(.25,.7,s);a=vec3(.10+.35*h);ro=.4;me=.9;}
 else if(uId==27){vec2 q=u*8.;vec2 c=floor(q),e=fract(q);float k=mod(c.x+c.y,2.);float t=k>.5?e.x:e.y;float s=k>.5?e.y:e.x;h=.5+.45*sin(t*3.14159)*.6+.05*sin(s*60.);a=vec3(.045,.048,.055)*(.8+.6*k);ro=.36+.1*k;me=.15;}
 else if(uId==28){float r=pf(vec2(u.x*.06,u.y),160.,3);h=.5+.1*r;a=vec3(.80)*(.86+.2*r);ro=.24+.16*r;me=1.;}
 else if(uId==29){vec2 q=u*vec2(8.,8.);vec2 s=vec2(1.,1.732);vec2 b=mod(vec2(u.x*8.,u.y*8.*.866*1.1547*1.),s)-s*.5;vec2 c=mod(vec2(u.x*8.,u.y*8.)-s*.5,s)-s*.5;vec2 w=dot(b,b)<dot(c,c)?b:c;w=abs(w);float d=max(dot(w,vec2(.5,.866)),w.x);float e=smoothstep(.5,.40,d);h=.2+.7*e;a=vec3(.050,.055,.066)*(.6+.8*e);ro=.52;me=.2;}
 else if(uId==30){vec3 v=pv(u,26.);float t=floor(v.z*3.99)/3.;h=.4+.4*(1.-v.x);a=mix(vec3(.175,.118,.088),vec3(.420,.290,.120),t)*mix(.62,1.,smoothstep(.60,.40,v.x));a=mix(a,vec3(.125,.165,.058),smoothstep(.55,.60,n)*.65);ro=.96;}
 else{float s=pf(u+.05*vec2(n,f),4.,3);float z=.5*smoothstep(.44,.48,s)+.5*smoothstep(.54,.58,s);h=.5+.1*z;a=mix(vec3(.455,.375,.300),vec3(.660,.575,.430),z);ro=.95;}
 o0=vec4(sqrt(sat(a)),h);o1=vec4(h,ro,me,1.);}`;

export const MAT2_FS = `in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2D tA,tB;uniform float uK;
void main(){vec2 t=1./vec2(textureSize(tA,0));vec4 a=texture(tA,vUv),b=texture(tB,vUv);float l=texture(tB,vUv-vec2(t.x,0)).r,r=texture(tB,vUv+vec2(t.x,0)).r,d=texture(tB,vUv-vec2(0,t.y)).r,u=texture(tB,vUv+vec2(0,t.y)).r;vec2 n=vec2(l-r,d-u)*uK;n/=sqrt(1.+dot(n,n));
  float s=0.;for(int i=0;i<12;i++){float g=float(i)*2.4,q=(float(i)+1.)*1.3;s+=max(0.,texture(tB,vUv+vec2(cos(g),sin(g))*q*t).r-b.r);}float ao=clamp(1.-s*.32,.25,1.);o0=vec4(a.rgb,ao);o1=vec4(n*.5+.5,b.g,b.b);}`;

// ------------------------------------------------------------------ facade bays: one bay x one floor, p in metres (x -1.6..1.6, y 0..3.2)
// Styles: 0 old north, 1 colonial, 2 mid-century, 3 modern flats, 4 tower flats, 5 glass office, 6 ribbon office, 7 shed, 8 hut, 9 red brick institution
// Roles: 0 shop shuttered, 1 shop open, 2 ground wall/door, 3 window, 4 window alt, 5 window open/lit, 6 balcony, 7 balcony alt, 8 blank/pipes, 9 window with AC
export const FAC_STYLES = 10, FAC_ROLES = 10;
export const FACADE_FS = `uniform float uSeed;uniform int uId;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
` + PER + `
struct S{float h;vec3 a;float pt,tr,gl,ro,me,lt;};
float AA=.007;
float sd(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}
float bx(vec2 p,vec2 c,vec2 h){return 1.-smoothstep(-AA,AA,sd(p,c,h));}
void put(inout S s,float m,float h,vec3 a,float pt,float tr,float gl,float ro,float me,float lt){s.h=mix(s.h,h,m);s.a=mix(s.a,a,m);s.pt=mix(s.pt,pt,m);s.tr=mix(s.tr,tr,m);s.gl=mix(s.gl,gl,m);s.ro=mix(s.ro,ro,m);s.me=mix(s.me,me,m);s.lt=mix(s.lt,lt,m);}
void mould(inout S s,vec2 p,vec2 c,vec2 h,float z,float b){float d=-sd(p,c,h);float m=smoothstep(-AA,AA,d);put(s,m,s.h+z*sat(d/b+.25),vec3(1.),1.,0.,0.,.9,0.,0.);}
void white(inout S s,vec2 p,vec2 c,vec2 h,float z,float b){float d=-sd(p,c,h);float m=smoothstep(-AA,AA,d);put(s,m,z*sat(d/b+.25),vec3(.86,.84,.79),0.,0.,0.,.85,0.,0.);}
void hole(inout S s,vec2 p,vec2 c,vec2 h,float z){float m=bx(p,c,h);put(s,m,z,vec3(.10,.09,.085),0.,0.,0.,.9,0.,.0);}
// louvred shutter leaf
void louv(inout S s,vec2 p,vec2 c,vec2 h,float z,float wear){float m=bx(p,c,h);if(m<=0.)return;vec2 q=p-c;float fr=max(smoothstep(h.x-.055,h.x-.045,abs(q.x)),max(smoothstep(h.y-.065,h.y-.055,abs(q.y)),smoothstep(.05,.04,abs(q.y+h.y*.05))));float t=fract(q.y/.052);float sl=t;float n=pf(p*.13+.5,16.,3);vec3 col=vec3(.86)*(.70+.35*n);float ch=smoothstep(.62,.72,pf(p*.2+.2,12.,4))*wear;col=mix(col,vec3(1.05,.95,.8),ch*.35);put(s,m,z+mix(-.02+.028*sl,.022,fr),col*mix(.55+.55*sl,1.,fr),0.,1.-ch*.6,0.,.7,0.,0.);}
void pane(inout S s,vec2 p,vec2 c,vec2 h,float z,vec2 n,float fw,vec3 fc,float tr,float lit){float m=bx(p,c,h);if(m<=0.)return;vec2 q=(p-c+h)/(2.*h);vec2 e=abs(fract(q*n)-.5)/n*2.*h;vec2 cell=h/n;float f=max(smoothstep(cell.x-fw-.004,cell.x-fw+.004,e.x),smoothstep(cell.y-fw-.004,cell.y-fw+.004,e.y));vec2 o=abs(p-c)-h;f=max(f,smoothstep(-fw*1.6-.004,-fw*1.6+.004,max(o.x,o.y)));float cu=smoothstep(.35,.65,fract(p.x*7.+pn(p*3.,9.)*1.5));vec3 g=mix(vec3(.050,.058,.062),vec3(.085,.085,.080),cu*.35);put(s,m,z,g,0.,0.,1.,.07,0.,lit);put(s,m*f,z+.035,fc,0.,tr,0.,.55,0.,0.);}
void grill(inout S s,vec2 p,vec2 c,vec2 h,float z,int k,vec3 col){float m=bx(p,c,h);if(m<=0.)return;vec2 q=p-c;float l=0.;float w=.0085;if(k==0){l=max(smoothstep(w+.004,w-.002,abs(fract(q.x/.115)-.5)*.115),smoothstep(w+.004,w-.002,abs(fract(q.y/.32)-.5)*.32));}else if(k==1){vec2 e=fract(q/.23)-.5;float d=abs(length(e)-.38)*.23;l=smoothstep(w+.005,w-.002,d);l=max(l,smoothstep(w+.004,w-.002,abs(e.x)*.23));}else{vec2 e=fract(vec2(q.x+q.y,q.x-q.y)/.2)-.5;l=smoothstep(w+.004,w-.002,min(abs(e.x),abs(e.y))*.14);l=max(l,smoothstep(w+.004,w-.002,abs(fract(q.y/.45)-.5)*.45));}put(s,m*l,z,col,0.,0.,0.,.5,.2,0.);}
void acu(inout S s,vec2 p,vec2 c){float m=bx(p,c,vec2(.40,.27));if(m<=0.)return;vec2 q=p-c;float d=length(q-vec2(-.1,0.));float fan=smoothstep(.225,.215,d);float ring=fan*step(.5,fract(d/.028));float n=pf(p*.2,9.,3);put(s,m,.30,vec3(.72,.71,.66)*(.8+.3*n),0.,0.,0.,.5,0.,0.);put(s,fan,.26,vec3(.13),0.,0.,0.,.6,0.,0.);put(s,ring,.295,vec3(.55),0.,0.,0.,.5,0.,0.);float g=bx(p,c+vec2(.27,0.),vec2(.07,.2))*step(.5,fract(q.y/.04));put(s,g,.28,vec3(.3),0.,0.,0.,.6,0.,0.);}
void pipe(inout S s,vec2 p,float x,float r,vec3 col){float d=abs(p.x-x);float m=smoothstep(r+AA,r-AA,d);float z=sqrt(max(0.,1.-d*d/(r*r)));float j=smoothstep(.03,.02,abs(fract(p.y/1.6)-.5)*1.6);put(s,m,.05+r*z+.012*j,col*(.8+.3*pf(p*.3,7.,3)),0.,0.,0.,.65,0.,0.);}
void chajja(inout S s,vec2 p,float x,float y,float w){float m=bx(p,vec2(x,y),vec2(w,.045));put(s,m,.42,vec3(.90),1.,0.,0.,.9,0.,0.);}
void rail(inout S s,vec2 p,float y0,float y1,float z,int k,vec3 col,float tr){float m=bx(p,vec2(0,(y0+y1)*.5),vec2(1.7,(y1-y0)*.5));if(m<=0.)return;float l=0.;float t=smoothstep(.028,.02,abs(p.y-y1+.03));t=max(t,smoothstep(.02,.012,abs(p.y-y0-.06)));if(k==0)l=smoothstep(.014,.008,abs(fract(p.x/.12)-.5)*.12);else if(k==1){vec2 e=vec2(fract(p.x/.32)-.5,(p.y-(y0+y1)*.5)/.32);float d=abs(length(e)-.36)*.32;l=smoothstep(.016,.008,d);l=max(l,smoothstep(.013,.007,abs(e.x)*.32));l=max(l,smoothstep(.013,.006,abs(abs(e.x)-.5)*.32));float sp=abs(length(e-vec2(.0,.0))-.16)*.32;l=max(l,smoothstep(.013,.006,sp));}else l=max(smoothstep(.012,.006,abs(fract(p.y/.13)-.5)*.13),smoothstep(.02,.012,abs(fract(p.x/.8)-.5)*.8));l=max(l,t);put(s,m*l,z,col,0.,tr,0.,.55,.25,0.);}
void balcony(inout S s,vec2 p,float dep){hole(s,p,vec2(0,1.6),vec2(1.42,1.42),-dep);float n=pf(p*.2,8.,3);put(s,bx(p,vec2(0,1.6),vec2(1.42,1.42)),-dep,vec3(.62)*(.75+.2*n),1.,0.,0.,.9,0.,.0);}
void shutterR(inout S s,vec2 p,vec2 c,vec2 h,vec3 col){float m=bx(p,c,h);float t=fract(p.y/.085);float n=pf(p*.2+.4,10.,4);float ru=smoothstep(.58,.78,n);put(s,m,-.14+.02*sin(t*6.283),mix(col*(.72+.35*n),vec3(.33,.19,.12),ru*.65)*(.75+.3*t),0.,.0,0.,.55,.2,0.);float b=bx(p,vec2(c.x,c.y-h.y+.07),vec2(h.x,.05));put(s,b,-.10,vec3(.25),0.,0.,0.,.5,.4,0.);}
void goods(inout S s,vec2 p,vec2 c,vec2 h,float k){float m=bx(p,c,h);if(m<=0.)return;put(s,m,-.9,vec3(.16,.13,.10),0.,0.,0.,.9,0.,.55);vec2 q=(p-c+h);float sh=floor(q.y/.36);float f=fract(q.y/.36);vec2 g=vec2(floor(q.x/.13+hash11(sh+k)*3.),sh);vec3 r=hash32(g+k*7.);float it=step(f,.35+.5*r.x)*step(.06,fract(q.x/.13+hash11(sh+k)*3.))*step(.15,r.y);vec3 col=.12+.75*hash32(g*1.7+k*3.+5.);put(s,m*it,-.55,col*(.6+.5*r.z),0.,0.,0.,.6,0.,.75);put(s,m*step(.93,f),-.5,vec3(.42,.36,.28),0.,0.,0.,.7,0.,.5);float ct=bx(p,vec2(c.x,c.y-h.y+.42),vec2(h.x*.92,.42));put(s,ct,-.08,vec3(.40,.27,.17)*(.7+.4*pf(p*.3,6.,3)),0.,0.,0.,.6,0.,.25);}
void board(inout S s,vec2 p,float y,float hh,float k){float m=bx(p,vec2(0,y),vec2(1.52,hh));if(m<=0.)return;vec3 pal=k<.2?vec3(.62,.07,.06):k<.4?vec3(.05,.17,.45):k<.6?vec3(.86,.62,.06):k<.8?vec3(.05,.33,.16):vec3(.85,.84,.80);vec3 ink=k<.4||k>=.6&&k<.8?vec3(.95,.92,.8):vec3(.45,.05,.04);put(s,m,.10,pal,0.,0.,0.,.42,0.,.35);float x=p.x*5.5+k*31.;float c=floor(x);float w=step(.12,fract(x))*step(abs(p.y-y),hh*.42)*step(.14,hash11(c))*step(abs(p.x),1.25);vec2 e=vec2(fract(x),(p.y-y)/hh);float gl=step(.35,hash12(vec2(floor(e.x*4.),floor(e.y*4.))+c*3.));float tp=step(abs(e.y-.30),.07);put(s,m*w*max(gl*step(e.y,.3),tp),.105,ink,0.,0.,0.,.4,0.,.5);}
void door(inout S s,vec2 p,float x,float w,float h,float tr){float m=bx(p,vec2(x,h*.5),vec2(w,h*.5));vec2 q=vec2(p.x-x,p.y);float pn1=0.;for(int i=0;i<3;i++){float y=.38+float(i)*.72;float d=-sd(vec2(abs(q.x)-w*.5,q.y),vec2(0,y),vec2(w*.32,.27));pn1=max(pn1,smoothstep(0.,.03,d));}float n=pf(p*vec2(.6,.06),32.,3);put(s,m,-.12-.02*pn1,mix(vec3(.80),vec3(.6),pn1)*(.7+.4*n),0.,tr,0.,.6,0.,0.);put(s,m*smoothstep(.012,.006,abs(q.x)),-.16,vec3(.05),0.,0.,0.,.9,0.,0.);}
void main(){vec2 p=vec2(vUv.x*3.2-1.6,vUv.y*3.2);int st=uId/10,ro=uId-st*10;float k=hash11(float(uId)+.5+uSeed),k2=hash11(float(uId)*1.7+9.);S s=S(0.,vec3(1),1.,0.,0.,.92,0.,0.);
  float n=pf(vUv,5.,6),f=pf(vUv,40.,4);s.h+=.006*f+.004*n;s.a=vec3(.93+.10*(n-.5));
  if(st==0||st==1||st==9){ // lime plaster / masonry
    if(st==9){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.07,min(e.x,1.-e.x))*smoothstep(0.,.18,min(e.y,1.-e.y));vec3 r=hash32(mod(floor(q),vec2(13.,42.)));s.a=mix(vec3(.62,.58,.52),mix(vec3(.50,.17,.105),vec3(.62,.26,.17),r.x)*(.75+.4*f),m);s.h=mix(-.008,.004*r.y,m);s.pt=0.;}
    else{float pl=smoothstep(.735,.765,pf(vUv+.21,4.,6)+.03*k)*(st==0&&(ro==4||ro==8)?1.:0.);if(pl>0.){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.09,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,pl,-.022+.01*m,mix(vec3(.42,.36,.30),vec3(.46,.20,.13)*(.7+.5*f),m),0.,0.,0.,.95,0.,0.);}}
    if(st==1&&ro<=2){float r=smoothstep(.02,.0,abs(fract(p.y/.46)-.5)*.46-.0);s.h-=.03*smoothstep(.022,.012,abs(fract(p.y/.46)-.5)*.46);}
    mould(s,p,vec2(0,3.10),vec2(1.7,.07),.09,.05);mould(s,p,vec2(0,2.99),vec2(1.7,.03),.045,.02);
    if(st==1){for(int i=0;i<2;i++){float x=i==0?-1.42:1.42;mould(s,p,vec2(x,1.55),vec2(.13,1.42),.07,.03);mould(s,p,vec2(x,2.86),vec2(.17,.07),.10,.03);mould(s,p,vec2(x,.09),vec2(.17,.09),.10,.03);}}
    float w=st==0?.52:.58,y0=ro<=2?.7:.42,y1=2.52;vec2 c=vec2(0,(y0+y1)*.5),h=vec2(w,(y1-y0)*.5);
    if(ro>=3&&ro!=8&&ro!=6&&ro!=7){
      if(st==1||st==9){float arc=length(vec2(p.x,(p.y-y1)*1.05))-w;float m=smoothstep(AA,-AA,arc)*step(y1,p.y);float md=smoothstep(.13+AA,.13-AA,arc)*step(y1-.02,p.y);if(st==9)put(s,md,.05,vec3(.80,.76,.68),0.,0.,0.,.85,0.,0.);else put(s,md,.055,vec3(1.),1.,0.,0.,.9,0.,0.);float a=atan(p.y-y1,p.x);float spk=smoothstep(.022,.012,abs(fract(a/PI*5.)-.5)*w*.6);put(s,m,-.16,vec3(.05,.06,.065),0.,0.,1.,.08,0.,.6);put(s,m*max(spk,smoothstep(.045,.03,abs(arc+.03))),-.12,vec3(.85),0.,1.,0.,.6,0.,0.);}
      else{mould(s,p,vec2(0,y1+.13),vec2(w+.17,.045),.16,.04);mould(s,p,vec2(0,y1+.06),vec2(w+.11,.03),.08,.03);}
      if(st==9){white(s,p,vec2(0,c.y),h+vec2(.11,.0),.04,.03);white(s,p,vec2(0,y0-.05),vec2(w+.16,.06),.10,.04);}else{mould(s,p,c,h+vec2(.10,.06),.045,.03);mould(s,p,vec2(0,y0-.05),vec2(w+.16,.05),.12,.04);}
      hole(s,p,c,h,-.20);
      if(ro==3){louv(s,p,c+vec2(-w*.5,0),vec2(w*.485,h.y-.01),-.10,k);louv(s,p,c+vec2(w*.5,0),vec2(w*.485,h.y-.01),-.10,k);}
      else if(ro==4){pane(s,p,c,h-.02,-.17,vec2(2,4),.022,vec3(.86),1.,.8);grill(s,p,c,h-.03,-.10,0,vec3(.16));}
      else if(ro==5){pane(s,p,c,h-.02,-.19,vec2(2,3),.02,vec3(.86),1.,1.);louv(s,p,vec2(-w-.27,c.y),vec2(.25,h.y-.01),.05,k);louv(s,p,vec2(w+.27,c.y),vec2(.25,h.y-.01),.05,k2);}
      else{louv(s,p,vec2(-w*.5,c.y+h.y*.5),vec2(w*.485,h.y*.485),-.10,k);louv(s,p,vec2(w*.5,c.y+h.y*.5),vec2(w*.485,h.y*.485),-.10,k);pane(s,p,vec2(0,c.y-h.y*.5),vec2(w-.02,h.y*.48),-.17,vec2(2,2),.02,vec3(.86),1.,.9);acu(s,p,vec2(.98,.55));pipe(s,p,1.18,.022,vec3(.75));}}
    if(ro==6||ro==7){balcony(s,p,.95);if(ro==6){louv(s,p,vec2(-.36,1.32),vec2(.26,1.16),-.84,k);louv(s,p,vec2(.17,1.32),vec2(.26,1.16),-.84,k);rail(s,p,.12,1.08,.04,1,vec3(.10,.11,.10),st==0?.55:.0);}else{pane(s,p,vec2(0,1.35),vec2(.62,1.2),-.86,vec2(2,3),.03,vec3(.8),1.,1.);rail(s,p,.12,1.08,.04,0,vec3(.12),.6);}
      if(st==1||k>.5){for(int i=0;i<2;i++){float x=i==0?-1.34:1.34;float d=abs(p.x-x);float m=smoothstep(.12+AA,.12-AA,d)*step(.1,p.y)*step(p.y,2.98);put(s,m,.02+.12*sqrt(max(0.,1.-d*d/.0144)),vec3(1.),1.,0.,0.,.88,0.,0.);}}mould(s,p,vec2(0,.05),vec2(1.7,.075),.16,.04);}
    if(ro==8){pipe(s,p,.45,.055,vec3(.42,.38,.33));pipe(s,p,.62,.035,vec3(.35,.31,.28));if(k>.4){hole(s,p,vec2(-.6,2.3),vec2(.22,.18),-.15);louv(s,p,vec2(-.6,2.3),vec2(.2,.16),-.08,k);}}
  }
  if(st==2||st==3||st==4){
    float md=float(st==3);float w=st==2?.66:st==3?.80:.92,y0=ro<=2?1.0:st==4?.55:.92,y1=2.30;vec2 c=vec2(0,(y0+y1)*.5),h=vec2(w,(y1-y0)*.5);vec3 fr=st==2?vec3(.85):vec3(.55,.54,.52);
    if(st==4){s.h-=.012*smoothstep(.012,.004,abs(p.x+1.45));s.pt=1.;float bd=step(2.62,p.y);s.a*=mix(1.,.86,bd);}
    if(st==3){float gr=smoothstep(.015,.005,abs(p.y-2.9));s.h-=.015*gr;}
    put(s,bx(p,vec2(0,3.13),vec2(1.7,.05)),.012,vec3(.88),st==3?0.:1.,st==3?.8:0.,0.,.9,0.,0.);
    if(ro>=3&&ro!=6&&ro!=7&&ro!=8){chajja(s,p,0.,y1+.13,w+.2);mould(s,p,vec2(0,y0-.03),vec2(w+.07,.035),.06,.03);hole(s,p,c,h,-.13);
      if(st==2){pane(s,p,c,h-.01,-.12,vec2(ro==4?3:4,2),.026,fr,1.,.95);if(ro!=5)grill(s,p,c,h-.02,-.05,ro==3?1:2,vec3(.80,.79,.74));}
      else if(st==3){pane(s,p,c,h-.01,-.11,vec2(ro==4?3:2,1),.030,fr,.0,.95);grill(s,p,c,h+.01,ro==5?.12:-.03,ro==3?0:2,vec3(.72,.71,.68));if(ro==5)put(s,bx(p,vec2(0,y0+.02),vec2(w+.02,.03)),.14,vec3(.6),0.,0.,0.,.5,.3,0.);}
      else pane(s,p,c,h-.01,-.10,vec2(ro==4?3:2,1),.028,vec3(.30,.31,.33),0.,.95);
      if(ro==9){acu(s,p,vec2(st==4?.95:.85,.42));pipe(s,p,1.28,.02,vec3(.8));}
      if(ro==5&&st==2){acu(s,p,vec2(-.8,.45));}
      if(k2>.6&&st!=4&&ro==4){vec2 q=p-vec2(0,y0-.35);float cl=step(abs(q.y),.28)*step(abs(p.x),w)*step(.25,hash11(floor(p.x/.27)+k*9.));vec3 r=hash32(vec2(floor(p.x/.27),k*50.));put(s,cl*step(.06,fract(p.x/.27)),.16,.18+.72*r,0.,0.,0.,.9,0.,0.);}}
    if(ro==6||ro==7){balcony(s,p,1.0);pane(s,p,vec2(ro==6?-.35:.3,1.28),vec2(.72,1.16),-.95,vec2(2,1),.04,fr,st==2?1.:0.,1.);if(st==2){if(ro==6)rail(s,p,.12,1.02,.03,0,vec3(.80),.9);else{put(s,bx(p,vec2(0,.52),vec2(1.7,.46)),.05,vec3(1.),1.,0.,0.,.9,0.,0.);for(int i=0;i<3;i++)hole(s,p,vec2(0,.36+float(i)*.18),vec2(1.3,.03),-.05);}}
      else if(st==3){rail(s,p,.12,1.02,.03,ro==6?0:2,vec3(.30,.30,.32),0.);if(ro==7)grill(s,p,vec2(0,2.02),vec2(1.42,1.0),.02,0,vec3(.6));}
      else{put(s,bx(p,vec2(0,.56),vec2(1.6,.46)),.03,vec3(.20,.27,.28),0.,0.,.55,.08,0.,.0);rail(s,p,.12,1.06,.05,2,vec3(.62),0.);}
      put(s,bx(p,vec2(0,.05),vec2(1.7,.075)),.10,vec3(.95),1.,0.,0.,.9,0.,0.);
      if(k>.45&&st!=4){float cl=step(abs(p.y-1.35),.34)*step(abs(p.x),1.2)*step(.3,hash11(floor(p.x/.31)+k*11.));vec3 r=hash32(vec2(floor(p.x/.31),k*70.));put(s,cl*step(.08,fract(p.x/.31)),-.25,.15+.75*r,0.,0.,0.,.9,0.,0.);}}
    if(ro==8){pipe(s,p,-.3,.05,vec3(.62,.60,.56));pipe(s,p,-.12,.035,vec3(.5,.48,.46));hole(s,p,vec2(.7,2.35),vec2(.3,.2),-.12);pane(s,p,vec2(.7,2.35),vec2(.28,.18),-.10,vec2(1,3),.015,fr,0.,.5);}
  }
  if(st==5){float sp=step(p.y,.62);float mu=max(smoothstep(.035,.025,abs(abs(p.x)-.8)),smoothstep(.04,.03,1.6-abs(p.x)));float tr=max(smoothstep(.035,.025,abs(p.y-.62)),smoothstep(.05,.04,min(p.y,3.2-p.y)));
    vec3 g=vec3(.045,.062,.070);put(s,1.,0.,g,0.,.55,1.,.045,0.,1.);put(s,sp,.0,vec3(.085,.10,.11),0.,.55,.8,.12,0.,0.);put(s,max(mu,tr),.055,vec3(.52,.54,.56),0.,0.,0.,.32,.8,0.);
    if(ro<=1){put(s,1.,-.1,vec3(.05,.055,.06),0.,0.,1.,.05,0.,1.);put(s,max(smoothstep(.04,.03,abs(p.x)),smoothstep(.05,.04,abs(p.y-2.55))),.02,vec3(.55),0.,0.,0.,.3,.9,0.);put(s,step(2.6,p.y),.12,vec3(.42,.44,.46),0.,0.,0.,.35,.6,.0);}
    if(ro==8){put(s,1.,.0,vec3(.55,.56,.56),0.,0.,0.,.45,.4,0.);s.h-=.012*max(smoothstep(.015,.006,abs(p.x)),smoothstep(.015,.006,abs(p.y-1.6)));}
    if(ro==6||ro==7){float fz=smoothstep(.06,.05,abs(fract(p.x/.8)-.5)*.8);put(s,fz,.32,vec3(.78,.77,.74),0.,0.,0.,.6,0.,0.);}}
  if(st==6){put(s,1.,.0,vec3(.93)*(.86+.2*n),1.,0.,0.,.88,0.,0.);if(ro!=8){float y0=ro<=2?.4:.95;vec2 c=vec2(0,(y0+2.45)*.5),h=vec2(1.7,(2.45-y0)*.5);hole(s,p,c,h,-.32);pane(s,p,c,h,-.30,vec2(3,1),.03,vec3(.42),0.,1.);if(ro==4||ro==6||ro==3){float d=abs(abs(p.x)-1.6);put(s,smoothstep(.14+AA,.14-AA,d),.18,vec3(.95),1.,0.,0.,.88,0.,0.);}if(ro==5||ro==7){float l=step(.55,fract(p.y/.24))*bx(p,vec2(0,2.1),vec2(1.7,.36));put(s,l,.05,vec3(.8),1.,0.,0.,.85,0.,0.);}if(ro==9){acu(s,p,vec2(-.7,.5));acu(s,p,vec2(.6,.5));}}else{s.h-=.02*max(smoothstep(.02,.01,abs(p.y-1.6)),smoothstep(.02,.01,abs(p.x)));pipe(s,p,1.0,.06,vec3(.45));}}
  if(st==7){float w=sin(p.x*6.28318/.16);if(p.y>1.1){float r=smoothstep(.40,.72,pf(vUv,5.,6));put(s,1.,.018*w,mix(vec3(.62,.62,.60),vec3(.40,.21,.12),r*.8)*(.85+.25*n),.35,0.,0.,mix(.45,.9,r),(1.-r)*.4,0.);}else{vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.08,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,1.,.01*m,mix(vec3(.5,.47,.42),vec3(.46,.21,.14)*(.7+.5*f),m),0.,0.,0.,.94,0.,0.);}
    if(ro>=3&&ro<=5){vec2 c=vec2(0,2.45);hole(s,p,c,vec2(1.2,.42),-.06);pane(s,p,c,vec2(1.18,.40),-.05,vec2(6,2),.02,vec3(.35),0.,.6);}if(ro<=1){shutterR(s,p,vec2(0,1.35),vec2(1.35,1.35),vec3(.30,.38,.42));}if(ro==2)door(s,p,.3,.45,2.1,1.);}
  if(st==8){float br=step(.5,k);if(br>.5){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.08,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,smoothstep(.35,.5,n),.01*m,mix(vec3(.5,.46,.40),vec3(.47,.22,.15)*(.7+.5*f),m),0.,0.,0.,.95,0.,0.);}
    if(ro>=3&&ro!=8){vec2 c=vec2(.1,1.55);put(s,bx(p,c,vec2(.46,.42)),.03,vec3(.6),0.,1.,0.,.8,0.,0.);hole(s,p,c,vec2(.38,.34),-.08);grill(s,p,c,vec2(.38,.34),-.03,0,vec3(.2));if(ro==4)louv(s,p,c,vec2(.37,.33),-.02,k);}if(ro==6||ro==7||ro==9)door(s,p,-.75,.38,1.95,1.);if(ro==5){put(s,bx(p,vec2(-.6,1.),vec2(.7,1.)),.02,mix(vec3(.13,.28,.52),vec3(.10,.2,.4),f),0.,0.,0.,.5,0.,0.);}}
  if(ro<=2&&st!=5&&st!=7){ // street level
    if(st==8){door(s,p,.2,.42,2.0,1.);if(ro<2)goods(s,p,vec2(-.85,1.35),vec2(.5,.7),k);}
    else if(ro==0){hole(s,p,vec2(0,1.28),vec2(1.36,1.28),-.18);vec3 cs=k<.33?vec3(.32,.42,.50):k<.66?vec3(.50,.50,.47):vec3(.24,.36,.27);shutterR(s,p,vec2(0,1.28),vec2(1.36,1.28),cs);board(s,p,2.80,.22,k2);}
    else if(ro==1){hole(s,p,vec2(0,1.28),vec2(1.36,1.28),-.6);goods(s,p,vec2(0,1.28),vec2(1.36,1.28),k);board(s,p,2.80,.24,fract(k2+.35));}
    else{if(st==1||st==9){mould(s,p,vec2(0,2.62),vec2(.8,.06),.12,.04);}door(s,p,st==3?-.8:0.,.52,2.2,1.);if(st!=1&&st!=9){vec2 c=vec2(st==3?.7:1.05,1.7);if(st==3||k>.5){hole(s,p,c,vec2(.42,.5),-.12);pane(s,p,c,vec2(.40,.48),-.11,vec2(2,1),.02,vec3(.6),0.,.7);grill(s,p,c,vec2(.42,.5),-.04,0,vec3(.6));}}put(s,bx(p,vec2(0,.12),vec2(1.7,.12)),s.h+.03,vec3(.55),.4,0.,0.,.9,0.,0.);}}
  o0=vec4(sqrt(sat(s.a)),s.pt);o1=vec4(s.h,s.ro,s.me,s.lt);o2=vec4(s.tr,s.gl,0.,1.);}`;

// Second pass: normals, occlusion and rain streaks from the painted relief
export const FACADE2_FS = `in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform sampler2D tA,tB,tC;uniform float uSeed;
float H(vec2 u){return texture(tB,clamp(u,vec2(.002),vec2(.998))).r;}
` + PI + UTIL + `
void main(){vec2 t=1./vec2(textureSize(tA,0));vec4 a=texture(tA,vUv),b=texture(tB,vUv),c=texture(tC,vUv);float h=b.r;float m=3.2*t.x;vec2 n=vec2(H(vUv-vec2(t.x,0))-H(vUv+vec2(t.x,0)),H(vUv-vec2(0,t.y))-H(vUv+vec2(0,t.y)))/(2.*m);n=clamp(n,-2.2,2.2);n/=sqrt(1.+dot(n,n));
  float s=0.;for(int i=0;i<28;i++){float g=float(i)*2.39996,q=(.012+.21*sqrt((float(i)+.5)/28.)*(.35+.65*float(i)/28.))/3.2*1.6;float d=H(vUv+vec2(cos(g),sin(g))*q)-h;s+=clamp(d/(q*3.2+.04),0.,1.);}float ao=clamp(1.-s/28.*1.35,.12,1.);
  // overhead shade from anything projecting above, and dark rain streaks beneath it
  float sh=0.,st=0.;for(int i=1;i<=22;i++){float dy=float(i)*.022;float d=H(vUv+vec2(0,dy))-h;sh=max(sh,smoothstep(.0,.35,d-dy*3.2*.35));float d2=smoothstep(.03,.09,d)*(1.-float(i)/23.);st=max(st,d2);}
  float ns=vnoise(vec2(vUv.x*46.+uSeed*5.,vUv.y*2.2))*.6+vnoise(vec2(vUv.x*120.,vUv.y*3.+7.))*.4;float stain=st*smoothstep(.42,.78,ns)*a.a;ao*=1.-sh*.42;vec3 al=a.rgb*mix(1.,.62,stain);
  o0=vec4(al,a.a);o1=vec4(n*.5+.5,b.g,ao);o2=vec4(c.r,c.g,b.a,b.b);}`;
