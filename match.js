// Sound matching: turns a recording into MFCC frames and aligns it (DTW) with every phrase.
const Match=(()=>{
  const W=.15,SR=16000,WIN=400,HOP=160,NF=512,NM=26,NC=13;
  const hz=m=>700*(10**(m/2595)-1),mel=f=>2595*Math.log10(1+f/700);
  const ham=Float32Array.from({length:WIN},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(WIN-1)));
  const pts=Array.from({length:NM+2},(_,i)=>Math.floor((NF+1)*hz(mel(100)+i*(mel(7000)-mel(100))/(NM+1))/SR));
  function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
    for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,h=l>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=l){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}}}
  function resample(x,from){if(from===SR)return x;const r=from/SR,n=Math.floor(x.length/r),o=new Float32Array(n);for(let i=0;i<n;i++){const a=Math.floor(i*r),b=Math.max(a+1,Math.floor((i+1)*r));let s=0;for(let k=a;k<b&&k<x.length;k++)s+=x[k];o[i]=s/(b-a)}return o}
  // Keep the loud stretch only. Returns null when there is no clear speech.
  function trim(x){const f=320,n=Math.floor(x.length/f),e=[];for(let i=0;i<n;i++){let s=0;for(let k=0;k<f;k++)s+=x[i*f+k]**2;e.push(Math.sqrt(s/f))}
    if(n<8)return null;const so=[...e].sort((a,b)=>a-b),floor=so[Math.floor(n*.1)],peak=so[Math.floor(n*.97)];
    if(peak<.006||peak<floor*2.5)return null;const th=Math.max(floor*2,peak*.08);
    let a=0,b=n-1;const on=i=>e[i]>th&&(e[i+1]>th||e[i-1]>th);while(a<n&&!on(a))a++;while(b>a&&!on(b))b--;
    a=Math.max(0,a-2);b=Math.min(n-1,b+3);return b-a<9?null:x.subarray(a*f,(b+1)*f)}
  function feats(x){const T=Math.floor((x.length-WIN)/HOP)+1,C=[];
    for(let t=0;t<T;t++){const re=new Float64Array(NF),im=new Float64Array(NF);for(let i=0;i<WIN;i++){const k=t*HOP+i;re[i]=(x[k]-.97*(k?x[k-1]:0))*ham[i]}fft(re,im);
      const m=[];for(let b=0;b<NM;b++){let s=1e-8;const[l,c,r]=[pts[b],pts[b+1],pts[b+2]];for(let k=l;k<r;k++)s+=(re[k]**2+im[k]**2)*(k<c?(k-l)/(c-l||1):(r-k)/(r-c||1));m.push(Math.log(s))}
      const c=[];for(let q=1;q<NC;q++){let s=0;for(let b=0;b<NM;b++)s+=m[b]*Math.cos(Math.PI*q*(b+.5)/NM);c.push(s)}C.push(c)}
    const D=NC-1,mu=Array(D).fill(0),sd=Array(D).fill(0);for(const c of C)c.forEach((v,i)=>mu[i]+=v/T);for(const c of C)c.forEach((v,i)=>sd[i]+=(v-mu[i])**2/T);
    const Z=C.map(c=>c.map((v,i)=>(v-mu[i])/Math.sqrt(sd[i]+1e-6)));
    return Z.map((z,t)=>{const p=Z[Math.max(0,t-2)],n=Z[Math.min(T-1,t+2)];return Float32Array.from([...z,...z.map((_,i)=>(n[i]-p[i])*.7)])})}
  function dtw(A,B){const n=A.length,m=B.length;let P=new Float32Array(m+1).fill(1e9),L=new Float32Array(m+1);P[0]=0;
    for(let i=1;i<=n;i++){L.fill(1e9);for(let j=1;j<=m;j++){let d=0;const a=A[i-1],b=B[j-1];for(let k=0;k<a.length;k++)d+=(a[k]-b[k])**2;d=Math.sqrt(d);
        L[j]=Math.min(P[j-1]+2*d,P[j]+d,L[j-1]+d)}[P,L]=[L,P]}return P[m]/(n+m)*(1+W*Math.abs(Math.log(n/m)))}
  const prep=(x,sr)=>{const t=trim(resample(x,sr));return t&&feats(t)};
  // refs: {id:[frames,...]}. Score 0-100: how much closer the target is than every other phrase.
  function score(rec,refs,target){const d={};for(const id in refs)d[id]=Math.min(...refs[id].map(r=>dtw(rec,r)));
    const o=Object.keys(d).filter(k=>k!==target).map(k=>d[k]).sort((a,b)=>a-b),mean=o.reduce((a,b)=>a+b)/o.length,sd=Math.sqrt(o.reduce((s,v)=>s+(v-mean)**2,0)/o.length);
    const rank=o.filter(v=>v<d[target]).length,z=(mean-d[target])/sd,best=Object.keys(d).reduce((a,b)=>d[a]<d[b]?a:b);
    return{rank,z,best,d:d[target]}}
  return{prep,score}})();
if(typeof module!=='undefined')module.exports=Match;
