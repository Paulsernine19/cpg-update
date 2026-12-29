/* ============================ RACE PRACTICE (step type "racebench") ============================
   Each step generates a new suspected-stroke patient. The step's onset sets the kind: "mid" (>8 to <24 h),
   "other" (≤8 h, ≥24 h or wake-up) or "any" (any of those, a hypoglycaemia mimic or a BEFAST-negative patient).
   Times are clock times: the learner works out the window from when the patient was last known well.
   The learner taps each test to examine the patient, then answers every row and checks.
   Item scores follow the RACE table (V.race) and the destination rule the decision tree (V.tree), CPG 3.1 pp.62–64.
   The functional descriptions (arm 10 s, leg 5 s, slight asymmetry = mild) come from the original RACE scale
   (Pérez de la Ossa et al., Stroke 2014) and are pending verification (step field pending).
   After a racebench, P.rbLast holds the patient so a following spot step with note:true can build the prenotification. */
const RB_WIN=["≤8 h",">8 to <24 h","≥24 h","Wake-up"];
const RB_STROKE=[
 {k:"win",t:"Last known well window",bins:RB_WIN},
 {k:"face",t:"Facial palsy",bins:["0","1","2"]},
 {k:"arm",t:"Arm motor",bins:["0","1","2"]},
 {k:"leg",t:"Leg motor",bins:["0","1","2"]},
 {k:"gaze",t:"Head and gaze deviation",bins:["0","1"]},
 {k:"test",t:"Cortical test to use",bins:["Aphasia","Agnosia"]},
 {k:"cort",t:"Aphasia or agnosia score",bins:["0","1","2"]},
 {k:"need",t:"Does RACE decide the destination?",bins:["Yes","No"]},
 {k:"dest",t:"Destination",bins:["P1 to HGH ED","P2 to nearest ED"]}];
const RB_MIMIC=[{k:"low",t:"RBS",bins:["Normal","Low: possible mimic"]},{k:"next",t:"Next step",bins:["Score RACE and transport P1","Treat the low RBS per CPG, then reassess"]}];
const RB_NEG=[{k:"bef",t:"BEFAST",bins:["Positive","Negative"]},{k:"dest",t:"Destination",bins:["P1 to HGH ED","P2 to nearest ED","Manage per condition"]}];
const rbRows=c=>c.kind==="mimic"?RB_MIMIC:c.kind==="neg"?RB_NEG:RB_STROKE;
const RB_RACE=["face","arm","leg","gaze","cort"];
const rbR=n=>Math.floor(Math.random()*n),rbP=a=>a[rbR(a.length)];
const rbClock=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
const rbDay=m=>m>=0?"today":m>=-1440?"yesterday":"2 days ago";
// onset kinds: mid >8 to <24 h (RACE decides) · early ≤8 h · late ≥24 h · wake (wake-up, treated as acute) · mimic (low RBS) · neg (BEFAST negative)
function rbKind(o){const other=["early","late","wake"];return o==="mid"?"mid":o==="other"?rbP(other):rbP(["mid","mid","early","late","wake","mimic","neg"]);}
function rbCase(o,force){
  const kind=rbKind(o),right=Math.random()<.5,hi=force||Math.random()<.5;
  let c;do{c={face:rbR(3),arm:rbR(3),leg:rbR(3),gaze:rbR(2),cort:rbR(3)};c.total=c.face+c.arm+c.leg+c.gaze+c.cort;}while(hi?c.total<5:c.total>=5);
  if(kind==="mimic"&&c.arm===0)c.arm=1;
  Object.assign(c,{kind,right,test:right?0:1,male:Math.random()<.5,age:52+rbR(34),bp:`${150+rbR(10)*5}/${82+rbR(6)*4}`,rbs:kind==="mimic"?(2.1+rbR(9)/10).toFixed(1):(5.2+rbR(40)/10).toFixed(1),
   ac:rbP(["Takes apixaban","Takes warfarin","Takes rivaroxaban","No anticoagulants"]),eta:10+rbR(4)*5});
  const now=7*60+rbR(14*60);c.now=now;
  if(kind==="wake"){const bed=22*60+rbR(4)*20,wake=7*60+rbR(5)*15;c.lkwT=bed;c.wakeT=wake;c.now=wake+30+rbR(3)*10;
    c.story=`Went to bed well at ${rbClock(bed)} last night and woke at ${rbClock(wake)} with the symptoms.`;}
  else if(kind!=="neg"){
    const back=kind==="mid"?490+rbR(95)*10:kind==="late"?(Math.random()<.25?1440:1450+rbR(96)*10):kind==="early"?(Math.random()<.25?480:30+rbR(45)*10):30+rbR(30)*10;
    const lkw=now-back,seen=lkw+Math.max(10,Math.round(back*(.4+Math.random()*.5)/10)*10),who=rbP(["His daughter","A colleague","His son","A neighbour"]).replace("His",c.male?"His":"Her");
    c.h=back/60;c.lkwT=lkw;
    c.story=`${who} last saw ${c.male?"him":"her"} well ${rbDay(lkw)} at ${rbClock(lkw)} and noticed the symptoms ${rbDay(seen)} at ${rbClock(seen)}.`;}
  else c.story=`Headache since this morning. Called because ${c.male?"he":"she"} is worried about a stroke.`;
  c.win=kind==="wake"?3:kind==="mid"?1:kind==="late"?2:0;
  c.need=kind==="mid"?0:1;c.dest=kind==="mid"?(c.total>=5?0:1):kind==="late"?1:0;
  if(kind==="mimic"){c.low=1;c.next=1;}if(kind==="neg"){c.bef=1;c.dest=2;}
  return c;}
// the five tests (or BEFAST checks) the learner taps to examine the patient, and what each one shows
function rbExam(c){const s=c.right?"right":"left",S=c.right?"Right":"Left",away=c.right?"left":"right";
  if(c.kind==="neg") return [["Balance","Walks steadily, no dizziness"],["Eyes","Vision normal in both eyes"],["Smile","Smiles symmetrically"],["Arms up","Holds both arms up evenly"],["Speech","Speech clear"],["RBS",`${c.rbs} mmol/L`]];
  return [["Smile",[`Smiles symmetrically`,`Slight asymmetry of the ${s} side of the mouth when smiling`,rbP([`${S} lower face droops clearly when smiling`,`Can't move the ${s} lower face`])][c.face]],
   ["Arms up",[rbP([`Holds both arms up for 10 seconds`,`${S} arm drifts slightly but stays up for 10 seconds`]),`${S} arm lifts but falls before 10 seconds`,`Can't lift the ${s} arm against gravity`][c.arm]],
   ["Legs up",[rbP([`Holds both legs up for 5 seconds`,`${S} leg drifts slightly but stays up for 5 seconds`]),`${S} leg lifts but falls before 5 seconds`,`Can't lift the ${s} leg against gravity`][c.leg]],
   ["Head and eyes",["No head or eye deviation",`Head and eyes turned to the ${away}`][c.gaze]],
   ["Two tasks",c.right?[`"Close your eyes" and "Make a fist": does both`,`"Close your eyes" and "Make a fist": does only one`,`"Close your eyes" and "Make a fist": does neither`][c.cort]
     :[`Shown the weak arm: recognises the arm and the weakness`,`Shown the weak arm: doesn't recognise the arm, or doesn't recognise the weakness`,`Shown the weak arm: recognises neither the arm nor the weakness`][c.cort]],
   ["RBS",`${c.rbs} mmol/L`]];}
const rbWhen=c=>c.kind==="wake"?`Woke at ${rbClock(c.wakeT)} with the symptoms; last seen well going to bed at ${rbClock(c.lkwT)}`:c.kind==="neg"?"":`Last known well ${rbDay(c.lkwT)} ${rbClock(c.lkwT)}, now ${rbClock(c.now)}: ${Math.floor(c.h)} h ${Math.round((c.h%1)*60)} min`;
function rbExplain(c){
  if(c.kind==="mimic") return `RBS ${c.rbs} mmol/L is low. Hypoglycaemia can mimic a stroke: rule it out first. Treat it per CPG and reassess BEFAST; if the deficit persists, route by the decision tree.`;
  if(c.kind==="neg") return "No balance, eye, face, arm or speech change: BEFAST negative. Manage according to the clinical condition.";
  return `${rbWhen(c)}. Face ${c.face} + arm ${c.arm} + leg ${c.leg} + gaze ${c.gaze} + ${c.right?"aphasia":"agnosia"} ${c.cort} = <b>${c.total}</b>. ${c.right?"Right":"Left"} hemiparesis → ${c.right?"aphasia":"agnosia"}. ${c.ex.some(x=>/drifts slightly/.test(x[1]))?"A slight drift that still holds up scores 0 (normal/mild). ":""}`+
  ({mid:`>8 to <24 hours: RACE decides. RACE ${c.total>=5?"≥5: P1 to HGH ED with prenotification via CC:E":"<5: P2 to the nearest appropriate ED"}.`,
    early:`≤8 hours: RACE doesn't decide. P1 to HGH ED with prenotification via CC:E; include the RACE score if done.`,
    late:`≥24 hours: RACE doesn't decide. P2 to the nearest appropriate ED.`,
    wake:`Wake-up onset is treated as acute: RACE doesn't decide. P1 to HGH ED with prenotification via CC:E.`})[c.kind];}
function raceBody(s){
  if(!P.rb){P.rb=rbCase(s.onset,s.hi);P.rb.ex=rbExam(P.rb);P.rbSeen=[];P.rbLast=P.rb;}const c=P.rb,L=locked(),rows=rbRows(c);s.explain=rbExplain(c);
  const seen=P.rbSeen||[],all=L||seen.length===c.ex.length,pick=P.rbPick;
  const exam=`<div class="rb-exam" role="group" aria-label="Examine the patient">${c.ex.map(([b,f],i)=>seen.includes(i)||L?`<div class="rb-x done"><span>${b}</span><p>${f}</p></div>`:`<button class="rb-x" data-rbx="${i}"><span>${b}</span><p>Tap to check</p></button>`).join("")}</div>`;
  const sum=RB_RACE.reduce((a,k)=>a+(pick[k]??0),0),allR=RB_RACE.every(k=>pick[k]!==undefined);
  const rowsH=all?`<div class="sort rbs">${rows.map(r=>{const want=c[r.k],v=L?want:pick[r.k];let cls="";if(L)cls="right";else if(P.status==="wrong"&&pick[r.k]!==undefined)cls=pick[r.k]===want?"right":"wrong";
     return `<div class="srow ${cls}${r.bins.every(b=>String(b).length<=2)?" num":""}"><div class="ct">${r.t}</div><div class="bins" role="group" aria-label="${r.t}">${r.bins.map((b,i)=>`<button class="bin" data-rb="${r.k}" data-rbv="${i}" aria-pressed="${v===i}" ${L?"disabled":""}>${b}</button>`).join("")}</div></div>`}).join("")}</div>
   ${rows===RB_STROKE?`<p class="rb-total" aria-live="polite">Your RACE total: <b>${allR||L?(L?c.total:sum):"–"}</b> / 9</p>`:""}`:`<p class="note">Check every item to continue.</p>`;
  return `${badges(s)}<span class="label">${s.label||"RACE practice"}</span><h2>${c.kind==="neg"?"Assess and route this patient":"Examine, score and route this patient"}</h2>
   <div class="case"><span class="label">Case · ${c.male?"Male":"Female"}, ${c.age} · suspected stroke · now ${rbClock(c.now)}</span><p>${c.story}</p></div>
   ${exam}${rowsH}${L&&s.more?`<p style="text-align:center;margin-top:12px"><button class="btn ghost" data-rbmore="1">Another patient</button></p>`:""}${pendingBox(s.pending)}${srcLine({src:"CPG 3.1 pp.62–64"})}`;
}
const rbReady=()=>P.rb&&(P.rbSeen||[]).length===P.rb.ex.length&&rbRows(P.rb).every(r=>P.rbPick[r.k]!==undefined);
const rbEval=()=>rbRows(P.rb).every(r=>P.rbPick[r.k]===P.rb[r.k]);
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-rbx],[data-rbmore]");if(!t||!P||!P.rb)return;
  if(t.dataset.rbmore){P.rb=null;P.rbPick={};P.rbSeen=[];P.status="idle";P.firstTry=false;drawPlayer();const pb=document.querySelector("#player .p-body");if(pb)pb.scrollTop=0;return;}
  if(locked())return;const i=+t.dataset.rbx;if(!P.rbSeen.includes(i))P.rbSeen.push(i);if(typeof txSound==="function")txSound("click");drawPlayer(P.rbSeen.length<P.rb.ex.length?`[data-rbx]`:`[data-rb]`);});
/* prenotification for the patient just scored (spot step with note:true; tiles with bad:true belong in it) */
function rbNote(){let c=P.rbLast;if(!c||c.kind!=="mid"||c.dest!==0){c=rbCase("mid",true);c.ex=rbExam(c);P.rbLast=c;}
  if(c.note)return c.note;const S=c.right?"right":"left",bef=[c.face?`${S} face`:"",c.arm?`${S} arm`:"",c.leg?`${S} leg`:"",c.right&&c.cort?"speech":""].filter(Boolean),ac=c.ac.replace("Takes ","");
  const tiles=[{k:"Age",v:`${c.male?"Male":"Female"}, ${c.age}`,bad:1},{k:"Last seen well",v:rbClock(c.lkwT),bad:1},{k:"BEFAST",v:bef.join(", ")||"positive",bad:1},{k:"RACE",v:c.total,u:"/ 9",bad:1},
   {k:"RBS",v:c.rbs,u:"mmol/L",bad:1},{k:"BP",v:c.bp,bad:1},{k:"Anticoagulant",v:ac==="No anticoagulants"?"None":ac,bad:1},{k:"ETA",v:c.eta,u:"min",bad:1},
   {k:"Home address",v:"Zone 38",why:"Not on the prenotification list"},{k:"Occupation",v:"Retired",why:"Not on the prenotification list"},{k:"Past surgery",v:"Appendix",why:"Not on the prenotification list"},{k:"Next of kin",v:c.male?"Wife":"Husband",why:"Not on the prenotification list"}];
  for(let i=tiles.length-1;i>0;i--){const j=rbR(i+1);[tiles[i],tiles[j]]=[tiles[j],tiles[i]];}
  c.note={tiles,msg:`CC:E, stroke prenotification for HGH ED: ${c.male?"male":"female"}, ${c.age}. Last seen well ${rbClock(c.lkwT)}. BEFAST positive: ${bef.join(", ")}. RACE ${c.total}. RBS ${c.rbs} mmol/L. BP ${c.bp}. ${c.ac==="No anticoagulants"?"No anticoagulants":"On "+ac}. ETA ${c.eta} minutes.`};return c.note;}
/* ============================ RACE CLIP PRACTICE (step type "raceclip") ============================
   The learner watches a patient's assessment and scores RACE item by item (idea and answer key: the user's own SCORM activity "RACE Score the Patient").
   Patients: RACE_PT in 05-stroke.js. One video per patient, vid/stroke/patient<id>.mp4; cue[item] = [start, end, video id if it is another patient's video] in s.
   A patient goes through phases (R.ph): dec (what decides the destination: RACE, or time alone) → item (R.i = 0..5, RC_ITEMS) → dest → res.
   Patients without a video (win early | late) end after dec: RACE isn't used.
   mode:"guided": one patient (patients:[id]), each score button shows its CPG description, feedback after every item, wrong decisions are tried again.
   mode:"solo": patients come one after the other (rcQueue), numbers only, results at the end of each patient. Correct = right first decision, right total, right destination
   (the user's rule); a patient that wasn't correct comes back at the end of the queue. goal = correct patients needed; kept in S.rcOk, also after leaving the lesson.
   The video element (RCV) is kept between redraws and moved into the .rc-slot of the current screen (rcMount). */
const RC_ITEMS=[{k:"face",s:"Face",t:"Facial palsy",a:["Absent","Mild","Moderate / severe"]},{k:"arm",s:"Arm",t:"Arm motor impairment",a:["Normal / mild","Moderate","Severe"]},
 {k:"leg",s:"Leg",t:"Leg motor impairment",a:["Normal / mild","Moderate","Severe"]},{k:"gaze",s:"Gaze",t:"Head and gaze deviation",a:["Absent","Present"]},
 {k:"test",t:"Aphasia or agnosia test?",test:1},{k:"cort",t:""}];
const RC_CORT=[{t:"Aphasia",ask:"Tasks: “Close your eyes” and “Make a fist”.",a:["Performs both tasks","Performs 1 task","Performs neither task"]},
 {t:"Agnosia",ask:"Tasks: showing the weak arm, “Whose arm is this?”, then “Can you lift both arms and clap?”",a:["Recognises the arm and the impairment","Doesn't recognise the arm or the impairment","Doesn't recognise both"]}];
// what the response in the clip shows, per score (wording of the user's activity)
const RC_WHY={face:["Symmetrical smile: absent facial palsy.","Slight asymmetry: mild facial palsy.","Clear asymmetry or droop: moderate to severe facial palsy."],
 arm:["Held the arm up for 10 seconds: normal / mild.","Drifted down before 10 seconds with some effort against gravity: moderate.","Fell immediately with no effort against gravity: severe."],
 leg:["Held each leg up for 5 seconds: normal / mild.","Drifted down before 5 seconds: moderate.","Fell immediately after release: severe."],
 gaze:["Eyes followed both ways, head stayed still: absent.","Head and eyes turned to one side: present."],
 cort0:["Performed both commands.","Performed one command only.","Performed neither command."],
 cort1:["Recognised the arm and the weakness.","Failed to recognise the arm or the weakness.","Recognised neither the arm nor the weakness."]};
const RC_DEST=["P1 to HGH ED, prenotify via CC:E","P2 to the nearest appropriate ED"];
const RC_WIN={mid:[0,"Last known well more than 8 and less than 24 hours ago: RACE decides the destination."],early:[1,"Last known well 8 hours ago or less: P1 to HGH ED with prenotification via CC:E. RACE isn't needed."],late:[2,"Last known well 24 hours ago or more: P2 to the nearest appropriate ED. RACE isn't used."]};
const RC_IC={pause:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',again:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/></svg>',
 snd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>',
 full:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'};
const rcPt=id=>RACE_PT.find(p=>p.id===id);
const rcWant=(p,k)=>k==="test"?p.test:p.score[k];
const rcItem=(p,i)=>{const it=RC_ITEMS[i];return it.k==="cort"?{...it,...RC_CORT[p.test]}:it;};
const rcWhy=(p,k)=>RC_WHY[k==="cort"?"cort"+p.test:k][p.score[k]];
const rcTotal=o=>["face","arm","leg","gaze","cort"].reduce((a,k)=>a+(o[k]||0),0);
const rcDest=p=>rcTotal(p.score)>=5?0:1;
const rcShuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
// mixed order, so the first five always hold weakness, speech and time-only patients
function rcQueue(ids){const left=ids.filter(i=>!(S.rcOk||[]).includes(i)),pick=left.length?left:ids,by=f=>rcShuf(pick.filter(i=>f(rcPt(i)))),w=by(p=>p.score&&p.test===1),a=by(p=>p.score&&p.test===0),n=by(p=>!p.score);
  return ["w","n","a","w","n","w","a","w","n"].map(k=>({w,a,n})[k].shift()).filter(Boolean).concat(w,a,n);}
const rcNew=(q,n)=>({q,n,id:q[0],ph:"dec",i:0,pick:{},miss:{},seen:{},fb:null,dec:null,route:null,view:null,ok:null});
const rcGoal=s=>s.goal||1,rcOkN=s=>(S.rcOk||[]).filter(i=>s.patients.includes(i)).length;
const rcDone=s=>s.mode==="guided"?!!P.rc&&P.rc.ph==="res":rcOkN(s)>=rcGoal(s);
const rcFoot=s=>{if(s.mode==="guided")return "Score the patient to continue";const n=rcGoal(s)-rcOkN(s);return `${n} more correct patient${n===1?"":"s"} to continue`;};
function rcClose(s){const R=P.rc,p=rcPt(R.id);R.ok=R.decOk&&(!p.score||(rcTotal(R.pick)===rcTotal(p.score)&&R.route===rcDest(p)));
  if(s.mode==="guided")return;S.rcOk=S.rcOk||[];if(R.ok){if(!S.rcOk.includes(p.id))S.rcOk.push(p.id);save();}else R.q.push(p.id);}
const rcFb=(ok,t)=>`<p class="rc-fb ${ok?"ok":"no"}" role="status"><b>${ok?"Correct.":"Not quite."}</b> ${t}</p>`;
const rcOpts=(list,attr,pick,want,lock)=>`<div class="rc-sc g">${list.map((b,i)=>`<button class="rc-b txt${pick===i?(want===undefined?" sel":i===want?" ok":" no"):lock&&i===want?" ok":""}" ${attr}="${i}" ${lock?"disabled":""}>${b}</button>`).join("")}</div>`;
function rcChips(p,R,g){const cur=R.i>=4?4:R.i;return `<ol class="rc-chips" aria-label="RACE items">${[...RC_ITEMS.slice(0,4),{k:"cort",s:R.i>4?RC_CORT[p.test].t:"Test"}].map((it,j)=>{const v=R.pick[it.k],done=v!==undefined&&(j<cur||(j===cur&&!!R.fb));
   return `<li class="${j===cur?"cur":""}${g&&done?(R.miss[it.k]?" miss":" ok"):""}"><span>${it.s}</span><b>${v===undefined?"–":g?p.score[it.k]:v}</b></li>`;}).join("")}</ol>`;}
function rcBody(s){const g=s.mode==="guided";if(!P.rc)P.rc=rcNew(g?[...s.patients]:rcQueue(s.patients),1);
  const R=P.rc,p=rcPt(R.id),n=RC_ITEMS.length,want=RC_WIN[p.win];
  const prog=g?"":`<div class="rc-prog"><span>${rcOkN(s)} of ${rcGoal(s)} patients correct</span><span class="rc-dots" aria-hidden="true">${Array.from({length:rcGoal(s)},(_,i)=>`<i class="${i<rcOkN(s)?"ok":""}"></i>`).join("")}</span></div>`;
  const head=`${badges(s)}<div class="rc-top"><span class="label">${g?s.label:`Patient ${R.n}`}</span>${prog}</div><h2${R.ph==="item"?` class="vh"`:""}>${s.title}</h2><div class="case rc-case${R.ph==="item"?" slim":""}"><span class="label">Case</span><p><b>${p.who}</b> · Last known well <b>${p.lkw}</b></p><p>${p.story} BEFAST positive: ${p.bef}.</p></div>`;
  const src=srcLine(s),nextP=R.q.length>1||!R.ok?`<button class="btn${rcDone(s)?" ghost":""}" data-rcpt="1">Next patient</button>`:`<p class="note">All patients completed.</p>`;
  if(R.ph==="dec"){const ok=R.dec===want[0],lock=g?ok:R.dec!=null;
    return `${head}<div class="rc-item"><h3>What decides this patient's destination?</h3>${rcOpts(["RACE score","Time alone: P1 to HGH ED","Time alone: P2 to nearest ED"],"data-rcdec",R.dec,R.dec==null?undefined:want[0],lock)}
     ${R.dec!=null?rcFb(ok,ok||lock?want[1]:"Compare the last known well time with the RACE window."):""}<div class="rc-nav">${lock?(p.score?`<button class="btn" data-rcgo="1">Start the assessment</button>`:nextP):""}</div></div>${src}`;}
  if(R.ph==="item"){const it=rcItem(p,R.i),y=R.pick[it.k],w=rcWant(p,it.k),fb=R.fb,seen=it.test||R.seen[it.k];
    const opts=it.test?["<b>Aphasia</b><span>Right-sided weakness, or BEFAST positive with no weakness</span>","<b>Agnosia</b><span>Left-sided weakness</span>"].map(o=>g?o:o.replace(/<span>.*/,"")):it.a.map((d,v)=>g?`<b>${v}</b><span>${d}</span>`:`<b>${v}</b>`);
    const btns=`<div class="rc-sc${it.test?" two":""}${g?" g":""}" role="group" aria-label="${it.t}">${opts.map((o,v)=>`<button class="rc-b${fb?(v===w?" ok":v===y?" no":""):(!g&&v===y?" sel":"")}" data-rcv="${v}" ${fb||!seen?"disabled":""} aria-pressed="${v===y}">${o}</button>`).join("")}</div>`;
    const tw=[/no arm or leg weakness/.test(p.bef)?"BEFAST positive with no weakness: aphasia test.":"Right-sided weakness: aphasia test.","Left-sided weakness: agnosia test."];
    const fbH=fb?rcFb(fb.ok,it.test?tw[p.test]:`${rcWhy(p,it.k)} Score <b>${w}</b>.`):"";
    const other=!g&&it.k==="cort"&&R.pick.test!==p.test?`<p class="rc-ask"><b>${tw[p.test]}</b></p>`:"";
    const nav=g?(fb?`<button class="btn" data-rcnext="1">${R.i===n-1?"See the total":"Next item"}</button>`:""):`${R.i?`<button class="btn ghost" data-rcback="1">Back</button>`:""}<button class="btn" data-rcnext="1" ${y===undefined?"disabled":""}>${R.i===n-1?"See the total":"Next item"}</button>`;
    const q=`<div class="rc-item"><h3>${it.t}</h3>${it.test?`<p class="rc-ask">BEFAST: ${p.bef}.</p>`:""}${other}${it.ask?`<p class="rc-ask">${it.ask}</p>`:""}${seen?"":`<p class="rc-ask rc-play1">Play the clip to score this item.</p>`}${btns}${fbH}<div class="rc-nav">${nav}</div></div>`;
    return `${head}${rcChips(p,R,g)}${it.test?q:`<div class="rc-duo"><div class="rc-slot" data-k="${it.k}"></div>${q}</div>`}${src}`;}
  const yt=rcTotal(g?p.score:R.pick),wt=rcTotal(p.score),d=rcDest(p);
  if(R.ph==="dest")return `${head}${rcChips(p,{...R,i:n,fb:1},g)}<div class="rc-item"><h3>RACE ${yt} of 9. Where does this patient go?</h3>${rcOpts(RC_DEST,"data-rcroute",R.route,R.route==null?undefined:d)}${R.route!=null&&R.route!==d?rcFb(false,"RACE 5 or more: P1 to HGH ED. Under 5: P2 to the nearest appropriate ED."):""}<div class="rc-nav">${g?"":`<button class="btn ghost" data-rcback="1">Back</button>`}</div></div>${src}`;
  const vk=R.view||(RC_ITEMS.find(it=>!it.test&&R.pick[it.k]!==p.score[it.k])||RC_ITEMS[0]).k,nm=v=>v===undefined?"–":RC_CORT[v].t;
  const rows=RC_ITEMS.map((it,i)=>{const y=R.pick[it.k],w=rcWant(p,it.k),ok=y===w,t=it.test?"Test used":rcItem(p,i).t;
    return `<tr class="${ok?"ok":"no"}"><td>${t}${ok||it.test?"":`<small>${rcWhy(p,it.k)}</small>`}</td><td>${it.test?nm(y):y}</td><td><b>${it.test?nm(w):w}</b></td><td>${it.test?"":`<button class="rc-rp${vk===it.k?" on":""}" data-rcview="${it.k}" aria-label="Replay: ${t}">${I.play}</button>`}</td></tr>`;}).join("");
  const why=!R.decOk?"The first decision was not correct.":rcTotal(R.pick)!==wt?"The total differs from the correct score.":R.route!==d?"The destination was not correct.":"";
  return `${head}<div class="rc-res"><p class="rc-tot ${g||R.ok?"ok":"no"}" role="status"><b>${g?`RACE ${wt} of 9.`:R.ok?"Correct.":"Not correct yet."}</b> ${g?"":`${why?why+" ":""}Your RACE ${rcTotal(R.pick)}, correct RACE ${wt}. `}${wt>=5?"5 or more suggests a large vessel occlusion: P1 to HGH ED with prenotification via CC:E.":"Under 5: P2 to the nearest appropriate ED."}${!g&&!R.ok?" This patient comes back later.":""}</p>
   <div class="rc-duo"><div class="rc-slot" data-k="${vk}"></div><table class="rc-tab"><thead><tr><th>Item</th><th>You</th><th>Correct</th><th><span class="vh">Replay</span></th></tr></thead><tbody>${rows}</tbody></table></div>${g?"":`<div class="rc-nav">${nextP}</div>`}</div>${src}`;}
/* ---- clip player: plays only the current item's part of the patient's video ---- */
const RCV={el:null,v:null,id:null,key:null,a:0,b:0,auto:false};
function rcMake(id){const el=document.createElement("div");el.className="rc-clip";
  el.innerHTML=`<video class="rc-vid" src="vid/stroke/patient${id}.mp4" playsinline preload="auto"></video><button class="rc-big" data-rcp="play" aria-label="Play the clip">${I.play}</button><p class="rc-err" hidden>The clip can't be played: vid/stroke/patient${id}.mp4</p>
   <div class="rc-bar"><button data-rcp="play" aria-label="Play">${I.play}</button><button data-rcp="again" aria-label="Replay from the start">${RC_IC.again}</button><input type="range" min="0" max="1000" value="0" aria-label="Position in the clip"><span class="rc-time"></span><button data-rcp="mute" aria-label="Sound off">${RC_IC.snd}</button><button data-rcp="full" aria-label="Full screen">${RC_IC.full}</button></div>`;
  const v=el.querySelector("video"),rg=el.querySelector("input");Object.assign(RCV,{el,v,id,key:null});if(RCV.muted)rcMute(true);
  v.addEventListener("playing",()=>{const R=P&&P.rc;if(!R)return;rcUnlock();requestAnimationFrame(rcTick);});
  ["play","pause","seeked","timeupdate","loadedmetadata"].forEach(e=>v.addEventListener(e,()=>rcUI()));
  v.addEventListener("ended",()=>rcUI());v.addEventListener("error",()=>{el.classList.add("err");el.querySelector(".rc-err").hidden=false;rcUnlock();});
  rg.addEventListener("input",()=>{v.currentTime=RCV.a+(RCV.b-RCV.a-.05)*rg.value/1000;});
  el.addEventListener("click",e=>{const b=e.target.closest("[data-rcp]"),k=b?b.dataset.rcp:e.target===v?"play":null;if(!k)return;
    if(k==="play")v.paused?rcPlay():v.pause();else if(k==="again"){v.currentTime=RCV.a;rcPlay();}else if(k==="mute")rcMute(!v.muted);
    else if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();});}
function rcMute(m){RCV.muted=RCV.v.muted=m;const b=RCV.el.querySelector('[data-rcp="mute"]');b.innerHTML=m?RC_IC.mute:RC_IC.snd;b.setAttribute("aria-label",m?"Sound on":"Sound off");}
// once the clip has started the score buttons open, without a redraw
function rcUnlock(){const R=P&&P.rc;if(!R)return;R.seen[RCV.k]=1;if(R.fb||R.ph!=="item")return;document.querySelectorAll("#player [data-rcv]").forEach(b=>b.disabled=false);const h=document.querySelector("#player .rc-play1");if(h)h.remove();}
const rcEnd=()=>RCV.v.currentTime>=RCV.b-.06||RCV.v.ended;
function rcPlay(){const v=RCV.v;if(rcEnd()||v.currentTime<RCV.a-.1)v.currentTime=RCV.a;const p=v.play();if(p)p.catch(()=>rcUI());}
function rcTick(){const v=RCV.v;if(!v||v.paused)return;rcUI();requestAnimationFrame(rcTick);}
function rcUI(){const {el,v,a,b}=RCV;if(!el)return;if(!v.paused&&!v.seeking&&v.currentTime>=b-.03)v.pause();const t=Math.max(0,Math.min(b-a,v.currentTime-a)),f=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,"0")}`,st=!v.paused?"on":rcEnd()?"end":t<.15?"new":"off";
  if(el.dataset.st!==st){el.dataset.st=st;const ic=st==="on"?RC_IC.pause:I.play,lb=st==="on"?"Pause":st==="end"?"Replay the clip":"Play the clip";el.querySelectorAll('[data-rcp="play"]').forEach(x=>{x.innerHTML=ic;x.setAttribute("aria-label",lb);});}
  const rg=el.querySelector("input");rg.value=Math.round(t/(b-a)*1000);rg.style.setProperty("--p",t/(b-a)*100+"%");const tm=`${f(t)} / ${f(b-a)}`,o=el.querySelector(".rc-time");if(o.textContent!==tm)o.textContent=tm;}
function rcMount(el){const sl=el.querySelector(".rc-slot"),R=P.rc;if(!sl||!R){if(RCV.v)RCV.v.pause();return;}
  const p=rcPt(R.id),k=sl.dataset.k,was=RCV.run,c=p.cue[k],id=c[2]||p.id,key=p.id+k;RCV.run=false;if(RCV.id!==id||!RCV.el)rcMake(id);
  RCV.v.setAttribute("aria-label",`Patient video: ${rcItem(p,RC_ITEMS.findIndex(i=>i.k===k)).t}`);sl.appendChild(RCV.el);
  if(RCV.key!==key||RCV.auto){RCV.key=key;RCV.k=k;RCV.a=c[0];RCV.b=c[1];const go=RCV.auto;RCV.auto=false;RCV.v.pause();RCV.v.currentTime=c[0];rcUI();if(go)rcPlay();}else if(was)rcPlay();rcUI();}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-rcv],[data-rcnext],[data-rcback],[data-rcview],[data-rcroute],[data-rcdec],[data-rcgo],[data-rcpt]");if(!t||!P||!P.rc)return;
  const s=P.steps[P.i],R=P.rc,D=t.dataset,p=rcPt(R.id),g=s.mode==="guided",snd=k=>{if(typeof txSound==="function")txSound(k);};
  const top=q=>{const pb=document.querySelector("#player .p-body"),a=pb&&pb.querySelector(q);if(a&&(PHONE()||a.getBoundingClientRect().top<pb.getBoundingClientRect().top))pb.scrollTop+=a.getBoundingClientRect().top-pb.getBoundingClientRect().top-64;};
  RCV.run=!!RCV.v&&!RCV.v.paused;
  if(D.rcdec!==undefined){R.dec=+D.rcdec;const ok=R.dec===RC_WIN[p.win][0];if(R.decOk===undefined)R.decOk=ok;snd(ok?"ok":"err");if(!g&&!p.score)rcClose(s);drawPlayer("[data-rcgo],[data-rcpt],[data-rcdec]:not(.no)");const nv=document.querySelector("#player .rc-item");if(nv)nv.scrollIntoView({block:"nearest"});return;}
  if(D.rcgo){R.ph="item";R.i=0;drawPlayer(".rc-big");top(".rc-chips");return;}
  if(D.rcv!==undefined){const it=RC_ITEMS[R.i],v=+D.rcv;R.pick[it.k]=v;if(g){const ok=v===rcWant(p,it.k);if(!ok)R.miss[it.k]=true;R.fb={ok};snd(ok?"ok":"err");}else snd("click");drawPlayer("[data-rcnext]");return;}
  if(D.rcnext){R.i++;R.fb=null;if(R.i>=RC_ITEMS.length){R.i=RC_ITEMS.length-1;R.ph="dest";drawPlayer("[data-rcroute]");}else{RCV.auto=!RC_ITEMS[R.i].test;drawPlayer(RCV.auto?".rc-big":"[data-rcv]");}top(".rc-chips");return;}
  if(D.rcback){if(R.ph==="dest"){R.ph="item";R.route=null;}else R.i=Math.max(0,R.i-1);drawPlayer("[data-rcv]");top(".rc-chips");return;}
  if(D.rcview!==undefined){R.view=D.rcview;RCV.auto=true;drawPlayer(`[data-rcview="${D.rcview}"]`);if(PHONE())top(".rc-slot");return;}
  if(D.rcroute!==undefined){R.route=+D.rcroute;const ok=R.route===rcDest(p);snd(ok?"ok":"err");if(!g||ok){R.ph="res";RCV.key=null;rcClose(s);}drawPlayer(g&&!ok?"[data-rcroute]:not(.no)":"[data-rcpt],.p-foot .btn:not(:disabled)");if(R.ph==="res")top(".rc-res");return;}
  if(D.rcpt){let q=R.q.slice(1);if(!q.length)q=rcQueue(s.patients);P.rc=rcNew(q,R.n+1);drawPlayer("[data-rcdec]");const pb=document.querySelector("#player .p-body");if(pb)pb.scrollTop=0;}});
/* ============================ DECISION TREE FILL (step type "treefill") ============================
   The flowchart is shown with empty decision boxes; the learner drags (or taps, then taps a box) a decision card into each box.
   step.rows: [{h:"header text", lvl}] or [{id, c:"branch label", a:"card key", why:"shown when a wrong card is dropped", lvl}]
   step.cards: {key:"label"}: one card per decision, never used up (no counts to work by elimination).
   step.distract: {key:{t, why, old}}: cards that belong in no box (old practice or a plausible misconception); old = DQ/habit key for the old-practice note; look = card key whose colour it takes, so it can't be told apart.
   step.layout: flowchart (see tfFlow). Question boxes stay grey until the tree is complete, so colours don't hint at P1/P2;
   the CPG note (k:"note") is shown only once complete.
   A wrong card goes back with the box's why (or the distractor's). Complete once every box is filled (first try = no wrong drop). */
function tfBody(s){const slots=s.rows.filter(r=>r.id),D=s.distract||{};
  if(!P.tf){const o=[...Object.keys(s.cards),...Object.keys(D)];for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]];}P.tf={order:o,put:{},sel:null,msg:null,miss:false,last:null};}
  const T=P.tf,done=slots.every(r=>T.put[r.id]),lab=k=>s.cards[k]||D[k].t;
  const row=r=>r.h?`<div class="tf-h lvl${r.lvl||0}">${r.h}</div>`:`<div class="tf-r lvl${r.lvl||0}"><span class="tf-c">${r.c}</span><span class="tf-ar" aria-hidden="true">→</span>${T.put[r.id]?`<span class="tf-s ok k-${r.a}">${s.cards[r.a]}</span>`:`<button class="tf-s${T.msg&&T.msg.id===r.id?" no":""}${T.sel!=null?" ready":""}" data-tfslot="${r.id}" aria-label="Decision for: ${r.c.replace(/<[^>]+>/g,"")}">Drop here</button>`}</div>`;
  const msg=T.msg?`<div class="tf-msg ${T.msg.ok?"ok":"no"}" role="status">${T.msg.t}${T.msg.old?oldHTML(T.msg.old):""}</div>`:"";
  return `${badges(s)}<span class="label">${s.label}</span><h2>${s.title}</h2>${s.body?`<p>${s.body}</p>`:""}
   <div class="tf">${s.layout?tfTree(s,T.put,done,null,T):`<div class="tf-tree">${s.rows.map(row).join("")}</div>`}
   ${done?"":`<div class="tf-pool" role="group" aria-label="Decision cards">${msg}${T.order.map(k=>`<button class="tf-card k-${s.cards[k]?k:D[k].look||"x"}${T.sel===k?" sel":""}" data-tfcard="${k}" aria-pressed="${T.sel===k}">${lab(k)}</button>`).join("")}</div>`}</div>
   ${done?`<div class="fb tf-done"><h3>${T.miss?"Tree complete":"Correct"}</h3><p>${s.explain}</p></div>`:""}${srcLine(s)}`;}
// tree as a flowchart (CPG layout)
const tfTree=(s,put,done,hi,T)=>`<div class="tf-tree tf-flow${done?" done":""}">${tfFlow(s,s.layout,put,done,hi,T)}</div>`;
// layout items on a grid, g = grid-area "row-start / col-start / row-end / col-end"; box {t, k: grey|green|red|amber|note, sub, for:[slot ids on this route]},
// slot {slot:id}, arrow {arr:"d"|"r"}, bus {bus:[centres in %]} (one bar feeding several boxes), diag {diag:1} (one box splitting into two). hi = slot id whose route lights up
function tfFlow(s,L,put,done,hi,T){T=T||{};return L.map(it=>{const g=`style="grid-area:${it.g}"`,on=hi&&(it.slot===hi||(it.for||[]).includes(hi))?" hi":"";
  if(it.slot){const r=s.rows.find(x=>x.id===it.slot);return put[r.id]?`<div class="tf-b tf-s ok k-${r.a}${T.last===r.id?" just":""}${on}" ${g}><span>${s.cards[r.a]}</span></div>`:`<button class="tf-b tf-s${T.msg&&T.msg.id===r.id?" no":""}${T.sel!=null?" ready":""}" data-tfslot="${r.id}" ${g} aria-label="Decision for: ${r.c}">Drop here</button>`;}
  if(it.arr)return `<span class="tf-arr ${it.arr}" ${g} aria-hidden="true"></span>`;
  if(it.bus)return `<span class="tf-bus" aria-hidden="true" style="grid-area:${it.g};--l:${it.bus[0]}%;--r:${100-it.bus[it.bus.length-1]}%">${it.bus.map(x=>`<i style="left:${x}%"></i>`).join("")}</span>`;
  if(it.diag)return `<svg class="tf-diag" ${g} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0 L25 100 M50 0 L75 100" vector-effect="non-scaling-stroke"/></svg>`;
  if(it.k==="note"&&!done)return "";
  return `<div class="tf-b ${it.k||"grey"}${it.sub?" sub":""}${on}" ${g}><span>${it.t}</span></div>`;}).join("");}
// completed tree above a card drop (sort step with tree:{...}), closed until the learner opens it; the last correct card's route lights up (card.at = slot id)
function tfMini(s){const t=s.tree,put={};t.rows.forEach(r=>{if(r.id)put[r.id]=true});const l=P.dlast,hi=l&&l.ok?s.cards[l.ci].at:null,open=!!P.tfm;
  return `<details class="tf-minifold"${open?" open":""}><summary>${open?"Hide":"Check"} the decision tree${open&&hi?` · <span class="tf-route">route lit up</span>`:""}</summary><div class="tf tf-mini">${tfTree(t,put,true,hi)}</div></details>`;}
const tfDone=s=>!!P.tf&&s.rows.filter(r=>r.id).every(r=>P.tf.put[r.id]);
function tfPlace(id,k){const s=P.steps[P.i],T=P.tf,r=s.rows.find(x=>x.id===id),D=s.distract||{};if(!r||!k||T.put[id]||!(s.cards[k]||D[k]))return;
  const snd=x=>{if(typeof txSound==="function")txSound(x);};
  if(k===r.a){T.put[id]=true;T.sel=null;T.last=id;T.msg={ok:1,id,t:`<b>Correct.</b> ${r.c.replace(/<[^>]+>/g,"")}: ${s.cards[r.a]}.`};snd("ok");
    if(tfDone(s)){const first=!T.miss;P.asked++;if(first)P.right++;if(P.mode!=="diag"&&P.l){S.conf[P.l.id+"#"+stepNo()]={c:null,ok:first,lesson:P.l.id,label:P.l.title+" · "+(s.label||"question")};save();}T.msg=null;}}
  else{T.miss=true;T.sel=null;T.last=null;T.msg={ok:0,id,t:`<b>Not this one.</b> ${D[k]?D[k].why:r.why}`,old:D[k]&&D[k].old};snd("err");}
  drawPlayer(tfDone(s)?".p-foot .btn":TFKEY?"[data-tfcard]":"#tf-none");}
// drag: a fixed "ghost" copy follows the pointer (the card itself stays in the pool, dimmed), so nothing in the page moves or overflows.
// Auto-scroll runs while the pointer is near the top of the lesson or just above the pinned card pool.
let TFD=null,TFKEY=false; // TFKEY: last action came from the keyboard, so focus moves back to the cards
document.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")TFKEY=true;});document.addEventListener("pointerdown",()=>{TFKEY=false;},true);
document.addEventListener("click",e=>{if(!P)return;const sm=e.target.closest&&e.target.closest(".tf-minifold>summary");if(sm){e.preventDefault();P.tfm=!P.tfm;drawPlayer();return;}
  const t=e.target.closest&&e.target.closest("[data-tfcard],[data-tfslot]");if(!t||!P.tf||TFD&&TFD.moved)return;
  if(t.dataset.tfcard!==undefined){const k=t.dataset.tfcard;P.tf.sel=P.tf.sel===k?null:k;P.tf.msg=null;P.tf.last=null;drawPlayer(TFKEY?`[data-tfcard="${k}"]`:"#tf-none");return;}
  if(P.tf.sel!=null)tfPlace(t.dataset.tfslot,P.tf.sel);});
const tfHot=(x,y)=>{const el=document.elementFromPoint(x,y),sl=el&&el.closest&&el.closest("[data-tfslot]");document.querySelectorAll(".tf-s.tf-hot").forEach(s=>s!==sl&&s.classList.remove("tf-hot"));if(sl)sl.classList.add("tf-hot");return sl;};
function tfScroll(){if(!TFD||!TFD.moved)return;const pb=document.querySelector("#player .p-body"),pool=document.querySelector(".tf-pool");
  if(pb){const r=pb.getBoundingClientRect(),low=pool?Math.min(r.bottom,pool.getBoundingClientRect().top):r.bottom,y=TFD.cy;
    const v=y<r.top+60?-Math.ceil((r.top+60-y)/6):(TFD.armed&&y>low-50&&y<low+8)?Math.ceil((y-(low-50))/6):0;if(y<low-70)TFD.armed=true;if(v){pb.scrollTop+=v;tfHot(TFD.cx,TFD.cy);}}
  TFD.raf=requestAnimationFrame(tfScroll);}
document.addEventListener("pointerdown",e=>{const c=e.target.closest&&e.target.closest("[data-tfcard]");if(!c||!P||!P.tf||e.button>0)return;
  e.preventDefault();const r=c.getBoundingClientRect();TFD={c,x:e.clientX,y:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,moved:false,id:e.pointerId};});
document.addEventListener("pointermove",e=>{if(!TFD||e.pointerId!==TFD.id)return;TFD.cx=e.clientX;TFD.cy=e.clientY;
  if(!TFD.moved){if(Math.hypot(e.clientX-TFD.x,e.clientY-TFD.y)<8)return;TFD.moved=true;
    const g=TFD.c.cloneNode(true);g.className+=" tf-ghost";g.removeAttribute("data-tfcard");g.setAttribute("aria-hidden","true");const cs=getComputedStyle(TFD.c);Object.assign(g.style,{width:TFD.w+"px",background:cs.backgroundColor,color:cs.color,border:`${cs.borderTopWidth} solid ${cs.borderTopColor}`,font:cs.font,padding:cs.padding,borderRadius:cs.borderRadius});document.body.appendChild(g);TFD.g=g;
    TFD.c.classList.add("lift");TFD.raf=requestAnimationFrame(tfScroll);}
  e.preventDefault();TFD.g.style.transform=`translate(${e.clientX-TFD.ox}px,${e.clientY-TFD.oy}px) rotate(-2deg)`;tfHot(e.clientX,e.clientY);},{passive:false});
const tfEnd=e=>{if(!TFD||e.pointerId!==TFD.id)return;const d=TFD;cancelAnimationFrame(d.raf);setTimeout(()=>{if(TFD===d)TFD=null;},0);if(!d.moved)return;
  d.g.remove();d.c.classList.remove("lift");const sl=e.type==="pointerup"?tfHot(e.clientX,e.clientY):null;document.querySelectorAll(".tf-s.tf-hot").forEach(s=>s.classList.remove("tf-hot"));
  if(sl)tfPlace(sl.dataset.tfslot,d.c.dataset.tfcard);};
document.addEventListener("pointerup",tfEnd);document.addEventListener("pointercancel",tfEnd);
