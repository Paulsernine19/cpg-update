/* ---------- TXA drawing close-up in 3D (three.js) ----------
   Used by the tray (js/hands-on/tray.js) while the syringe is in a source: bag medication port, ampoule or kidney basin.
   three.js is loaded on first use from js/vendor/three.min.js (classic script, works from file://). If it cannot load
   or WebGL is missing, the tray keeps its photo close-up (wbDrawSVG).
   Units are cm. The syringe is the course's 50 mL syringe, graduated to 60 mL with 50 circled, as on the tx/wb/barrel photo:
   1 mL every 0.1836 cm (measured off the photo), bore 2.72 cm. Needle 18 G pink hub, 38 mm.
   Images cannot be used as WebGL textures from file://, so the labels are drawn on canvases. */
const D3=(()=>{
const ML=.1836,RB=1.36,RO=1.48,LB=11.9,TIP=-7.1,YAW=-.16;let pit=.15;
let T=null,R,scene,cam,cv,host,ro,rig,P3={},S3={},cur=null,vertOn=null,st=null,raf=0,last=0,zoom=1,zt=1,flowT=0,lite=false,slow=.02,seen=0,tier=0,base=null,pts=[],state="idle";
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,vert=()=>matchMedia("(max-width:600px)").matches;
const WATER=0xcbe4f6,TXA=0xd3c4f4; // faint tints so the fluid can be seen; both are clear and colourless in reality
/* ---------- loading ---------- */
// the file is fetched quietly after start-up (preload), so the tray opens in 3D at once; WebGL itself starts only on first use (want)
let wanted=false;
function fetch3(){if(state!=="idle")return;state="loading";if(window.THREE){state="loaded";return;}const s=document.createElement("script");s.src="js/vendor/three.min.js";
  s.onload=()=>{state="loaded";if(wanted)want();redraw();};s.onerror=()=>{state="off";redraw();};document.head.appendChild(s);}
function redraw(){const x=typeof P!=="undefined"&&P&&P.sx;if(x&&x.syr&&document.querySelector(".wb"))drawPlayer(wbDrawOpen(x)?wbFoc(x)||".wd-stage":wbFoc(x));}
function want(){if(state==="ready")return true;wanted=true;if(state==="idle")fetch3();if(state==="loaded")build();return state==="ready";}
// the tray is built in short slices and the graphics card prepares its materials in parallel (compileAsync), so the page never freezes; until then loading() is true and the lesson shows its placeholder.
// Started when the trauma module or one of its lessons opens (js/app.js)
async function build(){if(state!=="loaded")return;state="building";const nap=()=>new Promise(r=>setTimeout(r,16)),mats=()=>Promise.race([R.compileAsync(B3.g,cam,scene),new Promise(r=>setTimeout(r,20000))]);
  await nap();init();if(state==="off"){redraw();return;}
  try{await nap();cabinBake(innerWidth<=600?390:612,innerWidth<=600?554:408);await nap();if(!B3.g)benchBuild();await nap();
    await mats();const tm=R.toneMapping,rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType});   // second set: the same materials seen through the fluid (transmission pass)
    R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);const p=mats();R.setRenderTarget(null);R.toneMapping=tm;await p;rt.dispose();}catch(e){R.setRenderTarget(null);R.toneMapping=T.ACESFilmicToneMapping;console.warn(e);}
  if(state==="building")state="ready";redraw();}
addEventListener("load",()=>setTimeout(()=>(window.requestIdleCallback||(f=>setTimeout(f,0)))(fetch3),1500));
function init(){try{T=window.THREE;cv=document.createElement("canvas");cv.className="wd3-cv";cv.setAttribute("aria-hidden","true");
    R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});}catch(e){state="off";return;}
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.localClippingEnabled=true;
  scene=new T.Scene();const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose();scene.environmentIntensity=.85;
  scene.background=tex(64,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#F4F8FC");q.addColorStop(.62,"#DFE8F2");q.addColorStop(1,"#CBD8E6");g.fillStyle=q;g.fillRect(0,0,w,h);});
  cam=new T.PerspectiveCamera(22,2,1,600);
  const key=new T.DirectionalLight(0xffffff,1.5);key.position.set(-25,40,50);scene.add(key);const rim=new T.DirectionalLight(0xdfe9ff,.6);rim.position.set(30,-10,-30);scene.add(rim);
  scene.add(new T.HemisphereLight(0xf6fbff,0x8796a4,.45));
  rig=new T.Group();scene.add(rig);syringe();hands();
  cv.addEventListener("webglcontextlost",e=>{e.preventDefault();state="off";});}
/* ---------- ambulance cabin behind the work: built once, rendered out of focus into the background, static (no swaying) ---------- */
let CB=null;
function cabinBuild(){const C=new T.Scene(),cc=new T.PerspectiveCamera(46,1,.1,220);
  const add=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);C.add(o);return o},glow=(c,i)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});
  const wall=std(0xdfe7e6,{roughness:.6}),trim=std(0x8b9a9c,{metalness:.5,roughness:.4}),teal=std(0x1d7f7b),dark=std(0x25313a),navy=std(0x20407a,{roughness:.8}),yel=std(0xf2c21a),L=-6.4,H=11;
  add(13.4,.3,36,std(0x55656c,{roughness:.45}),0,-.15,-4);add(13.4,.3,36,wall,0,H,-4);add(.3,H,36,wall,L-.3,H/2,-4);add(.3,H,36,wall,-L+.3,H/2,-4);
  for(const x of [-2.5,2.5])add(.9,.1,24,glow(0xf4fbff,5),x,H-.2,-7);
  add(.18,.18,26,yel,0,H-1.1,-7);for(let z=-18;z<6;z+=6)add(.14,.9,.14,trim,0,H-.6,z);
  for(let i=0;i<4;i++){const z=-17+i*5.6;add(1.7,3.4,5.2,trim,L+.75,7.9,z);add(.06,3,4.9,std(0x9fd0dc,{roughness:.15}),L+1.65,7.9,z);
    for(let j=0;j<4;j++)add(.5,.85+(i+j)%2*.35,.8,std([0xd2372e,0xf2c21a,0x2f6fd6,0xf4f4f0,0x35a06b][(i*3+j)%5]),L+1.75,7+(j>1?1.55:0),z-1.6+(j%2)*2.6)}
  add(2.1,3.4,21,wall,L+1,1.7,-8);add(2.3,.2,21,trim,L+1.1,3.5,-8);for(let i=0;i<5;i++)add(.05,2.3,3.4,teal,L+2.08,1.9,-16+i*4);
  add(1.3,1.7,2.2,dark,L+1.2,4.5,-9);add(.05,1.1,1.7,glow(0x2fe39a,1.1),L+1.9,4.6,-9);add(1.5,1.3,1.9,std(0xd2372e),L+1.2,4.3,-14.5);
  for(const z of [-15,-10,-5]){add(2.1,.6,3.4,navy,-L-1.1,2.2,z);add(.5,4,3.2,navy,-L-.35,4.6,z);add(.55,1.1,2,navy,-L-.38,7.2,z);add(.08,3.6,.28,yel,-L-.62,4.6,z+.7)}
  add(1.9,2,14,dark,-L-1,1,-10);add(.25,1.2,7,trim,-L-.1,9,-9);for(let i=0;i<4;i++)add(.3,.5,.5,std([0xffffff,0x222222,0x35a06b,0xf2c21a][i]),-L-.3,9,-11.5+i*1.6);
  add(3.3,.3,11.5,yel,.3,2.1,-10.5);add(3,.75,11,navy,.3,2.6,-10.5);const back=add(3,.6,3.6,navy,.3,3.5,-6.3);back.rotation.x=.45;add(2.3,.5,1.5,std(0xffffff),.3,4.2,-5.7).rotation.x=.45;
  add(3.1,.12,5.4,std(0xf3f7f7),.3,3.03,-12.4);for(const z of [-14,-9.5])add(3.15,.16,.5,std(0xd2372e),.3,3.1,z);for(const x of [-1.2,1.8])for(const z of [-15,-6])add(.18,2,.18,trim,x,1,z);
  add(.12,5,.12,trim,2.4,5.2,-13);
  const Z=-19.5,door=std(0xe6edec);for(const k of [-1,1]){const x=k*3.25;add(6.2,4.4,.3,door,x,2.2,Z);add(6.2,1.5,.3,door,x,10.25,Z);add(1,5.2,.3,door,x-2.6,7,Z);add(1,5.2,.3,door,x+2.6,7,Z);add(4.4,.12,.4,dark,x,4.45,Z);add(4.4,.12,.4,dark,x,9.5,Z);add(.25,1.6,.4,trim,k*.75,4,Z+.3)}
  add(.2,H,.4,dark,0,H/2,Z);const hz=tex(512,96,(g,w,h)=>{g.fillStyle="#f2c21a";g.fillRect(0,0,w,h);g.fillStyle="#c5271f";for(let x=-100;x<w;x+=90){g.beginPath();g.moveTo(x,h);g.lineTo(x+48,h);g.lineTo(x+138,0);g.lineTo(x+90,0);g.fill()}});add(12.6,1.3,.1,std(0xffffff,{map:hz}),0,1.6,Z+.25);
  const sky=tex(1024,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#253a72");q.addColorStop(.45,"#8d6f9b");q.addColorStop(.62,"#f39a62");q.addColorStop(.7,"#ffc987");g.fillStyle=q;g.fillRect(0,0,w,h);
    for(let i=0;i<34;i++){const x=i*31,bh=40+((i*73)%130),bw=26;g.fillStyle="#2b2c4c";g.fillRect(x,h*.72-bh,bw,bh+200);g.fillStyle="#ffd99a";for(let y=h*.72-bh+8;y<h*.72;y+=11)for(let c=4;c<bw-4;c+=7)if((x*7+y*3+c*11)%5<2)g.fillRect(x+c,y,3,4)}});
  const S1=new T.Mesh(new T.PlaneGeometry(190,95),new T.MeshBasicMaterial({map:sky}));S1.position.set(0,18,-160);C.add(S1);add(60,.1,150,std(0x2b2f3a),0,-2.6,-95);
  for(let i=0;i<6;i++)for(const x of [-13,13]){const p=new T.Group(),q=(w,h,d,m,X,Y)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(X,Y,0);p.add(o)};q(.25,14,.25,dark,0,4);q(1.8,.25,.5,glow(0xffc070,3.2),x>0?-1.6:1.6,11);p.position.set(x,0,-30-i*19);C.add(p)}
  C.add(new T.HemisphereLight(0xffffff,0x6a7a80,1.5));for(const z of [-14,-4]){const l=new T.PointLight(0xf3fbff,95,0,1.7);l.position.set(0,9.6,z);C.add(l)}
  cc.position.set(0,5.6,7.5);cc.rotation.set(-.045,0,0);
  const o={type:T.HalfFloatType},A=new T.WebGLRenderTarget(4,4,o),B=new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false}),Cc=B.clone();
  const bm=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()},k:{value:1}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:"varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float k;void main(){vec3 c=vec3(0.);float n=0.;for(int i=-6;i<=6;i++){float x=float(i),w=exp(-x*x/16.);c+=min(texture2D(t,v+d*x).rgb,vec3(9.))*w;n+=w;}gl_FragColor=vec4(c/n*k,1.);}",depthTest:false,depthWrite:false,toneMapped:false});
  const bs=new T.Scene(),bc=new T.OrthographicCamera(-1,1,1,-1,0,1),qd=new T.Mesh(new T.PlaneGeometry(2,2),bm);qd.frustumCulled=false;bs.add(qd);
  return {C,cc,A,B,Cc,bm,bs,bc,w:0,h:0};}
// render the cabin at a quarter of the canvas size, blur it twice, and use the result as the background (again only when the shape of the window changes)
function cabinBake(w,h){if(!CB)CB=cabinBuild();const W=Math.max(64,Math.round(w/3)),H=Math.max(48,Math.round(h/3));if(Math.abs(W/H-CB.w/CB.h)<.02&&CB.w)return;CB.w=W;CB.h=H;
  CB.A.setSize(W,H);CB.B.setSize(W,H);CB.Cc.setSize(W,H);CB.cc.aspect=W/H;CB.cc.fov=W/H<1?62:46;CB.cc.updateProjectionMatrix();
  const pass=(f,t,x,y,k)=>{CB.bm.uniforms.t.value=f.texture;CB.bm.uniforms.d.value.set(x,y);CB.bm.uniforms.k.value=k;R.setRenderTarget(t);R.render(CB.bs,CB.bc);};
  const tm=R.toneMapping;R.setRenderTarget(CB.A);R.render(CB.C,CB.cc);pass(CB.A,CB.B,1.4/W,0,1);pass(CB.B,CB.Cc,0,1.4/H,.92);pass(CB.Cc,CB.B,1.4/W,0,1);pass(CB.B,CB.Cc,0,1.4/H,1);R.setRenderTarget(null);R.toneMapping=tm;
  scene.background=CB.Cc.texture;}
/* ---------- materials and shapes ---------- */
function tex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.5,...o});
// glass and film: nearly invisible face-on, denser at the edges, bright where it catches light
function glassy(color,lo,hi,o={}){const m=new T.MeshPhysicalMaterial({color,transparent:true,roughness:.06,clearcoat:1,clearcoatRoughness:.03,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.4,...o});
  m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace("#include <opaque_fragment>",`float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.4);
    diffuseColor.a=clamp(mix(${lo.toFixed(3)},${hi.toFixed(3)},fr)+dot(totalSpecular,vec3(.3))*.7,0.,1.);
    #include <opaque_fragment>`);};m.customProgramCacheKey=()=>"g"+lo+"_"+hi;return m;}
const clear=(color,opacity)=>new T.MeshPhysicalMaterial({color,transparent:true,opacity,roughness:.1,clearcoat:1,depthWrite:false,side:T.DoubleSide});
const thin=m=>{m.transmission=0;m.transparent=true;m.opacity=.62;m.depthWrite=false;m.needsUpdate=true;};
// fluid: refracts whatever is behind it
function wet(color,thick=.8){const m=new T.MeshPhysicalMaterial({color,transmission:.84,ior:1.33,thickness:thick,roughness:.03,depthWrite:false,envMapIntensity:1.1,specularIntensity:.8});if(lite)thin(m);return m;}
function mesh(g,m,p,ro=0){const o=new T.Mesh(g,m);o.renderOrder=ro;p.add(o);return o;}
// shapes along +x: cylinder from x0 (radius a) to x0+len (radius b); lathe of [x, r] points
function cylX(a,b,len,x0,seg=48,open=false){const g=new T.CylinderGeometry(a,b,len,seg,1,open);g.rotateZ(Math.PI/2);g.translate(x0+len/2,0,0);return g;}
function latheX(p,seg=48){const g=new T.LatheGeometry(p.map(([x,r])=>new T.Vector2(r,x)),seg);g.rotateZ(-Math.PI/2);return g;}
const lathe=(p,seg=48)=>new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),seg);
const mix=(x)=>{const v=x.nss+x.txa;return new T.Color(WATER).lerp(new T.Color(TXA),v>.01?x.txa/v:0);};
/* ---------- syringe ---------- */
function scaleTex(){const W=512,H=2048,y=m=>H*(1-m*ML/LB);
  return tex(W,H,(g)=>{g.fillStyle="#1d2a30";g.strokeStyle="#1d2a30";
    g.fillRect(W*.655,y(60),5,y(0)-y(60));
    for(let m=0;m<=60;m++){const big=m%10===0,mid=m%5===0,len=big?W*.25:mid?W*.19:W*.12;g.fillRect(W*.66-len,y(m)-(big?3:2),len,big?6:4);}
    g.font="700 64px system-ui,Segoe UI,sans-serif";g.textAlign="center";g.textBaseline="middle";
    for(let m=10;m<=60;m+=10){g.save();g.translate(W*.27,y(m));g.rotate(-Math.PI/2);g.fillText(String(m),0,0);if(m===50){g.lineWidth=5;g.beginPath();g.arc(0,0,44,0,7);g.stroke();}g.restore();}
    g.save();g.translate(W*.27,y(60)-92);g.rotate(-Math.PI/2);g.font="600 52px system-ui,sans-serif";g.fillText("ml",0,0);g.restore();});}
function syringe(){const s=new T.Group();rig.add(s);P3.s=s;
  const glass=glassy(0xc9d8dc,.04,.78);
  mesh(cylX(RO,RO,LB,0,72,true),glass,s,4);
  mesh(latheX([[0,RO],[-.3,RO*.94],[-.5,.55],[-.56,.27],[-.56,0]]),glass,s,4);
  mesh(cylX(.27,.21,1.05,-1.6),glassy(0xd6e3e6,.2,.85),s,4);
  const fl=mesh(cylX(1,1,.2,LB-.1,48),clear(0xffffff,.55),s,4);fl.scale.set(1,2.45,1.5);
  mesh(cylX(RO+.08,RO+.08,.25,LB-.3,48,true),clear(0xffffff,.5),s,4);
  P3.ticks=mesh((()=>{const g=new T.CylinderGeometry(RO+.008,RO+.008,LB,64,1,true,-.95,1.9);g.rotateZ(-Math.PI/2);g.translate(LB/2,0,0);return g;})(),
    new T.MeshBasicMaterial({map:scaleTex(),transparent:true,depthWrite:false,toneMapped:false}),s,6);
  // fluid in the barrel, from the nozzle to the stopper
  P3.flM=wet(WATER,1.2);P3.fl=mesh(cylX(RB-.03,RB-.03,1,0,48),P3.flM,s,2);P3.nz=mesh(cylX(.13,.1,1.6,-1.6,16),P3.flM,s,2);
  // plunger: black stopper with two ribs, cross-section rod, thumb press
  const pl=new T.Group();s.add(pl);P3.pl=pl;const rub=std(0x141618,{roughness:.6});
  mesh(latheX([[-.02,0],[-.02,RB*.55],[.05,RB-.01],[.22,RB-.01],[.3,RB-.13],[.46,RB-.13],[.54,RB-.01],[.74,RB-.01],[.8,RB-.3],[.9,.95],[.9,0]],56),rub,pl);
  const wh=std(0xf4f6f6,{roughness:.38,transparent:true,opacity:.94});
  mesh(cylX(.98,.98,.14,.9),wh,pl);
  const a=mesh(new T.BoxGeometry(13.4,2*(RB-.18),.16),wh,pl),b=mesh(new T.BoxGeometry(13.4,.16,2*(RB-.18)),wh,pl);a.position.x=b.position.x=.9+6.7;
  mesh(cylX(1.62,1.62,.2,14.2,56),wh,pl);
  // needle: pink 18 G hub on the nozzle, 38 mm shaft
  mesh(latheX([[-1.38,.33],[-1.48,.43],[-1.66,.43],[-1.76,.36],[-2.9,.29],[-3.16,.23],[-3.3,.1],[-3.3,0]],40),std(0xf08cc0,{roughness:.28,transparent:true,opacity:.86}),s,3);
  const steel=std(0xd5dde0,{metalness:.95,roughness:.22});mesh(cylX(.06,.06,-3.3-(TIP+.5),TIP+.5,16),steel,s);
  mesh(cylX(.01,.06,.5,TIP,16),steel,s);
  // target mark (guided hint) and the stopper position used by the reading tag
  P3.tg=mesh(new T.TorusGeometry(RO+.05,.05,8,64).rotateY(Math.PI/2),new T.MeshBasicMaterial({color:0xd62f2f,toneMapped:false}),s,7);P3.tg.visible=false;}
/* ---------- gloved hands (blue nitrile), built from tubes: fingers are curves of points, palm an ellipsoid, forearm a tapered cylinder ---------- */
let gloveM=null;const glove=()=>gloveM||(gloveM=new T.MeshPhysicalMaterial({color:0x4f86dc,roughness:.5,sheen:.6,sheenColor:0xcfe0ff,sheenRoughness:.5,clearcoat:.12,clearcoatRoughness:.5}));
const V3=(x,y,z)=>new T.Vector3(x,y,z);
function digit(p,pts,r){const c=new T.CatmullRomCurve3(pts.map(q=>V3(...q)));mesh(new T.TubeGeometry(c,28,r,12),glove(),p,5);
  const tip=mesh(new T.SphereGeometry(r,14,10),glove(),p,5);tip.position.copy(c.getPoint(1));const b=mesh(new T.SphereGeometry(r*1.05,14,10),glove(),p,5);b.position.copy(c.getPoint(0));}
function blob3(p,c,sc,rot){const o=mesh(new T.SphereGeometry(1,28,20),glove(),p,5);o.position.set(...c);o.scale.set(...sc);if(rot)o.rotation.set(...rot);return o;}
function arm3(p,a,b,r0,r1){const A=V3(...a),B=V3(...b),L=A.distanceTo(B),o=mesh(new T.CylinderGeometry(r1,r0,L,24,1,true),glove(),p,5);o.position.copy(A).add(B).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize());const cf=mesh(new T.TorusGeometry(r0+.12,.16,8,28),glove(),p,5);cf.position.copy(A).lerp(B,.18);cf.quaternion.setFromUnitVectors(V3(0,0,1),B.clone().sub(A).normalize());return o;}
// around the barrel axis: angle in degrees (0 = towards the viewer, 90 = top), radius, at x
const wr=(x,a,r)=>[x,r*Math.sin(a*Math.PI/180),r*Math.cos(a*Math.PI/180)];
function hands(){const L=new T.Group(),Rh=new T.Group();L.userData.grab="syringe";L.userData.hand=Rh.userData.hand=true;P3.s.add(L);P3.pl.add(Rh);P3.hL=L;P3.hR=Rh;
  // left hand holds the barrel just in front of the flange: palm behind and below, index over the top, thumb along the near side; the scale to 50 mL stays clear
  blob3(L,[10.3,-2.7,-2.6],[3.4,2.9,1.35],[3*Math.PI/4,0,0]);
  digit(L,[wr(11.1,222,3.3),wr(11.1,180,2.3),wr(11.05,130,2.25),wr(11.0,88,2.25),wr(10.95,52,2.2)],.74);
  digit(L,[wr(9.75,228,3.2),wr(9.75,190,2.3),wr(9.75,150,2.25),wr(9.7,118,2.22)],.76);
  digit(L,[wr(8.45,236,3.1),wr(8.4,210,2.35),wr(8.35,178,2.25)],.72);
  digit(L,[wr(7.3,244,2.9),wr(7.25,222,2.3),wr(7.25,200,2.2)],.64);
  digit(L,[[12.9,-3.2,-.6],[12.6,-2.4,1.2],[11.6,-1.6,1.95],[10.5,-1.15,2.05]],.8);
  arm3(L,[12.3,-4.3,-3.6],[34,-18,-12],1.9,2.6);
  // right hand on the thumb press: thumb on its back face, index and middle fingers hooked over the rim; moves with the plunger
  blob3(Rh,[17.3,-2.1,-.6],[1.5,2.9,2.6],[0,0,.25]);
  digit(Rh,[[16.9,-.2,1.6],[15.6,1.1,1.5],[14.3,1.3,.95],[13.75,.6,.5]],.72);
  digit(Rh,[[16.9,-1.7,1.9],[15.5,-1.4,1.9],[14.25,-1.05,1.35],[13.75,-.55,.7]],.74);
  digit(Rh,[[17.0,-3.1,1.5],[16.0,-3.3,1.9],[15.3,-2.9,1.6]],.7);
  digit(Rh,[[17.1,-4.2,.9],[16.3,-4.4,1.2],[15.7,-4.0,1.1]],.62);
  digit(Rh,[[17.4,-.4,-2.2],[16.4,.6,-1.6],[15.25,.25,-.6],[15.05,0,.1]],.8);
  arm3(Rh,[18.5,-3.4,-1.7],[40,-12,-9],1.9,2.6);}
// the colleague holds the ampoule by its base for the double-check (it turns between their fingers)
function handDq(){const g=new T.Group();scene.add(g);
  digit(g,[[-2.9,-2.6,1.4],[-1.7,-.9,1.3],[-1.0,.1,.95],[-.8,.4,.55]],.62);
  digit(g,[[2.6,-2.7,.9],[1.7,-.9,.75],[1.05,.1,.5],[.86,.38,.2]],.6);
  digit(g,[[2.2,-2.9,-.8],[1.4,-1.0,-.95],[.95,0,-.7],[.82,.3,-.35]],.6);
  blob3(g,[.4,-3.5,-.1],[2.8,1.4,2.3]);arm3(g,[.6,-4.4,-.6],[1.4,-19,-14],1.75,2.4);return g;}
// snapping: one hand round the body, the other hand's thumb on the top
// tapered glove segments: each bone is a cone between two joints, rounded by a sphere at every joint, so fingers narrow towards the tip like a real gloved hand
function bone(p,a,b,r0,r1){const A=V3(...a),B=V3(...b),L=A.distanceTo(B),o=mesh(new T.CylinderGeometry(r1,r0,L,18,1,true),glove(),p,5);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize());}
function finger(p,J,R){J.forEach((q,k)=>{const r=R[Math.min(k,R.length-1)];mesh(new T.SphereGeometry(r,18,12),glove(),p,5).position.set(...q);if(k)bone(p,J[k-1],q,R[Math.min(k-1,R.length-1)],r);});}
function ell(p,c,sc,rot){const o=mesh(new T.SphereGeometry(1,32,22),glove(),p,5);o.position.set(...c);o.scale.set(...sc);if(rot)o.rotation.set(...rot);return o;}
function forearm(p,a,b,r0,r1){bone(p,a,b,r0,r1);const A=V3(...a),B=V3(...b),cf=mesh(new T.TorusGeometry(r0*1.08,.13,8,32),glove(),p,5);cf.position.copy(A).lerp(B,.16);cf.quaternion.setFromUnitVectors(V3(0,0,1),B.clone().sub(A).normalize());}
// opening the ampoule: one hand holds the body (thumb in front low on the body, fingers wrapped behind), the other pinches the head between thumb and index and follows it as it bends
// hands of the snap window from the user's picture (SNAP_HANDS): each hand is a flat layer behind the ampoule, with its thumb again in front of it, so the glass sits in the grip.
// Three layers in one plane: solid (the fluid only refracts solid things), the same with soft edges, and the thumb drawn last over the glass. HPX = picture pixels per cm, HNK = the neck of the ampoule in the picture
const HPX=44,HNK=[651,481],HTH={up:[[645,474],[646,436],[655,408],[672,380],[705,350],[750,322],[800,298],[850,268],[864,248],[1394,100],[1394,480]],lo:[[652,516],[641,490],[600,487],[480,508],[370,600],[142,880],[142,1022],[340,1022],[400,800],[496,652],[520,632],[550,609],[600,598],[630,577],[650,547]]};
function handSnap(){if(typeof SNAP_HANDS==="undefined")return handSnapOld();const g=new T.Group();scene.add(g);const hh=new T.Group();g.add(hh);hh.position.y=AMP_NECK;g.userData.hh=hh;
  for(const k of ["lo","up"]){const [bx,by,bw,bh]=SNAP_HANDS[k].box,im=new Image(),tx=new T.Texture(im);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;im.onload=()=>{tx.needsUpdate=true;};im.src=SNAP_HANDS[k].src;
    const M=o=>new T.MeshBasicMaterial({map:tx,toneMapped:false,depthWrite:false,...o}),pv=new T.Group();(k==="up"?hh:g).add(pv);if(k==="lo")pv.position.y=AMP_NECK;pv.rotation.y=YAW;
    const bk=[[bx,by],[bx+bw,by],[bx+bw,by+bh],[bx,by+bh]];[[bk,M({alphaTest:.95}),-6],[bk,M({transparent:true}),0],[HTH[k],M({transparent:true,depthTest:false}),20]].forEach(([p,m,ro])=>{const q=new T.ShapeGeometry(new T.Shape(p.map(([x,y])=>new T.Vector2((x-HNK[0])/HPX,(HNK[1]-y)/HPX)))),a=q.attributes.position,uv=q.attributes.uv;
      for(let j=0;j<a.count;j++)uv.setXY(j,(a.getX(j)*HPX+HNK[0]-bx)/bw,1-(HNK[1]-a.getY(j)*HPX-by)/bh);mesh(q,m,pv,ro);});}
  return g;}
function handSnapOld(){const g=new T.Group();scene.add(g);
  // lower hand (holds the body)
  finger(g,[[-3.0,-1.35,.85],[-2.3,-.5,1.4],[-1.45,.2,1.62],[-.6,.6,1.35]],[.9,.84,.78,.72]);            // thumb
  finger(g,[[-2.55,2.05,-.55],[-1.15,2.2,-1.25],[.2,2.25,-1.5],[1.15,2.2,-.95]],[.84,.79,.74,.7]);        // index, wrapped behind
  finger(g,[[-2.7,1.05,-.75],[-1.2,1.15,-1.45],[.25,1.18,-1.55],[1.2,1.15,-.95]],[.86,.8,.75,.71]);       // middle
  finger(g,[[-2.65,.1,-.85],[-1.45,-.05,-1.45],[-.55,-.35,-1.15],[-.45,-.6,-.45]],[.8,.75,.7,.66]);       // ring, curled under
  finger(g,[[-2.45,-.75,-.8],[-1.65,-.95,-1.15],[-1.05,-1.15,-.8],[-1.0,-1.25,-.3]],[.7,.65,.6,.56]);     // little
  ell(g,[-3.7,.2,-.35],[1.3,2.05,1.45],[0,0,-.12]);ell(g,[-3.25,-1.0,.7],[1.05,1.15,.8],[0,0,.5]);    // palm, thumb base
  forearm(g,[-4.6,-1.7,.35],[-12,-13,7],2.05,2.7);
  // upper hand: a pivot at the neck, so the hand bends with the head
  const hh=new T.Group();g.add(hh);hh.position.y=AMP_NECK;g.userData.hh=hh;const Y=y=>y-AMP_NECK;
  finger(hh,[[3.15,Y(6.55),1.05],[2.2,Y(6.75),1.65],[1.1,Y(6.5),1.62],[.2,Y(6.25),1.2]],[.9,.84,.78,.72]); // thumb, pad on the front of the head
  finger(hh,[[3.3,Y(8.25),-.45],[2.35,Y(7.55),-1.25],[1.2,Y(6.75),-1.45],[.25,Y(6.4),-1.15]],[.84,.79,.74,.7]); // index, behind the head
  finger(hh,[[3.6,Y(7.6),-1.05],[2.85,Y(6.7),-2.1],[2.3,Y(5.95),-1.85],[2.5,Y(5.55),-1.15]],[.84,.78,.72,.68]); // middle, curled
  finger(hh,[[3.8,Y(6.9),-1.25],[3.2,Y(6.15),-2.15],[2.85,Y(5.55),-1.85],[3.05,Y(5.25),-1.3]],[.76,.7,.66,.62]);
  finger(hh,[[3.9,Y(6.25),-1.2],[3.5,Y(5.7),-1.85],[3.25,Y(5.3),-1.6],[3.4,Y(5.1),-1.15]],[.66,.62,.58,.54]);
  ell(hh,[4.35,Y(7.3),-.45],[1.5,2.2,1.55],[0,0,.2]);ell(hh,[3.75,Y(6.55),.6],[1.05,1.2,.85],[0,0,-.4]);
  forearm(hh,[5.2,Y(7.4),.25],[17,Y(10),9],2.05,2.7);return g;}
/* ---------- the tray in 3D (bench): same layout as the photo tray, in tray units (900 × 600, the arm below once labelled), K cm per unit ---------- */
const K=.06,B3={drag:null,drop:null};
// Phones held upright (vertOn): the tray is tall and its items are laid out again, each still facing the learner (user, 2027-01-01; before, the whole tray was turned on its side).
// tray.js and the code below keep using the coordinates of the wide tray: TV moves a point with the item it belongs to (VL: first area that fits, [x0,y0,x1,y1,dx,dy]), toTray reads a finger position back for the drop areas of wbZoneAt (VZ: bag, ampoules, basin, sharps bin, tap)
const VL=[[-1e9,600,1e9,1e9,-180,80],[205,424,345,476,20,-30],[-1e9,-1e9,250,222,130,-135],[-1e9,222,250,430,130,-150],[-1e9,430,250,600,110,0],[250,-1e9,560,375,60,-110],[560,-1e9,730,375,10,8],[730,-1e9,1e9,375,-155,-100],[560,410,1e9,600,-130,28],[250,500,560,600,2,105],[-1e9,-1e9,1e9,1e9,-100,-50]],
 VZ=[[318,20,532,360,60,-110],[100,390,235,560,110,0],[580,420,820,570,-130,28],[740,40,890,230,-155,-100],[448,625,598,800,-180,80]],
 TR={w:[918,606,0],v:[618,806,-20]};   // tray outline: width, depth, centre (in front of or behind the middle)
const TV=(x,y,h=0)=>{if(vertOn){const c=VL.find(r=>x>=r[0]&&y>=r[1]&&x<r[2]&&y<r[3]);x+=c[4];y+=c[5];}return new T.Vector3((x-450)*K,h,(y-300)*K);};
const pkT=(o,k,v)=>{o.userData.pk={k,v};return o;};
function rrect(w,d,r){const s=new T.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
const hitM=()=>new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});
const HALO={chart:[140,330,6.5],bag:[400,300,2.4],basin:[700,492,7],a0:[130,520,2.4],a1:[200,520,2.4],check:[130,520,2.4],label:[140,115,8],sharps:[820,135,5.5],mix:[420,165,9],give:[420,165,9],set:[645,222,5],line:[300,430,3],tap:[523,700,3]};
/* ---------- the patient's arm on the bench: a child's right arm, palm up, sleeve on the left, hand on the right. One smooth shape (signed distance function, meshed once
   with surface nets), so elbow, wrist, palm and fingers run into each other like skin. Units cm, origin = AO on the worktop, x towards the hand, z towards the viewer. ---------- */
const TAP=[523,700,6.5],AO=[470,712];
const smn=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4;};
const cone=(x,y,z,a,b,r0,r1)=>{const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=Math.min(1,Math.max(0,((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w)));const p=x-a[0]-u*t,q=y-a[1]-v*t,s=z-a[2]-w*t;return Math.sqrt(p*p+q*q+s*s)-r0-(r1-r0)*t;};
// fingers (index to little), then the thumb: joints from the knuckle to the tip and the radius at each joint; relaxed, slightly curled
const FNG=[[[17.2,1.75,1.75],[19.5,2.0,2.1],[20.9,2.75,2.25],[21.7,3.6,2.3]],[[17.4,1.75,.6],[20.0,2.1,.7],[21.5,3.0,.75],[22.3,3.95,.75]],[[17.3,1.75,-.55],[19.7,2.25,-.65],[21.0,3.25,-.7],[21.6,4.2,-.7]],[[16.9,1.75,-1.6],[18.7,2.3,-1.9],[19.7,3.15,-2.0],[20.15,3.95,-2.0]],[[13.6,2.0,2.0],[15.3,2.5,3.45],[16.9,2.95,3.95],[18.1,3.3,4.0]]],
 FNR=[[.74,.66,.58,.48],[.76,.68,.6,.5],[.72,.64,.57,.47],[.64,.56,.5,.42],[.95,.76,.68,.54]];
const AX=[[-24,2.5,.5],[-6,2.5,.15],[-5,2.45,.1],[1.5,2.5,0],[1.5,2.45,0],[12.4,2.45,0],[13.3,2.0,1.35],[15.2,2.3,2.05],[13.4,1.95,-1.35],[16.0,1.95,-1.6],[17.2,1.95,1.5],[16.9,1.95,-1.5]];
function armD(x,y,z){const q=Math.min(1,Math.max(0,(x-1)/11)),yy=2.45+(y-2.45+.4*q)/(1-.2*q);
  let d=cone(x,yy,z,AX[0],AX[1],3.2,2.75);d=smn(d,cone(x,yy,z,AX[2],AX[3],2.7,2.85),1.4);d=smn(d,cone(x,yy,z,AX[4],AX[5],2.8,1.95),1.2);
  if(x>9){const bx=Math.abs(x-15.1)-1.9,by=Math.abs(y-1.7)-.25,bz=Math.abs(z)-1.65-.05*(x-13);let h=Math.sqrt(Math.max(bx,0)**2+Math.max(by,0)**2+Math.max(bz,0)**2)+Math.min(Math.max(bx,by,bz),0)-.78;
    h=smn(h,cone(x,y,z,AX[6],AX[7],1.0,.85),.7);h=smn(h,cone(x,y,z,AX[8],AX[9],.92,.75),.7);h=smn(h,cone(x,y,z,AX[10],AX[11],.68,.62),.5);
    d=smn(d,h,1.6);let f=9;for(let i=x>11?0:5;i<5;i++){const J=FNG[i];let g=9;for(let k=1;k<4;k++)g=smn(g,cone(x,y,z,J[k-1],J[k],FNR[i][k-1],FNR[i][k]),.12);if(i===4)d=smn(d,g,.7);else f=Math.min(f,g);}d=smn(d,f,.45);}
  return d;}
// skin folds as [points, half-width, depth]: elbow, wrist, the three palm lines, finger joints (added below)
const FOLD=[[[[-5.2,-2.6],[-4.7,-.8],[-4.8,1],[-5.4,2.6]],.24,.09],[[[-6.1,-2],[-5.7,0],[-6.2,2]],.2,.05],[[[12.0,-1.7],[12.25,0],[12.0,1.7]],.17,.07],[[[12.6,-1.4],[12.8,0],[12.6,1.4]],.14,.04],
 [[[13.4,.5],[14.4,.75],[15.6,1.35],[16.4,2.3]],.17,.09],[[[14.6,-1.7],[15.4,-.4],[16.0,.9],[16.5,2.1]],.15,.07],[[[16.0,-2.1],[16.5,-1.0],[16.9,.2],[17.4,.95]],.15,.07]];
FNG.forEach((J,i)=>{for(const k of [0,1,2]){if(i===4&&!k)continue;const p=J[k],r=FNR[i][k]*.8,dx=k?0:.55;FOLD.push([[[p[0]+dx-(k?.12:0),p[2]-r],[p[0]+dx-(k?.12:0),p[2]+r]],.13,.05]);}});
const FX=FOLD.map(([pt,w])=>[Math.min(...pt.map(p=>p[0]))-3*w,Math.max(...pt.map(p=>p[0]))+3*w]),F0=[0,0];
const fold=(x,y,z)=>{if(y<1.9)return F0;let g=0,m=0;for(let q=0;q<FOLD.length;q++){if(x<FX[q][0]||x>FX[q][1])continue;const [pt,w,dp]=FOLD[q];for(let i=1;i<pt.length;i++){const a=pt[i-1],b=pt[i],u=b[0]-a[0],v=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v))),e=Math.sqrt((x-a[0]-u*t)**2+(z-a[1]-v*t)**2)/w;if(e<3){const s=Math.exp(-e*e);g=Math.max(g,s*dp);m=Math.max(m,s*Math.min(1,dp*10));}}}return [g,m];};
const armS=(x,y,z)=>armD(x,y,z)+fold(x,y,z)[0];
// size by age: AS = [length, thickness], full size from 10 years; a toddler's arm is shorter but relatively thicker. It is scaled about the cannula (x = -.6)
let AS=[1,1];const armSize=a=>{const k=Math.min(1,Math.max(0,(a-1)/9));return [.66+.34*k,.76+.24*k];};
const armTop=(x,z)=>AS[1]*armTop1(-.6+(x+.6)/AS[0],z/AS[1]);
const armTop1=(x,z)=>{let y=9;for(let i=0;i<60;i++){const d=armD(x,y,z);if(d<.004)break;y-=d*.8;if(y<0)return 0;}return y;};
function armSkin(){const h=.2,x0=-24,y0=-.6,z0=-3.8,nx=236,ny=35,nz=45,D=new Float32Array(nx*ny*nz).fill(9),id=(i,j,k)=>i+nx*(j+ny*k),B=5;
  // blocks far from the surface are skipped
  for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=armD(x0+(i+2)*h,y0+(j+2)*h,z0+(k+2)*h);if(Math.abs(c)>1.3){if(c<0)for(let c2=k;c2<Math.min(k+B,nz);c2++)for(let b=j;b<Math.min(j+B,ny);b++)for(let a=i;a<Math.min(i+B,nx);a++)D[id(a,b,c2)]=-9;continue;}
    for(let c2=k;c2<Math.min(k+B,nz);c2++)for(let b=j;b<Math.min(j+B,ny);b++)for(let a=i;a<Math.min(i+B,nx);a++)D[id(a,b,c2)]=armS(x0+a*h,y0+b*h,z0+c2*h);}
  const V=new Int32Array(nx*ny*nz).fill(-1),P=[],N=[],C=[],F=[],c1=new T.Color(),mixC=(a,b,t)=>a.lerp(b,Math.min(1,Math.max(0,t))),cb=new T.Color(0xb57a59),cp=new T.Color(0xc4836a),ct=new T.Color(0xc9715f),cf=new T.Color(0x8a4c37),cv=new T.Color(0x8d7a78);
  const q=new Float32Array(8),OF=[0,1,2,3,4,5,6,7].map(e=>id(e&1,e>>1&1,e>>2));
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=id(i,j,k);let neg=0;for(let e=0;e<8;e++)if((q[e]=D[o+OF[e]])<0)neg++;if(!neg||neg===8)continue;let n=0,sx=0,sy=0,sz=0;
    for(let e=0;e<8;e++)for(const b of [1,2,4])if(!(e&b)&&(q[e]<0)!==(q[e|b]<0)){const t=q[e]/(q[e]-q[e|b]);sx+=(e&1)+(b===1?t:0);sy+=(e>>1&1)+(b===2?t:0);sz+=(e>>2)+(b===4?t:0);n++;}
    if(!n)continue;const x=x0+(i+sx/n)*h,y=y0+(j+sy/n)*h,z=z0+(k+sz/n)*h,E=.06;V[id(i,j,k)]=P.length/3;P.push(x,y,z);
    const a=armS(x+E,y-E,z-E),b=armS(x-E,y-E,z+E),c=armS(x-E,y+E,z-E),d=armS(x+E,y+E,z+E),g=new T.Vector3(a-b-c+d,c+d-a-b,b+d-a-c).normalize();N.push(g.x,g.y,g.z);
    // colour: palm pinker than the forearm, fingertips redder, folds darker, faint veins on the forearm
    c1.copy(cb);mixC(c1,cp,(x-11)/3);let tip=9;FNG.forEach(J=>{tip=Math.min(tip,Math.hypot(x-J[3][0],y-J[3][1],z-J[3][2]));});mixC(c1,ct,.75*(1-tip/1.7));if(x>13&&x<17)mixC(c1,ct,.35*Math.min(1,Math.abs(z)/2));
    if(x>-9&&x<12&&g.y>.3){const v1=Math.abs(z-.9-.5*Math.sin(x*.45)),v2=Math.abs(z+1.1+.4*Math.sin(x*.5+1));mixC(c1,cv,.2*Math.max(Math.exp(-v1*v1*14),Math.exp(-v2*v2*14)));}
    mixC(c1,cf,.55*fold(x,y,z)[1]);c1.multiplyScalar(.97+.06*(Math.sin(x*2.1+z*1.7)*Math.sin(z*2.9-x*.8)*.5+.5));if(y<1)c1.multiplyScalar(.7+.3*Math.max(0,y));C.push(c1.r,c1.g,c1.b);}
  const qd=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;if(s)F.push(a,b,c,a,c,d);else F.push(a,c,b,a,d,c);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=D[id(i,j,k)]<0;
    if(s!==D[id(i+1,j,k)]<0)qd(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],s);
    if(s!==D[id(i,j+1,k)]<0)qd(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],s);
    if(s!==D[id(i,j,k+1)]<0)qd(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],s);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));g.setAttribute("color",new T.Float32BufferAttribute(C,3));g.setIndex(F);return g;}
// a film or tape that follows the skin
function skinPatch(x0,x1,z0,z1,off){const n=28,m=28,P=[],U=[],F=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*j/m;P.push(x,armTop(x,z)+off,z);U.push(i/n,1-j/m);if(i<n&&j<m){const a=j*(n+1)+i;F.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setIndex(F);g.computeVertexNormals();return g;}
function armBuild(g){const root=new T.Group();root.position.copy(TV(AO[0],AO[1],-.3));g.add(root);B3.arm=root;const arm=new T.Group();root.add(arm);B3.flesh=arm;
  const sh=mesh(new T.PlaneGeometry(90,11),new T.MeshBasicMaterial({map:tex(256,64,(q,w,h)=>{const r=q.createLinearGradient(0,0,0,h);r.addColorStop(0,"rgba(30,40,55,0)");r.addColorStop(.5,"rgba(30,40,55,.36)");r.addColorStop(1,"rgba(30,40,55,0)");q.fillStyle=r;q.fillRect(0,0,w,h);q.globalCompositeOperation="destination-in";const s=q.createLinearGradient(0,0,w,0);s.addColorStop(.88,"#000");s.addColorStop(.99,"rgba(0,0,0,0)");q.fillStyle=s;q.fillRect(0,0,w,h);}),transparent:true,depthWrite:false}),arm,1);sh.rotation.x=-Math.PI/2;sh.position.set(-20,-.1,.5);
  mesh(armSkin(),new T.MeshPhysicalMaterial({vertexColors:true,roughness:.56,sheen:.35,sheenColor:0xffb9a0,sheenRoughness:.5,envMapIntensity:.75}),arm);
  // T-shirt sleeve: runs out of the picture on the left
  {const n=60,m=40,P=[],F=[];for(let i=0;i<=n;i++){const x=-60+(i/n)*47.6,o=i===n?-.35:0;for(let j=0;j<=m;j++){const a=j/m*2*Math.PI,e=Math.exp((x+12.4)*.9),r=3.55+.2*Math.sin(a*2+x*.33+1)*Math.sin(x*.5+a*.8)+.09*Math.sin(x*.95-a*3)*(1-e)+(x>-14&&i<n?.1:0)+o;P.push(x+(i===n?-.15:.12*Math.sin(a*2)),Math.max(-.1,2.5+r*Math.sin(a)),.4+r*1.03*Math.cos(a));if(i<n&&j<m){const b=i*(m+1)+j;F.push(b,b+1,b+m+1,b+1,b+m+2,b+m+1);}}}
   const q=new T.BufferGeometry();q.setAttribute("position",new T.Float32BufferAttribute(P,3));q.setIndex(F);q.computeVertexNormals();mesh(q,std(0x55708c,{roughness:.92,side:T.DoubleSide}),arm);}
  armFit(10);}
// arm size for this patient, with the dressing, cannula and tap (always their real size) placed on it
function armFit(age){B3.age=age;AS=armSize(age);const [L,G]=AS,D=Math.max(.8,L);B3.flesh.scale.set(L,G,G);B3.flesh.position.x=-.6*(1-L);
  if(B3.kit){B3.arm.remove(B3.kit);B3.kit.traverse(o=>{if(o.geometry)o.geometry.dispose();});}const arm=new T.Group();B3.arm.add(arm);B3.kit=arm;TAP[2]=armTop(-.6,0)+1.25;
  // dressing, as in the arm photo: clear film with a white tape strip across the cannula
  mesh(skinPatch(-.6-3.3*D,-.6+2.1*D,-2.2*G,2.2*G,.05),new T.MeshPhysicalMaterial({map:tex(320,260,(q,w,h)=>{q.beginPath();q.roundRect(4,4,w-8,h-8,52);q.fillStyle="rgba(255,250,246,.26)";q.fill();q.lineWidth=6;q.strokeStyle="rgba(255,255,255,.6)";q.stroke();q.save();q.clip();q.strokeStyle="rgba(255,255,255,.2)";q.lineWidth=2;for(let i=-h;i<w;i+=13){q.beginPath();q.moveTo(i,0);q.lineTo(i+h*.7,h);q.stroke();}q.restore();}),transparent:true,depthWrite:false,roughness:.25,clearcoat:.6}),arm,3);
  const ty=armTop(-.6,0),HY=ty+.42,blue=std(0x1d74c4,{roughness:.35}),clr=glassy(0xe4eef2,.3,.9),wh=std(0xf1f3f3,{roughness:.4}),ax=(a,b,r0,r1,m,y=HY,o)=>{const c=mesh(cylX(r0,r1,b-a,a,20),m,arm,o||0);c.position.y=y;return c;};
  {const cth=mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(-.6-2.4*D,armTop(-.6-2.4*D,0)-.06,0),new T.Vector3(-1.5,HY,0)),4,.11,10),std(0x3f8fd0,{roughness:.3}),arm);cth.renderOrder=2;}
  ax(-1.7,.3,.3,.44,blue);{const wg=mesh(skinPatch(-1.15,-.05,-1.1,1.1,.12),blue,arm);wg.renderOrder=2;const pt=mesh(new T.CylinderGeometry(.34,.36,.55,20),blue,arm);pt.position.set(-.55,HY+.5,0);}
  {const tape=tex(128,256,(q,w,h)=>{q.fillStyle="#fbfaf7";q.fillRect(0,0,w,h);q.fillStyle="rgba(120,125,130,.16)";for(let y=6;y<h;y+=9)for(let x=6+(y/9%2)*4;x<w;x+=9)q.fillRect(x,y,2,2);});
   const tm=new T.MeshStandardMaterial({map:tape,roughness:.85,side:T.DoubleSide});mesh(skinPatch(-1.35,.15,-2.6*G,-.75,.15),tm,arm,4);mesh(skinPatch(-1.35,.15,.75,2.6*G,.15),tm,arm,4);}
  // short clear connector, then the three-way tap (its blue handle and side port as in the photo); ends are capped until something is connected
  const tx=(TAP[0]-AO[0])*K,tz=(TAP[1]-AO[1])*K,TY=TAP[2]+.3;
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.2,HY,0],[1,HY+.02,-.05],[1.8,(HY+TY)/2,tz*.6],[tx-.4,TY,tz]].map(q=>V3(...q))),20,.33,16),clr,arm,5);mesh(new T.TorusGeometry(.38,.1,10,24),wh,arm,5).position.set(.45,HY,0);arm.children[arm.children.length-1].rotation.y=Math.PI/2;
  const tp=new T.Group();arm.add(tp);tp.position.set(tx,TY,tz);pkT(tp,"tap");
  mesh(new T.CylinderGeometry(.56,.56,.85,28),clr,tp,5);mesh(cylX(.34,.34,1.5,.4,20),clr,tp,5);{const s=mesh(cylX(.34,.34,1.5,.4,20),clr,tp,5);s.rotation.y=Math.PI/2;}
  const hb=std(0x1f4fd0,{roughness:.32});mesh(new T.CylinderGeometry(.42,.46,.4,24),hb,tp,6).position.y=.55;for(let i=0;i<4;i++){const w=new T.Group();w.rotation.y=i*Math.PI/2;tp.add(w);mesh(cylX(.17,.22,.85,.3,14),hb,w,6).position.y=.6;mesh(new T.SphereGeometry(.22,14,10),hb,w,6).position.set(1.15,.6,0);}
  const cap=r=>{const w=new T.Group();w.rotation.y=r;tp.add(w);mesh(cylX(.44,.44,.95,1.25,24),wh,w,6);for(let i=0;i<10;i++){const a=i/10*2*Math.PI,b=mesh(new T.BoxGeometry(.75,.07,.07),wh,w,6);b.position.set(1.72,.45*Math.sin(a),.45*Math.cos(a));}return w;};
  B3.capX=cap(0);B3.capZ=cap(Math.PI/2);mesh(new T.SphereGeometry(2.2,10,8),hitM(),tp);}
// soft shadows on the tray and the table: the objects are drawn as a flat silhouette, pushed along the light onto the tray (SHD), blurred twice (narrow for the dark line where things touch, wide for the soft edge)
// and shown on two thin layers under everything. three.js shadow maps are not used: they made every material slower to prepare (+1.4 s before Start). Nothing else is darkened, so the scale, labels and chart keep their contrast.
const SHD=.4,SHW=96;
function shadeBuild(g){const n=768,rt=()=>new T.WebGLRenderTarget(n,n,{depthBuffer:false}),vs="varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const c=new T.Camera();c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;c.layers.set(1);const k=2/SHW;c.projectionMatrix.set(k,k*SHD,0,k*SHD*.4, 0,k*SHD,-k,k*SHD*.4, 0,-.02,0,0, 0,0,0,1);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const bm=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:vs,fragmentShader:"varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){float c=0.,n=0.;for(int i=-6;i<=6;i++){float x=float(i),w=exp(-x*x/14.);c+=texture2D(t,v+d*x).r*w;n+=w;}gl_FragColor=vec4(c/n,0.,0.,1.);}",depthTest:false,depthWrite:false,toneMapped:false});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),bm),qs=new T.Scene();q.frustumCulled=false;qs.add(q);
  const o=B3.shd={c,bm,qs,qc:new T.Camera(),A:rt(),N:rt(),X:rt(),om:new T.MeshBasicMaterial({color:0xff0000,side:T.DoubleSide,toneMapped:false,depthTest:false,depthWrite:false}),px:1/n};
  const m=new T.ShaderMaterial({uniforms:{n:{value:o.N.texture},w:{value:o.X.texture}},transparent:true,depthWrite:false,vertexShader:"varying vec2 v;void main(){v=position.xy/"+SHW.toFixed(1)+"+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 v;uniform sampler2D n,w;void main(){gl_FragColor=vec4(.03,.09,.2,.3*texture2D(n,v).r+.24*texture2D(w,v).r);}"});
  [[B3.geo.w[2],-.354],[new T.PlaneGeometry(SHW,SHW),-.44]].forEach(([z,y],i)=>{const p=mesh(z,m,g,-1);if(!i)B3.shp=p;p.rotation.x=-Math.PI/2;p.position.y=y;p.raycast=()=>{};p.userData.flat=1;});
  g.traverse(x=>{const m=x.material;if(x.isMesh&&!x.userData.flat&&m&&!Array.isArray(m)&&m.isMeshStandardMaterial)x.layers.enable(1);});B3.chart.layers.enable(1);
  // clear things let the light through: only the edge of the bag shades the tray (a hollow, unseen frame) and the glass pieces do not, so the saline never looks dark or cloudy
  B3.bag.userData.sq.traverse(x=>x.layers.disable(1));for(const k in B3.gl)B3.gl[k].traverse(x=>x.layers.disable(1));
  const s=rrect(BW,BH,.6);s.holes.push(rrect(BW-1,BH-1,.4));const e=mesh(new T.ShapeGeometry(s),o.om,B3.bag);e.layers.set(1);}
// drawn again only when something on the tray has moved
function shadeStep(){const o=B3.shd;let k=B3.pl.position.x;B3.g.children.forEach((x,i)=>{const p=x.position,q=x.rotation;if(x.visible)k+=(i+1)*(1+p.x*1.31+p.y*2.17+p.z*3.73+q.x*5.1+q.y*7.3+q.z*9.7);});if(Math.abs(k-(B3.shK??1e9))<.002)return;B3.shK=k;
  B3.g.updateMatrixWorld(true);o.c.matrixWorld.copy(B3.g.matrixWorld);o.c.matrixWorldInverse.copy(B3.g.matrixWorld).invert();const bg=scene.background,cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha();scene.background=null;scene.overrideMaterial=o.om;R.setClearColor(0,1);R.setRenderTarget(o.A);R.clear();R.render(scene,o.c);scene.overrideMaterial=null;scene.background=bg;
  const pass=(a,b,x,y)=>{o.bm.uniforms.t.value=a.texture;o.bm.uniforms.d.value.set(x*o.px,y*o.px);R.setRenderTarget(b);R.render(o.qs,o.qc);};
  pass(o.A,o.X,.7,0);pass(o.X,o.N,0,.7);pass(o.N,o.A,2.2,0);pass(o.A,o.X,0,2.2);R.setRenderTarget(null);R.setClearColor(cc,ca);}
// fine grain and a few hairline scratches for moulded plastic (roughness and relief from one tileable picture)
let grC=null;function grain(rx,ry){if(!grC){grC=document.createElement("canvas");grC.width=grC.height=256;const q=grC.getContext("2d"),d=q.createImageData(256,256);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<65536;i++){const v=196+rnd()*44;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255;}q.putImageData(d,0,0);q.lineWidth=.7;
    for(let i=0;i<16;i++){const x=20+rnd()*200,y=20+rnd()*200,a=rnd()*6.3,l=8+rnd()*26;q.strokeStyle=`rgba(255,255,255,${.25+rnd()*.35})`;q.beginPath();q.moveTo(x,y);q.lineTo(x+Math.cos(a)*l*.7,y+Math.sin(a)*l*.7);q.stroke();}}
  const x=new T.CanvasTexture(grC);x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(rx,ry);x.anisotropy=8;return x;}
const grained=(m,rx,ry,b=.35)=>{m.roughnessMap=m.bumpMap=grain(rx,ry);m.bumpScale=b;return m;};
function benchBuild(){const g=new T.Group();scene.add(g);B3.g=g;
  const wt=mesh(new T.PlaneGeometry(150,120),grained(std(0xb4bec4,{roughness:.85}),14,11),g);wt.userData.flat=1;wt.rotation.x=-Math.PI/2;wt.position.set(0,-.46,10);
  // blue moulded tray with a low rim
  const blue=grained(std(0x2c6bcf,{roughness:.48}),.11,.11),geo=k=>{const W=TR[k][0]*K,D=TR[k][1]*K,o=rrect(W,D,2.4),at=x=>x.translate(0,-TR[k][2]*K,0);o.holes.push(rrect(W-1.4,D-1.4,1.8));
   return [at(new T.ExtrudeGeometry(o,{depth:2.4,bevelEnabled:true,bevelThickness:.25,bevelSize:.25,bevelSegments:2,curveSegments:10})),at(new T.ShapeGeometry(rrect(W-1,D-1,2))),at(new T.ShapeGeometry(rrect(W-1,D-1,2)))];};
  B3.geo={w:geo("w"),v:geo("v")};
  const rim=mesh(B3.geo.w[0],blue,g);B3.rim=rim;rim.rotation.x=-Math.PI/2;rim.position.y=-.4;
  const fl=B3.flr=mesh(B3.geo.w[1],grained(std(0x3a7bdc,{roughness:.66}),.11,.11),g);fl.userData.flat=1;fl.rotation.x=-Math.PI/2;fl.position.y=-.36;
  // saline bag lying flat, ports towards you
  const b=bag();b.rotation.x=-Math.PI/2;b.position.copy(TV(420,165,1.5));g.add(b);b.userData.plane.constant=1e4;pkT(b,"bagbody");B3.bag=b;
  const sc=document.createElement("canvas");sc.width=1200;sc.height=786;B3.stkC=sc;B3.stkT=new T.CanvasTexture(sc);B3.stkT.colorSpace=T.SRGBColorSpace;
  B3.stk=mesh(new T.PlaneGeometry(7.2,4.72),paper(B3.stkT,0xf1f2ee),b,6);B3.stk.position.set(0,-4.2,1.75);B3.stk.renderOrder=7;B3.stk.visible=false;
  // the syringe (a copy of the close-up syringe, without the hands)
  const sy=P3.s.clone(true),a=[],c=[];P3.s.traverse(x=>a.push(x));sy.traverse(x=>c.push(x));const mp=x=>c[a.indexOf(x)];
  B3.pl=mp(P3.pl);B3.fl=mp(P3.fl);B3.nz=mp(P3.nz);B3.flM=P3.flM.clone();B3.fl.material=B3.nz.material=B3.flM;mp(P3.tg).visible=false;
  B3.tg=mp(P3.tg);B3.hands=[mp(P3.hL),mp(P3.hR)].filter(Boolean);B3.hands.forEach(x=>x.visible=false);B3.ndl=[];sy.children.forEach(x=>{if(x.isMesh){x.geometry.computeBoundingBox();if(x.geometry.boundingBox.max.x<-1.3)B3.ndl.push(x);}});
  sy.position.set(0,0,0);sy.rotation.set(-Math.PI/2,0,0);pkT(sy,"syr");g.add(sy);B3.sy=sy;sy.position.copy(TV(470,400,1.6));
  // ampoules standing, and the glass pieces that lie on the tray once opened or emptied
  B3.amp=[0,1].map(i=>{const q=ampFull();scene.remove(q.o);g.add(q.o);q.o.position.copy(TV(i?200:130,520,-.3));q.o.rotation.y=YAW;q.o.scale.setScalar(1.35);pkT(q.o,"amp",i);const hp=mesh(new T.CylinderGeometry(1.6,1.6,7.5,12),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}),q.o);hp.position.y=3.4;return q;});
  B3.gl={};for(const k of ["t0","t1","a0","a1"]){const q=ampFull();scene.remove(q.o);let o2;if(k[0]==="t"){q.o.remove(q.top);o2=q.top;}else{q.top.visible=false;q.fl.visible=false;q.sf.visible=false;q.brk.visible=true;o2=q.o;}
    g.add(o2);const [x,y]=WB_GPOS[k];o2.userData.h=[x,y-22,k[0]==="t"?.25:.55];o2.userData.home=TV(x,y-22,k[0]==="t"?.25:.55);o2.position.copy(o2.userData.home);o2.rotation.set(0,k[1]==="1"?.4:-.3,Math.PI/2);o2.scale.setScalar(1.35);{const hp=mesh(new T.SphereGeometry(k[0]==="t"?1.6:2.4,10,8),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}),o2);hp.position.y=k[0]==="t"?1:2.6;}pkT(o2,"glass",k);o2.visible=false;B3.gl[k]=o2;}
  // kidney basin
  const bs=basin();g.add(bs);grained(bs.children[0].material,6,3,.25).roughness=.52;bs.position.copy(TV(700,492,2.65));bs.userData.str.visible=false;pkT(bs,"basin");B3.bs=bs;
  // sharps bin, as in the photo used on the tray (tx/wb/sharps.webp): yellow rounded body, ribbed blue screw lid with the opening, blue carry handle, printed front
  const sb=new T.Group();g.add(sb);B3.sb=sb;sb.position.copy(TV(820,130,-.4));pkT(sb,"sharps");
  const SW=7.4,SD=6.6,SH=8.4,yel=std(0xf5c800,{roughness:.42}),blu=std(0x1f5fd8,{roughness:.35});
  const body=mesh(new T.ExtrudeGeometry(rrect(SW-.6,SD-.6,1.3),{depth:SH,bevelEnabled:true,bevelThickness:.3,bevelSize:.3,bevelSegments:3,curveSegments:8}),yel,sb);body.rotation.x=-Math.PI/2;
  mesh(lathe([[0,0],[SW/2-.15,0],[SW/2-.5,.45],[3.15,.95],[3.1,1.25],[0,1.25]],40),yel,sb).position.y=SH+.25;body.scale.set(1,1,1);
  // screw lid: ribbed rim, top with the SHARPAK moulding and the opening
  const ly=SH+1.45;mesh(new T.CylinderGeometry(3.25,3.35,1.5,48),blu,sb).position.y=ly+.75;
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2,r=mesh(new T.BoxGeometry(.32,1.2,.22),blu,sb);r.position.set(Math.sin(a)*3.36,ly+.72,Math.cos(a)*3.36);r.rotation.y=a;}
  const lt=tex(512,512,(q,w,h)=>{q.fillStyle="#1f5fd8";q.fillRect(0,0,w,h);q.strokeStyle="#174cb3";q.lineWidth=14;q.beginPath();q.arc(w/2,h/2,w/2-24,0,7);q.stroke();
    q.fillStyle="#174cb3";q.font="800 48px Arial,sans-serif";q.textAlign="center";q.fillText("SHARPAK",w/2,118);q.font="600 22px Arial,sans-serif";q.fillText("www.sharpaksafety.com",w/2,150);
    q.fillStyle="#e9b800";q.beginPath();q.ellipse(w/2+18,h/2+58,140,78,0,0,7);q.fill();q.fillStyle="#c79a00";q.beginPath();q.ellipse(w/2+18,h/2+70,120,52,0,0,7);q.fill();
    q.fillStyle="#1f5fd8";q.beginPath();q.arc(w/2-92,h/2+36,34,0,7);q.fill();q.fillRect(w/2-100,h/2+36,60,54);});
  const top=mesh(new T.CircleGeometry(3.25,48),std(0xffffff,{map:lt,roughness:.4}),sb);top.rotation.x=-Math.PI/2;top.position.y=ly+1.51;
  // carry handle lying forward round the shoulder, with the PULL tab
  const hp=new T.CatmullRomCurve3([[-SW/2-.15,SH-.2,-.4],[-SW/2-.2,SH-.1,SD/2-.6],[-SW/2+1.2,SH-.3,SD/2+.55],[SW/2-1.2,SH-.3,SD/2+.55],[SW/2+.2,SH-.1,SD/2-.6],[SW/2+.15,SH-.2,-.4]].map(p=>new T.Vector3(...p)));
  mesh(new T.TubeGeometry(hp,48,.17,10,false),blu,sb);[-1,1].forEach(k=>{mesh(new T.CylinderGeometry(.42,.42,.3,16),blu,sb).position.set(k*(SW/2+.1),SH-.2,-.4);sb.children[sb.children.length-1].rotation.z=Math.PI/2;});
  const pull=tex(160,64,(q,w,h)=>{q.fillStyle="#1f5fd8";q.fillRect(0,0,w,h);q.fillStyle="#cfe0ff";q.font="800 34px Arial,sans-serif";q.textAlign="center";q.fillText("PULL",w/2,45);});
  mesh(new T.BoxGeometry(1.5,.55,.22),[blu,blu,blu,blu,std(0xffffff,{map:pull}),blu],sb).position.set(0,SH-.3,SD/2+.62);
  // printed front, laid out like the photo
  const fr=tex(720,820,(q,w,h)=>{q.clearRect(0,0,w,h);const T2=(t,x,y,sz,wt="800",col="#111",al="center",maxW)=>{q.font=`${wt} ${sz}px Arial,sans-serif`;q.fillStyle=col;q.textAlign=al;q.fillText(t,x,y,maxW);};
    T2("FILL LINE",w/2,46,30);q.fillStyle="#111";q.fillRect(30,60,w-60,5);for(let x=40;x<w-40;x+=28)q.fillRect(x,72,16,4);
    q.fillStyle="#8c8c8c";q.fillRect(40,86,w-80,84);T2("WARNING DO NOT",w/2,122,34,"700","#fff");T2("FILL ABOVE THIS LINE",w/2,160,34,"700","#fff");[64,w-64].forEach(x=>{q.fillStyle="#fff";q.beginPath();q.moveTo(x,96);q.lineTo(x-12,116);q.lineTo(x+12,116);q.fill();q.fillRect(x-4,114,8,40);});
    T2("DANGER",w/2,250,96,"900");T2("DESTROY BY INCINERATION",w/2,298,40,"900");T2("OR OTHER APPROVED PROCESS",w/2,326,22,"700");
    q.fillStyle="#8c8c8c";q.fillRect(60,340,w-120,50);T2("CONTAMINATED SHARPS",w/2,377,36,"700","#fff");
    q.fillStyle="#fff";q.fillRect(40,410,360,146);q.strokeStyle="#111";q.lineWidth=2;q.strokeRect(40,410,360,146);["Hospital:","Dept/Ward:","Date Started:","Closed/Disposed By:"].forEach((t,i)=>{T2(t,52,440+i*34,19,"500","#111","left");q.fillRect(t.length>12?240:150,444+i*34,t.length>12?150:240,1.5);});
    T2("CLINICAL WASTE,",560,448,26,"500");T2("UNCATEGORIZED,",560,482,26,"500");T2("NOS UN 3291",560,516,26,"500");
    q.save();q.translate(470,660);q.rotate(Math.PI/4);q.fillStyle="#fff";q.fillRect(-92,-92,184,184);q.strokeStyle="#111";q.lineWidth=4;q.strokeRect(-84,-84,168,168);q.restore();
    q.strokeStyle="#111";q.lineWidth=7;[0,1,2].forEach(i=>{const a=-Math.PI/2+i*2*Math.PI/3;q.beginPath();q.arc(470+Math.cos(a)*20,612+Math.sin(a)*20,20,0,7);q.stroke();});q.beginPath();q.arc(470,612,13,0,7);q.stroke();
    T2("INFECTIOUS SUBSTANCES",470,676,17,"700");T2("6",470,736,30,"800");
    q.strokeStyle="#111";q.lineWidth=3;q.beginPath();q.arc(92,610,22,0,7);q.stroke();T2("2",92,619,24,"700");q.beginPath();q.moveTo(76,594);q.lineTo(108,626);q.stroke();
    ["Single Use","Do Not Reuse","Conforms to","BS 7320:1990"].forEach((t,i)=>T2(t,60,660+i*24,19,"500","#111","left"));
    T2("SHARPAK™ 10",60,790,30,"800","#111","left");T2("SHARPAK™",w-60,770,22,"800","#111","right");T2("www.sharpaksafety.com",w-60,794,16,"500","#111","right");});
  const fp=mesh(new T.PlaneGeometry(SW-.9,(SW-.9)*820/720),new T.MeshBasicMaterial({map:fr,transparent:true,depthWrite:false,toneMapped:false,color:0xeeeeee}),sb,5);fp.position.set(0,SH/2+.1,SD/2+.02);
  // blank additive label, as in the photo
  const lb=tex(1200,786,(q,w,h)=>labDraw(q,w,h,null));
  B3.ls=pkT(mesh(new T.PlaneGeometry(12.6,8.25),paper(lb,0xeeefeb),g),"labelsheet");B3.ls.rotation.x=-Math.PI/2;B3.ls.position.copy(TV(140,115,-.28));
  // laminated paediatric TXA dose chart (rows from TX_CHART, HMCAS Paediatric IV TXA poster); tap it to read the full chart
  const ct=tex(600,640,(q,w,h)=>{q.fillStyle="#fff";q.fillRect(0,0,w,h);q.fillStyle="#0B2A55";q.fillRect(0,0,w,74);q.fillStyle="#fff";q.font="800 38px system-ui,sans-serif";q.textAlign="center";q.fillText("Paediatric IV TXA",w/2,50);
    q.fillStyle="#46557a";q.font="600 22px system-ui,sans-serif";q.fillText("15 mg/kg · 1 g in 100 mL = 10 mg/mL",w/2,104);q.textAlign="left";q.font="700 21px system-ui,sans-serif";q.fillStyle="#0B2A55";["Age","Weight","Dose","Volume","Draw out"].forEach((t,i)=>q.fillText(t,24+i*114,140));
    TX_CHART.forEach((r,i)=>{const y=174+i*32;if(i%2){q.fillStyle="#eef2f8";q.fillRect(12,y-23,w-24,32);}if(r.age===8){q.fillStyle="#0B2A55";q.fillRect(12,y-25,w-24,3);}q.fillStyle="#1d2a44";q.font="600 22px system-ui,sans-serif";[r.age+" y",r.weight+" kg",r.dose+" mg",r.volume+" mL",r.drawOut?r.drawOut+" mL":"–"].forEach((t,j)=>q.fillText(t,24+j*114,y));});});
  B3.chart=pkT(mesh(new T.BoxGeometry(10.6,.12,11.3),[std(0xdfe5ee),std(0xdfe5ee),paper(ct,0xf2f3f0),std(0xdfe5ee),std(0xdfe5ee),std(0xdfe5ee)],g),"chart");B3.chart.position.copy(TV(140,330,-.24));B3.chart.rotation.y=.05;
  // IV giving set, coiled
  const set=new T.Group();g.add(set);set.userData.home=TV(645,222,.1);set.position.copy(set.userData.home);pkT(set,"item","set");B3.set=set;const tube=glassy(0xdfeef2,.3,.92);B3.tube=tube;
  for(let i=0;i<4;i++){const t=mesh(new T.TorusGeometry(3.2-i*.15,.2,10,64),tube,set,4);t.rotation.x=Math.PI/2;t.position.set(i*.35,.25+i*.06,i*.2);}
  const ch=mesh(cylX(.55,.55,2.4,0,24),glassy(0xe8f2f4,.2,.85),set,4);ch.position.set(2.6,.6,-2.2);mesh(cylX(.22,.04,1.4,2.4,16),std(0xf4f6f6),set).position.set(2.6,.6,-2.2);
  mesh(new T.BoxGeometry(1.6,.8,1),std(0xf4f6f6,{roughness:.4}),set).position.set(-3.8,.5,1.2);mesh(new T.CylinderGeometry(4.6,4.6,1.4,16),hitM(),set).position.y=.5;
  armBuild(g);   // patient's arm with the cannula and the three-way tap (shown once the bag is labelled)
  // hint halo and drop halo
  const hm=new T.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:0,depthWrite:false,depthTest:false,toneMapped:false,side:T.DoubleSide});B3.halo=mesh(new T.RingGeometry(.82,1,56),hm,g,9);B3.halo.rotation.x=-Math.PI/2;
  const dm=hm.clone();dm.color.set(0x26c48d);B3.dhalo=mesh(new T.RingGeometry(.9,1,56),dm,g,9);B3.dhalo.rotation.x=-Math.PI/2;
  shadeBuild(g);}
function benchPose(){if(!B3.g)benchBuild();const was=B3.v;vertOn=vert();pit=vertOn?1.2:.98;const lab=st&&st.labeled;
  if(was!==vertOn){B3.v=vertOn;[B3.rim,B3.flr,B3.shp].forEach((x,i)=>{x.geometry=B3.geo[vertOn?"v":"w"][i];});B3.lk=null;B3.shK=null;
   const at=(o,...p)=>o.position.copy(TV(...p));at(B3.bag,420,165,1.5);at(B3.bs,700,492,2.65);at(B3.sb,820,130,-.4);at(B3.ls,140,115,-.28);at(B3.chart,140,330,-.24);at(B3.arm,AO[0],AO[1],-.3);at(B3.sy,470,400,1.6);B3.amp.forEach((q,i)=>at(q.o,i?200:130,520,-.3));
   B3.set.userData.home=TV(645,222,.1);B3.set.position.copy(B3.set.userData.home);for(const k in B3.gl){const o=B3.gl[k];o.userData.home=TV(...o.userData.h);o.position.copy(o.userData.home);}}
  // corners of the view, in the plain coordinates of the tray as it lies
  const [x0,y0,x1,y1]=vertOn?[140,-135,760,lab?865:700]:[-10,-10,910,lab?800:600];B3.g.updateMatrixWorld(true);pts=[];for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]])for(const h of [0,6])pts.push(B3.g.localToWorld(new T.Vector3((x-450)*K,h,(y-300)*K)));fit();}
function rayAt(cx,cy,h){const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2),cam);const p=new T.Vector3();
  if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-h),p))return null;return B3.g.worldToLocal(p);}
const toTray=w=>{if(!w)return w;const x=450+w.x/K,y=300+w.z/K;if(!vertOn)return {x,y};const c=VZ.find(r=>x>=r[0]+r[4]&&x<=r[2]+r[4]&&y>=r[1]+r[5]&&y<=r[3]+r[5]);return c?{x:x-c[4],y:y-c[5]}:{x:x+5000,y};};
const vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
function bpick(e){if(mode!=="bench"||!B3.g)return {};const w=rayAt(e.clientX,e.clientY,0);const hs=ray.intersectObject(B3.g,true);
  for(const h of hs){if(!vis(h.object))continue;for(let o=h.object;o&&o!==B3.g;o=o.parent)if(o.userData.pk)return {...o.userData.pk,p:toTray(w)};}return {p:toTray(w)};}
// the HMCAS additive label (tx/wb/label-blank.webp, 600 × 393), drawn at any size; L = the learner's entries, written in by hand
// printed paper (labels, chart, print on the bin): unlit, so the text keeps its exact contrast
const paper=(map,c=0xf2f2ee)=>new T.MeshBasicMaterial({map,color:c,toneMapped:false});
function labDraw(q,w,h,L){const k=w/600;q.save();q.scale(k,h/393);q.fillStyle="#fff";q.fillRect(0,0,600,393);q.strokeStyle="#111";q.lineWidth=3;q.strokeRect(14,14,572,366);q.beginPath();q.moveTo(14,124);q.lineTo(586,124);q.stroke();
  q.fillStyle="#111";q.font="800 30px 'Lato','Segoe UI',Arial,sans-serif";q.fillText("Tranexamic Acid",32,84);q.lineWidth=3;q.strokeRect(350,45,45,45);q.font="700 15px 'Lato','Segoe UI',Arial,sans-serif";q.fillText("Final Concentration",409,63);q.font="600 15px 'Lato','Segoe UI',Arial,sans-serif";q.fillText("mg/ml",409,84);
  const t=(s,x,y)=>{q.fillStyle="#111";q.font="600 14px 'Lato','Segoe UI',Arial,sans-serif";q.fillText(s,x,y);},ln=(a,b,y)=>{q.fillStyle="#111";q.fillRect(a,y+2,b-a,1.8);};
  t("Date:",34,174);ln(72,180,174);t("Time:",197,174);ln(238,347,174);t("Weight:",364,174);ln(420,560,174);
  t("Supplied as Tranexamic Acid",34,248);ln(222,264,248);t("mg/ml",270,248);t("[Add",318,248);ln(358,405,248);t("mg =",411,248);ln(458,506,248);t("ml]",512,248);
  t("to",34,316);ln(55,121,316);t("mls of",127,316);ln(172,260,316);t("solution",266,316);t("Total Volume =",345,316);ln(446,537,316);t("mls",542,316);
  if(L){const hw=(v,x,y,sz=16,mw=100)=>{if(v==null||v==="")return;q.fillStyle="#1f3f9a";q.font=`italic 600 ${sz}px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive`;q.fillText(String(v),x,y,mw);};
    hw(L.conc,356,76,20,34);hw(L.date,76,170,15,102);hw(L.time,244,170,15,98);hw(L.weight&&L.weight+" kg",426,170,15,128);hw(L.supplied,224,244,14,38);hw(L.addMg,360,244,14,44);hw(L.addMl,462,244,14,42);hw(L.toMl,60,312,14,58);hw(L.sol,174,312,13,84);hw(L.total,452,312,14,82);}
  q.restore();}
function stkDraw(){const L=(typeof P!=="undefined"&&P.lab)||{},k=JSON.stringify(L);if(B3.stkK===k)return;B3.stkK=k;labDraw(B3.stkC.getContext("2d"),1200,786,L);B3.stkT.needsUpdate=true;}
function benchLine(){const key=[st.setOn,st.lineOn,st.labeled].map(x=>x?1:0).join("")+TAP[2];if(B3.lk===key)return;B3.lk=key;if(B3.lineG)B3.g.remove(B3.lineG);B3.lineG=null;B3.lend=null;if(!st.setOn)return;
  const L=new T.Group();B3.g.add(L);B3.lineG=L;B3.g.updateMatrixWorld(true);const p0=B3.g.worldToLocal(B3.bag.localToWorld(new T.Vector3(-BMX,-BH/2-2.9,0)));
  const ch=mesh(cylX(.55,.55,2.4,0,24),glassy(0xe8f2f4,.2,.85),L,4);ch.rotation.y=-Math.PI/2;ch.position.copy(p0);
  const cl=TV(330,430,.5),tb=pts2=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts2),64,.2,10),B3.tube,L,4);
  tb([p0.clone().add(new T.Vector3(0,0,2.4)),p0.clone().add(new T.Vector3(-.5,-.6,5)),cl.clone().add(new T.Vector3(1.5,0,-.6)),cl]);
  const end=new T.Group();L.add(end);mesh(new T.BoxGeometry(1.6,.8,1),std(0xf4f6f6,{roughness:.4}),end).position.copy(cl);
  if(st.lineOn){const tq=TV(...TAP);tb([cl,...(vertOn?[[375,470,.4],[380,600,1.2],[368,690,3.2],[345,715,TAP[2]-.3]].map(([x,y,h])=>new T.Vector3((x-450)*K,h,(y-300)*K)):[TV(260,470,.4),TV(330,590,3),TV(470,618,TAP[2]-.3)]),tq.clone().add(new T.Vector3(0,0,-3.2)),tq.clone().add(new T.Vector3(0,0,-1.6))]);}
  else{const e2=TV(222,460,.4);tb([cl,cl.clone().lerp(e2,.5).add(new T.Vector3(0,.2,0)),e2]);mesh(new T.BoxGeometry(.8,.6,1.2),std(0xeef2f7),end).position.copy(e2);mesh(new T.SphereGeometry(2.2,10,8),hitM(),end).position.copy(cl.clone().lerp(e2,.5));pkT(end,"item","lend");B3.lend=end;}}
function benchStep(dt,t){if(!st||!st.syr||!B3.g)return;const s=st.syr,lab=!!st.labeled;if(B3.lab!==lab||vertOn!==vert()){B3.lab=lab;benchPose();}
  {const a=wbCase().row.age;if(a!==B3.age)armFit(a);}
  const f=calm()?1:1-Math.exp(-dt*14),v=wbV(s),x=v*ML,dr=B3.drag,tgt=(o,p)=>o.position.lerp(p,dr&&dr.w?1:f);
  B3.pl.position.x=x-.05;B3.fl.visible=v>.02;B3.fl.scale.x=Math.max(x,.001);B3.nz.visible=v>.02;B3.flM.color.copy(mix(s));
  const sy=B3.sy,dz=dockZ(),fz=cfly&&cfly.dir==="in"?cfly.z:dz;sy.visible=!s.at||s.at==="tap"||!!fz;B3.ndl.forEach(n=>n.visible=s.at!=="tap");
  // taken off: the camera eases back out to the whole tray while the syringe stays in the hand
  if(B3.dz&&!dz&&!(cfly&&cfly.dir==="in")){if(!calm()&&B3.dkF)cfly={dir:"out",z:B3.dz,t0:performance.now(),dur:480,c:B3.dkF};zt=zoom=1;}B3.dz=dz;
  // turning towards the item: yaw (needle towards the bag's port) and pitch (nose down into an ampoule); roll so the scale faces you, as in your hands
  const fa=fz?FLYA[fz]:s.at==="tap"?[0,-.1]:[0,0];B3.yw=(B3.yw||0)+(fa[0]-(B3.yw||0))*f;B3.pt=(B3.pt||0)+(fa[1]-(B3.pt||0))*f;const rl=fz?rollFor(B3.yw,B3.pt):0;B3.rl=(B3.rl||0)+(rl-(B3.rl||0))*f;
  sy.quaternion.copy(syQ(B3.yw,B3.pt)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),B3.rl));
  {const g=dz&&P.txMode==="guided"&&st.hint>=2?wbTargetV(st):null;B3.tg.visible=g!=null;if(g!=null)B3.tg.position.x=g*ML;}
  if(fz){const p=flyAt(fz);if(dz&&!cfly)p.addScaledVector(ndir(fz),DEP[fz]*ins);tgt(sy,p);}else if(dr&&dr.k==="syr"&&dr.w)sy.position.copy(dr.w).add(new T.Vector3(-6,0,0));else if(s.at==="tap")tgt(sy,TV(...TAP).add(new T.Vector3(2.2,.15,0)));else tgt(sy,TV(470,400,st.sel?4.5:1.6));
  // bag
  {const u=B3.bag.userData,b=st.bag,bv=b.nss+b.txa;u.sq.scale.z=.62+.38*Math.min(1,bv/100);u.lm.color.copy(st.mixed?mix(b):new T.Color(WATER));
   u.puffs.forEach(p=>{p.material.opacity=st.mixed?0:Math.min(st.peek?.85:.5,b.txa*(st.peek?.1:.06));if(!calm()){const q=p.userData;p.position.x=q.x+Math.sin(t/1400+q.p)*.25;p.position.y=q.y+Math.sin(t/1700+q.p*2)*.3;}});
   B3.stk.visible=lab;if(lab)stkDraw();}
  // ampoules and glass
  B3.amp.forEach((q,i)=>{const a=st.amps[i];q.o.visible=!st.glass["a"+i];q.top.visible=!a.open;const k=Math.max(.001,a.txa/5);q.fl.scale.y=k;q.fl.visible=q.sf.visible=a.txa>.05;q.sf.position.y=AMP_FILL*k;q.brk.visible=a.open;ampDress(q,a);});
  for(const k in B3.gl){const o=B3.gl[k];o.visible=st.glass[k]==="tray";if(dr&&dr.k==="glass"&&dr.v===k&&dr.w)o.position.copy(dr.w);else tgt(o,o.userData.home);}
  // basin
  {const u=B3.bs.userData,b=st.basin,bv=b.nss+b.txa;u.pud.visible=bv>.05;const r=Math.min(4.5,.8+Math.sqrt(bv)*.7);u.pud.scale.set(r*1.5,r*.62,1);const ft=bv>.01?b.txa/bv:0;u.pm.color.copy(new T.Color(WATER).lerp(new T.Color(0x7a52e8),ft));u.pm.opacity=.42+.45*ft;
   const on=dz==="basin"&&flowT>0;u.str.visible=on;if(on){B3.g.updateMatrixWorld(true);const tp=B3.bs.worldToLocal(B3.sy.localToWorld(new T.Vector3(TIP,0,0))),y1=-2.9;u.str.scale.y=Math.max(.1,tp.y-y1);u.str.position.set(tp.x,(tp.y+y1)/2,tp.z);u.str.rotation.z=calm()?0:Math.sin(t/60)*.015;}}
  // giving set and arm
  B3.set.visible=!st.setOn;if(dr&&dr.k==="item"&&dr.v==="set"&&dr.w)B3.set.position.copy(dr.w);else tgt(B3.set,B3.set.userData.home);
  benchLine();if(B3.lend){if(dr&&dr.k==="item"&&dr.v==="lend"&&dr.w)B3.lend.position.copy(dr.w).sub(TV(222,460,.4));else B3.lend.position.lerp(new T.Vector3(),f);}
  B3.arm.visible=lab;B3.capX.visible=s.at!=="tap";B3.capZ.visible=!st.lineOn;B3.ls.visible=!lab;
  // halos: next step (hint) and the drop target under the finger
  const wb=document.querySelector(".wb"),gk=wb&&wb.dataset.glow,H=HALO[gk],hm=B3.halo.material;
  if(H){B3.halo.position.copy(TV(H[0],H[1],gk==="tap"?TAP[2]+.5:.3));B3.halo.scale.setScalar(H[2]);hm.opacity=calm()?.7:.45+.35*Math.sin(t/220);}else hm.opacity=0;
  // drop ring under the syringe being carried: the bag gets a ring round the whole bag, since dropping anywhere on it connects to the medication port
  const D2=B3.drop==="bag"?[410,215,8.2/1.15]:HALO[B3.drop],dm=B3.dhalo.material;
  if(D2){B3.dhalo.position.copy(TV(D2[0],D2[1],B3.drop==="tap"?TAP[2]+.6:.35));B3.dhalo.scale.setScalar(D2[2]*1.15);dm.opacity=.85;}else dm.opacity=0;}
// camera flight between the whole tray and one item: in = towards the item before its close-up opens, out = back to the tray after it closes
let cfly=null;const FLY={bag:[392,345,1.5,17],basin:[700,492,2,20],a0:[150,505,4,14],a1:[220,505,4,14]};
// where the syringe goes while the camera flies in: needle tip at the bag's medication port (pointing into it), just above an opened ampoule's neck, over the basin
// [yaw, pitch] of the syringe at each item; at an ampoule the barrel rises away from you, clear of the other ampoule
const FLYA={bag:[-Math.PI/2,-.22],get basin(){return vertOn?[-Math.PI/2,0]:[0,0];},a0:[.9,-1.42],a1:[.9,-1.42]};let AX_Y,QFLAT;
function syQ(yw,pt){if(!AX_Y){AX_Y=new T.Vector3(0,1,0);QFLAT=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);}return new T.Quaternion().setFromAxisAngle(AX_Y,yw).multiply(QFLAT).multiply(new T.Quaternion().setFromAxisAngle(AX_Y,pt));}
// syringe position that puts the needle tip on the point
function flyAt(z){const tip=z==="bag"?TV(388,305,1.5).add(new T.Vector3(0,0,.2)):z==="basin"?TV(700,492,4).add(new T.Vector3(-.5,0,0)):TV(HALO[z][0],HALO[z][1],6.6);
  return tip.sub(new T.Vector3(TIP,0,0).applyQuaternion(syQ(...FLYA[z])));}
// docked: how far the needle goes in (bag port; an ampoule down towards its base), its direction, and the roll that turns the scale towards the camera
const DEP={bag:1.4,a0:5.3,a1:5.3,basin:1.5},dockZ=()=>mode==="bench"&&st&&st.syr&&FLYA[st.syr.at]?st.syr.at:null,SO=()=>mode==="bench"?B3.sy:P3.s,PL=()=>mode==="bench"?B3.pl:P3.pl;
const ndir=z=>new T.Vector3(-1,0,0).applyQuaternion(syQ(...FLYA[z]));
function rollFor(yw,pt){if(!base)return 0;const c=(B3.dkF?B3.dkF.dir:base.dir).clone().applyQuaternion(B3.g.quaternion.clone().invert()).applyQuaternion(syQ(yw,pt).invert());return Math.atan2(-c.y,c.z);}
// camera framing for a docked syringe: the item, the needle and the barrel to the 60 mL end
// screen "up" of the whole-tray view, kept while the camera turns, so the tray never spins on screen
const upB=()=>new T.Vector3(0,1,0).addScaledVector(base.dir,-base.dir.y).normalize();
function fitTo(P2,dir,b=0){const m=new T.Matrix4().lookAt(dir,new T.Vector3(),upB()),inv=m.clone().invert(),c=new T.Vector3();P2.forEach(p=>c.add(p));c.divideScalar(P2.length);
  // perspective fit: the plunger end is much nearer the camera than the item, so it is sized as it will be seen; b = share of the view under the control bar
  const Q=P2.map(p=>p.clone().sub(c).applyMatrix4(inv)),tn=Math.tan(cam.fov*Math.PI/360),ta=tn*cam.aspect,zm=Math.max(...Q.map(q=>q.z));let ox=0,oy=0,D=Math.max(40,zm+8);
  for(let k=0;k<10;k++){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of Q){const d=D-q.z,sx=(q.x-ox)/d,sy=(q.y-oy)/d;x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy);}
    ox+=(x0+x1)/2*D;oy+=((y0+y1)/2-b*tn)*D;D=Math.max(zm+4,D*Math.max((x1-x0)*1.08/(2*ta),(y1-y0)*1.1/(2*tn*(1-b))));}
  return {t:c.addScaledVector(new T.Vector3().setFromMatrixColumn(m,0),ox).addScaledVector(new T.Vector3().setFromMatrixColumn(m,1),oy),d:D};}
function barF(){const w=cv.closest(".wb"),br=w&&w.querySelector(".wd-bar");if(br&&cv.clientHeight){B3.barF=Math.min(.45,(br.offsetHeight+12)/cv.clientHeight);}return B3.barF||.27;}
const DKP={bag:[[388,255,1.5],[388,300,0]],basin:[[630,470,2.6],[770,470,2.6],[700,530,2.6]],a0:[[130,520,-.3],[130,520,6.5]],a1:[[200,520,-.3],[200,520,6.5]]};
// the camera turns part of the way towards looking across the barrel, so the scale reads without foreshortening (as it would in your hands)
const DEL={bag:1.25,basin:.98,a0:.72,a1:.72};
function dockDir(z){const h=Math.hypot(base.dir.x,base.dir.z)||1,e=DEL[z];return new T.Vector3(base.dir.x/h*Math.cos(e),Math.sin(e),base.dir.z/h*Math.cos(e));}
function dockFrame(z){B3.g.updateMatrixWorld(true);const q=syQ(...FLYA[z]),o=flyAt(z).addScaledVector(ndir(z),DEP[z]),L=[];
  for(const x of [TIP,0,LB*.5,LB+3])for(const [y,zz] of [[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]])L.push(new T.Vector3(x,y,zz).applyQuaternion(q).add(o));DKP[z].forEach(a=>L.push(TV(...a)));
  const dir=dockDir(z),F=fitTo(L.map(p=>B3.g.localToWorld(p)),dir,barF());F.dir=dir;return F;}
function flyClose(z){const f=FLY[z],t=B3.g.localToWorld(TV(f[0],f[1],f[2]));return {t,d:f[3]/2/Math.tan(cam.fov*Math.PI/360)};}
function fly(z,cb){if(mode!=="bench"||!B3.g||!base||!FLY[z]||calm()||!raf||!cv.isConnected)return false;cfly={dir:"in",z,t0:performance.now(),dur:560,cb,c:dockFrame(z)};ins=insT=0;if(st)st.lock=true;return true;}
// docked camera: holds on the item, Zoom moves in on the stopper
function dockCam(z,f){zoom+=(zt-zoom)*f;const F=dockFrame(z);B3.dkF=F;const sw=B3.sy.localToWorld(new T.Vector3(B3.pl.position.x,0,0)),k=Math.max(0,Math.min(1,(zoom-1)/1.3)),tg=F.t.clone().lerp(sw,k);
  cam.position.copy(tg).addScaledVector(F.dir,F.d/zoom);cam.up.copy(upB());cam.lookAt(tg);cam.up.set(0,1,0);}
function flyCam(){const c=cfly,k=Math.min(1,(performance.now()-c.t0)/c.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,a=c.dir==="in"?e:1-e;
  const t=base.t.clone().lerp(c.c.t,a),d=base.d*Math.pow(c.c.d/base.d,a),dr=c.c.dir?base.dir.clone().lerp(c.c.dir,a).normalize():base.dir;cam.position.copy(t).addScaledVector(dr,d);cam.up.copy(upB());cam.lookAt(t);cam.up.set(0,1,0);
  if(k<1)return;if(c.dir==="in"){if(c.cb){const cb=c.cb;c.cb=null;c.hold=performance.now();setTimeout(()=>{if(st)st.lock=false;cb();},0);}else if(performance.now()-c.hold>1500)cfly=null;}else cfly=null;}
function benchScreen(x,y,h=0){if(!B3.g)return [0,0];const v=B3.g.localToWorld(TV(x,y,h));v.project(cam);return [(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight];}
/* ---------- sources ---------- */
const crinkle=()=>{const n=128,h=new Float32Array(n*n);for(let i=0;i<18;i++){const a=i*2.4,cx=(i*97)%n,cy=(i*57)%n,c=Math.cos(a),q=Math.sin(a),amp=.35+(i%4)*.22,wd=3+(i%5)*2.5;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x-cx)*c+(y-cy)*q,v=-(x-cx)*q+(y-cy)*c;h[y*n+x]+=amp*Math.exp(-(u*u)/(wd*wd)-(v*v)/1400)*wd*.3;}}
  const c=document.createElement("canvas");c.width=c.height=n;const g=c.getContext("2d"),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=h[y*n+Math.min(x+1,n-1)]-h[y*n+Math.max(x-1,0)],dy=h[Math.min(y+1,n-1)*n+x]-h[Math.max(y-1,0)*n+x],l=Math.hypot(dx,dy,1);im.data.set([128-dx/l*127,128+dy/l*127,128+127/l,255],i*4);}
  g.putImageData(im,0,0);return new T.CanvasTexture(c);};
function pillow(w,h,d,s=1){const g=new T.PlaneGeometry(w,h,32,32),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i)/(w/2),y=p.getY(i)/(h/2);p.setZ(i,s*d*Math.sqrt(Math.max(0,1-x**4))*Math.sqrt(Math.max(0,1-y**6)));}g.computeVertexNormals();return g;}
const BW=10.4,BH=15,BMX=-1.9;
// 100 mL 0.9% sodium chloride bag: medication port (clear, white cap) and infusion port (blue cap) at the bottom
function bag(){const o=new T.Group(),sq=new T.Group();o.add(sq);const cr=crinkle();
  const film=glassy(0xc8dade,.05,.72,{normalMap:cr,normalScale:new T.Vector2(.5,.5),roughness:.12,clearcoatNormalMap:cr,clearcoatNormalScale:new T.Vector2(.35,.35)});
  mesh(pillow(BW,BH,1.5),film,sq,4);mesh(pillow(BW,BH,1.5,-1),film,sq,1);
  const seal=clear(0xffffff,.5);mesh(new T.BoxGeometry(BW+.3,1.3,.06),seal,o,4).position.y=BH/2+.5;mesh(new T.BoxGeometry(BW+.3,.5,.06),seal,o,4).position.y=-BH/2-.15;
  const hole=mesh(new T.TorusGeometry(.55,.12,8,28),seal,o,4);hole.scale.y=.55;hole.position.y=BH/2+.55;
  const plane=new T.Plane(new T.Vector3(0,-1,0),0),lm=wet(WATER,1);lm.clippingPlanes=[plane];lm.normalMap=cr;lm.normalScale.set(.2,.2);
  mesh(pillow(BW*.95,BH*.96,1.38),lm,sq,3);mesh(pillow(BW*.95,BH*.96,1.38,-1),lm,sq,2);
  const pt=glassy(0xd8e6ea,.25,.9),wh=std(0xf5f6f4,{roughness:.45}),bl=std(0x1f6fd6,{roughness:.4});
  // medication port: clear tube, flared collar, white cap with the septum
  mesh(lathe([[.42,0],[.42,-1.4],[.55,-1.55],[.55,-1.75]],32),pt,o,4).position.set(BMX,-BH/2-.35,0);
  mesh(lathe([[0,-1.7],[.6,-1.7],[.62,-2.5],[.5,-2.6],[0,-2.6]],32),wh,o).position.set(BMX,-BH/2-.35,0);
  mesh(lathe([[.42,0],[.42,-1.5]],32),pt,o,4).position.set(-BMX,-BH/2-.35,0);
  mesh(lathe([[0,-1.45],[.62,-1.45],[.62,-2.55],[0,-2.55]],32),bl,o).position.set(-BMX,-BH/2-.35,0);
  const print=tex(840,1212,(g,w,h)=>{g.fillStyle="rgba(255,255,255,.55)";g.fillRect(60,150,w-120,620);g.fillStyle="#0f3f95";g.fillRect(90,200,w-180,170);
    g.fillStyle="#fff";g.font="700 64px system-ui,sans-serif";g.fillText("0.9% Sodium Chloride",120,275);g.font="600 40px system-ui,sans-serif";g.fillText("Intravenous Infusion BP",120,340);
    g.fillStyle="#0f3f95";g.font="700 50px system-ui,sans-serif";g.fillText("NaCl 0.9% w/v",100,450);g.fillRect(w-290,400,200,70);g.fillStyle="#fff";g.fillText("100 mL",w-280,452);
    g.fillStyle="rgba(20,35,60,.8)";g.font="500 25px system-ui,sans-serif";["Each 100 mL contains:","Sodium Chloride 0.9 g","Water for Injections to 100 mL","Osmolarity approx. 308 mOsm/L","Sterile and non-pyrogenic","Single use only","Do not use if the solution is cloudy"].forEach((t,i)=>g.fillText(t,100,515+i*34));});
  mesh(pillow(BW,BH,1.52),new T.MeshBasicMaterial({map:print,transparent:true,depthWrite:false,toneMapped:false}),sq,5);
  // TXA settling near the port until the bag is turned
  const blob=tex(128,128,g=>{const q=g.createRadialGradient(64,64,2,64,64,62);q.addColorStop(0,"rgba(255,255,255,.95)");q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=q;g.fillRect(0,0,128,128);});
  const puffs=[];for(let i=0;i<12;i++){const s=new T.Sprite(new T.SpriteMaterial({map:blob,color:0x9a7fe0,transparent:true,opacity:0,depthWrite:false}));s.renderOrder=3;
    s.userData={x:BMX+Math.sin(i*2.4)*1.6*Math.sqrt((i+1)/12),y:-BH/2+1+((i*7)%12)/12*3.6,p:i};s.position.set(s.userData.x,s.userData.y,.3);s.scale.setScalar(1.6+(i%3)*.6);sq.add(s);puffs.push(s);}
  o.userData={sq,lm,plane,puffs,tip:new T.Vector3(BMX,-BH/2-.9,0),frame:[[BW/2,-BH/2+5.5],[-BW/2,-BH/2+5.5],[BW/2,-BH/2-1],[-BW/2,-BH/2-1]]};return o;}
// 5 mL ampoule, opened at the neck: bore 1.42 cm, 5 mL stands 3.78 cm. The needle tip sits low on the downhill side so it stays in the fluid.
/* ---------- TXA ampoule as in the photo used on the tray (tx/wb/amp.webp, Q-Tranz 500 mg/5 mL): outline traced from the photo, label redrawn line by line ---------- */
const AMP_NECK=4.85,AMP_FILL=3.78,AMP_R=.75,
  AMP_OUT=[[0,.12],[.3,.04],[.49,0],[.666,.067],[.716,.135],[.741,.2],[.75,.27],[.75,4.18],[.733,4.25],[.725,4.31],[.7,4.38],[.649,4.45],[.573,4.52],[.497,4.58],[.463,4.65],[.438,4.72],[.4,4.85]],
  AMP_HEAD=[[.4,0],[.43,.14],[.472,.21],[.489,.27],[.514,.34],[.531,.41],[.531,.54],[.514,.68],[.497,.81],[.463,.95],[.447,1.08],[.438,1.22],[.43,1.35],[.413,1.49],[.404,1.76],[.404,1.96],[.388,2.09],[.371,2.23],[.337,2.29],[.286,2.36],[.21,2.43],[.1,2.47],[0,2.48]],
  AMP_IN=[[0,.14],[.45,.07],[.62,.1],[.7,.2],[.71,.3],[.71,4.18],[.69,4.27],[.64,4.36],[.55,4.47],[.45,4.56],[.4,4.65],[.36,4.8],[0,4.8]];
// label: 2π around the ampoule, front centred at u = .3; lines placed where they sit on the photo (enlarged photo: label from y 190 to 2120, body centre x 510, radius 425)
const ampLab={};
function ampLabel(exp){exp=exp||(typeof wbExpOk==="function"?wbExpOk():"06/2028");if(ampLab[exp])return ampLab[exp];return ampLab[exp]=tex(2048,1424,(g,w,h)=>{g.fillStyle="#f6f7f5";g.fillRect(0,0,w,h);g.clearRect(w*AMP_WIN[0],0,w*(AMP_WIN[1]-AMP_WIN[0]),h);
  const X=x=>(.3+Math.asin(Math.max(-1,Math.min(1,(x-510)/425)))/(2*Math.PI))*w,Y=y=>(y-190)/1930*h,F="'Arial Narrow','Liberation Sans Narrow','Roboto Condensed',Arial,sans-serif";
  const ln=(t,x0,x1,y,cap,wt="400",col="#1b1c1e",fam=F)=>{g.font=`${wt} ${Math.round(cap*.738/.72)}px ${fam}`;g.fillStyle=col;const a=X(x0),b=X(x1),m=g.measureText(t).width||1;g.save();g.translate(a,Y(y));g.scale((b-a)/m,1);g.fillText(t,0,0);g.restore();};
  ln("℞",120,160,315,52);ln("Tranexamic Acid",150,895,450,95);ln("Injection IP",255,800,605,92);ln("500 mg/5 mL",205,855,755,92);
  ln("Q-Tranz",240,790,925,100,"800","#16874a");ln("™",795,835,850,30,"700","#16874a");ln("क्यू-ट्रान्ज़",395,680,1052,60,"400","#1b1c1e","'Nirmala UI','Mangal',sans-serif");
  ln("For Intravenous use only",180,875,1150,58);ln("Net Volume: 5mL",285,800,1240,60,"800");
  ln("Each mL contains",125,530,1335,45);ln("Tranexamic acid IP",125,570,1405,45);ln("100 mg",665,840,1405,45);ln("Water for Injections IP",125,645,1470,45);ln("q.s.",760,835,1470,45);
  ln("Dosage:",125,300,1535,45,"800");ln("As directed by the Physician",315,910,1535,45);ln("Storage:",125,320,1605,45,"800");ln("Store at 25°C (77°F)",355,910,1605,45);
  ln("permissible permissible to 15°C to 30°C",125,910,1670,45);ln("(59°F to 86°F).",125,430,1745,45);ln("Keep medicine out of reach of children",125,905,1810,45);
  ln("Manufactured by:",125,410,1875,36);ln("Q-Tranz Healthcare Private Limited, Hyderabad",125,915,1940,40,"800");ln("at Plot No. 173, Gagillapur, Quthbullapur Mandal,",125,910,2000,36);ln("Medchal Malkajgiri Dist - 500 043, Telangana State.",125,895,2055,36);
  // back of the label: batch and expiry, read during the double-check
  g.textAlign="center";g.fillStyle="#1b1c1e";g.font=`800 92px ${F}`;g.fillText("EXP "+exp,w*.8,h*.42);g.font=`600 70px ${F}`;g.fillText("LOT T4471",w*.8,h*.53);});}
const AMP_WIN=[.52,.66],AMP_LH=3.25,AMP_LY=.59+3.25/2;
// highlights on the glass that stay with the light (not with the turning ampoule): where there is bare glass, head and shoulder
function ampRefl(){const g=new T.Group();scene.add(g);const st2=(x,r,y0,y1,w,o)=>{const p=mesh(new T.PlaneGeometry(w,y1-y0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),g,8);p.position.set(x,(y0+y1)/2,Math.sqrt(Math.max(0,r*r-x*x))+.02);return p;};
  st2(-.5,.75,3.9,4.2,.07,.55);st2(-.5,.75,.1,.55,.06,.4);st2(.56,.75,3.9,4.15,.035,.3);g.userData.hd=[st2(-.22,.41,AMP_NECK+.75,AMP_NECK+2.05,.055,.5),st2(-.3,.52,AMP_NECK+.25,AMP_NECK+.62,.045,.4),st2(.24,.41,AMP_NECK+.9,AMP_NECK+1.8,.025,.25)];return g;}
function amp(){const o=new T.Group(),gl=glassy(0xbdd3d1,.06,.88);
  mesh(lathe(AMP_OUT.concat([[.43,AMP_NECK+.03]]),64),gl,o,4);mesh(lathe(AMP_OUT.slice(4,-1).map(([r,y])=>[r-.04,y]),48),glassy(0xbdd3d1,.02,.45),o,4);
  mesh(new T.TorusGeometry(.415,.022,8,40),glassy(0xe6f0f2,.4,1),o,5).position.y=AMP_NECK+.02;o.children[o.children.length-1].rotation.x=Math.PI/2;
  const plane=new T.Plane(new T.Vector3(0,-1,0),0),lm=wet(TXA,.8);lm.clippingPlanes=[plane];mesh(lathe(AMP_IN,48),lm,o,2);
  const top=new T.Group();scene.add(top);mesh(new T.CircleGeometry(1,40),clear(0xf4faff,.6),top,3);mesh(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({color:0x7d9bb8,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}),top,3);top.rotation.x=-Math.PI/2;
  // the label wraps most of the way round; the bare strip faces you so the level can be followed while drawing
  const lb=mesh(new T.CylinderGeometry(AMP_R+.008,AMP_R+.008,AMP_LH,96,1,true,-.6*Math.PI,.72*2*Math.PI),std(0xffffff,{map:ampLabel(),roughness:.6,alphaTest:.5}),o,5);lb.position.y=AMP_LY;lb.rotation.y=YAW-1.12*Math.PI;
  o.userData={lm,plane,top,tip:new T.Vector3(.48,.75,0),neck:new T.Vector3(0,AMP_NECK+.03,0),frame:[[1,-.2],[-1,-.2],[1,5.1],[-1,5.1]]};return o;}
// kidney basin, yellow plastic
function basin(){const o=new T.Group();const g=lathe([[0,-3],[3.4,-2.9],[4.4,-2.3],[4.9,-.7],[5.15,0],[5.5,.14],[5.55,.24],[5.25,.2]],64),p=g.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);const r=Math.hypot(x,z);if(z<0)z+=1.9*(r/5.5)*Math.exp(-((x/2.7)**2))*Math.min(1,-z/1.2);p.setXYZ(i,x*1.8,p.getY(i),z*.95);}
  g.computeVertexNormals();mesh(g,std(0xf3c400,{roughness:.42,side:T.DoubleSide}),o);
  const pm=new T.MeshPhysicalMaterial({color:WATER,transparent:true,opacity:.42,roughness:.04,clearcoat:1,depthWrite:false});const pud=mesh(new T.CircleGeometry(1,40),pm,o,2);pud.rotation.x=-Math.PI/2;pud.position.y=-2.93;
  const str=mesh(new T.CylinderGeometry(.045,.06,1,10),wet(WATER,.1),scene,3);str.visible=false;
  o.userData={pud,pm,str,frame:[[-6.5,.4],[6.5,.4],[-5,-3.2],[5,-3.2]]};return o;}
/* ---------- placing the scene for a source ---------- */
// rig angle: the needle points along -x turned by this angle (0 = left). Phones: needle up for the bag, down for the ampoule and basin.
const ANG={bag:[0,-90],a:[40,90],basin:[35,90]},PITCH={bag:.15,a:.22,basin:.5},
  REACH={bag:LB+4,a:LB+4,basin:LB+4}; // the whole syringe, thumb press included, stays in frame at every source
const rot=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return [x*c-y*s,x*s+y*c];};
function pose(at){const k=at==="bag"?"bag":at==="basin"?"basin":"a";vertOn=vert();cur=at;
  for(const n in S3){S3[n].visible=false;if(S3[n].userData.top)S3[n].userData.top.visible=false;if(S3[n].userData.str)S3[n].userData.str.visible=false;}
  const o=S3[k]||(S3[k]=k==="bag"?bag():k==="a"?amp():basin());if(!o.parent)scene.add(o);o.visible=true;
  const th=ANG[k][vertOn?1:0]*Math.PI/180;rig.rotation.z=th;bk=[Math.cos(th),Math.sin(th)];if(at!==lastAt){lastAt=at;ins=calm()?1:0;}insT=1;const [tx,ty]=rot(TIP,0,th);
  pit=PITCH[k];pts=[];const sp=(x,y)=>{const [a,b]=rot(x,y,th);pts.push(new T.Vector3(a,b,0));},rx=REACH[k],fw=rx>LB?RO*2.3:RO+.3;sp(TIP,0);sp(rx,fw);sp(rx,-fw);sp(-2,RO+.4);sp(-2,-RO-.4);
  if(k==="basin"){o.rotation.z=0;o.position.set(tx+(vertOn?0:-1.2),ty-3.4,0);o.userData.frame.forEach(([x,y])=>pts.push(new T.Vector3(o.position.x+x,o.position.y+y,0)));}
  else{const t=o.userData.tip,nk=o.userData.neck,phi=k==="bag"?th+Math.PI/2:th-Math.atan2(nk.y-t.y,nk.x-t.x),[ax,ay]=rot(t.x,t.y,phi);o.rotation.z=phi;o.position.set(tx-ax,ty-ay,0);
    o.userData.frame.forEach(([x,y])=>{const [a,b]=rot(x,y,phi);pts.push(new T.Vector3(o.position.x+a,o.position.y+b,0));});
    if(k==="a")o.userData.tilt=Math.abs(phi);}
  fit();}
function fit(){if(!pts.length)return;const yw=mode==="bench"?(vertOn?0:-.06):YAW,dir=new T.Vector3(Math.sin(yw)*Math.cos(pit),Math.sin(pit),Math.cos(yw)*Math.cos(pit)),c=new T.Vector3();pts.forEach(p=>c.add(p));c.divideScalar(pts.length);
  cam.position.copy(c).addScaledVector(dir,200);cam.lookAt(c);cam.updateMatrixWorld();const inv=cam.matrixWorldInverse;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  pts.forEach(p=>{const q=p.clone().applyMatrix4(inv);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);});
  const tn=Math.tan(cam.fov*Math.PI/360),w=(x1-x0)*1.06,h=(y1-y0)*1.1,D=Math.max(h/2/tn,w/2/(tn*cam.aspect));
  const rt=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
  base={t:c.clone().addScaledVector(rt,(x0+x1)/2).addScaledVector(up,(y0+y1)/2),d:D,dir};}
/* ---------- state → scene ---------- */
function sync(s){st=s;if(state!=="ready"||mode==="bench")return;const at=s.syr.at;if(!at||at==="tap")return;if(at!==cur||vertOn!==vert())pose(at);
  const v=wbV(s.syr),x=v*ML;P3.pl.position.x=x-.05;P3.fl.visible=v>.02;P3.fl.scale.x=Math.max(x,.001);P3.nz.visible=v>.02;P3.flM.color.copy(mix(s.syr));
  const g=P.txMode==="guided"&&s.hint>=2?wbTargetV(s):null;P3.tg.visible=g!=null;if(g!=null)P3.tg.position.x=g*ML;
  if(at==="bag"){const o=S3.bag,u=o.userData,b=s.bag,bv=b.nss+b.txa;u.sq.scale.z=.62+.38*Math.min(1,bv/100);u.vol=bv;
    u.lm.color.copy(s.mixed?mix(b):new T.Color(WATER));u.puffs.forEach(p=>p.material.opacity=s.mixed?0:Math.min(s.peek?.85:.5,b.txa*(s.peek?.1:.06)));}
  else if(at==="basin"){const u=S3.basin.userData,b=s.basin,bv=b.nss+b.txa;u.pud.visible=bv>.05;const r=Math.min(4.5,.8+Math.sqrt(bv)*.7);u.pud.scale.set(r*1.5,r*.62,1);const ft=bv>.01?b.txa/bv:0;u.pm.color.copy(new T.Color(WATER).lerp(new T.Color(0x7a52e8),ft));u.pm.opacity=.42+.45*ft;}
  else{const u=S3.a.userData;u.vol=s.amps[+at[1]].txa;}
  level();}
// fluid surfaces stay level: bag and ampoule
function level(){const v=new T.Vector3();
  if(cur==="bag"){const o=S3.bag,u=o.userData,a=o.rotation.z,f=Math.min(1,(u.vol||0)/128),ext=Math.abs(Math.cos(a))*BH*.96+Math.abs(Math.sin(a))*BW*.95;o.updateMatrixWorld();
    u.plane.constant=o.position.y+(f-.5)*ext;}
  else if(cur&&cur[0]==="a"){const o=S3.a,u=o.userData,t=u.tilt||0,h=.07+(u.vol||0)/5*AMP_FILL;o.updateMatrixWorld();v.set(0,h,0);o.localToWorld(v);
    u.plane.constant=v.y;u.top.visible=(u.vol||0)>.04;u.top.position.copy(v);u.top.scale.set(.775/Math.cos(t),.775,1);}}
/* ---------- mounting ---------- */
// mode: draw (syringe in a source) | mix (turning the bag) | dq (double-check) | snap (opening the ampoule)
let mode="draw",lastAt=null,ins=1,insT=1,bk=[1,0],outCb=null,ray=null;const M3={},Q3={},N3={};
function mount(stg,s,m="draw"){if(state!=="ready")return;host=stg.querySelector(".wd3");if(!host)return;st=s;host.insertBefore(cv,host.firstChild);if(!ray)ray=new T.Raycaster();
  const fresh=m!==mode||!raf;mode=m;show();if(ro)ro.disconnect();ro=new ResizeObserver(size);ro.observe(host);
  if(m==="draw"){if(cfly&&cfly.dir==="in")B3.back=cfly.z;cfly=null;cur=null;size();sync(s);zoomBtn();}else if(m==="bench"){if(cfly&&cfly.dir==="in"&&!cfly.cb)cfly=null;const bk=B3.back;B3.back=null;benchPose();size();if(bk&&FLY[bk]&&!calm())cfly={dir:"out",z:bk,t0:performance.now(),dur:480,c:flyClose(bk)};}else{(m==="mix"?poseMix:m==="dq"?poseDq:poseSnap)(fresh);size();wire(stg);}
  if(typeof txRumble==="function")txRumble(true);if(!raf){last=0;raf=requestAnimationFrame(loop);}}
function show(){rig.visible=mode==="draw";if(B3.g)B3.g.visible=mode==="bench";
  if(mode!=="draw")for(const n in S3){const u=S3[n].userData;S3[n].visible=false;if(u.top)u.top.visible=false;if(u.str)u.str.visible=false;}
  if(M3.g)M3.g.visible=mode==="mix";if(Q3.o)Q3.o.visible=Q3.h.visible=mode==="dq";if(N3.o)N3.o.visible=N3.h.visible=mode==="snap";}
function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();try{cabinBake(w,h);}catch(e){}if(mode==="bench")benchPose();else fit();}
const frame=(c)=>{pts=c.map(([x,y])=>new T.Vector3(x,y,0));fit();};
function loop(t){raf=0;if(!cv.isConnected||state!=="ready"){lastAt=null;outCb=null;if(typeof txRumble==="function")txRumble(false);return;}raf=requestAnimationFrame(loop);const rdt=last?Math.min(.25,(t-last)/1000):.016,dt=Math.min(.05,rdt);last=t;
  const f=calm()?1:1-Math.exp(-dt*10);
  if(mode==="draw"){zoom+=(zt-zoom)*f;
    // the needle slides in when the syringe arrives and out before it leaves
    ins=calm()?insT:insT>ins?Math.min(insT,ins+rdt/.3):Math.max(insT,ins-rdt/.3);rig.position.set(bk[0]*(1-ins)*3.4,bk[1]*(1-ins)*3.4,0);
    if(outCb&&ins<=0){const c=outCb;outCb=null;c();return;}
    if(base){const sw=new T.Vector3(P3.pl.position.x,0,0);P3.s.localToWorld(sw);const k=Math.max(0,Math.min(1,(zoom-1)/1.3)),tg=base.t.clone().lerp(sw,k);
      cam.position.copy(tg).addScaledVector(base.dir,base.d/zoom);cam.lookAt(tg);}
    flowT-=dt;if(S3.basin){const u=S3.basin.userData,on=cur==="basin"&&flowT>0;u.str.visible=on;
      if(on){const tp=new T.Vector3(TIP,0,0);P3.s.localToWorld(tp);const y1=S3.basin.position.y-2.9,hh=tp.y-y1;u.str.scale.y=hh;u.str.position.set(tp.x,(tp.y+y1)/2,0);u.str.rotation.z=calm()?0:Math.sin(t/60)*.015;}}
    if(cur==="bag"&&!calm())S3.bag.userData.puffs.forEach(p=>{const u=p.userData;p.position.x=u.x+Math.sin(t/1400+u.p)*.25;p.position.y=u.y+Math.sin(t/1700+u.p*2)*.3;});}
  else{const dz=dockZ();if(dz){if(!cfly&&!pull&&!outCb)insT=demoIns(t);const was=ins;ins=calm()?insT:insT>ins?Math.min(insT,ins+rdt/.35):Math.max(insT,ins-rdt/.3);
      if(was<.5&&ins>=.5&&!demoT&&dz!=="basin"&&typeof txSound==="function")txSound("click");flowT-=dt;
      if(outCb&&ins<=0){const c=outCb;outCb=null;c();return;}}
    if(base){if(mode==="bench"&&cfly)flyCam();else if(dz)dockCam(dz,f);else{cam.position.copy(base.t).addScaledVector(base.dir,base.d);cam.lookAt(base.t);}}
    if(mode==="mix")mixStep(rdt,t);else if(mode==="dq")dqStep(dt);else if(mode==="bench")benchStep(dt,t);else snapStep(dt,rdt);}
  if(mode==="bench")shadeStep();R.render(scene,cam);if(mode==="draw"||dockZ())tag();if(mode==="bench")cues();
  // slow devices: first a lower pixel ratio, then plain see-through fluid
  if(tier<2&&!document.hidden){slow=slow*.97+dt*.03;if(++seen>90&&slow>.04){seen=0;slow=.02;tier++;if(tier===1)R.setPixelRatio(1);else{lite=true;scene.traverse(o=>{if(o.material&&o.material.transmission)thin(o.material);});}size();}}}
/* taking the syringe off by hand: grab the barrel or hub (in front of the stopper) and pull along the axis; the plunger stays a plunger */
let pull=null;
function grab(e){if(!(mode==="draw"||dockZ())||!ray)return "plunger";const r=cv.getBoundingClientRect(),so=SO(),pl=PL();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const hs=ray.intersectObject(so,true).filter(h=>h.object!==P3.tg&&h.object!==B3.tg&&vis(h.object));if(!hs.length)return mode==="bench"?"none":"plunger";
  let o=hs[0].object;while(o&&o!==so){if(o.userData.grab)return o.userData.grab;if(o===pl)return "plunger";o=o.parent;}
  // where the finger falls along the syringe axis (closest point of the pointer ray to the axis): within the stopper = plunger
  const A=so.localToWorld(new T.Vector3()),u=so.localToWorld(new T.Vector3(1,0,0)).sub(A).normalize(),d=ray.ray.direction,w0=ray.ray.origin.clone().sub(A),b=u.dot(d),den=1-b*b,x=den>1e-6?(u.dot(w0)-b*d.dot(w0))/den:so.worldToLocal(hs[0].point.clone()).x;
  // nothing left to do here: the stopper inside the barrel counts as the barrel, so only the rod still moves the plunger
  if(mode==="bench"&&wbTake(st)==="done"&&x<LB-.3)return "syringe";return Math.abs(x-pl.position.x-.4)<.9?"plunger":"syringe";}
function scr(v){const p=v.clone().project(cam),r=cv.getBoundingClientRect();return [r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height];}
function pullStart(e){const A=new T.Vector3(0,0,0),B=new T.Vector3(10*ML,0,0),so=SO();so.localToWorld(A);so.localToWorld(B);const [ax,ay]=scr(A),[bx,by]=scr(B);
  pull={ax,ay,dx:bx-ax,dy:by-ay};pull.p0=pproj(e);const dz=dockZ();
  // on the bench the needle needs a deliberate pull: its depth, and at least ~70 px on screen, so a small slip does not take the syringe off
  pull.need=dz?Math.max(1.6,DEP[dz],70/(Math.hypot(pull.dx,pull.dy)/(10*ML)||1)):3.4;pull.sx=e.clientX;pull.sy=e.clientY;pull.pc=Math.hypot(pull.dx,pull.dy)/(10*ML)||1;}
const pproj=e=>((e.clientX-pull.ax)*pull.dx+(e.clientY-pull.ay)*pull.dy)/(pull.dx*pull.dx+pull.dy*pull.dy||1)*10*ML;
function pullMove(e){if(!pull)return false;const dz=dockZ();const cm=pproj(e)-pull.p0,far=Math.hypot(e.clientX-pull.sx,e.clientY-pull.sy);let q=cm/pull.need;
  // any direction takes it off (90 px), except pushing it further in
  if(dz&&(dz==="basin"||cm*pull.pc>-.5*far))q=Math.max(q,far/90);ins=insT=Math.max(0,Math.min(1,1-q));if(ins<=.06){pull=null;return true;}return false;}
function pullEnd(){pull=null;insT=1;}
function leave(cb){ins=insT=0;lastAt=null;if(mode==="bench"){cb();return;}const w=cv.closest(".wd");if(w)w.classList.add("wd-leave");setTimeout(cb,calm()?0:170);}
function out(cb){if(!(mode==="draw"||dockZ())||calm()||!raf||!cv.isConnected){cb();return;}if(outCb)return;outCb=cb;insT=0;}
// guided reading tag beside the stopper (hidden in the Solo Run)
function tag(){const el=document.getElementById("wd3Tag");if(!el||!st)return;if(typeof wbHideRead==="function"?wbHideRead():P.l&&P.l.txRun){el.hidden=true;return;}
  const p=new T.Vector3(PL().position.x,RO+1.25,0);SO().localToWorld(p);p.project(cam);const w=host.clientWidth,h=host.clientHeight;
  el.hidden=false;el.textContent=wbMl(wbV(st.syr))+" mL";el.style.transform=`translate(${(p.x+1)/2*w}px,${(1-p.y)/2*h}px) translate(-50%,-50%)`;}
// cue chips: placed beside the syringe, the arrow along its axis (towards the plunger end = pulling out / drawing)
function cue(id,x,side){const el=document.getElementById(id);if(!el)return;const so=SO(),a=so.localToWorld(new T.Vector3(x,side,0)),b=so.localToWorld(new T.Vector3(x+2,side,0));a.project(cam);b.project(cam);
  const w=host.clientWidth,h=host.clientHeight,ay=(1-a.y)/2*h,ax0=(a.x+1)/2*w,ang=Math.atan2((1-b.y)/2*h-ay,(b.x+1)/2*w-ax0),hw=(el.offsetWidth||120)/2+6,so0=so.localToWorld(new T.Vector3(x,0,0)).project(cam),ox=ax0-(so0.x+1)/2*w,oy=ay-(1-so0.y)/2*h,ol=Math.hypot(ox,oy)||1,out=id==="cueOut",bx=out?ax0+ox/ol*(hw-8):ax0,by=out?ay+oy/ol*((el.offsetHeight||30)/2+2):ay,ax=Math.max(hw,Math.min(w-hw,bx));el.hidden=ax0<-20||ax0>w+20||ay<14||ay>h-14;
  el.style.transform=`translate(${ax}px,${by}px) translate(-50%,-50%)`;el.style.setProperty("--a",ang+"rad");}
// a hand shows how the syringe comes off: it holds the barrel, slides it part of the way out and lets it back; every 4.5 s until the learner touches the screen
let demoT=0;const DM=4500;function demo(on){if(!on||calm()&&!demoT){demoT=0;return;}if(!demoT)demoT=performance.now();}
const demoK=t=>demoT?(t-demoT)%DM/1000:-1,sm01=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
function demoIns(){const k=demoK(performance.now());return k<0?1:1-.62*(sm01((k-.8)/1)-sm01((k-2.5)/.6));}
function demoHand(dz){const el=document.getElementById("cueHand");if(!el)return;const k=demoK(performance.now());if(k<0||!dz){el.hidden=true;return;}
  const so=SO(),p=q=>{const v=so.localToWorld(new T.Vector3(q,0,0)).project(cam);return [(v.x+1)/2*host.clientWidth,(1-v.y)/2*host.clientHeight];},a=p(LB*.6),b=p(LB*.6+3),len=Math.hypot(b[0]-a[0],b[1]-a[1])/3;let r=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;if(Math.cos(r)<0)r+=Math.PI;
  const w=len*11.5;el.hidden=false;el.style.width=w+"px";el.style.opacity=.92*Math.min(sm01(k/.45),1-sm01((k-2.3)/.4));el.style.transform=`translate(${a[0]}px,${a[1]}px) rotate(${r}rad) translate(-29%,-46%)`;}
// the edges of the barrel glow (the scale and the fluid keep their look) while the hint to take the syringe off is showing
function outGlow(dz,t){const w=host.closest?host.closest(".wb3"):null,on=dz&&w&&document.getElementById("cueOut")&&!w.classList.contains("grab-out")&&(w.classList.contains("cue-on")||w.classList.contains("cue-stuck"));
  if(!B3.og){if(!on)return;B3.og=mesh(new T.CylinderGeometry(RO+.16,RO+.16,LB-.5,40,1,true),new T.ShaderMaterial({uniforms:{o:{value:0}},transparent:true,depthWrite:false,depthTest:false,vertexShader:"varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}",fragmentShader:"uniform float o;varying vec3 n,v;void main(){float r=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(1.,.76,.1,o*smoothstep(.45,.95,r));}"}),B3.sy,8);B3.og.geometry.rotateZ(Math.PI/2);B3.og.position.x=LB/2;B3.og.raycast=()=>{};}
  B3.og.visible=!!on;if(on)B3.og.material.uniforms.o.value=calm()?.85:.7+.3*Math.sin(t/260);}
function cues(){if(!B3.sy)return;const dz=dockZ(),px=B3.pl.position.x;outGlow(dz,performance.now());demoHand(dz);if(dz){cue("cueOut",LB*.2,-(RO+.9));cue("cuePl",px+14.6,0);}else if(B3.sy.visible)cue("cueMove",5,-(RO+2.4));}
// pointer → mL along the syringe axis on screen, so the stopper follows the finger 1:1 at any angle or zoom
function ml(e){const r=cv.getBoundingClientRect(),A=new T.Vector3(0,0,0),B=new T.Vector3(10*ML,0,0),so=SO();so.localToWorld(A);so.localToWorld(B);A.project(cam);B.project(cam);
  const ax=(A.x+1)/2*r.width,ay=(1-A.y)/2*r.height,bx=(B.x+1)/2*r.width,by=(1-B.y)/2*r.height,dx=bx-ax,dy=by-ay,px=e.clientX-r.left-ax,py=e.clientY-r.top-ay;
  return (px*dx+py*dy)/(dx*dx+dy*dy||1)*10;}
function zoomBtn(){const b=document.querySelector('[data-tr="wzoom"]');if(b){b.setAttribute("aria-pressed",zt>1);b.textContent=zt>1?"Zoom out":"Zoom in";}}
const close3=()=>{st.mix3=false;st.snap3=false;drawPlayer(wbFoc(st));};
/* ---------- mixing: the bag on its hook, turned side to side (same rule as the tray: past 25° to alternate sides counts a turn, past 90° is shaking) ---------- */
function mixBuild(){const g=new T.Group(),pv=new T.Group(),b=bag(),steel=std(0xd5dde0,{metalness:.9,roughness:.25});g.add(pv);pv.position.y=BH/2+.55;b.position.y=-(BH/2+.55);pv.add(b);
  mesh(new T.TorusGeometry(.42,.07,8,28),steel,pv).position.y=.1;mesh(new T.CylinderGeometry(.07,.07,6,10),steel,g).position.y=pv.position.y+3.5;
  const lab=tex(640,400,(q,w,h)=>{q.fillStyle="#fff";q.fillRect(0,0,w,h);q.strokeStyle="#0B2A55";q.lineWidth=8;q.strokeRect(4,4,w-8,h-8);q.fillStyle="#0B2A55";q.fillRect(0,0,w,74);
    q.fillStyle="#fff";q.font="700 40px system-ui,sans-serif";q.fillText("Medication added",24,50);q.fillStyle="#15171a";q.font="700 50px system-ui,sans-serif";q.fillText("Tranexamic acid",24,150);
    q.font="600 44px system-ui,sans-serif";q.fillText("1 g in 100 mL",24,222);q.fillText("10 mg/mL",24,290);q.fillStyle="rgba(20,30,50,.5)";q.fillRect(24,330,380,10);});
  const stk=mesh(new T.PlaneGeometry(4.4,2.75),std(0xffffff,{map:lab,roughness:.6}),b,6);stk.position.set(0,-3.7,1.64);stk.renderOrder=7;stk.visible=false;
  b.userData.puffs.forEach((p,i)=>{p.userData.tx=Math.sin(i*12.9)*.5*BW*.75;p.userData.ty=Math.cos(i*7.3)*.42*BH*.75;});const ring=tex(64,64,q=>{q.fillStyle="rgba(255,255,255,.55)";q.beginPath();q.arc(32,32,25,0,7);q.fill();q.strokeStyle="rgba(90,120,150,.85)";q.lineWidth=3;q.beginPath();q.arc(32,32,25,0,7);q.stroke();q.fillStyle="#fff";q.beginPath();q.arc(23,22,6,0,7);q.fill();});
  const fr=[];for(let i=0;i<60;i++){const p=new T.Sprite(new T.SpriteMaterial({map:ring,transparent:true,opacity:0,depthWrite:false,depthTest:false}));p.renderOrder=9;p.userData={u:Math.sin(i*91.7)*.5,r:(i*.618)%1,top:i<38};p.scale.setScalar(i<38?.32+(i%5)*.1:.2+(i%3)*.1);g.add(p);fr.push(p);}
  scene.add(g);return {g,pv,b,stk,fr};}
function poseMix(fresh){if(!M3.g)Object.assign(M3,mixBuild());M3.g.visible=true;M3.stk.visible=!!st.labeled;if(fresh){M3.fired=false;M3.froth=null;M3.fr.forEach(p=>p.material.opacity=0);M3.ang=0;M3.tg=0;M3.side=0;M3.sp=st.mixed?1:st.turns/3;M3.drag=null;}M3.done=!!st.mixed;
  pit=.1;frame([[-BW/2-4.5,-BH/2-3.4],[BW/2+4.5,-BH/2-3.4],[-BW/2-4.5,BH/2+2.2],[BW/2+4.5,BH/2+2.2]]);}
function mixStep(dt,t){const m=M3,f=calm()?1:1-Math.exp(-dt*7);m.ang=m.drag?m.tg:m.ang+(m.tg-m.ang)*f;if(m.back&&Math.abs(m.ang)>34){m.back=false;m.tg=0;}m.pv.rotation.z=m.ang*Math.PI/180;
  if(!m.done){const a=m.ang;if(Math.abs(a)>90){m.done=true;m.drag=null;m.tg=0;m.froth=0;st.lock=true;txSound("slosh");setTimeout(()=>txSound("slosh"),160);}
    const sd=a>25?1:a<-25?-1:0;if(sd&&sd!==m.side){m.side=sd;wbTurn(st,false);const el=document.getElementById("m3Turns");if(el)el.textContent=st.mixed?"Mixed":`Turns ${st.turns} of 3`;
      if(st.msg&&!st.msg.ok){m.done=true;close3();return;}if(st.mixed){m.done=true;setTimeout(()=>{if(st.mix3){st.mix3=false;drawPlayer(wbFoc(st));}},1200);}}}
  const want=st.mixed?1:st.turns/3;m.sp+=(want-m.sp)*Math.min(1,dt*1.6);const u=m.b.userData,bv=st.bag.nss+st.bag.txa;
  u.puffs.forEach(p=>{const q=p.userData,k=m.sp,w=calm()?0:1;p.position.x=q.x+(q.tx-q.x)*k+w*Math.sin(t/1400+q.p)*.25;p.position.y=q.y+(q.ty-q.y)*k+w*Math.sin(t/1700+q.p*2)*.3;p.material.opacity=Math.min(.5,st.bag.txa*.06)*(1-k*.8);});
  u.lm.color.copy(new T.Color(WATER).lerp(new T.Color(TXA),m.sp*.7));
  if(m.froth!=null){m.froth+=dt;const k=Math.min(1,m.froth/.35),a=m.pv.rotation.z,L=BH/2+.55,cx=m.pv.position.x+Math.sin(a)*L,sy=u.plane.constant;
    m.fr.forEach(p=>{const q=p.userData,w=BW*.4*Math.abs(Math.cos(a)),rise=(q.r+m.froth*.9)%1;p.position.set(cx+q.u*2*w,q.top?sy-.15+q.r*.7:sy-6+rise*5.8,1.2);p.material.opacity=k*(q.top?1:.75);});
    if(m.froth>(calm()?.5:1.1)&&!m.fired){m.fired=true;st.lock=false;wbTurn(st,true);close3();}}u.sq.scale.z=.62+.38*Math.min(1,bv/100);
  const a=m.pv.rotation.z,L=BH/2+.55,cy=m.pv.position.y-Math.cos(a)*L,fr=Math.min(1,bv/128),ext=Math.abs(Math.cos(a))*BH*.96+Math.abs(Math.sin(a))*BW*.95;u.plane.constant=cy+(fr-.5)*ext;}
function tilt(dir){if(mode!=="mix"||M3.drag)return;M3.tg=dir*40;M3.back=true;}
/* ---------- intact ampoule: double-check (turn it, tap name, concentration, fluid, expiry on the back) and snapping it open ---------- */
function ampFull(){const o=new T.Group(),gl=glassy(0xbdd3d1,.06,.88),top=new T.Group();
  mesh(lathe(AMP_OUT,64),gl,o,4);mesh(lathe(AMP_OUT.slice(4,-1).map(([r,y])=>[r-.04,y]),48),glassy(0xbdd3d1,.02,.45),o,4);
  mesh(lathe(AMP_HEAD,48),gl,top,4);top.position.y=AMP_NECK;o.add(top);
  // a few drops caught in the head, as there often are
  [[.18,.42,.1,.13],[-.2,.55,.05,.08],[.05,.3,-.22,.1]].forEach(([x,y,z,r])=>{const d=mesh(new T.SphereGeometry(r,12,8),wet(TXA,.4),top,3);d.position.set(x,y,z);d.scale.y=.7;});
  const brk=mesh(new T.TorusGeometry(.415,.022,8,40),glassy(0xe6f0f2,.4,1),o,5);brk.rotation.x=Math.PI/2;brk.position.y=AMP_NECK+.01;brk.visible=false;
  const fl=mesh(lathe(AMP_IN.slice(0,5).concat([[.71,AMP_FILL],[0,AMP_FILL]]),48),wet(TXA,.8),o,2);
  const sf=mesh(new T.CircleGeometry(.71,40),clear(0xf4faff,.55),o,3);sf.rotation.x=-Math.PI/2;sf.position.y=AMP_FILL;
  const label=mesh(new T.CylinderGeometry(AMP_R+.008,AMP_R+.008,AMP_LH,96,1,true,-.6*Math.PI,2*Math.PI),std(0xffffff,{map:ampLabel(),roughness:.6,alphaTest:.5}),o,5);label.position.y=AMP_LY;
  const pt=new T.Group();o.add(pt);pt.visible=false;mesh(lathe([[0,.2],[.66,.2],[.66,AMP_FILL-.05],[0,AMP_FILL-.05]],32),new T.MeshBasicMaterial({color:0xf2f0e6,transparent:true,opacity:.28,depthWrite:false}),pt,2);
  const pm=new T.MeshStandardMaterial({color:0xfaf7ea,roughness:.9});for(let i=0;i<26;i++){const a=i*2.39,r=.12+.5*((i*37)%11)/11,y=.35+(AMP_FILL-.6)*((i*53)%17)/17,p=mesh(new T.IcosahedronGeometry(.025+.03*((i*7)%5)/5,0),pm,pt,3);p.position.set(Math.cos(a)*r,y,Math.sin(a)*r);p.rotation.set(i,i*2,0);}
  scene.add(o);return {o,top,label,fl,sf,brk,pt};}
// dress an intact ampoule as ampoule a of the tray (its expiry, and particles if it has them)
function ampDress(q,a){if(!q||!a)return;const m=ampLabel(a.exp);if(q.label.material.map!==m){q.label.material.map=m;q.label.material.needsUpdate=true;}q.pt.visible=a.bad==="clar"&&a.txa>.05;}
function poseDq(fresh){if(!Q3.o){Object.assign(Q3,ampFull(),{ry:YAW,v:0,h:handDq()});Q3.o.rotation.order="ZYX";Q3.rf=ampRefl();Q3.rf.rotation.z=.08;Q3.h.add(Q3.rf);}Q3.h.visible=true;Q3.o.visible=true;
  // a new ampoule in the colleague's hand starts facing you again
  {const i=typeof wbDqI==="function"?wbDqI(st):0,a=st.amps[i],key=i+"|"+a.exp+"|"+a.bad;ampDress(Q3,a);if(Q3.key!==key){Q3.key=key;Q3.ry=YAW;fresh=true;}}if(fresh){Q3.v=0;Q3.drag=null;}Q3.o.rotation.set(0,Q3.ry,.08);
  pit=.06;frame([[-2.6,-.3],[2.6,-.3],[-2.6,7.6],[2.6,7.6]]);}
function dqStep(dt){if(!Q3.drag){Q3.ry+=Q3.v*dt;Q3.v*=Math.exp(-dt*3);}Q3.o.rotation.y=Q3.ry;}
function tapDq(e){const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const h=ray.intersectObject(Q3.o,true)[0];if(!h)return;let k="clarity";
  if(h.object===Q3.label&&h.uv){const u=h.uv.x,v=h.uv.y;if(u>.08&&u<.52){if(v>.74||(v>.57&&v<.665))k="name";else if(v>.665)k="strength";else return;}else if(u>=AMP_WIN[0]&&u<=AMP_WIN[1])k="clarity";else if(u>.66||u<.02)k="expiry";else return;}
  st.chk=st.chk||{};if(!st.chk[k]){st.chk[k]=true;txSound("click");}drawPlayer(".w3-stage");}
function poseSnap(fresh){if(!N3.o){Object.assign(N3,ampFull(),{h:handSnap()});N3.rf=ampRefl();N3.h.add(N3.rf);}N3.h.visible=true;N3.rf.userData.hd.forEach(p=>p.visible=true);N3.brk.visible=false;N3.o.visible=true;N3.o.rotation.set(0,YAW,0);N3.i=wbSnapI(st);
  if(fresh||!N3.fly){N3.top.position.set(0,AMP_NECK,0);N3.top.rotation.set(0,0,0);if(N3.h.userData.hh)N3.h.userData.hh.position.set(0,AMP_NECK,0);N3.top.visible=true;N3.hold=0;N3.holding=false;N3.fly=null;}
  pit=.08;frame(typeof SNAP_HANDS==="undefined"?[[-3.4,-1.0],[3.4,-1.0],[-3.4,8.5],[3.4,8.5]]:[[-3.6,-1.7],[3.6,-1.7],[-3.6,9.6],[3.6,9.6]]);}
function snapStep(dt,rdt){const n=N3;
  // the upper hand carries the broken top away
  if(n.fly&&typeof SNAP_HANDS!=="undefined"){n.fly.t+=rdt;const k=1-Math.pow(1-Math.min(1,n.fly.t/.6),3),hh=n.h.userData.hh;for(const o of [hh,n.top]){o.position.set(1.7*k,AMP_NECK+.9*k,0);o.rotation.z=-.24-.16*k;}}
  else if(n.fly){n.fly.t+=rdt;n.top.position.x+=n.fly.vx*dt;n.top.position.y+=n.fly.vy*dt;n.fly.vy-=34*dt;n.top.rotation.z-=dt*8;}
  if(n.fly){
    if(n.fly.t>.8){n.fly=null;n.top.visible=false;if(st.amps.some(a=>!a.open)){st.snapI=null;drawPlayer(".w3-stage");}else{st.snap3=false;drawPlayer(wbFoc(st));}}return;}
  n.hold=n.holding?(performance.now()-n.t0)/1000:Math.max(0,n.hold-dt*3);n.top.rotation.z=-Math.min(1,n.hold/.65)*.24;if(n.h.userData.hh)n.h.userData.hh.rotation.z=n.top.rotation.z;if(n.hold>=.65)snapNow();}
function snapNow(){const n=N3;if(mode!=="snap"||n.fly||n.i<0)return;n.holding=false;n.hold=0;wbSnap(st,n.i);if(st.msg&&!st.msg.ok){close3();return;}n.fly={t:0,vx:calm()?0:9,vy:calm()?0:7};n.brk.visible=true;n.rf.userData.hd.forEach(p=>p.visible=false);if(calm())n.fly.t=.79;}
/* ---------- pointer and keys for the mix, dq and snap windows ---------- */
function wire(stg){
  stg.addEventListener("pointerdown",e=>{if(e.button>0||st.lock)return;try{stg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();
    if(mode==="mix"){M3.drag={x:e.clientX,a0:M3.tg};stg.classList.add("grab");}
    else if(mode==="dq"){Q3.drag={x0:e.clientX,y0:e.clientY,ry0:Q3.ry,lx:e.clientX,lt:performance.now(),moved:0};Q3.v=0;stg.classList.add("grab");}
    else if(mode==="snap"&&!N3.fly){N3.holding=true;N3.t0=performance.now()-N3.hold*1000;}});
  stg.addEventListener("pointermove",e=>{
    if(mode==="mix"&&M3.drag)M3.tg=Math.max(-120,Math.min(120,M3.drag.a0+(e.clientX-M3.drag.x)*.3));
    else if(mode==="dq"&&Q3.drag){const d=Q3.drag,now=performance.now();d.moved=Math.max(d.moved,Math.hypot(e.clientX-d.x0,e.clientY-d.y0));Q3.ry=d.ry0+(e.clientX-d.x0)*.012;
      Q3.v=(e.clientX-d.lx)*.012/Math.max(.008,(now-d.lt)/1000);d.lx=e.clientX;d.lt=now;}});
  const up=e=>{stg.classList.remove("grab");if(mode==="mix"&&M3.drag){M3.drag=null;M3.tg=0;}
    else if(mode==="dq"&&Q3.drag){const d=Q3.drag;Q3.drag=null;if(d.moved<6){Q3.v=0;tapDq(e);}}else if(mode==="snap")N3.holding=false;};
  stg.addEventListener("pointerup",up);stg.addEventListener("pointercancel",up);
  stg.addEventListener("keydown",e=>{const k=e.key,lr=k==="ArrowLeft"||k==="ArrowRight";
    if(mode==="mix"&&lr){e.preventDefault();tilt(k==="ArrowRight"?1:-1);}
    else if(mode==="dq"&&lr){e.preventDefault();Q3.v=(k==="ArrowRight"?1:-1)*4;}
    else if(mode==="snap"&&(k==="Enter"||k===" ")){e.preventDefault();snapNow();}});}
// a small picture of the close-up as it is now, for the debrief
function shot(){if(state!=="ready"||!cv.isConnected||!cv.width)return null;if(mode==="bench")try{const t=B3.tg.visible;B3.tg.visible=false;R.render(scene,cam);B3.tg.visible=t;const w=300,h=Math.round(w*cv.height/cv.width),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(cv,0,0,w,h);return c.toDataURL("image/jpeg",.8);}catch(e){return null;}
  if(mode!=="draw")return null;try{if(typeof P!=="undefined"&&P.sx)sync(P.sx);const t=P3.tg.visible,rp=rig.position.clone(),cp=cam.position.clone(),cq=cam.quaternion.clone();P3.tg.visible=false;rig.position.set(0,0,0);if(base){cam.position.copy(base.t).addScaledVector(base.dir,base.d);cam.lookAt(base.t);}R.render(scene,cam);P3.tg.visible=t;rig.position.copy(rp);cam.position.copy(cp);cam.quaternion.copy(cq);const w=300,h=Math.round(w*cv.height/cv.width),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(cv,0,0,w,h);return c.toDataURL("image/jpeg",.8);}catch(e){return null;}}
  return {fly,demo,tipTray:()=>{if(mode!=="bench"||!B3.sy)return null;B3.g.updateMatrixWorld(true);return toTray(B3.g.worldToLocal(B3.sy.localToWorld(new T.Vector3(TIP,0,0))));},pick:bpick,trayAt:(e,h=0)=>mode==="bench"&&B3.g?toTray(rayAt(e.clientX,e.clientY,h)):null,drag:d=>{B3.drag=d&&mode==="bench"?{...d,w:rayAt(d.cx,d.cy,d.h==null?5:d.h)}:null;},dropAt:k=>{B3.drop=k||null;},benchScreen,shot,screenOf:x=>{const v=new T.Vector3(x,0,0);SO().localToWorld(v);return scr(v);},want,on:()=>state==="ready",loading:()=>state==="loading"||state==="building"||state==="loaded"&&!wanted,mount,sync,ml,out,grab,pullStart,pullMove,pullEnd,leave,tilt,snapNow,flow:()=>{flowT=.26;},zoom:()=>{zt=zt>1?1:2.4;zoomBtn();},zoomed:()=>zt>1};})();
