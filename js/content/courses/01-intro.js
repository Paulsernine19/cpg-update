// Welcome slide illustrations (onboard step): dark-glass shapes with a soft glow; currentColor-free so they read the same in both themes
const OB_GLOW=id=>`<defs><filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
 <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3150"/><stop offset="1" stop-color="#151a2e"/></linearGradient>
 <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EE07A"/><stop offset="1" stop-color="#12A99A"/></linearGradient></defs>`;
const OB_ART={
 // Identify: the guideline page with the changed lines lit up under a lens
 identify:`<svg viewBox="0 0 260 220">${OB_GLOW("oi")}
  <ellipse cx="130" cy="120" rx="92" ry="70" fill="#12A99A" opacity=".16" filter="url(#oi)"/>
  <rect x="62" y="22" width="122" height="160" rx="14" fill="url(#oig)" stroke="#3a4266"/>
  <rect x="78" y="38" width="44" height="8" rx="4" fill="#5b6488"/><rect x="152" y="36" width="20" height="12" rx="6" fill="url(#oiw)"/>
  <text x="162" y="45.5" text-anchor="middle" font-size="7.5" font-weight="800" fill="#04251e" font-family="system-ui,sans-serif">2.6</text>
  <rect x="78" y="60" width="90" height="6" rx="3" fill="#3f4768"/><rect x="78" y="74" width="74" height="6" rx="3" fill="#3f4768"/>
  <rect x="74" y="86" width="98" height="14" rx="7" fill="url(#oiw)" opacity=".95"/><rect x="74" y="106" width="80" height="14" rx="7" fill="url(#oiw)" opacity=".75"/>
  <rect x="78" y="128" width="88" height="6" rx="3" fill="#3f4768"/><rect x="78" y="142" width="64" height="6" rx="3" fill="#3f4768"/><rect x="78" y="156" width="80" height="6" rx="3" fill="#3f4768"/>
  <circle cx="168" cy="110" r="34" fill="#8EE07A" opacity=".18" filter="url(#oi)"/>
  <circle cx="168" cy="110" r="27" fill="rgba(255,255,255,.08)" stroke="#e9ecf8" stroke-width="5"/>
  <path d="M188 130 L212 156" stroke="#e9ecf8" stroke-width="9" stroke-linecap="round"/></svg>`,
 // Apply: a case branching to the right decision, the chosen route glowing
 apply:`<svg viewBox="0 0 260 220">${OB_GLOW("oa")}
  <ellipse cx="130" cy="150" rx="100" ry="50" fill="#12A99A" opacity=".18" filter="url(#oa)"/>
  <path d="M130 66 C130 100 70 100 70 134" fill="none" stroke="#3a4266" stroke-width="3" stroke-dasharray="5 6"/>
  <path d="M130 66 C130 100 190 100 190 134" fill="none" stroke="#3a4266" stroke-width="3" stroke-dasharray="5 6"/>
  <path d="M130 66 L130 150" fill="none" stroke="url(#oaw)" stroke-width="5" stroke-linecap="round"/>
  <path d="M130 66 L130 150" fill="none" stroke="#8EE07A" stroke-width="10" opacity=".35" filter="url(#oa)"/>
  <circle cx="130" cy="44" r="27" fill="url(#oag)" stroke="#4b5480" stroke-width="2"/>
  <path d="M123 44h14M130 37v14" stroke="#e9ecf8" stroke-width="5" stroke-linecap="round"/>
  <circle cx="70" cy="146" r="15" fill="url(#oag)" stroke="#3a4266" stroke-width="2"/><path d="M64 140l12 12M76 140l-12 12" stroke="#7a83a8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="190" cy="146" r="15" fill="url(#oag)" stroke="#3a4266" stroke-width="2"/><path d="M184 140l12 12M196 140l-12 12" stroke="#7a83a8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="130" cy="168" r="30" fill="#8EE07A" opacity=".3" filter="url(#oa)"/>
  <circle cx="130" cy="168" r="22" fill="url(#oaw)"/><path d="M119 168l8 8 15-16" fill="none" stroke="#04251e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
 // Demonstrate: the assessment with every item ticked and a full score ring
 demo:`<svg viewBox="0 0 260 220">${OB_GLOW("od")}
  <ellipse cx="150" cy="120" rx="90" ry="70" fill="#12A99A" opacity=".14" filter="url(#od)"/>
  <rect x="46" y="38" width="112" height="148" rx="14" fill="url(#odg)" stroke="#3a4266"/>
  <rect x="80" y="28" width="44" height="18" rx="7" fill="#4b5480"/>
  ${[64,96,128].map(y=>`<circle cx="70" cy="${y+8}" r="9" fill="url(#odw)"/><path d="M65.5 ${y+8}l3.2 3.2 6-6.4" fill="none" stroke="#04251e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="88" y="${y+4}" width="54" height="8" rx="4" fill="#3f4768"/>`).join("")}
  <rect x="62" y="160" width="80" height="8" rx="4" fill="#3f4768"/>
  <circle cx="184" cy="122" r="44" fill="#8EE07A" opacity=".22" filter="url(#od)"/>
  <circle cx="184" cy="122" r="36" fill="#161b2f" stroke="#2c3354" stroke-width="8"/>
  <circle cx="184" cy="122" r="36" fill="none" stroke="url(#odw)" stroke-width="8" stroke-linecap="round" stroke-dasharray="226 226" transform="rotate(-90 184 122)"/>
  <path d="M171 122l9 9 17-18" fill="none" stroke="#f3f5fc" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

COURSES.push(
 { id:"intro", title:"Start Here", category:"Orientation", hue:"--c-intro", icon:"flag", minutes:5,
   desc:"Course objectives, app tour and a short warm-up on what changed in v2.6.",
   units:[{title:"Orientation", lessons:[
    {id:"in-1", title:"Welcome", steps:[
     {type:"onboard", slides:[
      {img:"brand/gate-fleet-phone.webp", pos:"center 74%", alt:"HMCAS LifeFlight air ambulance, response buggy and bicycles in front of the Doha skyline", logo:"brand/hmcas-wordmark.webp", title:"What’s new in CPG Version 2.6",
       text:"In effect from <b>1 October 2026</b>. Apply the updated guidelines through realistic prehospital scenarios.",
       mods:[["trauma","Trauma"],["newborn","Newborn"],["cardiac","Cardiac arrest"],["stroke","Stroke"],["final","Final assessment"]]},
      {art:"identify", kicker:"Objective 1 of 3", verb:"Identify", text:"the key changes introduced in CPG Version 2.6 that are relevant to prehospital clinical practice."},
      {art:"apply", kicker:"Objective 2 of 3", verb:"Apply", text:"the updated guidelines to make appropriate clinical decisions in realistic patient scenarios."},
      {art:"demo", kicker:"Objective 3 of 3", verb:"Demonstrate", text:"an understanding of how the updated guidelines influence patient assessment, management and clinical decision-making."}]},
     {type:"tour"}
    ]},
    {id:"in-3", title:"Still True or Changed?", mode:"diag", bank:"diag"}
   ]}]},

);
