// endless wall: drag, throw or use the arrow keys on a bent wall of games that never ends. it also drifts as the page scrolls. tap a tile and it flies out and starts playing
(()=>{'use strict'
const{$,$$,clamp,ease,mix,data,still,show,clip}=Kit,sec=$('#games'),cv=$('#wall'),list=$('.list'),listBtn=$('[data-list]')
// the plain list is in the page for everyone; here it becomes a sheet that opens on request
const openList=()=>{list.hidden=false;$('.shut',list).focus({preventScroll:true});document.documentElement.style.overflow='hidden'},shutList=()=>{list.hidden=true;document.documentElement.style.overflow='';listBtn.focus({preventScroll:true})}
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'}),T=data.tiles,N=T.length,G=14
if(!gl){sec.classList.add('nowall');return}
list.hidden=true;listBtn.onclick=openList;$('.shut',list).onclick=shutList;list.addEventListener('keydown',e=>{if(e.key==='Escape')shutList();if(e.key==='Tab'){const f=$$('a,button',list),i=f.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}})
const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram()
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`in vec2 a;uniform vec4 r;uniform vec2 res,vel;uniform float bend;out vec2 u,q;void main(){vec2 p=r.xy+a*r.zw;float R=length(res)*.5;q=p/R;float d=dot(q,q);p*=mix(1.,1.14/sqrt(1.+.5*d),bend);p-=vel*min(d,1.4)*bend;u=a;gl_Position=vec4(p/(res*.5)*vec2(1,-1),0,1);}`))
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`in vec2 u,q;out vec4 o;uniform sampler2D A,B;uniform vec4 r;uniform vec2 fa,fb;uniform float dim,sharp,lift,pic;void main(){vec2 h=r.zw,p=abs(u)*h-(h-18.);float s=length(max(p,0.))+min(max(p.x,p.y),0.)-18.,al=1.-smoothstep(-.7,.7,s);if(al<.003)discard;
vec2 t=u*.5*fa;t=t*(1.-pic*(.07+lift*.05))+.5-pic*q*.03;vec3 c=texture(A,t).rgb;if(sharp>0.)c=mix(c,texture(B,u*.5*fb+.5).rgb,sharp);c*=dim*(1.-.5*smoothstep(.45,1.25,dot(q,q))*(1.-sharp));o=vec4(c*al,al);}`))
gl.linkProgram(pr);gl.useProgram(pr);const L=Object.fromEntries(['r','res','vel','bend','A','B','fa','fb','dim','sharp','lift','pic'].map(n=>[n,gl.getUniformLocation(pr,n)]))
const V=[],I=[];for(let y=0;y<=G;y++)for(let x=0;x<=G;x++)V.push(x/G*2-1,y/G*2-1);for(let y=0;y<G;y++)for(let x=0;x<G;x++){const i=y*(G+1)+x;I.push(i,i+1,i+G+1,i+1,i+G+2,i+G+1)}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);const at=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0)
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(L.A,0);gl.uniform1i(L.B,1)
const tex=(i,unit=0)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);return x}
const flat=c=>{const k=document.createElement('canvas');k.width=k.height=4;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,4,4);return tex(k)}
const img=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=no;i.src=s})
// every tile is painted once, words included, so the words bend with the wall
const paint=(t,i)=>{const k=document.createElement('canvas');k.width=640;k.height=900;const x=k.getContext('2d')
 if(i){x.drawImage(i,0,0,640,900);const g=x.createLinearGradient(0,600,0,900);g.addColorStop(0,'rgba(8,9,12,0)');g.addColorStop(.6,'rgba(8,9,12,.72)');g.addColorStop(1,'rgba(8,9,12,.92)');x.fillStyle=g;x.fillRect(0,600,640,300);x.fillStyle='#fff';let s=t.size||88;do x.font=t.f.replace('$',s--+'px');while(x.measureText(t.name).width>570);x.fillText(t.name,34,t.tag?800:852);if(t.tag){x.font='500 34px H';x.fillStyle='#ffd84a';x.fillText(t.tag,36,848)}}
 else{x.fillStyle=t.bg;x.fillRect(0,0,640,900);x.fillStyle=t.ink;const w=t.big.split('|');let s=330;do x.font=`400 ${s-=4}px Anton`;while(Math.max(...w.map(v=>x.measureText(v).width))>580||s*1.02*w.length>690);w.forEach((v,n)=>x.fillText(v,30,s*.92+34+n*s*1.02));x.font='500 40px H';if(t.small)t.small.split('|').forEach((v,n,a)=>x.fillText(v,36,856-(a.length-1-n)*50))}
 return tex(k)}
const blank=flat('#1a1d24'),X=T.map(()=>null);let begun=false
const begin=()=>{if(begun)return;begun=true;(async()=>{await Promise.all(['400 80px Anton','500 36px H',...new Set(T.filter(t=>t.f).map(t=>t.f.replace('$','60px')))].map(f=>document.fonts.load(f))).catch(()=>{});for(let n=0;n<N;n++){const t=T[n];if(t.big)X[n]=paint(t);else img(`${Kit.base}img/${t.id}/${t.pic}.webp`).then(m=>{X[n]=paint(t,m)}).catch(()=>{});await new Promise(r=>setTimeout(r,30))}})()}
let W=1,H=1,cw=1,ch=1,x=0,y=0,vx=still?0:-60,vy=still?0:-30,lx=0,ly=0,held=null,moved=0,open=null,o=0,sk=0,hover='',lifts={},touched=false,B=null,Bn=-1,Br=.5625
const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;gl.viewport(0,0,cv.width,cv.height);cw=W<760?W*.52:Math.max(240,Math.min(W*.21,H*.46));ch=cw*1.406};size();new ResizeObserver(size).observe(cv);x=cw*.2;y=ch*.1
const which=(c,r)=>(((c*5+r*7)%N)+N)%N,gap=12,R=()=>Math.hypot(W,H)/2
const place=(c,r)=>[c*cw+x,r*ch+y+(c&1?ch*.5:0)],bend=([a,b])=>{const d=(a*a+b*b)/R()**2,s=1.14/Math.sqrt(1+.5*d);return[a*s,b*s,1.14/(1+.5*d)**1.2]}
const cells=()=>{const l=[],w=W*.6+cw,h=H*.6+ch;for(let c=Math.floor((-w-x)/cw);c<=(w-x)/cw;c++)for(let r=Math.floor((-h-y)/ch)-1;r<=(h-y)/ch;r++)l.push([c,r]);return l}
const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}
const hit=(mx,my)=>{mx-=W/2;my-=H/2;let b=null,bd=1e9;for(const[c,r]of cells()){const[a,e,s]=bend(place(c,r)),dx=Math.abs(mx-a)/(cw*s/2),dy=Math.abs(my-e)/(ch*s/2);if(dx<1&&dy<1&&dx+dy<bd){bd=dx+dy;b=[c,r]}}return b}
const about=$('.about'),hint=()=>{touched=true;$('.hint')?.classList.add('gone')}
const go=(c,r)=>{const t=T[which(c,r)];if(t.big){if(t.go)$(t.go).scrollIntoView({behavior:still?'auto':'smooth'});return}open=[c,r];vx=vy=0;sk=0;hint();const g=data.games[t.id],h=$('h3',about);const nm=g.name.split(': ');h.textContent=nm[0];if(nm[1]){const m=document.createElement('small');m.textContent=nm[1];h.append(m)}h.style.font=t.f.replace('$','60px');h.style.fontSize='';$('p',about).textContent=g.line;$('b',about).textContent=g.soon||'';$('b',about).hidden=!g.soon;$('.see',about).href=t.id+'/';about.hidden=false;Bn=-1;clip(t.id).load();$('.see',about).focus({preventScroll:true});sec.classList.add('opened')
 // bring the whole wall into view, so nothing opens half off the screen
 const b=sec.getBoundingClientRect();if(b.top>4)scrollTo({top:scrollY+b.top+2,behavior:still?'auto':'smooth'});else if(b.bottom<innerHeight-4)scrollTo({top:scrollY+b.bottom-innerHeight,behavior:still?'auto':'smooth'})}
const shut=()=>{if(!open)return;open=null;about.hidden=true;show([]);sec.classList.remove('opened')}
cv.addEventListener('pointerdown',e=>{if(open){shut();return}const[a,b]=pos(e);held={x:a,y:b,t:e.timeStamp};moved=0;vx=vy=0;cv.setPointerCapture(e.pointerId);cv.classList.add('held')})
cv.addEventListener('pointermove',e=>{const[a,b]=pos(e);if(!held){if(e.pointerType==='mouse'&&!open)hover=String(hit(a,b));return}const dx=a-held.x,dy=b-held.y,dt=Math.max(6,e.timeStamp-held.t);x+=dx*1.15;y+=dy*1.15;moved+=Math.abs(dx)+Math.abs(dy);vx=vx*.6+dx/dt*460;vy=vy*.6+dy/dt*460;held={x:a,y:b,t:e.timeStamp};if(moved>30&&!touched)hint()})
const up=e=>{if(!held)return;const l=held;held=null;cv.classList.remove('held');if(e.timeStamp-l.t>90)vx=vy=0;if(e.type==='pointerup'&&moved<8){const c=hit(...pos(e));if(c)go(...c)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>hover='')
// the wheel scrolls the page as usual. a sideways wheel moves the wall
cv.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.2&&!open){e.preventDefault();vx-=e.deltaX*5;hint()}},{passive:false})
addEventListener('keydown',e=>{if(!list.hidden)return;if(e.key==='Escape'&&open){shut();cv.focus({preventScroll:true})}if(document.activeElement!==cv)return;const k={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(k&&!open){e.preventDefault();vx+=k[0]*900;vy+=k[1]*900;hint()}if(e.key==='Enter'){const c=hit(W/2,H/2);if(c){e.preventDefault();go(...c)}}})
$('[data-shut]',about).onclick=()=>{shut();cv.focus({preventScroll:true})}
$('[data-next]',about).onclick=()=>{let[c,r]=open||[0,0];const was=T[which(c,r)].id;do c++;while(T[which(c,r)].big||T[which(c,r)].id===was);o=.35;const[a,b]=place(c,r);x-=a;y-=b;go(c,r)}
const quad=(r,b,t,dim,s,l,p,A=.711)=>{const a=r[2]/r[3];gl.uniform4f(L.r,...r);gl.uniform1f(L.bend,b);gl.uniform1f(L.dim,dim);gl.uniform1f(L.sharp,s);gl.uniform1f(L.lift,l);gl.uniform1f(L.pic,p);gl.uniform2f(L.fa,...(a>A?[1,A/a]:[a/A,1]));gl.uniform2f(L.fb,...(a>Br?[1,Br/a]:[a/Br,1]));gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0)}
// the clip of the open tile: its newest true frame, or its still picture
let roll=null,rid='';const live=()=>{const id=T[which(...open)].id,c=clip(id);show([id]);if(rid!==id){roll?.free();roll=B=null;rid=id}if(!roll){if(!c.img)return;roll=Kit.moving(gl,c,gl.TEXTURE1)}roll.step();B=roll.x;Bn=1;Br=roll.r;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B)}
let prev=performance.now(),last=null,sy=scrollY,seen=false;new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)begin();else shut()},{rootMargin:'120% 0px'}).observe(sec);let on=false;new IntersectionObserver(e=>{on=e.at(-1).isIntersecting;if(!on)shut()}).observe(cv)
requestAnimationFrame(function draw(ts){requestAnimationFrame(draw);const dt=Math.min(.05,(ts-prev)/1000);prev=ts;const ds=scrollY-sy;sy=scrollY;if(document.hidden||!on)return
 if(!open&&!still)y-=clamp(ds,-200,200)*.34;if(open&&sec.getBoundingClientRect().bottom<innerHeight*.7)shut()
 if(!held){x+=vx*dt;y+=vy*dt;const f=Math.exp(-dt*(open?9:2.4));vx*=f;vy*=f;if(!open&&!still){const k=touched?.35:1;vx=-60*k+(vx+60*k)*.97;vy=-30*k+(vy+30*k)*.97}}
 lx+=(clamp(vx*.05,-90,90)-lx)*Math.min(1,dt*8);ly+=(clamp(vy*.05,-90,90)-ly)*Math.min(1,dt*8);o+=((open?1:0)-o)*(1-Math.exp(-dt*(still?60:6.5)));if(open){last=open;live()}sk+=((open&&Bn!==-1?1:0)-sk)*Math.min(1,dt*(open?7:12))
 gl.clearColor(.043,.047,.059,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(L.res,W,H);gl.uniform2f(L.vel,lx,ly);let top=null
 for(const[c,r]of cells()){const i=which(c,r),k=c+','+r,g=place(c,r),h=k===hover&&!open?1:0;lifts[k]=(lifts[k]||0)+(h-(lifts[k]||0))*Math.min(1,dt*8);if(lifts[k]<.003)delete lifts[k];const q=lifts[k]||0,rr=[g[0],g[1],cw/2-gap/2+q*5,ch/2-gap/2+q*7];if(o>.004&&last&&c===last[0]&&r===last[1]){top=[rr,i];continue}quad(rr,1,X[i]||blank,1-o*.9,0,q,T[i].big?0:1)}
 if(top){const[r,i]=top,small=W<760,wide=Br>1;let h=small?(wide?W*.94/1.45:H*.49):wide?Math.min(H*.66,W*.52/1.5):H*.88,w=small?(wide?W*.94:h*.5625):wide?h*1.5:h*.5625
  const e=ease(0,1,o),b=bend(r),z=[small?0:wide?-W*.5+w/2+W*.034:-W*.17,small?-H*.5+h/2+H*.1:0,w/2,h/2],s=[b[0],b[1],r[2]*b[2],r[3]*b[2]];quad(s.map((v,n)=>v+(z[n]-v)*e),0,X[i]||blank,1,B?sk:0,0,1)}})
})()
