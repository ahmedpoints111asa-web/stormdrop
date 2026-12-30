'use strict';
/* StormDrop v3 — Babylon.js engine, polar "ice heart" island.
   Built against Awesome GameDev skills: router, game-visuals, fps-shooter,
   game-feel, camera-systems, game-ai, input-systems, audio-design,
   shader-programming, performance-optimization, game-ui-ux,
   create-game-assets, web-game-playtest. */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const V3=(x,y,z)=>new BABYLON.Vector3(x,y,z);
const params=new URLSearchParams(location.search);

const DIFFS={
 easy:{name:'سهل',bots:11,reaction:1.35,accuracy:.16,damage:4,hp:80,aggro:42,speed:.82,storm:1.25,grace:9,fireGap:1.5},
 medium:{name:'متوسط',bots:15,reaction:.8,accuracy:.3,damage:7,hp:100,aggro:58,speed:.95,storm:1,grace:6,fireGap:1.05},
 hard:{name:'صعب',bots:19,reaction:.45,accuracy:.46,damage:10,hp:125,aggro:74,speed:1.05,storm:.85,grace:4,fireGap:.8},
 nightmare:{name:'كابوس',bots:23,reaction:.26,accuracy:.62,damage:14,hp:155,aggro:92,speed:1.14,storm:.7,grace:2.5,fireGap:.62}
};
const MODES={br:'باتل رويال',team:'قتال فرق',zero:'بدون بناء',night:'عمليات ليلية'};
const WEAPONS=[
 {id:'assault',name:'بندقية هجومية',short:'هجومية',file:'assault.glb',dmg:16,rate:8.5,mag:30,reload:1.7,spread:.016,recoil:.011,range:220,auto:true,zoom:1.35,kick:1},
 {id:'shotgun',name:'شوتغن',short:'شوتغن',file:'shotgun.glb',dmg:9,pellets:8,rate:1.1,mag:6,reload:2.4,spread:.055,recoil:.05,range:55,auto:false,zoom:1.15,kick:2.6},
 {id:'sniper',name:'قناصة',short:'قناصة',file:'sniper.glb',dmg:95,rate:.55,mag:5,reload:2.8,spread:.001,recoil:.07,range:420,auto:false,zoom:3.2,kick:3.4},
 {id:'pistol',name:'مسدس',short:'مسدس',file:'pistol.glb',dmg:13,rate:5,mag:15,reload:1.2,spread:.02,recoil:.014,range:130,auto:false,zoom:1.2,kick:.8}
];
const settings={
 mode:localStorage.getItem('sd3-mode')||'br',
 diff:localStorage.getItem('sd3-diff')||'easy',
 quality:params.get('quality')||localStorage.getItem('sd3-quality')||(matchMedia('(pointer:coarse)').matches?'medium':'high')
};
if(!DIFFS[settings.diff])settings.diff='easy';
if(!MODES[settings.mode])settings.mode='br';

const canvas=$('game');
const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,powerPreference:'high-performance'});
engine.setHardwareScalingLevel(settings.quality==='low'?1.6:settings.quality==='medium'?1.25:1);
const scene=new BABYLON.Scene(engine);
scene.clearColor=new BABYLON.Color4(.16,.45,.95,1);
scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;
scene.fogColor=new BABYLON.Color3(.55,.75,1);
scene.fogDensity=.0008;
scene.collisionsEnabled=true;
try{
 const env=new BABYLON.HDRCubeTexture('assets/snow_field_puresky_1k.hdr',scene,256);
 scene.environmentTexture=env; scene.environmentIntensity=.95;
}catch(e){console.warn('HDRI env failed',e)}

const camera=new BABYLON.FreeCamera('cam',V3(0,26,64),scene);
camera.minZ=.1; camera.maxZ=900; camera.fov=1.05;
scene.activeCamera=camera;

/* ---------- lighting (game-visuals: motivated sun + sky bounce) ---------- */
const hemi=new BABYLON.HemisphericLight('hemi',V3(.2,1,.1),scene);
hemi.intensity=.82; hemi.diffuse=new BABYLON.Color3(.78,.88,1); hemi.groundColor=new BABYLON.Color3(.55,.65,.75);
const sun=new BABYLON.DirectionalLight('sun',V3(-.55,-1,-.35),scene);
sun.position=V3(120,180,80); sun.intensity=3.3; sun.diffuse=new BABYLON.Color3(1,.92,.8);
const shadowGen=new BABYLON.ShadowGenerator(settings.quality==='low'?1024:2048,sun);
shadowGen.usePercentageCloserFiltering=true; shadowGen.filteringQuality=BABYLON.ShadowGenerator.QUALITY_HIGH;
shadowGen.bias=.0002; shadowGen.normalBias=.02; shadowGen.setDarkness(.22); shadowGen.contactHardeningLightSizeUVRatio=.04;
sun.autoCalcShadowZBounds=true;

/* ---------- procedural textures (create-game-assets: consistent palette) ---------- */
function noiseTexture(name,base,speck,n=9000,size=512,repeat=8){
 const dt=new BABYLON.DynamicTexture(name,{width:size,height:size},scene,false);
 const c=dt.getContext(); c.fillStyle=base; c.fillRect(0,0,size,size);
 for(let i=0;i<n;i++){c.fillStyle=speck[Math.floor(rand(speck.length))];c.globalAlpha=rand(.05,.3);
  const s=rand(1,4);c.fillRect(rand(size),rand(size),s,s);}
 c.globalAlpha=1; dt.update();
 dt.uScale=dt.vScale=repeat; dt.wrapU=dt.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
 return dt;
}
function pbr(name,opts={}){
 const m=new BABYLON.PBRMaterial(name,scene);
 m.albedoColor=BABYLON.Color3.FromHexString(opts.color||'#ffffff');
 if(opts.tex)m.albedoTexture=opts.tex;
 if(opts.bump){m.bumpTexture=opts.bump;m.bumpTexture.level=opts.bumpLevel??.75}
 if(opts.roughTex)m.metallicRoughnessTexture=opts.roughTex;
 m.metallic=opts.metallic??.05; m.roughness=opts.roughness??.85;
 if(opts.emissive){m.emissiveColor=BABYLON.Color3.FromHexString(opts.emissive);m.emissiveIntensity=opts.emissiveI??1}
 if(opts.alpha!==undefined){m.alpha=opts.alpha;m.transparencyMode=BABYLON.PBRMaterial.PBRMATERIAL_ALPHABLEND}
 m.environmentIntensity=opts.env??.38;
 return m;
}
const snowTex=noiseTexture('snow','#e8f1f7',['#eef6fb','#a9c2d6','#8fabbf','#dbeaf4','#7e9ab0'],18000,512,30);
const rockTex=noiseTexture('rock','#4d5966',['#333e49','#66727f','#28323d','#7d8894'],18000,512,10);
function photoTex(file,repeat=1){const t=new BABYLON.Texture('assets/textures/'+file,scene);
 t.uScale=t.vScale=repeat;t.wrapU=t.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
 t.anisotropicFilteringLevel=8;return t}
const snowPhoto=photoTex('snow_diff.jpg',36),snowNor=photoTex('snow_03_nor_gl.jpg',20),snowRough=photoTex('snow_03_rough.jpg',20);
const barkPhoto=photoTex('pine_bark_diff.jpg',2),barkNor=photoTex('pine_bark_nor_gl.jpg',2),barkRough=photoTex('pine_bark_rough.jpg',2);
const twigPhoto=photoTex('pine_tree_01_twig_diff_1k.jpg',3),twigNor=photoTex('pine_tree_01_twig_nor_gl_1k.jpg',3);
const fabricPhoto=photoTex('denim_fabric_diff.jpg',2),fabricNor=photoTex('denim_fabric_nor_gl.jpg',2);
const rockPhoto=photoTex('rock_diff.jpg',3),rockNor=photoTex('rock_nor.jpg',3);
const concrete2=photoTex('concrete2_diff.jpg',2),concrete2Nor=photoTex('concrete2_nor.jpg',2);
const brickPhoto=photoTex('brick_diff.jpg',2),brickNor=photoTex('brick_nor.jpg',2);
const woodPhoto=photoTex('wood_diff.jpg',1),woodNor=photoTex('wood_nor.jpg',1);
const metalPhoto=photoTex('metal_diff.jpg',3),metalNor=photoTex('metal_nor.jpg',3),metalRough=photoTex('metal_rough.jpg',3);
const concreteTex=new BABYLON.Texture('assets/textures/concrete_diff.jpg',scene);
concreteTex.uScale=concreteTex.vScale=2;
const asphaltTex=new BABYLON.Texture('assets/textures/asphalt_diff.jpg',scene);
const asphaltNor=new BABYLON.Texture('assets/textures/asphalt_nor_gl.jpg',scene);
asphaltTex.uScale=asphaltTex.vScale=6; asphaltNor.uScale=asphaltNor.vScale=6;

/* ---------- terrain heightfield ---------- */
function groundH(x,z){
 const d=Math.hypot(x,z);
 let h=3.2*Math.sin(x*.021+1.7)*Math.cos(z*.019-.6)
      +2.1*Math.sin(x*.052-.4)*Math.sin(z*.047+2.1)
      +1.1*Math.sin(x*.11)*Math.cos(z*.1)
      +6.5*Math.exp(-((x+95)**2+(z-70)**2)/2600)   // NW hill
      +5.0*Math.exp(-((x-110)**2+(z+55)**2)/2200)  // SE hill
      -3.4*Math.exp(-((x-58)**2+(z-88)**2)/900);   // lake bowl
 const town=Math.exp(-(x*x+z*z)/5200);            // flatten centre
 h=lerp(h,1.2,town*.82);
 const edge=clamp((d-150)/55,0,1);
 h=lerp(h,-7,edge*edge);                          // fall to sea
 return h;
}
const colliders=[]; // {x,z,r} circles
const pickables=[]; // meshes raycasts can hit (declared before dome/props build)
const boxes=[];     // {minX,maxX,minZ,maxZ,top}
function addCollider(x,z,r){colliders.push({x,z,r})}
function buildTerrain(){
 const size=460,sub=190;
 const ground=BABYLON.MeshBuilder.CreateGround('ground',{width:size,height:size,subdivisions:sub,updatable:true},scene);
 const pos=ground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
 const colors=new Float32Array(pos.length/3*4);
 const snow=[1.02,1.05,1.08],snowShadow=[.86,.93,1],rock=[.52,.58,.66],slate=[.68,.75,.82],
  dirt=[.52,.48,.42],ice=[.6,.8,.9],sand=[.68,.66,.58];
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],z=pos[i+2],h=groundH(x,z); pos[i+1]=h;
  const slope=Math.abs(groundH(x+2,z)-h)+Math.abs(groundH(x,z+2)-h);
  const n=.5+.5*Math.sin(x*.31+z*.17)*Math.sin(z*.27-x*.13)+.28*Math.sin(x*.045-z*.06);
  let c=n>.78?snowShadow:snow;
  if(h<-.25)c=sand;
  else if(h<.35&&Math.hypot(x-58,z-88)<42)c=ice;
  else if(slope>1.35)c=rock;
  else if(slope>.72)c=slate;
  else if(n<.18&&Math.hypot(x,z)<105)c=dirt;
  const v=.86+((Math.sin(x*12.9898+z*78.233)*43758.5453)%1)*.16, o=i/3*4;
  colors[o]=c[0]*v;colors[o+1]=c[1]*v;colors[o+2]=c[2]*v;colors[o+3]=1;
 }
 ground.updateVerticesData(BABYLON.VertexBuffer.PositionKind,pos);
 ground.setVerticesData(BABYLON.VertexBuffer.ColorKind,colors);
 ground.createNormals(true);
 ground.useVertexColors=true;
 const gm=pbr('terrain',{tex:snowPhoto,bump:snowNor,bumpLevel:.5,roughTex:snowRough,roughness:1,env:.3});
 ground.material=gm; ground.receiveShadows=true; ground.isPickable=true;
 ground.metadata={surface:'snow'};
 // sea / lake
 const water=BABYLON.MeshBuilder.CreateDisc('water',{radius:330,tessellation:64},scene);
 water.rotation.x=Math.PI/2; water.position.y=-.55;
 water.material=pbr('water',{color:'#24586e',bump:snowNor,bumpLevel:.12,metallic:.05,roughness:.04,alpha:.92,env:1.1});
 water.isPickable=false;
 // road ring + spokes (asphalt ribbons slightly above snow)
 const roadMat=pbr('road',{color:'#7d8894',tex:asphaltTex,bump:asphaltNor,roughness:.94});
 function road(x,z,len,rot){
  const r=BABYLON.MeshBuilder.CreateGround('road',{width:7.5,height:len,subdivisions:48,updatable:true},scene);
  r.position.set(x,0,z); r.rotation.y=rot; r.material=roadMat; r.receiveShadows=true;
  r.metadata={surface:'asphalt'};
  const p=r.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const cos=Math.cos(rot),sin=Math.sin(rot);
  for(let i=0;i<p.length;i+=3){
   const wx=x+p[i]*cos+p[i+2]*sin, wz=z-p[i]*sin+p[i+2]*cos;
   p[i+1]=groundH(wx,wz)+.09;
  }
  r.updateVerticesData(BABYLON.VertexBuffer.PositionKind,p);
  r.createNormals(true);
  // worn centre line segments following the same drape
  const lineMat=pbr('roadLine',{color:'#d8c98a',roughness:.8});
  for(let s=-len/2+4;s<len/2-3;s+=7){
   const wx=x+s*sin,wz=z+s*cos;
   const seg=BABYLON.MeshBuilder.CreateBox('roadLine',{width:.28,height:.05,depth:3.4},scene);
   seg.position.set(wx,groundH(wx,wz)+.16,wz); seg.rotation.y=rot;
   seg.material=lineMat; seg.receiveShadows=true; seg.isPickable=false;
  }
 }
 road(0,52,104,0); road(0,-52,104,0); road(52,0,104,Math.PI/2); road(-52,0,104,Math.PI/2);
 return ground;
}

/* sky dome shader (shader-programming: gradient + sun glow + horizon fog) */
function buildSky(){
 BABYLON.Effect.ShadersStore['sdSkyVertexShader']=
 'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 vP;'+
 'void main(){vP=position;gl_Position=worldViewProjection*vec4(position,1.0);}';
 BABYLON.Effect.ShadersStore['sdSkyFragmentShader']=
 'precision highp float;varying vec3 vP;uniform float uNight;'+
 'void main(){vec3 d=normalize(vP);float h=clamp(d.y,-.1,1.0);'+
 'vec3 hor=mix(vec3(.30,.62,1.12),vec3(.08,.12,.2),uNight);'+
 'vec3 zen=mix(vec3(.0,.16,1.18),vec3(.02,.05,.11),uNight);'+
 'vec3 col=mix(hor,zen,pow(max(h,0.),.55));'+
 'vec3 sd=normalize(vec3(-.55,.62,-.35));float s=max(dot(d,sd),0.);'+
 'col+=mix(vec3(1.,.9,.72),vec3(.35,.5,.75),uNight)*(pow(s,260.)*1.1+pow(s,10.)*.07);'+
 'gl_FragColor=vec4(col*1.28,1.);}';
 const sky=BABYLON.MeshBuilder.CreateSphere('sky',{diameter:1500,segments:24,sideOrientation:BABYLON.Mesh.BACKSIDE},scene);
 const sm=new BABYLON.ShaderMaterial('skyMat',scene,{vertex:'sdSky',fragment:'sdSky'},{uniforms:['worldViewProjection','uNight']});
 sm.setFloat('uNight',0); sm.backFaceCulling=false; sm.disableDepthWrite=true;
 sky.material=sm; sky.isPickable=false; sky.infiniteDistance=true;
 return sm;
}
const skyMat=buildSky();
const ground=buildTerrain();

/* clouds: soft flattened ellipsoid clusters, far and pale (not lumps near camera) */
const clouds=[];
const cloudMat=pbr('cloud',{color:'#ffffff',roughness:1,alpha:.16});
for(let i=0;i<22;i++){
 const g=new BABYLON.TransformNode('cloud',scene);
 const a=rand(Math.PI*2),r=rand(430,620);
 g.position.set(Math.cos(a)*r,rand(150,210),Math.sin(a)*r);
 for(let j=0;j<5;j++){
  const s=BABYLON.MeshBuilder.CreateSphere('puff',{diameter:rand(16,34),segments:10},scene);
  s.scaling.y=.32; s.position.set(rand(-16,16),rand(-2,2),rand(-7,7));
  s.material=cloudMat; s.isPickable=false; s.parent=g;
 }
 g.metadata={drift:rand(.4,1.1)};
 clouds.push(g);
}

/* ---------- central ice-heart dome (Igloo spirit, original) ---------- */
const domeGroup=new BABYLON.TransformNode('dome',scene);
const domeBlocks=[];
let heartCore,heartLight;
function buildDome(){
 // bespoke slate-panel texture: seams, rivets, weather streaks
 const panelTex=(()=>{const dt=new BABYLON.DynamicTexture('slatePanel',{width:256,height:256},scene,false);
  const c=dt.getContext();c.fillStyle='#8b9aa6';c.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){c.fillStyle=['#7b8b98','#9cabb6','#6d7d8a','#a9b8c2'][i%4];c.globalAlpha=.16;
   c.fillRect(Math.random()*256,Math.random()*256,3,3)}
  c.globalAlpha=1;c.strokeStyle='rgba(28,38,48,.85)';c.lineWidth=5;
  c.strokeRect(3,3,250,250);c.beginPath();c.moveTo(128,0);c.lineTo(128,256);c.stroke();
  c.strokeStyle='rgba(230,242,250,.35)';c.lineWidth=2;c.strokeRect(9,9,238,238);
  c.fillStyle='rgba(24,34,44,.9)';
  [[20,20],[236,20],[20,236],[236,236],[128,20],[128,236]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,5,0,7);c.fill()});
  for(let i=0;i<14;i++){c.fillStyle='rgba(40,54,66,.18)';const x=Math.random()*256;
   c.fillRect(x,Math.random()*90,3,90+Math.random()*130)}
  dt.update();return dt})();
 const blockMats=['#e2edf4','#c9d9e4','#eef5f9','#bcd2df'].map((c,i)=>
  pbr('domeBlock'+i,{color:c,tex:panelTex,bump:concrete2Nor,roughness:.82,metallic:.08,env:.55}));
 const snowCapMat=pbr('domeSnow',{color:'#d7e6f0',tex:snowTex,roughness:.95});
 const edgeMat=pbr('domeEdge',{color:'#dff4ff',emissive:'#8fd8ff',emissiveI:.85,roughness:.3});
 const cy=groundH(0,0);
 // dark slate plinth + glowing seam ring anchors the dome to the terrain
 const plinth=BABYLON.MeshBuilder.CreateCylinder('domePlinth',{diameter:36,height:1.1,tessellation:48},scene);
 plinth.position.set(0,cy+.35,0);
 plinth.material=pbr('plinth',{color:'#3d4a56',bump:rockTex,roughness:.85,metallic:.12});
 plinth.receiveShadows=true; shadowGen.addShadowCaster(plinth);
 plinth.metadata={surface:'rock'}; pickables.push(plinth);
 const rings=[{r:15,y:1.2,n:18,s:3.4},{r:13.4,y:4.4,n:16,s:3.1},{r:11,y:7.4,n:14,s:2.8},{r:8,y:10,n:11,s:2.5},{r:4.6,y:12.2,n:8,s:2.2}];
 rings.forEach((ring,ri)=>{
  for(let i=0;i<ring.n;i++){
   if(ri<2&&i%9===4)continue; // door gaps
   const a=i/ring.n*Math.PI*2+ri*.18;
   const b=BABYLON.MeshBuilder.CreateBox('domeBlock',{width:ring.s*rand(.9,1.08),height:2.9,depth:1.85},scene);
   const home=V3(Math.cos(a)*ring.r,cy+ring.y+.55,Math.sin(a)*ring.r);
   b.position.copyFrom(home); b.rotation.y=-a+Math.PI/2+rand(-.04,.04); b.rotation.z=rand(-.06,.06);
   b.material=blockMats[(i+ri*2)%blockMats.length]; b.receiveShadows=true; shadowGen.addShadowCaster(b);
   b.metadata={surface:'rock',home,out:V3(Math.cos(a),rand(.25,.6),Math.sin(a)),phase:rand(Math.PI*2)};
   b.parent=domeGroup; domeBlocks.push(b);
   const cap=BABYLON.MeshBuilder.CreateBox('snowCap',{width:ring.s*.98,height:.22,depth:1.95},scene);
   cap.position.set(rand(-.08,.08),1.53,0); cap.rotation.z=rand(-.05,.05);
   cap.material=snowCapMat; cap.receiveShadows=true; cap.isPickable=false; cap.parent=b;
   const seam=BABYLON.MeshBuilder.CreateBox('seam',{width:ring.s*.92,height:.07,depth:.07},scene);
   seam.position.set(0,1.34,.95); seam.material=edgeMat; seam.isPickable=false; seam.parent=b;
   // lit window slit on some blocks — observatory detail, not flat cubes
   if((i+ri)%3===0){
    const win=BABYLON.MeshBuilder.CreateBox('domeWin',{width:.5,height:1.15,depth:.06},scene);
    win.position.set(rand(-.6,.6),.1,.96);
    win.material=pbr('domeWinMat',{color:'#cfeeff',emissive:'#7fd0f5',emissiveI:1.5,roughness:.25});
    win.isPickable=false; win.parent=b;
    const frame=BABYLON.MeshBuilder.CreateBox('domeWinFrame',{width:.66,height:1.31,depth:.04},scene);
    frame.position.set(win.position.x,.1,.93);
    frame.material=pbr('domeFrameMat',{color:'#2c3742',roughness:.5,metallic:.45});
    frame.isPickable=false; frame.parent=b;
   }
   // vertical fin/buttress on the lower ring
   if(ri===0&&i%2===0){
    const fin=BABYLON.MeshBuilder.CreateBox('domeFin',{width:.34,height:3.6,depth:1.1},scene);
    fin.position.set(0,-.3,1.25); fin.rotation.x=.18;
    fin.material=pbr('domeFinMat',{color:'#39454f',bump:rockTex,roughness:.7,metallic:.3});
    fin.isPickable=false; fin.parent=b;
   }
  }
 });
 // crown ring + spire crystal above the dome
 const crown=BABYLON.MeshBuilder.CreateTorus('domeCrown',{diameter:7.6,thickness:.34,tessellation:48},scene);
 crown.rotation.x=Math.PI/2; crown.position.set(0,cy+14.6,0);
 crown.material=pbr('crownMat',{color:'#39454f',roughness:.42,metallic:.55}); crown.isPickable=false;
 const spire=BABYLON.MeshBuilder.CreatePolyhedron('spire',{type:1,size:1.5},scene);
 spire.scaling.y=2.1; spire.position.set(0,cy+17.4,0);
 spire.material=pbr('spireMat',{color:'#a8dcf5',emissive:'#4fa8cf',emissiveI:.8,roughness:.16,metallic:.1,alpha:.94});
 spire.isPickable=false; spire.metadata={shard:true,phase:0,baseY:cy+17.4,spin:.25}; shards.push(spire);
 heartCore=BABYLON.MeshBuilder.CreateSphere('heart',{diameter:4.6,segments:24},scene);
 heartCore.position.set(0,cy+6.4,0);
 heartCore.material=pbr('heartMat',{color:'#bfe9ff',emissive:'#63c7f2',emissiveI:1.35,roughness:.18});
 heartCore.isPickable=false;
 heartLight=new BABYLON.PointLight('heartLight',heartCore.position.clone(),scene);
 heartLight.diffuse=new BABYLON.Color3(.5,.8,1); heartLight.intensity=240; heartLight.range=52;
 // floating shards
 for(let i=0;i<22;i++){
  const sh=BABYLON.MeshBuilder.CreatePolyhedron('shard',{type:1,size:rand(.28,.75)},scene);
  const a=rand(Math.PI*2),r=rand(19,34);
  sh.position.set(Math.cos(a)*r,cy+rand(4,17),Math.sin(a)*r);
  sh.material=pbr('shardMat',{color:'#9fc9de',emissive:'#4fa8cf',emissiveI:.3,roughness:.22,metallic:.1,alpha:.9});
  sh.metadata={shard:true,phase:rand(Math.PI*2),baseY:sh.position.y,spin:rand(.2,.8)};
  shadowGen.addShadowCaster(sh); shards.push(sh);
 }
 addCollider(0,0,5.2);
}
const shards=[];
buildDome();

/* ---------- props: containers, towers, crates, barriers ---------- */
function box(name,w,h,d,x,z,mat,rotY=0,yOff=null){
 const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
 m.position.set(x,(yOff??groundH(x,z))+h/2,z); m.rotation.y=rotY;
 m.material=mat; m.receiveShadows=true; shadowGen.addShadowCaster(m);
 m.metadata={surface:'metal'}; pickables.push(m);
 return m;
}
function buildProps(){
 const contCols=['#8fb0c2','#c09a72','#7fb3b5','#a08fb5','#8fb596'];
 const spots=[[-34,26],[30,34],[-42,-18],[38,-30],[-18,58],[64,12],[-66,34],[18,-64],[-58,-52],[72,-44]];
 spots.forEach(([x,z],i)=>{
  const mat=pbr('cont'+i,{color:contCols[i%contCols.length],tex:metalPhoto,bump:metalNor,bumpLevel:1.6,roughTex:metalRough,roughness:.68,metallic:.32,env:.9});
  const rot=rand(Math.PI);
  box('container',7,2.8,2.6,x,z,mat,rot);
  if(i%3===0)box('containerTop',7,2.8,2.6,x+rand(-1,1),z+rand(-1,1),mat,rot+rand(-.12,.12),groundH(x,z)+2.8);
  addCollider(x,z,3.6);
 });
 // watch towers
 [[-78,-6],[84,44],[-24,-88]].forEach(([x,z])=>{
  const legMat=pbr('towerLeg',{color:'#4c5864',roughness:.5,metallic:.5});
  for(const [dx,dz] of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])
   box('towerLeg',.35,9,.35,x+dx,z+dz,legMat);
  box('towerCab',4.6,2.6,4.6,x,z,pbr('towerCab',{color:'#9aa6ae',tex:concrete2,bump:concrete2Nor,roughness:.88}),0,groundH(x,z)+9);
  box('towerRoof',5.4,.3,5.4,x,z,pbr('towerRoof',{color:'#39434e',roughness:.6,metallic:.3}),0,groundH(x,z)+11.6);
  addCollider(x,z,2.6);
 });
 // barriers + crates scattered (cover)
 const barMat=pbr('barrier',{color:'#aeb8bf',tex:concrete2,bump:concrete2Nor,roughness:.92});
 for(let i=0;i<26;i++){
  const a=rand(Math.PI*2),r=rand(24,125),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(groundH(x,z)<.2)continue;
  box('barrier',3.2,1.15,.55,x,z,barMat,rand(Math.PI));
  addCollider(x,z,1.7);
 }
 const crateMat=pbr('crate',{color:'#9a7a52',tex:woodPhoto,bump:woodNor,roughness:.94});
 for(let i=0;i<20;i++){
  const a=rand(Math.PI*2),r=rand(20,120),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(groundH(x,z)<.2)continue;
  box('crate',1.5,1.5,1.5,x,z,crateMat,rand(Math.PI));
  addCollider(x,z,1.1);
 }
 // snow drifts, exposed slate rocks and weathered posts break up the flat white
 const driftMat=pbr('drift',{color:'#b9cddd',tex:snowTex,bump:snowTex,roughness:.97});
 const slateMat=pbr('slateRock',{color:'#8d99a4',tex:rockPhoto,bump:rockNor,roughness:.9});
 const postMat=pbr('post',{color:'#6e5136',tex:woodPhoto,bump:woodNor,roughness:.95});
 for(let i=0;i<90;i++){
  const a=rand(Math.PI*2),r=rand(16,145),x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
  if(y<.15)continue;
  const d=BABYLON.MeshBuilder.CreateSphere('drift',{diameter:rand(1.5,3.4),segments:10},scene);
  d.scaling.set(rand(1,1.5),rand(.12,.24),rand(.7,1.1));
  d.position.set(x,y+.05,z); d.rotation.y=rand(Math.PI);
  d.material=driftMat; d.receiveShadows=true; d.isPickable=false;
 }
 for(let i=0;i<54;i++){
  const a=rand(Math.PI*2),r=rand(18,148),x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
  if(y<-.1)continue;
  const rock=BABYLON.MeshBuilder.CreatePolyhedron('slateRock',{type:Math.floor(rand(0,4)),size:rand(.35,1.15)},scene);
  rock.scaling.set(rand(.8,1.7),rand(.55,1.15),rand(.8,1.4));
  rock.position.set(x,y+.18,z); rock.rotation.set(rand(.5),rand(Math.PI*2),rand(.5));
  rock.material=slateMat; rock.receiveShadows=true; shadowGen.addShadowCaster(rock);
  rock.metadata={surface:'rock'}; pickables.push(rock);
 }
 for(let i=0;i<36;i++){
  const a=rand(Math.PI*2),r=rand(24,132),x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
  if(y<.25)continue;
  const post=BABYLON.MeshBuilder.CreateCylinder('post',{diameter:.16,height:rand(1.1,1.9),tessellation:7},scene);
  post.position.set(x,y+.65,z); post.rotation.z=rand(-.14,.14);
  post.material=postMat; post.receiveShadows=true; shadowGen.addShadowCaster(post);
  post.metadata={surface:'wood'}; pickables.push(post);
 }
}
buildProps();

/* ---------- model loading helpers ---------- */
const containers={};
async function loadContainer(key,path){
 const c=await BABYLON.SceneLoader.LoadAssetContainerAsync('',path,scene);
 containers[key]=c; return c;
}
function instantiate(key,parentName){
 const inst=containers[key].instantiateModelsToScene(n=>parentName+'_'+n,false,{doNotInstantiate:false});
 const root=inst.rootNodes[0];
 root.name=parentName;
 return {root,animationGroups:inst.animationGroups,skeletons:inst.skeletons};
}
function normalizeHeight(root,targetH){
 root.computeWorldMatrix(true);
 const bb=root.getHierarchyBoundingVectors(true);
 const h=bb.max.y-bb.min.y||1;
 const s=targetH/h; root.scaling.scaleInPlace(s);
 root.computeWorldMatrix(true);
 const bb2=root.getHierarchyBoundingVectors(true);
 return {scale:s,minY:bb2.min.y,height:bb2.max.y-bb2.min.y};
}
function eachMat(mesh,fn){
 if(!mesh.material)return;
 if(mesh.material.subMaterials){
  mesh.material=mesh.material.clone(mesh.name+'_mm');
  mesh.material.subMaterials=mesh.material.subMaterials.map((sub,i)=>{
   if(!sub)return sub; const c=sub.clone(sub.name+'_c'+i); fn(c); return c;
  });
 }else{mesh.material=mesh.material.clone(mesh.name+'_m');fn(mesh.material)}
}
function tintCharacter(root,hex){
 const col=BABYLON.Color3.FromHexString(hex);
 root.getChildMeshes().forEach(m=>eachMat(m,mat=>{
  if(mat.albedoColor)mat.albedoColor=BABYLON.Color3.Lerp(mat.albedoColor.scale(.5),col,.85);
 }));
}
async function loadModels(){
 await Promise.all([
  loadContainer('soldierRealSnow','assets/models/soldier-real-snow.glb'),
  loadContainer('soldierRealCamo','assets/models/soldier-real-camo.glb'),
  loadContainer('assault','assets/models/assault.glb'),
  loadContainer('shotgun','assets/models/shotgun.glb'),
  loadContainer('sniper','assets/models/sniper.glb'),
  loadContainer('pistol','assets/models/pistol.glb'),
  loadContainer('buildingBig','assets/models/building-big.glb'),
  loadContainer('buildingLarge','assets/models/building-large.glb'),
  loadContainer('pickup','assets/models/pickup.glb'),
  loadContainer('suv','assets/models/suv.glb'),
 ]);
}
/* buildings + cars placed from GLB, with colliders + shadows */
function placeModel(key,x,z,targetH,rotY,colliderR,surface='concrete'){
 const {root}=instantiate(key,key+'_'+Math.floor(rand(1e6)));
 const n=normalizeHeight(root,targetH);
 root.position.set(x,groundH(x,z)-n.minY*n.scale/n.scale,z);
 root.position.y=groundH(x,z)-(root.getHierarchyBoundingVectors(true).min.y-root.position.y);
 root.rotation.y=rotY;
 root.getChildMeshes().forEach(m=>{
  m.receiveShadows=true; shadowGen.addShadowCaster(m);
  m.metadata={surface}; pickables.push(m);
  if(m.material&&m.material.albedoColor){
   m.material=m.material.clone(m.name+'_b');
   if(key.startsWith('building')){
    const brick=(x+z)%2===0;
    m.material.albedoTexture=brick?brickPhoto:facadeTex;
    m.material.bumpTexture=brick?brickNor:concrete2Nor;
    m.material.albedoColor=new BABYLON.Color3(1.05,1.05,1.05);
    m.material.roughness=.92; m.material.metallic=.02;
   }else{
    m.material.albedoColor=m.material.albedoColor.scale(.78);
    m.material.roughness=.42; m.material.metallic=.35;
   }
   m.material.environmentIntensity=.4;
  }
 });
 if(key.startsWith('building'))root.getChildMeshes().forEach(m=>eachMat(m,mat=>{
   const brick=(x+z)%2===0;
   mat.albedoTexture=brick?brickPhoto:facadeTex;
   mat.bumpTexture=brick?brickNor:concrete2Nor;
   if(mat.albedoColor)mat.albedoColor=new BABYLON.Color3(1.08,1.08,1.08);
   mat.roughness=.92;mat.metallic=.02;mat.environmentIntensity=.5;
 }));
 if(colliderR)addCollider(x,z,colliderR);
 return root;
}
const facadeTex=(()=>{const dt=new BABYLON.DynamicTexture('facade',{width:512,height:512},scene,false);
 const c=dt.getContext();c.fillStyle='#8f979e';c.fillRect(0,0,512,512);
 for(let i=0;i<9000;i++){c.fillStyle=['#7d868e','#a3abb2','#6d767e'][i%3];c.globalAlpha=.14;c.fillRect(Math.random()*512,Math.random()*512,3,3)}
 c.globalAlpha=1;
 for(let r=0;r<6;r++)for(let col=0;col<5;col++){const x=28+col*96,y=26+r*80;
  c.fillStyle='#20262d';c.fillRect(x-4,y-4,60,52);
  const lit=Math.random()<.28;c.fillStyle=lit?'#ffd9a0':'#31485c';c.fillRect(x,y,52,44);
  c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(x,y+44);c.lineTo(x+26,y);c.lineTo(x+40,y);c.lineTo(x+14,y+44);c.fill();
  c.fillStyle='#20262d';c.fillRect(x+24,y,4,44);}
 dt.update();dt.wrapU=dt.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;return dt})();
function buildTown(){
 const B=[['buildingBig',-46,44,17,.4,9],['buildingLarge',48,52,14,-.5,8],
  ['buildingBig',58,-52,19,2.6,9.5],['buildingLarge',-56,-44,13,1.2,7.5],
  ['buildingLarge',-88,66,12,.9,7],['buildingBig',92,6,16,-1.4,8.5],
  ['buildingLarge',6,92,12,3.1,7],['buildingLarge',-8,-96,12,.2,7]];
 B.forEach(([k,x,z,h,r,cr])=>{
  const root=placeModel(k,x,z,h,r,cr);
  root.computeWorldMatrix(true);
  const bb=root.getHierarchyBoundingVectors(true);
  const wdt=bb.max.x-bb.min.x,dep=bb.max.z-bb.min.z,gy=groundH(x,z);
  // snow roof cap + antenna beacon
  const roof=BABYLON.MeshBuilder.CreateBox('roofSnow',{width:wdt*.92,height:.32,depth:dep*.92},scene);
  roof.position.set((bb.min.x+bb.max.x)/2,bb.max.y+.1,(bb.min.z+bb.max.z)/2);
  roof.material=pbr('roofSnowMat',{color:'#d7e6f0',tex:snowTex,roughness:.95});
  roof.receiveShadows=true; roof.isPickable=false;
  const ant=BABYLON.MeshBuilder.CreateCylinder('antenna',{diameter:.09,height:3.4},scene);
  ant.position.set(x+wdt*.28,bb.max.y+1.8,z); ant.isPickable=false;
  ant.material=pbr('antMat',{color:'#2c3742',metallic:.6,roughness:.4});
  const beacon=BABYLON.MeshBuilder.CreateSphere('beacon',{diameter:.34,segments:10},scene);
  beacon.position.set(ant.position.x,bb.max.y+3.6,z); beacon.isPickable=false;
  beacon.material=pbr('beaconMat',{color:'#ffb0a0',emissive:'#ff5a45',emissiveI:2.2,roughness:.3});
 });
 const C=[['pickup',-26,14,.7],['suv',24,-18,2.2],['pickup',44,26,-.9],['suv',-38,-30,1.8],['pickup',12,66,3.0],['suv',-70,8,.1]];
 C.forEach(([k,x,z,r])=>placeModel(k,x,z,1.9,r,2.4,'metal'));
}
/* nature via thin instances: EVERY submesh (trunk+branches+foliage) is kept,
   so trees read as layered pines, not smooth plastic cones. */
/* Procedural pines: tapered trunk + branch stubs + 6 irregular drooping
   foliage skirts with jittered rims and snow-dusted vertex colours.
   Thin-instanced per part — no smooth plastic cones. */
function pinePartMeshes(variant){
 const parts=[];
 const trunk=BABYLON.MeshBuilder.CreateCylinder('pineTrunk'+variant,
  {diameterTop:.22,diameterBottom:.62,height:3.4,tessellation:9},scene);
 trunk.position.y=1.7; trunk.bakeCurrentTransformIntoVertices();
 parts.push({mesh:trunk,kind:'bark'});
 for(let i=0;i<7;i++){
  const br=BABYLON.MeshBuilder.CreateCylinder('pineBranch'+variant,
   {diameterTop:.05,diameterBottom:.13,height:1.7,tessellation:6},scene);
  const a=i/7*Math.PI*2+variant;
  br.position.set(Math.cos(a)*.75,2.3+i*.62,Math.sin(a)*.75);
  br.rotation.z=Math.cos(a)*1.05; br.rotation.x=-Math.sin(a)*1.05;
  br.bakeCurrentTransformIntoVertices();
  parts.push({mesh:br,kind:'bark'});
 }
 const layers=8;
 for(let i=0;i<layers;i++){
  const t=i/(layers-1);
  const rad=2.35*(1-t*.72)*(0.92+((variant*37+i*13)%10)/55);
  const y=2.35+i*.82;
  const skirt=BABYLON.MeshBuilder.CreateCylinder('pineSkirt'+variant+'_'+i,
   {diameterTop:rad*.3,diameterBottom:rad*2,height:1.05,tessellation:17},scene);
  const pos=skirt.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const cols=new Float32Array(pos.length/3*4);
  for(let v=0;v<pos.length;v+=3){
   const px=pos[v],py=pos[v+1],pz=pos[v+2];
   const ang=Math.atan2(pz,px),rr=Math.hypot(px,pz);
   const jitter=1+.16*Math.sin(ang*5+variant*2+i*1.7)+.09*Math.sin(ang*11+i);
   if(rr>.2){pos[v]*=jitter;pos[v+2]*=jitter}
   if(py<-.4)pos[v+1]-=.34*(rr/(rad+.001))*(0.7+.5*Math.sin(ang*7+i*2)); // drooping rim
   const snowiness=clamp((py+.6)/1.05,0,1)*.42;
   const base=[.62,.85,.66],snow=[.92,.97,1];
   const o=v/3*4;
   cols[o]=lerp(base[0],snow[0],snowiness);cols[o+1]=lerp(base[1],snow[1],snowiness);
   cols[o+2]=lerp(base[2],snow[2],snowiness);cols[o+3]=1;
  }
  skirt.updateVerticesData(BABYLON.VertexBuffer.PositionKind,pos);
  skirt.setVerticesData(BABYLON.VertexBuffer.ColorKind,cols);
  skirt.useVertexColors=true;
  skirt.position.set(Math.sin(variant*3+i)*.14,y,Math.cos(variant*2+i)*.14);
  skirt.rotation.y=variant+i*.7;
  skirt.bakeCurrentTransformIntoVertices();
  skirt.createNormals(true);
  parts.push({mesh:skirt,kind:'leaf'});
 }
 const tip=BABYLON.MeshBuilder.CreateCylinder('pineTip'+variant,
  {diameterTop:.02,diameterBottom:.85,height:1.7,tessellation:9},scene);
 const tc=new Float32Array(tip.getTotalVertices()*4);
 for(let i=0;i<tip.getTotalVertices();i++){tc.set([.45,.68,.5,1],i*4)}
 tip.setVerticesData(BABYLON.VertexBuffer.ColorKind,tc); tip.useVertexColors=true;
 tip.position.y=2.35+layers*.82+.35; tip.bakeCurrentTransformIntoVertices();
 parts.push({mesh:tip,kind:'leaf'});
 return parts;
}
async function buildPines(){
 // realistic snow pine (Mint CC0, decimated 15.7k tris) thin-instanced;
 // count gated by quality = LOD budget, bigger trees so forest still reads
 const count=settings.quality==='low'?18:settings.quality==='medium'?36:settings.quality==='ultra'?64:44;
 try{
  const res=await BABYLON.SceneLoader.ImportMeshAsync('','assets/models/','snow-pine.glb',scene);
  const parts=res.meshes.filter(m=>m.geometry&&m.getTotalVertices()>0);
  if(!parts.length)throw new Error('pine empty');
  let minY=1e9,maxY=-1e9;
  parts.forEach(m=>{m.computeWorldMatrix(true);const bb=m.getBoundingInfo().boundingBox;
   minY=Math.min(minY,bb.minimumWorld.y);maxY=Math.max(maxY,bb.maximumWorld.y);
   m.parent=null;
   eachMat(m,mat=>{if(mat.albedoColor)mat.albedoColor=new BABYLON.Color3(1.12,1.16,1.12);
    mat.metallic=0;mat.roughness=.94;mat.environmentIntensity=.45;});
  });
  const h=(maxY-minY)||1;
  const mats=new Float32Array(count*16);let placed=0,tries=0;
  const m4=new BABYLON.Matrix(),q=new BABYLON.Quaternion(),sv=new BABYLON.Vector3(),pv=new BABYLON.Vector3();
  while(placed<count&&tries<count*12){
   tries++;
   const a=rand(Math.PI*2),r=20+Math.pow(Math.random(),.72)*128;
   const x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
   if(y<.25||Math.hypot(x,z)<22||Math.hypot(x+34,z-48)<16)continue;
   const targetH=rand(7.5,12.5),sc=targetH/h;
   BABYLON.Quaternion.RotationYawPitchRollToRef(rand(Math.PI*2),rand(-.03,.03),rand(-.03,.03),q);
   sv.set(sc*rand(.85,1.15),sc,sc*rand(.85,1.15));
   pv.set(x,y-minY*sc-.1,z);
   BABYLON.Matrix.ComposeToRef(sv,q,pv,m4);
   mats.set(m4.m,placed*16);placed++;
   addCollider(x,z,.55);
  }
  const buf=mats.subarray(0,placed*16);
  parts.forEach(m=>{
   m.thinInstanceSetBuffer('matrix',buf.slice(),16,true);
   m.isPickable=true;m.metadata={surface:'wood'};m.receiveShadows=true;
   if(settings.quality!=='low')shadowGen.addShadowCaster(m);
  });
  res.meshes.forEach(m=>{if(!parts.includes(m))m.dispose()});
 }catch(e){console.warn('real pine failed',e)}
}
function buildGrass(){
 const blades=17,pos=[],norm=[],col=[],idx=[];
 for(let i=0;i<blades;i++){
  const a=i/blades*Math.PI*2,r=.06+((i*29)%10)/90,h=.34+((i*37)%10)/26,w=.03;
  const bx=Math.cos(a)*r,bz=Math.sin(a)*r,lean=.16+((i*17)%10)/45;
  const tx=bx+Math.cos(a)*lean,tz=bz+Math.sin(a)*lean;
  const px=Math.cos(a+Math.PI/2)*w,pz=Math.sin(a+Math.PI/2)*w;
  const base=pos.length/3;
  pos.push(bx-px,0,bz-pz, bx+px,0,bz+pz, tx,h,tz);
  for(let k=0;k<3;k++)norm.push(0,1,0);
  const dry=(i%4===0);
  col.push(.10,.22,.12,1, .10,.22,.12,1, ...(dry?[.45,.40,.24,1]:[.20,.42,.20,1]));
  idx.push(base,base+1,base+2);
 }
 const mesh=new BABYLON.Mesh('grassTuft',scene);
 const vd=new BABYLON.VertexData();
 vd.positions=pos;vd.normals=norm;vd.colors=col;vd.indices=idx;
 vd.applyToMesh(mesh);
 mesh.useVertexColors=true;
 const gm=pbr('grassMat',{color:'#ffffff',roughness:.95});
 gm.backFaceCulling=false; mesh.material=gm; mesh.isPickable=false; mesh.receiveShadows=true;
 const count=settings.quality==='low'?1400:settings.quality==='medium'?3800:7500;
 const mats=new Float32Array(count*16);let placed=0,tries=0;
 const m4=new BABYLON.Matrix(),q=new BABYLON.Quaternion(),sv=new BABYLON.Vector3(),pv=new BABYLON.Vector3();
 while(placed<count&&tries<count*8){
  tries++;
  const a=rand(Math.PI*2),r=14+Math.pow(Math.random(),.65)*138;
  const x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
  if(y<.3||Math.hypot(x,z)<20)continue;
  const sc=rand(.65,1.25);
  BABYLON.Quaternion.RotationYawPitchRollToRef(rand(Math.PI*2),rand(-.12,.12),rand(-.12,.12),q);
  sv.set(sc,sc*rand(.85,1.35),sc);pv.set(x,y-.02,z);
  BABYLON.Matrix.ComposeToRef(sv,q,pv,m4);
  mats.set(m4.m,placed*16);placed++;
 }
 mesh.thinInstanceSetBuffer('matrix',mats.subarray(0,placed*16).slice(),16,true);
}
async function buildNature(){
 await buildPines(); buildGrass();
 const species=[
  ['rock_largeA',1.7,40],['rock_largeC',2.1,30],
  ['rock_tallB',2.6,18],['plant_bushLarge',1.45,80],['plant_bushDetailed',1.1,60],
  ['grass_large',.6,260]
 ];
 for(const [file,targetH,count] of species){
  try{
   const res=await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/nature/', file+'.glb', scene);
   const parts=res.meshes.filter(m=>m.geometry&&m.getTotalVertices()>0);
   if(!parts.length)continue;
   let minY=1e9,maxY=-1e9,maxDim=0;
   parts.forEach(m=>{
    m.computeWorldMatrix(true);
    const bb=m.getBoundingInfo().boundingBox;
    const w=[bb.minimumWorld,bb.maximumWorld];
    minY=Math.min(minY,w[0].y); maxY=Math.max(maxY,w[1].y);
    maxDim=Math.max(maxDim,w[1].x-w[0].x,w[1].y-w[0].y,w[1].z-w[0].z);
   });
   const h=(maxY-minY)||1;
   const baseScale=(file.startsWith('rock')||file.startsWith('grass')||file.startsWith('plant')?targetH/(maxDim||1):targetH/h);
   parts.forEach((m,pi)=>{
    m.parent=null;
    const matsArr=m.material?(m.material.subMaterials||[m.material]):[];
    m.material=m.material&&m.material.subMaterials?m.material.clone('natMM_'+file):m.material;
    const targets=m.material?(m.material.subMaterials||[m.material]):[];
    targets.forEach((mat,mi)=>{
     if(!mat)return;
     const clone=mat.clone('nat_'+file+'_'+pi+'_'+mi);
     const nm=(mat.name||'').toLowerCase();
     if(clone.albedoColor){
      if(nm.includes('leaf')||nm.includes('grass'))
       clone.albedoColor=file.startsWith('rock')?new BABYLON.Color3(.16,.3,.22):new BABYLON.Color3(.08,.26,.18);
      else if(nm.includes('bark')||nm.includes('wood'))
       clone.albedoColor=new BABYLON.Color3(.3,.19,.11);
      else if(nm.includes('dirt'))
       clone.albedoColor=file.startsWith('rock')?new BABYLON.Color3(.3,.36,.42):new BABYLON.Color3(.36,.27,.18);
      else clone.albedoColor=clone.albedoColor.scale(.7);
     }
     clone.metallic=0; clone.roughness=.96; clone.environmentIntensity=.2;
     if(m.material.subMaterials)m.material.subMaterials[mi]=clone; else m.material=clone;
    });
   });
   const mats=new Float32Array(count*16);
   let placed=0,tries=0;
   const m4=new BABYLON.Matrix(),q=new BABYLON.Quaternion(),s=new BABYLON.Vector3(),p=new BABYLON.Vector3();
   while(placed<count&&tries<count*9){
    tries++;
    const a=rand(Math.PI*2),r=18+Math.pow(Math.random(),.7)*134;
    const x=Math.cos(a)*r,z=Math.sin(a)*r,y=groundH(x,z);
    if(y<.22)continue;
    if(Math.hypot(x,z)<22)continue;
    if(Math.hypot(x+34,z-48)<15)continue; // player spawn clearing
    const sc=baseScale*rand(.72,1.42);
    const lean=file.startsWith('tree')?rand(-.035,.035):0;
    BABYLON.Quaternion.RotationYawPitchRollToRef(rand(Math.PI*2),lean,lean*.6,q);
    s.set(sc*rand(.85,1.12),sc*rand(.88,1.22)*(file.startsWith('rock')?1.45:1),sc*rand(.85,1.12));
    p.set(x,y-minY*s.y-.06,z);
    BABYLON.Matrix.ComposeToRef(s,q,p,m4);
    mats.set(m4.m,placed*16); placed++;
    if(file.startsWith('tree')&&placed%2===0)addCollider(x,z,.55);
    if(file.startsWith('rock'))addCollider(x,z,targetH*.42);
   }
   const buf=mats.subarray(0,placed*16);
   parts.forEach(m=>{
    m.thinInstanceSetBuffer('matrix',buf.slice(),16,true);
    m.isPickable=file.startsWith('rock')||file.startsWith('tree');
    m.metadata={surface:file.startsWith('rock')?'rock':'wood'};
    m.receiveShadows=true;
    if(settings.quality!=='low')shadowGen.addShadowCaster(m);
   });
   res.meshes.forEach(m=>{if(!parts.includes(m))m.dispose()});
  }catch(e){console.warn('nature',file,e)}
 }
}

/* ---------- audio (audio-design: layered synth, pitch variation, buses) ---------- */
const AudioSys={ctx:null,master:null,
 init(){if(this.ctx)return;try{
  this.ctx=new (window.AudioContext||window.webkitAudioContext)();
  this.master=this.ctx.createGain();this.master.gain.value=.5;
  const comp=this.ctx.createDynamicsCompressor();
  this.master.connect(comp);comp.connect(this.ctx.destination);
 }catch(e){}},
 noise(dur){const b=this.ctx.createBuffer(1,this.ctx.sampleRate*dur,this.ctx.sampleRate);
  const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b},
 shot(kind='assault',dist=0){
  if(!this.ctx)return;const t=this.ctx.currentTime;
  const vol=clamp(1-dist/130,0,1)*.9; if(vol<=.02)return;
  const src=this.ctx.createBufferSource();src.buffer=this.noise(.28);
  const f=this.ctx.createBiquadFilter();f.type='lowpass';
  f.frequency.value=(kind==='sniper'?900:kind==='shotgun'?1100:2400)*rand(.93,1.07);
  const g=this.ctx.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+(kind==='sniper'?.5:.22));
  src.connect(f);f.connect(g);g.connect(this.master);src.start();
  const o=this.ctx.createOscillator();o.type='triangle';
  o.frequency.setValueAtTime(kind==='sniper'?110:170,t);
  o.frequency.exponentialRampToValueAtTime(45,t+.16);
  const og=this.ctx.createGain();og.gain.setValueAtTime(vol*.8,t);
  og.gain.exponentialRampToValueAtTime(.001,t+.2);
  o.connect(og);og.connect(this.master);o.start();o.stop(t+.22);
 },
 blip(freq=880,dur=.08,vol=.25,type='sine'){
  if(!this.ctx)return;const t=this.ctx.currentTime;
  const o=this.ctx.createOscillator();o.type=type;o.frequency.value=freq*rand(.97,1.03);
  const g=this.ctx.createGain();g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(this.master);o.start();o.stop(t+dur+.02);
 },
 hit(){this.blip(1250,.06,.3,'square')},
 kill(){this.blip(660,.12,.35);setTimeout(()=>this.blip(990,.16,.35),90)},
 hurt(){this.blip(180,.18,.4,'sawtooth')},
 reload(){this.blip(320,.07,.2,'square');setTimeout(()=>this.blip(520,.07,.22,'square'),240)},
 pickup(){this.blip(740,.09,.28);setTimeout(()=>this.blip(1100,.12,.28),80)},
 build(){this.blip(240,.1,.3,'triangle')}
};

/* ---------- particles & tracers (game-feel tiers) ---------- */
function burst(pos,color,count=14,speed=5,life=.5,size=.14,gravity=-9){
 const ps=new BABYLON.ParticleSystem('burst',count,scene);
 ps.particleTexture=new BABYLON.Texture('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII=',scene);
 ps.emitter=pos.clone(); ps.minEmitBox=V3(-.1,-.1,-.1); ps.maxEmitBox=V3(.1,.1,.1);
 ps.color1=BABYLON.Color4.FromHexString(color); ps.color2=ps.color1.clone();
 ps.colorDead=new BABYLON.Color4(1,1,1,0);
 ps.minSize=size*.6; ps.maxSize=size*1.5;
 ps.minLifeTime=life*.5; ps.maxLifeTime=life;
 ps.emitRate=count*3; ps.manualEmitCount=count;
 ps.direction1=V3(-1,.2,-1); ps.direction2=V3(1,1,1);
 ps.minEmitPower=speed*.4; ps.maxEmitPower=speed;
 ps.gravity=V3(0,gravity,0); ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_STANDARD;
 ps.disposeOnStop=true; ps.start();
 setTimeout(()=>ps.stop(),60);
}
const tracers=[];
function tracer(from,to,color='#ffb347'){
 const dir=to.subtract(from);const len=dir.length();if(len<1)return;
 const start=from.add(dir.scale(Math.min(.55,len*.2)/len));
 const line=BABYLON.MeshBuilder.CreateTube('tracer',{path:[start,to],radius:.011,tessellation:5},scene);
 line.material=pbr('tracerMat',{color,emissive:color,emissiveI:2.2,alpha:.9});
 line.isPickable=false;
 tracers.push({mesh:line,life:.07});
 while(tracers.length>24){tracers[0].mesh.dispose();tracers.shift()}
}
const shells=[];
const shellMat=pbr('shell',{color:'#c9a227',metallic:.8,roughness:.35});
function ejectShell(pos,side){
 const s=BABYLON.MeshBuilder.CreateCylinder('shell',{diameter:.035,height:.09},scene);
 s.position.copyFrom(pos); s.material=shellMat; s.isPickable=false;
 shells.push({mesh:s,vel:side.scale(rand(1.2,2)).add(V3(0,rand(2,3),0)),spin:rand(8,16),life:1.1});
}
/* snowfall */
let snowPS=null;
function buildSnow(){
 const count=settings.quality==='low'?500:settings.quality==='medium'?1100:2000;
 snowPS=new BABYLON.ParticleSystem('snow',count,scene);
 snowPS.particleTexture=new BABYLON.Texture('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII=',scene);
 snowPS.emitter=V3(0,42,0); snowPS.minEmitBox=V3(-130,0,-130); snowPS.maxEmitBox=V3(130,6,130);
 snowPS.color1=new BABYLON.Color4(1,1,1,.85); snowPS.color2=new BABYLON.Color4(.9,.95,1,.6);
 snowPS.colorDead=new BABYLON.Color4(1,1,1,0);
 snowPS.minSize=.06; snowPS.maxSize=.2; snowPS.minLifeTime=6; snowPS.maxLifeTime=11;
 snowPS.emitRate=count/8; snowPS.direction1=V3(-.6,-1,-.6); snowPS.direction2=V3(.6,-1,.6);
 snowPS.minEmitPower=1.6; snowPS.maxEmitPower=3.2; snowPS.gravity=V3(0,-.4,0);
 snowPS.start();
}

/* ---------- characters ---------- */
const BOT_NAMES=['Vex','Nova','Koda','Rhea','Onyx','Mira','Juno','Sable','Echo','Frost','Wren','Atlas','Ivy','Rune','Sol','Nox','Vale','Orin','Lux','Hale','Bryn','Cato','Zed'];
const BOT_ACCENTS=['#e8483f','#f2b705','#19b8d8','#b45ce0','#37d67a','#ff7a1a','#e04a9a','#4a7de0'];
const SOLDIERS=['soldierRealCamo','soldierRealSnow'];
const BOT_TINTS=['#ffffff','#b9d2ff','#ffd9b0','#c9ffd9','#ffb9c9','#e6d4ff'];
function makeCharacter(name,accent,isPlayer=false,variant='soldierRealSnow'){
 const {root,animationGroups,skeletons}=instantiate(variant,name);
 const n=normalizeHeight(root,1.86);
 root.getChildMeshes().forEach(m=>{
  m.receiveShadows=true; shadowGen.addShadowCaster(m);
  eachMat(m,mat=>{
   // realistic Mint soldier: baked PBR maps stay; bots get a subtle team tint
   const tint=isPlayer?'#7d8ea3':BOT_TINTS[(name.charCodeAt(3)||0)%BOT_TINTS.length];
   if(mat.albedoColor)mat.albedoColor=BABYLON.Color3.FromHexString(tint);
   mat.metallic=0;mat.environmentIntensity=.32;mat.roughness=.86;
   if(mat.emissiveColor)mat.emissiveColor=new BABYLON.Color3(0,0,0);
   if('emissiveIntensity' in mat)mat.emissiveIntensity=0;
  });
  if(m.name.includes('NurbsPath'))m.isVisible=false;
  m.isPickable=false;
 });
 // realistic model already wears vest/backpack/helmet: one smooth accent
 // back panel (rounded capsule) so player/bots read by colour from behind
 const inv=1/(root.scaling.x||1);
 const kit=new BABYLON.TransformNode(name+'_kit',scene);
 kit.parent=root; kit.scaling.set(inv,inv,inv);
 accent=isPlayer?'#ff7a1a':(accent||'#e8483f');
 const packMat=pbr(name+'_pack',{color:accent,bump:fabricNor,bumpLevel:.35,roughness:.9});
 const panel=BABYLON.MeshBuilder.CreateCapsule('accentPanel',{radius:.13,height:.42,capSubdivisions:6,tessellation:14},scene);
 panel.scaling.set(1.15,1,.42); panel.position.set(0,1.28,-.335); panel.material=packMat;
 panel.isPickable=false; panel.receiveShadows=true; shadowGen.addShadowCaster(panel); panel.parent=kit;
 const stripe=BABYLON.MeshBuilder.CreateCapsule('accentStripe',{radius:.045,height:.3,capSubdivisions:4,tessellation:10},scene);
 stripe.rotation.z=Math.PI/2; stripe.position.set(0,1.52,-.345);
 stripe.material=pbr(name+'_stripe',{color:'#f4f7fa',roughness:.6});
 stripe.isPickable=false; stripe.parent=kit;
 const anims={};
 animationGroups.forEach(g=>{
  const key=g.name.split('|').pop();
  if(!anims[key])anims[key]=g;
  g.stop();
 });
 // hitbox capsule for shooting
 const hit=BABYLON.MeshBuilder.CreateCapsule(name+'_hit',{radius:.42,height:1.82},scene);
 hit.isVisible=false; hit.isPickable=true; hit.parent=root;
 hit.position.y=.91/(n.scale||1)* (n.scale||1); hit.position.y=.91;
 // root may be scaled; counter-scale hitbox so world size stays human
 const rs=root.scaling.x||1; hit.scaling.set(1/rs,1/rs,1/rs); hit.position.y=.91/rs;
 return {root,anims,hit,scale:n.scale,currentAnim:null};
}
const ANIM_MAP={Run:['Walk',1.95],Death:['Defeat',1],Attacking_Idle:['Shoot_OneHanded',1.6]};
function playAnim(ch,key,loop=true,speed=1){
 if(ch.currentAnim===key)return;
 if(!ch.anims[key]&&ANIM_MAP[key]){speed*=ANIM_MAP[key][1];key=ANIM_MAP[key][0]}
 const g=ch.anims[key]||ch.anims['Idle'];
 if(!g)return;
 Object.values(ch.anims).forEach(a=>{if(a!==g&&a.isPlaying)a.stop()});
 g.start(loop,speed); ch.currentAnim=key;
}
function attachWeapon(ch,weaponId){
 if(ch.weaponMesh){ch.weaponMesh.dispose();ch.weaponMesh=null}
 const {root}=instantiate(weaponId,'wpn_'+weaponId);
 const targetLen={assault:1.12,shotgun:1.15,sniper:1.5,pistol:.42}[weaponId]||1.05;
 root.computeWorldMatrix(true);
 let bb=root.getHierarchyBoundingVectors(true);
 const len=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)||1;
 root.scaling.scaleInPlace(targetLen/len*1.3);
 root.getChildMeshes().forEach(m=>{m.isPickable=false;shadowGen.addShadowCaster(m);
  if(m.material&&m.material.albedoColor){
   m.material=m.material.clone(m.name+'_gun');
   m.material.albedoColor=m.material.albedoColor.scale(.38);
   m.material.albedoTexture=metalPhoto;m.material.bumpTexture=metalNor;
   m.material.metallicRoughnessTexture=metalRough;
   m.material.metallic=.78;m.material.roughness=.55;m.material.environmentIntensity=.75;
   if(m.material.emissiveColor)m.material.emissiveColor=new BABYLON.Color3(0,0,0);
  }else m.material=pbr('gunmetal',{color:'#1c232b',metallic:.6,roughness:.4});});
 // parent to body root: barrel along local +Z, clear of torso, readable silhouette
 root.parent=ch.root;
 const inv=1/(ch.root.scaling.x||1);
 root.scaling.scaleInPlace(inv);
 root.position.set(.26,1.38,.42); root.rotation.x=-.04;
 // optic + suppressor + foregrip attachments (procedural, metal/polymer)
 const att=new BABYLON.TransformNode('wpnAtt',scene); att.parent=root;
 const attMat=pbr('wpnAttMat',{color:'#39424b',tex:metalPhoto,bump:metalNor,metallic:.7,roughness:.6,env:.7});
 const glassMat=pbr('opticGlass',{color:'#7fd0f5',emissive:'#2e7ea8',emissiveI:.7,roughness:.1,metallic:.2,env:1});
 const optic=BABYLON.MeshBuilder.CreateCylinder('optic',{diameter:.09,height:.22,tessellation:14},scene);
 optic.rotation.x=Math.PI/2; optic.position.set(0,.16,.05); optic.material=attMat; optic.isPickable=false; optic.parent=att;
 const lens=BABYLON.MeshBuilder.CreateCylinder('opticLens',{diameter:.07,height:.02,tessellation:14},scene);
 lens.rotation.x=Math.PI/2; lens.position.set(0,.16,-.07); lens.material=glassMat; lens.isPickable=false; lens.parent=att;
 const supp=BABYLON.MeshBuilder.CreateCylinder('suppressor',{diameter:.075,height:.3,tessellation:14},scene);
 supp.rotation.x=Math.PI/2; supp.position.set(0,.02,.62); supp.material=attMat; supp.isPickable=false; supp.parent=att;
 const gloveMat=pbr('gloveMat',{color:'#242b26',tex:fabricPhoto,bump:fabricNor,roughness:.95});
 const gloveF=BABYLON.MeshBuilder.CreateSphere('gloveF',{diameter:.15,segments:12},scene);
 gloveF.scaling.set(.85,.7,1.25); gloveF.position.set(0,-.17,.34); gloveF.material=gloveMat; gloveF.isPickable=false; gloveF.parent=att;
 const gloveR=BABYLON.MeshBuilder.CreateSphere('gloveR',{diameter:.15,segments:12},scene);
 gloveR.scaling.set(.85,.75,1.2); gloveR.position.set(0,-.15,-.22); gloveR.material=gloveMat; gloveR.isPickable=false; gloveR.parent=att;
 const grip=BABYLON.MeshBuilder.CreateBox('foregrip',{width:.06,height:.18,depth:.09},scene);
 grip.position.set(0,-.14,.34); grip.rotation.x=.3; grip.material=attMat; grip.isPickable=false; grip.parent=att;
 root.rotationQuaternion=null;
 root.rotation.set(0,Math.PI/2,0);
 ch.weaponBasePos=root.position.clone();
 ch.weaponMesh=root;
 ch.weaponId=weaponId;
 return root;
}
function muzzleWorld(ch){
 if(ch.weaponMesh){
  ch.weaponMesh.computeWorldMatrix(true);
  const bb=ch.weaponMesh.getHierarchyBoundingVectors(true);
  const c=bb.min.add(bb.max).scale(.5);
  const fwd=new BABYLON.Vector3(Math.sin(ch.yaw||0),0,Math.cos(ch.yaw||0));
  return c.add(fwd.scale(.45)).add(V3(0,.05,0));
 }
 return ch.root.position.add(V3(0,1.45,0));
}

/* ---------- game state ---------- */
const G={
 state:'menu',mode:settings.mode,diff:settings.diff,time:0,
 player:null,bots:[],loot:[],walls:[],
 storm:{radius:175,target:175,center:V3(0,0,0),timer:45,phase:0,mesh:null},
 kills:0,alive:0,teamScore:0,enemyScore:0,graceUntil:0,startedAt:0,
 yaw:2.6,pitch:-.12,ads:false,firing:false,trauma:0,recoil:0,spreadHeat:0,
 weaponIdx:0,ammo:{},reserve:{},reloading:0,nextShot:0,wood:60,heals:2,shields:1,
 velY:0,grounded:true,jumps:0,healTimer:0
};
WEAPONS.forEach(w=>{G.ammo[w.id]=w.mag;G.reserve[w.id]=w.id==='assault'?180:w.id==='pistol'?60:36});
const input={keys:{},joyX:0,joyY:0,lookDX:0,lookDY:0};
function diff(){return DIFFS[G.diff]}

function spawnPoint(minR=45,maxR=125){
 for(let i=0;i<40;i++){
  const a=rand(Math.PI*2),r=rand(minR,maxR),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(groundH(x,z)>.4)return V3(x,groundH(x,z),z);
 }
 return V3(30,groundH(30,30),30);
}
function resolveColliders(pos,radius=.55){
 for(const c of colliders){
  const dx=pos.x-c.x,dz=pos.z-c.z,d=Math.hypot(dx,dz),min=c.r+radius;
  if(d<min&&d>.001){pos.x=c.x+dx/d*min;pos.z=c.z+dz/d*min}
 }
 for(const b of boxes){
  if(pos.y>b.top-.4)continue;
  const cx=clamp(pos.x,b.minX,b.maxX),cz=clamp(pos.z,b.minZ,b.maxZ);
  const dx=pos.x-cx,dz=pos.z-cz,d=Math.hypot(dx,dz);
  if(d<radius){
   if(d>.001){pos.x=cx+dx/d*radius;pos.z=cz+dz/d*radius}
   else pos.x=b.maxX+radius;
  }
 }
 const d=Math.hypot(pos.x,pos.z);
 if(d>168){pos.x*=168/d;pos.z*=168/d}
}
function makeBot(i){
 const ch=makeCharacter('bot'+i,BOT_ACCENTS[i%BOT_ACCENTS.length],false,SOLDIERS[i%SOLDIERS.length]);
 const pos=spawnPoint(38,128);
 ch.root.position.copyFrom(pos);
 const weapon=WEAPONS[Math.floor(rand(WEAPONS.length))];
 attachWeapon(ch,weapon.id);
 const team=G.mode==='team'?(i%2===0?'ally':'enemy'):'ffa';
 const bot={ch,name:BOT_NAMES[i%BOT_NAMES.length],hp:diff().hp,maxHp:diff().hp,shield:rand(0,50),
  alive:true,team,weapon,yaw:rand(Math.PI*2),state:'roam',targetPos:spawnPoint(20,120),
  reactAt:0,lastShot:0,strafeDir:1,strafeAt:0,coverPos:null,hitFlash:0,label:null,respawnAt:0};
 ch.hit.metadata={bot};
 ch.yaw=bot.yaw;
 const label=document.createElement('div');
 label.className='botlabel';
 label.innerHTML=`<span>${bot.name}</span><div class="hpwrap"><div class="hpfill" style="width:100%"></div></div>`;
 $('labels').appendChild(label); bot.label=label;
 return bot;
}
function makePlayer(){
 const ch=makeCharacter('player','#ff7a1a',true,'soldierRealSnow');
 const pos=V3(-34,0,48); pos.y=groundH(pos.x,pos.z);
 ch.root.position.copyFrom(pos);
 attachWeapon(ch,WEAPONS[G.weaponIdx].id);
 return {ch,hp:100,shield:50,alive:true};
}
/* loot */
const lootGroup=new BABYLON.TransformNode('loot',scene);
function spawnLoot(){
 G.loot.forEach(l=>l.mesh.dispose()); G.loot=[];
 const kinds=['weapon','weapon','heal','shield','ammo','weapon','heal','shield'];
 for(let i=0;i<34;i++){
  const kind=kinds[i%kinds.length];
  const pos=spawnPoint(16,130); pos.y=groundH(pos.x,pos.z);
  let mesh;
  if(kind==='weapon'){
   const w=WEAPONS[Math.floor(rand(WEAPONS.length))];
   const inst=instantiate(w.id,'loot_'+w.id); mesh=inst.root;
   mesh.computeWorldMatrix(true);
   const bb=mesh.getHierarchyBoundingVectors(true);
   const len=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)||1;
   mesh.scaling.scaleInPlace(.95/len);
   mesh.position.copyFrom(pos).y+=.55;
   mesh.rotation.y=rand(Math.PI*2);
   var lootWeapon=w;
  }else{
   mesh=BABYLON.MeshBuilder.CreateBox('lootBox',{size:.55},scene);
   mesh.position.copyFrom(pos).y+=.6;
   mesh.material=pbr('lootMat'+kind,{color:kind==='heal'?'#e8f6ee':kind==='shield'?'#bfe6ff':'#ffe2a8',
    emissive:kind==='heal'?'#37d67a':kind==='shield'?'#2ea8e0':'#e0a32e',emissiveI:.9,roughness:.35});
   var lootWeapon=null;
  }
  mesh.getChildMeshes?.().forEach(m=>m.isPickable=false);
  if(mesh.isPickable!==undefined)mesh.isPickable=false;
  const beam=BABYLON.MeshBuilder.CreateCylinder('beam',{diameter:.16,height:5},scene);
  beam.position.copyFrom(pos).y+=2.5;
  beam.material=pbr('beamMat',{color:'#bfe6ff',emissive:'#5db9e8',emissiveI:.75,alpha:.2});
  beam.isPickable=false;
  G.loot.push({kind,weapon:lootWeapon,mesh,beam,pos:pos.clone(),taken:false,phase:rand(6)});
 }
}
/* storm wall */
function buildStorm(){
 if(G.storm.mesh)G.storm.mesh.dispose();
 const m=BABYLON.MeshBuilder.CreateCylinder('storm',{diameter:2,height:260,tessellation:72,
  sideOrientation:BABYLON.Mesh.BACKSIDE},scene);
 m.position.y=118; m.isPickable=false;
 BABYLON.Effect.ShadersStore['sdStormVertexShader']=
  'precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 vUv;varying vec3 vP;'+
  'void main(){vUv=uv;vP=position;gl_Position=worldViewProjection*vec4(position,1.0);}';
 BABYLON.Effect.ShadersStore['sdStormFragmentShader']=
  'precision highp float;varying vec2 vUv;varying vec3 vP;uniform float uTime;'+
  'void main(){float streak=.5+.5*sin(vUv.x*420.+sin(vUv.y*9.-uTime*1.4)*3.);'+
  'float hy=vP.y/260.+.5;float vert=smoothstep(0.,.3,hy)*smoothstep(1.,.45,hy);'+
  'vec3 col=mix(vec3(.5,.78,.95),vec3(.88,.96,1.),streak);'+
  'gl_FragColor=vec4(col,(.05+.09*streak)*vert);}';
 const sm=new BABYLON.ShaderMaterial('stormMat',scene,{vertex:'sdStorm',fragment:'sdStorm'},
  {uniforms:['worldViewProjection','uTime'],needAlphaBlending:true});
 sm.setFloat('uTime',0); sm.backFaceCulling=false; sm.disableDepthWrite=true; m.renderingGroupId=2;
 m.material=sm; G.storm.mesh=m; G.storm.mat=sm;
}
buildStorm();

/* ---------- combat (fps-shooter skill) ---------- */
function raycastShot(origin,dir,maxDist,ignoreBot=null){
 const ray=new BABYLON.Ray(origin,dir,maxDist);
 const hit=scene.pickWithRay(ray,m=>{
  if(!m.isPickable)return false;
  if(ignoreBot&&m.metadata?.bot===ignoreBot)return false;
  if(m.metadata?.playerHit)return false;
  return true;
 });
 return hit;
}
function surfaceColor(s){
 return {snow:'#ffffff',rock:'#8b96a1',metal:'#ffb35c',concrete:'#cfd6db',wood:'#a97c50',asphalt:'#5a626b',flesh:'#ff6b6b'}[s]||'#e8f2f8';
}
function damageNumber(worldPos,amount,crit){
 const el=document.createElement('div');
 el.className='dmgnum'+(crit?' crit':'');
 el.textContent=Math.round(amount);
 el.style.fontSize=crit?'24px':'17px';
 $('dmgnums').appendChild(el);
 el.dataset.x=worldPos.x;el.dataset.y=worldPos.y+.4;el.dataset.z=worldPos.z;
 setTimeout(()=>el.remove(),820);
}
function killFeed(text){
 const d=document.createElement('div'); d.textContent=text;
 $('killfeed').appendChild(d);
 while($('killfeed').children.length>5)$('killfeed').firstChild.remove();
 setTimeout(()=>d.remove(),4200);
}
function hurtPlayer(amount,fromName){
 if(!G.player?.alive||G.state!=='playing')return;
 if(G.time<G.graceUntil)return; // spawn protection, esp. easy
 let rest=amount;
 if(G.player.shield>0){const absorbed=Math.min(G.player.shield,rest);G.player.shield-=absorbed;rest-=absorbed}
 G.player.hp-=rest;
 $('hurt').style.opacity=.9; setTimeout(()=>$('hurt').style.opacity=0,160);
 G.trauma=Math.min(1,G.trauma+.35);
 AudioSys.hurt(); updateHUD();
 if(G.player.hp<=0){
  if(G.mode==='team'){
   G.enemyScore++; G.player.hp=100;G.player.shield=50;
   const p=spawnPoint(30,70); G.player.ch.root.position.copyFrom(p);
   centerMsg('عدت إلى القتال'); updateHUD(); checkTeamWin();
  }else endGame(false,fromName);
 }
}
function damageBot(bot,amount,crit,byPlayer=true){
 if(!bot.alive)return;
 let rest=amount;
 if(bot.shield>0){const a=Math.min(bot.shield,rest);bot.shield-=a;rest-=a}
 bot.hp-=rest; bot.hitFlash=.18;
 playAnim(bot.ch,'RecieveHit',false,1.4);
 setTimeout(()=>{if(bot.alive)bot.ch.currentAnim=null},320);
 // flinch knockback away from player
 const away=bot.ch.root.position.subtract(G.player.ch.root.position); away.y=0;
 if(away.lengthSquared()>.01)bot.ch.root.position.addInPlace(away.normalize().scale(.22));
 if(bot.hp<=0){
  bot.alive=false;
  playAnim(bot.ch,'Death',false,1);
  bot.label.style.display='none';
  burst(bot.ch.root.position.add(V3(0,1,0)),'#bfe9ff',26,6,.8,.18);
  if(byPlayer){G.kills++;AudioSys.kill();killFeed(`قضيت على ${bot.name}`);centerMsg('أقصيت '+bot.name,1100)}
  else killFeed(`ابتلعت العاصفة ${bot.name}`);
  if(G.mode==='team'){
   if(bot.team==='enemy')G.teamScore++; else G.enemyScore++;
   bot.respawnAt=G.time+4; checkTeamWin();
  }
  updateAlive(); updateHUD();
  if(G.mode!=='team'&&G.bots.every(b=>!b.alive||b.team==='ally'))endGame(true);
 }
}
function checkTeamWin(){
 if(G.mode!=='team'||G.state!=='playing')return;
 if(G.teamScore>=12)endGame(true);
 else if(G.enemyScore>=12)endGame(false,'الفريق الخصم');
}
function updateAlive(){
 G.alive=1+G.bots.filter(b=>b.alive).length;
 $('alivePill').textContent=G.mode==='team'?`النتيجة ${G.teamScore} — ${G.enemyScore}`:'المتبقّون '+G.alive;
}
function centerMsg(text,ms=1800){
 $('centerMsg').textContent=text;
 clearTimeout(centerMsg._t);
 centerMsg._t=setTimeout(()=>$('centerMsg').textContent='',ms);
}

function cameraForward(){
 return V3(Math.sin(G.yaw)*Math.cos(G.pitch),Math.sin(G.pitch),Math.cos(G.yaw)*Math.cos(G.pitch)).normalize();
}
function tryFire(now){
 const w=WEAPONS[G.weaponIdx];
 if(G.state!=='playing'||!G.player.alive||G.reloading>0)return;
 if(now<G.nextShot)return;
 if(G.ammo[w.id]<=0){AudioSys.blip(200,.05,.2,'square');startReload();G.nextShot=now+.3;return}
 // scheduled fire clock (fps-shooter Pattern 1): no banking, no FPS-dependent rate
 if(G.nextShot<now-1/w.rate)G.nextShot=now;
 G.nextShot+=1/w.rate;
 G.ammo[w.id]--;
 const camPos=camera.position.clone();
 const baseDir=cameraForward();
 const muzzle=muzzleWorld(G.player.ch);
 const pellets=w.pellets||1;
 let hitAny=false;
 for(let p=0;p<pellets;p++){
  const spread=w.spread*(G.ads?.35:1)*(1+G.spreadHeat*2.2);
  const dir=baseDir.clone();
  dir.x+=rand(-spread,spread);dir.y+=rand(-spread,spread);dir.z+=rand(-spread,spread);
  dir.normalize();
  const hit=raycastShot(camPos,dir,w.range);
  const end=hit?.hit?hit.pickedPoint:camPos.add(dir.scale(w.range));
  tracer(muzzle,end);
  if(hit?.hit){
   const bot=hit.pickedMesh.metadata?.bot;
   const surf=bot?'flesh':(hit.pickedMesh.metadata?.surface||'snow');
   burst(end,surfaceColor(surf),bot?16:12,bot?4:5,.5,.13);
   if(bot&&bot.alive&&!(G.mode==='team'&&bot.team==='ally')){
    const dist=camPos.subtract(bot.ch.root.position).length();
    const fall=clamp(1-Math.max(0,dist-28)/160,.45,1);
    const crit=hit.pickedPoint.y>bot.ch.root.position.y+1.45;
    const dmg=w.dmg*fall*(crit?1.9:1);
    damageBot(bot,dmg,crit,true);
    damageNumber(hit.pickedPoint,dmg,crit);
    hitAny=true;
   }
  }
 }
 // muzzle flash + light + shell + recoil (game-feel bundle)
 burst(muzzle,'#ffd98a',7,2.2,.16,.2,0);
 const fl=new BABYLON.PointLight('flash',muzzle,scene);
 fl.diffuse=new BABYLON.Color3(1,.82,.5); fl.intensity=55; fl.range=9;
 setTimeout(()=>fl.dispose(),45);
 const right=V3(Math.cos(G.yaw),0,-Math.sin(G.yaw));
 ejectShell(muzzle,right);
 G.recoil=Math.min(.09,G.recoil+w.recoil);
 G.spreadHeat=Math.min(1,G.spreadHeat+.16*w.kick);
 G.trauma=Math.min(1,G.trauma+.1*w.kick);
 playAnim(G.player.ch,'Attacking_Idle',true,2.2);
 AudioSys.shot(w.id,0);
 if(hitAny){
  $('hitmarker').style.opacity=1;
  $('hitmarker').style.transform='translate(-50%,-50%) scale(1)';
  AudioSys.hit();
  setTimeout(()=>$('hitmarker').style.opacity=0,650);
 }
 updateHUD();
 if(G.ammo[w.id]===0)startReload();
}
function startReload(){
 const w=WEAPONS[G.weaponIdx];
 if(G.reloading>0||G.ammo[w.id]>=w.mag||G.reserve[w.id]<=0)return;
 G.reloading=w.reload; AudioSys.reload();
 centerMsg('إعادة تلقيم…',700);
}
function switchWeapon(idx){
 if(idx===G.weaponIdx||!WEAPONS[idx])return;
 G.weaponIdx=idx; G.reloading=0;
 attachWeapon(G.player.ch,WEAPONS[idx].id);
 AudioSys.blip(520,.06,.2,'square');
 updateHUD();
}
/* bot shooting with difficulty accuracy/reaction */
function botShoot(bot){
 const target=bot.targetEntity;
 if(!target)return;
 const from=muzzleWorld(bot.ch);
 const targetPos=target===G.player
  ?G.player.ch.root.position.add(V3(0,1.25,0))
  :target.ch.root.position.add(V3(0,1.25,0));
 const dist=from.subtract(targetPos).length();
 const acc=diff().accuracy*(bot.weapon.id==='sniper'?1.3:1);
 const err=(1-acc)*.14;
 const dir=targetPos.subtract(from).normalize();
 dir.x+=rand(-err,err);dir.y+=rand(-err,err)*.7;dir.z+=rand(-err,err);
 dir.normalize();
 const hit=raycastShot(from,dir,bot.weapon.range,bot);
 const end=hit?.hit?hit.pickedPoint:from.add(dir.scale(bot.weapon.range));
 tracer(from,end,'#ff7a5c');
 burst(from,'#ffd98a',5,2,.14,.17,0);
 AudioSys.shot(bot.weapon.id,dist);
 if(hit?.hit){
  burst(end,surfaceColor(hit.pickedMesh.metadata?.surface||'snow'),10,4.5,.45,.12);
  const hitBot=hit.pickedMesh.metadata?.bot;
  if(target===G.player){
   // direct hit test: ray passed near player capsule
   const pp=G.player.ch.root.position.add(V3(0,1,0));
   const toP=pp.subtract(from);
   const proj=BABYLON.Vector3.Dot(toP,dir);
   const closest=from.add(dir.scale(proj));
   if(proj>0&&closest.subtract(pp).length()<.62&&(!hitBot||hit.distance>proj-1)){
    hurtPlayer(diff().damage*rand(.8,1.25),bot.name);
   }
  }else if(hitBot===target){
   damageBot(target,diff().damage*2.2,false,false);
  }
 }
 playAnim(bot.ch,'Attacking_Idle',true,2);
}
/* ---------- bot AI (game-ai: perceive -> decide -> steer, FSM) ---------- */
function lineOfSight(a,b){
 const dir=b.subtract(a); const dist=dir.length();
 const hit=raycastShot(a,dir.normalize(),dist);
 return !hit?.hit||hit.distance>dist-1.2;
}
function updateBot(bot,dt){
 if(!bot.alive){
  if(G.mode==='team'&&G.time>=bot.respawnAt&&G.state==='playing'){
   bot.alive=true;bot.hp=bot.maxHp;bot.shield=30;
   bot.ch.root.position.copyFrom(spawnPoint(35,90));
   bot.ch.currentAnim=null;bot.label.style.display='';
   updateAlive();
  }
  return;
 }
 const pos=bot.ch.root.position;
 const d=diff();
 // storm damage
 const stormDist=Math.hypot(pos.x-G.storm.center.x,pos.z-G.storm.center.z);
 if(stormDist>G.storm.radius&&G.mode!=='team'){
  bot.hp-=dt*4;
  if(bot.hp<=0){damageBot(bot,999,false,false);return}
 }
 // perceive (throttled by reaction stat)
 bot.perceiveAt=(bot.perceiveAt||0)-dt;
 if(bot.perceiveAt<=0){
  bot.perceiveAt=.18;
  let best=null,bestDist=1e9;
  const candidates=[];
  if(G.player.alive&&!(G.mode==='team'&&bot.team==='ally'))candidates.push(G.player);
  G.bots.forEach(o=>{
   if(o===bot||!o.alive)return;
   if(G.mode==='team'&&o.team===bot.team)return;
   candidates.push(o);
  });
  for(const c of candidates){
   const cp=c.ch.root.position;
   const dist=pos.subtract(cp).length();
   if(dist<d.aggro&&dist<bestDist&&lineOfSight(pos.add(V3(0,1.5,0)),cp.add(V3(0,1.2,0)))){
    best=c;bestDist=dist;
   }
  }
  if(best&&bot.targetEntity!==best){bot.reactAt=G.time+d.reaction*rand(.8,1.25)}
  bot.targetEntity=best; bot.targetDist=bestDist;
 }
 let moveDir=null,speed=4.6*d.speed,aiming=false;
 if(bot.targetEntity&&G.time>=bot.reactAt){
  bot.state='combat'; aiming=true;
  const tp=bot.targetEntity.ch.root.position;
  const toT=tp.subtract(pos); toT.y=0;
  const dist=toT.length();
  bot.yaw=Math.atan2(toT.x,toT.z);
  if(G.time>bot.strafeAt){bot.strafeDir*=-1;bot.strafeAt=G.time+rand(.7,1.6)}
  const strafe=V3(Math.cos(bot.yaw),0,-Math.sin(bot.yaw)).scale(bot.strafeDir);
  if(dist>26)moveDir=toT.normalize();
  else if(dist<10)moveDir=toT.normalize().scale(-1).add(strafe.scale(.6)).normalize();
  else moveDir=strafe;
  speed=3.6*d.speed;
  if(G.time-bot.lastShot>d.fireGap*rand(.85,1.3)&&dist<95){
   bot.lastShot=G.time; botShoot(bot);
  }
 }else{
  bot.state='roam';
  if(!bot.targetPos||pos.subtract(bot.targetPos).length()<4||Math.hypot(bot.targetPos.x,bot.targetPos.z)>G.storm.radius-8){
   const a=rand(Math.PI*2),r=rand(8,Math.max(14,G.storm.radius-14));
   bot.targetPos=V3(G.storm.center.x+Math.cos(a)*r,0,G.storm.center.z+Math.sin(a)*r);
  }
  const toT=bot.targetPos.subtract(pos); toT.y=0;
  if(toT.length()>1.5){moveDir=toT.normalize();bot.yaw=Math.atan2(toT.x,toT.z)}
 }
 if(moveDir){
  pos.addInPlace(moveDir.scale(speed*dt));
  resolveColliders(pos,.55);
  playAnim(bot.ch,aiming?'Walk':'Run',true,aiming?1:1.15);
 }else playAnim(bot.ch,aiming?'Attacking_Idle':'Idle',true,1);
 pos.y=groundH(pos.x,pos.z);
 // smooth facing
 let dy=bot.yaw-bot.ch.root.rotation.y;
 while(dy>Math.PI)dy-=Math.PI*2; while(dy<-Math.PI)dy+=Math.PI*2;
 bot.ch.root.rotation.y+=dy*Math.min(1,dt*9);
 bot.ch.yaw=bot.ch.root.rotation.y;
 if(bot.hitFlash>0)bot.hitFlash-=dt;
}

/* ---------- player + camera (camera-systems: exp smoothing, spring arm) ---------- */
function updatePlayer(dt){
 if(!G.player?.alive)return;
 const pos=G.player.ch.root.position;
 const k=input.keys;
 let mx=0,mz=0;
 if(k['KeyW']||k['ArrowUp'])mz+=1;
 if(k['KeyS']||k['ArrowDown'])mz-=1;
 if(k['KeyA']||k['ArrowLeft'])mx-=1;   // left arrow = strafe left
 if(k['KeyD']||k['ArrowRight'])mx+=1;  // right arrow = strafe right
 mx+=input.joyX; mz+=-input.joyY;
 const mag=Math.hypot(mx,mz);
 if(mag>1){mx/=mag;mz/=mag}
 const sprint=(k['ShiftLeft']||k['ShiftRight'])&&mz>0&&!G.ads;
 const speed=(G.ads?3.4:sprint?8.6:5.8)*(G.mode==='zero'?1.14:1);
 const sin=Math.sin(G.yaw),cos=Math.cos(G.yaw);
 const move=V3(sin*mz+cos*mx,0,cos*mz-sin*mx);
 if(move.lengthSquared()>.001){
  pos.addInPlace(move.scale(speed*dt));
  resolveColliders(pos,.55);
 }
 // jump / gravity
 const groundY=groundH(pos.x,pos.z);
 if(G.velY!==0||pos.y>groundY+.01){
  G.velY-=24*dt; pos.y+=G.velY*dt;
  if(pos.y<=groundY){
   if(G.velY<-7){burst(pos.clone(),' #ffffff'.trim(),12,3,.45,.15);G.trauma=Math.min(1,G.trauma+.18)}
   pos.y=groundY;G.velY=0;G.grounded=true;G.jumps=0;
  }
 }else{pos.y=groundY;G.grounded=true}
 // facing: aim direction when ADS/firing, movement otherwise
 const aiming=G.ads||G.firing;
 let targetYaw=G.yaw;
 if(!aiming&&move.lengthSquared()>.01)targetYaw=Math.atan2(move.x,move.z);
 let dy=targetYaw-G.player.ch.root.rotation.y;
 while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
 G.player.ch.root.rotation.y+=dy*Math.min(1,dt*12);
 G.player.ch.yaw=G.player.ch.root.rotation.y;
 const moving=mag>.12;
 if(!G.grounded)playAnim(G.player.ch,'Walk',true,.6);
 else if(aiming)playAnim(G.player.ch,'Attacking_Idle',true,moving?1.4:1);
 else if(moving)playAnim(G.player.ch,sprint?'Run':'Walk',true,sprint?1.15:1.1);
 else playAnim(G.player.ch,'Idle',true,1);
 // storm damage
 const sd=Math.hypot(pos.x-G.storm.center.x,pos.z-G.storm.center.z);
 if(sd>G.storm.radius&&G.mode!=='team'&&G.time>G.graceUntil){
  G.player.hp-=dt*3.2; updateHUD();
  if(G.player.hp<=0)endGame(false,'العاصفة');
 }
 // heal channel
 if(G.healTimer>0){
  G.healTimer-=dt;
  if(G.healTimer<=0){G.player.hp=Math.min(100,G.player.hp+45);AudioSys.pickup();updateHUD()}
 }
 // camera: over-shoulder spring arm with collision pull-in
 const adsT=G.ads?1:0;
 G.adsBlend=lerp(G.adsBlend||0,adsT,1-Math.exp(-14*dt));
 const portrait=innerWidth<innerHeight;const dist=lerp(portrait?8.6:6.8,portrait?5.2:4.0,G.adsBlend);
 const shoulder=lerp(portrait?.45:.9,portrait?.55:.95,G.adsBlend);
 const head=pos.add(V3(0,1.72,0));
 const back=cameraForward().scale(-1);
 const right=V3(Math.cos(G.yaw),0,-Math.sin(G.yaw));
 let camTarget=head.add(back.scale(dist)).add(right.scale(shoulder));
 camTarget.y=Math.max(camTarget.y,groundH(camTarget.x,camTarget.z)+.5);
 // pull in if wall between head and camera
 const toCam=camTarget.subtract(head);const camDist=toCam.length();
 const hit=scene.pickWithRay(new BABYLON.Ray(head,toCam.normalize(),camDist),
  m=>m.isPickable&&!m.metadata?.bot&&!m.metadata?.playerHit);
 if(hit?.hit&&hit.distance<camDist)camTarget=head.add(toCam.normalize().scale(Math.max(1.1,hit.distance-.35)));
 const smooth=1-Math.exp(-22*dt);
 camera.position=BABYLON.Vector3.Lerp(camera.position,camTarget,smooth);
 // trauma shake + recoil offset (game-feel)
 G.trauma=Math.max(0,G.trauma-dt*1.7);
 G.recoil=lerp(G.recoil,0,1-Math.exp(-9*dt));
 G.spreadHeat=Math.max(0,G.spreadHeat-dt*2.4);
 const shake=G.trauma*G.trauma*.05;
 const lookDir=V3(
  Math.sin(G.yaw)*Math.cos(G.pitch+G.recoil),
  Math.sin(G.pitch+G.recoil),
  Math.cos(G.yaw)*Math.cos(G.pitch+G.recoil)).normalize();
 camera.setTarget(camera.position.add(lookDir.scale(30)).add(V3(
  Math.sin(G.time*47)*shake,Math.cos(G.time*53)*shake,0)));
 const w=WEAPONS[G.weaponIdx];
 camera.fov=lerp(portrait?1.22:1.05,(portrait?1.22:1.05)/w.zoom,G.adsBlend);
 $('crosshair').style.setProperty('--sp',(3+G.spreadHeat*13+(moving?4:0))+'px');
}
function jump(){
 if(G.state!=='playing')return;
 const maxJumps=G.mode==='zero'?2:1;
 if(G.grounded||G.jumps<maxJumps){
  G.velY=9.2;G.grounded=false;G.jumps++;
  AudioSys.blip(300,.08,.15,'triangle');
 }
}
/* building */
const wallMat=()=>pbr('wallMat',{color:'#a8d8ee',emissive:'#5ec8f0',emissiveI:.35,roughness:.3,alpha:.88});
function buildPiece(ramp=false){
 if(G.mode==='zero'){centerMsg('البناء معطّل في هذا النمط',900);return}
 if(G.wood<10){centerMsg('لا خشب كافٍ — اجمع من الصناديق',1100);return}
 G.wood-=10;
 const pos=G.player.ch.root.position;
 const fwd=V3(Math.sin(G.yaw),0,Math.cos(G.yaw));
 const at=pos.add(fwd.scale(2.6)); at.y=groundH(at.x,at.z);
 let mesh;
 if(ramp){
  mesh=BABYLON.MeshBuilder.CreateBox('ramp',{width:3.4,height:.28,depth:4.2},scene);
  mesh.position.set(at.x,at.y+1.15,at.z);
  mesh.rotation.y=G.yaw; mesh.rotation.x=-.62;
 }else{
  mesh=BABYLON.MeshBuilder.CreateBox('wall',{width:3.4,height:2.7,depth:.28},scene);
  mesh.position.set(at.x,at.y+1.35,at.z);
  mesh.rotation.y=G.yaw;
  boxes.push({minX:at.x-1.6,maxX:at.x+1.6,minZ:at.z-1.6,maxZ:at.z+1.6,top:at.y+2.7});
 }
 mesh.material=wallMat(); mesh.receiveShadows=true; shadowGen.addShadowCaster(mesh);
 mesh.metadata={surface:'metal',built:true}; pickables.push(mesh);
 G.walls.push(mesh);
 burst(at.add(V3(0,1.2,0)),'#bfe9ff',16,4,.5,.15);
 AudioSys.build(); updateHUD();
}
/* loot pickup */
function tryPickup(){
 const pos=G.player.ch.root.position;
 let best=null,bd=3.2;
 for(const l of G.loot){
  if(l.taken)continue;
  const d=pos.subtract(l.pos).length();
  if(d<bd){bd=d;best=l}
 }
 if(!best)return;
 best.taken=true; best.mesh.dispose(); best.beam.dispose();
 if(best.kind==='weapon'){
  const idx=WEAPONS.findIndex(w=>w.id===best.weapon.id);
  G.reserve[best.weapon.id]+=best.weapon.mag*2;
  switchWeapon(idx);
  centerMsg(best.weapon.name,1100);
 }else if(best.kind==='heal'){G.heals++;centerMsg('حقيبة علاج +1',1000)}
 else if(best.kind==='shield'){G.shields++;centerMsg('درع +1',1000)}
 else{WEAPONS.forEach(w=>G.reserve[w.id]+=w.mag);centerMsg('ذخيرة إضافية',1000)}
 G.wood+=15;
 AudioSys.pickup(); updateHUD();
}
/* ---------- HUD (game-ui-ux: corner anchored, event-driven) ---------- */
function updateHUD(){
 if(!G.player)return;
 const w=WEAPONS[G.weaponIdx];
 $('hpNum').textContent=Math.max(0,Math.ceil(G.player.hp));
 $('shieldNum').textContent=Math.max(0,Math.ceil(G.player.shield));
 $('hpBar').style.width=clamp(G.player.hp,0,100)+'%';
 $('shieldBar').style.width=clamp(G.player.shield,0,100)+'%';
 $('weaponName').textContent=w.name;
 $('ammo').innerHTML=`${G.ammo[w.id]} <small>/ ${G.reserve[w.id]}</small>`;
 $('woodPill').textContent=G.mode==='zero'?'قفزة مزدوجة مفعّلة':`خشب ${G.wood} · Q جدار · V منحدر`;
 $('healPill').textContent=`Z علاج ×${G.heals} · X درع ×${G.shields}`;
 $('slots').innerHTML=WEAPONS.map((ww,i)=>
  `<div class="slot ${i===G.weaponIdx?'sel':''}">${i+1}<br>${ww.short}</div>`).join('');
 $('modePill').textContent=MODES[G.mode];
 $('diffPill').textContent=diff().name;
}
function drawMinimap(){
 const c=$('minimap'),ctx=c.getContext('2d');
 const S=c.width,scale=S/360;
 ctx.clearRect(0,0,S,S);
 ctx.fillStyle='#b9cdd9';ctx.beginPath();ctx.arc(S/2,S/2,S/2,0,7);ctx.fill();
 ctx.fillStyle='#e8f0f4';ctx.beginPath();ctx.arc(S/2,S/2,150*scale,0,7);ctx.fill();
 ctx.strokeStyle='rgba(46,168,224,.95)';ctx.lineWidth=2.5;
 ctx.beginPath();ctx.arc(S/2+G.storm.center.x*scale,S/2+G.storm.center.z*scale,G.storm.radius*scale,0,7);ctx.stroke();
 ctx.fillStyle='#7fcdf2';ctx.beginPath();ctx.arc(S/2,S/2,4,0,7);ctx.fill();
 G.bots.forEach(b=>{
  if(!b.alive)return;
  const p=b.ch.root.position;
  if(G.player&&p.subtract(G.player.ch.root.position).length()>70)return;
  ctx.fillStyle=G.mode==='team'&&b.team==='ally'?'#37d67a':'#e04a4a';
  ctx.beginPath();ctx.arc(S/2+p.x*scale,S/2+p.z*scale,2.6,0,7);ctx.fill();
 });
 if(G.player){
  const p=G.player.ch.root.position;
  ctx.save();ctx.translate(S/2+p.x*scale,S/2+p.z*scale);ctx.rotate(Math.atan2(Math.sin(G.yaw),-Math.cos(G.yaw))+Math.PI);
  ctx.fillStyle='#fff';ctx.strokeStyle='#20262d';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4.5,5);ctx.lineTo(-4.5,5);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
 }
}
function projectLabels(){
 const w=innerWidth,h=innerHeight;
 const vp=camera.getViewMatrix().multiply(camera.getProjectionMatrix());
 function toScreen(p){
  const v=BABYLON.Vector3.TransformCoordinates(p,vp);
  if(v.z<0||v.z>1)return null;
  return {x:(v.x*.5+.5)*w,y:(-v.y*.5+.5)*h};
 }
 for(const b of G.bots){
  if(!b.alive){b.label.style.display='none';continue}
  const p=b.ch.root.position;
  const dist=G.player?p.subtract(G.player.ch.root.position).length():999;
  const s=dist<75?toScreen(p.add(V3(0,2.25,0))):null;
  if(!s){b.label.style.display='none';continue}
  b.label.style.display='block';
  b.label.style.left=s.x+'px';b.label.style.top=s.y+'px';
  b.label.querySelector('.hpfill').style.width=clamp(b.hp/b.maxHp*100,0,100)+'%';
 }
 document.querySelectorAll('.dmgnum').forEach(el=>{
  const s=toScreen(V3(+el.dataset.x,+el.dataset.y,+el.dataset.z));
  if(s){el.style.left=s.x+'px';el.style.top=s.y+'px'}
 });
}

/* ---------- match flow ---------- */
function clearMatch(){
 G.bots.forEach(b=>{b.ch.root.dispose();b.label.remove()});G.bots=[];
 if(G.player){G.player.ch.root.dispose();G.player=null}
 G.walls.forEach(w=>w.dispose());G.walls=[];
 boxes.length=0;
 $('killfeed').innerHTML='';$('labels').innerHTML='';
}
function applyModeLighting(){
 const night=G.mode==='night';
 skyMat.setFloat('uNight',night?1:0);
 scene.fogDensity=night?.006:.0008;
 scene.fogColor=night?new BABYLON.Color3(.07,.11,.18):new BABYLON.Color3(.55,.75,1);
 scene.clearColor=night?new BABYLON.Color4(.07,.11,.18,1):new BABYLON.Color4(.16,.45,.95,1);
 sun.intensity=night?.5:4.1; hemi.intensity=night?.3:1.18;
 heartLight.intensity=night?520:240;
}
function startGame(){
 AudioSys.init();
 clearMatch();
 G.mode=settings.mode;G.diff=settings.diff;
 G.time=0;G.kills=0;G.teamScore=0;G.enemyScore=0;G.wood=60;G.heals=2;G.shields=1;
 G.weaponIdx=0;G.reloading=0;G.nextShot=0;G.trauma=0;G.recoil=0;G.velY=0;
 WEAPONS.forEach(w=>{G.ammo[w.id]=w.mag;G.reserve[w.id]=w.id==='assault'?180:w.id==='pistol'?60:36});
 G.storm.radius=175;G.storm.target=175;G.storm.center.set(0,0,0);
 G.storm.timer=45*diff().storm;G.storm.phase=0;
 G.graceUntil=diff().grace;
 applyModeLighting();
 G.player=makePlayer();
 G.player.ch.hit.metadata={playerHit:true};
 G.yaw=Math.atan2(-G.player.ch.root.position.x,-G.player.ch.root.position.z);
 G.pitch=-.1;
 const botCount=G.mode==='team'?Math.min(15,diff().bots+3):diff().bots;
 for(let i=0;i<botCount;i++)G.bots.push(makeBot(i));
 spawnLoot();
 G.state='playing';
 $('menu').classList.add('hidden');
 $('endScreen').classList.add('hidden');
 $('hud').classList.remove('hidden');
 if(matchMedia('(pointer:coarse)').matches)$('touch').classList.remove('hidden');
 updateAlive();updateHUD();
 centerMsg(MODES[G.mode]+' · '+diff().name,2200);
 if(!matchMedia('(pointer:coarse)').matches&&!params.has('shot'))
  canvas.requestPointerLock?.();
}
function endGame(won,by){
 if(G.state!=='playing')return;
 G.state='ended';G.firing=false;G.ads=false;
 document.exitPointerLock?.();
 $('endKicker').textContent=won?'آخر الناجين':'انتهت الجولة';
 $('endTitle').textContent=won?'النصر':'المركز #'+(G.alive||'?');
 $('endStats').innerHTML=
  `${MODES[G.mode]} · ${diff().name}<br>الإقصاءات <b>${G.kills}</b>`+
  (by&&!won?`<br>أقصاك <b>${by}</b>`:'')+
  `<br>زمن الصمود <b>${Math.floor(G.time/60)}:${String(Math.floor(G.time%60)).padStart(2,'0')}</b>`;
 $('endScreen').classList.remove('hidden');
 $('touch').classList.add('hidden');
 if(won)AudioSys.kill();
}
/* ---------- input (input-systems: named actions, arrows = strafe) ---------- */
addEventListener('keydown',e=>{
 input.keys[e.code]=true;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 if(G.state!=='playing')return;
 if(e.code==='Space')jump();
 if(e.code==='KeyR')startReload();
 if(e.code==='KeyQ')buildPiece(false);
 if(e.code==='KeyV')buildPiece(true);
 if(e.code==='KeyF'||e.code==='KeyE')tryPickup();
 if(e.code.startsWith('Digit'))switchWeapon(+e.code.slice(5)-1);
 if(e.code==='KeyZ'&&G.heals>0&&G.player.hp<100){G.heals--;G.healTimer=2.2;centerMsg('جارٍ العلاج…',1200);updateHUD()}
 if(e.code==='KeyX'&&G.shields>0&&G.player.shield<100){G.shields--;G.player.shield=Math.min(100,G.player.shield+50);AudioSys.pickup();updateHUD()}
});
addEventListener('keyup',e=>input.keys[e.code]=false);
let dragging=false,lastMX=0,lastMY=0;
canvas.addEventListener('mousedown',e=>{
 if(G.state!=='playing')return;
 AudioSys.init();
 if(e.button===0){G.firing=true;tryFire(performance.now()/1000)}
 if(e.button===2)G.ads=true;
 dragging=true;lastMX=e.clientX;lastMY=e.clientY;
 if(!document.pointerLockElement&&!params.has('shot'))canvas.requestPointerLock?.();
});
addEventListener('mouseup',e=>{
 if(e.button===0)G.firing=false;
 if(e.button===2)G.ads=false;
 dragging=false;
});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{
 if(G.state!=='playing')return;
 let dx=0,dy=0;
 if(document.pointerLockElement===canvas){dx=e.movementX;dy=e.movementY}
 else if(dragging){dx=e.clientX-lastMX;dy=e.clientY-lastMY;lastMX=e.clientX;lastMY=e.clientY}
 else return;
 const sens=.0023*(G.ads?.55:1);
 G.yaw+=dx*sens;
 G.pitch=clamp(G.pitch-dy*sens,-.95,.75);
});
/* touch: joystick with radial deadzone + look drag */
(function(){
 const joy=$('joy'),knob=$('joyKnob');let joyId=null,lookId=null,lx=0,ly=0;
 joy.addEventListener('touchstart',e=>{joyId=e.changedTouches[0].identifier},{passive:true});
 addEventListener('touchmove',e=>{
  for(const t of e.changedTouches){
   if(t.identifier===joyId){
    const r=joy.getBoundingClientRect();
    let dx=(t.clientX-(r.left+r.width/2))/(r.width/2);
    let dy=(t.clientY-(r.top+r.height/2))/(r.height/2);
    const m=Math.hypot(dx,dy);
    if(m<.14){dx=0;dy=0}else if(m>1){dx/=m;dy/=m}
    input.joyX=dx;input.joyY=dy;
    knob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`;
   }else if(t.identifier===lookId&&G.state==='playing'){
    G.yaw+=(t.clientX-lx)*.005;
    G.pitch=clamp(G.pitch-(t.clientY-ly)*.005,-.95,.75);
    lx=t.clientX;ly=t.clientY;
   }
  }
 },{passive:true});
 addEventListener('touchend',e=>{
  for(const t of e.changedTouches){
   if(t.identifier===joyId){joyId=null;input.joyX=input.joyY=0;knob.style.transform='translate(-50%,-50%)'}
   if(t.identifier===lookId)lookId=null;
  }
 });
 canvas.addEventListener('touchstart',e=>{
  const t=e.changedTouches[0];lookId=t.identifier;lx=t.clientX;ly=t.clientY;
 },{passive:true});
 const bind=(id,down,up)=>{
  const el=$(id);
  el.addEventListener('touchstart',e=>{e.preventDefault();down()},{passive:false});
  if(up)el.addEventListener('touchend',e=>{e.preventDefault();up()},{passive:false});
 };
 bind('btnFire',()=>{G.firing=true;tryFire(performance.now()/1000)},()=>G.firing=false);
 bind('btnAim',()=>G.ads=!G.ads);
 bind('btnJump',jump);bind('btnReload',startReload);
 bind('btnPick',tryPickup);bind('btnBuild',()=>buildPiece(false));
 bind('btnSwap',()=>switchWeapon((G.weaponIdx+1)%WEAPONS.length));
})();
/* menu choices */
function wireChoices(id,attr,key,after){
 const wrap=$(id);
 wrap.querySelectorAll('button').forEach(b=>{
  b.classList.toggle('sel',b.dataset[attr]===settings[key]);
  b.onclick=()=>{
   settings[key]=b.dataset[attr];
   localStorage.setItem('sd3-'+key,settings[key]);
   wrap.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));
   AudioSys.init();AudioSys.blip(700,.06,.2);
   after?.();
  };
 });
}
wireChoices('modeChoices','mode','mode');
wireChoices('diffChoices','diff','diff',()=>{
 $('menuDiffEcho').textContent='المستوى · '+DIFFS[settings.diff].name;
});
wireChoices('qualityChoices','q','quality',()=>location.reload());
$('menuDiffEcho').textContent='المستوى · '+DIFFS[settings.diff].name;
$('playBtn').onclick=()=>{if(window.__ready)startGame()};
$('againBtn').onclick=startGame;
$('menuBtn').onclick=()=>{
 G.state='menu';clearMatch();applyModeLighting();
 $('endScreen').classList.add('hidden');$('hud').classList.add('hidden');
 $('menu').classList.remove('hidden');
};
/* ---------- post-processing (game-visuals) ---------- */
function setupPost(){
 if(settings.quality==='low')return;
 const pipe=new BABYLON.DefaultRenderingPipeline('pipe',true,scene,[camera]);
 pipe.bloomEnabled=true;
 pipe.bloomThreshold=.9;pipe.bloomWeight=settings.quality==='ultra'?.2:.13;
 pipe.bloomKernel=28;pipe.bloomScale=.5;
 pipe.fxaaEnabled=true;
 pipe.sharpenEnabled=true;pipe.sharpen.edgeAmount=.32;pipe.sharpen.colorAmount=.6;
 pipe.imageProcessingEnabled=true;
 pipe.imageProcessing.toneMappingEnabled=true;
 pipe.imageProcessing.toneMappingType=BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
 pipe.imageProcessing.exposure=1.14;
 pipe.imageProcessing.contrast=1.1;
 try{pipe.imageProcessing.colorCurvesEnabled=true;pipe.imageProcessing.colorCurves.saturation=28}catch(e){}
 pipe.imageProcessing.vignetteEnabled=true;
 pipe.imageProcessing.vignetteWeight=1.05;
 if(settings.quality==='high'||settings.quality==='ultra'){
  try{const ssao=new BABYLON.SSAO2RenderingPipeline('ssao',scene,{ssaoRatio:.5,blurRatio:.5},[camera]);
   ssao.radius=1.2;ssao.totalStrength=.42;ssao.samples=8;}catch(e){}
 }
 if(settings.quality==='ultra'){
  pipe.chromaticAberrationEnabled=true;pipe.chromaticAberration.aberrationAmount=4;
  pipe.grainEnabled=true;pipe.grain.intensity=3.5;pipe.grain.animated=true;
  try{
   const ssao=new BABYLON.SSAO2RenderingPipeline('ssao',scene,{ssaoRatio:.6,blurRatio:.6},[camera]);
   ssao.radius=1.6;ssao.totalStrength=.85;ssao.samples=12;
  }catch(e){console.warn('SSAO unavailable',e)}
 }
}
/* ---------- main loop ---------- */
let lastT=performance.now(),menuAngle=0,minimapAt=0;
engine.runRenderLoop(()=>{
 const now=performance.now();
 let dt=Math.min(.05,(now-lastT)/1000);lastT=now;
 const t=now/1000;
 // ambient life always
 clouds.forEach(c=>{c.position.x+=Math.sin(t*.05+c.position.z)*dt*c.metadata.drift});
 domeBlocks.forEach(b=>{
  const m=b.metadata;
  const breathe=.5+.5*Math.sin(t*.55+m.phase);
  b.position.copyFrom(m.home).addInPlace(m.out.scale(breathe*.85));
 });
 shards.forEach(s=>{
  s.position.y=s.metadata.baseY+Math.sin(t*.8+s.metadata.phase)*.7;
  s.rotation.y+=dt*s.metadata.spin;s.rotation.x+=dt*s.metadata.spin*.6;
 });
 if(heartCore){
  const pulse=1+Math.sin(t*2.1)*.06;
  heartCore.scaling.set(pulse,pulse,pulse);
  heartCore.rotation.y+=dt*.35;
  heartLight.intensity=(G.mode==='night'?500:235)+Math.sin(t*2.1)*55;
 }
 if(G.storm.mat)G.storm.mat.setFloat('uTime',t);
 // tracers/shells decay
 for(let i=tracers.length-1;i>=0;i--){
  tracers[i].life-=dt;
  if(tracers[i].life<=0){tracers[i].mesh.dispose();tracers.splice(i,1)}
 }
 for(let i=shells.length-1;i>=0;i--){
  const s=shells[i];s.life-=dt;
  s.vel.y-=18*dt;s.mesh.position.addInPlace(s.vel.scale(dt));
  s.mesh.rotation.x+=s.spin*dt;
  if(s.life<=0){s.mesh.dispose();shells.splice(i,1)}
 }
 if(G.state==='menu'){
  menuAngle+=dt*.055;
  const r=58;
  camera.position.set(Math.cos(menuAngle)*r,17+Math.sin(t*.3)*2.5,Math.sin(menuAngle)*r);
  camera.setTarget(V3(0,7,0));
  camera.fov=1.0;
 }else if(G.state==='playing'||G.state==='ended'){
  if(G.state==='playing'){
   G.time+=dt;
   if(G.firing&&WEAPONS[G.weaponIdx].auto)tryFire(now/1000);
   if(G.reloading>0){
    G.reloading-=dt;
    if(G.reloading<=0){
     const w=WEAPONS[G.weaponIdx];
     const need=w.mag-G.ammo[w.id],take=Math.min(need,G.reserve[w.id]);
     G.ammo[w.id]+=take;G.reserve[w.id]-=take;updateHUD();
    }
   }
   updatePlayer(dt);
   G.bots.forEach(b=>updateBot(b,dt));
   // loot bob/spin + proximity hint
   G.loot.forEach(l=>{
    if(l.taken)return;
    l.mesh.rotation.y+=dt*1.4;
    if(l.mesh.position)l.mesh.position.y=groundH(l.pos.x,l.pos.z)+.55+Math.sin(t*2.4+l.phase)*.12;
   });
   // storm phases
   if(G.mode!=='team'){
    G.storm.timer-=dt;
    if(G.storm.timer<=0&&G.storm.radius>16){
     G.storm.phase++;
     G.storm.target=Math.max(15,G.storm.radius*.62);
     G.storm.center.x+=rand(-18,18);G.storm.center.z+=rand(-18,18);
     G.storm.timer=42*diff().storm;
     centerMsg('العاصفة تنكمش',1600);
    }
    G.storm.radius=lerp(G.storm.radius,G.storm.target,1-Math.exp(-.12*dt));
   }
   if(G.storm.mesh){
    G.storm.mesh.scaling.set(G.storm.radius,1,G.storm.radius);
    G.storm.mesh.position.x=G.storm.center.x;
    G.storm.mesh.position.z=G.storm.center.z;
   }
   const graceLeft=G.graceUntil-G.time;
   $('graceMsg').style.display=graceLeft>0?'block':'none';
   if(graceLeft>0)$('graceMsg').textContent=`حماية البداية · ${Math.ceil(graceLeft)} ثوانٍ`;
   $('stormPill').textContent=G.mode==='team'?'قتال فرق':`العاصفة · ${Math.max(0,Math.ceil(G.storm.timer))}ث`;
   if(t>minimapAt){minimapAt=t+.12;drawMinimap()}
   projectLabels();
  }
 }
 scene.render();
});
addEventListener('resize',()=>engine.resize());
/* ---------- boot ---------- */
(async()=>{
 try{
  $('loadState').textContent='جارٍ تجهيز المقاتلين…';
  await loadModels();
  buildTown();
  $('loadState').textContent='جارٍ بناء الجزيرة…';
  await buildNature();
  buildSnow();
  setupPost();
  // idle showcase bots around dome for menu depth
  window.__ready=true;
  $('loadState').textContent='الجزيرة جاهزة';
  const shot=params.get('shot');
  if(shot){
   if(params.get('diff')&&DIFFS[params.get('diff')])settings.diff=params.get('diff');
   if(params.get('mode')&&MODES[params.get('mode')])settings.mode=params.get('mode');
   if(shot!=='menu'){
    startGame();
    if(shot==='fight'||shot==='mobile'){
     // stage a readable fight: bot in front, aim at it, fire bursts
     const p=G.player.ch.root.position;
     G.yaw=Math.atan2(-p.x,-p.z);G.pitch=-.04;
     const bot=G.bots[0];
     const fwd=V3(Math.sin(G.yaw),0,Math.cos(G.yaw));
     const side=V3(Math.cos(G.yaw),0,-Math.sin(G.yaw));
     bot.ch.root.position.copyFrom(p.add(fwd.scale(7.6)).add(side.scale(.7)));
     bot.ch.root.position.y=groundH(bot.ch.root.position.x,bot.ch.root.position.z);
     bot.targetPos=bot.ch.root.position.clone();
     bot.shield=0; bot.hp=bot.maxHp;
     G.yaw=Math.atan2(bot.ch.root.position.x-p.x,bot.ch.root.position.z-p.z);
     G.pitch=-.055;
     G.ads=true;
     let shots=0; const stageYaw=G.yaw;
     const iv=setInterval(()=>{
      const pp=G.player.ch.root.position;
      const ff=V3(Math.sin(stageYaw),0,Math.cos(stageYaw));
      const ss=V3(Math.cos(stageYaw),0,-Math.sin(stageYaw));
      bot.ch.root.position.copyFrom(pp.add(ff.scale(7.6)).add(ss.scale(.7)));
      bot.ch.root.position.y=groundH(bot.ch.root.position.x,bot.ch.root.position.z);
      bot.ch.root.rotation.y=Math.atan2(pp.x-bot.ch.root.position.x,pp.z-bot.ch.root.position.z);
      bot.targetPos=bot.ch.root.position.clone(); bot.reactAt=G.time+999; bot.targetEntity=null;
      G.yaw=Math.atan2(bot.ch.root.position.x-camera.position.x,bot.ch.root.position.z-camera.position.z); G.pitch=-.085;
      G.firing=true;tryFire(performance.now()/1000);G.firing=false;
      if(++shots>26)clearInterval(iv);
     },240);
    }
   }
  }
 }catch(e){
  console.error(e);
  $('loadState').textContent='تعذّر التحميل: '+e.message;
 }
})();
/* test hooks (web-game-playtest) */
window.__game={G,settings,startGame,tryFire,switchWeapon,jump,buildPiece,DIFFS,
 state:()=>({ready:!!window.__ready,state:G.state,mode:G.mode,diff:G.diff,
  hp:G.player?.hp,alive:G.alive,bots:G.bots.filter(b=>b.alive).length,
  playerPos:G.player?G.player.ch.root.position.asArray():null,
  ammo:G.ammo[WEAPONS[G.weaponIdx].id],weapon:WEAPONS[G.weaponIdx].id,
  graceLeft:Math.max(0,G.graceUntil-G.time),stormRadius:G.storm.radius})};
