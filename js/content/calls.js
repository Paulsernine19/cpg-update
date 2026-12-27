/* ============================ CALLS: THE CASES (content) ============================
   One record per call (Module 3). The activity itself (clock, orders, defibrillator, scene, debrief) is js/hands-on/call.js; everything about one patient is here.
   A lesson picks its record with call:"medical"; clK() in call.js returns the record of the running call. Rhythms per check come from rxCodeCase (lesson variant).
   Fields:
     n, title      number and name of the call · pt = {name, age, type, place}
     disp          dispatch screen {img, alt, say} · alt = description of the first-person view on arrival
     chk           first assessment: buttons as shown {k, t, r = finding}; chkO = correct order
     first         first orders {o, a = correct, no = reason per wrong option, ok, src}
     ord           orders offered during CPR (keys of CL_ORD)
     cause, trans  question asked on "Reversible causes" / "Plan transport": o, a, no, plus the crew's lines (ask = [open question, direct prompt], go, done) and log = text on the timeline
     ev            events during CPR {cyc, k = key of CC_EV, at = s in the cycle, need = order that must be done}
     due           debrief rows [title, when, cycle, log key, which one, name in a sentence, verb]; row 8 = condition on the log
     post          crew mate's line for each stage after ROSC ("stage:phase")
     hand          handover: line, fields {k, t, o = [value, label], w = correct value from the log}
   Clinical text must match the CPG and keep its source. Texts say "he": a female patient needs the crew's lines in call.js checked too. */
const CALLS={
 medical:{n:1,title:"Collapse at home",pt:{name:"Yusuf",age:64,type:"medical arrest",place:"at home"},
  disp:{img:"sc/cover-cardiac.webp",alt:"Two paramedics kneeling in a living room",say:"64-year-old man, collapsed at home, not breathing normally. His son is doing compressions with telephone guidance."},
  alt:"Your view on arrival: Yusuf lies on his back on the living room floor with his eyes closed, his son kneels beside him with a hand on his shoulder",
  chk:[{k:"air",t:"Open the airway",r:"Airway open, nothing in the mouth."},{k:"loc",t:"Check for a response",r:"No response to voice or touch."},{k:"br",t:"Check for breathing",r:"Occasional gasps. He is not breathing normally."}],chkO:["loc","air","br"],
  first:{o:["Insert the SGA and ventilate. Partner: get the pads ready, then start compressions","Start compressions. Partner: update NCC and request help, then apply the pads","Check blood pressure and glucose. Partner: connect the monitor, then update NCC"],a:1,
   no:["The airway comes after the first rhythm assessment. Start CPR and attach the defibrillator first.",null,"Unresponsive with agonal breathing is cardiac arrest. Don't delay compressions for a blood pressure or a glucose."],ok:"CPR started. NCC is updated and help is on the way. Pads next.",src:"CPG 2.1 pp.34, 36"},
  ord:["tm","fb","cause","trans","sga","iv","adr","amio300","amio150","vec","prep","lucas"],
  cause:{say:"His son: “He had chest pain for an hour, then he collapsed. He had a stent two years ago. No bleeding, no fall.”",o:["Coronary thrombosis","Hypovolaemia","Airway obstruction"],a:0,no:[null,"There is no bleeding and no fluid loss in this history.","He collapsed after an hour of chest pain, and the airway was clear."],
   ask:["His son is here. Do we know why he arrested?","Shall we look for a reversible cause now?"],go:"Ask his son what happened.",done:"Chest pain, then collapse. It points to his heart.",log:"Reversible causes reviewed: coronary thrombosis likely"},
  trans:{o:["Continue on scene until he has ROSC","Transport early, without e-CPR activation","Transport early and activate e-CPR"],a:1,no:["VF that persists after repeated shocks calls for early transport, with CPR and shocks continuing on the way.",null,"The e-CPR criteria include an age under 60. He is 64."],
   hint:"Check his age against the e-CPR criteria.",log:"Early transport planned, e-CPR criteria not met",src:"Staff Circular AS/SC 26-85 · CPG 2.9 p.60"},
  ev:[{cyc:2,k:"consc",at:70},{cyc:5,k:"etco2",at:80,need:"sga"}],
  due:[["Adrenaline 1 mg","after shock 3",3,"adr",0,"The first adrenaline","given"],["Amiodarone 300 mg","after shock 3",3,"amio300",0,"Amiodarone 300 mg","given"],["Vector change","CPR after shock 3",3,"vec",0,"The vector change","done"],["LUCAS","after 6 minutes of manual CPR",4,"lucas",0,"The LUCAS","applied"],["Transport plan","CPR after shock 3",3,"trans",0,"The transport plan","made"],
   ["Adrenaline 1 mg","4 minutes later",5,"adr",1,"The second adrenaline","given",g=>g("adr")&&g("adr").cyc===3], // a late first dose moves the second one past ROSC
   ["Amiodarone 150 mg","after shock 5",5,"amio150",0,"Amiodarone 150 mg","given"]],
  post:{"ccrosc:o2":()=>`${clK().pt.name} has a pulse after ${clN("shock")} shocks. He is ventilated through the SGA. Oxygen first?`,"ccrosc:bp":()=>"Oxygen is in range. His blood pressure is low.","ccrosc:co2":()=>"The bolus is in and his pressure is better. Look at the EtCO₂.","ccrosc:dest":()=>"The driver is asking how to continue.",
   "ccice:decide":()=>`${clK().pt.name} is still comatose, GCS 3. Do we cool him?`,"ccice:place":()=>"The ice packs are activated and wrapped. Show me where they go.","ccice:temp":()=>"15 minutes later. Look at his temperature.","clhand:h":()=>"We're arriving at the hospital. Give the team your handover, from memory."},
  hand:{line:()=>`Medical arrest at home, ROSC in the ambulance at ${txFmt(P.call.rosc||0)}. Complete the rest.`,src:"CPG 2.6 p.55 (prenotification, cooling measures)",f:[
   {k:"rh",t:"First rhythm",o:[["VF","VF"],["PEA","PEA"],["Asys","Asystole"]],w:()=>"VF"},
   {k:"sh",t:"Shocks",o:[3,4,5,6].map(n=>[n,n]),w:()=>clN("shock")},
   {k:"adr",t:"Adrenaline, total",o:[0,1,2,3].map(n=>[n,n+" mg"]),w:()=>clN("adr")},
   {k:"amio",t:"Amiodarone, total",o:[0,150,300,450].map(n=>[n,n+" mg"]),w:()=>clN("amio300")*300+clN("amio150")*150},
   {k:"ice",t:"Cooling measures",o:[["yes","Report them"],["no","Leave them out"]],w:()=>"yes"}]}}
};
