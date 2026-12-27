/* ============================ LIFEPAK 15 CLOSE-UP (native) ============================
   Front panel of the LP15 for shocks 1 to 3 of Call 1 (st.lp, set at the rhythm check): the learner sets the energy (ENERGY SELECT or the speed dial),
   presses CHARGE, calls "Stand clear" and presses the shock button. From shock 4 the crew does it on order.
   Drawn after the user's photo of the device. Energy steps, order of use and "changing the energy cancels the charge": Stryker LIFEPAK 15 data sheet and quick reference cards.
   st.chg = clock time when charging began (null when not charging); st.hd = the crew member at the head is still holding the bag on the SGA (shock 2). */
const LP_J=[2,3,4,5,6,7,8,9,10,15,20,30,50,70,100,125,150,175,200,225,250,275,300,325,360],LP_T=2.4,LP_HD=1.6; // J; s to charge; s until the head is clear
const lpOn=st=>!!(st&&st.tag==="cllive"&&st.lp&&["charge","clear","shock"].includes(st.phase));
const lpMsg=st=>st.phase==="shock"&&st.done?"Shock delivered":st.phase!=="charge"?"Charge complete":st.chg!=null?"Charging":"Energy selected";
const lpNow=st=>st.phase==="charge"&&st.chg!=null?Math.min(st.energy,Math.round(st.energy*(P.call.t-st.chg)/LP_T)):st.energy;
function lpHTML(st){
  const C=P.call,rdy=st.phase!=="charge"&&!st.done,off=C.off!=null,co=clCo2(C,st),key=t=>`<span class="lp-k">${t}</span>`,i=LP_J.indexOf(st.energy);
  return `<div class="lp15" role="group" aria-label="LIFEPAK 15 front panel"><div class="lp-nm" aria-hidden="true"><b>LIFEPAK 15</b> monitor/defibrillator</div>
   <div class="lp-scr"><div class="lp-v"><div class="hr"><span>HR</span><b>---</b></div>${co!=null?`<div class="co"><span>EtCO₂</span><b id="mv-co2">${co}</b></div>`:""}</div><div class="lp-w"><span class="lp-pd">Paddles</span>${rxTrace(off?(st.done?"asys":"VF"):"cpr",110)}</div>
    <div class="lp-e ${st.phase!=="charge"?"rdy":""}" role="status"><span id="lpm">${lpMsg(st)}</span><b><i id="lpj">${lpNow(st)}</i> J</b></div></div>
   <div class="lp-pan"><div class="lp-c1" aria-hidden="true">${["CPR","ANALYZE","LEAD · SIZE","SYNC","NIBP"].map(key).join("")}</div>
    <div class="lp-c2"><em>1</em><span class="lp-on">ON</span><em>2</em><div class="lp-es"><button data-tx="lpe" data-d="-1" aria-label="Energy down">▼</button><span>ENERGY<br>SELECT</span><button data-tx="lpe" data-d="1" aria-label="Energy up">▲</button></div><em>3</em><button class="lp-ch" data-tx="clcharge">CHARGE</button><em></em><button class="lp-sh${rdy?" rdy":""}" data-tx="clshock" aria-label="Shock"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 2 5 13.5h5L8.500 22 19 9.500h-6z"/></svg></button></div>
    <div class="lp-c3"><span aria-hidden="true">SPEED DIAL</span><div class="lp-dial" tabindex="0" role="slider" aria-label="Speed dial, energy" aria-valuemin="2" aria-valuemax="360" aria-valuenow="${st.energy}" aria-valuetext="${st.energy} joules"><i style="transform:rotate(${i*24}deg)"></i></div></div></div></div>`;
}
const lpTitle=st=>st.phase==="charge"?[`Shock ${st.shocks+1}: prepare the LP15`,"Compressions continue while you set the energy and charge."]:st.phase==="clear"?["Charged","Compressions are still running."]:st.done?["Shock delivered",""]:["Look at the crew, then shock",""];
// one energy step; on a charged or charging device it cancels the charge
function lpStep(d){const st=P&&P.sx,C=P&&P.call;if(!lpOn(st)||st.fb||st.done||C.paused) return;
  const n=LP_J[Math.max(0,Math.min(LP_J.length-1,LP_J.indexOf(st.energy)+d))];if(n===st.energy) return;st.energy=n;txSound("click");
  if(st.phase!=="charge"||st.chg!=null){if(C.off!=null) clGo("charge cancelled");st.phase="charge";st.chg=null;st.hd=false;txHush();clSay("Changing the energy cancelled the charge. Charge again.","warning");drawPlayer(d>0?'[data-tx=lpe][data-d="1"]':'[data-tx=lpe][data-d="-1"]');return;}
  const e=document.getElementById("lpj"),D=document.querySelector("#player .lp-dial");if(e) e.textContent=n;if(D){D.setAttribute("aria-valuenow",n);D.setAttribute("aria-valuetext",n+" joules");D.firstChild.style.transform=`rotate(${LP_J.indexOf(n)*24}deg)`;}}
function lpCharge(st){st.chg=P.call.t;st.hint=false;if(txSoundOn()&&txAC)try{for(let k=0;k<12;k++) txTone(380+k*52,.2,"sine",.05,k*LP_T/12)}catch(e){}clSay(`Charging to ${st.energy} joules.`,"neutral");drawPlayer();}
function lpReady(st){const C=P.call,crew=st.shocks>=2;st.chg=null;st.phase=crew?"shock":"clear";if(crew){clStop();st.warn=false;st.done=false;}
  if(txSoundOn()&&txAC)try{[1180,1180,1180].forEach((f,k)=>txTone(f,.13,"square",.03,k*.2))}catch(e){}
  clSay(crew?`${st.energy} joules, charged. Clear!`:`${st.energy} joules, charged.`,crew?"urgent":"warning");drawPlayer(crew?"[data-tx=clshock]":"[data-tx=clclear]");}
function lpLive(st,C,set){ // called by the call clock
  if(st.phase==="charge"&&st.chg!=null){if(C.t-st.chg>=LP_T) return lpReady(st);set("lpj",String(lpNow(st)));}
  if(st.phase==="shock"&&st.hd&&C.off!=null&&C.t-C.off>=LP_HD){st.hd=false;clSay("Head is clear.","urgent");drawPlayer("[data-tx=clshock]");}
}
// speed dial: turn it with the pointer (24° = one energy step) or with the arrow keys
{let g=null;const an=(e,r)=>Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI;
 document.addEventListener("pointerdown",e=>{const d=e.target.closest&&e.target.closest(".lp-dial");if(!d) return;const r=d.getBoundingClientRect();g={r,a:an(e,r),s:0,id:e.pointerId};e.preventDefault();d.focus();});
 document.addEventListener("pointermove",e=>{if(!g||e.pointerId!==g.id) return;let a=an(e,g.r),v=a-g.a;if(v>180)v-=360;if(v<-180)v+=360;g.a=a;g.s+=v;while(Math.abs(g.s)>=24){const s=Math.sign(g.s);g.s-=24*s;lpStep(s);}});
 for(const t of ["pointerup","pointercancel"]) document.addEventListener(t,()=>{g=null;});
 document.addEventListener("keydown",e=>{if(!e.target.classList||!e.target.classList.contains("lp-dial")) return;const s={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(s){e.preventDefault();e.stopPropagation();lpStep(s);}},true);}
