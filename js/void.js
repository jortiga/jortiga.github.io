// Void Runner: one low, fast flight over an endless sea. the light starts at the visitor's own clock. hold a side of the screen to steer
(()=>{'use strict'
const{$,$$,clamp,ease,mix,story,still,tall,base,show}=Kit,root=document.documentElement,sec=$('#top'),cv=$('#lens'),N=7,at=p=>p*N,TAU=6.28318
const IN=[[0,0],[.75,1],[2,2.2],[3.2,3.4],[5.1,5.3],[6.3,6.46]],OUT=[[.42,.62],[1.65,1.85],[2.9,3.05],[4.05,4.2],[5.95,6.1],null]
const st=story(sec,(k,p)=>{const q=at(p);return[k?ease(...IN[k],q):1,OUT[k]?ease(...OUT[k],q):0]})
const gl=cv.getContext('webgl2',{antialias:!tall(),alpha:false,powerPreference:'high-performance'});if(!gl){root.classList.add('ready','flat');return}

/* ---------- shaders */
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform vec4 V;uniform vec3 cam;uniform vec2 roll;uniform float T,D,zj,night,path[20];uniform vec3 cTop,cMid,cHz,cDeep,cShal,cSun;uniform vec3 sun;
const float ZN=.5,ZF=900.;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
// V = focal, aspect, where the vanishing point sits. everything leans together when the jet banks
vec4 P(vec3 p){vec3 q=p-cam;float z=q.z;vec2 s=mat2(roll.x,roll.y,-roll.y,roll.x)*(q.xy*V.x);return vec4(s.x/V.y+V.z*z,s.y+V.w*z,(ZF+ZN)/(ZF-ZN)*z-2.*ZF*ZN/(ZF-ZN),z);}
// a rough sea: sharp crests, wide troughs. gives height and slope. fr*z*z drops the waves too fine to see out there
vec3 sea(vec2 p,int n,float z){float fr=.34,w=1.,s=0.,W=0.,a=.5;vec2 g=vec2(0);for(int i=0;i<n;i++){vec2 d=vec2(sin(a),cos(a));float x=dot(d,p)*fr+T*(1.1+fr*.45)+float(i)*1.7,e=exp(sin(x)-1.),c=e*cos(x),k=fr*z*z*.0011,f=1./(1.+k*k);p-=d*c*w*.42;s+=mix(.46,e,f)*w;g+=d*c*fr*w*f;W+=w;w*=.8;fr*=1.27;a+=2.13;}return vec3(s,g)/W;}
const float AMP=1.7;
float trail(float z){float i=clamp((zj-z)*2.,0.,18.),f=fract(i);int k=int(i);return mix(path[k],path[k+1],f);}
vec3 sky(vec2 q){float e=max(q.y,0.);vec3 c=mix(cHz,cMid,smoothstep(0.,.42,e));c=mix(c,cTop,smoothstep(.25,1.15,e));float d=length((q-sun.xy)*vec2(1.,1.35));c+=cSun*(.32*exp(-d*3.2)+.5*exp(-d*13.));return c;}`
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,HEAD+vs],[gl.FRAGMENT_SHADER,HEAD+fs]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x)+s.slice(HEAD.length,HEAD.length+80));gl.attachShader(p,x)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n)}return{p,u}}

// the sky and the obelisk
const SKY=prog(`out vec2 q;void main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0,1);q=vec2((v.x-V.z)*V.y,v.y-V.w);}`,`
in vec2 q;out vec4 o;uniform vec4 ob;uniform float px;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){vec2 d=mat2(roll.x,-roll.y,roll.y,roll.x)*q/V.x;vec3 c=sky(d);float w=1.-night;
 // long thin clouds, and stars when it is dark enough
 float k=fbm(vec2(d.x*1.6+T*.006,d.y*7.+2.));c=mix(c,mix(cHz,cSun+cHz*.5,.35)*1.05,smoothstep(.5,.85,k)*smoothstep(.02,.2,d.y)*(1.-smoothstep(.4,.95,d.y))*.38*(.25+.75*w));
 {vec2 g=d*46.,i=floor(g),f=fract(g)-.5;float r=h1(i);c+=vec3(.75,.88,1.)*night*step(.86,r)*smoothstep(.1,.0,length(f-(vec2(h1(i+3.),h1(i+9.))-.5)*.7))*(.35+.65*sin(T*1.7+r*90.)*sin(T*1.7+r*90.))*smoothstep(.02,.3,d.y);}
 // the obelisk: ob = where, how tall, how far the markings have lit, the eruption
 vec2 p=vec2(d.x-ob.x,d.y)/ob.y;float ax=abs(p.x),u=1.-clamp(p.y,0.,1.),hw=.07+.08*u+.17*u*u*u;hw+=(ns(vec2(p.y*26.,p.x>0.?3.:9.))-.5)*.022*(.4+u)+(floor(ns(vec2(p.y*7.,p.x>0.?5.:1.))*4.)/4.-.4)*.02*u;hw*=1.-smoothstep(.93,1.,p.y);float e=px/ob.y,in0=smoothstep(e,-e,ax-hw)*step(p.y,1.);
 if(p.y<1.2&&ax<.6){float face=p.x<-.02+.03*sin(p.y*9.)?.62:1.,str=fbm(vec2(p.x*40.,p.y*7.))*.7+fbm(p*vec2(16.,60.))*.45;vec3 rock=mix(vec3(.42,.27,.24)*(cHz*.8+.2),vec3(.018,.045,.085),night)*face*(.45+str*.8);rock=mix(rock,cHz,(.42-.3*night)*(.45+.55*u));c=mix(c,rock,in0);}
 float cy=clamp(1.-ax*3.,0.,1.),l=seg(p,vec2(0,0),vec2(0,.99)),m=1e3;vec2 a=vec2(ax,p.y);m=min(m,seg(a,vec2(0,.35),vec2(.055,.26)));m=min(m,seg(a,vec2(.055,.26),vec2(.094,.12)));m=min(m,seg(a,vec2(.094,.12),vec2(.112,.0)));m=min(m,seg(a,vec2(.05,.95),vec2(.078,.5)));m=min(m,seg(a,vec2(.078,.5),vec2(.115,.43)));m=min(m,seg(a,vec2(.115,.43),vec2(.138,.29)));m=min(m,seg(a,vec2(.138,.29),vec2(.18,.2)));m=min(m,seg(a,vec2(.18,.2),vec2(.2,.08)));
 float lit=smoothstep(ob.z*1.15+.0,ob.z*1.15-.12,p.y),line=min(l*.8,m),gl=(.0000105/(line*line+.0000035)+.0016/(line+.012))*(lit*(.35+.9*ob.z)+.05+.1*night)*(.85+.15*sin(T*9.+p.y*30.));gl*=in0*.9+.1*step(0.,p.y);
 vec3 cy3=vec3(.28,.86,1.);c+=cy3*gl*(.5+.5*night)+vec3(1.)*smoothstep(.75,2.4,gl)*.7;
 // the line of light that always stands on its tip
 float up=abs(d.x-ob.x),er=ob.w*(1.-ob.w)*4.;if(d.y>ob.y*.97){float t=.0012+.006*er;c=mix(c,mix(vec3(1.,.95,.9),vec3(.7,.95,1.),night),smoothstep(t+px*1.4,t,up)*(.5+.5*night+.5*er));c+=cy3*exp(-up*(70.-50.*er))*(.1+.35*night*ob.z+er*1.2)*smoothstep(ob.y*.96,ob.y*1.12,d.y);}
 // it erupts: a white ring thrown out from the tip
 if(ob.w>0.&&ob.w<1.){float r=length(d-vec2(ob.x,ob.y)),R=ob.w*.85,g=(1.-ob.w);c+=mix(cy3,vec3(1.),.45)*(exp(-pow((r-R)*(16.-8.*ob.w),2.))*g*1.1+exp(-r*(5.+8.*ob.w))*g*1.6);}
 c+=(h1(gl_FragCoord.xy+T)-.5)*.018;o=vec4(c,1);}`)

// the sea
const SEA=prog(`in vec2 a;out vec3 w;void main(){float z=2.*pow(300.,a.y),x=cam.x+(a.x*1.3-V.z)*V.y/V.x*z;vec2 p=vec2(x,z+D);float h=(sea(p,7,z).x-.46)*AMP*(1.-smoothstep(120.,420.,z));w=vec3(x,h,z);gl_Position=P(w);}`,`
in vec3 w;out vec4 o;uniform vec4 ob;uniform vec4 glint[6];uniform float wake;
void main(){float z=w.z;vec2 p=vec2(w.x,z+D);vec3 s=sea(p,15,z);float fine=1./(1.+z*z*.004);vec2 m1=p*4.3+T*vec2(.7,-.4),m2=p*mat2(6.2,3.1,-3.1,6.2)-T*.9;vec2 rip=(vec2(ns(m1),ns(m1+31.))+vec2(ns(m2),ns(m2+17.))*.7-.85)*.34*fine;vec3 n=normalize(vec3(-s.y*AMP*1.25+rip.x,1.,-s.z*AMP*1.25+rip.y)),v=normalize(w-cam),r=reflect(v,n);r.y=abs(r.y)+.02;float d0=dot(-v,n),c0=sqrt(d0*d0+.018),fr=.03+.97*pow(1.-c0,5.);
 vec2 q=r.xy/max(r.z,.15);vec3 rf=sky(q*vec2(1.,.8));
 float lift=smoothstep(.3,.9,s.x);vec3 body=mix(cDeep,cShal,clamp(lift*.75+c0*c0*.75-.06,0.,1.));vec3 c=mix(body,rf,clamp(fr*1.05,0.,.92));
 vec3 S=normalize(vec3(sun.xy,1.));float g=max(dot(r,S),0.);float hs=smoothstep(.1,.5,sun.y);float dots=smoothstep(.52,.86,ns(p*vec2(17.,11.)+T*.6))*fine+.35*(1.-fine);c+=cSun*(pow(g,mix(300.,420.,hs))*(dots*1.5+.2)*mix(1.,.6,hs)+pow(g,40.)*mix(.13,.06,hs));
 // the obelisk's light on the water, and that of every beam
 float oy=abs(q.x-ob.x);c+=vec3(.2,.75,1.)*exp(-oy*oy*90.)*(.1*night+.5*ob.z*(.35+.65*night)+ob.w*(1.-ob.w)*3.)*smoothstep(4.,60.,z)*fr*1.5;
 for(int i=0;i<6;i++)if(glint[i].w>0.){vec3 b=glint[i].xyz;float dx=(w.x-b.x)-(q.x)*max(b.z-z,0.)*.6,k=exp(-dx*dx*(2.6/(1.+z*.03)))*smoothstep(b.z+1.5,b.z-1.,z)*exp(-(b.z-z)*.045);c+=vec3(.35,.85,1.)*k*glint[i].w*(.12+fr*1.4);}
 // white water: on the crests, and the long trail behind the jet
 vec3 white=mix(cHz,vec3(1.),.45)*(.3+.75*(1.-night));float fo=fbm(p*vec2(2.2,1.5)+s.yz*1.4),cr=smoothstep(.70,.98,s.x+(fo-.5)*.55)*smoothstep(90.,20.,z);c=mix(c,white,cr*.55);
 if(z<zj+2.5){float bk=zj-z,dx=abs(w.x-trail(z)-(fo-.5)*.5),wd=.2+bk*.13,f=smoothstep(wd,wd*.25,dx),t=fbm(p*vec2(5.4,3.4)+vec2(0,-T*.8));f*=smoothstep(.40+.02*bk,.56+.02*bk,t+f*.2)*smoothstep(-.4,.6,bk);c=mix(c,white*(.72+.75*t)+vec3(.22,.07,0.)*exp(-abs(bk)*1.4),f*.92*wake);c+=vec3(1.,.42,.1)*exp(-abs(bk)*1.2)*exp(-dx*dx*2.2)*.4*wake;}
 c=mix(c,cHz,(1.-exp(-z*.0052))*(.9-.22*night));o=vec4(c+(h1(gl_FragCoord.xy+T)-.5)*.016,1);}`)

// ancient stone pillars
const PIL=prog(`in vec3 m;in vec4 a,b;uniform float off,part;out vec3 w;flat out vec4 k;out float hh;
void main(){float ax=a.x-cam.x;ax+=(ax<0.?-1.:1.)*max(0.,part*11.-abs(ax));float v=m.y,H=a.z,s=b.z,g=m.x*6.2832,drum=floor(v*8.+s*3.),rr=a.w*(1.05-.3*v)*(.84+.3*h1(vec2(drum,s*91.)))*(1.+.16*sin(g*3.+s*40.+v*5.)+.1*sin(g*5.-s*20.));if(b.w<.4)rr*=1.+.55*smoothstep(.88,.9,v);else rr*=1.-.45*smoothstep(.7,1.,v);rr*=m.z;
 float y=mix(-2.2,H,v)+(v>.99?sin(g+s*30.)*a.w*.55*m.z:0.);w=vec3(cam.x+ax+cos(g)*rr+b.x*v*v*H,y,a.y-off+sin(g)*rr+b.y*v*H);k=b;hh=H;float nz=a.y-off-a.w*2.-abs(b.y)*H;gl_Position=nz<1.1?vec4(9):P(w);}`,`
in vec3 w;flat in vec4 k;in float hh;out vec4 o;void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w))),v=normalize(w-cam);if(dot(n,v)>0.)n=-n;vec3 S=normalize(vec3(sun.xy,.55));float df=max(dot(n,S),0.),up=n.y*.5+.5,s=ns(vec2(w.x*2.+w.z*2.,w.y*5.)+k.z*50.)*.6+ns(vec2(w.x+w.z,w.y)*9.)*.4,rim=pow(1.-max(dot(-v,n),0.),2.5);
 vec3 al=vec3(.5,.3,.22)*(.45+.8*s),c=al*(cMid*.36*up+cHz*.22+cSun*df*.9)*(1.-.72*night);
 // at night the stones glow
 float vein=smoothstep(.055,.0,abs(ns(vec2(w.x*1.1+w.z*1.3,w.y*1.6)+k.z*70.)-.5))*smoothstep(.35,.6,ns(vec2(w.y*.7,k.z*20.)));c+=vec3(.12,.62,.8)*night*(rim*.55+vein*.5+.035);
 float lit=step(.62,k.z)*(.35+.65*night),st=hh*.155,ry=abs(fract(w.y/st+.2)-.5)*st,ring=smoothstep(.1+.02*hh*.2,.03,ry);c=mix(c,vec3(.78,.98,1.),ring*lit)+vec3(.1,.55,.75)*lit*exp(-ry*2.6)*.5;
 float ft=smoothstep(.62,-.05,w.y+(s-.5)*1.1);c=mix(c,mix(cHz,vec3(1.),.4)*(.3+.5*(1.-night)),ft*.5);c*=mix(.62,1.,smoothstep(.2,2.6,w.y));
 float z=w.z;c=mix(c,cHz,1.-exp(-z*.0066));o=vec4(c,1.);}`)

// lights: soft glows, beams, engine fire, sparks of spray, thin lines of speed
const GLOW=prog(`in vec4 a,b;in vec2 c;out vec2 u;flat out vec4 k;out float f;void main(){vec2 v=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)*2.-1.;u=v;k=b;f=c.y;vec3 p=vec3(a.x+v.x*a.w,a.y+v.y*c.x,a.z);gl_Position=p.z<.6?vec4(9):P(p);}`,`
in vec2 u;flat in vec4 k;in float f;out vec4 o;void main(){float r=length(u),g;if(f<.5)g=pow(max(1.-r,0.),2.4);else if(f<1.5)g=exp(-u.x*u.x*34.)*1.2+exp(-u.x*u.x*900.)*2.;else if(f<2.5){float y=.5-u.y*.5,wd=.16+.5*y;g=exp(-pow(u.x/wd,2.)*3.)*pow(max(1.-y,0.),1.7)*smoothstep(-.02,.09,y)*(.8+.4*ns(vec2(u.x*5.,y*7.+T*16.)));}else{g=pow(max(1.-r,0.),4.)*2.+max(0.,1.-abs(u.x)*18.)*max(0.,1.-abs(u.y))+max(0.,1.-abs(u.y)*18.)*max(0.,1.-abs(u.x));}
 vec3 c=k.rgb*g*k.a;c+=vec3(1.)*smoothstep(1.,2.6,g)*k.a*.6;o=vec4(c,0.);}`)
const DROP=prog(`uniform float dens,boost;out float al;out vec3 tint;flat out float sd;void main(){float i=float(gl_VertexID);sd=i*3.7;float r=h1(vec2(i,1.7)),r2=h1(vec2(i,5.1)),r3=h1(vec2(i,9.3)),l=fract(r+T*(1.1+r2*.5)*(1.+boost*.6)),z=zj-.1-l*(zj-.7),s=sign(r3-.5),x=trail(z)+s*(.12+r2*.3+l*(.4+r3*.9)),y=.05+(1.+2.*r2)*l*(1.25-l*1.15)*(.55+.45*boost)+(sea(vec2(x,z+D),4,z).x-.46)*AMP;gl_Position=P(vec3(x,y,z));gl_PointSize=min(120.,(.02+.2*r3*r3*r3+.16*l*r2)*dens/z);al=(1.-l)*smoothstep(0.,.08,l)*(.3+.6*r2);tint=mix(mix(cHz,vec3(1),.55)*(.42+.62*(1.-night)),vec3(1.,.62,.3),exp(-l*9.)*.8);}`,`
in float al;in vec3 tint;flat in float sd;out vec4 o;void main(){vec2 u=gl_PointCoord*2.-1.;float g=smoothstep(1.,.1,dot(u,u)+(fbm(u*2.6+sd)-.5)*1.7)*al*(.45+.8*ns(u*4.+sd));o=vec4(tint*g,g);}`)
const LINE=prog(`uniform float boost;out float al;void main(){int i=gl_VertexID/2;float e=float(gl_VertexID%2),f=float(i),r=h1(vec2(f,2.)),R=90.,z0=mod(r*R*7.-D*1.25,R)+1.5,a=h1(vec2(f,8.))*6.283,d=3.+h1(vec2(f,4.))*11.;vec3 p=vec3(cam.x+cos(a)*d*1.3,2.8+abs(sin(a))*d*.8,z0+e*(3.+7.*boost));al=(.12+.4*boost)*smoothstep(R,R*.4,z0)*(1.-e*.6);gl_Position=P(p);}`,`in float al;out vec4 o;void main(){o=vec4(mix(cHz,vec3(1),.7)*al,al);}`)
const RIB=prog(`uniform float side,wide,y0;uniform vec4 col;out float al;void main(){int i=gl_VertexID/2;float e=float(gl_VertexID%2)*2.-1.,z=zj-.15-float(i)*(zj-.8)/17.,b=(zj-z)/zj;vec3 p=vec3(trail(z)+side*(1.+.12*b),mix(y0,y0*.55,b),z);p.x+=e*wide*(.5+b*.2);al=smoothstep(0.,.12,b)*(1.-.35*b);gl_Position=P(p);}`,`uniform vec4 col;in float al;out vec4 o;void main(){float a=al*col.a;o=vec4(col.rgb*a,a);}`)
// flat pictures: the jet, its ghost, and the gate
const CARD=prog(`uniform vec4 at;uniform vec3 rot;out vec2 u;void main(){vec2 v=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5);u=v;vec2 l=(v-vec2(.5,rot.z))*vec2(at.w,at.w*rot.y);float c=cos(rot.x),s=sin(rot.x);l=mat2(c,s,-s,c)*l;gl_Position=P(vec3(at.x+l.x,at.y+l.y,at.z));}`,`
in vec2 u;out vec4 o;uniform sampler2D s;uniform float mode,al,charge;uniform vec4 at;uniform vec3 rot;
void main(){if(mode<.5){vec4 c=texture(s,vec2(u.x,1.-u.y),-.6);float lu=dot(c.rgb,vec3(.3,.59,.11));vec3 day=c.rgb*1.3+cHz*c.a*.1+cSun*.13*smoothstep(.1,.5,lu);o=vec4(mix(day,c.rgb*1.08,night),c.a)*al;return;}
 if(mode<1.5){vec4 c=texture(s,vec2(u.x,1.-u.y),-.4);float e=c.a-texture(s,vec2(u.x,1.-u.y)+vec2(.006,.012)).a,lu=dot(c.rgb,vec3(.3,.59,.11));vec3 g=vec3(.3,.88,1.)*(c.a*(.16+lu*1.1)+abs(e)*1.2)*(.82+.18*sin(u.y*160.+T*9.));o=vec4(g,c.a*.12)*al;return;}
 // the gate: a stone arch with light in its edge. mode 3 has the real game inside
 vec2 sz=vec2(at.w,at.w*rot.y),p=(u-vec2(.5,0.))*sz,in2=vec2(at.w*.5-1.05,sz.y-1.05);float R=in2.x;vec2 q=vec2(abs(p.x),p.y-(in2.y-R));float d=q.y>0.?length(q)-R:q.x-R;
 float st=smoothstep(0.,.06,d)*smoothstep(.62,.54,d),n=ns(p*3.)*.6+ns(p*9.)*.4;vec3 rock=mix(vec3(.4,.25,.2)*(cHz*.6+.2),vec3(.03,.07,.11),night)*(.5+.8*n);float ln=abs(d-.03),gw=(.012/(ln*ln*6.+.012))+.22*exp(-abs(d)*3.)*smoothstep(1.05,.4,abs(d));
 vec4 c=vec4(rock,1.)*st;c.rgb+=vec3(.35,.9,1.)*gw*(.55+.45*night)*(.9+.1*sin(T*7.+p.y*3.))*smoothstep(1.05,.55,d);
 if(d<.03&&mode>2.5){float k=in2.x*2.;vec2 t=vec2(p.x/k+.5,(p.y-charge)/(k*16./9.)+.53);vec3 g=texture(s,vec2(t.x,1.-t.y)).rgb;c=mix(vec4(g,1.),c,smoothstep(-.02,.03,d));c.rgb+=vec3(.35,.9,1.)*gw*.6;}
 {vec2 g=vec2(at.x+p.x,at.z+D);float h=(sea(g,6,at.z).x-.46)*AMP,y=at.y+p.y-h+(fbm(g*vec2(4.,0.)+vec2(0,p.y*3.-T*2.))-.5)*.5;c.rgb=mix(c.rgb,mix(cHz,vec3(1.),.5)*(.4+.6*(1.-night))*c.a,smoothstep(.34,-.02,y)*.8*step(.2,c.a));}
 o=c*al;}`)

/* ---------- shapes */
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b},vao=()=>{const v=gl.createVertexArray();gl.bindVertexArray(v);return v},attr=(p,n,s,st,o,d)=>{const l=gl.getAttribLocation(p.p,n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,st,o);if(d)gl.vertexAttribDivisor(l,d)}
const none=vao(),NX=tall()?90:160,NZ=tall()?170:230,seaV=vao();{const v=new Float32Array((NX+1)*(NZ+1)*2),x=new Uint32Array(NX*NZ*6);let i=0,j=0;for(let z=0;z<=NZ;z++)for(let q=0;q<=NX;q++){v[i++]=q/NX*2-1;v[i++]=z/NZ}for(let z=0;z<NZ;z++)for(let q=0;q<NX;q++){const a=z*(NX+1)+q,b=a+NX+1;x.set([a,a+1,b,b,a+1,b+1],j);j+=6}buf(v);attr(SEA,'a',2,8,0);buf(x,gl.ELEMENT_ARRAY_BUFFER)}
const SD=11,RG=16,pilV=vao();let pilN=0;{const v=[],x=[];for(let r=0;r<=RG+1;r++)for(let s=0;s<=SD;s++)v.push(s/SD,Math.min(1,r/RG),r>RG?0:1);for(let r=0;r<=RG;r++)for(let s=0;s<SD;s++){const a=r*(SD+1)+s,b=a+SD+1;x.push(a,b,a+1,b,b+1,a+1)}pilN=x.length;buf(new Float32Array(v));attr(PIL,'m',3,12,0);buf(new Uint16Array(x),gl.ELEMENT_ARRAY_BUFFER)}
const ROW=8.5,ROWS=30,PER=tall()?9:13,pil=new Float32Array(ROWS*PER*8),pilB=buf(pil,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);attr(PIL,'a',4,32,0,1);attr(PIL,'b',4,32,16,1)
const glowV=vao(),GL=new Float32Array(48*10),glowB=buf(GL,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);attr(GLOW,'a',4,40,0,1);attr(GLOW,'b',4,40,16,1);attr(GLOW,'c',2,40,32,1)
let gn=0;const glow=(x,y,z,w,h,c,a,type)=>{if(gn<48)GL.set([x,y,z,w,...c,a,h,type],gn++*10)}
const rnd=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)}
let row0=null,near=[];const plant=D=>{const r0=Math.floor(D/ROW);if(r0===row0)return;row0=r0;near=[];for(let r=0;r<ROWS;r++){const R=r0+r;for(let j=0;j<PER;j++){const s=rnd(R,j),wide=j<3?15:j<6?52:180,x=(rnd(R,j+20)-.5)*2*wide,z=R*ROW+rnd(R,j+40)*ROW-r0*ROW,h=(3.2+rnd(R,j+60)**1.7*(j<3?11:15)),rad=.42+rnd(R,j+80)*.62+(h>10?.3:0),k=(r*PER+j)*8;let X=x;
  // the first three of a row stand near the flight path: never two at once, and the start is clear
  if(j<3&&(j!==R%3||R%2||R<5))X=(x<0?-1:1)*(17+Math.abs(x)*1.6);pil.set([X,z,h,rad,(rnd(R,j+11)-.5)*.3,(rnd(R,j+12)-.5)*.2,s,rnd(R,j+13)],k);if(Math.abs(X)<16)near.push({x:X,wz:r0*ROW+z,rad,h,lit:s>.62})}}
 gl.bindBuffer(gl.ARRAY_BUFFER,pilB);gl.bufferSubData(gl.ARRAY_BUFFER,0,pil)}

/* ---------- the light, hour by hour. taken from the game's own clip */
const C=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**1.12),PAL=[[0,'#02030d','#07143c','#0d2f63','#01030b','#05283a','#3f7fc0',-.9,.16,1],[4.6,'#040716','#13204f','#2f4674','#04081a','#0b3547','#6f8fd0',-.9,.12,.85],[6.4,'#24387e','#a5749c','#ffc79a','#1a2547','#157583','#ff9d62',-.62,.05,.06],[9,'#1b4f9a','#4f90c4','#d5e3e4','#0c2c55','#0b7f8d','#fff0cc',-.7,.5,0],[15,'#174b98','#4588c0','#cfe0e2','#0b2a56','#0a8492','#fff2d2',-.6,.62,0],[18.4,'#22357f','#ab6277','#f7b877','#271b3d','#0a7680','#ffa050',-.55,.06,.05],[20,'#160f45','#6d2c79','#ee8850','#170d2b','#0f4a62','#ff7a48',-.6,.02,.4],[21.8,'#050820','#1a1e58','#3a3a78','#050716','#08303f','#7f78c8',-.8,.1,.88]].map(r=>[r[0],...r.slice(1,7).map(C),r[7],r[8],r[9]])
const light=h=>{h=((h%24)+24)%24;let i=PAL.length-1;while(i>0&&PAL[i][0]>h)i--;const a=PAL[i],b=PAL[(i+1)%PAL.length],n=(b[0]-a[0]+24)%24,k=clamp(((h-a[0]+24)%24)/n),m=(x,y)=>x.map((v,j)=>mix(v,y[j],k));return{c:[1,2,3,4,5,6].map(j=>m(a[j],b[j])),sun:[mix(a[7],b[7],k),mix(a[8],b[8],k)],night:mix(a[9],b[9],k)}}
const now=new Date,own=+(new URLSearchParams(location.search).get('h')??now.getHours()+now.getMinutes()/60),SET=18.45,gap=((SET-own)%24+24)%24,sweep=gap<9?gap+24:gap

/* ---------- pictures */
let jet=null;{const i=new Image;i.onload=()=>i.decode().catch(()=>{}).then(()=>{gl.activeTexture(gl.TEXTURE2);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);jet=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,jet);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);root.classList.add('ready')});i.src=base+'img/voidrunner/jet.webp'}
let reel=null;const film=()=>{const c=Kit.clip('voidrunner');if(!c.img)return null;reel??=Kit.moving(gl,c,gl.TEXTURE3);return reel.step()}

/* ---------- hands: hold a side to steer, both to boost */
const down=new Map,keys=new Set;let steer=0,boost=0,touched=-99;const pin=$('.pin'),box=$('.clock')
pin.addEventListener('pointerdown',e=>{if(e.target.closest('a,button,input,.clock'))return;down.set(e.pointerId,e.clientX<innerWidth/2?-1:1)});for(const k of['pointerup','pointercancel'])addEventListener(k,e=>down.delete(e.pointerId));addEventListener('blur',()=>{down.clear();keys.clear()})
addEventListener('keydown',e=>{if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!/INPUT/.test(document.activeElement?.tagName)&&st.seen){keys.add(e.key==='ArrowLeft'?-1:1)}});addEventListener('keyup',e=>keys.delete(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0))
pin.addEventListener('contextmenu',e=>{if(e.pointerType==='touch')e.preventDefault()})

/* ---------- the clock you can turn */
const dial=$('.clock input'),face=$('.clock output'),fmt=h=>{h=((h%24)+24)%24;const m=Math.floor(h*60+.5)%1440;return`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};let mine=null
dial.oninput=()=>{mine=dial.value/60};for(const b of $$('.clock button'))b.onclick=()=>{mine=+b.dataset.h}

/* ---------- flying */
const wave=(x,z,T)=>{let fr=.34,w=1,s=0,W=0,a=.5;for(let i=0;i<5;i++){const dx=Math.sin(a),dz=Math.cos(a),k=(dx*x+dz*z)*fr+T*(1.1+fr*.45)+i*1.7,e=Math.exp(Math.sin(k)-1),c=e*Math.cos(k);x-=dx*c*w*.42;z-=dz*c*w*.42;s+=e*w;W+=w;w*=.8;fr*=1.27;a+=2.13}return(s/W-.46)*1.7}
let W=1,H=1,dpr=1,scale=1;const size=()=>{const T=tall();dpr=Math.min(devicePixelRatio||1,T?2:1.6)*scale;W=cv.width=Math.max(1,Math.round(cv.clientWidth*dpr));H=cv.height=Math.max(1,Math.round(cv.clientHeight*dpr));gl.viewport(0,0,W,H)};size();new ResizeObserver(size).observe(cv)
const trailX=new Float32Array(4096);let lastC=-1;const PATH=new Float32Array(20);let D=12,T=4,x=0,vx=0,y=1.2,cy=2.4,bank=0,slow=0,safe=0,shake=0,q=at(st.p),prev=performance.now(),n=0,hyN=null,slowT=0,hour=own,arch=null,lastP=st.p,hit=0,far=0,zjS=0;const tag=$('.tag'),dist=$('.hud b'),sofar=$('.sofar b'),said={h:'',d:-1}
const call=s=>{tag.textContent=s;tag.classList.remove('on');void tag.offsetWidth;tag.classList.add('on')}
const set=(p,o)=>{for(const k in o){const u=p.u[k];if(!u)continue;const v=o[k];if(typeof v==='number')gl.uniform1f(u,v);else if(k==='path')gl.uniform1fv(u,v);else if(k==='glint')gl.uniform4fv(u,v);else gl[`uniform${v.length}f`](u,...v)}}
const lay=()=>{const T=tall();return T?{f:1.5,hx:0,hy:.34,zj:7.4}:{f:1.6,hx:.3,hy:.12,zj:5.4}}
requestAnimationFrame(function draw(ts){requestAnimationFrame(draw);const raw=ts-prev,dt=Math.min(.05,Math.max(0,raw/1000));prev=ts;if(++n<5||n%15===0)st.read();if(document.hidden||!st.seen||!jet){show([]);return}
 if(n>40&&raw<200){slowT=slowT*.95+raw*.05;if(slowT>25&&scale>.7&&n%40===0){scale=Math.max(.7,scale*.88);size();slowT=17}}
 q+=(at(st.p)-q)*(1-Math.exp(-dt*(still?60:6)));const v=lay(),tallNow=tall();if(tallNow){const w=q<.62?.53:q>3&&q<4.2?.5:.38;hyN=hyN===null?w:hyN+(w-hyN)*(1-Math.exp(-dt*2.6));v.hy=hyN}const asp=W/H,gk=ease(0,1,(q-4.18)/.8),inGate=q>4.1&&q<5.02
 // what the hands say, or the autopilot when they rest
 const h=new Set([...down.values(),...keys]);const both=h.has(1)&&h.has(-1);let s=both?0:h.has(1)?1:h.has(-1)?-1:0;if(h.size)touched=ts/1000;const auto=ts/1000-touched>1.1;boost+=((both?1:0)-boost)*(1-Math.exp(-dt*5));far+=(((q>.6?1:0))-far)*dt*1.4
 if(auto&&!h.size){let want=Math.sin(T*.31)*.34-x*.02;for(const b of near){const z=b.wz-D-v.zj,r=b.rad+2.1;if(z>0&&z<34){const d=b.x-x-vx*.35;if(Math.abs(d)<r)want+=(d>0?-1:1)*(1-z/44)*1.25}}if(inGate)want=0;s=clamp(want,-1,1)}
 steer+=(s-steer)*(1-Math.exp(-dt*7));slow=Math.max(0,slow-dt/1.5);const tm=still?0:1-.86*ease(0,.35,slow),push=still?0:dt*tm
 const D0=D;T+=push;vx+=(steer*8.5-vx)*(1-Math.exp(-push*3.4));x+=vx*push;const sp=(20+13*far+26*boost)*(1-.8*ease(.25,.9,gk)*(q<4.98?1:0));D+=sp*push+clamp(st.p-lastP,-.02,.02)*sec.offsetHeight*.02;lastP=st.p
 // ride the swell
 const wh=wave(x,D+v.zj,T),air=wh+.82+.35*boost;y+=(air-y)*(1-Math.exp(-dt*(air>y?7:2.6)));cy+=((2.35+wh*.35+.25*boost)-cy)*(1-Math.exp(-dt*2.2));bank+=(-vx*.052-bank)*(1-Math.exp(-dt*6));const zj=v.zj+boost*.9*(tallNow?.7:1);zjS=zj
 const wz=D+zj,c0=Math.floor(wz*2);if(lastC<0||c0-lastC>60||c0<lastC){for(let i=0;i<24;i++)trailX[(c0-i+4096)&4095]=x}else{const xa=trailX[lastC&4095];for(let i=lastC+1;i<=c0;i++)trailX[i&4095]=mix(xa,x,(i-lastC)/(c0-lastC+wz*2-c0))}lastC=c0;PATH[0]=x;for(let i=1;i<20;i++){const g=wz*2-i,f=Math.floor(g),a=trailX[(f+4096)&4095],b=f+1>c0?x:trailX[(f+4097)&4095];PATH[i]=mix(a,b,g-f)}
 // close shaves, and the odd slow-motion crash
 plant(D);for(const b of near){const z=b.wz-D-zj;if(b.wz-D0-zj>0&&z<=0){const d=Math.abs(b.x-x);if(inGate)continue;if(d<b.rad+1&&!auto&&ts/1000>safe){slow=1;shake=1;safe=ts/1000+3;vx=(x>b.x?1:-1)*7}else if(d<b.rad+3.4&&(!auto||(q>2&&q<3)))call('CLOSE! +50')}}
 shake*=Math.exp(-dt*3);const cx=x*1-vx*.03+(still?0:Math.sin(ts/160)*shake*.12),r=bank*.42+(still?0:Math.sin(ts/90)*shake*.02),cam=[cx,cy,0]
 // the hour: their own clock at first, a turn of the sky, sunset at the gate, then night
 const k3=ease(3.3,4.05,q)*sweep;let hr=own+k3;if(q<2.6||q>4.5)mine=null;if(mine!==null)hr=mix(mine,SET,ease(4.12,4.4,q));hour+=(((hr-hour+36)%24+24)%24-12)*(1-Math.exp(-dt*(mine!==null?4:9)));const L=light(hour),dark=ease(.7,.86,gk),NL=light(23.6);if(dark>0){L.c=L.c.map((c,i)=>c.map((v,j)=>mix(v,NL.c[i][j],dark)));L.night=mix(L.night,1,dark);L.sun=[mix(L.sun[0],NL.sun[0],dark),mix(L.sun[1],NL.sun[1],dark)]}
 if(q>2.9&&q<4.3){const t=fmt(hour);if(t!==said.h){said.h=t;face.textContent=t;if(document.activeElement!==dial||mine===null)dial.value=((hour%24)+24)%24*60}}
 const d=Math.floor(D-12);if(d!==said.d&&n%3===0){said.d=d;dist.textContent=String(Math.max(0,d)).padStart(5,'0');sofar.textContent=Math.max(0,d).toLocaleString('en')}
 // the obelisk grows, lights from base to tip, erupts, and the part comes down
 const oh=mix(mix(tallNow?.3:.3,tallNow?.38:.47,ease(4.95,5.6,q)),tallNow?.62:.86,ease(6.1,6.9,q)),ch=ease(5.28,5.68,q)*(1-ease(6.05,6.5,q)*.75),bu=clamp((q-5.68)/.3),fall=clamp((q-5.7)/.36),ob=[(0-x*.0025)*1,oh,Math.max(ch,.0),bu]
 const G=new Float32Array(24);gn=0
 // the part: out of the sky in its own beam, to where the jet is
 const pz=mix(150,zj+.6,fall**.8),pyy=mix(oh*150,y+.3,fall**1.35),pxx=mix(ob[0]*150,x,fall);if(fall>0&&fall<1){glow(pxx,pyy,pz,2.2+pz*.012,2.2+pz*.012,[.7,.95,1],1.1,3);glow(pxx,30,Math.min(pz,60),.5+pz*.006,34,[.25,.75,1],.5*Math.sin(fall*3.14),1);G.set([pxx,0,pz,.9*fall],0)}const got=fall>=1?Math.exp(-(q-6.06)*9)*(q<6.5?1:0):0;if(got>.02)glow(x,y+.55,zj-.1,2.1,1.5,[.55,.92,1],got*.9,0)
 // other parts wait in the sea under their own beams
 for(let i=0;i<4;i++){const cell=62,z=(Math.floor(D/cell)+1+i)*cell-D+20,id=Math.floor(D/cell)+1+i,bx=(rnd(id,3)-.5)*46,on=ease(210,120,z)*ease(3,9,z);if(rnd(id,5)<.34||on<=0)continue;const c=rnd(id,9)>.7?[.7,.45,1]:[.35,.85,1];glow(bx,31,z,.45+z*.004,32,c,(.34+.34*L.night)*on,1);glow(bx,.9,z,2.2,1.5,c,.7*on,0);if(i<4)G.set([bx,0,z,.7*on],4+i*4)}
 // halos around lit stones after dark
 if(L.night>.2){let k=0;for(const b of near)if(b.lit&&k<9){const z=b.wz-D;if(z>2&&z<110){glow(b.x,b.h*.5,z,b.h*.62,b.h*.85,[.1,.5,.75],.36*L.night,0);k++}}}
 const com={V:[v.f,asp,v.hx,v.hy],cam,roll:[Math.cos(r),Math.sin(r)],T,D,zj,night:L.night,path:PATH,cTop:L.c[0],cMid:L.c[1],cHz:L.c[2],cDeep:L.c[3],cShal:L.c[4],cSun:L.c[5],sun:[L.sun[0],L.sun[1],0]},use=(p,o)=>{gl.useProgram(p.p);set(p,com);if(o)set(p,o)}
 // the gate stands across the way: everything through it is the real game
 const gz=Math.exp(mix(Math.log(170),Math.log(.75),gk)),gate=q>4.1&&gk<1;show(q>3.4&&q<5.02?['voidrunner']:[]);const f=gate||q>3.4&&q<5||n<200&&n>80?film():null
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(none);use(SKY,{ob,px:1.4/H/v.f});gl.drawArrays(gl.TRIANGLES,0,3)
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(seaV);use(SEA,{ob,glint:G,wake:1});gl.drawElements(gl.TRIANGLES,NX*NZ*6,gl.UNSIGNED_INT,0)
 gl.bindVertexArray(pilV);use(PIL,{off:D-row0*ROW,part:ease(3.95,4.3,q)*(1-ease(4.98,5.3,q))});gl.drawElementsInstanced(gl.TRIANGLES,pilN,gl.UNSIGNED_SHORT,0,ROWS*PER)
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(none)
 const card=(m,X,Y,Z,w,rot,ratio,anch,al,tex,charge=0)=>{use(CARD,{at:[X,Y,Z,w],rot:[rot,ratio,anch],mode:m,al,charge});gl.uniform1i(CARD.u.s,tex);gl.drawArrays(gl.TRIANGLES,0,6)}
 // open arches along the way
 if(q<3.9){const cell=170,id=Math.floor((D+8)/cell)+1,z=id*cell-D;if(!arch||arch.id!==id)arch={id,x};if(z>70)arch.x=x+Math.sin(id*3)*1.5;const o=ease(168,120,z)*ease(1.2,2.6,z);if(o>.01&&q>.5)card(2,arch.x,-1.4,z,8.2,0,1.5,0,o,2)}
 if(gate&&f){gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,f.x);const w=9.4;card(3,x*1,-2.6,gz,w,0,1.42,0,ease(0,.05,gk)*(1-ease(.76,.88,gk)),3,cy+2.6)}
 gl.bindVertexArray(glowV);
 // the ghost: your best run, just ahead, then beside you, then behind
 const gq=ease(6.05,6.98,q),ghost=q>6.05,gzz=mix(60,zj-1.1,gq**.6),gx=x+mix(1.2,tallNow?-1.15:-2.55,gq)+Math.sin(T*1.1)*.18,gy=(wave(gx,D+gzz,T)+1.0)*1+(tallNow?.95:1.2)*gq,span=3.05
 const nz=[-.131,.133],cb=Math.cos(bank),sb=Math.sin(bank),fire=(X,Y,Z,b,c,a)=>{for(const o of nz){const lx=o*span,ly=0,px=X+lx*Math.cos(b)-ly*Math.sin(b),py=Y+lx*Math.sin(b)+ly*Math.cos(b),fl=1+.12*Math.sin(T*47+o*30);glow(px,py-.42*(1+boost*.5),Z-.02,.3*fl,.5*(1+boost*.6),c,a*1.15,2);glow(px,py,Z-.03,.62*fl*(1+boost*.35),.62*fl*(1+boost*.35),c,a*.75,0)}}
 if(ghost){fire(gx,gy,gzz,-.1,[.2,.7,1],.45*ease(6.1,6.25,q));}
 fire(x,y,zj,bank,[1,.46,.1],1);gl.bindBuffer(gl.ARRAY_BUFFER,glowB);gl.bufferSubData(gl.ARRAY_BUFFER,0,GL);const jets=(ghost?4:0)+4
 use(GLOW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,gn-jets)
 gl.bindVertexArray(none);use(LINE,{boost:Math.max(boost,.25*far)});gl.drawArrays(gl.LINES,0,72)
 if(ghost){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,jet);card(1,gx,gy,gzz,span,-.1+Math.sin(T)*.04,416/1024,.22,ease(6.08,6.22,q),2)}
 for(const s of[-1,1]){use(RIB,{side:s*1.42*cb,y0:y+.02+s*sb*1.42,wide:.021,col:[1,.8,.55,.8]});gl.drawArrays(gl.TRIANGLE_STRIP,0,36)}
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,jet);const wink=slow>0&&slow<.75?(Math.sin(ts/38)>0?1:.35):1;card(0,x,y,zj,span,bank,416/1024,.22,wink,2)
 gl.bindVertexArray(glowV);use(GLOW);const p0=(gn-jets)*40;for(const[nm,s,o]of[['a',4,0],['b',4,16],['c',2,32]]){const l=gl.getAttribLocation(GLOW.p,nm);gl.bindBuffer(gl.ARRAY_BUFFER,glowB);gl.vertexAttribPointer(l,s,gl.FLOAT,false,40,p0+o)}gl.drawArraysInstanced(gl.TRIANGLES,0,6,jets);for(const[nm,s,o]of[['a',4,0],['b',4,16],['c',2,32]])gl.vertexAttribPointer(gl.getAttribLocation(GLOW.p,nm),s,gl.FLOAT,false,40,o)
 gl.bindVertexArray(none);use(DROP,{dens:H*v.f*.5,boost});gl.drawArrays(gl.POINTS,0,tallNow?220:380)
 root.style.setProperty('--hold',(q>1.9&&q<3.05?1:0));pin.classList.toggle('l',h.has(-1));pin.classList.toggle('rr',h.has(1))})

/* ---------- salvage: ninety small lights become thirty, then ten, then one */
{const c=$('.forge canvas'),g=c.getContext('2d'),sec=$('.forge'),rows=$$('.forge li');let w=1,h=1,k=1,shown=-1;const size=()=>{k=Math.min(2,devicePixelRatio||1);w=c.clientWidth;h=c.clientHeight;c.width=w*k;c.height=h*k;shown=-1};size();new ResizeObserver(size).observe(c)
 const spots=(n)=>{const o=[];if(n===1)return[[0,0]];const R=n===90?1:n===30?.8:.55;for(let i=0;i<n;i++){const a=i*2.39996,r=R*Math.sqrt((i+.5)/n);o.push([Math.cos(a)*r,Math.sin(a)*r])}return o},S=[90,30,10,1].map(spots),COL=['#ffc98a','#7fe9ff','#c08bff','#ffd23f'],SZ=[.026,.05,.095,.26],own=[]
 // each group of parts goes to the nearest free place in the next ring
 for(let l=0;l<3;l++){const n=l<2?3:10,free=S[l].map((p,i)=>i),t=new Array(S[l].length);S[l+1].map((p,i)=>[i,-Math.hypot(...p)]).sort((a,b)=>a[1]-b[1]).forEach(([i])=>{free.sort((a,b)=>Math.hypot(S[l][a][0]-S[l+1][i][0],S[l][a][1]-S[l+1][i][1])-Math.hypot(S[l][b][0]-S[l+1][i][0],S[l][b][1]-S[l+1][i][1]));for(const a of free.splice(0,n))t[a]=i});own.push(t)}
 const gem=(x,y,r,col,l,a)=>{if(r<.4||a<=0)return;g.globalAlpha=a;const e=g.createRadialGradient(x,y,0,x,y,r*3.2);e.addColorStop(0,col+'66');e.addColorStop(1,col+'00');g.fillStyle=e;g.fillRect(x-r*3.2,y-r*3.2,r*6.4,r*6.4);g.strokeStyle=col;g.fillStyle='#fff';g.lineWidth=Math.max(1,r*.12);
  if(l===0){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.8,y);g.lineTo(x,y+r);g.lineTo(x-r*.8,y);g.fill()}
  else if(l===1){g.beginPath();for(let i=0;i<6;i++)g.lineTo(x+Math.cos(i*1.0472+.52)*r,y+Math.sin(i*1.0472+.52)*r);g.closePath();g.stroke();g.beginPath();g.arc(x,y,r*.34,0,7);g.fill()}
  else if(l===2){for(const t of[.5,2.07]){g.beginPath();g.ellipse(x,y,r,r*.42,t,0,7);g.stroke()}g.beginPath();g.arc(x,y,r*.3,0,7);g.fill()}
  else{g.lineWidth=r*.05;for(const[t,m]of[[.4,1],[1.45,1],[2.5,1]]){g.beginPath();g.ellipse(x,y,r*m,r*.4*m,t,0,7);g.stroke()}const c=g.createRadialGradient(x,y,0,x,y,r*.5);c.addColorStop(0,'#fff');c.addColorStop(.45,'#ffe9a0');c.addColorStop(1,col+'00');g.fillStyle=c;g.beginPath();g.arc(x,y,r*.5,0,7);g.fill()}g.globalAlpha=1}
 const paint=()=>{const b=sec.getBoundingClientRect(),vh=innerHeight;if(b.top>vh||b.bottom<0)return;const p=clamp(-b.top/Math.max(1,b.height-vh)),f=p*3.35;if(Math.abs(f-shown)<.0004)return;shown=f;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);const R=Math.min(w,h)*.44,X=w/2,Y=h/2;
  for(let l=0;l<4;l++){const go=l<3?ease(l+.12,l+.72,f):0,come=l?ease(l-.36,l-.06,f):1,left=l<3?1-ease(l+.6,l+.74,f):1;if(come*left<=0)continue;S[l].forEach((s,i)=>{let x=s[0],y=s[1];if(l<3){const t=S[l+1][own[l][i]];x=mix(x,t[0],go);y=mix(y,t[1],go)}gem(X+x*R,Y+y*R,SZ[l]*R*(l?.4+.6*come:1)*(l===3?1.25:1),COL[l],l,come*left)})}
  rows.forEach((r,i)=>r.classList.toggle('on',i===0?f<1:i===1?f>=1&&f<2:f>=2))}
 for(const e of['scroll','resize','load'])addEventListener(e,paint,{passive:true});paint();setInterval(()=>{if(shown<0)paint()},400)}
})()
