'use strict';
/* Silent reading cards with spaced repetition. Nothing plays by itself: the speaker on each card plays its phrase when tapped.
   Each phrase climbs: meet it > word to meaning > meaning to word > build it from syllables > recall it.
   S.srs[id] = {b: step, d: when it is due (ms)}. */
const makeCards=({$,S,save,show,spans,mix,play,sounding,hush,finished})=>{
const MIN=6e4,GAP=[0,0,0,5,15,40,90,1440,4320,10080].map(m=>m*MIN); // step 3 = 5 minutes, then 15, 40, 90 (learn it all in one afternoon), then 1, 3, 7 days
const by=Object.fromEntries(CARDS.map(c=>[c.id,{...PHRASES.find(p=>p.id===c.id),...c}])),ids=CARDS.map(c=>c.id);
S.srs??={};const srs=S.srs,name=c=>c.label||c.en,step=id=>srs[id]?.b||0;
for(const id in srs)if(srs[id].b>=3)srs[id].d=Math.min(srs[id].d,Date.now()+GAP[srs[id].b]); // cards saved with older, longer gaps
const parts=c=>c.say.split(' ').flatMap(w=>w.split('-'));
const due=()=>ids.filter(id=>step(id)&&srs[id].d<=Date.now()).sort((a,b)=>step(a)-step(b)||srs[a].d-srs[b].d),fresh=()=>ids.filter(id=>!step(id));
const known=id=>step(id)>=3;
const near=(c,k)=>{const words=c.say.split(' '),hello=['den','pryvit'];return mix(ids.filter(i=>i!==c.id&&!(hello.includes(i)&&hello.includes(c.id)))) // wrong options: share a word or a set first
  .map(i=>[by[i],by[i].say.split(' ').some(w=>words.includes(w))?0:by[i].set===c.set?1:2]).sort((a,b)=>a[1]-b[1]).slice(0,k+2).sort(()=>Math.random()-.5).slice(0,k).map(x=>x[0])};
let R=null,timer=0;
const stop=()=>{clearTimeout(timer);R=null};

function status(){const d=due().length,f=fresh().length,next=Math.min(...ids.filter(step).map(i=>srs[i].d));
  return{known:ids.filter(known),due:d,fresh:f,label:d&&f?`Cards: ${d} to review, ${Math.min(5,f)} new`:d?`Cards: ${d} to review`:f?`${f===ids.length?'Start':'Continue'} cards: ${Math.min(5,f)} new`:'Practise cards early',next}}
const when=t=>{const m=Math.max(1,Math.round((t-Date.now())/MIN));return m<60?`${m} minute${m>1?'s':''}`:m<1440?`${Math.round(m/60)} hour${Math.round(m/60)>1?'s':''}`:`${Math.round(m/1440)} day${Math.round(m/1440)>1?'s':''}`};

function start(){let f=fresh().slice(0,5),d=due().slice(0,f.length?6:10);if(!d.length&&!f.length)d=[...ids].sort((a,b)=>step(a)-step(b)||srs[a].d-srs[b].d).slice(0,10);
  const q=[];while(d.length||f.length){if(d.length)q.push(d.shift());if(f.length)q.push(f.shift())}
  R={q,ids:[...q],n:0,right:0,asked:0,fresh:q.filter(i=>!step(i)).length,bar:0};show('cards');next()}
const left=()=>R.q.reduce((s,id)=>s+Math.max(1,3-step(id)),0);
function bar(){R.bar=Math.max(R.bar,R.n/(R.n+left()+1));$('kp').style.transform=`scaleX(${R.bar})`}
function next(){clearTimeout(timer);if(!R)return;hush();bar();if(!R.q.length)return board(mix(R.ids).slice(0,5),end);
  const c=by[R.q[0]],b=step(c.id);now=c.id;b===0?meet(c):b===1?choose(c,true):b===2?choose(c,false):b%2&&parts(c).length>2?build(c):recall(c)}
let now=null; // the phrase the speaker plays
const ask=t=>`<div class="askrow"><p class="ask">${t}</p><button class="ear" id="kear" aria-label="Hear it in Ukrainian"><svg class="i"><use href="#spk"/></svg></button></div>`;
$('kmid').addEventListener('click',e=>{if(e.target.closest('#kear')&&now)play(now)});
const onward=(n=0)=>sounding()&&n<20?timer=setTimeout(onward,150,n+1):next(); // let a phrase you tapped finish first, 3 seconds at most
const draw=(mid,foot='')=>{$('kmid').innerHTML=`<div class="kin">${mid}</div>`;$('kfoot').innerHTML=foot;scrollTo(0,0)};
const go=(label,fn,cls='main')=>{$('kfoot').innerHTML=`<button class="${cls}" id="kgo">${label}</button>`;$('kgo').onclick=fn};
const face=c=>`<div class="pic" aria-hidden="true">${c.pic}</div><p class="say">${spans(c.say)}</p><p class="mean">${name(c)}</p><p class="hook">${c.hook}</p>`;
const again=(id,at)=>R.q.splice(Math.min(at,R.q.length),0,id);

function meet(c){draw(`${ask('New phrase')}${face(c)}`);go('Got it',()=>{R.q.shift();R.n++;srs[c.id]={b:1,d:Date.now()};save();again(c.id,2);next()})}
function mark(c,ok){const id=c.id,b=step(id);R.q.shift();R.asked++;R.n++;if(ok)R.right++;
  const nb=ok?Math.min(b+1,GAP.length-1):b>=3?2:1;srs[id]={b:nb,d:Date.now()+(ok?GAP[nb]:0)};save();if(nb<3)again(id,ok?3:2);bar()}
// Right: carry on by itself. Wrong: show the whole card, and it returns two cards later.
function after(c,ok){mark(c,ok);if(ok){$('ksay').innerHTML='<b class="good">Right</b>';timer=setTimeout(onward,750)}else timer=setTimeout(()=>{draw(`${ask('Not quite. It’s this one:')}${face(c)}`);go('Next',next)},900)}

function choose(c,toMeaning){const o=mix([c,...near(c,3)]);
  draw(`${ask(`${toMeaning?'What does it mean?':'How do you say it?'}`)}${toMeaning?`<p class="say">${spans(c.say)}</p>`:`<div class="pic" aria-hidden="true">${c.pic}</div><p class="mean">${name(c)}</p>`}<div class="opts" id="kopts">${o.map(x=>`<button data-k="${x.id}"><span>${toMeaning?name(x):spans(x.say)}</span></button>`).join('')}</div><p class="ksay" id="ksay" aria-live="polite"></p>`);
  $('kopts').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const ok=b.dataset.k===c.id;for(const x of $('kopts').children){x.disabled=true;x.classList.add(x.dataset.k===c.id?'right':x===b?'wrong':'off')}after(c,ok)}}

function build(c){const want=parts(c),extra=want.length<5?mix([...new Set(ids.flatMap(i=>parts(by[i])))].filter(t=>!want.some(w=>w.toLowerCase()===t.toLowerCase()))).slice(0,2):[];
  const tiles=mix([...want,...extra]),got=[];const t=s=>/^[A-Z]{2,}$/.test(s)?`<em>${s}</em>`:s;
  draw(`${ask('Build it')}<div class="pic" aria-hidden="true">${c.pic}</div><p class="mean">${name(c)}</p><div class="line" id="kline" aria-live="polite"></div><div class="tiles" id="ktiles">${tiles.map((s,i)=>`<button data-t="${i}">${t(s)}</button>`).join('')}</div><p class="ksay" id="ksay" aria-live="polite">Tap the syllables in order.</p>`);
  let done=false;const full=()=>got.length===want.length;
  go('Check',()=>{if(done||!full())return;done=true;const ok=got.every((i,k)=>tiles[i]===want[k]);$('kfoot').innerHTML='';$('ksay').textContent='';for(const b of $('kmid').querySelectorAll('#kline button,#ktiles button'))b.disabled=true;$('kline').classList.add(ok?'right':'wrong');after(c,ok)});
  const paint=()=>{$('kline').innerHTML=want.map((_,k)=>k<got.length?`<button data-u="${k}" aria-label="Remove ${tiles[got[k]]}">${t(tiles[got[k]])}</button>`:'<i class="slot"></i>').join('');for(const b of $('ktiles').children)b.disabled=full()||got.includes(+b.dataset.t);
    $('kgo').disabled=!full();$('ksay').textContent=full()?'Now tap Check.':got.length?`${want.length-got.length} more to go.`:'Tap the syllables in order.'};paint();
  $('kline').onclick=e=>{const b=e.target.closest('button');if(!b||done)return;got.splice(+b.dataset.u,1);paint()};
  $('ktiles').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||done)return;got.push(+b.dataset.t);paint()}}

function recall(c){draw(`${ask('Say it in your head')}<div class="pic" aria-hidden="true">${c.pic}</div><p class="mean">${name(c)}</p>`);
  go('Show me',()=>{draw(`${ask('Did you know it?')}${face(c)}`,'<div class="two"><button class="soft" id="kno">Not yet</button><button class="main" id="kyes">Knew it</button></div>');$('kno').onclick=()=>{mark(c,false);next()};$('kyes').onclick=()=>{mark(c,true);next()}})}

/* Match five words to five meanings. */
function board(list,then){R.n++;now=null;const L=mix(list),M=mix(list);let a=null,hit=0;const miss=new Set;
  draw(`${ask('Match the pairs')}<div class="pairs" id="kpairs"><div>${L.map(i=>`<button data-w="${i}"><span>${spans(by[i].say)}</span></button>`).join('')}</div><div>${M.map(i=>`<button data-m="${i}"><span>${name(by[i])}</span></button>`).join('')}</div></div><p class="ksay" id="ksay" aria-live="polite">Tap a phrase, then its meaning.</p>`);$('kear').disabled=true;
  $('kpairs').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const side=b.dataset.w?'w':'m';if(side==='w'){now=b.dataset.w;$('kear').disabled=false}
    if(!a||a===b||a.dataset[side]){a?.classList.remove('on');a=a===b?null:b;a?.classList.add('on');return}
    const x=a;a=null;x.classList.remove('on');const id=x.dataset.w||x.dataset.m,id2=b.dataset.w||b.dataset.m;
    if(id===id2){x.disabled=b.disabled=true;x.classList.add('right');b.classList.add('right');if(++hit===list.length){$('ksay').innerHTML='<b class="good">All matched</b>';
        for(const m of miss)if(step(m)>=3)srs[m]={b:2,d:Date.now()};save();timer=setTimeout(()=>R&&then(),900)}else $('ksay').textContent=''}
    else{miss.add(x.dataset.w||b.dataset.w);for(const y of[x,b]){y.classList.remove('no');void y.offsetWidth;y.classList.add('no')}$('ksay').textContent='Not a pair. Try again.'}}}
function match(){const met=mix(ids.filter(step)).sort((a,b)=>step(a)-step(b)),l=[...met,...fresh()].slice(0,10);R={q:[],ids:l,n:0,right:0,asked:0,fresh:0,bar:0};show('cards');$('kp').style.transform='scaleX(0)';
  board(l.slice(0,5),()=>{$('kp').style.transform='scaleX(.5)';board(l.slice(5),()=>{R=null;finished('Pairs done','Ten phrases matched to their meanings.')})})}

function end(){const r=R;R=null;const s=status(),got=r.asked?`${r.right} of ${r.asked} answers right.`:'';
  finished('Round done',`${got}${r.fresh?` ${r.fresh} new phrase${r.fresh>1?'s':''} met.`:''} ${s.due?`${s.due} ready to review now.`:`Next review in ${when(s.next)}.`}`)}
return{status,start,match,stop,when,known}};
