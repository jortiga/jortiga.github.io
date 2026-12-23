// shared by every page: scroll reading, full-screen drawing, game clips as moving textures, the pause button, the menu bar
window.Kit=(()=>{'use strict'
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,ease=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches,tall=()=>innerWidth/innerHeight<.8,el=$('#data'),data=el?JSON.parse(el.textContent):{},base=root.dataset.base||''
const net=navigator.connection||{},thrifty=!!net.saveData||/2g$/.test(net.effectiveType||'')

/* ---------- clips. two at most are ever playing. a still of the very first frame stands in until the video is ready, or for good if the phone refuses to play it */
const clips={};let hold=still||thrifty,wanted=[],blocked=false
const bin=document.createElement('div');bin.setAttribute('aria-hidden','true');bin.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-3';document.body.append(bin)
function clip(id,src=`${base}video/${id}.mp4`,poster=`${base}img/${id}/first.webp`){if(clips[id])return clips[id]
 const c=clips[id]={id,v:null,n:0,img:null},i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>{c.img=i});i.src=poster
 c.load=()=>{if(c.v)return c.v;const v=c.v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='auto';v.tabIndex=-1;v.style.cssText='width:2px;height:2px';v.src=src;bin.append(v)
  // count real new frames, so nothing is uploaded twice
  if(v.requestVideoFrameCallback){const f=()=>{c.n++;v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}else{let t=-1;c.poll=()=>{if(v.currentTime!==t){t=v.currentTime;c.n++}}}
  return v}
 c.drop=()=>{if(!c.v)return;c.v.pause();c.v.removeAttribute('src');c.v.load();c.v.remove();c.v=null}
 return c}
const kick=v=>{if(!v.paused||v.asked)return;v.asked=true;const p=v.play();if(p)p.then(()=>{v.asked=false;blocked=false;label()}).catch(()=>{v.asked=false;v.no=performance.now();if(!hold){blocked=true;label()}})}
// show(['a','b']): the clips on screen right now. everything else rests
const show=ids=>{wanted=ids.slice(0,2)}
const tend=()=>{const on=!hold&&!document.hidden;for(const id in clips){const c=clips[id];if(on&&wanted.includes(id)){const v=c.load();if(v.paused&&performance.now()-(v.no||-1e4)>1500)kick(v)}else if(c.v&&!c.v.paused)c.v.pause();c.poll?.()}}
setInterval(tend,120)
for(const e of['pointerdown','touchend','keydown'])addEventListener(e,()=>{if(blocked&&!hold){for(const id of wanted){const v=clips[id]?.load();if(v){v.no=0;kick(v)}}}},{passive:true})
const btn=$('.hold');function label(){if(!btn)return;const off=hold||blocked;btn.setAttribute('aria-label',off?'Play video':'Pause video');btn.title=off?'Play video':'Pause video';btn.classList.toggle('off',off)}
if(btn)btn.onclick=()=>{if(blocked){blocked=false;hold=false}else hold=!hold;for(const id in clips)if(clips[id].v)clips[id].v.no=0;tend();label();for(const v of $$('video.watch'))hold?v.pause():near(v)&&v.play().catch(()=>{})};label()

/* ---------- is there really a picture in this frame? a phone can say "ready" and hand over an empty one, so look before trusting it */
const eye=document.createElement('canvas');eye.width=eye.height=12;const see=eye.getContext('2d',{willReadFrequently:true}),busy=d=>{let lo=999,hi=-1;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;if(l<lo)lo=l;if(l>hi)hi=l}return hi-lo>9}
const real=v=>{if(v.readyState<2||v.videoWidth<64)return false;try{see.clearRect(0,0,12,12);see.drawImage(v,0,0,12,12);return busy(see.getImageData(0,0,12,12).data)}catch{return false}}
// a clip as a texture. it holds the still picture, drifting slowly like a camera move, until a true frame has been seen on the graphics card. an empty frame never reaches the page
function moving(gl,c,unit,calm){const make=i=>{const x=gl.createTexture();gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,x);if(i)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x}
 const w=c.img.naturalWidth,h=c.img.naturalHeight,pic=make(c.img);gl.generateMipmap(gl.TEXTURE_2D);const x=make();gl.texStorage2D(gl.TEXTURE_2D,1+Math.floor(Math.log2(Math.max(w,h))),gl.RGBA8,w,h)
 const m={x,w,h,r:w/h,n:-1,live:0,born:performance.now(),next:0,last:0},fb=gl.createFramebuffer();let probe=null
 const P=gl.reelProg??=(()=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,`#version 300 es\nout vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,0,1);}`],[gl.FRAGMENT_SHADER,`#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D s;uniform vec3 cam;uniform float a;void main(){o=vec4(texture(s,(v-.5)/cam.z+.5+cam.xy).rgb,a);}`]]){const q=gl.createShader(k);gl.shaderSource(q,s);gl.compileShader(q);gl.attachShader(p,q)}gl.linkProgram(p);return{p,s:gl.getUniformLocation(p,'s'),cam:gl.getUniformLocation(p,'cam'),a:gl.getUniformLocation(p,'a')}})()
 const paint=(a,t)=>{const keep=[gl.getParameter(gl.CURRENT_PROGRAM),gl.getParameter(gl.VIEWPORT),gl.isEnabled(gl.BLEND)],k=still||calm?0:ease(1200,5200,t),z=1+.1*k*(.55+.45*Math.sin(t/5200-1.2)),e=(1-1/z)/2
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);gl.viewport(0,0,w,h);gl.useProgram(P.p);gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,pic);gl.uniform1i(P.s,unit-gl.TEXTURE0);gl.uniform3f(P.cam,Math.sin(t/4300)*e*.9,Math.cos(t/3700)*e*.9,z);gl.uniform1f(P.a,a)
  const bf=a<1&&[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(q=>gl.getParameter(q));if(bf){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}else gl.disable(gl.BLEND)
  gl.drawArrays(gl.TRIANGLES,0,3);if(bf)gl.blendFuncSeparate(...bf);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(...keep[1]);gl.useProgram(keep[0]);if(keep[2])gl.enable(gl.BLEND);else gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,x);gl.generateMipmap(gl.TEXTURE_2D)}
 // put the frame in a spare texture, shrink it, and look at the result
 const proof=v=>{if(v.videoWidth!==w||v.videoHeight!==h)return false;probe??=make();gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,probe);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.generateMipmap(gl.TEXTURE_2D)
  const l=Math.max(0,Math.floor(Math.log2(Math.max(w,h)))-4),pw=Math.max(1,w>>l),ph=Math.max(1,h>>l),d=new Uint8Array(pw*ph*4);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,probe,l);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;if(ok)gl.readPixels(0,0,pw,ph,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return ok&&busy(d)}
 const send=v=>{gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,x);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,v)}
 paint(1,0);c.tex=m
 m.step=()=>{const now=performance.now(),v=c.v,fresh=!!v&&!v.error&&c.n!==m.n&&v.readyState>=2&&c.n>0
  if(!m.live&&fresh&&now>m.next){m.next=now+240;m.n=c.n;if(proof(v)){m.live=now;m.n=-1;gl.deleteTexture(probe);probe=null}}
  if(!m.live){if(!still&&now-m.last>30&&now-m.born>1200){m.last=now;paint(1,now-m.born)}return m}
  if(v&&!v.error&&c.n!==m.n&&v.readyState>=2&&v.videoWidth===w&&v.videoHeight===h){m.n=c.n;send(v);const f=1-(now-m.live)/450;if(f>0)paint(f,m.live-m.born);else gl.generateMipmap(gl.TEXTURE_2D)}
  return m}
 m.free=()=>{for(const t of[x,pic,probe])if(t)gl.deleteTexture(t);gl.deleteFramebuffer(fb)};return m}

/* ---------- ordinary players further down a page: they play while they are on screen */
const near=v=>{const b=v.getBoundingClientRect();return b.top<innerHeight*.8&&b.bottom>innerHeight*.2}
{const W=$$('video.watch');for(const v of W){
 // its still picture lies on top until a true frame has been seen
 if(v.poster){const i=new Image;i.className='cover';i.alt='';i.decoding='async';i.loading='lazy';i.src=v.poster;v.after(i);const id=setInterval(()=>{if(!v.paused&&real(v)){i.classList.add('gone');clearInterval(id)}},200)}
 v.muted=true;v.controls=false;const box=v.parentElement,b=document.createElement('button');b.className='tap';b.type='button';const say=()=>{const on=!v.paused&&!v.ended;box.classList.toggle('playing',on);b.setAttribute('aria-label',(on?'Pause ':'Play ')+(v.dataset.name||'the video'))};box.append(b);b.onclick=()=>{if(v.paused){v.mine=0;v.preload='auto';v.play().catch(()=>{v.controls=true})}else{v.mine=1;v.pause()}};for(const e of['play','pause','ended'])v.addEventListener(e,say);say()}
 if(W.length&&'IntersectionObserver'in window){const o=new IntersectionObserver(l=>{for(const{target:v,isIntersecting:i}of l)if(i){if(!hold&&!v.mine){v.preload='auto';v.play().catch(()=>{})}}else if(!v.paused)v.pause()},{threshold:.35});W.forEach(v=>o.observe(v))}}

/* ---------- story: how far through a tall pinned section we are (0..1). when(k,p) says how present caption k is: [arrived, left] */
function story(sec,when,extra){const says=$$('[data-say]',sec),st={p:0,seen:true,sec}
 st.read=()=>{const vh=innerHeight,r=sec.getBoundingClientRect();st.seen=r.bottom>-10&&r.top<vh+10;st.p=clamp(-r.top/Math.max(1,r.height-vh))
  says.forEach((c,k)=>{const[a,b]=when(k,st.p),o=a*(1-b);if(c.o===o)return;c.o=o;c.style.setProperty('--o',o.toFixed(3));c.style.setProperty('--vis',o>.01?'visible':'hidden');c.style.setProperty('--a',a.toFixed(3));c.style.setProperty('--out',b.toFixed(3));c.style.setProperty('--b',((1-o)*9).toFixed(1));c.toggleAttribute('inert',o<.3)})
  extra?.(st.p,vh)}
 for(const e of['scroll','resize','load','pageshow'])addEventListener(e,st.read,{passive:true});new ResizeObserver(st.read).observe(document.body);st.read();return st}
/* things that arrive as they come up the page: --in 0..1, --s where they sit on the screen */
{const M=$$('[data-in]'),nav=$('.nav'),S=$$('.sheet');let prev=scrollY,on=null
 const go=()=>{const vh=innerHeight;for(const m of M){const b=m.getBoundingClientRect();if(b.top>vh*1.3||b.bottom<-200)continue;const top=m.dataset.in==='own'||still?b.top:b.top;m.style.setProperty('--in',still?1:ease(0,1,(vh-top)/(vh*.5)-b.left/innerWidth*.18).toFixed(3));m.style.setProperty('--s',(((b.top+b.height/2)/vh-.5)*-1).toFixed(3))}
  if(Math.abs(scrollY-prev)>6){nav?.classList.toggle('up',scrollY>prev&&scrollY>vh*.6);prev=scrollY}
  // over a list the menu bar gets a solid strip in that list's own colour, so the name stays readable
  const h=S.find(x=>{const b=x.getBoundingClientRect();return b.top<30&&b.bottom>60})||null;if(h!==on){on=h;if(h&&nav){const c=getComputedStyle(h);nav.style.setProperty('--strip',c.backgroundColor);nav.style.setProperty('--pen',c.color)}root.classList.toggle('strip',!!h)}}
 for(const e of['scroll','resize','load','pageshow'])addEventListener(e,go,{passive:true});new ResizeObserver(go).observe(document.body);go()}

const GLSL=`float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 C(sampler2D s,vec2 q,float l){return textureLod(s,vec2(q.x,1.-q.y),l).rgb;}
vec3 T(sampler2D s,vec2 q){return texture(s,vec2(q.x,1.-q.y)).rgb;}
vec3 soft(sampler2D s,vec2 q){vec2 e=vec2(.045,.028);return(C(s,q,5.)*2.+C(s,q+e,5.)+C(s,q-e,5.)+C(s,q+e*vec2(1,-1),5.)+C(s,q-e*vec2(1,-1),5.))/6.;}
float ember(vec2 u,float n,float sc,float sp){u*=sc;u.y-=t*sp;u.x+=sin(u.y*1.3+n*9.)*.35;vec2 i=floor(u),f=fract(u)-.5;float r=h1(i+n*17.);if(r<.74)return 0.;f-=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.7;float l=dot(f,f);return (.0008/(l+.0006))*(1.-smoothstep(.02,.2,l))*(.6+.4*sin(t*3.+r*40.));}
vec3 grain(vec3 c,float a){return c+(h1(gl_FragCoord.xy+floor(fract(t)*60.)*37.)-.5)*a;}
`
/* ---------- lens: one full-screen shader. samplers and uniforms are found by reading the shader itself */
function lens(cv,body,st,frame,opt={}){const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl){root.classList.add('ready','flat');return null}
 const strip=s=>s.trim().replace(/\[.*/,''),sam=[...body.matchAll(/uniform sampler2D ([^;]+);/g)].flatMap(m=>m[1].split(',').map(strip)),names=[...body.matchAll(/uniform (?:float|vec\d) ([^;]+);/g)].flatMap(m=>m[1].split(',').map(strip))
 const cut=body.lastIndexOf('uniform '),end=body.indexOf('\n',cut)+1,FS=`#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform vec2 res,look;uniform float t,lit;\n${body.slice(0,end)}${GLSL}${body.slice(end)}`
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram()
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es\nout vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,0,1);}`));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);gl.bindVertexArray(gl.createVertexArray())
 const U=Object.fromEntries([...sam,...names,'res','look','t','lit'].map(n=>[n,gl.getUniformLocation(pr,n)]));sam.forEach((n,i)=>gl.uniform1i(U[n],i))
 const L={gl,U,W:1,H:1,shape:'',time:0,dt:0,look:[0,0]},reel={},films={};let scale=1
 const spare=sam.length;gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
 L.tex=(i,wrap=gl.MIRRORED_REPEAT)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+spare);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,wrap);const w=i.naturalWidth||i.videoWidth||i.width,h=i.naturalHeight||i.videoHeight||i.height;return{x,w,h,r:w/h}}
 const load=(src,wrap)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(L.tex(i,wrap)));i.onerror=no;i.src=base+src})
 // get('img/x.webp') -> texture once it is here, else null
 L.get=(k,wrap)=>{if(!(k in reel)){reel[k]=null;load(k,wrap).then(x=>{reel[k]=x}).catch(()=>{})}return reel[k]}
 // film('stormace') -> that game's clip as a texture: its newest true frame, or its still picture
 L.film=(id,src,poster)=>{const c=clip(id,src,poster);if(!films[id]){if(!c.img)return null;films[id]=moving(gl,c,gl.TEXTURE0+spare)}return films[id].step()}
 L.free=id=>{if(films[id]){films[id].free();delete films[id]}}
 L.bind=(n,x)=>{gl.activeTexture(gl.TEXTURE0+sam.indexOf(n));gl.bindTexture(gl.TEXTURE_2D,x.x)}
 L.set=o=>{for(const n in o){const a=o[n];if(Array.isArray(a)||ArrayBuffer.isView(a))gl[`uniform${a.length}f`](U[n],...a);else gl.uniform1f(U[n],a)}}
 // cover: how much of a picture of shape r shows in a space of shape a
 L.fit=(r,a=L.W/L.H)=>a>r?[1,r/a]:[a/r,1]
 const size=()=>{L.shape=tall()?'t':'w';const d=Math.min(devicePixelRatio||1,tall()?opt.most||2.2:2)*scale;L.W=cv.width=Math.max(1,Math.round(cv.clientWidth*d));L.H=cv.height=Math.max(1,Math.round(cv.clientHeight*d));L.d=d;gl.viewport(0,0,L.W,L.H);opt.size?.(L)};size();new ResizeObserver(size).observe(cv)
 const aim=[0,0];addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aim[0]=e.clientX/innerWidth*2-1;aim[1]=1-e.clientY/innerHeight*2}})
 let lit=0,prev=performance.now(),t0=prev,n=0,slow=0;const floor=Math.min(1,.84/Math.min(devicePixelRatio||1,1.35))
 requestAnimationFrame(function draw(ts){requestAnimationFrame(draw);const raw=ts-prev;L.dt=Math.min(.05,Math.max(0,raw/1000));prev=ts;n++;if(n<5||n%15===0)st.read();if(document.hidden||!st.seen){if(L.was){L.was=false;opt.away?.()}return}L.was=true
  // when it runs slowly, draw a little smaller. never so small that it looks soft
  if(n>40&&raw<200){slow=slow*.95+raw*.05;if(slow>25&&scale>floor&&n%40===0){scale=Math.max(floor,scale*.88);size();slow=17}}
  L.time=still?3:(ts-t0)/1000;L.n=n;for(const a of[0,1])L.look[a]+=(aim[a]+(still?0:Math.sin(L.time*(.3+a*.12)+a*2)*.2)-L.look[a])*Math.min(1,L.dt*3)
  L.k=1-Math.exp(-L.dt*(still?60:6));if(frame(L)===false)return
  if(!lit)root.classList.add('ready');lit+=(1-lit)*(1-Math.exp(-L.dt*2.4));L.set({res:[L.W,L.H],look:L.look,t:L.time%600,lit});gl.drawArrays(gl.TRIANGLES,0,3)})
 return L}
return{$,$$,clamp,mix,ease,still,tall,data,base,story,lens,clip,clips,show,near,moving,real,get held(){return hold||blocked}}})()
