// Gran Toretto: the whole screen is the flip board above the track. words, pictures and the live race all sit on the same flaps
(()=>{'use strict'
const{$,$$,clamp,ease,tall,data,still,story,lens,show}=Kit,S=data.states,n=S.length,cv=$('#lens'),pics={},LIVE=S.findIndex(s=>s.live)
const a=story($('#top'),(k,p)=>{const x=p*(n-1),say=S.map((s,i)=>s.say===k?i:-1).filter(i=>i>=0),lo=say[0],hi=say.at(-1);return[lo?ease(lo-.42,lo-.2,x):1,hi===n-1?0:ease(hi+.18,hi+.4,x)]})
let cols=24,rows=10,A=null,B=null,cur=0,was0=0,t=9,made={},L,open=0
const small=()=>tall()||innerWidth<760&&innerHeight>520,cell=()=>{cols=small()?12:24;rows=Math.max(6,Math.round(cv.clientHeight/(cv.clientWidth/cols*(small()?1.5:1.42))))}
// a picture's place on the board: everywhere on a wide screen, a band across a phone. nothing is stretched, and nothing is drawn much larger than it is
const band=()=>small()?[0,2,cols,Math.round(rows*.44)]:[0,0,cols,rows]
const pic=k=>{if(!pics[k]){const i=new Image;pics[k]=i;i.onload=()=>{i.ok=1;for(const m in made)if(S[m].pic===k)remake(+m)};i.src=`${Kit.base}img/grantoretto/${k}.webp`}return pics[k]}
const INK='#120620',draw=m=>{const s=S[m],w=Math.min(2400,L.W),h=Math.round(w*L.H/L.W),k=document.createElement('canvas'),x=k.getContext('2d'),cw=w/cols,ch=h/rows,sm=small();k.width=w;k.height=h;x.fillStyle=INK;x.fillRect(0,0,w,h)
 if(s.pic){const i=pic(s.pic);if(i.ok){let[bx,by,bw,bh]=band();if(sm&&s.by)by=s.by;const W=bw*cw,H=bh*ch,r=Math.max(W/i.naturalWidth,H/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r,fx=(sm?s.ft:s.f)??.5;x.save();x.beginPath();x.rect(bx*cw,by*ch,W,H);x.clip();x.drawImage(i,bx*cw+(W-iw)*fx,by*ch+(H-ih)/2,iw,ih);x.restore()}}
 x.textAlign='center';x.textBaseline='middle'
 if(s.huge){// one figure over the whole board
  const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,s.c1);g.addColorStop(1,s.c2);x.fillStyle=g;x.fillRect(0,0,w,h);let z=h*1.12;x.font=`400 ${z}px Racing`;const tw=x.measureText(s.huge).width;if(tw>w*.92){z*=w*.92/tw;x.font=`400 ${z}px Racing`}x.fillStyle=s.ink;x.fillText(s.huge,w/2,h*.53)}
 ;(sm&&s.small||s.lines||[]).forEach((l,j)=>{const z=l.z?(sm?l.zs||1:l.z):1,y0=sm?(l.ys??l.y):l.y,x0=(sm?l.xs:l.x)??1;x.font=`400 ${Math.min(ch*.96,cw*1.5)*z}px Racing`;[...l.t].forEach((q,i)=>{const cx=x0+i*z,cy=y0<0?rows+y0:y0;if(cx>=cols||cy>=rows||cy<0)return;x.fillStyle=l.bg||INK;x.fillRect(cx*cw,cy*ch,cw*z+1,ch*z+1);if(q!==' '){x.fillStyle=l.c||'#fff2fd';x.fillText(q,(cx+z/2)*cw,(cy+z*.54)*ch)}})})
 return L.tex(k,L.gl.CLAMP_TO_EDGE)}
const get=m=>made[m]||(made[m]=draw(m)),drop=x=>x&&L.gl.deleteTexture(x.x),remake=m=>{const o=made[m];made[m]=draw(m);if(A===o)A=made[m];if(B===o)B=made[m];drop(o)}
const FS=`uniform sampler2D A,B,V;uniform vec4 bd;uniform vec2 grid,vf;uniform float k,way,la,lb,open,vl,foc;
vec3 film(vec2 p){vec2 q=(p-bd.xy)/bd.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(.071,.024,.125);return textureLod(V,vec2(mix(vf.x*.5,1.-vf.x*.5,foc)+(q.x-.5)*vf.x,.5+(q.y-.5)*vf.y),vl).rgb;}
void main(){vec2 g=vec2(v.x,1.-v.y)*grid,c=floor(g),f=g-c;f.y=1.-f.y;float r=h1(c+3.7),d=(way>0.?c.x/grid.x:1.-c.x/grid.x)*.42+(c.y/grid.y)*.12+r*.2;float e=clamp((k-d)/.26,0.,1.);
 // two turns: old, something in between, new
 vec2 oc=floor(vec2(h1(c+9.1),h1(c+5.3))*grid);float two=e*2.,h=fract(two);bool sec=two>=1.;if(e>=1.)h=1.;h=h*h*(3.-2.*h);
 float cs=cos(h*3.14159),y=f.y-.5,shade=1.;vec2 fy=f;int s;
 if(y>0.){if(cs>0.&&y<.5*cs){s=0;fy.y=.5+y/cs;shade=.55+.45*cs;}else{s=1;shade=cs>0.?1.-.38*cs:1.;}}
 else{if(cs<0.&&-y<-.5*cs){s=1;fy.y=.5-y/cs;shade=.6-.4*cs;}else{s=0;shade=cs<0.?1.+.45*cs:1.;}}
 vec2 P=(c+vec2(fy.x,1.-fy.y))/grid,Q=(oc+vec2(fy.x,1.-fy.y))/grid,dx=dFdx(v),dy=dFdy(v);
 vec3 a=la>.5?film(P):textureGrad(A,P,dx,dy).rgb,b=lb>.5?film(P):textureGrad(B,P,dx,dy).rgb,m=mix(vec3(1.,.13,.55),vec3(.1,.85,.95),h1(oc))*(.35+.65*h1(oc+2.));vec3 col=sec?(s==0?m:b):(s==0?a:m);if(e<=0.)col=a;if(e>=1.)col=b;
 // the metal of the thing: gaps, hinge, a soft roll on every flap. it melts away when the race is on
 float u1=res.x/1440.;if(grid.x<20.)u1=res.x/520.;vec2 px=res/grid,pp=(f-.5)*px,q=abs(pp)-(px*.5-1.2*u1)+4.*u1;float sd=length(max(q,0.))-4.*u1,on=1.-smoothstep(-1.,1.,sd),hin=smoothstep(0.,1.3*u1,abs(pp.y)),mt=1.-open;
 col*=mix(1.,shade,step(.001,e)*step(e,.999));col*=1.+(f.y-.5)*.12*mt;col*=mix(1.-.5*mt,1.,hin);col=mix(mix(col,vec3(.02,.005,.035),mt),col,on);
 vec2 cc=v-.5;col*=1.-dot(cc,cc)*.3;o=vec4(col*lit,1);}`
let was='',way=1;document.fonts.load('400 80px Racing').catch(()=>{}).finally(()=>{const ok=lens(cv,FS,a,l=>{L=l;const V=L.film('grantoretto');if(!V)return false;const key=l.W+'x'+l.H,x=a.p*(n-1),goal=Math.round(x);if(key!==was){was=key;cell();for(const m in made)drop(made[m]);made={};A=B=null;cur=was0=goal;t=9}
 show(Math.abs(goal-LIVE)<=1||S[cur].live?['grantoretto']:[])
 if(!A)A=B=get(cur);const far=Math.abs(goal-cur);t+=l.dt/(still?.05:far>1?.55:S[cur].huge?.85:1.3);if(t>=1&&A!==B){A=B;was0=cur}
 if(goal!==cur&&t>=1){way=Math.sign(goal-cur);A=get(cur);was0=cur;cur=far>2?goal:cur+way;B=get(cur);t=0}
 if(t>1)for(const d of[1,-1,2])if(S[cur+d]&&!made[cur+d]){get(cur+d);break}
 open+=((S[cur].live&&t>1.05&&goal===cur?1:0)-open)*(1-Math.exp(-l.dt*(S[cur].live&&goal===cur?3:14)))
 const[bx,by,bw,bh]=band(),f=l.fit(V.r,(bw/cols*l.W)/(bh/rows*l.H));l.bind('A',A);l.bind('B',B);l.bind('V',V);l.set({grid:[cols,rows],k:clamp(t),way,la:S[was0].live?1:0,lb:S[cur].live?1:0,open,bd:[bx/cols,by/rows,bw/cols,bh/rows],vf:f,vl:Math.max(0,Math.log2(V.h*f[1]/(bh/rows*l.H))),foc:small()?.33:.5})},{away:()=>show([])});if(!ok)cv.style.background=`url(${Kit.base}img/grantoretto/first.webp) center/cover`})

/* try a launch: three ambers, then green. tap as close to the green as you can */
const box=$('.launch');if(box){const lights=$$('.tree i',box),btn=$('.go',box),out=$('.grade',box),sub=$('.by',box);let timers=[],green=0,phase=0
 const flap=s=>{out.innerHTML='';[...s.padEnd(7).slice(0,7)].forEach((c,i)=>{const b=document.createElement('b');b.textContent=c===' '?' ':c;b.style.setProperty('--i',i);out.append(b)});out.setAttribute('aria-label',s.trim())}
 const lit=k=>lights.forEach((l,i)=>l.classList.toggle('on',i<=k&&k<3&&i<3||(k===3&&i===3))),end=(g,s)=>{phase=2;timers.forEach(clearTimeout);flap(g);sub.textContent=s;btn.textContent='Again';box.dataset.g=g.trim().toLowerCase()}
 const start=()=>{phase=1;green=0;delete box.dataset.g;btn.textContent='Launch';flap('READY');sub.textContent='Wait for the green.';lit(-1);timers=[0,1,2].map(i=>setTimeout(()=>{lit(i);flap(String(3-i))},500+i*700));timers.push(setTimeout(()=>{green=performance.now();lit(3);flap('GO')},500+2100+Math.random()*900));timers.push(setTimeout(()=>{if(phase===1)end('LATE','The lights turned green a while ago.')},5200))}
 const hit=()=>{if(phase!==1){start();return}if(!green){end('EARLY','You went before the green.');return}const s=(performance.now()-green)/1000;end(s<.25?'PERFECT':s<.42?'GOOD':'LATE',s.toFixed(3)+' seconds after the green.')}
 btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.focus({preventScroll:true});hit()});btn.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();hit()}});flap('LAUNCH')}
})()
