/* ============================ CALLS (native) ============================
   The activity: one patient from dispatch to handover. Everything about the patient (story, first orders, causes, events, what is due, handover) is a record in js/content/calls.js,
   chosen by the lesson (call:"medical") and read with clK(). First call: lesson cl-1 (Module 1). Steps: clbrief → ccpads → cllive → ccrosc → ccice → clhand → cldeb;
   the pads, ROSC and cooling stages are the shared ones from resus.js (P.call switches their wording to this patient).
   P.call = the call record: t = CPR clock in s, off = time compressions stopped (null while compressing), pauses, log (timeline).
   Clock speed (clRate): real time for rhythm checks and shocks, faster during the 2 minutes of CPR, fastest when nothing is left to order.
   Sequence of a cycle (set by the user): shock → switch compressors (chosen while charging, shocks 2+) → "Start 2-minute timer" → that cycle's orders → check.
   No clock is on screen until the first timer is ordered (C.clk); st.tm = the timer of this cycle runs, st.cs = its start.
   Compression feedback: one fault per manual cycle (CL_CUE), seen on the chest and in the status line. No adult depth figure is given: not in the course's CPG text.
   To confirm by the user: CPG reference for the 10 s assessment, the reversible-cause question (cause in calls.js). Confirmed by the user (2026-12-27): smooth transport after ROSC on the way (clmove).
   LUCAS and transport (user, 2026-12-27): transport is planned in the CPR after shock 3. The LUCAS goes on after 6 minutes of manual compressions = three full 2-minute cycles (the compressions before the pads are not counted), so in the CPR after shock 4. The extra help with the CCP arrives just before it; then CPR-induced consciousness (ketamine by the CCP), and after that he is moved (clMove, C.amb = time); shock 5 and ROSC happen in the ambulance.
   If the LUCAS or the transport plan is still missing after shock 5, the crew does it (log entries with auto: counted as not done in the debrief).
   It stops for feedback cards, the Pause button and a hidden tab. Lateness is recorded for the debrief, never blocked (guided call).
   Clinical rules come from ccDue, CC_EV, CC_VEC and ccEnergy (CPG 2.1 p.34–37). */
const CL_CYC=120,CL_PAUSE=5,CL_ASS=10; // s: CPR cycle, limit for a pause in compressions, limit for the first assessment
const clK=()=>CALLS[P&&P.l&&P.l.call]||CALLS.medical; // the record of the running call
// a child (Call 2): bag and mask at 15:2 by the partner at the head, continuous compressions at 20/min once the SGA is in (C.vr), energy and doses by weight, no LUCAS, no vector change
const clNs=()=>!!(P&&P.call&&clK().ns),clAft=n=>`${clNs()?"rhythm check":"shock"} ${n}`,clRy=r=>r==="Asys"?"asystole":r; // clNs: non-shockable rhythms only (Call 2); clAft names a cycle
const clKid=()=>!!(P&&P.call&&clK().kid),clDose={adr:{n:"Adrenaline",k:.01,x:1},amio:{n:"Amiodarone",k:5,x:300}},clMg=k=>+Math.min(clDose[k].k*clK().w,clDose[k].x).toFixed(3),clJ=(c,st)=>clKid()&&!st.shocks?200:ccEnergy(c,st.shocks); // clJ: energy shown on the device before it is set
let clAgain=false,clLastCue=""; // clAgain: the next run is the one without prompts and hints ("Run again without prompts" in the debrief)
const clCueOrder=()=>{let o;do o=txShuffle([0,1,2]);while(o.join()===clLastCue);clLastCue=o.join();return o;}; // which compression fault comes in which cycle: random, never the same order twice in a row
const clNew=()=>({hard:clAgain,cues:clCueOrder(),err:[],asked:{},card:{},dq:0,t:0,on:false,as:0,clk:false,who:clK().kid?"m":"f",off:null,pauses:[],log:[],seen:{},upd:{},paused:false,beat:0});
const CL_BZ=6; // s (real time) the one beside the patient is busy after "IV or IO access" or a drug: C.bz = until when (C.rt), C.bk = "iv" | "drug" | "ket" | "gt". Without an order nobody holds IV equipment or a syringe (user, 2026-12-30)
const clAdd=(k,l,o={})=>{const C=P.call;if(/^(iv$|gt$|adr|amio)/.test(k)){C.bz=(C.rt||0)+CL_BZ;C.bk=/^(iv|gt)$/.test(k)?k:"drug";}clTk(k);return C.log.push({k,l,t:C.t,cyc:P.sx&&P.sx.cyc||0,...o});};
/* task bar (user, 2027-01-01): while a picture shows a task being done, a bar with its name fills, then "done" for a moment. C.tk = {k, t = doing, e = done, d = seconds, s = start (C.rt), ok = finished at, a / z = line of the crew mate during / after the task, go = the step is carried out only at the end (guided.js: clTkEnd)}.
   CL_TK = [seconds, doing, done, line during, line after]; 0 s = only the "done" message */
const CL_TK={tm:[0,"","2-minute timer started"],sga:[CL_BZ,"Inserting the SGA","SGA in, placement confirmed"],gt:[CL_BZ,"Inserting the gastric tube","Gastric tube in","The gastric tube is going in, through the SGA.","The gastric tube is in, through the SGA."],
 iv:[CL_BZ,"Inserting the IV cannula","IV access in and flushed","Getting access now.","Access is in and flushed."],adr:[CL_BZ,"Giving adrenaline","Adrenaline given","Adrenaline is going in now."],amio:[CL_BZ,"Giving amiodarone","Amiodarone given","Amiodarone is going in now."],ket:[CL_BZ,"CCP: giving ketamine","Ketamine given","The CCP is giving ketamine now. CPR continues.","Ketamine is in. He has settled."],
 prep:[3.5,"Preparing the LUCAS","LUCAS ready"],lucas:[0,"","LUCAS on, continuous mode"],vec:[0,"","Pads moved: anterior-posterior"],trans:[0,"","Transport plan shared"],amb:[0,"","In the ambulance"],ccp:[0,"","CCP and another AP on scene"],fb:[0,"","Compressions corrected"],cause:[0,"","Reversible cause identified"],dex:[0,"","Dextrose given"]};
function clTk(k,o){const C=P.call,x=CL_TK[k.replace(/\d+$/,"")],c=C.rt||0;if(!x&&!o)return;const [d,t,e,a,z]=x||[];C.tk={k,t,e,a,z,d:k==="sga"&&C.ins!=null?CL_INS[2]:d,s:c,ok:null,...o};if(!C.tk.d)C.tk.ok=c;}
const clTkOn=()=>{const q=P.call&&P.call.tk;return !!q&&q.ok==null;}; // a task is being done
const clTkH=()=>{const C=P.call,q=C.tk;return q?`<div class="cl-tk${q.ok!=null?" ok":""}" id="cltk" role="status">${q.ok!=null?`${I.check}<span>${q.e}</span>`:`<span>${q.t}…</span><i><b style="width:${Math.min(100,(C.rt-q.s)/q.d*100).toFixed(0)}%"></b></i>`}</div>`:'<div class="cl-tk" id="cltk" hidden></div>';};
let clTkEnd=()=>{};
function clTkTick(C,st){const q=C.tk,e=document.getElementById("cltk"),draw=()=>{const x=document.getElementById("cltk");if(x)x.outerHTML=clTkH();};if(!q)return;
  if(q.ok==null){if(C.rt-q.s<q.d){const b=e&&e.querySelector("b");if(b)b.style.width=Math.min(100,(C.rt-q.s)/q.d*100).toFixed(1)+"%";return;}
    if(q.go&&st.phase!=="cpr")return;q.ok=C.rt;if(st.tag==="cllive"&&st.phase==="cpr"&&q.z&&st.mate===q.a)clSay(q.z,"happy");if(q.go)clTkEnd(q.go,st);draw();}
  else if(C.rt-q.ok>2.6){C.tk=null;draw();}}
const clTkCss=(t,ms,done)=>`<div class="cl-tk" role="status">${done?`<em>${I.check}${done}</em>`:""}<span>${t}…</span><i><b class="run" style="animation-duration:${ms}ms"></b></i></div>`; // before the call clock runs (clbrief)
// actions so far (user, 2027-01-01): opened only with the button under the crew mate (cllog); the call waits while the list is open
const clLogBtn=()=>`<button class="cl-lgb" data-tx="cllog" aria-label="Actions so far: ${P.call.log.length}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Actions</button>`;
const clLogHTML=()=>`<div class="sheet" role="dialog" aria-modal="true" aria-label="Actions so far"><div class="sheet-in cl-lg"><div class="section-head"><h2>Actions so far</h2><button class="btn ghost sm" data-tx="cllog">Close</button></div><ol>${P.call.log.slice().reverse().map(e=>`<li><time>${P.call.clk?txFmt(e.t):""}</time><span>${e.l}</span></li>`).join("")}</ol></div></div>`;
const clPr=k=>!!P.sx.pr&&P.sx.pr[k+"2"]===P.sx.cyc; // the crew mate (or the hint) named this order in this cycle
const clHas=k=>!!(P.call&&P.call.log.some(e=>e.k===k));
const clN=k=>P.call?P.call.log.filter(e=>e.k===k).length:0;
// "Updated in v2.6" card: shown once per call, after the decision was made correctly, so it never gives the answer away. The clock is held while it is open (clTick). Texts: CL_UPD in calls.js
// the update pops up as a card after the correct decision and holds the call until Continue (user, 2026-12-30; the small tag of 2026-12-29 was removed); in a repeated run without prompts it is only in the debrief (clUpds repeats all cards)
function clUpd(k){const C=P.call;if(!C||C.upd[k]||!CL_UPD[k]) return;C.upd[k]=1;if(!C.hard)P.upd=k;}
const updCard=(u,own)=>`<dl>${u.was?`<dt>Before</dt><dd class="was">${u.was}</dd>`:""}<dt>Now</dt><dd>${u.now}</dd>${own?`<dt>${clK().pt.name}</dt><dd>${own}</dd>`:""}</dl><div class="src">Source: ${u.src}</div>`;
const clUpds=()=>{const L=Object.keys(P.call.upd).filter(k=>CL_UPD[k]);return L.length?rxHead("Updates used in this call")+`<div class="cl-ups">${L.map(k=>`<div class="cl-up"><span class="upd-tag">${I.book}${CL_UPD[k].tag||"Updated in v2.6"}</span><h4>${CL_UPD[k].t}</h4>${updCard(CL_UPD[k])}</div>`).join("")}</div>`:"";};
// a wrong decision also puts the matching module check question in the review queue (S.conf, js/app.js). Decisions without such a question, or with a final-only one (FQ), are listed in the debrief only
const CL_RQ=[[/^Adrenaline not due/,"Q9","Q29"],[/^Amiodarone/,"Q10"],[/^Vector change/,"Q26"],[/^SpO₂/,"Q12","Q12"],[/^Rhythm check/,"Q25","Q25"]];
function clQueue(t,s){const kid=clKid()?2:1,r=CL_RQ.find(x=>x[0].test(t)),q=r?r[kid]:s.tag==="ccice"?kid===1&&"Q28":s.tag==="ccpads"&&!/^Weight/.test(t)?kid===1?"Q30":"Q11":null;
  if(!q||!QB.some(x=>x.id===q&&!x.hide)) return;S.conf[q]={c:null,ok:false,lesson:P.l.id,label:q+" · "+MODS.cardiac};if(S.fixed)delete S.fixed[q];P.call.rq=1;save();}
// wrong decisions of the call, kept for the debrief ("Decisions to review")
/* A wrong decision in Call 1 (user, 2026-12-30): the first time the crew mate questions it without giving the answer (texts: dbt in calls.js) and the learner decides again while the clock runs, in real time for CL_DQ s and
   without other prompts; the second time on the same decision the full card opens with the reason and the source. Safety mistakes (nobody clear, neuromuscular blocker) show the full card at once.
   clDbt = [decision, key in dbt]; C.asked = decisions questioned, C.card = decisions that needed the card (debrief). */
const CL_DQ=6,clAsking=st=>!!st&&!!st.dbq&&st.dbq===st.mate,clDqOn=st=>clAsking(st)&&P.call.dq>(P.call.rt||0);
function clDbt(t,st){const D=P.txT?P.txT.dataset:{},i=+D.i,c=()=>rxCase(P.steps[P.i]),face=t===PAD_OFF.face.label;
  switch(D.tx){
  case "clck": {const w=clK().chkO[(st.ck||[]).length];return ["ck"+w,w==="loc"?"loc":"air"];}
  case "clarr": return ["first","first"];
  case "ccz": return ["pad"+D.p,face?"face":"pad"];
  case "clvz": return ["vpad"+st.vk,face?"face":"vpad"];
  case "clrh": return ["rh"+(clNs()?st.cyc:c().rh[st.cyc-1]==="ROSC"),"rh"];
  case "clord": {const k=D.k;if(k==="adr") return st.lastAdr!=null?["adr2","adr2"]:["adr","adr"];if(k==="vec") return ["vec","vec"];
    if(/^amio/.test(k)){const d=ccDue(c(),st);return d.includes("amio1")||d.includes("amio2")?["amiod"+!!st.amio1,"amiod"]:st.amio2?["amion","amion"]:["amio"+!!st.amio1,"amio"];}return null;}
  case "clfb": return ["fb"+clCue(st).k,"fb"];
  case "clcs": return ["cause","cause"];
  case "clcr": return ["crew","crew"];
  case "gdx": return ["gx"+st.gx,"gx"];
  case "gdok": return ["gd"+st.gd,"gd"];
  case "cltr": return ["trans","trans"+i];
  case "clev": return st.phase==="evrosc"?["evrosc","evrosc"]:st.evk==="etco2"?i===2?["etco2s","etco2s"]:["etco2","etco2"]:/rocuronium/.test(clEv(st).o[i])?["nmb","nmb"]:st.phase==="event2"?["consc2","consc2"]:["consc","consc"];
  case "ccspo": return ["spo","spo"];
  case "ccbp": return ["bp","bp"+i];
  case "ccco2": return ["co2","co2"];
  case "clwt": return ["wt","wt"];
  case "clbq": return ["bvmq","bvmq"];
  case "clnx": return ["next","next"];
  case "clcharge": return ["joule","joule"];
  case "clsz": return ["sz","sz"];
  case "clvr": return ["vr","vr"];
  case "clgive": return ["dose"+st.dk,st.dk];
  case "cldex": return ["dex","dex"];
  case "clmove": return ["go","go"+i];
  case "ccicey": return ["ice","ice"];
  case "ccicez": return ["icez","icez"];
  case "cctemp": return ["temp","temp"];
  case "clho": return ["hand"+st.ho,"hand"];}
  return null;}
const clSrc=k=>{const c=clK();return c.dbt?(c.dbt[k]||[])[1]:c.rs?c.rs[k]||c.rs[k.replace(/\d$/,"")]:undefined;}; // source of a decision: dbt, or rs in a call where the crew mate does not question it
function clDoubt(st,line){const C=P.call,D=P.txT.dataset,q=`#player [data-tx="${D.tx}"]`+(D.i!==undefined?`[data-i="${D.i}"]`:D.k?`[data-k="${D.k}"]`:"");
  C.consoleOpen=false;
  st.err=true;st.dbq=line;st.hint=false;C.dq=(C.rt||0)+CL_DQ;txSound("err");
  if(st.tag==="ccpads"){st.guide=[["thinking",line]];st.mate=line;st.mood="thinking";txSay(line);}else clSay(line,"thinking");
  drawPlayer(q.slice(8));const b=document.querySelector(q);if(b&&b.matches(".opt,.cl-os button")) b.classList.add("tried"); // the rejected answer stays marked until the next redraw
  const m=document.querySelector("#player .mate-q");if(m){const r=m.getBoundingClientRect(),B=m.closest(".p-body");if(B&&r.top<B.getBoundingClientRect().top) m.scrollIntoView({block:"start"});}}
{const E=txErr;txErr=function(t,w,...a){const C=P&&P.call,s=P&&P.sx,R=C&&s&&w&&(clK().dbt||clK().rs)?clDbt(t,s):null,Q=R&&clK().dbt&&clK().dbt[R[1]];if(C&&s&&w&&P.re){P.re.bad=1;a[1]={...a[1],src:R?clSrc(R[1]):undefined};return E.call(this,t,w,...a);} // a retry in the debrief (retry.js): the reason at once, nothing is recorded
  if(C&&s&&w){const D=P.txT?P.txT.dataset:{},n=t==="Not quite"&&s.evk?s.evk==="etco2"?"EtCO₂ rise":"CPR-induced consciousness":t,o=C.err.find(e=>e.n===n&&e.w===w);if(o)o.x++;else{const key="e:"+(R?R[0]:n);clSnap(key);C.err.push({n,w,x:1,at:C.clk?C.t:null,d:R&&R[0],key,tx:D.tx,k:D.k,t:C.t,cyc:s.cyc||0,sh:s.shocks||0,dk:s.dk,src:R?clSrc(R[1]):undefined});}clQueue(t,s);}
  if(C)C.consoleOpen=false;
  if(Q){if(Q[0]&&!C.easy&&!C.asked[R[0]]){C.asked[R[0]]=1;txLog(false,t);clDoubt(s,Q[0]);return;}
    C.card[R[0]]=1;a[1]={...a[1],src:Q[1]};}
  return E.call(this,t,w,...a);};}
const clErrs=()=>{const L=P.call.err;return L.length?rxHead("Decisions to review")+`<div class="cl-due rev">${L.map(e=>`<div class="no">${I.x}<b>${e.n}${e.x>1?` (${e.x} times)`:""}</b><span>${e.w}${e.d&&!P.call.card[e.d]?" <i>Corrected after the crew mate's question.</i>":""}</span><em>${e.at!=null?txFmt(e.at):""}</em></div>`).join("")}</div>${P.call.rq?`<p class="note">Related questions were added to your review queue.</p>`:""}`:"";};
// options in random order, the same while the question is open; data-i stays the index in the content
const clOpts=(st,act,L,key=act)=>{const O=st.ord||(st.ord={}),o=O[key]||(O[key]=txShuffle(L.map((_,i)=>i)));return `<div class="opts">${o.map((i,n)=>`<button class="opt" data-tx="${act}" data-i="${i}"><span class="k">${String.fromCharCode(65+n)}</span>${L[i]}</button>`).join("")}</div>`;};
const updOpen=()=>!!(P&&P.upd&&(P.updOn||!(P.sx&&P.sx.fb))); // with a feedback card open the update waits: Continue on the card brings it up ("cont" in resus.js; user, 2026-12-30)
function updHTML(){const u=updOpen()&&CL_UPD[P.upd];return u?`<div class="upd-w"><div class="upd" role="dialog" aria-modal="true" aria-labelledby="updt"><span class="upd-tag">${I.book}${u.tag||"Updated in v2.6"}</span><h3 id="updt">${u.t}</h3>${updCard(u,(clK()[P.upd]||{}).own)}<button class="btn wide" data-tx="updok">Understood</button></div></div>`:"";}
function updMount(el){if(!updOpen()) return;for(const q of [".p-body",".p-foot"]){const e=el.querySelector(q);if(e)e.inert=true;}const b=el.querySelector("[data-tx=updok]");if(b)setTimeout(()=>b.isConnected&&b.focus({preventScroll:true}),30);}
function updClose(){const st=P.sx;P.upd=null;P.updOn=false;txSound("click");if(st.fb&&st.fb.ok){const f=st.fb;st.fb=null;txGo(f.next);return;}drawPlayer();} // opened from a feedback card: go on to the card's next step
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&updOpen()&&!document.getElementById("player").hidden){e.preventDefault();e.stopImmediatePropagation();updClose();}},true);
// pauses in compressions
const clStop=()=>{P.call.off=P.call.t;P.call.br=P.call.cn=0;};
const clGo=why=>{const C=P.call;if(C.off==null)return 0;const s=C.t-C.off;C.pauses.push({t:C.off,s,why,cyc:P.sx.cyc});C.off=null;return s;};
// who speaks: the one compressing for lines about the compressions (w = 1), otherwise the partner, who keeps the time. His or her face is in the bubble and a mark appears beside the head in the scene (povSpeak)
const clPart=()=>P.call.who==="m"&&clManual()&&P.call.rosc==null?"f":"m",clSpk=st=>st.mate&&st.spkT===st.mate?st.spk:clPart(),clFace=st=>clSpk(st)==="f"?"rx/pov/face-f.webp":txBust(st.mood);
function clSay(text,mood,w){const st=P.sx;st.mate=text;st.mood=mood||"neutral";st.spkT=text;st.spk=w&&clManual()?P.call.who:clPart();txSay(text,st.spk==="f");const e=document.getElementById("clmate");if(e){e.classList.toggle("mate-q",clAsking(st));e.querySelector("p").innerHTML=text;e.querySelector("img").src=clFace(st);}setTimeout(()=>{if(P&&P.sx===st&&st.mate===text)povSpeak(st)},90);}

/* ---------- orders ----------
   Two steps: first who or what (CL_TG: a crew member, an item in the scene or a button in the panel; st.tg), then the order. The row of targets also shows the state of each one.
   In the scene the targets are the rings drawn by povOrders (pov.js, not on phones); the crew mate's picture opens "Plan". */
const CL_TG=[
 {k:"time",t:"Timer",s:()=>P.sx.tm?"Running":"Start 2 minutes"}, // the partner at the head keeps the time (user, 2026-12-28); one order, so one tap starts it
 {k:"air",t:"Airway",s:()=>clHas("gt")?"SGA, gastric tube":clHas("sga")?"SGA in":"No device yet"},
 {k:"comp",t:"Compressions",s:()=>!clManual()?"LUCAS":P.call.sw?"Switch planned":"Manual"},
 {k:"iv",t:"IV and drugs",s:()=>clHas("iv")?"Access in":"No access yet"},
 {k:"pads",t:"Pads",s:()=>clHas("vec")?"Anterior-posterior":"Anterior-lateral"},
 {k:"lucas",t:"LUCAS",s:()=>clHas("lucas")?"On":clHas("prep")?"Ready":"In the bag"},
 {k:"plan",t:"Plan",s:()=>P.call.amb!=null?"On the way":clHas("trans")?"Transport planned":clHas("cause")?"Cause reviewed":"On scene"}];
// orders that can still be given now, and the target opened (null once it has no orders left)
const clGtOk=()=>clHas("sga")&&clIns()==null&&(clKid()||clHas("ccp"));
const clOps=st=>CL_ORD.filter(o=>clK().ord.includes(o.k)&&!(o.k==="switch"&&(P.call.sw||!clManual()))&&!(o.once&&clHas(o.k))&&!(o.k==="tm"&&st.tm)&&!(o.k==="fb"&&(clFbDone(st)||!clManual()))&&!(o.k==="prep"&&!clManual())&&!(o.k==="gt"&&!clGtOk()));
const clTgOf=k=>(CL_ORD.find(o=>o.k===(k==="amio"?"amio300":k))||{}).g;
const clTg=st=>st.tg!=="time"&&clOps(st).some(o=>o.g===st.tg)?st.tg:null;
const CL_ICON={time:'M12 8v5l3 2M9 2h6M12 2v3M19 5l2 2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',air:'M8 3v8c-4-2-5 2-5 5s3 5 6 4V9m7-6v8c4-2 5 2 5 5s-3 5-6 4V9M8 6h8',comp:'M3 12h4l3-7 4 14 3-7h4',iv:'m15 3 6 6M17 5l-4 4M15 11l-7 7-4-4 7-7zM6 16l-4 6M4 20l-2-2',pads:'M4 4h6v7H4zM14 13h6v7h-6zM7 11v5h7',lucas:'M5 21V6h14v15M4 21h4m8 0h4M10 6v8h4V6M9 17h6',plan:'M7 4h13v17H4V4h3m2-2h6v4H9zM8 11h8M8 15h6'};
const clIcon=k=>`<svg class="cl-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CL_ICON[k]}"/></svg>`;
function clOrdHTML(st){const op=clOps(st),tg=clTg(st),T=CL_TG.filter(t=>CL_ORD.some(o=>o.g===t.k&&clK().ord.includes(o.k))),mobileCall=P.l.id==="cl-1",title=tg&&T.find(t=>t.k===tg).t;
  return `<div class="cl-ord"><div class="cl-tgs" role="group" aria-label="Who or what is the instruction for?">${T.map(t=>{const n=op.some(o=>o.g===t.k);const tm=t.k==="time";return `<button class="cl-tg${tm?" tm":""}${n?"":" ok"}${tm&&n&&st.hint?" hint":""}" data-tx="cltg" data-v="${t.k}" ${tm?"":`aria-expanded="${tg===t.k}"`} ${n?"":"disabled"}>${mobileCall?clIcon(t.k):""}<b>${n?"":I.check}${t.t}</b><small>${t.s()}</small></button>`;}).join("")}</div>${tg?`${mobileCall?`<div class="cl-order-head"><b>${title}</b><button data-tx="cltg" data-v="${tg}" aria-label="Close ${title.toLowerCase()} instructions">${I.x}</button></div>`:""}<div class="cl-os" role="group" aria-label="Instructions: ${title}">${op.filter(o=>o.g===tg).map(o=>`<button data-tx="clord" data-k="${o.k}">${clDose[o.k]&&clKid()?clDose[o.k].n:o.t}</button>`).join("")}</div>`:st.tgn||P.call.hard||PHONE()&&st.tm?"":`<p class="note cl-tn">${st.cyc===1&&!st.tm?"Ask for the 2-minute timer at the start of every cycle.":PHONE()?"Choose who or what the instruction is for, then give it.":"Tap a crew member or an item in the scene, or use the buttons, then give the instruction."}</p>`}</div>`;}
const CL_ORD=[
 {g:"time",k:"tm",t:"Start 2-minute timer"},
 {g:"comp",k:"fb",t:"Compression feedback"},
 {g:"comp",k:"switch",t:"Switch at the next rhythm check"},
 {g:"plan",k:"cause",t:"Reversible causes",once:1},
 {g:"plan",k:"trans",t:"Plan transport",once:1},
 {g:"air",k:"sga",t:"Insert SGA",once:1,say:"SGA is ready."},
 {g:"air",k:"gt",t:"Gastric tube via the SGA",once:1,say:"The gastric tube is in, through the SGA."}, // offered once the CCP is there and the SGA is in (user, 2027-01-01); APs and CCPs should consider it, so it is counted in the debrief but never as late
 {g:"iv",k:"iv",t:"IV/IO access",once:1,say:"Getting access now."},
 {g:"iv",k:"adr",t:"Adrenaline 1 mg",say:"Adrenaline 1 mg given"},
 {g:"iv",k:"amio300",t:"Amiodarone 300 mg",say:"Amiodarone 300 mg given"},
 {g:"iv",k:"amio150",t:"Amiodarone 150 mg",say:"Amiodarone 150 mg given"},
 {g:"iv",k:"amio",t:"Amiodarone"}, // child: the dose is entered (phase "dose")
 {g:"pads",k:"vec",t:"Vector change",once:1},
 {g:"lucas",k:"prep",t:"Prepare LUCAS",once:1,say:"LUCAS is out of the bag and ready beside him."},
 {g:"lucas",k:"lucas",t:"Apply LUCAS",once:1,say:"LUCAS is on, continuous mode. One breath every 6 seconds."}];
// compression faults, one per manual cycle: what the learner sees, the instruction that fixes it
const CL_FBO=["Slow down: 100–120 per minute","Push deeper on every compression","Let the chest come fully back up"];
const CL_CUE=[{k:"fast",a:0,rate:136,see:"The LP15 shows a compression rate of 136/min."},{k:"shallow",a:1,rate:112,see:"The rate is 112/min. The chest hardly moves down."},{k:"lean",a:2,rate:108,see:"The rate is 108/min. The hands stay pressed on the chest between compressions."}];
const CL_ASK=["dose","size","vrate","crew"]; // questions during CPR: three of Call 2, crew = Call 1, when the extra help arrives
const clManual=()=>!clHas("lucas"),clCue=st=>CL_CUE[P.call.cues[(st.cyc-1)%3]],clFbDone=st=>st.fbd===st.cyc;
const clCueOn=st=>st.tag==="cllive"&&st.cyc&&["cpr","coach","cause","trans",...CL_ASK].includes(st.phase)&&clManual()&&(!P.call.easy||st.phase==="coach")&&!clFbDone(st)&&st.tm?clCue(st).k:""; // fault visible on the chest
const clRateNow=st=>clCueOn(st)?clCue(st).rate:110,clPer=st=>60/clRateNow(st); // rate shown on the LP15; clPer = s per compression, the same for the hands (povPress) and the sound (clTick)
function clMove(st,by){const C=P.call;clCcp();if(by) for(const [k,l] of [["lucas","LUCAS applied by the crew"],["trans","Transport decided by the crew"]]) if(!clHas(k)) clAdd(k,l,{auto:1});
  C.amb=C.t;clAdd("amb","In the ambulance, transport started");st.move=true;}
// the compressor changes at every rhythm check from the 2nd until the LUCAS is on (user, 2026-12-28); never at the 1st: the same one goes on after shock 1. The first change is the crew's own; later ones are the learner's order, and the crew changes anyway if it was forgotten (crewsw, a missed order in the debrief)
// the switch is ordered during CPR (C.sw) and carried out at the next rhythm check, while hands are off the chest (clSwitch)
const clSwDue=st=>clManual()&&!P.call.sw&&(st.cyc<4||clKid())&&st.cyc>1;
const clSwitch=(C,st)=>{st.swd=null;if(st.cyc<2||!clManual())return;C.who=C.who==="f"?"m":"f";st.swd="y";if(C.sw)clAdd("switch","Compressors switched",{pr:C.sw.pr});else clAdd("crewsw","Compressors switched by the crew",{auto:1,first:st.cyc===2});C.sw=null;};
// what is still open in this cycle, in order: [key, open question at 45 s, direct prompt at 90 s]
function clOpen(st,c){
  const L=[],d=ccDue(c,st),ns=clNs();
  if(!st.tm) L.push(["tm","Compressions are running. Who is timing?","Shall I start the 2-minute timer?"]);
  if(ns){if(!clHas("iv")) L.push(["iv","This rhythm is non-shockable. What does he need now?","We still have no IV or IO access."]);
   if(d.includes("adr")) L.push(["adr",st.lastAdr!=null?"Which drug is due now?":"Access is in. Which drug is due?","Is adrenaline due now?"]);}
  if(!clHas("sga")&&(!ns||st.cyc>=2)) L.push(["sga","No airway device is in yet. What do you want?","Shall I put the SGA in now?"]);
  if(!ns&&st.cyc>=2&&!clHas("iv")) L.push(["iv","What do we need before any drugs are due?","We still have no IV or IO access."]);
  if(st.cyc>=2&&!clHas("cause")) L.push(["cause",...clK().cause.ask]);
  if(!ns&&d.includes("adr")) L.push(["adr",`That was shock ${st.shocks}. Which drugs do you want?`,"Is adrenaline due now?"]);
  if(d.includes("amio1")||d.includes("amio2")) L.push(["amio",`That was shock ${st.shocks}. Which drugs do you want?`,"What about amiodarone?"]);
  if(st.shocks>=3&&!clHas("vec")) L.push(["vec","Three shocks and he's still in VF. What about the pads?","Shall we change the pad position before the next check?"]);
  if(st.cyc>=3&&!clHas("prep")&&!clHas("lucas")) L.push(["prep","Manual compressions have been going for a while. What do we get ready?","Shall I prepare the LUCAS?"]);
  if(st.cyc>=4&&!clHas("lucas")) L.push(["lucas","That's 6 minutes of manual compressions. What next?","Shall I put the LUCAS on?"]);
  if(st.shocks>=3&&!clHas("trans")) L.push(["trans","Three shocks and still VF. Do we stay here?","Shall we plan the transport now?"]);
  if(st.cyc>=2&&clGtOk()&&!clHas("gt")) L.push(["gt","The SGA is in. How do we reduce the risk of aspiration?","Shall I pass a gastric tube through the SGA?"]);
  if(clManual()&&!clFbDone(st)) L.push(["fb","Watch the chest. How are the compressions?","Any feedback on rate, depth or recoil?"]);
  if(clSwDue(st)) L.push(["switch","","I'm getting tired. Who takes over at the rhythm check?"]); // last, and only near the end of the 2 minutes; from cycle 4 the LUCAS takes over
  return L.filter(([k])=>k==="amio"||clK().ord.includes(k));
}
// event due now: need = order that must be done first, after = s since that order, late = still comes in a later cycle if the order was late. st.evd = events shown (by key; a cycle number = no event in that cycle, set by a retry)
const clEvIn=(e,st)=>!st.evd[st.cyc]&&!st.evd[e.k]&&(e.late?st.cyc>=e.cyc:st.cyc===e.cyc),clEvAt=st=>{const e=clK().ev.find(e=>clEvIn(e,st)&&(!e.need||clHas(e.need)&&(!e.after||P.call.t-P.call.log.find(x=>x.k===e.need).t>=e.after)));return e?[e.k,e.at]:null;};
// CPR-induced consciousness comes once the CCP is there and the LUCAS is on (user, 2026-12-31): until it is over he is not moved
const clConsc=st=>clHas("lucas")&&clK().ev.some(e=>e.k==="consc"&&clEvIn(e,st)),clStay=st=>{const k=P.call.log.find(x=>x.k==="ket");return clConsc(st)||!!k&&P.call.t-k.t<20;};
function clEvStart(st,k){st.evd[k]=1;st.evk=k;st.settled=false;st.phase=k==="consc"?"evsee":"event";st.tg=null;st.hint=false;txSound("alert");clSay(k==="consc"?"He's opening his eyes and moving his arms!":"Look at the capnography.","urgent");drawPlayer();}
// the extra help with the CCP arrives when the timer of the 4th cycle starts, just before the LUCAS goes on (user, 2026-12-31); in Guided in cycle 3, just before the back plate (GD_X.help)
const clCcp=()=>{if(clKid()||clHas("ccp"))return false;clAdd("ccp","CCP and another AP on scene");return true;};
/* CPR-induced consciousness, step by step (user, 2026-12-30: it moved too fast). The learner sees each result of a decision before the next question, and the clock is held while a question is open:
   evsee (he opens his eyes, CL_EVS s) → event (question) → evchk (compressions off, he goes still, pulse check) → evrosc (question) → evres (compressions back on) → event2 (awake again, question) → he settles */
const CL_EVS={evsee:3,evchk:3.6,evres:3.4},CL_EVW=["evsee","evchk","evres"],clEvHold=st=>st.evk==="consc"&&["event","evrosc","event2"].includes(st.phase);
const CL_EVR={st:"<b>Compressions stopped</b> · no pulse",q:"Compressions are off. His eyes are closed, he is still, and there is no pulse. What do you do?",
 o:["Wait and recheck the pulse in 1 minute","No ROSC: resume compressions","ROSC: start post-ROSC care"],a:1,
 ok:"He lost consciousness as soon as compressions stopped, and there is no pulse. This is CPR-induced consciousness, not ROSC. Compressions resume.",
 no:["There is no pulse now. Waiting leaves him without compressions.",null,"ROSC needs a pulse. He has none, and he lost consciousness when compressions stopped."],h:"Did he stay awake without compressions, and is there a pulse?",src:"CPG 2.8 p.59"};
const clEv=st=>st.phase==="evrosc"?CL_EVR:ccEv(st);
function clEvGo(st){const C=P.call,p=st.phase;st.evw=null;st.hint=false; // the watching time is over
  if(p==="evsee") st.phase="event";
  else if(p==="evchk"){st.phase="evrosc";clSay("No pulse. He went still as soon as compressions stopped.","warning");}
  else if(p==="evres"){st.phase="event2";txSound("alert");clSay("He's waking up again, now that compressions are back on.","urgent");}
  clTop();}
function clRate(st,c){
  if(st&&st.tag==="cllive"&&clEvHold(st)) return 0;
  if(P.call.realTime) return 1;
  if(!st||st.tag!=="cllive"||st.phase!=="cpr") return 1;
  if(!st.tm||clIns()!=null||clDqOn(st)) return 1;
  const n=clOpen(st,c).length;return P.call.t-st.cs>=CL_CYC?1:n>4?2:n>2?3:n||st.cyc>=4&&!P.call.amb&&clHas("lucas")&&clHas("trans")?4:P.call.amb&&P.call.t-P.call.amb<12?3:14;
}
function clOrder(k,st,c){
  const o=CL_ORD.find(x=>x.k===k),C=P.call,d=ccDue(c,st),bad=(t,w)=>txErr(t,w,undefined,{always:true}),noIv=()=>{txSound("click");clSay("We don't have IV or IO access yet.","warning");st.miss=(st.miss||0)+1;drawPlayer(`[data-k="${k}"]`);};
  if(o.once&&clHas(k)) return;const say=o.say;
  if(k==="tm"){if(st.tm) return;const s=C.t-st.cs;st.tm=true;st.cs=C.t;C.clk=true;clAdd("tm","2-minute timer started",{pr:clPr("tm"),s});st.hint=false;txLog(true,"Timer started");txSound("ok");const help=st.cyc>=4&&clCcp();if(help&&clHas("sga")&&clIns()==null&&clManual()&&!C.easy){st.phase="crew";st.tg=null;clSay("The extra help is here, and the CCP is with them.","happy");clTop();return;}clSay(help?"Timer running. The extra help is here, and the CCP is with them.":"Timer running. I'll call 2 minutes.","happy");drawPlayer(clTg(st)?".cl-os button":".cl-tg:not([disabled])");return;}
  if(k==="switch"){if(C.sw||!clManual()) return;C.sw={pr:clPr("switch")};st.lo=C.t;st.hint=false;txLog(true,"Switch planned");txSound("ok");clSay("Ready to take over at the rhythm check.","happy");drawPlayer(clTg(st)?".cl-os button":".cl-tg:not([disabled])");return;}
  if(k==="fb"||k==="cause"){if(k==="fb"&&!st.tm){txSound("click");clSay("I've only just started compressions. Is the timer running?","thinking");return;}st.phase=k==="fb"?"coach":"cause";if(st.ord)delete st.ord.clfb;st.hint=false;txSound("click");clSay(k==="fb"?"What should I change?":clK().cause.go,k==="fb"?"thinking":"pointing",k==="fb");clTop();return;}
  if(k==="adr"){
    if(!d.includes("adr")) return bad("Adrenaline not due",st.lastAdr!=null?"Adrenaline repeats every 4 minutes, which is every second cycle.":clKid()?"Shockable rhythm: in a child, the first adrenaline is given after 4 minutes of CPR.":"Shockable rhythm: the first adrenaline is given after the 3rd shock.");
    if(!clHas("iv")) return noIv();if(clKid()) return clAsk(st,"dose","adr");
    st.given.push("adr");st.lastAdr=st.cyc;}
  if(k==="amio"){if(!d.includes("amio1")&&!d.includes("amio2")) return bad("Amiodarone not due",clNs()?"Amiodarone is for shockable rhythms, after the 3rd and the 5th shock. This rhythm is non-shockable.":!st.amio1?"The first amiodarone is given after the 3rd shock.":"The second amiodarone dose is given after the 5th shock.");if(!clHas("iv")) return noIv();return clAsk(st,"dose","amio");}
  if(k==="amio300"||k==="amio150"){
    const first=!st.amio1,want=first?"amio300":"amio150";
    if(!d.includes("amio1")&&!d.includes("amio2")) return bad("Amiodarone not due",first?"The first amiodarone is given after the 3rd shock.":st.amio2?"Both amiodarone doses have been given.":"The second amiodarone dose is given after the 5th shock.");
    if(k!==want) return bad(o.t,first?"The first dose, after the 3rd shock, is 300 mg.":"The second dose, after the 5th shock, is 150 mg.");
    if(!clHas("iv")) return noIv();
    if(first){st.amio1=true;st.given.push("amio1");}else{st.amio2=true;st.given.push("amio2");}}
  if(k==="vec"){
    if(st.shocks<3) return bad("Vector change not indicated yet","The pads move to the anterior-posterior position after 3 consecutive shocks with the rhythm still shockable.");
    txSound("click");st.vk=0;st.vplaced={};st.phase="vecpads";clSay("Compressions continue. Show me where the pads go.","pointing");drawPlayer();return;}
  if(k==="lucas"&&st.cyc<4||k==="trans"&&st.shocks<3){txSound("click");clSay(k==="lucas"?(clHas("prep")?"The LUCAS is ready. It goes on after 6 minutes of manual compressions.":"It goes on after 6 minutes of manual compressions. It's still in the bag."):"If he's still in VF after the third shock, we plan the transport.");drawPlayer(`[data-k="${k}"]`);return;}
  if(k==="trans"){st.phase="trans";st.hint=false;txSound("click");clSay("What do I tell NCC and the driver?","pointing");clTop();return;}
  if(k==="lucas"){C.sw=null;clCcp();}
  if(k==="sga"&&clKid()&&!st.sz) return clAsk(st,"size");
  if(k==="sga"&&clHas("ccp")) C.full=1;
  if(k==="sga") C.ins=clManual()&&C.who==="m"&&!clKid()?null:0; // Call 2: the man compresses from the right, so the woman at the head can be shown inserting it
  if(k==="iv") C.ivr=C.who==="m"&&clManual()&&!clKid(); // access in the arm beside the crew member who prepares it (Call 2: always the free side, both compress from the right)
  if(k==="adr"&&!clKid()) clUpd("adr");if(k==="amio150") clUpd("amio");if(k==="gt") clUpd("gt");
  clAdd(k,o.t+(k==="sga"&&st.sz?", "+st.sz.toLowerCase():""),{pr:clPr(/^amio/.test(k)?"amio":k)});st.lo=C.t;st.hint=false;txLog(true,o.t);txSound("ok");
  if(/^(adr|amio)/.test(k))C.tk.z=`${say}, ${txFmt(C.t)}.`;
  clSay(k==="sga"&&C.ins==null&&clManual()&&!clKid()?CL_302(st):C.tk&&C.tk.k===k&&C.tk.a&&C.tk.ok==null?C.tk.a:say,"happy");
  drawPlayer(clOps(st).some(x=>x.k===k)?`[data-k="${k}"]`:clTg(st)?".cl-os button":".cl-tg:not([disabled])");
}

// child: a question opened by an order (dose in mg, SGA size) or by the crew mate (ventilation rate); clGive = the dose is right
function clAsk(st,ph,k){st.phase=ph;st.dk=k;st.hint=false;txSound("click");clSay(ph==="dose"?`${clDose[k].n}: how much for ${clK().w} kilos?`:ph==="size"?"Which size do I take?":"It's in and the chest rises well. How do we continue?","thinking");clTop();const e=document.getElementById("cldose");if(e)e.focus({preventScroll:true});}
function clGive(st,c){const C=P.call,k=st.dk,D=clDose[k],w=clMg(k),e=document.getElementById("cldose"),v=parseFloat(String(e&&e.value||"").replace(",",".")),tol=k==="adr"?.0051:.51;
  if(!(Math.abs(v-w)<=tol)) return txErr(`${D.n} ${isNaN(v)?"blank":v+" mg"}`,`${D.k} mg/kg × ${clK().w} kg = ${w} mg${k==="adr"?` (${+(w*10).toFixed(2)} ml of 1:10,000)`:""}.`,k==="adr"&&v>=w*5?"A tenfold error with adrenaline in a child can cause dangerous arrhythmias.":undefined,{always:true});
  if(k==="adr"){st.given.push("adr");st.lastAdr=st.cyc;}else if(!st.amio1){st.amio1=true;st.given.push("amio1");}else{st.amio2=true;st.given.push("amio2");}
  clAdd(k,`${D.n} ${w} mg`,{pr:clPr(k)});st.phase="cpr";st.lo=C.t;st.hint=false;txLog(true,D.n);txSound("ok");const z=`${D.n} ${w} mg given, ${txFmt(C.t)}.`;if(C.tk&&C.tk.a&&C.tk.ok==null){C.tk.z=z;clSay(C.tk.a,"happy");}else clSay(z,"happy");clTop();}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&/^cl(dose|dex)$/.test(e.target.id)){e.preventDefault();e.stopPropagation();const b=document.querySelector(e.target.id==="cldex"?"button[data-tx=cldex]":"[data-tx=clgive]");if(b)b.click();}},true);

// non-shockable rhythm: no shock, compressions restart at once and the next 2 minutes begin
function clBack(st,r){const C=P.call;const s=clGo("rhythm check");clAdd("rhy",r==="PEA"?"PEA: organised rhythm, no pulse":"Asystole",{r});Object.assign(st,{ns:true,phase:"cpr",tg:null,cs:C.t,tm:false,given:[],two:false,hint:false});txLog(true,r==="PEA"?"PEA recognised":"Asystole recognised");txSound("ok");
  clSay(`${r==="PEA"?"No pulse: this is PEA.":"Asystole."} No shock. ${st.swd==="y"?"We switched, a fresh compressor is on the chest.":"Back on the chest."}${s>CL_PAUSE?` That pause was ${Math.round(s)} seconds.`:""}`,s>CL_PAUSE?"warning":"pointing");clSnap("c"+st.cyc);clTop();}
// shock sequence: the same for every shock (user, 2026-12-29): CHARGE on the LP15, "Stand clear", shock button on the LP15 (lp15.js). Never shorten it again in later cycles
function clResume(st){const C=P.call,s=clGo("shock");
  Object.assign(st,{phase:"cpr",tg:null,cs:C.t,tm:false,given:[],two:false,hint:false});txSound("click");
  clSay(s>CL_PAUSE?`Back on the chest. That pause was ${Math.round(s)} seconds.`:clManual()?"Back on the chest. Pause under 5 seconds.":"LUCAS is running again. Pause under 5 seconds.",s>CL_PAUSE?"warning":"happy",1);
  if(st.cyc>=5&&!C.amb&&clK().ord.includes("lucas")){const own=clHas("lucas")&&clHas("trans");clMove(st,1);clSay(own?"He's in the ambulance and we're moving. The LUCAS kept running.":"We couldn't wait any longer. The LUCAS is on, and we're on the way to hospital.","warning");}clSnap("c"+st.cyc);clTop();}

/* ---------- clock: one ticker per call ---------- */
const CL_MARK={"ccrosc:bp":["o2","SpO₂ titrated to 94–98%"],"ccrosc:co2":["fluid","250 ml fluid bolus"],"ccice:temp":["ice","Ice packs to the axillae and groin"]};
// CPG 2.1 p.37 (user, 2026-12-28): with enough crew, continuous compressions and one ventilation every 6 s; with two rescuers 30:2, so the second one is free for interventions
// 30:2 with the SGA until the extra help is there (C.full = continuous compressions, the AP who is not on the chest ventilates every 6 s; ordered in the question "crew") or the LUCAS is on: after 30 compressions the compressor stops for 2 ventilations (class br on the scene, in real time)
// child: 15:2 from the start, with bag and mask, until the ventilation rate is ordered with the SGA in (C.vr)
const CL_BR=3.6,cl302=()=>clKid()?!P.call.vr&&clIns()==null:!P.call.full&&clHas("sga")&&clManual()&&clIns()==null,clCn=()=>clKid()?15:30,clBr=()=>clKid()?2.6:CL_BR;
// the monitor beside the scene; redrawn on its own when the capnography is connected (clInsert)
function clMonHTML(st,c){const C=P.call,ph=st.phase,ev=clEv(st),off=C.off!=null,chk=ph==="check";
  const status=ph==="clear"?"<b>Charged</b> · compressions continue":ph==="shock"?`<b>${st.done?"Shock delivered":"Everyone clear"}</b> · compressions stopped`:ph==="charge"?"<b>CPR in progress</b> · charging":ev?ev.st:ph==="gdq"&&off?"<b>Compressions stopped</b> · waiting for your instructions":ph==="lift"?"<b>Compressions paused</b> · back plate and pad going in":ph==="evchk"?"<b>Compressions stopped</b> · checking for a pulse":"<b>CPR in progress</b>"+(cl302()?` · ${clCn()}:2 · <span id="cl302">${C.br>0?"2 ventilations":clCn()+" compressions"}</span> · ${clRateNow(st)}/min`:clHas("lucas")?" · LUCAS"+(C.amb?" · on the way to hospital":""):` · compression rate ${clRateNow(st)}/min`);
  return `<div class="cl-mon${st.flash?" flash":""}${ph==="cpr"&&!C.paused?" cpr":ph==="vecpads"?" pads":""}">`+(chk?ryLp(clJ(c,st)):rxMonitor({rhythm:ph==="shock"&&!st.done||["evchk","evrosc","lift"].includes(ph)?"VF":off?"asys":"cpr",rate:92,hr:null,co2:clCo2(C,st),energy:["charge","clear","shock"].includes(ph)?st.energy:null,clock:C.clk?txFmt(C.t):null,j:clJ(c,st),aria:off?"Compressions stopped":"CPR in progress",status}))+`</div>`;}
// SGA insertion shown step by step (seconds, real time), compressions go on: hold, insert, check; only when the man is at the head
const CL_INS=[2.6,5.2,8.4],clIns=()=>{const t=P.call.ins;if(t==null)return null;const i=CL_INS.findIndex(x=>t<x);return i<0?null:i;};
function clInsert(C,st,dt,el){if(C.ins==null)return;const a=clIns();C.ins+=dt;if(C.off!=null)C.ins=99;const b=clIns();if(a===b)return;
  if(b==null)C.ins=null;const s=el.querySelector(".pv-bg");if(s&&st.tag==="cllive"){s.outerHTML=povScene(st);const m=el.querySelector(".cl-mon");if(m&&!["check","vecpads"].includes(st.phase))m.outerHTML=clMonHTML(st,rxCase(P.steps[P.i]));}
  if(C.off!=null||st.phase!=="cpr")return;if(b===1)clSay("Inserting it now. Compressions continue.","neutral");else if(b===2)clSay("It's in. Two breaths: checking chest rise and the EtCO₂ waveform.","thinking");else if(b==null&&clManual()&&!clKid())clSay(CL_302(st),"pointing");}
const CL_302=st=>P.call.full?"Good chest rise and an EtCO₂ waveform. We have enough crew: compressions stay continuous, with one breath every 6 seconds.":"Good chest rise and an EtCO₂ waveform. There are only two of us, so switch to 30:2: the one on the chest also ventilates."+(st.cyc===1&&!P.call.easy?" We switch at the next check.":"");
// ventilations: each one squeezes the bag and leaves a wave on the capnography (C.vt), .9 s later. During the check of the SGA two breaths, with 30:2 two after 30 compressions, otherwise (LUCAS on, after ROSC) one every 6 s
function clVent(C,st,dt,el){
  const w=C.vw||(C.vw=[]),val=()=>C.rosc!=null?C.mon&&C.mon.co2||42:clCo2(C,st)||23,q=s=>w.push(C.rt+s);
  if(clHas("sga")&&(C.rosc!=null||C.off==null)){
    if(clIns()===2){if(C.vi!==1){C.vi=1;q(.9);q(2.5);}}
    else if(clIns()!=null);
    else if(cl302()){if(C.br>0&&!C.vb){q(.9);q(2.7);}C.vb=C.br>0;}
    else if(C.rt>=(C.vn||0)){C.vn=C.rt+(clKid()?3:6);q(.9);const a=el.querySelector(".pv-act");if(a){a.classList.remove("sq");void a.getBoundingClientRect();a.classList.add("sq");}}
  }else C.vw.length=0;
  while(w.length&&w[0]<=C.rt){const t=w.shift();if(!C.vt[0]||t-C.vt[0][0]>=1.5)C.vt.unshift([t,val()]);} // two waves never overlap
  if(C.vt.length>4) C.vt.length=4;
}
// draws the capnography between the ticks of the clock, so that it runs smoothly
function clCap(C){const f=()=>{if(!P||P.call!==C)return;const e=document.getElementById("lmcap");if(e)e.setAttribute("d",lpCapD(C.rt+Math.min(.1,(performance.now()-C.rl)/1000)));requestAnimationFrame(f);};requestAnimationFrame(f);}
function clBreath(C,st,dt,el){
  const on=v=>{const s=el.querySelector(".pv-act");if(s)s.classList.toggle(clKid()?"br2":"br",v);const h=document.getElementById("cl302");if(h)h.textContent=v?"2 ventilations":clCn()+" compressions";};
  if(st.tag==="cllive"&&st.phase==="coach"&&C.br<=0){C.cn=0;return false;} // no ventilations while the compressions are being judged
  if(st.tag!=="cllive"||!cl302()){if(C.br>0)on(false);C.br=0;C.cn=0;return false;}
  if(C.br>0){C.br-=dt;if(C.br<=0){C.br=0;C.cn=0;on(false);}return true;}
  if(C.cn>=clCn()){C.br=clBr();on(true);if(txSoundOn()&&txAC)try{txNoise(1,900,.05);setTimeout(()=>{if(P&&P.call===C&&C.br>0)txNoise(1,900,.05)},clBr()*500)}catch(e){}return true;}
  return false;
}
function clTick(C){
  let last=performance.now();C.rt=0;C.rl=last;C.vt=[];clCap(C);
  const id=setInterval(()=>{
    const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;
    if(!P||P.call!==C){clearInterval(id);txRumble(false);return;}
    const st=P.sx,el=document.getElementById("player");
    txRumble(!!C.amb&&!C.paused&&!document.hidden&&!!el&&!el.hidden&&P.status!=="complete"&&!!st&&["cllive","ccrosc","ccice"].includes(st.tag));
    if(C.paused||document.hidden||!el||el.hidden||P.status==="complete"||!st||st.fb||P.upd||C.lst||P.re&&P.re.intro) return;
    if(!C.on){if(st.phase==="assess"&&!C.easy){const a=C.as;C.as+=dt;const b=document.getElementById("clas");if(b){b.textContent=Math.floor(C.as)+" s";clRing(C.as/CL_ASS);b.closest(".pv-ring").classList.toggle("over",C.as>CL_ASS);}if(a<=CL_ASS&&C.as>CL_ASS) clSay("That's 10 seconds. We need a decision.","urgent");}return;}
    const key=st.tag+":"+st.phase;
    if(CL_MARK[key]&&!C.seen[key]){C.seen[key]=1;clAdd(CL_MARK[key][0],key==="ccrosc:co2"&&clKid()?clK().w*10+" ml fluid bolus (10 ml/kg)":CL_MARK[key][1],{ok:true});if(key==="ccice:temp"){C.t+=900;C.upd.ice=1;} // the cooling card would answer the questions on positions, temperature and handover: debrief only
   }
    const c=rxCase(P.steps[P.i]),pace=clRate(st,c);C.t+=dt*pace;
    if(st.tag==="cllive"&&CL_EVW.includes(st.phase)){if(st.evw==null)st.evw=C.rt+CL_EVS[st.phase];else if(C.rt>=st.evw){clEvGo(st);return;}}
    C.rt+=dt;C.rl=now;clInsert(C,st,dt,el);clTkTick(C,st);
    if(C.bz!=null&&C.rt>=C.bz){C.bz=null;const s=el.querySelector(".pv-bg:not(.look)");if(s&&st.tag==="cllive"&&st.phase==="cpr")s.outerHTML=povScene(st);} // task finished: he waits again
    if(C.off==null&&C.rosc==null&&!clBreath(C,st,dt,el)){const per=clPer(st),n=Math.floor((C.rt+.1)/per-.3);if(C.beat!==n){C.beat=n;C.cn=(C.cn||0)+1;if(txSoundOn()&&txAC)try{txTone(150,.06,"sine",.09,Math.max(0,(n+.3)*per-C.rt))}catch(e){}const b=el.querySelector(".cl-beat");if(b){b.classList.remove("go");void b.offsetWidth;b.classList.add("go");}}}
    clVent(C,st,dt,el);
    const set=(q,v)=>{const e=document.getElementById(q);if(e&&e.textContent!==v)e.textContent=v;};
    set("cltop",txFmt(C.t));set("mv-clk",txFmt(C.t));
    if(st.tag==="cllive") clLive(st,c,C,set);
  },100);
}
function clCo2(C,st){ // capnography only once an advanced airway is in; falls while compressions are stopped
  if(!clHas("sga")||clIns()!=null&&clIns()<2) return null;
  if(C.rosc!=null||clHas("co2")||st.evk==="etco2"&&st.phase==="event") return 44;
  const s=C.off!=null?C.t-C.off:0;return Math.max(8,Math.round(23+Math.sin(C.t/9)-(s>2?(s-2)*1.6:0)));
}
const clRing=v=>{const r=document.getElementById("clring");if(r)r.style.strokeDashoffset=100-100*Math.min(1,v);};
function clLive(st,c,C,set){
  const co=clCo2(C,st);if(co!=null){set("mv-co2",String(co));set("mv-co2s",String(co));}
  const off=document.getElementById("cloff");
  if(off){const s=C.off!=null?C.t-C.off:0;off.textContent=s.toFixed(1)+" s";off.closest(".pv-ring").classList.toggle("over",s>CL_PAUSE);clRing(s/CL_PAUSE);if(s>CL_PAUSE&&!st.warn){st.warn=true;txSound("alert");const q=clAsking(st),m="Compressions have been off for more than 5 seconds."+(q?" "+st.dbq:"");if(q)st.dbq=m;clSay(m,"urgent");}}
  if(lpOn(st)) lpLive(st,C,set);
  if(st.phase==="shock"&&st.done&&C.t-st.sd>=1) return clResume(st); // compressions restart by themselves
  const e=C.t-st.cs;
  if(st.phase!=="cpr"){if(document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}return;}
  if(clDqOn(st)){if(st.tm&&document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}return;} // the crew mate waits for the answer: no other prompt or event
  if(!st.tm){for(const [at,n] of C.hard?[[40,2]]:[[8,1],[20,2]]) if(e>=at&&st.pr["tm"+n]!==st.cyc&&!(n===1&&e>=20)){st.pr["tm"+n]=st.cyc;clSay(clOpen(st,c)[0][n],"thinking");}if(st.hint) st.pr.tm2=st.cyc;return;}
  if(document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}
  if(st.cyc>=4&&!C.amb&&!clStay(st)&&clHas("trans")&&C.log.some(x=>x.k==="lucas"&&C.t-x.t>=15)){clMove(st);clSay("He's in the ambulance and we're moving. The LUCAS kept running.","pointing");drawPlayer();return;}
  if(clKid()&&clHas("sga")&&clIns()==null&&!C.vr){clAsk(st,"vrate");return;}
  const op=clOpen(st,c),ev=clEvAt(st);
  if(st.hint&&op[0]) st.pr[op[0][0]+"2"]=st.cyc; // the hint names the order, like the direct prompt
  if(ev&&e>=ev[1]&&!(ev[0]==="etco2"&&ccDue(c,st).length&&e<CL_CYC-2)){clEvStart(st,ev[0]);return;}
  const pq=op.filter(o=>o[0]!=="gt"||!C.gta); // the gastric tube is only to be considered: the crew mate asks once in the call
  if(!C.hard&&!st.two)for(const [at,n] of [[45,1],[90,2]]) if(e>=at&&!(st.lo!=null&&C.t-st.lo<15)&&pq[0]&&pq[0][n]&&st.pr[pq[0][0]+n]!==st.cyc&&!(n===1&&e>=90)){st.pr[pq[0][0]+n]=st.cyc;if(pq[0][0]==="gt")C.gta=1;clSay(pq[0][n],"thinking",pq[0][0]==="switch");return;} // no new prompt for about 3 s after an order
  if(e>=CL_CYC&&!st.two){st.two=true;txSound("alert");clSay("Two minutes. Ready for the rhythm check."+(clSwDue(st)&&!C.hard?" The compressor is getting tired.":""),"pointing");drawPlayer("[data-tx=clchk]");}
}

/* ---------- dispatch and arrival ---------- */
// the crew's tablet (user's pictures, 2026-12-28; frame rx/pov/tablet.webp with an empty screen): "New CFS" to accept, then "Main Information" (st.cfs); text from disp in the case
function clTablet(st){const d=clK().disp,n=new Date(),z=v=>String(v).padStart(2,"0"),no=String(n.getFullYear()).slice(2)+z(n.getMonth()+1)+z(n.getDate())+d.no,f=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:"";
  st.at=st.at||z(n.getHours())+":"+z(n.getMinutes());
  return `<section class="cl-tab" aria-label="Crew tablet: ${st.cfs?"main information":"new call"}"><div class="tb-s${st.cfs?" inf":""}">${st.cfs?`<h2>Main Information</h2><div class="tb-b"><h3>Main Information</h3><dl class="tw">${f("CFS Location",d.loc)}${f("Call time",st.at)}</dl><h3>CFS Details</h3><dl class="tw">${d.cls.map((c,i)=>f("Classification "+(i+1),c)).join("")}${f("Priority",d.pri)}${f("Response Code",d.code)}${f("Status","Received")}</dl><h3>Notes</h3><p>${d.note}</p></div>`
   :`<div class="tb-c"><div class="tb-h"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 22.500 21h-21z" fill="#E0282E" stroke="#1B1E27" stroke-width="1.500" stroke-linejoin="round"/><path d="M12 9v6M12 17.600v.6" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/></svg><h2>New CFS</h2><span>${no}</span></div><p>[EMS][PROQA]</p><p>${d.loc}</p>${st.rej?'<p class="tb-r" role="status">This call is assigned to your crew.</p>':""}<div class="tb-a"><button data-tx="clrej"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="#F04A4A" stroke-width="5"/></svg>Reject</button><button data-tx="clacc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l6 6L21 5" fill="none" stroke="#7DDC4B" stroke-width="5"/></svg>Accept</button></div></div>`}</div></section>`;}
TXS.clbrief={phases:["call","assess","arrive","bvmp","bvmq","vent5","next","radio","reach","packet","weight"],init:st=>{st.tag="clbrief";P.call=clNew();},guide:()=>null,
 hint:(c,st)=>st.phase==="assess"?["Is he conscious?","Unresponsive: open the airway.",clKid()?"Airway open: is he breathing normally, and does he have a pulse?":"Airway open: is he breathing normally?"][(st.ck||[]).length]:st.phase==="arrive"?st.conf?clK().first.h:clKid()?"No response, only gasps and no pulse: what is this?":"Absent or agonal breathing: if in doubt, assume cardiac arrest.":["next","bvmq"].includes(st.phase)?clK()[st.phase].h:st.phase==="weight"?"Use the actual weight whenever a parent or caregiver knows it.":"",
 body:st=>["weight","bvmq"].includes(st.phase)?povScene(st)+`<div class="pv-gap"></div>${clQ(st,clK()[st.phase],st.phase==="bvmq"?"clbq":"clwt")}`:st.phase==="next"?povScene(st)+`<div class="pv-gap"></div><div class="pv-main">${rxHead(clK().next.q)}${clPick(st,clK().next.o,"clfo","next")}<div class="src">Source: ${clK().next.src}</div></div>`:["vent5","bvmp","radio","reach","packet"].includes(st.phase)?povScene(st)+`<div class="pv-top"><div class="pv-l"><div class="mate cl-mate" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div></div></div><div class="pv-gap"></div>${clTkCss(...{bvmp:["Preparing the BVM",CL_BVM,"NCC informed"],vent5:["Giving 5 ventilations",CL_V5,"BVM ready"],radio:["Informing NCC",CL_RAD],reach:["Getting the LIFEPAK 15",CL_RCH,clKid()?"5 ventilations given":"NCC informed"],packet:["Opening the pads",CL_PKT,"LIFEPAK 15 ready"]}[st.phase])}`
  :st.phase==="assess"?povScene(st)+`<div class="pv-top"><div class="pv-l"><div class="mate cl-mate${clAsking(st)?" mate-q":""}" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div><div class="cl-row">${clDial("clas",P.call.as/CL_ASS,"Assessment<small>limit 10 s</small>",P.call.as>CL_ASS?"over":"",Math.floor(P.call.as)+" s")}</div></div></div><div class="pv-gap"></div><div class="pv-main">${rxHead("Assess him: what do you check next?")}<div class="cl-ck">${clK().chk.map((x,i)=>{const d=st.ck.includes(x.k);return `<button class="opt${d?" done":""}" data-tx="clck" data-i="${i}" ${d?"disabled":""}>${d?I.check:""}<span>${x.t}${d?`<small>${x.r}</small>`:""}</span></button>`;}).join("")}</div></div>`
  :st.phase==="arrive"?povScene(st)+`<div class="pv-top"><div class="pv-l"><div class="mate cl-mate${clAsking(st)?" mate-q":""}" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div></div></div><div class="pv-gap"></div>${st.conf?`<div class="pv-main">${rxHead("Your first instructions")}${clPick(st,clK().first.o,"clfo","first")}<div class="src">Source: ${clK().first.src}</div></div>`:""}`:povRide()+`<div class="pv-gap"></div>${clTablet(st)}<div class="pv-gap"></div>`, foot:st=>st.phase==="call"?!st.cfs?`<p class="sub" style="margin:0 auto;text-align:center">You are the team leader. Accept the call to see the details.${P.call.hard?" This run has no prompts and no hints.":""}</p>`:`<button class="btn wide" data-tx="clarrive">Arrive on scene</button>`:st.phase==="arrive"?st.conf?clPickBtn(st,"clarr"):`<button class="btn wide" data-tx="clconf">Confirm cardiac arrest</button>`:st.phase==="next"?clPickBtn(st,"clnx"):["bvmp","vent5","radio","reach","packet"].includes(st.phase)?`<button class="btn wide" data-tx="clpads">${clKid()&&st.phase!=="packet"?"Skip":clKid()?"Continue":"Continue to the pads"}</button>`:""};
/* orders to choose from; the learner is not told how many are right (user, 2027-01-01): L = [key, label, reason if it is wrong]; st.pk = chosen, st.px = crossed out. Used for the first orders of both calls and after each shock in Guided (guided.js) */
const clPick=(st,L,act,key)=>{const O=st.ord||(st.ord={}),o=O[key]||(O[key]=txShuffle(L.map((_,i)=>i)));return `<div class="opts gd-p" role="group" aria-label="Instructions">${o.map(i=>{const on=st.pk.includes(i),no=st.px.includes(i);return `<button class="opt${on?" on":""}${no?" no":""}" data-tx="${act}" data-i="${i}" aria-pressed="${on}" ${no?"disabled":""}><span class="k">${on?I.check:no?I.x:""}</span>${L[i][1]}</button>`;}).join("")}</div>`;};
const clPickBtn=(st,act)=>`<button class="btn wide" data-tx="${act}" ${st.pk.length?"":"disabled"}>Instruct the team</button>`;
const clQ=(st,q,act)=>`<div class="pv-main">${rxHead(q.q,q.sub)}${clOpts(st,act,q.o)}<div class="src">Source: ${q.src}</div></div>`; // question from the case record

// after the first orders the scene shows them carried out: compressions run, the partner reports to NCC at the head, then reaches for the LP15 and takes out the pads; the pads question follows by itself (button = skip)
const CL_RAD=5200,CL_RCH=2600,CL_PKT=2400; // ms
function clRadio(st){const go=(ph,ms,next)=>{st.phase=ph;if(clK().first[ph]||ph==="vent5"){st.mate=ph==="vent5"?clK().vent5:clK().first[ph];txSay(st.mate);}st.mood=ph==="radio"?"neutral":"pointing";clTop();setTimeout(()=>{const el=document.getElementById("player");if(P&&P.sx===st&&st.phase===ph&&el&&!el.hidden)next();},ms);};
  const radio=()=>{if(txSoundOn()&&txAC)try{txTone(1250,.07,"square",.025)}catch(e){}P.call.off=null;go("radio",CL_RAD,()=>go("reach",CL_RCH,()=>go("packet",CL_PKT,()=>clPads(st))));};
  if(clKid()) clKidGo(st,go);else radio();}
/* child (user, 2027-01-02): one paramedic compresses from the start, the other one informs NCC and prepares the BVM → question what to do now that it is ready (bvmq) → 5 ventilations, two-person technique (picture kid-vent)
   → compressions resume → instructions: pads, CPR at 15:2 meanwhile (next) → LP15 and pads. Compressions wait for the BVM only during the 5 ventilations */
const CL_BVM=3600;
function clKidGo(st,go){P.call.off=null;if(txSoundOn()&&txAC)try{txTone(1250,.07,"square",.025)}catch(e){}go("radio",CL_RAD,()=>go("bvmp",CL_BVM,()=>clBvmQ(st)));}
function clBvmQ(st){st.phase="bvmq";st.hint=false;txSay(clK().bvmq.q);clTop();}
function clNext(st){P.call.off=null;Object.assign(st,{phase:"next",pk:[],px:[],hint:false});txSay(clK().next.q);clTop();}
function clReach(st){const go=(ph,ms,next)=>{st.phase=ph;if(clK().first[ph]){st.mate=clK().first[ph];txSay(st.mate);}st.mood="pointing";clTop();setTimeout(()=>{const el=document.getElementById("player");if(P&&P.sx===st&&st.phase===ph&&el&&!el.hidden)next();},ms);};go("reach",CL_RCH,()=>go("packet",CL_PKT,()=>clPads(st)));}
const CL_V5=7800; // child: 5 ventilations of 1.5 s before the first compressions
const clPads=st=>{if(clK().weight&&!P.call.wt){st.phase="weight";st.hint=false;clTop();}else txEndStage();};
const clDial=(id,v,lab,cls,tx)=>`<div class="pv-ring ${cls}"><div class="pv-dial"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle id="clring" cx="40" cy="40" r="34" pathLength="100" style="stroke-dashoffset:${100-100*Math.min(1,v)}"/></svg><b id="${id}">${tx}</b></div><span>${lab}</span></div>`;
// clock speed: only on the Pause screen. Never show the speed during the call: it goes up when nothing is left to order, which gives the answer away
const clPace=()=>`<button class="btn ghost sm" data-tx="clpace" aria-pressed="${!!P.call.realTime}">CPR cycles in real time: ${P.call.realTime?"on":"off"}</button>`;
// under the crew mate: shocks delivered and drugs given so far
function clCnt(st){const n=k=>clN(k),ry=P.call.log.filter(e=>e.k==="rhy").pop();return clNs()?`<div class="ccstrip"><span>Last rhythm <b>${ry?ry.r==="Asys"?"Asystole":ry.r:"---"}</b></span><span>Adrenaline <b>${+(n("adr")*clMg("adr")).toFixed(3)} mg</b></span>${clLogBtn()}</div>`:`<div class="ccstrip"><span>Shocks <b>${st.shocks}</b></span><span>Adrenaline <b>${clKid()?+(n("adr")*clMg("adr")).toFixed(3):n("adr")} mg</b></span><span>Amiodarone <b>${clKid()?n("amio")*clMg("amio"):n("amio300")*300+n("amio150")*150} mg</b></span>${clLogBtn()}</div>`;}
/* ---------- the arrest, live ---------- */
TXS.cllive={phases:["ready","check","charge","clear","shock","cpr"],
 init:st=>{Object.assign(st,{tag:"cllive",cyc:1,shocks:0,cs:0,lastAdr:null,amio1:false,amio2:false,given:[],tm:false,swd:null,evd:{},pr:{},energy:200,vk:0,vplaced:{},ns:false,mate:"Both pads are on and the LP15 is set to Paddles. Compressions are running. Tell me when to stop for the rhythm check."});setTimeout(()=>{if(P&&P.sx===st)txSay(st.mate)},250);},
 guide:()=>null,
 hint:(c,st)=>{
  if(st.phase==="check") return ["ROSC","PEA"].includes(c.rh[st.cyc-1])?"An organised rhythm: check for a pulse.":c.rh[st.cyc-1]==="Asys"?"A flat line. Is there anything to shock?":"No organised QRS, chaotic waves.";
  if(st.phase==="charge"&&clKid()) return "Defibrillation is 4 J/kg. Set it with the ENERGY SELECT arrows, then press CHARGE.";
  if(st.phase==="dose") return st.dk==="adr"?"Adrenaline is 0.01 mg/kg.":"Amiodarone is 5 mg/kg.";
  if(st.phase==="size") return "Size 1.5: 5–12 kg. Size 2: 10–25 kg. Size 2.5: 25–35 kg.";
  if(st.phase==="vrate") return "The ventilation rate depends on the age: under 1, 1–8, 8–12 and over 12 years.";
  if(st.phase==="charge") return `The energy is already selected (LP15: ${CC_EN.LP15.join(", ")} J for shocks 1, 2 and 3 onwards). Press CHARGE.`;
  if(lpOn(st)&&st.phase==="shock") return "Look at everyone around the patient: no hands on him.";
  if(clEv(st)) return clEv(st).h;
  if(st.phase==="coach") return "Compare the rate with 100–120/min, then look at how far the chest moves down and back up.";
  if(st.phase==="crew") return "Does the one on the chest still have to stop and ventilate?";
  if(st.phase==="cause") return "What happened just before the collapse?";
  if(st.phase==="trans") return clK().trans.hint;
  if(st.phase==="vecpads") return CC_VEC[Math.min(st.vk,1)].tip;
  if(st.phase==="cpr"){const o=clOpen(st,c);return o.length?o[0][2]:"Nothing is due now. Continue CPR.";}
  return "Keep every pause in compressions under 5 seconds.";},
 body:(st,c)=>{
  const C=P.call,r=c.rh[st.cyc-1],ph=st.phase,ev=clEv(st),off=C.off!=null,chk=ph==="check",n=k=>clN(k);
  const mon=clMonHTML(st,c),scene=povScene(st);st.flash=st.move=false;
  const ring=clDial,e0=Math.min(C.t-st.cs,CL_CYC);
  const bar=`<div class="cl-row">${["cpr","coach","cause","trans",...CL_ASK].includes(ph)&&st.tm?ring("clcyc",e0/CL_CYC,`CPR cycle ${st.cyc}<small>of 2:00</small>`,"",txFmt(e0).slice(1)):off?ring("cloff",(C.t-C.off)/CL_PAUSE,"Compressions off<small>limit 5 s</small>","off",(C.t-C.off).toFixed(1)+" s")
    :`<div class="cl-off idle"><span>${C.rosc!=null?"ROSC: compressions stopped":"Compressions running"}</span></div>`}
   <i class="cl-beat${off||C.rosc!=null?" off":""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21S3 14.6 3 8.6A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg></i><button class="cl-pz" data-tx="clpz" aria-label="${C.paused?"Resume":"Pause"} the clock">${C.paused?"Resume":"Pause call"}</button></div>`;
  const av=`<img src="${clFace(st)}" alt="Crew mate" width="48" height="48">`,mate=`<div class="mate cl-mate${clAsking(st)?" mate-q":""}" id="clmate">${ph==="cpr"&&!C.paused&&clOps(st).some(o=>o.g==="plan")?`<button class="cl-av" data-tx="cltg" data-v="plan" tabindex="-1" aria-label="Plan with the crew">${av}</button>`:av}<div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
  const cnt=clCnt(st);
  let main="";
  if(C.paused) main=`<div class="info">The clock is stopped. Resume it to continue the call.</div>${clPace()}`;
  else if(lpOn(st)) main=rxHead(...lpTitle(st))+lpHTML(st);
  else if(chk) main=rxHead(`Rhythm check ${st.cyc}: decide`)+clOpts(st,"clrh",["Shockable: charge the defibrillator","Non-shockable: no shock","Organised rhythm: check for a pulse"],"clrh"+st.cyc);
  else if(ph==="vecpads"&&st.vk>=CC_VEC.length) main=rxHead("Vector change: compare the position")+padReview(CC_VEC,st);
  else if(ph==="vecpads"){const p=CC_VEC[Math.min(st.vk,1)];
   main=rxHead(`Vector change · ${p.label}`)+padStage(p,st,"clvz",st.vplaced[p.id],st.vk>0);}
  else if(ev) main=rxHead(ev.q)+clOpts(st,"clev",ev.o,ev.q)+`<div class="src">Source: ${ev.src}</div>`;
  else if(ph==="coach") main=rxHead("Compression feedback","Watch depth, recoil and the rate on the LP15.")+`<p class="cl-see">${clCue(st).see}</p>`+clOpts(st,"clfb",CL_FBO);
  else if(ph==="crew") main=rxHead(clK().crew.q)+clOpts(st,"clcr",clK().crew.o)+`<div class="src">Source: ${clK().crew.src}</div>`;
  else if(ph==="cause") main=rxHead("Most likely reversible cause?",clK().cause.say)+clOpts(st,"clcs",clK().cause.o);
  else if(ph==="trans") main=rxHead("What is the transport plan?",`${clK().pt.name} is ${clK().pt.age}, still in VF after ${st.shocks===3?"three":st.shocks===4?"four":"five"} shocks. The LUCAS ${clManual()?"goes on before you move him":"is on"}.`)+clOpts(st,"cltr",clK().trans.o)+`<div class="src">Source: ${clK().trans.src}</div>`;
  else if(ph==="dose") main=rxHead(`${clDose[st.dk].n} for ${clK().w} kg`,"Work out the dose in mg.")+`<div class="drow cl-dose"><label for="cldose">${clDose[st.dk].n}</label><input id="cldose" inputmode="decimal" autocomplete="off"><span class="unit">mg</span><button class="btn" data-tx="clgive">Give</button></div><div class="src">Source: CPG 2.3 p.43</div>`;
  else if(ph==="size"||ph==="vrate") return `${scene}<div class="pv-top">${mon}<div class="pv-l">${mate}${bar}</div></div><div class="pv-gap"></div>${clQ(st,ph==="size"?clK().sga:clK().rate,ph==="size"?"clsz":"clvr")}`;
  else if(ph==="cpr"){if(st.hint){const o=clOpen(st,c)[0];if(o&&st.hk!==st.cyc+o[0]){st.hk=st.cyc+o[0];st.tg=clTgOf(o[0]);}}main=clOrdHTML(st);} // the hint also opens the target
  const console=P.l.id==="cl-1"&&ph==="cpr"&&!C.paused;
  return `${scene}<div class="pv-top">${lpOn(st)?"":mon}<div class="pv-l">${mate}${bar}${["cpr","ready"].includes(ph)||C.easy&&["cause","trans"].includes(ph)?cnt:""}</div></div><div class="pv-gap"></div>${ph==="cpr"&&!C.paused?clTkH():""}${main?`<div class="pv-main${console?` cl-console${C.consoleOpen?" is-open":""}`:""}"${console?' id="cl-console" role="region" aria-label="Instruct the team"':""}>${console?`<div class="cl-console-head"><div><b>Instruct the team</b><span>The scenario clock continues.</span></div><button data-tx="clpanel" aria-label="Close team instructions">${I.x}</button></div>`:""}${main}</div>`:""}`;},
 // rhythm check: the recording runs across the LIFEPAK 15 screen, as in the Rhythm Check lesson (ryLp, rySweep)
 after:(st,c)=>{if(st.phase!=="check")return;if(st.tc!==st.cyc){st.tc=st.cyc;st.t0=performance.now();}const r=c.rh[st.cyc-1],s=ccStrip(r,c.rh.slice(0,st.cyc).filter(x=>x===r).length);rySweep(st,s?RY_TR[+s]:r==="Asys"?RY_FLAT:RY_SIN);},
 foot:st=>{const b=(a,t,cls="",d="")=>`<button class="btn wide ${cls}" data-tx="${a}" ${d}>${t}</button>`;
  if(P.call.paused) return b("clpz","Resume clock");
  if(st.phase==="ready") return b("clchk","Stop for rhythm check");
  if(st.phase==="cpr"){const check=st.tm&&P.call.t-st.cs>=CL_CYC?b("clchk","Stop for rhythm check"):b("clchk","Rhythm check at 2:00","","disabled");return P.l.id==="cl-1"?`<div class="cl-call-actions"><button class="btn cl-orders-toggle" data-tx="clpanel" aria-expanded="${!!P.call.consoleOpen}" aria-controls="cl-console">Instruct team</button>${check}</div>`:check;}
  if(lpOn(st)&&st.phase!=="clear") return st.done?b("clshock","Resuming CPR","","disabled"):""; // charge and shock are pressed on the device
  if(st.phase==="clear") return b("clclear","Stand clear");
  if(st.phase==="vecpads"&&st.vk>=CC_VEC.length) return b("clvok","Continue");
  return "";}};

/* ---------- handover ---------- */
/* The learner builds the handover letter by letter with IMIST-AMBO (user, 2027-01-01; HMCAS practice, no CPG page): for each letter the right line out of three. The wrong ones belong under another letter or don't match the record.
   hand in calls.js: i = nine letters {t = line, no = [[line, reason], …]}, h = what the family said (hint). st.ho = letter now, 9 = read the whole handover */
const HO_L=[["I","Identification"],["M","Mechanism or medical complaint"],["I","Injuries or information about the complaint"],["S","Signs: GCS and vital signs"],["T","Treatment and trends"],["A","Allergies"],["M","Medications he takes"],["B","Background history"],["O","Other information"]];
const hoF=x=>typeof x==="function"?x():x,hoAdr=()=>+(clN("adr")*clMg("adr")).toFixed(3);
const hoVs=()=>{const m=P.call.mon||{};return `heart rate ${m.hr||90}, BP ${m.bp||"106/64"}, SpO₂ ${m.spo||96}%, EtCO₂ ${m.co2||44}`;};
const hoT=(am,ice)=>`${clN("shock")} shocks, SGA, adrenaline ${clN("adr")} mg, amiodarone ${am} mg, ROSC at ${txFmt(P.call.rosc||0)}, ${ice?"ice packs applied":"no cooling started"}`;
const hoTk=(adr,dex)=>`${clHas("sga")?"SGA, ":""}adrenaline ${adr} mg, ROSC at ${txFmt(P.call.rosc||0)}, dextrose 10% ${dex} ml for a glucose of ${clK().rbs}`;
const hoOpt=k=>{const x=clK().hand.i[k];return [hoF(x.t),...x.no.map(n=>hoF(n[0]))];};
const hoBar=k=>`<div class="ho-b" role="img" aria-label="IMIST-AMBO, ${Math.min(k,9)} of 9 letters complete">${HO_L.map(([l],i)=>`<i class="${i<k?"ok":i===k?"on":""}${i===5?" g":""}">${l}</i>`).join("")}</div>`;
const hoList=k=>`<ol class="ho-t">${HO_L.slice(0,k).map(([l,t],i)=>`<li><b>${l}</b><span><small>${t}</small>${hoF(clK().hand.i[i].t)}</span></li>`).join("")}</ol>`;
TXS.clhand={phases:["h"],init:st=>{st.tag="clhand";st.ho=0;},
 guide:()=>null,
 hint:(c,st)=>st.ho<9?clK().hand.h:"",
 body:st=>{const k=st.ho;return clPost(st,null,hoBar(k)+(k<9?rxHead(`${HO_L[k][0]}: ${HO_L[k][1]}`)+clOpts(st,"clho",hoOpt(k),"ho"+k)+(k?`<div class="ho-p">${hoList(k)}</div>`:""):rxHead("Your handover","Read it through, then give it.")+hoList(9)+`<div class="src">Structure: IMIST-AMBO · Source: ${clK().hand.src}</div>`));},
 foot:st=>st.ho<9?"":`<button class="btn wide" data-tx="clhok">Give the handover</button>`};

/* ---------- debrief ---------- */
function clRows(){ // what was due in which cycle, against what was done
  const L=P.call.log.filter(e=>!e.auto),g=(k,i=0)=>L.filter(e=>e.k===k)[i];
  return clK().due.filter(r=>!r[7]||r[7](g)).map(([t,d,cy,k,i,n,v])=>[t,d,cy,g(k,i),n,v,k,i])
   .map(([t,d,cy,e,n,v,k,i])=>({t,d,e,n,v,cy,k,i,late:e?e.cyc-cy:0,pr:!!e&&e.cyc<=cy&&!!e.pr,ok:!!e&&e.cyc<=cy&&!e.pr}));
}
function clTeam(){ // timer, switches, feedback, causes: done against due
  const L=P.call.log,sh=clNs()?clN("rhy"):clN("shock"),lu=L.find(e=>e.k==="lucas"),tm=L.filter(e=>e.k==="tm"),sw=clN("switch"),sd=sw+L.filter(e=>e.k==="crewsw"&&!e.first).length,fd=lu?lu.cyc-1:sh,fb=new Set(L.filter(e=>e.k==="fb"&&e.cyc<=fd).map(e=>e.cyc)).size,ca=clN("cause"),pk=[null,"switch","fb","cause","gt"]; // pk: orders given only after a prompt are marked
  return [["2-minute timer","start of every cycle",tm.filter(e=>e.s<=15&&!e.pr).length,sh,"Start the 2-minute timer as soon as compressions resume."],["Compressor switch planned",clKid()?"every 2 minutes after the first":"every 2 minutes after the first, until the LUCAS is on",sw,sd,"Plan the switch during CPR, before the next rhythm check."],["Compression feedback","every cycle of manual CPR",fb,fd,"Whoever is not on the chest watches rate, depth and recoil."],["Reversible causes","cycle 2 onwards",ca,1,"Ask the family for the history while CPR continues."],...(clK().ord.includes("gt")?[["Gastric tube via the SGA","to be considered once the SGA is in",clN("gt"),1,"APs and CCPs should consider it, to reduce the risk of aspiration."]]:[])].map(([t,d,n,of,w],i)=>({t,d,n,of,w,ok:n>=of,pr:pk[i]?L.filter(e=>e.k===pk[i]&&e.pr).length:0}));
}
function clMain(R){ // the one point to take away: missed, then late, then pauses, then team, then prompted
  const due=r=>r.d==="4 minutes later"?"It is due 4 minutes after the first dose.":r.d.startsWith("CPR")?`It is due during the ${r.d}.`:`It is due ${r.d}.`;
  const m=R.find(r=>!r.e),l=R.find(r=>r.late>0),p=R.filter(r=>r.pr),ov=P.call.pauses.filter(x=>x.s>CL_PAUSE);
  if(m) return ["no",`${m.n} was not ${m.v}${m.v==="applied"||m.v==="made"?" on your instruction":""}.`,due(m)];
  if(l) return ["no",`${l.n} was ${l.late===1?"one cycle":l.late+" cycles"} late.`,due(l)];
  if(ov.length) return ["no",`${ov.length===1?"One pause":ov.length+" pauses"} in compressions lasted more than 5 seconds.`,"Decide the next step before compressions stop."];
  const tm=clTeam().find(r=>!r.ok);if(tm) return ["no",`${tm.t}: ${tm.n} of ${tm.of}.`,tm.w];
  const E=reOn()?clItems().filter(i=>["q","ord"].includes(i.kind)).length:P.call.err.length;if(E) return ["pr",`${E===1?"One decision":E+" decisions"} needed another try.`,reOn()?"You can retry them below.":"See Decisions to review below."];
  if(p.length) return ["pr",p.length===1?`${p[0].n} was on time, but after a prompt.`:`${p.length} actions were on time, but after a prompt.`,p.length===1?due(p[0]):"Give each one as soon as it is due, before the crew mate asks."];
  if(clK().ok) return ["ok",...clK().ok];
  return ["ok","Drugs, vector change, LUCAS and transport plan were all on time, without a prompt.","All pauses in compressions were under 5 seconds."];
}
function clBand(){ // the arrest as one band: compressions, pauses, shocks and drugs
  const C=P.call,T=Math.max(60,C.rosc||C.t),x=t=>+(8+t/T*584).toFixed(1);
  return `<svg class="cl-band" viewBox="0 0 600 124" role="img" aria-label="Timeline of the arrest: ${clN("shock")} shocks, ${C.pauses.length} pauses in compressions, ROSC at ${txFmt(T)}"><rect x="8" y="46" width="584" height="22" rx="5" class="c"/>${C.pauses.map(p=>`<rect x="${x(p.t)}" y="46" width="${Math.max(2.5,x(p.t+p.s)-x(p.t))}" height="22" class="${p.s>CL_PAUSE?"p over":"p"}"/>`).join("")}
   ${C.log.filter(e=>e.k==="shock").map((e,i)=>`<path d="M${x(e.t)} 44v-10" class="l"/><text x="${x(e.t)}" y="28" class="s">⚡${i+1}</text>`).join("")}
   ${C.log.filter(e=>["adr","amio","amio300","amio150"].includes(e.k)).map(e=>{const a=e.k==="adr";return `<circle cx="${x(e.t)}" cy="${a?77:89}" r="4.5" class="${a?"a":"m"}"/>`}).join("")}
   <text x="8" y="118" class="t">00:00</text><text x="592" y="118" class="t e">ROSC ${txFmt(T)}</text></svg>
   <div class="cl-key"><span class="c">Compressions</span><span class="p">Pause</span><span class="over">Pause over 5 s</span><span class="a">Adrenaline</span><span class="m">Amiodarone</span></div>`;
}
TXS.cldeb={phases:["deb"],init:st=>{st.tag="cldeb";const B=S.clb||(S.clb={}),id=P.l.id,m=P.call.pauses.reduce((m,p)=>Math.max(m,p.s),0);st.best=B[id];if(m&&!(B[id]<=m)){B[id]=+m.toFixed(1);save();}},guide:()=>null,
 body:st=>{const C=P.call,re=reOn(),IT=re?clItems():null,mx=C.pauses.reduce((m,p)=>Math.max(m,p.s),0),ov=C.pauses.filter(p=>p.s>CL_PAUSE).length,R=clRows(),ok=R.filter(r=>r.ok).length,f=C.log.find(e=>e.k===(clNs()?"adr":"shock"));
  const M=clMain(R);
  return `<div class="cl-main ${M[0]}">${M[0]==="ok"?I.check:I.warn}<div><h3>${M[1]}</h3><p>${M[2]}</p></div></div>`+rxHead("Your timeline",`${clK().pt.name}, ${clK().pt.age} · ${clNs()?"PEA and asystole, ROSC at rhythm check "+clN("check"):`ROSC after ${clN("shock")} shocks`}${C.hard?" · run without prompts":""}`)+(re?clLine(IT):clBand())+
  `<div class="tiles"><div class="tile"><b>${f?txFmt(f.t):"—"}</b><span>${clNs()?"First adrenaline":"First shock"}</span></div><div class="tile"><b style="color:${ov?"var(--bad)":"var(--good)"}">${mx.toFixed(1)} s</b><span>Longest pause · target under 5 s${st.best!=null?` · your best so far ${st.best.toFixed(1)} s`:""}</span></div><div class="tile"><b style="color:${ok===R.length?"var(--good)":"var(--bad)"}">${ok} / ${R.length}</b><span>On time, without a prompt</span></div></div>
  ${re?clReList(IT):clErrs()}${rxHead("Team leadership")}<div class="cl-two"><div class="cl-due">${R.map(r=>`<div class="${r.ok?"ok":r.pr?"pr":"no"}">${r.ok?I.check:r.pr?I.warn:I.x}<b>${r.t}</b><span>${r.d}${r.pr?" · after a prompt":""}</span><em>${r.e?(r.late>0?`late, ${txFmt(r.e.t)}`:txFmt(r.e.t)):"not "+r.v}</em></div>`).join("")}</div>
  <div class="cl-due">${clTeam().map(r=>`<div class="${r.ok?r.pr?"pr":"ok":"no"}">${r.ok?r.pr?I.warn:I.check:I.x}<b>${r.t}</b><span>${r.d}${r.pr?` · ${r.of>1?r.pr+" ":""}after a prompt`:""}</span><em>${r.n} / ${r.of}</em></div>`).join("")}</div></div><div class="info">${clK().vent||`<b>Ventilation with the SGA in:</b> with two rescuers, 30:2, so the second one is free for interventions. With enough crew, compressions are continuous with one ventilation every 6 seconds. Source: CPG 2.1 p.37`}</div>${clK().also?`<div class="info">${clK().also}</div>`:""}
  ${clUpds()}
  <p class="note">First assessment: ${Math.round(C.as)} s (limit ${CL_ASS} s).</p>
  ${ov?`<p class="note">${ov} of ${C.pauses.length} pauses were over 5 seconds: ${[...new Set(C.pauses.filter(p=>p.s>CL_PAUSE).map(p=>p.why))].join(", ")}. Decide the next step before compressions stop.</p>`:""}
  <details class="cl-all"><summary>Full timeline</summary><ol class="nbtl">${C.log.map(e=>`<li class="ok"><time>${txFmt(e.t)}</time><span>${e.l}</span></li>`).join("")}</ol></details>
  <div class="src">Source: ${clK().src||"CPG 2.1 pp.34–37 · CPG 2.6 pp.54–55"}</div>`;},
 foot:()=>`<button class="btn ghost" data-tx="clagain" style="flex:0 0 auto">Run again without prompts</button><button class="btn wide" data-tx="intro-go">Finish</button>`};

/* ---------- shared stages, worded for this patient ---------- */
// after ROSC the shared stages (resus.js) keep their questions; rxStage hands the monitor and the question to clPost, which puts them in the scene
{const G=TXS.ccrosc.guide,B=TXS.ccrosc.body,H=TXS.ccrosc.hint,PG=TXS.ccpads.guide,PB=TXS.ccpads.body,IG=TXS.ccice.guide;
 TXS.ccpads.body=(st,c)=>P.call?povScene(st)+PB(st,c):PB(st,c);
 TXS.ccpads.guide=s=>P.call?[["urgent","Compressions are running. Where do the pads go?"]]:PG(s);
 TXS.ccrosc.guide=s=>P.call?null:G(s);
 TXS.ccice.guide=s=>P.call?null:IG(s);
 TXS.ccrosc.hint=(c,st)=>st.phase==="gl"?"Children: 2 ml/kg of dextrose 10%, maximum 50 ml.":P.call&&st.phase==="dest"?"Rapid movement soon after ROSC can cause re-arrest.":H(c,st);
 TXS.ccrosc.body=(st,c)=>st.phase==="gl"
  ?clPost(st,{rhythm:"sin",rate:92,hr:92,spo:96,co2:46,bp:"86/52",aria:"ROSC, stable readings",status:`Blood glucose <b>${clK().rbs} mmol/L</b>`},rxHead(`Blood glucose ${clK().rbs} mmol/L. How much dextrose 10%?`,`Work out the volume for ${clK().w} kg.`)+`<div class="drow cl-dose"><label for="cldex">Dextrose 10%</label><input id="cldex" inputmode="decimal" autocomplete="off" ${st.fb?`value="${txEsc(st.dexv||"")}" readonly`:""}><span class="unit">ml</span><button class="btn" data-tx="cldex" ${st.fb?"disabled":""}>Give</button></div><div class="src">Source: CPG 2.6 p.55</div>`)
  :P.call&&st.phase==="dest"
  ?clPost(st,{rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:clKid()?"86/52":"106/64",aria:"ROSC, stable readings",status:`ROSC at <b>${txFmt(P.call.rosc||0)}</b>`},clK().move?rxHead(clK().move.q)+clOpts(st,"clmove",clK().move.o)+`<div class="src">Source: ${clK().move.src}</div>`:rxHead("You are on the way to hospital. What is the plan?")+clOpts(st,"clmove",["Drive as fast as possible and give the handover on arrival","Drive smoothly, avoid rapid movement and prenotify the hospital","Stop at the roadside until he regains consciousness"])+`<div class="src">Source: CPG 2.6 p.55</div>`):B(st,c);
}
// a stage after ROSC inside the scene: monitor top right, crew mate top left (line from calls.js, said once), the question in the panel below
function clPost(st,m,main){
  if(m){P.call.mon=m;if(clKid()) m.j=clNs()?200:ccEnergy(rxCase(P.steps[P.i]),3);}
  const key=st.tag+":"+st.phase;if(st.mk!==key){st.mk=key;st.mood=st.tag==="ccrosc"&&st.phase==="o2"?"happy":"pointing";st.mate=(clK().post[key]||(()=>""))();if(!st.fb)setTimeout(()=>{if(P&&P.sx===st&&st.mk===key)txSay(st.mate)},250);}
  return `${povScene(st)}<div class="pv-top">${m?`<div class="cl-mon post">${rxMonitor(m)}</div>`:""}<div class="pv-l"><div class="mate cl-mate${clAsking(st)?" mate-q":""}" id="clmate"><img src="${txBust(st.mood)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div></div></div><div class="pv-gap"></div><div class="pv-main${st.phase==="place"?" slim":""}">${main}</div>`;
}

/* ---------- clicks ---------- */
function clClick(t,st){
  const a=t.dataset.tx,C=P.call,c=rxCase(P.steps[P.i]),i=t.dataset.i!==undefined?+t.dataset.i:null,bad=(h,w,o)=>txErr(h,w,o,{always:true});
  switch(a){
  case "clagain": {const id=P.l.id;clAgain=true;closeLesson();openLesson(id);clAgain=false;return true;}
  case "clacc": st.cfs=1;txSound("ok");drawPlayer("[data-tx=clarrive]");return true;
  case "clrej": st.rej=1;txSound("click");drawPlayer("[data-tx=clacc]");return true;
  case "clarrive": txSound("click");Object.assign(st,{phase:"assess",ck:[],mate:"I'm opening the bags. Tell me what you find.",mood:"neutral"});clTick(C);drawPlayer();return true;
  case "clck": {const x=clK().chk[i],want=clK().chkO[st.ck.length];if(st.ck.includes(x.k)) return true;
    if(x.k!==want) return bad(x.t,want==="loc"?"Check for a response first, then airway and breathing.":`Open the airway before you check for breathing${clKid()?" and a pulse":""}.`),true;
    st.ck.push(x.k);st.hint=false;if(st.dbq){st.dbq=null;st.mate="Go on. Tell me what you find.";st.mood="neutral";}txSound("ok");txLog(true,x.t);if(st.ck.length<3)txSay(x.r);
    if(st.ck.length===3){st.phase="arrive";clSay(clKid()?"No response, the airway is open, he only gasps, and there is no pulse.":"No response, the airway is open, and he only gasps.","urgent");clTop();}else drawPlayer("[data-tx=clck]:not([disabled])");return true;}

  case "clfb": {const q=clCue(st);if(i!==q.a) return bad("Compression feedback",q.see+" "+["The rate is above 100–120 per minute.","The depth is the problem.","The chest needs to recoil fully after every compression."][q.a]),true;
    st.fbd=st.cyc;st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("fb","Feedback: "+["slow down","push deeper","full recoil"][q.a],{pr:clPr("fb")});txLog(true,"Compression feedback");txSound("ok");clSay(["Slowing down. Rate is 110.","Pushing deeper.","Coming fully off the chest."][q.a],"happy",1);clTop();return true;}
  case "clcs": {const q=clK().cause;if(i!==q.a) return bad("Reversible cause",q.no[i]),true;
    st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("cause",q.log,{pr:clPr("cause")});txLog(true,"Reversible causes");txSound("ok");clSay(q.done,"thinking");clTop();return true;}
  case "clcr": {const q=clK().crew;if(i!==q.a) return bad("CPR with the extra help",q.no[i]),true;
    C.full=1;st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("crew",q.log);txLog(true,"CPR with the extra help");txSound("ok");clSay(q.say,"happy");clTop();return true;}
  case "cltr": if(i!==clK().trans.a) return bad("Transport plan",clK().trans.no[i]),true;
    st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("trans",clK().trans.log,{pr:clPr("trans")});txLog(true,"Transport plan");clUpd("trans");txSound("ok");clSay(clManual()?"NCC knows. The stretcher is coming in. We move him once the LUCAS is on.":"NCC knows. The stretcher is here. We're moving him now.","happy");clTop();return true;
  case "clconf": Object.assign(st,{conf:1,pk:[],px:[],hint:false});txSound("ok");clSay("Cardiac arrest confirmed. What should we do first?","urgent");clTop();return true;
  case "clfo": {const k=st.pk.indexOf(i);if(k>=0)st.pk.splice(k,1);else st.pk.push(i);txSound("click");drawPlayer(`[data-tx=clfo][data-i="${i}"]`);return true;}
  case "clarr": {const F=clK().first,no=st.pk.filter(k=>!F.o[k][0]);const ms=F.o.some((x,k)=>x[0]&&!st.pk.includes(k));if(!st.pk.length) return true;
    if(no.length){if(!clK().dbt||C.easy||C.asked.first||P.re){st.px.push(...no);st.pk=st.pk.filter(k=>F.o[k][0]);} // crossed out once the reason is shown, not while the crew mate only questions it
      return bad("First instructions",no.map(k=>F.o[k][2]).join(" ")),true;}
    if(ms) return bad("First instructions","Right so far, but something is missing. "+F.h),true;
    st.hint=false;C.on=true;clAdd("cpr","CPR started, NCC updated, help requested");txLog(true,"First instructions");txSound("ok");clRadio(st);return true;}
  case "clpads": txHush();txSound("click");if(clKid()&&["radio","bvmp"].includes(st.phase)) clBvmQ(st);else if(st.phase==="vent5") clNext(st);else clPads(st);return true; // the question is never skipped
  case "clbq": {const q=clK().bvmq;if(i!==q.a) return bad("When the BVM is ready",q.no[i]),true;clAdd("v5",q.log);txLog(true,"5 ventilations");txSound("ok");st.hint=false;clStop();Object.assign(st,{phase:"vent5",mate:clK().vent5,mood:"pointing"});txSay(st.mate);clTop();
    setTimeout(()=>{const el=document.getElementById("player");if(P&&P.sx===st&&st.phase==="vent5"&&el&&!el.hidden)clNext(st);},CL_V5);return true;}
  case "clnx": {const q=clK().next;if(!st.pk.length) return true;const no=st.pk.filter(k=>!q.o[k][0]),ms=q.o.findIndex((x,k)=>x[0]&&!st.pk.includes(k));
    if(no.length||ms>=0){st.px.push(...no);st.pk=st.pk.filter(k=>q.o[k][0]);return bad("After the 5 ventilations",no.length?no.map(k=>q.o[k][2]).join(" "):"Right so far, but something is missing. "+q.o[ms][2]),true;}clAdd("padord",q.log);txLog(true,"Pads requested");txSound("ok");st.hint=false;if(P.re) txOk("The pads come next, for the first rhythm check.",{next:"END"});else clReach(st);return true;}
  case "clwt": {const q=clK().weight;if(i!==q.a) return bad("Weight",q.no[i]),true;C.wt=1;clAdd("wt",q.log);txLog(true,"Weight");txSay(q.say);txOk(`${q.o[q.a].split(",")[0]}: actual weight from a parent or caregiver comes first. Under 25 kg, the pads go anterior-posterior.`,{next:"END"});return true;}
  case "clsz": {const q=clK().sga;if(i!==q.a) return bad("SGA size",q.no[i]),true;st.sz=q.o[i];st.phase="cpr";clOrder("sga",st,c);clTop();return true;}
  case "clvr": {const q=clK().rate;if(i!==q.a) return bad("Ventilation",q.no[i]),true;C.vr=1;st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("rate",q.log);clUpd("kvent");txLog(true,"Ventilation rate");txSound("ok");clSay(q.say,"happy");clTop();return true;}
  case "clgive": clGive(st,c);return true;
  case "cldex": {const w=Math.min(50,2*clK().w),e=document.getElementById("cldex"),v=parseFloat(String(e&&e.value||"").replace(",","."));st.dexv=e?e.value.trim():""; // stays in the box while the feedback is open
    if(!(Math.abs(v-w)<=.51)) return bad(`Dextrose ${isNaN(v)?"blank":v+" ml"}`,`${Math.abs(v-2.5*clK().w)<=.8?"That is 2.5 ml/kg, the v2.5 dose. ":""}2 ml/kg × ${clK().w} kg = ${w} ml (maximum 50 ml).`),true;
    clAdd("dex",`Dextrose 10% ${w} ml`);clUpd("kdex");txOk(`2 ml/kg × ${clK().w} kg = ${w} ml, for a glucose below 4.0 mmol/L. Reassess after 10 minutes and repeat as required.`,{next:"dest"});return true;}
  case "lpen": lpEnergy(st,+t.dataset.d);return true;
  case "cllog": C.lst=!C.lst;txSound("click");txHush();drawPlayer(C.lst?".cl-lg .btn":"[data-tx=cllog]");return true;
  case "clpz": C.paused=!C.paused;txSound("click");txHush();drawPlayer(".cl-pz");return true;
  case "clpace": C.realTime=!C.realTime;txSound("click");drawPlayer("[data-tx=clpace]");return true;
  case "clview": if(P.l.id!=="cl-1"||st.tag!=="cllive"||st.phase!=="cpr"||st.fb||P.upd)return true;C.view=t.dataset.v==="patient"?"patient":"team";txSound("click");drawPlayer(`[data-tx=clview][data-v="${C.view}"]`);return true;
  case "clpanel": if(P.l.id!=="cl-1"||st.tag!=="cllive"||st.phase!=="cpr"||C.paused||st.fb||P.upd)return true;C.consoleOpen=!C.consoleOpen;txSound("click");drawPlayer(C.consoleOpen?(clTg(st)?".cl-console .cl-os button":".cl-console .cl-tg:not([disabled])"):".cl-orders-toggle");return true;
  case "clchk": if(st.phase==="cpr"&&clConsc(st)){clEvStart(st,"consc");return true;}st.cyc=st.phase==="ready"?1:st.cyc+1;st.given=[];st.two=false;st.warn=false;clStop();clAdd("check","Rhythm check "+st.cyc);clSwitch(C,st);st.phase="check";st.hint=false;st.mate=st.swd?"Compressions stopped. We are switching compressors.":"Compressions stopped.";st.mood="neutral";txSound("click");clSnap("k"+st.cyc);clTop();return true;
  case "clrh": {const r=c.rh[st.cyc-1];
    if(r==="ROSC"){if(i!==2) return bad("Rhythm check","There is an organised rhythm on the monitor. Check for a pulse."),true;
      clGo("rhythm check");C.rosc=C.t;clAdd("rosc","ROSC");txOk(`Pulse present: ROSC at ${txFmt(C.t)}.`,{next:"END"});return true;}
    if(r==="PEA"){if(i!==2) return bad("Rhythm check",i===0?"This is an organised rhythm, not VF. It is non-shockable: check for a pulse.":"There is an organised rhythm on the monitor. Check for a pulse before you resume CPR."),true;clBack(st,r);return true;}
    if(r==="Asys"){if(i!==1) return bad("Rhythm check",i===0?"This is asystole, not VF. There is nothing to shock: resume CPR immediately.":"Asystole is a flat line, not an organised rhythm. Resume CPR immediately."),true;clBack(st,r);return true;}
    if(i!==0) return bad("Rhythm check","This is VF: chaotic waves with no organised QRS. It is shockable."),true;
    clGo("rhythm check");st.phase="charge";if(!clKid())st.energy=ccEnergy(c,st.shocks);st.done=false;st.chg=null;st.hd=false;st.hint=false;txSound("ok");txLog(true,"VF recognised");clSay(`VF. ${st.swd==="y"?"We switched, a fresh compressor is on the chest":clManual()?"Back on the chest":"The LUCAS is running again"}. ${clKid()&&!st.shocks?"The LP15 starts at 200 joules. What do you want?":`${st.energy} joules is ${clKid()?"still ":""}selected.`}`);clTop();return true;}
  case "clcharge": {if(st.phase!=="charge"||st.chg!=null) return true;const want=st.energy;
    if(clKid()&&want!==ccEnergy(c,st.shocks)) return bad(`${want} J`,`4 J/kg × ${clK().w} kg = ${ccEnergy(c,st.shocks)} J.`),true;lpCharge(st);return true;}
  case "clclear": clSnap("s"+(st.shocks+1));clStop();st.hd=!P.call.hdn&&st.shocks>0&&clHas("sga")&&clHas("iv")&&clManual()&&!clKid();if(st.hd)P.call.hdn=1;st.warn=false;st.done=false;st.phase="shock";txSound("click");clSay("Clear!","urgent");drawPlayer("[data-tx=clshock]");return true;
  case "clshock": if(st.done)return true;
    if(st.phase==="charge"){txSound("click");clSay(st.chg!=null?"Still charging.":"It isn't charged yet.","warning");return true;}
    if(st.phase==="clear") return bad("Not clear","Compressions are still running. Tell everyone to stand clear before the shock."),true;
    if(st.hd) return bad("Not clear","A crew member is still holding his arm. Look at everyone before you press shock."),true;
    st.shocks++;st.done=true;st.sd=C.t;st.flash=true;clAdd("shock",`Shock ${st.shocks}, ${st.energy} J`);txLog(true,"Shock "+st.shocks);txSound("snap");st.mate="Shock delivered.";drawPlayer();return true;
  case "cltg": if(st.phase!=="cpr"||C.paused) return true;if(t.dataset.v==="time"){clOrder("tm",st,c);return true;}st.tg=st.tg===t.dataset.v?null:t.dataset.v;st.tgn=true;txSound("click");drawPlayer(clTg(st)?".cl-os button":`.cl-tg[data-v="${t.dataset.v}"]`);return true;
  case "clord": clOrder(t.dataset.k,st,c);if(st.phase!=="cpr")C.consoleOpen=false;return true;
  case "clvz": {const p=CC_VEC[st.vk],z=padZ(p,t.dataset.z);if(!z)return true;
    if(!z.ok){st.wrongId=z.id;return bad(z.label,padFar(p,z,st)+padWhy(p,z),z.id==="face"?undefined:"Poor pad placement leads to ineffective defibrillation."),true;}
    st.vplaced[p.id]=z.id;st.wrongId=null;st.hint=false;st.vk++;txSound("snap");if(st.dbq){st.dbq=null;st.mate="Good. Now the other pad.";st.mood="happy";}
    if(st.vk>=CC_VEC.length){st.vec=true;clAdd("vec","Vector change: anterior-posterior pads",{pr:clPr("vec")});txLog(true,"Vector change");if(C.hard){clUpd("vec");st.phase="cpr";}clSay("Pads are anterior-posterior now.","happy");clTop();return true;}
    drawPlayer();return true;}
  case "clvok": st.phase="cpr";st.lo=C.t;clUpd("vec");txSound("click");clTop();return true;
  case "clev": {const ev=clEv(st);if(i!==ev.a) return bad("Not quite",ev.no[i]),true;
    txLog(true,st.evk);txSound("ok");st.hint=false;
    if(st.phase==="event"&&st.evk==="consc"){clStop();st.phase="evchk";clSay(clManual()?"Compressions are off. Checking for a pulse.":"The LUCAS is paused. Checking for a pulse.","neutral");clTop();return true;}
    if(st.phase==="evrosc"){clGo("assessing for ROSC");clAdd("assess","Paused to assess for ROSC: none");st.phase="evres";st.mate=clManual()?"Back on the chest.":"The LUCAS is running again.";st.mood="neutral";txOk(ev.ok,{next:"evres"});return true;}
    if(st.evk==="etco2"){clAdd("co2","EtCO₂ rise to 44 mmHg: CPR continued");st.phase="cpr";clSay("EtCO₂ is 44. CPR continues. We assess at the 2-minute check.","pointing");clTop();return true;}
    clUpd("nmb");clAdd("ket","CPR-induced consciousness: ketamine 1 mg/kg (CCP)");st.settled=true;st.lo=C.t;C.bz=C.rt+CL_BZ;C.bk="ket";const s=CL_TK.ket[3];
    if(P.re){st.mate=s;st.mood="happy";txOk(ev.ok,{next:"cpr"});return true;} // a retry shows the reason on its card
    st.phase="cpr";clSay(s,"happy");clTop();return true;} // no feedback card: the update pops up at once, as for the other updates (user, 2027-01-02)
  case "clmove": if(i!==1) return bad("Plan",clK().move?clK().move.no[i]:i===0?"Rapid movement soon after ROSC may cause re-arrest. Avoid it for up to 10 minutes, and prenotify the hospital.":"Waiting for consciousness delays hospital care. Continue the transport without rapid movement."),true;
    clAdd("move","Hospital prenotified");txOk(`Rapid movement in the first 10 minutes after ROSC may cause re-arrest. ${clKid()?"Keep movement gentle":"Drive smoothly"} and prenotify the hospital.`,{next:"END"});return true;
  case "clho": {const k=st.ho;if(i) return bad("Handover: "+HO_L[k][1].toLowerCase(),hoF(clK().hand.i[k].no[i-1][1])),true;
    txLog(true,"Handover: "+HO_L[k][1].toLowerCase());txSound("ok");st.hint=false;st.ho++;clTop();return true;}
  case "clhok": clAdd("hand","Handover given with IMIST-AMBO");txOk("Handover complete. It matches your record of the call.",{next:"END"});return true;
  }
  return false;
}
function clTop(){drawPlayer();const b=document.querySelector("#player .p-body");if(b)b.scrollTop=0;}
// preview for reviewers: index.html?call=1 or ?call=2 opens the call directly; no saved progress is needed or changed to get there
{const q=(()=>{try{return new URLSearchParams(location.search).get("call")}catch(e){return ""}})();if(/^[12]$/.test(q||"")){
  const u0=isUnlocked,id="cl-"+q;isUnlocked=(c,l)=>l.id===id||u0(c,l);
  addEventListener("load",()=>openLesson(id));
}}
