/* ============================ CALL 1 (native) ============================
   One patient from dispatch to handover, lesson cl-1 (Module 3). Steps: clbrief → ccpads → cllive → ccrosc → ccice → clhand → cldeb;
   the pads, ROSC and cooling stages are the shared ones from resus.js (P.call switches their wording to this patient).
   P.call = the call record: t = CPR clock in s, off = time compressions stopped (null while compressing), pauses, log (timeline).
   Clock speed (clRate): real time for rhythm checks and shocks, faster during the 2 minutes of CPR, fastest when nothing is left to order.
   It stops for feedback cards, the Pause button and a hidden tab. Lateness is recorded for the debrief, never blocked (guided call).
   Clinical rules come from ccDue, CC_EV, CC_VEC and ccEnergy (CPG 2.1 p.34–37). */
const CL_CYC=120,CL_PAUSE=5; // s: CPR cycle, limit for a pause in compressions
const CL_PT={name:"Yusuf",age:64,place:"at home"};
const clNew=()=>({t:0,on:false,off:null,pauses:[],log:[],seen:{},paused:false,beat:0});
const clAdd=(k,l,o={})=>P.call.log.push({k,l,t:P.call.t,cyc:P.sx&&P.sx.cyc||0,...o});
const clHas=k=>!!(P.call&&P.call.log.some(e=>e.k===k));
const clN=k=>P.call?P.call.log.filter(e=>e.k===k).length:0;
// pauses in compressions
const clStop=()=>{P.call.off=P.call.t;};
const clGo=why=>{const C=P.call;if(C.off==null)return 0;const s=C.t-C.off;C.pauses.push({t:C.off,s,why});C.off=null;return s;};
function clSay(text,mood){const st=P.sx;st.mate=text;st.mood=mood||"neutral";txSay(text);const e=document.getElementById("clmate");if(e){e.querySelector("p").innerHTML=text;e.querySelector("img").src=txBust(st.mood);}}

/* ---------- orders ---------- */
const CL_ORD=[
 {g:"Airway and access",k:"sga",t:"Insert SGA",once:1,say:"SGA in. Waveform capnography connected."},
 {g:"Airway and access",k:"iv",t:"IV/IO access",once:1,say:"Access is in and flushed."},
 {g:"Drugs",k:"adr",t:"Adrenaline 1 mg",say:"Adrenaline 1 mg given"},
 {g:"Drugs",k:"amio300",t:"Amiodarone 300 mg",say:"Amiodarone 300 mg given"},
 {g:"Drugs",k:"amio150",t:"Amiodarone 150 mg",say:"Amiodarone 150 mg given"},
 {g:"Defibrillation and compressions",k:"vec",t:"Vector change",once:1},
 {g:"Defibrillation and compressions",k:"lucas",t:"Apply LUCAS",once:1,say:"LUCAS is on, continuous mode."}];
// what is still open in this cycle, in order: [key, open question at 45 s, direct prompt at 90 s]
function clOpen(st,c){
  const L=[],d=ccDue(c,st);
  if(!clHas("sga")) L.push(["sga","He's still on the BVM. What do you want for the airway?","Shall I put the SGA in now?"]);
  if(st.cyc>=2&&!clHas("iv")) L.push(["iv","What do we need before any drugs are due?","We still have no IV or IO access."]);
  if(d.includes("adr")) L.push(["adr",`That was shock ${st.shocks}. Which drugs do you want?`,"Is adrenaline due now?"]);
  if(d.includes("amio1")||d.includes("amio2")) L.push(["amio",`That was shock ${st.shocks}. Which drugs do you want?`,"What about amiodarone?"]);
  if(st.shocks>=3&&!clHas("vec")) L.push(["vec","Three shocks and he's still in VF. What about the pads?","Shall we change the pad position before the next check?"]);
  if(st.cyc>=4&&!clHas("lucas")) L.push(["lucas","We're past 6 minutes of manual compressions. What next?","Shall I put the LUCAS on?"]);
  return L;
}
const clEvAt=st=>st.cyc===2&&!st.evd[2]?["consc",70]:st.cyc===5&&!st.evd[5]&&clHas("sga")?["etco2",80]:null;
function clRate(st,c){
  if(!st||st.tag!=="cllive"||st.phase!=="cpr") return 1;
  return P.call.t-st.cs>=CL_CYC?1:clOpen(st,c).length?5:14;
}
function clOrder(k,st,c){
  const o=CL_ORD.find(x=>x.k===k),C=P.call,d=ccDue(c,st),bad=(t,w)=>txErr(t,w,undefined,{always:true}),noIv=()=>{txSound("click");clSay("We don't have IV or IO access yet.","warning");st.miss=(st.miss||0)+1;drawPlayer(`[data-k="${k}"]`);};
  if(o.once&&clHas(k)) return;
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
  if(k==="lucas"&&C.t<360){txSound("click");clSay("The LUCAS is ready. It goes on after 6 minutes.");drawPlayer(`[data-k="${k}"]`);return;}
  clAdd(k,o.t);txLog(true,o.t);txSound("ok");
  clSay(o.g==="Drugs"?`${o.say}, ${txFmt(C.t)}.`:o.say,"happy");
  drawPlayer(o.once?".cl-ord button:not([disabled])":`[data-k="${k}"]`);
}

/* ---------- clock: one ticker per call ---------- */
const CL_MARK={"ccrosc:bp":["o2","SpO₂ titrated to 94–98%"],"ccrosc:co2":["fluid","250 ml fluid bolus"],"ccice:temp":["ice","Ice packs to the axillae and groin"]};
function clTick(C){
  let last=performance.now();
  const id=setInterval(()=>{
    const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;
    if(!P||P.call!==C){clearInterval(id);return;}
    const st=P.sx,el=document.getElementById("player");
    if(!C.on||C.paused||document.hidden||!el||el.hidden||P.status==="complete"||!st||st.fb) return;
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
function clLive(st,c,C,set){
  const co=clCo2(C,st);if(co!=null)set("mv-co2",String(co));
  const off=document.getElementById("cloff");
  if(off){const s=C.off!=null?C.t-C.off:0;off.textContent=s.toFixed(1)+" s";off.parentNode.classList.toggle("over",s>CL_PAUSE);if(s>CL_PAUSE&&!st.warn){st.warn=true;txSound("alert");clSay("Compressions have been off for more than 5 seconds.","urgent");}}
  if(st.phase!=="cpr") return;
  const e=C.t-st.cs,bar=document.getElementById("clbar");
  if(bar){bar.style.width=Math.min(100,e/CL_CYC*100)+"%";set("clcyc",`${txFmt(Math.min(e,CL_CYC)).slice(1)} / 2:00`);}
  const op=clOpen(st,c),ev=clEvAt(st);
  if(ev&&e>=ev[1]&&!(ev[0]==="etco2"&&ccDue(c,st).length&&e<CL_CYC-2)){st.evd[st.cyc]=1;st.evk=ev[0];st.phase="event";txSound("alert");clSay(ev[0]==="consc"?"He's opening his eyes and moving his arms!":"Look at the capnography.","urgent");drawPlayer();return;}
  for(const [at,n] of [[45,1],[90,2]]) if(e>=at&&op[0]&&st.pr[op[0][0]+n]!==st.cyc&&!(n===1&&e>=90)){st.pr[op[0][0]+n]=st.cyc;clSay(op[0][n],"thinking");return;}
  if(e>=CL_CYC&&!st.two){st.two=true;txSound("alert");clSay("Two minutes. Ready for the rhythm check.","pointing");drawPlayer("[data-tx=clchk]");}
}

/* ---------- dispatch and arrival ---------- */
TXS.clbrief={phases:["call","arrive"],init:st=>{st.tag="clbrief";P.call=clNew();},guide:()=>null,
 hint:(c,st)=>st.phase==="arrive"?"Absent or agonal breathing: if in doubt, assume cardiac arrest.":"",
 body:st=>`<div class="cl-scene"><img src="sc/cover-cardiac.webp" alt="Two paramedics kneeling in a living room"><div class="cl-cap"><span class="label">${st.phase==="call"?"Call 1 · dispatch":"Call 1 · on arrival"}</span><h2>${st.phase==="call"?"Collapse at home":`${CL_PT.name}, ${CL_PT.age}`}</h2></div></div>
  ${st.phase==="call"?`<div class="cl-disp"><p><b>NCC:</b> “${CL_PT.age}-year-old man, collapsed at home, not breathing normally. His son is doing compressions with telephone guidance.”</p></div>
   <p>You are the team leader. Give the orders, and your crew carries them out. You stay with this patient from arrival to handover.</p>
   <ul class="cl-how"><li><b>The clock runs</b> while you work. The 2 minutes of CPR are shortened.</li><li><b>Compressions off</b> is timed at every rhythm check and shock. Keep each pause under 5 seconds.</li><li>Your timeline is shown at the end.</li></ul>`
  :rxHead("He is unresponsive, with agonal breathing. What are your first orders?")+rxOpts("clarr",["Insert the SGA, then start compressions","Start CPR, attach the defibrillator, update NCC","Check the blood pressure, then attach the monitor"])+`<div class="src">Source: CPG 2.1 pp.34, 36</div>`}`,
 foot:st=>st.phase==="call"?`<button class="btn wide" data-tx="clarrive">Arrive on scene</button>`:""};

/* ---------- the arrest, live ---------- */
TXS.cllive={phases:["ready","check","charge","clear","shock","cpr"],
 init:st=>{Object.assign(st,{tag:"cllive",cyc:1,shocks:0,cs:0,lastAdr:null,amio1:false,amio2:false,given:[],evd:{},pr:{},energy:150,vk:0,vplaced:{},ns:false,mate:"Pads are on. Compressions are running. Tell me when to stop for the rhythm check."});setTimeout(()=>{if(P&&P.sx===st)txSay(st.mate)},250);},
 guide:()=>null,
 hint:(c,st)=>{
  if(st.phase==="check") return c.rh[st.cyc-1]==="ROSC"?"An organised rhythm: check for a pulse.":"No organised QRS, chaotic waves.";
  if(st.phase==="charge") return `LP15: ${CC_EN.LP15.join(", ")} J for shocks 1, 2 and 3 onwards.`;
  if(ccEv(st)) return ccEv(st).h;
  if(st.phase==="vecpads") return CC_VEC[Math.min(st.vk,1)].tip;
  if(st.phase==="cpr"){const o=clOpen(st,c);return o.length?o[0][2]:"Nothing is due now. Continue CPR.";}
  return "Keep every pause in compressions under 5 seconds.";},
 body:(st,c)=>{
  const C=P.call,r=c.rh[st.cyc-1],ph=st.phase,ev=ccEv(st),off=C.off!=null,chk=ph==="check",n=k=>clN(k);
  const strip=chk?ccStrip(r,st.cyc):null;
  const status=chk?`<b>Rhythm check ${st.cyc}</b> · compressions stopped`:ph==="clear"?"<b>Charged</b> · compressions continue":ph==="shock"?`<b>${st.done?"Shock delivered":"Everyone clear"}</b> · compressions stopped`:ph==="charge"?"<b>CPR in progress</b> · charging":ev?ev.st:"<b>CPR in progress</b>"+(clHas("lucas")?" · LUCAS":" · compressions 100–120/min");
  const mon=`<div class="cl-mon${st.flash?" flash":""}">`+rxMonitor({rhythm:chk?(r==="ROSC"?"sin":"VF"):off?"asys":"cpr",rate:92,strip,live:chk,hr:null,co2:clCo2(C,st),energy:["charge","clear","shock"].includes(ph)?st.energy:null,clock:txFmt(C.t),aria:chk?"Rhythm check":off?"Compressions stopped":"CPR in progress",status})+`</div>`;st.flash=false;
  const bar=`<div class="cl-row">${ph==="cpr"?`<div class="cl-cyc"><span>CPR cycle ${st.cyc}</span><div><i id="clbar" style="width:${Math.min(100,(C.t-st.cs)/CL_CYC*100)}%"></i></div><b id="clcyc">${txFmt(Math.min(C.t-st.cs,CL_CYC)).slice(1)} / 2:00</b></div>`
    :`<div class="cl-off${off?"":" idle"}"><span>${off?"Compressions off":"Compressions running"}</span>${off?`<b id="cloff">${(C.t-C.off).toFixed(1)} s</b><em>limit 5 s</em>`:""}</div>`}
   <i class="cl-beat${off?" off":""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21S3 14.6 3 8.6A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg></i><button class="cl-pz" data-tx="clpz" aria-label="${C.paused?"Resume":"Pause"} the clock">${C.paused?"Resume":"Pause"}</button></div>`;
  const mate=`<div class="mate cl-mate" id="clmate"><img src="${txBust(st.mood)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
  const cnt=`<div class="ccstrip"><span>Shocks <b>${st.shocks}</b></span><span>Adrenaline <b>${n("adr")} mg</b></span><span>Amiodarone <b>${n("amio300")*300+n("amio150")*150} mg</b></span></div>`;
  let main="";
  if(C.paused) main=`<div class="info">The clock is stopped. Resume it to continue the call.</div>`;
  else if(chk) main=rxHead("Decide")+rxOpts("clrh",["Shockable: resume compressions and charge","Non-shockable: resume CPR","Organised rhythm: check for a pulse"]);
  else if(ph==="charge") main=rxHead(`Shock ${st.shocks+1}: select the energy on the LP15`)+`<div class="seg cl-en">${[120,150,200,300,360].map(v=>`<button class="segb" data-tx="clen" data-v="${v}" aria-pressed="${st.energy===v}">${v}</button>`).join("")}</div>`;
  else if(ph==="vecpads"){const k=Math.min(st.vk,1),p=CC_VEC[k],pz=st.vplaced[p.id]&&p.zones.find(z=>z.id===st.vplaced[p.id]);
   main=rxHead(`Vector change · ${p.label}`,`Tap where the ${p.name} pad goes.`)+`<div class="ccpad1">${rxBody(p.view,st.vplaced[p.id]?[]:p.zones,pz?[{z:pz.z,cls:"padp"}]:[],st,"clvz",p.lab,p.photo)}</div>`;}
  else if(ev) main=rxHead(ev.q)+rxOpts("clev",ev.o)+`<div class="src">Source: ${ev.src}</div>`;
  else if(ph==="cpr") main=`<div class="cl-ord">${[...new Set(CL_ORD.map(o=>o.g))].map(g=>`<section><span class="label">${g}</span><div>${CL_ORD.filter(o=>o.g===g).map(o=>{const d=o.once&&clHas(o.k);return `<button class="${d?"done1":""}" data-tx="clord" data-k="${o.k}" ${d?"disabled":""}>${d?I.check:""}${o.t}</button>`}).join("")}</div></section>`).join("")}</div>`;
  return mon+bar+mate+main+(["cpr","ready"].includes(ph)?cnt:"");},
 foot:st=>{const b=(a,t,cls="",d="")=>`<button class="btn wide ${cls}" data-tx="${a}" ${d}>${t}</button>`;
  if(P.call.paused) return b("clpz","Resume clock");
  if(st.phase==="ready") return b("clchk","Stop for rhythm check");
  if(st.phase==="cpr") return P.call.t-st.cs>=CL_CYC?b("clchk","Stop for rhythm check"):b("clchk","Rhythm check at 2:00","","disabled");
  if(st.phase==="charge") return b("clcharge","Charge");
  if(st.phase==="clear") return b("clclear","Stand clear");
  if(st.phase==="shock") return st.done?b("clres","Resume CPR"):b("clshock","⚡ Shock","shock");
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
 body:st=>rxHead(`Handover: ${CL_PT.name}, ${CL_PT.age}`,`Medical arrest at home, ROSC at ${txFmt(P.call.rosc||0)}. Complete the rest.`)+`<div class="cl-ho">${CL_HO.map(f=>`<div><span id="ho-${f.k}">${f.t}</span><div class="seg" role="group" aria-labelledby="ho-${f.k}">${f.o.map(([v,l])=>`<button class="segb" data-tx="clho" data-k="${f.k}" data-v="${v}" aria-pressed="${String(st.v[f.k])===String(v)}">${l}</button>`).join("")}</div></div>`).join("")}</div><div class="src">Source: CPG 2.6 p.55 (prenotification, cooling measures)</div>`,
 foot:st=>`<button class="btn wide" data-tx="clhok" ${CL_HO.every(f=>st.v[f.k]!==undefined)?"":"disabled"}>Give the handover</button>`};

/* ---------- debrief ---------- */
function clRows(){ // what was due in which cycle, against what was done
  const L=P.call.log,g=(k,i=0)=>L.filter(e=>e.k===k)[i];
  return [["Adrenaline 1 mg","after shock 3",3,g("adr")],["Amiodarone 300 mg","after shock 3",3,g("amio300")],["Vector change","CPR after shock 3",3,g("vec")],["Adrenaline 1 mg","4 minutes later",5,g("adr",1)],["Amiodarone 150 mg","after shock 5",5,g("amio150")]]
   .map(([t,d,cy,e])=>({t,d,e,ok:!!e&&e.cyc===cy}));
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
  return rxHead("Your timeline",`${CL_PT.name}, ${CL_PT.age} · ROSC after ${clN("shock")} shocks`)+clBand()+
  `<div class="tiles"><div class="tile"><b>${f?txFmt(f.t):"—"}</b><span>First shock</span></div><div class="tile"><b style="color:${ov?"var(--bad)":"var(--good)"}">${mx.toFixed(1)} s</b><span>Longest pause · target under 5 s</span></div><div class="tile"><b style="color:${ok===R.length?"var(--good)":"var(--bad)"}">${ok} / ${R.length}</b><span>Given in the correct cycle</span></div></div>
  <div class="cl-due">${R.map(r=>`<div class="${r.ok?"ok":"no"}">${r.ok?I.check:I.x}<b>${r.t}</b><span>${r.d}</span><em>${r.e?(r.ok?txFmt(r.e.t):`late, ${txFmt(r.e.t)}`):"not given"}</em></div>`).join("")}</div>
  ${ov?`<p class="note">${ov} of ${C.pauses.length} pauses were over 5 seconds: ${[...new Set(C.pauses.filter(p=>p.s>CL_PAUSE).map(p=>p.why))].join(", ")}. Decide the next step before compressions stop.</p>`:""}
  <details class="cl-all"><summary>Full timeline</summary><ol class="nbtl">${C.log.map(e=>`<li class="ok"><time>${txFmt(e.t)}</time><span>${e.l}</span></li>`).join("")}</ol></details>
  <div class="src">Source: CPG 2.1 pp.34–37 · CPG 2.6 pp.54–55</div>`;},
 foot:()=>`<button class="btn ghost" data-act="retake" style="flex:0 0 auto">Run the call again</button><button class="btn wide" data-tx="intro-go">Finish</button>`};

/* ---------- shared stages, worded for this patient ---------- */
{const G=TXS.ccrosc.guide,B=TXS.ccrosc.body,H=TXS.ccrosc.hint,PG=TXS.ccpads.guide,IG=TXS.ccice.guide;
 TXS.ccpads.guide=s=>P.call?[["urgent","Compressions are running. Pads next: tap where each pad goes."]]:PG(s);
 TXS.ccrosc.guide=s=>P.call?[["happy",`${CL_PT.name} has a pulse: ROSC at ${txFmt(P.call.rosc||0)}, after ${clN("shock")} shocks. He is ventilated through the SGA. What do you want first?`]]:G(s);
 TXS.ccice.guide=s=>P.call?[["thinking",`${CL_PT.name} is still comatose, GCS 3. Do we cool him?`]]:IG(s);
 TXS.ccrosc.hint=(c,st)=>P.call&&st.phase==="dest"?"Rapid movement soon after ROSC can cause re-arrest.":H(c,st);
 TXS.ccrosc.body=(st,c)=>(P.call&&st.phase==="o2"?`<div class="cl-scene full"><img src="sc/cover-cardiac.webp" alt="The patient on the floor of the living room with pads on, the crew beside him"></div>`:"")+(P.call&&st.phase==="dest"
  ?rxMonitor({rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64",aria:"ROSC, stable readings",status:`ROSC at <b>${txFmt(P.call.rosc||0)}</b>`})+rxHead("The stretcher is beside him. His son asks why you aren't leaving yet. What is the plan?")+rxOpts("clmove",["Move him now, as quickly as possible","Avoid rapid movement for up to 10 minutes, then transport with prenotification","Stay on scene until he regains consciousness"])+`<div class="src">Source: CPG 2.6 p.55</div>`:B(st,c));
}

/* ---------- clicks ---------- */
function clClick(t,st){
  const a=t.dataset.tx,C=P.call,c=rxCase(P.steps[P.i]),i=t.dataset.i!==undefined?+t.dataset.i:null,bad=(h,w,o)=>txErr(h,w,o,{always:true});
  switch(a){
  case "clarrive": txSound("click");st.phase="arrive";drawPlayer();return true;
  case "clarr": if(i!==1) return bad("First orders",i===0?"The airway comes after the first rhythm assessment. Start CPR and attach the defibrillator first.":"Unresponsive with agonal breathing is cardiac arrest. Don't delay compressions for a blood pressure."),true;
    C.on=true;clAdd("cpr","CPR started, NCC updated");clTick(C);txOk("CPR started, 00:00. Defibrillator coming out, NCC updated.",{next:"END"});return true;
  case "clpz": C.paused=!C.paused;txSound("click");txHush();drawPlayer(".cl-pz");return true;
  case "clchk": st.cyc=st.phase==="ready"?1:st.cyc+1;st.given=[];st.two=false;st.warn=false;clStop();clAdd("check","Rhythm check "+st.cyc);st.phase="check";st.hint=false;st.mate="Compressions stopped.";st.mood="neutral";txSound("click");clTop();return true;
  case "clrh": {const r=c.rh[st.cyc-1];
    if(r==="ROSC"){if(i!==2) return bad("Rhythm check","There is an organised rhythm on the monitor. Check for a pulse."),true;
      clGo("rhythm check");C.rosc=C.t;clAdd("rosc","ROSC");txOk(`Pulse present: ROSC at ${txFmt(C.t)}.`,{next:"END"});return true;}
    if(i!==0) return bad("Rhythm check","This is VF: chaotic waves with no organised QRS. It is shockable."),true;
    clGo("rhythm check");st.phase="charge";st.hint=false;txSound("ok");txLog(true,"VF recognised");clSay("VF. Back on the chest. What energy?");clTop();return true;}
  case "clen": st.energy=+t.dataset.v;txSound("click");drawPlayer(`[data-v="${t.dataset.v}"]`);return true;
  case "clcharge": {const want=ccEnergy(c,st.shocks);
    if(st.energy!==want) return bad(`${st.energy} J`,`LP15: ${CC_EN.LP15.join(", ")} J for shocks 1, 2 and 3 onwards. Shock ${st.shocks+1} is ${want} J.`),true;
    st.phase="clear";if(txSoundOn()&&txAC)try{[400,560,760,1000].forEach((f,k)=>txTone(f,.16,"sine",.07,k*.14))}catch(e){}clSay(`${want} joules, charged.`,"warning");drawPlayer("[data-tx=clclear]");return true;}
  case "clclear": clStop();st.warn=false;st.done=false;st.phase="shock";txSound("click");clSay("Clear!","urgent");drawPlayer("[data-tx=clshock]");return true;
  case "clshock": st.shocks++;st.done=true;st.flash=true;clAdd("shock",`Shock ${st.shocks}, ${st.energy} J`);txLog(true,"Shock "+st.shocks);txSound("snap");st.mate="Shock delivered.";drawPlayer("[data-tx=clres]");return true;
  case "clres": {const s=clGo("shock");st.phase="cpr";st.cs=C.t;st.given=[];st.two=false;st.hint=false;txSound("click");clSay(s>CL_PAUSE?`Back on the chest. That pause was ${Math.round(s)} seconds.`:"Back on the chest. Pause under 5 seconds.",s>CL_PAUSE?"warning":"happy");clTop();return true;}
  case "clord": clOrder(t.dataset.k,st,c);return true;
  case "clvz": {const p=CC_VEC[st.vk],z=p&&p.zones.find(x=>x.id===t.dataset.z);if(!z)return true;
    if(!z.ok){st.wrongId=z.id;return bad(z.label,p.tip,"Poor pad placement leads to ineffective defibrillation."),true;}
    st.vplaced[p.id]=z.id;st.wrongId=null;st.hint=false;st.vk++;txSound("snap");
    if(st.vk>=CC_VEC.length){st.vec=true;clAdd("vec","Vector change: anterior-posterior pads");txLog(true,"Vector change");st.phase="cpr";clSay("Pads are anterior-posterior now.","happy");}
    drawPlayer();return true;}
  case "clev": {const ev=ccEv(st);if(i!==ev.a) return bad("Not quite",ev.no[i]),true;
    txLog(true,st.evk);txSound("ok");st.hint=false;
    if(ev.then){clAdd("assess","Paused to assess for ROSC: none");st.phase="event2";clSay("No pulse. He lost consciousness as soon as I stopped. Compressions are back on.","warning");clTop();return true;}
    if(st.evk==="etco2"){clAdd("co2","EtCO₂ rise to 44 mmHg");st.phase="cpr";st.cs=Math.min(st.cs,C.t-CL_CYC);st.two=true;clSay("EtCO₂ is 44. Ready to check the rhythm and pulse.","pointing");clTop();return true;}
    clAdd("ket","CPR-induced consciousness: ketamine 1 mg/kg (CCP)");st.phase="cpr";clSay("Ketamine given by the CCP. He has settled, and CPR continues.","happy");clTop();return true;}
  case "clmove": if(i!==1) return bad("Plan",i===0?"Rapid movement soon after ROSC may cause re-arrest. Avoid it for up to 10 minutes.":"Waiting for consciousness delays hospital care. After up to 10 minutes without rapid movement, start transport."),true;
    clAdd("move","Hospital prenotified");txOk("Avoid rapid movement for up to 10 minutes after ROSC, then start transport and prenotify the hospital.",{next:"END"});return true;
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
