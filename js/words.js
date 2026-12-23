// front page: every word is a wall with letters cut right through it, and real gameplay runs behind. fly through a letter into the game, back out through the next word
(()=>{'use strict'
const{$,$$,clamp,ease,mix,data,story,lens,tall,still,show}=Kit,K=data.words,N=K.length,TH=.13,cv=$('#lens'),START=.34,root=document.documentElement,shade=$('#shade')
// where in a word are we: x 0..1. the first word starts already in view
const at=p=>Math.min(p*(N-START)+START,N-1e-4),part=x=>({out:ease(0,.3,x),swap:clamp((x-.3)/.13),dive:clamp((x-.43)/.31),slab:ease(.68,.84,x)})
const rail=$$('.rail button'),st=story($('#top'),(k,p)=>{const q=at(p);if(!k)return[1,ease(.43,.55,q)];const x=q-k+1;return[ease(.77,.88,x),k===N?0:ease(1,1.09,x)]},p=>{const q=at(p),i=Math.floor(q),x=q-i;root.classList.toggle('onpaper',!!K[i].light&&(i===0||x>.16)&&x<.62);shade.style.opacity=i?Math.max(x<.12?1-ease(1,1.09,x+1):0,ease(.72,.86,x)).toFixed(2):ease(.72,.86,x).toFixed(2);rail.forEach((b,n)=>b.setAttribute('aria-current',n===Math.round(q-.45)?'true':'false'))})
let q=at(st.p)
rail.forEach((b,n)=>b.onclick=()=>{const s=st.sec,to=(n+.93-START)/(N-START);scrollTo({top:s.offsetTop+to*(s.offsetHeight-innerHeight),behavior:'instant'});if(Math.abs(q-(n+.93))>.6)q=n+.93-(still?0:.42);$('.nav')?.classList.remove('up')})

/* draw a word, hand it to the worker, get back a wall */
const cut={},work=new Worker(Kit.base+'js/sdf.js'),fonts={};let L0=null
const font=f=>fonts[f]??=(document.fonts.load(`${f.replace('$','60px')}`).then(()=>{fonts[f]=1}).catch(()=>{fonts[f]=1}),0)
work.onmessage=({data:{key,w,h,o,spot}})=>{const gl=L0.gl,t=gl.createTexture(),c=cut[key];gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,w,h,0,gl.RED,gl.FLOAT,o);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);c.x=t;c.spot=spot}
function word(L,i){const d=K[i],T=L.shape==='t',key=i+L.shape+(L.W/L.H).toFixed(1);if(cut[key])return cut[key].x?cut[key]:null;if(font(d.f)!==1)return null
 const lines=T?d.tt:d.t,w=T?860:1280,pad=T?64:86,iw=w-pad*2,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),F=s=>d.f.replace('$',s+'px');x.font=F(400)
 const wd=lines.map(l=>x.measureText(l).width),most=Math.max(...wd);let fs=400*iw/most;x.font=F(fs);const cap=x.measureText('H').actualBoundingBoxAscent,n=lines.length,gap=.1,want=iw*(L.H/L.W)*(T?d.room||.7:.62);let sy=want/(n+gap*(n-1))/cap;if(sy<1){fs*=sy;sy=1}sy=Math.min(sy,T?1.9:d.stretch||1.65)
 const k=fs/(400*iw/most),ch=cap*k*sy,h=Math.ceil(ch*(n+gap*(n-1))+pad*2);c.width=w;c.height=h;x.lineJoin='round';x.lineWidth=fs*(d.fat??.02)
 const boxes=[],left=pad+(iw-iw*k)/2;x.fillStyle=x.strokeStyle='#fff'
 lines.forEach((l,j)=>{x.setTransform(1,0,0,1,0,0);x.font=F(fs);const lw=wd[j]*fs/400,sx=n>1&&!(d.loose===j)?Math.min(1.3,iw*k/lw):1,y=pad+ch*(j+1)+ch*gap*j,x0=n>1?left+(d.loose===j?0:(iw*k-lw*sx)/2):(w-lw)/2;x.setTransform(sx,0,0,sy,x0,y);x.fillText(l,0,0);x.strokeText(l,0,0)
  for(let g=0;g<l.length;g++){if(l[g]===' ')continue;const a=x.measureText(l.slice(0,g)).width*sx+x0,b=x.measureText(l.slice(0,g+1)).width*sx+x0;boxes.push([a,b,y-ch,y])}})
 const px=x.getImageData(0,0,w,h).data,one=new Uint8Array(w*h);for(let j=0;j<w*h;j++)one[j]=px[j*4+3]
 const G=new Float32Array(32);boxes.slice(0,8).forEach(([a,b,y0,y1],j)=>G.set([((a+b)/2-w/2)/iw,-((y0+y1)/2-h/2)/iw,(b-a)/2/iw,(y1-y0)/2/iw],j*4))
 cut[key]={box:[w/iw,h/iw],G,tall:h/iw};work.postMessage({key,w,h,iw,px:one,via:boxes[(T?d.viat:undefined)??d.via]},[one.buffer]);return null}

/* where a clip sits once we are inside. wide clips fill a wide screen, tall clips fill a phone; the others stand as one tall (or wide) screen and light the room, so nothing is ever blown up until it is soft */
const full=[.5,.5,.5,.5],seat=(L,r)=>{const a=L.W/L.H;if(a>1.05&&r<1)return[.69,.5,Math.min(.24,.5*r/a),.5];if(a<.8&&r>1)return[.5,.69,.5,.31];return full},blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k))
const lay=(L,x,r)=>{const f=L.fit(x.r,r[2]*L.W/(r[3]*L.H));return{f,lod:Math.max(0,Math.log2(x.h*f[1]/(r[3]*2*L.H)))}}

const ok=lens(cv,`uniform sampler2D S,A,B,M;uniform vec4 rA,rB,g[8];uniform vec2 fA,fB,box,cam;uniform float dist,swap,far,roll,mos,mat,lA,lB,zA,zB,via,one;uniform vec3 wall,wal2,glow,tA,tB;
#define TH ${TH.toFixed(3)}
float sd(vec2 p){vec2 u=p/box+.5;return texture(S,vec2(u.x,1.-u.y)).r;}
// a clip in its seat, with its own light falling on the room around it
vec3 scene(sampler2D s,vec4 r,vec2 f,float z,float l,vec3 tn){vec2 p=(v-r.xy)/(r.zw*2.),e=(abs(p)-.5)*r.zw*2.*res;float d=max(e.x,e.y);vec3 c=vec3(0);if(d<1.)c=C(s,.5+p*f/z,l);
 if(d>-1.){vec3 b=soft(s,.5+(v-.5)*vec2(.5,.72));b=mix(vec3(dot(b,vec3(.33))),b,1.25)*.36;b+=soft(s,.5+clamp(p,-.5,.5)*f)*exp(-max(d,0.)/min(res.x,res.y)*5.)*.42;b+=tn*(.1+.12*v.y);b*=.82+.3*fbm(v*vec2(res.x/res.y,1.)*2.4+vec2(t*.05,-t*.03));c=mix(c,b,smoothstep(-.8,.8,d));}return c;}
vec3 surface(vec2 f,float g0){vec3 c=wall;float gr=ns(f*900.)*.5+fbm(f*22.)*.5;c*=.93+.1*gr;
 if(mat>.5&&mat<1.5){vec2 q=mat2(.866,.5,-.5,.866)*f*92.;float d=length(fract(q)-.5),z=.46*smoothstep(-.42,.5,f.y+f.x*.25+.12*sin(t*.4));c=mix(c,wal2,1.-smoothstep(z-.05,z+.05,d));}
 else if(mat<2.5&&mat>1.5){float r=fbm(f*9.),k=abs(ns(f*7.+r*2.)-.5);c*=.62+.75*r;c*=.45+.55*smoothstep(0.,.05,k);c=mix(c,wal2,smoothstep(.52,.75,fbm(f*5.+7.))*.55);}
 else if(mat<3.5&&mat>2.5){float s=abs(fract((f.x-abs(f.y)*.7)*7.-t*.35)-.5);c=mix(c,wal2,smoothstep(.27,.25,s)*.5);}
 else if(mat<4.5&&mat>3.5){float n=fbm(f*3.+vec2(t*.05,fbm(f*4.-t*.04)));c=mix(c,wal2,smoothstep(.3,.75,n));vec2 q=vec2(f.x*60.+f.y*9.,f.y*3.5+t*2.6);c+=step(.93,h1(floor(q)))*(1.-abs(fract(q.x)-.5)*2.)*.09;c+=vec3(.7,.75,1.)*pow(max(0.,sin(t*.9)*sin(t*2.3+1.)*sin(t*.37)),12.)*.6;}
 else if(mat<5.5&&mat>4.5){vec2 q=f*vec2(9.,9.);q.x+=step(1.,mod(q.y,2.))*.5;vec2 b=abs(fract(q)-.5);float j=smoothstep(.44,.5,max(b.x,b.y));c*=.75+.5*h1(floor(q));c*=1.-j*.6;}
 else if(mat<6.5&&mat>5.5){float e=f.x+.02*sin(f.y*24.)+.012*(ns(f*20.)-.5);c=mix(wall,wal2,smoothstep(-.0015,.0015,e))*(.94+.1*gr);c=mix(c,vec3(1.,.96,.84),1.-smoothstep(.004,.0055,abs(e)));}
 else if(mat>7.5){float y=f.y+.32;float w=0.;for(int i=0;i<7;i++){float k=float(i)/7.;w+=(1.-smoothstep(.0012,.003,abs(y-k*k*.6-.012*sin(f.x*(26.-k*14.)+t*(1.4-k)+k*30.))))*(1.-k);}c+=wal2*w*.28;}
 c+=glow*exp(g0*mix(26.,60.,step(mat,2.5)))*step(g0,0.);return c*(1.05-.28*length((v-.5)*vec2(1.,.8)));}
void main(){vec2 asp=vec2(1.,res.y/res.x),a0=(v-.5)*asp*far,s=v*vec2(res.x/res.y,1.);float cr=cos(roll),sr=sin(roll);a0=mat2(cr,sr,-sr,cr)*a0;
 float sweep=v.x*.8+v.y*.2+(fbm(s*3.)-.5)*.12-(swap*1.4-.2),m=swap>=1.?1.:1.-smoothstep(-.012,.012,sweep);vec3 p=vec3(0);if(m<1.)p=scene(A,rA,fA,zA,lA,tA);if(m>0.)p=mix(p,scene(B,rB,fB,zB,lB,tB),m);p+=vec3(1.,.9,.8)*exp(-abs(sweep)*60.)*step(.001,swap)*step(swap,.999);
 vec3 col=p;float px=1.3*far/res.x;
 if(dist+TH>0.){vec2 tilt=look*.05;float hit=-1.,g0=1.;vec2 f=cam+a0*max(dist,0.);if(dist>0.)g0=sd(f);
  float e=smoothstep(-px*max(dist,.02),px*max(dist,.02),g0);
  if(e>0.){
   // the first word: a different game in every letter. the letter we fly through already holds the game we are heading for
   if(mos>.001&&dist>0.){vec2 w1=cam+a0*(dist+TH)+tilt*TH;float best=9.;int bi=0;for(int i=0;i<8;i++){vec4 b=g[i];if(b.z<=0.)break;vec2 d=max(abs(f-b.xy)-b.zw,0.);float l=dot(d,d);if(l<best){best=l;bi=i;}}
    vec4 b=g[bi];vec2 u=(mix(f,w1,.3)-b.xy)/(b.zw*2.);float a=b.z/b.w,ca=1./3.;vec2 k=a>ca?vec2(1.,ca/a):vec2(a/ca,1.);u=clamp(.5+u*k*.94,.004,.996);float show1=float(bi)==via?mos:1.;vec3 mc=textureLod(M,vec2((float(bi)+u.x)/7.,1.-u.y),0.).rgb;col=mix(col,mc*1.06,show1);}
   // inside the cut: walk along its walls to the far side
   float d0=max(0.,-dist+.0005),pd=d0;for(int i=1;i<=24;i++){float d=mix(d0,TH,float(i)/24.);if(sd(cam+a0*(dist+d)+tilt*d)<0.){float lo=pd,hi=d;for(int j=0;j<6;j++){float mi=.5*(lo+hi);if(sd(cam+a0*(dist+mi)+tilt*mi)<0.)hi=mi;else lo=mi;}hit=hi;break;}pd=d;}
   if(hit>=0.){float k=hit/TH,r=dist+hit;vec2 w=cam+a0*r+tilt*hit;vec2 n=normalize(vec2(sd(w+vec2(.007,0))-sd(w-vec2(.007,0)),sd(w+vec2(0,.007))-sd(w-vec2(0,.007)))+1e-5);
    float li=.5+.5*dot(n,normalize(vec2(.35,-.9)));vec3 spill=soft(B,vec2(.5)+(v-.5)*.8);if(m<.5)spill=soft(A,vec2(.5)+(v-.5)*.8);vec3 ws=mat>5.5&&mat<6.5&&w.x>0.?wal2:wall;
    col=ws*mix(.6,.18,k)*(.35+.9*li)+(spill*ws*1.5+spill*.2)*(.35+1.5*k*k)*(.5+li)+(vec3(1.,.95,.9)*.16+glow*.8)*exp(-k*22.);col*=.75+.25*smoothstep(0.,.5,k);}
   else col*=mix(1.,.86,smoothstep(.03,0.,sd(cam+a0*(dist+TH)+tilt*TH)));}
  if(dist>0.){vec3 face=surface(f,g0);face*=1.-.16*exp(g0*60.)*step(g0,0.);col=mix(face,col,e);}}
 vec2 c=v-.5;col*=1.-dot(c,c)*.3*one;o=vec4(grain(mix(wall*.92,col,lit),.03),1.);}`,st,L=>{L0=L
 q+=(at(st.p)-q)*L.k;const i=Math.min(N-1,Math.floor(q)),x=q-i,P=part(x),d=K[i],w=word(L,i),b=L.film(d.id),a=i?L.film(K[i-1].id):b,M=i?b:L.film('letters',Kit.base+'video/letters.mp4',Kit.base+'img/letters.webp')
 // get the next ones ready while there is time
 if(L.n>30){for(let j=i?i:1;j<Math.min(N,i+3);j++)if(j!==i&&!word(L,j))break;if(x>.35&&K[i+1])L.film(K[i+1].id)}
 show(i===0?(x<.62?['letters',d.id]:[d.id]):x<.3?[K[i-1].id,d.id]:x<.44?[d.id,K[i-1].id]:[d.id])
 if(L.n%60===0)K.forEach((k,j)=>{if(Math.abs(j-i)>2){L.free(k.id);Kit.clips[k.id]?.drop()}});if(i>1&&L.n%60===0){L.free('letters');Kit.clips.letters?.drop()}
 if(!w||!w.x||!b||!a||!M)return false
 // the camera: 1 = the whole word in view, below -TH = through the wall
 const e=-TH-.02,d0=P.dive,go=d0*d0*(2.2-1.2*d0),rest=1+(L.n<400?(1-ease(0,1.6,L.time))*.16:0),dist=x<.34&&i?e+(1-e)*(1-Math.pow(1-P.out,1.7)):rest+(e-1)*go,near=1-clamp((dist-e)/(1-e)),pull=1-Math.pow(1-clamp(near*1.12),2.2),cam=[w.spot[0]*pull,w.spot[1]*pull+(1-pull)*((L.shape==='t'?d.yt:d.y)||0)]
 const rA=blend(seat(L,a.r),full,ease(0,.2,x)),rB=blend(full,seat(L,b.r),P.slab),la=lay(L,a,rA),lb=lay(L,b,rB)
 // the word must fit the height too, on short wide windows
 const far=1/(L.shape==='t'?.96:i?.87:.93)*Math.max(1,w.tall*.93/(L.H/L.W)/.92)
 L.bind('S',w);L.bind('A',a);L.bind('B',b);L.bind('M',M);L.gl.uniform4fv(L.U.g,w.G)
 const tint=k=>k.tint||k.wall;L.set({rA,rB,tA:tint(K[Math.max(0,i-1)]),tB:tint(d),fA:la.f,fB:lb.f,lA:la.lod,lB:lb.lod,zA:1.03+.05*x,zB:1.16-.13*ease(.43,1,x),box:w.box,cam,dist,swap:i?P.swap:1,far,roll:(d.roll||0)*Math.sin(clamp(near)*Math.PI),mos:i?0:1-ease(.1,.5,d0),via:L.shape==='t'?d.viat??d.via:d.via,mat:d.mat||0,wall:d.wall,wal2:d.wal2||d.wall,glow:d.glow||[0,0,0],one:1-P.slab*.6})},{away:()=>show([])})
if(!ok)cv.style.background=`url(${Kit.base}img/${K[0].id}/first.webp) center/cover`
})()
