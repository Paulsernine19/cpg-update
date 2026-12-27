/* ============================ CALL 1 (native) ============================
   One patient from dispatch to handover, lesson cl-1 (Module 3). Steps: clbrief → ccpads → cllive → ccrosc → ccice → clhand → cldeb;
   the pads, ROSC and cooling stages are the shared ones from resus.js (P.call switches their wording to this patient).
   P.call = the call record: t = CPR clock in s, off = time compressions stopped (null while compressing), pauses, log (timeline).
   Clock speed (clRate): real time for rhythm checks and shocks, faster during the 2 minutes of CPR, fastest when nothing is left to order.
   Sequence of a cycle (set by the user): shock → switch compressors (chosen while charging, shocks 2+) → "Start 2-minute timer" → that cycle's orders → check.
   No clock is on screen until the first timer is ordered (C.clk); st.tm = the timer of this cycle runs, st.cs = its start.
   Compression feedback: one fault per manual cycle (CL_CUE), seen on the chest and in the status line. No adult depth figure is given: not in the course's CPG text.
   To confirm by the user: CPG reference for the 10 s assessment, the reversible-cause question (CL_CAUSE), smooth transport after ROSC on the way (clmove).
   LUCAS and transport (user, 2026-12-27): both are ordered in the CPR after shock 3. He is moved during the CPR after shock 4 (clMove, C.amb = time); shock 5 and ROSC happen in the ambulance.
   If the LUCAS or the transport plan is still missing after shock 5, the crew does it (log entries with auto: counted as not done in the debrief).
   It stops for feedback cards, the Pause button and a hidden tab. Lateness is recorded for the debrief, never blocked (guided call).
   Clinical rules come from ccDue, CC_EV, CC_VEC and ccEnergy (CPG 2.1 p.34–37). */
const CL_CYC=120,CL_PAUSE=5,CL_ASS=10; // s: CPR cycle, limit for a pause in compressions, limit for the first assessment
const CL_PT={name:"Yusuf",age:64,place:"at home"};
const clNew=()=>({t:0,on:false,as:0,clk:false,who:"f",off:null,pauses:[],log:[],seen:{},paused:false,beat:0});
const clAdd=(k,l,o={})=>P.call.log.push({k,l,t:P.call.t,cyc:P.sx&&P.sx.cyc||0,...o});
const clPr=k=>!!P.sx.pr&&P.sx.pr[k+"2"]===P.sx.cyc; // the crew mate (or the hint) named this order in this cycle
const clHas=k=>!!(P.call&&P.call.log.some(e=>e.k===k));
const clN=k=>P.call?P.call.log.filter(e=>e.k===k).length:0;
// pauses in compressions
const clStop=()=>{P.call.off=P.call.t;};
const clGo=why=>{const C=P.call;if(C.off==null)return 0;const s=C.t-C.off;C.pauses.push({t:C.off,s,why});C.off=null;return s;};
function clSay(text,mood){const st=P.sx;st.mate=text;st.mood=mood||"neutral";txSay(text);const e=document.getElementById("clmate");if(e){e.querySelector("p").innerHTML=text;e.querySelector("img").src=txBust(st.mood);}}

/* ---------- orders ---------- */
const CL_ORD=[
 {g:"Team",k:"tm",t:"Start 2-minute timer"},
 {g:"Team",k:"fb",t:"Compression feedback"},
 {g:"Team",k:"cause",t:"Reversible causes",once:1},
 {g:"Team",k:"trans",t:"Plan transport",once:1},
 {g:"Airway and access",k:"sga",t:"Insert SGA",once:1,say:"SGA in. Bag and waveform capnography connected."},
 {g:"Airway and access",k:"iv",t:"IV/IO access",once:1,say:"Access is in and flushed."},
 {g:"Drugs",k:"adr",t:"Adrenaline 1 mg",say:"Adrenaline 1 mg given"},
 {g:"Drugs",k:"amio300",t:"Amiodarone 300 mg",say:"Amiodarone 300 mg given"},
 {g:"Drugs",k:"amio150",t:"Amiodarone 150 mg",say:"Amiodarone 150 mg given"},
 {g:"Pads and LUCAS",k:"vec",t:"Vector change",once:1},
 {g:"Pads and LUCAS",k:"prep",t:"Prepare LUCAS",once:1,say:"LUCAS is out of the bag and ready beside him."},
 {g:"Pads and LUCAS",k:"lucas",t:"Apply LUCAS",once:1,say:"LUCAS is on, continuous mode."}];
// compression faults, one per manual cycle: what the learner sees, the instruction that fixes it
const CL_FBO=["Slow down: 100–120 per minute","Push deeper on every compression","Let the chest come fully back up"];
const CL_CUE=[{k:"fast",a:0,rate:136,see:"The LP15 shows a compression rate of 136/min."},{k:"shallow",a:1,rate:112,see:"The rate is 112/min. The chest hardly moves down."},{k:"lean",a:2,rate:108,see:"The rate is 108/min. The hands stay pressed on the chest between compressions."}];
const clManual=()=>!clHas("lucas"),clCue=st=>CL_CUE[(st.cyc-1)%3],clFbDone=st=>st.fbd===st.cyc;
const clCueOn=st=>st.tag==="cllive"&&st.cyc&&["cpr","coach","cause","trans"].includes(st.phase)&&clManual()&&!clFbDone(st)&&st.tm?clCue(st).k:""; // fault visible on the chest
const clRateNow=st=>clCueOn(st)?clCue(st).rate:110;
const CL_CAUSE={say:"His son: “He had chest pain for an hour, then he collapsed. He had a stent two years ago. No bleeding, no fall.”",o:["Coronary thrombosis","Hypovolaemia","Airway obstruction"],a:0,no:[null,"There is no bleeding and no fluid loss in this history.","He collapsed after an hour of chest pain, and the airway was clear."]};
const CL_TRANS={o:["Continue on scene until he has ROSC","Transport early, without e-CPR activation","Transport early and activate e-CPR"],a:1,no:["VF that persists after repeated shocks calls for early transport, with CPR and shocks continuing on the way.",null,"The e-CPR criteria include an age under 60. He is 64."]};
function clMove(st,by){const C=P.call;if(by) for(const [k,l] of [["lucas","LUCAS applied by the crew"],["trans","Transport decided by the crew"]]) if(!clHas(k)) clAdd(k,l,{auto:1});
  C.amb=C.t;clAdd("amb","In the ambulance, transport started");st.move=true;}
const clSw=st=>st.shocks>=1&&clManual(); // compressors are switched at every shock after the first, until the LUCAS is on (asked while charging)
// what is still open in this cycle, in order: [key, open question at 45 s, direct prompt at 90 s]
function clOpen(st,c){
  const L=[],d=ccDue(c,st);
  if(!st.tm) L.push(["tm","Compressions are running. Who is timing?","Shall I start the 2-minute timer?"]);
  if(!clHas("sga")) L.push(["sga","No airway device is in yet. What do you want?","Shall I put the SGA in now?"]);
  if(st.cyc>=2&&!clHas("iv")) L.push(["iv","What do we need before any drugs are due?","We still have no IV or IO access."]);
  if(st.cyc>=2&&!clHas("cause")) L.push(["cause","His son is here. Do we know why he arrested?","Shall we look for a reversible cause now?"]);
  if(d.includes("adr")) L.push(["adr",`That was shock ${st.shocks}. Which drugs do you want?`,"Is adrenaline due now?"]);
  if(d.includes("amio1")||d.includes("amio2")) L.push(["amio",`That was shock ${st.shocks}. Which drugs do you want?`,"What about amiodarone?"]);
  if(st.shocks>=3&&!clHas("vec")) L.push(["vec","Three shocks and he's still in VF. What about the pads?","Shall we change the pad position before the next check?"]);
  if(st.cyc>=3&&!clHas("prep")&&!clHas("lucas")) L.push(["prep","Manual compressions have been going for a while. What do we get ready?","Shall I prepare the LUCAS?"]);
  if(st.shocks>=3&&!clHas("lucas")) L.push(["lucas","That was the third shock. How do we keep compressions going from here?","Shall I put the LUCAS on?"]);
  if(st.shocks>=3&&!clHas("trans")) L.push(["trans","Three shocks and still VF. Do we stay here?","Shall we plan the transport now?"]);
  if(clManual()&&!clFbDone(st)) L.push(["fb","Watch the chest. How are the compressions?","Any feedback on rate, depth or recoil?"]);
  return L;
}
const clEvAt=st=>st.cyc===2&&!st.evd[2]?["consc",70]:st.cyc===5&&!st.evd[5]&&clHas("sga")?["etco2",80]:null;
function clRate(st,c){
  if(!st||st.tag!=="cllive"||st.phase!=="cpr") return 1;
  if(!st.tm) return 1;
  const n=clOpen(st,c).length;return P.call.t-st.cs>=CL_CYC?1:n>4?2:n>2?3:n?4:P.call.amb&&P.call.t-P.call.amb<12?3:14;
}
function clOrder(k,st,c){
  const o=CL_ORD.find(x=>x.k===k),C=P.call,d=ccDue(c,st),bad=(t,w)=>txErr(t,w,undefined,{always:true}),noIv=()=>{txSound("click");clSay("We don't have IV or IO access yet.","warning");st.miss=(st.miss||0)+1;drawPlayer(`[data-k="${k}"]`);};
  if(o.once&&clHas(k)) return;
  if(k==="tm"){if(st.tm) return;const s=C.t-st.cs;st.tm=true;st.cs=C.t;C.clk=true;clAdd("tm","2-minute timer started",{pr:clPr("tm"),s});txLog(true,"Timer started");txSound("ok");clSay("Timer running.","happy");drawPlayer(".cl-ord button");return;}
  if(k==="fb"||k==="cause"){if(k==="fb"&&!st.tm){txSound("click");clSay("I've only just started compressions. Is the timer running?","thinking");return;}st.phase=k==="fb"?"coach":"cause";st.hint=false;txSound("click");clSay(k==="fb"?"What should I change?":"Ask his son what happened.",k==="fb"?"thinking":"pointing");clTop();return;}
  if(k==="adr"){
    if(!d.includes("adr")) return bad("Adrenaline not due",st.lastAdr!=null?"Adrenaline repeats every 4 minutes, which is every second cycle.":"Shockable rhythm: the first adrenaline is given after the 3rd shock.");
    if(!clHas("iv")) return noIv();
    st.given.push("adr");st.lastAdr=st.cyc;}
  if(k==="amio300"||k==="amio150"){
    const first=!st.amio1,want=first?"amio300":"amio150";
    if(!d.includes("amio1")&&!d.includes("amio2")) return bad("Amiodarone not due",first?"The first amiodarone is given after the 3rd shock.":st.amio2?"Both amiodarone doses have been given.":"The second amiodarone dose is given after the 5th shock.");
    if(k!==want) return bad(o.t,first?"The first dose, after the 3rd shock, is 300 mg.":"The second dose, after the 5th shock, is 150 mg.");
    if(!clHas("iv")) return noIv();
    if(first){st.amio1=true;st.given.push("amio1");}else{st.amio2=true;st.given.push("amio2");}}
  if(k==="vec"){
    if(st.shocks<3) return bad("Vector change not indicated yet","The pads move to the anterior-posterior position after 3 consecutive shocks with the rhythm still shockable.");
    txSound("click");st.vk=0;st.vplaced={};st.phase="vecpads";clSay("Compressions continue. Show me where the pads go.","pointing");drawPlayer();return;}
  if((k==="lucas"||k==="trans")&&st.shocks<3){txSound("click");clSay(k==="lucas"?(clHas("prep")?"The LUCAS is ready. It goes on after the third shock.":"It goes on after the third shock. It's still in the bag."):"If he's still in VF after the third shock, we plan the transport.");drawPlayer(`[data-k="${k}"]`);return;}
  if(k==="trans"){st.phase="trans";st.hint=false;txSound("click");clSay("What do I tell NCC and the driver?","pointing");clTop();return;}
  clAdd(k,o.t,{pr:clPr(/^amio/.test(k)?"amio":k)});st.lo=C.t;txLog(true,o.t);txSound("ok");
  clSay(o.g==="Drugs"?`${o.say}, ${txFmt(C.t)}.`:o.say,"happy");
  drawPlayer(o.once?".cl-ord button:not([disabled])":`[data-k="${k}"]`);
}

// shock sequence: in full for shocks 1 and 2; from shock 3 the crew calls "clear"; from shock 4 (clKeep) the energy stays at the maximum
const clKeep=st=>st.shocks>=3;
function clResume(st){const C=P.call,s=clGo("shock"),due=st.shocks>=2&&clManual();
  if(due){if(st.sw==="y"){C.who=C.who==="f"?"m":"f";clAdd("switch","Compressors switched");}else clAdd("noswitch","Same compressor continued");}
  Object.assign(st,{phase:"cpr",cs:C.t,tm:false,given:[],two:false,hint:false});txSound("click");
  clSay(s>CL_PAUSE?`Back on the chest. That pause was ${Math.round(s)} seconds.`:due&&st.sw==="y"?"Switched. I'm on the chest now.":due?"Still me on the chest. I'm getting tired.":clManual()?"Back on the chest. Pause under 5 seconds.":"LUCAS is running again. Pause under 5 seconds.",s>CL_PAUSE||due&&st.sw!=="y"?"warning":"happy");st.sw=null;
  if(st.cyc>=5&&!C.amb){clMove(st,1);clSay("We couldn't wait any longer. The LUCAS is on, and we're on the way to hospital.","warning");}clTop();}

/* ---------- clock: one ticker per call ---------- */
const CL_MARK={"ccrosc:bp":["o2","SpO₂ titrated to 94–98%"],"ccrosc:co2":["fluid","250 ml fluid bolus"],"ccice:temp":["ice","Ice packs to the axillae and groin"]};
function clTick(C){
  let last=performance.now();
  const id=setInterval(()=>{
    const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;
    if(!P||P.call!==C){clearInterval(id);txRumble(false);return;}
    const st=P.sx,el=document.getElementById("player");
    txRumble(!!C.amb&&!C.paused&&!document.hidden&&!!el&&!el.hidden&&P.status!=="complete"&&!!st&&["cllive","ccrosc","ccice"].includes(st.tag));
    if(C.paused||document.hidden||!el||el.hidden||P.status==="complete"||!st||st.fb) return;
    if(!C.on){if(st.phase==="assess"){const a=C.as;C.as+=dt;const b=document.getElementById("clas");if(b){b.textContent=Math.floor(C.as)+" s";clRing(C.as/CL_ASS);b.closest(".pv-ring").classList.toggle("over",C.as>CL_ASS);}if(a<=CL_ASS&&C.as>CL_ASS) clSay("That's 10 seconds. We need a decision.","urgent");}return;}
    const key=st.tag+":"+st.phase;
    if(CL_MARK[key]&&!C.seen[key]){C.seen[key]=1;clAdd(CL_MARK[key][0],CL_MARK[key][1],{ok:true});if(key==="ccice:temp")C.t+=900;}
    const c=rxCase(P.steps[P.i]);C.t+=dt*clRate(st,c);
    if(C.off==null&&C.rosc==null){C.beat+=dt;if(C.beat>=.545){C.beat=0;if(txSoundOn()&&txAC)try{txTone(150,.06,"sine",.09)}catch(e){}const b=el.querySelector(".cl-beat");if(b){b.classList.remove("go");void b.offsetWidth;b.classList.add("go");}}}
    const set=(q,v)=>{const e=document.getElementById(q);if(e&&e.textContent!==v)e.textContent=v;};
    set("cltop",txFmt(C.t));set("mv-clk",txFmt(C.t));
    if(st.tag==="cllive") clLive(st,c,C,set);
  },100);
}
function clCo2(C,st){ // capnography only once an advanced airway is in; falls while compressions are stopped
  if(!clHas("sga")) return null;
  if(C.rosc!=null||clHas("co2")||st.evk==="etco2"&&st.phase==="event") return 44;
  const s=C.off!=null?C.t-C.off:0;return Math.max(8,Math.round(23+Math.sin(C.t/9)-(s>2?(s-2)*1.6:0)));
}
const clRing=v=>{const r=document.getElementById("clring");if(r)r.style.strokeDashoffset=100-100*Math.min(1,v);};
function clLive(st,c,C,set){
  const co=clCo2(C,st);if(co!=null)set("mv-co2",String(co));
  const off=document.getElementById("cloff");
  if(off){const s=C.off!=null?C.t-C.off:0;off.textContent=s.toFixed(1)+" s";off.closest(".pv-ring").classList.toggle("over",s>CL_PAUSE);clRing(s/CL_PAUSE);if(s>CL_PAUSE&&!st.warn){st.warn=true;txSound("alert");clSay("Compressions have been off for more than 5 seconds.","urgent");}}
  if(lpOn(st)) lpLive(st,C,set);
  if(st.phase==="shock"&&st.done&&C.t-st.sd>=1) return clResume(st); // compressions restart by themselves
  const e=C.t-st.cs;
  if(st.phase!=="cpr"){if(document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}return;}
  if(!st.tm){for(const [at,n] of [[8,1],[20,2]]) if(e>=at&&st.pr["tm"+n]!==st.cyc&&!(n===1&&e>=20)){st.pr["tm"+n]=st.cyc;clSay(clOpen(st,c)[0][n],"thinking");}if(st.hint) st.pr.tm2=st.cyc;return;}
  if(document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}
  if(st.cyc>=4&&e>=40&&!C.amb&&clHas("lucas")&&clHas("trans")){clMove(st);clSay("He's in the ambulance and we're moving. The LUCAS kept running.","pointing");drawPlayer();return;}
  const op=clOpen(st,c),ev=clEvAt(st);
  if(st.hint&&op[0]) st.pr[op[0][0]+"2"]=st.cyc; // the hint names the order, like the direct prompt
  if(ev&&e>=ev[1]&&!(ev[0]==="etco2"&&ccDue(c,st).length&&e<CL_CYC-2)){st.evd[st.cyc]=1;st.evk=ev[0];st.phase="event";txSound("alert");clSay(ev[0]==="consc"?"He's opening his eyes and moving his arms!":"Look at the capnography.","urgent");drawPlayer();return;}
  for(const [at,n] of [[45,1],[90,2]]) if(e>=at&&!(st.lo!=null&&C.t-st.lo<15)&&op[0]&&st.pr[op[0][0]+n]!==st.cyc&&!(n===1&&e>=90)){st.pr[op[0][0]+n]=st.cyc;clSay(op[0][n],"thinking");return;} // no new prompt for about 3 s after an order
  if(e>=CL_CYC&&!st.two){st.two=true;txSound("alert");clSay("Two minutes. Ready for the rhythm check.","pointing");drawPlayer("[data-tx=clchk]");}
}

/* ---------- dispatch and arrival ---------- */
const CL_FIRST=["Insert the SGA and ventilate. Partner: get the pads ready, then start compressions","Start compressions. Partner: update NCC and request help, then apply the pads","Check blood pressure and glucose. Partner: connect the monitor, then update NCC"];
const CL_CHK=[{k:"air",t:"Open the airway",r:"Airway open, nothing in the mouth."},{k:"loc",t:"Check for a response",r:"No response to voice or touch."},{k:"br",t:"Check for breathing",r:"Occasional gasps. He is not breathing normally."}],CL_CHO=["loc","air","br"];
TXS.clbrief={phases:["call","assess","arrive"],init:st=>{st.tag="clbrief";P.call=clNew();},guide:()=>null,
 hint:(c,st)=>st.phase==="assess"?["Is he conscious?","Unresponsive: open the airway.","Airway open: is he breathing normally?"][(st.ck||[]).length]:st.phase==="arrive"?"Absent or agonal breathing: if in doubt, assume cardiac arrest.":"",
 body:st=>st.phase==="assess"?povScene(st)+`<div class="pv-top"><div class="pv-l"><div class="mate cl-mate" id="clmate"><img src="${txBust(st.mood||"neutral")}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div><div class="cl-row">${clDial("clas",P.call.as/CL_ASS,"Assessment<small>limit 10 s</small>",P.call.as>CL_ASS?"over":"",Math.floor(P.call.as)+" s")}</div></div></div><div class="pv-gap"></div><div class="pv-main">${rxHead("Assess him: what do you check next?")}<div class="cl-ck">${CL_CHK.map((x,i)=>{const d=st.ck.includes(x.k);return `<button class="opt${d?" done":""}" data-tx="clck" data-i="${i}" ${d?"disabled":""}>${d?I.check:""}<span>${x.t}${d?`<small>${x.r}</small>`:""}</span></button>`;}).join("")}</div></div>`
  :st.phase==="arrive"?povScene(st)+`<div class="pv-gap"></div><div class="pv-ask"><p class="pv-say">Unresponsive, airway open, not breathing normally. Assessed in ${Math.max(1,Math.round(P.call.as))} s.</p>${rxHead("What are your first orders?")}</div>`+povCards("clarr",CL_FIRST)+`<div class="src">Source: CPG 2.1 pp.34, 36</div>`:`<div class="cl-scene"><img src="sc/cover-cardiac.webp" alt="Two paramedics kneeling in a living room"><div class="cl-cap"><span class="label">Call 1 · dispatch</span><h2>Collapse at home</h2></div></div>
  <div class="cl-disp"><p><b>NCC:</b> “${CL_PT.age}-year-old man, collapsed at home, not breathing normally. His son is doing compressions with telephone guidance.”</p></div>
   <p>You are the team leader. Give the orders, and your crew carries them out. You stay with this patient from arrival to handover.</p>
   <ul class="cl-how"><li><b>The clock appears</b> when you order the 2-minute timer. Order it at the start of every cycle. The 2 minutes are shortened.</li><li><b>Compressions off</b> is timed at every rhythm check and shock. Keep each pause under 5 seconds.</li><li>Your timeline is shown at the end.</li></ul>`, foot:st=>st.phase==="call"?`<button class="btn wide" data-tx="clarrive">Arrive on scene</button>`:""};

const clDial=(id,v,lab,cls,tx)=>`<div class="pv-ring ${cls}"><div class="pv-dial"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle id="clring" cx="40" cy="40" r="34" pathLength="100" style="stroke-dashoffset:${100-100*Math.min(1,v)}"/></svg><b id="${id}">${tx}</b></div><span>${lab}</span></div>`;
/* ---------- the arrest, live ---------- */
TXS.cllive={phases:["ready","check","charge","clear","shock","cpr"],
 init:st=>{Object.assign(st,{tag:"cllive",cyc:1,shocks:0,cs:0,lastAdr:null,amio1:false,amio2:false,given:[],tm:false,sw:null,evd:{},pr:{},energy:150,vk:0,vplaced:{},ns:false,mate:"Pads are on. Compressions are running. Tell me when to stop for the rhythm check."});setTimeout(()=>{if(P&&P.sx===st)txSay(st.mate)},250);},
 guide:()=>null,
 hint:(c,st)=>{
  if(st.phase==="check") return c.rh[st.cyc-1]==="ROSC"?"An organised rhythm: check for a pulse.":"No organised QRS, chaotic waves.";
  if(st.phase==="charge") return `LP15: ${CC_EN.LP15.join(", ")} J for shocks 1, 2 and 3 onwards.`;
  if(lpOn(st)&&st.phase==="shock") return "Hands off the patient at the chest and at the head.";
  if(ccEv(st)) return ccEv(st).h;
  if(st.phase==="coach") return "Compare the rate with 100–120/min, then look at how far the chest moves down and back up.";
  if(st.phase==="cause") return "What happened just before the collapse?";
  if(st.phase==="trans") return "Check his age against the e-CPR criteria.";
  if(st.phase==="vecpads") return CC_VEC[Math.min(st.vk,1)].tip;
  if(st.phase==="cpr"){const o=clOpen(st,c);return o.length?o[0][2]:"Nothing is due now. Continue CPR.";}
  return "Keep every pause in compressions under 5 seconds.";},
 body:(st,c)=>{
  const C=P.call,r=c.rh[st.cyc-1],ph=st.phase,ev=ccEv(st),off=C.off!=null,chk=ph==="check",n=k=>clN(k);
  const strip=chk?ccStrip(r,st.cyc):null;
  const status=chk?`<b>Rhythm check ${st.cyc}</b> · compressions stopped`:ph==="clear"?"<b>Charged</b> · compressions continue":ph==="shock"?`<b>${st.done?"Shock delivered":"Everyone clear"}</b> · compressions stopped`:ph==="charge"?"<b>CPR in progress</b> · charging":ev?ev.st:ph==="cpr"&&clCueOn(st)&&clCue(st).k!=="fast"?`<b>CPR in progress</b> · ${clCue(st).k==="lean"?"the chest does not come fully back up":"the chest hardly moves down"}`:"<b>CPR in progress</b>"+(clHas("lucas")?" · LUCAS"+(C.amb?" · on the way to hospital":""):` · compression rate ${clRateNow(st)}/min`);
  const mon=`<div class="cl-mon${st.flash?" flash":""}${ph==="cpr"&&!C.paused?" cpr":ph==="vecpads"?" pads":""}">`+rxMonitor({rhythm:chk?(r==="ROSC"?"sin":"VF"):ph==="shock"&&!st.done?"VF":off?"asys":"cpr",rate:92,strip,live:chk,hr:null,co2:clCo2(C,st),energy:["charge","clear","shock"].includes(ph)?st.energy:null,clock:C.clk?txFmt(C.t):null,aria:chk?"Rhythm check":off?"Compressions stopped":"CPR in progress",status})+`</div>`,scene=povScene(st);st.flash=st.move=false;
  const ring=clDial,e0=Math.min(C.t-st.cs,CL_CYC);
  const bar=`<div class="cl-row">${["cpr","coach","cause","trans"].includes(ph)&&st.tm?ring("clcyc",e0/CL_CYC,`CPR cycle ${st.cyc}<small>of 2:00</small>`,"",txFmt(e0).slice(1)):off?ring("cloff",(C.t-C.off)/CL_PAUSE,"Compressions off<small>limit 5 s</small>","off",(C.t-C.off).toFixed(1)+" s")
    :`<div class="cl-off idle"><span>Compressions running</span></div>`}
   <i class="cl-beat${off?" off":""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21S3 14.6 3 8.6A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg></i><button class="cl-pz" data-tx="clpz" aria-label="${C.paused?"Resume":"Pause"} the clock">${C.paused?"Resume":"Pause"}</button></div>`;
  const mate=`<div class="mate cl-mate" id="clmate"><img src="${txBust(st.mood)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
  const cnt=`<div class="ccstrip"><span>Shocks <b>${st.shocks}</b></span><span>Adrenaline <b>${n("adr")} mg</b></span><span>Amiodarone <b>${n("amio300")*300+n("amio150")*150} mg</b></span></div>`;
  let main="";const sw=clSw(st)?`<div class="cl-sw"><span id="clswl">On the chest after the shock</span><div class="seg" role="group" aria-labelledby="clswl">${[["n","Same compressor"],["y","Switch compressors"]].map(([v,l])=>`<button class="segb" data-tx="clsw" data-v="${v}" aria-pressed="${st.sw===v}">${l}</button>`).join("")}</div></div>`:"";
  if(C.paused) main=`<div class="info">The clock is stopped. Resume it to continue the call.</div>`;
  else if(lpOn(st)) main=rxHead(...lpTitle(st))+lpHTML(st)+(ph==="charge"?sw:"");
  else if(chk) main=rxHead("Decide")+rxOpts("clrh",["Shockable: resume compressions and charge","Non-shockable: resume CPR","Organised rhythm: check for a pulse"]);
  else if(ph==="charge"&&clKeep(st)) main=rxHead(`Shock ${st.shocks+1}: ${st.energy} J`,"The energy stays at the maximum from the last shock.")+sw;
  else if(ph==="vecpads"){const p=CC_VEC[Math.min(st.vk,1)];
   main=rxHead(`Vector change · ${p.label}`)+padStage(p,st,"clvz",st.vplaced[p.id],st.vk>0);}
  else if(ev) main=rxHead(ev.q)+rxOpts("clev",ev.o)+`<div class="src">Source: ${ev.src}</div>`;
  else if(ph==="coach") main=rxHead("Compression feedback",clCue(st).see)+rxOpts("clfb",CL_FBO);
  else if(ph==="cause") main=rxHead("Most likely reversible cause?",CL_CAUSE.say)+rxOpts("clcs",CL_CAUSE.o);
  else if(ph==="trans") main=rxHead("What is the transport plan?",`${CL_PT.name} is ${CL_PT.age}, still in VF after three shocks. The LUCAS ${clManual()?"goes on before you move him":"is on"}.`)+rxOpts("cltr",CL_TRANS.o)+`<div class="src">Source: Staff Circular AS/SC 26-85 · CPG 2.9 p.60</div>`;
  else if(ph==="cpr"){const dn=CL_ORD.filter(o=>o.once&&clHas(o.k)),op=CL_ORD.filter(o=>!dn.includes(o)&&!(o.k==="tm"&&st.tm)&&!(o.k==="fb"&&(clFbDone(st)||!clManual()))&&!(o.k==="prep"&&!clManual())); // orders already carried out shrink to one line
   main=`<div class="cl-ord">${[...new Set(op.map(o=>o.g))].map(g=>`<section><span class="label">${g}</span><div>${op.filter(o=>o.g===g).map(o=>`<button data-tx="clord" data-k="${o.k}">${o.t}</button>`).join("")}</div></section>`).join("")}${dn.length?`<p class="cl-dn">${I.check}<span>Done: ${dn.filter(o=>!(o.k==="prep"&&clHas("lucas"))).map(o=>o.k==="prep"?"LUCAS ready":o.k==="trans"?"Transport planned":o.t.replace(/^Insert |^Apply /,"")).join(" · ")}</span></p>`:""}</div>`;}
  return `${scene}<div class="pv-top">${lpOn(st)?"":mon}<div class="pv-l">${mate}${bar}${["cpr","ready"].includes(ph)?cnt:""}</div></div><div class="pv-gap"></div>${main?`<div class="pv-main">${main}</div>`:""}`;},
 foot:st=>{const b=(a,t,cls="",d="")=>`<button class="btn wide ${cls}" data-tx="${a}" ${d}>${t}</button>`;
  if(P.call.paused) return b("clpz","Resume clock");
  if(st.phase==="ready") return b("clchk","Stop for rhythm check");
  if(st.phase==="cpr") return st.tm&&P.call.t-st.cs>=CL_CYC?b("clchk","Stop for rhythm check"):b("clchk","Rhythm check at 2:00","","disabled");
  if(lpOn(st)&&st.phase!=="clear") return st.done?b("clshock","Resuming CPR","","disabled"):"";
  if(st.phase==="charge") return b("clcharge","Charge");
  if(st.phase==="clear") return b("clclear","Stand clear");
  if(st.phase==="shock") return st.done?b("clshock","Resuming CPR","","disabled"):b("clshock","⚡ Shock","shock");
  return "";}};

/* ---------- handover ---------- */
const CL_HO=[
 {k:"rh",t:"First rhythm",o:[["VF","VF"],["PEA","PEA"],["Asys","Asystole"]],w:()=>"VF"},
 {k:"sh",t:"Shocks",o:[3,4,5,6].map(n=>[n,n]),w:()=>clN("shock")},
 {k:"adr",t:"Adrenaline, total",o:[0,1,2,3].map(n=>[n,n+" mg"]),w:()=>clN("adr")},
 {k:"amio",t:"Amiodarone, total",o:[0,150,300,450].map(n=>[n,n+" mg"]),w:()=>clN("amio300")*300+clN("amio150")*150},
 {k:"ice",t:"Cooling measures",o:[["yes","Report them"],["no","Leave them out"]],w:()=>"yes"}];
TXS.clhand={phases:["h"],init:st=>{st.tag="clhand";st.v={};},
 guide:()=>[["pointing","We're arriving at the hospital. Give the team your handover, from memory."]],
 hint:()=>"Go back over the call: each shock, then the drugs given after the 3rd and the 5th.",
 body:st=>rxHead(`Handover: ${CL_PT.name}, ${CL_PT.age}`,`Medical arrest at home, ROSC in the ambulance at ${txFmt(P.call.rosc||0)}. Complete the rest.`)+`<div class="cl-ho">${CL_HO.map(f=>`<div><span id="ho-${f.k}">${f.t}</span><div class="seg" role="group" aria-labelledby="ho-${f.k}">${f.o.map(([v,l])=>`<button class="segb" data-tx="clho" data-k="${f.k}" data-v="${v}" aria-pressed="${String(st.v[f.k])===String(v)}">${l}</button>`).join("")}</div></div>`).join("")}</div><div class="src">Source: CPG 2.6 p.55 (prenotification, cooling measures)</div>`,
 foot:st=>`<button class="btn wide" data-tx="clhok" ${CL_HO.every(f=>st.v[f.k]!==undefined)?"":"disabled"}>Give the handover</button>`};

/* ---------- debrief ---------- */
function clRows(){ // what was due in which cycle, against what was done
  const L=P.call.log.filter(e=>!e.auto),g=(k,i=0)=>L.filter(e=>e.k===k)[i],a=g("adr");
  return [["Adrenaline 1 mg","after shock 3",3,a,"The first adrenaline"],["Amiodarone 300 mg","after shock 3",3,g("amio300"),"Amiodarone 300 mg"],["Vector change","CPR after shock 3",3,g("vec"),"The vector change","done"],["LUCAS","CPR after shock 3",3,g("lucas"),"The LUCAS","applied"],["Transport plan","CPR after shock 3",3,g("trans"),"The transport plan","made"],
   ...(a&&a.cyc===3?[["Adrenaline 1 mg","4 minutes later",5,g("adr",1),"The second adrenaline"]]:[]), // a late first dose moves the second one past ROSC
   ["Amiodarone 150 mg","after shock 5",5,g("amio150"),"Amiodarone 150 mg"]]
   .map(([t,d,cy,e,n,v="given"])=>({t,d,e,n,v,late:e?e.cyc-cy:0,pr:!!e&&e.cyc===cy&&!!e.pr,ok:!!e&&e.cyc===cy&&!e.pr}));
}
function clTeam(){ // timer, switches, feedback, causes: done against due
  const L=P.call.log,sh=clN("shock"),lu=L.find(e=>e.k==="lucas"),tm=L.filter(e=>e.k==="tm"),sw=clN("switch"),sd=sw+clN("noswitch"),fd=lu?lu.cyc-1:sh,fb=new Set(L.filter(e=>e.k==="fb"&&e.cyc<=fd).map(e=>e.cyc)).size,ca=clN("cause");
  return [["2-minute timer","start of every cycle",tm.filter(e=>e.s<=15&&!e.pr).length,sh,"Start the 2-minute timer as soon as compressions resume."],["Compressors switched","every 2 minutes, until the LUCAS is on",sw,sd,"Plan the switch while the defibrillator charges."],["Compression feedback","every cycle of manual CPR",fb,fd,"Whoever is not on the chest watches rate, depth and recoil."],["Reversible causes","cycle 2 onwards",ca,1,"Ask the family for the history while CPR continues."]].map(([t,d,n,of,w])=>({t,d,n,of,w,ok:n>=of}));
}
function clMain(R){ // the one point to take away: missed, then late, then pauses, then team, then prompted
  const due=r=>r.d==="4 minutes later"?"It is due 4 minutes after the first dose.":r.d==="CPR after shock 3"?"It is due during the CPR after shock 3.":`It is due ${r.d}.`;
  const m=R.find(r=>!r.e),l=R.find(r=>r.late>0),p=R.filter(r=>r.pr),ov=P.call.pauses.filter(x=>x.s>CL_PAUSE);
  if(m) return ["no",`${m.n} was not ${m.v}${m.v==="applied"||m.v==="made"?" on your order":""}.`,due(m)];
  if(l) return ["no",`${l.n} was ${l.late===1?"one cycle":l.late+" cycles"} late.`,due(l)];
  if(ov.length) return ["no",`${ov.length===1?"One pause":ov.length+" pauses"} in compressions lasted more than 5 seconds.`,"Decide the next step before compressions stop."];
  const tm=clTeam().find(r=>!r.ok);if(tm) return ["no",`${tm.t}: ${tm.n} of ${tm.of}.`,tm.w];
  if(p.length) return ["pr",p.length===1?`${p[0].n} was on time, but after a prompt.`:`${p.length} orders were on time, but after a prompt.`,p.length===1?due(p[0]):"Give each one as soon as it is due, before the crew mate asks."];
  return ["ok","Drugs, vector change, LUCAS and transport plan were all on time, without a prompt.","All pauses in compressions were under 5 seconds."];
}
function clBand(){ // the arrest as one band: compressions, pauses, shocks and drugs
  const C=P.call,T=Math.max(60,C.rosc||C.t),x=t=>+(8+t/T*584).toFixed(1);
  return `<svg class="cl-band" viewBox="0 0 600 124" role="img" aria-label="Timeline of the arrest: ${clN("shock")} shocks, ${C.pauses.length} pauses in compressions, ROSC at ${txFmt(T)}"><rect x="8" y="46" width="584" height="22" rx="5" class="c"/>${C.pauses.map(p=>`<rect x="${x(p.t)}" y="46" width="${Math.max(2.5,x(p.t+p.s)-x(p.t))}" height="22" class="${p.s>CL_PAUSE?"p over":"p"}"/>`).join("")}
   ${C.log.filter(e=>e.k==="shock").map((e,i)=>`<path d="M${x(e.t)} 44v-10" class="l"/><text x="${x(e.t)}" y="28" class="s">⚡${i+1}</text>`).join("")}
   ${C.log.filter(e=>["adr","amio300","amio150"].includes(e.k)).map(e=>{const a=e.k==="adr";return `<circle cx="${x(e.t)}" cy="${a?77:89}" r="4.5" class="${a?"a":"m"}"/>`}).join("")}
   <text x="8" y="118" class="t">00:00</text><text x="592" y="118" class="t e">ROSC ${txFmt(T)}</text></svg>
   <div class="cl-key"><span class="c">Compressions</span><span class="p">Pause</span><span class="over">Pause over 5 s</span><span class="a">Adrenaline</span><span class="m">Amiodarone</span></div>`;
}
TXS.cldeb={phases:["deb"],init:st=>{st.tag="cldeb";},guide:()=>null,
 body:()=>{const C=P.call,mx=C.pauses.reduce((m,p)=>Math.max(m,p.s),0),ov=C.pauses.filter(p=>p.s>CL_PAUSE).length,R=clRows(),ok=R.filter(r=>r.ok).length,f=C.log.find(e=>e.k==="shock");
  const M=clMain(R);
  return `<div class="cl-main ${M[0]}">${M[0]==="ok"?I.check:I.warn}<div><h3>${M[1]}</h3><p>${M[2]}</p></div></div>`+rxHead("Your timeline",`${CL_PT.name}, ${CL_PT.age} · ROSC after ${clN("shock")} shocks`)+clBand()+
  `<div class="tiles"><div class="tile"><b>${f?txFmt(f.t):"—"}</b><span>First shock</span></div><div class="tile"><b style="color:${ov?"var(--bad)":"var(--good)"}">${mx.toFixed(1)} s</b><span>Longest pause · target under 5 s</span></div><div class="tile"><b style="color:${ok===R.length?"var(--good)":"var(--bad)"}">${ok} / ${R.length}</b><span>On time, without a prompt</span></div></div>
  <div class="cl-due">${R.map(r=>`<div class="${r.ok?"ok":r.pr?"pr":"no"}">${r.ok?I.check:r.pr?I.warn:I.x}<b>${r.t}</b><span>${r.d}${r.pr?" · after a prompt":""}</span><em>${r.e?(r.late>0?`late, ${txFmt(r.e.t)}`:txFmt(r.e.t)):"not "+r.v}</em></div>`).join("")}</div>
  <div class="cl-due">${clTeam().map(r=>`<div class="${r.ok?"ok":"no"}">${r.ok?I.check:I.x}<b>${r.t}</b><span>${r.d}</span><em>${r.n} / ${r.of}</em></div>`).join("")}</div>
  <p class="note">First assessment: ${Math.round(C.as)} s (limit ${CL_ASS} s).</p>
  ${ov?`<p class="note">${ov} of ${C.pauses.length} pauses were over 5 seconds: ${[...new Set(C.pauses.filter(p=>p.s>CL_PAUSE).map(p=>p.why))].join(", ")}. Decide the next step before compressions stop.</p>`:""}
  <details class="cl-all"><summary>Full timeline</summary><ol class="nbtl">${C.log.map(e=>`<li class="ok"><time>${txFmt(e.t)}</time><span>${e.l}</span></li>`).join("")}</ol></details>
  <div class="src">Source: CPG 2.1 pp.34–37 · CPG 2.6 pp.54–55</div>`;},
 foot:()=>`<button class="btn ghost" data-act="retake" style="flex:0 0 auto">Run the call again</button><button class="btn wide" data-tx="intro-go">Finish</button>`};

/* ---------- shared stages, worded for this patient ---------- */
{const G=TXS.ccrosc.guide,B=TXS.ccrosc.body,H=TXS.ccrosc.hint,PG=TXS.ccpads.guide,PB=TXS.ccpads.body,IG=TXS.ccice.guide;
 TXS.ccpads.body=(st,c)=>(P.call?povScene(st):"")+PB(st,c);
 TXS.ccpads.guide=s=>P.call?[["urgent","Compressions are running. Put both pads on."]]:PG(s);
 TXS.ccrosc.guide=s=>P.call?[["happy",`${CL_PT.name} has a pulse: ROSC at ${txFmt(P.call.rosc||0)}, after ${clN("shock")} shocks. He is ventilated through the SGA. What do you want first?`]]:G(s);
 TXS.ccice.guide=s=>P.call?[["thinking",`${CL_PT.name} is still comatose, GCS 3. Do we cool him?`]]:IG(s);
 TXS.ccrosc.hint=(c,st)=>P.call&&st.phase==="dest"?"Rapid movement soon after ROSC can cause re-arrest.":H(c,st);
 TXS.ccrosc.body=(st,c)=>(P.call&&st.phase==="o2"?`<div class="cl-scene full">${povStill()}</div>`:"")+(P.call&&st.phase==="dest"
  ?rxMonitor({rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64",aria:"ROSC, stable readings",status:`ROSC at <b>${txFmt(P.call.rosc||0)}</b>`})+rxHead("You are on the way to hospital. The driver asks how to continue. What is the plan?")+rxOpts("clmove",["Drive as fast as possible and give the handover on arrival","Drive smoothly, avoid rapid movement and prenotify the hospital","Stop at the roadside until he regains consciousness"])+`<div class="src">Source: CPG 2.6 p.55</div>`:B(st,c));
}

/* ---------- clicks ---------- */
function clClick(t,st){
  const a=t.dataset.tx,C=P.call,c=rxCase(P.steps[P.i]),i=t.dataset.i!==undefined?+t.dataset.i:null,bad=(h,w,o)=>txErr(h,w,o,{always:true});
  switch(a){
  case "clarrive": txSound("click");Object.assign(st,{phase:"assess",ck:[],mate:"I'm opening the bags. Tell me what you find.",mood:"neutral"});clTick(C);drawPlayer();return true;
  case "clck": {const x=CL_CHK[i],want=CL_CHO[st.ck.length];if(st.ck.includes(x.k)) return true;
    if(x.k!==want) return bad(x.t,want==="loc"?"Check for a response first, then airway and breathing.":"Open the airway before you check for breathing."),true;
    st.ck.push(x.k);st.hint=false;txSound("ok");txLog(true,x.t);txSay(x.r);
    if(st.ck.length===3){st.phase="arrive";clTop();}else drawPlayer("[data-tx=clck]:not([disabled])");return true;}
  case "clsw": st.sw=t.dataset.v;txSound("click");drawPlayer(`[data-tx=clsw][data-v="${st.sw}"]`);return true;
  case "clfb": {const q=clCue(st);if(i!==q.a) return bad("Compression feedback",q.see+" "+["The rate is above 100–120 per minute.","The depth is the problem.","The chest needs to recoil fully after every compression."][q.a]),true;
    st.fbd=st.cyc;st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("fb","Feedback: "+["slow down","push deeper","full recoil"][q.a],{pr:clPr("fb")});txLog(true,"Compression feedback");txSound("ok");clSay(["Slowing down. Rate is 110.","Pushing deeper.","Coming fully off the chest."][q.a],"happy");clTop();return true;}
  case "clcs": if(i!==CL_CAUSE.a) return bad("Reversible cause",CL_CAUSE.no[i]),true;
    st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("cause","Reversible causes reviewed: coronary thrombosis likely",{pr:clPr("cause")});txLog(true,"Reversible causes");txSound("ok");clSay("Chest pain, then collapse. It points to his heart.","thinking");clTop();return true;
  case "cltr": if(i!==CL_TRANS.a) return bad("Transport plan",CL_TRANS.no[i]),true;
    st.phase="cpr";st.hint=false;st.lo=C.t;clAdd("trans","Early transport planned, e-CPR criteria not met",{pr:clPr("trans")});txLog(true,"Transport plan");txSound("ok");clSay(clManual()?"NCC knows. The stretcher is coming in. He needs the LUCAS on before we move.":"NCC knows. The stretcher is coming in. We move him after the next shock.","happy");clTop();return true;
  case "clarr": if(i!==1) return bad("First orders",i===0?"The airway comes after the first rhythm assessment. Start CPR and attach the defibrillator first.":"Unresponsive with agonal breathing is cardiac arrest. Don't delay compressions for a blood pressure or a glucose."),true;
    C.on=true;clAdd("cpr","CPR started, NCC updated, help requested");txOk("CPR started. NCC is updated and help is on the way. Pads next.",{next:"END"});return true;
  case "clpz": C.paused=!C.paused;txSound("click");txHush();drawPlayer(".cl-pz");return true;
  case "clchk": st.cyc=st.phase==="ready"?1:st.cyc+1;st.given=[];st.two=false;st.warn=false;clStop();clAdd("check","Rhythm check "+st.cyc);st.phase="check";st.hint=false;st.mate="Compressions stopped.";st.mood="neutral";txSound("click");clTop();return true;
  case "clrh": {const r=c.rh[st.cyc-1];
    if(r==="ROSC"){if(i!==2) return bad("Rhythm check","There is an organised rhythm on the monitor. Check for a pulse."),true;
      clGo("rhythm check");C.rosc=C.t;clAdd("rosc","ROSC");txOk(`Pulse present: ROSC at ${txFmt(C.t)}.`,{next:"END"});return true;}
    if(i!==0) return bad("Rhythm check","This is VF: chaotic waves with no organised QRS. It is shockable."),true;
    clGo("rhythm check");st.phase="charge";st.done=false;st.lp=!clKeep(st);st.chg=null;st.hd=false;st.hint=false;txSound("ok");txLog(true,"VF recognised");clSay(clKeep(st)?`VF. Back on the chest. Staying at ${st.energy} joules.`:"VF. Back on the chest. What energy?");clTop();return true;}
  case "lpe": lpStep(+t.dataset.d);return true;
  case "clcharge": {if(st.phase!=="charge"||st.chg!=null) return true;const want=ccEnergy(c,st.shocks);
    if(st.energy!==want) return bad(`${st.energy} J`,`LP15: ${CC_EN.LP15.join(", ")} J for shocks 1, 2 and 3 onwards. Shock ${st.shocks+1} is ${want} J.`),true;
    if(st.lp){lpCharge(st);return true;}
    const crew=st.shocks>=2;st.phase=crew?"shock":"clear";if(crew){clStop();st.warn=false;st.done=false;}if(txSoundOn()&&txAC)try{[400,560,760,1000].forEach((f,k)=>txTone(f,.16,"sine",.07,k*.14))}catch(e){}clSay(`${want} joules, charged.${crew?" Clear!":""}`,crew?"urgent":"warning");drawPlayer(crew?"[data-tx=clshock]":"[data-tx=clclear]");return true;}
  case "clclear": clStop();st.hd=st.shocks===1&&clHas("sga");st.warn=false;st.done=false;st.phase="shock";txSound("click");clSay("Clear!","urgent");drawPlayer("[data-tx=clshock]");return true;
  case "clshock": if(st.done)return true;
    if(st.phase==="charge"){txSound("click");clSay(st.chg!=null?"Still charging.":"It isn't charged yet.","warning");return true;}
    if(st.phase==="clear") return bad("Not clear","Compressions are still running. Order everyone to stand clear before the shock."),true;
    if(st.hd) return bad("Not clear","The crew member at the head is still holding the bag on the SGA. Look at everyone before you press shock."),true;
    st.shocks++;st.done=true;st.sd=C.t;st.flash=true;clAdd("shock",`Shock ${st.shocks}, ${st.energy} J`);txLog(true,"Shock "+st.shocks);txSound("snap");st.mate="Shock delivered.";drawPlayer();return true;
  case "clord": clOrder(t.dataset.k,st,c);return true;
  case "clvz": {const p=CC_VEC[st.vk],z=padZ(p,t.dataset.z);if(!z)return true;
    if(!z.ok){st.wrongId=z.id;return bad(z.label,padWhy(p,z),z.id==="face"?undefined:"Poor pad placement leads to ineffective defibrillation."),true;}
    st.vplaced[p.id]=z.id;st.wrongId=null;st.hint=false;st.vk++;txSound("snap");
    if(st.vk>=CC_VEC.length){st.vec=true;clAdd("vec","Vector change: anterior-posterior pads",{pr:clPr("vec")});txLog(true,"Vector change");st.phase="cpr";clSay("Pads are anterior-posterior now.","happy");}
    drawPlayer();return true;}
  case "clev": {const ev=ccEv(st);if(i!==ev.a) return bad("Not quite",ev.no[i]),true;
    txLog(true,st.evk);txSound("ok");st.hint=false;
    if(ev.then){clAdd("assess","Paused to assess for ROSC: none");st.phase="event2";clSay("No pulse. He lost consciousness as soon as I stopped. Compressions are back on.","warning");clTop();return true;}
    if(st.evk==="etco2"){clAdd("co2","EtCO₂ rise to 44 mmHg");st.phase="cpr";st.cs=Math.min(st.cs,C.t-CL_CYC);st.two=true;clSay("EtCO₂ is 44. Ready to check the rhythm and pulse.","pointing");clTop();return true;}
    clAdd("ket","CPR-induced consciousness: ketamine 1 mg/kg (CCP)");st.phase="cpr";clSay("Ketamine given by the CCP. He has settled, and CPR continues.","happy");clTop();return true;}
  case "clmove": if(i!==1) return bad("Plan",i===0?"Rapid movement soon after ROSC may cause re-arrest. Avoid it for up to 10 minutes, and prenotify the hospital.":"Waiting for consciousness delays hospital care. Continue the transport without rapid movement."),true;
    clAdd("move","Hospital prenotified");txOk("Rapid movement in the first 10 minutes after ROSC may cause re-arrest. Drive smoothly and prenotify the hospital.",{next:"END"});return true;
  case "clho": st.v[t.dataset.k]=t.dataset.v;txSound("click");drawPlayer(`[data-k="${t.dataset.k}"][data-v="${t.dataset.v}"]`);return true;
  case "clhok": {const no=CL_HO.filter(f=>String(st.v[f.k])!==String(f.w()));
    if(no.length) return bad("Handover",no.map(f=>f.k==="ice"?"The hospital must be told about the cooling measures":`${f.t}: your record shows ${(f.o.find(o=>String(o[0])===String(f.w()))||[0,f.w()])[1]}`).join(". ")+"."),true;
    clAdd("hand","Handover given");txOk("Handover complete. It matches your record of the call.",{next:"END"});return true;}
  }
  return false;
}
function clTop(){drawPlayer();const b=document.querySelector("#player .p-body");if(b)b.scrollTop=0;}
// preview for reviewers: index.html?call=1 opens the call directly; no saved progress is needed or changed to get there
if((()=>{try{return new URLSearchParams(location.search).get("call")==="1"}catch(e){return false}})()){
  const u0=isUnlocked;isUnlocked=(c,l)=>l.id==="cl-1"||u0(c,l);
  addEventListener("load",()=>openLesson("cl-1"));
}
