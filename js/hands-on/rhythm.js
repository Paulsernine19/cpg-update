/* ============================ RHYTHM CHECK (native) ============================
   Real monitor strips and answers supplied by the instructor (rhythms.docx, strips numbered in document order; cropped to
   the ECG in rx/ecg/): the rhythms crews find hard on scene. Every patient is in cardiac arrest, so the only decision is
   shockable or not, within 5 seconds (RY_SEC), on the LIFEPAK 15 screen (ryLp, traces in js/content/rhythm-traces.js); the printed
   strip with its squares comes after the decision, to explain it; tachyarrhythmias with a pulse are left out on purpose. After a wrong
   decision only, P waves → QRS → rate explain it: fast + no P waves + wide QRS = shockable (pulseless VT); no organised QRS = shockable (VF).
   All feedback is built from the answer key below: don't add findings to a strip that the instructor has not given. */
const RY_SEC=5;
// p: 0 none / not identifiable, 1 present · qrs: 0 narrow, 1 wide, 2 no organised QRS · rate: 0 above 100, 1 below 100, 2 can't be measured
// 2, 4 and 10 follow the measurements on the strip (approved by the instructor, 2026-12-29) · ralt, qalt: another rate or QRS answer that is accepted · hold: not used in a lesson until the instructor confirms the answer
const RY=[
 {id:1,d:1,p:1,qrs:0,rate:0},{id:2,d:1,p:0,qrs:0,rate:1},{id:3,d:1,p:1,qrs:0,rate:1},{id:4,d:1,p:1,qrs:1,rate:1},
 {id:5,d:1,p:1,qrs:0,rate:0},{id:6,d:1,p:1,qrs:1,rate:1},{id:7,d:1,p:1,qrs:0,rate:0},{id:8,d:1,p:0,qrs:0,rate:0},
 {id:9,d:1,p:0,qrs:0,rate:0},{id:10,d:1,p:0,qrs:0,rate:1,qalt:1},{id:11,d:1,p:1,qrs:0,rate:0},
 {id:12,d:1,p:1,qrs:0,rate:0,hold:"Key says P waves present, narrow, no shock; the strip looks like VF"},
 {id:13,d:0,p:0,qrs:2,rate:2,ralt:0},{id:14,d:0,p:0,qrs:2,rate:2},{id:15,d:0,p:0,qrs:2,rate:2},{id:16,d:0,p:0,qrs:2,rate:2},
 {id:17,d:0,p:0,qrs:1,rate:0},{id:18,d:0,p:0,qrs:1,rate:0},{id:19,d:0,p:0,qrs:2,rate:2},{id:20,d:0,p:0,qrs:1,rate:0}];
// Every run draws 8 of the 14 strips: 4 non-shockable, each with a shockable look-alike (2 VT, 2 VF). RY_PAIR = the look-alikes of each non-shockable strip.
// Left out because the strip doesn't clearly show what the key says: 1 (rate about 270/min, no P waves seen), 3 (looks like pacing spikes), 7 (two QRS shapes, not clearly narrow), 8 and 9 (could be read as VT), 12 (looks like VF)
const RY_PAIR={2:[14,16],4:[19,17,20],5:[18,17],6:[17,20,19],10:[13,14,15],11:[17,18,20]},RY_N=8;
// the strips this learner has seen least come first (S.rySeen), so a new attempt brings new strips
function ryDraw(){
  const seen=S.rySeen||{},vt=id=>ryBy(id).qrs!==2;let best=null;
  for(let i=0;i<400;i++){const ps=txShuffle(Object.keys(RY_PAIR).map(Number)).slice(0,RY_N/2).map(n=>[n,txShuffle(RY_PAIR[n])[0]]),sh=ps.map(p=>p[1]);
    if(new Set(sh).size<sh.length||sh.filter(vt).length!==2)continue;
    const c=ps.flat().reduce((x,id)=>x+(seen[id]||0),0);if(!best||c<best.c)best={c,ps};}
  return best.ps;
}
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
// marks on the printed strip, measured on the picture (px of the strip; s = px per 0.2 s square): P = [x,y] under the P waves,
// qrs = [start, end, top], rr = [first, second, height of the arrow, top of the QRS]. One mark appears with each answered question, all with the verdict.
// No QRS mark on 10: its width is borderline (about 0.11 to 0.16 s, depending on where it ends), so both answers are accepted
const RY_MK={
 2:{w:1429,h:190,s:27.6,qrs:[417.4,428,95],rr:[422.6,554.4,72,96]},
 4:{w:1200,h:152,s:25.1,p:[[567.6,98],[672.4,99]],qrs:[473.2,491.9,86],rr:[476.9,584.1,60,82]},
 6:{w:1378,h:186,s:25.1,p:[[711.7,105],[1079.3,96]],qrs:[785,847,42],rr:[795.7,1157.7,33,44],rrt:"Shortest R–R"},
 5:{w:1210,h:150,s:25.1,p:[[865,113],[920,111]],qrs:[770,780.5,54],rr:[660.8,717.5,34,52]},
 10:{w:1381,h:155,s:25.1,rr:[198.3,301,60,84],rrt:"Shortest R–R"},
 11:{w:1382,h:154,s:25.1,p:[[937.5,110],[989.5,112]],qrs:[844.2,855.8,86],rr:[953.8,1005.3,54,86]},
 17:{w:1381,h:154,s:25.1,qrs:[1160,1200,64],rr:[1025,1098.3,46,68]},
 20:{w:1381,h:190,s:25.1,qrs:[491,514,84],rr:[363,426,44,140]},
 18:{w:1379,h:150,s:25.1,qrs:[604,630,52],rr:[559.7,612.5,30,50]}};
const RY_BAND=54;
const ryShown=st=>st.q===5?["p","qrs","rate"]:["p","qrs","rate"].slice(0,Math.max(0,st.q-1));
function ryMarks(R,on){
  const M=RY_MK[R.id];if(!M)return null;const H=M.h,o=[],say=[],xs=[],ln=(x1,y1,x2,y2,c="")=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`,tx=(x,y,t,a="middle")=>`<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`,hd=(x,y,dx,dy)=>`<path d="M${x} ${y}l${dx*9-dy*5} ${dy*9-dx*5}l${dy*10} ${dx*10}z"/>`;
  if(on.includes("p")&&M.p){o.push(`<g class="p">${M.p.map(([x,y])=>ln(x,y+14,x,H+20)+hd(x,y+7,0,1)+tx(x,H+42,"P")).join("")}</g>`);say.push("arrows under the P waves");xs.push(...M.p.map(a=>a[0]));}
  if(on.includes("qrs")&&M.qrs){const [a,b,y]=M.qrs;o.push(`<g class="q">${ln(a,y,a,H+18,"d")+ln(b,y,b,H+18,"d")}<rect x="${a}" y="${H+10}" width="${b-a}" height="8"/>${tx((a+b)/2,H+42,R.qrs?"Wide QRS":"Narrow QRS")}</g>`);say.push("the QRS width from start to end");xs.push(a,b);}
  if(on.includes("rate")&&M.rr){const [a,b,y,q]=M.rr,n=Math.round((b-a)/M.s*10)/10,l=`${M.rrt||"R–R"}: ${n} squares = ${Math.round(300/n)}/min`;o.push(`<g class="r">${ln(a,y-6,a,q,"d")+ln(b,y-6,b,q,"d")+ln(a+8,y,b-8,y)+hd(a,y,1,0)+hd(b,y,-1,0)+tx((a+b)/2,y-12,l)}</g>`);say.push(l);xs.push((a+b)/2-190,(a+b)/2+190);}
  return {svg:o.join(""),say:say.join("; "),mid:xs.length?(Math.min(...xs)+Math.max(...xs))/2/M.w:null};
}
// the strip keeps room for the marks during the questions, on every strip, so that the space is not a clue
function ryStrip(st,R){
  const on=ryShown(st),m=ryMarks(R,on);if(st.q===5&&!m)return ryImg(R);
  return `<div class="ry-mk">${ryImg(R)}${m&&m.svg?`<svg viewBox="0 0 ${RY_MK[R.id].w} ${RY_MK[R.id].h+RY_BAND}" role="img" aria-label="Marked on the strip: ${m.say}">${m.svg}</svg>`:""}</div>`;
}
const ryMon=(st,R)=>`<div class="mon ry-mon"><div class="ry-scr${st.q===0?" live":""}" tabindex="0" role="group" aria-label="ECG strip, scrolls sideways on a small screen">${ryStrip(st,R)}</div>
   <div class="ry-bar"><span>1 square = 0.2 s</span><span class="ry-pulse">Cardiac arrest · <b>no pulse</b></span></div></div>`;

// LIFEPAK 15 screen: the same recording as a moving trace, swept like the monitor does (RY_SW seconds across); starts with the countdown (st.t0)
const RY_SW=4.8,RY_DEV="rx/lp15-screen.webp";
// en = energy shown in the corner of the screen (the picture says 200 J)
const ryLp=en=>`<div class="ry-lp" role="img" aria-label="LIFEPAK 15 screen with the moving ECG trace. No heart rate is shown."><div class="ry-lpi"><img src="${RY_DEV}" alt="" draggable="false"><b class="hr" aria-hidden="true">---</b><span class="ld" aria-hidden="true">Paddles</span>${en?`<span class="en" aria-hidden="true">${en}J</span>`:""}<canvas id="rytr" aria-hidden="true"></canvas></div></div>`;
// drawn sinus rhythm at 92/min in the same format as the recordings: there is no recording of ROSC
const RY_SIN=(()=>{const sp=110,n=Math.round(sp*60/92),pt=[[0,0],[5,0],[9,-5],[13,0],[19,0],[21,4],[24,-36],[27,9],[29,0],[38,0],[47,-11],[55,0],[n,0]],y=x=>{const i=Math.max(1,pt.findIndex(p=>p[0]>=x)),[a,b]=pt[i-1],[c,d]=pt[i];return b+(d-b)*(x-a)/(c-a);},lo=[],hi=[];for(let i=0;i<n;i++){const v=[y(i),y(Math.min(n,i+.5)),y(Math.min(n,i+1))];lo.push(Math.max(...v));hi.push(Math.min(...v));}return {sp,lo,hi};})();
const RY_FLAT={sp:110,lo:Array.from({length:440},(_,i)=>Math.sin(i/70)*1.6+.5),hi:Array.from({length:440},(_,i)=>Math.sin(i/70)*1.6-.5)}; // drawn asystole: no recording
function rySweep(st,T=RY_TR[st.order&&st.order[st.k]]){
  const cv=document.getElementById("rytr");if(!cv||!T)return;
  const x=cv.getContext("2d"),n=T.lo.length,w=T.sp*RY_SW,still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const fr=()=>{if(!cv.isConnected||!P||P.sx!==st)return;
    const d=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight,k=W/w,sy=H/150,m=H/2,i1=!st.t0?-1:still?Math.floor(w)-1:Math.floor((performance.now()-st.t0)/1000*T.sp);
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);}
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);x.strokeStyle="#3CFF5A";x.lineWidth=Math.max(1.5,W/400);x.lineJoin=x.lineCap="round";x.beginPath();
    let p=null;for(let i=Math.max(0,Math.ceil(i1-w*(still?1:.96)));i<=i1;i++){const j=i%n,lo=T.lo[j],hi=T.hi[j],X=i%w*k;if(lo===null)continue;
      if(p&&X>=p[0]&&X-p[0]<14*k)x.lineTo(X,m+(lo+hi)/2*sy);x.moveTo(X,m+lo*sy);x.lineTo(X,m+hi*sy);x.moveTo(X,m+(lo+hi)/2*sy);p=[X];}
    x.stroke();if(!still||!st.t0)requestAnimationFrame(fr);};
  fr();
}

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
  const seen=st.order.slice(0,st.k),c=st.pair.find(x=>x.includes(R.id));if(!c||!seen.includes(c[c[0]===R.id?1:0]))return "";
  const O=ryBy(c[c[0]===R.id?1:0]),dif=RY_Q.filter(q=>R[q.k]!==O[q.k]);
  return `<div class="ry-cmp"><span class="label">Compare with an earlier strip</span>${[R,O].map(x=>`<figure><div class="ry-scr">${ryImg(x)}</div><figcaption><b>${x===R?"This strip":"Earlier strip"}: ${ryName(x)}, ${RY_D[x.d].toLowerCase()}</b> ${dif.map(q=>q.o[x[q.k]]+(q.k==="qrs"&&x.qrs<2?" QRS":"")+(q.k==="rate"&&x.rate===2?" (rate)":"")).join(" · ")}</figcaption></figure>`).join("")}</div>`;
}
function ryEndHTML(st){
  const L=st.order.slice(0,RY_N).map(ryBy).sort((a,b)=>a.id-b.id),bad=L.filter(r=>st.miss[r.id]).length,fast=L.filter(r=>st.time[r.id]<=RY_SEC).length;
  return rxHead(`${L.length-bad} of ${L.length} rhythms correct first time`,`Decided within ${RY_SEC} seconds: ${fast} of ${L.length}.`)+ryRuleHTML()+
   RY_D.map((t,d)=>`<section class="ry-grp ${RY_C[d]}"><h3>${t}</h3>${L.filter(r=>r.d===d).map(r=>`<div class="ry-row"><div class="ry-scr">${ryImg(r)}</div><div><b>${ryName(r)}</b><span>${ryKey(r)}</span><span class="ry-tm${st.time[r.id]>RY_SEC?" over":""}">Decided in ${st.time[r.id].toFixed(1)} s</span>${st.miss[r.id]?`<small class="no">To review: ${st.miss[r.id].join(", ")}</small>`:`<small class="ok">First attempt</small>`}${st.rep[r.id]?`<small class="${st.rep[r.id].ok?"ok":"no"}">Correct on repeat ${st.rep[r.id].n}, in ${st.rep[r.id].s.toFixed(1)} s</small>`:""}</div></div>`).join("")}</section>`).join("")+srcLine({src:"CPG 2.1 (adult medical cardiac arrest)"});
}

/* ---------- stage: st.k = strip, st.q = 0 decide, 1–3 questions (only after a wrong decision, st.redo), 5 verdict ---------- */
// strips decided wrongly or late come back after the last strip; a repeat decided wrongly joins the end of the queue again until the decision is correct (user, 2027-01-01). Repeats are not scored
const ryRep=st=>st.k>=RY_N,ryAgain=st=>txShuffle(st.order.slice(0,RY_N).filter(id=>(st.miss[id]||[]).includes("decision")||st.time[id]>RY_SEC));
function ryCall(st,R){const s=ryRep(st)?st.rep[R.id].s:st.time[R.id],d=`<b>${RY_D[R.d].toLowerCase()}</b>`;
  return `<p class="ry-call ${st.redo?"no":"ok"}" role="status">${st.redo?I.x:I.check}<span>${st.redo?`Incorrect. This rhythm is ${d}.`:`Correct: ${d}.`} Decided in ${s.toFixed(1)} s${s>RY_SEC?`, over the ${RY_SEC}-second limit`:""}.${st.redo?" This strip comes back until you decide it correctly. What on the strip explains it?":""}</span></p>`;}
TXS.rhythm={phases:["intro",...Array.from({length:RY_N},(_,i)=>"r"+i),"rep","end"],init:st=>{st.tag="rhythm";st.ry=1;st.pair=ryDraw();st.order=txShuffle(st.pair.flat());st.rep={};st.k=0;st.q=0;st.miss={};st.time={};st.pre=[RY_DEV,...st.order.map(id=>rySrc(ryBy(id)))].map(s=>{const m=new Image();m.src=s;return m;});},
 guide:()=>[["thinking",`These are real recordings, shown on the LIFEPAK 15 screen. Every patient is in cardiac arrest, with no pulse. You have ${RY_SEC} seconds to decide: shockable or non-shockable. The printed strip then explains the answer. Strips decided late are repeated at the end. Strips decided incorrectly come back until the decision is correct.`]],
 hint:(c,st)=>st.phase==="end"||st.q===5?"":st.q>0?RY_Q[st.q-1].h:"Organised or chaotic? If organised: is it fast, without P waves, and wide?",
 body:st=>{
  const n=st.order.length;
  if(st.phase==="intro") return `<ol class="stages">${[`Decide within ${RY_SEC} seconds`,"Check the criteria","Compare look-alikes"].map((x,i)=>`<li><b>${i+1}</b>${x}</li>`).join("")}</ol>`+resAsk(st);
  if(st.phase==="end") return ryEndHTML(st);
  const R=ryR(st),lab=`<span class="label">${ryRep(st)?`Repeat${n-st.k-(st.q?1:0)?` · ${n-st.k-(st.q?1:0)} left`:""}`:`Rhythm ${st.k+1} of ${RY_N}`}${st.q?" · printed strip":""}</span>`,mon=st.q?lab+ryMon(st,R):`<div class="ry-top">${lab}<span class="ry-pulse">Cardiac arrest · <b>no pulse</b></span></div>`+ryLp();
  if(st.q===0) return mon+`<div class="ry-clk" id="ryclk"><i></i><b>${RY_SEC} s</b></div>`+ryHead("Is this rhythm shockable?")+`<div class="seg ry-seg big">${RY_D.map((o,i)=>`<button class="segb" data-tx="ryd" data-i="${i}">${o}</button>`).join("")}</div>`;
  if(st.q===5) return mon+(st.redo?"":ryCall(st,R))+`<div class="ry-ver ${RY_C[R.d]}" role="status"><span>${RY_D[R.d]}</span><h3>${ryName(R)}</h3>${ryCritHTML(R)}<p>${ryRule(R)}</p></div>`+ryCmpHTML(st,R);
  const q=RY_Q[st.q-1];
  return mon+ryCall(st,R)+
   ryHead(q.q)+`<div class="seg ry-seg">${q.o.map((o,i)=>`<button class="segb" data-tx="ryq" data-i="${i}">${o}</button>`).join("")}</div>`+ryFinds(R,st.q-1);},
 after:st=>{const sc=document.querySelector("#player .ry-mon .ry-scr");if(sc&&st.q>0){const im=sc.querySelector("img"),go=()=>{if(st.sl==null){const m=ryMarks(ryR(st),st.q===5?ryShown(st):ryShown(st).slice(-1));sc.scrollLeft=m&&m.mid!==null?m.mid*im.clientWidth-sc.clientWidth/2:0;}else sc.scrollLeft=st.sl;};go();sc.addEventListener("scroll",()=>{st.sl=sc.scrollLeft;},{passive:true});}ryClock(st);if(st.q===0&&st.phase!=="intro")rySweep(st);},
 foot:st=>st.phase==="intro"?`<button class="btn wide" data-tx="rygo">Start</button>`:st.phase==="end"?`<button class="btn wide" data-tx="ryend">Continue</button>`:st.q===5?`<button class="btn wide" data-tx="rynext">${st.k<st.order.length-1?(ryRep(st)?"Next repeat":"Next rhythm"):st.k===RY_N-1&&ryAgain(st).length?"Repeat the missed strips":"See the summary"}</button>`:""};
// decision countdown: starts with the trace, once the LP15 picture is visible, keeps running on a redraw; over time is recorded, not blocked
function ryClock(st){
  clearInterval(P.ryT);if(st.q!==0||st.phase==="intro")return;
  const im=document.querySelector("#player .ry-lp img");
  const tick=()=>{const el=document.getElementById("ryclk");if(!P||P.sx!==st||st.q!==0||!el){clearInterval(tm);return;}
    if(!st.t0){if(im&&!im.complete)return;st.t0=performance.now();}
    const left=RY_SEC-(performance.now()-st.t0)/1000,over=left<=0;el.querySelector("i").style.width=Math.max(0,left/RY_SEC*100)+"%";el.querySelector("b").textContent=over?"Time is up: decide now":Math.ceil(left)+" s";
    if(over){el.classList.add("over");if(!st.late){st.late=true;txSound("alert");}clearInterval(tm);}};
  const tm=P.ryT=setInterval(tick,100);tick();
}
function ryClick(t,st){
  const a=t.dataset.tx,i=+t.dataset.i,top=()=>{const b=document.querySelector("#player .p-body");if(b)b.scrollTop=0;};
  if(a==="ryrole"){st.role=st.role===t.dataset.r?"":t.dataset.r;drawPlayer(`[data-r="${t.dataset.r}"]`);return true;}
  if(a==="rygo"){S.rySeen=S.rySeen||{};st.order.forEach(id=>S.rySeen[id]=(S.rySeen[id]||0)+1);save();txSound("click");st.guide=null;st.phase="r0";drawPlayer();top();return true;}
  if(a==="ryd"){const R=ryR(st),ok=i===R.d,s=st.t0?Math.round((performance.now()-st.t0)/100)/10:0;if(ryRep(st)){st.rep[R.id]={ok,s,n:((st.rep[R.id]||{}).n||0)+1};if(!ok)st.order.push(R.id);}else st.time[R.id]=s;st.t0=0;st.late=false;st.hint=false;st.sl=null;
    if(!ok&&!ryRep(st)){ryMiss(st,R,"decision");st.err=true;}
    txLog(ok,"Rhythm check: strip "+R.id);txSound(ok?"ok":"err");st.redo=!ok;st.q=ok?5:1;drawPlayer(ok?'[data-tx="rynext"]':".ry-qh");top();return true;}
  if(a==="ryq"){const R=ryR(st),q=RY_Q[st.q-1];
    if(i!==R[q.k]&&!(q.k==="rate"&&i===R.ralt)&&!(q.k==="qrs"&&i===R.qalt)){if(!ryRep(st))ryMiss(st,R,q.t);txErr(q.t,ryNo(R,q.k,i),undefined,{always:true});return true;}
    txLog(true,q.t+": strip "+R.id);txSound("ok");st.hint=false;st.sl=null;st.q=st.q<3?st.q+1:5;
    drawPlayer(st.q<5?".ry-qh":'[data-tx="rynext"]');top();return true;}
  if(a==="rynext"){txSound("click");if(st.k===RY_N-1)resSend(st);if(st.k===RY_N-1)st.order=[...st.order,...ryAgain(st)];st.k++;st.q=0;st.redo=false;if(st.k<st.order.length)st.phase=ryRep(st)?"rep":"r"+st.k;else{st.phase="end";st.q=5;}drawPlayer();top();return true;}
  if(a==="ryend"){ // score every question, not the whole stage as one (nextStep adds the last one)
    const n=RY_N+3*Object.values(st.miss).filter(m=>m.includes("decision")).length,miss=Object.values(st.miss).reduce((x,m)=>x+m.length,0);P.asked+=n-1;P.right+=n-miss-(st.err?0:1);txEndStage();return true;}
  return false;
}
