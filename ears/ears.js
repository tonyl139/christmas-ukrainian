// Turns a recording into speech features (first step: a log-mel picture of the sound), then compares it with every phrase.
export const RATE=16000;
const N=400,HOP=160,MEL=80;
const cos=new Float32Array(201*N),sin=new Float32Array(201*N);
for(let k=0;k<=200;k++)for(let i=0;i<N;i++){const h=.5-.5*Math.cos(2*Math.PI*i/N),a=2*Math.PI*((k*i)%N)/N;cos[k*N+i]=h*Math.cos(a);sin[k*N+i]=h*Math.sin(a)}
const toHz=m=>m<15?m*200/3:1000*Math.exp((m-15)*Math.log(6.4)/27),top=15+Math.log(8)/(Math.log(6.4)/27);
const edge=Array.from({length:MEL+2},(_,i)=>toHz(top*i/(MEL+1)));
const bank=Array.from({length:MEL},(_,m)=>{const[a,b,c]=edge.slice(m,m+3),w=[];for(let k=0;k<=200;k++){const f=k*40,v=Math.max(0,Math.min((f-a)/(b-a),(c-f)/(c-b)))*2/(c-a);if(v>0)w.push([k,v])}return w});

export function resample(x,from){if(from===RATE)return x;const r=from/RATE,n=Math.floor(x.length/r),o=new Float32Array(n),half=Math.ceil(r*4);
  for(let i=0;i<n;i++){const c=i*r,a=Math.ceil(c-half),b=Math.floor(c+half);let s=0,w=0;for(let k=Math.max(0,a);k<=b&&k<x.length;k++){const t=(k-c)/r,g=(t?Math.sin(Math.PI*t)/(Math.PI*t):1)*(.5+.5*Math.cos(Math.PI*(k-c)/(half+1)));s+=x[k]*g;w+=g}o[i]=s/w}return o}
// The spoken part of a 16 kHz recording as [start,end], or null when there is no clear speech.
export function speech(x){const F=320,n=Math.floor(x.length/F),e=[];for(let i=0;i<n;i++){let s=0;for(let k=0;k<F;k++)s+=x[i*F+k]**2;e.push(Math.sqrt(s/F))}
  if(n<10)return null;const so=[...e].sort((a,b)=>a-b),floor=so[Math.floor(n*.1)],peak=so[Math.max(0,n-4)];if(peak<.002||peak<floor*2)return null;
  const th=Math.max(floor*1.6,peak*.05),on=e.map(v=>v>th),runs=[];for(let i=0;i<n;i++)if(on[i]){const l=runs.at(-1);if(l&&i-l[1]<=20)l[1]=i;else runs.push([i,i])}
  const sum=([a,b])=>{let s=0;for(let i=a;i<=b;i++)s+=e[i];return s},best=runs.reduce((p,q)=>sum(q)>sum(p)?q:p); // clicks and bumps lose to the words
  const a=Math.max(0,best[0]-3),b=Math.min(n,best[1]+4);return best[1]-best[0]<6?null:[a*F,b*F]}
export function mel(x){const p=new Float32Array(x.length+N+3200);p.set(x,200);const T=Math.floor((p.length-N)/HOP/2)*2,o=new Float32Array(MEL*T);let mx=-99;
  const pw=new Float32Array(201);for(let t=0;t<T;t++){for(let k=0;k<=200;k++){let a=0,b=0;const z=k*N,q=t*HOP;for(let i=0;i<N;i++){const v=p[q+i];a+=v*cos[z+i];b+=v*sin[z+i]}pw[k]=a*a+b*b}
    for(let m=0;m<MEL;m++){let s=0;for(const[k,w]of bank[m])s+=pw[k]*w;const v=Math.log10(Math.max(s,1e-10));o[m*T+t]=v;if(v>mx)mx=v}}
  for(let i=0;i<o.length;i++)o[i]=(Math.max(o[i],mx-8)+4)/4;return{data:o,frames:T,keep:Math.ceil(x.length/320)}}
export async function listen(ort,net,x){const m=mel(x),r=await net.run({mel:new ort.Tensor('float32',m.data,[1,MEL,m.frames])}),d=r.emb.data;return{n:m.keep,d:Int8Array.from(d.subarray(0,m.keep*64),v=>Math.round(v*127))}}
function apart(A,B){const n=A.n,m=B.n;let P=new Float32Array(m+1).fill(1e9),L=new Float32Array(m+1);P[0]=0;
  for(let i=0;i<n;i++){L[0]=1e9;for(let j=0;j<m;j++){let s=0;for(let k=0;k<64;k++)s+=A.d[i*64+k]*B.d[j*64+k];const c=1-s/16129;L[j+1]=Math.min(P[j]+2*c,P[j+1]+c,L[j]+c)}[P,L]=[L,P]}return P[m]/(n+m)}
// refs: [{id,n,d}]. z = how much closer the target is than the other phrases, in standard deviations.
export function judge(rec,refs,target){const D={};for(const r of refs){const v=apart(rec,r);if(!(D[r.id]<=v))D[r.id]=v}
  const zOf=t=>{const o=Object.keys(D).filter(k=>k!==t).map(k=>D[k]),m=o.reduce((a,b)=>a+b)/o.length;return(m-D[t])/Math.sqrt(o.reduce((s,v)=>s+(v-m)**2,0)/o.length)};
  const ids=Object.keys(D).sort((a,b)=>D[a]-D[b]),rank=ids.indexOf(target),z=zOf(target);
  return{rank,z,stars:rank===0&&z>=2?3:rank<=2&&z>=1.2?2:1,like:ids[0]!==target&&zOf(ids[0])>=2.2?ids[0]:null}}
export function unpack(buf,index){let o=0;return index.map(([id,n])=>{const d=new Int8Array(buf,o,n*64);o+=n*64;return{id,n,d}})}
