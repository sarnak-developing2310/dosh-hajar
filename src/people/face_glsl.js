// Faces drawn as vector curves in the fragment shader. Chart: u = distance round the face from the midline, v = height, both in head heights.
// Every number comes from one row of tFace (see looks.js: faceRow), so expressions, blinks and gaze blend smoothly and stay sharp at any size.
export const FACE_GLSL = `
uniform sampler2D tFace; // 14 texels per face
uniform mediump sampler2DArray tHairSh; // shadow of each hair style on the face
#define FT(i) texelFetch(tFace,ivec2(i,vRow),0)
float q4(vec3 m,float a,float b,float t){float s=1.-t;return a*s*s*s*s+4.*m.x*s*s*s*t+6.*m.y*s*s*t*t+4.*m.z*s*t*t*t+b*t*t*t*t;}
float d4(vec3 m,float a,float b,float t){float s=1.-t;return 2.*((m.x-a)*s*s*s+3.*(m.y-m.x)*s*s*t+3.*(m.z-m.y)*s*t*t+(b-m.z)*t*t*t);}
float cv(float d,float px){return clamp(d/px+.5,0.,1.);}
// tapered stroke from a to b, half width w at t=k, pointed at the ends
float stroke(vec2 p,vec2 a,vec2 b,float bend,float w,float px){vec2 d=b-a;float l=length(d);d/=l;vec2 q=p-a;float t=clamp(dot(q,d)/l,0.,1.);float y=dot(q,vec2(-d.y,d.x))-bend*4.*t*(1.-t);float ww=w*sqrt(max(1.-pow(abs(2.*t-1.),2.4),0.));float e=max(-dot(q,d),dot(q,d)-l);return cv(ww-abs(y),px)*cv(-e+px*.5,px)*min(1.,2.*ww/px+.15);}
struct Face{vec3 col;float shade;float det;}; // colour, painted shade 0..1, 1 = eye or line (keeps its own colour)

void over(inout Face f,vec3 c,float a){f.col=mix(f.col,c,a);f.det=max(f.det*(1.-a),a);}
void eye(vec2 p,float px,float side,inout Face f,vec3 skin){
  vec4 e0=FT(0),e1=FT(1),e2=FT(2),e3=FT(3),bA=FT(4),bB=FT(5);vec3 iris=FT(9).rgb,ink=FT(10).rgb;
  if(abs(p.x)>1.75||p.y>2.6||p.y<-1.3)return;
  float t=clamp((p.x+1.)*.5,0.,1.),ex=max(p.x-1.,0.);float a=e0.w,b=e1.w;
  float U=q4(e0.xyz,a,b,t),dU=d4(e0.xyz,a,b,t),L=q4(e1.xyz,a,b,t),dL=d4(e1.xyz,a,b,t);U+=ex*(e3.w>0.?.35*e3.w-.25:-.35);
  float su=1./sqrt(1.+dU*dU),sl=1./sqrt(1.+dL*dL);float inx=cv(1.-abs(p.x),px);
  float open=cv((U-p.y)*su,px)*cv((p.y-L)*sl,px)*inx;
  // lids and socket: a breath of warm shade between lash and fold
  float fold=.2+.05*p.x+.05*e3.w;float lid=smoothstep(U-.05,U+.02,p.y)*smoothstep(U+fold+.16,U+fold-.02,p.y)*smoothstep(-1.15,-.5,p.x)*smoothstep(1.3,.8,p.x);
  f.col*=mix(vec3(1),vec3(.93,.83,.82),lid*.75);f.col*=mix(vec3(1),vec3(.94,.86,.85),smoothstep(.34,.0,abs(p.y-L+.17))*smoothstep(-1.1,-.3,p.x)*smoothstep(1.15,.5,p.x)*(.35+.65*FT(8).z));
  if(open>.001){
    vec2 ic=vec2(e3.y,.03+e3.z);vec2 d=(p-ic)/vec2(e3.x,e3.x*1.12);float r=length(d),ip=px/e3.x;
    vec3 w=mix(vec3(.80,.80,.86),vec3(.985,.975,.965),smoothstep(-.02,-.42,p.y-U));w=mix(w,vec3(.93,.78,.74),smoothstep(-.72,-1.02,p.x)*.8);
    float an=atan(d.x,d.y);float ray=.5+.5*sin(an*21.+3.*sin(an*5.));
    vec3 lo=min(iris*2.1+vec3(.05,.03,.0),vec3(1)),hi=iris*.42;vec3 c=mix(lo,hi,smoothstep(-.78,.42,d.y));
    c*=mix(1.,.84+.3*ray,smoothstep(.36,.62,r)*smoothstep(1.,.8,r));c+=lo*.45*smoothstep(.5,.0,length((d-vec2(0,-.58))*vec2(.8,1.5)));
    c=mix(c,ink*.55,smoothstep(.70,.94,r)*.88);c=mix(c,ink*.32,cv(.40-r,max(ip,.10)));
    w=mix(w,c,cv(1.-r,max(ip,.04)));w*=mix(vec3(.62,.60,.72),vec3(1),smoothstep(-.04,-.26,(p.y-U)));
    vec2 h1=(p-ic-vec2(-.30*side*e3.x*1.1,.36*e3.x))/(e3.x*vec2(.30,.33));vec2 h2=(p-ic-vec2(.34*side*e3.x,-.42*e3.x))/(e3.x*.15);
    float hl=FT(9).w;w=mix(w,vec3(1.),cv(1.-length(h1),px/(e3.x*.3))*hl);w=mix(w,vec3(1.,.98,.96),cv(1.-length(h2),px/(e3.x*.15))*.8*hl);
    w=mix(w,ink*.45,smoothstep(.10,.34,px)*.86);over(f,w,open);} // a few pixels of eye: one dark almond, never a white patch
  // upper lash line: heavier towards the outer corner, tapering away
  float th=max(e2.w,px*.55)*(.42+.72*smoothstep(-.9,.55,p.x))*smoothstep(-1.1,-.82,p.x)*smoothstep(1.26,.98,p.x);
  float la=cv((p.y-U+.012)*su,px)*cv((U+th-p.y)*su,px)*step(-1.1,p.x)*step(p.x,1.26)*min(1.,th/px*1.2);
  if(e3.w>.4){la=max(la,stroke(p,vec2(.93,U*.0+b+.02),vec2(1.38,b+.36),.05,.055*e3.w,px));la=max(la,stroke(p,vec2(.66,q4(e0.xyz,a,b,.83)+.05),vec2(1.04,q4(e0.xyz,a,b,.83)+.37),.05,.045*e3.w,px));}
  over(f,mix(ink,ink*vec3(1.7,1.,.9)+vec3(.05,.01,.0),smoothstep(-.4,-1.,p.x)*.7+smoothstep(.95,1.2,p.x)*.6),la);
  // fold above, short line below
  float fd=abs(p.y-(U+fold+th*.55))*su;over(f,mix(skin*vec3(.48,.32,.30),ink,.25),cv(.022*bB.w+.004-fd,px)*smoothstep(-.78,-.35,p.x)*smoothstep(1.16,.8,p.x)*min(1.,bB.w*.05/px+.12)*step(.05,bB.w));
  float ld=abs(p.y-(L-.012))*sl;over(f,mix(skin*vec3(.45,.29,.28),ink,.45),cv(.026-ld,px)*smoothstep(-.45,.35,p.x)*smoothstep(1.04,.86,p.x)*min(1.,.055/px+.1)*.85);
  // brow
  float bt=(p.x-bB.x)/(bB.y-bB.x);if(bt>-.05&&bt<1.05){float s=clamp(bt,0.,1.);float y=mix(mix(bA.x,bA.y,s),mix(bA.y,bA.z,s),s)*1.;y=bA.x*(1.-s)*(1.-s)+2.*s*(1.-s)*(2.*bA.y-.5*(bA.x+bA.z))+bA.z*s*s;
    float w=max(bA.w,px*.42)*smoothstep(-.02,.14,bt)*(1.-pow(s,2.6))*(1.+.12*sin(p.x*31.+p.y*17.)*smoothstep(.5,.0,s));over(f,mix(FT(10).rgb,FT(10).rgb*1.35+.02,.25),cv(w-abs(p.y-y),px*1.15)*min(1.,w*2./px)*bB.z);}
}

Face face(vec2 q,vec3 skin,vec3 light){ // q: chart, light: key light in head space
  Face f=Face(skin,1.,0.);float px=length(fwidth(q))*.75;vec4 e2=FT(2),m0=FT(6),m1=FT(7),x=FT(8);float au=abs(q.x),sd=q.x<0.?-1.:1.;
  if(q.y>.86||au>.62)return f;
  // warmth: cheeks, nose, ears stay a little redder than the forehead
  f.col*=mix(vec3(1),vec3(1.05,.80,.78),(x.x*.55)*exp(-dot((vec2(au,q.y)-vec2(.215,.335))/vec2(.075,.05),(vec2(au,q.y)-vec2(.215,.335))/vec2(.075,.05))));
  f.col*=mix(vec3(1),vec3(1.02,.90,.88),.55*exp(-pow(length((q-vec2(0,.295))/vec2(.04,.035)),2.)));
  // stubble or shaved shadow
  float jaw=smoothstep(.30,.20,q.y-au*.38+.02)*smoothstep(.0,.03,q.y);float mus=exp(-pow(length((q-vec2(0,.232))/vec2(.085,.018)),2.));{float sb=x.w*max(jaw*.7,mus)*smoothstep(.0,.05,abs(q.y-.186)+.02);if(FT(12).z>.5){float g=fract(sin(dot(floor(q*vec2(150.,190.)),vec2(12.9,78.2)))*43758.5);f.col=mix(f.col,vec3(.60,.57,.55),sb*(.16+.42*step(.66,g)*smoothstep(.006,.002,px)));}else f.col=mix(f.col,f.col*vec3(.70,.70,.76),sb);}
  // painted nose shade falls on the side away from the light
  float ls=clamp(light.x*3.,-1.,1.);vec2 n=vec2(q.x*sign(ls+1e-4)*-1.,q.y);float ns=cv(n.x-.003,px)*cv(.043-n.x-max(n.y-.288,0.)*.60,px)*cv(n.y-.268+n.x*.10,px);f.shade=min(f.shade,1.-ns*abs(ls)*x.y);
  float hl=FT(12).y;if(hl>.5){vec2 h=(q-vec2(-.42,.30))/vec2(.84,.60);if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.)f.shade=min(f.shade,1.-smoothstep(.35,.65,texture(tHairSh,vec3(h,hl-1.)).r));}
  // underside of the nose and one soft line for the nostrils
  vec3 li=skin*vec3(.50,.31,.29);float ny=.262+.35*au*au*10.;over(f,li,stroke(vec2(au,q.y),vec2(.012,.2655),vec2(.036,.2725),-.0025,.0042,px)*.72*x.y);
  over(f,li,stroke(q,vec2(-.012,.258),vec2(.012,.258),-.002,.003,px)*.35*x.y);
  // lines of age: nose to mouth, under the eyes, forehead
  if(x.z>.01){float w=x.z;vec2 r=vec2(au,q.y);over(f,li,stroke(r,vec2(.052,.285),vec2(.118,.178),.012,.0042,px)*.75*w);over(f,li,stroke(r,vec2(.09,.395),vec2(.215,.378),-.012,.003,px)*.6*w);over(f,li,stroke(q,vec2(-.13,.70),vec2(.13,.70),.008,.0028,px)*.5*w);over(f,li,stroke(q,vec2(-.10,.745),vec2(.10,.745),.007,.0024,px)*.4*w);over(f,li,stroke(r,vec2(.292,.50),vec2(.34,.525),.004,.0026,px)*.6*w);over(f,li,stroke(r,vec2(.292,.485),vec2(.342,.475),-.004,.0026,px)*.6*w);}
  // eyes: chart turned into eye units, x runs from the inner to the outer corner
  {vec2 p=(vec2(au,q.y)-e2.xy)/e2.z;eye(p,px/e2.z,sd,f,skin);}
  // mouth
  {float W=m0.y;vec2 p=(q-vec2(m1.w*.02,m0.x))/W;float mp=px/W;if(abs(p.x)<1.25&&abs(p.y)<1.7){float ax=min(abs(p.x),1.);float arch=pow(max(1.-ax*ax,0.),.62);float base=m0.z*(ax*ax-.35)+m1.x*.10*(cos(p.x*6.2831853*.72)*exp(-ax*ax*2.6))-.0+m1.w*p.x*.12;float op=m0.w;
    float yu=base+op*.36*arch,yl=base-op*1.12*arch;float px2=mp;float e=cv(1.-abs(p.x),mp);
    // lips: slightly deeper than the skin
    vec3 lip=FT(11).rgb;float lf=FT(11).w;float up=cv(yu+(.17+.10*m1.x)*arch*lf-p.y,mp)*cv(p.y-yu,mp),lw=cv(p.y-yl+.26*pow(max(1.-ax*ax*1.12,0.),.7)*lf,mp)*cv(yl-p.y,mp);f.col=mix(f.col,lip*.86,up*e*min(1.,lf));f.col=mix(f.col,lip,lw*e*min(1.,lf)*.9);
    if(op>.01){float in1=cv(yu-p.y,mp)*cv(p.y-yl,mp)*e;vec3 c=vec3(.36,.10,.12);c=mix(c,vec3(.80,.38,.38),cv(1.-length((p-vec2(0,yl-.02))/vec2(.62,.42*op+.05)),mp*2.));float tb=cv(p.y-(yu-m1.y*.36*min(op*1.4,1.)),mp);c=mix(c,vec3(.97,.95,.92),tb*step(.02,m1.y));if(m1.z>.5){float tx=m1.z<1.5?.20:-.13,tw=m1.z<1.5?.05:.10;float gap=m1.z<1.5?cv(tw-abs(p.x-tx)-max(yu-.05-p.y,0.)*0.-(p.y-(yu-m1.y*.36))*.55,mp):cv(tw-abs(p.x-tx),mp);c=mix(c,vec3(.36,.10,.12),gap*tb);}over(f,c,in1);}
    vec3 ln=mix(skin*vec3(.40,.20,.20),vec3(.20,.07,.08),.45);float w=.030+.030*smoothstep(.55,1.,ax)+.022*exp(-ax*ax*9.);w=max(w,mp*.32)*(1.-smoothstep(.97,1.13,abs(p.x)));float dd=min(abs(p.y-yu),op>.03?abs(p.y-yl)+.012:9.);over(f,ln,cv(w-dd,mp)*min(1.,2.4*w/mp)*step(abs(p.x),1.13));
    float s2=stroke(p,vec2(-.30,base-op*1.12-.33),vec2(.30,base-op*1.12-.33),-.03,.030,mp);f.col=mix(f.col,f.col*vec3(.80,.62,.60),s2*.8);}}
  {float sd2=FT(12).w;if(sd2>.5){vec2 r=(q-vec2(.041,.276))/.0085;over(f,vec3(.35,.36,.42),cv(1.25-length(r),px/.0085));over(f,vec3(.95,.97,1.),cv(.85-length(r),px/.0085));}}
  // marks: 1 red bindi, 2 small black, 3 sindoor in the parting, 4 clay smudge, 5 tilak
  float mk=FT(12).x;if(mk>.5){vec3 mc=FT(13).rgb;if(mk<2.5)over(f,mc,cv((mk<1.5?.019:.010)-length(q-vec2(0,.605)),px));else if(mk>3.5&&mk<4.5){vec2 r=(q-vec2(.235,.30))*mat2(.94,.34,-.34,.94);over(f,mc,.8*cv(.012+.004*sin(r.x*160.)-abs(r.y),px*1.5)*cv(.045-abs(r.x),px*2.));}else if(mk>4.5)over(f,mc,cv(.007-abs(q.x),px)*cv(.05-abs(q.y-.655),px));}
  return f;}
`;
