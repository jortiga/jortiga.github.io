// worker: turns a drawn word into "how far is each spot from the edge of a letter", so edges stay razor sharp however close the camera flies.
// done off the main thread, so scrolling never waits for it
const edt=(g,w,h)=>{const n=Math.max(w,h),f=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1),run=(o,s,len)=>{for(let q=0;q<len;q++)f[q]=g[o+q*s];let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<len;q++){let s1;do{const r=v[k];s1=(f[q]-f[r]+q*q-r*r)/(q-r)/2}while(s1<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s1;z[k+1]=1e20}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k];g[o+q*s]=f[r]+(q-r)*(q-r)}};for(let x=0;x<w;x++)run(x,w,h);for(let y=0;y<h;y++)run(y*w,1,w)}
onmessage=({data:{key,w,h,iw,px,via}})=>{const N=w*h,a=new Float64Array(N),b=new Float64Array(N),o=new Float32Array(N)
 for(let j=0;j<N;j++){const s=px[j]/255;a[j]=s===1?0:s===0?1e20:Math.max(0,.5-s)**2;b[j]=s===0?0:s===1?1e20:Math.max(0,s-.5)**2}
 edt(a,w,h);edt(b,w,h);for(let j=0;j<N;j++)o[j]=(Math.sqrt(b[j])-Math.sqrt(a[j]))/iw
 // soften the pixel steps out of slanted edges
 const c=new Float32Array(N);for(let n=0;n<3;n++)for(const s of[1,w]){c.set(o);for(let j=s*2;j<N-s*2;j++)o[j]=(c[j-s*2]+c[j-s]+c[j]+c[j+s]+c[j+s*2])/5}
 // the roomiest spot in the chosen letter is where we fly through
 const[x0,x1,y0,y1]=via;let best=-1,bx=w/2,by=h/2;for(let y=Math.max(0,y0|0);y<Math.min(h,y1);y++)for(let x=Math.max(0,x0|0);x<Math.min(w,x1);x++){const s=o[y*w+x]-Math.abs(y/h-.5)*.004;if(s>best){best=s;bx=x;by=y}}
 postMessage({key,w,h,o,spot:[(bx-w/2)/iw,-(by-h/2)/iw]},[o.buffer])}
