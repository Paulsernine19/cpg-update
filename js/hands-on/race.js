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
   One patient, scored item by item from short clips of the patient's response (CPG 3.1 p.63 RACE table).
   mode:"guided": each score button shows its RACE description, feedback after every item.
   mode:"solo": numbers only, no feedback until the end; the end screen compares every item and, with route:{lkw}, asks the destination.
   Clips: vid/stroke/<patient>_<item>.mp4 (items face, arm, leg, gaze, cort). A missing file shows a placeholder frame.
   score:{face,arm,leg,gaze,cort} = the instructor's label for each clip. side "right" → aphasia, "left" → agnosia. */
const RC_ITEMS=[{k:"face",t:"Facial palsy",a:["Absent","Mild","Moderate / severe"]},{k:"arm",t:"Arm motor impairment",a:["Normal / mild","Moderate","Severe"]},
 {k:"leg",t:"Leg motor impairment",a:["Normal / mild","Moderate","Severe"]},{k:"gaze",t:"Head and gaze deviation",a:["Absent","Present"]},
 {k:"test",t:"Which cortical test?",test:1},{k:"cort",t:""}];
const RC_CORT={right:{t:"Aphasia",ask:"Tasks: “Close your eyes” and “Make a fist”.",a:["Performs both tasks","Performs 1 task","Performs neither task"]},
 left:{t:"Agnosia",ask:"Tasks: showing the weak arm, “Whose arm is this?”, then “Can you lift both arms and clap?”",a:["Recognises the arm and the impairment","Doesn't recognise the arm or the impairment","Doesn't recognise both"]}};
const rcWant=(s,k)=>k==="test"?(s.side==="right"?0:1):s.score[k];
const rcItem=(s,i)=>{const it=RC_ITEMS[i];return it.k==="cort"?{...it,t:RC_CORT[s.side].t,a:RC_CORT[s.side].a,ask:RC_CORT[s.side].ask}:it;};
const rcTotal=o=>["face","arm","leg","gaze","cort"].reduce((a,k)=>a+(o[k]||0),0);
const rcDest=s=>rcTotal(s.score)>=5?0:1;
function rcClip(s,k){const f=`vid/stroke/${s.patient}_${k}.mp4`;
  return `<div class="rc-clip"><video class="rc-vid" src="${f}" controls playsinline preload="metadata" aria-label="Patient ${s.patient}: ${k} response"></video>
   <div class="rc-ph" aria-hidden="true"><span class="rc-play">${I.play}</span><b>Clip placeholder</b><span>Patient ${s.patient} · ${k} response</span><code>${f}</code>${s.placeholder?`<small>Labelled score: ${rcWant(s,k)} (placeholder)</small>`:""}</div></div>`;}
function rcResult(s){const R=P.rc,show=(it,v)=>v===undefined?"–":it.test?["Aphasia","Agnosia"][v]:v;
  const rows=RC_ITEMS.map((it,i)=>{const t=rcItem(s,i),y=R.pick[it.k],w=rcWant(s,it.k);
    return `<tr class="${y===w?"ok":"no"}"><td>${it.test?"Cortical test":t.t}</td><td>${show(it,y)}</td><td><b>${show(it,w)}</b></td><td>${it.test?"":`<button class="rc-rp" data-rcview="${i}" aria-label="Replay: ${t.t}">${I.play}</button>`}</td></tr>`;}).join("");
  const yt=rcTotal(R.pick),wt=rcTotal(s.score),allOk=RC_ITEMS.every(it=>R.pick[it.k]===rcWant(s,it.k));
  const vi=R.view,view=vi!=null?`<div class="rc-view">${rcClip(s,RC_ITEMS[vi].k)}<p><b>${rcItem(s,vi).t}: ${rcWant(s,RC_ITEMS[vi].k)}</b> · ${rcItem(s,vi).a[rcWant(s,RC_ITEMS[vi].k)]}</p></div>`:"";
  const d=rcDest(s),rt=s.route?`<div class="rc-route"><p><b>Last known well ${s.route.lkw}.</b> RACE ${wt}. Where does this patient go?</p><div class="rc-sc two">${["P1 to HGH ED","P2 to nearest ED"].map((b,i)=>`<button class="rc-b${R.route===i?(i===d?" ok":" no"):""}" data-rcroute="${i}" ${R.route===d?"disabled":""}>${b}</button>`).join("")}</div>
    ${R.route!=null?`<p class="rc-fb ${R.route===d?"ok":"no"}" role="status">${R.route===d?`<b>Correct.</b> More than 8 and less than 24 hours: RACE decides. RACE ${wt} ${d?"&lt;5: P2 to the nearest appropriate ED.":"≥5: P1 to HGH ED with prenotification via CC:E."}`:"<b>Not quite.</b> In this window RACE decides: ≥5 P1 to HGH ED, &lt;5 P2 to the nearest appropriate ED."}</p>`:""}</div>`:"";
  return `<div class="rc-res"><p class="rc-tot ${allOk?"ok":"no"}" role="status">${allOk?"Every item scored correctly.":"Some items differ from the labelled score."} Your RACE: <b>${yt}</b> / 9 · Labelled: <b>${wt}</b> / 9${wt>=5?" · ≥5 suggests a large vessel occlusion":""}</p>
   <table class="rc-tab"><thead><tr><th>Item</th><th>You</th><th>Labelled</th><th><span class="vh">Replay</span></th></tr></thead><tbody>${rows}</tbody></table>${view}</div>${rt}`;}
function rcBody(s){if(!P.rc)P.rc={i:0,pick:{},miss:{},fb:null,route:null,view:null};const R=P.rc,g=s.mode==="guided",n=RC_ITEMS.length;
  const head=`${badges(s)}<span class="label">${s.label}</span><h2>${s.title}</h2><div class="case"><span class="label">Case</span><p>${s.case}</p></div>`;
  if(R.i>=n) return `${head}${rcResult(s)}${pendingBox(s.pending)}${srcLine(s)}`;
  const it=rcItem(s,R.i),y=R.pick[it.k],w=rcWant(s,it.k),fb=R.fb;
  const dots=`<div class="rc-dots" aria-hidden="true">${RC_ITEMS.map((x,j)=>`<i class="${j<R.i?(g?(R.miss[x.k]?"miss":"ok"):"done"):j===R.i?"cur":""}"></i>`).join("")}</div>`;
  const opts=it.test?(g?["<b>Aphasia</b><span>if right hemiparesis</span>","<b>Agnosia</b><span>if left hemiparesis</span>"]:["<b>Aphasia</b>","<b>Agnosia</b>"]):it.a.map((d,v)=>g?`<b>${v}</b><span>${d}</span>`:`<b>${v}</b>`);
  const btns=`<div class="rc-sc${it.test?" two":""}${g?" g":""}" role="group" aria-label="${it.t}">${opts.map((o,v)=>{const cls=fb?(v===w?" ok":v===y?" no":""):(!g&&v===y?" sel":"");return `<button class="rc-b${cls}" data-rcv="${v}" ${fb?"disabled":""} aria-pressed="${v===y}">${o}</button>`;}).join("")}</div>`;
  const fbH=fb?`<p class="rc-fb ${fb.ok?"ok":"no"}" role="status"><b>${fb.ok?"Correct.":"Not quite."}</b> ${it.test?(s.side==="right"?"Right hemiparesis → aphasia.":"Left hemiparesis → agnosia."):`This response is <b>${it.a[w].toLowerCase()}</b>: score ${w}.`}</p>`:"";
  const nav=g?(fb?`<button class="btn" data-rcnext="1">${R.i===n-1?"See the total":"Next item"}</button>`:""):`${R.i?`<button class="btn ghost" data-rcback="1">Back</button>`:""}<button class="btn" data-rcnext="1" ${y===undefined?"disabled":""}>${R.i===n-1?"Finish":"Next item"}</button>`;
  return `${head}${dots}<div class="rc-item"><span class="label">Item ${R.i+1} of ${n}</span><h3>${it.t}</h3>${it.test?`<p class="rc-ask">Patient ${s.patient}: ${s.side}-sided weakness.</p>`:rcClip(s,it.k)}${it.ask?`<p class="rc-ask">${it.ask}</p>`:""}${btns}${fbH}<div class="rc-nav">${nav}</div></div>${g?"":`<p class="note">No feedback until the end. You can go back and change a score.</p>`}${pendingBox(s.pending)}${srcLine(s)}`;}
const rcDone=s=>!!P.rc&&P.rc.i>=RC_ITEMS.length&&(!s.route||P.rc.route===rcDest(s));
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-rcv],[data-rcnext],[data-rcback],[data-rcview],[data-rcroute]");if(!t||!P||!P.rc)return;
  const s=P.steps[P.i],R=P.rc,g=s.mode==="guided",snd=k=>{if(typeof txSound==="function")txSound(k);};
  if(t.dataset.rcv!==undefined){const it=RC_ITEMS[R.i],v=+t.dataset.rcv;R.pick[it.k]=v;
    if(g){const ok=v===rcWant(s,it.k);if(!ok)R.miss[it.k]=true;R.fb={ok};snd(ok?"ok":"err");}else snd("click");
    drawPlayer("[data-rcnext]");return;}
  if(t.dataset.rcnext){R.i++;R.fb=null;R.view=null;drawPlayer(R.i>=RC_ITEMS.length?(s.route?"[data-rcroute]":".p-foot .btn"):"[data-rcv]");
    const pb=document.querySelector("#player .p-body"),a=pb&&pb.querySelector(".rc-dots,.rc-res");if(a&&PHONE())pb.scrollTop=Math.max(0,a.offsetTop-70);return;}
  if(t.dataset.rcback){R.i=Math.max(0,R.i-1);drawPlayer("[data-rcv]");return;}
  if(t.dataset.rcview!==undefined){R.view=+t.dataset.rcview;drawPlayer();return;}
  if(t.dataset.rcroute!==undefined){R.route=+t.dataset.rcroute;snd(R.route===rcDest(s)?"ok":"err");drawPlayer(".p-foot .btn");}});
// a clip that isn't in vid/stroke/ yet shows the placeholder frame instead
document.addEventListener("error",e=>{const v=e.target;if(v&&v.classList&&v.classList.contains("rc-vid"))v.closest(".rc-clip").classList.add("ph");},true);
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
    if(tfDone(s)){const first=!T.miss;P.asked++;if(first)P.right++;if(P.mode!=="diag"&&P.l){S.conf[P.l.id+"#"+P.i]={c:null,ok:first,lesson:P.l.id,label:P.l.title+" · "+(s.label||"question")};save();}T.msg=null;}}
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
