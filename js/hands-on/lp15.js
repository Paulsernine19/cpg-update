/* ============================ LIFEPAK 15 CLOSE-UP (native) ============================
   Front panel of the LP15 for every shock of the calls. Setting the lead to Paddles is not asked for (user, 2026-12-30: not an objective): the crew mate says it is done, in the first line of cllive.
   For every shock (user, 2026-12-29: the same way from the first to the last) the device has already selected the energy (200, 300, 360 J; user, 2026-12-28): the learner presses CHARGE,
   calls "Stand clear" and presses the shock button.
   Child (Call 2): the device starts at its adult 200 J and the learner sets 4 J/kg with ENERGY SELECT (lpEnergy); the setting stays for the next shocks.
   Drawn after the user's photo of the device.
   st.chg = clock time when charging began (null when not charging); st.hd = a crew member is still holding his arm (first shock after the IV or IO access was ordered, once per call; before 2026-12-30 it was shock 2). */
const LP_J=[2,3,4,5,6,7,8,9,10,15,20,30,50,70,100,125,150,175,200,225,250,275,300,325,360],LP_T=2.4,LP_HD=1.6; // J (position of the dial); s to charge; s until the head is clear
/* Screen of the LIFEPAK 15 (user's reference picture, 2026-12-28): HR, SpO2, CO2, NIBP on the left, their traces on the right, clock, batteries and energy on top. Used for the monitor in the scene view (lpMon),
   the close-up (lpHTML) and, simplified, the device in the scene (povLp). A value that is not measured is "---" with a dashed trace: never fill in values the case does not have.
   o: ecg = rxTrace type | "off", rate, lead, hr, spo, co2, bp "84/50", clock, j */
const LP_DASH='<svg class="d" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H300" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="14 12"/></svg>';
// capnography: 6 s fill the screen (30:2: 21 s, child 15:2: 12 s, so the last two ventilations stay in view between the compressions and a flat trace always means no ventilation), one wave per ventilation really given (C.vt = [time, value], clVent in call.js), height on a scale of 0 to 50; redrawn by clCap
function lpCapD(now){const C=P.call,W=cl302()?clKid()?12:21:6,X=t=>(600-(now-t)*600/W).toFixed(1);let d="M0 74";for(const [t,v] of [...(C.vt||[])].reverse()){if(now-t>W+1.8||t>now) continue;const h=74-Math.min(50,v)/50*66,e=now-t,S=[[0,74],[.2,h+5],[1.3,h],[1.45,74]];
  for(let i=0;i<4&&S[i][0]<=e;i++) d+=`L${X(t+S[i][0])} ${S[i][1].toFixed(1)}`;if(e<1.45) return d+`L600 ${e<.2?(74+(h-69)*e/.2).toFixed(1):h.toFixed(1)}`;}return d+"L600 74";}
const lpCap=()=>`<svg class="cap" viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true"><path id="lmcap" d="${lpCapD(P.call.rt||0)}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
function lpScr(o){const c=(k,l,u,v)=>`<div class="lm-c ${k}"><span>${l}<i>${u}</i></span><b${k==="co"?' id="mv-co2"':""}>${v}</b></div>`,bt=n=>`<i class="bt">${n}<svg viewBox="0 0 10 18"><path d="M3 0h4v2h2v16H1V2h2z" fill="#2FBF7A" stroke="#12161C"/><path d="M1 7h8M1 12h8" stroke="#12161C"/></svg></i>`;
  return `<div class="lm"><div class="lm-n">${c("hr","HR","",o.hr??"---")}${c("sp","SpO2","%",o.spo??"---")}${c("co","CO2","mmHg",o.co2??"---")}${c("bp","NIBP","mmHg",o.bp?o.bp.replace("/","<s>/</s><br>"):"---")}</div>
   <div class="lm-w"><div class="lm-t" aria-hidden="true"><span id="mv-clk">${o.clock||""}</span>${bt(1)}${bt(2)}<i class="bt">⚡${o.j}J</i></div>
    <div class="lm-r e"><em>${o.lead||"Paddles"}</em>${o.ecg==="off"?LP_DASH:rxTrace(o.ecg,o.rate||90)}</div><div class="lm-r s"><em>SpO2</em>${o.spo!=null?rxTrace("pleth",o.rate||90):LP_DASH}</div><div class="lm-r c${o.co2!=null?" on":""}"><em>CO2</em>${o.co2!=null?`<u>50</u><u>0</u>${lpCap()}`:LP_DASH}</div></div></div>`;}
const lpMon=o=>`<div class="lm-box" role="img" aria-label="LIFEPAK 15: ${o.aria||""}">${lpScr({ecg:o.rhythm,rate:o.rate,hr:o.hr,spo:o.spo,co2:o.co2,bp:o.bp,clock:o.clock,j:o.energy||o.j||360})}${o.status?`<div class="mon-st">${o.status}</div>`:""}</div>`;
const lpOn=st=>!!(st&&st.tag==="cllive"&&["charge","clear","shock"].includes(st.phase));
const lpMsg=st=>st.phase==="shock"&&st.done?"Shock delivered":st.phase!=="charge"?"Charge complete":st.chg!=null?"Charging":"Energy selected";
const lpNow=st=>st.phase==="charge"&&st.chg!=null?Math.min(st.energy,Math.round(st.energy*(P.call.t-st.chg)/LP_T)):st.energy;
function lpHTML(st){
  const C=P.call,rdy=st.phase!=="charge"&&!st.done,off=C.off!=null,co=clCo2(C,st),key=t=>`<span class="lp-k">${t}</span>`,i=LP_J.indexOf(st.energy);
  return `<div class="lp15" role="group" aria-label="LIFEPAK 15 front panel"><div class="lp-nm" aria-hidden="true"><b>LIFEPAK 15</b> monitor/defibrillator</div>
   <div class="lp-scr">${lpScr({ecg:off?(st.done?"asys":"VF"):"cpr",rate:110,co2:co,clock:C.clk?txFmt(C.t):"",j:st.energy})}
    <div class="lp-e ${st.phase!=="charge"?"rdy":""}" role="status"><span id="lpm">${lpMsg(st)}</span><b><i id="lpj">${lpNow(st)}</i> J</b></div></div>
   <div class="lp-pan"><div class="lp-c1" aria-hidden="true">${["CPR","ANALYZE","LEAD · SIZE","SYNC","NIBP"].map(key).join("")}</div>
    <div class="lp-c2"><em>1</em><span class="lp-on">ON</span><em>2</em>${clKid()&&st.phase==="charge"&&st.chg==null?`<div class="lp-es set${st.hint?" hint":""}"><button data-tx="lpen" data-d="-1" aria-label="Energy select, lower">▼</button><span>ENERGY<br>SELECT</span><button data-tx="lpen" data-d="1" aria-label="Energy select, higher">▲</button></div>`:'<div class="lp-es" aria-hidden="true"><i>▼</i><span>ENERGY<br>SELECT</span><i>▲</i></div>'}<em>3</em><button class="lp-ch" data-tx="clcharge">CHARGE</button><em></em><button class="lp-sh${rdy?" rdy":""}" data-tx="clshock" aria-label="Shock"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 2 5 13.5h5L8.500 22 19 9.500h-6z"/></svg></button></div>
    <div class="lp-c3"><span aria-hidden="true">SPEED DIAL</span><div class="lp-dial" aria-hidden="true"><i style="transform:rotate(${i*24}deg)"></i></div></div></div></div>`;
}
const lpTitle=st=>st.phase==="charge"&&clKid()?[`Shock ${st.shocks+1}: ${st.shocks?"charge":"set the energy, then charge"} the LP15`,`${clK().pt.name} weighs ${clK().w} kg. Compressions continue while you charge.`]:st.phase==="charge"?[`Shock ${st.shocks+1}: charge the LP15`,`${st.energy} J is already selected. Compressions continue while you charge.`]:st.phase==="clear"?["Charged","Compressions are still running."]:st.done?["Shock delivered",""]:["Look at the crew, then shock",""];
// child: the learner sets the energy for the weight with ENERGY SELECT (the settings of the device, LP_J)
function lpEnergy(st,d){if(st.phase!=="charge"||st.chg!=null) return;const i=Math.max(0,Math.min(LP_J.length-1,LP_J.indexOf(st.energy)+d));st.energy=LP_J[i];txSound("click");drawPlayer(`[data-tx=lpen][data-d="${d}"]`);}
function lpCharge(st){st.chg=P.call.t;st.hint=false;if(txSoundOn()&&txAC)try{for(let k=0;k<12;k++) txTone(380+k*52,.2,"sine",.05,k*LP_T/12)}catch(e){}clSay(`Charging to ${st.energy} joules.`,"neutral");drawPlayer();}
function lpReady(st){st.chg=null;st.phase="clear";
  if(txSoundOn()&&txAC)try{[1180,1180,1180].forEach((f,k)=>txTone(f,.13,"square",.03,k*.2))}catch(e){}
  clSay(`${st.energy} joules, charged.`,"warning");drawPlayer("[data-tx=clclear]");}
function lpLive(st,C,set){ // called by the call clock
  if(st.phase==="charge"&&st.chg!=null){if(C.t-st.chg>=LP_T) return lpReady(st);set("lpj",String(lpNow(st)));}
  if(st.phase==="shock"&&st.hd&&C.off!=null&&C.t-C.off>=LP_HD){st.hd=false;clSay("I'm clear too.","urgent");drawPlayer("[data-tx=clshock]");}
}
