COURSES.push(
 { id:"cardiac", title:"Cardiac Arrest", category:"Module 3", hue:"--c-cardiac", icon:"cardiac", minutes:55, requires:["intro"],
   desc:"Adult medical, adult trauma and paediatric arrest, rhythm checks, ROSC, special circumstances, cardioversion and antiemetic handover.",
   coverage:"CPG 2.1–2.4, 2.6, 2.8, 2.9, 4.3, 4.4, 6.4 · newborn resuscitation is in Module 2",
   units:[    {title:"Adult medical arrest", lessons:[
     {id:"cc-1", title:"Rhythm Check", scene:"code", steps:[{type:"stage",stage:"rhythm"}]},
     {id:"ca-1", title:"Adult Medical Arrest", steps:[
      {type:"read", title:"Adult medical arrest timeline", pop:"Adult medical arrest", scope:"AP", visual:"timeline", body:"These milestones apply to <b>adult medical arrest only</b>. In <b>non-shockable</b> rhythms, give adrenaline <b>as soon as</b> IV/IO access is in, then every 4 minutes.",
       points:["<b>Energy:</b> LP15 200, 300, 360 J · Zoll 150, 200, 200 J","<b>Vector change:</b> after 3 consecutive shocks with the rhythm still shockable, move the pads to anterior-posterior (APs and CCPs). Do it during the 2 minutes of CPR after the 3rd shock","<b>DSED is suspended</b> from 6 December 2026 (Staff Circular AS/SC 26-85). Do not perform it, even though the CPG text still describes it","<b>Refractory VF/VT:</b> focus on high-quality compressions, timely defibrillation and the vector change. Consider the e-CPR criteria (CPG 2.9) and start transport early","<b>CCPs: mechanical ventilator</b> may be used in adult arrest: Pmax 60–70 cmH₂O, inspiratory trigger off (full settings in the question that follows). Check e-CPR criteria (CPG 2.9) and update NCC"], src:"CPG 2.1 pp.34–37 · Summary p.1 · Staff Circular AS/SC 26-85"},
      {type:"multi", label:"CPR and airway", pop:"Adult medical arrest", scope:"AP", prompt:"Which of these are correct in v2.6 adult arrest?",
       options:["Keep pre- and post-shock pauses under 5 seconds","APs and CCPs may pass a gastric tube via the SGA","With any advanced airway, use waveform capnography; aim for EtCO₂ ≈25 mmHg","Never give a neuromuscular blocker for CPR-induced consciousness","Pause compressions for up to 10 seconds at each rhythm check","Waveform capnography is only needed once an ETT is in place"], answer:[0,1,2,3],
       explain:"Minimise pre- and post-shock pauses to under 5 seconds and resume CPR straight away. APs and CCPs should consider a gastric tube via the SGA. Waveform capnography is mandatory with all advanced airways (aim EtCO₂ ≈25 mmHg). CPR-induced consciousness: stop compressions and assess for ROSC. If there is none, resume; if it continues, CCPs should consider ketamine 1 mg/kg. Neuromuscular blockers must not be given.", src:"CPG 2.1 pp.34–35 · CPG 2.8 p.59"},
      {type:"choice", label:"Energy", pop:"Adult medical arrest", scope:"AP", prompt:"You're using a Zoll. What are the three energy levels?",
       options:["120, 150, 200 J","150, 200, 200 J","200, 300, 360 J"], answer:1,
       fb:["That was the v2.5 Zoll sequence.",null,"That's the LP15 sequence."],
       explain:"Zoll: 150, 200, 200 J. LP15 is unchanged: 200, 300, 360 J.", src:"CPG 2.1 p.37"},
      {type:"choice", label:"Ventilator", scope:"CCP", prompt:"CCPs: you connect the mechanical ventilator to an adult in cardiac arrest with an SGA in place. Which pressure limit (Pmax) do you set?",
       options:["60–70 cmH₂O","35–40 cmH₂O","20–25 cmH₂O"], answer:0,
       fb:[null,"That limit is too low for ventilation during chest compressions. In cardiac arrest, set Pmax 60–70 cmH₂O.","That limit is too low for ventilation during chest compressions. In cardiac arrest, set Pmax 60–70 cmH₂O."],
       explain:"Initial ventilator settings in adult cardiac arrest: volume-controlled or pressure-regulated mode, tidal volume 6–8 ml/kg predicted body weight (enough for chest rise), FiO₂ 1.0, rate 10/min, I:E 1:1.5, PEEP 0–5 cmH₂O, Pmax 60–70 cmH₂O, inspiratory trigger off. If ventilation isn't effective, go back to the BVM.", src:"CPG 2.1 p.35"},
      {type:"choice", label:"Timing", pop:"Adult medical arrest", scope:"AP", prompt:"Adult in PEA. IV access has just been secured. When is the first adrenaline?",
       options:["Now, as soon as possible","After the SGA cycle","After the third rhythm check"], answer:0,
       fb:[null,"In non-shockable rhythms, adrenaline is given as soon as IV/IO access is in.","Timing after the third shock is for shockable rhythms. Non-shockable: adrenaline as soon as IV/IO is in."],
       explain:"Non-shockable: adrenaline as soon as possible once IV/IO is in, then every 4 minutes.", src:"Summary p.1 · CPG 2.1"},
      {type:"choice", label:"Termination", pop:"Adult medical arrest", scope:"AP", prompt:"Your adult patient is in asystole and CPR is in progress. Your crew mate asks: if he stays in asystole, when could resuscitation stop?",
       options:["After 10 minutes of asystole, if the family agrees","After 20 minutes of asystole, reversible causes managed","After 20 minutes of CPR in any rhythm, no consultation"], answer:1,
       fb:["The minimum is 20 minutes of asystole or broad PEA under 40/min, with reversible causes managed.",null,"The rhythm must be asystole or broad PEA under 40/min, and APs without a CCP on scene contact CC: Emergency to confirm."],
       explain:"Termination needs all of these: no breathing and no pulses; asystole or broad PEA under 40/min for 20 minutes or more; reversible causes managed; verbal consent from the family if present. With no CCP on scene, APs contact CC: Emergency to confirm.", src:"CPG 2.7 p.57"}
     ]},
     {id:"ca-4", title:"After ROSC", steps:[
      {type:"read", title:"Post-ROSC care", scope:"AP", body:"Support ABC, maintain cerebral perfusion and manage arrhythmias.",
       points:["SpO₂ <b>94–98%</b>; don't hyperventilate; don't try to normalise a raised EtCO₂","12-lead ECG after a medical arrest; STEMI → PCI-capable facility","Adult SBP &gt;90 or MAP &gt;65 (MAP 70–80 for isolated TBI); 250 ml boluses. Paediatric SBP (age × 2) + 70, <b>10 ml/kg</b> boluses","Correct RBS &lt;4.0: adults D10 50 ml; children 2 ml/kg (max 50 ml)","Avoid rapid movement for up to 10 minutes after ROSC","<b>Cooling (new):</b> comatose <b>adult</b> after a <b>medical</b> arrest: ice packs to the axillae and groin. Don't let temperature drop <b>below 33 °C</b>, and tell the hospital"], src:"CPG 2.6 pp.54–56"},
      {type:"sort", drop:true, label:"Cooling", scope:"AP", prompt:"Ice-pack cooling after ROSC?", bins:["Start ice packs","No cooling"],
       cards:[{t:"Adult, medical arrest, GCS 3 after ROSC",b:0,why:"Comatose adult after a medical arrest: ice packs to the axillae and groin."},{t:"Adult, medical arrest, now awake and talking",b:1,why:"Cooling is for comatose patients only."},{t:"Adult, temperature already 32.8 °C",b:1,why:"Temperature must not fall below 33 °C."},{t:"8-year-old, comatose after ROSC",b:1,why:"Cooling is for comatose adults only."}],
       explain:"Cooling is for comatose adults after a medical arrest, and temperature must not fall below 33 °C. In all patients, avoid hyperthermia.", src:"CPG 2.6 p.55"}
     ]},
     {id:"cl-1", title:"Call 1: Collapse at Home", scene:"code", call:"medical", steps:["clbrief","ccpads","cllive","ccrosc","ccice","clhand","cldeb"].map(stage=>({type:"stage",stage}))}
    ]},
    {title:"Trauma and paediatric arrest", lessons:[
     {id:"ca-2", title:"Adult Trauma Arrest", steps:[
      {type:"choice", label:"Case", pop:"Adult trauma arrest", scope:"AP", prompt:"An adult in traumatic cardiac arrest after a high-speed collision. Which approach fits v2.6?",
       old:{0:"tarr"},options:["Prioritise adrenaline, following adult medical drug timing","Prioritise HOTT causes; adrenaline after volume replacement","Delay all interventions until you reach the hospital"], answer:1,
       fb:["Adult medical timing must not be reused for trauma arrest.",null,"Trauma arrest priorities start on scene."],
       explain:"Prioritise the HOTT causes, keep scene time to the minimum and give adrenaline only after volume replacement. Trauma arrest has its own priorities and its own drug timing.", src:"CPG 2.2 pp.38–40"},
      {type:"read", title:"Trauma arrest priorities", pop:"Adult trauma arrest", scope:"AP", body:"Treat the reversible traumatic causes first (<b>HOTT</b>: hypovolaemia, oxygenation, tension pneumothorax, tamponade) and keep scene time to a minimum. Correct them at the same time as compressions. If there aren't enough people to do both, <b>correct the reversible causes first</b>.",
       points:["<b>Chest decompression:</b> bilateral finger thoracostomy by CCPs, or needle decompression by Delta or CCPs. APs may perform needle decompression <b>under supervision</b> in trauma arrest","<b>No adrenaline</b> until reversible causes are managed and at least <b>500 ml normal saline</b> has been given","Then adrenaline every 4 minutes","Amiodarone as in medical arrest: 300 mg after the 3rd shock, 150 mg after the 5th","Gastric tube via SGA: APs and CCPs"], src:"CPG 2.2 pp.38–41"}
     ]},
     {id:"cc-4", title:"Hands-on: Trauma Arrest", scene:"code", steps:[{type:"stage",stage:"ccloop",variant:"trauma"}]},
     {id:"ca-3", title:"Paediatric Arrest", steps:[
      {type:"read", title:"Paediatric changes", pop:"Paediatric arrest", scope:"AP", body:"Start CPR for no signs of life, or for HR <b>&lt;60 with poor perfusion</b> (pallor, mottling, central cyanosis).",
       points:["<b>Pads:</b> under 25 kg, anterior-posterior is first choice. <b>Weight:</b> use the actual weight from parents or caregivers; use an age-based formula only if it isn't available","<b>5 ventilations</b>, then CPR at <b>15:2</b>","Depth at least one-third of the chest (5–6 cm adolescents), 100–120/min; <b>two-thumb encircling</b> for infants &lt;1 year","Adrenaline: non-shockable as soon as possible; shockable <b>after 4 minutes of CPR</b>; then every 4 minutes","Amiodarone <b>5 mg/kg</b> after the 3rd shock (max 300 mg) and after the 5th (max 150 mg)","Ventilation rate with an advanced airway: &lt;1 y 25 · 1–8 y 20 · 8–12 y 15 · &gt;12 y 10 per minute","<b>Trauma (CPG 2.4):</b> treat the reversible causes first. No adrenaline until they are managed and a 10 ml/kg normal saline bolus is in. Without ROSC, continue resuscitation and transport","<b>CCPs:</b> may consider ETI after ~10 min; needle decompression CCP only"], src:"CPG 2.3–2.4 pp.42–49 · Summary p.2"},
      {type:"chain", label:"Doses", pop:"Paediatric arrest", scope:"AP", prompt:"An 18 kg child is in asystole. Work out each dose.",
       fields:[{lab:"Adrenaline 0.01 mg/kg",expr:"0.01 mg/kg × 18 kg",answer:0.18,unit:"mg",fbv:{"1.8":"1.8 is the volume in ml of 1:10,000. The dose is in mg: 0.01 × 18.","0.018":"Check the decimal: 0.01 × 18 = 0.18 mg."}},
               {lab:"Fluid bolus 10 ml/kg",expr:"10 ml/kg × 18 kg",answer:180,unit:"ml",fbv:{"360":"That's 20 ml/kg. Paediatric arrest boluses are 10 ml/kg, up to 3 times."}},
               {lab:"Energy 4 J/kg (if it becomes shockable)",expr:"4 J/kg × 18 kg",answer:72,unit:"J",fbv:{"36":"That's 2 J/kg. Defibrillation is 4 J/kg.","144":"That's 8 J/kg, the CCP maximum. Start at 4 J/kg."}},
               {lab:"Dextrose 10% 2 ml/kg (if hypoglycaemic)",expr:"2 ml/kg × 18 kg",answer:36,unit:"ml",fbv:{"45":"That's 2.5 ml/kg, the v2.5 dose. It's now 2 ml/kg.","90":"That's 5 ml/kg. Dextrose 10% is 2 ml/kg."}}],
       explain:"Adrenaline 0.18 mg (1.8 ml of 1:10,000) as soon as possible, then every 4 minutes. Fluid 180 ml, up to 3 times. Energy 72 J. Dextrose 10% 36 ml if hypoglycaemic.", src:"CPG 2.3 pp.42–43"},
      {type:"choice", label:"Trauma", pop:"Paediatric trauma arrest", scope:"AP", prompt:"A 20 kg child is in traumatic cardiac arrest, in PEA. The reversible causes have been treated and IV access is in. No fluid has been given yet. What comes next?",
       options:["Normal saline 200 ml, then adrenaline 0.2 mg","Normal saline 500 ml, then adrenaline 0.2 mg","Adrenaline 0.2 mg now, then normal saline 200 ml"], answer:0,
       fb:[null,"At least 500 ml is the adult volume. For a child, give a 10 ml/kg bolus: 200 ml.","That is the timing for a paediatric medical arrest. In trauma arrest, the fluid bolus comes before adrenaline."],
       explain:"Paediatric trauma arrest: no adrenaline until the reversible causes are managed and a 10 ml/kg normal saline bolus is in (20 kg: 200 ml). Then adrenaline 0.01 mg/kg every 4 minutes. Without ROSC, continue resuscitation and transport.", src:"CPG 2.4 pp.47–48"},
      {type:"choice", label:"Energy", scope:"CCP", prompt:"CCPs: a child in VF is still shockable after 5 shocks at 4 J/kg. What does v2.6 allow?",
       options:["Escalate in steps for each further shock, to a maximum of 8 J/kg","Stay at 4 J/kg for every shock, whatever the number","Go straight to 8 J/kg from the 4th shock onwards"], answer:0,
       fb:[null,"CCPs may escalate if required after 5 shocks, up to a maximum of 8 J/kg (or adult dosing).","Escalation starts only after 5 shocks, and it is stepwise, not a jump to the maximum."],
       explain:"Paediatric defibrillation is 4 J/kg. CCPs may escalate if required after 5 shocks, in steps for every further shock, to a maximum of 8 J/kg or adult dosing. APs stay at 4 J/kg.", src:"CPG 2.3 p.42"}
     ]},
     {id:"cc-5", title:"Hands-on: Paediatric Arrest", scene:"code", steps:[{type:"stage",stage:"ccpads",variant:"paed"},{type:"stage",stage:"ccloop",variant:"paed"}]}
    ]},
    {title:"Special circumstances and Solo Run", lessons:[
     {id:"ca-5", title:"Special Circumstances", steps:[
      {type:"choice", label:"Case", scope:"AP", prompt:"An adult is pulled from a swimming pool in cardiac arrest. How does ventilation start?",
       options:["Five ventilations with a BVM and 100% oxygen","Compressions only, with no ventilations until hospital","Adult medical drug timing is the only change"], answer:0,
       fb:[null,"A drowning arrest starts with 5 ventilations using a BVM and 100% oxygen.","Drowning changes how ventilation starts: 5 BVM ventilations with 100% oxygen."],
       explain:"Drowning: 5 ventilations with BVM and 100% oxygen, then standard management. Consider spinal injury (SMR mustn't delay resuscitation), hypothermia and e-CPR.", src:"CPG 2.8 p.58"},
      {type:"read", title:"Other special circumstances", scope:"AP", body:"CPG 2.8 updates these arrest situations:",
       points:["<b>Hypothermia:</b> after 3 shocks, delay further shocks until core temp &gt;30 °C; withhold adrenaline &lt;30 °C; at 30–35 °C give adrenaline every <b>6–10 minutes</b>. PEA &lt;30 °C: feel for a pulse ≥60 s and check EtCO₂. <b>Transport all</b> without signs of undeniable death; consider e-CPR","<b>Hyperthermia</b> (&gt;39 °C, e.g. heat stroke): cool environment, remove clothing, ice packs, water spray. Aim for &lt;39 °C","<b>During dialysis:</b> stop dialysis, return the blood volume with a fluid bolus, disconnect before defibrillating unless the machine is defib-proof; the dialysis access can be used for drugs","<b>Hyperkalaemia</b> is likely in renal patients with no obvious cause: calcium chloride 10% 10 ml"], src:"CPG 2.8 pp.58–59"},
      {type:"sort", drop:true, label:"Match the circumstance", scope:"AP", prompt:"Which arrest does each action belong to?", bins:["Hypothermia","Hyperthermia","Dialysis"],
       cards:[{t:"Withhold adrenaline below 30 °C",b:0,why:"Hypothermic arrest: withhold adrenaline below 30 °C."},{t:"Adrenaline every 6–10 min at 30–35 °C",b:0,why:"Hypothermic arrest at 30–35 °C: adrenaline every 6–10 minutes."},{t:"Transport all without signs of undeniable death",b:0,why:"Hypothermic arrest: transport all patients without signs of undeniable death."},{t:"Cool to below 39 °C",b:1,why:"Hyperthermic arrest: cool to below 39 °C."},{t:"Ice packs, remove clothing, water spray",b:1,why:"Hyperthermic arrest: active cooling."},{t:"Return blood volume with a fluid bolus",b:2,why:"Arrest during dialysis: stop dialysis and return the blood volume with a fluid bolus."},{t:"Disconnect before defibrillating",b:2,why:"Arrest during dialysis: disconnect before defibrillating unless the machine is defib-proof."}],
       explain:"Each special circumstance changes the standard algorithm in a specific way.", src:"CPG 2.8 p.58"},
      {type:"sort", label:"e-CPR", scope:"AP", prompt:"Medical cardiac arrest, estimated arrival at ED within 45 minutes. Does each patient meet the e-CPR criteria?", bins:["Meets the criteria","Doesn't meet"],
       cards:[{t:"52 years, witnessed collapse, immediate bystander CPR, VF, EtCO₂ 18 mmHg, no medical history",b:0,why:"All inclusion criteria met and no significant comorbidity: consider e-CPR."},
        {t:"64 years, witnessed collapse, immediate CPR, VF, EtCO₂ 20 mmHg",b:1,why:"Age must be under 60."},
        {t:"45 years, found collapsed, time of collapse unknown, VF",b:1,why:"The arrest must be witnessed, with immediate CPR."},
        {t:"48 years, witnessed collapse, immediate CPR, asystole",b:1,why:"The initial rhythm must be VF, VT or PEA."},
        {t:"55 years, witnessed collapse, immediate CPR, VF, on haemodialysis",b:1,why:"Renal failure on haemodialysis excludes e-CPR."},
        {t:"40 years, witnessed collapse, immediate CPR, PEA, EtCO₂ 8 mmHg",b:1,why:"EtCO₂ must be above 10 mmHg."}],
       explain:"e-CPR needs all of: medical arrest, age under 60, witnessed with immediate CPR, initial VF/VT/PEA, arrest to ED ≤45 minutes, EtCO₂ >10 mmHg, and no significant comorbidity (active cancer, CHF, COPD, renal failure or haemodialysis, bed-bound, dementia, prolonged down-time without CPR). If the medical history can't be determined and the CCP reasonably assumes there is no significant history, treat the patient as comorbidity free until proven otherwise.", src:"CPG 2.9 p.60"}
     ]},
     {id:"cc-7", title:"Solo Run", scene:"code", rxRun:"code", repeatMissed:true, steps:[{type:"stage",stage:"ccpads"},{type:"stage",stage:"ccloop"},{type:"stage",stage:"ccrosc"},{type:"stage",stage:"ccice"}]}
    ]},
    {title:"Related updates", lessons:[
     {id:"ca-6", title:"Cardioversion & Antiemetics", steps:[
      {type:"read", title:"Who cardioverts?", scope:"CCP", body:"Synchronised cardioversion is <b>CCP scope of practice only</b>. Your role as an AP is to recognise a life-threatening tachycardia, get a 12-lead ECG, apply the pads and request a CCP early. Know the energies so you can anticipate and support.", src:"HMCAS scope of practice · CPG 4.3–4.4"},
      {type:"choice", label:"Cardioversion", scope:"CCP", prompt:"A colleague says: \"It's 150 J for all synchronised cardioversion now.\" Is that right?",
       old:{0:"cv150"},options:["Yes, for both broad- and narrow-complex","No. 150 J is for broad-complex only","No, it's unchanged from v2.5"], answer:1,
       fb:["Narrow-complex is different: 120 J if regular, 200 J if irregular.",null,"It has changed: adult broad-complex is now 150 J (was 200 J)."],
       explain:"Adult broad-complex: 150 J (was 200 J). Adult narrow-complex: 120 J if regular, 200 J if irregular. Escalate stepwise if the first shock fails.", src:"CPG 4.3 p.77 · CPG 4.4 p.80"},
      {type:"sort", label:"Anticipate the energy", scope:"CCP", prompt:"Adult, life-threatening compromise. Which first energy will the CCP select?", bins:["120 J","150 J","200 J"],
       cards:[{t:"Regular narrow-complex (SVT)",old:"cv150",ob:1,b:0},{t:"Broad-complex tachycardia",old:"D7",ob:2,b:1},{t:"Irregular narrow-complex (AF)",old:"cv150",ob:1,b:2}],
       explain:"Broad 150 J · narrow regular 120 J · narrow irregular 200 J. Paediatric: 1–2 J/kg, escalating to max 4 J/kg.", src:"CPG 4.3–4.4"},
      {type:"read", title:"Sign-off after an antiemetic", scope:"CCP", body:"A CCP may give an antiemetic and sign the patient off to the AP crew for transport <b>only if all</b> of these are true:",
       points:["The patient is stable","There are no adverse effects","No other CCP medications have been given that aren't approved for sign-off to APs","Remember: antiemetics aren't routine; prophylaxis only for long transfers where motion sickness could be harmful (ondansetron doesn't treat motion sickness)"], src:"CPG 6.4 · ondansetron formulary"},
      {type:"choice", label:"Case", scope:"AP", prompt:"Your patient is in a broad-complex tachycardia, hypotensive and confused. No CCP is on scene. What do you do?",
       options:["Apply pads and cardiovert at 150 J yourself","12-lead ECG, apply pads and request a CCP urgently","12-lead ECG, then wait for the hospital to cardiovert"], answer:1,
       fb:["Synchronised cardioversion is CCP scope only.",null,"A life-threatening tachycardia needs a CCP now, not at hospital. Request early and prepare for arrest."],
       explain:"Recognise, prepare and escalate. Pads on means the CCP can shock straight away, and you're ready if the patient goes pulseless.", src:"HMCAS scope of practice · CPG 4.3"},
      {type:"choice", label:"Case", scope:"CCP", prompt:"A CCP gave ondansetron and ketamine analgesia and wants to sign off to you. The patient is stable. Do you accept?",
       old:{0:"handover",2:"handover"},options:["Yes, because the patient is stable","Not unless ketamine is approved for AP sign-off","Yes, antiemetic sign-off covers every drug"], answer:1,
       fb:["Stability alone isn't enough. There must also be no other CCP medications that aren't approved for sign-off.",null,"Antiemetic sign-off doesn't cover other CCP medications that aren't approved for sign-off."],
       explain:"Sign-off after an antiemetic needs all three conditions, including no other CCP medications not approved for sign-off. Otherwise the CCP continues care.", src:"CPG 6.4"}
     ]}
    ]},
    {title:"Module check", lessons:[{id:"ca-x", title:"Cardiac Check", mode:"exit", bank:"cardiac"}]}
   ]},

);
