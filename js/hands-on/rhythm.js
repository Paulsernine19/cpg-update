/* ============================ RHYTHM CHECK (native) ============================
   Real monitor strips and answers supplied by the instructor (rhythms.docx, strips numbered in document order; cropped to
   the ECG in rx/ecg/): the rhythms crews find hard on scene. Every patient is in cardiac arrest, so the only decision is
   shockable or not, within 5 seconds (RY_SEC); tachyarrhythmias with a pulse are left out on purpose. After a wrong
   decision only, P waves → QRS → rate explain it: fast + no P waves + wide QRS = shockable (pulseless VT); no organised QRS = shockable (VF).
   All feedback is built from the answer key below: don't add findings to a strip that the instructor has not given. */
const RY_SEC=5;
// p: 0 none / not identifiable, 1 present · qrs: 0 narrow, 1 wide, 2 no organised QRS · rate: 0 above 100, 1 below 100, 2 can't be measured
// ralt: another rate answer that is accepted · hold: not used in a lesson until the instructor confirms the answer
const RY=[
 {id:1,d:1,p:1,qrs:0,rate:0},{id:2,d:1,p:1,qrs:0,rate:1},{id:3,d:1,p:1,qrs:0,rate:1},{id:4,d:1,p:1,qrs:0,rate:1},
 {id:5,d:1,p:1,qrs:0,rate:0},{id:6,d:1,p:1,qrs:1,rate:1},{id:7,d:1,p:1,qrs:0,rate:0},{id:8,d:1,p:0,qrs:0,rate:0},
 {id:9,d:1,p:0,qrs:0,rate:0},{id:10,d:1,p:1,qrs:0,rate:1},{id:11,d:1,p:1,qrs:0,rate:0},
 {id:12,d:1,p:1,qrs:0,rate:0,hold:"Key says P waves present, narrow, no shock; the strip looks like VF"},
 {id:13,d:0,p:0,qrs:2,rate:2,ralt:0},{id:14,d:0,p:0,qrs:2,rate:2},{id:15,d:0,p:0,qrs:2,rate:2},{id:16,d:0,p:0,qrs:2,rate:2},
 {id:17,d:0,p:0,qrs:1,rate:0},{id:18,d:0,p:0,qrs:1,rate:0},{id:19,d:0,p:0,qrs:2,rate:2},{id:20,d:0,p:0,qrs:1,rate:0}];
const RY_SET=[2,4,5,10,15,16,18,19]; // four look-alike pairs (RY_CMP); 8, 9, 12, 13 and 14 stay out until the instructor confirms them
const RY_CMP=[[8,17],[3,14],[10,15],[5,18],[9,20],[2,16],[4,19],[11,13]]; // look-alikes (non-shockable, shockable), both in the same set
const RY_D=["Shockable","Non-shockable"],RY_C=["s","n"];
const RY_Q=[
 {k:"p",t:"P waves",q:"Are there P waves?",o:["No P waves","P waves present"],h:"A P wave is a small rounded wave just before the QRS complex."},
 {k:"qrs",t:"QRS",q:"Is the QRS narrow or wide?",o:["Narrow","Wide","No organised QRS"],h:"One square on these strips is 0.2 s. A QRS of more than 0.12 s, just over half a square, is wide."},
 {k:"rate",t:"Rate",q:"Is the rhythm fast?",o:["Above 100/min","Below 100/min","Can't be measured"],h:"300 ÷ the number of squares between two QRS complexes. Fewer than 3 squares is above 100/min. Without QRS complexes there is no rate to count."}];
const RY_WHY={p:["No P wave can be identified.","P waves can be seen before the QRS complexes."],
 qrs:["0.12 s or less.","More than 0.12 s.","Chaotic waves: no complex repeats with the same shape."],
 rate:["Fewer than 3 squares between QRS complexes.","More than 3 squares between QRS complexes.","Without QRS complexes there is no rate to count."]};

const ryBy=id=>RY.find(r=>r.id===id),ryR=st=>ryBy(st.order[st.k]);
const rySrc=R=>`rx/ecg/strip-${String(R.id).padStart(2,"0")}.webp`;
const ryName=R=>R.qrs===2?"VF":R.d===0?"Pulseless VT":"PEA";
// the three criteria for an organised rhythm; VF has no QRS to apply them to
const ryCrit=R=>[["rate",0],["p",0],["qrs",1]].map(([k,v])=>[RY_Q.find(q=>q.k===k).o[R[k]]+(k==="qrs"?" QRS":""),R[k]===v]);
const ryLow=t=>t.replace(/^[A-OQ-Z]/,c=>c.toLowerCase()); // keeps "P waves"
const ryKey=R=>R.qrs===2?"No organised QRS":ryCrit(R).map(x=>x[0]).join(" · ");
const ryRule=R=>R.qrs===2?"Chaotic waves with no organised QRS, large or small: charge and shock."
 :R.d===0?"All three criteria are present, so this is a shockable rhythm: charge and shock."
 :`Organised, but not all three criteria are present: ${ryCrit(R).filter(x=>!x[1]).map(x=>ryLow(x[0])).join(" and ")}. Resume CPR.`.replace(/: (.+?) and (P waves present) and /,": $1, $2 and ");

/* ---------- strips ---------- */
const ryImg=(R,cls="")=>`<img class="${cls}" src="${rySrc(R)}" alt="ECG strip" draggable="false">`;
const ryMon=(st,R)=>`<div class="mon ry-mon"><div class="ry-scr${st.q===0?" live":""}" tabindex="0" role="group" aria-label="ECG strip, scrolls sideways on a small screen">${ryImg(R)}</div>
   <div class="ry-bar"><span>1 square = 0.2 s</span><span class="ry-pulse">Cardiac arrest · <b>no pulse</b></span></div></div>`;

/* ---------- wording ---------- */
// the question heading takes the focus after each answer, so that no answer looks preselected
const ryHead=t=>`<h3 class="q3 ry-qh" tabindex="-1">${t}</h3>`;
function ryNo(R,k,i){ // wrong answer: where to look, not the answer
  if(k==="p") return "A P wave is a small rounded wave that repeats just before each QRS complex. Look along the whole strip.";
  if(k==="qrs") return R.qrs===2?"First look for complexes that repeat with the same shape. Is there one to measure?":i===2?"Complexes repeat along this strip, so the QRS can be measured.":"Measure one QRS from start to end, without the T wave. More than 0.12 s, just over half a square, is wide.";
  return R.rate===2?"The rate is counted from one QRS to the next. Is there a QRS on this strip?":i===2?"The QRS complexes can be counted, so the rate can be measured.":"Count the squares between two QRS complexes, then divide 300 by that number. Three squares is 100/min.";
}
const ryMiss=(st,R,w)=>{const m=st.miss[R.id]=st.miss[R.id]||[];if(!m.includes(w))m.push(w);};
function ryFinds(R,n){return n?`<dl class="ry-f">${RY_Q.slice(0,n).map(q=>`<div class="${q.k}"><dt>${q.t}</dt><dd><b>${q.o[R[q.k]]}</b> ${RY_WHY[q.k][R[q.k]]}</dd></div>`).join("")}</dl>`:"";}
const ryCritHTML=R=>R.qrs===2?`<b>No organised QRS</b>`:`<b>${ryCrit(R).filter(x=>x[1]).length} of 3 shockable criteria</b><ul class="ry-cr">${ryCrit(R).map(([t,y])=>`<li class="${y?"y":"x"}">${y?I.check:I.x}<span>${t}<span class="sr">: ${y?"meets":"does not meet"} the criterion</span></span></li>`).join("")}</ul>`;
const ryRuleHTML=()=>`<div class="ry-rule"><h3>Shockable in cardiac arrest</h3><p><b>Organised rhythm:</b> fast (above 100/min), no P waves <b>and</b> a wide QRS (more than 0.12 s). All three: pulseless VT.</p><p><b>No organised QRS:</b> chaotic waves, large or small: VF.</p></div>`;
function ryCmpHTML(st,R){
  const seen=st.order.slice(0,st.k),c=RY_CMP.find(x=>x.includes(R.id)&&seen.some(id=>x.includes(id)));if(!c)return "";
  const O=ryBy(c[c[0]===R.id?1:0]),dif=RY_Q.filter(q=>R[q.k]!==O[q.k]);
  return `<div class="ry-cmp"><span class="label">Compare with an earlier strip</span>${[R,O].map(x=>`<figure><div class="ry-scr">${ryImg(x)}</div><figcaption><b>${x===R?"This strip":"Earlier strip"}: ${ryName(x)}, ${RY_D[x.d].toLowerCase()}</b> ${dif.map(q=>q.o[x[q.k]]+(q.k==="qrs"&&x.qrs<2?" QRS":"")+(q.k==="rate"&&x.rate===2?" (rate)":"")).join(" · ")}</figcaption></figure>`).join("")}</div>`;
}
function ryEndHTML(st){
  const L=st.order.map(ryBy).sort((a,b)=>a.id-b.id),bad=L.filter(r=>st.miss[r.id]).length,fast=L.filter(r=>st.time[r.id]<=RY_SEC).length;
  return rxHead(`${L.length-bad} of ${L.length} rhythms correct first time`,`Decided within ${RY_SEC} seconds: ${fast} of ${L.length}.`)+ryRuleHTML()+
   RY_D.map((t,d)=>`<section class="ry-grp ${RY_C[d]}"><h3>${t}</h3>${L.filter(r=>r.d===d).map(r=>`<div class="ry-row"><div class="ry-scr">${ryImg(r)}</div><div><b>${ryName(r)}</b><span>${ryKey(r)}</span><span class="ry-tm${st.time[r.id]>RY_SEC?" over":""}">Decided in ${st.time[r.id].toFixed(1)} s</span>${st.miss[r.id]?`<small class="no">To review: ${st.miss[r.id].join(", ")}</small>`:`<small class="ok">First attempt</small>`}</div></div>`).join("")}</section>`).join("")+srcLine({src:"CPG 2.1 (adult medical cardiac arrest)"});
}

/* ---------- stage: st.k = strip, st.q = 0 decide, 1–3 questions (only after a wrong decision, st.redo), 5 verdict ---------- */
function ryCall(st,R){const s=st.time[R.id],d=`<b>${RY_D[R.d].toLowerCase()}</b>`;
  return `<p class="ry-call ${st.redo?"no":"ok"}" role="status">${st.redo?I.x:I.check}<span>${st.redo?`Incorrect. This rhythm is ${d}.`:`Correct: ${d}.`} Decided in ${s.toFixed(1)} s${s>RY_SEC?`, over the ${RY_SEC}-second limit`:""}.${st.redo?" What on the strip explains it?":""}</span></p>`;}
TXS.rhythm={phases:["intro",...RY_SET.map((_,i)=>"r"+i),"end"],init:st=>{st.tag="rhythm";st.ry=1;st.order=txShuffle(RY_SET);st.k=0;st.q=0;st.miss={};st.time={};st.pre=st.order.map(id=>{const m=new Image();m.src=rySrc(ryBy(id));return m;});},
 guide:()=>[["thinking",`These are real monitor strips. Every patient is in cardiac arrest, with no pulse. You have ${RY_SEC} seconds to decide: shockable or non-shockable. If the decision is wrong, find what on the strip explains the right one.`]],
 hint:(c,st)=>st.phase==="end"||st.q===5?"":st.q>0?RY_Q[st.q-1].h:"Organised or chaotic? If organised: is it fast, without P waves, and wide?",
 body:st=>{
  const n=st.order.length;
  if(st.phase==="intro") return `<ol class="stages">${[`Decide within ${RY_SEC} seconds`,"Check the criteria","Compare look-alikes"].map((x,i)=>`<li><b>${i+1}</b>${x}</li>`).join("")}</ol>`;
  if(st.phase==="end") return ryEndHTML(st);
  const R=ryR(st),mon=`<span class="label">Rhythm ${st.k+1} of ${n}</span>`+ryMon(st,R);
  if(st.q===0) return mon+`<div class="ry-clk" id="ryclk"><i></i><b>${RY_SEC} s</b></div>`+ryHead("Is this rhythm shockable?")+`<div class="seg ry-seg big">${RY_D.map((o,i)=>`<button class="segb" data-tx="ryd" data-i="${i}">${o}</button>`).join("")}</div>`;
  if(st.q===5) return mon+(st.redo?"":ryCall(st,R))+`<div class="ry-ver ${RY_C[R.d]}" role="status"><span>${RY_D[R.d]}</span><h3>${ryName(R)}</h3>${ryCritHTML(R)}<p>${ryRule(R)}</p></div>`+ryCmpHTML(st,R);
  const q=RY_Q[st.q-1];
  return mon+ryCall(st,R)+
   ryHead(q.q)+`<div class="seg ry-seg">${q.o.map((o,i)=>`<button class="segb" data-tx="ryq" data-i="${i}">${o}</button>`).join("")}</div>`+ryFinds(R,st.q-1);},
 after:st=>{const sc=document.querySelector("#player .ry-mon .ry-scr");if(sc&&st.q>0){sc.scrollLeft=st.sl||0;sc.addEventListener("scroll",()=>{st.sl=sc.scrollLeft;},{passive:true});}ryClock(st);},
 foot:st=>st.phase==="intro"?`<button class="btn wide" data-tx="rygo">Start</button>`:st.phase==="end"?`<button class="btn wide" data-tx="ryend">Continue</button>`:st.q===5?`<button class="btn wide" data-tx="rynext">${st.k<st.order.length-1?"Next rhythm":"See the summary"}</button>`:""};
// decision countdown: starts once the strip is visible, keeps running on a redraw; over time is recorded, not blocked
function ryClock(st){
  clearInterval(P.ryT);if(st.q!==0||st.phase==="intro")return;
  const im=document.querySelector("#player .ry-mon img");
  const tick=()=>{const el=document.getElementById("ryclk");if(!P||P.sx!==st||st.q!==0||!el){clearInterval(tm);return;}
    if(!st.t0){if(im&&!im.complete)return;st.t0=performance.now();}
    const left=RY_SEC-(performance.now()-st.t0)/1000,over=left<=0;el.querySelector("i").style.width=Math.max(0,left/RY_SEC*100)+"%";el.querySelector("b").textContent=over?"Time is up: decide now":Math.ceil(left)+" s";
    if(over){el.classList.add("over");if(!st.late){st.late=true;txSound("alert");}clearInterval(tm);}};
  const tm=P.ryT=setInterval(tick,100);tick();
}
function ryClick(t,st){
  const a=t.dataset.tx,i=+t.dataset.i,top=()=>{const b=document.querySelector("#player .p-body");if(b)b.scrollTop=0;};
  if(a==="rygo"){txSound("click");st.guide=null;st.phase="r0";drawPlayer();top();return true;}
  if(a==="ryd"){const R=ryR(st),ok=i===R.d;st.time[R.id]=st.t0?Math.round((performance.now()-st.t0)/100)/10:0;st.t0=0;st.late=false;st.hint=false;st.sl=0;
    if(!ok){ryMiss(st,R,"decision");st.err=true;}
    txLog(ok,"Rhythm check: strip "+R.id);txSound(ok?"ok":"err");st.redo=!ok;st.q=ok?5:1;drawPlayer(ok?'[data-tx="rynext"]':".ry-qh");top();return true;}
  if(a==="ryq"){const R=ryR(st),q=RY_Q[st.q-1];
    if(i!==R[q.k]&&!(q.k==="rate"&&i===R.ralt)){ryMiss(st,R,q.t);txErr(q.t,ryNo(R,q.k,i),undefined,{always:true});return true;}
    txLog(true,q.t+": strip "+R.id);txSound("ok");st.hint=false;st.q=st.q<3?st.q+1:5;
    drawPlayer(st.q<5?".ry-qh":'[data-tx="rynext"]');top();return true;}
  if(a==="rynext"){txSound("click");st.k++;st.q=0;st.redo=false;if(st.k<st.order.length)st.phase="r"+st.k;else{st.phase="end";st.q=5;}drawPlayer();top();return true;}
  if(a==="ryend"){ // score every question, not the whole stage as one (nextStep adds the last one)
    const n=st.order.length+3*Object.values(st.miss).filter(m=>m.includes("decision")).length,miss=Object.values(st.miss).reduce((x,m)=>x+m.length,0);P.asked+=n-1;P.right+=n-miss-(st.err?0:1);txEndStage();return true;}
  return false;
}
