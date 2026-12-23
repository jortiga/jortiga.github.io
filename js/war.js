// The Next Ruler: a man with two puppets, then his toy war on a board. it comes apart into its two countries, goes back on its strings, and lies down for you to keep in balance
(()=>{'use strict'
const{$,$$,clamp,ease,mix,story,lens,still,show}=Kit,root=document.documentElement,sec=$('#top'),N=4,at=p=>p*(N-.25)
const st=story(sec,(k,p)=>{const q=at(p);return[k?ease(k-.2,k+.06,q):1,k===N-1?0:ease(k+(k?.42:.26),k+(k?.62:.5),q)]},p=>{const q=at(p);$('#shade').style.opacity=Math.max(1-ease(.2,.45,q),ease(1.7,2.,q)*(1-ease(2.4,2.6,q))).toFixed(2);root.classList.toggle('war',q>2.8&&sec.getBoundingClientRect().bottom>innerHeight*.6)})
// ---------- keep the balance. the line leans one way, you arm the other side. nothing happens until you touch it
const ARMS=['Barracks','Rocket Bunker','Tank Factory','Helipad','Airbase','Flak Site'],toy=$('.toy'),say=$('.toy .say'),bar=$('.toy .clock i'),btn=$$('.toy button'),hp=$$('.toy .hq i'),G={f:.5,v:0,lean:0,t:0,on:false,over:0,n:[0,3],kick:0}
const tell=s=>{if(say.textContent!==s)say.textContent=s},label=()=>btn.forEach((b,i)=>{$('b',b).textContent=ARMS[G.n[i]%6]})
const press=i=>{if(G.over>0){if(performance.now()-G.at<900)return;Object.assign(G,{f:.5,v:0,lean:0,t:0,over:0})}if(!G.on){G.on=true;G.t=0}G.v+=(i?-1:1)*.085;G.kick=i?-1:1;G.n[i]++;label();tell('')};btn.forEach((b,i)=>b.onclick=()=>press(i));label()
const play=(dt,now)=>{if(G.on&&!G.over){G.t+=dt/24;if(now>(G.next||0)){G.next=now+1100+Math.random()*1300;G.lean=(Math.random()<.5?-1:1)*(.05+.07*G.t+Math.random()*.05)}G.v+=(G.lean+(G.f-.5)*.09)*dt;G.v*=Math.exp(-dt*.9);G.f+=G.v*dt*1.5;if(G.f<.06||G.f>.94){G.over=1;G.on=false;G.at=now;tell(`${G.f<.5?'Velmora':'Kharzan'}'s HQ fell. Your cover is blown.`)}else if(G.t>=1){G.over=2;G.on=false;G.at=now;tell('Project UNKNOWN is ready. You are the only one left standing.')}}
 else if(!G.over){G.f+=(.5+(still?0:Math.sin(now/1900)*.035)-G.f)*Math.min(1,dt*2)}G.kick*=Math.exp(-dt*5);bar.style.transform=`scaleX(${clamp(G.t)})`;hp[0].style.transform=`scaleX(${clamp((G.f-.06)/.44).toFixed(3)})`;hp[1].style.transform=`scaleX(${clamp((.94-G.f)/.44).toFixed(3)})`;toy.dataset.over=G.over}
// ---------- the board
const rot=(x,y,z)=>{const[a,b,c,d,e,f]=[Math.cos(x),Math.sin(x),Math.cos(y),Math.sin(y),Math.cos(z),Math.sin(z)],R=[[c*e,-c*f,d],[a*f+b*d*e,a*e-b*d*f,-b*c],[b*f-a*d*e,b*e+a*d*f,a*c]];return R}
const D=4,lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
// where one point of the picture (from 0,0 top left) shows on the screen
const spot=(s,u,v)=>{const half=u<.5?0:1,[T,R,W]=[s[half].T,s[half].R,s[half].w],x=(u-(half?.75:.25))*4*W,y=(.5-v)*2*W*1.125,p=[0,1,2].map(i=>R[i][0]*x+R[i][1]*y+T[i]),k=D/(D-p[2]);return[p[0]*k,p[1]*k]}
const PINS=[[.095,.28],[.224,.27],[.353,.255],[.186,.49],[.164,.61],[.325,.62],[.648,.255],[.776,.27],[.907,.28],[.813,.48],[.835,.61],[.676,.62]],pull=new Float32Array(12),pts=new Float32Array(48);let mx=0,my=9,px=0
sec.addEventListener('pointermove',e=>{const a=innerWidth/innerHeight;px=mx;mx=(e.clientX/innerWidth*2-1)*a;my=1-e.clientY/innerHeight*2;for(let i=0;i<12;i++){const x0=pts[i*4],y0=pts[i*4+1],x1=pts[i*4+2],y1=pts[i*4+3],h=(my-y0)/(y1-y0||1);if(h<0||h>1)continue;const x=x0+(x1-x0)*h;if((px-x)*(mx-x)<0)pull[i]=clamp((mx-px)*1.2,-.06,.06)}},{passive:true})
const ok=lens($('#lens'),`uniform sampler2D V,P;uniform vec4 pic,line[12];uniform float pull[12];uniform mat3 Ra,Rb;uniform vec3 Ta,Tb;uniform vec2 wh;uniform float front,toy,strings,seam,focus,kick;
const float DD=4.;float A;
vec3 rays(vec2 u,vec2 c){vec2 d=u-c;float a=atan(d.y,d.x),l=length(d);float s=fbm(vec2(a*3.4+t*.05,2.))*.6+.4*fbm(vec2(a*11.-t*.04,5.));vec3 k=mix(vec3(.94,.55,.03),vec3(1.,.83,.3),smoothstep(.3,.68,s));k=mix(vec3(1.,.93,.62),k,smoothstep(.0,1.05,l));return mix(k,vec3(.86,.44,.03),smoothstep(1.,3.,l)*.8);}
vec3 clipAt(vec2 q,float r){vec3 c=vec3(0.);float l=log2(max(1.,r*1500.));if(r<.0006){vec2 d=vec2(.35)/vec2(1920.,1080.);return(T(V,q+d)+T(V,q-d)+T(V,q+d*vec2(1,-1))+T(V,q-d*vec2(1,-1)))*.25;}for(int i=0;i<9;i++){float a=float(i)*2.4,m=sqrt((float(i)+.5)/9.)*r;c+=C(V,q+vec2(cos(a),sin(a)*1.78)*m,l);}return c/9.;}
// one half of the board: a thick slab of earth with the live battle on top
bool slab(vec3 d,mat3 R,vec3 T0,float side,inout float best,inout vec3 col){vec3 ro=(vec3(0.,0.,DD)-T0)*R,rd=d*R,b=vec3(wh,.055),m=1./rd,n=m*ro,k=abs(m)*b,t1=-n-k,t2=-n+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn>tf||tn>best)return false;best=tn;vec3 p=ro+rd*tn;
 if(t1.z>=t1.x&&t1.z>=t1.y){vec2 h=p.xy/wh*.5+.5,q=vec2(h.x*.5+side*.5,h.y);float bl=pow(smoothstep(.12,.62,abs(h.y-.52)),1.4)*.011*focus;col=clipAt(q,bl);col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.12);
  if(toy>.001){float f=front+(fbm(vec2(q.y*7.,t*.35))-.5)*.05+kick*.012*sin(q.y*40.-t*30.);float w=(q.x-f);vec3 bl=vec3(.12,.46,1.),rd=vec3(1.,.2,.08);vec3 tn=mix(bl,rd,step(0.,w));col=mix(col,col*mix(vec3(1.),tn*1.5,.3)+tn*.04,toy*(1.-.0));float e=abs(w);col+=toy*(vec3(1.,.95,.7)*exp(-e*260.)*1.1+mix(bl,rd,step(0.,w))*exp(-e*34.)*.55);
   for(int i=0;i<5;i++){float n=float(i),T1=t*(.7+.1*n)+n*.37,id=floor(T1),a=fract(T1);vec2 c=vec2(front+(h1(vec2(id,n))-.5)*.09,.3+.5*h1(vec2(id,n+7.)));vec2 g=(q-c)*vec2(1.78,1.);float l=length(g);col+=toy*vec3(1.,.72,.3)*exp(-abs(l-a*.07)*190.)*(1.-a)*.8;col=mix(col,vec3(1.,.8,.35),toy*(1.-smoothstep(.0,.028*(1.-a)+.004,l))*(1.-a));}}
  vec2 e=(1.-abs(h*2.-1.))*wh;float rim=min(e.y,min(side<.5?e.x+9.*step(.5,h.x)*seam:9.,side>.5?e.x+9.*step(h.x,.5)*seam:9.));if(side<.5)rim=min(e.y,h.x<.5?e.x:mix(e.x,9.,seam));else rim=min(e.y,h.x>.5?e.x:mix(e.x,9.,seam));col+=vec3(1.,.97,.8)*(1.-smoothstep(.002,.006,rim))*.55;}
 else{float z=(p.z/b.z)*.5+.5;float a=t1.x>t1.y?p.y:p.x;float nn=fbm(vec2(a*9.+side*7.,z*2.5));vec3 top=side<.5?vec3(.36,.6,.13):vec3(.86,.66,.36);col=mix(vec3(.27,.14,.07),vec3(.47,.28,.14),nn);col=mix(col,side<.5?vec3(.36,.22,.12):vec3(.62,.38,.2),.5);col=mix(col,top,smoothstep(.7,.78,z+(nn-.5)*.3));col*=t1.x>t1.y?.72:.95;col*=.72+.4*z;}
 return true;}
void main(){A=res.x/res.y;vec2 u=(v*2.-1.)*vec2(A,1.);vec3 c=rays(u,vec2(pic.x,min(pic.y+pic.z*.15,1.25)));
 // the man himself, sharp and whole
 if(pic.w>.001){vec2 q=(u-pic.xy)/vec2(pic.z*.988,pic.z)+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float m=smoothstep(0.,.12,q.x)*smoothstep(1.,.9,q.x)*smoothstep(0.,.2,q.y);c=mix(c,T(P,q),m);}}
 vec3 d=normalize(vec3(u,-DD)),col=vec3(0.);float best=1e5;
 // a soft shadow under the board
 vec2 sh=(u-vec2(.5*(Ta.x+Tb.x),.5*(Ta.y+Tb.y)-.16))/vec2(wh.x*2.1+abs(Tb.x-Ta.x)*.2,wh.y*1.15);c*=1.-.42*exp(-pow(dot(sh,sh),1.6)*1.4)*(1.-pic.w*.0)*step(-9.,Ta.y);
 bool a=slab(d,Ra,Ta,0.,best,col),b=slab(d,Rb,Tb,1.,best,col);if(a||b)c=col;
 // the strings: cross one with the mouse and it rings
 if(strings>.001)for(int i=0;i<12;i++){vec2 p0=line[i].xy,p1=line[i].zw,e=p1-p0;float h=clamp(dot(u-p0,e)/dot(e,e),0.,1.);vec2 n=normalize(vec2(-e.y,e.x));float o=dot(u-p0-e*h,n)-pull[i]*sin(h*3.1416)-.0016*sin(h*9.+t*2.+float(i));float w=2.2/res.y;c=mix(c,i<6?vec3(.96,.98,1.):vec3(1.,.97,.93),strings*(1.-smoothstep(w*.5,w*1.5,abs(o)))*step(h,.999)*.95);float r=length(u-p1);c=mix(c,i<6?vec3(.1,.42,1.):vec3(1.,.2,.1),strings*(1.-smoothstep(.013,.016,r)));c=mix(c,vec3(1.),strings*(1.-smoothstep(.002,.005,abs(r-.0155))));}
 o=vec4(grain(c*lit,.02),1.);}`,st,L=>{
 const V=L.film('nextruler'),P=L.get('img/nextruler/ruler.webp');if(!V||!P)return false
 const T=L.shape==='t',A=L.W/L.H,q=L.q=(L.q??at(st.p))+(at(st.p)-(L.q??at(st.p)))*L.k;show(q>.35?['nextruler']:[]);if(q>2.5)play(L.dt,performance.now())
 // four ways the two halves can lie: centre, tilt, half width, for each half. [x,y,z],[pitch,yaw,roll],w
 const w1=T?A*.8:Math.min(.66,A*.4),w2=T?A*.8:Math.min(.78,A*.43),sway=still?0:1,s1=Math.sin(L.time*.7)*.02*sway,s2=Math.cos(L.time*.55)*.02*sway
 const joined=(x,y,w,p,yaw,roll)=>[0,1].map(()=>({T:[x,y,0],r:[p,yaw,roll],w:w/2,j:1}))
 const S=[joined(T?0:.1,-2.1,w2*2,-1.0,0,0),[{T:T?[0,.6,0]:[-A*.47,.2,0],r:T?[-.42,.1,.02]:[-.5,.34,.03],w:w1},{T:T?[0,-.36,0]:[A*.47,.2,0],r:T?[-.42,-.1,-.02]:[-.5,-.34,-.03],w:w1}],joined(T?0:A*.33,T?.36:.1,T?A*1.6:A*.62,-.62,T?0:-.2,T?.0:.05),joined(0,T?.1:-.02,T?A*2.15:Math.min(1.68,A*.97),-.2,0,0)]
 const i=Math.min(2,Math.floor(q)),f=ease(i?.5:.1,i?.98:.8,q-i),mixd=[0,1].map(h=>{const a=S[i][h],b=S[Math.min(3,i+1)][h],lift=Math.sin(f*Math.PI);const j=mix(a.j||0,b.j||0,f);return{j,T:lerp(a.T,b.T,f).map((v,m)=>v+(m===1?s1*(h?1:-1)*.8*(1-j):0)+(m===2?lift*.25:0)),r:lerp(a.r,b.r,f).map((v,m)=>v+(m===0?L.look[1]*.05+s2:m===1?-L.look[0]*.07+s1:0)),w:mix(a.w,b.w,f)}}),R=mixd.map((m,h)=>{m.R=rot(...m.r);m.T=m.T.map((v,n)=>v+m.R[n][0]*(h?1:-1)*m.w*m.j);return m.R})
 const g=n=>{const r=[];for(let c=0;c<3;c++)for(let k=0;k<3;k++)r.push(R[n][k][c]);return r};L.gl.uniformMatrix3fv(L.U.Ra??=L.gl.getUniformLocation(L.gl.getParameter(L.gl.CURRENT_PROGRAM),'Ra'),false,g(0));L.gl.uniformMatrix3fv(L.U.Rb??=L.gl.getUniformLocation(L.gl.getParameter(L.gl.CURRENT_PROGRAM),'Rb'),false,g(1))
 PINS.forEach(([a,b],n)=>{const e=spot(mixd,a,b),o=n%6;pts[n*4]=(n<6?-.34:.34)*(T?.45:1)+(o-2.5)*.045+mix(0,S[2][0].T[0]+S[2][1].T[0],.5)*(T?0:1);pts[n*4+1]=1.25;pts[n*4+2]=e[0];pts[n*4+3]=e[1];pull[n]*=Math.exp(-L.dt*2.6);wob[n]=pull[n]*Math.cos(L.time*46+n)});L.gl.uniform4fv(L.U.line,pts);L.gl.uniform1fv(L.U.pull,wob)
 const up=ease(.16,.86,q),h=T?Math.min(1.24,A*2.5):2.0
 L.bind('V',V);L.bind('P',P);L.set({pic:[T?0:A-.988*h/2+.02+L.look[0]*-.012,(T?.42:0)+up*2.4+L.look[1]*-.012,h*1.02,up<1?1:0],Ta:mixd[0].T,Tb:mixd[1].T,wh:[mixd[0].w,mixd[0].w*1.125],front:G.f,toy:ease(2.6,2.95,q),strings:ease(1.55,1.95,q)*(1-ease(2.4,2.62,q)),seam:i===0||i===2?1:i===1?ease(.93,1,f):0,focus:1-ease(2.5,3,q)*.75,kick:G.kick})
},{away:()=>show([])})
const wob=new Float32Array(12)
})()
