/* ============================ LIFEPAK 15 CLOSE-UP (native) ============================
   Front panel of the LP15 for Call 1. After the pads (lpLeadHTML, phase "lead" of ccpads) the learner sets the lead to Paddles: LEAD opens the list, the speed dial is turned to a lead and pressed to confirm (user, 2026-12-28).
   For shocks 1 to 3 (st.lp, set at the rhythm check) the device has already selected the energy (200, 300, 360 J; user, 2026-12-28): the learner presses CHARGE,
   calls "Stand clear" and presses the shock button. From shock 4 the crew does it on order.
   Child (Call 2): the device starts at its adult 200 J and the learner sets 4 J/kg with ENERGY SELECT (lpEnergy); the setting stays for the next shocks.
   Drawn after the user's photo of the device. LP_LD = the Lead menu as on the crew's own device (user's photo, 2026-12-28).
   st.chg = clock time when charging began (null when not charging); st.hd = a crew member is still holding his arm to prepare the IV (shock 2). */
const LP_J=[2,3,4,5,6,7,8,9,10,15,20,30,50,70,100,125,150,175,200,225,250,275,300,325,360],LP_LD=["Paddles","II","II, SpO2, CO2"],LP_DS=30,LP_T=2.4,LP_HD=1.6; // J (position of the dial); leads; degrees of the dial per lead; s to charge; s until the head is clear
/* Screen of the LIFEPAK 15 (user's reference picture, 2026-12-28): HR, SpO2, CO2, NIBP on the left, their traces on the right, clock, batteries and energy on top. Used for the monitor in the scene view (lpMon),
   the close-up (lpHTML, lpLeadHTML) and, simplified, the device in the scene (povLp). A value that is not measured is "---" with a dashed trace: never fill in values the case does not have.
   o: ecg = rxTrace type | "off", rate, lead, hr, spo, co2, bp "84/50", clock, j */
const LP_DASH='<svg class="d" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H300" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="14 12"/></svg>';
// capnography: 6 s fill the screen, one wave per ventilation really given (C.vt = [time, value], clVent in call.js), height on a scale of 0 to 50; redrawn by clCap
function lpCapD(now){const C=P.call,X=t=>(600-(now-t)*100).toFixed(1);let d="M0 74";for(const [t,v] of [...(C.vt||[])].reverse()){if(now-t>7.8||t>now) continue;const h=74-Math.min(50,v)/50*66,e=now-t,S=[[0,74],[.2,h+5],[1.3,h],[1.45,74]];
  for(let i=0;i<4&&S[i][0]<=e;i++) d+=`L${X(t+S[i][0])} ${S[i][1].toFixed(1)}`;if(e<1.45) return d+`L600 ${e<.2?(74+(h-69)*e/.2).toFixed(1):h.toFixed(1)}`;}return d+"L600 74";}
const lpCap=()=>`<svg class="cap" viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true"><path id="lmcap" d="${lpCapD(P.call.rt||0)}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
function lpScr(o){const c=(k,l,u,v)=>`<div class="lm-c ${k}"><span>${l}<i>${u}</i></span><b${k==="co"?' id="mv-co2"':""}>${v}</b></div>`,bt=n=>`<i class="bt">${n}<svg viewBox="0 0 10 18"><path d="M3 0h4v2h2v16H1V2h2z" fill="#2FBF7A" stroke="#12161C"/><path d="M1 7h8M1 12h8" stroke="#12161C"/></svg></i>`;
  return `<div class="lm"><div class="lm-n">${c("hr","HR","",o.hr??"---")}${c("sp","SpO2","%",o.spo??"---")}${c("co","CO2","mmHg",o.co2??"---")}${c("bp","NIBP","mmHg",o.bp?o.bp.replace("/","<s>/</s><br>"):"---")}</div>
   <div class="lm-w"><div class="lm-t" aria-hidden="true"><span id="mv-clk">${o.clock||""}</span>${bt(1)}${bt(2)}<i class="bt">⚡${o.j}J</i></div>
    <div class="lm-r e"><em>${o.lead||"Paddles"}</em>${o.ecg==="off"?LP_DASH:rxTrace(o.ecg,o.rate||90)}</div><div class="lm-r s"><em>SpO2</em>${o.spo!=null?rxTrace("pleth",o.rate||90):LP_DASH}</div><div class="lm-r c${o.co2!=null?" on":""}"><em>CO2</em>${o.co2!=null?`<u>50</u><u>0</u>${lpCap()}`:LP_DASH}</div></div></div>`;}
const lpMon=o=>`<div class="lm-box" role="img" aria-label="LIFEPAK 15: ${o.aria||""}">${lpScr({ecg:o.rhythm,rate:o.rate,hr:o.hr,spo:o.spo,co2:o.co2,bp:o.bp,clock:o.clock,j:o.energy||o.j||360})}${o.status?`<div class="mon-st">${o.status}</div>`:""}</div>`;
const lpOn=st=>!!(st&&st.tag==="cllive"&&st.lp&&["charge","clear","shock"].includes(st.phase));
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
// after the pads: the monitor still reads a limb lead that is not connected. st.lead = lead in use, st.menu = list open, st.sel = highlighted line (both indexes in LP_LD), st.da = angle of the dial
function lpLeadHTML(st){const ok=st.lead===0,key=t=>`<span class="lp-k">${t}</span>`;
  return `<div class="lp15 ld" role="group" aria-label="LIFEPAK 15 front panel"><div class="lp-nm" aria-hidden="true"><b>LIFEPAK 15</b> monitor/defibrillator</div>
   <div class="lp-scr">${lpScr({ecg:ok?"cpr":"off",rate:110,lead:st.lead?"II":"",j:200})}
    ${st.menu?`<ul class="lp-menu" aria-hidden="true"><li class="h">Lead</li>${LP_LD.map((l,i)=>`<li class="${i===st.sel?"on":""}">${l}</li>`).join("")}</ul>`:""}<div class="lp-e" role="status"><span>${st.menu?"Speed dial: turn to choose, press to confirm":ok?"Reading from the pads":"Lead II: leads off"}</span></div></div>
   <div class="lp-pan"><div class="lp-c1">${key("CPR")}<button class="lp-k" data-tx="lpwrong" data-v="ANALYZE">ANALYZE</button><button class="lp-k lp-lead${st.hint&&!ok?" hint":""}" data-tx="lplead" aria-expanded="${!!st.menu}" aria-label="Lead, now ${LP_LD[st.lead]}">LEAD</button>${key("SYNC")}${key("NIBP")}</div>
    <div class="lp-c2"><em>1</em><span class="lp-on">ON</span><em>2</em><div class="lp-es" aria-hidden="true"><i>▼</i><span>ENERGY<br>SELECT</span><i>▲</i></div><em>3</em><button class="lp-ch" data-tx="lpwrong" data-v="CHARGE">CHARGE</button><em></em><span class="lp-sh" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2 5 13.5h5L8.500 22 19 9.500h-6z"/></svg></span></div>
    <div class="lp-c3"><span aria-hidden="true">SPEED DIAL</span><div class="lp-dial live${st.hint&&st.menu?" hint":""}" tabindex="0" role="slider" aria-label="Speed dial: arrow keys turn it, Enter presses it" aria-valuemin="0" aria-valuemax="${LP_LD.length-1}" aria-valuenow="${st.menu?st.sel:st.lead}" aria-valuetext="${LP_LD[st.menu?st.sel:st.lead]}"><i style="transform:rotate(${st.da||0}deg)"></i></div></div></div></div>`;}
// child: the learner sets the energy for the weight with ENERGY SELECT (the settings of the device, LP_J)
function lpEnergy(st,d){if(st.phase!=="charge"||st.chg!=null) return;const i=Math.max(0,Math.min(LP_J.length-1,LP_J.indexOf(st.energy)+d));st.energy=LP_J[i];txSound("click");drawPlayer(`[data-tx=lpen][data-d="${d}"]`);}
function lpCharge(st){st.chg=P.call.t;st.hint=false;if(txSoundOn()&&txAC)try{for(let k=0;k<12;k++) txTone(380+k*52,.2,"sine",.05,k*LP_T/12)}catch(e){}clSay(`Charging to ${st.energy} joules.`,"neutral");drawPlayer();}
function lpReady(st){const C=P.call,crew=st.shocks>=2;st.chg=null;st.phase=crew?"shock":"clear";if(crew){clStop();st.warn=false;st.done=false;}
  if(txSoundOn()&&txAC)try{[1180,1180,1180].forEach((f,k)=>txTone(f,.13,"square",.03,k*.2))}catch(e){}
  clSay(crew?`${st.energy} joules, charged. Clear!`:`${st.energy} joules, charged.`,crew?"urgent":"warning");drawPlayer(crew?"[data-tx=clshock]":"[data-tx=clclear]");}
function lpLive(st,C,set){ // called by the call clock
  if(st.phase==="charge"&&st.chg!=null){if(C.t-st.chg>=LP_T) return lpReady(st);set("lpj",String(lpNow(st)));}
  if(st.phase==="shock"&&st.hd&&C.off!=null&&C.t-C.off>=LP_HD){st.hd=false;clSay("I'm clear too.","urgent");drawPlayer("[data-tx=clshock]");}
}

// speed dial for the lead list: turned with the pointer or the arrow keys (one line per LP_DS degrees), pressed (tap without turning, Enter or Space) to confirm
function lpDial(d){const st=P&&P.sx;if(!st||st.phase!=="lead"||st.fb) return;st.da=(st.da||0)+d*LP_DS;const D=document.querySelector("#player .lp-dial.live");if(D) D.firstChild.style.transform=`rotate(${st.da}deg)`;
  if(!st.menu) return;const n=Math.max(0,Math.min(LP_LD.length-1,st.sel+d));if(n===st.sel) return;st.sel=n;txSound("click");
  document.querySelectorAll("#player .lp-menu li:not(.h)").forEach((e,i)=>e.classList.toggle("on",i===n));if(D){D.setAttribute("aria-valuenow",n);D.setAttribute("aria-valuetext",LP_LD[n]);}}
function lpPress(){const st=P&&P.sx;if(!st||st.phase!=="lead"||st.fb||st.lead===0) return;if(!st.menu){txSound("click");clSay("Open the lead list first, with the LEAD button.");return;}
  st.lead=st.sel;st.menu=false;st.hint=false;txSound(st.lead===0?"ok":"click");
  if(st.lead===0){txLog(true,"Lead set to paddles");clAdd("lead","LP15 set to paddles");clSay("Paddles selected. We can see a trace.","happy");setTimeout(()=>{const el=document.getElementById("player");if(P&&P.sx===st&&el&&!el.hidden)txEndStage();},2200);}
  else{txNote("Lead "+LP_LD[st.lead]+" selected");clSay("Lead II is only a dashed line. He has no ECG electrodes on, just the pads.","thinking");}
  drawPlayer("[data-tx=lplead]");}
{let g=null;const an=(e,r)=>Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI,live=e=>e.target.closest&&e.target.closest(".lp-dial.live");
 document.addEventListener("pointerdown",e=>{const d=live(e);if(!d||e.button) return;const r=d.getBoundingClientRect();g={r,a:an(e,r),s:0,t:0,x:e.clientX,y:e.clientY,id:e.pointerId};e.preventDefault();d.focus({preventScroll:true});});
 document.addEventListener("pointermove",e=>{if(!g||e.pointerId!==g.id) return;if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>6) g.t=1;if(!g.t) return;let a=an(e,g.r),v=a-g.a;if(v>180)v-=360;if(v<-180)v+=360;g.a=a;g.s+=v;while(Math.abs(g.s)>=LP_DS){const s=Math.sign(g.s);g.s-=LP_DS*s;lpDial(s);}});
 document.addEventListener("pointerup",e=>{if(!g||e.pointerId!==g.id) return;const tap=!g.t;g=null;if(tap) lpPress();});document.addEventListener("pointercancel",()=>{g=null;});
 document.addEventListener("keydown",e=>{if(!e.target.classList||!e.target.classList.contains("live")||!e.target.classList.contains("lp-dial")) return;const s={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(s||e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();s?lpDial(s):e.repeat||lpPress();}},true);}
