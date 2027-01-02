/* ============================ CALL 1, GUIDED (user, 2027-01-01: the full call is too complicated for a new learner) ============================
   Two levels of the same call. Guided (C.easy, the default of cl-1 and all that is needed to complete the lesson): the learner assesses the patient, confirms the arrest, chooses the first orders (call.js), decides every rhythm, gives every shock, and after each shock chooses the orders
   for the next 2 minutes (GD_P; the number is not given); the crew carries them out one after the other. No order menu, no 10 s limit on the assessment, the clock waits while a question is open (except the rhythm checks), a wrong answer shows its reason at once. Team leader = the whole call with all orders (call.js), optional.
   How: GD_E = what happens in the CPR of each cycle, one step after the other, with time to read each line (gdRead); "?" = the orders, GD_X = single questions in between. The steps are the same orders (clOrder), questions and events as in the full call.
   Time (user, 2027-01-01): more than 5 s on a rhythm check opens a pop-up (GD_W, gdLate) that explains the risk; the call waits meanwhile, once per check, counted in C.late for the debrief.
   Left out: the steps after ROSC other than cooling. The call ends with the handover (IMIST-AMBO, clhand in call.js). GD_L = decisions listed in the debrief. */
const GD_TL=false; // Team leader is hidden for now (user, 2027-01-01): true brings back the switch on the tablet and the offer in the debrief. Reviewers still reach it with ?call=1&level=2
let gdLead=(()=>{try{return new URLSearchParams(location.search).get("level")==="2"}catch(e){return false}})(); // next run = Team leader (index.html?call=1&level=2 for reviewers)
const gdOn=()=>!!(P&&P.call&&P.call.easy);
/* orders after each shock (user, 2027-01-01): o = [key of gdStep, label, reason if it is wrong or hint if a right one is missing]; the right ones (key set) are in the order in which the crew does them. The screen never says how many are right.
   The timer is always one of them, and compression feedback in every cycle of manual CPR; compressions are never one of them: the crew is back on the chest right after every shock (user, 2027-01-02). ask = crew mate, sum = line in the debrief */
const GD_P={
 1:{ask:"First shock delivered. CPR is running again. What should we do now?",h:"The time, the airway and the quality of CPR.",src:"CPG 2.1 pp.34–37",o:[["tm","Partner: start the 2-minute timer","Who tells you when the next rhythm check is due?"],["sga","Partner: secure the airway with an SGA","Is the airway secured?"],["fb","Feedback on compression quality","Who watches the quality of the compressions?"],
   ["","Pause CPR and check for a pulse","Pulse check: compressions continue straight after the shock. The next check is at 2 minutes."],["","Give adrenaline as soon as access is in","Adrenaline: in a shockable rhythm the first dose is given after the 3rd shock."]],sum:"2-minute timer, SGA, compression feedback. Compressions restart straight after the shock."},
 2:{ask:"Second shock delivered. CPR is running again. What should we do now?",h:"The same start as last time. Then get ready for the drugs.",src:"CPG 2.1 pp.34–37",o:[["tm","Partner: start the 2-minute timer","Who tells you when the next rhythm check is due?"],["fb","Feedback on compression quality","Who watches the quality of the compressions?"],["iv","Partner: insert an IV cannula","What do you need before any drug can be given?"],
   ["","Give the first adrenaline now","Adrenaline: the first dose is given after the 3rd shock. After the 2nd shock was the v2.5 practice."],["","Move the pads: anterior-posterior","Pads: the vector change comes after 3 consecutive shocks with the rhythm still shockable."]],sum:"2-minute timer, compression feedback, IV access."},
 3:{ask:"He's still in VF after three shocks. CPR is running and access is ready.",h:"Timer and feedback first. Then two first doses, and a change for the next shock.",src:"CPG 2.1 pp.34–36",o:[["tm","Partner: start the 2-minute timer","Who tells you when the next rhythm check is due?"],["fb","Feedback on compression quality","Who watches the quality of the compressions?"],["adr","Give adrenaline 1 mg","Which drugs are due after the 3rd shock?"],["amio300","Give amiodarone 300 mg","Which drugs are due after the 3rd shock?"],["vec","Perform a vector change","Three shocks and still VF: what can you change about the pads?"],
   ["","Give amiodarone 150 mg","Amiodarone: the first dose, after the 3rd shock, is 300 mg. 150 mg is the second dose."],["","Apply the LUCAS now","LUCAS: it goes on after 6 minutes of manual compressions. That is one more cycle."]],sum:"2-minute timer, compression feedback, adrenaline 1 mg, amiodarone 300 mg, vector change.",was:"Adrenaline after the 2nd shock.",dsrc:"CPG 2.1 pp.34–36 · Summary p.1"},
 4:{ask:"Shock four delivered. CPR is running, 6 minutes of manual compressions are done.",h:"Timer and feedback again. What replaces manual compressions now?",src:"CPG 2.1 pp.35–37",o:[["tm","Partner: start the 2-minute timer","Who tells you when the next rhythm check is due?"],["fb","Feedback on compression quality","Who watches the compressions until the LUCAS is on?"],["lucas","Apply the LUCAS","6 minutes of manual compressions are done. What takes over?"],
   ["","Give adrenaline 1 mg","Adrenaline: it repeats every 4 minutes. The last dose was given 2 minutes ago."],["","Give amiodarone 150 mg","Amiodarone: the second dose is given after the 5th shock. After the 4th shock was the v2.5 practice."]],sum:"2-minute timer, compression feedback, LUCAS."},
 5:{ask:"Five shocks. The LUCAS is running. The last adrenaline was 4 minutes ago.",h:"Timer first. When was the last adrenaline, and which amiodarone dose comes second?",src:"CPG 2.1 pp.35–36",o:[["tm","Partner: start the 2-minute timer","Who tells you when the next rhythm check is due?"],["adr","Give adrenaline 1 mg","The last adrenaline was 4 minutes ago."],["amio150","Give amiodarone 150 mg","Which drug is due after the 5th shock?"],
   ["","Give amiodarone 300 mg","Amiodarone: 300 mg was the first dose. The second dose is 150 mg."],["","Pause the LUCAS, check for a pulse","Pulse check: compressions continue until the next rhythm check, when the 2-minute timer is up."]],sum:"2-minute timer, adrenaline 1 mg, amiodarone 150 mg.",was:"Amiodarone 150 mg after the 4th shock.",dsrc:"CPG 2.1 pp.35–36 · Summary p.1"}};
/* single questions during a cycle (phase gdx, st.gx; user, 2027-01-01): a = right answer, no = reasons. sw = just before the 2 minutes are over (cycles 1 and 2), son = once the IV access is in, help = the CCP and another AP arrive after the drugs, just before the back plate (user, 2027-01-02), plate = before the pads are moved, gtq = the CCP is there and the LUCAS is on. The CPG gives no page for the change of compressor or the back plate: no source is shown */
const GD_X={
 sw:{t:"Change of compressor",say:"Almost 2 minutes. What about the compressions?",q:"The rhythm check is in a few seconds. What do you tell your team?",o:["Partner, get ready to take over compressions","No change: I can go on for 2 more minutes","Switch now, before the rhythm check"],a:0,no:[null,"Compressions lose depth as the rescuer gets tired, often before the rescuer notices. Change at every rhythm check.","Switching now adds an extra pause. Change during the rhythm check, when compressions are off anyway."],h:"When are compressions off anyway?",sum:"Plan the change of compressor before the 2 minutes are over. Switch during the rhythm check."},
 son:{t:"Family member",say:"Access is in and flushed. His son is here, next to us.",q:"His son is here. What do you ask him?",o:["What happened before he collapsed, and his medical history","Whether he can wait in the next room until we finish","Which hospital he wants his father to go to"],a:0,no:[null,"He saw what happened. Ask him first: his answer can point to a reversible cause.","The destination comes later. His father is in cardiac arrest: look for a reversible cause."],h:"Who can tell you why he arrested?",sum:"Ask the family what happened, to look for a reversible cause."},
 gtq:{t:"Gastric tube",say:"LUCAS is on. The CCP asks for a gastric tube.",q:"The CCP asks for a gastric tube. Can an AP insert it?",o:["Yes: an AP or a CCP, through the SGA","No: only the CCP is allowed to insert it","Yes, but only after he has ROSC"],a:0,no:[null,"That was the v2.5 practice. In v2.6, APs and CCPs should consider a gastric tube.","It is considered during the arrest, once the SGA is in, to reduce the risk of aspiration."],h:"What changed in v2.6 about who considers the gastric tube?",src:"CPG 2.1 p.35",sum:"APs and CCPs should consider a gastric tube via the SGA, to reduce the risk of aspiration.",was:"CCPs should consider it."},
 help:{t:"CPR with the extra help",say:"Help has arrived: a CCP and another AP. Can we switch to continuous compressions, with one ventilation every 6 seconds?",q:"Can the team switch to continuous compressions, with one ventilation every 6 seconds?",o:["Yes: there are enough of us now","No: 30:2 until the LUCAS is on","Yes, but with one ventilation every 3 seconds"],a:0,no:[null,"30:2 is for two rescuers. With enough crew, nobody has to stop compressions to ventilate.","With enough crew, he gets one ventilation every 6 seconds."],h:"Does the one on the chest still have to stop and ventilate?",src:"CPG 2.1 p.37",sum:"With enough crew: continuous compressions, one ventilation every 6 seconds."},
 plate:{t:"LUCAS back plate",say:"The drugs are in. We're about to lift him to place the posterior pad.",q:"He is lifted for the posterior pad. Do you want anything else done at the same time?",o:["Yes: slide the LUCAS back plate under him","No: only the pad, the LUCAS stays in the bag","Yes: apply the complete LUCAS"],a:0,no:[null,"The LUCAS is due in the next cycle. He would have to be lifted a second time.","The LUCAS goes on after 6 minutes of manual compressions. Only the back plate goes in now."],h:"What will you need under his back in the next cycle?",sum:"Place the back plate while he is lifted for the posterior pad. He is lifted only once."}};
/* time limits: [s, title, risk, what to do, source]. The CPG gives the 5 s limit for pauses; the text on the risk is not a quote from it */
const GD_W={
 w_rh:[5,"More than 5 seconds without compressions","While compressions are off, hardly any blood reaches the heart and the brain. The longer the pause, the lower the chance that the next shock works.","Decide one thing only: shockable or not. Then get the compressions back on.","CPG 2.1 pp.34–35 (pauses under 5 seconds)"]};
function gdLate(k,st,C){const w=C.late||(C.late={}),q=k+st.cyc;st.glt=st.glt||{};if(st.glt[q])return;st.glt[q]=1;w[k]=(w[k]||0)+1;P.upd=k;P.updOn=true;txHush();txSound("alert");drawPlayer();}
// fb = the learner watches the compressions and gives the feedback (phase coach, CL_CUE; user, 2027-01-01): once in every cycle of manual compressions, after the tasks of that cycle are done; from cycle 4 the LUCAS compresses
const GD_E={1:["?","sw"],2:["?","sw"],3:["?","swa"],4:["?","gtq","wake","trans","move"],5:["?","co2"]},gdLast=k=>k==="sw"||k==="swa"; // gdLast: waits for the last seconds of the 2 minutes
// instructions of the running cycle: GD_P, or plan in the case (Call 2: two sets in one cycle, st.gp)
const gdP=st=>clK().plan?clK().plan[st.gp||1]:GD_P[st.cyc];
const gdRead=t=>Math.min(7,Math.max(2.4,1.3+String(t||"").replace(/<[^>]*>/g,"").length*.05)); // s to read or hear a line
// LUCAS and the move to the ambulance happen at the end of their task bar
const GD_TK={lucas:{t:"Fitting the LUCAS",d:5,a:"The LUCAS is going on. Compressions continue until it is fitted."},move:{t:"Moving him to the ambulance",d:4,a:"We're moving him to the ambulance now. The LUCAS keeps running."}};
clTkEnd=(k,st)=>gdStep(k,st,rxCase(P.steps[P.i]),1);
function gdStep(k,st,c,now){const C=P.call;
  if(GD_TK[k]&&!now){clTk(k,{...GD_TK[k],go:k});clSay(GD_TK[k].a,"pointing");drawPlayer();return;}
  if(k==="help2"){clAdd("help2","Two more paramedics on scene");txSound("ok");clSay("Help has arrived: two more paramedics.","happy");drawPlayer();return;}
  if(k==="vrate"){clAsk(st,"vrate");return;}
  if(k==="fin"){st.fin=1;clSay("Adrenaline is in and we have a likely cause. CPR continues until the rhythm check at 2 minutes.","happy");drawPlayer("[data-tx=clfin]");return;}
  if(k[0]==="?"){if(k[1])st.gp=+k[1];st.gd="p"+(k[1]||st.cyc);st.pk=[];st.px=[];st.phase="gdq";st.hint=false;clSay(gdP(st).ask,"thinking");clTop();return;}
  if(GD_X[k]){if(k==="help")clCcp();st.gx=k;st.phase="gdx";st.hint=false;if(st.ord)delete st.ord.gdx;txSound("click");clSay(GD_X[k].say,"thinking");clTop();return;}
  if(k==="swa"){clOrder("switch",st,c);return;}
  if(k==="go") return;
  if(k==="wake"){clEvStart(st,"consc");return;}
  if(k==="co2"){clEvStart(st,"etco2");return;}
  if(k==="move"){clMove(st);clSay("He's in the ambulance and we're moving. The LUCAS kept running.","pointing");drawPlayer();return;}
  clOrder(k,st,c);}
// phase lift (user, 2027-01-02): once both pad positions are decided, his picture of the crew lifting him (crew-lift, povKey "lift") while the back plate and the posterior pad go in; compressions are off for GD_LIFT s (under the 5 s limit)
const GD_LIFT=4.4;
function gdLive(st,c,C,set){
  if(st.phase==="lift"&&C.rt-st.l0>=GD_LIFT){clGo("back plate and posterior pad");clAdd("plate","LUCAS back plate and posterior pad in place");st.phase="cpr";st.lo=C.t;st.gw=1;txSound("ok");clSay("Back plate and pads are in place. Back on the chest.","happy");clUpd("vec");clTop();return;}
  if(st.phase!=="cpr"){st.gw=1;const q=st.phase+st.cyc;if(st.gq!==q){st.gq=q;st.g0=C.rt;}const d=C.rt-st.g0;
    if(st.phase==="check"){st.warn=true;if(d>GD_W.w_rh[0]){gdLate("w_rh",st,C);if(P.upd)return;}}
    return GD0.live(st,c,C,set);}
  if(st.gc!==st.cyc){st.gc=st.cyc;st.gl=[...((clK().gde||GD_E)[st.cyc]||[])];st.gw=1;}
  if(st.gw){st.gw=0;st.gn=C.rt+gdRead(st.mate);}
  const e=C.t-st.cs;if(st.tm&&document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}
  const co=clCo2(C,st);if(co!=null){set("mv-co2",String(co));set("mv-co2s",String(co));}
  if(st.fin) return;
  if(clIns()!=null||clTkOn()){ // a task is being done: the next step waits
   st.gn=C.rt+1.5;st.gi=1;return;}
  if(st.gi){st.gi=0;st.gn=C.rt+gdRead(st.mate);} // the line after the task
  if(C.rt<st.gn) return;
  if(gdLast(st.gl[0])&&e<105) return;
  if(st.gl.length){gdStep(st.gl.shift(),st,c);if(st.phase==="cpr") st.gn=C.rt+gdRead(st.mate);return;}
  if(e>=CL_CYC&&st.gr!==st.cyc){st.gr=st.cyc;clSay("That's 2 minutes. Ready for the rhythm check.","pointing");drawPlayer("[data-tx=clchk]");}}
const gdScene=(st,mid,main)=>`${povScene(st)}<div class="pv-top">${mid}</div><div class="pv-gap"></div>${st.phase==="cpr"?clTkH():""}${main?`<div class="pv-main">${main}</div>`:""}`;
const gdMate=st=>`<div class="mate cl-mate" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
function gdPlan(st){const p=gdP(st);return rxHead(p.t||`After shock ${st.shocks}: your instructions`)+clPick(st,p.o,"gdq",st.gd)+`<div class="src">Source: ${p.src}</div>`;}
function gdAsk(st){const x=GD_X[st.gx];return rxHead(x.q)+clOpts(st,"gdx",x.o)+(x.src?`<div class="src">Source: ${x.src}</div>`:"");}
function gdBody(st,c){const C=P.call,ph=st.phase,mon=clMonHTML(st,c);
  if(C.paused) return GD0.body(st,c);
  if(ph==="gdq") return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}${clCnt(st)}</div>`,gdPlan(st));
  if(ph==="gdx") return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}${clCnt(st)}</div>`,gdAsk(st));
  if(ph==="lift") return GD0.body(st,c).replace('<div class="pv-gap"></div>',m=>m+clTkCss("Placing back plate and pad",GD_LIFT*1000));
  if(ph==="cpr"){const e=Math.min(C.t-st.cs,CL_CYC);return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}<div class="cl-row">${st.tm?clDial("clcyc",e/CL_CYC,`CPR cycle ${st.cyc}<small>of 2:00</small>`,"",txFmt(e).slice(1)):`<div class="cl-off idle"><span>Compressions running</span></div>`}<button class="cl-pz" data-tx="clpz" aria-label="Pause the clock">Pause call</button></div>${clCnt(st)}</div>`);}
  return GD0.body(st,c);}
/* the decisions: [title, which wrong decisions count (key of clDbt, or the button), v2.6, v2.5 (only when the course documents the change), source] */
const GD_L=()=>{if(clKid())return gdKid();const U=CL_UPD,x=k=>[GD_X[k].t,new RegExp("^gx"+k),GD_X[k].sum,GD_X[k].was||"",GD_X[k].was?CL_UPD.gt.src:GD_X[k].src||""],p=n=>["After shock "+n,new RegExp("^gdp"+n),GD_P[n].sum,GD_P[n].was||"",GD_P[n].dsrc||GD_P[n].src];return [
 ["Initial check",/^ck/,"No response, airway open, only gasps: cardiac arrest.","",""], // no source: its CPG page is not confirmed
 ["First instructions",/^first/,clK().first.sum,"",clK().first.src],
 ["Pad position",/^pad/,"Anterior pad below the right clavicle, lateral pad on the left mid-axillary line just under the armpit.","","CPG 2.1 p.34 · ERC Guidelines 2025 Adult ALS p.19"],
 ["Rhythm checks and shocks",/^rh|^clshock$/,"VF is shockable. Charge during compressions, everyone clear, then shock.","","CPG 2.1 pp.34–36"],
 p(1),["Compression feedback",/^fb/,"100–120 compressions per minute, pushed deep enough, with full recoil every time.","","CPG 2.1–2.2 · Summary p.1"],x("sw"),p(2),x("son"),["Reversible cause",/^cause/,"Chest pain for an hour and a stent: suspected MI, coronary thrombosis.","",""],p(3),x("help"),x("plate"),
 ["Vector change",/^vpad/,U.vec.now,U.vec.was,U.vec.src],
 p(4),x("gtq"),
 ["Transport plan",/^trans/,U.trans.now+" "+clK().trans.own,"",U.trans.src],
 [U.nmb.t,/^consc|^nmb|^evrosc/,U.nmb.now,"",U.nmb.src],
 p(5),
 ["Sudden rise in EtCO₂",/^etco2/,"Possible ROSC: continue CPR and assess at the next rhythm check, when the 2-minute timer is up.","","CPG 2.1 p.35"],
 [U.ice.t,/^ice/,U.ice.now,U.ice.was,U.ice.src],
 ["Handover",/^hand/,"IMIST-AMBO: "+HO_L.map(x=>x[1].toLowerCase()).join("; ")+".","",""]];};
// Call 2 (user, 2027-01-02): ends after the first adrenaline and the reversible cause
const gdKid=()=>{const c=clK(),R=c.rs,w=clMg("adr");return [
 ["Initial check",/^ck/,"No response, airway open, only gasps, no pulse: cardiac arrest.","",""],
 ["First instructions",/^first/,c.first.sum,"",c.first.src],
 ["When the BVM is ready",/^bvmq/,"Give 5 ventilations, then continue CPR at 15:2.","",c.bvmq.src],
 ["After the 5 ventilations",/^next/,c.next.sum,"",c.next.src],
 ["Weight",/^wt/,"Use the actual weight from a parent or caregiver. An age-based formula is only for when it isn't available.","",R.wt],
 ["Pad position",/^pad/,"Under 25 kg, anterior-posterior is the first choice.","",R.pad],
 ["Rhythm check",/^rh/,"An organised rhythm without a pulse is PEA: non-shockable. CPR resumes at once.","",R.rh],
 [c.plan[1].t,/^gdp1/,c.plan[1].sum,"",c.plan[1].src],
 ["SGA size",/^sz/,"Size 2 for 17.5 kg.","",R.sz],
 [CL_UPD.kvent.t,/^vr/,c.rate.o[c.rate.a]+".",CL_UPD.kvent.was,CL_UPD.kvent.src],
 ["Compression feedback",/^fb/,"100–120 compressions per minute, pushed deep enough, with full recoil every time.","",R.fb],
 [c.plan[2].t,/^gdp2/,c.plan[2].sum,"",c.plan[2].src],
 ["Adrenaline dose",/^doseadr/,`0.01 mg/kg × ${c.w} kg = ${w} mg (${+(w*10).toFixed(2)} ml of 1:10,000).`,"",R.adr],
 ["Reversible cause",/^cause/,"Heart tablets missing at home: suspected toxins.","",""]];};
const gdTime=()=>{const w=P.call.late||{},L=[["w_rh","Rhythm decided within 5 seconds",clKid()?1:6]];
  return rxHead("Your time")+`<div class="cl-due gd-t">${L.map(([k,t,n])=>{const ok=n-(w[k]||0);return `<div class="${ok===n?"ok":"pr"}">${ok===n?I.check:I.warn}<b>${t}</b><span></span><em>${ok} / ${n}</em></div>`;}).join("")}${gdAdr()}</div>`;};
// Call 2: time from the rhythm check to the first adrenaline, for information
const gdAdr=()=>{const L=P.call.log,r=L.find(e=>e.k==="rhy"),a=L.find(e=>e.k==="adr");return clKid()&&r&&a?`<div class="ok">${I.check}<b>First adrenaline after the rhythm check</b><span>as soon as access is in</span><em>${txFmt(a.t-r.t)}</em></div>`:"";};
function gdDeb(){const E=P.call.err,L=GD_L().map(r=>({r,no:E.some(e=>r[1].test(e.d||e.tx||""))})),n=L.filter(x=>!x.no).length;
  return `<div class="cl-main ${n===L.length?"ok":"pr"}">${n===L.length?I.check:I.warn}<div><h3>${n} of ${L.length} decisions right the first time</h3><p>${clKid()?`The scenario ends here. CPR continues: rhythm check every 2 minutes, adrenaline every 4 minutes.`:`${clK().pt.name} has ROSC after ${clN("shock")} shocks and is on the way to hospital.`}</p></div></div>${gdTime()}${rxHead("Your decisions")}
  <ol class="gd-l">${L.map(({r,no},i)=>`<li class="${no?"no":"ok"}"><b class="n">${no?i+1:I.check}</b><div><h4>${r[0]}${no?" <small>needed another try</small>":""}</h4>${r[3]?`<p class="was"><b>v2.5</b> ${r[3]}</p>`:""}<p>${r[3]?"<b>Now</b> ":""}${r[2]}</p>${r[4]?`<div class="src">Source: ${r[4]}</div>`:""}</div></li>`).join("")}</ol>${clK().also?`<div class="info">${clK().also}</div>`:""}
  ${GD_TL?`<div class="gd-next"><h4>Team leader level (optional)</h4><p>The same call without a list to choose from: you give every instruction at the right time, and the handover at the end.</p><button class="btn ghost" data-tx="gdlead">Start Team leader</button></div>`:""}`;}
const GD0={live:clLive,rate:clRate,click:clClick,evgo:clEvGo,go:txGo,body:TXS.cllive.body,foot:TXS.cllive.foot,hint:TXS.cllive.hint};
{const B=TXS.clbrief,bi=B.init,bf=B.foot,bh=B.hint,D=TXS.cldeb,di=D.init,db=D.body,df=D.foot,ig=TXS.ccice.body;
 clLive=(st,c,C,set)=>C.easy&&!P.re?gdLive(st,c,C,set):GD0.live(st,c,C,set);
 clRate=function(st,c){if(!gdOn()||!st||st.tag!=="cllive") return GD0.rate(st,c);const p=st.phase;
  if(["size","vrate","dose","gdq","gdx","cause","coach","crew","trans","vecpads","event","event2"].includes(p)) return 0; // the clock waits while a question is open
  if(p!=="cpr"||!st.tm||clKid()) return 1;const e=P.call.t-st.cs;if(st.gl&&gdLast(st.gl[0])&&P.call.rt>=(st.gn||0)&&clIns()==null) return e<105?40:0;return st.gl&&st.gl.length||P.call.rt<(st.gn||0)||clIns()!=null?e<108?4:0:40;};
 clEvGo=function(st){const p=st.phase;GD0.evgo(st);if(!gdOn()||p!=="evchk") return; // no pulse: the crew resumes
  clGo("assessing for ROSC");clAdd("assess","Paused to assess for ROSC: none");st.phase="evres";st.evw=null;clSay("No pulse, so this is not ROSC. The LUCAS is running again.","warning");clTop();};
 txGo=function(n){if(gdOn()&&P.sx.tag==="ccice"&&n==="temp"){if(!P.call.upd.ice){clUpd("ice");P.updOn=true;P.sx.fb={ok:true,msg:"Ice packs are in place.",next:"temp"};drawPlayer();return;}clAdd("ice","Ice packs to the axillae and groin");n="END";}return GD0.go(n);};
 clClick=function(t,st){const a=t.dataset.tx,C=P.call;
  if(a==="gdlead"){const id=P.l.id;if(!S.done[id]){S.done[id]=true;save();}gdLead=true;closeLesson();openLesson(id);gdLead=false;return true;}
  if(a==="gdlv"){C.easy=t.dataset.v==="1";txSound("click");drawPlayer(`[data-tx=gdlv][data-v="${t.dataset.v}"]`);return true;}
  if(!C.easy||P.re) return GD0.click(t,st);
  if(a==="clacc") P.steps=P.steps.filter(s=>s.stage!=="ccrosc");
  if(a==="clfin"){txSound("click");txEndStage();return true;}
  if(a==="gdgo"){if(st.phase==="cpr"){st.gn=0;if(clTkOn())C.tk.s-=99;if(C.bz!=null)C.bz=C.rt;if(C.ins!=null)C.ins=99;txSound("click");}return true;}
  if(a==="gdq"){const i=+t.dataset.i,k=st.pk.indexOf(i);if(k>=0)st.pk.splice(k,1);else st.pk.push(i);txSound("click");drawPlayer(`[data-tx=gdq][data-i="${i}"]`);return true;}
  if(a==="gdok"){const p=gdP(st),T=p.t||"After shock "+st.shocks,no=st.pk.filter(i=>!p.o[i][0]);if(!st.pk.length) return true;const ms=p.o.findIndex((x,i)=>x[0]&&!st.pk.includes(i));
   if(no.length||ms>=0){st.px.push(...no);st.pk=st.pk.filter(i=>p.o[i][0]);return txErr(T,[...no.map(i=>p.o[i][2]),ms>=0?`${no.length?"Something is also missing":"Right so far, but something is missing"}: ${p.o[ms][2].replace(/^[A-Z](?=[a-z])/,x=>x.toLowerCase())}`:""].filter(Boolean).join(" "),undefined,{always:true,src:p.src}),true;}
   st.phase="cpr";st.hint=false;txLog(true,T);st.gl.unshift(...p.o.filter(x=>x[0]).flatMap(x=>x[0]==="vec"?["help","plate","vec"]:x[0]==="iv"&&!clKid()?["iv","son"]:x[0]==="sga"&&clKid()?["sga","vrate"]:[x[0]]));gdStep(st.gl.shift(),st,rxCase(P.steps[P.i]));st.gw=1;if(st.phase==="cpr")clTop();return true;}
  if(a==="gdx"){const x=GD_X[st.gx],i=+t.dataset.i;if(i!==x.a) return txErr(x.t,x.no[i],undefined,{always:true,src:x.src}),true;
   txLog(true,x.t);txSound("ok");st.hint=false;st.phase="cpr";const k=st.gx;if(k==="help"){C.full=1;clAdd("crew",clK().crew.log);clSay(clK().crew.say,"happy");st.gw=1;clTop();return true;}clOrder(k==="sw"?"switch":k==="son"?"cause":k==="gtq"?"gt":"prep",st,rxCase(P.steps[P.i]));if(k==="plate"){Object.assign(C.tk,{t:"Getting the back plate ready",e:"Back plate ready",a:"I'm getting the back plate. It goes in together with the posterior pad.",z:"The back plate is ready beside him."});clSay(C.tk.a,"pointing");}st.gw=1;clTop();return true;}
  if(a==="clvok"){clStop();st.phase="lift";st.l0=C.rt;C.tk=null;txSound("click");clSay("Pause compressions. Lifting him now: back plate and posterior pad.","pointing");clTop();return true;}
  if(a==="clvz"){const y=GD0.click(t,st);if(st.vk>=CC_VEC.length){C.tk=null;clSay("The positions are clear. We're ready to lift him.","happy");}return y;}
  if(a==="clrh"&&rxCase(P.steps[P.i]).rh[st.cyc-1]==="ROSC"&&t.dataset.i==="2") C.mon={rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64"};
  return GD0.click(t,st);};
 B.init=(st,c)=>{bi(st,c);P.call.easy=P.l.id==="cl-2"||P.l.id==="cl-1"&&!clAgain&&!gdLead;if(P.l.id==="cl-1"&&gdLead){const u=new URLSearchParams(location.search);if(u.get("level"))gdLead=false;}};
 B.hint=(c,st)=>gdOn()&&st.phase!=="assess"&&!st.conf?"":bh(c,st);
 B.foot=(st,c)=>{if(st.phase==="call"&&!st.cfs&&/^cl-[12]$/.test(P.l.id)&&!P.call.hard){const e=P.call.easy;if(!GD_TL&&e) return `<span class="nofoot"></span>`;
   return `<div class="gd-lv">${GD_TL&&(S.done["cl-1"]||!e)?`<div class="seg" role="group" aria-label="Level">${[["1","Guided"],["2","Team leader"]].map(([v,l])=>`<button class="segb" data-tx="gdlv" data-v="${v}" aria-pressed="${e===(v==="1")}">${l}</button>`).join("")}</div>`:""}<p class="sub">${e?"Guided: decide each rhythm within 5 seconds. After each shock, instruct the team.":"Team leader: you give every instruction. Accept the call to start."}</p></div>`;}
  return bf(st,c);};
 TXS.cllive.body=(st,c)=>gdOn()&&!P.re?gdBody(st,c):GD0.body(st,c);
 TXS.cllive.hint=(c,st)=>!gdOn()?GD0.hint(c,st):st.phase==="gdq"?gdP(st).h:st.phase==="gdx"?GD_X[st.gx].h:st.phase==="cpr"?"":GD0.hint(c,st);
 TXS.cllive.foot=(st,c)=>{if(!gdOn()||P.re||P.call.paused) return GD0.foot(st,c);
  if(st.fin) return `<button class="btn wide" data-tx="clfin">Continue to the debrief</button>`;
  if(st.phase==="cpr") return st.gr===st.cyc?`<button class="btn wide" data-tx="clchk">Stop for rhythm check</button>`:`<button class="btn ghost wide" data-tx="gdgo">Skip ahead</button>`;
  if(st.phase==="lift") return `<button class="btn wide" disabled>Resuming CPR</button>`;
  return st.phase==="gdq"?clPickBtn(st,"gdok"):GD0.foot(st,c);};
 D.init=(st,c)=>{if(gdOn())st.tag="cldeb";else di(st,c);};
 D.body=(st,c)=>gdOn()?gdDeb():db(st,c);
 D.foot=(st,c)=>gdOn()?`<button class="btn wide" data-tx="intro-go">Finish</button>`:df(st,c);}
// the time pop-ups use the card of the updates (P.upd): the call waits until Continue
{const U=updHTML;updHTML=function(){const w=P&&P.upd&&GD_W[P.upd];return !w?U():`<div class="upd-w"><div class="upd late" role="alertdialog" aria-modal="true" aria-labelledby="updt" aria-describedby="updd"><span class="upd-tag">${I.warn}Time</span><h3 id="updt">${w[1]}</h3><div id="updd"><p><b>Risk:</b> ${w[2]}</p><p><b>Next time:</b> ${w[3]}</p></div>${w[4]?`<div class="src">Source: ${w[4]}</div>`:""}<button class="btn wide" data-tx="updok">Continue</button></div></div>`;};}
