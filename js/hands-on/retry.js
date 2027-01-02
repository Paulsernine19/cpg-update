/* ============================ RETRY IN THE DEBRIEF (Call 1, and Call 2 since its questions on weight, energy, doses, SGA size, rate and dextrose were added; user, 2026-12-30) ============================
   The debrief of a call with retry:1 (calls.js) shows the learner's own timeline with numbered marks, and "Retry" brings back that moment: same scene, monitor and rules as in the call.
   How: clSnap keeps a copy of the stage state and the call record (P.clS) at each wrong decision ("e:" + decision), at the start of the CPR of each cycle ("c" + cycle), at each rhythm check ("k") and before each shock ("s").
   rePlay puts a copy back as P.sx / P.call while P.re is set; the real click handlers run on it. reCheck sees when the decision is right and shows the reason; reEnd puts the finished call back, so nothing in a retry changes
   the debrief, the review queue or the progress. Items (clItems), one each: a wrong decision, the late or missing orders of one cycle, a pause over 5 s. In a retry there are no prompts, hints, events or update cards.
   For late orders, what was due in earlier cycles counts as done (reFix), so one late drug doesn't change the next task. */
const reOn=()=>!!(clK().retry&&P.clS);
function clSnap(k){if(!P||P.re||!P.call||!clK().retry)return;const M=P.clS||(P.clS={});if(M[k])return;M[k]={i:P.i,t:P.call.t,sx:JSON.stringify(P.sx),call:JSON.stringify(P.call)};}
const RE_T={ccz:"Pad position",clvz:"Pad position, vector change",clrh:"Rhythm check",clfb:"Compression feedback",clcs:"Reversible cause",clcr:"CPR with the extra help",cltr:"Transport plan",clck:"First assessment",clarr:"First instructions",clshock:"Safety before the shock",
 ccspo:"Oxygen after ROSC",ccbp:"Blood pressure after ROSC",ccco2:"Ventilation after ROSC",clmove:"Transport after ROSC",ccicey:"Cooling after ROSC",ccicez:"Ice pack position",cctemp:"Temperature after cooling",clwt:"Weight",clnx:"After the 5 ventilations",clbq:"When the BVM is ready",clsz:"SGA size",clvr:"Ventilation with the SGA in",cldex:"Dextrose 10% volume"};
const reOrd=k=>clKid()&&clDose[k]?clDose[k].n:(CL_ORD.find(o=>o.k===(k==="amio"?"amio300":k))||{t:k}).t; // an order as this patient gets it (child: the dose is entered)
const reT=e=>e.tx==="clord"?`Instruction: ${reLow(reOrd(e.k))}`:e.tx==="clev"?e.n:e.tx==="clgive"?`${clDose[e.dk].n} dose`:e.tx==="clcharge"?`Energy for shock ${e.sh+1}`:(RE_T[e.tx]||e.n)+(e.tx==="clrh"&&e.cyc?" "+e.cyc:"");
const reLow=s=>s==="Vector change"||s==="Transport plan"?s.toLowerCase():s.replace(/^(Adrenaline|Amiodarone)/,x=>x.toLowerCase());
function clItems(){const C=P.call,M=P.clS||{},D=C.redo||(C.redo={}),L=[],wh=e=>e.tx==="clord"||["clfb","clcs","clcr","cltr","clsz","clvr","clgive"].includes(e.tx)?clNs()?e.cyc&&`CPR after ${clAft(e.cyc)}`:e.sh?`CPR after shock ${e.sh}`:"":"",by={};
  for(const e of C.err){if(!e.key)continue;const o=by[e.key];if(o){o.x+=e.x;if(!o.w.includes(e.w))o.w.push(e.w);continue;}
    const it=by[e.key]={id:e.key,kind:e.tx==="clord"?"ord":"q",tx:e.tx,t:e.t,cyc:e.cyc,x:e.x,w:[e.w],src:e.src,title:reT(e),sub:wh(e),at:e.at};L.push(it);}
  const R=clRows().filter(r=>!r.e||r.late>0);
  for(const cy of [...new Set(R.map(r=>r.cy))]){const G=R.filter(r=>r.cy===cy),m=G.filter(r=>!r.e).length,n=G.length,s=M["c"+cy];if(!s)continue;
    L.push({id:"c"+cy,kind:"cyc",t:s.t,at:s.t,cyc:cy,x:1,n,keys:G.map(r=>[r.k,r.i]),title:n===1?`One action after ${clAft(cy)}`:`${n} actions after ${clAft(cy)}`,sub:m===n?"Not done on your instruction":m?"Late or not done on your instruction":"Late",w:[G.map(r=>`${r.t}: ${r.d}`).join(". ")+"."],src:[...new Set(G.map(r=>r.k==="trans"?clK().trans.src:r.k==="lucas"?"":clSrc(/^amio/.test(r.k)?"amio":r.k)).filter(Boolean))].join(" · ")});}
  for(const p of C.pauses){if(p.s<=CL_PAUSE)continue;const rh=p.why==="rhythm check",k=(rh?"k":"s")+p.cyc;if(!M[k]||p.why.startsWith("assess")||L.some(i=>i.kind==="q"&&i.cyc===p.cyc&&i.tx===(rh?"clrh":"clshock")))continue;
    L.push({id:k,kind:"pause",tx:rh?"clrh":"clshock",t:p.t,at:p.t,cyc:p.cyc,x:1,title:rh?`Rhythm check ${p.cyc}`:`Shock ${p.cyc}`,sub:`Compressions were off for ${p.s.toFixed(1)} s`,w:[rh?"Decide shockable or not within 5 seconds, so that compressions resume.":"Tell everyone to stand clear, look, and press shock at once. Compressions resume right after it."],src:"CPG 2.1 pp.34–36"});}
  return L.filter(i=>M[i.id]).sort((a,b)=>a.t-b.t).map((i,n)=>({...i,n:n+1,done:!!D[i.id]}));}

/* ---------- timeline ---------- */
function clLine(I0){const C=P.call,T=Math.max(60,C.rosc||C.t),np=I0.filter(i=>i.t>T).length,post=np>0,gp=PHONE()?8.4:3.6,W=post?100-Math.min(62,Math.max(20,np*gp)):100,x=t=>+(Math.min(1,t/T)*(W-3)+1).toFixed(2),A=I0.filter(i=>i.t<=T),B=I0.filter(i=>i.t>T),n=I0.length;
  // marks: at their time, pushed apart so that each one can be tapped
  const pl=(L,a,b)=>{const g=Math.min(gp,(b-a)/Math.max(1,L.length-1||1)),X=L.map(i=>i.px);X.forEach((v,k)=>{X[k]=Math.max(a,v,k?X[k-1]+g:a);});for(let k=X.length-1;k>=0;k--)X[k]=Math.min(X[k],k===X.length-1?b:X[k+1]-g);L.forEach((i,k)=>i.px=+X[k].toFixed(2));};
  const e=PHONE()?4:1.6;A.forEach(i=>i.px=x(i.t));B.forEach((i,k)=>i.px=W+(k+.5)*(100-W)/B.length);pl(A,e,W-e);pl(B,W+e,100-e);
  const lane=(t,h)=>h?`<div class="ln">${h}</div>`:"",dot=(ks,c)=>C.log.filter(l=>ks.includes(l.k)).map(l=>`<i class="${c}" style="left:${x(l.t)}%" title="${l.l}, ${txFmt(l.t)}"></i>`).join("");
  return `<div class="cl-tl"><div class="ln sh" role="img" aria-label="Timeline of the arrest: ${clNs()?clN("rhy")+" non-shockable rhythms":clN("shock")+" shocks"}, ${C.pauses.length} pauses in compressions, ROSC at ${txFmt(T)}">${C.log.filter(l=>l.k==="rhy").map(l=>`<b class="ry" style="left:${x(l.t)}%">${l.r}</b>`).join("")}${C.log.filter(l=>l.k==="shock").map((l,i)=>`<b style="left:${x(l.t)}%">⚡${i+1}</b>`).join("")}</div>
   <div class="ln bd"><i class="c" style="left:0;width:${W}%"></i>${C.pauses.map(p=>`<i class="${p.s>CL_PAUSE?"p over":"p"}" style="left:${x(p.t)}%;width:${Math.max(.5,x(p.t+p.s)-x(p.t))}%"></i>`).join("")}${post?`<span style="left:${W}%">After ROSC</span>`:""}</div>
   ${lane("",dot(["adr"],"a")+dot(["amio","amio300","amio150"],"m")+dot(["switch","crewsw"],"w")+dot(["lucas"],"u"))}
   ${n?`<div class="ln mk">${I0.map(i=>`<button class="${i.done?"ok":""}" style="left:${i.px}%" data-tx="clre" data-v="${i.id}" aria-label="${i.done?"Corrected":"Retry"} ${i.n}: ${i.title}">${i.done?I.check:i.n}</button>`).join("")}</div>`:""}
   <div class="ax"><span>00:00</span><span${post?` style="margin-right:${100-W}%"`:""}>ROSC ${txFmt(T)}</span></div></div>
   <div class="cl-key"><span class="c">Compressions</span><span class="p">Pause</span>${C.pauses.some(p=>p.s>CL_PAUSE)?'<span class="over">Pause over 5 s</span>':""}<span class="a">Adrenaline</span>${clNs()?"":'<span class="m">Amiodarone</span>'}<span class="w">Compressor change</span>${clHas("lucas")?'<span class="u">LUCAS on</span>':""}</div>`;}
function clReList(L){if(!L.length)return "";const left=L.filter(i=>!i.done).length;
  return `<div class="cl-rh"><div>${rxHead(left?"Retry these decisions":"All decisions corrected",left?"Tap Retry, or a number on the timeline, to go back to that moment.":"")}</div>${left>1?`<button class="btn sm" data-tx="clre" data-v="all">${left<L.length?"Retry the other":"Retry all"} ${left}</button>`:""}</div>
  <ol class="cl-rv">${L.map(i=>{const why=`${i.w.join(" ")}${i.src?` <span class="src">Source: ${i.src}</span>`:""}`;return `<li class="${i.done?"ok":""}"><b class="n">${i.done?I.check:i.n}</b><div><h4>${i.title}${i.x>1?` <small>${i.x} times</small>`:""}</h4><p>${[i.at!=null?txFmt(i.at):"",i.sub].filter(Boolean).join(" · ")||"Before the timer started"}</p>${i.done?`<p class="y">${why}</p>`:`<details><summary>Show the reason</summary><p class="y">${why}</p></details>`}</div><button class="btn ghost sm" data-tx="clre" data-v="${i.id}">${i.done?"Again":"Retry"}</button></li>`;}).join("")}</ol>${P.call.rq?`<p class="note">Related questions were added to your review queue.</p>`:""}`;}

/* ---------- a retry ---------- */
const reIt=()=>P.re.L[P.re.k];
function reStart(id){const A=clItems(),L=id==="all"?A.filter(i=>!i.done):A.filter(i=>i.id===id);if(!L.length)return;const b=document.querySelector("#player .p-body");txHush();txSound("click");
  P.re={L,k:0,home:{i:P.i,sx:P.sx,call:P.call,top:b?b.scrollTop:0,ev:(P.txEvents||[]).length}};rePlay(1);}
function rePlay(intro){const it=reIt(),s=P.clS[it.id],st=JSON.parse(s.sx),C=JSON.parse(s.call),ord=it.kind==="ord",cyc=it.kind==="cyc";
  Object.assign(C,{hard:true,paused:false,bz:null,dq:0,vn:0,vw:[],vt:[],br:0,cn:0,ins:null,asked:{},card:{}});
  Object.assign(st,{fb:null,dbq:null,hint:false,ord:null,pick:null,padW:null,padLow:null,padL:false,wrongId:null,warn:false,two:false,tg:null,err:false,flash:false,move:false,dm:1,mood:"neutral"});delete st.tc;delete st.t0;
  if(C.off!=null)C.off=C.t;if(st.v)st.v={};
  P.i=s.i;P.sx=st;P.call=C;P.upd=null;P.updOn=false;P.txT=null;
  if(clNs()&&st.tag==="cllive"&&st.phase==="cpr")st.ns=true;if(cyc)reFix(st,C,it);if((ord||cyc)&&st.evd)st.evd[st.cyc]=1;if(ord&&st.tm)st.cs=C.t-Math.min(60,C.t-st.cs);
  if(clKid()&&clHas("sga")&&it.tx!=="clvr")C.vr=1; // the question on the rate is its own decision
  if(it.tx==="clarr")Object.assign(st,{pk:[],px:[]});if(it.tx==="clcharge"){st.energy=200;st.chg=null;}if(it.tx==="cldex")st.dexv="";
  st.mate=cyc?`${clNs()?"No shock was needed":"That was shock "+st.shocks}. Compressions are running. What should the team do now?`:ord?"Compressions are running. What is due now?":it.tx==="clshock"?"It's charged. Compressions are still running.":it.tx==="clcharge"?"The LP15 is at 200 joules. What do you want?":it.tx==="clrh"?"Compressions stopped.":["clfb","clcs","clcr","cltr","clev","clck","clarr","clnx"].includes(it.tx)?"What do you decide this time?":st.mate||"";
  if(it.tx==="clshock"){st.phase="clear";st.done=false;st.hd=false;C.off=null;}
  if(st.guide&&st.tag==="ccpads")st.guide=TXS.ccpads.guide(P.steps[P.i]);
  P.re.n0=C.log.length;P.re.intro=!!intro;clTick(C);clTop();if(!intro&&st.mate)txSay(st.mate);}
function reFix(st,C,it){const cy=it.cyc,has=k=>C.log.some(e=>e.k===k),add=(k,y)=>{if(!has(k))C.log.push({k,l:k,t:Math.max(0,C.t-120*(cy-y)),cyc:y});};
  const ns=clNs();for(const [k,y] of ns?[["iv",1],["sga",2]]:[["sga",1],["iv",2]])if(!it.keys.some(x=>x[0]===k)&&y<=cy)add(k,y);for(const r of clK().due)if(r[2]<cy&&!r[4])add(r[3],r[2]);if(cy>3&&!clKid()){add("ccp",4);C.full=1;}
  Object.assign(st,{given:[],lastAdr:ns?cy>1?1:null:cy>3?3:null,amio1:!ns&&cy>3,vec:!ns&&cy>3,tm:true,cs:C.t,fbd:cy,phase:"cpr"});if(has("lucas"))C.sw=null;C.clk=true;}
const reDone=()=>reIt().keys.every(([k])=>P.call.log.slice(P.re.n0).some(e=>e.k===k));
function reGood(msg){const st=P.sx,it=reIt();P.re.home.call.redo[it.id]=1;if(st.tag==="clbrief")st.phase=it.tx==="clarr"?"arrive":st.phase; // the scene doesn't run on
  st.hint=false;st.fb={ok:true,next:"RE",msg:msg+(it.src?` <span class="src">Source: ${it.src}</span>`:"")};st.mood="happy";txSound("ok");drawPlayer();}
function reCheck(t,b4){const it=reIt(),st=P.sx,C=P.call,a=t.dataset.tx;if(!st||P.re.bad||st.fb&&!st.fb.ok)return;const h=st.fb&&st.fb.ok?st.fb.msg:"",why=it.w[it.w.length-1];
  if(it.kind==="cyc"){if(reDone())reGood(why);return;}
  if(it.kind==="ord"){const k=t.dataset.v==="time"?"tm":t.dataset.k;if((a==="clord"||k==="tm")&&b4.open.includes(k==="amio300"||k==="amio150"?"amio":k)&&(C.log.length>b4.n||st.phase!=="cpr"||C.sw&&!b4.sw)&&(!it.id.startsWith("e:amiod")||k.startsWith("amio")))reGood(`${reOrd(k)} was still open in this cycle. ${why}`);return;}
  if(a!==it.tx)return;
  if(a==="ccz"&&st.k===b4.k||a==="clvz"&&st.vk===b4.vk||a==="clck"&&st.ck.length===b4.ck||a==="clshock"&&(!st.done||b4.done)||a==="clcharge"&&st.chg==null)return;
  if(it.kind==="pause"){const s=b4.off+(a==="clshock"?1:0),tx=`Compressions were off for ${s.toFixed(1)} s.`;if(s>CL_PAUSE){P.re.again=1;st.fb={ok:false,title:"Pause",msg:`The decision is right, but ${tx.toLowerCase()} The limit is 5 s.`};txSound("err");drawPlayer();}else reGood(tx+" "+why);return;}
  if(a==="clcharge"||a==="clgive"){reGood(why);return;} // the calculation is the reason
  reGood(h||"Your earlier decision: "+why);}
function reNext(){const R=P.re;if(++R.k<R.L.length){txSound("click");rePlay(1);}else reEnd();}
function reEnd(){const H=P.re.home,C=P.call;txHush();P.re=null;C.paused=true;Object.assign(P,{i:H.i,sx:H.sx,call:H.call,upd:null,updOn:false});if(P.txEvents)P.txEvents.length=H.ev;txRumble(false);drawPlayer();const b=document.querySelector("#player .p-body"),l=document.querySelector("#player .cl-rh");if(b)b.scrollTop=H.top;
  const f=document.querySelector("#player .cl-rh .btn,#player .cl-rv li:not(.ok) .btn")||document.querySelector("#player .p-foot .btn.wide");if(f)f.focus({preventScroll:true});}
const reOpenNow=()=>clOpen(P.sx,rxCase(P.steps[P.i])).map(o=>o[0]);
{const C0=txClick,X0=closeLesson,T0=rxTop,F0=TXS.cllive.foot,H0=updHTML,M0=updMount,R0=clRate;
 txClick=function(t){if(!P||!P.re){if(P&&t.dataset.tx==="clre"){reStart(t.dataset.v);return;}return C0(t);}
  const a=t.dataset.tx,R=P.re,st=P.sx,C=P.call;
  if(a==="reback"){reEnd();return;}
  if(R.intro){if(a==="rego"){R.intro=false;delete st.tc;txSound("click");drawPlayer();if(st.mate)txSay(st.mate);}return;}
  if(a==="cont"&&st.fb&&st.fb.next==="RE"){reNext();return;}
  if(st.fb&&st.fb.ok)return;
  if(a==="dismiss"&&R.again){R.again=0;rePlay(0);return;}
  if(a==="renone"){const o=reOpenNow();if(o.length)txErr("Nothing is due now",`Still open in this cycle: ${o.map(k=>reLow(reOrd(k))).join(", ")}.`,undefined,{always:true});else reGood(reIt().w[reIt().w.length-1]);return;}
  const live=st.tag==="cllive",b4={n:C.log.length,open:live&&st.phase==="cpr"?reOpenNow():[],sw:C.sw,k:st.k,vk:st.vk,ck:(st.ck||[]).length,done:st.done,off:C.off!=null?C.t-C.off:0};R.bad=0;
  C0(t);if(P&&P.re===R&&P.sx===st)reCheck(t,b4);};
 closeLesson=function(){if(P&&P.re){reEnd();return;}return X0();}; // the close button and Escape lead back to the debrief
 rxTop=function(s){if(!P.re)return T0(s);const R=P.re;return `<div class="pt re-bar"><div class="pt-id"><b>Retry${R.L.length>1?` ${R.k+1} of ${R.L.length}`:""}</b><span>${reIt().title}</span></div>${P.call.clk?`<div class="pt-v"><span>Clock <b id="cltop">${txFmt(P.call.t)}</b></span></div>`:""}<button class="btn ghost sm" data-tx="reback">Back to debrief</button></div>`;};
 TXS.cllive.foot=(st,c)=>P.re&&st.phase==="cpr"?reIt().kind==="ord"?`<button class="btn wide" data-tx="renone">Nothing is due now: continue CPR</button>`:"":F0(st,c);
 clRate=function(st,c){return P.re&&st&&st.tag==="cllive"&&st.phase==="cpr"?C2(st):R0(st,c);};const C2=st=>P.call.t-st.cs<100?1:0; // no "two minutes" in a retry
 updHTML=function(){if(!P.re||!P.re.intro)return P.re?"":H0();const i=reIt(),R=P.re;return `<div class="upd-w"><div class="upd re-in" role="dialog" aria-modal="true" aria-labelledby="updt"><span class="upd-tag">${I.review||I.book}Retry${R.L.length>1?` ${R.k+1} of ${R.L.length}`:""}</span><h3 id="updt">${i.title}</h3><p>${[i.at!=null?`Back to ${txFmt(i.at)}`:"Back to the start of the call",i.sub].filter(Boolean).join(". ")}.${i.kind==="cyc"?` Give ${i.n===1?"the instruction that is":"the "+i.n+" instructions that are"} due now.`:i.kind==="pause"?" The clock starts when you tap Start.":" Decide again."}</p><button class="btn wide" data-tx="rego">Start</button></div></div>`;};
 updMount=function(el){if(!P.re)return M0(el);if(!P.re.intro)return;for(const q of [".p-body",".p-foot"]){const e=el.querySelector(q);if(e)e.inert=true;}const b=el.querySelector("[data-tx=rego]");if(b)setTimeout(()=>b.isConnected&&b.focus({preventScroll:true}),30);};}
