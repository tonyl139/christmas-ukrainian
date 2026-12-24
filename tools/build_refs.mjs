// Rebuilds ears/refs.bin + refs.json from a folder of 16 kHz mono WAVs named <phraseId>_<anything>.wav
//   node tools/build_refs.mjs <folder>
import fs from'fs';import*as ort from'../vendor/ort.wasm.min.mjs';import{speech,listen}from'../ears/ears.js';
export const readWav=f=>{const b=fs.readFileSync(f),i=b.indexOf('data')+8,n=(b.length-i)>>1,o=new Float32Array(n);for(let k=0;k<n;k++)o[k]=b.readInt16LE(i+k*2)/32768;return o};
export const net=async()=>{ort.env.wasm.numThreads=1;return ort.InferenceSession.create(new Uint8Array(fs.readFileSync(new URL('../ears/model.onnx',import.meta.url))),{executionProviders:['wasm']})};
if(process.argv[1].endsWith('build_refs.mjs')){const dir=process.argv[2],s=await net(),idx=[],out=[];
  for(const f of fs.readdirSync(dir).sort()){const x=readWav(dir+'/'+f),r=speech(x);if(!r){console.log('no speech in',f);continue}const e=await listen(ort,s,x.subarray(...r));idx.push([f.split('_')[0],e.n]);out.push(Buffer.from(e.d.buffer,e.d.byteOffset,e.n*64))}
  fs.writeFileSync(new URL('../ears/refs.bin',import.meta.url),Buffer.concat(out));fs.writeFileSync(new URL('../ears/refs.json',import.meta.url),JSON.stringify(idx));console.log(idx.length,'references',Buffer.concat(out).length,'bytes')}
