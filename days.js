// Works out what happens on each date: the rotation in plan.js plus the changes made in the app.
// Dates are whole day numbers. Dinner words: pot (big Monday pot, 2 portions), solo (burger night, 1 pot portion at home),
// thu, fri, sun (that dish of the week), away (planned takeaway), out (extra meal out), gone (not at home), box:<id> (from the freezer).
const Days=(()=>{
const DAY=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const num=(y,m,d)=>Date.UTC(y,m,d)/864e5,S0=num(2027,0,8),M0=num(2027,0,11);
const iso=n=>new Date(n*864e5).toISOString().slice(0,10),day=k=>{const p=String(k).split('-').map(Number);return num(p[0],p[1]-1,p[2])};
let L=()=>({}),today=()=>0;
const BASE=['pot','pot','solo','thu','fri','away','sun'];
const at=N=>{const e=N-M0;return e<0?{w:-1,d:e+7,c:0}:{w:Math.floor(e/7)%4,d:e%7,c:Math.floor(e/28)}};
const mon=N=>N-at(N).d,week=N=>[0,1,2,3,4,5,6].map(i=>mon(N)+i).filter(x=>x>=S0);
const menu=N=>{const{w}=at(N);return w<0?START:W[w]};
const ch=N=>L().chg[iso(N)]||{},boxOf=t=>String(t).startsWith('box:')?L().box[t.slice(4)]:null;
const tok=N=>{const t=ch(N).d||BASE[at(N).d],b=t.startsWith('box:');return b&&!R[boxOf(t)?.r]?'out':t};
const dish=(N,t=tok(N))=>{const b=boxOf(t);return b?b.r:menu(N)[t==='solo'?'pot':t]||null};
const gone=N=>tok(N)==='gone',gymOn=N=>!gone(N)&&!!(ch(N).g??(GYM.includes(at(N).d)?1:0));
const key=(N,id)=>{const{w,d}=at(N);return`t${w<0?'start':w}-${d}-${id}`},isDone=(N,id)=>L().ticks[key(N,id)]===at(N).c;
const potDays=N=>week(N).filter(x=>/^(pot|solo)$/.test(tok(x))),potCook=N=>potDays(N)[0]??null;
const shopDay=N=>week(N).find(x=>!gone(x))??null,bought=N=>{const s=shopDay(N);return s!=null&&(today()>s||(today()===s&&isDone(s,'shop')))};
const meat=id=>{const t=[].concat(...[R[id].need].flatMap(n=>Array.isArray(n)?n:Object.values(n))).join(' ').toLowerCase(),f=t.match(/salmon|trout|cod|tuna|hake|prawn/);return f?{k:'fish',n:f[0]}:/mince/.test(t)?{k:'mince',n:'mince'}:/pork|tenderloin/.test(t)?{k:'pork',n:'pork'}:/chicken breast|chicken thigh/.test(t)?{k:'chicken',n:'chicken'}:null};

// The lunch box of a date: which batch it comes from, when that is cooked and for which days.
function lunch(N){const{w,d}=at(N),m=mon(N),early=w>=0&&d<4,C=w<0?m+4:early?m-1:m+3,last=early?m+3:m+6,first=w<0&&!early?C:C+1,a=at(C),src=a.w<0?3:a.w;
  let cook=null;for(let x=C;x<=last;x++)if(!gone(x)){cook=x;break}
  const serve=[];if(cook!=null)for(let x=first;x<=last;x++)if((x>cook||(x===cook&&first===C))&&!ch(x).l&&!gone(x))serve.push(x);
  return{id:menu(C).l,b:early?'sun':'thu',C,cook,serve,packs:[0,1,2,2,3][serve.length],full:early?3:2,has:serve.includes(N),cooked:cook!=null&&(today()>cook||(today()===cook&&isDone(cook,early?'lsun':'lthu'))),src,frozen:early&&cook!=null&&N>=cook+3}}
const batches=N=>{const m=mon(N);return[m,m+4,m+7].filter(x=>x>=S0).map(lunch).filter((l,i,a)=>l.C>=S0&&l.cook===N&&l.serve.length&&a.findIndex(y=>y.C===l.C)===i)};
const low=id=>{const{n,es}=R[id];return es||/^[A-Z]{2}/.test(n)?n:n[0].toLowerCase()+n.slice(1)};
const names=xs=>{const n=xs.map(x=>DAY[at(x).d]);return n.length>2&&xs.at(-1)-xs[0]===xs.length-1?`${n[0]} to ${n.at(-1)}`:n.length>1?n.slice(0,-1).join(', ')+' and '+n.at(-1):n[0]||''};
const join=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'',packs=n=>n+' pack'+(n===1?'':'s')+' of chicken';

// Raw or frozen food that is needed on a date. am = thaw from the morning before, pm = from the evening before.
function needs(N){const am=[],pm=[],hot=[],s=shopDay(N),T=tok(N),b=boxOf(T);let hens=0;
  batches(N).forEach(l=>{const s2=shopDay(l.C);if(s2==null||l.cook-s2>2)hens+=l.packs});
  if(T==='gone')return{am,pm,hot};
  const id=dish(N),cooks=/^(thu|fri|sun)$/.test(T)||b?.raw,mt=id&&cooks?meat(id):null,old=!!b||(s!=null&&N-s>2);
  if(mt?.k==='fish')pm.push('the '+mt.n);else if(mt?.k==='chicken'&&old)hens++;else if(mt&&old)am.push('the '+mt.n);
  if(b&&!b.raw)hot.push('the '+low(b.r));
  const pc=potCook(N);if(!b&&/^(pot|solo)$/.test(T)){if(pc===N&&s!=null&&N-s>2)am.push('the mince');if(pc<N&&N-pc>=4)hot.push('the '+low(id))}
  if(hens)am.unshift(packs(hens));
  const l=lunch(N);if(l.has&&l.frozen)hot.push('the lunches');
  return{am,pm,hot}}

function jobs(N){const{w,d}=at(N),J=[],add=(id,t,when,kind,go,arg,b)=>J.push({id,t,when,kind,go,arg,b}),T=tok(N),st=w<0;if(T==='gone')return J;
  const s=shopDay(N),pc=potCook(N),tom=needs(N+1),id=dish(N),bs=batches(N),bx=boxOf(T),home=N>S0&&!gone(N-1),W7=week(N);
  if([0,2,4].includes(d))add('weigh','Weigh in before eating','am','weigh','progress');
  if(N===s){add('shop',st?'First shop at Rimi, in the morning if you can':`Shop at Rimi for week ${w+1}`,'am','shop','shop',w);
    // What goes in the freezer and what stays out, by the day it is cooked.
    let ice=0;const cold=[],keep={},stay=(x,t)=>(keep[x]=keep[x]||[]).push(t),m=mon(N);
    [m+4,m+7].map(lunch).forEach(l=>{if(!l.serve.length)return;if(l.cook-N>2)ice+=l.packs;else if(l.cook>N)stay(l.cook,packs(l.packs))});
    W7.forEach(x=>{const t=tok(x);if(!/^(thu|fri|sun)$/.test(t))return;const k=meat(dish(x));if(!k||k.k==='fish')return;const n=k.k==='chicken'?1:0;if(x-N>2){if(n)ice++;else cold.push('the '+k.n)}else if(x>N)stay(x,n?packs(1):'the '+k.n)});
    if(pc!=null&&!st){if(pc-N>2)cold.push('the mince');else if(pc>N)stay(pc,'the mince')}
    if(ice)cold.unshift(ice===1?packs(1):`the ${packs(ice)}`);
    const k=Object.entries(keep).map(([x,t])=>`Keep ${join(t)} in the fridge for ${DAY[at(+x).d]}`);if(pc===N&&!st&&cold.length)k.push('Keep the mince out for tonight');
    if(cold.length)k.unshift('Freeze '+join(cold));if(k.length)add('frz',k.join('. ')+(Object.keys(keep).length?'. Check the date on the pack, and freeze it if that is too long':''),'day','prep')}
  if(!home&&!(st&&N===S0)){const now=needs(N),x=[...now.am,...now.pm];if(now.hot.length)add('warm',`Warm ${join(now.hot)} straight from the freezer in the microwave`,'day','prep');if(x.length)add('fast',`Thaw ${join(x)} in cold water in the pack, with fresh water every 30 minutes`,'day','prep')}
  if(tom.am.length)add('thaw',`Morning: move ${join(tom.am)} from the freezer to the fridge`,'am','prep');
  const dinnerToo=/^(thu|fri|sun)$/.test(T)||bx?.raw;
  if(pc===N&&!st){const rest=potDays(N).slice(1),late=rest.filter(x=>x-N>=4);add('pot',`Cook the big pot${rest.length?` and box up ${names(rest)}`:''}`,'day','cook','open',menu(N).pot);if(late.length)add('potfrz',`Freeze the ${names(late)} portions of the pot`,'pm','prep')}
  if(dinnerToo)add('din',`Cook ${low(id)}`,'day','cook','open',id);
  if(bx&&!bx.raw)add('din','Reheat the dinner from the freezer until it steams','day','cook','open',id);
  bs.forEach(l=>{const fz=l.b==='sun'?l.serve.filter(x=>x>=l.cook+3):[];add(l.b==='sun'?'lsun':'lthu',`Cook lunches for ${names(l.serve)}${dinnerToo?' at the same time':''}${l.packs<l.full?`. ${packs(l.packs)[0].toUpperCase()+packs(l.packs).slice(1)} ${l.packs>1?'are':'is'} enough`:''}`,'day','cook','open',l.id,l.b);if(fz.length)add('lfrz',`Freeze the ${names(fz)} lunches${/salad/i.test(JSON.stringify(R[l.id].need.sun||''))?' (not the salad)':''}`,'pm','prep')});
  Object.entries(L().box).forEach(([k,b])=>{if(b.raw||!R[b.r]||b.n<1)return;let on=day(b.by);const pd=potCook(on);if(menu(on).pot===b.r&&pd>on)on=pd;else while(on>S0&&gone(on))on--;if(on===N)add('box'+k,`Put ${b.n} portion${b.n>1?'s':''} of ${low(b.r)} in the freezer`,'pm','prep')});
  const pm=[...tom.pm,...tom.hot];if(pm.length&&!gone(N+1))add('pm',`Evening: move ${join(pm)}${pm.includes('the lunches')?` for ${DAY[at(N+1).d]}`:''} to the fridge`,'pm','prep');
  if(shopDay(N+1)===N+1)add('look','Evening: look at tomorrow’s shopping list','pm','shop','shop',at(N+1).w);
  const o={am:0,day:1,pm:2};return J.map((j,i)=>[j,i]).sort((a,b)=>o[a[0].when]-o[b[0].when]||a[1]-b[1]).map(x=>x[0])}

const cooksOn=N=>{const T=tok(N);return potCook(N)===N||/^(thu|fri|sun)$/.test(T)||!!boxOf(T)?.raw};
const minutes=N=>(cooksOn(N)?R[dish(N)].hands:0)+batches(N).reduce((t,l)=>t+R[l.id].hands,0);
// Dishes and lunches that this week's shop can leave out, because the plan changed before it was bought.
function skipped(N){if(bought(N))return{dishes:[],packs:0};const W7=week(N),T=W7.map(tok),m=mon(N),mn=menu(N),st=at(N).w<0,own=r=>Object.values(L().box).some(b=>b.r===r&&W7.includes(day(b.by)));
  const d=(st?['fri','sun']:['pot','thu','fri','sun']).filter(k=>!(k==='pot'?T.some(t=>t==='pot'||t==='solo'):T.includes(k))&&!own(mn[k])).map(k=>mn[k]);
  const less=[m+4,m+7].map(lunch).reduce((t,l)=>t+(l.cooked?0:l.full-l.packs),0);return{dishes:d,packs:less}}

// Dinners that will not be eaten on their day, given after the change is stored: [{N,T,cooked}] with the old dinner word and
// whether that pot was already cooked. Returns what goes in the freezer list. Food that was never bought is not in it.
function spares(list){const out=[],pots={};
  list.forEach(({N,T,cooked,had})=>{const id=/^(pot|solo|thu|fri|sun)$/.test(T)?dish(N,T):null;if(!id)return;
    if(/^(pot|solo)$/.test(T)){const g=pots[mon(N)]=pots[mon(N)]||{r:id,n:0,by:iso(N),N,cooked,had};g.n+=T==='pot'?2:1;return}
    if(had)out.push({r:id,n:2,by:iso(N),raw:1,...(meat(id)?{}:{fresh:1})})});
  Object.values(pots).forEach(({N,cooked,had,r,n,by})=>{if(cooked||potDays(N).length)out.push({r,n,by});else if(had)out.push({r,n:5,by,raw:1})});
  return out}
const potCooked=N=>{const c=potCook(N);return c!=null&&(today()>c||(today()===c&&isDone(c,'pot')))};
const thawed=(N,T=tok(N))=>{const k=dish(N,T)&&/^(fri|sun)$/.test(T)&&bought(N)?meat(dish(N,T)):null;return k&&today()>=(k.k==='fish'?N:N-1)?k.n:null};
return{DAY,num,S0,M0,iso,day,at,mon,week,menu,ch,tok,boxOf,dish,gone,gymOn,key,potDays,potCook,shopDay,bought,meat,lunch,batches,names,join,low,needs,jobs,cooksOn,minutes,skipped,spares,potCooked,thawed,BASE,use(l,t){L=l;today=t}}
})();
