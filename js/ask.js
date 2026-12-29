/* ============================ ASK CPG (offline chat) ============================
   Answers ONLY from approved course content, never generated clinical text.
   1. askParse reads the question: patient (adult, child, newborn, obstetric), situation (medical or trauma arrest, ROSC, hypothermia…), rhythm and numbers (age, kg, weeks, hours, HR, RACE, GCS, RBS).
   2. The subject picks the cards (ASK_TOPIC in js/content/ask-cards.js). A card for another patient or situation is never shown: Ask CPG asks which one, or says it isn't covered.
   3. AK.ctx keeps the subject and patient for a follow-up ("and for a child?", "20 kg").
   4. No subject found: text search over the reference items and lesson "read" steps (BM25, typo tolerance), shown as "Closest match" and only when nearly every word fits.
   Questions without an answer, and answers marked "Not what I asked", are kept on the device (ASK_MISS); instructors (?instructor=1) can copy the list. */
const ASK_PHRASE=[["tranexamic acid","txa"],["seat belt","seatbelt"],["heart rate","hr"],["blood pressure","bp"],["mean arterial pressure","map"],["cardiac arrest","arrest"],
 ["head injury","tbi"],["brain injury","tbi"],["spinal motion restriction","smr"],["three way tap","threeway"],["three-way","threeway"],["3 way","threeway"],["3-way","threeway"],
 ["giving set","givingset"],["skin to skin","skintoskin"],["skin-to-skin","skintoskin"],["c collar","collar"],["c-collar","collar"],["cervical collar","collar"],["blood loss","bleed"],
 ["pain relief","analgesia"],["large vessel occlusion","lvo"],["return of spontaneous circulation","rosc"],["dual sequential","dsed"],["double sequential","dsed"],["inflation breaths","inflation"],["inflation breath","inflation"],["stand for"," "],["stands for"," "]];
const ASK_SYN={tranexamic:"txa",paed:"paed",paeds:"paed",pediatric:"paed",paediatric:"paed",child:"paed",children:"paed",kid:"paed",kids:"paed",infant:"paed",
 neonate:"newborn",neonatal:"newborn",neonates:"newborn",baby:"newborn",babies:"newborn",haemorrhage:"bleed",hemorrhage:"bleed",bleeding:"bleed",haemorrhagic:"bleed",hemorrhagic:"bleed",
 defibrillation:"defib",defibrillator:"defib",defibrillate:"defib",shocks:"shock",resuscitation:"resus",cpr:"resus",o2:"oxygen",temperature:"temp",hypothermic:"hypothermia",
 ventilation:"ventil",ventilate:"ventil",ventilating:"ventil",ventilations:"ventil",extricate:"extric",extrication:"extric",extricating:"extric",extricated:"extric",
 immobilisation:"immobil",immobilization:"immobil",immobilise:"immobil",immobilize:"immobil",immobilised:"immobil",doses:"dose",dosing:"dose",dosage:"dose",
 analgesic:"analgesia",norepinephrine:"noradrenaline",epinephrine:"adrenaline",pressor:"vasopressor",pressors:"vasopressor",premature:"preterm",prem:"preterm",
 thermoregulation:"thermal",warming:"warm",warmth:"warm",compression:"compressions",pad:"pads",weeks:"week",gestation:"week",gestational:"week",minutes:"min",mins:"min",
 hours:"hour",hrs:"hour",years:"year",yrs:"year",spine:"spinal",cord:"spinal",stroke:"stroke",strokes:"stroke",kilogram:"kg",kilograms:"kg",ml:"ml",millilitre:"ml",milliliter:"ml"};
const ASK_STOP=new Set(("a an the and or of for to in on at by with from into is are was be been being do does did can could should would will shall may might must i we you he she they it "+
 "my our your their me us what which who whom whose when where why how much many any some all this that these those there here than then also just only about please tell "+
 "know explain show need needs want give given gives patient patients pt pts case new changed change changes update updated cpg v2 v26 version say says says mean means "+
 "use used using get got make made take taken if not no yes ok okay still now after before during per vs versus "+
 "acid whether someone something thing things really best right correct correctly exactly look looking find").split(" "));
const askPlain=s=>String(s||"").replace(/<[^>]+>/g," ").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").replace(/&[a-z]+;/g," ");
const askNorm=s=>{s=" "+askPlain(s).toLowerCase().replace(/[‐-―]/g,"-")+" ";ASK_PHRASE.forEach(([a,b])=>{s=s.split(a).join(" "+b+" ")});return s};
const askStem=w=>{if(ASK_SYN[w])return ASK_SYN[w];if(/^\d/.test(w))return w;if(w.length>4&&/ies$/.test(w))w=w.slice(0,-3)+"y";else if(w.length>3&&/[^s]s$/.test(w))w=w.slice(0,-1);return ASK_SYN[w]||w};
const askToks=s=>askNorm(s).split(/[^a-z0-9₂]+/).filter(w=>w&&!ASK_STOP.has(w)).map(askStem).filter(w=>w&&!ASK_STOP.has(w));

// generic question words: they qualify the subject but must not decide the answer
const ASK_GEN=new Set("dose criteria criterion target indication management treatment time rate when much many amount volume first sign signs rule".split(" ").map(w=>askStem(w)));
const askW=(X,w)=>X.idf[w]*(ASK_GEN.has(w)?.35:1);
let ASKX=null;
function askIndex(){if(ASKX)return ASKX;const docs=[];
  const bookOf={};if(typeof RS_ITEMS!=="undefined")RS_ITEMS.forEach(b=>b.its.forEach(it=>{if(!bookOf[it.t])bookOf[it.t]=b}));
  Object.keys(REF).forEach(m=>REF[m].items.forEach((it,i)=>{if(it.pend)return;const lab=(it.t.match(/^<b>([^<]+?):?<\/b>/)||[])[1],bk=bookOf[it.t];
    docs.push({id:`r-${m}-${i}`,mod:m,title:askPlain(lab||(bk&&bk.title)||MODS[m]||"Reference").replace(/:$/,"").trim(),html:it.t.replace(/^<b>[^<]+<\/b>\s*/,"").replace(/^[a-z]/,c=>c.toUpperCase()),src:it.src,scope:it.scope,book:bk&&bk.key,
      text:`${lab||""} ${lab||""} ${bk?bk.title:""} ${it.t}`})}));
  COURSES.forEach(c=>{if(c.id==="final"||c.id==="intro")return;allLessons(c).forEach(l=>(l.steps?shownSteps(l):[]).forEach((s,k)=>{if(s.type!=="read"||!s.src)return;
    const html=`${s.body?`<p>${s.body}</p>`:""}${s.points?`<ul>${s.points.map(p=>`<li>${p}</li>`).join("")}</ul>`:""}`;if(!html)return;
    docs.push({id:`l-${l.id}-${k}`,mod:c.id,title:askPlain(s.title).trim(),html,src:s.src,scope:s.scope,lid:l.id,step:k,ltitle:l.title,text:`${s.title} ${s.title} ${s.ptitle||""} ${s.body||""} ${(s.points||[]).join(" ")}`})}))});
  const df={};docs.forEach(d=>{const tk=askToks(d.text),tf={};tk.forEach(w=>tf[w]=(tf[w]||0)+1);d.tf=tf;d.len=tk.length;Object.keys(tf).forEach(w=>df[w]=(df[w]||0)+1)});
  const N=docs.length,avg=docs.reduce((a,d)=>a+d.len,0)/N,idf={};Object.keys(df).forEach(w=>idf[w]=Math.log(1+(N-df[w]+.5)/(df[w]+.5)));
  const fz={};Object.keys(df).forEach(w=>fz[w]=w);Object.keys(ASK_SYN).forEach(w=>{if(df[ASK_SYN[w]])fz[w]=ASK_SYN[w]});
  return ASKX={docs,idf,avg,fz,vocab:Object.keys(fz)};}
// typo tolerance: nearest known word (or synonym) within 1 edit, 2 for words of 9+ letters
function askLev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));lo=Math.min(lo,c[j])}if(lo>max)return max+1;p=c}return p[b.length]}
function askFix(w,X){if(X.idf[w]!==undefined||/^\d/.test(w))return w;if(w.length<5)return null;const max=w.length>=9?2:1;let best=null,bd=max+1;
  X.vocab.forEach(v=>{if(v[0]!==w[0])return;const d=askLev(w,v,max);if(d<bd||d===bd&&best&&X.idf[v]<X.idf[best]){bd=d;best=v}});return bd<=max?X.fz[best]:null}
function askSearch(q){const X=askIndex(),raw=[...new Set(askToks(q))],terms=[],miss=[];
  raw.forEach(w=>{const f=askFix(w,X);if(f&&X.idf[f]!==undefined)terms.push(f);else if(/^[a-z]{5,}$/.test(w))miss.push(w)});
  const uniq=[...new Set(terms)];if(!uniq.length)return {hits:[],miss,terms:uniq};
  // BM25, scaled by the share of the question's specific words (idf) that the item contains: "adrenaline dose" must not answer with the TXA dose
  const k1=1.2,b=.75,tot=uniq.reduce((a,w)=>a+askW(X,w),0);const hits=X.docs.map(d=>{let s=0,m=0,cv=0;uniq.forEach(w=>{const f=d.tf[w];if(!f)return;m++;cv+=askW(X,w);s+=askW(X,w)*(f*(k1+1))/(f+k1*(1-b+b*d.len/X.avg))});
    return {d,s:s*(cv/tot)**2,m,cov:cv/tot}}).filter(h=>h.m).sort((a,b)=>b.s-a.s);
  return {hits,miss,terms:uniq};}

/* ---------- understanding the question ---------- */
const askLow=q=>" "+askPlain(q).toLowerCase().replace(/[‐-―]/g,"-").replace(/(\d) ?½/g,"$1.5").replace(/½/g,"0.5").replace(/[’‘]/g,"'").replace(/\s+/g," ")+" ";
// typing slips in the main subjects (paramedics type fast): corrected before the subject is looked up
const ASK_FIXW=["adrenaline","amiodarone","tranexamic","defibrillation","cardioversion","termination","extrication","neurogenic","hypothermia","hyperthermia","inflation","compressions","compression","ventilation","intubation","suction","meconium","glucose","dextrose","ventilator","noradrenaline","dialysis","drowning","ondansetron","collar","stroke","bypass","vector","paediatric","newborn","cooling","oxygen","temperature","joules","ketamine","prenotification","resuscitation","trauma"];
const ASK_NUM=["one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen"],askNum=s=>s.replace(new RegExp("\\b("+ASK_NUM.join("|")+")(?=[ -]*(year|yr|month|week|hour|hr|kg|kilo|minute))","g"),w=>ASK_NUM.indexOf(w)+1);
const askSpell=s=>s.replace(/[a-z]{6,}/g,w=>{if(ASK_FIXW.includes(w))return w;let b=w,bd=99;const m=w.length>=9?2:1;ASK_FIXW.forEach(v=>{if(v[0]!==w[0]||v.startsWith(w)||w.startsWith(v))return;const d=askLev(w,v,m);if(d<=m&&d<bd){bd=d;b=v}});return b});
function askParse(q){
  const s=askNum(askSpell(askLow(q))),e={s},n=(re,k=1)=>{const m=s.match(re);return m?parseFloat(m[k]):undefined},has=re=>re.test(s);
  e.mo=n(/(\d+(?:\.\d+)?)[ -]*(?:months?|mths?|mo)\b/);
  e.age=n(/(\d+(?:\.\d+)?)[ -]*(?:years?|yrs?|y\/o|yo|y)\b(?!.{0,4}ago)/);if(e.age===undefined)e.age=n(/(?:\b(?:patient|pt|he|she|who|child|woman|man)(?: is|'s)|\baged?(?: of| is)?)\s+(\d{1,3})\b(?! ?(?:kg|kilo|weeks?|w\b|months?|hours?|h\b|min|j\b|m[gl]|°|%))/);if(e.age===undefined)e.age=n(/\b(\d{1,3}) ?[mf]\b/);
  e.kg=n(/(\d+(?:\.\d+)?) ?(?:kgs?|kilos?|kilograms?)\b/);e.wk=n(/(\d{2})(?: ?\+ ?\d)?[ -]*(?:weeks?|wks?|\/40)\b/);
  e.hrs=n(/(\d+(?:\.\d+)?)[ -]*(?:hours?|hrs?|h)\b(?!.{0,3}(?:rule|limit|threshold|cut|window))/);if(e.hrs===undefined){const m=n(/(\d+)[ -]*(?:minutes?|mins?) (?:ago|old|since)/);if(m)e.hrs=m/60}
  e.hr=n(/\b(?:hr|heart rate|pulse)\D{0,12}(\d{2,3})\b/);e.race=n(/\brace\D{0,14}(\d)\b(?! ?(?:hours?|h\b|items?))/);e.gcs=n(/\bgcs\D{0,8}(\d{1,2})\b/);e.rbs=n(/\b(?:rbs|glucose|sugar)\D{0,12}(\d{1,2}(?:\.\d+)?)\b(?! ?(?:%|kg|m[gl]))/);
  e.temp=n(/(\d{2}(?:\.\d)?) ?(?:°|degrees?|c\b)/);if(e.temp===undefined)e.temp=n(/temp\w*\D{0,8}(\d{2}(?:\.\d)?)\b/);
  e.wake=has(/wake.?up|woke|unknown (onset|time)|onset unknown/)||undefined;
  e.rh=has(/non.?-?shock|\bpea\b|asysto|flat ?line/)?"ns":has(/shockable|\bvf\b|\bvt\b|v-?fib|\d(st|nd|rd|th) shock/)?"sh":undefined;
  const preg=has(/pregnan|obstet|post-? ?partum|\bpph\b|abruption|pra?evia|ectopic|miscarr|ante-? ?partum|after (giving )?birth.*(bleed|haem)|(bleed|haem).*after (giving )?(birth|delivery)/);
  const nb=has(/newborn|new born|neonat|\bnewly born|preterm|prematur|\bprem\b|\bterm (baby|infant)|just (been )?born|at birth|apgar|umbil|mecon|skin.?to.?skin|\bnrp\b/)||e.wk>=16&&e.wk<=43&&!preg||has(/\bbab(y|ies)\b/)&&e.mo===undefined&&e.age===undefined&&!(e.kg>=5)&&!has(/\btxa\b|tranex/);
  const kid=has(/child|\bkids?\b|paed|\bped(s|i)|infant|toddler|\b(boy|girl)\b|adolesc|\bbab(y|ies)\b/)||e.mo!==undefined||e.age<14||e.age===undefined&&e.kg>=6&&e.kg<=35;
  e.pop=preg?"preg":nb&&!(e.age>=1)?"newborn":kid?"child":has(/adult|\b(wo)?m[ae]n\b|\b(fe)?male\b|elderly/)||e.age>=14?"adult":undefined;
  e.ctx=has(/\brosc\b|return of spont|post.?arrest|pulse (is |came )?back/)?"rosc":has(/hypotherm|core temp|freez/)||has(/arrest|\badrenalin/)&&e.temp<36?"hypo":has(/hypertherm|heat ?stroke/)?"hyper":has(/drown|submer|\bpool\b/)?"drown":has(/dialy/)?"dial":has(/neurogenic|spinal (cord )?(injur|shock)|c1/)?"neuro":has(/stroke|befast/)&&!has(/heat ?stroke/)?"stroke":has(/trauma|\brta\b|\bmvc\b|crash|collision|accident|\bfall\b|\bfell\b|stab|gunshot|\bhott\b/)?"trauma":has(/medical|cardiac cause/)||e.rh?"med":has(/routine/)?"routine":has(/resus/)?"resus":undefined;
  Object.keys(e).forEach(k=>e[k]===undefined&&delete e[k]);return e;}
const askTopicOf=s=>ASK_TOPIC.find(t=>t.re.test(s))||null;
const ASK_VAL=["age","mo","kg","wk","hrs","hr","race","gcs","rbs","temp","wake"];
// cards that fit the patient and the situation, one per group; {pick}, {ask:[groups]} or {none:true, ask}
function askPick(t,e){
  const all=t.cards,G=a=>[...new Map(a.map(c=>[c.g,c])).values()];let c=all;
  if(e.g) c=all.filter(x=>x.g===e.g);
  else{
    if(e.pop) c=c.filter(x=>!x.pop||x.pop===e.pop);
    if(e.pop==="newborn"&&c.some(x=>x.pop==="newborn")) c=c.filter(x=>x.pop==="newborn");
    if(e.pop==="preg"&&!c.some(x=>x.pop==="preg")) c=[];
    if(c.some(x=>x.ctx)){const m=e.ctx&&c.filter(x=>x.ctx===e.ctx);if(m&&m.length)c=m;else if(e.ctx==="stroke"||e.ctx==="routine"||e.ctx==="resus"||!e.ctx)c=c.filter(x=>!x.only);else c=c.filter(x=>!x.ctx);}
    if(!c.length) return {none:true,ask:G(all.filter(x=>!x.only))};}
  const so=!e.pop&&c.find(x=>x.solo&&x.f.test(e.s));if(so) return {pick:so};
  const out=G(c).map(x=>{const g=c.filter(y=>y.g===x.g);return g.find(y=>y.f&&y.f.test(e.s))||g.find(y=>!y.f)||g[0]});
  return out.length>1?{ask:out}:{pick:out[0]};}
// reply = {card, e, topic} | {ask, topic} | {none, …} | {doc} | {out}
function askFind(q,last,g){
  let e=askParse(q),t=askTopicOf(e.s);const out=e.s.match(ASK_OUT);
  if(out) return {out:out[0].trim()+(/^[a-z ]+$/.test(out[0])?"…":""),e};
  const nw=!g&&/^ (what|whats|what's|anything|show)\b.{0,14}\b(new|chang\w*|updat\w*|differ\w*)\b/.test(e.s)&&(e.s.match(/stroke|newborn|neonat|trauma|cardiac|arrest/)||[])[0];
  if(nw&&e.s.length<60) return {news:/new|neo/.test(nw)?"newborn":/card|arr/.test(nw)?"cardiac":nw,e};
  const vals=ASK_VAL.some(k=>e[k]!==undefined),follow=/^ (and|what about|how about|what if|also|then|for) /.test(e.s)||/ (it|that|this|same|him|her|them) /.test(e.s);
  if(g) {t=last.topic;const k=t.cards.find(x=>x.g===g)||{};e={...last.e,g};if(k.pop)e.pop=k.pop;if(k.ctx)e.ctx=k.ctx;}
  else if(last&&last.topic&&(t?/^ (and|what about|how about) /.test(e.s)&&t!==last.topic:(vals||e.pop||e.ctx||follow))){
    const p={...last.e},same=!e.pop||e.pop===p.pop;if(!same||e.age!==undefined||e.mo!==undefined){["age","mo","kg","wk"].forEach(k=>delete p[k])}if(!same||e.ctx||t&&t!==last.topic)delete p.g;
    const own=t;t=t||last.topic;e={...p,...e,s:own?e.s:p.s+e.s};}
  if(t&&t.k==="thermal"&&e.ctx==="hypo") t=ASK_TOPIC.find(x=>x.k==="hypo");
  if(t&&t.k==="infl"&&e.pop==="adult") t=ASK_TOPIC.find(x=>x.k==="comp");
  if(t&&(["hypo","hyper","drown"].includes(t.k)||t.k==="cool"&&e.ctx==="hyper")&&/not in (cardiac )?arrest|without arrest|no arrest|not arrested/.test(e.s)) return {out:({hypo:"Hypothermia",hyper:"Hyperthermia",drown:"Drowning"})[t.k==="cool"?"hyper":t.k]+" without cardiac arrest",e};
  if(t) return {topic:t,e,...askPick(t,e)};
  const r=askSearch(q),top=r.hits[0];
  if(!r.miss.length&&top&&top.cov>=.8&&r.terms.length>=2&&top.s>=.8) return {doc:top.d,e};
  return {e,miss:r.miss,near:top&&top.cov>=.6?r.hits.slice(0,3).map(h=>h.d):[]};}

/* ---------- questions without an answer (kept on the device) ---------- */
const ASK_MISS="stepwise-ask-miss",askMissGet=()=>{try{return JSON.parse(localStorage.getItem(ASK_MISS))||[]}catch(e){return []}};
function askLog(q,why){q=String(q).trim().slice(0,160);if(!q)return;const L=askMissGet(),x=L.find(m=>m.q.toLowerCase()===q.toLowerCase()&&m.why===why);if(x)x.n++;else L.push({q,why,n:1,d:new Date().toISOString().slice(0,10)});try{localStorage.setItem(ASK_MISS,JSON.stringify(L.slice(-200)))}catch(e){}}

/* ---------- chat panel ---------- */
const ASK_SUGG={trauma:["TXA dose for a 6-year-old","Can this driver self-extricate?","MAP target in neurogenic shock"],
  newborn:["Newborn not breathing","Oxygen at 30 weeks","Newborn HR 50"],
  cardiac:["Adrenaline dose","Joules for a 20 kg child","Cooling after ROSC"],stroke:["Stroke 10 hours ago","RACE score 5"]};
const ASK_START=["TXA dose for a 6-year-old","Adrenaline dose","Newborn not breathing","Stroke 10 hours ago"];
const ASK_SAY=Object.fromEntries(ASK_PHRASE.map(([a,b])=>[b,a])),askSay=ws=>ws.map(w=>ASK_SAY[w]||w).join(", ");
const ASK_HELLO=/^(hi|hello|hey|salam|assalam|good (morning|afternoon|evening))\b/i,ASK_THANKS=/^(thanks|thank you|thx|great|ok thanks|cheers)\b/i;
let AK=null;
I.ask='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" fill="currentColor" stroke-width="1.2"/></svg>';
const askTime=()=>new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
const askEsc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const askChips=list=>list.length?`<div class="ak-chips">${list.map(x=>x.g?`<button class="ak-chip" data-ag="${askEsc(x.g)}">${askEsc(x.g)}${I.left}</button>`:typeof x==="string"?`<button class="ak-chip" data-aq="${askEsc(x)}">${askEsc(x)}${I.left}</button>`:`<button class="ak-chip" data-adoc="${x.id}">${askEsc(x.title)}${I.left}</button>`).join("")}</div>`:"";
function askDocHTML(d,near){const c=courseById(d.mod),lk=d.lid&&lessonById(d.lid),open=lk&&isUnlocked(lk.c,lk.l);
  return `<div class="ak-ans"><div class="ak-meta"><span class="ak-mod" style="--mc:var(--c-${d.mod})">${MODS[d.mod]||(c&&c.title)||""}</span>${near?`<span class="ak-who">Closest match</span>`:""}</div>
   <h3>${askEsc(d.title)}</h3><div class="ak-body">${typeof rsNums==="function"?rsNums(d.html):d.html}</div><p class="ak-src">${d.src}</p>
   ${d.book||open?`<div class="ak-acts">${d.book?`<button class="ak-act" data-abook="${d.book}">${I.book} Open in Reference</button>`:""}${open?`<button class="ak-act" data-alesson="${d.lid}" data-astep="${d.step}">${I.play} Lesson: ${askEsc(d.ltitle)}</button>`:""}</div>`:""}</div>`}
// the old practice for a card: habit card (f → b) or diagnostic item (was → now)
const askWas=id=>{if(!id)return null;const d=DQ.find(x=>x.id===id);if(d&&d.was)return {f:d.was,b:d.now,circ:d.circ};for(const m in CHANGES){const h=CHANGES[m].find(x=>x.id===id);if(h)return {f:h.f,b:h.b};}return null};
const askWho=e=>[e.g||{adult:"Adult",child:"Child",newborn:"Newborn",preg:"Obstetric"}[e.pop],e.age!==undefined&&`${e.age} years`,e.mo!==undefined&&`${e.mo} months`,e.kg&&`${e.kg} kg`,e.wk&&`${e.wk} weeks`].filter(Boolean).join(" · ");
function askCardHTML(c,e,topic){const o=c.fn?c.fn(e)||{}:{},x={...c,...o},w=askWas(x.was),lk=x.l&&lessonById(x.l),open=lk&&isUnlocked(lk.c,lk.l),doc=x.d&&askIndex().docs.find(d=>d.mod===x.mod&&d.title===x.d),q=x.q&&QB.find(k=>k.id===x.q&&!k.hide&&(hasFinalQs(k.mod)||courseDone(courseById("final")))),id=AK.cards.push({c:x,e,topic,q:AK.q})-1;
  return {x,html:`<div class="ak-ans"><div class="ak-meta"><span class="ak-mod" style="--mc:var(--c-${x.mod})">${MODS[x.mod]}</span>${askWho(e)?`<span class="ak-who">${askEsc(askWho(e))}</span>`:""}</div>
   <h3>${x.t}</h3>${x.big?`<p class="ak-big">${x.big}</p>`:""}${x.sub?`<p class="ak-sub">${x.sub}</p>`:""}
   ${x.none?`<p>${x.li.join(" ")}</p>`:x.li&&x.li.length?`<ul class="ak-li">${x.li.map(l=>`<li>${l}</li>`).join("")}</ul>`:""}${x.viz?`<details class="ak-viz"><summary>Show the full table</summary>${V[x.viz]}</details>`:""}
   ${w&&!x.none?`<p class="ak-was"><b>${w.circ?"Before":"Old practice"}</b> ${w.f}</p>`:""}${x.src&&!x.none?`<p class="ak-src">${x.src}</p>`:""}
   <div class="ak-acts">${doc&&doc.book?`<button class="ak-act" data-abook="${doc.book}">${I.book} Open in Reference</button>`:""}${open?`<button class="ak-act" data-alesson="${x.l}" data-astep="0">${I.play} Lesson: ${askEsc(lk.l.title)}</button>`:""}${q?`<button class="ak-act" data-atest="${x.q}">${I.check} Test me</button>`:""}<button class="ak-act quiet" data-anot="${id}">Not what I asked</button></div></div>`}}
// the learner's own word for a subject that isn't covered ("morphin…" → "Morphine")
const ASK_WORD=(q,o)=>{const k=o.replace("…","").toLowerCase(),w=o.endsWith("…")&&(askLow(q).match(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"[a-z]*"))||[])[0]||k;return w[0].toUpperCase()+w.slice(1)};
// "what changed in stroke": every card of the module that has an old practice
function askNews(m){const seen=new Set(),L=[];ASK_TOPIC.forEach(t=>t.cards.forEach(c=>{const w=c.mod===m&&askWas(c.was);if(w&&!seen.has(c.was)){seen.add(c.was);L.push({c,w})}}));
  return `<div class="ak-ans"><div class="ak-meta"><span class="ak-mod" style="--mc:var(--c-${m})">${MODS[m]}</span></div><h3>Main changes</h3><ul class="ak-li">${L.map(({c,w})=>`<li><b>${c.t}:</b> ${w.b||c.big}<br><small>${w.circ?"Before":"Old practice"}: ${w.f}</small><br><small>${c.src}</small></li>`).join("")}</ul>${typeof RS_ITEMS!=="undefined"?`<p class="ak-src">All updates, in Quick Reference:</p><div class="ak-acts">${RS_ITEMS.filter(x=>x.mod===m).map(x=>`<button class="ak-act" data-abook="${x.key}">${I.book} ${x.title}</button>`).join("")}</div>`:""}</div>`}
const ASK_NOTE="Check the full CPG v2.6.";
function askReply(q,g){q=(q||"").trim();
  if(!g){if(ASK_HELLO.test(q)&&q.split(/\s+/).length<=3)return {html:`<p>Ask about a dose, a threshold or a pathway in the CPG v2.6 update. Add the patient, for example “TXA for a 6-year-old”.</p>`,chips:AK.mod&&ASK_SUGG[AK.mod]||ASK_START};
    if(ASK_THANKS.test(q)&&q.split(/\s+/).length<=3)return {html:`<p>You're welcome.</p>`,chips:[]};AK.q=q;}
  const r=askFind(q,AK.ctx,g);
  if(r.out){askLog(q,"not in the course");return {html:`<p><b>${askEsc(ASK_WORD(q,r.out))}</b> isn't in this update course. ${ASK_NOTE}</p>`,chips:[],mood:"think"};}
  if(r.news){AK.ctx=null;return {html:askNews(r.news),chips:[]};}
  if(r.topic){AK.ctx={topic:r.topic,e:r.e};if(!g&&!askTopicOf(askParse(q).s))AK.q=r.topic.n+": "+q; // a follow-up is kept with its subject

    if(r.none){askLog(AK.q,"other patient or situation");const one=r.ask.length===1;return {html:`<p>${r.topic.n}: this course doesn't cover that patient or situation. ${ASK_NOTE}</p>`,chips:r.ask,rel:one?"Covered":"Covered situations",mood:"think"};}
    if(r.ask) return {html:`<p><b>${r.topic.n}</b></p><p>Which patient or situation?</p>`,chips:r.ask};
    const a=askCardHTML(r.pick,r.e,r.topic);if(a.x.none){askLog(AK.q,"no answer in the course");return {html:a.html,chips:[],mood:"think"};}
    if(a.x.need==="kg") return {html:a.html,chips:["10 kg","15 kg","20 kg","25 kg"],rel:"Weight, or type it"};
    if(a.x.need==="age") return {html:a.html,chips:["8 months","2 years","6 years","10 years"],rel:"Age, or type it"};
    return {html:a.html,chips:r.topic.k==="stroke"&&r.e.hrs>8&&r.e.hrs<24&&r.e.race===undefined?["RACE 6","RACE 3"]:[],rel:"RACE score"};}
  if(r.doc){AK.ctx=null;return {html:askDocHTML(r.doc,1),chips:[]};}
  AK.ctx=null;askLog(q,"not found");
  return {html:`<p>${r.miss.length?`“${askEsc(askSay(r.miss))}” isn't in this update course.`:"No answer in this update course."} ${ASK_NOTE} You can also name the drug, the condition or the patient.</p>`,chips:r.near.length?r.near:ASK_START,rel:r.near.length?"Possibly related":"Examples",mood:"think"};}
// "Test me" is offered only when the final assessment does not reuse the module's questions, or once the final is completed (askCardHTML).
// "Test me": one question from the module check, answered in the chat; not counted in the results
function askTest(id){const q=QB.find(x=>x.id===id);if(!q)return;const o=q.options.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);
  askMsg("bot",`<div class="ak-ans ak-test" data-tq="${id}"><div class="ak-meta"><span class="ak-mod" style="--mc:var(--c-${q.mod})">Test yourself</span></div>${q.visual?V[q.visual]:""}<p>${q.prompt}</p><div class="ak-opts">${o.map(x=>`<button class="ak-opt" data-to="${x.i}">${x.t}</button>`).join("")}</div><div class="ak-res" aria-live="polite"></div></div>`);}
function askTestAns(b){const w=b.closest("[data-tq]"),q=QB.find(x=>x.id===w.dataset.tq),i=+b.dataset.to,ok=i===q.answer;
  w.querySelectorAll(".ak-opt").forEach(x=>{x.disabled=true;if(+x.dataset.to===q.answer)x.classList.add("ok")});if(!ok)b.classList.add("no");
  w.querySelector(".ak-res").innerHTML=`<p><b>${ok?"Correct.":"Incorrect."}</b> ${q.explain}</p><p class="ak-src">${q.src}</p>`;}
function askNot(i,b){const k=AK.cards[i];if(!k)return;b.disabled=true;b.textContent="Noted";askLog(k.q||k.c.t,"wrong answer: "+k.c.t);
  const gs=[...new Map(k.topic.cards.filter(c=>c!==k.c&&c.t!==k.c.t).map(c=>[c.g,c])).values()].filter(c=>c.g!==k.e.g||1);AK.ctx={topic:k.topic,e:{...k.e,s:" "}};
  askMsg("bot",`<p>The question is saved for review. Try another patient or situation, or name the drug or condition.</p>`,gs.length>1?gs:ASK_START,gs.length>1?k.topic.n:"Examples");}
// the crew mate avatar: face beside answers, thinking when the course has no answer; always decorative (alt="")
const askFace=m=>`<img src="tx/ask-${m||"face"}.webp" alt="" draggable="false">`;
function askMsg(who,html,chips,rel,mood){const log=document.getElementById("akLog");if(!log)return;const el=document.createElement("div");el.className=`ak-row ${who}`;
  el.innerHTML=who==="bot"?`<div class="ak-av" aria-hidden="true">${askFace(mood)}</div><div class="ak-col"><div class="ak-bub">${html}<time>${askTime()}</time></div>${chips&&chips.length?(rel?`<span class="ak-rel">${rel===true?"Related":rel}</span>`:"")+askChips(chips):""}</div>`
    :`<div class="ak-bub">${html}<time>${askTime()}</time></div>`;
  log.appendChild(el);document.getElementById("akHero").classList.add("small");requestAnimationFrame(()=>el.scrollIntoView({block:who==="bot"?"start":"end",behavior:"smooth"}));}
function askAsk(q,docId,g){if(!AK||AK.busy)return;q=(q||"").trim();const X=askIndex(),d=docId&&X.docs.find(x=>x.id===docId);if(!q&&!d&&!g)return;
  askMsg("me",askEsc(d?d.title:g||q));const inp=document.getElementById("akIn");inp.value="";AK.busy=true;
  const ty=document.getElementById("akTyping");ty.hidden=false;
  setTimeout(()=>{ty.hidden=true;if(!AK)return;AK.busy=false;const r=d?{html:askDocHTML(d),chips:[],rel:false}:askReply(q,g);askMsg("bot",r.html,r.chips,r.rel,r.mood)},matchMedia("(prefers-reduced-motion: reduce)").matches?0:300);}
function askOpen(mod){if(AK)return;AK={mod:ASK_SUGG[mod]?mod:null,busy:false,ctx:null,cards:[],q:"",back:document.activeElement};const el=document.createElement("div");
  el.id="ask";el.className="ask";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","Ask CPG v2.6");
  el.innerHTML=`<div class="ak-panel"><header class="ak-top"><div class="ak-mini" aria-hidden="true">${askFace()}</div><div><b>Ask CPG v2.6</b><small>Answers from the approved course content</small></div>${typeof ifbOn==="function"&&ifbOn()&&askMissGet().length?`<button class="ak-act" data-amiss="1">Unanswered (${askMissGet().length})</button>`:""}<button class="ak-x" data-aclose="1" aria-label="Close">${I.x||"×"}</button></header>
   <div class="ak-scroll"><div class="ak-hero" id="akHero"><div class="ak-fig" aria-hidden="true"><i></i><u></u><b>${askFace("welcome")}</b></div>
     <p class="ak-live"><i></i>Offline · CPG v2.6 update content</p><h2>How can I help?</h2></div>
     <div class="ak-log" id="akLog" aria-live="polite"></div>
     <div class="ak-typing" id="akTyping" hidden><span></span><span></span><span></span><small>Searching the course content</small></div></div>
   <form class="ak-bar" id="akForm"><input id="akIn" type="text" autocomplete="off" enterkeyhint="send" maxlength="160" placeholder="Example: adrenaline, child 18 kg" aria-label="Your question"><button class="ak-send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/></svg></button></form>
   <p class="ak-foot">Not a substitute for the full CPG v2.6. Each answer shows its source.</p></div>`;
  document.body.appendChild(el);document.body.style.overflow="hidden";
  askMsg("bot",`<p>Ask about the v2.6 update. Name the patient for an exact answer: age, weight, weeks or hours since onset.</p>`,AK.mod?ASK_SUGG[AK.mod]:ASK_START);
  document.getElementById("akHero").classList.remove("small");
  el.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;e.stopPropagation();
    if(t.dataset.aclose){askClose();return}if(t.dataset.ag){askAsk("",null,t.dataset.ag);return}if(t.dataset.atest){askTest(t.dataset.atest);return}if(t.dataset.to){askTestAns(t);return}if(t.dataset.anot){askNot(+t.dataset.anot,t);return}if(t.dataset.amiss){askMissShow();return}
    if(t.dataset.amcopy||t.dataset.amclear){askMissAct(t);return}
    if(t.dataset.aq){askAsk(t.dataset.aq);return}if(t.dataset.adoc){askAsk("",t.dataset.adoc);return}
    if(t.dataset.abook){rsPeek(t.dataset.abook);return}
    if(t.dataset.alesson){const id=t.dataset.alesson,k=+t.dataset.astep;askClose(true);openLesson(id);if(P&&P.steps[k]){P.i=k;resetStep();drawPlayer()}return}});
  el.querySelector("#akForm").addEventListener("submit",e=>{e.preventDefault();askAsk(document.getElementById("akIn").value)});
  setTimeout(()=>document.getElementById("akIn").focus({preventScroll:true}),60);}
// instructor: the questions Ask CPG could not answer
const askMissTxt=()=>"Question\tReason\tTimes\tFirst asked\n"+askMissGet().map(m=>[m.q,m.why,m.n,m.d].join("\t")).join("\n");
function askMissShow(){const L=askMissGet();askMsg("bot",`<div class="ak-ans"><h3>Unanswered questions</h3><p>Saved on this device only.</p><ul class="ak-li">${L.slice().reverse().map(m=>`<li><b>${askEsc(m.q)}</b> · ${askEsc(m.why)}${m.n>1?` · ${m.n} times`:""}</li>`).join("")}</ul><div class="ak-acts"><button class="ak-act" data-amcopy="1">Copy the list</button><button class="ak-act quiet" data-amclear="1">Clear the list</button></div></div>`);}
function askMissAct(b){if(b.dataset.amclear){if(b.dataset.sure){try{localStorage.removeItem(ASK_MISS)}catch(e){}b.textContent="Cleared";b.disabled=true;const h=document.querySelector("[data-amiss]");if(h)h.remove();}else{b.dataset.sure=1;b.textContent="Tap again to clear"}return}
  const ta=document.createElement("textarea");ta.value=askMissTxt();ta.style.cssText="position:fixed;opacity:0";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}ta.remove();b.textContent=ok?"Copied. Paste it into Excel or an email.":"Copy failed";}
function askClose(noFocus){const el=document.getElementById("ask");if(!el)return;const b=AK&&AK.back;el.remove();AK=null;document.body.style.overflow="";if(!noFocus&&b&&b.focus)b.focus({preventScroll:true});}
addEventListener("keydown",e=>{if(AK&&e.key==="Escape"&&!(typeof RS!=="undefined"&&RS.peek)){e.preventDefault();e.stopImmediatePropagation();askClose()}},true);
/* ---------- floating button on the Learn page, with one short message per visit ----------
   Never during lessons, checks, the tour or the first-launch screen. The message shows after AF_WAIT and folds away after AF_SHOW.
   S.nudge = {x: times closed (2 = no more messages), k: {message key: 1} already shown}. */
const AF_WAIT=2500,AF_SHOW=14000,AF_MOD={trauma:"TXA dose for a 6-year-old",newborn:"Oxygen at 30 weeks",cardiac:"Adrenaline dose",stroke:"RACE 6 at 10 hours"};
let afSeen=false,afT=0;
// subject of a question answered incorrectly: the card linked to that question, or the lesson when its cards share one subject
function afMissed(){const ks=missedKeys().filter(k=>reviewStep(k)).reverse();for(const k of ks){const id=k.split("#")[0];
  const own=ASK_TOPIC.find(t=>t.cards.some(c=>c.q===id)),L=ASK_TOPIC.filter(t=>t.cards.some(c=>c.l===id)),t=own||L.length===1&&L[0];if(t&&!(S.nudge.k||{})["m-"+t.k])return t;}return null;}
// {k, t = message, q = question asked when the message is tapped}
function afPick(){const n=S.nudge||(S.nudge={}),k=n.k||{},mods=COURSES.filter(c=>AF_MOD[c.id]),fin=mods.filter(c=>courseDone(c)&&!k["d-"+c.id]).pop();
  const all=COURSES.every(courseDone);if(all) return k.end?null:{k:"end",t:"Need a dose or threshold on shift? Ask here."};
  const m=afMissed();if(m) return {k:"m-"+m.k,t:`Any clarification needed on this topic: <b>${m.n}</b>?`,q:m.n};
  if(fin) return {k:"d-"+fin.id,t:`Any questions on ${fin.title}? Example: <b>${AF_MOD[fin.id]}</b>`,q:AF_MOD[fin.id]};
  return k.new?null:{k:"new",t:"Questions about the v2.6 update? Ask here."};}
function askFab(){let el=document.getElementById("askFab");const on=view==="home"&&!P&&!document.getElementById("gate")||typeof TR!=="undefined"&&TR&&view==="home";
  if(!el){el=document.createElement("div");el.id="askFab";el.className="af";el.innerHTML=`<div class="af-say" role="status"></div><button class="af-btn" aria-label="Ask CPG" aria-haspopup="dialog"><i class="af-pic" aria-hidden="true"><u></u><b>${askFace()}</b><em>${I.ask}</em></i><span>Ask CPG<small>v2.6 update</small></span></button>`;
    el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();
      if(b.dataset.afx){S.nudge.x=(S.nudge.x||0)+1;save();afHide();el.querySelector(".af-btn").focus({preventScroll:true});return}
      const q=b.dataset.afq;afHide();const c=activeCourse();el.querySelector(".af-btn").focus({preventScroll:true});askOpen(c&&c.id);if(q)askAsk(q)});
    // stays open while it is being read
    ["pointerenter","focusin"].forEach(v=>el.addEventListener(v,()=>{if(el.classList.contains("say"))clearTimeout(afT)}));["pointerleave","focusout"].forEach(v=>el.addEventListener(v,()=>{if(el.classList.contains("say")){clearTimeout(afT);afT=setTimeout(afHide,6000)}}));
    document.body.appendChild(el);}
  el.hidden=!on;if(!on){afHide();return}
  if(!afSeen&&!el.classList.contains("say")){clearTimeout(afT);afT=setTimeout(afSay,AF_WAIT)}}
function afHide(){clearTimeout(afT);const el=document.getElementById("askFab");if(!el||!el.classList.contains("say"))return;el.classList.remove("say");el.querySelector(".af-say").innerHTML="";}
function afSay(){const el=document.getElementById("askFab");if(!el||el.hidden||P||AK||afSeen||typeof TR!=="undefined"&&TR||(S.nudge&&S.nudge.x>=2))return;const m=afPick();if(!m)return;
  afSeen=true;S.nudge.k={...S.nudge.k,[m.k]:1};save();
  el.querySelector(".af-say").innerHTML=`<button class="af-msg"${m.q?` data-afq="${askEsc(m.q)}"`:""}><small>Ask CPG</small>${m.t}</button><button class="af-x" data-afx="1" aria-label="Close the message">${I.x||"×"}</button>`;el.classList.add("say");afT=setTimeout(afHide,AF_SHOW);}
// accuracy test: index.html?asktest=1
if((()=>{try{return new URLSearchParams(location.search).get("asktest")==="1"}catch(e){return false}})()) addEventListener("load",()=>{const s=document.createElement("script");s.src="js/ask-test.js";document.body.appendChild(s)});
