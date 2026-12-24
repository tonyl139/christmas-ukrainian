import*as ort from'../vendor/ort.wasm.min.mjs';
import{RATE,resample,speech,listen,judge,unpack}from'./ears.js';
ort.env.wasm.wasmPaths=new URL('../vendor/',import.meta.url).href;ort.env.wasm.numThreads=1;
const get=async f=>{const r=await fetch(new URL(f,import.meta.url));if(!r.ok)throw Error(f);return r};
const load=async()=>{const[m,b,i]=await Promise.all([get('model.onnx').then(r=>r.arrayBuffer()),get('refs.bin').then(r=>r.arrayBuffer()),get('refs.json').then(r=>r.json())]);
  return{net:await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm']}),refs:unpack(b,i)}};
let ready=load();ready.catch(()=>{});
onmessage=async({data:{id,pcm,rate,target}})=>{try{
  let R;try{R=await ready}catch{ready=load();R=await ready}
  const x=resample(pcm,rate),s=speech(x);if(!s)return postMessage({id,quiet:true});
  const j=judge(await listen(ort,R.net,x.subarray(...s)),R.refs,target),k=rate/RATE;postMessage({id,...j,from:Math.floor(s[0]*k),to:Math.floor(s[1]*k)})}
  catch(e){postMessage({id,error:String(e)})}};
