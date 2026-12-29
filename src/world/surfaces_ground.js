// Street, park, bank and river shaders. They write the shared G-buffer.
import { FRAME, UTIL, GOUT, CUTS } from '../glsl/common.js';
import { IH } from './surfaces_build.js';

// ------------------------------------------------------------------ streets, parks, ponds
export const GND_VS = FRAME + `layout(location=0) in ivec4 aP;layout(location=1) in float aV;layout(location=2) in uvec4 aC;layout(location=3) in uvec4 aD;uniform vec3 uOff;uniform float uScale;
out vec3 vP;out vec2 vU;out float vJ;out float vH;flat out uvec4 vC;flat out uint vSd;flat out float vAn;
float lift(uint c,uint s){float k=0.;if(c==20u||c==21u)return 0.;if(c==16u)return .054;if(c==13u)return .060;if(c==14u||c==15u)return .130;if(c>=32u){float o[12]=float[12](.026,.046,.055,.032,.024,.020,.044,.030,.023,.021,.042,.036);k=o[c-32u];}else if(c==22u||c==23u)k=.064;else{float r[13]=float[13](.118,.112,.106,.100,.090,.080,.070,.124,.138,.12,.095,.090,.056);k=r[min(c,12u)]+float(s&7u)*.0007;}return k;}
void main(){vec3 p=vec3(aP.xyz)/uScale;vP=p+uOff;float d=length(vP);vP.y+=lift(aC.x,aD.x)*mix(.12,1.,smoothstep(25.,320.,d))*(1.+d*LIFTK);vU=vec2(float(aP.w)/64.,aV);vJ=float(aC.z)/4.;vC=aC;vSd=aD.x;vAn=float(aD.y)*.00613592;vH=float(aD.z)/8.;
#ifdef DEPTH
  gl_Position=uLVP*vec4(vP,1.);
#else
  gl_Position=uViewProj*vec4(vP,1.);
#endif
}`;
export const WAVES = `
vec3 waterN(vec2 p,float dist,float amp){float t=uCam.w;vec2 n=vec2(0);vec2 d1=vec2(.8,.6),d2=vec2(-.35,.94);
  n+=(texture(tM1,vec3(p/11.+d1*t*.045,20.),TB).xy*2.-1.)*.55;n+=(texture(tM1,vec3(p.yx/5.3+d2*t*.075,20.),TB).xy*2.-1.)*.5*(1.-smoothstep(120.,900.,dist));n+=(texture(tM1,vec3(p/43.-d2*t*.022,20.),TB).xy*2.-1.)*.7;n+=(texture(tM1,vec3(p.yx/1.7-d1*t*.16,12.),TB).xy*2.-1.)*.35*(1.-smoothstep(20.,160.,dist));
  return normalize(vec3(n.x*amp,1.,n.y*amp));}`;
export const GND_FS = FRAME + UTIL + GOUT + CUTS + `
in vec3 vP;in vec2 vU;in float vJ;in float vH;flat in uvec4 vC;flat in uint vSd;flat in float vAn;uniform sampler2DArray tM0,tM1;uniform sampler2D tLand;uniform float uFade;
` + WAVES + `
struct Mt{vec3 a;vec2 n;float r,ao;};
Mt mt(vec2 p,float sc,float L){vec4 a=texture(tM0,vec3(p/sc,L),TB),b=texture(tM1,vec3(p/sc,L),TB);Mt m;m.a=a.rgb*a.rgb;m.n=b.xy*2.-1.;m.r=b.z;m.ao=a.a;return m;}
Mt mx(Mt a,Mt b,float t){Mt m;m.a=mix(a.a,b.a,t);m.n=mix(a.n,b.n,t);m.r=mix(a.r,b.r,t);m.ao=mix(a.ao,b.ao,t);return m;}
// two scales blended by slow noise hide repetition
Mt mt2(vec2 p,float sc,float L,float k){float w=fwidth(p.x)+fwidth(p.y);Mt a=mt(p,sc,L),b=mt(mat2(.81,.59,-.59,.81)*p+13.,sc*2.7,L);a=mx(a,b,max(k,.62*smoothstep(.05,.35,w)));return mx(a,mt(mat2(.34,.94,-.94,.34)*p+71.,sc*11.3,L),.55*smoothstep(.06,.5,w));}
float ln(float d,float w){float f=fwidth(d)*.75+1e-4;return (1.-smoothstep(w-f,w+f,abs(d)))*min(1.,w/f);}
// painted edge: two flat areas meet in a crisp but soft-brushed line
float pe(float x,float t){float w=.018+fwidth(x)*.7;return smoothstep(t-w,t+w,x);}
float rim(float x,float t){return 1.-smoothstep(.0,.045+fwidth(x),abs(x-t));}
Mt tint(Mt m,vec3 c){m.a*=c;return m;}
// takes the orange out of a surface: footpaths, cement and trodden earth here are grey-brown, not sand
Mt grey(Mt m,float t,float k){m.a=mix(m.a,vec3(dot(m.a,vec3(.34,.50,.16)))*vec3(1.03,1.,.95),t)*k;return m;}
// open land between houses: worn concrete where the quarter is dense, trodden earth, and grass where there is air
Mt land(vec2 p,vec4 lc,float nz,float nz2,float k,out float gr){float old=max(smoothstep(2500.,1700.,abs(p.x+350.))*smoothstep(3500.,2900.,abs(p.y+2350.)),.85*smoothstep(2300.,1700.,abs(p.x+700.))*smoothstep(4100.,3700.,abs(p.y-2900.)))*(1.-.75*smoothstep(.7,.95,lc.g))*smoothstep(.03,.22,lc.r),bd=lc.r,n3=texture(tM0,vec3(p/7.3+.6,12.),TB).r;float gs=.07+lc.g*1.05+.80*(nz-.5)+.50*(nz2-.5)+.10*(n3-.5)-bd*.80-.52*old,cs=.10*old+bd*1.05+.55*(nz2-.5)-.45*(nz-.5)+.08*(n3-.5);
  Mt e=grey(mt2(p,6.,9.,.35*k),.52,.88),g=mt2(p,6.,8.,.4*k),c=grey(mt(p,5.,2.),.60,.74);float cg=pe(cs,.40);gr=pe(gs,.10);
  Mt m=mx(e,c,cg);m.a*=1.-.20*rim(cs,.40)*(1.-gr);m=mx(m,g,gr);m.a*=1.-.22*rim(gs,.085);m.a*=mix(vec3(.88,.86,.96),vec3(1.07,1.04,.98),smoothstep(.35,.6,n3));return m;}
// distance between the two nearest cell borders: the net of cracks in tired asphalt
float vor(vec2 x){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+hash22(n+g)*.9-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
// what years do to a road: cable trenches filled in another colour, joints sealed with tar, crazed patches, holes, grit. soft = paint lost there
void worn(inout Mt m,vec2 p,float u,float v,float hw,float sd,float jn,float dist,float wet,float nz2,float bad,bool stone,out float lost){
  lost=0.;float nr=1.-smoothstep(28.,70.,dist);float f=fwidth(u)+.004,eg=hw-abs(u);
  if(jn>.01&&!stone){float tq=v/61.+sd*7.,t0=floor(tq),tv=fract(tq),th=hash12(vec2(t0,sd*131.)),tu=(hash12(vec2(t0,sd*37.+3.))-.5)*hw*1.25;float e=abs(u-tu-.12*(nz2-.5))-(.30+.25*th);float on=step(.40,th)*step(.07,tv)*step(tv,.30+th*.62)*jn;float tr=on*smoothstep(f,-f,e);
    m.a*=mix(vec3(1.),th>.74?vec3(1.36,1.30,1.22):vec3(.70,.70,.74),tr);float sl=on*(1.-smoothstep(.022,.022+f,abs(e)))*min(1.,.03/f);m.a*=1.-.52*sl;m.r=mix(m.r,.45,sl);lost=max(lost,tr*.85);
    // joints across, every ten metres or so; some run open, some are black with fresh tar
    float jv=v/10.7+sd*3.,j0=floor(jv+.5),h=hash12(vec2(j0,sd*71.));float jd=(jv-j0)*10.7+(texture(tM0,vec3(u/5.3+h,j0*.37,12.),TB).r-.5)*1.3;float fj=fwidth(jd)+.002,tar=step(.72,h),w=mix(.010,.045,tar);float jl=(1.-smoothstep(w,w+fj,abs(jd)))*min(1.,w*2./fj)*step(.30,h)*jn;m.a*=1.-mix(.45,.62,tar)*jl;m.r=mix(m.r,.38,jl*tar);
    float jw=u-hw*.12*(h-.5)-(texture(tM0,vec3(v/9.+sd,sd,12.),TB).r-.5)*1.6;float kl=(1.-smoothstep(.009,.009+f,abs(jw)))*min(1.,.02/f)*step(.45,hash12(vec2(floor(v/37.),sd*19.)))*jn;m.a*=1.-.42*kl;}
  if(nr>.0){float n9=texture(tM0,vec3(p/13.7+.37,12.),TB).r,am=smoothstep(.64-.05*bad,.75-.05*bad,n9*.8+.2*nz2)*nr;if(am>.01){float w=vor(p*2.7+(nz2-.5)*3.);float fw=fwidth(p.x)+fwidth(p.y);float k=1.-smoothstep(.025,.055+fw*1.6,w);m.a*=1.-.36*k*am*min(1.,.09/(fw+.02));m.a*=mix(1.,.93,am);lost=max(lost,am*.7);}
    // holes with broken rims, stones at the bottom, water after rain
    if(!stone||bad>.8){vec2 hq=p/6.7,hi=floor(hq);vec2 hh=hash22(hi+sd*0.);float pr=hash12(hi+41.);if(pr<.05+.10*bad&&eg>.5){vec2 hc=(hi+.22+.56*hh)*6.7,o=p-hc;float R=.17+.30*hash12(hi+9.),a=atan(o.y,o.x);float r=length(o)/(R*(1.+.20*sin(a*3.+pr*90.)+.13*sin(a*7.+pr*40.)));float fr2=fwidth(r)+.02,in1=1.-smoothstep(1.-fr2,1.+fr2,r);float rm=(1.-smoothstep(.0,.16+fr2,abs(r-1.04)));Mt g=mt(p*2.2,3.6,19.);m.a=mix(m.a,g.a*vec3(.80,.72,.66)*(.55+.45*smoothstep(.95,.35,r)),in1*nr);m.a*=1.-.30*rm*nr;m.n+=normalize(o+1e-4)*in1*smoothstep(.3,1.,r)*.75*nr;m.r=mix(m.r,mix(.95,.05,wet),in1*step(r,.88)*nr);m.a=mix(m.a,vec3(.12,.10,.085),in1*step(r,.88)*wet*.75);lost=max(lost,in1);}}
    // grit you see when you stand on it
    float gn=1.-smoothstep(5.,17.,dist);if(gn>.01&&!stone){vec2 gp=p*46.;float g1=hash12(floor(gp)),g2=hash12(floor(gp*.43)+7.);m.a*=1.+gn*((g1-.5)*.20+step(.93,g2)*.34-step(g2,.06)*.24);m.n+=(vec2(g1,hash12(floor(gp)+3.))-.5)*.30*gn;}
    // oil under the middle of the lanes
    float ol=smoothstep(.60,.72,texture(tM0,vec3(u/2.6+sd,v/19.,12.),TB).r)*exp(-pow((fract(abs(u)/3.2)*3.2-1.6)*2.1,2.))*jn*nr;m.a*=1.-.20*ol;m.r-=.12*ol;}
}
// leaves and petals along the kerb: small turned ovals
void leaves(inout Mt m,vec2 p,float amt,float dist){if(amt<=.01||dist>32.)return;for(int k=0;k<2;k++){vec2 q=p*(k==0?1.9:2.7)+float(k)*17.,i=floor(q);float h=hash12(i+3.);if(h>amt*.55)continue;vec2 o=fract(q)-.25-.5*hash22(i+5.);float a=h*97.,ca=cos(a),sa=sin(a);o=vec2(ca*o.x-sa*o.y,sa*o.x+ca*o.y);float e=length(o*vec2(10.,21.));float f=fwidth(e);float l=1.-smoothstep(1.-f,1.+f,e);float t=fract(h*311.);vec3 cc=t<.45?vec3(.42,.27,.06):t<.75?vec3(.23,.12,.05):t<.92?vec3(.20,.26,.05):vec3(.55,.10,.13);m.a=mix(m.a,cc*(.8+.5*fract(h*77.)),l*(1.-smoothstep(18.,32.,dist)));m.a*=1.-.0*e;}}
void main(){
#ifdef CUT
  if(vP.y+uCam.y<1.&&inCut(vP.xz))discard;
#endif
  vec3 wp=vP+uCam.xyz;vec2 p=wp.xz;float dist=length(vP);uint c=vC.x;float wet=uWeather.x;float nz=texture(tM0,vec3(p/61.,12.),TB).r,nz2=texture(tM0,vec3(p/17.+.3,9.),TB).r;float k=smoothstep(.35,.75,nz);
#ifdef FADE
  if(fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034)>uFade)discard;
#endif
  Mt m;vec3 N=vec3(0,1,0);float kind=0.,aux=0.,em=0.;float nf=1.-smoothstep(50.,420.,dist);
  if(c<=6u||c==13u){float hw=max(vH,.8);uint fl=vC.w;bool one=(fl&1u)!=0u,br=(fl&2u)!=0u,ln5=(fl&4u)!=0u,mj=(fl&8u)!=0u,st=(fl&16u)!=0u;if(c==13u)c=ln5?5u:3u;float u=vU.x,v=vU.y,au=abs(u);float sd=float(vSd)/255.;float jn=vC.x==13u?0.:smoothstep(1.5,5.,vJ);
    if(c==6u){Mt a=mt2(p,5.,2.,.4),b=mt2(p,6.,9.,.4);m=mx(a,b,pe(nz2,.47)*.8);m.a*=.92;}
    else if(ln5&&st){ // old lanes: stone slabs laid across, later patched with cement in long pieces
      vec2 q=vC.x==13u?p:vec2(u,v);m=tint(mt(q,3.4,21.),vec3(.92,.90,.95));Mt a=tint(mt(q+sd*9.,5.,2.),vec3(.74,.71,.72));float s=.6*nz2+.4*texture(tM0,vec3(v/15.+sd,u/9.,12.),TB).r;m=mx(m,a,pe(s,.52));m.a*=1.-.22*rim(s,.52);}
    else{m=mt2(p,7.,6.,.35*k);m.a*=mix(vec3(.90,.89,.95),vec3(1.10,1.07,1.02),pe(nz,.50));
      if(ln5||c==4u){Mt a=tint(mt(p,5.,2.),vec3(.60,.57,.57));m=mx(m,a,pe(nz2,.57)*(ln5?.8:.4));}
      // square repairs, a little darker and smoother than the road round them
      vec2 g=vec2(v/6.3,u/2.9+7.),gi=floor(g),gf=fract(g);float gh=hash12(gi+sd*57.);float rp=step(gh,.13)*step(.06,gf.x)*step(gf.x,.35+gh*4.)*step(.10,gf.y)*step(gf.y,.88)*jn;m.a*=1.-.24*rp;
      float x=fract(au/3.2)*3.2;float wt=exp(-pow((x-.85)*2.0,2.))+exp(-pow((x-2.40)*2.0,2.));m.a*=1.-.13*wt*step(au,hw-.4)*jn*step(2.6,hw);m.r-=.10*wt*jn;}
    float lost=0.;worn(m,p,u,v,hw,sd,jn,dist,wet,nz2,c>=4u?1.:c==3u?.6:.15,ln5&&st,lost);
    // dust gathers along the edges; a cement channel or an open side drain runs at the wall
    float eg=hw-au;float du=smoothstep(1.7,.1,eg+(nz2-.5)*2.2)*(br?.30:.75)*jn;Mt d=mt(p,6.,9.);m=mx(m,tint(d,vec3(.80,.77,.80)),du*.62);
    if(!br&&c<=5u){float f=fwidth(u)+.004,nr=1.-smoothstep(60.,160.,dist);if(ln5){float dr=smoothstep(f,-f,abs(eg-.30)-.13)*jn;float lid=step(.16,fract(v/1.15))*step(hash12(vec2(floor(v/1.15),step(0.,u)+sd)),.62);m.a*=1.-.30*smoothstep(f+.02,-f,abs(eg-.30)-.19)*jn*nr;m.a=mix(m.a,mix(vec3(.030,.034,.040),vec3(.30,.285,.27)*(.8+.4*nz2),lid),dr*nr);m.r=mix(m.r,mix(.7,.2,wet),dr*(1.-lid)*nr);}
      else{float ch=smoothstep(f,-f,abs(eg-.12)-.17)*jn;m.a=mix(m.a,vec3(.265,.250,.245)*(.85+.3*nz2),ch*.75*nr);}
      // manholes and drain gratings
      float mv=floor(v/26.);vec2 mc=vec2((hash12(vec2(mv,sd*91.))-.5)*hw*1.1,(mv+.5+.3*(sd-.5))*26.);float mr=length(vec2(u,v)-mc),ff=fwidth(mr)+.004;float mh=smoothstep(ff,-ff,mr-.33)*jn*nr;m.a*=1.-.35*smoothstep(ff,-ff,mr-.42)*jn*nr;m.a=mix(m.a,vec3(.085,.082,.095)*(1.+.9*step(.5,fract((u+v)*7.))*step(mr,.27)),mh);m.r=mix(m.r,.42,mh);}
    if(c<=4u&&vC.x!=13u&&!ln5){float wr=smoothstep(.30,.46,texture(tM0,vec3(p/3.1,12.),TB).r*.55+texture(tM0,vec3(p/11.,9.),TB).r*.55);float pt=0.,ye=0.;float fr=1.-smoothstep(260.,900.,dist);float lw=hw*2.,jl=mj?smoothstep(6.2,6.6,vJ):smoothstep(2.,3.,vJ);
      if(c<=1u)pt=max(pt,ln(eg-.62,.06)*jl);
      if(!one&&c<=3u){if(c<=1u)ye=max(ln(u-.16,.055),ln(u+.16,.055))*jl;else pt=max(pt,ln(u,.06)*step(fract(v/7.5),.45)*jl);}
      if(c<=2u){float nl=max(1.,floor((one?lw:hw)/3.2+.35));float w=(one?lw:hw)/nl;float x=one?u+hw:au;float e=abs(fract(x/w+.5)-.5)*w;float inn=step(w*.5,x)*step(x,(one?lw:hw)-w*.5);pt=max(pt,(1.-smoothstep(.055,.055+fwidth(x),e))*step(fract(v/9.),.36)*inn*jl);}
      // worn arrows before the stop line, one to a lane, on the big streets
      if(mj&&!br&&c<=2u&&vJ>9.&&vJ<14.5&&dist<150.){float dir=dFdx(vJ)*dFdx(v)+dFdy(vJ)*dFdy(v),side=one?1.:step(0.,u*dir);float nl=max(1.,floor((one?lw:hw)/3.2+.35)),w=(one?lw:hw)/nl,x=one?u+hw:au,lx=(fract(x/w)-.5)*w,a=vJ-9.6,f=fwidth(lx)+.006;float hd=smoothstep(f,-f,abs(lx)-.30*clamp(a/1.25,0.,1.))*step(0.,a)*step(a,1.25),sh=smoothstep(f,-f,abs(lx)-.075)*step(1.2,a)*step(a,4.);pt=max(pt,max(hd,sh)*side);}
      // zebra and stop line, only where main streets meet; the stop line lies on the left half, facing the junction
      if(mj&&!br){float aa=1.-smoothstep(120.,300.,dist);float z=step(1.6,vJ)*step(vJ,4.4);pt=max(pt,z*mix(.5,smoothstep(.0,.04,abs(fract(u/1.0)-.5)-.24),aa)*step(au,hw-.3));float dir=dFdx(vJ)*dFdx(v)+dFdy(vJ)*dFdy(v);float side=one?1.:step(0.,u*dir);pt=max(pt,step(5.1,vJ)*step(vJ,5.5)*side*step(.2,eg));}
      pt*=wr*fr*.86*(1.-lost);ye*=wr*fr*.88*(1.-lost);if(mj&&!br){float bk2=exp(-max(0.,vJ-5.5)/9.)*step(5.5,vJ);float x3=fract(au/3.2)*3.2;m.a*=1.-.17*bk2*(exp(-pow((x3-.85)*2.6,2.))+exp(-pow((x3-2.40)*2.6,2.)));}m.a=mix(m.a,vec3(.62,.60,.56),pt);m.a=mix(m.a,vec3(.64,.40,.05),ye);m.r=mix(m.r,.62,max(pt,ye));}
    if(uMisc.w>.01&&c<=5u){float sp=c==0u?32.:c<=3u?30.:c==4u?34.:38.;float k0=floor(v/sp+.5);float dv=v-k0*sp;float sd2=c<=2u?1.:(mod(k0,2.)<.5?-1.:1.);float du2=c<=2u?min(abs(u-hw),abs(u+hw)):abs(u-sd2*hw);float h2=c<=3u?58.:32.;float d2=du2*du2+dv*dv+h2;float E=(c<=3u?46.:14.)*sqrt(h2)/(d2*sqrt(d2));em=E*uMisc.w*smoothstep(120.,210.,dist)*.32;}
    leaves(m,p,smoothstep(1.5,.15,eg)*(.20+.8*smoothstep(.45,.62,nz)),dist);
    float pd=smoothstep(.46,.66,texture(tM0,vec3(p/23.+.21,12.),TB).r+.10*smoothstep(hw-2.2,hw,au))*wet;m.a*=mix(1.,.46,wet);m.r=mix(m.r,mix(.34,.035,pd),wet);m.n*=1.-pd*wet;}
  else if(c==7u||c==8u||c==9u){float u=vU.x,v=vU.y,au=abs(u);float fr=1.-smoothstep(60.,240.,dist);float g=c==8u?.7175:.838;
    if(c==8u){m=tint(mt(vec2(v,u),1.25,21.),vec3(.66,.66,.76));m.a*=mix(.85,1.12,pe(nz,.5));} // granite setts between the tram rails
    else if(c==9u)m=mt(p,5.,2.);
    else{m=mt(p,3.6,19.);m.a*=mix(vec3(.80,.78,.84),vec3(1.12,1.05,.96),pe(nz2,.48));m.a*=1.-.34*exp(-pow(au*1.7,2.));float f=fwidth(v)+.01,sv=abs(fract(v/.62)-.5)*.62;float sl=smoothstep(f,-f,sv-.125)*step(au,1.30);m.a*=1.-.45*fr*(1.-sl)*smoothstep(.20,.12,sv)*step(au,1.33);m.a=mix(m.a,vec3(.40,.375,.35)*(.72+.5*nz2),sl*fr);m.n*=1.-sl;}
    float gr=ln(au-g+.075,.032);if(c==8u)m.a*=1.-.8*gr;else{float web=ln(au-g,.085);m.a=mix(m.a,vec3(.17,.095,.065),web*.85);}float r=ln(au-g,.034);m.a=mix(m.a,vec3(.60,.59,.60),r);m.r=mix(m.r,.22,r);if(r>.5)m.n*=.1;m.a*=mix(1.,.62,wet*(1.-r));m.r=mix(m.r,.30,wet*(1.-r)*(c==8u?1.:.3));m.ao=1.;}
  else if(c==10u||c==11u){m=mt2(p,7.,6.,k*.5);m.a*=1.35;float u=vU.x,v=vU.y,hw=float(vC.y)/8.;float pt=0.;if(c==10u){pt=ln(u,.45)*step(fract(v/50.),.6);pt=max(pt,ln(abs(u)-hw+1.,.45));}else m.a=mix(m.a,vec3(.6,.42,.05),ln(u,.12));m.a=mix(m.a,vec3(.62),pt*.8);float rb=exp(-pow(abs(u)/9.,2.))*.5;m.a*=1.-rb*step(9.5,float(c));}
  else if(c==14u){float d=max(vU.x,0.),b=vU.y,sd=float(vSd)/255.;float ca=cos(vAn),sa=sin(vAn);vec2 q=mat2(ca,-sa,sa,ca)*p;float n3=texture(tM0,vec3(p/8.7+.4,12.),TB).r;
    // four real pavement kinds by street: grey cement squares, cream and red blocks, large cement slabs, worn brick-red tiles
    if(sd<.50)m=grey(mt(q,2.4,7.),.68,sd<.25?.84:.72);else if(sd<.68){m=grey(mt(q,2.4,7.),.62,.86);vec2 h=floor(q/1.2);m.a*=mod(h.x+h.y,2.)<.5?vec3(1.02,.99,.93):vec3(.90,.66,.58);}else if(sd<.90){m=grey(mt(q,5.,2.),.60,.76);}else m=tint(grey(mt(q,2.0,7.),.55,.86),vec3(1.02,.74,.64));
    if(vC.y==6u)m=tint(mt(q,sd<.5?3.:2.2,sd<.72?2.:9.),sd<.3?vec3(.86,.83,.82):sd<.6?vec3(.74,.72,.73):sd<.72?vec3(.86,.62,.52):vec3(.92,.89,.86)); // the low edge of a lane: cement, stone, or red oxide
    m.a*=mix(vec3(.90,.88,.96),vec3(1.09,1.05,.99),pe(n3,.49));
    float br2=.6*nz2+.4*n3,bk=pe(br2,.60);Mt e=grey(mt(p,6.,9.),.50,.80);m=mx(m,e,bk);m.a*=1.-.25*rim(br2,.60);
    // damp, dust and moss at the foot of the wall, kerb stone at the other edge
    float w1=smoothstep(.95,.10,b+(n3-.5)*1.1)*step(b,3.);m.a*=mix(vec3(1.),vec3(.66,.63,.70),w1);m.a=mix(m.a,vec3(.095,.135,.050),pe(.55*nz2+.45*n3-.25*smoothstep(.05,.45,b),.44)*w1*.75);
    float f=fwidth(d)+.004,kb=1.-smoothstep(.15-f,.15+f,d);m.a=mix(m.a,vec3(.44,.42,.41)*(.82+.36*n3),kb);m.a*=1.-.45*(1.-smoothstep(.012,.012+f,abs(d-.17)))*min(1.,.02/f);
    // leaves by the kerb; the red stains of paan near the walls
    leaves(m,p,.10+.35*smoothstep(1.2,.1,d)*smoothstep(.42,.6,nz),dist);if(dist<30.){vec2 q2=p/1.9,i2=floor(q2);float h2=hash12(i2+61.);if(h2<.13){vec2 o=(fract(q2)-.3-.4*hash22(i2+8.))*1.9;float a=atan(o.y,o.x),r=length(o)/(.07+.10*fract(h2*91.))*(1.+.35*sin(a*5.+h2*300.)*sin(a*3.));m.a=mix(m.a,vec3(.27,.045,.03),(1.-smoothstep(.75,1.1+fwidth(r),r))*.62*smoothstep(1.7,.2,b));}}
    float pd=pe(nz2*.6+.4*n3,.55)*wet;m.a*=mix(1.,.56,wet);m.r=mix(m.r,mix(.32,.05,pd),wet);m.n*=1.-pd;}
  else if(c==15u){float y=vU.x,v=vU.y;uint sch=vC.y;float w=fwidth(v)+.002,s=mix(step(.5,fract(v)),.5,smoothstep(.25,.6,w));m=tint(mt(vec2(v,y),5.,2.),vec3(.92,.88,.87));vec3 A=sch==1u?vec3(.040,.150,.430):sch==2u?vec3(.80,.43,.012):vec3(.76,.42,.012),W=sch==3u?vec3(.018,.018,.026):vec3(.66,.645,.62);
    float wear=texture(tM0,vec3(v/2.3,y*1.4+float(vSd)*.07,12.),TB).r*.6+.4*nz2;float on=(1.-pe(wear+.10*smoothstep(.10,.155,y),sch==1u?.66:.72));if(sch!=0u)m.a=mix(m.a,mix(A,W,s)*(.82+.35*nz2),on);
    m.a*=1.-.5*(1.-smoothstep(.006,.006+w,abs(fract(v*2.+.5)-.5)*.5))*min(1.,.02/w);m.a=mix(m.a,vec3(.20,.165,.145),smoothstep(.075,.02,y+(nz2-.5)*.06)*.8);m.r=.8;vec3 dx=dFdx(vP),dy=dFdy(vP);N=normalize(cross(dx,dy));if(dot(N,vP)>0.)N=-N;m.n=vec2(0);m.a*=mix(1.,.62,wet);m.r=mix(m.r,.35,wet);}
  else if(c==16u){vec4 lc=texture(tLand,(p+16384.)/32768.);float gr;m=land(p,lc,nz,nz2,k,gr);float d=vU.x,n3=texture(tM0,vec3(p/2.9,12.),TB).r;m.a*=mix(vec3(1.),vec3(.68,.64,.72),smoothstep(.75,.05,d+(n3-.5)*.9));float we=n3*.7+.3*nz2-.30*smoothstep(.10,1.05,d);Mt g=mt(p,4.,8.);m=mx(m,g,pe(we,.40));m.a*=1.-.25*rim(we,.40);m.a*=mix(1.,.62,wet);m.r=mix(m.r,.5,wet*.7);}
  else if(c==22u){float s=step(.5,fract(vU.y/2.));bool mj=vC.y>=40u;m=mt(vec2(vU.y,vU.x),5.,2.);if(mj)m.a=mix(vec3(.06,.18,.40),vec3(.66,.65,.60),s)*(.55+.8*nz2);N=vec3(0,1,0);m.r=.8;}
  else if(c==23u){m=mt2(p,3.2,7.,k*.25);Mt d=mt(p,6.,9.);m=mx(m,d,smoothstep(.42,.62,nz2)*.55);m.a*=.92;m.a*=mix(1.,.55,wet);m.r=mix(m.r,.28,wet);}
  else if(c==12u||c==34u){kind=2.;vec3 g=c==12u?vec3(.075,.078,.045):mix(vec3(.050,.075,.045),vec3(.10,.105,.06),nz);float hy=smoothstep(.55,.63,texture(tM0,vec3(p/33.+.7,14.),TB).r+.18*float(vSd)/255.);m.a=g;m.r=.05;m.ao=1.;N=waterN(p,dist,.16);m.n=vec2(0);if(c==34u&&vSd>9u&&hy>.5&&texture(tM0,vec3(p/6.,8.),TB).r>.26){Mt l=mt(p,3.,8.);m=l;float lf=fract(sin(dot(floor(p*5.3+.6*vec2(sin(p.y*4.1),cos(p.x*4.7))),vec2(12.99,78.23)))*4375.8);m.a=mix(vec3(.035,.10,.022),vec3(.11,.23,.045),lf)*(.7+.6*nz);if(lf>.965)m.a=vec3(.42,.32,.62);m.r=.7;kind=3.;N=vec3(0,1,0);}}
  else if(c==21u){float h=vU.y;Mt a=mt(vec2(p.x+p.y,h*1.4),4.,21.),b=mt2(p,7.,20.,.4);float t=smoothstep(.40,.62,nz+.2*nz2);m=mx(a,b,t);Mt g=mt(p,6.,8.);m=mx(m,g,smoothstep(2.2,.4,h)*t*.7);m.a*=mix(1.,.55,smoothstep(1.6,3.2,h));m.r=mix(m.r,.3,smoothstep(2.4,3.4,h));N=normalize(vec3(0,1,0)+.0);vec3 dx=dFdx(vP),dy=dFdy(vP);N=normalize(cross(dx,dy));if(N.y<0.)N=-N;}
  else{vec4 lc=texture(tLand,(p+16384.)/32768.);int t=int(c)-32;float gq=0.;if(c==20u){float bd=lc.r;m=land(p,lc,nz,nz2,k,gq);
      // distant quarters whose small houses are not drawn keep a rooftop mottling
      float far=smoothstep(3500.,6000.,dist)*smoothstep(.10,.4,bd);if(far>0.){vec2 q=p/13.;float h1=hash12(floor(q)),h2=hash12(floor(q)+37.);vec3 rf=mix(vec3(.40,.37,.32),mix(vec3(.50,.46,.38),vec3(.27,.24,.21),h2),h1);rf=mix(rf,vec3(.12,.16,.06),step(.74,h2));m.a=mix(m.a,rf*(.7+.4*nz),far);}}
    else if(t==0||t==7||t==9){m=mt2(p,6.,8.,.5*k);Mt d=mt(p,6.,9.);float es=.6*nz2+.7*texture(tM0,vec3(mat2(.79,.61,-.61,.79)*p/47.+.1,9.),TB).r+.3*nz-.31;m=mx(m,d,pe(es,.69)*(t==7?.95:.85));m.a*=1.-.18*rim(es,.69);m.a*=t==9?vec3(1.15,1.05,.8):vec3(.95,1.05,.9);}
    else if(t==1){m=mt2(p,6.,8.,.4*k);float mw=step(.5,fract(p.x/11.));m.a*=mix(.88,1.10,mw*(1.-smoothstep(500.,2000.,dist)));Mt d=mt(p,6.,9.);m=mx(m,d,pe(nz2,.62)*.9);m.a*=1.-.18*rim(nz2,.62);}
    else if(t==3){m=mt2(p,6.,8.,.4);Mt w=mt(p,7.,20.);m=mx(m,w,smoothstep(.45,.6,nz));m.a*=vec3(.8,.95,.7);}
    else if(t==4){m=mt2(p,6.,8.,.5*k);Mt w=mt2(p,5.,30.,.4);float es=.6*nz2+.7*texture(tM0,vec3(mat2(.79,.61,-.61,.79)*p/47.+.1,9.),TB).r+.3*nz-.31;m=mx(m,w,pe(es,.68)*.9);m.a*=vec3(.86,.95,.82);}
    else if(t==5){m=mt2(p,6.,8.,.4);vec2 q=floor(p/vec2(46.,31.));float h=hash12(q);m.a*=mix(vec3(.9,1.05,.7),mix(vec3(1.35,1.15,.6),vec3(.75,.95,.7),step(.6,h)),step(.35,h));}
    else if(t==6)m=mt2(p,3.2,7.,k*.3);else if(t==8){m=mt(p,3.6,19.);Mt d=mt(p,6.,9.);m=mx(m,d,.5*k);}else if(t==10){m=mt2(p,5.,2.,.4*k);m.a*=.9;}else m=mt2(p,6.,31.,.4*k);
    m.a*=mix(1.,.62,wet);m.r=mix(m.r,.62,wet*.7);float pv=texture(tM0,vec3(p/23.+.21,12.),TB).r+.25*(nz2-.5),pd=pe(pv,c==20u?.55:.63)*wet*(1.-gq);m.a*=1.-.35*pd;m.r=mix(m.r,.04,pd);m.n*=1.-pd;}
  if(kind<1.5){N=normalize(N+vec3(m.n.x,0,m.n.y)*nf*.9);}
  putSurf(m.a,N,m.r,0.,mix(1.,m.ao,nf),em,kind,aux,vec2(100.));}`;

// ------------------------------------------------------------------ river
export const RIV_VS = FRAME + `out vec3 vP;uniform float uY;uniform vec4 uRect;void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);vec2 w=mix(uRect.xy,uRect.zw,q);vP=vec3(w.x,uY,w.y)-uCam.xyz;gl_Position=uViewProj*vec4(vP,1.);}`;
export const RIV_FS = FRAME + UTIL + GOUT + `in vec3 vP;uniform sampler2DArray tM0,tM1;uniform sampler2D tSdf;uniform float uOuter;uniform vec4 uWake[24];
` + WAVES + `
void main(){vec3 wp=vP+uCam.xyz;vec2 p=wp.xz;float dist=length(vP);vec2 su=(p+16384.)/32768.;
  if(uOuter>.5){if(all(lessThan(abs(p),vec2(16384.))))discard;float n=texture(tM0,vec3(p/900.,12.),TB).r,n2=texture(tM0,vec3(p/137.,8.),TB).r;vec2 q=floor(p/vec2(210.,150.));float h=hash12(q);vec3 a=mix(vec3(.12,.15,.055),vec3(.25,.22,.12),h*.6+.4*n)*(.6+.8*n2);putSurf(a,vec3(0,1,0),.95,0.,1.,0.,0.,0.,vec2(100.));return;}
  float s=(texture(tSdf,su).r*255.-128.)*.75;float amp=.13+.10*uWind.z+.10*uWeather.w;vec3 N=waterN(p,dist,amp);float foam=0.;
  for(int i=0;i<24;i++){vec4 w=uWake[i];if(w.w<=0.)continue;vec2 d=p-w.xy;vec2 f=vec2(cos(w.z),sin(w.z));float a=-dot(d,f),b=abs(dot(d,vec2(-f.y,f.x)));float L=w.w*9.;if(a<-2.||a>L)continue;float e=abs(b-a*.21-w.w*.35);float fd=1.-a/L;foam+=smoothstep(1.1+a*.03,0.,e)*fd*.65+smoothstep(w.w*.7,0.,b)*exp(-a/(w.w*2.5))*.5;}
  float n=texture(tM0,vec3(p/9.+vec2(uCam.w*.03,0),12.),TB).r;foam=sat(foam*smoothstep(.25,.62,n)*1.5);foam+=smoothstep(3.2,.4,s+1.6*sin(uCam.w*.7+p.x*.13)*.4)*smoothstep(.36,.6,n)*.35;
  float big=texture(tM0,vec3(p/310.,12.),TB).r;vec3 a=mix(vec3(.150,.122,.075),vec3(.115,.110,.072),big);a=mix(a,vec3(.62,.60,.54),sat(foam));float rn=uWeather.w;if(rn>.02){vec2 q=p*2.2;vec2 i=floor(q);vec2 h=hash22(i);float t=fract(uCam.w*1.4+h.x);float r=length(fract(q)-.5-(h-.5)*.4);float rg=smoothstep(.05,.0,abs(r-t*.45))*(1.-t);N=normalize(N+vec3(rg*.5*rn*(1.-smoothstep(20.,70.,dist)),0,0));}
  float ro=mix(.045,.20,smoothstep(150.,5000.,dist));putSurf(a,N,mix(ro,.7,sat(foam)),0.,1.,0.,2.,0.,vec2(100.));}`;
