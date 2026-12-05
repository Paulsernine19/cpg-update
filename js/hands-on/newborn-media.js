/* Offline newborn patient states. Rendered chest frames are controlled by learner input. */
const NB_MEDIA="vid/newborn/";
let nbMediaDispose=null,nbMediaToken=0;
function nbMediaCleanup(){document.querySelectorAll(".nb-patient video").forEach(v=>v.pause());if(nbMediaDispose){nbMediaDispose();nbMediaDispose=null;}nbMediaToken++;}
function nbPatientHTML(state,fallback){
  state=["absent","gasping","breathing"].includes(state)?state:"absent";
  const file={absent:"nr-floppy-still",gasping:"nr-floppy-gasp",breathing:"nr-breathing"}[state];
  const alt={absent:"Newborn with no chest movement",gasping:"Newborn with occasional isolated gasps",breathing:"Newborn breathing regularly"}[state];
  return `<div class="nb-patient nb-state-${state}" data-nb-state="${state}"><video class="nb-state-video" muted autoplay loop playsinline preload="auto" poster="${NB_MEDIA+(state==="breathing"?"nr-recovered.jpg":"nr-floppy.jpg")}" aria-label="${alt}"><source src="${NB_MEDIA+file}.mp4" type="video/mp4"></video><div class="nb-media-fallback">${fallback}</div></div>`;
}
function nbVentHTML(c){if(c&&c.gest<37)return `<div class="rxbaby nb-vent">${nbVentFallback()}</div>`;return `<div class="nb-patient nb-vent" data-nb-state="vent" role="img" aria-label="Newborn chest response during ventilation"><div class="nb-chest-atlas" aria-hidden="true"></div><div class="nb-media-fallback rxbaby">${nbVentFallback()}</div></div>`;}
function nbMediaMount(){
  const token=nbMediaToken;
  document.querySelectorAll('.nb-patient video').forEach(v=>{
    const show=()=>{if(token===nbMediaToken&&v.isConnected)v.parentElement.classList.add('nb-media-ready');};
    const fail=()=>{if(token===nbMediaToken&&v.isConnected)v.parentElement.classList.remove('nb-media-ready');};
    v.muted=true;v.addEventListener('loadeddata',show,{once:true});v.addEventListener('error',fail);
    const src=v.querySelector('source');if(src)src.addEventListener('error',fail,{once:true});
    const play=v.play();if(play&&play.catch)play.catch(fail);
    if(v.readyState>=2)show();
  });
  const atlas=document.querySelector('.nb-chest-atlas');if(atlas){const img=new Image();img.onload=()=>{if(token!==nbMediaToken||!atlas.isConnected)return;atlas.style.backgroundImage=`url("${NB_MEDIA}nr-chest-atlas.jpg")`;atlas.parentElement.classList.add('nb-media-ready');};img.src=NB_MEDIA+'nr-chest-atlas.jpg';}
}
function nbVentSet(chest,bag){
  chest=Math.max(0,Math.min(1,chest));bag=Math.max(0,Math.min(1,bag));
  const atlas=document.querySelector('.nb-chest-atlas'),frame=Math.round(chest*31);
  if(atlas)atlas.style.backgroundPosition=`${(frame%8)/7*100}% ${Math.floor(frame/8)/3*100}%`;
  const ch=document.getElementById('nrchest'),bg=document.getElementById('nrbag'),btn=document.getElementById('nrhold');
  if(ch)ch.style.transform=`scaleY(${1+chest*.25})`;
  if(bg)bg.style.transform=`scale(${1-bag*.08},${1-bag*.45})`;
  if(btn)btn.style.setProperty('--nb-squeeze',bag);
}
const nbInflationEffective=(st,c)=>!(c.noRise&&!st.fixed&&st.good===2);
function nbInflationBind(st,c){
  const b=document.getElementById('nrhold');if(!b||b._b)return;b._b=1;
  const sec=document.getElementById('nrsec'),gi=document.getElementById('nrgi');
  let held=null,raf=null,releaseRaf=null,volume=0,bagVolume=0,disposed=false,completion=null;
  const alive=()=>!disposed&&P&&P.sx===st&&b.isConnected;
  const reset=()=>{if(raf!==null)cancelAnimationFrame(raf);if(releaseRaf!==null)cancelAnimationFrame(releaseRaf);raf=releaseRaf=null;held=null;volume=bagVolume=0;nbVentSet(0,0);};
  const cancel=()=>{reset();if(sec)sec.textContent='0.0 s';if(gi)gi.style.left='0%';};
  const release=()=>{const start=performance.now(),ch=volume,bg=bagVolume;const step=n=>{if(!alive())return;const t=Math.min(1,(n-start)/550),v=1-t;volume=ch*v;bagVolume=bg*v;nbVentSet(volume,bagVolume);if(t<1)releaseRaf=requestAnimationFrame(step);else releaseRaf=null;};releaseRaf=requestAnimationFrame(step);};
  const tick=n=>{if(!alive()){cancel();return;}if(!held)return;const elapsed=(n-held.time)/1000;sec.textContent=elapsed.toFixed(1)+' s';gi.style.left=Math.min(100,elapsed/4*100)+'%';bagVolume=Math.min(1,elapsed/2);volume=held.effective?bagVolume:0;nbVentSet(volume,bagVolume);raf=requestAnimationFrame(tick);};
  const down=e=>{
    if(e.type==='keydown'&&(![' ','Enter'].includes(e.key)||e.repeat))return;
    if(e.type==='pointerdown'&&e.button!==0)return;
    e.preventDefault();if(held||!alive()||st.fb||st.good>=5)return;
    if(releaseRaf!==null)cancelAnimationFrame(releaseRaf);releaseRaf=null;
    held={time:performance.now(),effective:nbInflationEffective(st,c),kind:e.type==='keydown'?'key':'pointer',id:e.pointerId,key:e.key};
    if(held.kind==='pointer'&&b.setPointerCapture){try{b.setPointerCapture(e.pointerId);}catch(_){}}
    volume=bagVolume=0;nbVentSet(0,0);raf=requestAnimationFrame(tick);
  };
  const up=e=>{
    if(!held)return;if(e&&((held.kind==='key'&&(e.type!=='keyup'||e.key!==held.key))||(held.kind==='pointer'&&(e.type!=='pointerup'||e.pointerId!==held.id))))return;
    if(e)e.preventDefault();const elapsed=(performance.now()-held.time)/1000,effective=held.effective;held=null;if(raf!==null)cancelAnimationFrame(raf);raf=null;release();
    if(!alive())return;
    if(elapsed<1.8){st.last=`Too short (${elapsed.toFixed(1)} s). Hold for 2–3 seconds.`;txNote('Inflation breath too short');txSound('err');}
    else if(elapsed>3.4){st.last=`Too long (${elapsed.toFixed(1)} s). Release at 2–3 seconds.`;txNote('Inflation breath too long');txSound('err');}
    else if(!effective){st.last='No chest rise.';st.phase='fix';txSound('err');drawPlayer();return;}
    else{st.good++;st.last=`Good: ${elapsed.toFixed(1)} s with chest rise.`;txSound('click');document.getElementById('nrcount').textContent=st.good;}
    document.getElementById('nrmsg').textContent=st.last;
    if(st.good>=5)completion=setTimeout(()=>{if(alive())txOk('Five inflation breaths of 2–3 seconds with PEEP 6, ideally within 60 seconds of birth. Then continue ventilating and check the heart rate.',{next:'END'});},600);
  };
  const keyCancel=e=>{if(e.key==='Escape')cancel();};
  const lost=()=>{if(held&&held.kind==='pointer')cancel();};
  const bindings=[[b,'pointerdown',down],[b,'pointerup',up],[b,'pointercancel',cancel],[b,'lostpointercapture',lost],[b,'keydown',down],[b,'keyup',up],[b,'keydown',keyCancel],[b,'blur',cancel],[window,'blur',cancel]];
  bindings.forEach(([el,name,fn])=>el.addEventListener(name,fn));
  nbMediaDispose=()=>{disposed=true;reset();if(completion!==null)clearTimeout(completion);bindings.forEach(([el,name,fn])=>el.removeEventListener(name,fn));};
  nbVentSet(0,0);
}

const nbVentFallback=()=>`<svg viewBox="0 0 240 150" role="img" aria-label="Newborn on a towel with a mask and bag over the face">
<rect x="14" y="104" width="214" height="22" rx="11" class="towel"/>
<ellipse cx="128" cy="134" rx="100" ry="6" class="shadow"/>
<path d="M176 108q20 -2 34 6" class="limb"/><path d="M178 92q22 -4 32 -16" class="limb"/>
<path d="M136 78q4 -18 -8 -26" class="limb"/>
<ellipse id="nrchest" cx="160" cy="98" rx="50" ry="22" class="sk"/>
<circle cx="92" cy="92" r="25" class="sk"/>
<path d="M68 86a25 25 0 0 1 32 -18q-6 10 -6 18z" class="cap"/>
<path d="M104 96q4 2 8 0" class="ln"/>
<path d="M80 70l26 -2 2 8 -30 4z" class="mask"/>
<rect x="88" y="54" width="12" height="15" rx="3" class="valve"/>
<rect x="100" y="57" width="16" height="9" rx="3" class="peep"/>
<g id="nrbag"><ellipse cx="94" cy="32" rx="44" ry="17" class="bagb"/><path d="M62 28q32 -10 64 0" class="ln" opacity=".35"/></g>
<rect x="132" y="28" width="10" height="7" rx="2" class="valve"/>
</svg>`;
