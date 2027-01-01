/* ============================ CALLS: THE CASES (content) ============================
   One record per call (Module 1). The activity itself (clock, orders, defibrillator, scene, debrief) is js/hands-on/call.js; everything about one patient is here.
   A lesson picks its record with call:"medical"; clK() in call.js returns the record of the running call. Rhythms per check come from rxCodeCase (lesson variant).
   Fields:
     n, title      number and name of the call · pt = {name, age, type, place}
     disp          the call on the crew's tablet: {no = end of the CFS number (today's date goes in front), loc, cls = classifications 1 to 3, pri and code = priority and response code (shown only when set), note} · alt = description of the first-person view on arrival
     chk           first assessment: buttons as shown {k, t, r = finding}; chkO = correct order
     first         first orders {o = five of [key, label, reason if it is wrong], three are right (key set) in the order in which they are done, h = hint, sum = line in the Guided debrief, radio = partner's report to NCC, reach = line as the partner goes for the LP15, src}
     ord           orders offered during CPR (keys of CL_ORD)
     cause, trans  question asked on "Reversible causes" / "Plan transport": o, a, no, plus the crew's lines (ask = [open question, direct prompt], go, done) and log = text on the timeline
     crew          question when the extra help arrives (cycle 4, SGA in, no LUCAS yet): 30:2 or continuous {q, o, a, no, say, log, src}
     ev            events during CPR {cyc, k = key of CC_EV, at = s in the cycle, need = order that must be done}
     due           debrief rows [title, when, cycle, log key, which one, name in a sentence, verb]; row 8 = condition on the log
     post          crew mate's line for each stage after ROSC ("stage:phase")
     hand          handover: line, fields {k, t, o = [value, label], w = correct value from the log}
     retry         1 = the debrief shows the timeline with "Retry these decisions" (retry.js)
     dbt           first wrong decision (Call 1, user, 2026-12-30): the crew mate questions it without giving the answer, the second one shows the full card. key: [question, source on the card]; question null = safety, full card at once.
                   The question must not contain the answer. The assessment and the reversible cause have no source because their CPG page is not confirmed. Which key belongs to which decision: clDbt in call.js
     rs            sources of the decisions for the debrief of a call without dbt (Call 2: the full card comes at the first wrong decision); same keys as dbt, without a source where the CPG page is not confirmed
   Fields used only by a child (kid:1, Call 2): w = actual weight in kg · vent5 = the crew mate's line during the first 5 ventilations · weight, sga, rate, move = questions (rbs = glucose after ROSC, mmol/L) {q, sub, o, a, no, src, say, log}
     (weight before the pads, size when the SGA is ordered, ventilation rate once it is in, plan after ROSC) · ok = [title, text] when everything was on time · vent = line about ventilation in the debrief · src = sources of the debrief
     ns = 1: non-shockable rhythms only (clNs): no shocks; adrenaline as soon as access is in, every 4 minutes; cycles are counted by rhythm checks · next = question after the 5 ventilations (phase "next")
   Clinical text must match the CPG and keep its source. Texts say "he": a female patient needs the crew's lines in call.js checked too. */
const CALLS={
 medical:{n:1,retry:1,title:"Collapse at home",pt:{name:"Yusuf",age:64,type:"medical arrest",place:"at home"},
  disp:{no:"004117",loc:"Private home, Al Khor",cls:["EMS","Medical","Collapse, not breathing normally"],pri:"",code:"Zulu",note:"64-year-old man, collapsed at home, not breathing normally. His son is doing compressions with telephone guidance."},
  alt:"Your view on arrival: Yusuf lies on his back on the living room floor with his eyes closed, his son kneels beside him with a hand on his shoulder",
  chk:[{k:"air",t:"Open the airway",r:"Airway open, nothing in the mouth."},{k:"loc",t:"Check for a response",r:"No response to voice or touch."},{k:"br",t:"Check for breathing",r:"Occasional gasps. He is not breathing normally."}],chkO:["loc","air","br"],
  first:{o:[["cpr","Start chest compressions"],["ncc","Partner: notify NCC and request further help"],["pads","Partner: apply the defibrillation pads"],
    ["","Partner: insert the SGA first","SGA: the airway comes after the first rhythm assessment. Start CPR and attach the defibrillator first."],["","Partner: measure blood pressure and glucose","Blood pressure and glucose: unresponsive with agonal breathing is cardiac arrest. Don't delay CPR and the pads for them."]],
   h:"He needs CPR, more help, and the defibrillator.",sum:"Start chest compressions, notify NCC and request further help, apply the pads.",radio:"NCC, cardiac arrest confirmed. CPR in progress. We need further help on scene.",reach:"NCC is updated and help is on the way. Getting the LP15 for the pads.",src:"CPG 2.1 pp.34, 36"},
  ord:["tm","fb","switch","cause","trans","sga","gt","iv","adr","amio300","amio150","vec","prep","lucas"],
  cause:{say:"His son: “He had chest pain for an hour, then he collapsed. He had a stent two years ago. No bleeding, no fall.”",o:["Coronary thrombosis","Hypovolaemia","Airway obstruction"],a:0,no:[null,"There is no bleeding and no fluid loss in this history.","He collapsed after an hour of chest pain, and the airway was clear."],
   ask:["His son is here. Do we know why he arrested?","Shall we look for a reversible cause now?"],go:"Ask his son what happened.",done:"Chest pain, then collapse. It points to his heart.",log:"Reversible causes reviewed: coronary thrombosis likely"},
  crew:{q:"More crew is on scene now. How does CPR continue?",o:["30:2 until the LUCAS is on","Continuous compressions, one ventilation every 6 seconds","Continuous compressions, one ventilation every 3 seconds"],a:1,no:["30:2 is for two rescuers. With enough crew, nobody has to stop compressions to ventilate.",null,"With enough crew, he gets one ventilation every 6 seconds."],
   say:"I'm on the bag now: one breath every 6 seconds. Compressions don't stop.",log:"Extra help: continuous compressions, one ventilation every 6 seconds",src:"CPG 2.1 p.37"},
  trans:{own:"He is 64. The e-CPR criteria include an age under 60, so e-CPR is not activated.",o:["Continue on scene until he has ROSC","Transport early, without e-CPR activation","Transport early and activate e-CPR"],a:1,no:["VF that persists after repeated shocks calls for early transport, with CPR and shocks continuing on the way.",null,"The e-CPR criteria include an age under 60. He is 64."],
   hint:"Check his age against the e-CPR criteria.",log:"Early transport planned, e-CPR criteria not met",src:"Staff Circular AS/SC 26-85 · CPG 2.9 p.60"},
  ev:[{cyc:4,k:"consc",at:0,need:"lucas",after:16,late:1},{cyc:5,k:"etco2",at:80,need:"sga"}],
  dbt:{loc:["Wait. What do we check first?"],air:["Wait. Is there something to do before that?"],first:["He isn't responding and he only gasps. What does he need first?","CPG 2.1 pp.34, 36"],
   pad:["Are you sure? Look at the landmarks. Where does this pad go?","CPG 2.1 p.34 · ERC Guidelines 2025 Adult ALS p.19"],face:["Look at both pads. Is this the right one for that place?","CPG 2.1 p.34"],vpad:["Are you sure? Look at the landmarks. Where does this pad go now?","CPG 2.1 p.34"],
   rh:["Look at the screen again. Is it organised or chaotic?","CPG 2.1 pp.34–36"],
   adr:["Adrenaline now? How many shocks has he had?","CPG 2.1 pp.35–36"],adr2:["Adrenaline again? When was the last dose?","CPG 2.1 pp.35–36"],
   amio:["Amiodarone now? How many shocks has he had?","CPG 2.1 pp.35–36"],amiod:["Which dose is this, the first or the second?","CPG 2.1 pp.35–36"],amion:["More amiodarone? How much has he had so far?","CPG 2.1 pp.35–36"],
   vec:["Move the pads now? How many shocks has he had?","CPG 2.1 pp.34, 36"],fb:["Is that the problem? Watch the rate, the depth and the recoil again.","CPG 2.1–2.2 · Summary p.1"],cause:["Does that fit what his son told us?"],crew:["Look around you. How many of us are here now?","CPG 2.1 p.37"],
   trans0:["He's still in VF after three shocks. Do we wait here?","Staff Circular AS/SC 26-85 · CPG 2.9 p.60"],trans2:["e-CPR? Does he meet all the criteria?","Staff Circular AS/SC 26-85 · CPG 2.9 p.60"],
   consc:["Wait. Do we know why he is moving?","CPG 2.8 p.59"],consc2:["We've just checked and there was no pulse. Why stop again?","CPG 2.8 p.59"],nmb:[null,"CPG 2.8 p.59"],evrosc:["Does he have a pulse?","CPG 2.8 p.59"],etco2:["Would that make the EtCO₂ rise like this?","CPG 2.1 p.35"],
   spo:["Is that saturation in the target range?","CPG 2.6 p.54"],bp1:["All of that before we reassess him?","CPG 2.6 pp.54–56"],bp2:["Look at the target. Is his pressure high enough?","CPG 2.6 pp.54–56"],co2:["Do we need to correct that EtCO₂ after ROSC?","CPG 2.6 p.54"],
   go0:["He has only just got a pulse back. Is that safe for him?","CPG 2.6 p.55"],go2:["What does he gain if we stop here?","CPG 2.6 p.55"],ice:["Which patients do we cool with ice packs? Does he fit?","CPG 2.6 p.55"],icez:["Is that one of the three positions?","CPG 2.6 p.55"],temp:["How low may his temperature go?","CPG 2.6 p.55"],
   hand:["That doesn't match our record. Check again: ","CPG 2.6 p.55"]},
  due:[["Adrenaline 1 mg","after shock 3",3,"adr",0,"The first adrenaline","given"],["Amiodarone 300 mg","after shock 3",3,"amio300",0,"Amiodarone 300 mg","given"],["Vector change","CPR after shock 3",3,"vec",0,"The vector change","done"],["LUCAS","after 6 minutes of manual CPR",4,"lucas",0,"The LUCAS","applied"],["Transport plan","CPR after shock 3",3,"trans",0,"The transport plan","made"],
   ["Adrenaline 1 mg","4 minutes later",5,"adr",1,"The second adrenaline","given",g=>g("adr")&&g("adr").cyc===3], // a late first dose moves the second one past ROSC
   ["Amiodarone 150 mg","after shock 5",5,"amio150",0,"Amiodarone 150 mg","given"]],
  post:{"ccrosc:o2":()=>`${clK().pt.name} has a pulse after ${clN("shock")} shocks. He is ventilated through the SGA. Oxygen first?`,"ccrosc:bp":()=>"Oxygen is in range. His blood pressure is low.","ccrosc:co2":()=>"The bolus is in and his pressure is better. Look at the EtCO₂.","ccrosc:dest":()=>"The driver is asking how to continue.",
   "ccice:decide":()=>P.call.easy?`${clK().pt.name} has a pulse. Oxygen and blood pressure are in range. He is still comatose, GCS 3. Do we cool him?`:`${clK().pt.name} is still comatose, GCS 3. Do we cool him?`,"ccice:place":()=>"The ice packs are activated and wrapped. Show me where they go.","ccice:temp":()=>"15 minutes later. Look at his temperature.","clhand:h":()=>"We're arriving at the hospital. Give the team your handover, from memory."},
  hand:{line:()=>`Medical arrest at home, ROSC in the ambulance at ${txFmt(P.call.rosc||0)}. Complete the rest.`,src:"CPG 2.6 p.55 (prenotification, cooling measures)",f:[
   {k:"rh",t:"First rhythm",o:[["VF","VF"],["PEA","PEA"],["Asys","Asystole"]],w:()=>"VF"},
   {k:"sh",t:"Shocks",o:[3,4,5,6].map(n=>[n,n]),w:()=>clN("shock")},
   {k:"adr",t:"Adrenaline, total",o:[0,1,2,3].map(n=>[n,n+" mg"]),w:()=>clN("adr")},
   {k:"amio",t:"Amiodarone, total",o:[0,150,300,450].map(n=>[n,n+" mg"]),w:()=>clN("amio300")*300+clN("amio150")*150},
   {k:"ice",t:"Cooling measures",o:[["yes","Report them"],["no","Leave them out"]],w:()=>"yes"}]}},
 paed:{n:2,kid:1,ns:1,retry:1,w:17.5,title:"Child collapse at home",pt:{name:"Adam",age:5,type:"paediatric arrest",place:"at home"},
  disp:{no:"004286",loc:"Private home, Al Khor",cls:["EMS","Medical","Collapse, not breathing normally"],pri:"",code:"Zulu",note:"5-year-old boy, collapsed at home, not breathing normally. His father is with him and has telephone guidance."},
  alt:"Your view on arrival: Adam lies on his back on the living room floor with his eyes closed, his father kneels beside him",
  chk:[{k:"air",t:"Open the airway",r:"Airway open, nothing in the mouth."},{k:"loc",t:"Check for a response",r:"No response to voice or touch."},{k:"br",t:"Check for breathing",r:"Occasional gasps. He is not breathing normally."}],chkO:["loc","air","br"],
  first:{o:[["bvm","Partner: prepare the bag-valve-mask (BVM)"],["cpr","Give 5 ventilations, then chest compressions at 15:2"],["ncc","Partner: notify NCC and request further help"],
    ["","Give 30 chest compressions, then 2 ventilations","30 compressions first is the adult sequence. In a child, start with 5 ventilations, then 15:2."],["","Partner: measure blood pressure and glucose","Blood pressure and glucose: unresponsive with agonal breathing is cardiac arrest. Don't delay CPR for them."]],
   h:"In a child, ventilations come first. What does your partner need to have ready?",radio:"NCC, paediatric cardiac arrest confirmed. We are starting CPR and need further help on scene.",reach:"Getting the LP15 for the pads.",src:"CPG 2.3 p.44"},
  vent5:"The BVM is ready. I hold the mask with both hands, my partner squeezes the bag. Five ventilations, watching for chest rise.",
  next:{q:"The 5 ventilations are in. What do you order next?",sub:"Compressions are running at 15:2.",o:["Attach the pads in the position for a child","Attach the pads in the adult position","Insert the SGA before the first rhythm check","Continue CPR for 2 minutes, then attach the pads"],a:0,
   no:[null,"Under 25 kg, anterior-posterior is the first choice. Anterior-lateral is the usual adult position.","The rhythm decides the next treatment, and it can't be checked without the pads. The SGA comes after the first rhythm check.","The rhythm decides the next treatment. Don't wait 2 minutes to find out whether he needs a shock or adrenaline."],h:"What do you need for the first rhythm check, and what is different in a child?",src:"CPG 2.3 p.42",log:"Pads ordered, position for a child"},
  weight:{q:"Which weight do you use for the drug doses?",sub:"His father: “He was weighed at the health centre last week. 17 and a half kilos.”",o:["18 kg, from the age-based formula","17.5 kg, the weight his father gives","20 kg, estimated from his height"],a:1,no:["The age-based formula is for when the actual weight isn't available. His father knows it.",null,"Don't estimate. His father knows the actual weight."],src:"CPG 2.3 p.43",say:"17.5 kilos. I'm writing it down.",log:"Weight 17.5 kg, from his father"},
  ord:["tm","fb","switch","cause","sga","iv","adr","amio"], // amiodarone stays on offer: in a non-shockable rhythm it is never due
  sga:{q:"Which SGA size?",sub:"He weighs 17.5 kg.",o:["Size 1.5","Size 2","Size 2.5"],a:1,no:["Size 1.5 is for 5–12 kg.",null,"Size 2.5 is for 25–35 kg."],src:"CPG 2.3 p.43"},
  rate:{q:"The SGA is in. How do we continue?",sub:"There is good chest rise and no air leak.",o:["Continuous compressions, 10 ventilations per minute","Continuous compressions, 20 ventilations per minute","15:2, stopping compressions for each ventilation"],a:1,no:["10 per minute is the rate over 12 years. He is 5.",null,"With the SGA in, compressions are continuous. Go back to 15:2 only if there is an air leak."],src:"CPG 2.3 p.45",say:"Continuous compressions. One ventilation every 3 seconds.",log:"SGA in: continuous compressions, 20 ventilations per minute"},
  cause:{say:"His father: “He was playing in his grandfather's room. I found the heart tablets open on the floor and some are missing. He wasn't ill and he didn't choke.”",o:["Toxins","Hypoxia from choking","Hypovolaemia"],a:0,no:[null,"Nothing suggests choking: the airway was clear and he wasn't eating.","There is no bleeding and no fluid loss in this history."],
   ask:["His father is here. Do we know why he arrested?","Shall we look for a reversible cause now?"],go:"Ask his father what happened.",done:"He may have swallowed heart tablets. I'll bring the packet with us.",log:"Reversible causes reviewed: toxins likely (heart tablets)"},
  rbs:3.1,
  move:{q:"He has a pulse. What is the plan?",o:["Carry him to the ambulance now and drive as fast as possible","Avoid rapid movement for up to 10 minutes and prenotify the hospital","Stay on scene until he regains consciousness"],a:1,no:["Rapid movement soon after ROSC may cause re-arrest. Avoid it for up to 10 minutes, and prenotify the hospital.",null,"Waiting for consciousness delays hospital care. Avoid rapid movement at first, prenotify, then transport."],src:"CPG 2.6 p.55"},
  rs:{first:"CPG 2.3 p.44",next:"CPG 2.3 p.42",wt:"CPG 2.3 p.43",pad:"CPG 2.3 p.42 · CPG 2.1 p.34",face:"CPG 2.1 p.34",rh:"CPG 2.1 pp.34–36",joule:"CPG 2.3 p.42",sz:"CPG 2.3 p.43",vr:"CPG 2.3 p.45",iv:"CPG 2.3 p.43",adr:"CPG 2.3 p.43",amio:"CPG 2.3 pp.43–44",fb:"CPG 2.3 pp.42–43",
   spo:"CPG 2.6 p.54",bp:"CPG 2.6 pp.54–56",co2:"CPG 2.6 p.54",dex:"CPG 2.6 p.55",go:"CPG 2.6 p.55",ice:"CPG 2.6 p.55",hand:"CPG 2.6 p.55"},
  ev:[],
  due:[["IV/IO access","CPR after rhythm check 1",1,"iv",0,"IV/IO access","secured"],["Adrenaline 0.01 mg/kg","as soon as access is in",1,"adr",0,"The first adrenaline","given"],["SGA, size 2","CPR after rhythm check 2, or earlier",2,"sga",0,"The SGA","inserted"],["Adrenaline 0.01 mg/kg","4 minutes later",3,"adr",1,"The second adrenaline","given",g=>g("adr")&&g("adr").cyc===1]],
  ok:["Airway, access and drugs were all on time, without a prompt.","All pauses in compressions were under 5 seconds."],
  vent:"<b>Ventilation:</b> 5 ventilations, then 15:2. With the SGA in, continuous compressions and 20 ventilations per minute from 1 to 8 years. If the SGA leaks, go back to 15:2. Source: CPG 2.3 pp.44–45",
  also:"<b>If the rhythm had been shockable:</b> 4 J/kg for each shock, the first adrenaline after 4 minutes of CPR, amiodarone 5 mg/kg after the 3rd and the 5th shock. Source: CPG 2.3 pp.42–44",src:"CPG 2.3 pp.42–45 · CPG 2.6 pp.54–56",
  post:{"ccrosc:o2":()=>`Adam has a pulse. He is ventilated through the ${clHas("sga")?"SGA":"mask"}. Oxygen first?`,"ccrosc:bp":()=>"Oxygen is in range. His blood pressure is low for his age.","ccrosc:co2":()=>"The bolus is in and his pressure is better. Look at the EtCO₂.","ccrosc:gl":()=>"His blood glucose is 3.1.","ccrosc:dest":()=>"Help is here with the stretcher. Do we move him?",
   "ccice:decide":()=>"Adam is still comatose, GCS 3. Do we cool him?","clhand:h":()=>"The hospital is on the line. Give the prenotification, from memory."},
  hand:{line:()=>`Paediatric arrest at home, ROSC at ${txFmt(P.call.rosc||0)}. Complete the rest.`,h:"Go back over the call: his weight, the first rhythm, then each dose of adrenaline.",src:"CPG 2.6 p.55 (prenotification)",f:[
   {k:"wt",t:"Weight",o:[[15,"15 kg"],[17.5,"17.5 kg"],[18,"18 kg"]],w:()=>17.5},
   {k:"rh",t:"First rhythm",o:[["VF","VF"],["PEA","PEA"],["Asys","Asystole"]],w:()=>"PEA"},
   {k:"adr",t:"Adrenaline, total",o:[[0,"0 mg"],[.175,"0.175 mg"],[.35,"0.35 mg"],[1,"1 mg"]],w:()=>+(clN("adr")*.175).toFixed(3)},
   {k:"cau",t:"Likely cause",o:[["tox","Toxins"],["hyp","Choking"],["vol","Hypovolaemia"]],w:()=>"tox"}]}}
};

/* Update cards of the calls ("Updated in v2.6", shown by clUpd in call.js after the decision). was = earlier practice, only where the course has it; now = v2.6; tag = other heading (a circular).
   Only changes already documented in the course (question bank, diagnostic, CC_EV) with their source: add a card only when the change from v2.5 is confirmed. */
const CL_UPD={
 vec:{tag:"Updated by staff circular",t:"Vector change and DSED",was:"CCPs could use DSED.",now:"DSED is suspended from 6 December 2026. After 3 consecutive shocks with the rhythm still shockable, APs and CCPs move the pads to anterior-posterior.",src:"Staff Circular AS/SC 26-85 · CPG 2.1 p.34"},
 trans:{tag:"Updated by staff circular",t:"Refractory VF/VT",now:"Consider the e-CPR criteria and start transport early. Continue high-quality compressions and timely defibrillation.",src:"Staff Circular AS/SC 26-85 · CPG 2.9 p.60"},
 amio:{t:"Second amiodarone dose",was:"150 mg after the 4th shock.",now:"150 mg after the 5th shock.",src:"CPG 2.1 · Summary p.1"},
 nmb:{t:"CPR-induced consciousness",now:"Neuromuscular blocking drugs must not be given. If the consciousness continues without ROSC, CCPs should consider ketamine 1 mg/kg IV/IO.",src:"CPG 2.8 p.59 · CPG 2.1 p.35"},
 kvent:{t:"Ventilation rate in a child",was:"Avoid excessive ventilation. No rate by age was given.",now:"With an advanced airway: under 1 year 25, 1–8 years 20, 8–12 years 15, over 12 years 10 per minute.",src:"CPG 2.3 p.45 (v2.5 p.44)"},
 apkid:{t:"Pads under 25 kg",was:"Anterior-lateral first; anterior-posterior for a vector change after 3 shocks.",now:"Under 25 kg, anterior-posterior is the first choice. Over 25 kg, either position.",src:"CPG 2.3 p.42 (v2.5 p.41)"},
 gt:{t:"Gastric tube via the SGA",was:"CCPs should consider it.",now:"APs and CCPs should consider it, to reduce the risk of aspiration. In children: CCPs.",src:"CPG 2.1 p.35 · CPG 2.3 p.43 (v2.5 p.35)"},
 kdex:{t:"Dextrose 10% in a child",was:"2.5 ml/kg.",now:"2 ml/kg, maximum 50 ml. Reassess after 10 minutes and repeat as required.",src:"CPG 2.6 p.55 (v2.5 p.52)"},
 ice:{t:"Cooling after ROSC",was:"Monitor the temperature, avoid hypothermia and hyperthermia.",now:"Comatose adult after a medical arrest: ice packs to the axillae and groin, not below 33 °C. Tell the hospital.",src:"CPG 2.6 p.55 (v2.5 p.52)"}
};
