/* ============================ TXA HANDS-ON WORKBENCH (prototype) ============================
   Equipment drawn in code (SVG). The learner does each action:
   move the 50 mL syringe to a target (drag it, or tap it then tap the target), then pull or push the plunger.
   Fluid really moves: bag, syringe, ampoules and kidney basin update as the plunger moves.
   Free order with consequences: rules are checked when the syringe leaves a target (and on a few immediate actions),
   using the existing TXA feedback titles so the Solo Run report keeps working.
   Prototype scope: make room (draw 10 mL, discard), double-check, snap ampoules, draw up 1 g, inject into the bag.
   Fluid colours are teaching aids (saline blue, TXA violet); both are clear in reality. */
const WB={W:900,H:600,SC:.7,ML:4};                      // syringe: 4 px per mL along the barrel, scaled by SC
// docking points: tip position and direction (up: tip at top, plunger pulled downward; down: tip at bottom, plunger pulled upward)
const WB_DOCK={bag:{x:400,y:311,dir:"up",lab:"saline bag port"},basin:{x:700,y:420,dir:"down",lab:"kidney basin"},a0:{x:130,y:432,dir:"down",lab:"ampoule 1"},a1:{x:200,y:432,dir:"down",lab:"ampoule 2"},tap:{x:523,y:662,dir:"down",lab:"three-way tap"}};
// patient's arm with cannula and three-way tap, below the tray once the bag is labelled (photo tx/wb/arm.webp, 710×360, side port tip at 490,92)
const WB_ARM={x:180,y:600,k:.7},WB_TAP=[WB_ARM.x+490*WB_ARM.k,WB_ARM.y+92*WB_ARM.k];
const wbWH=st=>[WB.W,st&&st.labeled?840:WB.H];
const WB_REST={x:520,y:400};                           // syringe lying on the tray, tip pointing left
const wbV=s=>s.nss+s.txa;
// expiry printed on the ampoules: good stock well in date, an unfit ampoule expired two months ago (both from today's date, so they never go stale)
const wbMY=m=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+m);return String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear();};
const wbExpOk=()=>wbMY(18),wbExpBad=()=>wbMY(-2);
const wbAmpNew=()=>({txa:5,open:false,ok:false,bad:null,exp:wbExpOk()});
// unfit ampoule: never in the first guided run; afterwards in about 6 runs out of 10, guided or solo, so it can't be predicted
function wbFault(st){if(P.txMode==="guided"&&!(P.l&&P.l.txRun)&&!(S.txGuided>=1))return;if(Math.random()>=.6)return;
  const a=st.amps[Math.random()<.5?0:1];a.bad=Math.random()<.5?"exp":"clar";if(a.bad==="exp")a.exp=wbExpBad();}
function wbInit(st){Object.assign(st,{syr:{nss:0,txa:0,at:null},bag:{nss:100,txa:0},amps:[wbAmpNew(),wbAmpNew()],basin:{nss:0,txa:0},volQ:false,volOk:false,dqNote:null,
  checked:false,lineOn:false,room:false,added:false,labeled:false,turns:0,mixed:false,doseOk:false,doseDiscarded:false,rateOk:false,setOn:false,stopOn:false,running:false,chamber:0,primed:false,priming:false,clampOpen:false,done:false,sel:false,msg:null,glass:{t0:null,t1:null,a0:null,a1:null},glassSel:null,label:null,rate:false,brief:true});wbFault(st);}
// opening brief: what the learner must achieve; Start opens once the tray is ready
function wbBriefHTML(st){const c=wbCase(),g=P.txMode==="guided",wait=typeof D3!=="undefined"&&S.bench3!==false&&D3.loading();
  return `<div class="wb-brief" role="dialog" aria-modal="true" aria-labelledby="wbBriefH"><div class="wb-bcard"><p class="kicker">${g?"Guided preparation":"Solo run"}</p>
   <h3 id="wbBriefH">Prepare IV tranexamic acid for a child</h3>
   <p class="wb-bpt"><b>${c.name}</b><span>${c.ageLabel}</span></p>
   <p>Prepare the TXA infusion and the correct dose for this patient from the paediatric dose chart.${g?"":" No hints in this run."}</p>
   <button class="btn" data-tr="brief-go" ${wait?"disabled":""}>${wait?"Preparing the tray…":"Start"}</button></div></div>`;}
/* ---------- drawing: realistic equipment, gloved hands ---------- */
const wbFluid=s=>{const v=wbV(s);if(v<.05)return "none";const f=s.txa/v;return f>.95?"url(#wbTxa)":f<.05?"url(#wbNss)":"url(#wbMix)";};
// nitrile glove, drawn in a hand-local frame
const WB_GLOVE=`<g class="wb-glove">
 <path d="M-30 58q-4 22 0 40h62q4-18 0-40z" class="gc"/><path d="M-30 66h62M-30 74h62M-31 82h63M-31 90h63" class="gr"/>
 <path d="M-58 -30q-8-10-2-18q7-8 16-2l20 22q8 10 4 22z" class="gf"/>
 <path d="M-27 -44q-2-30 4-40q5-7 11-4q5 3 5 10v36z" class="gf"/>
 <path d="M-9 -48q-1-36 5-46q5-7 11-4q5 3 5 10v42z" class="gf"/>
 <path d="M10 -46q0-32 6-41q5-6 10-3q5 3 5 10v36z" class="gf"/>
 <path d="M28 -36q1-24 6-31q4-5 9-2q4 3 4 9l-2 28z" class="gf"/>
 <path d="M-36 -18q-4-20 6-30q10-6 32-6q30 0 40 8q10 10 6 34q-2 30-8 52q-4 12-34 12q-30 0-36-14q-8-24-6-56z" class="gp"/>
 <path d="M-27 -48q4 4 0 8M-9 -52q4 4 0 8M10 -50q4 4 0 8M28 -40q4 4 0 8" class="gk"/>
 <path d="M-26 -84q3-3 6 0M-8 -94q3-3 6 0M11 -87q3-3 6 0M29 -67q3-3 6 0" class="gn"/>
 <ellipse cx="6" cy="-6" rx="22" ry="30" class="gh"/><path d="M-20 20q16 8 38 0M-14 36q12 5 26 0" class="gw"/>
 <path d="M-50 -38q6 4 10 10" class="gk"/></g>`;
const wbHand=(x,y,rot,sc,cls="")=>`<g class="wb-hand ${cls}" transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">${WB_GLOVE}</g>`;
// photos (tx/wb/). Measured on the originals: barrel 0 mL at x=254, 23.6 px per mL; plunger stopper front x=92, handle centre x=2030.
const WBI=n=>TXM("wb/"+n+".webp");
const wbImg=(n,x,y,w,h,ex="")=>`<image href="${WBI(n)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${ex}/>`;
// photo along the syringe axis: photo x → local +y (from px0, placed at ty), photo y → local x (centred on pyc)
const wbRot=(n,W,H,px0,pyc,sx,sy,ty,ex="")=>`<g transform="translate(0 ${ty}) rotate(90)">${wbImg(n,-px0*sx,-pyc*sy,W*sx,H*sy,ex)}</g>`;
const WB_HANDLE=311; // stopper front → handle centre, local units
const wbCarry=()=>`<g class="wb-hand hold" transform="rotate(90)">${wbImg("hand-carry",150-620*.15,-360*.15,1942*.15,809*.15)}</g>`;
const wbNeedle=s=>`<g class="wb-ndl">${s.at==="bag"?`<clipPath id="wbNdClip"><rect x="-30" y="-27" width="60" height="40"/></clipPath>`:""}<g ${s.at==="bag"?'clip-path="url(#wbNdClip)"':""}>${wbRot("needle",2172,724,2082,360,.04,.04,-4)}</g></g>`;
function wbSyringe(st){const s=st.syr,v=wbV(s),d=s.at?WB_DOCK[s.at]:null,flip=d&&d.dir==="down";
  const tf=d?`translate(${d.x} ${d.y}) rotate(${flip?180:0}) scale(${WB.SC})`:`translate(${WB_REST.x} ${WB_REST.y}) rotate(-90) scale(${WB.SC})`;
  const stop=14+v*WB.ML;
  return `<g id="wbSyr" class="wb-syr ${st.sel?"sel":""} ${d?"docked":""}" transform="${tf}">
   ${(d&&s.at!=="tap")||st.sel?wbNeedle(s):""}
   ${wbRot("barrel",2172,724,254,372,.1695,.1695,14)}
   <rect id="wbSyrFluid" x="-20" y="14" width="40" height="${Math.max(0,v*WB.ML)}" fill="${wbFluid(s)}" class="wb-sfl"/>
   <g id="wbPl" transform="translate(0 ${stop})">${d?`<clipPath id="wbPlClip"><rect x="-40" y="-10" width="80" height="${WB_HANDLE}"/></clipPath>`:""}<g ${d?'clip-path="url(#wbPlClip)"':""}>${wbRot("plunger",2172,724,92,378,.1605,.115,0)}</g></g>
   <rect x="-28" y="-8" width="56" height="300" fill="transparent" data-syr="1"/>
   <g id="wbPl2" transform="translate(0 ${stop})"><rect x="-26" y="${WB_HANDLE-10}" width="52" height="20" fill="transparent" class="wb-handle-hit" data-h="1"/>
    ${d?`<g class="wb-plhint" transform="translate(0 ${WB_HANDLE-210})"><path d="M44 196l8-10 8 10M44 230l8 10 8-10M52 188v50" /></g>${wbRot("hand-plunger",992,724,130,276,.18,.18,WB_HANDLE,'class="wb-hand pl"')}`:""}
    <rect x="-34" y="${WB_HANDLE-16}" width="68" height="${d?110:36}" fill="transparent" data-h="1"/></g>
   ${s.carry?wbCarry():""}</g>`;}
function wbBag(st){const b=st.bag,v=b.nss+b.txa,top=36+(100-Math.min(100,v))*2.26,sx=(.9+.1*Math.min(1,v/100)).toFixed(3);
  return `<g class="wb-bag" data-zone="bag"><g id="wbBagRot" transform="rotate(${st.rot||0} 415 150)"><g id="wbBagShape" transform="translate(415 0) scale(${sx} 1) translate(-415 0)">
   ${wbImg("bag",320,13.8,191,286.6,'filter="url(#wbSh)"')}
   <clipPath id="wbBagClip"><rect x="350" y="36" width="130" height="224" rx="12"/></clipPath>
   <rect id="wbBagFluid" x="345" y="${top}" width="140" height="${262-top}" fill="${wbFluid(b)}" clip-path="url(#wbBagClip)" class="wb-bfl"/>
   <rect id="wbBagAir" x="345" y="30" width="140" height="${Math.max(0,top-36)}" clip-path="url(#wbBagClip)" class="wb-air"/><path id="wbBagLine" d="M350 ${top}h130" class="wb-meniscus" style="opacity:${top>38?1:0}"/>
   ${st.labeled?`<g class="wb-sticker"><rect x="352" y="196" width="126" height="56" rx="3"/><text x="358" y="211" class="wb-t sb">Tranexamic Acid</text><rect x="444" y="200" width="18" height="15" class="wb-stbox"/><text x="453" y="211" text-anchor="middle" class="wb-t b">${txEsc((P.lab&&P.lab.conc)||"")}</text><text x="464" y="206" class="wb-t xs">mg/</text><text x="464" y="213" class="wb-t xs">mL</text><text x="358" y="228" class="wb-t s">${txEsc((P.lab&&P.lab.date)||"")} ${txEsc((P.lab&&P.lab.time)||"")} · ${txEsc((P.lab&&P.lab.weight)||"")} kg</text><text x="358" y="243" class="wb-t s">1000 mg in 10 mL → 100 mL</text></g>`:""}
   <g id="wbSwirl" class="wb-swirl"><circle cx="400" cy="240" r="8"/><circle cx="400" cy="240" r="16"/></g>
   <rect x="345" y="30" width="140" height="232" rx="14" class="wb-bagbody"/></g>
   <rect x="389" y="262" width="22" height="32" rx="6" class="wb-portring"/></g>
   <rect x="343" y="28" width="145" height="234" fill="transparent" data-bagbody="1"/>
   <rect x="370" y="250" width="60" height="70" fill="transparent" data-zone="bag" class="wb-dz" rx="10"/></g>`;}
const wbAmpLv=t=>t/5*86;
function wbAmp(st,i){if(st.glass["a"+i])return "";const a=st.amps[i],x=i?200:130,lv=wbAmpLv(a.txa);
  return `<g class="wb-amp ${a.open?"open":""}" data-amp="${i}"><rect x="${x-13}" y="${547-lv}" width="26" height="${lv}" fill="url(#wbTxa)" rx="3" class="wb-afl"/>
   <ellipse cx="${x}" cy="548" rx="17" ry="4" class="wb-shadow"/>
   ${wbImg(a.open?"amp-open":"amp",x-55,392,110,165,'class="wb-ampimg"')}<rect x="${x-13}" y="${547-lv}" width="26" height="${lv}" fill="url(#wbTxa)" rx="3" class="wb-afl2"/>
   <rect x="${x-24}" y="392" width="48" height="160" fill="transparent" data-amp="${i}" data-zone="a${i}" class="wb-dz ${a.open?"":"shut"}" rx="10"/></g>`;}
const wbBench3=()=>wd3()&&S.bench3!==false;
function wbScene(st){const b=st.basin,bv=b.nss+b.txa,c=st.cam||wbCam(st),[sw,sh]=wbWH(st);
  // the 3D engine is still loading: a quiet placeholder of the same size, not the photo tray (which is only the fallback when 3D cannot run)
  if(S.bench3!==false&&typeof D3!=="undefined"&&!D3.want()&&D3.loading())return `<div class="wb3 wb3-wait" style="--ar:${sw/sh};--arv:${sh/sw}" role="status">${st.brief?"":"<p>Preparing the tray…</p>"}</div>`;
  if(wbBench3())return `<div class="wb3 ${wbDrawOpen(st)?"is-draw":""} ${st.stuck?"cue-stuck":""}" style="--ar:${sw/sh};--arv:${sh/sw}" ${wbDrawOpen(st)?`role="application" tabindex="0" aria-label="Syringe in the ${WB_SRC[st.syr.at]}, on the preparation tray. Drag the plunger away from the needle to draw, towards it to push. Arrow keys move it by 0.5 mL. Escape takes the syringe off."`:`role="img" aria-label="Preparation tray: saline bag, 50 mL syringe, two TXA ampoules, kidney basin, sharps bin, label${st.labeled?", the patient's arm with the three-way tap":""}"`}><div class="wd3 wb3-in">${wbDrawOpen(st)?'<div class="wd3-tag" id="wd3Tag" hidden></div>':""}${wbCuesHTML(st)}</div></div>`;
  return `<svg class="wb-svg" style="--ar:${sw/sh}" viewBox="${c.join(" ")}" role="img" aria-label="Preparation tray">
  <defs><linearGradient id="wbNss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE6FB" stop-opacity=".8"/><stop offset=".3" stop-color="#93C0EC" stop-opacity=".92"/><stop offset="1" stop-color="#5E96D6" stop-opacity=".95"/></linearGradient>
   <linearGradient id="wbTxa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7DEFB" stop-opacity=".8"/><stop offset=".3" stop-color="#BCA6EC" stop-opacity=".92"/><stop offset="1" stop-color="#8E6FD4" stop-opacity=".95"/></linearGradient>
   <linearGradient id="wbMix" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE3FB" stop-opacity=".8"/><stop offset=".3" stop-color="#A8B4EC" stop-opacity=".92"/><stop offset="1" stop-color="#7484D6" stop-opacity=".95"/></linearGradient>
   <radialGradient id="wbGlove" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#9CC4FF"/><stop offset=".45" stop-color="#5F98F0"/><stop offset="1" stop-color="#3466C4"/></radialGradient><linearGradient id="wbCuff" x1="0" x2="1"><stop offset="0" stop-color="#4C82DE"/><stop offset=".5" stop-color="#78A8F5"/><stop offset="1" stop-color="#3E72CF"/></linearGradient>
   <filter id="wbSh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="3" dy="6" stdDeviation="5" flood-color="#0B2A55" flood-opacity=".35"/></filter></defs>
  ${wbImg("tray",-7.8,-5.9,918,606)}
  <g class="wb-deco">${st.labeled?"":wbImg("label-blank",35.4,45.4,209,137,'filter="url(#wbSh)"')}${wbImg("sharps",758.7,38.3,122.7,184,'filter="url(#wbSh)"')}</g>
  ${wbBag(st)}
  <g class="wb-basin" data-zone="basin">${wbImg("basin",587.7,441.6,226,113,'filter="url(#wbSh)"')}
   ${bv>.05?`<ellipse id="wbPud" cx="700" cy="500" rx="${Math.min(60,18+bv*4)}" ry="${Math.min(14,5+bv)}" fill="${wbFluid(b)}"/>`:""}<rect x="590" y="430" width="220" height="130" fill="transparent" data-zone="basin" class="wb-dz" rx="16"/></g>
  ${wbArm(st)}${wbAmp(st,0)}${wbAmp(st,1)}
  ${st.added&&st.labeled&&!st.mixed?`<g class="wb-turns"><rect x="300" y="70" width="104" height="30" rx="15"/><text x="352" y="90" text-anchor="middle">Turns ${st.turns} of 3</text></g>`:""}
  ${wbLine(st)}
  ${wbGlass(st)}
  <path id="wbStream" class="wb-stream" d="M700 480Q702 490 700 500"/>
  <rect x="740" y="40" width="150" height="190" fill="transparent" data-sharps="1" class="wb-sz" rx="14"/>${st.labeled?"":`<rect x="36" y="46" width="208" height="138" fill="transparent" data-labelsheet="1"/>`}${wbChartSvg()}
  ${wbSyringe(st)}</svg>`;}
// laminated paediatric TXA dose chart lying on the tray (same rows as TX_CHART, HMCAS Paediatric IV TXA poster); tap it to read the full chart
function wbChartSvg(){const rows=TX_CHART.filter(r=>r.age<=14);return `<g class="wb-chart" data-chart="1" filter="url(#wbSh)"><rect x="48" y="236" width="184" height="190" rx="8" fill="#fff" stroke="#c9d3e3"/><rect x="48" y="236" width="184" height="26" rx="8" fill="#0b2a55"/><rect x="48" y="252" width="184" height="10" fill="#0b2a55"/>
  <text x="140" y="254" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Paediatric IV TXA</text>
  ${rows.map((r,i)=>`<text x="58" y="${278+i*10.4}" font-size="7.4" fill="#1d2a44">${r.age} y</text><text x="92" y="${278+i*10.4}" font-size="7.4" fill="#1d2a44">${r.weight} kg</text><text x="132" y="${278+i*10.4}" font-size="7.4" fill="#1d2a44">${r.dose} mg</text><text x="176" y="${278+i*10.4}" font-size="7.4" font-weight="700" fill="#1d2a44">${r.drawOut?"out "+r.drawOut:r.volume+" mL"}</text>`).join("")}</g>`;}
function wbArm(st){if(!st.labeled)return "";const A=WB_ARM,w=710*A.k,h=360*A.k;
  return `<g class="wb-arm"><linearGradient id="wbArmF" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
   <mask id="wbArmM"><rect x="${A.x}" y="${A.y}" width="${w}" height="${h}" fill="url(#wbArmF)"/></mask>
   <g mask="url(#wbArmM)">${wbImg("arm",A.x,A.y,w,h,'filter="url(#wbSh)"')}</g>
   <rect x="${WB_TAP[0]-70}" y="${WB_TAP[1]-60}" width="140" height="150" fill="transparent" data-zone="tap" class="wb-dz" rx="14"/></g>`;}
// IV giving set and three-way stopcock: shown only when the remaining volume in the bag is given (aged 8 and over / over 30 kg)
const WB_PORT2=[434,292],WB_LEND=[330,372],WB_LEND2=[222,460]; // WB_LEND2: luer end of the giving set (dragged to the tap) // infusion port (bag), end of the hung line
const wbStopSVG=(x,y)=>`<g class="wb-stop" transform="translate(${x} ${y})"><rect x="-17" y="-5" width="34" height="10" rx="4" class="wb-clear"/><rect x="-4" y="4" width="8" height="12" rx="2" class="wb-clear"/>
  <path d="M0 -16v32M-16 0h32" class="wb-stoph" transform="translate(0 -8) scale(.7 .35)"/><circle cx="0" cy="-8" r="5" class="wb-stoph2"/></g>`;
// IV giving set photos: coiled on the tray; once connected, spike + drip chamber under the bag's blue port, tubing (drawn) to the roller clamp
function wbLine(st){let h="";
  if(!st.setOn){h+=`<g data-item="set" class="wb-item">${wbImg("set-coiled",540.8,152.2,210.1,140.1,'filter="url(#wbSh)"')}<rect x="545" y="160" width="200" height="126" fill="#000" fill-opacity="0" stroke="none"/></g>`;}
  else{h+=`<g class="wb-line"><clipPath id="wbSetClip"><rect x="400" y="290" width="70" height="92"/></clipPath>
     <path d="M434 376C434 412 424 430 404 430" class="wb-tube full"/>
     ${st.lineOn?`<path d="M258 428C170 440 150 560 300 590S${WB_TAP[0]} 560 ${WB_TAP[0]} ${WB_TAP[1]+6}" class="wb-tube full"/>${wbImg("set-clamp",254,404.2,152,50.7)}`
       :`<g data-item="lend" class="wb-item">${wbImg("set-clamp",254,404.2,152,50.7)}<path d="M258 428q-26 0-34 18" class="wb-tube full"/><rect x="214" y="444" width="16" height="22" rx="4" fill="#eef2f7" stroke="#b9c3d2"/><rect x="200" y="396" width="210" height="76" fill="#000" fill-opacity="0" stroke="none"/></g>`}
     <rect x="424" y="356" width="20" height="12" rx="3" fill="url(#wbNss)" opacity=".7"/>${st.running?`<circle cx="434" cy="322" r="2.4" fill="#9CC8F2" class="wb-drop"/>`:""}
     <g clip-path="url(#wbSetClip)">${wbImg("set-top",347.1,230.4,173.8,231.7)}</g></g>`;}
  return h;}
const WB_GPOS={t0:[278,552],t1:[330,552],a0:[404,552],a1:[478,552]};
function wbGlass(st){return Object.keys(st.glass).filter(k=>st.glass[k]==="tray").map(k=>{const [x,y]=WB_GPOS[k],top=k[0]==="t";
    return `<g class="wb-glasspc ${st.glassSel===k?"sel":""}" data-glass="${k}" transform="translate(${x} ${y})"><ellipse cx="0" cy="-2" rx="${top?20:30}" ry="5" class="wb-shadow"/>${top?wbImg("amp-top",-26,-81,52,81):wbImg("amp-open",-55,-165,110,165)}<rect x="${top?-28:-34}" y="${top?-84:-120}" width="${top?56:68}" height="${top?90:124}" fill="transparent" data-glass="${k}"/></g>`;}).join("");}
/* ---------- camera: zooms to the syringe and its target, follows the plunger ---------- */
function wbCam(st,A){A=A||st.camA||WB.W/WB.H;const s=st.syr,[W,H]=wbWH(st);if(!s.at||s.at==="tap"){if(A>=W/H)return [0,0,W,H];const h=W/A;return [0,(H-h)/2,W,h];}
  const d=WB_DOCK[s.at],v=wbV(s),hand=d.y+(d.dir==="up"?1:-1)*WB.SC*(520+v*WB.ML);
  let y0=Math.min(d.y,hand)-50,y1=Math.max(d.y,hand)+40;if(s.at==="bag")y0=Math.min(y0,190);if(s.at==="basin")y1=Math.max(y1,565);if(s.at[0]==="a")y1=Math.max(y1,578);
  let h=Math.max(300,y1-y0),w=h*A;if(w>WB.W){w=WB.W;h=WB.W/A;}
  let x=d.x-w/2;x=Math.max(0,Math.min(WB.W-w,x));let y=(y0+y1)/2-h/2;y=h>H?(H-h)/2:Math.max(0,Math.min(H+130-h,y));return [x,y,w,h];}
// smooth move between camera positions (instant with reduced motion or during plunger drags)
function wbCamTo(st,svg,target,instant){const from=(st.cam||target).slice();st.cam=target.slice();
  if(instant||matchMedia("(prefers-reduced-motion: reduce)").matches){svg.setAttribute("viewBox",target.join(" "));return;}
  const t0=performance.now(),D=450,ease=k=>1-Math.pow(1-k,3);cancelAnimationFrame(st.camRaf);
  const step=now=>{const k=Math.min(1,(now-t0)/D),e=ease(k),c=from.map((a,i)=>a+(target[i]-a)*e);if(!svg.isConnected)return;svg.setAttribute("viewBox",c.join(" "));if(k<1)st.camRaf=requestAnimationFrame(step);};
  st.camRaf=requestAnimationFrame(step);}
/* ---------- guidance, readouts, feedback ---------- */
function wbNext(st){const s=st.syr;if(st.done)return null;
  if(!st.room)return s.nss>0?(s.at==="bag"?"leave":"basin"):"bag";
  if(s.nss>0&&!st.added)return "basin";
  if(!st.checked)return "check";
  const a=st.amps.findIndex(x=>x.txa>.05);if(a>=0&&!st.added)return st.amps[a].open?"a"+a:"open"+a;
  if(!st.added)return "bag";
  if(!st.labeled)return "label";if(!st.mixed)return "mix";
  const c=wbCase();if(!st.doseOk)return s.at==="bag"?"bag":"bag";
  if(c.large&&!st.doseDiscarded)return "basin";
  if(wbGlassLeft(st).length)return "sharps";if(c.large&&!st.setOn)return "set";if(c.large&&!st.lineOn)return "line";if(!c.large&&s.at!=="tap")return "tap";return "give";}
function wbCoach(st){if(st.done)return "Preparation complete. Give the dose over 10 minutes.";const off=wbTakeText(st);if(off)return off;
  const n=wbNext(st),s=st.syr,c=wbCase();
  if(st.added){
    if(n==="label")return "Label the bag now: tap the additive label.";
    if(n==="mix")return "Mix gently: drag the bag in slow turns.";
    if(n==="bag"&&!st.doseOk)return `Open the dose chart (book button at the top) for ${c.name} (${c.ageLabel}), then ${c.large?"draw out the chart volume":"draw up the dose"} from the bag.`;
    if(n==="basin")return "Discard the drawn-out volume in the kidney basin.";
    if(n==="sharps")return "Put the ampoule tops and empty ampoules in the sharps bin.";
    if(n==="give")return "Set the administration rate.";
    if(n==="tap")return "Connect the syringe to the three-way tap on the patient's cannula.";if(n==="line")return "Drag the end of the giving set to the three-way tap on the patient's cannula.";
    if(n==="set")return "Drag the IV giving set onto the bag to give the remaining volume.";if(n==="stop")return "Drag the three-way stopcock onto the end of the giving set.";if(n==="clamp")return "Open the roller clamp to start the infusion.";
    if(n==="squeeze")return "Squeeze the drip chamber to fill it about halfway.";if(n==="prime")return "Open the roller clamp to prime the line.";if(n==="closeclamp")return "Close the roller clamp now the line is full.";}
  if(n==="bag")return s.at==="bag"?(st.room?"Push the plunger to inject all of the TXA into the bag.":"Pull the plunger back to draw out exactly 10 mL of saline."):(st.room?"Take the syringe back to the bag's medication port.":"Move the syringe onto the bag's medication port.");
  if(n==="leave")return "Now take the syringe off the port.";
  if(n==="basin")return s.at==="basin"?"Push the plunger to discard all of the saline.":"Move the syringe to the kidney basin to discard the saline.";
  if(n==="check")return "Tap an ampoule to double-check it with your colleague before you open it.";
  if(n.startsWith("open"))return "Press and hold the ampoule to snap it open.";
  return s.at&&s.at.startsWith("a")?"Pull the plunger back to draw up the TXA.":"Move the syringe into the open ampoule.";}
// goal for the current stage (what to achieve); the method (wbCoach) is the level-2 hint
// is it time to take the syringe off? "done" = nothing left to do here; "maybe" = some fluid is drawn, but only the learner can say whether the volume is right (the hint must not confirm it); "" = no
function wbTake(st){const s=st.syr,at=s.at,v=wbV(s);if(!at||at==="tap")return "";if(at[0]==="a")return st.amps[+at[1]].txa<=.05?"done":"";if(at==="basin")return v<.05?"done":"";
  if(!(!st.room||st.mixed&&!st.doseOk))return v<.05?"done":"";if(v<.05)return "";return wbHideRead()||P.txMode!=="guided"?"maybe":Math.abs(v-wbTargetV(st))<.25?"done":"";}
// the crew mate says so in guided practice
function wbTakeText(st){if(P.txMode!=="guided"||P.l&&P.l.txRun||wbTake(st)!=="done")return "";const s=st.syr,at=s.at,v=wbV(s);
  return (at[0]==="a"?`Ampoule ${+at[1]+1} is empty.`:v<.05?"The syringe is empty.":`${wbMl(v)} mL drawn.`)+` Take ${v<.05?"it":"the syringe"} off${wbBench3()?": hold the barrel and pull it out":""}.`;}
function wbGoal(st){if(st.done)return "Ready. We give it over 10 minutes.";const off=wbTakeText(st);if(off)return off;const n=wbNext(st),c=wbCase();
  if(!st.room)return "Draw out 10 mL from the 100 mL bag to make room for the TXA.";
  if(st.syr.nss>.05&&st.bag.txa<.05)return "Discard the 10 mL of NSS you drew out in the kidney basin.";
  if(!st.added)return n==="check"||String(n).startsWith("open")||n[0]==="a"&&!st.syr.txa?"Prepare 1 g of TXA from the ampoules.":"Add the TXA to the bag.";
  if(n==="label")return "Make sure anyone can tell what's in this bag.";
  if(n==="mix")return "Mix the TXA through the bag: turn it slowly and gently at least 3 times. Do not shake it.";
  if(n==="bag"||n==="basin")return `Prepare ${c.name}'s dose. ${c.name} is ${c.ageLabel}.`;
  if(n==="sharps")return "Leave the tray safe before we move on.";
  if(n==="set")return "Set up to give the remaining volume.";
  if(n==="tap"||n==="line")return "Connect to the patient's cannula.";
  return "Get ready to give the dose.";}
const wbMateText=st=>P.txMode==="guided"&&st.hint>=2?wbCoach(st):wbGoal(st);
function wbMateHTML(st){return `<div class="wb-mate" aria-live="polite"><img src="${txBust(st.done?"happy":st.hint>=2?"pointing":"neutral")}" alt="" width="46" height="46"><p><b>Crew mate</b>${wbMateText(st)}</p></div>`;}
// hint ladder (guided only): 8 s idle → the target glows; 18 s → the crew mate explains the method; 30 s → a ghost hand shows the gesture
function wbHintTick(st,svg){if(P.txMode!=="guided"||st.brief||st.done||st.mix3||st.snap3||st.label||st.rate||st.dq||st.ask||(st.msg&&!st.msg.ok)||!svg.isConnected)return;
  const idle=performance.now()-(st.idleT||0),lvl=idle>30000?3:idle>18000?2:idle>8000?1:0;if(lvl>(st.hint||0)){st.hint=lvl;wbHintApply(st,svg);}}
function wbHintApply(st,svg){const wb=svg.closest(".wb");if(!wb)return;const n=wbNext(st);
  const off=wbTake(st)==="done";if(st.hint>=1)wb.dataset.glow=off?"":n.startsWith("open")?"a"+n[4]:n==="check"?"a0":n;
  const m=wb.querySelector(".wb-mate");if(m)m.outerHTML=wbMateHTML(st);
  if(st.hint>=2&&st.saidHint!==n){st.saidHint=n;txSay(wbCoach(st));}
  if(st.hint>=3&&st.ghostKey!==n&&!off){st.ghostKey=n;wbGhost(st,svg,n);}}
// ghost hand: a faint glove performs the next gesture twice
function wbGhost(st,svg,n){const s=st.syr,d=s.at&&WB_DOCK[s.at],SC=WB.SC,grip=d?[d.x,d.y+(d.dir==="up"?1:-1)*SC*100]:[WB_REST.x+70,WB_REST.y];
  const handle=d?[d.x,d.y+(d.dir==="up"?1:-1)*SC*(14+WB_HANDLE+wbV(s)*WB.ML)]:null;let from,to,kind="move";
  const pull=d&&(s.at[0]==="a"||(s.at==="bag"&&!(s.txa>.05&&!st.added)&&!st.doseOk)),axis=d?(d.dir==="up"?1:-1):0;
  if(n==="bag"||n==="basin"||n==="a0"||n==="a1"){
    if(s.at===n){from=handle;to=[handle[0],handle[1]+axis*(pull?40:-40)];}
    else{const t={bag:[400,300],basin:[700,440],a0:[130,445],a1:[200,445]}[n];from=grip;to=t;}}
  else if(n==="leave"){from=grip;to=[WB_REST.x+70,WB_REST.y+20];}
  else if(n==="check"){from=to=[130,490];kind="tap";}
  else if(n.startsWith("open")){from=to=[n[4]==="1"?200:130,490];kind="hold";}
  else if(n==="label"){from=to=[140,115];kind="tap";}
  else if(n==="give"){from=to=[420,150];kind="tap";}else if(n==="tap"){from=grip;to=[WB_TAP[0],WB_TAP[1]+10];}else if(n==="line"){from=[300,430];to=[WB_TAP[0],WB_TAP[1]+10];}
  else if(n==="set"){from=[640,220];to=[434,300];}else if(n==="stop"){from=[290,345];to=WB_LEND;}else if(n==="clamp"||n==="prime"||n==="closeclamp"){from=to=[401,372];kind="tap";}else if(n==="squeeze"){from=to=[434,320];kind="tap";}
  else if(n==="mix"){from=to=[420,150];kind="circle";}
  else if(n==="sharps"){const k=wbGlassLeft(st)[0],p=WB_GPOS[k];from=p?[p[0],p[1]-50]:[300,520];to=[810,130];}
  if(!from)return;let host=svg,mp=p=>p,k3=1;
  if(!(svg instanceof SVGSVGElement)){if(typeof D3==="undefined")return;const r=svg.getBoundingClientRect();host=svg.querySelector(".wb3-ghost");if(!host){host=document.createElementNS("http://www.w3.org/2000/svg","svg");host.setAttribute("class","wb3-ghost");svg.appendChild(host);}
    host.setAttribute("viewBox",`0 0 ${r.width} ${r.height}`);mp=p=>D3.benchScreen(p[0],p[1]);k3=r.width/(wdVert()?600:900)*1.15;}
  const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","wb-ghost");g.innerHTML=WB_GLOVE;host.appendChild(g);
  const D=kind==="move"?1500:kind==="circle"?1800:900,t0=performance.now(),reps=2,ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  const step=now=>{if(!g.isConnected)return;const e=(now-t0)/D,r=Math.floor(e),k=e-r;if(r>=reps){g.remove();return;}
    let x,y,pos,sc=.5;if(kind==="move"){const q=ease(Math.min(1,k*1.2));const A=mp([from[0],from[1]+30]),B=mp([to[0],to[1]+30]);pos=[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q];}
    else if(kind==="circle"){const a=k*Math.PI*2;x=from[0]+Math.cos(a)*34;y=from[1]+Math.sin(a)*22;}
    else{x=from[0];y=from[1];sc=.5*(kind==="hold"?(k<.7?.9:1):(Math.abs(k-.4)<.15?.88:1));}
    {const q=pos||mp([x,y+30]);g.setAttribute("transform",`translate(${q[0]} ${q[1]}) scale(${sc*k3})`);}g.style.opacity=k<.1?k*10*.55:k>.9?(1-k)*10*.55:.55;requestAnimationFrame(step);};
  requestAnimationFrame(step);}
function wbSrText(st){const s=st.syr,v=wbV(s),b=st.bag,bv=b.nss+b.txa,at=s.at?WB_DOCK[s.at].lab:"on the tray";
  return `Syringe ${at}, ${v<.05?"empty":wbMl(v)+" mL"}. Bag ${wbMl(bv)} mL${st.labeled?", labelled":""}${st.mixed?", mixed":""}. Next: ${wbGoal(st)}`;}
function wbShotsHTML(st){const sh=(st&&st.shots)||[],rd=(st&&st.reads)||[];if(!sh.length&&!rd.length)return "";
  return `<div class="wbd-shots">${sh.length?`<span class="label">Your draws</span><div class="wbd-row">${sh.map(x=>{const ok=x.t==null||Math.abs(x.v-x.t)<=x.tol;return `<figure class="${ok?"ok":"no"}">${x.img?`<img src="${x.img}" alt="Syringe at the ${x.src}, reading ${wbMl(x.v)} mL">`:""}<figcaption><b>${x.src}</b> ${wbMl(x.v)} mL${x.t!=null?` · target ${wbMl(x.t)} mL`:""}</figcaption></figure>`;}).join("")}</div>`:""}
   ${rd.length?`<p class="note">Your readings: ${rd.map(r=>r.ok?`<b>${wbMl(r.said)} mL</b> (correct)`:`<b>${wbMl(r.said)} mL</b> (the syringe read ${wbMl(r.v)} mL)`).join(" · ")}</p>`:""}</div>`;}
function wbDebrief(st){const ev=P.txEvents||[],errs=ev.filter(e=>!e.ok),stages=["room","drawup","label","mix","dose","give"];
  const first=stages.filter(k=>!errs.some(e=>e.stage===k)).length,by={};errs.forEach(e=>{by[e.text]=(by[e.text]||0)+1});
  return `<div class="wb-debrief" role="status"><div class="wbd-head"><span class="label">Debrief</span><b>${first} of ${stages.length} stages right first time</b></div>
   <ul class="wbd-stages">${stages.map(k=>{const n=errs.filter(e=>e.stage===k).length;return `<li class="${n?"no":"ok"}">${n?I.warn:I.check}<span>${TX_STAGE_NAMES[k]}</span>${n?`<em>${n} mistake${n>1?"s":""}</em>`:""}</li>`}).join("")}</ul>
   ${errs.length?`<p class="note">Mistakes to remember: ${Object.keys(by).map(t=>`<b>${t}</b>${by[t]>1?" ×"+by[t]:""}`).join(" · ")}</p>`:`<p class="note">No mistakes. Try the Solo Run next: no hints, timed, and you read the syringe scale yourself.</p>`}${wbShotsHTML(st)}</div>`;}
const wbMl=v=>(Math.round(v*10)/10).toFixed(1);
const wbHideRead=()=>!!(P.l&&P.l.txRun);
function wbRead(st){if(P.l&&P.l.txRun||wbHideRead()&&!st.done)return `<div class="wb-read solo"><p class="note">Read the volume on the syringe scale.</p></div>`;const s=st.syr,b=st.bag,sv=wbV(s);
  const what=x=>{const v=wbV(x);if(v<.05)return "Empty";if(x.txa<.05)return `${wbMl(v)} mL saline`;if(x.nss<.05)return `${wbMl(v)} mL TXA (${Math.round(x.txa*100)} mg)`;return st.mixed?`${wbMl(v)} mL at 10 mg/mL (${Math.round(x.txa*100)} mg)`:`${wbMl(x.nss)} mL saline + ${wbMl(x.txa)} mL TXA`;};
  if(st.done&&!(P.l&&P.l.txRun))return wbDebrief(st);
  const bv=b.nss+b.txa,c=wbCase(),bagTxt=c.large&&st.doseOk&&st.doseDiscarded?`${wbMl(bv)} mL = ${wbMl(bv-10)} mL dose (${Math.round((bv-10)*10)} mg) + 10 mL for the set`:what(b);
  return `<div class="wb-read"><div><span class="label">Syringe</span><b id="wbRs">${what(s)}</b></div><div><span class="label">Saline bag</span><b id="wbRb">${bagTxt}</b></div></div>`;}
function wbBody(st){const g=P.txMode==="guided",n=wbNext(st),s=st.syr;
  const pk=n+"|"+(s.at||"")+"|"+Math.round(wbV(s)*2)+"|"+st.turns+"|"+wbGlassLeft(st).length;if(pk!==st.nextKey){st.nextKey=pk;st.hint=0;st.idleT=performance.now();st.ghostKey=null;st.saidHint=null;}
  const glow=g&&st.hint>=1&&n&&wbTake(st)!=="done"&&!["leave"].includes(n)?(n.startsWith("open")?"a"+n[4]:n==="check"?"a0":n):null;
  // pop-ups animate in only when they first open, not on every redraw while open
  const ck=[st.label?"label":"",st.rate?"rate":"",st.dq?"dq":"",st.ask?"ask":"",st.volQ?"volq":"",wbDrawOpen(st)?"wd":"",st.mix3?"mix3":"",st.snap3?"snap3":"",st.msg?st.msg.text:""].join("|"),still=ck===st.lastCk;st.lastCk=ck;
  return `<div class="wb ${s.at?"is-docked":""} ${st.sel?"is-sel":""} ${still?"wb-still":""}" data-glow="${glow||""}">
   ${st.brief?"":wbMateHTML(st)}
   <div class="wb-stage">${wbScene(st)}${st.label?wbLabelHTML(st):""}${st.rate?wbRateHTML():""}${st.dq?wbDqHTML():""}${st.ask?wbAskHTML():""}${st.volQ&&!st.msg?wbVolHTML(st):""}${wbDrawOpen(st)&&!wbBench3()?wbDrawHTML(st):""}${st.mix3&&wd3()?wbMixHTML(st):""}${st.snap3&&wd3()&&st.amps.some(a=>!a.open)?wbSnapHTML(st):""}${st.msg&&!(st.msg.ok&&(st.label||st.rate||st.dq||st.ask))?trMsgHTML(st):""}${wbDrawOpen(st)&&wbBench3()?wbDrawBar(st):""}${st.brief?wbBriefHTML(st):""}</div>
   <p class="wb-sr" aria-live="polite">${wbSrText(st)}</p>
   ${st.brief?"":wbRead(st)}
   <div class="wb-ctl ${st.kb?"open":""}" aria-label="Keyboard controls">
    <div class="wb-move"><span class="label">Move syringe to</span>${["bag","basin","a0","a1",...(st.labeled?["tap"]:[])].map(k=>`<button class="btn ghost sm ${s.at===k?"on":""}" data-tr="dock" data-to="${k}" ${wbGone(k)?"disabled":""}>${WB_DOCK[k].lab.replace("saline ","")}</button>`).join("")}<button class="btn ghost sm" data-tr="dock" data-to="">tray</button></div>
    ${s.at?`<div class="wb-nudge"><span class="label">Plunger</span><button class="btn ghost sm" data-tr="pl" data-d="-1">Push 1 mL</button><button class="btn ghost sm" data-tr="pl" data-d="-0.5">Push 0.5</button><button class="btn ghost sm" data-tr="pl" data-d="0.5">Pull 0.5</button><button class="btn ghost sm" data-tr="pl" data-d="1">Pull 1 mL</button></div>`:""}
    ${st.added?`${st.doseOk?`<div class="wb-move"><span class="label">Line</span><button class="btn ghost sm ${st.setOn?"on":""}" data-tr="line" data-id="set">Connect IV giving set</button>${st.setOn?`<button class="btn ghost sm ${st.lineOn?"on":""}" data-tr="line" data-id="lend">Connect set to the three-way tap</button>`:""}</div>`:""}<div class="wb-move"><span class="label">Bag</span><button class="btn ghost sm ${st.labeled?"on":""}" data-tr="label" ${st.labeled?"disabled":""}>${st.labeled?"Labelled":"Label the bag"}</button><button class="btn ghost sm ${st.mixed?"on":""}" data-tr="turn" ${st.mixed?"disabled":""}>${st.mixed?"Mixed":`Turn the bag (${st.turns}/3)`}</button><button class="btn ghost sm ${st.rateOk?"on":""}" data-tr="give">Set the rate</button></div>`:""}
    ${wbGlassLeft(st).length?`<div class="wb-move"><span class="label">Sharps</span>${wbGlassLeft(st).map(k=>`<button class="btn ghost sm" data-tr="sharps" data-k="${k}">${k[0]==="t"?"Ampoule top":"Empty ampoule"} ${+k[1]+1} → sharps</button>`).join("")}</div>`:""}
    <div class="wb-move"><span class="label">Ampoules</span><button class="btn ghost sm ${st.checked?"on":""}" data-tr="check">${st.checked?"Double-checked":"Double-check with colleague"}</button>${[0,1].map(i=>`<button class="btn ghost sm ${st.amps[i].open?"on":""}" data-tr="snap" data-i="${i}" ${st.amps[i].open?"disabled":""}>${st.amps[i].open?`Ampoule ${i+1} open`:`Snap ampoule ${i+1}`}</button>`).join("")}</div></div></div>`;}
// prompt for the blank in focus; guided mode can also show its value
function wbLabTip(st){const f=TX_LABEL.find(x=>x.key===st.labFocus);if(!f)return `<span class="note">${(st.labBad||[]).length?"Fix the blanks marked in red.":"Tap a blank to see what it asks for."}</span>`;
  const show=st.labShow===f.key;return `<b>${f.tip}</b>${show?`<span class="wb-labval">${f.val(wbCase())}</span>`:P.txMode==="guided"?`<button class="btn ghost sm" data-tr="lab-hint">Show the value</button>`:""}`;}
const wbPhone=()=>matchMedia("(max-width:600px),(orientation:landscape) and (max-height:500px)").matches;
const wbLabKey=st=>{const L=st.label,f=TX_LABEL.find(x=>x.key===st.labFocus)||TX_LABEL.find(x=>!String(L[x.key]??"").trim())||TX_LABEL[0];st.labFocus=f.key;return f;};
const wbLabPos=f=>`left:${(f.left*9-150)/6.55}%;top:${(f.top*12.72-320)/6.25}%;--w:${f.w*9/6.55}%;--h:${(f.h||2.9)*12.72/6.25}%`;
function wbLabSheet(st){const f=wbLabKey(st),i=TX_LABEL.indexOf(f),n=TX_LABEL.length,last=i===n-1;
  return `<div class="wb-labsheet"><label for="wbLabBig"><b>${f.name}</b><span class="note">${i+1} of ${n}</span></label>
   <span class="wd-qin"><input id="wbLabBig" class="labbig ${(st.labBad||[]).includes(f.key)?"bad":""}" data-lab="${f.key}" placeholder="${f.ph||""}" value="${txEsc(st.label[f.key]||"")}" ${f.unit?'inputmode="decimal"':""} enterkeyhint="${last?"done":"next"}" autocomplete="off">${f.unit?`<span>${f.unit}</span>`:""}</span>
   <div class="labnav"><button class="btn ghost sm" data-tr="lab-prev" ${i?"":"disabled"}>Back</button><button class="btn sm" data-tr="lab-next">${last?"Done":"Next"}</button></div></div>`;}
function wbLabelHTML(st){const L=st.label,ph=wbPhone(),fk=ph?wbLabKey(st).key:null;
  return `<div class="tr-card wb-labform" role="dialog" aria-label="Additive label"><h3 style="color:var(--ink)">Medication additive label</h3><p class="note" style="margin:0">${ph?"Tap a blank on the label, then type its value below.":"Fill in the blanks directly on the additive label. Tap a blank to see what it asks for."}</p>
   <button class="btn ghost sm" data-tr="lab-now" style="justify-self:start">Insert the current date and time</button>
   <div class="wb-labscroll"><div class="labelphoto crop"><img src="${TXM("label.webp")}" alt="Tranexamic acid additive label">${ph?TX_LABEL.map(f=>`<button type="button" class="labin labtap ${f.key==="conc"?"big":""} ${f.key===fk?"on":""} ${(st.labBad||[]).includes(f.key)?"bad":""}" data-tr="lab-go" data-k="${f.key}" aria-label="${f.name}: ${txEsc(L[f.key]||"empty")}" style="${wbLabPos(f)}">${txEsc(L[f.key]||"")}</button>`).join(""):TX_LABEL.map(f=>`<input class="labin ${f.key==="conc"?"big":""} ${(st.labBad||[]).includes(f.key)?"bad":""}" data-lab="${f.key}" placeholder="${f.ph||""}" aria-label="${f.name}${f.unit?" in "+f.unit:""}" value="${txEsc(L[f.key]||"")}" ${f.unit?'inputmode="decimal"':""} enterkeyhint="${f===TX_LABEL[TX_LABEL.length-1]?"done":"next"}" autocomplete="off" style="left:${(f.left*9-150)/6.55}%;top:${(f.top*12.72-320)/6.25}%;--w:${f.w*9/6.55}%;--h:${(f.h||2.9)*12.72/6.25}%">`).join("")}</div></div>
   ${ph?wbLabSheet(st):""}<div class="wb-labtip" id="wbLabTip" aria-live="polite">${wbLabTip(st)}</div>
   <div class="foot-btns wb-labfoot"><button class="btn ghost" data-tr="label-x">Cancel</button><button class="btn" data-tr="label-ok">Confirm label</button></div></div>`;}
// closed-loop check: the crew mate asks for the volume before the dose is drawn; the answer is the chart row for this child
const wbVolAns=()=>{const c=wbCase();return c.large?c.row.drawOut:c.row.volume;};
function wbVolHTML(st){const c=wbCase();return `<div class="tr-card wb-ratecard wb-volq" role="dialog" aria-label="Volume check"><h3 style="color:var(--ink)">Before you draw the dose</h3>
   <p><b>Crew mate:</b> "${c.large?`How much are you drawing out and discarding for ${c.name}?`:`How much are you drawing up for ${c.name}?`}" ${c.name} is ${c.ageLabel}.</p>
   <span class="wd-qin"><input id="wbVq" type="text" inputmode="decimal" autocomplete="off" aria-label="Volume in mL"><span>mL</span></span>
   ${P.txMode==="guided"&&!(P.l&&P.l.txRun)?'<p class="note" style="margin:0">Read it from the dose chart on the tray.</p>':""}
   <div class="foot-btns"><button class="btn ghost" data-tr="vq-x">Not yet</button><button class="btn" data-tr="vq">Say it</button></div></div>`;}
function wbVolCheck(st){const i=document.getElementById("wbVq");if(!i)return false;const v=parseFloat(String(i.value).replace(",","."));if(isNaN(v)){i.focus();return false;}
  const c=wbCase(),ans=wbVolAns(),verb=c.large?"draw out and discard":"draw up",solo=!!(P.l&&P.l.txRun);
  if(Math.abs(v-ans)<.05){st.volQ=false;st.volOk=true;txLog(true,`Confirmed the volume with the crew mate: ${verb} ${ans} mL.`);return true;}
  const why=Math.abs(v-c.row.dose)<.05?`${v} is the dose in mg. The question is the volume in mL.`:c.large&&Math.abs(v-c.row.volume)<.05?`${v} mL is the dose volume. From 8 years you add 1 g and then draw out and discard the chart's draw-out volume.`:!c.large&&c.row.drawOut==null&&v===10?"10 mL is the volume you drew out to make room for the TXA.":"";
  wbErr(st,"Volume does not match the chart",(why?why+" ":"")+(solo?`Your crew mate reads a different volume on the chart. Check ${c.name}'s row and say it again.`:`Your crew mate checks the chart: ${c.name} is ${c.ageLabel}, so you ${verb} ${ans} mL.`),"Saying the volume aloud lets your crew mate catch a misread chart row before the dose is drawn.");return false;}
function wbAskHTML(){return `<div class="tr-card wb-ratecard" role="dialog" aria-label="Before you open the ampoule"><h3 style="color:var(--ink)">Before you open the ampoule</h3><p>Do you want to double-check the medication with your colleague?</p><div class="foot-btns"><button class="btn ghost" data-tr="ask-no">No, open it</button><button class="btn" data-tr="ask-yes">Yes, double-check</button></div></div>`;}
const wbDqI=st=>{const i=st.amps.findIndex(a=>!a.ok&&!a.open);return i<0?0:i;};
const wbToday=()=>{const d=new Date(),p=x=>String(x).padStart(2,"0");return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear();};
function wbRb(x,a){return x.k==="expiry"?"EXP "+a.exp:x.k==="clarity"?(a.bad==="clar"?"Cloudy, with particles in the fluid":"Clear and colourless, no particles"):x.rb;}
const wbDqHead=st=>{const i=wbDqI(st);return `Ampoule ${i+1} of 2 · today ${wbToday()}`;};
const wbDqBtns=(n)=>`<button class="btn ghost" data-tr="dq-x">Not now</button><button class="btn ghost" data-tr="dq-rej" ${n<4?"disabled":""}>Set aside<span class="ph-hide">, get a new one</span></button><button class="btn" data-tr="check" ${n<4?"disabled":""}>Confirm</button>`;
const WB_DQ=[{k:"name",lab:"Drug name",rb:"Tranexamic acid",x:88,y:44.6},{k:"strength",lab:"Concentration",rb:"500 mg in 5 mL",x:88,y:57.5},{k:"clarity",lab:"Clarity",rb:"Clear and colourless, no particles",x:50,y:24},{k:"expiry",lab:"Expiry",rb:"In date: EXP 06/2028",x:88,y:93}];
function wbDqHTML(){if(wd3())return wbDq3HTML(P.sx);const st=P.sx,chk=st.chk||(st.chk={}),n=WB_DQ.filter(x=>chk[x.k]).length,am=st.amps[wbDqI(st)];
  return `<div class="tr-card wb-ratecard wb-dq" role="dialog" aria-label="Double-check"><h3 style="color:var(--ink)">Double-check with your colleague</h3><p class="note" style="margin:0">${wbDqHead(st)}. Your colleague holds up the ampoule. Tap each part to check it before you open it.</p>${st.dqNote?`<p class="wb-dqnote">${st.dqNote}</p>`:""}
   <div class="wb-dqgrid"><div class="wb-dqamp"><img src="${WBI("amp")}" alt="TXA ampoule close-up"><span class="wb-dqexp">EXP ${am.exp} · LOT T4471</span>${am.bad==="clar"?`<span class="wb-dqcloud" aria-hidden="true">${[[44,9],[52,12],[47,16],[56,18],[41,20],[50,22],[54,8],[46,13],[58,14],[43,17]].map(([x,y])=>`<i style="left:${x}%;top:${y}%"></i>`).join("")}</span>`:""}${WB_DQ.map(x=>`<button class="amp-hot ${chk[x.k]?"ok":""}" data-tr="chk" data-k="${x.k}" style="left:${x.x}%;top:${x.y}%" aria-label="Check ${x.lab}" aria-pressed="${!!chk[x.k]}">${chk[x.k]?I.check:""}</button>`).join("")}</div>
   <div class="readlist"><span class="label">Read-back · ${n} of 4 checked</span><ul>${WB_DQ.map(x=>`<li class="${chk[x.k]?"ok":"todo"}">${chk[x.k]?I.check:"<i></i>"}<span><b>${x.lab}:</b> ${chk[x.k]?wbRb(x,am):"not checked yet"}</span></li>`).join("")}</ul></div></div>
   <div class="foot-btns">${wbDqBtns(n)}</div></div>`;}
function wbRateHTML(){return `<div class="tr-card wb-ratecard" role="dialog" aria-label="Administration rate"><h3 style="color:var(--ink)">Over what duration is the dose given?</h3><div class="rates">${[1,10,30,60].map(n=>`<button class="btn ghost" data-tr="rate" data-n="${n}">${n} min</button>`).join("")}</div></div>`;}
// feedback (shared card markup from the earlier prototype)
function trMsgHTML(st){const m=st.msg;
  if(m.ok) return `<div class="tr-toast ok" role="status">${I.check}<span>${m.text}</span></div>`;
  return `<div class="tr-card" role="alertdialog" aria-label="${m.title}"><h3>${m.title}</h3><p>${m.text}</p>${m.outcome?`<p class="conseq"><b>If this happened on scene:</b> ${m.outcome}</p>`:""}${oldHTML(m.old)}<button class="btn bad wide" data-tr="msg-ok">Got it</button></div>`;}
const wbStage=st=>!st.room?"room":!st.added?"drawup":!st.labeled?"label":!st.mixed?"mix":(!st.doseOk||(wbCase().large&&!st.doseDiscarded))?"dose":"give";
function wbOk(st,text){st.tag=wbStage(st);txLog(true,text);txSound("ok");st.msg={ok:true,text};clearTimeout(st.msgT);const m=st.msg;st.msgT=setTimeout(()=>{if(P&&P.sx===st&&st.msg===m){st.msg=null;const t=document.querySelector(".wb .tr-toast");if(t){t.classList.add("out");setTimeout(()=>t.remove(),250);}}},2800);}
function wbInfo(st,text){st.msg={ok:true,text};clearTimeout(st.msgT);const m=st.msg;st.msgT=setTimeout(()=>{if(P&&P.sx===st&&st.msg===m){st.msg=null;const t=document.querySelector(".wb .tr-toast");if(t){t.classList.add("out");setTimeout(()=>t.remove(),250);}}},2400);}
function wbErr(st,title,text,outcome,old){st.tag=wbStage(st);txLog(false,title);st.err=true;txSound("err");clearTimeout(st.msgT);st.msg={ok:false,title,text,outcome,old};if(P.txMode==="guided")txSay(text);}
/* ---------- fluid physics ---------- */
// move the plunger to a new syringe volume; fluid comes from / goes to whatever the syringe is docked in
function wbSetV(st,target){const s=st.syr,at=s.at;if(!at||at==="tap")return;target=Math.round(target*10)/10;let v=wbV(s);if(target<.3&&target<v)target=0;let dv=Math.max(0,Math.min(50,target))-v;
  if(dv>0){ // pull
    if(at==="basin")return;                              // nothing to draw from the basin
    const src=at==="bag"?st.bag:st.amps[+at[1]];if(at!=="bag"&&!src.open)return;
    const have=at==="bag"?src.nss+src.txa:src.txa;dv=Math.min(dv,have);if(dv<=0)return;
    const ft=at==="bag"?src.txa/have:1;s.txa+=dv*ft;s.nss+=dv*(1-ft);if(at==="bag"){src.txa-=dv*ft;src.nss-=dv*(1-ft);}else src.txa-=dv;}
  else if(dv<0){ // push
    const out=Math.min(-dv,v),ft=v?s.txa/v:0,ot=out*ft,on=out-ot;s.txa-=ot;s.nss-=on;
    const dst=at==="bag"?st.bag:at==="basin"?st.basin:st.amps[+at[1]];dst.txa+=ot;if(dst.nss!==undefined)dst.nss+=on;}
  for(const o of [s,st.bag,st.basin])for(const k of ["nss","txa"])if(Math.abs(o[k])<1e-6)o[k]=0;}
/* ---------- rules ---------- */
function wbFresh(st){st.bag={nss:100,txa:0};st.amps=[{txa:5,open:false},{txa:5,open:false}];st.syr={nss:0,txa:0,at:st.syr.at};st.room=false;st.glass={};}
// checked when the syringe leaves a target
function wbLeave(st,from){const s=st.syr,b=st.bag;
  if(from==="bag"&&st.mixed&&!st.doseOk){const c=wbCase(),r=c.row,C=c.large?r.drawOut:r.volume,v=wbV(s);if(v<.05)return;
    if(Math.abs(v-C)<.6){st.doseOk=true;const k=s.txa/v;s.txa=C*k;s.nss=C*(1-k);wbOk(st,c.large?`Drew out ${C} mL. Discard it, then the remaining volume in the bag is given.`:`Drew up ${r.volume} mL = ${r.dose} mg.`);}
    else{const j=c.large?(90-v)*10:v*10;b.txa+=s.txa;b.nss+=s.nss;s.txa=0;s.nss=0;wbErr(st,"Wrong volume drawn",c.large?`For ${r.age} years draw out ${r.drawOut} mL (chart), leaving ${r.volume} mL to give.`:`${r.dose} mg ÷ 10 mg/mL = ${r.volume} mL.`,j>0?txNs(j,r.dose):undefined);}
    return;}
  if(from==="bag"){
    if(!st.room&&b.txa<.05&&s.nss>.05){
      if(Math.abs(s.nss-10)<=.25){s.nss=10;b.nss=90;st.room=true;wbOk(st,"Drew out 10 mL NSS from the bag with the 50 mL syringe.");}
      else{const v=s.nss;b.nss+=v;s.nss=0;s.txa=0;wbErr(st,"Wrong volume drawn out","Draw out exactly 10 mL of NSS from the 100 mL bag.",`With ${v.toFixed(1)} mL removed, the bag would end up at about ${(1000/(100-v)).toFixed(1)} mg/mL instead of 10 mg/mL once the TXA is added.`);}
      return;}
    if(b.txa>.05){
      if(!st.room){const o=TX_NEXT.find(x=>/Draw up TXA/i.test(x.text));wbErr(st,"Incorrect next action","Draw out 10 mL of NSS first to make room for the 10 mL of TXA. Start again with a fresh bag and ampoules.",o&&o.outcome,"txa-room");wbFresh(st);return;}
      if(b.txa>=9.75&&wbV(s)<.25){b.txa=10;b.nss=90;s.nss=0;s.txa=0;st.added=true;wbOk(st,"Added 1 g TXA to the bag: 1 g in 100 mL (10 mg/mL).");return;}
      wbInfo(st,"Add all 10 mL of TXA to the bag.");}
    return;}
  if(from==="basin"&&st.doseOk&&wbCase().large&&!st.doseDiscarded){if(wbV(s)<.05){st.doseDiscarded=true;st.basin.txa=0;wbOk(st,"Discarded the drawn-out volume. The bag now holds the dose plus 10 mL for the set.");}return;}
  if(from==="basin"){
    if(st.basin.txa>.05){const t=st.basin.txa;st.basin.txa=0;wbErr(st,"TXA discarded",`${t.toFixed(1)} mL of TXA went into the kidney basin. Only the saline drawn from the bag is discarded.`,"Discarded TXA means the child receives less than 1 g in the bag and every chart dose is too low.");return;}
    if(st.room&&st.basin.nss>=9.75&&s.nss<.05&&!st.discarded){st.discarded=true;wbOk(st,"Discarded the 10 mL NSS drawn from the bag. The bag now holds 90 mL.");}}}
// checked before docking
function wbCanDock(st,to){const s=st.syr;
  if(to==="a0"||to==="a1"){
    if(!st.room){const o=TX_NEXT.find(x=>/Draw up TXA/i.test(x.text));wbErr(st,"Incorrect next action","Draw out 10 mL of NSS first to make room for the 10 mL of TXA.",o&&o.outcome,"txa-room");return false;}
    // part of the TXA already in the bag: fluid drawn back from the bag goes back in, it is not the 10 mL of NSS to discard
    if(s.nss>.05&&st.bag.txa>.05){wbInfo(st,"Push the fluid in the syringe back into the bag, then draw up the second ampoule.");return false;}
    if(s.nss>.05){const o=TX_DISCARD.find(x=>/flush/i.test(x.text));wbErr(st,"Drawn NSS not discarded","The 10 mL of NSS drawn out must be discarded before you draw up the TXA.",o&&o.outcome);return false;}
    if(!st.amps[+to[1]].open){if(!st.checked){st.ask=true;return false;}wbInfo(st,"Snap the ampoule open first: press and hold it.");return false;}}
  if(to==="bag"&&st.added&&wbV(s)<.05&&!st.doseOk){
    if(!st.labeled){wbErr(st,"Bag not labelled","Label the bag immediately after preparation, before you mix it or draw from it.","An unlabelled bag is an unknown drug.","txa-label");return false;}
    if(!st.mixed){const e=()=>wbErr(st,"Inadequate mixing","Turn the bag slowly at least 3 times to mix before drawing the dose.","If the TXA is not mixed through, the first millilitres drawn may be much stronger or weaker than 10 mg/mL.");
      if(wd3()){s.at="bag";st.peek=true;wbShow(st,()=>{st.peek=false;s.at=null;st.sel=false;e();},1400);return false;}e();return false;}
    }
  if(to==="bag"&&st.doseOk){wbInfo(st,wbCase().large?"Discard the drawn-out volume in the kidney basin.":"The dose is drawn up. Connect the syringe to the three-way tap.");return false;}
  if(to==="tap"){const c=wbCase();
    if(c.large){wbErr(st,"Wrong administration method",`${c.name} is ${c.ageLabel}: from 8 years or over 30 kg you don't draw the dose up. Give the remaining volume in the bag through the IV giving set: it includes 10 mL to compensate for the set.`);return false;}
    if(!st.doseOk){wbInfo(st,"Draw up the dose from the bag first.");return false;}
    if(wbGlassLeft(st).length){wbErr(st,"Sharps left on the tray","Put the ampoule tops and empty ampoules in the sharps bin before you move on.","Loose glass on the tray can cut you or a colleague on a moving ambulance.");return false;}}
  if(to==="bag"&&st.room&&s.nss>.05&&st.bag.txa<.05){const o=TX_DISCARD.find(x=>/back into the bag/i.test(x.text));wbErr(st,"Drawn NSS not discarded","The 10 mL of NSS drawn out must be discarded.",o&&o.outcome);return false;}
  return true;}
const wbNeedRead=st=>{const s=st.syr;return wbHideRead()&&!st.readPass&&s.at==="bag"&&wbV(s)>.05&&(!st.room&&st.bag.txa<.05||st.mixed&&!st.doseOk);};
function wbShot(st,from){const s=st.syr,v=wbV(s);if(!from||from==="tap"||from==="basin"||v<.05||!document.querySelector(".wd3"))return;const t=wbTargetV(st),c=wbCase();
  const src=from==="bag"?(!st.room?"Bag · saline out":c.large?"Bag · draw-out":"Bag · dose"):`Ampoule ${+from[1]+1}`,tol=from==="bag"&&st.mixed?.6:.25;
  (st.shots=st.shots||[]).push({src,v:Math.round(v*10)/10,t:from==="bag"&&st.room&&!st.mixed?null:t,tol,img:D3.shot()});}
function wbReadCheck(st){const q=st.readQ,i=document.getElementById("wdQ");if(!q||!i)return;const said=parseFloat(String(i.value).replace(",","."));if(isNaN(said)){i.focus();return;}
  const ok=Math.abs(said-q.v)<=.25;(st.reads=st.reads||[]).push({said,v:q.v,ok});st.readQ=null;st.readPass=true;
  st.readFb={ok,text:ok?`Correct: ${wbMl(q.v)} mL. Take the syringe off.`:`The syringe reads ${wbMl(q.v)} mL. Read the scale at the edge of the black stopper nearest the needle. Take the syringe off.`};txSound(ok?"ok":"alert");}
function wbDock(st,to){if(wbGone(to))to="";const s=st.syr,from=s.at;if(from===to)return;
  if(from==="bag"&&wbNeedRead(st)){st.readQ={to,v:Math.round(wbV(s)*10)/10};st.readFb=null;return;}
  if(to==="bag"&&!from&&st.mixed&&!st.doseOk&&!st.volOk){st.volQ=true;st.sel=false;return;}

  if(from&&from[0]==="a"&&st.amps[+from[1]].txa<.05&&!st.glass[from])st.glass[from]="tray";
  if(to&&!wbCanDock(st,to))return;
  if(from)wbShot(st,from);st.readPass=false;st.readFb=null;
  s.at=null;st.sel=false;st.stuck=false;if(from)wbLeave(st,from);if(st.msg&&!st.msg.ok)return;
  s.at=to||null;if(to)txSound("click");
  if(to==="tap"){txLog(true,"Syringe connected to the three-way tap.");wbRateOpen(st);}}
function wbSnap(st,i){const a=st.amps[i];if(a.open)return;
  if(!st.checked){wbErr(st,"Opened ampoules before double-checking","Always double-check the drug name, concentration, clarity and expiry with a colleague before opening.","An unchecked ampoule could be the wrong drug, cloudy or out of date — and once snapped open it cannot be returned.");return;}
  a.open=true;st.glass["t"+i]="tray";txSound("snap");if(st.amps.every(x=>x.open))txLog(true,"Opened both TXA ampoules.");}
const wbCase=()=>txCaseFor(P.steps[P.i]);
// glass (ampoule tops once snapped, ampoules once empty) belongs in the sharps bin
const wbGlassLeft=st=>Object.keys(st.glass).filter(k=>st.glass[k]==="tray");
function wbToSharps(st,k){if(st.glass[k]!=="tray")return;st.glass[k]="sharps";st.glassSel=null;txSound("bin");}
function wbLabel(st){if(!st.added){wbInfo(st,"Label the bag once the TXA has been added.");return;}if(st.labeled)return;st.label={};st.labFocus=null;st.labShow=null;st.labBad=null;}
const wbLabRead=st=>document.querySelectorAll("[data-lab]").forEach(i=>{st.label[i.dataset.lab]=i.value});
function wbLabelCheck(st){const c=wbCase(),L=st.label;
  const bad=TX_LABEL.filter(x=>{const want=x.ans(c),got=String(L[x.key]??"").trim();return want instanceof RegExp?!want.test(got):(got===""||Math.abs(parseFloat(got.replace(/[,\s]/g,""))-want)>.01);}).map(x=>x.name+(x.unit?` (${x.unit})`:""));
  st.labBad=TX_LABEL.filter(x=>{const want=x.ans(c),got=String(L[x.key]??"").trim();return want instanceof RegExp?!want.test(got):(got===""||Math.abs(parseFloat(got.replace(/[,\s]/g,""))-want)>.01);}).map(x=>x.key);
  if(bad.length){wbErr(st,"Incomplete or incorrect label",`${st.labBad.length} blank${st.labBad.length>1?"s are":" is"} missing or incorrect. They are marked in red on the label.`,"An incomplete label makes the bag an unknown drug to the next person who picks it up.");return;}
  st.labBad=null;st.labFocus=null;st.labShow=null;
  P.lab={...L};if(P.txMode==="guided"){S.txLabel={...L};save();}st.labeled=true;st.label=null;wbOk(st,"Bag labelled immediately: 1 g in 100 mL, 10 mg/mL.");}
function wbTurn(st,fast){if(!st.added)return;
  if(!st.labeled){wbErr(st,"Bag not labelled","Label the bag immediately after preparation, before you mix it.","An unlabelled bag is an unknown drug.","txa-label");return;}
  if(fast){wbErr(st,"Shook the bag vigorously","Turn the bag slowly and gently, no more than a quarter turn to each side. Do not shake it.","Vigorous shaking froths the solution and puts air bubbles into the bag and line.");return;}
  if(st.mixed)return;st.turns++;txSound("slosh");if(st.turns>=3){st.mixed=true;wbOk(st,"Mixed the bag gently.");}}
function wbRateOpen(st){const c=wbCase();if(!st.doseOk||(c.large&&!st.doseDiscarded)){wbInfo(st,c.large?"Draw out and discard the chart volume first.":"Draw up the dose from the bag first.");return;}
  const g=wbGlassLeft(st);if(g.length){wbErr(st,"Sharps left on the tray","Put the ampoule tops and empty ampoules in the sharps bin before you move on.","Loose glass on the tray can cut you or a colleague on a moving ambulance.");return;}
  if(c.large&&!st.setOn){wbInfo(st,"Connect the IV giving set to the bag to give the remaining volume.");return;}
  if(c.large&&!st.lineOn){wbInfo(st,"Connect the end of the giving set to the three-way tap.");return;}
  if(!c.large&&st.syr.at!=="tap"){wbInfo(st,"Connect the syringe to the three-way tap on the patient's cannula.");return;}
  clearTimeout(st.msgT);st.msg=null;st.rate=true;}
function wbConnect(st,id){const c=wbCase();
  if(id==="lend"){if(!st.setOn||st.lineOn)return;st.lineOn=true;txSound("click");txLog(true,"Giving set connected to the three-way tap.");wbRateOpen(st);return;}
  if(id!=="set"||st.setOn)return;
  if(!c.large){wbErr(st,"Wrong administration method",`${c.name} is under 8 years and under 30 kg: the ${c.row.dose} mg dose is drawn up into the syringe and given from the syringe over 10 minutes, not through a giving set from the bag.`,`The bag holds 1 g of TXA. Running it through a giving set risks giving the child far more than the ${c.row.dose} mg dose.`);return;}
  if(!st.doseOk||!st.doseDiscarded){wbInfo(st,"Draw out and discard the chart volume before you connect the giving set.");return;}
  st.setOn=true;txSound("click");txLog(true,"IV giving set connected to the bag.");wbOk(st,"Giving set connected to the bag. Now connect its end to the three-way tap.");}

function wbRate(st,n){if(n===10){st.rate=false;st.rateOk=true;st.done=true;if(P.txMode==="guided"&&!(P.l&&P.l.txRun)){S.txGuided=(S.txGuided||0)+1;save();}if(wbCase().large)st.running=true;txLog(true,"Rate set: over 10 minutes.");wbOk(st,wbCase().large?"Infusion running: the remaining volume over 10 minutes. Preparation complete.":"Syringe connected to the three-way tap: give the dose over 10 minutes. Preparation complete.");}else wbErr(st,"Incorrect administration rate","TXA is given slowly over 10 minutes.",TX_RATE[n],n<10?"txa-push":undefined);}
/* ---------- input ---------- */
/* ---------- drawing close-up: the syringe working inside the source, at true scale ----------
   Measured off the photos (barrel photo at scale 1 = 2172×724): 0 mL at x=250.5, 23.69 px per mL, bore y 194..546, 129 units per cm.
   Plunger at scale 1 (stopper front x=93, centre line y=374) so the stopper fills the bore; needle at .38, its tip 542 units left of the barrel tip.
   The source is in the picture at the size it really is, with the needle in it: the bag softens and the TXA clouds as it goes in,
   the ampoule empties, the basin fills. Horizontal on wide screens, a quarter turn (needle up) on phones.
   The plunger follows the pointer 1:1; release snaps to 0.5 mL. */
const WD={X0:250.5,ML:23.69,CY:370,R:176,TIP:-542,NK:.38};
// frame round the whole scene, [x,y,w,h] in barrel units: wide screens, then phones
const WD_BOX={bag:[-1150,16,2820,728],a:[-1150,10,2820,860],basin:[-1150,40,2820,1000]},
      WD_BOXV={bag:[-880,16,2480,728],a:[-880,10,2480,860],basin:[-880,40,2480,1000]};
const wdVert=()=>matchMedia("(max-width:600px)").matches;
const wdBox=at=>(wdVert()?WD_BOXV:WD_BOX)[at==="bag"?"bag":at==="basin"?"basin":"a"];
const wbDrawOpen=st=>!!(st.syr.at&&st.syr.at!=="tap"&&!st.mix3&&!st.snap3&&!st.label&&!st.rate&&!st.dq&&!st.ask&&!(st.msg&&!st.msg.ok));
const WB_SRC={bag:"Medication port · 100 mL bag",basin:"Kidney basin",a0:"Ampoule 1",a1:"Ampoule 2"};
function wbTargetV(st){const s=st.syr,at=s.at,c=wbCase();
  if(at==="bag"){if(!st.room)return 10;if(!st.added)return 0;if(st.mixed&&!st.doseOk)return c.large?c.row.drawOut:c.row.volume;return null;}
  if(at==="basin")return 0;if(at&&at[0]==="a")return wbV(s)<5.05?5*(1+(st.amps[0].txa<.05&&at==="a1"?1:0)):10;return null;}
/* the sources, each placed so the needle sits in it, at 129 units per cm (the size it really is beside the syringe) */
const WD_K={bag:2.14,amp:2.4,basin:3.2},WD_A=36,WD_AR=WD_A*Math.PI/180;
const wdAmpTop=()=>WD.CY-130*Math.cos(WD_AR),wdAmpBase=()=>wdAmpTop()+665*Math.cos(WD_AR);
const wdBagSq=v=>(.93+.07*Math.min(1,v/100)).toFixed(3);
// 100 mL bag on its side: grey medication port to the right with the needle in it, blue infusion port above. It softens as fluid comes out.
function wdBag(st){const k=WD_K.bag,v=st.bag.nss+st.bag.txa,tx=WD.TIP+74-932*k,ty=WD.CY+249*k,
  wrap=id=>`<g ${id} transform="translate(0 ${WD.CY}) scale(1 ${wdBagSq(v)}) translate(0 ${-WD.CY})"><g transform="translate(${tx} ${ty}) rotate(-90)"><image href="${WBI("bag")}" x="0" y="0" width="${640*k}" height="${960*k}"/></g></g>`;
  return {back:`${wrap('id="wdBag"')}<ellipse id="wdPlume" class="wd-plume" cx="${WD.TIP-480}" cy="${WD.CY}" rx="320" ry="210" style="opacity:${Math.min(.68,st.bag.txa*.085)}"/>`,
   front:`<clipPath id="wdPortC"><rect x="${WD.TIP-24}" y="${WD.CY-82}" width="108" height="164"/></clipPath><g clip-path="url(#wdPortC)">${wrap("")}</g>`};}
// open ampoule tilted for drawing, the needle dipping into the neck; the fluid surface stays level as it empties
function wdAmp(st,i){const k=WD_K.amp,a=st.amps[i],ox=WD.TIP+130*Math.sin(WD_AR),oy=wdAmpTop(),base=wdAmpBase();
  return {back:`<g transform="rotate(${WD_A} ${ox} ${oy})"><image href="${WBI("amp-open")}" x="${ox-159.5*k}" y="${oy-178*k}" width="${320*k}" height="${480*k}"/></g>
   <clipPath id="wdAmpC"><rect transform="rotate(${WD_A} ${ox} ${oy})" x="${ox-104}" y="${oy+8}" width="208" height="664" rx="24"/></clipPath>
   <rect id="wdAmpFl" x="${ox-1000}" y="${base-(a.txa/5)*(base-oy)*.94}" width="2000" height="1400" fill="url(#wbTxa)" class="wd-fl" clip-path="url(#wdAmpC)"/>`,front:""};}
// kidney basin under the needle: the stream runs while fluid is pushed out and the puddle grows
function wdBasin(st){const k=WD_K.basin,b=st.basin,bv=b.nss+b.txa,x0=WD.TIP+120-320*k,y0=530-35*k,py=y0+150*k;
  return {back:`<image href="${WBI("basin")}" x="${x0}" y="${y0}" width="${640*k}" height="${320*k}"/>
   <ellipse id="wdPud" cx="${WD.TIP+120}" cy="${py}" rx="${Math.min(430,90+bv*20)}" ry="${Math.min(80,18+bv*4)}" fill="${wbFluid(b)}" class="wd-fl" style="opacity:${bv>.05?1:0}"/>`,
   front:`<path id="wdStream" class="wd-stream" d="M${WD.TIP} ${WD.CY+30}Q${WD.TIP-14} ${(WD.CY+py)/2} ${WD.TIP-6} ${py-46}"/>`};}
const wdSrc=st=>{const at=st.syr.at;return at==="bag"?wdBag(st):at==="basin"?wdBasin(st):wdAmp(st,+at[1]);};
function wbDrawSVG(st){const s=st.syr,v=wbV(s),sx=WD.X0+v*WD.ML,vert=wdVert(),B=wdBox(s.at),src=wdSrc(st),
  g=P.txMode==="guided"&&st.hint>=2?wbTargetV(st):null,solo=wbHideRead(),fx=B[0]+B[2];
  const body=`<defs><linearGradient id="wdFadeG" gradientUnits="userSpaceOnUse" x1="${fx-260}" x2="${fx}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="wdFade" maskUnits="userSpaceOnUse" x="${B[0]-900}" y="${B[1]-900}" width="${B[2]+1800}" height="${B[3]+1800}"><rect x="${B[0]-900}" y="${B[1]-900}" width="${B[2]+1800}" height="${B[3]+1800}" fill="url(#wdFadeG)"/></mask></defs>
   <g id="wdG"><g class="wd-src">${src.back}</g>
    <g mask="url(#wdFade)">${wbImg("needle",WD.TIP-91*WD.NK,WD.CY-367*WD.NK,2172*WD.NK,724*WD.NK)}
     ${wbImg("barrel",0,0,2172,724)}
     <rect id="wdFluid" x="${WD.X0}" y="${WD.CY-WD.R}" width="${Math.max(0,v*WD.ML)}" height="${WD.R*2}" fill="${wbFluid(s)}" class="wd-fl"/>
     <g id="wdPl" transform="translate(${sx-93} ${WD.CY-374})"><image href="${WBI("plunger")}" x="0" y="0" width="2172" height="724"/></g>
     ${wbImg("barrel",0,0,2172,724,'class="wd-glass"')}
     <g class="wd-grip" transform="translate(${sx} ${WD.CY+WD.R+96})"><rect x="-146" y="-42" width="292" height="84" rx="42"/><path d="M-52 -22-88 0l36 22M52 -22 88 0l-36 22"/></g></g>
    ${src.front}
    ${g!=null?`<path d="M${WD.X0+g*WD.ML} ${WD.CY-WD.R-58}V${WD.CY+WD.R+58}" class="wd-target"/>`:""}
    <g id="wdMark" class="wd-mark" transform="translate(${sx} 0)"><path d="M0 ${WD.CY-WD.R-22}v-30M0 ${WD.CY+WD.R+22}v30"/>${solo?"":`<g class="wd-tag" transform="translate(0 ${WD.CY-WD.R-86}) ${vert?"rotate(-90)":""}"><rect x="-92" y="-44" width="184" height="48" rx="16"/><text x="0" y="-10" text-anchor="middle">${wbMl(v)} mL</text></g>`}</g>
    <rect x="${B[0]-900}" y="${B[1]-900}" width="${B[2]+1800}" height="${B[3]+1800}" fill="#000" fill-opacity="0" data-wd="1"/></g>`;
  return vert?`<svg class="wd-svg vert" viewBox="${-(B[1]+B[3])} ${B[0]} ${B[3]} ${B[2]}" aria-hidden="true"><g transform="rotate(90)">${body}</g></svg>`
    :`<svg class="wd-svg" viewBox="${B.join(" ")}" aria-hidden="true">${body}</svg>`;}
function wbDrawRead(st){const s=st.syr,v=wbV(s),at=s.at,
  src=at==="bag"?`Bag ${wbMl(st.bag.nss+st.bag.txa)} mL`:at[0]==="a"?`Ampoule ${wbMl(st.amps[+at[1]].txa)} mL`:`Basin ${wbMl(st.basin.nss+st.basin.txa)} mL`;
  return wbHideRead()?`Read the volume on the syringe scale`:`Syringe <b>${wbMl(v)} mL</b> · ${src}`;}
const wd3=()=>typeof D3!=="undefined"&&D3.want();
function wbDrawHTML(st){const is3=wd3(),how=is3?"Drag the plunger to draw or push. To take the syringe off, hold the barrel or the needle hub and pull it out.":"Drag along the syringe: away from the needle to draw, towards it to push.";
  return `<div class="wd" role="dialog" aria-label="Syringe at the ${WB_SRC[st.syr.at]}">
   <div class="wd-head"><span class="label">${WB_SRC[st.syr.at]}</span><span class="wd-read" id="wdRead" aria-live="polite">${wbDrawRead(st)}</span><p class="wd-mate"><b>Crew mate</b> ${wbMateText(st)}</p></div>
   <div class="wd-stage ${is3?"is-3d":""}" tabindex="0" aria-label="Syringe plunger: drag away from the needle to draw, towards it to push. Arrow keys move it by 0.5 mL.${is3?" Escape takes the syringe off.":""}">${is3?'<div class="wd3"><div class="wd3-tag" id="wd3Tag" hidden></div></div>':wbDrawSVG(st)}</div>
   ${wbReadQHTML(st,is3)}
   <div class="wd-btns" ${st.readQ?"hidden":""}><button class="btn ghost" data-tr="wdn" aria-label="Push 0.5 mL">− 0.5 mL</button><button class="btn ghost" data-tr="wup" aria-label="Pull 0.5 mL">+ 0.5 mL</button>${is3?`<button class="btn ghost" data-tr="wzoom" aria-pressed="${D3.zoomed()}">${D3.zoomed()?"Zoom out":"Zoom in"}</button>`:'<button class="btn" data-tr="wdone">Take the syringe off</button>'}</div>
   <p class="note wd-how">${how}</p></div>`;}
const wbZoomBtn=()=>`<button class="btn ghost" data-tr="wzoom" aria-pressed="${D3.zoomed()}">${D3.zoomed()?"Zoom out":"Zoom in"}</button>`;
const wbReadQHTML=(st,is3)=>(st.readQ?`<div class="wd-q" role="group" aria-label="Syringe reading"><label for="wdQ">Before you take it off: what does the syringe read?</label><span class="wd-qin"><input id="wdQ" type="text" inputmode="decimal" autocomplete="off" aria-describedby="wdQu"><span id="wdQu">mL</span></span><button class="btn" data-tr="wq">Check</button>${is3?wbZoomBtn():""}</div>`:"")
  +(st.readFb?`<p class="wd-fb ${st.readFb.ok?"ok":"no"}" role="status">${st.readFb.text}</p>`:"");
// drawing on the 3D bench itself: the syringe stays in the item on the tray; reading, crew mate and fine controls in a slim bar under it
function wbDrawBar(st){const [sw,sh]=wbWH(st);return `<div class="wd-bar" style="--ar:${sw/sh}" role="group" aria-label="Syringe at the ${WB_SRC[st.syr.at]}">
   <div class="wd-row"><p class="wd-where"><span class="label">${WB_SRC[st.syr.at]}</span><span class="wd-read" id="wdRead" aria-live="polite">${wbDrawRead(st)}</span></p>
   <div class="wd-btns" ${st.readQ?"hidden":""}><button class="btn ghost" data-tr="wdn" aria-label="Push 0.5 mL">− 0.5</button><button class="btn ghost" data-tr="wup" aria-label="Pull 0.5 mL">+ 0.5</button>${wbZoomBtn()}</div></div>
   ${wbReadQHTML(st,true)}</div>`;}
// cues on the 3D syringe: one at a time (draw, take it off, or move it). They come after a pause (sooner in the first guided run), but at once when the syringe has to come off in guided practice,
// and after a try that did not work (st.stuck: pulling the plunger with nothing left to draw, or letting go of the barrel too early). Until the learner has pulled a syringe out once (S.txPull), a hand shows the movement
const wbCue=(id,t)=>`<div class="wd3-cue" id="${id}" hidden aria-hidden="true"><i></i><span>${t}</span></div>`;
function wbCuesHTML(st){if(st.done||st.readQ||st.msg&&!st.msg.ok)return "";if(wbDrawOpen(st)){const k=wbTake(st);return k||st.stuck?`<img class="wd3-hand" id="cueHand" src="${WBI("hand-carry")}" alt="" hidden>`+wbCue("cueOut",k==="maybe"?"Volume right? Hold the barrel and pull it out":"Hold the barrel and pull it out"):wbCue("cuePl","Drag the plunger");}return st.syr.at?"":wbCue("cueMove","Drag the syringe");}
function wbCueTick(st,b3){const g=P.txMode==="guided"&&!(P.l&&P.l.txRun),dr=wbDrawOpen(st),k=dr?wbTake(st):"",wait=k==="done"&&g||st.stuck?400:g&&!S.txGuided?1500:5000;
  const tick=()=>{const on=!st.lock&&!st.brief&&!st.label&&!st.dq&&!st.ask&&!st.volQ&&!st.readQ&&!b3.classList.contains("grab")&&performance.now()-(st.idleT||0)>wait;b3.classList.toggle("cue-on",on);if(dr)D3.demo(on&&g&&!!(k==="done"&&!S.txPull||st.stuck));};
  tick();b3.addEventListener("pointerdown",()=>{b3.classList.remove("cue-on");if(dr)D3.demo(false);});const iv=setInterval(()=>{if(!b3.isConnected){clearInterval(iv);return;}tick();},250);}
function wbStuck(st){if(st.stuck)return;st.stuck=true;const b=document.querySelector(".wb3.is-draw");if(b)b.classList.add("cue-stuck");}
const wbStgSel=()=>document.querySelector(".wb3.is-draw")?".wb3.is-draw":".wd-stage";
const wbSnapI=st=>st.snapI!=null&&!st.amps[st.snapI].open?st.snapI:st.amps.findIndex(a=>!a.open);
function wb3HTML(mode,title,head,aria,rows){return `<div class="wd wd-x" role="dialog" aria-label="${title}"><div class="wd-head"><span class="label">${title}</span>${head}</div>
   <div class="w3-stage is-3d" data-mode="${mode}" tabindex="0" aria-label="${aria}"><div class="wd3"></div></div>${rows}</div>`;}
const wbMate3=st=>`<p class="wd-mate"><b>Crew mate</b> ${wbMateText(st)}</p>`;
function wbMixHTML(st){return wb3HTML("mix","Saline bag",`<span class="wd-read" id="m3Turns" aria-live="polite">${st.mixed?"Mixed":`Turns ${st.turns} of 3`}</span>${wbMate3(st)}`,"Saline bag on its hook. Drag sideways or use the arrow keys to turn it.",
   `<div class="w3-btns"><button class="btn ghost" data-tr="m3l">Turn left</button><button class="btn ghost" data-tr="m3r">Turn right</button><button class="btn" data-tr="m3x">Close</button></div><p class="note wd-how">Drag the bag sideways to turn it.</p>`);}
function wbSnapHTML(st){const i=wbSnapI(st);return wb3HTML("snap",`Ampoule ${i+1}`,"","TXA ampoule. Press and hold, or press Enter, to snap it open.",
   `<div class="w3-btns"><button class="btn ghost" data-tr="s3x">Later</button><button class="btn" data-tr="s3">Snap ampoule ${i+1}</button></div><p class="note wd-how">Press and hold the ampoule to snap it open.</p>`);}
function wbDq3HTML(st){const chk=st.chk||(st.chk={}),n=WB_DQ.filter(x=>chk[x.k]).length,am=st.amps[wbDqI(st)];
  return wb3HTML("dq","Double-check with your colleague",`<span class="wd-read" aria-live="polite">${wbDqHead(st)} · ${n} of 4 checked</span><p class="wd-mate">Tap each part of the ampoule to check it before you open it. Drag sideways to turn it.</p>${st.dqNote?`<p class="wb-dqnote">${st.dqNote}</p>`:""}`,"TXA ampoule held up by your colleague. Drag sideways or use the arrow keys to turn it.",
   `<div class="w3-chips">${WB_DQ.map(x=>`<button class="w3-chip ${chk[x.k]?"ok":""}" data-tr="chk" data-k="${x.k}" aria-pressed="${!!chk[x.k]}">${chk[x.k]?I.check:"<i></i>"}<span><b>${x.lab}</b> ${chk[x.k]?wbRb(x,am):"not checked yet"}</span></button>`).join("")}</div>
   <div class="w3-btns">${wbDqBtns(n)}</div>`);}
function wbDrawLive(st){const s=st.syr,v=wbV(s),at=s.at,q=id=>document.getElementById(id),sx=WD.X0+v*WD.ML;
  if(document.querySelector(".wd3")){D3.sync(st);const rd=q("wdRead");if(rd)rd.innerHTML=wbDrawRead(st);const r=document.querySelector(".wb-read");if(r)r.outerHTML=wbRead(st);return;}
  const pl=q("wdPl"),fl=q("wdFluid"),rd=q("wdRead"),mk=q("wdMark"),gp=document.querySelector(".wd-grip");
  if(pl)pl.setAttribute("transform",`translate(${sx-93} ${WD.CY-374})`);
  if(fl){fl.setAttribute("width",Math.max(0,v*WD.ML));fl.setAttribute("fill",wbFluid(s));}
  if(gp)gp.setAttribute("transform",`translate(${sx} ${WD.CY+WD.R+96})`);
  if(mk){mk.setAttribute("transform",`translate(${sx} 0)`);const t=mk.querySelector("text");if(t)t.textContent=wbMl(v)+" mL";}
  if(rd)rd.innerHTML=wbDrawRead(st);
  if(at==="bag"){const bg=q("wdBag"),pm=q("wdPlume");if(bg)bg.setAttribute("transform",`translate(0 ${WD.CY}) scale(1 ${wdBagSq(st.bag.nss+st.bag.txa)}) translate(0 ${-WD.CY})`);
    if(pm)pm.style.opacity=Math.min(.68,st.bag.txa*.085);}
  else if(at&&at[0]==="a"){const f=q("wdAmpFl");if(f){const oy=wdAmpTop(),b=wdAmpBase();f.setAttribute("y",b-(st.amps[+at[1]].txa/5)*(b-oy)*.94);}}
  else if(at==="basin"){const b=st.basin,bv=b.nss+b.txa,pd=q("wdPud");
    if(pd){pd.setAttribute("rx",Math.min(430,90+bv*20));pd.setAttribute("ry",Math.min(80,18+bv*4));pd.setAttribute("fill",wbFluid(b));pd.style.opacity=bv>.05?1:0;}}
  const r=document.querySelector(".wb-read");if(r)r.outerHTML=wbRead(st);}
function wbDrawStep(st,d){if(st.lock||st.readQ)return;const was=wbV(st.syr);wbSetV(st,Math.round((was+d)*2)/2);if(Math.floor(wbV(st.syr))!==Math.floor(was))txSound("click");wbAfterPlunge(st);}
function wbDrawWire(st){const bn=document.querySelector(".wb3.is-draw"),stg=bn||document.querySelector(".wd-stage");if(!stg)return;const grp=stg.querySelector("#wdG"),is3=!!stg.querySelector(".wd3");let d=null,strT=0;
  if(is3&&!bn){D3.mount(stg,st);const w=stg.closest(".wd");if(st.zoomFrom&&w){const r=w.getBoundingClientRect();w.style.transformOrigin=`${st.zoomFrom.x-r.left}px ${st.zoomFrom.y-r.top}px`;w.classList.add("wd-dive");}}st.zoomFrom=null;const per=is3?1:WD.ML;
  const lx=e=>{if(is3)return D3.ml(e);const p=stg.querySelector("svg").createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(grp.getScreenCTM().inverse()).x;};
  // the stream runs only while fluid is actually going out
  const flow=(was,now)=>{if(st.syr.at!=="basin"||now>=was)return;if(is3){D3.flow();return;}const sm=document.getElementById("wdStream");if(!sm)return;sm.classList.add("on");clearTimeout(strT);strT=setTimeout(()=>sm.classList.remove("on"),260);};
  stg.addEventListener("pointerdown",e=>{if(e.button>0||st.lock||st.brief||st.readQ)return;st.idleT=performance.now();
    if(is3&&D3.grab(e)==="syringe"){d={pull:true,id:e.pointerId};D3.pullStart(e);stg.classList.add("grab");try{stg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    stg.classList.add("grab");d={x0:lx(e),v0:wbV(st.syr),id:e.pointerId,end:wbTake(st)==="done"};try{stg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();});
  stg.addEventListener("pointermove",e=>{if(is3&&!d&&e.pointerType==="mouse"){const g=D3.grab(e);stg.style.cursor=g==="syringe"?"move":"";if(bn)wbTip(bn,g==="syringe"?"Barrel: hold and pull to take the syringe off":g==="plunger"?"Plunger: drag to draw or push":null,e);}
    if(d&&d.pull){if(D3.pullMove(e)){d=null;const id=e.pointerId,x=e.clientX,y=e.clientY;
      if(wbNeedRead(st)){wbDock(st,"");D3.pullEnd();stg.classList.remove("grab");drawPlayer("#wdQ");return;}
      // needle out: back to the tray with the syringe still in the hand, so the same drag carries it to the next place
      D3.leave(()=>{if(!S.txPull){S.txPull=1;save();}wbDock(st,"");if(!(st.msg&&!st.msg.ok)){st.sel=true;st.carry={id,x,y};}drawPlayer(wbFoc(st));});}return;}
    if(!d)return;const was=wbV(st.syr),want=d.v0+(lx(e)-d.x0)/per;wbSetV(st,want);const v=wbV(st.syr);if(bn&&d.end&&want>v+1)wbStuck(st);
    if(Math.floor(v)!==Math.floor(was))txSound(is3?"squeak":"click");if(is3&&v<was-.01&&st.syr.at==="bag"&&performance.now()-(st.pourT||0)>320){st.pourT=performance.now();txSound("pour");}flow(was,v);wbDrawLive(st);});
  const up=()=>{if(d&&d.pull){d=null;stg.classList.remove("grab");D3.pullEnd();if(bn){st.stuck=true;st.idleT=performance.now();drawPlayer(wbStgSel());}return;}if(!d)return;d=null;stg.classList.remove("grab");wbSetV(st,Math.round(wbV(st.syr)*2)/2);wbAfterPlunge(st);drawPlayer(wbFoc(st)||wbStgSel());};
  stg.addEventListener("pointerup",up);stg.addEventListener("pointercancel",up);if(bn){bn.addEventListener("pointerleave",()=>wbTip(bn,null));bn.addEventListener("pointerdown",()=>wbTip(bn,null));}
  stg.addEventListener("keydown",e=>{if(st.lock||st.readQ)return;const k={ArrowRight:.5,ArrowDown:.5,ArrowLeft:-.5,ArrowUp:-.5}[e.key];if(k==null)return;e.preventDefault();wbDrawStep(st,k);drawPlayer(wbFoc(st)||wbStgSel());});
  // − / + : press and hold repeats
  document.querySelectorAll('[data-tr="wdn"],[data-tr="wup"]').forEach(b=>{let t=null,iv=null;const stop=()=>{clearTimeout(t);clearInterval(iv);};
    b.addEventListener("pointerdown",()=>{t=setTimeout(()=>{iv=setInterval(()=>{const was=wbV(st.syr);wbDrawStep(st,b.dataset.tr==="wup"?.5:-.5);flow(was,wbV(st.syr));wbDrawLive(st);b.dataset.held=1;},110);},380);});
    ["pointerup","pointerleave","pointercancel"].forEach(k=>b.addEventListener(k,stop));});}
// Escape inside a tray window closes that window (the syringe is taken off), not the lesson
function wbEsc(){const st=P&&P.sx;if(!st||!st.syr)return false;if(st.lock)return true;if(st.volQ){st.volQ=false;drawPlayer();return true;}if(!document.querySelector(".wb .wd,.wb .wd-bar"))return false;
  if(st.mix3||st.snap3){st.mix3=false;st.snap3=false;drawPlayer(wbFoc(st));return true;}
  if(st.dq&&document.querySelector(".wd-x")){st.dq=false;drawPlayer();return true;}
  if(st.readQ){st.readQ=null;drawPlayer(wbStgSel());return true;}
  if(wbDrawOpen(st)&&wbNeedRead(st)){wbDock(st,"");drawPlayer("#wdQ");return true;}
  if(wbDrawOpen(st)){const go=()=>{wbDock(st,"");drawPlayer(wbFoc(st));};if(document.querySelector(".wd3"))D3.out(go);else go();return true;}
  return false;}
const wbFoc=st=>st.msg&&!st.msg.ok?'[data-tr="msg-ok"]':undefined;
function trClick(t){const st=P.sx;if(!st||st.lock)return;const a=t.dataset.tr;st.idleT=performance.now();
  if(st.brief){if(a==="brief-go"){st.brief=false;st.hint=0;drawPlayer(".wb3,.wb svg");}return;}
  if(a==="hint"){st.hint=Math.min(3,(st.hint||0)+1);if(st.hint===3)st.ghostKey=null;st.idleT=performance.now()-[0,8000,18000,30000][st.hint]-500;drawPlayer('[data-tr="hint"]');return;}
  if(a==="kb"){st.kb=!st.kb;drawPlayer(st.kb?".wb-ctl button":'[data-tr="kb"]');return;}
  if(a==="wdn"||a==="wup"){if(t.dataset.held){delete t.dataset.held;drawPlayer(`[data-tr="${a}"]`);return;}wbDrawStep(st,a==="wup"?.5:-.5);drawPlayer(wbFoc(st)||`[data-tr="${a}"]`);return;}
  if(a==="wq"){wbReadCheck(st);drawPlayer(st.readQ?"#wdQ":wbStgSel());return;}
  if(a==="wdone"&&wbNeedRead(st)){wbDock(st,"");drawPlayer("#wdQ");return;}
  if(a==="wdone"){const go=()=>{wbDock(st,"");drawPlayer(wbFoc(st));};if(document.querySelector(".wd3"))D3.out(go);else go();return;}
  if(a==="wzoom"){D3.zoom();return;}
  if(a==="msg-ok"){st.msg=null;drawPlayer(st.label?"[data-lab]":undefined);return;}
  if(st.msg&&!st.msg.ok)return;
  if(a==="m3l"||a==="m3r"){D3.tilt(a==="m3r"?1:-1);return;}
  if(a==="m3x"||a==="s3x"){st.mix3=false;st.snap3=false;drawPlayer(wbFoc(st));return;}
  if(a==="s3"){D3.snapNow();return;}
  if(st.syr.at&&!["wdn","wup","wdone","wzoom","wq","msg-ok","hint"].includes(a)&&wbDrawOpen(st))return;
  if((st.label||st.rate||st.dq||st.ask||st.volQ)&&!["label-ok","label-x","lab-now","lab-hint","lab-go","lab-next","lab-prev","rate","check","dq-x","dq-rej","ask-yes","ask-no","chk","vq","vq-x"].includes(a))return;
  if(a==="chk"){const k=t.dataset.k;st.chk=st.chk||{};if(!st.chk[k]){st.chk[k]=true;txSound("click");}drawPlayer(`[data-tr="chk"][data-k="${k}"]`);return;}
  if(a==="ask-yes"){st.ask=false;st.dq=true;drawPlayer('[data-tr="chk"]');return;}
  if(a==="vq-x"){st.volQ=false;drawPlayer();return;}
  if(a==="vq"){if(!wbVolCheck(st)){drawPlayer(st.msg?wbFoc(st):"#wbVq");return;}const el=document.querySelector(".wb-volq");if(el)el.remove();wbDock(st,"bag");
    if(st.syr.at==="bag"&&wbBench3()&&typeof D3!=="undefined"&&D3.fly("bag",()=>drawPlayer(wbFoc(st))))return;drawPlayer(wbFoc(st));return;}
  if(a==="ask-no"){st.ask=false;wbErr(st,"Opened ampoules before double-checking","Always double-check the drug name, concentration, clarity and expiry with a colleague before opening.","An unchecked ampoule could be the wrong drug, cloudy or out of date — and once snapped open it cannot be returned.");drawPlayer(wbFoc(st));return;}
  if(a==="dq-x"){st.dq=false;drawPlayer();return;}
  if(a==="dock"){wbDock(st,t.dataset.to);drawPlayer(wbFoc(st)||`[data-tr="dock"][data-to="${t.dataset.to}"]`);return;}
  if(a==="pl"){const s=st.syr,was=wbV(s);wbSetV(st,was+Number(t.dataset.d));wbAfterPlunge(st);drawPlayer(wbFoc(st)||`[data-tr="pl"][data-d="${t.dataset.d}"]`);return;}
  if(a==="check"&&!st.dq&&!st.checked){st.dq=true;drawPlayer('[data-tr="chk"]');return;}
  if(a==="dq-rej"&&st.dq){const i=wbDqI(st),am=st.amps[i];st.chk={};
    if(am.bad){txLog(true,`Set aside an ${am.bad==="exp"?"expired ampoule":"ampoule with particles"} and took a new one.`);txSound("ok");st.amps[i]=wbAmpNew();st.dqNote=`Ampoule ${i+1} set aside: ${am.bad==="exp"?`expired (EXP ${am.exp})`:"cloudy, with particles"}. Your colleague hands you a new one: check it too.`;}
    else{st.dqNote=null;st.dq=false;wbErr(st,"Set aside a usable ampoule",`Ampoule ${i+1} was tranexamic acid 500 mg in 5 mL, clear and colourless, and in date (EXP ${am.exp}; today is ${wbToday()}). Set an ampoule aside only when one of the checks fails.`,"Discarding usable stock costs time and can leave you short of TXA.");}
    drawPlayer(st.dq?'[data-tr="chk"]':undefined);return;}
  if(a==="check"&&st.dq){const kb=!!t.closest(".wb-ctl"),i=wbDqI(st),am=st.amps[i];st.chk={};st.dqNote=null;
    if(am.bad){st.dq=false;st.amps[i]=wbAmpNew();wbErr(st,"Unfit ampoule accepted",am.bad==="exp"?`Ampoule ${i+1} expired: EXP ${am.exp}, and today is ${wbToday()}. Set it aside and use another ampoule. The tray now has a replacement for you to check.`:`Ampoule ${i+1} was cloudy, with particles in the fluid. TXA must be clear and colourless: set it aside and use another ampoule. The tray now has a replacement for you to check.`,am.bad==="exp"?"An expired drug may not work as labelled, and the error would reach the child.":"Particles or cloudiness can mean contamination or a degraded drug, and they would go straight into the child's vein.");drawPlayer(wbFoc(st));return;}
    am.ok=true;txSound("click");if(st.amps.some(x=>!x.ok&&!x.open)){st.dqNote=`Ampoule ${i+1} checked. Now ampoule ${wbDqI(st)+1}.`;drawPlayer('[data-tr="chk"]');return;}}
  if(a==="check"){const kb=!!t.closest(".wb-ctl");st.dq=false;if(!st.checked){st.checked=true;wbOk(st,"Double-checked with your colleague: tranexamic acid 500 mg in 5 mL, clear and colourless, in date.");if(!kb&&wd3()&&st.amps.some(x=>!x.open)){st.snap3=true;st.snapI=null;}}drawPlayer(kb?'.wb-ctl [data-tr="check"]':st.snap3?'[data-tr="s3"]':undefined);return;}
  if(a==="snap"){wbSnap(st,+t.dataset.i);drawPlayer(wbFoc(st)||`[data-tr="snap"][data-i="${t.dataset.i}"]`);return;}
  if(a==="label"){wbLabel(st);drawPlayer(st.label?"[data-lab]":wbFoc(st));return;}
  if(a==="label-ok"){wbLabRead(st);wbLabelCheck(st);drawPlayer(wbFoc(st));return;}
  if(a==="lab-now"){wbLabRead(st);const d=new Date(),p=x=>String(x).padStart(2,"0");st.label.date=`${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`;st.label.time=`${p(d.getHours())}:${p(d.getMinutes())}`;drawPlayer('[data-tr="lab-now"]');return;}
  if(a==="lab-go"){wbLabRead(st);st.labFocus=t.dataset.k;st.labShow=null;drawPlayer("#wbLabBig");return;}
  if(a==="lab-next"||a==="lab-prev"){wbLabRead(st);const i=TX_LABEL.findIndex(x=>x.key===st.labFocus),j=i+(a==="lab-next"?1:-1);if(j>=TX_LABEL.length){drawPlayer('[data-tr="label-ok"]');return;}st.labFocus=TX_LABEL[Math.max(0,j)].key;st.labShow=null;drawPlayer("#wbLabBig");return;}
  if(a==="lab-hint"){wbLabRead(st);st.labShow=st.labFocus;drawPlayer(`[data-lab="${st.labFocus}"]`);return;}
  if(a==="label-x"){st.label=null;drawPlayer();return;}
  if(a==="turn"){wbTurn(st,false);drawPlayer(wbFoc(st)||'[data-tr="turn"]');return;}
  if(a==="glass"){const k=t.dataset.k;if(st.glassSel===k)st.glassSel=null;else st.glassSel=k;drawPlayer();return;}
  if(a==="sharps"){const k=t.dataset.k||st.glassSel;if(k)wbToSharps(st,k);drawPlayer();return;}
  if(a==="line"){wbConnect(st,t.dataset.id);drawPlayer(wbFoc(st));return;}
  if(a==="give"){wbRateOpen(st);drawPlayer(wbFoc(st)||(st.rate?'[data-tr="rate"]':undefined));return;}
  if(a==="rate"){wbRate(st,+t.dataset.n);drawPlayer(wbFoc(st));return;}
  if(a==="finish"){txGo("END");return;}}
// immediate rule after the plunger moves: saline pushed back into the bag after making room
function wbAfterPlunge(st){const b=st.bag,s=st.syr;
  if(s.at==="bag"&&st.room&&b.txa<.05&&b.nss>90.25){const fix=()=>{const back=b.nss-90;b.nss=90;s.nss+=back;const o=TX_DISCARD.find(x=>/back into the bag/i.test(x.text));wbErr(st,"Drawn NSS not discarded","The 10 mL of NSS drawn out must be discarded, not pushed back into the bag.",o&&o.outcome);};
    if(document.querySelector(".wd3"))wbShow(st,fix);else fix();}}
// a mistake is first seen happening (3D close-up), then the error card follows; input is held meanwhile
function wbShow(st,fn,ms=950){st.lock=true;clearTimeout(st.lockT);st.lockT=setTimeout(()=>{st.lock=false;if(!P||P.sx!==st)return;fn();drawPlayer(wbFoc(st));},matchMedia("(prefers-reduced-motion: reduce)").matches?Math.min(ms,500):ms);}
// pointer: drag the syringe to a target, drag the plunger handle, press and hold an ampoule to snap it
function trAfter(st){if(typeof D3!=="undefined")D3.want();wbDrawWire(st);
  {const w3=document.querySelector(".w3-stage");if(w3&&typeof D3!=="undefined")D3.mount(w3,st,w3.dataset.mode);}const svg=document.querySelector(".wb-svg"),b3=document.querySelector(".wb3"),el=svg||b3;if(!el)return;
  if(st.done&&!st.debriefShown){st.debriefShown=true;const d=document.querySelector(".wb-debrief");if(d)setTimeout(()=>d.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"end"}),300);}
  clearInterval(st.hintIv);st.hintIv=setInterval(()=>{if(!el.isConnected||!P||P.sx!==st){clearInterval(st.hintIv);return;}wbHintTick(st,el);},1000);
  {const g=wbGoal(st);if(!st.brief&&st.saidGoal!==g&&!(st.msg&&!st.msg.ok)){st.saidGoal=g;if(P.txMode==="guided")setTimeout(()=>{if(P&&P.sx===st)txSay(g)},400);}}
  if(b3&&b3.classList.contains("wb3-wait"))return;
  if(b3)wbCueTick(st,b3);
  if(b3){if(!document.querySelector(".wd .wd3")&&!document.querySelector(".w3-stage"))D3.mount(b3,st,"bench");if(b3.classList.contains("is-draw"))return;wbBenchWire(st,b3);if(st.hint>=3&&st.ghostKey===null)setTimeout(()=>wbHintApply(st,b3),60);return;}
  if(st.hint>=3&&st.ghostKey===null)wbHintApply(st,svg);
  st.camA=svg.clientWidth/svg.clientHeight||WB.W/WB.H;
  {const tg=wbCam(st),c=st.cam;if(!c||tg.some((x,i)=>Math.abs(x-c[i])>.5))wbCamTo(st,svg,tg,!c);}
  const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
  const syrEl=()=>svg.querySelector("#wbSyr");let drag=null,hold=null,tapAmp=null;
  let sndT=0,strT=0;
  const live=(was,bt)=>{const now=performance.now(),vv=wbV(st.syr);
    if(was!==undefined&&Math.abs(vv-was)>.05&&now-sndT>220&&txSoundOn()){sndT=now;try{txAC=txAC||new (window.AudioContext||window.webkitAudioContext)();txNoise(.12,vv>was?900:1500,.08)}catch(_){}}
    if(st.syr.at==="basin"&&was!==undefined&&vv<was){const sm=svg.querySelector("#wbStream");if(sm){sm.classList.add("on");clearTimeout(strT);strT=setTimeout(()=>sm.classList.remove("on"),250);}const pd=svg.querySelector("#wbPud"),bv=st.basin.nss+st.basin.txa;if(pd){pd.setAttribute("rx",Math.min(70,20+bv*4));pd.setAttribute("ry",Math.min(18,6+bv));}}
    if(bt!==undefined&&st.bag.txa>bt+.01){const sw=svg.querySelector("#wbSwirl");if(sw){sw.classList.remove("on");void sw.getBBox();sw.classList.add("on");}}
    const bs=svg.querySelector("#wbBagShape"),bvv=st.bag.nss+st.bag.txa;if(bs)bs.setAttribute("transform",`translate(415 0) scale(${(.9+.1*Math.min(1,bvv/100)).toFixed(3)} 1) translate(-415 0)`);
    const s=st.syr,v=vv,pl=svg.querySelector("#wbPl"),fl=svg.querySelector("#wbSyrFluid");if(pl)pl.setAttribute("transform",`translate(0 ${14+v*WB.ML})`);{const p2=svg.querySelector("#wbPl2");if(p2)p2.setAttribute("transform",`translate(0 ${14+v*WB.ML})`);}if(fl){fl.setAttribute("height",Math.max(0,v*WB.ML));fl.setAttribute("fill",wbFluid(s));}
    const b=st.bag,bv=b.nss+b.txa,bf=svg.querySelector("#wbBagFluid"),top=36+(100-Math.min(100,bv))*2.26;
    {const ml=svg.querySelector("#wbBagLine");if(ml){ml.setAttribute("d",`M350 ${top}h130`);ml.style.opacity=top>38?1:0;}}
    {const ar=svg.querySelector("#wbBagAir");if(ar)ar.setAttribute("height",Math.max(0,top-36));}
    if(bf){bf.setAttribute("y",top);bf.setAttribute("height",262-top);bf.setAttribute("fill",wbFluid(b));}
    st.amps.forEach((a,i)=>{svg.querySelectorAll(`[data-amp="${i}"] .wb-afl,[data-amp="${i}"] .wb-afl2`).forEach(r=>{const lv=wbAmpLv(a.txa);r.setAttribute("y",547-lv);r.setAttribute("height",lv);});});
    const rd=document.querySelector(".wb-read");if(rd)rd.outerHTML=wbRead(st);};
  svg.addEventListener("pointerdown",e=>{st.idleT=performance.now();if(st.lock||st.brief||st.msg&&!st.msg.ok||e.button>0)return;const p=pt(e);
    const h=e.target.closest("[data-h]");
    if(h&&st.syr.at){const d=WB_DOCK[st.syr.at],ly=(d.dir==="up"?p.y-d.y:d.y-p.y)/WB.SC;svg.classList.add("dragpl");drag={kind:"pl",y0:e.clientY,ly:e.clientY,lt:performance.now(),acc:0,v0:wbV(st.syr),sign:d.dir==="up"?1:-1,px:e.pointerType==="touch"?15:30};wbLoupe(st,svg,true);try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    if(e.target.closest("[data-syr]")){if(st.syr.at){const at=st.syr.at;st.syr.at=null;const ov=wbCam(st);st.syr.at=at;wbCamTo(st,svg,ov,true);}drag={kind:"syr",x:p.x,y:p.y,moved:false};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    if(e.target.closest("[data-labelsheet]")&&!st.syr.at){wbLabel(st);drawPlayer(st.label?"[data-lab]":wbFoc(st));return;}
    if(e.target.closest("[data-chart]")){P.chartOpen=true;drawPlayer('[data-tx="chart-close"]');return;}
    const it=e.target.closest("[data-item]");if(it){drag={kind:"item",id:it.dataset.item,el:it,x:p.x,y:p.y,moved:false};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    const gl=e.target.closest("[data-glass]");if(gl){drag={kind:"glass",k:gl.dataset.glass,el:gl.closest("g.wb-glasspc"),x:p.x,y:p.y,moved:false};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    if(e.target.closest("[data-sharps]")&&st.glassSel){wbToSharps(st,st.glassSel);drawPlayer();return;}
    if(e.target.closest("[data-bagbody]")&&!st.syr.at&&!st.sel&&st.added&&!st.mixed&&wd3()){st.mix3=true;drawPlayer('[data-tr="m3r"]');return;}
    if(e.target.closest("[data-bagbody]")&&!st.syr.at&&!st.sel&&st.added){drag={kind:"rot",a:Math.atan2(p.y-150,p.x-420),side:0,total:0};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return;}
    const z=e.target.closest("[data-zone]");
    if(z&&st.sel){st.zoomFrom={x:e.clientX,y:e.clientY};wbDock(st,z.dataset.zone);drawPlayer(wbFoc(st));return;}
    const am=e.target.closest("[data-amp]");
    if(am&&!st.amps[+am.dataset.amp].open&&!st.checked){st.ask=true;drawPlayer('[data-tr="ask-yes"]');return;}
    if(am&&!st.amps[+am.dataset.amp].open&&wd3()){st.snap3=true;st.snapI=+am.dataset.amp;drawPlayer('[data-tr="s3"]');return;}
    if(am&&!st.amps[+am.dataset.amp].open){const i=+am.dataset.amp;wbHoldRing(svg,i);am.classList.add("holding");tapAmp=i;hold=setTimeout(()=>{hold=null;tapAmp=null;wbSnap(st,i);drawPlayer(wbFoc(st));},650);}});
  svg.addEventListener("pointermove",e=>{const p=pt(e);
    if(!drag){if(e.pointerType==="mouse")wbTip(svg,wbNameAt(e.target),e);return;}
    if(drag.kind==="syr"&&drag.moved){const z=wbZoneAt(p);wbTip(svg,z?"Drop on "+WB_DOCK[z].lab:null,e);}
    if(drag.kind==="glass"&&drag.moved){const q=p.x>=740&&p.x<=880&&p.y>=50&&p.y<=230;wbTip(svg,q?"Drop in the sharps bin":null,e);}
    if(drag.kind==="pl"){const now=performance.now(),dyp=e.clientY-drag.ly,sp=Math.abs(dyp)/Math.max(8,now-drag.lt);drag.ly=e.clientY;drag.lt=now;const g=e.shiftKey?.25:sp>1.6?4:sp>.9?2.5:sp>.45?1.5:1;drag.acc=(drag.acc||0)+dyp*drag.sign*g/drag.px;const was=wbV(st.syr),bt=st.bag.txa;wbSetV(st,drag.v0+drag.acc);live(was,bt);wbLoupe(st,svg,true);return;}
    if(drag.kind==="item"){if(!drag.moved&&Math.hypot(p.x-drag.x,p.y-drag.y)<6)return;drag.moved=true;svg.classList.add("dragging");drag.el.setAttribute("transform",`translate(${p.x-drag.x} ${p.y-drag.y})`);
      const ok=drag.id==="set"?wbZoneAt(p)==="bag":wbZoneAt({x:p.x-(drag.x-WB_LEND2[0]),y:p.y-(drag.y-WB_LEND2[1])})==="tap";wbTip(svg,ok?(drag.id==="set"?"Drop on the infusion port":"Drop on the three-way tap"):null,e);return;}
    if(drag.kind==="glass"){if(!drag.moved&&Math.hypot(p.x-drag.x,p.y-drag.y)<6)return;drag.moved=true;svg.classList.add("dragglass");drag.el.setAttribute("transform",`translate(${p.x} ${p.y})`);return;}
    if(drag.kind==="rot"){const a=Math.atan2(p.y-150,p.x-420);let da=(a-drag.a)*180/Math.PI;if(da>180)da-=360;if(da<-180)da+=360;drag.a=a;
      st.rot=Math.max(-120,Math.min(120,(st.rot||0)+da));drag.total+=Math.abs(da);const g=svg.querySelector("#wbBagRot");if(g)g.setAttribute("transform",`rotate(${st.rot} 415 150)`);
      const sw=svg.querySelector("#wbSwirl");if(sw)sw.classList.add("on");
      if(Math.abs(st.rot)>90){st.rot=0;wbTurn(st,true);drag=null;drawPlayer(wbFoc(st));return;}
      const side=st.rot>25?1:st.rot<-25?-1:0;
      if(side&&side!==drag.side){drag.side=side;wbTurn(st,false);const tt=svg.querySelector(".wb-turns text");if(tt)tt.textContent=`Turns ${st.turns} of 3`;if(st.mixed){st.rot=0;drag=null;drawPlayer(wbFoc(st));}}
      return;}
    if(!drag.moved&&Math.hypot(p.x-drag.x,p.y-drag.y)<8)return;if(!drag.moved){drag.moved=true;svg.classList.add("dragging");}
    const el=syrEl();if(!el.querySelector(".wb-hand.hold")){el.querySelectorAll(".wb-hand.pl,.wb-plhint").forEach(x=>x.remove());el.querySelectorAll("[clip-path]").forEach(x=>x.removeAttribute("clip-path"));el.insertAdjacentHTML("beforeend",wbCarry());}if(!el.querySelector(".wb-ndl"))el.insertAdjacentHTML("afterbegin",wbNeedle({at:null}));el.setAttribute("transform",`translate(${p.x} ${p.y}) rotate(-90) scale(${WB.SC})`);el.classList.add("carry");
    svg.querySelectorAll(".dropok").forEach(x=>x.classList.remove("dropok"));const z=wbZoneAt(p);if(z){const g=svg.querySelector(`.wb-${z==="bag"?"bag":z==="basin"?"basin":z==="tap"?"arm":"amp"}${z[0]==="a"?`[data-amp="${z[1]}"]`:""}`);if(g)g.classList.add("dropok");}});
  const up=e=>{svg.querySelectorAll(".wb-holdring").forEach(x=>x.remove());svg.classList.remove("dragging","dragpl","dragglass");wbTip(svg,null);if(hold){clearTimeout(hold);hold=null;svg.querySelectorAll(".holding").forEach(x=>x.classList.remove("holding"));if(tapAmp!==null){tapAmp=null;if(!st.checked){st.dq=true;drawPlayer('[data-tr="check"]');}else{wbInfo(st,"Press and hold the ampoule to snap it open.");drawPlayer();}return;}}
    if(!drag)return;const d=drag;drag=null;
    if(d.kind==="pl"){wbLoupe(st,svg,false);wbAfterPlunge(st);drawPlayer(wbFoc(st));return;}
    if(d.kind==="item"){if(!d.moved){drawPlayer();return;}const q=pt(e),ok=d.id==="set"?wbZoneAt(q)==="bag":wbZoneAt({x:q.x-(d.x-WB_LEND2[0]),y:q.y-(d.y-WB_LEND2[1])})==="tap";if(ok)wbConnect(st,d.id);else if(d.id==="lend")wbInfo(st,"Drop the end of the giving set on the three-way tap.");drawPlayer(wbFoc(st));return;}
    if(d.kind==="glass"){if(!d.moved){st.glassSel=st.glassSel===d.k?null:d.k;drawPlayer();return;}const q=pt(e);if(q.x>=740&&q.x<=880&&q.y>=50&&q.y<=230)wbToSharps(st,d.k);drawPlayer();return;}
    if(d.kind==="rot"){st.rot=0;if(d.total<6&&st.doseOk)wbRateOpen(st);drawPlayer(wbFoc(st)||(st.rate?'[data-tr="rate"]':undefined));return;}
    if(!d.moved){if(!d.carry)st.sel=!st.sel;txSound("click");drawPlayer();return;}
    const z=wbZoneAt(pt(e));if(z)st.zoomFrom={x:e.clientX,y:e.clientY};wbDock(st,z||"");drawPlayer(wbFoc(st));};
  svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);svg.addEventListener("pointerleave",()=>{if(!drag)wbTip(svg,null)});
  // the syringe was just pulled out in the close-up and the finger is still down: keep carrying it
  if(st.carry){const c=st.carry;st.carry=null;try{svg.setPointerCapture(c.id);drag={kind:"syr",x:-1e4,y:-1e4,moved:false,carry:true};}catch(_){}}
}
// the 3D bench: the same gestures as the photo tray; D3.pick gives the object and the tray point under the finger, so the drop zones and rules are shared
const WB_NAME3={syr:"50 mL syringe: drag it to the bag, an ampoule, the basin or the three-way tap",bagbody:"100 mL 0.9% NaCl bag",basin:"Kidney basin",sharps:"Sharps bin",labelsheet:"Medication label: tap to label the bag",tap:"Three-way tap on the patient's cannula",chart:"Paediatric TXA dose chart: tap to read it",glass:"Glass: drag it to the sharps bin"};
const wbName3=q=>q.k==="amp"?`TXA ampoule ${q.v+1}`:q.k==="item"?(q.v==="set"?"IV giving set: drag it to the bag":"End of the giving set: drag it to the three-way tap"):WB_NAME3[q.k]||null;
const wbInSharps=p=>p&&p.x>=740&&p.x<=890&&p.y>=40&&p.y<=230;
// docking on the 3D bench: the camera flies to the item first, then its close-up opens (D3.fly); if the dock is refused or reduced motion is on, it opens at once
function wbDockFly(st,z,e){wbDock(st,z||"");if(z&&st.syr.at===z&&!(st.msg&&!st.msg.ok)&&D3.fly(z,()=>drawPlayer(wbFoc(st))))return;if(z)st.zoomFrom={x:e.clientX,y:e.clientY};drawPlayer(wbFoc(st));}
function wbBenchWire(st,host){let drag=null;const cap=e=>{try{host.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();},fp=e=>D3.trayAt(e,0)||{x:-1e4,y:-1e4};
  host.addEventListener("pointerdown",e=>{st.idleT=performance.now();if(st.lock||st.brief||st.msg&&!st.msg.ok||e.button>0)return;const q=D3.pick(e),p=q.p;if(!p)return;
    if(q.k==="syr"){drag={kind:"syr",x:p.x,y:p.y,moved:false};cap(e);return;}
    if(q.k==="chart"){P.chartOpen=true;drawPlayer('[data-tx="chart-close"]');return;}
    if(q.k==="labelsheet"&&!st.syr.at){wbLabel(st);drawPlayer(st.label?"[data-lab]":wbFoc(st));return;}
    if(q.k==="item"){drag={kind:"item",id:q.v,x:p.x,y:p.y,moved:false};cap(e);return;}
    if(q.k==="glass"){drag={kind:"glass",k:q.v,x:p.x,y:p.y,moved:false};cap(e);return;}
    if(q.k==="sharps"&&st.glassSel){wbToSharps(st,st.glassSel);drawPlayer();return;}
    if(q.k==="bagbody"&&!st.syr.at&&!st.sel&&st.added&&!st.mixed){st.mix3=true;drawPlayer('[data-tr="m3r"]');return;}
    if(q.k==="bagbody"&&!st.syr.at&&!st.sel&&st.doseOk){wbRateOpen(st);drawPlayer(wbFoc(st)||(st.rate?'[data-tr="rate"]':undefined));return;}
    const z=wbZoneAt(p)||(q.k==="amp"?"a"+q.v:q.k==="basin"?"basin":q.k==="tap"&&st.labeled?"tap":null);
    if(z&&st.sel){wbDockFly(st,z,e);return;}
    if(q.k==="amp"){const i=q.v;if(st.amps[i].open)return;if(!st.checked){st.ask=true;drawPlayer('[data-tr="ask-yes"]');return;}st.snap3=true;st.snapI=i;drawPlayer('[data-tr="s3"]');}});
  host.addEventListener("pointermove",e=>{
    if(!drag){if(e.pointerType==="mouse"){const q=D3.pick(e);host.style.cursor=["syr","glass","item"].includes(q.k)?"grab":q.k?"pointer":"";wbTip(host,q.k?wbName3(q):null,e);}return;}
    const p=fp(e);if(!drag.moved&&Math.hypot(p.x-drag.x,p.y-drag.y)<8)return;if(!drag.moved){drag.moved=true;host.classList.add("dragging");}
    if(drag.kind==="syr"){D3.drag({k:"syr",cx:e.clientX,cy:e.clientY,h:5});const z=wbSyrZone(p);D3.dropAt(z);wbTip(host,z?"Drop on "+WB_DOCK[z].lab:null,e);}
    else if(drag.kind==="glass"){D3.drag({k:"glass",v:drag.k,cx:e.clientX,cy:e.clientY,h:3});const ok=wbInSharps(p);D3.dropAt(ok?"sharps":null);wbTip(host,ok?"Drop in the sharps bin":null,e);}
    else{D3.drag({k:"item",v:drag.id,cx:e.clientX,cy:e.clientY,h:2});const ok=drag.id==="set"?wbZoneAt(p)==="bag":wbZoneAt(p)==="tap";D3.dropAt(ok?(drag.id==="set"?"bag":"tap"):null);wbTip(host,ok?(drag.id==="set"?"Drop on the infusion port":"Drop on the three-way tap"):null,e);}});
  const up=e=>{host.classList.remove("dragging");wbTip(host,null);D3.drag(null);D3.dropAt(null);if(!drag)return;const d=drag;drag=null;const p=fp(e);
    if(d.kind==="item"){if(!d.moved){drawPlayer();return;}const ok=d.id==="set"?wbZoneAt(p)==="bag":wbZoneAt(p)==="tap";if(ok)wbConnect(st,d.id);else if(d.id==="lend")wbInfo(st,"Drop the end of the giving set on the three-way tap.");drawPlayer(wbFoc(st));return;}
    if(d.kind==="glass"){if(!d.moved){st.glassSel=st.glassSel===d.k?null:d.k;drawPlayer();return;}if(wbInSharps(p))wbToSharps(st,d.k);drawPlayer();return;}
    if(!d.moved){if(!d.carry)st.sel=!st.sel;txSound("click");drawPlayer();return;}
    wbDockFly(st,wbSyrZone(p),e);};
  host.addEventListener("pointerup",up);host.addEventListener("pointercancel",up);host.addEventListener("pointerleave",()=>{if(!drag)wbTip(host,null)});
  // the syringe was just pulled out in the close-up and the finger is still down: keep carrying it
  if(st.carry){const c=st.carry;st.carry=null;try{host.setPointerCapture(c.id);drag={kind:"syr",x:-1e4,y:-1e4,moved:false,carry:true};D3.drag({k:"syr",cx:c.x,cy:c.y,h:5});}catch(_){}}}
// magnifier next to the plunger: the scale around the stopper, enlarged; guided mode also shows the number
function wbLoupe(st,svg,on){const stg=svg.parentNode;let el=stg.querySelector(".wb-loupe");if(!on){if(el)el.remove();return;}
  if(!el){el=document.createElement("div");el.className="wb-loupe";el.setAttribute("aria-hidden","true");stg.appendChild(el);}
  const v=wbV(st.syr),lo=Math.floor(v)-3;let t="";for(let m=lo;m<=lo+7;m++){if(m<0||m>50)continue;const x=10+(m-lo)*20,big=m%5===0;t+=`<path d="M${x} 34v${big?-20:-12}" stroke="#1d2a44" stroke-width="${big?2:1.2}"/>`+(big?`<text x="${x}" y="50" text-anchor="middle" font-size="12" font-weight="800" fill="#1d2a44">${m}</text>`:"");}
  const sx=10+(v-lo)*20;
  el.innerHTML=`<svg viewBox="0 0 160 56" width="160" height="56"><rect width="160" height="56" rx="10" fill="#fff"/>${t}<rect x="${sx}" y="6" width="5" height="30" fill="#232B3A"/><path d="M${sx} 4v34" stroke="#E5484D" stroke-width="1.5"/></svg>${P.l&&P.l.txRun?"":`<b>${wbMl(v)} mL</b>`}`;
  const h=svg.querySelector(".wb-handle-hit");if(h){const r=h.getBoundingClientRect(),R=stg.getBoundingClientRect();let x=r.right-R.left+14,y=r.top-R.top-28;if(x+170>R.width)x=r.left-R.left-184;el.style.left=Math.max(6,x)+"px";el.style.top=Math.max(6,Math.min(R.height-90,y))+"px";}}
// item names: shown next to the pointer on hover, and as the drop target while dragging
function wbNameAt(t){if(!t||!t.closest)return null;const c=x=>t.closest(x);
  if(c("[data-h]"))return "Plunger: drag to draw or push";if(c("[data-syr]"))return "50 mL syringe: drag to move";
  if(c("[data-item='set']"))return "IV giving set: drag to the bag";if(c("[data-item='lend']"))return "End of the giving set: drag to the three-way tap";if(c("[data-zone='tap']"))return "Three-way tap on the patient's cannula";if(c("[data-item='stop']"))return "Three-way stopcock: drag to the end of the giving set";if(c("[data-clamp]"))return "Roller clamp: tap to open or close";if(c("[data-chamber]"))return "Drip chamber: tap to squeeze";
  if(c("[data-chart]"))return "Dose chart: tap to open";
  if(c("[data-glass]"))return c("[data-glass]").dataset.glass[0]==="t"?"Ampoule top: drag to the sharps bin":"Empty ampoule: drag to the sharps bin";
  if(c("[data-amp]"))return "TXA 500 mg/5 mL ampoule";if(c("[data-labelsheet]"))return "Additive label: tap to fill in";if(c("[data-sharps]"))return "Sharps bin";
  if(c("[data-bagbody]"))return "0.9% NaCl 100 mL bag";if(t.matches&&t.matches("rect[data-zone='bag'],.wb-port"))return "Medication port";if(c("[data-zone='basin']"))return "Kidney basin";return null;}
function wbTip(svg,text,e){const stg=svg.parentNode;let el=stg.querySelector(".wb-tip");if(!text){if(el)el.remove();return;}
  if(!el){el=document.createElement("div");el.className="wb-tip";el.setAttribute("aria-hidden","true");stg.appendChild(el);}el.textContent=text;
  const R=stg.getBoundingClientRect();let x=e.clientX-R.left+16,y=e.clientY-R.top+18;if(x+el.offsetWidth>R.width-6)x=e.clientX-R.left-el.offsetWidth-12;el.style.left=x+"px";el.style.top=Math.min(R.height-36,y)+"px";}
function wbHoldRing(svg,i){const x=i?200:130,c=document.createElementNS("http://www.w3.org/2000/svg","circle");c.setAttribute("cx",x);c.setAttribute("cy",480);c.setAttribute("r",44);c.setAttribute("class","wb-holdring");c.setAttribute("pathLength","100");svg.appendChild(c);}
// where the carried syringe would go: the item under the finger; if the finger is over nothing, the item under the needle tip (about 13 cm from the finger), so putting the needle on the port connects
const wbSyrZone=p=>{const z=wbZoneAt(p);if(z)return z;const t=typeof D3!=="undefined"&&D3.tipTray&&D3.tipTray();return t?wbZoneAt(t):null;};
// an empty ampoule that has been set aside (or put in the sharps bin) is no longer a place for the syringe
const wbGone=z=>!!(z&&z[0]==="a"&&P.sx&&P.sx.glass&&P.sx.glass[z]);
function wbZoneAt(p){const r=(x1,y1,x2,y2)=>p.x>=x1&&p.x<=x2&&p.y>=y1&&p.y<=y2;
  if(P.sx&&P.sx.labeled&&r(WB_TAP[0]-75,WB_TAP[1]-70,WB_TAP[0]+75,WB_TAP[1]+95))return "tap";
  if(r(318,20,532,360))return "bag";if(r(580,420,820,570))return "basin";const a=r(100,390,165,560)?"a0":r(166,390,235,560)?"a1":null;return wbGone(a)?null:a;}
TXS.tray={phases:["work"],init:st=>wbInit(st),guide:()=>null,
  body:st=>wbBody(st),
  foot:st=>!st.done&&wbDrawOpen(st)&&wbBench3()?`<div class="foot-btns">${P.txMode==="guided"?`<button class="btn ghost" data-tr="hint" style="flex:0 0 auto">Hint</button>`:""}<p class="note tr-how" style="margin:0">${wbTake(st)==="done"?"To take the syringe off, hold the barrel and drag it away.":"Drag the plunger to draw or push. To take the syringe off, hold the barrel and drag it away."}</p></div>`:st.done?`<button class="btn good wide" data-tr="finish">Continue</button>`:P.txMode==="guided"?`<div class="foot-btns"><button class="btn ghost" data-tr="hint" style="flex:0 0 auto">Hint</button><p class="note tr-how" style="margin:0">Drag the syringe onto the bag, an ampoule, the kidney basin or the three-way tap. Tap an ampoule to double-check it, hold to snap it.</p></div>`:`<p class="note tr-how">Drag the syringe onto the bag, basin or an ampoule, then drag the plunger. Tap an ampoule to double-check it, press and hold to snap it.</p>`,
  after:st=>trAfter(st)};

const wbLabFoc=e=>{const i=e.target.closest&&e.target.closest("[data-lab]"),st=P&&P.sx;if(!i||!st||!st.label||st.labFocus===i.dataset.lab)return;st.labFocus=i.dataset.lab;if(st.labShow!==st.labFocus)st.labShow=null;const t=document.getElementById("wbLabTip");if(t)t.innerHTML=wbLabTip(st);};
document.addEventListener("focusin",wbLabFoc);document.addEventListener("pointerdown",wbLabFoc);
document.addEventListener("input",e=>{const i=e.target.closest&&e.target.closest("[data-lab]"),st=P&&P.sx;if(!i||!st||!st.labBad)return;i.classList.remove("bad");st.labBad=st.labBad.filter(k=>k!==i.dataset.lab);});
