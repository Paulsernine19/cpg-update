/* ============================ CALL 1, GUIDED (user, 2027-01-01: the full call is too complicated for a new learner) ============================
   Two levels of the same call. Guided (C.easy, the default of cl-1 and all that is needed to complete the lesson): the learner assesses the patient, decides every rhythm, gives every shock, and after each shock chooses three orders out of five
   for the next 2 minutes (GD_P; user, 2027-01-01); the crew carries them out one after the other. No order menu, no 10 s limit on the assessment, the clock waits while a question is open (except the rhythm checks and the five orders), a wrong answer shows its reason at once. Team leader = the whole call with all orders (call.js), optional.
   How: GD_E = what happens in the CPR of each cycle, one step after the other, with time to read each line (gdRead); "?" = the five orders. The steps are the same orders (clOrder), questions and events as in the full call.
   Time (user, 2027-01-01): more than 5 s on a rhythm check, more than 5 s before the first order is chosen and more than 30 s until the orders are given each open a pop-up (GD_W, gdLate) that explains the risk; the call waits meanwhile, once per check or question, counted in C.late for the debrief.
   Left out: the steps after ROSC other than cooling, and the handover. GD_L = decisions listed in the debrief. */
let gdLead=(()=>{try{return new URLSearchParams(location.search).get("level")==="2"}catch(e){return false}})(); // next run = Team leader (index.html?call=1&level=2 for reviewers)
const gdOn=()=>!!(P&&P.call&&P.call.easy);
/* orders after each shock: o = [key of gdStep, label, reason if it is wrong]; three are right, the order here is the order in which the crew does them. ask = crew mate, sum = line in the debrief */
const GD_P={
 1:{ask:"CPR is running. What do you want us to do?",h:"Time the cycle, check the quality of CPR, then the airway.",src:"CPG 2.1 pp.34–37",o:[["tm","Start the 2-minute timer"],["fb","Give feedback on compressions"],["sga","Secure the airway with an SGA"],
   ["","Get IV access, give adrenaline","Adrenaline: in a shockable rhythm the first dose is given after the 3rd shock. The airway comes first now."],["","Recheck the rhythm straight away","Rhythm: compressions restart straight after the shock. The next rhythm check is at 2 minutes."]],sum:"2-minute timer, compression feedback, SGA."},
 2:{ask:"Still VF after two shocks. What do you want done now?",h:"Get ready for the drugs, and ask why he arrested.",src:"CPG 2.1 pp.34–37",o:[["iv","Get IV or IO access"],["son","Look for a reversible cause"],["switch","Plan the compressor change"],
   ["","Give the first adrenaline now","Adrenaline: the first dose is given after the 3rd shock. After the 2nd shock was the v2.5 practice."],["","Move the pads: anterior-posterior","Pads: the vector change comes after 3 consecutive shocks with the rhythm still shockable."]],sum:"IV or IO access, reversible cause, compressor change at the next check."},
 3:{ask:"He's still in VF after three shocks. Access is ready.",h:"Three shocks: two first doses, and a change for the next shock.",src:"CPG 2.1 pp.34–36",o:[["adr","Give adrenaline 1 mg"],["amio300","Give amiodarone 300 mg"],["vec","Move the pads: anterior-posterior"],
   ["","Give amiodarone 150 mg","Amiodarone: the first dose, after the 3rd shock, is 300 mg. 150 mg is the second dose."],["","Apply the LUCAS now","LUCAS: it goes on after 6 minutes of manual compressions. That is one more cycle."]],sum:"Adrenaline 1 mg, amiodarone 300 mg, vector change.",was:"Adrenaline after the 2nd shock.",dsrc:"CPG 2.1 pp.34–36 · Summary p.1"},
 4:{ask:"More crew and the CCP are here. Six minutes of CPR done. What now?",h:"With enough crew, nobody has to stop compressions to ventilate. Which drug is due only after shock 5?",src:"CPG 2.1 pp.35–37 · Staff Circular AS/SC 26-85",o:[["full","One ventilation every 6 seconds"],["lucas","Apply the LUCAS"],["go","Move him to the ambulance"], // moved after the LUCAS and the CPR-induced consciousness (step "move")
   ["","Keep 30:2 until the LUCAS is on","30:2 is for two rescuers. With enough crew, nobody has to stop compressions to ventilate."],["","Give amiodarone 150 mg","Amiodarone: the second dose is given after the 5th shock. After the 4th shock was the v2.5 practice."]],sum:"Continuous compressions with one ventilation every 6 seconds, LUCAS, move to the ambulance."},
 5:{ask:"Five shocks. The last adrenaline was 4 minutes ago.",h:"Which amiodarone dose comes second? What could show ROSC during CPR?",src:"CPG 2.1 pp.35–36",o:[["adr","Give adrenaline 1 mg"],["amio150","Give amiodarone 150 mg"],["co2w","Watch the EtCO₂ for a sudden rise"],
   ["","Give amiodarone 300 mg","Amiodarone: 300 mg was the first dose. The second dose is 150 mg."],["","Pause the LUCAS, check for a pulse","Pulse check: compressions continue until the next rhythm check, unless there are signs of ROSC."]],sum:"Adrenaline 1 mg, amiodarone 150 mg, watch the EtCO₂.",was:"Amiodarone 150 mg after the 4th shock.",dsrc:"CPG 2.1 pp.35–36 · Summary p.1"}};
/* time limits: [s, title, risk, what to do, source]. The CPG gives the 5 s limit for pauses; the texts on risk and teamwork are not quotes from it, so they carry no CPG page */
const GD_W={
 w_rh:[5,"More than 5 seconds without compressions","While compressions are off, hardly any blood reaches the heart and the brain. The longer the pause, the lower the chance that the next shock works.","Decide one thing only: shockable or not. Then get the compressions back on.","CPG 2.1 pp.34–35 (pauses under 5 seconds)"],
 w_st:[5,"Your crew is waiting for an order","CPR is running, but nobody has the next task. Without clear orders, the crew waits or two people do the same job, and the airway, access and drugs come late.","Start with the most urgent task, then give each crew member one clear task."],
 w_all:[30,"30 seconds gone, and the orders are not complete","One CPR cycle is only 2 minutes, and time is easily misjudged in a cardiac arrest. Late orders mean late treatment, and a longer pause at the next rhythm check because nothing is ready.","Plan the next cycle before the shock, hand out the tasks at once, and keep an eye on the timer."]};
function gdLate(k,st,C){const w=C.late||(C.late={}),q=k+st.cyc;st.glt=st.glt||{};if(st.glt[q])return;st.glt[q]=1;w[k]=(w[k]||0)+1;P.upd=k;P.updOn=true;txHush();txSound("alert");drawPlayer();}
const GD_E={1:["?"],2:["tm","?","gt"],3:["tm","?","trans","prep"],4:["tm","?","wake","move"],5:["tm","?","co2"]};
const gdRead=t=>Math.min(7,Math.max(2.4,1.3+String(t||"").replace(/<[^>]*>/g,"").length*.05)); // s to read or hear a line
function gdStep(k,st,c){const C=P.call;
  if(k==="?"){st.gd="p"+st.cyc;st.pk=[];st.px=[];st.ps=0;st.phase="gdq";st.hint=false;clSay(GD_P[st.cyc].ask,"thinking");clTop();return;}
  if(k==="fb"){st.fbd=st.cyc;clAdd("fb","Compression feedback given");txSound("ok");clSay("Rate 110, with full recoil every time. I'll keep it there.","happy",1);return;}
  if(k==="son"){clAdd("cause",clK().cause.log);clSay("His son says he had chest pain for an hour, then he collapsed. It points to his heart.","thinking");return;}
  if(k==="full"){C.full=1;clAdd("crew",clK().crew.log);txSound("ok");clSay(clK().crew.say,"happy");drawPlayer();return;}
  if(k==="co2w"){clSay("The EtCO₂ is on the screen. I'm watching it.","neutral");return;}
  if(k==="go") return;
  if(k==="wake"){clEvStart(st,"consc");return;}
  if(k==="co2"){clEvStart(st,"etco2");return;}
  if(k==="move"){clMove(st);clSay("He's in the ambulance and we're moving. The LUCAS kept running.","pointing");drawPlayer();return;}
  clOrder(k,st,c);}
function gdLive(st,c,C,set){
  if(st.phase!=="cpr"){st.gw=1;const q=st.phase+st.cyc;if(st.gq!==q){st.gq=q;st.g0=C.rt;}const d=C.rt-st.g0;
    if(st.phase==="check"){st.warn=true;if(d>GD_W.w_rh[0]){gdLate("w_rh",st,C);if(P.upd)return;}}
    if(st.phase==="gdq"){const e=document.getElementById("gdsec");if(e){e.textContent=Math.floor(d)+" s";e.classList.toggle("over",d>GD_W.w_all[0]);}
      if(d>GD_W.w_all[0])gdLate("w_all",st,C);else if(d>GD_W.w_st[0]&&!st.pk.length&&!st.px.length&&!st.ps)gdLate("w_st",st,C);if(P.upd)return;}
    return GD0.live(st,c,C,set);}
  if(st.gc!==st.cyc){st.gc=st.cyc;st.gl=[...(GD_E[st.cyc]||[])];st.gw=1;}
  if(st.gw){st.gw=0;st.gn=C.rt+gdRead(st.mate);}
  const e=C.t-st.cs;if(st.tm&&document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}
  const co=clCo2(C,st);if(co!=null){set("mv-co2",String(co));set("mv-co2s",String(co));}
  if(clIns()!=null){st.gn=C.rt+1.5;st.gi=1;return;}
  if(st.gi){st.gi=0;st.gn=C.rt+gdRead(st.mate);} // the line after the SGA check
  if(C.rt<st.gn) return;
  if(st.gl.length){gdStep(st.gl.shift(),st,c);if(st.phase==="cpr") st.gn=C.rt+gdRead(st.mate);return;}
  if(e>=CL_CYC&&st.gr!==st.cyc){st.gr=st.cyc;if(clHas("co2"))drawPlayer();else{clSay("That's 2 minutes. Ready for the rhythm check.","pointing");drawPlayer("[data-tx=clchk]");}}}
const gdScene=(st,mid,main)=>`${povScene(st)}<div class="pv-top">${mid}</div><div class="pv-gap"></div>${main?`<div class="pv-main">${main}</div>`:""}`;
const gdMate=st=>`<div class="mate cl-mate" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
function gdPlan(st){const p=GD_P[st.cyc],O=st.ord||(st.ord={}),o=O[st.gd]||(O[st.gd]=txShuffle(p.o.map((_,i)=>i))),full=st.pk.length>=3;
  return rxHead(`After shock ${st.shocks}: give three orders <span class="gd-sec" id="gdsec" aria-hidden="true">${Math.floor(st.gq==="gdq"+st.cyc?P.call.rt-st.g0:0)} s</span>`)+`<div class="opts gd-p" role="group" aria-label="Orders, choose three">${o.map(i=>{const on=st.pk.includes(i),no=st.px.includes(i);return `<button class="opt${on?" on":""}${no?" no":""}" data-tx="gdq" data-i="${i}" aria-pressed="${on}" ${no||full&&!on?"disabled":""}><span class="k">${on?I.check:no?I.x:""}</span>${p.o[i][1]}</button>`;}).join("")}</div><div class="src">Source: ${p.src}</div>`;}
function gdBody(st,c){const C=P.call,ph=st.phase,mon=clMonHTML(st,c);
  if(C.paused) return GD0.body(st,c);
  if(ph==="gdq") return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}</div>`,gdPlan(st));
  if(ph==="cpr"){const e=Math.min(C.t-st.cs,CL_CYC);return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}<div class="cl-row">${st.tm?clDial("clcyc",e/CL_CYC,`CPR cycle ${st.cyc}<small>of 2:00</small>`,"",txFmt(e).slice(1)):`<div class="cl-off idle"><span>Compressions running</span></div>`}<button class="cl-pz" data-tx="clpz" aria-label="Pause the clock">Pause call</button></div></div>`);}
  return GD0.body(st,c);}
/* the decisions: [title, which wrong decisions count (key of clDbt, or the button), v2.6, v2.5 (only when the course documents the change), source] */
const GD_L=()=>{const U=CL_UPD,p=n=>["After shock "+n,new RegExp("^gdp"+n),GD_P[n].sum,GD_P[n].was||"",GD_P[n].dsrc||GD_P[n].src];return [
 ["Initial check",/^ck/,"No response, airway open, only gasps: cardiac arrest.","",""], // no source: its CPG page is not confirmed
 ["Pad position",/^pad/,"Anterior pad below the right clavicle, lateral pad on the left mid-axillary line just under the armpit.","","CPG 2.1 p.34 · ERC Guidelines 2025 Adult ALS p.19"],
 ["Rhythm checks and shocks",/^rh|^clshock$/,"VF is shockable. Charge during compressions, everyone clear, then shock.","","CPG 2.1 pp.34–36"],
 p(1),p(2),p(3),
 ["Vector change",/^vpad/,U.vec.now,U.vec.was,U.vec.src],
 ["Transport plan",/^trans/,U.trans.now+" "+clK().trans.own,"",U.trans.src],
 p(4),
 [U.nmb.t,/^consc|^nmb|^evrosc/,U.nmb.now,"",U.nmb.src],
 p(5),
 ["Sudden rise in EtCO₂",/^etco2/,"Possible ROSC: check the rhythm and pulse.","","CPG 2.1 p.35"],
 [U.ice.t,/^ice/,U.ice.now,U.ice.was,U.ice.src]];};
const gdTime=()=>{const w=P.call.late||{},L=[["w_rh","Rhythm decided within 5 seconds",6],["w_st","First order chosen within 5 seconds",5],["w_all","All orders given within 30 seconds",5]];
  return rxHead("Your time")+`<div class="cl-due gd-t">${L.map(([k,t,n])=>{const ok=n-(w[k]||0);return `<div class="${ok===n?"ok":"pr"}">${ok===n?I.check:I.warn}<b>${t}</b><span></span><em>${ok} / ${n}</em></div>`;}).join("")}</div>`;};
function gdDeb(){const E=P.call.err,L=GD_L().map(r=>({r,no:E.some(e=>r[1].test(e.d||e.tx||""))})),n=L.filter(x=>!x.no).length,g=CL_UPD.gt;
  return `<div class="cl-main ${n===L.length?"ok":"pr"}">${n===L.length?I.check:I.warn}<div><h3>${n} of ${L.length} decisions right the first time</h3><p>${clK().pt.name} has ROSC after ${clN("shock")} shocks and is on the way to hospital.</p></div></div>${gdTime()}${rxHead("Your decisions")}
  <ol class="gd-l">${L.map(({r,no},i)=>`<li class="${no?"no":"ok"}"><b class="n">${no?i+1:I.check}</b><div><h4>${r[0]}${no?" <small>needed another try</small>":""}</h4>${r[3]?`<p class="was"><b>v2.5</b> ${r[3]}</p>`:""}<p>${r[3]?"<b>Now</b> ":""}${r[2]}</p>${r[4]?`<div class="src">Source: ${r[4]}</div>`:""}</div></li>`).join("")}</ol>
  <div class="info"><b>Done by the crew: gastric tube via the SGA.</b> ${g.now} Source: ${g.src}</div>
  <div class="gd-next"><h4>Team leader level (optional)</h4><p>The same call without a list to choose from: you give every order at the right time, and the handover at the end.</p><button class="btn ghost" data-tx="gdlead">Start Team leader</button></div>`;}
const GD0={live:clLive,rate:clRate,click:clClick,evgo:clEvGo,go:txGo,body:TXS.cllive.body,foot:TXS.cllive.foot,hint:TXS.cllive.hint};
{const B=TXS.clbrief,bi=B.init,bb=B.body,bf=B.foot,bh=B.hint,D=TXS.cldeb,di=D.init,db=D.body,df=D.foot,ig=TXS.ccice.body;
 clLive=(st,c,C,set)=>C.easy&&!P.re?gdLive(st,c,C,set):GD0.live(st,c,C,set);
 clRate=function(st,c){if(!gdOn()||!st||st.tag!=="cllive") return GD0.rate(st,c);const p=st.phase;
  if(["crew","trans","vecpads","event","event2"].includes(p)) return 0; // the clock waits while a question is open
  if(p!=="cpr"||!st.tm) return 1;const e=P.call.t-st.cs;return st.gl&&st.gl.length||P.call.rt<(st.gn||0)||clIns()!=null?e<108?4:0:40;};
 clEvGo=function(st){const p=st.phase;GD0.evgo(st);if(!gdOn()||p!=="evchk") return; // no pulse: the crew resumes
  clGo("assessing for ROSC");clAdd("assess","Paused to assess for ROSC: none");st.phase="evres";st.evw=null;clSay("No pulse, so this is not ROSC. The LUCAS is running again.","warning");clTop();};
 txGo=function(n){if(gdOn()&&P.sx.tag==="ccice"&&n==="temp"){clAdd("ice","Ice packs to the axillae and groin");P.call.upd.ice=1;n="END";}return GD0.go(n);};
 clClick=function(t,st){const a=t.dataset.tx,C=P.call;
  if(a==="gdlead"){const id=P.l.id;if(!S.done[id]){S.done[id]=true;save();}gdLead=true;closeLesson();openLesson(id);gdLead=false;return true;}
  if(a==="gdlv"){C.easy=t.dataset.v==="1";txSound("click");drawPlayer(`[data-tx=gdlv][data-v="${t.dataset.v}"]`);return true;}
  if(!C.easy||P.re) return GD0.click(t,st);
  if(a==="clacc") P.steps=P.steps.filter(s=>!["ccrosc","clhand"].includes(s.stage));
  if(a==="clck"){GD0.click(t,st);if(st.phase==="arrive"){clSay("No response, the airway is open, and he only gasps.","urgent");drawPlayer("[data-tx=gdcpr]");}return true;}
  if(a==="gdcpr"){C.on=true;C.hdn=1;clAdd("cpr","CPR started, NCC updated, help requested");txSound("ok");clRadio(st);return true;}
  if(a==="gdgo"){if(st.phase==="cpr"){st.gn=0;txSound("click");}return true;}
  if(a==="gdq"){const i=+t.dataset.i,k=st.pk.indexOf(i);st.ps=1;if(k>=0)st.pk.splice(k,1);else if(st.pk.length<3)st.pk.push(i);txSound("click");drawPlayer(`[data-tx=gdq][data-i="${i}"]`);return true;}
  if(a==="gdok"){const p=GD_P[st.cyc],no=st.pk.filter(i=>!p.o[i][0]);if(st.pk.length<3) return true;
   if(no.length){st.px.push(...no);st.pk=st.pk.filter(i=>p.o[i][0]);return txErr("After shock "+st.shocks,no.map(i=>p.o[i][2]).join(" "),undefined,{always:true,src:p.src}),true;}
   st.phase="cpr";st.hint=false;txLog(true,"After shock "+st.shocks);st.gl.unshift(...p.o.filter(x=>x[0]).map(x=>x[0]));gdStep(st.gl.shift(),st,rxCase(P.steps[P.i]));st.gw=1;if(st.phase==="cpr")clTop();return true;}
  if(a==="clrh"&&rxCase(P.steps[P.i]).rh[st.cyc-1]==="ROSC"&&t.dataset.i==="2") C.mon={rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64"};
  return GD0.click(t,st);};
 B.init=(st,c)=>{bi(st,c);P.call.easy=P.l.id==="cl-1"&&!clAgain&&!gdLead;if(P.l.id==="cl-1"&&gdLead){const u=new URLSearchParams(location.search);if(u.get("level"))gdLead=false;}};
 B.body=(st,c)=>gdOn()&&st.phase==="arrive"?gdScene(st,`<div class="pv-l">${gdMate(st)}</div>`):bb(st,c);
 B.hint=(c,st)=>gdOn()&&st.phase!=="assess"?"":bh(c,st);
 B.foot=(st,c)=>{if(st.phase==="call"&&!st.cfs&&P.l.id==="cl-1"&&!P.call.hard){const e=P.call.easy;
   return `<div class="gd-lv">${S.done["cl-1"]||!e?`<div class="seg" role="group" aria-label="Level">${[["1","Guided"],["2","Team leader"]].map(([v,l])=>`<button class="segb" data-tx="gdlv" data-v="${v}" aria-pressed="${e===(v==="1")}">${l}</button>`).join("")}</div>`:""}<p class="sub">${e?"Guided: decide each rhythm within 5 seconds. After each shock, give three orders within 30 seconds.":"Team leader: you give every order. Accept the call to start."}</p></div>`;}
  return gdOn()&&st.phase==="arrive"?`<button class="btn wide" data-tx="gdcpr">Cardiac arrest: start CPR</button>`:bf(st,c);};
 TXS.cllive.body=(st,c)=>gdOn()&&!P.re?gdBody(st,c):GD0.body(st,c);
 TXS.cllive.hint=(c,st)=>!gdOn()?GD0.hint(c,st):st.phase==="gdq"?GD_P[st.cyc].h:st.phase==="cpr"?"":GD0.hint(c,st);
 TXS.cllive.foot=(st,c)=>{if(!gdOn()||P.re||P.call.paused) return GD0.foot(st,c);
  if(st.phase==="cpr") return st.gr===st.cyc?`<button class="btn wide" data-tx="clchk">Stop for rhythm check</button>`:`<button class="btn ghost wide" data-tx="gdgo">Skip ahead</button>`;
  return st.phase==="gdq"?`<button class="btn wide" data-tx="gdok" ${st.pk.length===3?"":"disabled"}>${st.pk.length===3?"Give the orders":st.pk.length?`Choose ${3-st.pk.length} more`:"Choose 3 orders"}</button>`:GD0.foot(st,c);};
 D.init=(st,c)=>{if(gdOn())st.tag="cldeb";else di(st,c);};
 D.body=(st,c)=>gdOn()?gdDeb():db(st,c);
 D.foot=(st,c)=>gdOn()?`<button class="btn wide" data-tx="intro-go">Finish</button>`:df(st,c);}
// the time pop-ups use the card of the updates (P.upd): the call waits until Continue
{const U=updHTML;updHTML=function(){const w=P&&P.upd&&GD_W[P.upd];return !w?U():`<div class="upd-w"><div class="upd late" role="alertdialog" aria-modal="true" aria-labelledby="updt" aria-describedby="updd"><span class="upd-tag">${I.warn}Time</span><h3 id="updt">${w[1]}</h3><div id="updd"><p><b>Risk:</b> ${w[2]}</p><p><b>Next time:</b> ${w[3]}</p></div>${w[4]?`<div class="src">Source: ${w[4]}</div>`:""}<button class="btn wide" data-tx="updok">Continue</button></div></div>`;};}
