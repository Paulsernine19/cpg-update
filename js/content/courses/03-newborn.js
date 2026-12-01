COURSES.push(
 { id:"newborn", title:"Newborn Care & Resuscitation", category:"Module 2", hue:"--c-newborn", icon:"newborn", minutes:40, requires:["intro"],
   desc:"Routine newborn care and the warm chain (CPG 12.13), then newborn resuscitation run on the CPG 2.5 flowchart.",
   coverage:"New CPG 12.13 · revised CPG 2.5",
   units:[
    {title:"Part 1 · Thermal and routine newborn care", lessons:[
     {id:"nb-2", title:"The Warm Chain", steps:[
      {type:"read", title:"Before the birth", scope:"AP", body:"Have a clear plan in place before the baby is born:",
       points:["<b>History:</b> obstetric history, including gestational age and risk factors","<b>Equipment:</b> resuscitation equipment opened, prepared and ready, with a management plan","<b>Environment:</b> a warm place of care, doors and windows closed, AC off or at the lowest setting","Request additional resources if required"],
       src:"CPG 12.13 pp.247–249"},
      {type:"read", title:"Thermal care is mandatory", scope:"AP", visual:"thposter", top:"title", body:"Keep the newborn's temperature <b>at or above 36.5 °C</b> throughout care and transport. Also:",
       points:["<b>Preterm (&lt;37 weeks):</b> thermal mattress and plastic bag wrap are also mandatory","<b>Under 32 weeks:</b> don't dry the body. Once the cord is clamped and cut, place the baby directly into the polyethylene wrap, then the cap, a dry towel or blanket, and the thermal blanket","Keep doors and windows closed. Skin-to-skin is optional: only if mother and baby are well and warm and you can monitor airway and breathing","Measure the temperature soon after birth, during transport and on arrival at hospital; record each one in the ePCR"],
       src:"HMCAS newborn thermoregulation poster · CPG 12.13 pp.247–248 · HMCAS consultant guidance (newborn thermal care video)"}
     ]},
     {id:"th-g", title:"Guided Practice", scene:"thermo", steps:[{type:"stage",stage:"thintro"},{type:"stage",stage:"th",key:"dry"},{type:"stage",stage:"th",key:"cap"},{type:"stage",stage:"th",key:"towel"},{type:"stage",stage:"th",key:"thermal"},{type:"stage",stage:"th",key:"temp1"},{type:"stage",stage:"th",key:"env"},{type:"stage",stage:"th",key:"temp2"},{type:"stage",stage:"th",key:"obs"},{type:"stage",stage:"th",key:"glu"}]},
     {id:"th-6", title:"Solo Round", scene:"thermo", thRun:true, steps:[{type:"stage",stage:"th",key:"dry"},{type:"stage",stage:"th",key:"cap"},{type:"stage",stage:"th",key:"towel"},{type:"stage",stage:"th",key:"thermal"},{type:"stage",stage:"th",key:"temp1"},{type:"stage",stage:"th",key:"env"},{type:"stage",stage:"th",key:"temp2"},{type:"stage",stage:"th",key:"obs"},{type:"stage",stage:"th",key:"glu"}]}
    ]},
    {title:"Part 2 · Newborn resuscitation", lessons:[
     {id:"nr-g", title:"Guided Resuscitation", scene:"nbr", flow:true, steps:[{type:"stage",stage:"nrintro"},{type:"stage",stage:"nrkit"},{type:"stage",stage:"nrgo",to:"cord"},{type:"stage",stage:"nrcord"},{type:"stage",stage:"nrgo",to:"infl"},{type:"stage",stage:"nrset"},{type:"stage",stage:"nrbreath"},{type:"stage",stage:"nrgo",to:"reass"},{type:"stage",stage:"nrhr",nodec:1},{type:"stage",stage:"nrgo",to:"hr"},{type:"stage",stage:"nrcomp"},{type:"stage",stage:"nrgo",to:"c30"},{type:"stage",stage:"nrmon"},{type:"stage",stage:"nrglu"},{type:"stage",stage:"nrxtra"},{type:"stage",stage:"nrdeb"}]},
     {id:"nr-6", title:"Solo Run", scene:"nbr", flow:true, rxRun:"nbr", steps:[{type:"stage",stage:"nrkit"},{type:"stage",stage:"nrgo",to:"cord"},{type:"stage",stage:"nrcord"},{type:"stage",stage:"nrgo",to:"infl"},{type:"stage",stage:"nrset"},{type:"stage",stage:"nrbreath"},{type:"stage",stage:"nrgo",to:"reass"},{type:"stage",stage:"nrhr",nodec:1},{type:"stage",stage:"nrgo",to:"hr"},{type:"stage",stage:"nrcomp"},{type:"stage",stage:"nrgo",to:"c30"},{type:"stage",stage:"nrmon"},{type:"stage",stage:"nrglu"},{type:"stage",stage:"nrxtra"}]},
     {id:"nb-5", title:"Very Early Births", steps:[
      {type:"read", title:"Very early births", scope:"AP", body:"CPG 12.13 and 2.5:",
       points:["Babies born <b>under 20 weeks</b> are not viable and resuscitation is not required","They may show brief reflex activity (gasps, chest wall pulsation, twitches), usually in the first minute. These are not signs of viable life","Explain gently to the parents that the baby has been born too early to survive, and that they may see these movements","Wrap the baby and offer the parents the chance to hold them","Over 20 weeks, or gestation unknown with signs of life: resuscitate per CPG 2.5","<b>If in doubt, resuscitate.</b> Once started prehospitally, resuscitation is not stopped"], src:"CPG 12.13 pp.247–248 · CPG 2.5 p.52"},
      {type:"choice", label:"Gestation unknown", scope:"AP", prompt:"The mother isn't sure of her dates. The baby is small and gasping. What do you do?",
       options:["Withhold resuscitation, as the baby looks very premature","Begin resuscitation, as there are signs of life","Wait a minute to see if the gasps continue"], answer:1,
       fb:["With unknown gestation and signs of life, start resuscitation. If in doubt, resuscitate.",null,"Gasping is a sign of life. Start resuscitation without waiting."],
       explain:"If gestation is unknown and there are signs of life, or if in any doubt, start resuscitation.", src:"CPG 12.13 p.247"}
     ]}
    ]},
    {title:"Module check", lessons:[{id:"nb-x", title:"Newborn Check", mode:"exit", bank:"newborn"}]}
   ]}
);
