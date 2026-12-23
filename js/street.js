// Street Brawlers: one printed page. the camera flies from panel to panel, lands with a thump, and one panel turns from ink into the game itself
(()=>{'use strict'
const{$,$$,clamp,ease,tall,data,still,story,show,clip}=Kit,P=data.panels,n=P.length,cv=$('#page'),words=$('#words'),boxes=$$('.panel',words),pin=$('.pin'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
const st=story($('#top'),(k,p)=>[1,ease(.012,.05,p)]);if(!gl)return
const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram()
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`uniform vec2 q[4];uniform vec3 cam;uniform float rot;uniform vec2 view;out vec2 w;void main(){int i=gl_VertexID;w=q[i];vec2 p=(w-cam.xy)*cam.z;float c=cos(rot),s=sin(rot);p=mat2(c,s,-s,c)*p;gl_Position=vec4(p/(view*.5)*vec2(1,-1),0,1);}`))
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`in vec2 w;out vec4 o;uniform sampler2D A;uniform vec4 r;uniform vec2 fit,mid;uniform vec3 flat3;uniform float kind,real,lit,dpr,gain,ink;
float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){if(kind<.5){vec2 c=mat2(.707,.707,-.707,.707)*w/9.;float d=length(fract(c)-.5);o=vec4(flat3*(1.-.055*(1.-smoothstep(.2,.26,d))),1);return;}if(kind<1.5){o=vec4(flat3,1);return;}
 vec2 u=(w-r.xy)/r.zw,t0=clamp((u-.5)*fit+mid,.002,.998),px=fwidth((u-.5)*fit)*1.15;float sz0=float(textureSize(A,0).x),lo=log2(max(px.x*sz0,1.));vec3 a=texture(A,t0).rgb,src=textureLod(A,t0,lo+1.6).rgb,b=gain>1.05?1.-exp(-src*gain*1.25):src;
 float l=L(b);vec3 h=mix(vec3(l),b,1.6);h=clamp(h/(max(max(h.r,h.g),h.b)+.05),0.,1.);float q=clamp(pow(l,.62)*1.25,0.,1.),lv=q*4.,f=fract(lv);q=(floor(lv)+smoothstep(.42,.58,f))/4.;
 vec3 c=mix(h*mix(.35,1.05,q),vec3(1.,.97,.9),smoothstep(.8,1.,q)*.3);
 vec2 g=mat2(.866,.5,-.5,.866)*(gl_FragCoord.xy/dpr)/5.2;float d1=length(fract(g)-.5),sz=.5*(1.-smoothstep(.12,.8,l));c*=mix(1.,.5,(1.-smoothstep(sz-.1,sz+.06,d1))*step(.03,sz));
 float e=0.;for(int i=0;i<2;i++){vec2 k=max(px*(i==0?1.6:2.6),vec2(.9/sz0));float x=L(textureLod(A,t0+vec2(k.x,0),lo+.6).rgb)-L(textureLod(A,t0-vec2(k.x,0),lo+.6).rgb),y=L(textureLod(A,t0+vec2(0,k.y),lo+.6).rgb)-L(textureLod(A,t0-vec2(0,k.y),lo+.6).rgb);e=max(e,length(vec2(x,y)));}
 c*=1.-smoothstep(.1,.26,e*min(gain,2.))*.92;c=mix(vec3(.05,.045,.06),c,smoothstep(.02,.06,l));
 // painted panels keep their paint and only get the printer's dots
 float d2=length(fract(g*1.2)-.5);vec3 pt=a*(1.-.25*min(1.,ink*8.)*(1.-smoothstep(.1,.42,d2))*(1.-L(a)));c=mix(pt,c,ink);
 float wp=real*1.3-.15-(u.x*.7+u.y*.3);c=mix(c,a,smoothstep(-.02,.02,wp));c=mix(c,vec3(1.),(1.-smoothstep(0.,.012,abs(wp)))*step(.001,real)*step(real,.999));o=vec4(mix(vec3(.96,.92,.82),c,lit),1);}`))
gl.linkProgram(pr);gl.useProgram(pr);const U={};for(const k of['q','cam','rot','view','A','r','fit','mid','flat3','kind','real','lit','dpr','gain','ink'])U[k]=gl.getUniformLocation(pr,k);gl.uniform1i(U.A,0);gl.bindVertexArray(gl.createVertexArray())
const T={},put=(i,x=gl.createTexture())=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);return x}
const tex=f=>{if(!(f in T)){T[f]=null;const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>{T[f]={x:put(i),r:i.naturalWidth/i.naturalHeight,b:performance.now()};if(f===P[0].pic)document.documentElement.classList.add('ready')});i.src=`${Kit.base}img/streetbrawlers/${f}.webp`}return T[f]}
let film=null;const live=()=>{const c=clip('streetbrawlers');if(!film){if(!c.img)return null;film=Kit.moving(gl,c,gl.TEXTURE0);film.b=performance.now()}return film.step()}
let W=1,H=1,D=1,small=false,R=[],F=[],Q=[],page=[0,0,1,1]
const size=()=>{D=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*D;cv.height=H*D;gl.viewport(0,0,cv.width,cv.height);small=tall()||innerWidth<760;R=P.map(p=>small?p.high:p.wide)
 page=[Math.min(...R.map(r=>r[0]))-34,Math.min(...R.map(r=>r[1]))-34,Math.max(...R.map(r=>r[0]+r[2]))+34,Math.max(...R.map(r=>r[1]+r[3]))+34]
 // four corners each, a little crooked
 Q=R.map((r,i)=>{const s=(P[i].cut||[0,0,0,0]).map(v=>small?0:v),[x,y,w,h]=r;return[[x+s[0],y],[x+w+s[1],y],[x+s[2],y+h],[x+w+s[3],y+h]]})
 const vh=innerHeight;F=R.map((r,i)=>[r[0]+r[2]/2,r[1]+r[3]/2,Math.min(W/r[2],vh/r[3])*(small?.93:.9),(P[i].tilt||0)*(small?.5:1)]);const pw=page[2]-page[0],ph=page[3]-page[1];F.push(small?[450,R.at(-2)[1]+60,W/1650,-.07]:[(page[0]+page[2])/2,(page[1]+page[3])/2,Math.min(W/pw,vh/ph)*.98,-.04])
 // it opens as a picture that fills the whole screen; only when you scroll does it turn out to be a page
 const c=R[0];F.unshift([c[0]+c[2]*.5,c[1]+c[3]*.5,Math.max(W/c[2],vh/c[3])*1.03,0]);boxes.forEach((b,i)=>{const r=R[i];Object.assign(b.style,{left:r[0]+'px',top:r[1]+'px',width:r[2]+'px',height:r[3]+'px',fontSize:(small?17:Math.max(19,Math.min(27,W/58)))/F[i+1][2]+'px'})})};size();new ResizeObserver(size).observe(cv)
let q=st.p,prev=performance.now(),cnt=0,thump=-9,power=0;const pop=P.map(()=>0),was=P.map(()=>false),real=P.map(()=>0)
const mixA=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),quad=c=>gl.uniform2fv(U.q,c.flat()),hit=k=>{if(still)return;thump=performance.now()/1000;power=k}
const grow=(c,g)=>{const x=c.reduce((s,p)=>s+p[0],0)/4,y=c.reduce((s,p)=>s+p[1],0)/4;return c.map(p=>[p[0]+Math.sign(p[0]-x)*g,p[1]+Math.sign(p[1]-y)*g])}
// tap anywhere on the page to land a punch
let down=null;pin.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,scrollY]});pin.addEventListener('click',e=>{if(e.target.closest('a,button')||!down||Math.abs(scrollY-down[2])>6)return;const b=document.createElement('b'),r=pin.getBoundingClientRect();b.className='tapboom';b.setAttribute('aria-hidden','true');b.textContent=Math.random()<.25?'CRITICAL!':'KRAK!';b.style.cssText=`left:${e.clientX-r.left}px;top:${e.clientY-r.top}px;--r:${(Math.random()*30-15).toFixed(0)}deg`;pin.append(b);setTimeout(()=>b.remove(),750);hit(1)})
requestAnimationFrame(function draw(ts){requestAnimationFrame(draw);const dt=Math.min(.05,(ts-prev)/1000);prev=ts;if(++cnt<5||cnt%15===0)st.read();if(document.hidden||!st.seen){if(cnt%30===0)show([]);return}
 q+=(st.p-q)*(1-Math.exp(-dt*(still?60:5)))
 const N=F.length-1,x=clamp(q)*N,i=Math.min(N-1,Math.floor(x)),k=i===0?ease(.08,1,x):ease(.45,1,x-i),a=F[i],b=F[i+1],c=mixA(a,b,k);c[2]=Math.exp(Math.log(a[2])*(1-k)+Math.log(b[2])*k)*(i&&i<N-1?1-.3*Math.sin(k*Math.PI)**2:1);c[3]+=i?Math.sin(k*Math.PI)*.05*(i&1?1:-1):0
 const now=x-1,age=ts/1000-thump,sk=age<1?Math.exp(-age*8)*power/c[2]:0;c[0]+=Math.sin(age*70)*sk*16;c[1]+=Math.cos(age*83)*sk*20;c[3]+=Math.sin(age*60)*sk*c[2]*.008
 const cy=c[1]+(cv.clientHeight-innerHeight)/2/c[2]
 words.style.transform=`rotate(${c[3]}rad) scale(${c[2]}) translate(${-c[0]}px,${-c[1]}px)`
 boxes.forEach((e,j)=>{const d=now-j,want=(d>(j?-.3:-.05)&&d<.62)||now>n-.6?1:0;if(want&&!was[j]&&P[j].hit&&d<.6)hit(P[j].hit);was[j]=!!want;pop[j]+=(want-pop[j])*(1-Math.exp(-dt*(want?7:11)));if(Math.abs(pop[j]-(e.p??-1))>.002){e.p=pop[j];[...e.children].forEach((m,z)=>{const u=clamp(pop[j]*1.5-z*.25);m.style.setProperty('--pop',still?want:(u<1?1-Math.pow(1-u,3)*Math.cos(u*7):1).toFixed(3))})}
  if(P[j].live){const w=d>-.1&&d<.62?1:0;real[j]+=(w-real[j])*(1-Math.exp(-dt*(w?2.2:4)))}})
 const L=P.findIndex(p=>p.live);show(Math.abs(now-L)<1.2||now>n-.8?['streetbrawlers']:[])
 gl.uniform3f(U.cam,c[0],cy,c[2]);gl.uniform1f(U.rot,c[3]);gl.uniform2f(U.view,W,H);gl.uniform1f(U.dpr,D);gl.clearColor(.7,.07,.05,1);gl.clear(gl.COLOR_BUFFER_BIT)
 const pc=[[page[0],page[1]],[page[2],page[1]],[page[0],page[3]],[page[2],page[3]]];gl.uniform1f(U.kind,1);gl.uniform3f(U.flat3,.3,.02,.02);quad(pc.map(p=>[p[0]+26,p[1]+26]));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.uniform1f(U.kind,0);gl.uniform3f(U.flat3,.965,.925,.83);quad(pc);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 P.forEach((p,j)=>{const r=R[j];if(Math.hypot(r[0]+r[2]/2-c[0],r[1]+r[3]/2-cy)*c[2]>Math.hypot(W,H)*.5+Math.hypot(r[2],r[3])*c[2]*.5){if(Math.abs(j-now)<2.5&&!p.live)tex(p.pic);return}gl.uniform1f(U.kind,1);gl.uniform3f(U.flat3,.066,.06,.066);quad(grow(Q[j],7));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  const A=p.live?live():tex(p.pic);if(!A)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.x);const s=r[2]/r[3],m=(small?p.midt:p.mid)||[.5,.5],z=(small?p.zt:p.z)||1,f=(s>A.r?[1,A.r/s]:[s/A.r,1]).map(v=>v*.97/z),pan=clamp((c[0]-r[0]-r[2]/2)/r[2],-1,1)*.06,pan2=clamp((cy-r[1]-r[3]/2)/r[3],-1,1)*.06
  gl.uniform1f(U.kind,2);gl.uniform4f(U.r,...r);gl.uniform2f(U.fit,...f);gl.uniform2f(U.mid,clamp(m[0],f[0]/2,1-f[0]/2)-pan*(1-f[0]),clamp(m[1],f[1]/2,1-f[1]/2)-pan2*(1-f[1]));gl.uniform1f(U.real,real[j]);gl.uniform1f(U.gain,p.gain||1);gl.uniform1f(U.ink,j===0?ease(.2,1,x)*.12:p.ink??.5);gl.uniform1f(U.lit,ease(0,500,performance.now()-A.b));quad(Q[j]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)})})
})()
