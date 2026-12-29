/* ============================ NEWBORN THERMOREGULATION (native) ============================
   Steps, scene items, feedback and explanations come from the HMCAS newborn thermoregulation
   practice activity (thermal-care explanations reference: WHO, Thermal protection of the newborn). */
const THM=n=>"th/"+n+".webp";
const TH_DIM={"6environment":[1672,941],offac:[1672,941],doorclosed:[1672,941],closingdoor:[1672,941],coveringwiththermal:[1448,1086],placingheadcap:[1588,991]};
const thDim=n=>TH_DIM[n]||[1536,1024];
const TH_IMG={wet:'1wet',drying:'drying',dry:'2drybaby',capping:'placingheadcap',capped:'3headcovered',toweling:'coveringwithb',toweled:'4coveredblanket',thermal:'coveringwiththermal',wrapped:'5wraped',checking:'checkingtemp',environment:'6environment',acTurning:'offac',acOff:'offac',doorClosed:'doorclosed',doorClosing:'closingdoor',secondCheck:'7secondcheck',final:'final'};
const TH_SEQ=[
 {key:'dry',scene:'wet',title:'Dry the newborn',guide:'Select one of the dry towels and dry the newborn immediately.',processScene:'drying',process:'Drying the newborn',next:'dry',mood:'pointing'},
 {key:'cap',scene:'dry',title:'Cover the head',guide:'The head is a major source of heat loss. Select the baby cap and cover it now.',processScene:'capping',process:'Placing the baby cap',next:'capped',mood:'pointing'},
 {key:'towel',scene:'capped',title:'Wrap with a dry towel',guide:'Select the remaining dry towel and wrap the newborn.',processScene:'toweling',process:'Wrapping with the dry towel',next:'toweled',mood:'pointing'},
 {key:'thermal',scene:'toweled',title:'Add thermal protection',guide:'Choose the thermal blanket to provide another protective layer.',processScene:'thermal',process:'Applying the thermal blanket',next:'wrapped',mood:'pointing'},
 {key:'temp1',scene:'wrapped',title:'Check the temperature',guide:'It is time for a temperature check. Select the ThermoScan.',processScene:'checking',process:'Checking the temperature',special:'range',mood:'thinking'},
 {key:'env',scene:'environment',title:'Warm the environment',guide:'The temperature is still below target. Turn off the air conditioner and close the door, in either order.',processScene:'doorClosing',process:'Warming the room',next:'secondCheck',mood:'thinking',both:['ac','door']},
 {key:'temp2',scene:'secondCheck',title:'Reassess',guide:'Select the ThermoScan and check the newborn’s temperature again.',processScene:'final',process:'Rechecking the temperature',special:'read2',mood:'thinking'},
 {key:'obs',custom:'obs',title:'Assess the newborn',guide:'Check the observations. Select every finding that is not normal, then check.',mood:'thinking'},
 {key:'glu',custom:'glu',title:'Check the blood glucose',guide:'Check the RBS, then decide on treatment.',mood:'thinking'}
];
const TH_WHY={dry:'Drying removes moisture from the skin and reduces heat lost by evaporation. Dry thoroughly, with particular attention to the head (CPG 12.13 p.247).',cap:'The head is a major source of heat loss: the poster puts it at up to 50%. A warm hat is mandatory (CPG 12.13 p.247).',towel:'A dry towel or blanket insulates the baby after drying. Wrapping is mandatory (CPG 12.13 p.247).',thermal:'The thermal foil wrap adds a layer that holds the heat in (CPG 12.13 p.247).',temp1:'Measure the temperature soon after birth: the first of at least three checks (CPG 12.13 p.248).',env:'Air conditioner off and door closed. Ideally the room or ambulance is warm from the start: AC off or at the lowest setting, doors and windows closed (CPG 12.13 p.247).',temp2:'Reassess to see whether the warming measures are working.'};
const TH_RANGE_WHY=t=>`Target 36.5–37.5 °C (CPG 12.13; HMCAS thermoregulation poster). ${t.toFixed(1)} °C is below it, so warming and reassessment continue.`;
const TH_QUIZ_WHY='At least three checks: soon after birth on scene, during transport, and on arrival at hospital. Record each one in the ePCR (CPG 12.13 p.248).';
// readings: the first-check photo shows 36 °C and the final photo 37.0 °C, so other second readings use the room photo (no visible display)
const thT1=()=>36.0,thT2=()=>P.thT2||(P.thT2=P.l&&P.l.thRun?txPick([37.0,36.3,36.4]):37.0),thImg2=()=>thT2()===37.0?"final":"7secondcheck";
const TH_R2=["Below 36.5 °C: keep warming, recheck en route and record it in the ePCR","Within 36.5–37.5 °C: keep the warm chain, recheck en route and record it in the ePCR","Above 37.5 °C: remove the thermal blanket and recheck in 5 minutes"];
const TH_QUIZ=['Two: on scene and at handover','Three: on scene, en route, and at hospital handover','Three: after drying, after wrapping, and before departure','Four: on scene, before transport, en route, and after handover'];
// Solo round "Revisit" opens the guided lesson at that step (after the first temperature check the baby reads 36.0 °C)
const TH_LESSON="th-g",thStepOf=k=>lessonById(TH_LESSON).l.steps.findIndex(s=>s.key===k),TH_LATE=["env","temp2"];
const TH_ITEMS=(()=>{
  const item=(id,label,zone,action=null)=>({id,label,zone,action});
  const bins=()=>[item('sharps','Sharps container',[77,0,17,34]),item('waste','Clinical waste bags',[77,63,18,31])];
  const tools=()=>[item('clamps','Cord clamps',[49,13,8,19]),item('suction','Bulb syringe',[48,33,9,24]),item('instrument','Packaged instrument',[58,34,6,25]),item('thermometer','ThermoScan',[65,10,9,26],'temperature'),item('cap','Baby cap',[64,34,14,28],'cap'),item('thermal','Thermal blanket',[77,34,17,28],'thermal'),...bins()];
  const patient=()=>item('newborn','Newborn',[8,12,34,79]);
  const used=()=>item('used-towel','Used towel',[4,8,19,18]);
  const wornCap=()=>item('worn-cap','Cap on newborn',[24,10,15,13]);
  const room=(second=false)=>[item('bed','Bed and bedding',[0,53,76,47]),item('window','Window and curtains',second?[0,0,17,32]:[0,0,23,31]),item('lamp','Bedside lamp',second?[0,30,11,20]:[9,30,8,21]),item('bedside-plant','Bedside plant',second?[10,40,7,11]:[14,39,7,11]),item('cabinet','Storage cabinet',second?[16,34,15,20]:[21,34,13,20]),item('plant','Plant on cabinet',second?[19,24,12,13]:[24,23,9,13]),item('picture','Wall picture',second?[18,0,5,24]:[23,4,5,20]),item('dresser','Dresser',second?[87,46,13,35]:[82,45,18,48]),item('right-plant','Plant on dresser',second?[87,32,12,15]:[82,32,10,15]),item('books','Books',second?[97,47,3,6]:[90,45,7,7]),item('wall-art','Right wall pictures',second?[93,8,7,20]:[87,0,13,29]),item('switch','Light switch',second?[56,26,2,3]:[55,26,2,3]),item('ac','Air conditioner',second?[31,1,16,10]:[33,1,15,15],'ac'),item('door','Door',second?[59,7,15,44]:[57,7,25,52],'door'),item('newborn','Wrapped newborn',second?[42,55,15,39]:[43,55,13,38]),item('worn-cap','Cap on newborn',second?[45,56,8,5]:[46,57,6,5]),item('applied-thermal','Thermal blanket on newborn',second?[42,64,15,29]:[43,65,13,27])];
  return {
    wet:[patient(),...tools(),item('towel-left','Dry towel on the left',[40,60,18,34],'towel'),item('towel-right','Dry towel on the right',[57,60,19,34],'towel')],
    dry:[patient(),...tools(),used(),item('towel','Dry towel',[57,60,19,34],'towel')],
    capped:[patient(),used(),wornCap(),item('cord','Cord clamp on newborn',[22,48,4,5]),item('thermometer','ThermoScan',[66,9,6,23],'temperature'),item('thermal','Thermal blanket',[58,33,17,27],'thermal'),bins()[0],item('towel','Dry towel',[56,61,21,35],'towel')],
    toweled:[item('newborn','Wrapped newborn',[13,11,28,78]),wornCap(),item('applied-towel','Towel around newborn',[13,30,27,59]),bins()[0],item('thermometer','ThermoScan',[68,10,6,23],'temperature'),item('thermal','Thermal blanket',[57,47,20,32],'thermal')],
    wrapped:[item('newborn','Wrapped newborn',[14,12,30,78]),wornCap(),item('applied-thermal','Thermal blanket on newborn',[14,27,30,63]),bins()[0],item('thermometer','ThermoScan',[65,10,9,26],'temperature')],
    environment:[...room(),item('vase','Vase',[96,32,4,22])],
    doorClosed:[...room(),item('vase','Vase',[96,32,4,22])],
    acOff:[...room(),item('vase','Vase',[96,32,4,22]),item('remote','Air conditioner remote',[21,43,10,37])],
    secondCheck:[...room(true),item('thermometer','ThermoScan',[55,66,11,21],'temperature')]
  };
})();
const thExpected=(item,step)=>step.both?step.both.includes(item.action)&&!((P.sx&&P.sx.envDone)||[]).includes(item.action):item.action===({dry:'towel',temp1:'temperature',temp2:'temperature'}[step.key]||step.key);
function thReason(item,step){
  if(item.id==='used-towel') return 'This towel is wet from drying. Use the remaining dry towel.';
  if(['worn-cap','applied-towel','applied-thermal','cord'].includes(item.id)) return 'Already in place. Choose the next action.';
  if(item.action==='ac'||item.action==='door'||item.id==='remote') return step.key==='temp2'||(step.both&&((P.sx&&P.sx.envDone)||[]).includes(item.action))?'Already done.':'Follow the warm chain: dry, cap and wrap the baby, check the temperature, then warm the environment.';
  if(item.action==='temperature') return step.key==='env'?'Warm the environment first, then recheck.':'Follow the warm chain: check the temperature once the baby is dried, capped and wrapped.';
  if(item.action==='cap') return 'Follow the warm chain: dry first, then cover the head.';
  if(item.action==='towel') return 'Follow the warm chain: the dry towel wrap comes after the cap.';
  if(item.action==='thermal') return 'Follow the warm chain: the thermal blanket goes over the dry towel wrap.';
  if(item.id==='newborn') return 'Select the equipment or the control for the next action.';
  return 'Not needed for the next action.';
}
function thScene(name,inner="",cls=""){
  const [w,h]=thDim(name);
  return `<div class="thscene ${cls}" style="aspect-ratio:${w}/${h};width:min(100%,calc(58vh * ${(w/h).toFixed(3)}))"><img src="${THM(name)}" alt="" draggable="false">${inner}</div>`;
}
/* routine newborn care steps (CPG 12.13): observations, glucose. Photos are placeholders until supplied (thPh). */
const TH_CASES=[{risk:"Mother has diabetes",jit:1,rbs:2.2},{risk:"Birth weight 2.3 kg",jit:0,rbs:2.1},{risk:"Mother takes a beta-blocker",jit:1,rbs:3.1},{risk:"No risk factors identified",jit:0,rbs:3.6}];
const thCase=()=>P.thc||(P.thc=P.l&&P.l.thRun?txPick(TH_CASES):TH_CASES[0]);
const thPh=t=>`<div class="phold" role="img" aria-label="Photo to come: ${t}"><b>Photo to come</b><small>${t}</small></div>`;
const TH_GLU_LOW=["Pea-sized amount of oral glucose buccally, repeated as required","Dextrose 10% 2 ml/kg IV","Glucagon IM"];
const TH_GLU_OK=["No glucose: keep the baby warm and continue monitoring","Pea-sized amount of buccal glucose to prevent a low","Glucagon IM"];
function thObs(){const c=thCase(),t=P.thTemp||thT2();return [
  {k:"Respiratory rate",v:"52",u:"/min · irregular, abdominal",bad:0,why:"Normal: 40–60/min counted over 1 minute. Irregular, abdominal breathing is normal."},
  {k:"Heart rate",v:"138",u:"/min · auscultated 1 min",bad:0,why:"Normal: 100–160/min."},
  {k:"Temperature",v:t.toFixed(1),u:"°C",bad:t<36.5,why:t<36.5?"Below 36.5 °C: the newborn must be kept above it.":"At or above 36.5 °C."},
  {k:"Tone",v:"Flexed",u:"",bad:0,why:"Well flexed with good tone: generally a well baby."},
  {k:"Mucous membranes",v:"Pink",u:"skin tone uneven",bad:0,why:"Centrally pink mucous membranes are normal. Skin tone can differ for the first few minutes."},
  {k:"Behaviour",v:c.jit?"Jittery":"Settled",u:c.jit?"irritable":"crying normally",bad:c.jit,why:c.jit?"Jitteriness and irritability are signs of hypoglycaemia.":"Normal."}];}
// heel-prick picture (rx/heel-prick.webp, plantar view: little toe side = lateral, on the left); zones in % of the picture
const HEEL_SITES=[{id:"lat",label:"Lateral heel (outer side)",z:[15.5,57,12.5,24],ok:1},{id:"mid",label:"Centre of the heel",z:[28,62,13,18]},{id:"toe",label:"Big toe",z:[46,7.5,11.5,14.5]},{id:"arch",label:"Arch of the foot",z:[40,35,10.5,17]}];
const heelHTML=(act,st)=>`<div class="rxheel"><img src="rx/heel-prick.webp" alt="Newborn foot, sole facing up, and gloved hands holding a lancet" draggable="false">${HEEL_SITES.map(z=>`<button class="hot ${st.hint&&z.ok?"hint":""} ${st.wrongId===z.id?"wrong":""}" data-tx="${act}" data-z="${z.id}" data-ok="${z.ok||0}" aria-label="${z.label}" style="left:${z.z[0]}%;top:${z.z[1]}%;width:${z.z[2]}%;height:${z.z[3]}%"><span>${z.label}</span></button>`).join("")}</div>`;
function thCustom(st,head){const s=st.step,c=thCase(),op=(l)=>`<div class="opts">${l.map((o,i)=>`<button class="opt" data-tx="thc" data-i="${i}"><span class="k">${String.fromCharCode(65+i)}</span>${o}</button>`).join("")}</div>`;
  if(st.phase==="obs"){const T=thObs(),done=st.fb&&st.fb.ok;
    return head+`<p class="note">History: <b>${c.risk}</b></p><div class="spm" role="group" aria-label="Observations">${T.map((t,i)=>{const on=st.sel.includes(i);return `<button class="spt ${done?(t.bad?"bad":"okv"):""}${on&&!done?" on":""}" data-tx="thobs" data-i="${i}" aria-pressed="${on}" ${done?"disabled":""}><span class="spk">${t.k}</span><b>${t.v}<small>${t.u?" "+t.u:""}</small></b>${done?`<em>${t.why}</em>`:""}</button>`;}).join("")}</div>`;}
  if(st.phase==="site") return head+`<h3 class="q3">Where do you prick for the RBS?</h3>`+heelHTML("thsite",st);
  const low=c.rbs<2.6;
  return head+`<div class="split"><div>${thPh("Pea-sized amount of oral glucose gel applied to the inside of the cheek")}</div><div><div class="readout2"><span class="label">Glucometer</span><b>${c.rbs.toFixed(1)} mmol/L</b><span>History: ${c.risk}</span></div><h3 class="q3">What do you do with this result?</h3>${op(low?TH_GLU_LOW:TH_GLU_OK)}</div></div>`;}
function thHint(st){ if(st.phase==="obs")return "RR 40–60, HR 100–160, temperature at or above 36.5 °C, flexed tone, centrally pink. Look at the behaviour too.";if(st.phase==="site")return "Use the side of the heel.";if(st.phase==="treat")return thCase().rbs<2.6?"Below 2.6 mmol/L in routine care: which route is preferred?":"Treatment starts below 2.6 mmol/L."; return st.phase==="range"?"Set the lower limit to 36.5 °C and the upper limit to 37.5 °C.":st.phase==="read2"?"Compare the reading with 36.5–37.5 °C.":st.phase==="quiz"?"Consider all three points in the patient journey: on scene, en route, and at hospital handover.":st.step.guide; }

TXS.thintro={phases:["intro"],
  guide:()=>null,
  body:()=>`<div class="scn"><img src="${THM("1wet")}" alt="" loading="lazy"><div class="scn-t"><span class="label">Routine newborn care · hands-on</span><h2>Routine newborn care</h2></div></div>
   <div class="mate big"><img src="${TXM("avatar-welcome-half.webp")}" alt="Your crew mate" width="150"><div class="bubble"><p>You have just attended a birth. The baby is crying with good tone: routine newborn care. The newborn is wet and vulnerable to rapid heat loss.</p><p>Start the warm chain, then assess the baby and check the glucose. Select items in the scene to choose each action.</p></div></div>
   <ol class="stages">${TH_SEQ.map((x,i)=>`<li><b>${i+1}</b>${x.title}</li>`).join("")}</ol>`,
  foot:()=>`<button class="btn wide" data-tx="intro-go">Start</button>`};

TXS.th={phases:["pick","process","range","read2","quiz","obs","site","treat"],
  init:(st,c,s)=>{st.step=TH_SEQ.find(x=>x.key===s.key);st.tag=s.key;st.lo=36.0;st.hi=37.0;st.hintSeen={};st.envDone=[];st.sel=[];if(s.key==="temp2"&&P.l.thRun&&P.thTemp==null)P.thTemp=thT1(); /* the solo round starts after the first check */ if(st.step.custom)st.phase={obs:"obs",glu:"site"}[st.step.custom];},
  guide:(s)=>{const t=TH_SEQ.find(x=>x.key===s.key);return P.txMode==="guided"?[[t.mood,t.guide]]:[["neutral",s.key==="temp2"?"New baby: dried, capped and wrapped, thermal blanket on. The first reading was 36.0 °C, so you turned the AC off and closed the door. What do you do next?":"What do you do next? Select the next item. Ask for a hint if you need support."]];},
  hint:(c,st)=>thHint(st),
  body:(st)=>{
   const s=st.step,guided=P.txMode==="guided",head=`<h3 class="q3">${guided?s.title:"What do you do next?"}</h3>`;
   if(s.custom) return thCustom(st,`<h3 class="q3">${s.title}</h3>`);
   if(st.phase==="pick"){const sk=thSk(st),items=TH_ITEMS[sk];
     return head+thScene(TH_IMG[sk],`<button class="thmiss" data-tx="thmiss" tabindex="-1" aria-label="Scene background"></button>${items.map((it,i)=>{const z=it.zone;return `<button class="hot ${st.hint&&thExpected(it,s)?"hint":""} ${st.wrongId===it.id?"wrong":""} ${z[1]<14?"lb":""}" data-tx="thpick" data-i="${i}" aria-label="${it.label}" style="left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%"><span>${it.label}</span></button>`}).join("")}`)
       +(s.both?`<p class="note" role="status" style="text-align:center">${st.envDone.length?st.envDone.map(a=>a==="ac"?"Air conditioner off ✓":"Door closed ✓").join(" · ")+". ":""}${st.envDone.length?"Now the other one.":""}</p>`:"")+`<p class="note" style="text-align:center">Tap or click an item in the scene. Hover or focus shows its name.</p>`;}
   if(st.phase==="process"){const img=s.key==="temp2"?thImg2():st.fb&&st.fb.ok?TH_IMG[s.next||s.processScene]:TH_IMG[s.processScene];
     return head+thScene(img,st.fb?"":`<div class="thproc"><span>${s.process}<i class="dots"><b></b><b></b><b></b></i></span></div>`);}
   if(st.phase==="range") return head+`<div class="split"><div>${thScene("checkingtemp","","small")}</div><div class="thtemp">
      <div class="readout2"><span class="label">ThermoScan · measured</span><b>${thT1().toFixed(1)} °C</b><span>Current temperature</span></div>
      <h3 class="q3">Choose the target temperature range</h3><p class="note">Each press changes a limit by 0.5 °C (available 35.0–39.0 °C).</p>
      <div class="stps">${[["lo","Lower limit"],["hi","Upper limit"]].map(([k,l])=>`<div class="stp"><span class="label">${l}</span><div><button class="iconbtn" data-tx="thstep" data-k="${k}" data-d="-0.5" aria-label="Decrease ${l.toLowerCase()}">−</button><output aria-live="polite">${st[k].toFixed(1)} °C</output><button class="iconbtn" data-tx="thstep" data-k="${k}" data-d="0.5" aria-label="Increase ${l.toLowerCase()}">+</button></div></div>`).join("")}</div>
      ${st.rangeNote?`<p class="note" role="status">${st.rangeNote}</p>`:""}</div></div>`;
   if(st.phase==="read2") return head+`<div class="split"><div>${thScene(thImg2(),"","small")}</div><div><div class="readout2"><span class="label">ThermoScan · second check</span><b>${thT2().toFixed(1)} °C</b><span>After warming the environment</span></div><h3 class="q3">What does this reading mean for your care?</h3><div class="opts">${TH_R2.map((o,i)=>`<button class="opt" data-tx="thr2" data-i="${i}"><span class="k">${String.fromCharCode(65+i)}</span>${o}</button>`).join("")}</div></div></div>`;
   return head+`<div class="split"><div>${thScene(thImg2(),"","small")}</div><div><h3 class="q3">Minimum temperature monitoring: how many checks are required, and when?</h3><div class="opts">${TH_QUIZ.map((o,i)=>`<button class="opt" data-tx="thq" data-i="${i}"><span class="k">${String.fromCharCode(65+i)}</span>${o}</button>`).join("")}</div></div></div>`;},
  foot:(st)=>st.phase==="range"?`<button class="btn wide" data-tx="th-check">Check answer</button>`:st.phase==="obs"&&!(st.fb&&st.fb.ok)?`<button class="btn wide" data-tx="thobsok">Check</button>`:"",
  after:(st)=>{ if(st.phase==="process"&&!st.fb&&!st.timer){st.timer=setTimeout(()=>{if(P&&P.sx===st){const n=st.step.special;txOk(TH_WHY[st.step.key],{next:n||"END"});}},1500);} }
};
// environment step: after the first of the two actions the scene shows it done (AC off: offac; door closed, AC still on: doorclosed)
const thSk=st=>st.step.both&&st.envDone.length===1?(st.envDone[0]==="ac"?"acOff":"doorClosed"):st.step.scene;
function thClick(t,st){
  const a=t.dataset.tx,s=st.step,guided=P.txMode==="guided";
  if(a==="thpick"){const it=TH_ITEMS[thSk(st)][+t.dataset.i];
    if(thExpected(it,s)){st.wrongId=null;st.hint=false;txLog(true,"Selected "+it.label);txSound("ok");if(s.both){st.envDone.push(it.action);if(st.envDone.length<s.both.length){drawPlayer();return true;}}st.phase="process";drawPlayer();}
    else{st.wrongId=it.id;txErr(`${it.label} is not the next choice`,`${it.label}: ${thReason(it,s)}${guided?" Next: "+s.title+".":" Try another item."}`,undefined,{always:true});}
    return true;}
  if(a==="thc"){const i=+t.dataset.i,c=thCase();
    if(st.phase==="treat"){const low=c.rbs<2.6;
      if(i===0)txOk(low?"RBS below 2.6 mmol/L: a pea-sized amount of oral glucose buccally, repeated as required. IV dextrose is generally not needed, and glucagon is never given to a newborn. Good thermal care helps prevent hypoglycaemia (CPG 12.13 pp.248–249).":`RBS ${c.rbs.toFixed(1)} mmol/L is not below 2.6 mmol/L, so no glucose is needed. Keep the baby warm: thermoregulation helps prevent hypoglycaemia (CPG 12.13 p.248).`,{next:"END"});
      else txErr((low?TH_GLU_LOW:TH_GLU_OK)[i],i===2?"Glucagon should not be given to a newborn.":low?"IV dextrose is generally not needed in routine newborn care. Buccal glucose is the preferred treatment.":"Buccal glucose is given when the RBS is below 2.6 mmol/L.",undefined,{always:true});return true;}
    return true;}
  if(a==="thobs"){const i=+t.dataset.i;st.sel=st.sel.includes(i)?st.sel.filter(x=>x!==i):[...st.sel,i];txSound("click");drawPlayer(`[data-tx="thobs"][data-i="${i}"]`);return true;}
  if(a==="thobsok"){const T=thObs(),miss=T.filter((x,i)=>x.bad&&!st.sel.includes(i)),extra=T.filter((x,i)=>!x.bad&&st.sel.includes(i));
    if(!miss.length&&!extra.length){const c=thCase();txOk("Normal: RR 40–60/min over 1 minute, HR 100–160/min auscultated for 1 minute (with SpO₂ and ECG), temperature 36–37.5 °C and kept at or above 36.5 °C, flexed tone, centrally pink mucous membranes (CPG 12.13 pp.246–247)."+(c.jit?" Jitteriness is a sign of hypoglycaemia: check the RBS.":""),{next:"END"});}
    else txErr(miss.length?`Missed: ${miss.map(x=>x.k).join(", ")}`:`Normal: ${extra.map(x=>x.k).join(", ")}`,(miss.length?`Not normal: ${miss.map(x=>x.k.toLowerCase()).join(", ")}. `:"")+(extra.length?`Within the normal range: ${extra.map(x=>x.k.toLowerCase()).join(", ")}.`:""),undefined,{always:true});return true;}
  if(a==="thsite"){const z=HEEL_SITES.find(x=>x.id===t.dataset.z);if(z&&z.ok){st.wrongId=null;st.hint=false;txOk("Lateral aspect of the heel. The result is on the glucometer (CPG 2.5 p.52).",{next:"treat"});}else{st.wrongId=t.dataset.z;txErr(z?z.label:"Site","Prick the lateral aspect of the heel.",undefined,{always:true});}return true;}
  if(a==="thmiss"){txErr("Scene background","No item selected. Choose an item in the scene.",undefined,{always:true});return true;}
  if(a==="thstep"){const k=t.dataset.k,v=st[k]+Number(t.dataset.d),lo=k==="lo"?v:st.lo,hi=k==="hi"?v:st.hi;
    if(v<35||v>39)st.rangeNote="Limit reached: choose a value from 35.0 to 39.0 °C.";else if(lo>hi)st.rangeNote="The lower limit cannot exceed the upper limit. Adjust the other limit first.";else{st[k]=v;st.rangeNote="";txSound("click");}
    drawPlayer(`[data-tx="thstep"][data-k="${k}"][data-d="${t.dataset.d}"]`);return true;}
  if(a==="th-check"){if(st.lo===36.5&&st.hi===37.5){P.thTemp=thT1();txOk(TH_RANGE_WHY(thT1()),{next:"END"});}
    else txErr(`Target range ${st.lo.toFixed(1)}–${st.hi.toFixed(1)} °C`,`Not quite: ${st.lo.toFixed(1)}–${st.hi.toFixed(1)} °C is not the target range. Adjust the limits and check again.`,undefined,{always:true});return true;}
  if(a==="thr2"){const i=+t.dataset.i,want=thT2()<36.5?0:1;if(i===want)P.thTemp=thT2();if(i===want)txOk(want?`${thT2().toFixed(1)} °C is within the target. Keep the warm chain going, recheck during transport and on arrival, and record each reading in the ePCR.`:`${thT2().toFixed(1)} °C is still below 36.5 °C. Keep every warming measure in place, recheck during transport and record each reading in the ePCR.`,{next:P.l.thRun?"END":"quiz"});else txErr(TH_R2[i],`The reading is ${thT2().toFixed(1)} °C. Compare it with the 36.5–37.5 °C target.`,undefined,{always:true});return true;}
  if(a==="thq"){const i=+t.dataset.i;if(i===1)txOk(TH_QUIZ_WHY,{next:"END"});else txErr(TH_QUIZ[i],"Review when monitoring must occur across the patient journey.",undefined,{always:true});return true;}
  return false;
}
function thRunResult(){
  const ev=P.txEvents||[],rows=TH_SEQ.filter(s=>P.steps.some(x=>x.key===s.key)).map(s=>{const e=ev.filter(x=>!x.ok&&x.stage===s.key);const h=(P.thHints&&P.thHints[s.key])||0;return {key:s.key,title:s.title,errors:e.length,hints:h,choices:[...new Set(e.map(x=>x.text))]};});
  return {rows,first:rows.filter(r=>!r.errors&&!r.hints).length,errors:rows.reduce((n,r)=>n+r.errors,0),hints:rows.reduce((n,r)=>n+r.hints,0),time:Math.round((Date.now()-P.t0)/1000)};
}
function thRunEnd(){
  const R=P.thRes,good=R.first===R.rows.length;
  return `<div></div><div class="p-body"><div class="done wide">
   <div class="mate big"><img src="${TXM((good?"avatar-celebrate":"avatar-happy")+"-half.webp")}" alt="Crew mate" width="150"><div class="bubble"><p><b>${good?"You protected the newborn.":"Your learning summary."}</b> ${good?"Every step first time, without hints.":"Review your decisions and revisit any steps that needed another attempt or a hint."}</p></div></div>
   ${soloGate()}<span class="label">Solo round · newborn thermal care</span><h1 style="font-size:2rem">${R.first} / ${R.rows.length} first attempt</h1>
   <div class="tiles"><div class="tile"><b style="color:var(--good)">${R.first}</b><span>Without retries or hints</span></div><div class="tile"><b style="color:${R.errors?"var(--bad)":"var(--ink)"}">${R.errors}</b><span>Incorrect choices</span></div><div class="tile"><b style="color:var(--sun)">${R.hints}</b><span>Hints</span></div></div>
   <div class="res">${R.rows.map(r=>`<div class="resrow"><b>${r.title}</b><small class="${r.errors||r.hints?"no":"ok"}">${r.errors?r.errors+" incorrect":""}${r.errors&&r.hints?" · ":""}${r.hints?r.hints+" hint"+(r.hints>1?"s":""):""}${!r.errors&&!r.hints?"First attempt":""}</small>${r.choices.length?`<p class="note" style="grid-column:1/-1;margin:0">Choices to review: ${r.choices.map(x=>x.replace(/ is not the next choice$/,"")).join("; ")}.</p>`:""}${r.errors||r.hints?`<div class="revisit"><button class="btn ghost sm" data-revisit="${TH_LESSON}" data-step="${thStepOf(r.key)}" ${TH_LATE.includes(r.key)?'data-temp="36"':""}>Revisit: ${r.title}</button></div>`:""}</div>`).join("")}</div>
  </div></div>
  <div class="p-foot"><div class="foot-in"><div class="foot-btns">${soloBtns(`<button class="btn ghost" data-act="retake">Run again</button>${finishBtns()}`)}</div></div></div>`;
}

