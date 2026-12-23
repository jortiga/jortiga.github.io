// front page: one roll of film, threaded back and forth across the whole page, every frame a game that is playing. drag it, or tap a frame and it opens up to fill the page.
// more games only make the film longer: nothing here counts them. they come nine to a video (see tools/reel.py) and only the two videos most in view ever play
(()=>{'use strict'
const{$,$$,clamp,ease,mix,data,still,show,tall,base}=Kit,G=data.games,N=G.length,PER=9,root=document.documentElement
const sec=$('#games'),cv=$('#roll'),lead=$('.lead'),box=$('.game'),list=$('.list'),listBtn=$('[data-list]')

/* ---------- the plain list, for anyone who would rather read */
const openList=()=>{list.hidden=false;$('.shut',list).focus({preventScroll:true});root.style.overflow='hidden'},shutList=()=>{list.hidden=true;root.style.overflow='';listBtn.focus({preventScroll:true})}
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
if(!gl){root.classList.add('flat','ready');return}
list.hidden=true;listBtn.onclick=openList;$('.shut',list).onclick=shutList
list.addEventListener('keydown',e=>{if(e.key==='Escape')shutList();if(e.key==='Tab'){const f=$$('a,button',list),i=f.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}})

/* ---------- drawing. PLACE is the shape of the film in space, written once here and once in P() below: keep them the same */
const PLACE=`uniform vec4 row;uniform vec3 rot;uniform float asp;const float FAR=3.4;
vec4 place(float x,float v){float a=.17*sin(x*1.1+row.z*2.1),z=-.07*x*x+.09*sin(x*1.3+row.z*1.7);vec3 p=vec3(x,row.x+v*row.y*cos(a),z+v*row.y*sin(a));vec3 c=cos(rot),s=sin(rot);
p.xy=vec2(p.x*c.z-p.y*s.z,p.x*s.z+p.y*c.z);p.xz=vec2(p.x*c.y+p.z*s.y,p.z*c.y-p.x*s.y);p.yz=vec2(p.y*c.x-p.z*s.x,p.y*s.x+p.z*c.x);return vec4(p.x/asp,p.y,0,1.-p.z/FAR);}`
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(k);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
const film=prog(`in vec2 a;uniform vec2 at;out vec2 q;out float wx;${PLACE}
void main(){float x=at.x+(a.x*.5+.5)*at.y;q=a;wx=x/asp;gl_Position=place(x,a.y);}`,
`in vec2 q;in float wx;out vec4 o;uniform sampler2D S,T;uniform vec4 row,cell,lab;uniform vec2 at,img;uniform float vel,hot,dim,lit,has,up;uniform vec3 fade;
float box(vec2 p,vec2 h,float r){p=abs(p)-h+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
void main(){float hh=row.y,pw=at.y,band=(1.-img.y)*.5*hh;
// four holes to a frame, along both edges
vec2 m=vec2((fract((q.x*.5+.5)*4.)-.5)*pw*.25,(abs(q.y)-(1.+img.y)*.5)*hh),h=vec2(.21*pw*.25,.5*band);float d=box(m,h,h.x*.42),fw=max(fwidth(q.x)*pw*.5,1e-5),hole=smoothstep(-fw,fw,d);
float sheen=exp(-pow((wx-.5*sin(row.z*2.3+1.))/.2,2.))+.5*exp(-pow((wx+.7*sin(row.z*1.7+2.))/.1,2.));
vec3 c=mix(vec3(.060,.036,.027),vec3(.165,.086,.047),smoothstep(.3,1.,abs(q.y)))+sheen*vec3(.17,.13,.10)*(.65+.35*q.y);
c+=vec3(.30,.17,.08)*smoothstep(fw*3.5,0.,d)*.5;
float oy=(1.-q.y)/((1.-img.y)*.24);if(oy>.12&&oy<.96)c+=vec3(1.,.60,.20)*.62*texture(T,lab.xy+vec2(q.x*.5+.5,.82+.18*(oy-.12)/.84)*lab.zw).a;
// the picture
vec2 p=vec2(q.x*pw*.5,q.y*hh);float e=box(p,vec2(img.x*pw*.5,img.y*hh*.985),.016),pic=1.-smoothstep(-fw,fw,e);
if(pic>0.){vec2 u=vec2(q.x/img.x*.5+.5,.5-.5*q.y/img.y),gx=dFdx(q)*vec2(.5/img.x,-.5/img.y)*cell.zw,gy=dFdy(q)*vec2(.5/img.x,-.5/img.y)*cell.zw;vec3 s=vec3(0);vec4 n=vec4(0);
 for(int i=0;i<7;i++){vec2 k=u;k.x+=(float(i)-3.)/3.*vel;vec2 z=clamp((k-.5)*(1.-.03*hot)+.5,vec2(.006),vec2(.994));s+=textureGrad(S,cell.xy+z*cell.zw,gx,gy).rgb;
  vec2 l=vec2(k.x,up>0.?(k.y-.065)/.34+up:(k.y-.66)/.34);if(l.y>0.&&l.y<1.&&k.x>0.&&k.x<1.)n+=vec4(1,1,1,1)*texture(T,lab.xy+l*vec2(1,.8)*lab.zw);if(vel<.004){s*=7.;n*=7.;break;}}
 s/=7.;n/=7.;s=mix(vec3(.09,.085,.09),s,has);s*=1.-.84*smoothstep(.46,.98,up>0.?1.06-u.y*1.5:u.y);s=mix(s,n.rgb/max(n.a,.001),n.a);s*=1.+.16*hot;s+=sheen*.045;s*=1.-.35*pow(abs(q.x),6.);c=mix(c,s,pic);}
c+=vec3(1.,.86,.62)*hot*(smoothstep(fw*4.+.006,0.,abs(e)))*.9;
float y=gl_FragCoord.y;c*=dim*lit*mix(fade.z,1.,smoothstep(fade.x,fade.y,y));float glow=dim*lit*mix(fade.z,1.,smoothstep(fade.x,fade.y,y));vec3 through=vec3(1.,.80,.55)*(.26+.5*sheen+.16*hot)*glow;o=vec4(mix(through,c,hole),1);}`)
// the chosen frame, on its way to filling the page
const big=prog(`in vec2 a;uniform vec2 at,img;uniform float open,lean;out vec2 q;${PLACE}
void main(){vec2 b=a*img;vec4 c=place(at.x+(b.x*.5+.5)*at.y,b.y);float k=clamp(open*1.12-.12*(.5+.25*a.x*lean-.25*a.y),0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);q=a;gl_Position=vec4(mix(c.xy/c.w,a*1.002,k),0,1);}`,
`in vec2 q;out vec4 o;uniform sampler2D S,C;uniform vec4 cell;uniform float now,m,rc,side,lit,open,fine;
vec2 fit(float r){return now>r?vec2(1.,r/now):vec2(now/r,1.);}
void main(){vec2 u=vec2(q.x*.5+.5,.5-.5*q.y),k=clamp((u-.5)*fit(.8)+.5,vec2(.006),vec2(.994));vec3 a=textureLod(S,cell.xy+k*cell.zw,0.).rgb,b=vec3(0);
if(m>0.){vec2 z=(u-.5)*fit(rc)+.5;b=texture(C,z).rgb;
 // a tall clip on a wide page: the clip itself at the side, its own light spread behind it
 if(side>0.){vec2 e=vec2(.05,.03);vec3 g=vec3(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)g+=textureLod(C,(u-.5)*fit(rc)*.8+.5+e*vec2(i,j),5.).rgb;g*=.42/9.;float w=min(.55,.98/now),pa=w*now,x=(u.x-1.+w)/w;vec2 f=pa>rc?vec2(1.,rc/pa):vec2(pa/rc,1.);b=mix(b,mix(g,texture(C,(vec2(x,u.y)-.5)*f+.5).rgb,smoothstep(.0,.16,x)),side);}}
vec3 c=mix(a,b,m);o=vec4(c*lit,1);}`)
const back=prog(`in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,0,1);}`,`in vec2 q;out vec4 o;uniform float lit,asp;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){float d=length((q-vec2(.25,-.15))*vec2(min(asp,1.2),1.));vec3 c=mix(vec3(.105,.068,.052),vec3(.030,.025,.030),smoothstep(0.,1.5,d));o=vec4(c*lit+(h(gl_FragCoord.xy)-.5)*.008,1);}`)
const GX=20,GY=12,V=[],I=[];for(let y=0;y<=GY;y++)for(let x=0;x<=GX;x++)V.push(x/GX*2-1,y/GY*2-1);for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){const i=y*(GX+1)+x;I.push(i,i+1,i+GX+1,i+1,i+GX+2,i+GX+1)}
gl.bindVertexArray(gl.createVertexArray());gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
const SPARE=gl.TEXTURE0+5,use=(p,o,tex)=>{gl.useProgram(p.p);let i=0;for(const n in tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[n]);gl.uniform1i(p.u[n],i++)}for(const n in o){const l=p.u[n];if(l==null)continue;const v=o[n];Array.isArray(v)?gl[`uniform${v.length}f`](l,...v):gl.uniform1f(l,v)}gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0)}
const image=i=>{const x=gl.createTexture();gl.activeTexture(SPARE);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);return x}
const empty=(()=>{const k=document.createElement('canvas');k.width=k.height=2;return image(k)})()

/* ---------- names, each in its game's own lettering, painted nine to a sheet and only when that part of the film comes round */
const names={},tops=[],LW=512,LH=256
const paintNames=async s=>{names[s]=empty;const part=G.slice(s*PER,s*PER+PER);await Promise.all(part.map(g=>document.fonts.load(g.f.replace('$','60px'),g.short).catch(()=>{})).concat(document.fonts.load('600 30px H')))
 const k=document.createElement('canvas');k.width=LW*3;k.height=LH*3;const x=k.getContext('2d')
 part.forEach((g,i)=>{const ox=i%3*LW,oy=(i/3|0)*LH,w=g.short.split(' '),wide=t=>x.measureText(t).width,set=z=>{x.font=g.f.replace('$',z+'px')};let best=null
  // one line, or two broken wherever the letters come out largest
  for(let c=w.length;c>0;c--){const L=c===w.length?[g.short]:[w.slice(0,c).join(' '),w.slice(c).join(' ')];let z=L.length>1?88:112;set(z);const r=Math.max(...L.map(wide));z=Math.min(z,z*(LW-52)/r);if(!best||z*L.length**.35>best.z*best.L.length**.35)best={L,z}}
  set(best.z);x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=14;const up=g.tag?50:14;best.L.forEach((t,n)=>x.fillText(t,ox+26,oy+204-up-(best.L.length-1-n)*best.z*.95));x.shadowBlur=0
  tops[s*PER+i]=Math.max(.01,(204-up-(best.L.length-1)*best.z*.95-x.measureText(best.L[0]).actualBoundingBoxAscent)/(LH*.8))
  if(g.tag){x.font='600 32px H';x.fillStyle='#ffd84a';x.fillText(g.tag,ox+28,oy+194)}
  x.font='600 30px H';x.fillStyle='#fff';x.letterSpacing='3px';x.fillText(`STUDIO 3   ${s*PER+i+1}`,ox+30,oy+248);x.fillText(`${s*PER+i+1}A`,ox+380,oy+248);x.letterSpacing='0px'})
 names[s]=image(k)}
const sheets={},sheet=s=>{const id='roll-'+(s+1),c=Kit.clip(id,base+`video/${id}.mp4?${data.v}`,base+`img/${id}.webp?${data.v}`);if(!sheets[s]){if(!c.img)return null;sheets[s]=Kit.moving(gl,c,SPARE,true)}return sheets[s].step()}
const clips={},clipOf=id=>{const c=Kit.clip(id);if(!clips[id]){if(!c.img)return null;clips[id]=Kit.moving(gl,c,SPARE)}return clips[id].step()},dropClip=id=>{if(clips[id]){clips[id].free();delete clips[id]}Kit.clips[id]?.drop()}

/* ---------- how big the film is and how often it crosses the page. this depends on the screen, never on the number of games */
const F={img:[1/1.055,.8]};let W=1,H=1
const size=()=>{W=cv.clientWidth||1;H=cv.clientHeight||1;const up=tall(),d=Math.min(devicePixelRatio||1,up?2.2:2);cv.width=Math.round(W*d);cv.height=Math.round(H*d);gl.viewport(0,0,cv.width,cv.height);F.d=d
 const a=F.asp=W/H,low=H<520,top=F.top=lead.offsetTop+lead.offsetHeight+(up?6:low?0:4),sh=up?Math.min(W*.95,(H-top)/1.42):(H-top)/(low?1.16:1.42),hh=F.hh=sh/H;F.pitch=2*hh*.8*.8*1.055;F.step=2*a/F.pitch+.5
 F.tilt=[up?-.24:-.2,0,up?.085:.075];F.rows=[];let y=1-2*top/H-hh*(up?.93:.86);for(let r=0;r<9&&y+hh>-1.75;r++,y-=2*hh*1.035){const w={y,r,dir:r%2?-1:1};F.rows.push(w);w.up=P(0,-.72,w)[1]>H-4?1:0}}
const look=[0,0],aim=[0,0],turn=()=>[F.tilt[0]+look[1]*.03,look[0]*.045,F.tilt[2]]
const P=(x,v,w)=>{const s=Math.sin,c=Math.cos,a=.17*s(x*1.1+w.r*2.1),z=-.07*x*x+.09*s(x*1.3+w.r*1.7);let X=x,Y=w.y+v*F.hh*c(a),Z=z+v*F.hh*s(a);const[rx,ry,rz]=turn();[X,Y]=[X*c(rz)-Y*s(rz),X*s(rz)+Y*c(rz)];[X,Z]=[X*c(ry)+Z*s(ry),Z*c(ry)-X*s(ry)];[Y,Z]=[Y*c(rx)-Z*s(rx),Y*s(rx)+Z*c(rx)];const q=1-Z/3.4;return[(X/F.asp/q+1)*W/2,(1-Y/q)*H/2,q]}
new ResizeObserver(size).observe(cv);new ResizeObserver(size).observe(lead);size();document.fonts?.ready.then(size)
// where along the film each crossing starts, and the left edge of frame j on it
let off=.35;const start=w=>off+w.r*F.step,leftOf=(w,j)=>w.dir>0?(j-start(w))*F.pitch-F.asp:F.asp-(j+1-start(w))*F.pitch,which=j=>((j%N)+N)%N
const eachFrame=f=>{const over=(F.asp*.16+.22)/F.pitch,n=2*F.asp/F.pitch;for(const w of F.rows)for(let j=Math.floor(start(w)-over);j<=start(w)+n+over;j++)f(w,j)}
const pick=(px,py)=>{let hit=null;eachFrame((w,j)=>{const x=leftOf(w,j),c=[[0,1],[1,1],[1,-1],[0,-1]].map(([a,b])=>P(x+a*F.pitch,b,w));let s=0;for(let i=0;i<4;i++){const[ax,ay]=c[i],[bx,by]=c[(i+1)%4];s+=Math.sign((bx-ax)*(py-ay)-(by-ay)*(px-ax))}if(Math.abs(s)===4)hit={r:w.r,j,id:which(j)}});return hit}

/* ---------- choosing a game */
let sel=null,k=0,m=0,want=0,pushed=false,keys=false;addEventListener('keydown',()=>{keys=true},true);addEventListener('pointerdown',()=>{keys=false},true)
const h2=$('h2',box),line=$('p',box),go=$('a',box),tag=$('.tag',box)
// the name is as large as it can be in two lines, whatever it says
const fitName=()=>{if(!sel)return;const max=tall()?Math.min(W*.25,H*.15):Math.min(W*.13,H*.26);let z=max;for(;z>24;z*=.95){h2.style.fontSize=z+'px';const s=$('.n',h2);if(s.scrollWidth<=h2.clientWidth+1&&s.getBoundingClientRect().height<z*2.15)break}}
const fill=g=>{h2.style.font=g.f.replace('$','1em/.95');h2.innerHTML='<span class="n"></span>';$('.n',h2).textContent=g.main;if(g.sub){const s=document.createElement('small');s.textContent=g.sub;h2.append(s)}line.textContent=g.line;go.href=base+g.id+'/';$('.vh',go).textContent=': '+g.short;tag.hidden=!g.tag;tag.textContent=g.tag||'';fitName();document.fonts.load(g.f.replace('$','60px'),g.short).then(fitName).catch(()=>{})}
const open=(f,push=true)=>{if(want)return;sel=f;want=1;m=0;vel=0;fill(G[f.id]);root.classList.add('open');box.inert=false;Kit.clip(G[f.id].id);if(push){history.pushState({game:G[f.id].id},'','#'+G[f.id].id);pushed=true}if(keys)setTimeout(()=>want&&go.focus({preventScroll:true}),60);if(scrollY>8)scrollTo({top:0,behavior:'smooth'})}
const close=()=>{if(!want)return;want=0;pushed=false;root.classList.remove('open');box.inert=true;if(keys)cv.focus({preventScroll:true})}
const leave=()=>{if(pushed)history.back();else{close();history.replaceState(null,'',location.pathname+location.search)}}
box.inert=true;$('[data-shut]',box).onclick=leave;addEventListener('keydown',e=>{if(e.key==='Escape'&&want&&list.hidden)leave()});addEventListener('resize',fitName)
addEventListener('popstate',()=>{const g=G.findIndex(x=>'#'+x.id===location.hash);if(g<0)close();else if(!want){bring(g);open(mid(g),false)}})
// roll the film until a given game is in the middle of the page
const M=()=>F.rows[Math.min(1,F.rows.length-1)],mid=g=>{const w=M(),c=start(w)+F.asp/F.pitch;let j=Math.floor(c);for(let i=0;i<=N;i++)for(const n of[j+i,j-i])if(which(n)===g)return{r:w.r,j:n,id:g}},bring=g=>{const w=M(),f=mid(g);off+=f.j+.5-(start(w)+F.asp/F.pitch)}

/* ---------- hands */
let vel=still||Kit.held?0:15,mouse=null,hot=null,held=null,glow={},key=false
const here=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}
const near=y=>{let b=F.rows[0],d=1e9;for(const w of F.rows){const c=P(0,0,w),e=Math.abs(c[1]-y);if(e<d){d=e;b=w}}return b}
cv.addEventListener('pointerdown',e=>{if(want||e.button)return;const[x,y]=here(e);key=false;held={id:e.pointerId,x,y,x0:x,y0:y,t:performance.now(),w:near(y),far:0,last:performance.now(),v:0};vel*=.2;if(e.pointerType!=='mouse')hot=pick(x,y)})
cv.addEventListener('pointermove',e=>{const[x,y]=here(e);if(e.pointerType==='mouse'){aim[0]=x/W*2-1;aim[1]=1-y/H*2;mouse=[x,y];key=false}
 if(!held||e.pointerId!==held.id)return;const dx=x-held.x,n=performance.now();held.far=Math.max(held.far,Math.hypot(x-held.x0,y-held.y0));if(held.far>8){if(!held.on){held.on=true;hot=null;try{cv.setPointerCapture(e.pointerId)}catch{}cv.style.cursor='grabbing'}const c=P(0,0,held.w),px=F.pitch*H/2/c[2],d=-held.w.dir*dx/px;off+=d;const v=d/Math.max(.008,(n-held.last)/1000);held.v=mix(held.v,v,.4)}held.x=x;held.last=n})
const drop=e=>{if(!held||e.pointerId!==held.id)return;const h=held;held=null;cv.style.cursor='';if(e.type==='pointerup'&&h.far<9&&performance.now()-h.t<700){const f=pick(...here(e));if(f)open(f)}else if(h.on)vel=performance.now()-h.last>90?0:clamp(h.v,-14,14);if(e.pointerType!=='mouse')hot=null}
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,drop);cv.addEventListener('pointerleave',()=>{if(!held)hot=null;mouse=null;aim[0]=aim[1]=0})
cv.addEventListener('wheel',e=>{if(want||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();off+=e.deltaX/260;vel=0},{passive:false})
cv.addEventListener('keydown',e=>{if(want)return;const s={ArrowRight:1,ArrowLeft:-1}[e.key];if(s){e.preventDefault();key=true;const w=M(),j=(hot&&hot.r===w.r?hot.j:Math.floor(start(w)+F.asp/F.pitch))+s*w.dir;hot={r:w.r,j,id:which(j)};pull=j+.5-(start(w)+F.asp/F.pitch);cv.setAttribute('aria-label',G[hot.id].short+'. Enter opens it')}if((e.key==='Enter'||e.key===' ')&&hot){e.preventDefault();open(hot)}})
let pull=0,sy=scrollY;addEventListener('scroll',()=>{if(!want&&!still)off+=(scrollY-sy)*.0016;sy=scrollY},{passive:true})

/* ---------- every frame of the page */
let seen=true;new IntersectionObserver(l=>{seen=l[0].isIntersecting;if(!seen)show([])}).observe(sec)
let prev=performance.now(),t0=prev,lit=0,n=0,slow=0
requestAnimationFrame(function draw(ts){requestAnimationFrame(draw);const raw=ts-prev,dt=Math.min(.05,Math.max(0,raw/1000));prev=ts;if(!seen||document.hidden)return;n++
 if(mouse&&!held&&!want&&!key){hot=pick(...mouse);cv.style.cursor=hot?'pointer':''}
 const idle=still||Kit.held||want||key||(hot&&mouse)?0:.15;if(!held?.on){vel+=(idle-vel)*(1-Math.exp(-dt*(want?9:2.1)));if(k===0||!want)off+=vel*dt}if(pull){const d=pull*(1-Math.exp(-dt*9));off+=d;pull-=d;if(Math.abs(pull)<.002)pull=0}
 for(const i of[0,1])look[i]+=((still?0:aim[i])-look[i])*(1-Math.exp(-dt*3))
 k=clamp(k+(want?dt/.95:-dt/.7));if(still)k=want;const t=(ts-t0)/1000,open=k,flick=still?1:1-.22*Math.exp(-t*2.2)*(.5+.5*Math.sin(t*61))
 // what is in view decides what plays
 const seenIn={},frames=[];if(k<1)eachFrame((w,j)=>{const x=leftOf(w,j);if(x>F.asp+.45||x+F.pitch<-F.asp-.45)return;const id=which(j),s=id/PER|0;frames.push([w,j,x,id,s]);if(Math.abs(x+F.pitch/2)<F.asp*1.05)seenIn[s]=(seenIn[s]||0)+1})
 const busy=Object.keys(seenIn).sort((a,b)=>seenIn[b]-seenIn[a]).slice(0,2).map(Number),mine=sel&&G[sel.id].id;show(sel&&(want?k>.12:k>.5)?[mine,...(k<1?['roll-'+((sel.id/PER|0)+1)]:[])]:busy.map(s=>'roll-'+(s+1)))
 // let go of what has not been near the page for a while
 if(n%120===0){for(const s in sheets)if(!(s in seenIn)&&k<1){sheets[s].free();delete sheets[s];Kit.clips['roll-'+(+s+1)]?.drop()}for(const s in names)if(!(s in seenIn)&&k<1&&names[s]!==empty){gl.deleteTexture(names[s]);delete names[s]}if(!sel)for(const id in clips)dropClip(id)}
 const tex={};for(const s in seenIn){tex[s]=sheet(+s);if(!names[s])paintNames(+s)}if(sel)tex[sel.id/PER|0]??=sheet(sel.id/PER|0);const full=sel&&k>.05?clipOf(mine):null
 const ready=Object.values(tex).some(Boolean);if(ready&&!root.classList.contains('ready'))root.classList.add('ready');lit+=((ready?1:0)-lit)*(1-Math.exp(-dt*3.4))
 const cell=id=>[id%PER%3/3,(id%PER/3|0)/3,1/3,1/3],rot=turn(),L=lit*flick
 gl.disable(gl.BLEND)
 if(k<1){use(back,{lit:1-k,asp:F.asp},{});gl.enable(gl.BLEND);const blur=clamp(Math.abs(vel)*.022,0,.42),fy=cv.height-F.top*F.d
  for(const[w,j,x,id,s]of frames){const q=w.r+':'+j,on=hot&&hot.r===w.r&&hot.j===j?1:0;let g=glow[q]||0;g+=(on-g)*(1-Math.exp(-dt*12));if(g>.004)glow[q]=g;else{delete glow[q];g=0}
   use(film,{row:[w.y,F.hh,w.r,w.dir],rot,asp:F.asp,at:[x,F.pitch],img:F.img,cell:cell(id),lab:cell(id),vel:blur,hot:g,dim:(1-.8*ease(0,.8,k))*(w.r?1:.94),lit:L,up:w.up?tops[id]||.3:0,has:tex[s]?1:0,fade:[cv.height-F.top*F.d*.25,fy-10*F.d,.07]},{S:tex[s]?.x||empty,T:names[s]||empty})}
  gl.disable(gl.BLEND)}
 if(sel){const w=F.rows[sel.r]||F.rows[0],e=k*k*k*(k*(k*6-15)+10),now=mix(.8,F.asp,e),r=full?.r||.5625,ok=full&&(full.live||k>.995);m=want?clamp(m+(ok&&k>.5?dt/.35:0)):Math.min(m,ease(.35,.8,k));const s=sel.id/PER|0
  if(k>0)use(big,{row:[w.y,F.hh,w.r,w.dir],rot,asp:F.asp,at:[leftOf(w,sel.j),F.pitch],img:F.img,open:k,lean:w.dir,cell:cell(sel.id),now,m:full?m:0,rc:r,side:r<1&&F.asp>1?ease(.4,1,k):0,lit:L},{S:tex[s]?.x||empty,C:full?.x||empty})
  else if(!want){const id=mine;sel=null;setTimeout(()=>{if(!sel)dropClip(id)},400)}}})
// a link straight to one game opens on it
{const g=G.findIndex(x=>'#'+x.id===location.hash);if(g>=0){vel=0;bring(g);const f=mid(g);history.replaceState(null,'',location.pathname+location.search);setTimeout(()=>open(f),500)}}
})()
