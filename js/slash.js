// Titan Slasher. tap anywhere and the blade lands there. scroll, and the whole picture is cut to pieces and falls away
(()=>{'use strict'
const{$,$$,clamp,ease,mix,story,lens,still,show}=Kit,N=4,sec=$('#top'),pin=$('.pin',sec),at=p=>p*(N-1+.5)
const st=story(sec,(k,p)=>{const q=at(p);return[k?ease(k-.1,k+.12,q):1,k===N-1?0:ease(k+.42,k+.56,q)]},p=>document.documentElement.classList.toggle('past',at(p)>.36))
/* the player's own slashes */
const S=[];let combo=0,last=0,hurt=0,mine=false;const count=$('.combo'),nr=()=>(Math.random()<.3?1000+Math.random()*900:130+Math.random()*800)|0
const slash=(x,y,own)=>{const now=performance.now();S.unshift({x:x/innerHeight,y:1-y/innerHeight,a:Math.random()*6.28,t:now,f:Math.random()<.35?1:0});S.length=Math.min(S.length,6);hurt=1
 const b=document.createElement('b'),n=nr();b.className='dmg'+(n>1000?' crit':'');b.setAttribute('aria-hidden','true');b.textContent=n.toLocaleString('en-US');b.style.cssText=`left:${x+(Math.random()*90-45)}px;top:${y-50}px`;pin.append(b);setTimeout(()=>b.remove(),900)
 if(own){mine=true;combo=now-last<1600?combo+1:1;last=now;count.textContent='x'+combo;count.classList.add('on');count.animate?.([{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:180,easing:'ease-out'});root.classList.add('played')}}
const root=document.documentElement;let down=null;pin.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,scrollY];if(e.pointerType==='mouse'&&!e.target.closest('a,button'))slash(e.clientX,e.clientY,true)});pin.addEventListener('click',e=>{if(!down||e.target.closest('a,button')||Math.abs(scrollY-down[2])>6)return;if(e.pointerType!=='mouse')slash(e.clientX,e.clientY,true)})
setInterval(()=>{if(performance.now()-last>1600&&combo){combo=0;count.classList.remove('on')}},200)
/* four cuts across the picture make eleven pieces. where each piece's middle is, so it can turn around it */
const cuts=[[[.5,1],[-1.4,.6],[.15,1.6],[1.1,.8]],[[1,.55],[-.7,1],[-1.6,.15],[.2,1]],[[-.45,1],[1.3,.7],[.05,1],[-1.2,.9]]].map((C,ci)=>C.map(([x,y],i)=>{const l=Math.hypot(x,y);return[x/l,y/l,[.03,-.09,.13,-.16][(i+ci)%4]]}))
const pieces=(C,A)=>{const m={};for(let j=0;j<30;j++)for(let i=0;i<Math.round(30*A);i++){const x=(i+.5)/30-A/2,y=(j+.5)/30-.5;let id=0;C.forEach(([a,b,d],k)=>{if(x*a+y*b-d>0)id+=1<<k});const e=m[id]??=[0,0,0];e[0]+=x;e[1]+=y;e[2]++}return Object.entries(m).map(([id,[x,y,n]])=>[x/n,y/n,+id,.5-y/n]).slice(0,11)}
let P=[],shape='';const PC=new Float32Array(44),SL=new Float32Array(24)
lens($('#lens'),`uniform sampler2D H,V,M;uniform vec4 pc[11],sl[6],fH,fM;uniform vec3 cl[4];uniform float ka,kb,cut,go,hurt,tl;
#define ink vec3(.008,.018,.024)
vec3 put(sampler2D s,vec2 u,vec4 f,float soft0){float A=res.x/res.y;vec2 q=vec2((u.x*A-f.x)/f.z+.5,(u.y-f.y)/f.w+.5);vec2 e=min(q,1.-q);float m=smoothstep(0.,soft0,e.x)*smoothstep(0.,.02+.12*step(.1,soft0),e.y);if(m<=0.)return ink;return mix(ink,T(s,q),m);}
vec3 motes(vec2 u,float k){float A=res.x/res.y;vec3 c=vec3(0);for(int i=0;i<3;i++){float f=float(i);c+=ember(vec2(u.x*A,u.y),f,5.+f*3.5,.1+.07*f)*(k>2.5?vec3(1.,.72,.28)*.5:vec3(.5,1.,.95)*.2);}return c;}
vec3 stage(float k,vec2 u){vec3 c=ink;vec4 f=fH;if(k<.5)c=put(H,u,f,.03);else if(k<1.5)c=put(V,u,f,.03);else if(k<2.5)c=put(M,u,fM,.2);
 // the drowned cavern goes on past the edges of the picture
 float A=res.x/res.y;if(k<2.5){float g=fbm(vec2(u.x*A*2.2-t*.02,u.y*2.4+t*.015));c+=vec3(.03,.11,.12)*g*g*smoothstep(1.1,.0,abs(u.y-.55)*1.7)*(1.-smoothstep(0.,.3,dot(c,vec3(.6))));}
 else{float g=fbm(vec2(u.x*A*1.6,u.y*1.8-t*.03));c+=vec3(.16,.09,.03)*g*g*(1.-u.y)*1.2;}
 return c+motes(u,k);}
float idOf(vec2 q){float s=0.;for(int i=0;i<4;i++)s+=step(0.,dot(q,cl[i].xy)-cl[i].z)*exp2(float(i));return s;}
void main(){float A=res.x/res.y;vec2 u=vec2((v.x-.5)*A,v.y-.5);vec3 c;
 if(cut<.3){c=stage(ka,v);// a tiny jolt each time a cut lands
  }
 else{c=stage(kb,v)*(.35+.65*smoothstep(.3,.9,cut));float k=(cut-.3)/.7;
  for(int i=0;i<11;i++){vec4 p=pc[i];if(p.w<-8.)continue;float d=p.w*.28,s=clamp((k-d)/(1.-.28),0.,1.);vec2 of=p.xy*(.1*sqrt(s)+.42*s)+vec2(0.,-1.75*s*s*s-.02*s);float an=(h1(p.xy+3.)-.5)*2.6*s*s,cs=cos(an),sn=sin(an);vec2 q=mat2(cs,-sn,sn,cs)*(u-p.xy-of)+p.xy;
   if(abs(idOf(q)-p.z)<.5&&abs(q.x)<A*.5&&abs(q.y)<.5){vec3 a=stage(ka,vec2(q.x/A+.5,q.y+.5));float e=9.;for(int j=0;j<4;j++)e=min(e,abs(dot(q,cl[j].xy)-cl[j].z));c=a*(1.-.45*s)*(.9+.3*dot(normalize(p.xy+.001),vec2(.3,.8))*sin(an*3.))+mix(vec3(.55,.95,1.),vec3(.7,.4,1.),h1(p.xy))*exp(-e*160.)*(1.-s)*1.3+vec3(.8,.95,1.)*(1.-smoothstep(0.,.0022,e))*(1.-s);break;}}}
 // the strokes themselves
 float fl=0.;for(int j=0;j<4;j++){float a=float(j)*.055,w=(cut-a)/.09;if(w>0.&&cut<.62){vec3 l=cl[j];float al=dot(u,vec2(l.y,-l.x))*(mod(float(j),2.)<.5?1.:-1.),d=abs(dot(u,l.xy)-l.z),head=mix(-1.6,1.6,clamp(w,0.,1.)),in1=smoothstep(head,head-.02,al)*(1.-smoothstep(.45,.62,cut)),th=.0011+.003*exp(-pow((al-head)*2.2,2.));c+=in1*(vec3(.85,.97,1.)*(th/(d+th*.35))*.5+vec3(.45,.3,1.)*exp(-d*55.)*.5);fl+=exp(-w*w*1.5)*step(w,2.);}}c+=vec3(.5,.7,.8)*fl*.1;
 // taps
 for(int i=0;i<6;i++){vec4 s=sl[i];if(s.w<0.||s.w>1.)continue;float g=s.w;vec2 p=vec2(v.x*A,v.y)-s.xy;float an=s.z;p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;float R=.17+.05*g,open=1.-pow(1.-min(1.,g*3.6),3.),fade=1.-smoothstep(.45,1.,g);
  vec2 pp=p+vec2(R*.72,0.);float r=length(pp),th=atan(pp.y,pp.x),wd=.055*(1.-pow(abs(th)/1.75,2.))*(1.-.6*g);float sw=smoothstep(0.,.25,open*3.6-(th+1.75));float nn=fbm(vec2(th*4.+an,r*22.-t*7.))-.5;float b=abs(r-R)-wd+nn*.05*(.4+g);float on=smoothstep(1.75,1.15,abs(th))*sw*fade;
  c+=on*(vec3(1.,.97,1.)*(1.-smoothstep(-.016,.0,b))*1.1+mix(vec3(.62,.22,1.),vec3(.2,.75,1.),smoothstep(-.02,.03,r-R))*exp(-max(b,0.)*36.)*1.15);
  float x=exp(-abs(p.y)*240.)*exp(-abs(p.x)*13.)+exp(-abs(p.x)*240.)*exp(-abs(p.y)*17.);c+=x*vec3(.8,.95,1.)*exp(-g*7.)*1.4;c*=1.+.9*vec3(1.,-.12,-.1)*exp(-dot(p,p)*9.)*exp(-g*5.)*step(ka,2.5);}
 vec2 k=v-.5;c*=1.-dot(k,k)*.3;o=vec4(grain(c*lit,.03),1.);}`,st,L=>{
 const H=L.get('img/titanslasher/hound.webp'),V=L.film('titanslasher'),M=L.get('img/titanslasher/poster.webp');if(!H||!V||!M)return false
 const T=L.shape==='t',A=L.W/L.H,q=L.q=(L.q??at(st.p))+(at(st.p)-(L.q??at(st.p)))*L.k,i=Math.min(N-1,Math.floor(q)),f=q-i,cut=i<N-1?clamp((f-.42)/.58):0
 show(q>.3&&q<2.2?['titanslasher']:[])
 const key=i+A.toFixed(2);if(key!==shape&&i<N-1){shape=key;P=pieces(cuts[i],A);PC.fill(-9);P.forEach((p,j)=>PC.set(p,j*4))}
 const now=performance.now();SL.fill(-1);S.forEach((s,j)=>SL.set([s.x,s.y,s.a,(now-s.t)/520],j*4));hurt*=Math.exp(-L.dt*6)
 // the giant is drawn at its own size, never bigger: its sides fade into the dark
 const w=T?A*1.04:Math.min(A*.7,1.18),h=w/.5625,cy=(T?.56:.605)+ease(0,2,q)*.02,fH=[T?A/2:A*.635,.5+(cy-.5)*h,w,h]
 const mh=T?1:1.03,mw=mh*M.r,fM=[T?A/2-mw*.06:A-mw*.5+A*.02,.5+(T?.12:0),mw,mh]
 L.bind('H',H);L.bind('V',V);L.bind('M',M);const g=L.gl;g.uniform4fv(L.U.pc,PC);g.uniform4fv(L.U.sl,SL);g.uniform3fv(L.U.cl,(cuts[Math.min(i,2)]).flat())
 L.set({fH,fM,ka:i,kb:Math.min(N-1,i+1),cut,go:f,hurt,tl:T?1:0})
 // show how it is done until someone tries it
 if(!mine&&!still&&q<.35&&L.time>1.3&&now-(L.demo||0)>2600){L.demo=now;const x=T?.5:.64;slash(innerWidth*(x+(Math.random()-.5)*(T?.4:.22)),innerHeight*((T?.32:.42)+(Math.random()-.5)*.14))}
},{away:()=>show([])})
})()
