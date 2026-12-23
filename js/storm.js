// Storm Ace: one unbroken flight. above the storm, down through it, over the islands, and into the boss
(()=>{'use strict'
const{$,$$,clamp,ease,mix,story,lens,still,show,clip}=Kit,root=document.documentElement,sec=$('#top'),N=5,at=p=>p*(N-.4)
const st=story(sec,(k,p)=>{const q=at(p);return[k?ease(k-.16,k+.1,q):1,k===N-1?0:ease(k+(k?.62:.3),k+(k?.8:.55),q)]},p=>{root.classList.toggle('pick',at(p)>2.6&&at(p)<3.78)})
// steer with the mouse or a finger
const aim={x:0,y:0,on:-9e3},me={x:0,y:-.4,vx:0};const put=(x,y)=>{aim.x=x/innerWidth-.5;aim.y=.5-y/innerHeight;aim.on=performance.now()}
addEventListener('pointermove',e=>e.pointerType==='mouse'&&put(e.clientX,e.clientY),{passive:true});sec.addEventListener('touchmove',e=>put(e.touches[0].clientX,e.touches[0].clientY),{passive:true})
// pick one of three
let gun=0,flash=0,auto=true;const cards=$$('.pickone button'),choose=(n,by)=>{gun=n;flash=1;cards.forEach((c,i)=>c.setAttribute('aria-pressed',i===n-1));if(by)auto=false};cards.forEach((c,i)=>c.onclick=()=>choose(i+1,true));setInterval(()=>{if(auto&&!still&&root.classList.contains('pick')&&!document.hidden)choose(gun%3+1)},2600)
lens($('#lens'),`uniform sampler2D S,P,V;uniform vec4 plane,vr;uniform vec2 fv;uniform float alt,trav,gw[4],boss,storm,flash,bolt,bombs,ts,mapw,bank;
float A;
// clouds with a lit top and a dark belly
vec4 cloud(vec2 p,float th,float sd){vec2 w=vec2(fbm(p*1.1+sd),fbm(p*1.1+sd+7.7));float a=fbm(p+w*1.3+sd),b=fbm(p+w*1.3+sd+vec2(-.09,.13));float d=smoothstep(th,th+.24,a);float l=clamp(.5+(a-b)*3.2,0.,1.);return vec4(mix(vec3(.055,.075,.13),vec3(.4,.43,.58),l*l)*(.55+.6*l),d);}
vec3 sea(vec2 u,float z){vec2 q=vec2(u.x*z/mapw+.5,(u.y*z+trav)/(mapw*2120./1036.));return textureGrad(S,vec2(q.x+.02,1.-q.y),dFdx(u)*z/mapw,dFdy(u)*z/mapw).rgb;}
float bul(vec2 q,float n,float sp,float len){float y=q.y*n-t*sp,c=fract(y)-.5;return exp(-pow(abs(c)*len,2.));}
void main(){A=res.x/res.y;vec2 u=(v-.5)*vec2(A,1.);vec2 pp=plane.xy;float sz=plane.z;
 float z=mix(1.,1.42,alt);vec3 c=sea(u,z);c*=1.+.16*sin(t*1.7+u.x*9.)*fbm(u*12.+t*.4)*0.+0.;
 // the live fight, let into the same sea with soft edges
 if(boss>.001){vec2 q=(u-vr.xy)/vr.zw+.5;vec2 e=min(q,1.-q);if(e.x>0.&&e.y>0.){float m=smoothstep(0.,.16,e.x+(fbm(u*4.+t*.05)-.5)*.1)*boss;c=mix(c,T(V,q),m);}}
 c*=mix(1.,.8,storm);
 // bombs: they leave the plane, shrink, and burst on whatever is below
 if(bombs>.001){for(int i=0;i<4;i++){float n=float(i),T0=t*.62+n*.25,k=fract(T0),id=floor(T0)+n*31.;vec2 r=vec2(h1(vec2(id,1.)),h1(vec2(id,9.)))-.5;vec2 g=pp+vec2(r.x*.5,r.y*.24+.02);g.y-=(k-.45)*.12;
   if(k<.45){float f=k/.45;vec2 b=mix(pp-vec2(0.,.02),g,f);vec2 d=(u-b)*vec2(1.7,1.);float s=mix(.017,.007,f);c=mix(c,vec3(.05,.045,.05),1.-smoothstep(s*.7,s,length(d)));}
   else{float f=(k-.45)/.55;vec2 d=u-g;float l=length(d),nn=fbm(d*26.+id-f*2.);float ball=(1.-smoothstep(.0,.075*(.35+f),l+nn*.05-.02))*(1.-f);c+=bombs*(vec3(1.,.55,.14)*ball*2.4+vec3(1.,.9,.6)*exp(-l*l*900.)*exp(-f*9.)*3.+vec3(1.,.5,.15)*exp(-l*9.)*exp(-f*5.)*.55);c=mix(c,vec3(.05,.05,.07),bombs*.75*smoothstep(.1,.02,l-nn*.05-.05*f)*f*(1.-f)*2.);c+=vec3(1.,.8,.5)*exp(-abs(l-f*.17)*150.)*(1.-f)*.5*bombs;}}}
 // the plane's shadow on the water
 vec2 rel=u-pp;float cb=cos(bank),sb=sin(bank);rel=mat2(cb,-sb,sb,cb)*rel;vec2 dm=vec2(sz,sz*403./453.);
 {vec2 s=u-pp-vec2(.09,-.13)*mix(1.,1.7,alt);s=mat2(cb,-sb,sb,cb)*s;vec2 q=s/(dm*mix(.62,.4,alt))+.5;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.)c*=1.-textureLod(P,vec2(q.x,1.-q.y),3.).a*.5*(1.-alt*.7);}
 // low cloud, torn open round the plane
 vec2 dr=vec2(t*.012,trav*.55);float open1=smoothstep(.62,.05,length(u-pp))*.2;vec4 k1=cloud(u*1.5+dr,mix(.62,.4,alt)+open1*.5+.2*boss-storm*.06,2.);vec3 zap=vec3(.75,.8,1.)*bolt*(.4+1.6*fbm(u*2.+3.));c=mix(c,k1.rgb+zap*k1.a*.8,k1.a*mix(.72,.95,alt));c+=zap*.16;
 // what it fires. rel points up the nose
 float gy=rel.y-.3*sz;
 if(gw[0]>.01&&gy>0.)for(int i=0;i<2;i++){float x=rel.x-(i==0?-.175:.175)*sz;float s=bul(vec2(x,gy+float(i)*.06),5.5,4.6,6.)*exp(-abs(x)*mix(330.,330.,0.));c+=gw[0]*vec3(1.,.78,.34)*s*1.7+gw[0]*vec3(1.,.95,.75)*bul(vec2(x,gy+float(i)*.06),5.5,4.6,9.)*exp(-abs(x)*900.)*1.5;}
 if(gw[1]>.01&&gy>-.02){float up=smoothstep(-.02,.09,gy),x=abs(rel.x),w=.012+.002*sin(t*40.)+.004*fbm(vec2(gy*18.-t*16.,2.));c+=gw[1]*(vec3(.95,1.,1.)*(1.-smoothstep(w*.55,w,x))*1.2+vec3(.12,.55,1.)*exp(-x*32.)*1.1*up);c+=gw[1]*vec3(.7,.9,1.)*exp(-length(vec2(rel.x,gy))*22.)*1.4*smoothstep(-.02,.02,gy);}
 if(gw[2]>.01&&gy>0.){float k=fract(t*1.15),x=abs(rel.x),hd=k*3.2;float tr=step(gy,hd)*exp(-(hd-gy)*1.3)*(1.-k*.5);c+=gw[2]*(vec3(1.)*exp(-x*600.)*tr*1.6+vec3(.5,.75,1.)*exp(-x*70.)*tr*.8);for(int i=0;i<4;i++){float ry=.12+float(i)*.2,f=clamp((hd-ry)*.9,0.,1.);if(hd>ry){float l=length(vec2(rel.x,(gy-ry)*3.2));c+=gw[2]*vec3(.55,.75,1.)*exp(-abs(l-f*.13)*130.)*(1.-f)*1.2;}}c+=gw[2]*vec3(.8,.9,1.)*exp(-length(vec2(rel.x,gy))*20.)*exp(-k*9.)*2.;}
 if(gw[3]>.01)for(int i=0;i<10;i++){float n=float(i),k=fract(t*.62+n*.1+h1(vec2(n,2.))*.04),sd=mod(n,2.)<.5?-1.:1.,sp=(.25+.75*h1(vec2(n,5.)))*sd;float yy=k*1.25,xx=sp*.36*sin(k*3.1416*.9)+sd*.05;vec2 d=vec2(rel.x-xx*(1.),gy+.12-yy);float dx=sp*.36*.9*3.1416*cos(k*2.83)/1.25;vec2 dirv=normalize(vec2(dx,1.));float al=dot(d,dirv),pe=dot(d,vec2(dirv.y,-dirv.x));c+=gw[3]*(1.-smoothstep(.8,1.,k))*(vec3(1.,.72,.35)*exp(-abs(pe)*150.)*step(al,0.)*exp(al*11.)*1.1+vec3(1.,.95,.8)*exp(-dot(d,d)*16000.)*2.);c=mix(c,vec3(.36,.37,.42),gw[3]*.35*exp(-abs(pe)*55.)*step(al,-.03)*exp(al*6.)*(1.-k));}
 c+=flash*vec3(.6,.7,1.)*exp(-length(rel)*5.)*.9;
 // the plane itself, at the size it was painted
 {vec2 q=rel/dm+.5;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 m=texture(P,vec2(q.x,1.-q.y));float hub=length((q-vec2(.5,.955))*vec2(1.,.89));c=mix(c,m.rgb*(1.+bolt*.8)*(1.+.12*look.x*(q.x-.5)),m.a);}
  vec2 h=(rel-vec2(0.,.455*dm.y))/sz;float r=length(h*vec2(1.,3.6));float an=atan(h.y*3.6,h.x);c=mix(c,vec3(.75,.78,.86),(1.-smoothstep(.2,.215,r))*(.1+.12*pow(abs(cos(an*1.5+t*31.)),6.)));}
 // high cloud going by overhead, faster
 vec4 k2=cloud(u*.95+dr*2.2+4.,mix(.74,.5,storm)-.02,9.);c=mix(c,k2.rgb*1.15+zap*k2.a,k2.a*mix(.3,.97,storm)*(1.-.75*smoothstep(.5,.1,length(u-pp))*(1.-storm)));
 // rain seen from above: it falls away from you, towards the middle
 float ang=atan(u.y,u.x),rad=length(u);for(int i=0;i<2;i++){float n=90.+float(i)*70.,ca=floor(ang/6.2832*n),r=h1(vec2(ca,float(i)+3.)),k=fract(rad*(.8+.3*r)+t*(1.3+r*1.2)+r*7.);float s=smoothstep(.9,1.,k)*exp(-pow((fract(ang/6.2832*n)-.5)*n*.028*rad*10.,2.))*smoothstep(.18,.6,rad);c+=vec3(.62,.7,.95)*s*(.13+.25*bolt)*step(.35,r);}
 vec2 k=v-.5;c*=1.-dot(k,k)*.55;o=vec4(grain(c*lit,.035),1.);}`,st,L=>{
 const S=L.get('img/stormace/sea.webp',L.gl.MIRRORED_REPEAT),P=L.get('img/stormace/plane.webp'),V=L.film('stormace',undefined,Kit.base+'img/stormace/boss.webp');if(!S||!P||!V)return false
 const T=L.shape==='t',A=L.W/L.H,q=L.q=(L.q??at(st.p))+(at(st.p)-(L.q??at(st.p)))*L.k,now=performance.now()
 // height, storm and what is going on, all read from the scroll
 const alt=1-ease(.35,1.15,q),storm=Math.max(ease(.3,.7,q)*(1-ease(.78,1.12,q)),ease(3.62,3.82,q)*(1-ease(3.86,4.12,q))),boss=ease(3.78,4.05,q)
 show(q>3&&q<5?['stormace']:[]);const v=clip('stormace').v;if(v&&q>3.4&&v.readyState>0&&v.currentTime<7.2)v.currentTime=8.6
 L.trav=(L.trav||0)+L.dt*(still?0:.1)+(q-(L.pq??q))*.9;L.pq=q
 const qi=Math.round(clamp(q-.2,0,4)),side=T?0:[.23,.23,-.24,.2,.15][qi]*A,home=[side+Math.sin(L.time*.6)*.05*A,(T?[.17,.13,.17,.18,-.07][qi]:[-.02,-.12,-.2,-.2,-.24][qi])+Math.sin(L.time*.8)*.015],mine=now-aim.on<3000,to=mine?[mix(home[0],aim.x*A,T?.85:.6),mix(home[1],aim.y,T?.3:.45)]:home;if(!T)to[0]=qi===2?Math.min(to[0],-.12*A):Math.max(to[0],.12*A);const k=1-Math.exp(-L.dt*(mine?5:2.2)),ox=me.x
 me.x+=(to[0]-me.x)*k;me.y+=(to[1]-me.y)*k;me.b=(me.b||0)+(clamp((me.x-ox)/Math.max(.004,L.dt)*.5,-.36,.36)-(me.b||0))*Math.min(1,L.dt*6)
 const g=q>2.55&&q<3.75?gun:q>=3.75?gun||1:q>.95?0:-1;L.g=L.g||[0,0,0,0];for(let i=0;i<4;i++)L.g[i]+=((g===i?1:0)-L.g[i])*(1-Math.exp(-L.dt*9));flash*=Math.exp(-L.dt*4)
 if(!still&&(L.nb??3)<L.time){L.bt=L.time;L.nb=L.time+3.2+Math.random()*5}const bt=L.time-(L.bt??-9),bolt=bt<.6?(Math.exp(-bt*14)+(bt>.13?Math.exp(-(bt-.13)*8)*.8:0))*(.35+.65*Math.max(storm,alt)):0
 const sz=Math.min((T?.62*A:.5)*mix(1,1.02,alt),453*1.12/innerHeight),mapw=1036/innerHeight*(T?.8:1.06),w=T?A:Math.min(1080/innerHeight*1.05,A*.86),h=w/.5625,vr=[T?0:A*.1,T?.5-h*.5+h*.02:.5-h*.5+h*.055,w,h]
 L.bind('S',S);L.bind('P',P);L.bind('V',V);L.gl.uniform1fv(L.U.gw,L.g);L.set({plane:[me.x,me.y,sz,0],vr,alt,trav:L.trav,boss,storm,flash,bolt,bombs:ease(1.75,2,q)*(1-ease(2.75,2.95,q)),mapw,bank:me.b})
},{away:()=>show([])})
})()
