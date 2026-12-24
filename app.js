'use strict';
(()=>{
const $=i=>document.getElementById(i),KEY='ukr-xmas.v1';
const SETS=[['hello','Hello and goodbye'],['polite','Polite basics'],['xmas','Christmas'],['family','Meeting the family'],['table','At the table']];
const by=Object.fromEntries(PHRASES.map(p=>[p.id,p])),inSet=s=>PHRASES.filter(p=>p.set===s);
let S={best:{},pos:null};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
// Learnt = said out loud with 2 stars, or known on the reading cards. This fills the star.
const said=()=>PHRASES.filter(p=>S.best[p.id]>=2||S.srs?.[p.id]?.b>=3).length,setSaid=s=>inSet(s).filter(p=>S.best[p.id]>=2).length;
document.addEventListener('touchstart',()=>{},{passive:true});

const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- embroidery ---------- */
const C=8,ROWS=31;
function cells(w){const cols=Math.ceil(w/C/2)*2+1,mid=cols>>1,side=[],star=[];
  for(let j=0;j<ROWS;j++)for(let i=0;i<cols;i++){const x=Math.abs(i-mid),y=Math.abs(j-15);
    if(y>=13){if(y===15||(y===14&&i%2===mid%2))side.push([i,j]);continue}
    const a=Math.max(x,y),b=Math.min(x,y);
    if(x<=10){if(y<=10&&b>=1&&b<=5&&a>b&&a<=b+5)star.push([i,j,a+b*.4]);continue}
    const p=(x-11)%22,d=Math.abs(p-7)+y,e=Math.abs(p-18)+Math.abs(y-6);
    if((d<=6&&d!==4&&d!==3)||(e<=3&&e!==1))side.push([i,j])}
  star.sort((p,q)=>p[2]-q[2]);return{side,star,cols}}
const st=l=>l.map(([i,j])=>`M${i*C+2} ${j*C+2}l4 4m0-4l-4 4`).join('');
function sew(el,from,to){const w=el.clientWidth;if(!w)return;const h=el.clientHeight,s=h/(ROWS*C),{side,star,cols}=cells(w/s),n=k=>Math.round(star.length*k/PHRASES.length);
  el.innerHTML=`<g transform="translate(${w/2} 0) scale(${s}) translate(${-cols*C/2} 0)"><path class="side" d="${st(side)}"/><path class="todo" d="${st(star.slice(n(to)))}"/><path d="${st(star.slice(0,n(from)))}"/><path class="new" d="${st(star.slice(n(from),n(to)))}"/></g>`}
let doneFrom=0;const ro=new ResizeObserver(()=>{sew($('cloth1'),said(),said());sew($('cloth2'),doneFrom,said())});

/* ---------- sound ---------- */
// Clips are loaded into memory at launch: iOS will not stream audio from the offline cache.
const player=new Audio(),clip={},file={f:'',m:'-2',s:'-slow'};
const path=k=>{const[id,v]=k.split('_');return`audio/${id}${file[v]}.mp3`};
const loadClip=async k=>{const r=await fetch(path(k));if(!r.ok)throw 0;clip[k]=URL.createObjectURL(await r.blob())};
(async()=>{for(const v of'fsm')await Promise.all(PHRASES.map(p=>loadClip(`${p.id}_${v}`).catch(()=>{})))})();
const session=t=>{try{navigator.audioSession.type=t}catch{}};
const play=(k,src)=>{session('playback');player.pause();player.src=src||clip[k]||path(k);player.play().catch(()=>{})};

// Quiet mode: nothing plays unless you tap Listen, and the quiz shows the syllables instead of playing them.
const auto=k=>{if(!S.quiet)play(k)};
function drawQuiet(){for(const b of document.querySelectorAll('[data-quiet]')){b.setAttribute(b.id?'aria-checked':'aria-pressed',!!S.quiet);if(!b.id)b.querySelector('use').setAttribute('href',S.quiet?'#mute':'#spk')}
  $('qh').textContent=S.quiet?'What does this mean?':'What did you hear?';$('again').hidden=!!S.quiet;$('qsay').hidden=!S.quiet}
function flipQuiet(){S.quiet=!S.quiet;save();if(S.quiet)player.pause();drawQuiet();if(!$('speak').hidden&&!live&&!$('res').querySelector('b'))idle()}

/* ---------- screens ---------- */
let cur=null;
// The home screen keeps its scroll position: after a set, after leaving the app, and if iOS closes it (for 3 hours).
let homeY=0;history.scrollRestoration='manual';
const keepY=()=>{if(!$('home').hidden)homeY=scrollY};
function show(id){keepY();for(const m of['home','cards','speak','quiz','done'])$(m).hidden=m!==id;scrollTo(0,id==='home'?homeY:0);cancelMic()}
const spans=(say,miss=[])=>say.split(' ').map((w,i)=>`<span class="${miss[i]?'miss':''}">${w.split('-').map(s=>/^[A-Z]{2,}$/.test(s)?`<em>${s}</em>`:s).join('-')}</span>`).join(' ');
function home(){Cards.stop();S.pos=null;save();drawHome();show('home');player.pause()}
function drawHome(){const n=said();
  $('tally').textContent=n?`${n} of ${PHRASES.length} phrases learnt. Each one adds stitches to the star.`:`${PHRASES.length} phrases. Read them, match them, remember them.`;
  const c=Cards.status();$('start').textContent=c.label;$('nextup').textContent=c.due||c.fresh===PHRASES.length?'No sound needed. About 4 minutes.':`Next review in ${Cards.when(c.next)}.`;
  $('sets').innerHTML=SETS.map(([s,t])=>{const k=setSaid(s),m=inSet(s).length;return`<li><button data-set="${s}"><span><b>${t}</b></span><span class="note ${k===m?'full':''}">${k===m?'Done':k?`${k} of ${m} said`:`${m} phrases`}</span><svg class="i note"><use href="#chev"/></svg></button></li>`}).join('')+`<li><button data-set="all"><span><b>Mixed listening quiz</b></span><span class="note">10 questions</span><svg class="i note"><use href="#chev"/></svg></button></li>`;
  sew($('cloth1'),n,n)}
$('book').innerHTML=SETS.map(([s,t])=>`<h3>${t}</h3>`+inSet(s).map(p=>`<button data-play="${p.id}"><span><b>${p.en}</b>${p.say}</span><svg class="i"><use href="#spk"/></svg></button>`).join('')).join('');
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.play)play(b.dataset.play+'_f');else if(b.dataset.set)b.dataset.set==='all'?startQuiz('all'):startSet(b.dataset.set);else if('home'in b.dataset)home();else if('quiet'in b.dataset)flipQuiet();else if(b.id==='start'){doneFrom=said();Cards.start()}else if(b.id==='match'){doneFrom=said();Cards.match()}});

/* ---------- speaking ---------- */
function startSet(s,i=0,quiet){doneFrom=quiet?(S.pos?.from??said()):said();cur={set:s,list:inSet(s),i};show('speak');card(quiet)}
function card(quiet){const p=cur.list[cur.i];cancelMic();S.pos={set:cur.set,i:cur.i,from:doneFrom,t:Date.now()};save();
  $('en').textContent=p.en;$('say').innerHTML=spans(p.say);$('when').textContent=p.when;$('tip').textContent=p.tip;
  $('sp').style.transform=`scaleX(${cur.i/cur.list.length})`;$('sc').textContent=`${cur.i+1} of ${cur.list.length}`;
  mineURL=null;$('mine').hidden=true;$('gap').hidden=false;setNext(false);idle();if(!quiet)auto(p.id+'_f')}
const setNext=ok=>{$('next').textContent=ok?'Next':'Skip';$('next').classList.toggle('go',ok)};
const msg=(b,t='',c='')=>{$('res').innerHTML='';if(b){const e=document.createElement('b');e.textContent=b;e.className=c;$('res').append(e)}if(t){const e=document.createElement('span');e.className='note';e.textContent=t;$('res').append(e)}};
const idle=()=>blocked?selfCheck():msg('',S.quiet?'Quiet mode: read it in your head. Tap Listen for sound.':'Listen, then tap the mic and say it.');
$('play').onclick=()=>{cancelMic();play(cur.list[cur.i].id+'_f')};$('slow').onclick=()=>{cancelMic();play(cur.list[cur.i].id+'_s')};
$('next').onclick=()=>{if(++cur.i<cur.list.length)card();else startQuiz(cur.set)};
$('mine').onclick=()=>mineURL&&play('',mineURL);
function rate(stars,detail,miss){const p=cur.list[cur.i];S.best[p.id]=Math.max(S.best[p.id]||0,stars);save();
  const t=['','Not quite. Listen and try again','Close. Try it once more','Great, that came through clearly'][stars];
  msg(t,detail,stars===3?'good':'');const d=document.createElement('div');d.className='stars';d.setAttribute('role','img');d.setAttribute('aria-label',`${stars} of 3 stars`);
  d.innerHTML=[1,2,3].map(k=>`<svg class="${k<=stars?'on':''}"><use href="#star"/></svg>`).join('');$('res').prepend(d);
  $('say').innerHTML=spans(p.say,miss);setNext(stars>1);
  $('mine').hidden=!mineURL;$('gap').hidden=!!mineURL}

/* The rating runs on the phone (see ears/): nothing is uploaded and it works with no signal. */
const ears=new Worker('ears/worker.js',{type:'module'}),waiting={};let job=0;
ears.onmessage=({data:d})=>{waiting[d.id]?.(d);delete waiting[d.id]};
const rateSound=(pcm,rate,target)=>new Promise(r=>{waiting[++job]=r;ears.postMessage({id:job,pcm,rate,target})});
let live=null,blocked=false,mineURL=null;
const ui=s=>{$('mic').classList.toggle('on',s==='on');$('mic').classList.toggle('busy',s==='busy');$('micuse').setAttribute('href',s==='on'?'#stop':'#micr');$('mic').setAttribute('aria-label',s==='on'?'Stop recording':'Record yourself');if(s!=='on')$('mic').style.setProperty('--lv',0)};
function cancelMic(){const l=live;live=null;l?.cancel();ui('')}
$('mic').onclick=()=>{if(live)return live.stop();player.pause();blocked?selfCheck():record()};
function selfCheck(){$('mic').style.visibility='hidden';msg('The mic is blocked','Close the app, open it again and allow the mic. Or say it aloud now:');
  const b=document.createElement('button');b.className='soft';b.textContent='I said it';b.onclick=()=>{const p=cur.list[cur.i];S.best[p.id]=Math.max(S.best[p.id]||0,2);save();setNext(true);msg('Counted','Compare yourself with Listen, then go on.')};$('res').append(b)}
function wav(x,rate){const b=new DataView(new ArrayBuffer(44+x.length*2)),t=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));let pk=.05;for(const v of x)pk=Math.max(pk,Math.abs(v));
  t(0,'RIFF');b.setUint32(4,36+x.length*2,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,rate,true);b.setUint32(28,rate*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);t(36,'data');b.setUint32(40,x.length*2,true);
  x.forEach((v,i)=>b.setInt16(44+i*2,v/pk*29000,true));return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
const TAP=URL.createObjectURL(new Blob(["registerProcessor('tap',class extends AudioWorkletProcessor{process(i){if(i[0][0])this.port.postMessage(i[0][0].slice());return true}})"],{type:'text/javascript'}));
async function record(){const p=cur.list[cur.i];let dead=false,stream,ac,finish;
  const off=()=>{stream?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});stream=ac=null;session('playback')};
  const me=live={stop(){finish?.()},cancel(){dead=true;off()}};ui('busy');msg('Getting the mic ready…');session('play-and-record');
  try{ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});
    // Phone-call processing swallows the start of short words, so it is off.
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}});if(dead)return off();
    await ac.audioWorklet.addModule(TAP);if(dead)return off()}
  catch(e){off();if(dead)return;live=null;ui('');if(e.name==='NotAllowedError'){blocked=true;return selfCheck()}return msg(e.name==='NotFoundError'?'No microphone found':'The mic didn’t start','Tap it to try again.')}
  const hz=ac.sampleRate,bits=[],tap=new AudioWorkletNode(ac,'tap');let n=0,open=0,noise=[],spoke=0,done=false,buf=0,cnt=0;
  finish=async()=>{if(done||dead)return;done=true;off();ui('busy');msg('Checking…');const x=new Float32Array(n);let o=0;for(const b of bits){x.set(b,o);o+=b.length}
    const r=await rateSound(x,hz,p.id);if(live!==me)return;live=null;ui('');
    if(r.error)return msg('The rating isn’t loaded yet','Open the app once with internet, then try again.');
    if(r.quiet)return msg('I couldn’t hear you','Hold the phone closer and speak a bit louder.');
    if(mineURL)URL.revokeObjectURL(mineURL);mineURL=wav(x.subarray(r.from,r.to),hz);const like=r.stars===1&&r.like&&PHRASES.find(q=>q.id===r.like);
    rate(r.stars,like?`That sounded more like “${like.en}”.`:'Tap Hear me to compare yourself.')};
  tap.port.onmessage=({data:b})=>{if(done||dead)return;let s=0;for(const v of b)s+=v*v;
    if(!open){if(!s)return;open=ac.currentTime;ui('on');msg('Speak now',p.id==='zvaty'?'You can leave your name off.':'')} // iOS sends silence until the mic is really on
    bits.push(b);n+=b.length;buf+=s;cnt+=b.length;if(cnt<hz*.03)return;const v=Math.sqrt(buf/cnt),t=n/hz;buf=cnt=0;
    noise.push(v);const floor=[...noise].sort((a,b)=>a-b)[Math.floor(noise.length*.15)];$('mic').style.setProperty('--lv',Math.min(1,v*9).toFixed(2));
    if(v>Math.max(.006,floor*3))spoke=t;if((spoke&&t-spoke>.9)||t>7)finish()};
  ac.createMediaStreamSource(stream).connect(tap);tap.connect(ac.destination)}

/* ---------- listening quiz ---------- */
let q;function startQuiz(s){if(s==='all')doneFrom=said();q={set:s,list:mix(s==='all'?PHRASES:inSet(s)).slice(0,10),i:0,first:0,tries:{}};q.total=q.list.length;S.pos=null;save();show('quiz');ask()}
function ask(){const p=q.list[q.i],o=mix([p,...mix([...mix(PHRASES.filter(x=>x.set===p.set&&x!==p)).slice(0,2),...mix(PHRASES.filter(x=>x.set!==p.set))].slice(0,3))]);
  $('qp').style.transform=`scaleX(${q.i/q.list.length})`;$('qc').textContent=`${q.i+1} of ${q.list.length}`;$('ans').innerHTML='';$('qnext').style.visibility='hidden';
  $('opts').innerHTML=o.map(x=>`<button data-o="${x.id}">${x.en}</button>`).join('');voice=p.id+(q.tries[p.id]?'_s':'_m');$('qsay').innerHTML=spans(p.say);drawQuiet();auto(voice)}
let voice='';$('again').onclick=()=>play(voice);
$('opts').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const p=q.list[q.i],ok=b.dataset.o===p.id;
  for(const x of $('opts').children){x.disabled=true;x.classList.add(x.dataset.o===p.id?'right':x===b?'wrong':'off')}
  if(ok){if(!q.tries[p.id])q.first++}else{if(!q.tries[p.id])q.list.push(p);auto(p.id+'_s')}q.tries[p.id]=(q.tries[p.id]||0)+1;
  $('ans').innerHTML=`<b>${p.say}</b><br><span class="note">${ok?'Right.':q.tries[p.id]>1?S.quiet?'That was the answer.':'That was it, slowly.':'This one will come up again.'}</span>`;$('qp').style.transform=`scaleX(${(q.i+1)/q.list.length})`;$('qnext').style.visibility=''};
$('qnext').onclick=()=>{if(++q.i<q.list.length)ask();else finish()};
function finish(){player.pause();const all=q.set==='all',n=said(),nx=SETS.find(([s])=>s!==q.set&&setSaid(s)<inSet(s).length);
  $('dh').textContent=n===PHRASES.length?'The star is finished':all?'Quiz done':`${SETS.find(x=>x[0]===q.set)[1]}: done`;
  $('dp').textContent=`You understood ${q.first} of ${q.total} first time. ${n} of ${PHRASES.length} phrases learnt.`;
  $('dgo').textContent=nx?`Next: ${nx[1]}`:'Mixed listening quiz';$('dgo').onclick=()=>nx?startSet(nx[0]):startQuiz('all');show('done');sew($('cloth2'),doneFrom,n)}

/* Offline copy: say it is saved only once every file really is on the phone. */
const off=t=>$('off').textContent=t;
if('serviceWorker'in navigator){(async()=>{try{const home=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;const slow=setTimeout(()=>off('Saving for offline (about 25 MB)…'),800);
  await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;navigator.storage?.persist?.().catch(()=>{});
  const all=[...await(await fetch('files.json')).json()],miss=(await Promise.all(all.map(f=>caches.match(f)))).filter(x=>!x).length;clearTimeout(slow);
  off(miss?'Not fully saved for offline. Open it again with internet.':home?'Saved on this phone. Works offline.':'Works offline. Add it to your home screen, then open it there once.')}
  catch{off('Not saved for offline yet. Open it again with internet.')}})()}
$('credit').textContent=CREDIT;

/* ---------- reading cards (cards.js) ---------- */
const Cards=makeCards({$,S,save,show,spans,mix,play:id=>play(id+'_f'),sounding:()=>!player.paused&&!player.ended,hush:()=>player.pause(),finished(h,t){const n=said(),c=Cards.status();$('dh').textContent=n===PHRASES.length?'The star is finished':h;$('dp').textContent=`${t} ${n} of ${PHRASES.length} phrases learnt.`;
  $('dgo').textContent=c.due||c.fresh?'Another round':'Match pairs';$('dgo').onclick=()=>{doneFrom=said();c.due||c.fresh?Cards.start():Cards.match()};show('done');sew($('cloth2'),doneFrom,n)}});
const leave=()=>{keepY();S.y={y:$('home').hidden?0:homeY,t:Date.now()};save()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else if(!$('home').hidden)drawHome()}); // refresh what is due, without moving the page
addEventListener('pagehide',leave);

/* iOS may close the app in the background: come back to the same phrase. */
const pos=S.pos;drawQuiet();home();ro.observe($('cloth1'));ro.observe($('cloth2'));
if(S.y&&Date.now()-S.y.t<36e5*3)scrollTo(0,homeY=S.y.y);
if(pos&&Date.now()-pos.t<36e5*3&&inSet(pos.set)[pos.i]){S.pos=pos;startSet(pos.set,pos.i,true)}
})();
