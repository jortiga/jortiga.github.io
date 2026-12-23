// Space Ace 2. you fly the plane: its laser cuts the screen in two and the next stage is behind the cut
(()=>{'use strict'
const{$,$$,clamp,ease,mix,story,lens,still,show}=Kit,N=5,hull=$$('.hull i'),sec=$('#top')
const at=p=>p*(N-1+.55)
const st=story(sec,(k,p)=>{const q=at(p);return[k?ease(k-.12,k+.08,q):1,k===N-1?0:ease(k+.5,k+.64,q)]},p=>{const q=at(p);hull.forEach((h,n)=>h.style.setProperty('--f',clamp(q-n-.8+.55).toFixed(2)))})
// the plane goes where the finger or the mouse goes. left alone it weaves by itself
const aim={x:.5,y:.2,on:-9,fire:0},me={x:.5,y:-.3,vx:0},put=(x,y)=>{aim.x=clamp(x/innerWidth,.04,.96);aim.y=clamp(1-y/innerHeight-(Kit.tall()?-.09:0),.1,.8);aim.on=performance.now()}
addEventListener('pointermove',e=>e.pointerType==='mouse'&&put(e.clientX,e.clientY),{passive:true});sec.addEventListener('touchmove',e=>put(e.touches[0].clientX,e.touches[0].clientY),{passive:true});sec.addEventListener('pointerdown',e=>{put(e.clientX,e.clientY);aim.fire=1})
const D={// the slab each stage stands in: middle x, middle y, half width, half height (0..1 of the screen), slant
 w:[[0,0,0,0],[.715,.5,.215,.5],[.285,.5,.2,.5],[.715,.5,.2,.5],[0,0,0,0]],t:[[0,0,0,0],[.5,.69,.5,.31],[.5,.69,.5,.31],[.5,.69,.5,.31],[0,0,0,0]]}
lens($('#lens'),`uniform sampler2D V,N,K,P;uniform vec4 rA,rB;uniform vec3 plane;uniform vec2 fv,fs,wv,ws;uniform float ka,kb,cut,ang,side,go,fire,intro,ph,big;
vec3 pick(float k,vec2 q,float l){return k<.5?C(V,q,l):k<1.5?C(N,q,max(0.,l-1.)):C(K,q,max(0.,l-1.));}
vec3 lit3(float k,vec2 q){return k<.5?soft(V,q):k<1.5?soft(N,q):soft(K,q);}
vec3 tone(float k){return k<.5?vec3(.02,.26,.33):k<1.5?vec3(.05,.09,.24):vec3(.33,.2,.16);}
// rushing air
float rush(vec2 u,float n){float c=floor(u.x*n),r=h1(vec2(c,3.)),y=fract(u.y*(.25+r*.3)+t*(.7+r*1.6)+r*9.);return smoothstep(0.,.5,y)*smoothstep(1.,.86,y)*step(.62,h1(vec2(c,8.)))*smoothstep(.5,.0,abs(fract(u.x*n)-.5));}
vec3 stage(float k,vec2 u,vec4 r){float A=res.x/res.y;vec3 c;
 if(k<.5||k>3.5){// three stages side by side, each sliding at its own speed. at the end they loop, faster and faster
  float sl=(u.y-.5)*.12*mix(1.,.8,ph)/max(A,.7);float x=(u.x-sl)*mix(1.,1.,ph);float n=clamp(floor(x*3.),0.,2.);float fx=x*3.-n-.5;
  vec2 f=n<.5?wv:ws;float dir=n==1.?-1.:1.,e=1.-pow(1.-clamp(intro*1.25-n*.12,0.,1.),4.);vec2 q=vec2(.5+(u.x*3.-n-.5)*f.x/1.24,mix(.445,.5,clamp((f.y-.9)*10.,0.,1.))+(u.y-.5)*f.y*.96);
  if(k<.5){q.y+=(1.-e)*dir*1.2+dir*go*.09;if(q.y<0.||q.y>1.)c=tone(n)*.5;else c=pick(n,q,n<.5?0.:0.);}
  else{float y=q.y+t*(.35+n*.12)*dir+go*dir*2.;c=vec3(0);for(int i=0;i<6;i++)c+=pick(n,vec2(q.x,mix(.14,.86,fract(y+float(i)*.012*(1.+n)))),0.)/6.;c*=1.05;}
  float d=min(.5-abs(fx),.5)*res.x/3.;if(x*3.<.02||x*3.>2.98)d=9.;c*=.35+.65*smoothstep(0.,7.*res.y/900.,d);return c;}
 float n=k-1.;vec2 s=u;float sk=r.w*.34/max(A,.6)*(big>.5?0.:1.),sl=(u.y-r.y)*sk;s.x-=sl;vec2 p=(s-r.xy)/(r.zw*2.),h=(u-r.xy)/vec2(r.z*2.+sk,r.w*2.);if(big>.5)p.y-=(u.x-.5)*.09-.045;vec2 e=(abs(p)-.5)*r.zw*2.*res;float d=max(e.x,big>.5?max((-p.y-.5)*r.w*2.*res.y,(u.y-1.)*res.y):e.y);vec2 f=n<.5?fv:fs;
 if(d<1.)c=pick(n,.5+clamp(h,-.5,.5)*f/(1.03+.05*go)+vec2(0,(go-.5)*.03-.018),0.);
 if(d>-1.){vec3 g=lit3(n,.5+(u-.5)*vec2(.5,.6));vec3 b=tone(n)*(.5+.55*u.y)+g*.3+lit3(n,.5+clamp(p,-.5,.5)*f)*exp(-max(d,0.)/min(res.x,res.y)*5.)*.5;b+=(tone(n)+.12)*rush(vec2(u.x*A-sl*A,u.y),34.)*.55;b=mix(b,vec3(.8,1.,1.)*.7+.2,smoothstep(2.5*res.y/900.,0.,abs(d-1.))*.8);c=mix(c,b,smoothstep(-.8,.8,d));}
 return c;}
void main(){float A=res.x/res.y;vec2 u=vec2(v.x*A,v.y),pp=vec2(plane.x*A,plane.y),dr=vec2(sin(ang),cos(ang)),nn=vec2(dr.y,-dr.x);float s=dot(u-pp,nn),al=dot(u-pp,dr);
 float g=cut<.22?0.:pow((cut-.22)/.78,2.2)*(A*1.05+.5),sg=sign(s);vec3 c;
 if(g>0.&&abs(s)<g)c=stage(kb,v,rB)*(.55+.45*smoothstep(0.,.6,g)+.5*exp(-(g-abs(s))*14.));
 else{vec2 w=u-sg*nn*g*.8-sg*dr*g*.42*side;vec2 q=vec2(w.x/A,w.y);c=stage(ka,q,rA);if(g>0.)c*=1.-.4*exp(-(abs(s)-g)*9.);}
 // the beam that does the cutting, then the glowing edges
 float hot=smoothstep(0.,.06,cut)*(1.-smoothstep(.6,1.,cut)),len=cut<.22?cut/.2*1.6:9.,wob=.0016*sin(al*60.-t*40.);
 float b=abs(abs(s+wob)-g),on=(cut<.22?step(0.,al)*step(al,len):1.)*hot;c+=on*(vec3(.75,1.,1.)*(.0026/(b+.0011))+vec3(.1,.75,1.)*exp(-b*38.)*.9+vec3(1.,.35,.18)*exp(-b*15.)*.35*step(.001,g));
 // guns
 vec2 q=u-pp;float sz=plane.z;for(int i=0;i<2;i++){float gx=(i==0?-.225:.225)*sz,x=abs(q.x-gx),y=q.y-.36*sz;if(y>0.){float d=fract(y*5.2-t*5.+float(i)*.5);c+=vec3(.6,1.,1.)*(.00075/(x+.0009))*smoothstep(0.,.05,d)*smoothstep(.34,.1,d)*exp(-y*1.7)*(.9+.4*step(.01,fire));}}
 if(fire>.002){float y=q.y-.42*sz,x=abs(q.x+.002*sin(y*50.-t*60.));if(y>0.)c+=fire*(vec3(.8,1.,1.)*(.0045/(x+.002))+vec3(.1,.6,1.)*exp(-x*26.)*.7);}
 // the plane
 float jet=0.;for(int i=0;i<2;i++){float x=abs(q.x-(i==0?-.105:.035)*sz),y=-q.y-.3*sz;if(y>0.)jet+=exp(-x*(170.+y*60.))*exp(-y*(8.+2.*sin(t*50.)));}c+=vec3(.5,1.,1.)*jet*.95;
 vec2 pu=q/vec2(sz,sz*432./516.)+.5;pu.x=.5+(pu.x-.5)*(1.+abs(plane.x-.5)*0.);if(pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.){vec4 m=texture(P,vec2(pu.x,1.-pu.y));c=mix(c,m.rgb*1.05,m.a);}
 vec2 k=v-.5;c*=1.-dot(k,k)*.35;o=vec4(grain(c*lit,.03),1.);}`,st,L=>{
 const V=L.film('spaceace2'),N1=L.get('img/spaceace2/shot-2.webp'),K1=L.get('img/spaceace2/shot-3.webp'),P=L.get('img/spaceace2/plane.webp');if(!V||!N1||!K1||!P)return false
 const T=L.shape==='t',q=L.q=(L.q??at(st.p))+(at(st.p)-(L.q??at(st.p)))*L.k,i=Math.min(N-1,Math.floor(q)),f=q-i,cut=i<N-1?clamp((f-.55)/.45):0,R=D[T?'t':'w'],lay=(k,r)=>L.fit(r,(R[k][2]*L.W)/(R[k][3]*L.H)||1)
 show(i===0||i>=3||i===1?['spaceace2']:[])
 // where the plane wants to be when nobody is steering: beside the stage, weaving
 const now=performance.now(),mine=now-aim.on<3500,A=L.W/L.H,wv=Math.sin(L.time*.9)*.5+Math.sin(L.time*.53+1)*.5,home=T?[.5+wv*.3,i>0&&i<4?.47:.3]:[[.5,.715,.285,.715,.5][Math.min(4,Math.round(q))]+wv*.11,.2+.03*Math.sin(L.time*1.3)],to=mine?[aim.x,aim.y]:home,k=1-Math.exp(-L.dt*(mine?11:2.6))
 const ox=me.x;me.x+=(to[0]-me.x)*k;me.y+=(to[1]-me.y)*(L.time<1.2&&!mine?k*.5:k);aim.fire*=Math.exp(-L.dt*3.4)
 for(const[n,x]of[['V',V],['N',N1],['K',K1],['P',P]])L.bind(n,x)
 const col=(r,a)=>L.fit(r,a),third=(L.W/3*1.24)/L.H,sk=T?0:.17/Math.max(A,.6)
 L.set({rA:R[i],rB:R[Math.min(N-1,i+1)],fv:L.fit(V.r,(R[1][2]+sk/2)*L.W/(R[1][3]*L.H)),fs:L.fit(.5,(R[2][2]+sk/2)*L.W/(R[2][3]*L.H)),wv:col(V.r,third),ws:col(.5,third),plane:[me.x,me.y,T?.16:Math.min(.17,150/innerHeight)],ka:i,kb:i+1,cut,ang:[.16,-.2,.24,-.12][i]||0,side:i%2?-1:1,go:clamp(f/.6+(i&&f<.0?0:0)),fire:aim.fire,intro:still?1:clamp(L.time/1.5),ph:T?1:0,big:T?1:0})
},{away:()=>show([])})
})()
