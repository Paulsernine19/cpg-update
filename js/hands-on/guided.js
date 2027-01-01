/* ============================ CALL 1, GUIDED (user, 2027-01-01: the full call is too complicated for a new learner) ============================
   Two levels of the same call. Guided (C.easy, the default of cl-1 and all that is needed to complete the lesson): the crew does the routine work (assessment, timer, SGA, access, switches, LUCAS, shocks 2 to 5) by itself, and the learner
   makes ten decisions, mostly on what v2.6 changed (GD_L = list in the debrief). No order menu, the clock waits while a question is open, a wrong answer shows its reason at once. Team leader = the whole call with all orders (call.js), optional.
   How: GD_E = what happens in the CPR of each cycle, one step after the other, with time to read each line (gdRead); the steps are the same orders (clOrder), questions and events as in the full call.
   Shocks 2 to 5 are given by the crew (gdWatch) through the same click rules. Left out: the steps after ROSC other than cooling, and the handover. Texts of the drug questions: GD_Q. */
let gdLead=(()=>{try{return new URLSearchParams(location.search).get("level")==="2"}catch(e){return false}})(); // next run = Team leader (index.html?call=1&level=2 for reviewers)
const gdOn=()=>!!(P&&P.call&&P.call.easy);
const GD_Q={
 s3:{q:"That was shock 3. Which drugs are due now?",o:["Adrenaline 1 mg only","Adrenaline 1 mg and amiodarone 300 mg","Amiodarone 300 mg only"],a:1,
  no:["Amiodarone is due as well: the first dose, 300 mg, is given after the 3rd shock.",null,"Adrenaline is due as well: in a shockable rhythm the first dose is given after the 3rd shock."],h:"Both first doses depend on the number of shocks.",src:"CPG 2.1 pp.35–36",give:["adr","amio300"],ask:"He's still in VF after three shocks. Access is ready."},
 s5:{q:"That was shock 5. Which drugs are due now?",o:["Adrenaline 1 mg and amiodarone 150 mg","Adrenaline 1 mg and amiodarone 300 mg","Adrenaline 1 mg only"],a:0,
  no:[null,"300 mg was the first dose. The second dose of amiodarone is 150 mg.","Amiodarone is due as well: the second dose, 150 mg, is given after the 5th shock."],h:"The last adrenaline was 4 minutes ago. Which amiodarone dose comes second?",src:"CPG 2.1 pp.35–36",give:["adr","amio150"],ask:"Five shocks. The last adrenaline was 4 minutes ago."}};
const GD_E={1:["tm","sga"],2:["tm","iv","son","gt"],3:["tm","?s3","ap","vec","trans","prep"],4:["tm","lucas","wake","move"],5:["tm","?s5","co2"]};
const gdRead=t=>Math.min(7,Math.max(2.4,1.3+String(t||"").replace(/<[^>]*>/g,"").length*.05)); // s to read or hear a line
const gdWatch=st=>gdOn()&&st.tag==="cllive"&&st.cyc>1&&["check","charge","clear","shock"].includes(st.phase); // the crew does it
const gdTap=(tx,st,i)=>clClick({dataset:{tx,...(i!==undefined?{i}:{})}},st);
function gdStep(k,st,c){const C=P.call;
  if(k[0]==="?"){st.gd=k.slice(1);st.phase="gdq";st.hint=false;clSay(GD_Q[st.gd].ask,"thinking");clTop();return;}
  if(k==="son"){clAdd("cause",clK().cause.log);clSay("His son says he had chest pain for an hour, then he collapsed. It points to his heart.","thinking");return;}
  if(k==="ap"){clSay("Three shocks and still VF. It's time for the vector change: the pads move to anterior-posterior.","pointing");return;}
  if(k==="wake"){clEvStart(st,"consc");return;}
  if(k==="co2"){clEvStart(st,"etco2");return;}
  if(k==="move"){clMove(st);clSay("He's in the ambulance and we're moving. The LUCAS kept running.","pointing");drawPlayer();return;}
  clOrder(k,st,c);}
function gdLive(st,c,C,set){const key=st.phase+st.cyc;
  if(st.gk!==key){st.gk=key;st.gt=C.rt;}const d=C.rt-st.gt;
  if(st.phase!=="cpr"){st.gw=1;
    if(!gdWatch(st)) return GD0.live(st,c,C,set);
    st.warn=true;GD0.live(st,c,C,set);if(P.sx!==st||st.phase+st.cyc!==key) return;
    if(st.phase==="check"&&d>=3.6){const ro=c.rh[st.cyc-1]==="ROSC";if(ro)C.mon={rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64"};gdTap("clrh",st,ro?2:0);}
    else if(st.phase==="charge"&&st.chg==null&&d>=2.2) gdTap("clcharge",st);
    else if(st.phase==="clear"&&d>=1.5) gdTap("clclear",st);
    else if(st.phase==="shock"&&!st.done&&d>=1.4) gdTap("clshock",st);
    return;}
  if(st.gc!==st.cyc){st.gc=st.cyc;st.gl=[...(GD_E[st.cyc]||[])];st.gw=1;}
  if(st.gw){st.gw=0;st.gn=C.rt+gdRead(st.mate);}
  const e=C.t-st.cs;if(st.tm&&document.getElementById("clcyc")){clRing(e/CL_CYC);set("clcyc",txFmt(Math.min(e,CL_CYC)).slice(1));}
  const co=clCo2(C,st);if(co!=null){set("mv-co2",String(co));set("mv-co2s",String(co));}
  if(clIns()!=null){st.gn=C.rt+1.5;st.gi=1;return;}
  if(st.gi){st.gi=0;st.gn=C.rt+gdRead(st.mate);} // the line after the SGA check
  if(C.rt<st.gn) return;
  if(st.gl.length){gdStep(st.gl.shift(),st,c);if(st.phase==="cpr") st.gn=C.rt+gdRead(st.mate);return;}
  if(e>=CL_CYC) gdTap("clchk",st);}
const gdScene=(st,mid,main)=>`${povScene(st)}<div class="pv-top">${mid}</div><div class="pv-gap"></div>${main?`<div class="pv-main">${main}</div>`:""}`;
const gdMate=st=>`<div class="mate cl-mate" id="clmate"><img src="${clFace(st)}" alt="Crew mate" width="48" height="48"><div class="bubble" role="status"><p>${st.mate}</p></div></div>`;
function gdBody(st,c){const C=P.call,ph=st.phase,mon=clMonHTML(st,c);
  if(C.paused) return GD0.body(st,c);
  if(ph==="gdq"){const q=GD_Q[st.gd],s=gdScene(st,mon+`<div class="pv-l">${gdMate(st)}</div>`,rxHead(q.q)+clOpts(st,"gdq",q.o,"gd"+st.gd)+`<div class="src">Source: ${q.src}</div>`);return s;}
  if(ph==="cpr"){const e=Math.min(C.t-st.cs,CL_CYC);return gdScene(st,mon+`<div class="pv-l">${gdMate(st)}<div class="cl-row">${st.tm?clDial("clcyc",e/CL_CYC,`CPR cycle ${st.cyc}<small>of 2:00</small>`,"",txFmt(e).slice(1)):`<div class="cl-off idle"><span>Compressions running</span></div>`}<button class="cl-pz" data-tx="clpz" aria-label="Pause the clock">Pause call</button></div></div>`);}
  if(gdWatch(st)){const s=gdScene(st,mon+`<div class="pv-l">${gdMate(st)}</div>`);st.flash=st.move=false;return s;}
  return GD0.body(st,c);}
/* the ten decisions: [title, which wrong decisions count (key of clDbt, or the button), v2.6, v2.5 (only when the course documents the change), source] */
const GD_L=()=>{const U=CL_UPD;return [
 ["Pad position",/^pad/,"Anterior pad below the right clavicle, lateral pad on the left mid-axillary line just under the armpit.","","CPG 2.1 p.34 · ERC Guidelines 2025 Adult ALS p.19"],
 ["First rhythm and shock",/^rh|^clshock$/,"VF is shockable. Everyone clear, then shock.","","CPG 2.1 pp.34–36"],
 ["Drugs after shock 3",/^gds3/,"Adrenaline 1 mg and amiodarone 300 mg.","Adrenaline after the 2nd shock.","CPG 2.1 p.36 · Summary p.1"],
 ["Vector change",/^vpad/,U.vec.now,U.vec.was,U.vec.src],
 ["Transport plan",/^trans/,U.trans.now+" "+clK().trans.own,"",U.trans.src],
 ["CPR with the extra help",/^crew/,"Continuous compressions, one ventilation every 6 seconds.","",clK().crew.src],
 [U.nmb.t,/^consc|^nmb|^evrosc/,U.nmb.now,"",U.nmb.src],
 ["Drugs after shock 5",/^gds5/,"Adrenaline 1 mg, 4 minutes after the first dose, and amiodarone 150 mg.",U.amio.was.replace("150 mg","Amiodarone 150 mg"),U.amio.src],
 ["Sudden rise in EtCO₂",/^etco2/,"Possible ROSC: check the rhythm and pulse.","","CPG 2.1 p.35"],
 [U.ice.t,/^ice/,U.ice.now,U.ice.was,U.ice.src]];};
function gdDeb(){const E=P.call.err,L=GD_L().map(r=>({r,no:E.some(e=>r[1].test(e.d||e.tx||""))})),n=L.filter(x=>!x.no).length,g=CL_UPD.gt;
  return `<div class="cl-main ${n===L.length?"ok":"pr"}">${n===L.length?I.check:I.warn}<div><h3>${n} of ${L.length} decisions right the first time</h3><p>${clK().pt.name} has ROSC after ${clN("shock")} shocks and is on the way to hospital.</p></div></div>${rxHead("Your decisions")}
  <ol class="gd-l">${L.map(({r,no},i)=>`<li class="${no?"no":"ok"}"><b class="n">${no?i+1:I.check}</b><div><h4>${r[0]}${no?" <small>needed another try</small>":""}</h4>${r[3]?`<p class="was"><b>v2.5</b> ${r[3]}</p>`:""}<p>${r[3]?"<b>Now</b> ":""}${r[2]}</p><div class="src">Source: ${r[4]}</div></div></li>`).join("")}</ol>
  <div class="info"><b>Done by the crew: gastric tube via the SGA.</b> ${g.now} Source: ${g.src}</div>
  <div class="gd-next"><h4>Team leader level (optional)</h4><p>The same call, but you give every order: timer, airway, drugs, LUCAS and all five shocks.</p><button class="btn ghost" data-tx="gdlead">Start Team leader</button></div>`;}
const GD0={live:clLive,rate:clRate,click:clClick,evgo:clEvGo,go:txGo,body:TXS.cllive.body,foot:TXS.cllive.foot,hint:TXS.cllive.hint};
{const B=TXS.clbrief,bi=B.init,bb=B.body,bf=B.foot,bh=B.hint,D=TXS.cldeb,di=D.init,db=D.body,df=D.foot,ig=TXS.ccice.body;
 clLive=(st,c,C,set)=>C.easy&&!P.re?gdLive(st,c,C,set):GD0.live(st,c,C,set);
 clRate=function(st,c){if(!gdOn()||!st||st.tag!=="cllive") return GD0.rate(st,c);const p=st.phase;
  if(["gdq","crew","trans","vecpads","event","event2"].includes(p)||p==="check"&&st.cyc===1) return 0; // the clock waits while a question is open
  if(p!=="cpr"||!st.tm) return 1;const e=P.call.t-st.cs;return st.gl&&st.gl.length||P.call.rt<(st.gn||0)||clIns()!=null?e<108?4:0:40;};
 clEvGo=function(st){const p=st.phase;GD0.evgo(st);if(!gdOn()||p!=="evchk") return; // no pulse: the crew resumes
  clGo("assessing for ROSC");clAdd("assess","Paused to assess for ROSC: none");st.phase="evres";st.evw=null;clSay("No pulse, so this is not ROSC. The LUCAS is running again.","warning");clTop();};
 txGo=function(n){if(gdOn()&&P.sx.tag==="ccice"&&n==="temp"){clAdd("ice","Ice packs to the axillae and groin");P.call.upd.ice=1;n="END";}return GD0.go(n);};
 clClick=function(t,st){const a=t.dataset.tx,C=P.call;
  if(a==="gdlead"){const id=P.l.id;if(!S.done[id]){S.done[id]=true;save();}gdLead=true;closeLesson();openLesson(id);gdLead=false;return true;}
  if(a==="gdlv"){C.easy=t.dataset.v==="1";txSound("click");drawPlayer(`[data-tx=gdlv][data-v="${t.dataset.v}"]`);return true;}
  if(!C.easy||P.re) return GD0.click(t,st);
  if(a==="clacc") P.steps=P.steps.filter(s=>!["ccrosc","clhand"].includes(s.stage));
  if(a==="clarrive"){GD0.click(t,st);Object.assign(st,{phase:"arrive",ck:clK().chkO.slice(),mate:"He isn't responding, and he only gasps. This is a cardiac arrest.",mood:"urgent"});txSay(st.mate);drawPlayer();return true;}
  if(a==="gdcpr"){C.on=true;C.hdn=1;clAdd("cpr","CPR started, NCC updated, help requested");txSound("ok");clRadio(st);return true;}
  if(a==="gdgo"){if(st.phase==="cpr"){st.gn=0;txSound("click");}return true;}
  if(a==="gdq"){const q=GD_Q[st.gd],i=+t.dataset.i;if(i!==q.a) return txErr(st.gd==="s3"?"Drugs after shock 3":"Drugs after shock 5",q.no[i],undefined,{always:true,src:q.src}),true;
   st.phase="cpr";st.hint=false;txLog(true,"Drugs");st.gl.unshift(q.give[1]);clOrder(q.give[0],st,rxCase(P.steps[P.i]));st.gw=1;clTop();return true;}
  return GD0.click(t,st);};
 B.init=(st,c)=>{bi(st,c);P.call.easy=P.l.id==="cl-1"&&!clAgain&&!gdLead;if(P.l.id==="cl-1"&&gdLead){const u=new URLSearchParams(location.search);if(u.get("level"))gdLead=false;}};
 B.body=(st,c)=>gdOn()&&st.phase==="arrive"?gdScene(st,`<div class="pv-l">${gdMate(st)}</div>`):bb(st,c);
 B.hint=(c,st)=>gdOn()?"":bh(c,st);
 B.foot=(st,c)=>{if(st.phase==="call"&&!st.cfs&&P.l.id==="cl-1"&&!P.call.hard){const e=P.call.easy;
   return `<div class="gd-lv">${S.done["cl-1"]||!e?`<div class="seg" role="group" aria-label="Level">${[["1","Guided"],["2","Team leader"]].map(([v,l])=>`<button class="segb" data-tx="gdlv" data-v="${v}" aria-pressed="${e===(v==="1")}">${l}</button>`).join("")}</div>`:""}<p class="sub">${e?"Guided: the crew does the routine work, you make the key decisions. Accept the call to start.":"Team leader: you give every order. Accept the call to start."}</p></div>`;}
  return gdOn()&&st.phase==="arrive"?`<button class="btn wide" data-tx="gdcpr">Start CPR</button>`:bf(st,c);};
 TXS.cllive.body=(st,c)=>gdOn()&&!P.re?gdBody(st,c):GD0.body(st,c);
 TXS.cllive.hint=(c,st)=>!gdOn()?GD0.hint(c,st):st.phase==="gdq"?GD_Q[st.gd].h:st.phase==="cpr"||gdWatch(st)?"":GD0.hint(c,st);
 TXS.cllive.foot=(st,c)=>{if(!gdOn()||P.re||P.call.paused) return GD0.foot(st,c);
  if(st.phase==="cpr") return `<button class="btn ghost wide" data-tx="gdgo">Skip ahead</button>`;
  if(gdWatch(st)) return `<p class="sub" style="margin:0 auto;text-align:center">${st.cyc>5?"The crew checks the rhythm.":st.phase==="check"?"The crew checks the rhythm. Watch the screen.":`The crew gives shock ${st.done?st.shocks:st.shocks+1}.`}</p>`;
  return st.phase==="gdq"?"":GD0.foot(st,c);};
 D.init=(st,c)=>{if(gdOn())st.tag="cldeb";else di(st,c);};
 D.body=(st,c)=>gdOn()?gdDeb():db(st,c);
 D.foot=(st,c)=>gdOn()?`<button class="btn wide" data-tx="intro-go">Finish</button>`:df(st,c);}
