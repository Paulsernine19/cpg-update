/* ============================ RESUSCITATION HANDS-ON (native) ============================
   Newborn resuscitation "First 5 minutes" (CPG 2.5, 12.13), Code clock (CPG 2.1–2.4, 2.6),
   On the stretcher (CPG 10.3). Equipment photos supplied by HMCAS. Uses the shared scene engine. */
const RXM=n=>"rx/"+n+".webp";
const rxRunOn=()=>P.txMode!=="guided";
function rxBeep(f=880,d=.07){ if(!txSoundOn())return; try{txAC=txAC||new (window.AudioContext||window.webkitAudioContext)();if(txAC.state==="suspended")txAC.resume();txTone(f,d,"sine",.09);}catch(e){} }
const rxG=(guided,solo)=>()=>P.txMode==="guided"?guided:(solo?[["neutral",solo]]:null);

/* ---------- cases ---------- */
function rxNbCase(run){
  if(!run) return {gest:38,weight:3.2,hr:50,hr0:50,br:"absent",rbs:2.1,spo5:78,temp:36.2,noRise:true,snap:true};
  const g=txPick([[28,1.1],[30,1.4],[31,1.6],[34,2.2],[37,2.9],[39,3.4]]);
  const hr=txPick([40,50,80]);
  return {gest:g[0],weight:g[1],hr,hr0:hr<60?hr:60,br:txPick(["absent","gasping"]),rbs:txPick([1.9,2.2,3.4]),spo5:txPick([76,78,84]),temp:txPick([36.1,36.3,36.8]),noRise:Math.random()<.5,snap:Math.random()<.5};
}
let rxLastKind=null;
function rxCodeCase(kind){
  // rh: rhythm at each check (VF, PEA, Asys, ROSC); ev: {cycle: event key in CC_EV}, asked at the end of that CPR cycle
  const evs=(rh,o={})=>({...o,[rh.indexOf("ROSC")]:"etco2"}),AD="Adult · medical arrest",TR="Adult · trauma arrest";
  if(kind==="adult") return {pop:"adult",label:AD,device:"LP15",rh:["VF","VF","VF","VF","VF","ROSC"],w:80,ev:{2:"consc",5:"etco2"}};
  if(kind==="trauma") return {pop:"trauma",label:TR,device:"LP15",rh:["PEA","PEA","PEA","ROSC"],w:80,ev:{2:"move"}};
  if(kind==="paed") return {pop:"paed",label:"Child · 3 years · 15 kg",device:"LP15",rh:["VF","VF","VF","VF","ROSC"],w:15,age:3};
  if(kind==="paedcall") return {pop:"paed",label:"Child · 5 years · 17.5 kg",device:"LP15",rh:["PEA","Asys","PEA","ROSC"],w:17.5,age:5}; // Call 2: non-shockable (user, 2027-01-01): adrenaline in cycle 1 and again in cycle 3
  // Solo Run: only cases that the guided lessons don't cover (adult VF is Call 1; the trauma case traumavf is not picked since trauma arrest left the module); never the same kind twice in a row
  // adult non-shockable start (user, 2026-12-30: nobody finishes without it) until the lesson is done, then also the child
  const k=rxLastKind=!rxLastKind&&!S.done["cc-7"]?"adultns":txPick(["adultns","mixed",...(S.done["cc-7"]?["paedns"]:[])].filter(x=>x!==rxLastKind)),dev=txPick(["LP15","Zoll"]);
  if(k==="adultns"){const rh=txPick([["Asys","PEA","Asys","ROSC"],["PEA","Asys","PEA","ROSC"]]);return {pop:"adult",label:AD,device:dev,rh,w:80,ev:evs(rh,{1:"sga"})};}
  if(k==="mixed"){const rh=["Asys","VF","VF","VF","VF","ROSC"];return {pop:"adult",label:AD,device:dev,rh,w:80,ev:evs(rh,{1:"sga"})};}
  if(k==="paedns"){const p=txPick([[1,10],[3,15],[5,20]]);return {pop:"paed",label:`Child · ${p[0]} year${p[0]>1?"s":""} · ${p[1]} kg`,device:dev,rh:txPick([["Asys","Asys","PEA","ROSC"],["PEA","Asys","Asys","ROSC"]]),w:p[1],age:p[0]};}
  return {pop:"trauma",label:TR,device:dev,rh:["PEA","VF","VF","VF","ROSC"],w:80,ev:{2:"move"}};
}
function rxCase(s){
  const run=!!P.l.rxRun;
  if(!P.rxc||P.rxc.lid!==P.l.id+(s.variant||"")){
    const kind=P.l.scene;
    let c;
    if(kind==="nbr") c=rxNbCase(run);
    else if(kind==="code") c=rxCodeCase(run?"run":(s.variant||P.l.variant||"adult"));
    else c={conscious:run?Math.random()<.5:(s.variant!=="unc")};
    c.lid=P.l.id+(s.variant||""); P.rxc=c; P.nbPath=[]; P.nbT=null; P.nbEv=[]; P.nbSeen={}; P.nbDelay=0; P.nbProbe=false;
  }
  return P.rxc;
}

/* ---------- shared visuals ---------- */
function rxTrace(type,rate=75){
  const W=300,B=48;
  const seg=o=>{let d="",x=0;const X=v=>(v+o).toFixed(1);
    if(type==="VF"){const amps=[18,26,14,22,30,12,20,27,16,24,19,25];let i=0;while(x<W-1){const w=Math.min(12+((i*5)%7),(W-x)/2),a=amps[i%amps.length];d+=` Q${X(x+w/2)} ${B-a} ${X(x+w)} ${B} Q${X(x+w*1.5)} ${B+a*.8} ${X(x+w*2)} ${B}`;x+=w*2;i++;}}
    else if(type==="cpr"){const sp=Math.round(100*60/110);while(x+sp<=W+.1){d+=` Q${X(x+sp*.25)} ${B-26} ${X(x+sp*.5)} ${B} Q${X(x+sp*.75)} ${B+10} ${X(x+sp)} ${B}`;x+=sp;}d+=` L${X(W)} ${B}`;}
    else if(type==="sin"){const sp=Math.max(30,W/Math.max(1,Math.round(W/(100*60/rate))));while(x+sp<=W+.1){const p=x+sp*.15;d+=` L${X(p)} ${B} Q${X(p+5)} ${B-6} ${X(p+10)} ${B} L${X(p+16)} ${B} L${X(p+19)} ${B+5} L${X(p+23)} ${B-34} L${X(p+27)} ${B+9} L${X(p+30)} ${B} L${X(p+42)} ${B} Q${X(p+52)} ${B-11} ${X(p+62)} ${B}`;x+=sp;}d+=` L${X(W)} ${B}`;}
    else if(type==="pleth"){const sp=Math.max(30,W/Math.max(1,Math.round(W/(100*60/rate))));while(x+sp<=W+.1){d+=` L${X(x+sp*.2)} ${B+14} Q${X(x+sp*.32)} ${B-26} ${X(x+sp*.48)} ${B-8} Q${X(x+sp*.6)} ${B-2} ${X(x+sp*.7)} ${B+4} L${X(x+sp)} ${B+14}`;x+=sp;}d+=` L${X(W)} ${B+14}`;}
    else if(type==="asys"){while(x<W-1){const w=Math.min(50,W-x);d+=` Q${X(x+w/2)} ${B-2} ${X(x+w)} ${B}`;x+=w;}}
    else d+=` L${X(W)} ${B}`;
    return d;};
  const y0=type==="pleth"?B+14:B;
  return `<svg viewBox="0 0 ${W} 80" preserveAspectRatio="none" aria-hidden="true"><g class="trk"><path d="M0 ${y0}${seg(0)}${seg(W)}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></g></svg>`;
}
function rxMonitor(o){
  if(P&&P.call) return lpMon(o); // Call 1: laid out like the screen of the LIFEPAK 15
  const v=(k,l,val,u="",cls="")=>`<div class="mv ${cls}"><span>${l}</span><b id="mv-${k}">${val}</b>${u?`<small>${u}</small>`:""}</div>`;
  return `<div class="mon" role="img" aria-label="Monitor: ${o.aria||""}"><div class="mon-l">${o.strip?`<div class="ry-scr${o.live?" live":""}" tabindex="0" role="group" aria-label="ECG strip, scrolls sideways on a small screen"><img src="rx/ecg/strip-${o.strip}.webp" alt="ECG strip" draggable="false"></div>`:`<div class="mon-row ecg"><span class="ml">${o.lead||"Pads"}</span>${rxTrace(o.rhythm,o.rate)}</div>`}${o.spo!=null?`<div class="mon-row pl"><span class="ml">Pleth</span>${rxTrace(o.spo==="--"?"flat":"pleth",o.rate||120)}</div>`:""}${o.status?`<div class="mon-st">${o.status}</div>`:""}</div>
   <div class="mon-r">${o.hr===null?"":v("hr","HR",o.hr??"---","","hr")}${o.spo!=null?v("spo","SpO₂",o.spo,"%","sp"):""}${o.co2!=null?v("co2","EtCO₂",o.co2,"mmHg","co"):""}${o.bp?v("bp","NIBP",o.bp,"","bp"):""}${o.energy?v("en","Energy",o.energy,"J","en"):""}${o.clock?v("clk","Time",o.clock,"","ck"):""}</div></div>`;
}
const RX_TORSO={
 front:`<path d="M100 8c13 0 22 10 22 24s-9 26-22 26-22-12-22-26 9-24 22-24z" class="sk"/><path d="M89 56h22v12H89z" class="sk"/><path d="M58 70q42-12 84 0l30 20q10 40-6 62l2 84q-68 22-136 0l2-84Q18 130 28 90z" class="sk"/><path d="M28 92q-14 52-6 112M172 92q14 52 6 112" class="ln"/><circle cx="78" cy="112" r="2.4" class="ln"/><circle cx="122" cy="112" r="2.4" class="ln"/><path d="M100 72v80M70 76q12 8 26 0M104 76q14 8 26 0" class="ln"/>`,
 back:`<path d="M100 8c13 0 22 10 22 24s-9 26-22 26-22-12-22-26 9-24 22-24z" class="sk"/><path d="M89 56h22v12H89z" class="sk"/><path d="M58 70q42-12 84 0l30 20q10 40-6 62l2 84q-68 22-136 0l2-84Q18 130 28 90z" class="sk"/><path d="M28 92q-14 52-6 112M172 92q14 52 6 112" class="ln"/><path d="M100 70v150" class="ln" stroke-dasharray="3 5"/><path d="M62 88q14 26 30 22M138 88q-14 26-30 22" class="ln"/>`
};
// photo (optional): a picture in place of the drawn torso, as a path (4:5) or {src,w,h}; zones stay in % of it; zones are % of the 4:5 picture
function rxBody(view,zones,placed,st,act,label,photo){const ph=typeof photo==="string"?{src:photo,w:200,h:250}:photo,W=ph?ph.w:200,H=ph?ph.h:250;
  return `<div class="rxbody${ph?" photo":""}" style="aspect-ratio:${W}/${H}${W>H?";max-width:420px":""}"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${ph?`<image href="${ph.src}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`:RX_TORSO[view]}${placed.map(p=>p.pad?`<g transform="translate(${p.x} ${p.y}) rotate(${p.r||0})">${padArt(p)}</g>`:`<rect x="${p.z[0]*W/100+2}" y="${p.z[1]*H/100+2}" width="${p.z[2]*W/100-4}" height="${p.z[3]*H/100-4}" rx="7" class="${p.cls}"${p.r?` transform="rotate(${p.r} ${(p.z[0]+p.z[2]/2)*W/100} ${(p.z[1]+p.z[3]/2)*H/100})"`:""}/>`).join("")}</svg>
   <span class="rxview">${label||(view==="front"?"Front":"Back")}</span>
   ${zones.map(z=>`<button class="hot ${st.hint&&z.ok?"hint":""} ${st.wrongId===z.id?"wrong":""}" data-tx="${act}" data-z="${z.id}" aria-label="${z.label}" style="left:${z.z[0]}%;top:${z.z[1]}%;width:${z.z[2]}%;height:${z.z[3]}%${z.r?`;transform:rotate(${z.r}deg)`:""}"><span${z.r?` style="transform:translateX(-50%) rotate(${-z.r}deg)"`:""}>${z.label}</span></button>`).join("")}</div>`;
}
/* ---------- defibrillation pads: drag from the tray onto the patient ----------
   Pad size p.w × p.h is in viewBox units of its picture (240 × 160 photo, 200 × 250 drawing), worked out from the scale of each photo:
   adult pad about 11 × 12.6 cm, child pad about 8 × 9.2 cm (shape from the photos, size to be checked against the crew's own pads); the chest photo is taken at an angle, so its height is shortened.
   No target boxes are shown: the drop is compared with the landmarks in p.zones (centre of z); p.tol = accepted distance from the correct one. */
// photos of the crew's own QUIK-COMBO pads, cable included. The heart pad goes on the left side, or in front in anterior-posterior placement (user, 2026-12-26).
const PAD_PIC={sternum:{src:"pad-real-sternum",W:460,H:626,b:[1,3,455,521]},heart:{src:"pad-real-heart",W:460,H:612,b:[2,1,455,519]}}; // b = the pad without its cable in the picture: x, y, width, height
function padArt(p){const I=PAD_PIC[p.face],[x,y,w,h]=I.b,kx=p.w/w,ky=p.h/h;
  return `<image href="${RXM(I.src)}" x="${-p.w/2-x*kx}" y="${-p.h/2-y*ky}" width="${I.W*kx}" height="${I.H*ky}" preserveAspectRatio="none" style="filter:drop-shadow(.6px 1.2px 1.2px rgba(0,0,0,.45))"/>`;
}
const padView=p=>p.photo?[p.photo.w,p.photo.h]:[200,250];
const padAt=(p,z)=>{const [W,H]=padView(p);return {x:(z.z[0]+z.z[2]/2)*W/100,y:(z.z[1]+z.z[3]/2)*H/100};};
const padPos=(p,st)=>{const a=(st.at||{})[p.id];return a&&a.W===padView(p)[0]?a:padAt(p,p.zones.find(z=>z.ok));}; // where the learner put the pad (st.at), otherwise the landmark
const padOn=(p,x,y)=>({pad:1,x,y,r:p.r,w:p.w,h:p.h,face:p.face});
const PAD_OFF={near:{id:"near",label:"Close, but not on the landmark"},off:{id:"off",label:"Not on the landmark"},face:{id:"face",label:"Wrong pad for this position"}};
// which pad goes where (user, 2026-12-26): shown when the learner takes the wrong one
const PAD_WHY={al:"The pad with the heart goes on the left side, just under the armpit. The other pad goes below the right clavicle.",ap:"In anterior-posterior placement, the pad with the heart goes on the chest. The other pad goes on the back."};
const padWhy=(p,z)=>z.id==="face"?PAD_WHY[p.set]:z.why||p.tip;
// beside a landmark: how far and in which direction, for the feedback card (pads placed one at a time; user, 2026-12-30)
const padFar=(p,z,st)=>{const w=st.padW;if(!w||!p.dir||p.pair||z.id==="face")return "";const c=padAt(p,p.zones.find(q=>q.ok)),u=(P.call&&clKid()?8:11)/p.w,dx=(w.x-c.x)*u,dy=(w.y-c.y)*u,h=Math.abs(dx)>=Math.abs(dy);return `About ${Math.max(1,Math.round(Math.abs(h?dx:dy)))} cm ${p.dir[h?(dx<0?0:1):(dy<0?2:3)]}. `;};
const padZ=(p,id)=>p&&(p.zones.find(z=>z.id===id)||PAD_OFF[id]);
function padFind(p,x,y){ // landmark under the centre of the pad
  const tl=p.tol;
  const L=p.zones.map(z=>{const c=padAt(p,z);return {z,d:Math.hypot(c.x-x,c.y-y)};}).sort((a,b)=>a.d-b.d),n=L[0];
  if(p.low&&n.z.ok&&n.d>tl){const c=padAt(p,n.z);if(c.x-x>tl*.8&&Math.abs(c.y-y)<tl*1.2)return "low";} // on the mid-axillary line but towards the feet (left in the side view)
  return n.z.ok?(n.d<=tl?n.z.id:n.d<=tl*1.6?"near":"off"):n.d<=tl*1.8?n.z.id:"off";
}
function padStage(p,st,act,on,one,L){ // L = both positions when they are placed together (p.pair); p = position now, on = id of the zone once placed, one = only one pad left. Both pads lie in the tray and the learner chooses
  const [W,H]=padView(p),ok=p.zones.find(z=>z.ok),c=padAt(p,ok),w=st.padW&&st.fb&&!st.fb.ok?st.padW:null,m=Math.max(p.w,p.h)*1.36,LP=L&&p.pair?L.filter(q=>st.placed[q.id]).map(q=>{const a=padPos(q,st);return padOn(q,a.x,a.y);}):null,dm=!st.dm&&!on&&!st.fb,F=one?[p.face]:(st.padO=st.padO||txShuffle(["sternum","heart"])),lat=st.padLow&&p.pair&&L?L.find(q=>q.low&&!st.placed[q.id]):null;
  if(dm)st.dm=1;
  return `<div class="pd${p.pair?" pair":""}" data-act="${act}" style="--pw:${p.pair?580:W>H?420:300}px"><div class="pd-ph">${rxBody(p.view||"front",[],[...(LP||(on?[padOn(p,padPos(p,st).x,padPos(p,st).y)]:[])),...(w?[padOn({...p,r:w.r??p.r,face:w.face},w.x,w.y)]:[])],st,act,p.lab||(p.photo?p.view:null),p.photo)}${p.view2?`<span class="rxview r">${p.view2}</span>`:""}${lat?padFix(lat,st.padLow,!!(st.fb&&!st.fb.ok&&(padZ(lat,st.wrongId)||{}).low)):w&&!p.pair&&w.face===p.face?padTo(p,w):""}${st.hint&&!on?`<i class="pd-tgt" style="left:${c.x/W*100}%;top:${c.y/H*100}%;width:${p.w/W*100}%;height:${p.h/H*100}%;transform:translate(-50%,-50%) rotate(${p.r||0}deg)"></i>`:""}</div>
   ${on||w?"":`<div class="pd-tray"><div class="pd-pads">${F.map((k,i)=>`<button class="pd-pad${dm&&!i?" demo":""}${st.pick===k?" on":""}${st.hint&&k===p.face?" hint":""}" data-face="${k}" aria-pressed="${st.pick===k}" aria-label="Pad ${k==="heart"?"with":"without"} the heart. Use the arrow keys to move it, then Enter to place it." style="--m:${m/W}"><svg viewBox="${-m/2} ${-m/2} ${m} ${m}" aria-hidden="true"><g transform="rotate(${p.pair?0:p.r||0})">${padArt({...p,face:k})}</g></svg></button>`).join("")}</div><p class="note">Drag, or tap ${one?"the":"a"} pad and then the position.</p><span class="sr" id="pdlive" aria-live="polite"></span></div>`}</div>`;
}
// one pad at a time: the outline of the correct position and an arrow to it, only with the feedback card
function padTo(p,a){const [W,H]=padView(p),c=padAt(p,p.zones.find(z=>z.ok)),g=Math.atan2(c.y-a.y,c.x-a.x),k=q=>`${(c.x-9*Math.cos(g+q)).toFixed(1)} ${(c.y-9*Math.sin(g+q)).toFixed(1)}`;
  return `<svg class="pd-fix to" viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect class="hi" x="${-p.w/2}" y="${-p.h/2}" width="${p.w}" height="${p.h}" rx="7" transform="translate(${c.x} ${c.y}) rotate(${p.r||0})"/><path class="ar" d="M${a.x} ${a.y}L${c.x} ${c.y}M${k(.6)}L${c.x} ${c.y}L${k(-.6)}"/></svg>`;}
// lateral pad placed too low (the usual mistake): its outline stays on the picture; with the feedback also an arrow to the correct place, just under the armpit
function padFix(p,a,full){const [W,H]=padView(p),c=padAt(p,p.zones.find(z=>z.ok)),box=(q,k)=>`<rect class="${k}" x="${q.x-p.h/2}" y="${q.y-p.w/2}" width="${p.h}" height="${p.w}" rx="7"/>`,d=c.x-a.x;
  return `<svg class="pd-fix" viewBox="0 0 ${W} ${H}" aria-hidden="true">${box(a,"lo")}${full?`${box(c,"hi")}<path class="ar" d="M${a.x} ${a.y}L${c.x-4} ${c.y}M${c.x-4-Math.min(12,d*.4)} ${c.y-9}L${c.x-4} ${c.y}L${c.x-4-Math.min(12,d*.4)} ${c.y+9}"/>`:""}</svg>`;}
/* ---------- after both pads are on (user, 2026-12-30): the landmarks, the correct outline and how far each pad is from it; nothing of this is shown before the drop ----------
   p.lm = landmarks {d = path | c = [x, y, r], t = label, x, y} in units of the picture; p.dir = words for a pad too far [left, right, up, down] in the picture; distances from the pad size (11 cm wide adult, 8 cm child), so "about".
   why (adult anterior-lateral only): the heart between the pads, a teaching drawing. Position of the heart to be approved by the user. */
function padOff(p,st,kid){const a=padPos(p,st),c=padAt(p,p.zones.find(z=>z.ok)),u=(kid?8:11)/p.w,dx=(a.x-c.x)*u,dy=(a.y-c.y)*u;
  if(Math.hypot(dx,dy)<1) return ["ok","On the landmark"];
  const h=Math.abs(dx)>=Math.abs(dy);return ["near",`About ${Math.max(1,Math.round(Math.abs(h?dx:dy)))} cm ${p.dir[h?(dx<0?0:1):(dy<0?2:3)]}. Accepted, but aim for the outline`];}
function padMarks(ps,why){const [W,H]=padView(ps[0]),fs=ps[0].pair?(W>400?7.6:10.5):PHONE()?15:9,wy=why&&ps[0].why;
  return `<svg class="pd-mk" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="font-size:${fs}px">${wy?wy(fs):ps.map(p=>{const c=padAt(p,p.zones.find(z=>z.ok));return `<g class="id" transform="translate(${c.x} ${c.y}) rotate(${p.r||0})"><rect x="${-p.w/2}" y="${-p.h/2}" width="${p.w}" height="${p.h}" rx="8"/></g>`+p.lm.map(m=>(m.d?`<path class="c" d="${m.d}"/><path class="l" d="${m.d}"/>`:`<circle class="c" cx="${m.c[0]}" cy="${m.c[1]}" r="${m.c[2]}"/><circle class="l" cx="${m.c[0]}" cy="${m.c[1]}" r="${m.c[2]}"/>`)+`<text x="${m.x}" y="${m.y}">${m.t}</text>`).join("");}).join("")}</svg>`;}
function padReview(L,st,kid,why){const pr=L[0].pair,ph=ps=>{const p=ps[0];return `<div class="pd-ph">${rxBody(p.view||"front",[],ps.map(q=>{const a=why?padAt(q,q.zones.find(z=>z.ok)):padPos(q,st);return padOn(q,a.x,a.y);}),st,"",p.lab||p.view,p.photo)}${p.view2?`<span class="rxview r">${p.view2}</span>`:""}${padMarks(ps,why)}</div>`;};
  return `<div class="pd rev${pr?" pair":" pd-ap"}" style="--pw:${pr?580:640}px">${pr?ph(L):`<div class="pd-2">${L.map(p=>ph([p])).join("")}</div>`}<div class="pd-rv">${why?`<b>The heart lies between the pads</b><p>With both pads in the correct position, as shown, the current passes through the heart.</p><p class="note">Teaching drawing, not a measurement of the current.</p>`
   :L.map(p=>{const [k,t]=padOff(p,st,kid);return `<div class="${k}"><b>${I.check}${p.name[0].toUpperCase()+p.name.slice(1)} pad</b><span>${p.zones.find(z=>z.ok).label}</span><em>${t}</em></div>`;}).join("")+`<p class="note"><i class="pd-lg"></i>Correct position</p>`}</div></div>`;}
const padBeat=()=>P.call?`<span class="pd-cpr"><i class="cl-beat" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21S3 14.6 3 8.6A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg></i>Compressions running</span>`:""; // beats with the clock of the call (clTick)
let PD=null; // pad being dragged
const padNow=()=>{if(!P||!P.sx||P.sx.fb||P.sx.padL)return null;const st=P.sx,e=document.querySelector("#player .pd");if(!e)return null;const c=rxCase(P.steps[P.i]);return {st,e,c,act:e.dataset.act,p:e.dataset.act==="ccz"?(ccPads(c)[0].pair?ccPads(c).find(q=>!st.placed[q.id]):ccPads(c)[st.k]):CC_VEC[st.vk]};};
function padDrop(x,y,face){ // centre of the pad, viewBox units, and which pad; hands over to the click rules (ccz, ccvz, clvz)
  const n=padNow();if(!n||!n.p)return;const {st,e}=n,L=n.p.pair?ccPads(n.c):null,p=L?L.find(q=>q.face===face):n.p,[W,H]=padView(p); // pair: the pad taken decides which position is tested
  if(x<0||y<0||x>W||y>H){st.pick=null;drawPlayer(`.pd-pad[data-face="${face}"]`);return;} // dropped beside the picture: back to the tray
  const o=L&&L.find(q=>q!==p),id=o?(o.zones.find(z=>z.ok).id===padFind(o,x,y)?"face":padFind(p,x,y)):face===p.face?padFind(p,x,y):"face",z=padZ(p,id),go=()=>{st.padL=false;st.pick=null;const b=document.createElement("button");b.dataset.tx=e.dataset.act;b.dataset.z=id;b.dataset.p=p.id;txClick(b);};
  if(!z.ok){st.padW={x,y,face,r:padTurn(p,x,y)};if(z.low)st.padLow={x,y};go();return;}
  const c={x,y},b=e.querySelector(`.pd-pad[data-face="${face}"]`),g=e.querySelector(".pd-ph svg");st.padL=true;st.padW=null;(st.at=st.at||{})[p.id]={x,y,W};
  if(b)b.style.visibility="hidden";if(g)g.insertAdjacentHTML("beforeend",`<g class="pd-in" transform="translate(${c.x} ${c.y}) rotate(${p.r||0})">${padArt(p)}</g>`);
  txSound("snap");setTimeout(()=>{if(P&&P.sx===st)go();},700); // the pad is seen in place before the next one
}
// adult picture: over the side view the patient lies flat, so either pad turns the way the lateral pad goes on; over the front view it turns back (user, 2026-12-30). Both pads turn, so it never shows which pad is right
const padTurn=(p,x,y)=>{if(!p.pair)return p.r||0;const [W,H]=padView(p);return x<0||y<0||x>W||y>H||(W>H?x<W/2:y<H/2)?0:90;};
const padSpin=(b,p,x,y)=>{if(p.pair)b.querySelector("svg").style.transform=`rotate(${padTurn(p,x,y)}deg)`;};
const padXY=(n,cx,cy)=>{const r=n.e.querySelector(".rxbody").getBoundingClientRect(),[W,H]=padView(n.p);return [(cx-r.left)/r.width*W,(cy-r.top)/r.height*H];};
document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest(".pd-pad");if(!b||e.button>0||PD)return;const n=padNow();if(!n)return;
  const r0=b.getBoundingClientRect();b.classList.remove("demo");const r=b.getBoundingClientRect(),sx=r0.left-r.left,sy=r0.top-r.top; /* taken during the demo movement: it stays under the finger */if(sx||sy)b.style.transform=`translate(${sx}px,${sy}px)`;PD={b,id:e.pointerId,x:e.clientX-sx,y:e.clientY-sy,sx,sy,cx:r.left+r.width/2,cy:r.top+r.height/2,lift:e.pointerType==="touch"?28:0,mv:false};try{b.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener("pointermove",e=>{if(!PD||e.pointerId!==PD.id)return;const dx=e.clientX-PD.x,dy=e.clientY-PD.y;if(!PD.mv&&Math.hypot(dx-PD.sx,dy-PD.sy)<6)return;PD.mv=true;PD.b.classList.add("drag");PD.b.style.transform=`translate(${dx}px,${dy-PD.lift}px)`;const n=padNow();if(n&&n.p)padSpin(PD.b,n.p,...padXY(n,PD.cx+dx,PD.cy+dy-PD.lift));});
document.addEventListener("pointerup",e=>{if(!PD||e.pointerId!==PD.id)return;const d=PD;PD=null;const n=padNow();if(!n||!d.b.isConnected)return;
  if(!d.mv){d.b.style.transform="";n.st.pick=n.st.pick===d.b.dataset.face?null:d.b.dataset.face;txSound("click");n.e.querySelectorAll(".pd-pad").forEach(x=>{const y=x.dataset.face===n.st.pick;x.classList.toggle("on",y);x.setAttribute("aria-pressed",y);});return;}
  padDrop(...padXY(n,d.cx+e.clientX-d.x,d.cy+e.clientY-d.y-d.lift),d.b.dataset.face);});
document.addEventListener("touchmove",e=>{if(PD&&e.cancelable)e.preventDefault();},{passive:false}); // while a pad is dragged the page never scrolls (a scroll would cancel the drag on phones)
document.addEventListener("pointercancel",e=>{if(PD&&e.pointerId===PD.id){PD.b.style.transform="";PD.b.querySelector("svg").style.transform="";PD.b.classList.remove("drag");PD=null;}});
document.addEventListener("click",e=>{if(!e.target.closest||!e.target.closest(".pd-ph"))return;const n=padNow();if(n&&n.st.pick)padDrop(...padXY(n,e.clientX,e.clientY),n.st.pick);});
document.addEventListener("keydown",e=>{const b=e.target.closest&&e.target.closest(".pd-pad");if(!b)return;b.classList.remove("demo");const D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],go=e.key==="Enter"||e.key===" ";if(!D&&!go)return;
  const n=padNow();e.preventDefault();e.stopPropagation();if(!n)return;const [W,H]=padView(n.p),r=n.e.querySelector(".rxbody").getBoundingClientRect(),q=b.getBoundingClientRect();
  if(!b.kp){if(go)return;b.kp=[W/2,H/2];b.k0=[q.left+q.width/2-r.left,q.top+q.height/2-r.top];}
  if(go){padDrop(...b.kp,b.dataset.face);return;}
  const s=e.shiftKey?2:8;b.kp=[Math.max(0,Math.min(W,b.kp[0]+D[0]*s)),Math.max(0,Math.min(H,b.kp[1]+D[1]*s))];b.classList.add("drag");
  b.style.transform=`translate(${b.kp[0]/W*r.width-b.k0[0]}px,${b.kp[1]/H*r.height-b.k0[1]}px)`;padSpin(b,n.p,...b.kp);const l=document.getElementById("pdlive");if(l){const q=n.p.pair?ccPads(n.c).find(q=>q.face===b.dataset.face):n.p;l.textContent=padZ(q,padFind(q,...b.kp)).label;}});
const rxHead=(t,sub)=>`<h3 class="q3">${t}</h3>${sub?`<p class="note" style="margin-top:-4px">${sub}</p>`:""}`;
const rxOpts=(act,list)=>`<div class="opts">${list.map((t,i)=>`<button class="opt" data-tx="${act}" data-i="${i}"><span class="k">${String.fromCharCode(65+i)}</span>${t}</button>`).join("")}</div>`;
function rxKit(st,items){
  return `<div class="kit">${items.map(it=>`<button class="kitem ${st.sel[it.id]?"on":""} ${st.hint&&it.ok?"hint":""}" data-tx="rxkit" data-id="${it.id}" aria-pressed="${!!st.sel[it.id]}"><img src="${it.src||RXM(it.img)}" alt="" loading="lazy"><span>${it.label}</span><i>${st.sel[it.id]?I.check:""}</i></button>`).join("")}</div>`;
}
function rxKitCheck(st,items,okMsg){
  const miss=items.filter(i=>i.ok&&!st.sel[i.id]),extra=items.filter(i=>!i.ok&&st.sel[i.id]);
  if(!miss.length&&!extra.length) return txOk(okMsg,{next:"END"});
  txErr(miss.length?`Missing: ${miss.map(i=>i.label).join(", ")}`:`Not needed: ${extra.map(i=>i.label).join(", ")}`,(miss.length?`You still need: ${miss.map(i=>i.label.toLowerCase()).join(", ")}. `:"")+(extra.length?extra.map(i=>i.why).join(" "):""),undefined,{always:true});
}
const RX_ITEMS={
 neoBvm:{id:"neoBvm",img:"bvm-neo-peep",label:"Infant BVM with PEEP valve"},
 adultBvm:{id:"adultBvm",img:"bvm-adult",label:"Adult BVM with reservoir"},
 o2:{id:"o2",img:"o2-bag",label:"Oxygen bag"},
 pads:{id:"pads",img:"pad-sternum",label:"Defibrillation pads"},
 ice:{id:"ice",img:"icepack",label:"Instant ice packs"},
 combi:{id:"combi",img:"combi",label:"Combi-carrier"},
 blocks:{id:"blocks",img:"headblocks",label:"Head blocks"}
};

/* ====================== NEWBORN RESUSCITATION ====================== */
const nbO2=c=>c.gest>=32?21:30;
/* ---------- newborn resuscitation flowchart (CPG 2.5 p.53) ----------
   NB_BOX: the boxes as worded on the CPG flowchart (k: q question, h assess/reassess, a action, y YES branch, n NO branch).
   nrgo steps: the learner taps the next box (guided: on the chart; solo: three boxes, chart shown with the route at the end).
   P.nbPath: boxes reached so far (lit as done). nbAt: the box for the current stage/phase (strip above each stage, guided only). */
const NB_BOX={
 start:{k:"q",short:"Term gestation? Good tone? Breathing or crying?",t:"Term gestation? Good tone?<br>Breathing or crying?"},
 cord:{k:"a",short:"Cord, stimulation, dry, wrap, hat",t:"Delay cord clamping<br>Gentle stimulation<br><b>Dry, wrap, hat</b><br><small>Keep warm</small>"},
 assess:{k:"h",short:"Assess breathing and heart rate",t:"Assess breathing<br>and heart rate"},
 airway:{k:"a",short:"Open airway",t:"Inadequate breathing:<br><b>Open airway</b>"},
 infl:{k:"a",short:"Give 5 inflations",t:"If apnoea or gasping:<br><b>Give 5 inflations</b> (21% O₂ room air, PEEP 6 cmH₂O)<br>Attach SpO₂ and ECG"},
 reass:{k:"h",short:"Reassess",t:"Reassess"},
 chest:{k:"a",short:"Chest movement?",t:"If no increase in heart rate:<br><b>Chest movement?</b>"},
 ppv:{k:"y",short:"Continue PPV",t:"Continue PPV<br>Reassess after 30 seconds"},
 fix:{k:"n",short:"Check mask, head position, jaw thrust",t:"Check mask, head position, jaw thrust<br>Try other airway opening techniques<br>Consider higher inflation pressure"},
 rep:{k:"n",short:"Repeat 5 inflations",t:"<b>Repeat 5 inflations</b>"},
 comp:{k:"a",short:"Start chest compressions",t:"If heart rate remains &lt;60/min:<br><b>Start chest compressions</b><br>3 compressions : 1 ventilation · 100% O₂ · consider SGA/ETT"},
 re30:{k:"h",short:"Reassess every 30 s",t:"Reassess every 30 s"},
 adv:{k:"a",short:"Vascular access, drugs and fluids",t:"If heart rate remains &lt;60/min:<br>Vascular access (UVC/IO)<br>Consider drugs and fluids<br>Consider other factors"}};
const NB_ORDER=Object.keys(NB_BOX);
const nbMark=(...ids)=>{P.nbPath=P.nbPath||[];ids.forEach(id=>{if(id&&!P.nbPath.includes(id))P.nbPath.push(id);});};
function nbFlowHTML(o={}){const done=o.done||P.nbPath||[],tap=o.tap,last=done[done.length-1];
  const b=id=>{const x=NB_BOX[id],cls=`nbb k-${x.k}${o.cur===id?" cur":""}${done.includes(id)&&o.cur!==id?" done":""}${o.wrong===id?" wrong":""}${o.hint===id?" hint":""}`,att=id===last?' data-last="1"':"";
    return tap?`<button class="${cls}" data-tx="nbgo" data-b="${id}"${att} aria-label="${x.short}${done.includes(id)?", done":""}"><span>${x.t}</span></button>`:`<div class="${cls}"${att}${o.cur===id?' aria-current="step"':""}><span>${x.t}</span></div>`;};
  const ar=l=>`<i class="nbf-ar">${l?`<em class="${l==="YES"?"y":"n"}">${l}</em>`:""}</i>`,side=t=>`<div class="nbf-side">${t}</div>`;
  return `<div class="nbf" role="group" aria-label="Newborn resuscitation flowchart, CPG 2.5"><div class="nbf-bar" aria-hidden="true"><span>Maintain normal temperature &amp; initiate transport</span></div><div class="nbf-main">
   ${b("start")}${ar("NO")}<div class="nbf-row">${b("cord")}${side("<b>Preterm &lt;32 weeks</b><br>Place undried body into plastic bag, hat. Use external heat source")}</div>${ar()}${b("assess")}${ar()}${b("airway")}${ar()}
   <div class="nbf-row">${b("infl")}${side("<b>Preterm &lt;32 weeks</b><br>Inflation breaths using 30% O₂ and PEEP 6 cmH₂O")}</div>${ar()}${b("reass")}${ar()}${b("chest")}
   <div class="nbf-split"><div>${ar("YES")}${b("ppv")}</div><div>${ar("NO")}${b("fix")}${ar()}${b("rep")}</div></div>${ar()}${b("comp")}${ar()}${b("re30")}${ar()}
   <div class="nbf-row">${b("adv")}${side("Adrenaline 0.01 mg/kg (max 1 mg) every 4 minutes<br>Intravascular volume (fluid 10 ml/kg)<br>Glucose 10% if blood glucose is low: 2 ml/kg")}</div>
   <div class="nbf-tgt"><b>Target SpO₂ (right hand)</b><span>3 min <b>70–75%</b></span><span>5 min <b>80–85%</b></span><span>10 min <b>85–95%</b></span></div>
   <p class="src" style="margin:4px 0 0">Source: CPG 2.5 p.53</p></div></div>`;}
// the box for the current stage/phase: {id} on the chart, or {lab} for care outside the chart
function nbAt(stage,phase,c){
  if(stage==="nrkit") return {lab:"Before the birth: resuscitation equipment opened and ready (CPG 12.13 p.248)"};
  if(stage==="nrcord") return phase==="cord"?{id:"cord"}:phase==="airway"?{id:"airway",also:"assess"}:{id:"assess"};
  if(stage==="nrset") return {id:"infl"};
  if(stage==="nrbreath") return phase==="fix"?{id:"fix",also:"chest"}:{id:"infl"};
  if(stage==="nrhr") return {id:"reass"};
  if(stage==="nrcomp") return phase==="skip"?{id:"ppv"}:{id:"comp"};
  if(stage==="nrmon") return {id:c.hr<60?"re30":"ppv"};
  if(stage==="nrglu") return {lab:"Responsiveness still poor despite adequate ventilation, perfusion and temperature: check the RBS (CPG 2.5 p.52)"};
  if(stage==="nrxtra") return {lab:phase==="fluid"?"Fluids: normal saline 10 ml/kg, may be repeated once (CPG 2.5 p.52)":"Parents: keep them informed (CPG 2.5 p.52)"};
  return null;}
function nbStrip(s,st,c){nbSync(s,st,c);const a=nbAt(s.stage,st.phase,c);if(!a)return "";if(a.id){nbMark(a.also,a.id);if(a.id==="fix")nbMark("rep");}
  if(P.txMode!=="guided"||!P.l.flow) return "";
  return `<button class="nbs" data-tx="chart" aria-label="Open the flowchart"><span class="label">Flowchart</span><b>${a.id?NB_BOX[a.id].short:a.lab}</b><span class="nbs-o">Open</span></button>`;}
const NB_GO={
 cord:{q:"She is floppy and not breathing well at birth, so the answer to the first question is No. Which box comes next?",alt:["infl","comp"],ok:"Dry, wrap and put a hat on her, stimulate gently and keep her warm. She needs resuscitation, so the cord is clamped and cut without delay (CPG 2.5 p.52; CPG 12.13 p.247)."},
 infl:{q:c=>`Breathing and heart rate assessed, airway open. She is still ${c.br==="gasping"?"gasping":"not breathing"}. Which box comes next?`,alt:["comp","fix"],ok:"Apnoea or gasping: five inflation breaths of 2–3 seconds with PEEP 6 cmH₂O, room air at 32 weeks or more and 30% oxygen under 32 weeks. Attach SpO₂ and ECG (CPG 2.5 p.51)."},
 reass:{q:"Five inflation breaths given with chest rise. Which box comes next?",alt:["comp","adv"],ok:"Reassess: heart rate and chest movement. A rising heart rate or a stable HR above 100 means the ventilation is working (CPG 2.5 p.51)."},
 hr:{q:c=>`30 seconds of ventilation with the chest moving. Heart rate ${c.hr}/min. Which box comes next?`,alt:["comp","ppv","fix"],ok:c=>c.hr<60?"HR still below 60 after 30 seconds of ventilation: start chest compressions at 3:1 with 100% oxygen and consider an SGA (CPG 2.5 p.52).":"Chest moving and HR not below 60: continue PPV and reassess after 30 seconds. Compressions start only if HR stays below 60 (CPG 2.5 p.52)."},
 c30:{q:"Compressions are running at 3:1 with 100% oxygen. Which box comes next?",alt:["adv","ppv"],ok:"Reassess heart rate and breathing every 30 seconds (CPG 2.5 p.52)."}};
const nbTo=(to,c)=>to==="hr"?(c.hr<60?"comp":"ppv"):to==="c30"?(c.hr<60?"re30":null):to;
function nbWhy(id,st,c){const x=NB_BOX[id];
  if(st.to==="comp"&&id==="ppv") return "You have already given 30 seconds of PPV. The heart rate is still below 60, so compressions start.";
  if(st.to==="ppv"&&id==="comp") return `Compressions start only if the heart rate stays below 60 after 30 seconds of ventilation. At ${c.hr}/min, continue PPV and reassess.`;
  if((id==="fix"||id==="rep")&&!(P.nbPath||[]).includes(id)) return "These airway corrections are for no chest movement. Her chest is moving with each breath.";
  if(id==="start") return "That question is already answered: No.";
  if(id==="adv") return "Vascular access, drugs and fluids come only if the heart rate stays below 60 despite compressions.";
  return NB_ORDER.indexOf(id)<NB_ORDER.indexOf(st.to)||(P.nbPath||[]).includes(id)?`${x.short}: already done. Follow the arrows from the last box.`:`Not yet: ${x.short.toLowerCase()} comes later on the flowchart.`;}
TXS.nrgo={phases:["go","skip"],init:(st,c,s)=>{st.tag="nrgo";st.rx=1;st.go=s.to;st.to=nbTo(s.to,c);if(!st.to){st.phase="skip";return;}
    const g=NB_GO[s.to];st.opts=[st.to,...g.alt.filter(x=>x!==st.to)].slice(0,3).sort(()=>Math.random()-.5);},
  guide:rxG([["thinking","Follow the flowchart. Tap the box for the next step."]],"Where next on the flowchart?"),
  hint:()=>{const p=P.nbPath||[],l=p[p.length-1];return `Follow the arrows from the last box you completed${l?": "+NB_BOX[l].short.toLowerCase():""}.`;},
  body:(st,c)=>{if(st.phase==="skip")return "";const g=NB_GO[st.go],q=typeof g.q==="function"?g.q(c):g.q;
    if(P.txMode==="guided") return `<div class="nbq">${rxHead(q)}</div>`+nbFlowHTML({tap:true,wrong:st.wrongId,hint:st.hint?st.to:null,done:st.fb&&st.fb.ok?[...(P.nbPath||[])]:P.nbPath});
    return rxHead(q)+`<div class="nbopts">${st.opts.map(id=>`<button class="nbb k-${NB_BOX[id].k}${st.wrongId===id?" wrong":""}${st.hint&&id===st.to?" hint":""}" data-tx="nbgo" data-b="${id}"><span>${NB_BOX[id].t}</span></button>`).join("")}</div>`;},
  after:st=>{if(st.phase==="skip"){if(!st.gone){st.gone=1;setTimeout(()=>{if(P.sx===st)nextStep();},0);}return;}
    if(st.scrolled)return;st.scrolled=1;const el=document.querySelector('.nbf [data-last="1"]');if(el)el.scrollIntoView({block:"center"});}};
/* ---------- newborn clock, live monitor, debrief timeline ----------
   P.nbT = simulated seconds since birth (starts at the first flowchart step); each phase adds time (NB_T: dt, or at = no earlier than);
   every incorrect choice after birth adds 10 s (txErr wrapper below). P.nbEv = timeline events for the debrief (nbDebHTML).
   Live monitor (nbMonHTML) once the SpO₂ probe is on (P.nbProbe); SpO₂ reads "--" until the heart rate recovers (no invented values). */
const NB_SPO=[[1,"60–65%"],[2,"65–70%"],[3,"70–75%"],[4,"75–80%"],[5,"80–85%"],[10,"85–95%"]];
const nbTarget=t=>{const m=Math.floor(t/60);if(m<1)return "Expected SpO₂ at 1 min: 60–65%";if(m>=10)return "Expected SpO₂ at 10 min: 85–95%";if(m>=5)return "Expected SpO₂ at 5 min: 80–85% (85–95% by 10 min)";return `Expected SpO₂ at ${m} min: ${NB_SPO[m-1][1]}`;};
const NB_T={
 "nrcord:breath":{dt:10,ev:"Cord clamped and cut; dried, wrapped, hat on"},
 "nrcord:hr0":{dt:5},
 "nrcord:airway":{dt:5,ev:c=>`Assessed: breathing ${c.br==="gasping"?"inadequate (gasping)":"absent"}, HR ${c.hr0}/min`},
 "nrset:probe":{dt:5,ev:"Airway opened: head neutral, jaw thrust"},
 "nrset:set":{dt:5,ev:"SpO₂ probe on the right hand, ECG attached"},
 "nrbreath:breaths":{dt:5,ev:"Inflation breaths started",ppv:1},
 "nrbreath:fix":{dt:6,ev:"No chest rise: mask, head position and jaw thrust checked"},
 "nrhr:listen":{dt:45,ev:c=>`Heart rate ${c.hr}/min after 30 s of ventilation`},
 "nrcomp:rhythm":{dt:10,ev:"Chest compressions started: 3:1, 100% oxygen"},
 "nrcomp:skip":{dt:5,ev:"PPV continued: heart rate not below 60"},
 "nrmon:m1":{at:180,ev:"3 min: HR 130, SpO₂ 72%, breathing on her own"},
 "nrmon:m2":{at:300,ev:c=>`5 min: SpO₂ ${c.spo5}%, HR 135`,ok:c=>c.spo5>80||undefined,note:c=>c.spo5>80?"Above 80% by 5 minutes":"Below 80% at 5 minutes: airway, ventilation and oxygen checked (CPG 2.5 p.52)"},
 "nrmon:m3":{at:420,ev:c=>`Temperature ${c.temp.toFixed(1)} °C`,ok:c=>c.temp>=36.5||undefined,note:c=>c.temp>=36.5?"Within 36.5–37.5 °C":"Below 36.5 °C: warming measures started"},
 "nrglu:site":{dt:30,ev:"Still poorly responsive: RBS checked"}};
const nbE=(l,o={})=>{(P.nbEv=P.nbEv||[]).push({t:P.nbT,l,...o});};
function nbSync(s,st,c){
  if(s.stage==="nrgo"&&s.to==="cord"&&P.nbT==null){P.nbT=0;P.nbSeen={};nbE(c.br==="gasping"?"Birth: floppy, gasping":"Birth: floppy, not breathing");}
  if(P.nbT==null)return;const k=s.stage+":"+st.phase,x=NB_T[k];P.nbSeen=P.nbSeen||{};if(!x||P.nbSeen[k])return;P.nbSeen[k]=1;
  P.nbT=x.at?Math.max(P.nbT,x.at):P.nbT+x.dt;
  if(x.ev){const l=typeof x.ev==="function"?x.ev(c):x.ev;if(x.ppv)nbE(l,{ok:P.nbT<=60,note:P.nbT<=60?"Within 60 seconds of birth":"Later than 60 seconds: aim to start within 60 s (CPG 2.5 p.51)"});else nbE(l,x.ok?{ok:x.ok(c),note:x.note(c)}:{});}}
function nbVitals(stage,phase,c){
  if(stage==="nrset"&&phase==="set"||stage==="nrbreath") return {hr:c.hr0,spo:"--"};
  if(stage==="nrhr") return {hr:null,spo:"--"};
  if(stage==="nrcomp") return {hr:c.hr,spo:"--"};
  return null;}
function nbMonHTML(s,st,c){if(!P.nbProbe||P.nbT==null)return "";const v=nbVitals(s.stage,st.phase,c);if(!v)return "";
  return `<div class="nbm" role="img" aria-label="Monitor: heart rate ${v.hr??"not shown"}, SpO₂ ${v.spo==="--"?"no reading yet":v.spo}"><span class="nbm-v hr">${v.hr?`<i class="beat" style="--bd:${(60/v.hr).toFixed(2)}s"></i>`:""}HR <b>${v.hr??"—"}</b>${v.hr?"":`<small>count by stethoscope</small>`}</span><span class="nbm-v sp">SpO₂ <b>${v.spo}</b>${v.spo==="--"?`<small>no reading yet</small>`:""}</span><span class="nbm-x">${nbTarget(P.nbT)}</span></div>`;}
function nbDebHTML(){const ev=P.nbEv||[],d=P.nbDelay||0,ppv=ev.find(e=>e.l==="Inflation breaths started");
  if(!ev.length) return `<p class="note">No timeline recorded for this run.</p>`;
  return `<div class="nbdeb"><div class="tiles"><div class="tile"><b style="color:${ppv?(ppv.ok?"var(--good)":"var(--bad)"):"var(--ink)"}">${ppv?txFmt(ppv.t):"—"}</b><span>Inflation breaths started · target within 1:00</span></div><div class="tile"><b style="color:${d?"var(--bad)":"var(--good)"}">+${d*10} s</b><span>Delay from ${d} incorrect choice${d===1?"":"s"}</span></div></div>
   <ol class="nbtl">${ev.map(e=>`<li class="${e.ok===false?"late":e.ok?"ok":""}"><time>${txFmt(e.t)}</time><span>${e.l}${e.note?`<em>${e.note}</em>`:""}</span></li>`).join("")}</ol>
   <p class="note">Time since birth. Each incorrect choice adds 10 seconds.</p><p class="src">Source: CPG 2.5 pp.51–53</p></div>`;}
TXS.nrdeb={phases:["deb"],init:st=>{st.tag="nrdeb";st.rx=1;},guide:()=>null,
  body:()=>rxHead("Your resuscitation timeline","Each step against the time since birth.")+nbDebHTML(),
  foot:()=>`<button class="btn wide" data-tx="intro-go">Continue</button>`};
// incorrect choices cost time once the baby is born
{const txErr0=txErr;txErr=function(...a){if(P&&P.l&&P.l.scene==="nbr"&&P.nbT!=null&&P.sx&&P.sx.tag!=="nrdeb"){P.nbT+=10;P.nbDelay=(P.nbDelay||0)+1;}return txErr0.apply(this,a);};}
TXS.nrintro={phases:["intro"],guide:()=>null,
  body:()=>`<div class="scn rxhero"><img src="${RXM("bvm-neo-peep")}" alt="" loading="lazy"><div class="scn-t"><span class="label">Newborn resuscitation · hands-on</span><h2>The first 5 minutes</h2></div></div>
   <div class="mate big"><img src="${TXM("avatar-welcome-half.webp")}" alt="Your crew mate" width="150"><div class="bubble"><p>A baby has just been born in the back of the ambulance. She's floppy and not breathing.</p><p>Run the resuscitation on the CPG 2.5 flowchart. At each step, choose the next box on the flowchart, then carry it out. The bar above each task shows where you are; tap it to open the flowchart.</p><p>A clock runs from birth, and each incorrect choice costs 10 seconds. Your timeline is shown at the end.</p></div></div>
   <ol class="stages">${["Kit","Cord & first assessment","Airway","Monitoring & inflation breaths","Reassess","Compressions if HR stays below 60","Targets","Glucose, fluids & parents"].map((x,i)=>`<li><b>${i+1}</b>${x}</li>`).join("")}</ol>`,
  foot:()=>`<button class="btn wide" data-tx="intro-go">Start</button>`};

// stethoscope is a drawing until a photo is available
const NB_KIT=[{...RX_ITEMS.neoBvm,ok:1},{...RX_ITEMS.o2,ok:1},{id:"warm",src:"th/3headcovered.webp",label:"Warm dry towels and a baby cap",ok:1},{id:"steth",src:"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23F4F6FB'/%3E%3Cpath d='M38 18v26a22 22 0 0 0 44 0V18' fill='none' stroke='%23334' stroke-width='5' stroke-linecap='round'/%3E%3Cpath d='M60 66v14a18 18 0 0 0 36 0V70' fill='none' stroke='%23334' stroke-width='5'/%3E%3Ccircle cx='96' cy='62' r='11' fill='%23889' stroke='%23334' stroke-width='4'/%3E%3Ccircle cx='38' cy='16' r='4' fill='%23334'/%3E%3Ccircle cx='82' cy='16' r='4' fill='%23334'/%3E%3C/svg%3E",label:"Stethoscope",ok:1},{id:"mon",img:"monitor",label:"Monitor with SpO₂ probe and ECG",ok:1},{...RX_ITEMS.adultBvm,why:"The adult BVM is too large for a newborn and has no PEEP valve set up."},{...RX_ITEMS.ice,why:"Ice packs would cool the baby; newborns must be kept warm."},{...RX_ITEMS.combi,why:"A combi-carrier isn't part of newborn resuscitation."},{...RX_ITEMS.blocks,why:"Head blocks aren't needed: keep the head neutral, with a pad under the shoulders if required."}];
TXS.nrkit={phases:["pick"],init:st=>{st.sel={};st.tag="nrkit";st.rx=1;},
  guide:rxG([["pointing","Before anything else, open and prepare the resuscitation equipment. Select what you need for this baby, then confirm."]],"Prepare your resuscitation equipment."),
  hint:()=>"Five items: a newborn BVM, oxygen, warmth, a way to hear the heart rate, and monitoring.",
  body:st=>rxHead("Prepare the resuscitation kit","Select every item you need, then confirm.")+rxKit(st,NB_KIT),
  foot:()=>`<button class="btn wide" data-tx="rxkitok">Confirm kit</button>`};

// first assessment (CPG 2.5 p.50): breathing seen on a drawn baby (still, or an occasional gasp), heart rate by stethoscope
const NB_BR=["Regular: breathing satisfactory","Slow, gasping or grunting: breathing inadequate","Not breathing: breathing absent"];
const NB_HR0=["Over 100/min: fast and satisfactory","60–100/min: inadequate, intervention may be required","Below 60/min: very slow, intervention required"];
const nbHr0Ok=c=>c.hr0>100?0:c.hr0>=60?1:2;
const nbBabyFallback=c=>`<div class="rxbaby nbbr ${c.br}"><svg viewBox="0 0 240 150" role="img" aria-label="${c.br==="breathing"?"Newborn breathing regularly":c.br==="gasping"?"Floppy newborn on a towel with an occasional gasp":"Floppy newborn on a towel with no chest movement"}"><rect x="14" y="104" width="214" height="22" rx="11" class="towel"/><path d="M178 112q22 2 42 4" class="limb"/><path d="M180 100q24 0 42 -4" class="limb"/><path d="M146 106q4 12 0 18" class="limb"/><ellipse class="sk nbchest" cx="160" cy="98" rx="50" ry="20"/><circle cx="92" cy="94" r="25" class="sk"/><path d="M68 88a25 25 0 0 1 32 -18q-6 10 -6 18z" class="cap"/><path d="M80 100q4 3 8 0" class="ln"/><ellipse class="nbmouth" cx="72" cy="104" rx="2.5" ry="2" fill="#7a4a3a"/></svg><p class="note" style="text-align:center;margin:4px 0 0">Observe the chest</p></div>`;
const nbBabyHTML=c=>c.gest<37?nbBabyFallback(c):nbPatientHTML(c.br,nbBabyFallback(c));
TXS.nrcord={phases:["cord","breath","hr0","airway"],init:st=>{st.tag="nrcord";st.rx=1;},
  guide:rxG([["thinking","The baby is floppy and not breathing well. The cord is still intact. Decide what happens to the cord, assess her breathing and heart rate, then open the airway."]],"Floppy newborn, not breathing well. Cord intact."),
  hint:(c,st)=>st.phase==="cord"?"Delayed clamping is for well babies. What does this baby need right now?":st.phase==="breath"?"Watch the chest: regular breathing, occasional gasps, or no movement at all?":st.phase==="hr0"?"Beats in 6 seconds × 10, then compare with 60 and 100.":"Neutral position is the starting point. Which manoeuvre is preferred?",
  body:(st,c)=>st.phase==="breath"?rxHead("Assess her breathing","Watch the chest. Tone: floppy, arms and legs extended.")+nbBabyHTML(c)+rxOpts("nrq",NB_BR)
   :st.phase==="hr0"?rxHead("Listen with the stethoscope",`You count <b>${Math.round(c.hr0/10)} beats in 6 seconds</b>. How do you classify the heart rate?`)+rxOpts("nrq",NB_HR0)
   :st.phase==="cord"?rxHead("The cord is intact. What do you do?")+rxOpts("nrq",["Wait 60 seconds, then clamp about 5 cm from the umbilicus","Clamp and cut now, then move the baby to a dry, warm area to resuscitate","Leave the cord and start breaths on the mother's abdomen"])
   :rxHead(c.gest<32?"In the polyethylene wrap with a cap, on a warm surface. Open the airway.":"Dried, wrapped and on a warm surface. Open the airway.")+rxOpts("nrq",["Head neutral (pad under the shoulders if needed) and a jaw thrust","Hyperextend the neck","Suction the mouth and nose routinely first","Rub the back vigorously until the baby cries"]),
};

// SpO₂ probe site (top view, baby facing up: the baby's right is on the viewer's left); zones in % of the 200×240 drawing
const NB_PROBE=[{id:"rh",label:"Right hand",z:[7,58,18,15],ok:1},{id:"lh",label:"Left hand",z:[75,58,18,15]},{id:"rf",label:"Right foot",z:[31,83,17,14]},{id:"lf",label:"Left foot",z:[52,83,17,14]}];
const nbProbeHTML=st=>`<div class="rxprobe"><svg viewBox="0 0 200 240" aria-hidden="true"><rect x="16" y="16" width="168" height="216" rx="18" class="towel"/><text x="24" y="34" class="nbpl">Baby's right</text><text x="176" y="34" text-anchor="end" class="nbpl">Baby's left</text><path d="M70 110Q46 130 34 150" class="limb"/><path d="M130 110Q154 130 166 150" class="limb"/><path d="M88 172Q82 196 82 212" class="limb"/><path d="M112 172Q118 196 118 212" class="limb"/><circle cx="32" cy="157" r="9" class="sk"/><circle cx="168" cy="157" r="9" class="sk"/><ellipse cx="82" cy="219" rx="8" ry="10" class="sk"/><ellipse cx="118" cy="219" rx="8" ry="10" class="sk"/><ellipse cx="100" cy="136" rx="36" ry="46" class="sk"/><circle cx="100" cy="68" r="28" class="sk"/><path d="M72 64a28 28 0 0 1 56 0q-28 -10 -56 0z" class="cap"/><path d="M89 72h6M105 72h6" class="ln"/></svg>${NB_PROBE.map(z=>`<button class="hot ${st.hint&&z.ok?"hint":""} ${st.wrongId===z.id?"wrong":""}" data-tx="nrprobe" data-z="${z.id}" aria-label="${z.label}" style="left:${z.z[0]}%;top:${z.z[1]}%;width:${z.z[2]}%;height:${z.z[3]}%"><span>${z.label}</span></button>`).join("")}</div>`;
TXS.nrset={phases:["probe","set"],init:st=>{st.tag="nrset";st.rx=1;st.peep=10;st.fio=100;st.valve=false;},
  guide:rxG([["pointing","Interventions are starting: attach the SpO₂ probe and ECG. Then set up the BVM: attach the PEEP valve and set it, and choose the oxygen for this baby's gestation."]],"Monitoring, then the BVM."),
  hint:(c,st)=>st.phase==="probe"?"The SpO₂ targets on the flowchart are for one particular limb.":`PEEP is 6 cmH₂O for every newborn. Oxygen depends on gestation: this baby is ${c.gest} weeks.`,
  body:(st,c)=>st.phase==="probe"?rxHead("Attach the SpO₂ probe","Tap where the probe goes. The ECG leads go on as well.")+nbProbeHTML(st):rxHead("Set up the BVM",`Gestation: <b>${c.gest} weeks</b>`)+`<div class="split"><div class="rxphoto"><img src="${RXM(st.valve?"bvm-neo-peep":"bvm-neo-nopeep")}" alt="${st.valve?"Infant BVM with the PEEP valve attached":"Infant BVM without a PEEP valve"}">${st.valve?`<span class="tag peep" style="left:3%;right:auto;top:16%">PEEP valve</span>`:""}</div><div class="thtemp">
    ${st.valve?`<div class="stp"><span class="label">PEEP valve</span><div><button class="iconbtn" data-tx="nrpeep" data-d="-1" aria-label="Lower PEEP">−</button><output aria-live="polite">${st.peep} cmH₂O</output><button class="iconbtn" data-tx="nrpeep" data-d="1" aria-label="Raise PEEP">+</button></div></div>`:`<div class="stp"><span class="label">PEEP valve</span><button class="btn ghost" data-tx="nrvalve">Attach the PEEP valve</button></div>`}
    <div class="stp"><span class="label">Oxygen concentration</span><div class="seg">${[[21,"Room air 21%"],[30,"30%"],[100,"100%"]].map(([v,l])=>`<button class="segb" data-tx="nrfio" data-v="${v}" aria-pressed="${st.fio===v}">${l}</button>`).join("")}</div></div></div></div>`,
  foot:st=>st.phase==="set"?`<button class="btn wide" data-tx="nrsetok">Confirm set-up</button>`:""};

TXS.nrbreath={phases:["breaths","fix"],init:st=>{st.tag="nrbreath";st.rx=1;st.good=0;st.last=null;},
  guide:rxG([["pointing","Mask sealed with a jaw thrust. Press and hold to squeeze the bag. Each inflation breath lasts 2 to 3 seconds. Give five."]],"Give the inflation breaths."),
  hint:(c,st)=>st.phase==="fix"?"No chest rise: start with the airway and the mask.":"Hold each squeeze until the gauge reaches the green band (2–3 seconds), then release. Five in total.",
  body:(st,c)=>st.phase==="fix"?rxHead("No chest rise with that breath. What do you do?")+rxOpts("nrq",["Reposition: neutral head, jaw thrust, check the mask seal","Squeeze harder and faster until the chest moves","Stop the breaths and start chest compressions"]):rxHead("Five inflation breaths",`Hold for 2–3 seconds, then release. <b id="nrcount">${st.good}</b> of 5 given.`)+`<div class="split">${nbVentHTML(c)}
   <div class="thtemp"><div class="readout2"><span class="label">Inflation time</span><b id="nrsec">0.0 s</b><span id="nrmsg" role="status">${st.last||"Press and hold Squeeze"}</span></div>
   <div class="gbar"><span class="gz" style="left:50%;width:25%"></span><i id="nrgi" style="left:0%"></i></div><p class="note" style="margin:0">Green band = 2–3 s</p></div></div>`,
  after:st=>nbInflationBind(st,rxCase(P.steps[P.i])),
  foot:st=>st.phase==="breaths"?`<button class="btn wide holdb" id="nrhold" data-tx="noop"><img class="nb-bag-control" src="${RXM("bvm-neo-peep")}" alt="" draggable="false"><span>Squeeze &amp; hold</span></button>`:""};

TXS.nrhr={phases:["listen","decide"],init:(st,c,s)=>{st.tag="nrhr";st.rx=1;st.heard=false;st.nodec=s.nodec;},
  guide:rxG([["thinking","You've ventilated for 30 seconds with good chest rise. Listen with the stethoscope for 6 seconds and count the beats. Multiply by 10."]],"30 seconds of ventilation done. Check the heart rate."),
  hint:(c,st)=>st.phase==="listen"?"Count every beat during the 6-second window, then multiply by 10.":"Below 60 after 30 seconds of ventilation is the compression trigger. 60–100: keep ventilating and reassess.",
  body:(st,c)=>st.phase==="listen"?rxHead("Listen for 6 seconds","Count the beats, then enter the heart rate per minute.")+`<div class="split"><div class="steth"><div class="hb" id="nrhb"><svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.4C.8 7.9 3.3 4 7 4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.7 0 6.2 3.9 4.6 7.6C19.5 16.4 12 21 12 21z"/></svg></div><p class="note" id="nrtime" style="text-align:center">${st.heard?"Listen again if you need to.":"Press Listen to start"}</p><button class="btn ghost wide" data-tx="nrlisten">${I.sound} Listen (6 s)</button></div>
     <div class="thtemp"><label class="label" for="nrhrin">Heart rate (/min)</label><div class="ans"><input id="nrhrin" inputmode="numeric" autocomplete="off" aria-label="Heart rate per minute"><span class="unit">/min</span></div></div></div>`
   :rxHead(`Heart rate ${c.hr}/min after 30 seconds of ventilation. What next?`)+rxOpts("nrq",["Start compressions at 3:1 with the two-thumb technique and increase oxygen to 100%","Continue effective ventilation and reassess heart rate in 30 seconds","Stop ventilating: the heart rate is adequate"]),
  foot:st=>st.phase==="listen"?`<button class="btn wide" data-tx="nrhrok">Check heart rate</button>`:""};

TXS.nrcomp={phases:["tech","rhythm","prep","skip"],init:(st,c)=>{st.tag="nrcomp";st.rx=1;st.seq=[];st.cycles=0;if(c.hr>=60)st.phase="skip";},
  guide:rxG([["pointing","Heart rate still below 60. Choose the compression technique, then deliver three compressions to one breath."]],"Compressions."),
  hint:(c,st)=>st.phase==="tech"?"For infants under 1 year the two-thumb encircling technique is required.":st.phase==="prep"?"Think airway, access, monitoring and how often to reassess.":"Three compressions, then one breath. Repeat.",
  body:(st,c)=>{
   if(st.phase==="skip") return rxHead(`Heart rate ${c.hr}/min: compressions aren't needed yet`)+`<div class="info">Compressions start only if the heart rate stays below 60 after 30 seconds of effective ventilation. Keep ventilating, watch the chest rise and reassess heart rate and breathing every 30 seconds.</div>`;
   if(st.phase==="prep") return rxHead("Compressions are running at 3:1 with 100% oxygen. What else now?")+rxOpts("nrq",["Prepare SGA insertion and IV/IO access; reassess HR and breathing every 30 s","Pause ventilations so the compressions run without interruption","Continue unchanged and reassess the heart rate every 5 minutes"])+`<div class="src">Source: CPG 2.5 p.52</div>`;
   if(st.phase==="tech") return rxHead("Which compression technique?")+rxOpts("nrq",["Two-thumb encircling, hands around the chest","Two fingers on the sternum","Heel of one hand"]);
   const lab=["1","2","3","Breath"];
   return rxHead("3 compressions : 1 breath",`Complete 3 full cycles. <b id="nrcyc">${st.cycles}</b> of 3 done.`)+`<div class="cyc">${lab.map((l,i)=>`<span class="${st.seq.length>i?"on":""}">${l}</span>`).join("")}</div>
     <div class="rxbtns"><button class="btn big" data-tx="nrc" data-v="c">Compress</button><button class="btn big ghost" data-tx="nrc" data-v="b">Breathe</button></div>${st.cnote?`<p class="note" role="status" style="text-align:center">${st.cnote}</p>`:""}`;},
  foot:st=>st.phase==="skip"?`<button class="btn wide" data-tx="nrskip">Continue ventilating</button>`:""};

TXS.nrmon={phases:["m1","m2","m3"],init:st=>{st.tag="nrmon";st.rx=1;},
  guide:rxG([["thinking","Reassess every 30 seconds. Use the monitor and the expected SpO₂ for the baby's age in minutes."]],"Reassess against the targets."),
  hint:(c,st)=>st.phase==="m1"?"HR above 100 and the baby is breathing: what can stop?":st.phase==="m2"?"Expected at 5 minutes: SpO₂ 80–85%. Aim for over 80% by 5 minutes.":"Target 36.5–37.5 °C.",
  body:(st,c)=>{
   if(st.phase==="m1") return nbBabyHTML({...c,br:"breathing"})+rxMonitor({rhythm:"sin",rate:130,hr:130,spo:72,clock:txFmt(P.nbT??180),aria:"HR 130, SpO2 72%",status:"3 min after birth · breathing on her own"})+rxHead("3 minutes. HR 130, SpO₂ 72%, breathing adequately on her own. What now?")+rxOpts("nrq",[c.hr<60?"Stop compressions and ventilations; titrate oxygen down to the SpO₂ target":"Stop ventilations; titrate oxygen down to the SpO₂ target",c.hr<60?"Continue compressions for another 2 minutes":"Continue ventilations for another 2 minutes","Increase to 100% oxygen until SpO₂ reaches 100%"]);
   const ok5=c.spo5>80;
   if(st.phase==="m2") return rxMonitor({rhythm:"sin",rate:135,hr:135,spo:c.spo5,clock:txFmt(P.nbT??300),aria:`SpO2 ${c.spo5}%`,status:"5 min after birth"})+rxHead(`5 minutes. SpO₂ ${c.spo5}%, HR 135. How is she doing?`)+rxOpts("nrq",["On target: SpO₂ above 80% and HR above 100 by 5 minutes. Keep monitoring","Below target: check airway and breathing, and titrate oxygen up to reach over 80%","Start compressions"]);
   return rxMonitor({rhythm:"sin",rate:140,hr:140,spo:88,clock:txFmt(P.nbT??420),aria:"Temperature check",status:`Temperature <b>${c.temp.toFixed(1)} °C</b>`})+rxHead(`Temperature ${c.temp.toFixed(1)} °C. What do you do?`)+rxOpts("nrq",["Nothing: it's within the normal range","Warm her: target 36.5–37.5 °C. Hat, dry wraps"+(c.gest<37?", thermal mattress and plastic bag wrap":"")+", warm ambulance with the AC off and doors closed","Remove the wraps so the monitoring is visible"]);},
};

TXS.nrglu={phases:["site","treat"],init:st=>{st.tag="nrglu";st.rx=1;},
  guide:rxG([["thinking","Ventilation, perfusion and temperature are now adequate, but she's still poorly responsive. Check her blood glucose."]],"Still poorly responsive. Check glucose."),
  hint:(c,st)=>st.phase==="site"?"Use the side of the heel.":`Below 2.6 mmol/L: dextrose 10% 2 ml/kg. She weighs ${c.weight} kg.`,
  body:(st,c)=>{
   if(st.phase==="site") return rxHead("Where do you prick for the RBS?","Tap the site on the foot.")+heelHTML("nrsite",st);
   const low=c.rbs<2.6;
   return `<div class="readout2" style="max-width:340px;margin:0 auto"><span class="label">Glucometer</span><b>${c.rbs.toFixed(1)} mmol/L</b><span>Weight ${c.weight} kg</span></div>`+rxHead(low?"Hypoglycaemic during resuscitation. How much dextrose 10%?":"What do you do with this result?")+(low?`<div class="ans" style="max-width:280px;margin:0 auto"><input id="nrdex" inputmode="decimal" autocomplete="off" aria-label="Dextrose 10% volume in ml"><span class="unit">ml D10</span></div>`:rxOpts("nrq",["No dextrose: the RBS is not low. Continue care and prenotify the obstetric unit","Give dextrose 10% 2 ml/kg anyway","Give glucagon"]));},
  foot:(st,c)=>st.phase==="treat"&&c.rbs<2.6?`<button class="btn wide" data-tx="nrdexok">Give dextrose</button>`:""};

TXS.nrxtra={phases:["fluid","parents"],init:(st,c)=>{st.tag="nrxtra";st.rx=1;if(!c.snap)st.phase="parents";},
  guide:rxG([["thinking","Two more decisions before you move: her circulation, and her parents."]],"Before you move."),
  hint:(c,st)=>st.phase==="fluid"?"Newborn fluid bolus: normal saline by weight.":"Keep the parents informed; one paramedic can support them.",
  body:(st,c)=>st.phase==="fluid"?rxHead(`The cord snapped during delivery. She is pale with poor perfusion, ${c.weight} kg. Which fluid?`)+rxOpts("nrq",[`Normal saline 10 ml/kg: ${+(c.weight*10).toFixed(1)} ml, repeat once if needed`,`Normal saline 20 ml/kg: ${+(c.weight*20).toFixed(1)} ml, repeat if needed`,"No fluid: a newborn can't tolerate a bolus"])+`<div class="src">Source: CPG 2.5 p.52 · CPG 12.13 p.247</div>`
   :rxHead("Her father is distressed and asks to stay with her. What do you do?")+rxOpts("nrq",["Ask him to wait outside until the resuscitation is over","Assign a paramedic to support and update him; he may stay","Stop and explain everything to him yourself first"])+`<div class="src">Source: CPG 2.5 p.52</div>`};

/* ====================== CODE CLOCK ====================== */
const CC_EN={LP15:[200,300,360],Zoll:[150,200,200]};
const ccEnergy=(c,n)=>c.pop==="paed"?Math.min(c.w*4,c.device==="Zoll"?200:360):CC_EN[c.device][Math.min(n,2)];
// real strips from the Rhythm Check answer key (RY in rhythm.js): only strips whose answers are not in question
const CC_STRIP={VF:["15","16","19"],PEA:["04","10"]};
const ccStrip=(r,n)=>CC_STRIP[r]&&CC_STRIP[r][(n-1)%CC_STRIP[r].length];
const ccEv=st=>st.phase==="event"?CC_EV[st.evk]:st.phase==="event2"?CC_EV[CC_EV[st.evk].then]:null;
const ccClock=st=>txFmt(((st.cyc||1)-1)*120+(st.phase==="cpr"?60:st.phase==="vector"?80:/^event/.test(st.phase)?100:0));

const CC_PADZ={
 paed:{front:[{id:"ant",label:"Left side of the chest, between the midline and the nipple",z:[51.5,46,13.5,17],pad:"front"},{id:"rsub",label:"Right upper chest",z:[29,30,14,17]},{id:"apex",label:"Left side, mid-axillary line",z:[66,54,11,17]},{id:"abd",label:"Abdomen",z:[43,78,14,15]}],
       back:[{id:"bk",label:"Left side of the spine, just below the scapula",z:[32.5,55.5,14,17],pad:"back"},{id:"mid",label:"Between the shoulder blades",z:[43,30,14,17]},{id:"rbk",label:"Right side of the spine, below the scapula",z:[52,52,14,17]},{id:"low",label:"Lower back",z:[43,74,14,15]}]}
};
// adult: both pads together (pair), in either order; under 25 kg and for the vector change one at a time, because the patient has to be turned:
// anterior (front) then posterior (back). Landmarks: CPG v2.6 p.34, worded as ERC Guidelines 2025 Adult ALS (Resuscitation 215:110769) p.19.
// adult: both pads at once on one picture made from the user's two drawings of the patient (front 1079 × 1457, left side 2001 × 786; both about 18 px per cm, 3.75 px = 1 unit).
// Landmarks checked with the user's question of 2026-12-30: the mid-axillary line starts at the centre of the armpit (s 1205,578) and runs along the trunk, parallel to the back; the sternal border is marked on the upper half only.
// Wide screens: front and side next to each other; phones: one above the other. f and s = where each drawing sits in the picture (px). Zone centres are px of the drawing they belong to (v: "f" | "s").
const PAD_LAY={wide:{src:"rx/pads-adult.webp",W:1990,H:660,f:[-60,-420],s:[510,-160]},phone:{src:"rx/pads-adult-m.webp",W:1000,H:1030,f:[-40,-430],s:[-480,278]}};
const padAdult=K=>{const Y=PAD_LAY[K],AL={photo:{src:Y.src,w:Y.W/3.75,h:Y.H/3.75},view:"Front",view2:"Left side",pair:1,set:"al",w:52.5,h:60.5,tol:17},padPx=(id,label,v,x,y,ok)=>({id,label,z:[(x+Y[v][0])/Y.W*100-1,(y+Y[v][1])/Y.H*100-1,2,2],ok:ok||0});
 const u=(v,x,y)=>[+((x+Y[v][0])/3.75).toFixed(1),+((y+Y[v][1])/3.75).toFixed(1)],at=(v,x,y)=>u(v,x,y).join(" "),lb=(t,v,x,y)=>{const [a,b]=u(v,x,y);return {t,x:a,y:b};},wd=K==="wide";
 const why=fs=>{const [hx,hy]=u("f",608,706),[tx,ty]=u("f",wd?640:705,wd?900:905),B=`M${at("f",410,632)}L${at("f",822,760)}`,[sx,sy]=u("f",838,760),[px,py]=u("f",410,632),s0=ccPads({pop:"adult"})[0];
  return `<path class="bd" d="M${px} ${py-30}L${sx} ${sy-30}V${sy+30}L${px} ${py+30}Z"/><g transform="translate(${hx} ${hy}) rotate(38)"><ellipse class="ht" rx="28.8" ry="20.8"/></g><path class="fl" d="${B}"/><text class="hl" x="${hx+2}" y="${hy+fs*1.45}" text-anchor="middle">Heart</text><g transform="translate(${px} ${py}) rotate(${s0.r||0})">${padArt(s0)}</g><rect class="sd" x="${sx-3}" y="${sy-30}" width="6" height="60" rx="3"/><text x="${tx}" y="${ty}">Lateral pad${wd?", from the front":""}</text>`;};
 return [{id:"sternum",name:"anterior",label:"Anterior pad",img:"pad-sternum",...AL,face:"sternum",why,dir:["too far to the side","too close to the midline","too high","too low"],
   lm:[{d:`M${at("f",322,474)}Q${at("f",405,492)} ${at("f",515,500)}`,...lb("Right clavicle","f",wd?340:362,wd?455:463)},{d:`M${at("f",510,520)}L${at("f",510,665)}`,...lb("Upper sternal border","f",525,572)}],
   tip:"Anterior pad, the one without the heart: below the right clavicle, just to the right of the upper sternal border.",
   zones:[padPx("rsub","Below the right clavicle, beside the upper sternum","f",410,632,1),padPx("lup","Left upper chest, below the collarbone","f",670,632),padPx("mid","Over the sternum","f",540,700),padPx("rlow","Right chest, below the nipple","f",350,870)]},
  {id:"apex",name:"lateral",label:"Lateral pad",img:"pad-apex",...AL,face:"heart",r:90,low:1,dir:["too low","too high","too far forward","too far back"],
   lm:[{d:`M${at("s",1163,578)}L${at("s",500,578)}`,...lb("Mid-axillary line","s",530,552)},{c:[...u("s",1205,578),11],...lb("Armpit","s",1172,508)}],
   tip:"Lateral pad, the one with the heart: left mid-axillary line, just under the armpit. Use the side view.",
   zones:[padPx("axil","Left mid-axillary line, just under the armpit","s",1040,578,1),padPx("ant","Below the left nipple, too far forward","s",870,430),...[["low",850,578],["lowl",650,578]].map(([id,x,y])=>({...padPx(id,"Mid-axillary line, but too low","s",x,y),low:1,why:"The line is right, but the pad is too low. Place it higher, just under the armpit."})),padPx("fl","Front of the chest, not far enough round to the side","f",755,770)]}];};
// module check picture (V.padpos, question Q30): three lateral pad positions on the side view; 1 = too low, 2 = correct, 3 = too far forward. px of the wide picture
Object.defineProperty(V,"padpos",{get:()=>`<div class="padpos"><svg viewBox="990 0 1000 660" role="img" aria-label="Left side of the patient, head on the right, with three pad outlines. 1: mid-axillary line at the level of the lower ribs. 2: mid-axillary line, just under the armpit. 3: front of the chest, over the left nipple."><image href="rx/pads-adult.webp" width="1990" height="660"/>${[[1,1240,418],[2,1550,418],[3,1385,205]].map(([n,x,y])=>`<g transform="translate(${x} ${y})"><rect x="-113" y="-98" width="227" height="197" rx="24"/><circle r="38"/><text y="16">${n}</text></g>`).join("")}</svg></div>`});
const PAD_ADULT={wide:padAdult("wide"),phone:padAdult("phone")};
const CC_PADS={
 get adult(){return PAD_ADULT[PHONE()?"phone":"wide"];},
 paed:[{id:"front",name:"anterior",label:"Anterior pad",photo:{src:"rx/child-chest.webp",w:240,h:160},view:"Chest",set:"ap",face:"heart",w:43,h:49,tol:15,dir:["too close to the midline","too far to the side","too high","too low"],lm:[{d:"M121 50V150",t:"Midline",x:84,y:136},{c:[155.5,91.5,6],t:"Left nipple",x:158,y:76}],
   tip:"Anterior pad, the one with the heart: left side of the chest, between the midline and the nipple.",
   zones:CC_PADZ.paed.front.map(z=>({...z,ok:z.pad==="front"?1:0}))},
  {id:"back",name:"posterior",label:"Posterior pad",photo:{src:"rx/child-back.webp",w:240,h:160},view:"Back",set:"ap",face:"sternum",w:43,h:49,tol:15,dir:["too far from the spine","too close to the spine","too high","too low"],lm:[{d:"M118 46V150",t:"Spine",x:122,y:140},{d:"M74 72Q82 82 91 74",t:"Left scapula",x:44,y:66}],
   tip:"Posterior pad, the one without the heart: left side of the spine, just below the scapula.",
   zones:CC_PADZ.paed.back.map(z=>({...z,ok:z.pad==="back"?1:0}))}]};
const ccPads=c=>c.pop==="paed"&&c.w<25?CC_PADS.paed:CC_PADS.adult;
TXS.ccpads={phases:["place","padrev","padwhy"],init:(st,c)=>{st.tag="ccpads";st.rx=1;st.placed={};st.k=0;},
  guide:s=>P.txMode==="guided"?[["pointing","Put the pads on bare skin."]]:[["neutral","Pads on."]],
  hint:(c,st)=>{const L=ccPads(c),p=(L[0].pair&&st&&L.find(q=>!st.placed[q.id]))||L[Math.min((st&&st.k)||0,L.length-1)];return (c.pop==="paed"&&c.w<25?"Under 25 kg: anterior-posterior is first choice. ":"")+p.tip},
  body:(st,c)=>{const paed=c.pop==="paed"&&c.w<25,L=ccPads(c),pr=L[0].pair,k=pr?Math.max(0,L.findIndex(q=>!st.placed[q.id])):Math.min(st.k,L.length-1),p=L[k],src=`<div class="src">Source: ${paed?"CPG 2.3 p.42 (position under 25 kg) · CPG v2.6 p.34 (where each pad goes)":"CPG v2.6 p.34 · ERC Guidelines 2025 Adult ALS p.19 (pad positions)"}</div>`;
   if(["padrev","padwhy"].includes(st.phase)) return `<div class="pd-hd">${rxHead(st.phase==="padwhy"?"Why the position matters":"Both pads are on. Compare the position")}${padBeat()}</div>`+padReview(L,st,paed,st.phase==="padwhy")+src;
   return `${pr&&P.call?`<h3 class="sr">Where do the pads go?</h3>`:""}`+(pr&&P.call?"":rxHead(pr?"Where do the pads go?":`${paed?c.label+" · ":""}Pad ${k+1} of ${L.length}: ${p.label.toLowerCase()}`))+
    `<div class="pd-hd"><div class="ccsteps">${L.map((q,i)=>`<span class="ccstep ${st.placed[q.id]?"done":i===k&&!pr?"on":""}">${st.placed[q.id]?I.check:pr?`<i class="o"></i>`:i+1} ${q.label}</span>`).join("")}</div>${padBeat()}</div>
    ${padStage(p,st,"ccz",st.placed[p.id],pr?st.k>0:k>0,L)}
    ${src}`;},
  foot:st=>["padrev","padwhy"].includes(st.phase)?`<button class="btn wide" data-tx="ccpadn">Continue</button>`:""
};


function ccDue(c,st){
  const d=[];const adrGap=st.lastAdr==null||st.cyc-st.lastAdr>=2;
  if(c.pop==="trauma"){ if(st.fluid>=500&&ccTxDone(st)&&adrGap) d.push("adr"); }
  else if(c.pop==="paed"){ if((st.ns||st.cyc>=3)&&adrGap) d.push("adr"); }
  else { if((st.ns||st.shocks>=3)&&adrGap) d.push("adr"); }
  if(st.shocks>=3&&!st.amio1) d.push("amio1"); else if(st.shocks>=5&&st.amio1&&!st.amio2) d.push("amio2");
  return d.filter(x=>!st.given.includes(x));
}
// trauma arrest: reversible-cause interventions (CPG 2.2 pp.38–40). ok:1 = needed for this patient
const CC_TCLUE="Motorcyclist, high-speed collision. No pulse. Heavy bleeding from a left thigh wound; the pelvis is unstable; no breathing.";
const CC_TX=[
 {k:"tq",t:"Tourniquet to the bleeding thigh",ok:1,f:"Catastrophic external haemorrhage controlled."},
 {k:"col",t:"Rigid collar before compressions",ok:0,f:"Don't delay the resuscitation for spinal immobilisation. Treat the reversible causes alongside compressions."},
 {k:"dec",t:"Bilateral chest decompression",ok:1,f:"Bilateral finger thoracostomy (CCP) or needle decompression (Delta/CCP). APs may perform needle decompression under supervision in trauma arrest."},
 {k:"air",t:"SGA and 100% oxygen",ok:1,f:"Airway secured and oxygenation maximised."},
 {k:"sec",t:"Full secondary survey on scene",ok:0,f:"Keep scene time to a minimum. Treat the reversible causes and transport."},
 {k:"pel",t:"Pelvic binder",ok:1,f:"Pelvis splinted."}];
const ccTxDone=st=>CC_TX.every(x=>!x.ok||st.hott.includes(x.k));
// events during a CPR cycle (case field ev); a = index of the correct option
const CC_EV={
 consc:{then:"consc2",st:"<b>CPR in progress</b> · eyes open, arms moving",q:"The patient opens his eyes and moves his arms during compressions. What do you do first?",
  o:["Continue compressions and give ketamine","Stop compressions and assess for ROSC","Continue compressions and give rocuronium"],a:1,
  ok:"Stop compressions and assess for ROSC. He loses consciousness and there is no pulse: this is CPR-induced consciousness. Resume compressions.",no:["Assess for ROSC first. Ketamine is considered only if there is no ROSC and the consciousness continues.",null,"Neuromuscular blocking drugs must not be given for CPR-induced consciousness. Assess for ROSC first."],h:"Eye opening and movement can be ROSC or CPR-induced consciousness. Find out which.",src:"CPG 2.8 p.59"},
 consc2:{st:"<b>CPR resumed</b> · no ROSC, the movements have returned",q:"There was no ROSC and the movements return each time CPR resumes. What is the next step?",
  o:["Pause CPR again until the movements stop","CCPs: rocuronium IV/IO, continue CPR","CCPs: ketamine 1 mg/kg IV/IO, continue CPR"],a:2,
  ok:"If CPR-induced consciousness continues, CCPs should consider ketamine 1 mg/kg IV/IO. Continue CPR.",no:["ROSC has been excluded. Pausing again only interrupts compressions.","Neuromuscular blocking drugs must not be given for CPR-induced consciousness.",null],h:"v2.6 rules out neuromuscular blockers for CPR-induced consciousness.",src:"CPG 2.8 p.59 · CPG 2.1 p.35"},
 sga:{st:"<b>CPR in progress</b> · SGA inserted",q:"The SGA is in. How do you confirm placement and monitor CPR quality?",
  o:["Waveform capnography, aiming for EtCO₂ about 25 mmHg","Chest auscultation; capnography only after ROSC","SpO₂ trace, aiming for EtCO₂ about 45 mmHg"],a:0,
  ok:"Waveform capnography is mandatory with every advanced airway: it confirms placement, monitors CPR quality and helps detect ROSC. Aim for about 25 mmHg. Consider a gastric tube via the SGA.",no:[null,"Waveform capnography is mandatory with all advanced airways, during CPR as well.","Use waveform capnography. The target during CPR is about 25 mmHg."],h:"Advanced airway: waveform capnography is mandatory.",src:"CPG 2.1 p.35"},
 etco2:{co2:44,st:"<b>CPR in progress</b> · EtCO₂ rising",q:"EtCO₂ rises suddenly from 24 to 44 mmHg during compressions. What does it suggest?",
  o:["Hyperventilation: slow the ventilation rate","Possible ROSC: continue CPR to the 2-minute check","Possible ROSC: stop CPR now and check for a pulse"],a:1, // user, 2027-01-01: CPR is not interrupted for the rise; it is assessed at the next rhythm check
  ok:"A sudden rise in EtCO₂ can be the first sign of ROSC. Continue CPR and assess at the next rhythm check, when the 2-minute timer is up.",no:["Hyperventilation lowers EtCO₂; it doesn't raise it.",null,"It can be the first sign of ROSC, but compressions continue until the next rhythm check, when the 2-minute timer is up."],h:"Capnography helps detect ROSC.",src:"CPG 2.1 p.35"},
 move:{st:"<b>CPR in progress</b> · still PEA",q:"Reversible causes treated, still PEA, CPR ongoing. What now?",
  o:["Stay on scene until ROSC, then transport","Apply LUCAS and transport rapidly, treating en route","Terminate now: the reversible causes are treated"],a:1,
  ok:"Keep scene time to a minimum: consider LUCAS and rapid transport to the TRU, continuing treatment en route.",no:["Scene time must be kept to a minimum in trauma arrest. Transport and treat en route.",null,"Termination needs at least 20 minutes of CPR. Here, transport for definitive surgical care."],h:"Trauma arrest: minimise scene time.",src:"CPG 2.2 pp.39–40"}};
// vector change: anterior-posterior pads (CPG v2.6 p.34).
// adult-back = the user's picture (2027-01-02), cropped; 3.417 picture px per unit; pad size from the width of the body, landmarks measured on it
const CC_VEC=[
 {id:"back",label:"Pad 1: posterior",name:"posterior",view:"back",lab:"Back",photo:{src:"rx/adult-back.webp",w:240,h:160},set:"ap",face:"sternum",w:42,h:48,tol:14,dir:["too far from the spine","too close to the spine","too high","too low"],lm:[{d:"M120 8V152",t:"Spine",x:124,y:140},{d:"M84 32Q88 50 80 68Q76 81 70 82Q62 82 52 74",t:"Left scapula",x:27,y:56}],tip:"Pad 1, the one without the heart: left back, left of the spine, just below the scapula.",
  zones:[{id:"bk",label:"Left of the spine, just below the scapula",z:[31.7,53.5,17.5,18],ok:1},{id:"mid",label:"Between the shoulder blades",z:[41.25,21,17.5,18]},{id:"rbk",label:"Right of the spine, below the scapula",z:[50.8,53.5,17.5,18]},{id:"low",label:"Lower back",z:[41.4,80,17.5,18]}]},
 {id:"front",label:"Pad 2: anterior",name:"anterior",view:"front",lab:"Chest",photo:{src:"rx/adult-front.webp",w:256,h:176},set:"ap",face:"heart",w:52.5,h:60.5,tol:17,dir:["too close to the midline","too far to the side","too high","too low"],lm:[{d:"M127 30V150",t:"Midline",x:88,y:136},{c:[182,84,8],t:"Left nipple",x:164,y:70}],tip:"Pad 2, the one with the heart: left chest, between the midline and the left nipple.",
  zones:[{id:"lch",label:"Left chest, between the midline and the nipple",z:[59.4,44.5,2,2],ok:1},{id:"rsub",label:"Below the right clavicle",z:[35.5,31.1,2,2]},{id:"lax",label:"Left side, mid-axillary line",z:[81.3,50.5,2,2]},{id:"abd",label:"Upper abdomen",z:[49,83.8,2,2]}]}];
// guided arrests: a CPR cycle with nothing to decide plays by itself (the Solo Run keeps it, because noticing that nothing is due is part of the test)
const ccIdle=(c,st)=>P.txMode==="guided"&&st.phase==="cpr"&&!st.given.length&&!ccDue(c,st).length&&!(c.pop==="trauma"&&(!ccTxDone(st)||st.fluid<500))&&!(c.pop!=="paed"&&st.shocks>=3&&!st.vec)&&!(c.ev&&c.ev[st.cyc]&&!st.evd[st.cyc]);
TXS.ccloop={phases:["start","check","defib","cpr"],init:(st,c)=>{st.tag="ccloop";st.rx=1;st.cyc=1;st.shocks=0;st.lastAdr=null;st.amio1=false;st.amio2=false;st.given=[];st.fluid=0;st.hott=[];st.energy=c.pop==="paed"?50:150;st.charged=false;st.log=[];st.vec=false;st.ns=false;st.evd={};st.vk=0;st.vplaced={};if(c.pop==="adult")st.phase="check";},
  guide:s=>P.txMode!=="guided"?[["neutral","Run the arrest. Rhythm checks every 2 minutes."]]:({
   trauma:[["thinking","Adult trauma arrest after a collision. Treat the reversible causes while CPR continues. Adrenaline is locked until they're treated and at least 500 ml of saline is in."]],
   paed:[["thinking","Child in cardiac arrest, 15 kg. Start the paediatric way, then dose everything by weight."]],
  }[s.variant]||[["thinking","Adult medical arrest. Every rhythm check, decide. Then give drugs exactly when they're due and continue CPR."]]),
  hint:(c,st)=>{
   if(st.phase==="start") return c.pop==="paed"?"Paediatric CPR starts with 5 ventilations, then 15:2.":"Treat the reversible causes alongside compressions.";
   if(st.phase==="check"){const r=c.rh[st.cyc-1];return r==="VF"?"VF is shockable.":r==="Asys"?"A flat line: asystole. Nothing to shock.":r==="PEA"||r==="ROSC"?"An organised rhythm: check for a pulse.":"";}
   if(st.phase==="vector") return "After 3 consecutive shocks: change the vector, during CPR.";
   if(st.phase==="vecpads") return CC_VEC[Math.min(st.vk,1)].tip;
   if(ccEv(st)) return ccEv(st).h;
   if(st.phase==="defib") return c.pop==="paed"?`4 J/kg × ${c.w} kg.`:`${c.device}: ${CC_EN[c.device].join(", ")} J for shocks 1, 2, 3+.`;
   const d=ccDue(c,st);
   if(c.pop==="trauma"&&(!ccTxDone(st)||st.fluid<500)) return "Adrenaline is locked: treat the reversible causes and give at least 500 ml first.";
   if(d.includes("adr")&&st.ns&&st.lastAdr==null) return "Non-shockable rhythm: adrenaline as soon as IV/IO access is in.";
   return d.length?"Due now: "+d.map(x=>({adr:"adrenaline",amio1:"first amiodarone",amio2:"second amiodarone"}[x])).join(" and ")+".":"Nothing is due this cycle. Continue CPR.";},
  body:(st,c)=>{
   const r=c.rh[st.cyc-1],ev=ccEv(st),cpr=["cpr","start","vector"].includes(st.phase)||!!ev,strip0=cpr?null:ccStrip(r,st.cyc+(c.pop==="paed"?1:0));
   const rhythm=cpr?"cpr":(r==="VF"?"VF":r==="Asys"?"asys":"sin"),rate=r==="PEA"?48:r==="ROSC"?92:60;
   const mon=rxMonitor({rhythm,rate,strip:strip0,live:st.phase==="check",hr:cpr?"CPR":null,co2:cpr?(ev&&ev.co2||(r==="ROSC"?38:22)):null,energy:st.phase==="defib"?st.energy:null,clock:ccClock(st),aria:cpr?"CPR in progress":"Rhythm check",status:ev?ev.st:cpr?"<b>CPR in progress</b> · compressions 100–120/min":`<b>Rhythm check ${st.cyc}</b> · pause under 5 s`});
   const strip=`<div class="ccstrip"><span>Shocks <b>${st.shocks}</b></span><span>Adrenaline <b>${st.log.filter(x=>x.startsWith("Adr")).length}</b></span><span>Amiodarone <b>${(st.amio1?1:0)+(st.amio2?1:0)}</b></span>${c.pop==="trauma"?`<span>Fluid <b>${st.fluid} ml</b></span>`:`<span>Device <b>${c.device}</b></span>`}</div>`;
   if(st.phase==="start") return mon+strip+rxHead(c.pop==="paed"?"How does CPR start for this child?":"Trauma arrest. How do you work?")+rxOpts("ccstart",c.pop==="paed"?["5 ventilations, then CPR at 15:2","30:2 straight away","Compressions only until the pads are on"]:["Treat HOTT at the same time as compressions; keep scene time to a minimum","Give adrenaline first, then look for causes","Run the adult medical algorithm unchanged"]);
   if(st.phase==="check") return mon+strip+rxHead(`Rhythm check ${st.cyc}. What do you do?`)+rxOpts("cccheck",["Shockable: charge and shock","Non-shockable: resume CPR","Organised rhythm: check for a pulse"]);
   if(st.phase==="vector") return mon+strip+rxHead("VF has persisted through 3 consecutive shocks. What do you do with the pads during this CPR cycle?")+rxOpts("ccvec",["Keep the pads in place for the 4th shock","Vector change: move the pads to anterior-posterior","Keep the pads; only CCPs change the vector"]);
   if(st.phase==="vecpads"&&st.vk>=CC_VEC.length) return strip+rxHead("Vector change: anterior-posterior pads")+padReview(CC_VEC,st);
   if(st.phase==="vecpads"){const k=Math.min(st.vk,1),p=CC_VEC[k];
     return strip+rxHead(`Vector change · ${p.label}`)+`<div class="ccsteps">${CC_VEC.map((q,i)=>`<span class="ccstep ${st.vplaced[q.id]?"done":i===k?"on":""}">${st.vplaced[q.id]?I.check:i+1} ${q.label}</span>`).join("")}</div>
      ${padStage(p,st,"ccvz",st.vplaced[p.id],k>0)}
      <div class="src">Source: CPG 2.1 pp.34, 36 (vector change, anterior-posterior pad position)</div>`;}
   if(ev) return mon+strip+rxHead(ev.q)+rxOpts("ccev",ev.o)+`<div class="src">Source: ${ev.src}</div>`;
   if(st.phase==="defib"){const paed=c.pop==="paed";return mon+strip+rxHead(paed?`Set the energy for ${c.w} kg`:`Shock ${st.shocks+1}: set the energy on the ${c.device}`)+`<div class="stp" style="max-width:360px;margin:0 auto"><span class="label">Energy</span>${paed?`<div><button class="iconbtn" data-tx="ccen" data-d="-10" aria-label="Lower energy">−</button><output aria-live="polite">${st.energy} J</output><button class="iconbtn" data-tx="ccen" data-d="10" aria-label="Raise energy">+</button></div>`:`<div class="seg">${[120,150,200,300,360].map(v=>`<button class="segb" data-tx="ccenv" data-v="${v}" aria-pressed="${st.energy===v}">${v}</button>`).join("")}</div>`}</div>
     <div class="rxbtns"><button class="btn big ${st.charged?"ghost":""}" data-tx="cccharge" ${st.charged?"disabled":""}>${st.charged?"Charged ✓":"Charge"}</button><button class="btn big shock" data-tx="ccshock" ${st.charged?"":"disabled"}>⚡ Shock</button></div><p class="note" style="text-align:center">Compressions continue while charging. Everyone clear before the shock.</p>`;}
   if(ccIdle(c,st)) return mon+strip+`<div role="status" style="display:contents">${rxHead(`Cycle ${st.cyc}: no drug is due`,"CPR continues for 2 minutes. The next rhythm check opens by itself.")}</div>`;
   const paed=c.pop==="paed";
   const amio=`<button class="btn ghost" data-tx="ccamio" data-v="300">Amiodarone 300 mg</button><button class="btn ghost" data-tx="ccamio" data-v="150">Amiodarone 150 mg</button>`;
   const drugs=c.pop==="trauma"?`<div class="ccdrugs"><p class="note cctclue">${CC_TCLUE}</p><div class="hottl"><span class="label">Reversible causes</span>${CC_TX.map(x=>`<button class="tog" data-tx="cctx" data-k="${x.k}" aria-pressed="${st.hott.includes(x.k)}"><i>${st.hott.includes(x.k)?I.check:""}</i>${x.t}</button>`).join("")}</div>${st.txf?`<p class="note" role="status">${st.txf}</p>`:""}
      <div class="rxbtns"><button class="btn ghost" data-tx="ccfluid">+250 ml normal saline</button><button class="btn ghost" data-tx="ccadr">Adrenaline 1 mg</button>${st.shocks?amio:""}</div></div>`
    :paed?`<div class="ccdrugs paed"><div class="drow"><label for="ccadrin">Adrenaline</label><input id="ccadrin" inputmode="decimal" autocomplete="off"><span class="unit">mg</span><button class="btn ghost sm" data-tx="ccadr">Give</button></div><div class="drow"><label for="ccamin">Amiodarone</label><input id="ccamin" inputmode="decimal" autocomplete="off"><span class="unit">mg</span><button class="btn ghost sm" data-tx="ccamio">Give</button></div></div>`
    :`<div class="rxbtns"><button class="btn ghost" data-tx="ccadr">Adrenaline 1 mg</button>${amio}</div>`;
   return mon+strip+rxHead(`Cycle ${st.cyc}: 2 minutes of CPR`,"Give anything that's due now, then continue CPR.")+drugs+(st.log.length?`<p class="note" style="text-align:center">Given: ${st.log.join(" · ")}</p>`:"");},
  after:st=>{const c=rxCase(P.steps[P.i]);if(st.idle===st.cyc||!ccIdle(c,st))return;st.idle=st.cyc;setTimeout(()=>{if(P&&P.sx===st&&st.idle===st.cyc&&st.phase==="cpr"){st.cyc++;st.given=[];st.hint=false;st.phase="check";txSound("click");drawPlayer();}},2500);},
  foot:st=>st.phase==="cpr"&&!ccIdle(rxCase(P.steps[P.i]),st)?`<button class="btn wide" data-tx="cccont">Continue CPR · next rhythm check</button>`:""};

// a monitor with a question below it; during a call both are placed in the first-person scene (clPost in call.js)
const rxStage=(st,m,main)=>P.call?clPost(st,m,main):(m?rxMonitor(m):"")+main;
TXS.ccrosc={phases:["o2","bp","co2","gl","dest"],init:(st,c)=>{st.tag="ccrosc";st.rx=1;st.fi=15;},
  guide:rxG([["happy","ROSC. Now protect the brain: titrate oxygen to the target, support the blood pressure and plan the move."]],"ROSC achieved."),
  hint:(c,st)=>({o2:"Target SpO₂ 94–98%. Turn the flow down until you're in range, then confirm.",bp:c.pop==="paed"?"Paediatric boluses are 10 ml/kg.":"Adults: 250 ml boluses.",co2:"A high EtCO₂ is expected after ROSC.",dest:"Rapid movement soon after ROSC can cause re-arrest."}[st.phase]),
  body:(st,c)=>{
   const STEPS=[0,1,2,3,4,5,6,7,9,12,15,25],spo=st.fi>=6?100:[88,92,94,96,97,98][st.fi]??100;st.spo=spo;
   if(st.phase==="o2"){const ang={0:90,1:62,2:34,3:3,4:-24,5:-50,6:-90,7:-118,9:-148,12:180,15:150,25:122}[st.fi]*Math.PI/180;
    return rxStage(st,{rhythm:"sin",rate:96,hr:96,spo,co2:42,bp:c.pop==="paed"?"72/40":"84/50",aria:`SpO2 ${spo}%`,status:"ROSC · ventilated with oxygen"},rxHead(`SpO₂ ${spo}%. Titrate the oxygen.`,"Target 94–98%. Avoid hyperoxaemia.")+`<div class="split"><div class="rxphoto flow"><img src="${RXM("flowmeter")}" alt="Oxygen flowmeter dial"><span class="fdot" style="left:${46.4+Math.cos(ang)*17.5}%;top:${54.8+Math.sin(ang)*19.5}%"></span></div>
     <div class="thtemp"><div class="stp"><span class="label">Oxygen flow</span><div><button class="iconbtn" data-tx="ccfi" data-d="-1" aria-label="Lower flow">−</button><output aria-live="polite">${st.fi} L/min</output><button class="iconbtn" data-tx="ccfi" data-d="1" aria-label="Raise flow">+</button></div></div><div class="readout2"><span class="label">SpO₂</span><b>${spo}%</b><span>${spo>98?"Too high: hyperoxaemia":spo<94?"Too low":"In target range"}</span></div></div></div>`);}
   if(st.phase==="co2") return rxStage(st,{rhythm:"sin",rate:94,hr:94,spo:96,co2:52,bp:c.pop==="paed"?"84/50":"104/62",aria:"EtCO2 52",status:"ROSC · ventilated"},rxHead("EtCO₂ 52 mmHg after ROSC. How do you ventilate?")+rxOpts("ccco2",["Raise the rate until EtCO₂ is back to 35–45","Tidal volume for ideal body weight; don't chase EtCO₂","Larger tidal volumes to wash out the CO₂"])+`<div class="src">Source: CPG 2.6 p.54</div>`);
   if(st.phase==="dest") return rxMonitor({rhythm:"sin",rate:90,hr:90,spo:96,co2:44,bp:"106/64",aria:"ROSC, STEMI on 12-lead",status:"12-lead ECG: <b>STEMI</b>"})+rxHead("The post-ROSC 12-lead ECG shows a STEMI. What's the plan?")+rxOpts("ccdest",["Move him now and go to the nearest emergency department","Avoid rapid movement up to 10 min, then PCI with prenotification","Move him now to a PCI facility; prenotify on arrival"])+`<div class="src">Source: CPG 2.6 pp.54–55</div>`;
   const tgt=c.pop==="paed"?`SBP target (age × 2) + 70 = ${c.age*2+70} mmHg`:"Target SBP >90 or MAP >65 mmHg";
   return rxStage(st,{rhythm:"sin",rate:96,hr:96,spo:96,co2:40,bp:c.pop==="paed"?"66/38":"82/48",aria:"Hypotensive",status:tgt},rxHead("Hypotensive after ROSC. Which fluid bolus?")+rxOpts("ccbp",c.pop==="paed"?[`10 ml/kg: ${c.w*10} ml, then reassess`,"No fluid: SBP 66 is acceptable at this age","No fluid: start an adrenaline infusion first"]:["250 ml bolus, reassess","2 L wide open","No fluid: SBP 82 is acceptable"]));}
};

const ICEZ=[{id:"rax",label:"Right axilla",z:[8,34,16,14],ok:1},{id:"lax",label:"Left axilla",z:[76,34,16,14],ok:1},{id:"groin",label:"Groin",z:[36,86,28,10],ok:1},{id:"head",label:"Forehead",z:[40,2,20,10]},{id:"neck",label:"Neck",z:[42,20,16,8]},{id:"chest",label:"Centre of the chest",z:[38,38,24,18]}];
TXS.ccice={phases:["decide","place","temp"],init:st=>{st.tag="ccice";st.rx=1;st.ice=[];},
  guide:rxG([["thinking","Your patient had a medical arrest, has ROSC and is still comatose, GCS 3. Decide about cooling."]],"Post-ROSC. Decide about cooling."),
  hint:(c,st)=>st.phase==="decide"?"Ice-pack cooling is for comatose adults after a medical arrest.":st.phase==="place"?"Axillae and groin.":"Don't let the temperature fall below 33 °C, and tell the hospital.",
  body:(st,c)=>{
   if(st.phase==="decide") return rxStage(st,null,rxHead(`${c.label}. ROSC, GCS 3. Start ice-pack cooling?`)+rxOpts("ccicey",["Yes: comatose adult after a medical arrest","No: cooling isn't indicated for this patient"]));
   if(st.phase==="place"&&P.call) return clPost(st,null,rxHead("Place the ice packs",`Tap the three positions on the patient. <b>${st.ice.length}</b> of 3 placed.`)); // positions: povSpots
   if(st.phase==="place") return rxHead("Place the ice packs",`Tap each correct position. <b>${st.ice.length}</b> of 3 placed.`)+`<div class="split"><div>${rxBody("front",ICEZ.filter(z=>!st.ice.includes(z.id)),ICEZ.filter(z=>st.ice.includes(z.id)).map(z=>({z:z.z,cls:"icep"})),st,"ccicez","Front")}</div><div class="rxphoto"><img src="${RXM("icepack")}" alt="Instant ice pack"><p class="note">Activate each pack and wrap it in a cloth barrier.</p></div></div>`;
   return rxStage(st,{rhythm:"sin",rate:84,hr:84,spo:96,co2:40,bp:"104/62",aria:"Temperature 33.2",status:"Core temperature <b>33.2 °C</b> and falling"},rxHead("Temperature 33.2 °C and falling. What do you do?")+rxOpts("cctemp",["Remove the ice packs so it doesn't fall below 33 °C, and update the hospital on the cooling","Keep cooling: lower is better","Add more ice packs to the chest"]));}
};

/* ====================== ON THE STRETCHER (SMR) ====================== */
TXS.smr={phases:["board","blocks","secure","angle"],init:(st,c)=>{st.tag="smr";st.rx=1;st.ang=0;},
  guide:s=>P.txMode==="guided"?[["thinking",s.variant==="unc"?"Unconscious motorcyclist, GCS 6, extricated on the combi-carrier and now on the stretcher.":"Alert driver, GCS 15, neck pain. Manually extricated on the combi-carrier and now on the stretcher. She's distressed lying flat on the board."]]:null,
  hint:(c,st)=>({board:c.conscious?"Consider removing the board once on the stretcher, particularly if it's causing distress.":"Keep the unconscious trauma patient on the combi-carrier.",blocks:"Head blocks apply on the board or on the stretcher.",secure:"On the board: spider harness plus stretcher straps. Off the board: stretcher straps.",angle:"Up to 30° if lying flat causes distress."}[st.phase]),
  body:(st,c)=>{
   const who=c.conscious?"Alert, GCS 15, neck pain, distressed lying flat":"Unconscious, GCS 6";
   if(st.phase==="board") return rxHead(`${who}. On the stretcher: the combi-carrier?`)+`<div class="kit two"><button class="kitem" data-tx="smrb" data-v="keep"><img src="${RXM("combi")}" alt=""><span>Keep on the combi-carrier</span></button><button class="kitem" data-tx="smrb" data-v="off"><img src="${RXM("combi")}" alt="" style="opacity:.35;filter:grayscale(1)"><span>Remove the combi-carrier</span></button></div>`;
   if(st.phase==="blocks") return rxHead("Head blocks?")+`<div class="kit two"><button class="kitem" data-tx="smrh" data-v="1"><img src="${RXM("headblocks")}" alt=""><span>Apply head blocks</span></button><button class="kitem" data-tx="smrh" data-v="0"><img src="${RXM("headblocks")}" alt="" style="opacity:.35;filter:grayscale(1)"><span>Not needed now</span></button></div>`;
   if(st.phase==="secure") return rxHead("How do you secure the patient?")+rxOpts("smrs",c.conscious?["Stretcher straps","Spider harness only, no stretcher straps","Leave unsecured so she's comfortable"]:["Spider harness to the board, plus the stretcher straps","Stretcher straps only","Tape across the forehead only"]);
   return rxHead(c.conscious?"She's distressed lying flat. Set the stretcher backrest.":"Set the stretcher backrest.","Maintain SMR principles.")+`<div class="angw"><svg viewBox="0 0 240 120" aria-hidden="true"><path d="M20 100h200" class="ln"/><g transform="rotate(${st.ang} 120 92)"><rect x="20" y="84" width="100" height="10" rx="4" class="bed"/></g><rect x="120" y="84" width="100" height="10" rx="4" class="bed"/></svg>
     <div class="stp" style="max-width:300px;margin:0 auto"><span class="label">Backrest angle</span><div><button class="iconbtn" data-tx="smra" data-d="-5" aria-label="Lower">−</button><output aria-live="polite">${st.ang}°</output><button class="iconbtn" data-tx="smra" data-d="5" aria-label="Raise">+</button></div></div></div>`;},
  foot:st=>st.phase==="angle"?`<button class="btn wide" data-tx="smrok">Confirm angle</button>`:""};

/* ====================== actions ====================== */
function rxClick(t,st){
  const a=t.dataset.tx,s=P.steps[P.i],c=rxCase(s),i=t.dataset.i!==undefined?+t.dataset.i:null;
  const pick=(ok,okMsg,next,badTitle,badWhy,outcome,old)=>ok?txOk(okMsg,{next}):txErr(badTitle,badWhy,outcome,{always:true,old});
  switch(a){
  case "noop": return true;
  case "rxkit": st.sel[t.dataset.id]=!st.sel[t.dataset.id];txSound("click");drawPlayer(`[data-id="${t.dataset.id}"]`);return true;
  case "rxkitok": rxKitCheck(st,NB_KIT,"Infant BVM with a PEEP valve, oxygen, warm dry towels and a cap, a stethoscope for the first heart rate, and ECG and SpO₂ monitoring for once interventions start.");return true;
  /* newborn */
  case "nrq": {
    const k=st.tag+":"+st.phase;
    if(k==="nrcord:cord") return pick(i===1,"Delayed clamping is for well babies. When urgent resuscitation is needed, clamp and cut now and move to a dry, warm area.","breath","Cord decision",i===0?"Waiting 60 seconds delays resuscitation. Don't delay clamping when resuscitation is needed.":"Resuscitate on a dry, warm, flat surface.","Ventilation would be delayed in an apnoeic baby."),true;
    if(k==="nrcord:breath"){const ok=c.br==="gasping"?1:2;return pick(i===ok,(c.br==="gasping"?"Gasping is inadequate breathing: intervention may be required.":"No breathing: intervention required.")+" Look at rate, depth, symmetry and work of breathing. Skin colour isn't used to judge oxygenation (CPG 2.5 pp.50–51).","hr0","Breathing",i===0?"Her chest isn't moving regularly. Regular breathing would need no intervention.":c.br==="gasping"?"There are occasional gasps, so breathing isn't absent: it is inadequate.":"There is no chest movement at all: breathing is absent, not just gasping."),true;}
    if(k==="nrcord:hr0"){const ok=nbHr0Ok(c),n=Math.round(c.hr0/10);return pick(i===ok,`${n} beats in 6 seconds × 10 = ${c.hr0}/min: ${["fast and satisfactory","inadequate, intervention may be required","very slow, intervention required"][ok]}. Below 100/min means poor perfusion and the need for intervention (CPG 2.5 p.50).`,"airway","Heart rate",`${n} beats in 6 seconds is ${c.hr0}/min.`),true;}
    if(k==="nrcord:airway") return pick(i===0,"Neutral position with a jaw thrust. Suction only for obstruction, under direct vision.","END","Airway",["","Hyperextension can obstruct a newborn's airway. Keep the head neutral.","Suction is only for obstruction seen under direct vision. Routine suction was removed.","Stimulate gently by drying or rubbing the soles or back. Never vigorously."][i],undefined,i===2?"D4":undefined),true;
    if(k==="nrhr:decide"){const ok=c.hr<60?0:1;return pick(i===ok,c.hr<60?"HR below 60 after 30 seconds of ventilation: start compressions 3:1, two-thumb, 100% oxygen.":"HR 60–100: ventilation may need improving. Keep ventilating, check chest rise and reassess in 30 seconds.","END","Next step",c.hr<60?"HR is below 60 after 30 seconds of effective ventilation. That's the compression trigger.":i===0?"Compressions start only when HR stays below 60. This baby's HR is above that.":"HR under 100 means the baby still needs support. Keep ventilating.",c.hr<60?"Bradycardia would persist.":undefined),true;}
    if(k==="nrbreath:fix"){if(i===0)st.fixed=true;return pick(i===0,"Chest rising again. If mask ventilation stays difficult consider an OPA, and an SGA if it is ineffective.","breaths","No chest rise",i===1?"More force risks injury and doesn't fix a closed airway or a leaking mask. Reposition first.":"Compressions aren't indicated: the problem is ventilation. Reopen the airway and check the seal.","Without chest rise the lungs don't inflate and the bradycardia continues."),true;}
    if(k==="nrcomp:prep") return pick(i===0,"With compressions: 100% oxygen, prepare for an SGA and IV/IO access for drugs or fluids, keep ECG and SpO₂ monitoring on, and reassess HR and breathing every 30 seconds. Keep 3:1 once the SGA is in.","END","Next steps",i===1?"Keep the 3:1 ratio: ventilation is the priority in the newborn.":"Reassess heart rate and breathing every 30 seconds."),true;
    if(k==="nrxtra:fluid") return pick(i===0,"Snapped cord with signs of hypovolaemia: normal saline 10 ml/kg IV/IO, repeated once if required. Monitor the volume closely.","parents","Fluid",i===1?"The newborn bolus is 10 ml/kg, which may be repeated once.":"If fluids are required, give normal saline 10 ml/kg.","Untreated blood loss leaves her hypovolaemic."),true;
    if(k==="nrxtra:parents") return pick(i===1,"Keep the parents fully informed. If resources allow, assign a paramedic to support them; they may stay if it doesn't hinder care.","END","Parents",i===0?"Parents may be present if they wish, provided it doesn't hinder care.":"The team leader stays on the resuscitation. Assign a paramedic to support the parents."),true;
    if(k==="nrcomp:tech") return pick(i===0,"Two-thumb encircling technique. Now increase oxygen to 100% and deliver 3:1.","rhythm","Technique","For newborns and infants under 1 year, use the two-thumb encircling technique."),true;
    if(k==="nrmon:m1") return pick(i===0,`Breathing adequately with HR over 100: stop ${c.hr<60?"compressions and ventilations":"ventilations"}, and titrate oxygen down to the expected SpO₂.`,"m2","Reassessment",i===1?`HR is 130 and she's breathing on her own. ${c.hr<60?"Compressions and ventilations":"Ventilations"} can stop.`:"Oxygen is titrated to the expected SpO₂ for her age in minutes, not to 100%. At 3 minutes 70–75% is expected."),true;
    if(k==="nrmon:m2"){const ok=c.spo5>80?0:1;return pick(i===ok,ok===0?"On track: SpO₂ above 80% and HR above 100 by 5 minutes.":"Below 80% at 5 minutes should be avoided. Check the airway and ventilation and titrate oxygen up.","m3","Target check",ok===0?`SpO₂ ${c.spo5}% is above 80% at 5 minutes, which is on target.`:`SpO₂ ${c.spo5}% is below the 80% target for 5 minutes.`),true;}
    if(k==="nrmon:m3"){const low=c.temp<36.5,ok=low?1:0;return pick(i===ok,low?"Below 36.5 °C. Warm her: hat, dry wraps, a thermal mattress and plastic bag if preterm, a warm ambulance with doors closed.":"Within 36.5–37.5 °C. Keep her warm and keep checking.","END","Temperature",low?`${c.temp.toFixed(1)} °C is below the 36.5–37.5 °C target.`:i===1?`${c.temp.toFixed(1)} °C is already within the target. Maintain it.`:"Removing the wraps would cool her."),true;}
    if(k==="nrglu:treat") return pick(i===0,"RBS isn't low, so no dextrose. Prenotify the receiving obstetric unit: she's been resuscitated.","END","Glucose",i===1?"Dextrose is for hypoglycaemia. This RBS is not low.":"Glucagon should not be given to a newborn."),true;
    return true;}
  case "nbgo": {const id=t.dataset.b;if(st.phase!=="go")return true;
    if(id===st.to){st.wrongId=null;st.hint=false;if(st.go==="cord")nbMark("start");nbMark(id);const g=NB_GO[st.go];txOk(typeof g.ok==="function"?g.ok(c):g.ok,{next:"END"});}
    else{st.wrongId=id;txErr(NB_BOX[id].short,nbWhy(id,st,c),undefined,{always:true});}return true;}
  case "nrpeep": st.peep=Math.max(0,Math.min(20,st.peep+ +t.dataset.d));txSound("click");drawPlayer(`[data-tx="nrpeep"][data-d="${t.dataset.d}"]`);return true;
  case "nrfio": st.fio=+t.dataset.v;txSound("click");drawPlayer(`[data-tx="nrfio"][data-v="${t.dataset.v}"]`);return true;
  case "nrprobe": {const z=NB_PROBE.find(x=>x.id===t.dataset.z);if(!z)return true;
    if(z.ok){st.wrongId=null;st.hint=false;P.nbProbe=true;txOk("Right hand: the SpO₂ targets are for the right hand (preductal). Continuous SpO₂ and ECG monitoring once interventions start (CPG 2.5 pp.50, 53).",{next:"set"});}
    else{st.wrongId=z.id;txErr(z.label,"The SpO₂ targets on the flowchart are for the right hand. Place the probe there.",undefined,{always:true});}return true;}
  case "nrvalve": st.valve=true;txSound("snap");drawPlayer('[data-tx="nrpeep"][data-d="-1"]');return true;
  case "nrsetok": {const want=nbO2(c);
    if(!st.valve) return txErr("No PEEP valve","Attach a PEEP valve to the BVM before the first breath, then set it to 6 cmH₂O (CPG 2.5 p.51).","Without PEEP the lungs collapse between breaths.",{always:true}),true;
    if(st.peep!==6) return txErr(`PEEP ${st.peep} cmH₂O`,"PEEP for newborn ventilation is 6 cmH₂O.","Too little PEEP lets the lungs collapse between breaths; too much can over-distend them.",{always:true}),true;
    if(st.fio!==want) return txErr(`${st.fio}% oxygen at ${c.gest} weeks`,c.gest>=32?"At 32 weeks or more, start with room air (21%).":"Under 32 weeks, start with 30% oxygen.",undefined,{always:true}),true;
    txOk(`PEEP 6 cmH₂O and ${want===21?"room air (21%)":"30% oxygen"} for ${c.gest} weeks.`,{next:"END"});return true;}
  case "nrlisten": {if(st.listening)return true;st.listening=true;st.heard=true;const hb=document.getElementById("nrhb"),tm=document.getElementById("nrtime");const beats=Math.round(c.hr/10),gap=6000/beats;let n=0;const t0=Date.now();
    const iv=setInterval(()=>{if(P.sx!==st){clearInterval(iv);return;}const el=Date.now()-t0;if(tm)tm.textContent=`Listening… ${Math.max(0,6-el/1000).toFixed(1)} s`;},100);
    for(let b=0;b<beats;b++)setTimeout(()=>{if(P.sx!==st)return;n++;rxBeep(520,.09);if(hb){hb.classList.remove("on");void hb.offsetWidth;hb.classList.add("on");}},gap*b+gap/2);
    setTimeout(()=>{clearInterval(iv);st.listening=false;if(tm)tm.textContent="Done. Enter the heart rate.";},6050);return true;}
  case "nrhrok": {const v=+(document.getElementById("nrhrin")||{}).value;
    if(!st.heard) return txErr("Listen first","Listen for 6 seconds and count the beats before entering a heart rate.",undefined,{always:true}),true;
    if(!v||Math.abs(v-c.hr)>10) return txErr(`Heart rate ${v||"blank"}`,"Count the beats in 6 seconds and multiply by 10. Listen again if needed.",undefined,{always:true}),true;
    txOk(`Heart rate ${c.hr}/min.${st.nodec?" Now find the next step on the flowchart.":""}`,{next:st.nodec?"END":"decide"});return true;}
  case "nrc": {const want=st.seq.length<3?"c":"b";
    if(t.dataset.v!==want){st.seq=[];st.cnote=want==="c"?"Out of sequence: three compressions first. Start the cycle again.":"After three compressions, give one breath. Start the cycle again.";txNote("Compression ratio out of sequence");txSound("err");drawPlayer(`[data-tx="nrc"][data-v="${t.dataset.v}"]`);return true;}
    st.seq.push(want);st.cnote="";txSound("click");if(st.seq.length===4){st.seq=[];st.cycles++;}
    if(st.cycles>=3) txOk("3:1 with the two-thumb technique and 100% oxygen.",{next:"prep"});else drawPlayer(`[data-tx="nrc"][data-v="${t.dataset.v}"]`);return true;}
  case "nrskip": txOk("Keep ventilating effectively and reassess every 30 seconds. Compressions only if HR stays below 60.",{next:"END",quiet:true});return true;
  case "nrsite": if(t.dataset.ok==="1"){st.wrongId=null;txOk("Lateral heel. The RBS result is on the glucometer.",{next:"treat"});}else{st.wrongId=t.dataset.z;txErr(t.getAttribute("aria-label"),"Prick the lateral aspect of the heel.",undefined,{always:true});}return true;
  case "nrdexok": {const v=+(document.getElementById("nrdex")||{}).value,want=+(c.weight*2).toFixed(1);
    if(!v||Math.abs(v-want)>0.15) return txErr(`${v||"Blank"} ml`,`Dextrose 10% is 2 ml/kg: 2 × ${c.weight} kg = ${want} ml.`,v>want?"Too much glucose risks hyperglycaemia and fluid overload in a newborn.":undefined,{always:true}),true;
    txOk(`Dextrose 10% ${want} ml (2 ml/kg) IV/IO. Prenotify the obstetric unit: she's been resuscitated.`,{next:"END"});return true;}
  /* code clock */
  case "ccz": {const L=ccPads(c),p=L[0].pair?L.find(q=>q.id===t.dataset.p):L[st.k],z=padZ(p,t.dataset.z);if(!z)return true;
    if(!z.ok){st.wrongId=z.id;return txErr(`${z.label}`,padFar(p,z,st)+(c.pop==="paed"&&c.w<25&&z.id!=="face"?"Under 25 kg, anterior-posterior is first choice. ":"")+padWhy(p,z),z.id==="face"?undefined:"Poor pad placement leads to ineffective defibrillation.",{always:true}),true;}
    st.placed[p.id]=z.id;st.wrongId=null;st.hint=false;txSound("snap");st.k++;
    if(st.dbq){st.dbq=null;st.guide=TXS.ccpads.guide(s);}
    if(st.k>=L.length&&P.call) st.guide=null;
    if(st.k>=L.length){txLog(true,"Both pads in position");txSound("ok");st.phase="padrev";txSay("Both pads are on.");}
    drawPlayer();return true;}
  case "ccpadn": txSound("click");if(st.phase==="padrev"&&ccPads(c)[0].why&&!(P.call&&(P.call.hard||P.call.easy))) txGo("padwhy");else{if(P.call&&clKid())clUpd("apkid");txGo("END");}return true;
  case "ccstart": return pick(i===0,c.pop==="paed"?"Five ventilations, then 15:2.":"HOTT alongside compressions, minimum scene time. If there aren't enough people for both, correct the reversible causes first.","check","Start",c.pop==="paed"?"Paediatric CPR starts with 5 ventilations, then 15:2.":"Trauma arrest: correct reversible causes alongside compressions. Adrenaline comes only after HOTT and volume."),true;
  case "cccheck": {const r=c.rh[st.cyc-1];
    if(r==="VF") return pick(i===0,"VF: shockable. Charge and shock.","defib","Rhythm check","This is VF, a shockable rhythm. Shock without delay.","Every minute without defibrillation in VF lowers survival."),true;
    if(r==="Asys"){if(i!==1) return txErr("Rhythm check",i===0?"This is asystole, not VF. There is nothing to shock: resume CPR immediately.":"Asystole is a flat line, not an organised rhythm. Resume CPR immediately.",undefined,{always:true}),true;
      st.ns=true;st.given=[];st.phase="cpr";txLog(true,"Asystole recognised");txSound("ok");drawPlayer();return true;}
    if(i!==2) return txErr("Rhythm check",i===0?"This is an organised rhythm, not VF. It isn't shockable: check for a pulse.":"There is an organised rhythm on the monitor. Check for a pulse before resuming CPR.",undefined,{always:true}),true;
    if(r==="ROSC"){txOk("Pulse present: ROSC. Avoid rapid movement for up to 10 minutes, then move to post-ROSC care.",{next:"END"});return true;}
    st.ns=true;st.given=[];st.phase="cpr";txLog(true,"PEA recognised");txSound("ok");drawPlayer();return true;}
  case "ccvec": if(i===1)st.vec=true;return pick(i===1,"Change the vector now, while CPR continues: move the pads to the anterior-posterior position.","vecpads","Vector change","After 3 consecutive shocks with the rhythm still shockable, APs and CCPs change the vector: move the pads to the anterior-posterior position during CPR."),true;
  case "ccen": st.energy=Math.max(10,Math.min(200,st.energy+ +t.dataset.d));txSound("click");drawPlayer(`[data-tx="ccen"][data-d="${t.dataset.d}"]`);return true;
  case "ccenv": st.energy=+t.dataset.v;txSound("click");drawPlayer(`[data-tx="ccenv"][data-v="${t.dataset.v}"]`);return true;
  case "cccharge": {const want=ccEnergy(c,st.shocks);
    if(st.energy!==want) return txErr(`${st.energy} J`,c.pop==="paed"?`4 J/kg × ${c.w} kg = ${want} J.`:`${c.device}: ${CC_EN[c.device].join(", ")} J for shocks 1, 2 and 3 onwards. Shock ${st.shocks+1} is ${want} J.`,undefined,{always:true}),true;
    st.charged=true;txSound("alert");drawPlayer('[data-tx="ccshock"]');return true;}
  case "ccshock": st.shocks++;st.charged=false;st.given=[];txSound("snap");txLog(true,"Shock "+st.shocks);st.phase="cpr";drawPlayer();return true;
  case "ccvz": {const p=CC_VEC[st.vk],z=padZ(p,t.dataset.z);if(!z)return true;
    if(!z.ok){st.wrongId=z.id;return txErr(z.label,padWhy(p,z),z.id==="face"?undefined:"Poor pad placement leads to ineffective defibrillation.",{always:true}),true;}
    st.vplaced[p.id]=z.id;st.wrongId=null;st.hint=false;txSound("snap");st.vk++;
    if(st.vk>=CC_VEC.length){st.cyc++;st.given=[];txOk("Pads in the anterior-posterior position before the next rhythm check.",{next:"check"});}else drawPlayer();return true;}
  case "cctx": {const k=t.dataset.k,it=CC_TX.find(q=>q.k===k);if(!it||st.hott.includes(k))return true;
    if(!it.ok) return txErr(it.t,it.f,undefined,{always:true}),true;
    st.hott.push(k);st.txf=it.f;txSound("ok");txLog(true,it.t);drawPlayer(`[data-tx="cctx"][data-k="${k}"]`);return true;}
  case "ccev": {const ev=ccEv(st);if(i!==ev.a) return txErr("Not quite",ev.no[i],undefined,{always:true}),true;
    if(ev.then){txOk(ev.ok,{next:"event2"});return true;}
    st.cyc++;st.given=[];txOk(ev.ok,{next:"check"});return true;}
  case "ccfluid": if(st.fluid>=1000) return txErr("1000 ml given","Trauma arrest: 500–1000 ml normal saline. Adrenaline once at least 500 ml is in.",undefined,{always:true}),true;
    st.fluid+=250;st.log.push("NS 250 ml");txSound("click");drawPlayer('[data-tx="ccfluid"]');return true;
  case "ccadr": {const due=ccDue(c,st).includes("adr");
    if(c.pop==="paed"){const v=+(document.getElementById("ccadrin")||{}).value,want=Math.min(+(c.w*.01).toFixed(2),1);
      if(!due) return txErr("Adrenaline not due",st.lastAdr!=null?"Adrenaline repeats every 4 minutes (every second cycle).":"Shockable paediatric arrest: first adrenaline after 4 minutes of CPR.",undefined,{always:true}),true;
      if(Math.abs(v-want)>0.005) return txErr(`Adrenaline ${v||"blank"} mg`,`0.01 mg/kg × ${c.w} kg = ${want} mg (${(want*10).toFixed(1)} ml of 1:10,000).`,v>want?"A tenfold error with adrenaline in a child can cause dangerous arrhythmias.":undefined,{always:true}),true;
    } else if(!due){
      const why=c.pop==="trauma"?(!ccTxDone(st)||st.fluid<500?`Not yet: treat the reversible causes and give at least 500 ml normal saline first (${st.fluid} ml so far).`:"Adrenaline repeats every 4 minutes (every second cycle)."):st.lastAdr!=null?"Adrenaline repeats every 4 minutes (every second cycle).":"Adult medical shockable arrest: first adrenaline after the third shock.";
      return txErr("Adrenaline not due",why,c.pop==="trauma"&&st.fluid<500?"Adrenaline into an empty circulation won't restore output.":undefined,{always:true,old:c.pop==="trauma"&&st.lastAdr==null?"tarr":undefined}),true;}
    st.given.push("adr");st.lastAdr=st.cyc;st.log.push(c.pop==="paed"?`Adr ${(c.w*.01).toFixed(2)} mg`:"Adr 1 mg");txLog(true,"Adrenaline cycle "+st.cyc);txSound("ok");drawPlayer();return true;}
  case "ccamio": {const d=ccDue(c,st),first=!st.amio1,want=c.pop==="paed"?Math.min(c.w*5,first?300:150):(first?300:150);
    const v=c.pop==="paed"?+(document.getElementById("ccamin")||{}).value:+t.dataset.v;
    if(!d.includes("amio1")&&!d.includes("amio2")) return txErr("Amiodarone not due",first?"First amiodarone is after the third shock.":st.amio2?"Both amiodarone doses have been given.":"The second amiodarone dose is after the fifth shock.",undefined,{always:true}),true;
    if(v!==want) return txErr(`Amiodarone ${v||"blank"} mg`,c.pop==="paed"?`5 mg/kg × ${c.w} kg = ${c.w*5} mg (max ${first?300:150} mg).`:first?"First dose after the third shock: 300 mg.":"Second dose after the fifth shock: 150 mg.",undefined,{always:true}),true;
    if(first){st.amio1=true;st.given.push("amio1");}else{st.amio2=true;st.given.push("amio2");}st.log.push(`Amio ${v} mg`);txLog(true,"Amiodarone "+v);txSound("ok");drawPlayer();return true;}
  case "cccont": {const d=ccDue(c,st);
    if(c.pop==="trauma"&&st.cyc===1&&(!ccTxDone(st)||st.fluid<500)) return txErr("Reversible causes not treated",`${ccTxDone(st)?"":"Treat every reversible cause this patient has. "}Give at least 500 ml normal saline (${st.fluid} ml so far) during this cycle.`,"Uncorrected reversible causes mean CPR alone won't restore circulation.",{always:true}),true;
    if(d.length) return txErr("Drug due",`Due now: ${d.map(x=>({adr:"adrenaline",amio1:"amiodarone (first dose)",amio2:"amiodarone (second dose)"}[x])).join(" and ")}.`,undefined,{always:true}),true;
    if(c.pop!=="paed"&&st.shocks>=3&&!st.vec){st.phase="vector";txSound("click");drawPlayer();return true;}
    const ek=c.ev&&c.ev[st.cyc];if(ek&&!st.evd[st.cyc]){st.evd[st.cyc]=1;st.evk=ek;st.phase="event";txSound("alert");drawPlayer();return true;}
    st.cyc++;st.given=[];st.phase="check";txSound("click");drawPlayer();return true;}
  case "ccfi": {const S2=[0,1,2,3,4,5,6,7,9,12,15,25],k=S2.indexOf(st.fi)+ +t.dataset.d;if(k<0||k>=S2.length)return true;st.fi=S2[k];txSound("click");drawPlayer(`[data-tx="ccfi"][data-d="${t.dataset.d}"]`);return true;}
  case "ccspo": {const s2=st.spo;if(s2>=94&&s2<=98)txOk(`SpO₂ ${s2}%: within 94–98%. Avoid hyperoxaemia after ROSC.`,{next:"bp"});else txErr(`SpO₂ ${s2}%`,s2>98?"Too high. Titrate oxygen down to 94–98%; prolonged 100% is hyperoxaemia.":"Too low. Titrate oxygen up to 94–98%.",undefined,{always:true,old:s2>98?"spo2":undefined});return true;}
  case "ccbp": return pick(i===0,c.pop==="paed"?"10 ml/kg fluid boluses as required, titrated to the age-based SBP target.":"250 ml boluses to SBP >90 / MAP >65, reassessing after each.","co2","Fluid",c.pop==="paed"?(i===1?`The SBP target for ${c.age} year${c.age>1?"s":""} is (age × 2) + 70 = ${c.age*2+70} mmHg. 66 is below it.`:"Give a fluid bolus first. An adrenaline infusion is only considered if vasopressor support is still needed."):(i===1?"Give 250 ml boluses and reassess. Avoid overload.":"SBP 82 is below the >90 mmHg target.")),true;
  case "ccco2": return pick(i===1,"A high EtCO₂ is expected after ROSC. Don't try to normalise it on scene, and don't hyperventilate: use tidal volumes for ideal body weight.",P.call&&clKid()?"gl":c.pop==="adult"||P.call?"dest":"END","Ventilation","Don't try to normalise EtCO₂ before hospital; it is corrected over time in hospital. Use tidal volumes for ideal body weight and don't hyperventilate."),true;
  case "ccdest": return pick(i===1,"Avoid rapid movement for up to 10 minutes after ROSC, as it can cause re-arrest. A STEMI goes to a PCI facility, with hospital prenotification.","END","Plan",i===0?"A STEMI needs a facility for PCI, and moving him straight away risks re-arrest.":"Avoid rapid movement for up to 10 minutes after ROSC, and prenotify before arrival, not on arrival."),true;
  case "ccicey": {const yes=c.pop==="adult";return pick(i===(yes?0:1),yes?"Comatose adult after a medical arrest: start ice-pack cooling.":"Ice-pack cooling is only for comatose adults after a medical arrest. Monitor temperature and avoid hyperthermia.",yes?"place":"END","Cooling",yes?"This is a comatose adult after a medical arrest, so ice-pack cooling applies.":`Not for this patient (${c.pop==="paed"?"paediatric":"trauma"} arrest).`),true;}
  case "ccicez": {const z=ICEZ.find(x=>x.id===t.dataset.z);if(!z.ok){st.wrongId=z.id;return txErr(z.label,"Place the ice packs in the axillae and groin.",undefined,{always:true}),true;}
    st.wrongId=null;st.ice.push(z.id);txSound("snap");if(st.ice.length===3)txOk("Ice packs in both axillae and the groin.",{next:"temp"});else drawPlayer();return true;}
  case "cctemp": return pick(i===0,"Don't let the temperature fall below 33 °C, and update the hospital on the cooling measures.","END","Temperature",i===1?"Temperature must not fall below 33 °C.":"Ice packs go to the axillae and groin, and cooling should now be reduced, not increased.","Over-cooling below 33 °C risks arrhythmias and bleeding."),true;
  /* SMR */
  case "smrb": {const ok=(t.dataset.v==="keep")!==c.conscious;return pick(ok,c.conscious?"Remove the board once she's on the stretcher, particularly as it's causing distress.":"Keep the unconscious trauma patient on the combi-carrier.","blocks","Combi-carrier",c.conscious?"The combi-carrier is mainly an extrication and carrying device. Consider removing it on the stretcher.":"Unconscious trauma patients should be kept on the combi-carrier.",undefined,c.conscious?"combi":undefined),true;}
  case "smrh": return pick(t.dataset.v==="1","Head blocks always, on the board or the stretcher.","secure","Head blocks","Head blocks should be applied whether on the board or the stretcher."),true;
  case "smrs": return pick(i===0,c.conscious?"Off the board: secure with the stretcher straps.":"On the board: spider harness, plus the board secured with the stretcher straps.",c.conscious?"angle":"END","Securing",c.conscious?"Patients on the stretcher without the board are secured with the stretcher straps.":"On the board, use the spider harness and secure it to the stretcher with the stretcher straps."),true;
  case "smra": st.ang=Math.max(0,Math.min(60,st.ang+ +t.dataset.d));txSound("click");drawPlayer(`[data-tx="smra"][data-d="${t.dataset.d}"]`);return true;
  case "smrok": return pick(st.ang>0&&st.ang<=30,`${st.ang}°: within the 30° limit while maintaining SMR.`,"END",`${st.ang}°`,st.ang===0?"She's distressed lying flat. The stretcher may be raised, up to 30°.":"No more than 30° while maintaining SMR."),true;
  }
  return false;
}
TXS.ccrosc.foot=st=>st.phase==="o2"?`<button class="btn wide" data-tx="ccspo">Confirm oxygen</button>`:"";

/* ====================== solo-run results ====================== */
const RX_RUNS={
 nbr:{title:"Newborn resuscitation: solo run",stages:[["nrgo","Flowchart decisions","nr-g"],["nrkit","Kit","nr-g"],["nrcord","Cord & airway","nr-g"],["nrset","BVM set-up","nr-g"],["nrbreath","Inflation breaths","nr-g"],["nrhr","Heart rate","nr-g"],["nrcomp","Compressions","nr-g"],["nrmon","Reassess","nr-g"],["nrglu","Glucose","nr-g"],["nrxtra","Fluids & parents","nr-g"]]},
 code:{title:"Code clock: solo run",stages:[["ccpads","Pads on","cl-1"],["ccloop","Rhythm checks & drugs","cl-1"],["ccrosc","ROSC care","cl-1"],["ccice","Cooling","cl-1"]]}
};
function rxRunResult(kind){
  const ev=P.txEvents||[],R=RX_RUNS[kind],rows=R.stages.filter(([k])=>P.l.steps.some(s=>s.stage===k&&!s.hide)).map(([k,t,l])=>{const e=ev.filter(x=>!x.ok&&x.stage===k);const h=(P.thHints&&P.thHints[k])||0;return {k,title:t,lesson:kind==="code"&&P.rxc&&(P.rxc.pop==="paed"&&/pads|loop/.test(k)?"cl-2":P.rxc.pop==="trauma"&&k==="ccloop"&&"cc-4")||l,earlier:!!P.only&&!P.only.includes(k),errors:e.length,hints:h,choices:[...new Set(e.map(x=>x.text))]};});
  return {kind,rows,first:rows.filter(r=>!r.errors&&!r.hints).length,errors:rows.reduce((n,r)=>n+r.errors,0),hints:rows.reduce((n,r)=>n+r.hints,0),time:Math.round((Date.now()-P.t0)/1000),label:P.rxc&&P.rxc.label};
}
function rxRunEnd(){
  const R=P.rxRes,good=R.first===R.rows.length;
  return `<div></div><div class="p-body"><div class="done wide">
   <div class="mate big"><img src="${TXM((good?"avatar-celebrate":"avatar-happy")+"-half.webp")}" alt="Crew mate" width="150"><div class="bubble"><p><b>${good?"Clean run.":"Your learning summary."}</b> ${good?(R.rows.length>1?"Every stage first":"Right first")+" time, without hints.":"Review the stages that needed another attempt or a hint."}</p></div></div>
   ${soloGate()}<span class="label">${RX_RUNS[R.kind].title}${R.label?" · "+R.label:""} · ${txFmt(R.time)}</span><h1 style="font-size:2rem">${R.rows.length>1?`${R.first} / ${R.rows.length} stages first attempt`:good?"Right first time":"Not yet right first time"}</h1>
   <div class="tiles"><div class="tile"><b style="color:var(--good)">${R.first}</b><span>Without retries or hints</span></div><div class="tile"><b style="color:${R.errors?"var(--bad)":"var(--ink)"}">${R.errors}</b><span>Errors</span></div><div class="tile"><b style="color:var(--sun)">${R.hints}</b><span>Hints</span></div></div>
   <div class="res">${R.rows.map(r=>`<div class="resrow"><b>${r.title}</b><small class="${r.errors||r.hints?"no":"ok"}">${r.errors?r.errors+" error"+(r.errors>1?"s":""):""}${r.errors&&r.hints?" · ":""}${r.hints?r.hints+" hint"+(r.hints>1?"s":""):""}${!r.errors&&!r.hints?r.earlier?"Cleared earlier":"First attempt":""}</small>${r.choices.length?`<p class="note" style="grid-column:1/-1;margin:0">To review: ${r.choices.join("; ")}.</p>`:""}${r.errors||r.hints?`<div class="revisit"><button class="btn ghost sm" data-revisit="${r.lesson}" data-step="${r.lesson==="cl-1"?0:Math.max(0,lessonById(r.lesson).l.steps.findIndex(s=>s.stage===r.k||s.key===r.k))}">Revisit: ${lessonById(r.lesson).l.title}</button></div>`:""}</div>`).join("")}</div>
   ${R.kind==="nbr"?`<div class="res"><div class="resrow" style="display:block"><b>Your timeline</b>${nbDebHTML()}</div></div>`:""}
   ${R.kind==="nbr"?`<div class="res"><div class="resrow" style="display:block"><b>Your route on the flowchart</b><div style="margin-top:10px">${nbFlowHTML({done:P.nbPath||[]})}</div></div></div>`:""}
  </div></div>
  <div class="p-foot"><div class="foot-in"><div class="foot-btns">${soloBtns(`<button class="btn ghost" data-act="retake">Run again</button>${finishBtns()}`)}</div></div></div>`;
}
function rxTop(s){
  const c=rxCase(s),k=P.l.scene;
  if(["nrintro","rhythm"].includes(s.stage)) return "";
  if(P.call) return s.stage==="clbrief"?"":`<div class="pt"><div class="pt-id"><b>${clK().pt.name}, ${clK().pt.age}</b><span>${clK().pt.type}${P.call.wt?" · "+clK().w+" kg":""}</span></div>${P.call.clk?`<div class="pt-v"><span>Clock <b id="cltop">${txFmt(P.call.t)}</b></span></div>`:""}</div>`;
  if(k==="nbr") return `<div class="pt"><div class="pt-id"><b>Newborn</b><span>${c.gest} weeks · ${c.weight} kg</span></div><div class="pt-v">${P.nbT!=null?`<span class="nbclk" title="Time since birth">Age <b>${txFmt(P.nbT)}</b></span>`:""}<span>${c.gest<37?"Preterm":"Term"}</span><span>O₂ start <b>${nbO2(c)===21?"room air":"30%"}</b></span></div></div>`;
  if(k==="code") return `<div class="pt"><div class="pt-id"><b>${c.label.split(" · ")[0]}</b><span>${c.label.split(" · ").slice(1).join(" · ")}</span></div><div class="pt-v"><span>${c.pop==="paed"?"Actual weight <b>"+c.w+" kg</b>":"Monitor <b>"+c.device+"</b>"}</span></div></div>`;
  return `<div class="pt"><div class="pt-id"><b>${c.conscious?"Woman":"Motorcyclist"}</b><span>${c.conscious?"GCS 15 · neck pain":"GCS 6 · unconscious"}</span></div><div class="pt-v"><span>SMR</span></div></div>`;
}

function txTurn(st){st.turns++;txSound("slosh");const t=document.getElementById("txturns");if(t)t.textContent=st.turns;const s=document.getElementById("txstreak");if(s)s.style.opacity=Math.max(0,1-st.turns/3);}
function txBindHold(btn,done){
  let timer=null,t0=0;const ring=btn.querySelector(".ring circle");
  const stop=()=>{if(timer){cancelAnimationFrame(timer);timer=null;}if(ring)ring.style.strokeDashoffset="107";};
  const start=e=>{if(e)e.preventDefault();if(timer)return;t0=performance.now();const step=n=>{const k=Math.min(1,(n-t0)/800);if(ring)ring.style.strokeDashoffset=String(107*(1-k));if(k>=1){timer=null;done();}else timer=requestAnimationFrame(step);};timer=requestAnimationFrame(step);};
  btn.addEventListener("pointerdown",start);["pointerup","pointerleave","pointercancel"].forEach(k=>btn.addEventListener(k,stop));
  btn.addEventListener("keydown",e=>{if((e.key===" "||e.key==="Enter")&&!e.repeat)start(e);});btn.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")stop();});
}

/* ---------- actions ---------- */
// a tap never waits for the voice (user, 2026-12-30): "Continue" / "Try again" everywhere, and every decision in a call, stop the line being read, so that it can't run on over the next screen. Simple taps (menus, settings, the update card) leave it
const TX_KEEP=["updok","hint","sound","chart","chart-close","case","noop","cltg","clpace","clview","clpanel","lpen","ccfi","clrej"];
function txClick(t){
  const s=P.steps[P.i],st=P.sx,c=txCaseFor(s),a=t.dataset.tx,i=t.dataset.i!==undefined?+t.dataset.i:null;
  P.txT=t; // what was tapped (clDbt in call.js)
  if(a==="cont"||a==="dismiss"||(P.call||st.ry)&&!(st.fb&&!st.fb.ok)&&!TX_KEEP.includes(a)) txHush();
  else if(!P.call){const ph=st.phase,n=txSaid;setTimeout(()=>{if(txSaid===n&&(!P||P.sx!==st||st.phase!==ph))txHush();},0);} // the tap opened another screen: the line of the one before stops (user, 2027-01-01)
  if(a==="updok"){updClose();return;}
  if(a==="cont"){if(P.upd&&!P.updOn){P.updOn=true;txSound("click");drawPlayer();return;}const f=st.fb;st.fb=null;st.mood=st.guide?st.guide[st.guide.length-1][0]:"neutral";txGo(f.next);return;}
  if(a==="dismiss"){st.fb=null;st.mood=st.guide?st.guide[st.guide.length-1][0]:"neutral";drawPlayer();return;}
  if(a==="hint"){if(P.call)P.call.consoleOpen=false;st.hint=!st.hint;if(st.hint&&st.tag){const k=st.tag+":"+st.phase;P.thHintKeys=P.thHintKeys||{};if(!P.thHintKeys[k]){P.thHintKeys[k]=1;P.thHints=P.thHints||{};P.thHints[st.tag]=(P.thHints[st.tag]||0)+1;}}drawPlayer('[data-tx="hint"]');return;}
  if(a==="sound"){S.txSound=!txSoundOn();save();if(!txSoundOn())txHush();drawPlayer('[data-tx="sound"]');return;}
  if(a==="chart"){P.chartOpen=!P.chartOpen;drawPlayer(P.chartOpen?'[data-tx="chart-close"]':'[data-tx="chart"]');if(P.chartOpen)setTimeout(()=>{const e=document.querySelector(".sheet .nbb.cur");if(e)e.scrollIntoView({block:"center"});},60);return;}
  if(a==="chart-close"){P.chartOpen=false;drawPlayer('[data-tx="chart"]');return;}
  if(a==="case"){P.caseOpen=!P.caseOpen;drawPlayer('[data-tx="case"]');return;}
  if(a==="intr"){const q=TX_INTERRUPT[P.intr.i];const ok=i===q.a;P.intr=null;if(ok){txLog(true,"Interruption handled");txSound("ok");drawPlayer();}else{txErr("Interruption answered incorrectly",`The right answer was: ${q.opts[q.a]}.`);}return;}
  if(st.fb&&!st.fb.ok&&a!=="dismiss")return;
  if(st.step&&thClick(t,st))return;
  if(st.rx&&rxClick(t,st))return;
  if(st.ry&&ryClick(t,st))return;
  if(P.call&&clClick(t,st))return;
  switch(a){
   case "intro-go": nextStep(); return;
   case "kit": { const id=t.dataset.id;st.sel=st.sel.includes(id)?st.sel.filter(x=>x!==id):[...st.sel,id];txSound("click");drawPlayer(`[data-id="${id}"]`);return; }
   case "kit-confirm": { const miss=TX_KIT.filter(k=>k.ok&&!st.sel.includes(k.id)),extra=TX_KIT.filter(k=>!k.ok&&st.sel.includes(k.id));
     if(!miss.length&&!extra.length){txOk("Correct equipment selected.",{next:"END"});return;}
     const out=extra.map(k=>TX_KITWHY[k.id]).find(Boolean)||(miss.some(k=>k.id==="sharps")?"Without a sharps container the ampoule glass and needle have nowhere safe to go on scene.":undefined);
     txErr("Equipment selection error",`${miss.length?"Missing: "+miss.map(k=>k.name).join(", ")+". ":""}${extra.length?"Not required: "+extra.map(k=>k.name).join(", ")+".":""}`,out);return; }
   case "row": { const id=t.dataset.row,inf=c.ageMonths!==undefined,want=inf?"0":String(c.row.age);
     if(id===want){txSound("click");st.row=id;st.rowMsg=inf?"0–12 months row: estimate the weight with the formula.":`${c.row.age}-year row: ${c.row.weight} kg`;st.phase="calc";txLog(true,"Found the chart row");drawPlayer('[data-txin]');}
     else{const r=id==="0"?null:TX_CHART.find(x=>String(x.age)===id);txErr("Wrong chart row",`${c.name} is ${c.ageLabel}. Use the ${inf?"0–12 months":c.row.age+"-year"} row.`,r?txNs(r.dose,c.row.dose):`Using the infant formula for a ${c.row.age}-year-old gives the wrong weight and dose.`);}
     return; }
   case "dose-check": { const h=c.row,x=h.weight*15,v=st.vals,inf=c.ageMonths!==undefined,list=[];
     if(inf&&!txKn(v.w,h.weight))list.push(`weight = (${c.ageMonths} × 0.5) + 4 = ${h.weight} kg`);
     const okD=txKn(v.d,h.dose,2)||txKn(v.d,x,2),okV=txKn(v.v,h.volume)||txKn(v.v,x/10);
     if(!okD)list.push(`dose = ${h.weight} kg × 15 mg/kg = ${h.dose} mg`);if(!okV)list.push(`volume = dose ÷ 10 mg/mL = ${h.volume} mL`);
     if(c.large&&!txKn(v.o,h.drawOut||0))list.push(`draw out and discard ${h.drawOut} mL (from the chart)`);
     if(!list.length){txOk(`Dose calculated: ${h.dose} mg = ${h.volume} mL.`,{next:"END"});return;}
     const out=!okD&&Number(v.d)>0?txNs(Number(v.d),h.dose):!okV&&Number(v.v)>0?txNs(Number(v.v)*10,h.dose):undefined;
     txErr("Dose calculation error",`Check: ${list.join("; ")}.`,out);return; }
   case "next": { const o=st.next[i];
     if(o.ok){st.v=0;txOk("Correct: draw out 10 mL of NSS before adding TXA.",{next:"draw"});} else txErr("Incorrect next action","Draw out 10 mL of NSS first to make room for the 10 mL of TXA.",o.outcome);return; }
   case "fine": st.fine=!st.fine;drawPlayer('[data-tx="fine"]');return;
   case "nudge": { txSetV(st.v+Number(t.dataset.d),st.key==="drawup"&&st.phase==="draw"?Math.min(10,(10-st.rem[0]-st.rem[1])+st.rem[st.amp]):undefined);st.vr=st.v;return; }
   case "room-confirm": { if(Math.abs(st.v-10)<.05) txOk("Drew out 10 mL NSS from the bag with the 50 mL syringe.",{next:"discard"});
     else txErr("Wrong volume drawn out","Draw out exactly 10 mL of NSS from the 100 mL bag.",`With ${st.v.toFixed(1)} mL removed, the bag would end up at about ${(1000/(100-st.v)).toFixed(1)} mg/mL instead of 10 mg/mL once the TXA is added.`);return; }
   case "disc": { const o=st.disc[i]; if(o.ok) txOk("Discarded the 10 mL NSS drawn from the bag. The bag now holds 90 mL.",{next:"END"}); else txErr("Drawn NSS not discarded","The 10 mL of NSS drawn out must be discarded.",o.outcome);return; }
   case "open-first": txErr("Opened ampoules before double-checking","Always double-check the drug name, concentration, clarity and expiry with a colleague before opening.","An unchecked ampoule could be the wrong drug, cloudy or out of date — and once snapped open it cannot be returned.");return;
   case "dq-start": txSound("click");st.phase="dq";drawPlayer('[data-tx="dq"]');return;
   case "dq": { const o=st.dq[i]; if(o.ok){txSound("click");st.phase="video";drawPlayer("#txvid");} else txErr("Expected the wrong double-check read-back",o.why,o.outcome);return; }
   case "chk": { const k=t.dataset.k;if(!st.chk)st.chk={};if(!st.chk[k]){st.chk[k]=true;txSound("click");}st.watched=TX_AMPCHK.every(x=>st.chk[x.k]);drawPlayer(`[data-tx="chk"][data-k="${k}"]`);return; }
   case "vidshow": st.vid=!st.vid;drawPlayer('[data-tx="vidshow"]');return;
   case "vid-ok": if(st.watched) txOk("Medication double-checked: name, concentration, clarity and expiry.",{next:"snap"});return;
   case "snap-done": txOk("Opened both TXA ampoules.",{quiet:true,next:"draw"});return;
   case "amp2": st.amp=1;txSound("click");drawPlayer("#txrig");return;
   case "draw-confirm": if(st.v>=10) txOk("Drew up both 5 mL ampoules: 1 g TXA (10 mL).",{next:"inject"});return;
   case "inj": { const o=st.inj[i]; if(o.ok){st.v=10;st.vr=10;st.confirmLabel=()=>"Continue to labelling";st.confirmDisabled=v=>v>.05;} if(o.ok) txOk("Correct: inject all 10 mL (1 g) of TXA into the 90 mL bag via its medication port, making 100 mL.",{next:"push"});
     else txErr("Incorrect action after drawing TXA","Add all 10 mL of TXA to the 90 mL normal saline bag via its medication port to make 100 mL total, then label it immediately.",o.outcome);return; }
   case "inj-done": if(st.v<=.05) txOk("Added 1 g TXA to the bag: 1 g in 100 mL (10 mg/mL).",{quiet:true,next:"END"});return;
   case "now": { const d=new Date(),p=x=>String(x).padStart(2,"0");st.vals.date=`${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`;st.vals.time=`${p(d.getHours())}:${p(d.getMinutes())}`;drawPlayer('[data-tx="now"]');return; }
   case "label-confirm": { const bad=TX_LABEL.filter(f=>{const want=f.ans(c),got=String(st.vals[f.key]??"").trim();return want instanceof RegExp?!want.test(got):(got===""||Math.abs(parseFloat(got)-want)>.01);}).map(f=>f.name+(f.unit?` (${f.unit})`:""));
     if(bad.length){txErr("Incomplete or incorrect label",`Check: ${[...new Set(bad)].join(", ")}.`,"An incomplete label makes the bag an unknown drug to the next person who picks it up.");return;}
     P.lab={...st.vals};if(P.txMode==="guided"){S.txLabel={...st.vals};save();}
     txLog(true,"Label completed");txSound("click");st.phase="attach";drawPlayer();return; }
   case "turn": txTurn(st);return;
   case "mix-done": if(st.turns>=3) txOk("Mixed the bag gently.",{next:"END"}); else txErr("Inadequate mixing","Turn the bag slowly at least 3 times to mix.","If the TXA is not mixed through, the first millilitres drawn may be much stronger or weaker than 10 mg/mL.");return;
   case "give-confirm": { const r=c.row,C=c.large?r.drawOut:r.volume,v=st.v;
     if(Math.abs(v-C)<.6) txOk(c.large?`Drew out and discarded ${C} mL. The remaining volume is given.`:`Drew up ${r.volume} mL (${r.dose} mg).`,{next:"rate"});
     else{const j=c.large?(90-v)*10:v*10;txErr("Wrong volume drawn",c.large?`For ${r.age} years draw out ${r.drawOut} mL (chart), leaving ${r.volume} mL to give.`:`${r.dose} mg ÷ 10 mg/mL = ${r.volume} mL.`,j>0?txNs(j,r.dose):undefined);}
     return; }
   case "rate": { const n=+t.dataset.n; if(n===10) txOk("Rate set: over 10 minutes.",{quiet:true,next:"infuse"}); else txErr("Incorrect administration rate","TXA is given slowly over 10 minutes.",TX_RATE[n]);return; }
   case "infq": { const n=[1,10,60][i]; if(n===10) txOk("Rate held at 10 minutes. TXA is given slowly, even when asked to speed up.",{next:"doc"}); else txErr("Incorrect administration rate","TXA is given slowly over 10 minutes.",TX_RATE[n]);return; }
   case "inf-run": st.run=!st.run;txInfTimer(st,c);drawPlayer('[data-tx="inf-run"]');return;
   case "inf-speed": st.speed=st.speed===1?30:1;drawPlayer('[data-tx="inf-speed"]');return;
   case "time-now": { const d=new Date();st.time=d.toTimeString().slice(0,5);drawPlayer('[data-tx="doc"]');return; }
   case "doc": if(String(st.time).trim()) txOk(`Gave ${c.row.dose} mg over 10 minutes, documented at ${st.time}.`,{next:"END"});
     else txErr("Administration not documented","Document the time administered.","Without a recorded time the receiving team cannot tell when TXA was given, risking a duplicate dose.");return;
   case "bin": { const b=TX_BINS.find(x=>x.id===t.dataset.id),w=t.dataset.w;
     if((w==="sharps")!==b.sharp){txErr(`${b.name} in wrong bin`,b.sharp?`${b.name} must go in the sharps bin.`:"Non-sharp packaging goes in general waste.",b.sharp?`${b.name} in the general bag can cut or stab a crew mate or cleaner — a sharps injury needs urgent follow-up.`:undefined);return;}
     st.done.push({id:b.id,where:w});txSound(w==="sharps"?"bin":"click");
     if(st.done.length===TX_BINS.length) txOk("Equipment disposed of correctly.",{next:"END"}); else drawPlayer('.binitem:not(.on) .btn');return; }
  }
}
function txInfTimer(st,c){
  clearInterval(P.infT);
  if(!st.run)return;
  P.infT=setInterval(()=>{ if(!P||P.sx!==st){clearInterval(P&&P.infT);return;}
    st.left=Math.max(0,st.left-st.speed);const give=c.row.volume,del=Math.round(give*(1-st.left/600)*10)/10;
    const a=document.getElementById("txclockbig");if(a)a.textContent=txFmt(st.left);
    const d=document.getElementById("txdel");if(d)d.textContent=`Delivered ${del} / ${give} mL (${Math.round(del*10)} mg)`;
    const b=document.getElementById("txinfbar");if(b)b.style.width=(1-st.left/600)*100+"%";
    if(st.left<=0){clearInterval(P.infT);st.run=false;txSound("alert");st.phase="doc";drawPlayer('[data-txin="time"]');}
  },1000);
}
function txInput(el){
  const st=P&&P.sx;if(!st)return;const k=el.dataset.txin;
  if(k.startsWith("lab:")){const f=k.slice(4);st.vals[f]=el.value;const sp=document.getElementById("txlab-"+f);if(sp)sp.textContent=el.value;return;}
  if(k==="time"){st.time=el.value;return;}
  st.vals[k]=el.value;
}

/* ---------- shell: top bar, body, footer ---------- */
function txTopHTML(s){
  const st=P.sx,c=txCaseFor(s),phases=TXS[s.stage].phases,pi=Math.max(0,phases.indexOf(st.phase));
  const pct=((P.i+pi/phases.length)/P.steps.length)*100,run=P.txMode!=="guided",el=Math.round((Date.now()-P.t0)/1000);
  const thermo=P.l.scene==="thermo";
  const label=P.l.txRun?`${TX_STAGE_NAMES[s.stage]||"Briefing"}`:P.l.thRun?`${P.i+1}/${P.steps.length}`:`${P.i+1}/${P.steps.length}`;
  const showPt=s.stage!=="intro"&&s.stage!=="thintro"&&!(s.stage==="tray"&&P.sx&&P.sx.brief);
  return `<div class="p-top scene-top"><button class="x" data-act="close" aria-label="Close">${I.x}</button>
   <div class="bar" role="progressbar" aria-label="Progress" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
   <span class="count">${label}</span>
   ${run?`<span class="clock ${P.txMode==="pressure"&&el>TX_TARGET?"over":""}" id="txclock">${txFmt(el)}${P.txMode==="pressure"?" / "+txFmt(TX_TARGET):""}</span>`:""}
   ${P.l.scene!==true?"":`<button class="tbtn" data-tx="chart" aria-label="Dose chart">${I.book}</button>`}
   <button class="tbtn" data-tx="sound" aria-pressed="${txSoundOn()}" aria-label="${txSoundOn()?"Mute sound and voice":"Turn on sound and voice"}">${txSoundOn()?I.sound:I.mute}</button></div>
   ${["nbr","code","smr"].includes(P.l.scene)?rxTop(s):showPt&&thermo?`<div class="pt"><div class="pt-id"><b>Newborn</b><span>term · just born</span></div><div class="pt-v"><span class="tmp">Temp <b>${P.thTemp?P.thTemp.toFixed(1)+" °C":"not yet measured"}</b></span><span>Target <b>${P.thTemp?"36.5–37.5 °C":"—"}</b></span></div></div>`:showPt?`<div class="pt"><div class="pt-id"><b>${c.name}</b><span>${c.ageLabel}</span></div><div class="pt-v"><span class="hr"><i class="beat" style="animation-duration:${(60/c.hr).toFixed(2)}s"></i>${c.hr}</span><span>SBP <b>${c.sbp}</b></span><span>GCS <b>${c.gcs}</b></span></div><button class="pt-more" data-tx="case" aria-expanded="${!!P.caseOpen}">Case</button></div>
   ${P.caseOpen?`<div class="pt-case"><p><b>Mechanism:</b> ${c.mechanism}</p><p><b>Findings:</b> ${c.findings}</p><p><b>Time since injury:</b> ${c.injuryMins} min · <b>Allergies:</b> ${c.allergy}</p></div>`:""}`:""}`;
}
function txBody(s){
  const st=txSx(s),c=txCaseFor(s),hint=TXS[s.stage].hint?(cc=>TXS[s.stage].hint(cc,st)):(P.txMode==="guided"&&TX_HINT[s.stage]);
  const h=typeof hint==="function"?hint(c):hint;
  const strip=P.l.scene==="nbr"?nbStrip(s,st,c)+nbMonHTML(s,st,c):"";
  // phones: in the code clock the crew mate's opening message goes after the first step, so the answers stay in view
  if(st.ph0===undefined)st.ph0=st.phase;const past=P.l.scene==="code"&&PHONE()&&(st.phase!==st.ph0||st.cyc>1||st.k>0);
  return `${strip}${s.stage!=="intro"&&!past?txGuideHTML(st):""}${st.hint&&h?`<div class="info hintbox"><b>Hint:</b> ${h}</div>`:""}${TXS[s.stage].body(st,c)}`;
}
function txFoot(s){
  const st=P.sx;
  if(st.fb&&st.fb.ok) return `<div class="fb"><h3>${I.check.replace('<svg','<svg width="22" height="22"')} Correct</h3><p>${st.fb.msg}</p></div><button class="btn good wide" data-tx="cont">Continue</button>`;
  if(s.stage==="tray"&&st.brief) return "";
  if(st.fb) return `<div class="fb"><h3>${Object.values(PAD_OFF).some(z=>z.label===st.fb.title)?st.fb.title:"Not quite"}</h3><p>${st.fb.msg}</p>${st.fb.outcome?`<p class="conseq"><b>If this happened on scene:</b> ${st.fb.outcome}</p>`:""}${oldHTML(st.fb.old)}${st.fb.src?`<div class="src">Source: ${st.fb.src}</div>`:""}</div><button class="btn bad wide" data-tx="dismiss">Try again</button>`;
  const hint=!(P.call&&P.call.hard)&&!(gdOn()&&(st.phase==="arrive"&&!st.conf||st.phase==="cpr"))&&(TXS[s.stage].hint||(P.txMode==="guided"&&TX_HINT[s.stage]))&&s.stage!=="intro"&&s.stage!=="thintro"&&!["process","bvmp","vent5","radio","reach","packet","padrev","padwhy","evsee","evchk","evres","lift"].includes(st.phase)&&!(st.phase==="vecpads"&&st.vk>=CC_VEC.length)&&!(st.tag==="clbrief"&&st.phase==="call")&&!(st.ry&&(st.q===5||st.phase==="intro"));
  const main=TXS[s.stage].foot?TXS[s.stage].foot(st,txCaseFor(s)):"";
  if(!main&&!hint&&st.tag==="cllive"&&CL_EVW.includes(st.phase)) return `<p class="note" style="text-align:center;margin:0">${st.phase==="evchk"?"Pulse check in progress.":"Watch the patient."}</p>`;
  if(!main&&!hint) return `<p class="note" style="text-align:center;margin:0">${P.txMode==="guided"?"Choose an option above.":"Work through the task above."}</p>`;
  return `<div class="foot-btns">${hint?`<button class="btn ghost" data-tx="hint" aria-pressed="${st.hint}" style="flex:0 0 auto;min-width:0">Hint</button>`:""}${main}</div>`;
}
function txOverlays(s){
  let o=P.call&&P.call.lst?clLogHTML():"";
  if(P.chartOpen&&P.l.scene==="nbr"){const a=nbAt(s.stage,P.sx&&P.sx.phase,txCaseFor(s))||{};o+=`<div class="sheet" role="dialog" aria-label="Flowchart"><div class="sheet-in"><div class="section-head"><h2 style="font-size:1.2rem">Newborn resuscitation flowchart</h2><button class="btn ghost sm" data-tx="chart-close">Close</button></div>${nbFlowHTML({cur:a.id})}</div></div>`;}
  else if(P.chartOpen) o+=`<div class="sheet" role="dialog" aria-label="Dose chart"><div class="sheet-in"><div class="section-head"><h2 style="font-size:1.2rem">Dose chart</h2><button class="btn ghost sm" data-tx="chart-close">Close</button></div><div class="visual">${V.txachart}</div></div></div>`;
  if(P.intr){const q=TX_INTERRUPT[P.intr.i];o+=`<div class="sheet" role="alertdialog" aria-label="Interruption"><div class="sheet-in"><div class="mate"><img src="${txBust("urgent")}" alt="" width="64" height="64"><div class="bubble"><p><b>Interruption</b></p><p>${q.q}</p></div></div><div class="opts">${q.opts.map((x,i)=>`<button class="opt" data-tx="intr" data-i="${i}"><span class="k">${String.fromCharCode(65+i)}</span>${x}</button>`).join("")}</div></div></div>`;}
  return o;
}
function txAfter(s){ nbMediaMount(); const st=P.sx; TXS[s.stage].after&&TXS[s.stage].after(st,txCaseFor(s)); }
function txStartRunTimer(){
  clearInterval(P.tick);
  if(P.txMode==="guided")return;
  P.lastIntr=Date.now();P.intrIdx=0;
  P.tick=setInterval(()=>{ if(!P||!P.l||(!P.l.txRun&&!P.l.rxRun)){clearInterval(P&&P.tick);return;}
    const el=Math.round((Date.now()-P.t0)/1000),ck=document.getElementById("txclock");
    if(ck){ck.textContent=txFmt(el)+(P.txMode==="pressure"?" / "+txFmt(TX_TARGET):"");ck.classList.toggle("over",P.txMode==="pressure"&&el>TX_TARGET);}
    if(P.l.txRun&&P.txMode==="pressure"&&!P.intr&&P.status!=="complete"&&P.sx&&!P.sx.fb&&P.intrIdx<TX_INTERRUPT.length&&Date.now()-P.lastIntr>45000){
      P.intr={i:P.intrIdx++};P.lastIntr=Date.now();txSound("alert");drawPlayer('[data-tx="intr"]');}
  },1000);
}
function txRunResult(){
  const ev=P.txEvents||[],errs=ev.filter(e=>!e.ok),time=Math.round((Date.now()-P.t0)/1000);
  const over=P.txMode==="pressure"&&time>TX_TARGET,score=Math.max(0,100-errs.length*10-(over?10:0));
  const byStage=Object.keys(TX_STAGE_NAMES).filter(k=>!(k==="equip"&&P.steps.some(x=>x.stage==="tray"))).map(k=>({k,name:TX_STAGE_NAMES[k],n:errs.filter(e=>e.stage===k).length}));
  const tech=TX_TECH.map(([n,re])=>({n,ok:!errs.some(e=>re.test(e.text))}));
  return {score,time,over,errs,byStage,tech,comp:score>=80};
}
function txRunEnd(){
  const R=P.runRes;
  return `<div></div><div class="p-body"><div class="done wide">
   <div class="mate big"><img src="${TXM((R.comp?"avatar-celebrate":"avatar-happy")+"-half.webp")}" alt="Crew mate" width="150"><div class="bubble"><p><b>${R.comp?"Well done.":"Good effort."}</b> ${R.comp?"You prepared and gave the TXA safely.":"Review the steps below, then try again."}</p></div></div>
   ${soloGate()}<span class="label">${P.txMode==="pressure"?"Pressure":"Independent"} run · ${P.runCase.name}, ${P.runCase.ageLabel}</span>
   <h1 style="font-size:2rem">${R.score}% · ${R.comp?"Competent":"Needs review"}</h1>
   <div class="tiles"><div class="tile"><b style="color:var(--accent)">${R.score}%</b><span>Score</span></div><div class="tile"><b style="color:${R.over?"var(--bad)":"var(--ink)"}">${txFmt(R.time)}</b><span>${P.txMode==="pressure"?"Time · target 08:00":"Time"}</span></div><div class="tile"><b style="color:${R.errs.length?"var(--bad)":"var(--good)"}">${R.errs.length}</b><span>Errors</span></div></div>
   <div class="res">${R.byStage.map(b=>`<div class="resrow"><b>${b.name}</b><small class="${b.n?"no":"ok"}">${b.n?b.n+" error"+(b.n>1?"s":""):"First try"}</small>${b.n?`<div class="revisit"><button class="btn ghost sm" data-revisit="${TX_STAGE_LESSON[b.k]}">Revisit: ${TX_STAGE_NAMES[b.k]}</button></div>`:""}</div>`).join("")}</div>
   <div class="res"><div class="resrow" style="display:block"><b>Technique ${R.tech.filter(x=>x.ok).length}/${R.tech.length}</b><p class="note" style="margin:4px 0 8px">A skill counts only if it was done right first time.</p><ul class="techlist">${R.tech.map(x=>`<li class="${x.ok?"ok":"no"}">${x.ok?I.check:I.x}${x.n}</li>`).join("")}</ul></div></div>
  </div></div>
  <div class="p-foot"><div class="foot-in"><div class="foot-btns">${soloBtns(`${P.txMode==="independent"?`<button class="btn ghost" data-act="tx-pressure">Try pressure mode</button>`:`<button class="btn ghost" data-act="retake">Run again</button>`}${finishBtns()}`)}</div></div></div>`;
}

