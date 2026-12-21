const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!reduced){try{const THREE=await import("three");
const canvas=document.getElementById("gl");
let glLost=false,trans=null,transTimer=null;
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();glLost=true;trans=null;window.__transitioning=false;canvas.style.display="none";if(window.__activateGlFailed)window.__activateGlFailed();else{document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});}});
const renderer=new THREE.WebGLRenderer({canvas,antialias:!matchMedia("(max-width:760px)").matches,stencil:false,alpha:false,powerPreference:"low-power"});
const isMobile=matchMedia('(max-width:760px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.75:2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x000000);
scene.fog=new THREE.Fog(0x000000,34,88);
const camera=new THREE.PerspectiveCamera(58,1,.1,160);
camera.position.set(0,1.75,6);
// 기기 목업 재질용 조명·환경 반사(Three.js RoomEnvironment, MIT)
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new THREE.RoomEnvironment(),.04).texture;pmrem.dispose();
const keyLight=new THREE.DirectionalLight(0xffffff,1.6);keyLight.position.set(6,10,8);scene.add(keyLight);
const rimLight=new THREE.PointLight(0x3B82F6,60,60,1.8);rimLight.position.set(-9,4,-6);scene.add(rimLight);

// 바닥: 색 구간 + 그리드 셰이더
const floorMat=new THREE.ShaderMaterial({
 uniforms:{uCam:{value:0}},
 vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vW;uniform float uCam;
 vec3 zone(float z){
  float m=mod(-z+1.65,31.5);
  vec3 c=vec3(0.,.09,.44);
  c=mix(c,vec3(0.,.27,.15),smoothstep(10.5,14.5,m));
  c=mix(c,vec3(.25,0.,.25),smoothstep(20.5,24.5,m));
  c=mix(c,vec3(0.,.09,.44),smoothstep(30.,31.5,m));
  return c;}
 void main(){
  vec3 c=zone(vW.z);
  float edge=1.-smoothstep(6.8,8.6,abs(vW.x));
  vec2 g=abs(fract(vec2(vW.x,vW.z)/1.)-.5);
  float line=smoothstep(.46,.5,max(g.x,g.y))*.09;
  float glow=exp(-abs(vW.x)*.16)*.35;
  float dist=clamp(1.-(uCam-vW.z)/78.,0.,1.);
  vec3 col=(c*(.78+glow*.5)+line)*edge*dist;
  gl_FragColor=vec4(col,1.);}`
});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(17.5,110),floorMat);
floor.rotation.x=-Math.PI/2;floor.position.set(0,-1.85,-42);scene.add(floor);

// 와이어프레임 타워
const towerMat=new THREE.LineBasicMaterial({color:0x6fa8ff,transparent:true,opacity:.42});
const towers=[];
// 타워 세로 라벨 텍스처(상단 빈 공간 밀도)
function towerLabelTex(){
 const c=document.createElement("canvas");c.width=128;c.height=512;
 const x=c.getContext("2d");x.clearRect(0,0,128,512);
 x.translate(64,256);x.rotate(-Math.PI/2);
 x.font="800 44px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
 x.fillStyle="rgba(157,192,255,.9)";x.fillText("N J   S T U D I O",0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const towerLabel=towerLabelTex();
for(let i=0;i<14;i++){
 const h=10+((i*37)%11),w=2.6+((i*13)%3);
 const geo=new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,w,1,Math.round(h/1.6),1));
 const t=new THREE.LineSegments(geo,towerMat);
 const side=i%2?1:-1;
 t.position.set(side*(8.2+(i%3)*1.6),h/2-1.85,-3-i*4.5);
 // 창문 불빛: 안쪽 면 격자 점(켜진 창만)
 const wp=[],wc=[];
 for(let ry=-h/2+1.1;ry<h/2-.5;ry+=1.05)for(let rz=-w/2+.45;rz<w/2-.2;rz+=.78){
  const seed=Math.sin(i*91.7+ry*13.3+rz*47.1)*43758.5;
  if(seed-Math.floor(seed)<.48)continue;
  wp.push(-side*(w/2+.02),ry,rz);
  const warm=(seed*7)%1>.72;
  wc.push(...(warm?[1,.78,.45]:[.55,.75,1]));
 }
 const wgeo=new THREE.BufferGeometry();
 wgeo.setAttribute("position",new THREE.Float32BufferAttribute(wp,3));
 wgeo.setAttribute("color",new THREE.Float32BufferAttribute(wc,3));
 t.add(new THREE.Points(wgeo,new THREE.PointsMaterial({size:.1,vertexColors:true,transparent:true,opacity:.8,sizeAttenuation:true})));
 if(i%3===0){
  const lab=new THREE.Mesh(new THREE.PlaneGeometry(.72,2.9),
   new THREE.MeshBasicMaterial({map:towerLabel,transparent:true,opacity:.4,depthWrite:false,side:2}));
  lab.position.set(-side*(w/2+.04),h/2-2.6,0);lab.rotation.y=side>0?-Math.PI/2:Math.PI/2;
  t.add(lab);
 }
 scene.add(t);towers.push(t);
}

// 상단 공간 파티클
const pGeo=new THREE.BufferGeometry();const pPos=[];
for(let i=0;i<420;i++){pPos.push((Math.sin(i*127.1)*.5)*36,Math.abs(Math.sin(i*311.7))*13-1,-(i%60)-2);}
pGeo.setAttribute("position",new THREE.Float32BufferAttribute(pPos,3));
const particles=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0x9fc2ff,size:.055,transparent:true,opacity:.55,sizeAttenuation:true}));
scene.add(particles);

// 공간 속에 있다는 느낌: 구간 색이 배경·안개·가장자리 빛까지 스며듦
const ZONE_TINT=[new THREE.Color(0x000a24),new THREE.Color(0x001a0e),new THREE.Color(0x1c0016)];
const ZONE_EDGE=[new THREE.Color(0x2f7bff),new THREE.Color(0x2fe07a),new THREE.Color(0xff3fc4)];
const edgeMat=new THREE.MeshBasicMaterial({color:0x2f7bff,transparent:true,opacity:.38});
const edgeStrips=[-1,1].map(side=>{
 const m=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,110),edgeMat);
 m.position.set(side*8.55,-1.8,-42);scene.add(m);return m;
});
// 근거리 먼지: 카메라 가까이 떠다녀 깊이감(먼 파티클과 속도 차)
const dustGeo=new THREE.BufferGeometry();const dustPos=[];
for(let i=0;i<170;i++){dustPos.push((Math.sin(i*71.3)*.5)*15,Math.abs(Math.sin(i*197.9))*6.5-1.4,-(i%34)-1);}
dustGeo.setAttribute("position",new THREE.Float32BufferAttribute(dustPos,3));
const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xcfe2ff,size:.06,transparent:true,opacity:.42,sizeAttenuation:true}));
scene.add(dust);
// 속도 스트릭: 전진 속도에 비례해 길어지는 빛줄기(진입·페이징 때 공간을 가르는 느낌)
const STREAKS=110,streakPos=new Float32Array(STREAKS*6),streakSeed=[];
for(let i=0;i<STREAKS;i++){
 const a=i*2.39996,r=3.2+(i%7)*.95;
 streakSeed.push({x:Math.cos(a)*r,y:1.6+Math.sin(a)*r*.62,z:-((i*37)%62)});
}
const streakGeo=new THREE.BufferGeometry();
streakGeo.setAttribute("position",new THREE.Float32BufferAttribute(streakPos,3));
const streakMat=new THREE.LineBasicMaterial({color:0xa9c9ff,transparent:true,opacity:0});
const streaks=new THREE.LineSegments(streakGeo,streakMat);
streaks.frustumCulled=false;scene.add(streaks);

// 썸네일 플레인 — 고퀄 3D 태블릿 목업
// 본체: RoundedBoxGeometry(three/examples, MIT) + MeshPhysicalMaterial(아노다이즈드 메탈)
// 전면: 검은 유리 베젤 + 라운드 화면 + 클리어코트 유리 반사, 카메라 렌즈 링, 측면/상단 버튼,
// 스피커 홀, 안테나 라인, 소프트 그림자(방사형 그라데이션 텍스처)
const loader=new THREE.TextureLoader();
const panels=[];
const maxAniso=Math.min(16,renderer.capabilities.getMaxAnisotropy());const texCache={},texUsers={};
function configTex(tex){tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=maxAniso;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;return tex;}
function markTexReady(){if(!window.__firstTexReady){window.__firstTexReady=true;dispatchEvent(new CustomEvent("nj:tex-ready"));}}
function texFailAll(src){markTexReady();(texUsers[src]||[]).forEach(u=>{u.userData.texFailed=true;u.userData.texFade=1;const m=u.userData.imgMat;if(m){m.map=null;m.color.set(0x0a0f1c);m.needsUpdate=true;}});}
function panelTexture(src,g,delay=0){
 if(texCache[src]){(texUsers[src]=texUsers[src]||[]).push(g);return texCache[src];}
 // 첫 화면 패널만 즉시, 나머지는 load 후 지연 로드해 초기 자산 총량을 줄임
 const tex=configTex(new THREE.CanvasTexture(document.createElement("canvas")));
 texCache[src]=tex;texUsers[src]=[g];
 const apply=t=>{configTex(t);t.userData.ready=true;markTexReady();
  (texUsers[src]||[]).forEach(u=>{u.userData.tex=t;const m=u.userData.imgMat;if(m){m.map=t;m.needsUpdate=true;}});};
 const start=()=>loader.load(src,apply,undefined,()=>{
  const alt=src.includes("-hq.webp")?src.replace("-hq.webp","-m.webp"):src.includes("-m.webp")?src.replace("-m.webp","-hq.webp"):src;
  if(alt===src){texFailAll(src);return;}
  loader.load(alt,apply,undefined,()=>texFailAll(src));
 });
 if(delay>0)setTimeout(start,delay);else start();
 return tex;
}
function roundedRectGeo(w,h,r){
 const x=-w/2,y=-h/2,sh=new THREE.Shape();
 sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);
 sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);
 sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);
 const geo=new THREE.ShapeGeometry(sh,24);
 const pos=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+w/2)/w,(pos.getY(i)+h/2)/h);
 return geo;
}
let shadowTex=null;
function softShadowTex(){
 if(shadowTex)return shadowTex;
 const c=document.createElement("canvas");c.width=c.height=256;
 const ctx=c.getContext("2d");
 const gr=ctx.createRadialGradient(128,128,10,128,128,126);
 gr.addColorStop(0,"rgba(0,0,10,.85)");gr.addColorStop(.55,"rgba(0,0,10,.45)");gr.addColorStop(1,"rgba(0,0,10,0)");
 ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
 shadowTex=new THREE.CanvasTexture(c);return shadowTex;
}
// 도착 보상용 흰 방사형 글로우 텍스처(구간 색은 재질 color로 입힘)
let glowTexCache=null;
function glowTex(){
 if(glowTexCache)return glowTexCache;
 const c=document.createElement("canvas");c.width=c.height=256;
 const ctx=c.getContext("2d");
 const gr=ctx.createRadialGradient(128,128,4,128,128,126);
 gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.4,"rgba(255,255,255,.45)");gr.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
 glowTexCache=new THREE.CanvasTexture(c);return glowTexCache;
}
const ZONE_GLOW=[0x2f7bff,0x2fe07a,0xff3fc4];
// 게임별 구간 색에 맞춘 화려한 태블릿 본체 컬러(형님 지시 2026-12-21)
// 01 한 판 더! 일렉트릭 블루 / 02 붐힐마을 비비드 그린 / 03 미니게임 핫 마젠타
const TABLET_COLORS=[
 {body:0x0057ff,back:0x2f7bff,btn:0x8fc0ff,ant:0xbcd7ff,glow:0x002fa3,dot:0xcfe4ff},
 {body:0x00b84a,back:0x2fe07a,btn:0x9df2b8,ant:0xc4ffd6,glow:0x00662a,dot:0xd8ffe2},
 {body:0xe600a8,back:0xff3fc4,btn:0xff9add,ant:0xffc7ee,glow:0x7a0058,dot:0xffd9f4},
];
function panel(src,x,y,z,w,ar,tilt,href,label,ci=0){
 const C=TABLET_COLORS[ci%3];
 const g=new THREE.Group();
 const initGi=(location.hash.match(/^#game-([0-2])$/)||[])[1];
 const tex=panelTexture(src,g,ci===+(initGi||0)?0:ci===1?450:900);
 const h=w/ar,bz=Math.max(.17,w*.038),depth=.24,mats=[];
 const reg=(m,base=1)=>{m.transparent=true;m.userData.base=base;mats.push(m);return m;};
 const BW=w+bz*2,BH=h+bz*2;
 // 본체: 라운드 코너 + 두께, 구간 색 비비드 아노다이즈드 알루미늄(미세 발광으로 화려하게)
 const body=new THREE.Mesh(
   new THREE.RoundedBoxGeometry(BW,BH,depth,5,.1),
   reg(new THREE.MeshPhysicalMaterial({color:C.body,metalness:.55,roughness:.3,clearcoat:.8,clearcoatRoughness:.25,envMapIntensity:.9,emissive:C.glow,emissiveIntensity:.85})));
 g.add(body);
 // 후면 패널(한 톤 밝은 구간 색, 가장자리에서 두께감)
 const back=new THREE.Mesh(roundedRectGeo(BW-.06,BH-.06,.09),
   reg(new THREE.MeshPhysicalMaterial({color:C.back,metalness:.55,roughness:.35,envMapIntensity:.9,emissive:C.glow,emissiveIntensity:.6})));
 back.position.z=-depth/2-.002;back.rotation.y=Math.PI;g.add(back);
 // 전면 검은 유리 베젤
 const bezel=new THREE.Mesh(roundedRectGeo(BW-bz*1.15,BH-bz*1.15,.075),
   reg(new THREE.MeshBasicMaterial({color:0x05070c})));
 bezel.position.z=depth/2+.003;g.add(bezel);
 // 화면(라운드 코너, 자체 발광처럼 선명하게) — 코너 반경을 줄여 썸네일 모서리 내용이 잘리지 않게
 const img=new THREE.Mesh(roundedRectGeo(w,h,.028),
   reg(new THREE.MeshBasicMaterial({map:tex})));
 img.position.z=depth/2+.009;g.add(img);
 // 화면 유리: 클리어코트 반사층
 const glass=new THREE.Mesh(roundedRectGeo(BW-bz*1.15,BH-bz*1.15,.075),
   reg(new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.05,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.55,depthWrite:false}),.02));
 glass.position.z=depth/2+.014;g.add(glass);
 // 대각선 광택 띠(유리 반사 보조)
 const gloss=new THREE.Mesh(new THREE.PlaneGeometry(w*.2,h*.92),
   reg(new THREE.MeshBasicMaterial({color:0xdfeaff,depthWrite:false}),.03));
 gloss.position.set(-w*.3,0,depth/2+.017);gloss.rotation.z=.42;g.add(gloss); // 광택 띠가 화면 밖으로 삐져나와 가장자리를 가리지 않게 축소
 // 전면 카메라: 렌즈 링 + 렌즈 + 하이라이트
 const camY=BH/2-bz*.5;
 const camRing=new THREE.Mesh(new THREE.TorusGeometry(.042,.014,12,32),
   reg(new THREE.MeshPhysicalMaterial({color:C.btn,metalness:.9,roughness:.22,envMapIntensity:1.5,emissive:C.glow,emissiveIntensity:.35})));
 camRing.position.set(0,camY,depth/2+.012);g.add(camRing);
 const lens=new THREE.Mesh(new THREE.CircleGeometry(.04,32),
   reg(new THREE.MeshPhysicalMaterial({color:0x0a1626,metalness:.1,roughness:.05,clearcoat:1,envMapIntensity:2})));
 lens.position.set(0,camY,depth/2+.013);g.add(lens);
 const lensDot=new THREE.Mesh(new THREE.CircleGeometry(.013,16),
   reg(new THREE.MeshBasicMaterial({color:C.dot}),.95));
 lensDot.position.set(.014,camY+.014,depth/2+.015);g.add(lensDot);
 // 홈 인디케이터 바
 const home=new THREE.Mesh(new THREE.RoundedBoxGeometry(w*.15,.05,.02,3,.024),
   reg(new THREE.MeshBasicMaterial({color:C.ant}),.95));
 home.position.set(0,-BH/2+bz*.5,depth/2+.01);g.add(home);
 // 측면 버튼(전원·볼륨) + 상단 버튼: 메탈 재질, 본체에서 살짝 돌출
 const btnMat=reg(new THREE.MeshPhysicalMaterial({color:C.btn,metalness:.9,roughness:.25,envMapIntensity:1.4,emissive:C.glow,emissiveIntensity:.3}));
 [[BW/2+.018,h*.3,.52],[BW/2+.018,h*.06,.36]].forEach(([bx,by,bh])=>{
   const b=new THREE.Mesh(new THREE.RoundedBoxGeometry(.05,bh,depth*.5,3,.02),btnMat);
   b.position.set(bx,by,0);g.add(b);});
 const topBtn=new THREE.Mesh(new THREE.RoundedBoxGeometry(.62,.05,depth*.5,3,.02),btnMat);
 topBtn.position.set(-BW/2+1.1,BH/2+.018,0);g.add(topBtn);
 // 스피커 홀(하단 베젤 양쪽 점열)
 const holeMat=reg(new THREE.MeshBasicMaterial({color:0x0b0e16}),.95);
 const holeGeo=new THREE.CircleGeometry(.016,10);
 [-1,1].forEach(side=>{for(let i=0;i<6;i++){
   const hole=new THREE.Mesh(holeGeo,holeMat);
   hole.position.set(side*(w*.3+i*.075),-BH/2+bz*.5,depth/2+.011);g.add(hole);}});
 // 안테나 라인(상단 가장자리 얇은 띠)
 const ant=new THREE.Mesh(new THREE.BoxGeometry(BW*.92,.018,depth*.7),
   reg(new THREE.MeshBasicMaterial({color:C.ant}),.85));
 ant.position.set(0,BH/2-.012,0);g.add(ant);
 // 소프트 그림자
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*1.28,w*.42),
   new THREE.MeshBasicMaterial({map:softShadowTex(),transparent:true,opacity:.55,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.set(0,-BH/2-.62,.55);g.add(sh);
 const detail=[back,glass,gloss,camRing,lens,lensDot,home,topBtn,ant,...g.children.filter(c=>c.geometry&&c.geometry.type==="CircleGeometry")];
 // 측면 버튼(본체와 같은 그룹 자식 중 RoundedBox 소형)도 디테일로
 g.children.forEach(c=>{if(c!==body&&c!==bezel&&c!==img&&c!==sh&&!detail.includes(c))detail.push(c);});
 // 도착 보상: 패널 뒤 밝은 문 글로우 + 바닥 빛 웅덩이(안착도에 비례해 켜짐, 되돌리면 꺼짐)
 // blending:2 = AdditiveBlending(슬림 번들에 상수 미포함)
 const backGlow=new THREE.Mesh(new THREE.PlaneGeometry(BW*1.5,BH*2.05),
   new THREE.MeshBasicMaterial({map:glowTex(),color:ZONE_GLOW[ci%3],transparent:true,opacity:0,depthWrite:false,blending:2}));
 backGlow.position.set(0,0,-.4);g.add(backGlow);
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(w*1.55,w*.62),
   new THREE.MeshBasicMaterial({map:glowTex(),color:ZONE_GLOW[ci%3],transparent:true,opacity:0,depthWrite:false,blending:2}));
 pool.rotation.x=-Math.PI/2;pool.position.set(0,-BH/2-.6,.7);g.add(pool);
 g.position.set(x,y,z);g.rotation.x=tilt;g.userData={baseX:x,baseY:y,tilt,href,label,gi:ci,hs:0,baseScale:1,mats,shadow:sh.material,tex:tex,texFade:0,texFailed:false,imgMat:img.material,detail,detailOn:true,glowMat:backGlow.material,poolMat:pool.material,bodyMat:body.material,arrival:0};
 [body,bezel,img,glass].forEach(m=>m.userData.panel=g);
 scene.add(g);panels.push(g);return g;
}
const W=8.6;const MOB=matchMedia("(max-width:760px)").matches;const texSrc=u=>MOB?u.replace("-hq.webp","-m.webp"):u;
const GAMES=window.__GAMES;
for(let cyc=0;cyc<2;cyc++)for(let gi=0;gi<3;gi++){
 const g=GAMES[gi];
 panel(texSrc(g[0]),g[1],g[2],-3.6-(cyc*3+gi)*10.5,g[3],g[4],-.18,g[5],g[6],gi);
}

// 게임별 게이트: 패널 뒤 아치 프레임 + 상단 라벨(상단 빈 검정 공간 밀도·다음 게임 예고)
const gates=[];
const GATE_COLORS=[0x2f7bff,0x2fe07a,0xff3fc4];
// 태블릿 위 게임 제목: 개멋진 디스플레이 타이포(형님 지시 2026-12-21)
// 라틴/숫자 Unbounded Black, 한글 Black Han Sans, 일본어 Dela Gothic One,
// 번체 Noto Sans TC Black, 아랍어 Cairo Black. 전부 SIL OFL 1.1 서브셋 자체 호스팅
// (라이선스: /assets/runway/vendor/TITLE-FONT-LICENSE.txt).
// 흰 페이스 + 짙은 아웃라인 + 구간 색 글로우/그림자 + 살짝 기울인 포스터 질감.
function gateTitleTex(gi,label){
 const W=2048,H=448;
 const arabic=/[\u0600-\u06FF]/.test(label);
 const lang=(document.documentElement.lang||"ko").toLowerCase();
 const zone=["#2F7BFF","#20E070","#FF3FC4"][gi];
 const zoneSoft=["#8FC1FF","#8FFFC0","#FF9BDD"][gi];
 // 문자 종류별 구간 분리: 라틴/숫자, 한글, 가나, 한자, 아랍어, 기호
 const kindOf=ch=>{
  if(/[\x20-\xFF]/.test(ch))return"latin";
  if(/[\uAC00-\uD7A3]/.test(ch))return"kr";
  if(/[\u3040-\u30FF]/.test(ch))return"jp";
  if(/[\u0600-\u06FF]/.test(ch))return"ar";
  return lang.startsWith("zh")?"tc":"jp";};
 const runs=[];let cur="",curKind=null;
 for(const ch of label){const k=kindOf(ch);
  if(curKind===null||k===curKind){cur+=ch;curKind=k;}
  else{runs.push({t:cur,kind:curKind});cur=ch;curKind=k;}}
 if(cur)runs.push({t:cur,kind:curKind});
 const stack='"Pretendard Variable",Pretendard,"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Kufi Arabic","Segoe UI",system-ui,sans-serif';
 const FAM={latin:'"NJ Title Latin"',kr:'"NJ Title KR"',jp:'"NJ Title JP"',tc:'"NJ Title TC"',ar:'"NJ Title AR"'};
 const segs=[{t:"0"+(gi+1),kind:"latin",num:true,gap:.42}];
 runs.forEach(r=>segs.push({t:r.kind==="latin"?r.t.toUpperCase():r.t,kind:r.kind,
  gap:/^[!¡]+$/.test(r.t.trim())?.015:.12}));
 const fontOf=(seg,fs)=>fs+"px "+FAM[seg.kind]+","+stack;
 const tracking=(seg,fs)=>arabic?0:fs*(seg.kind==="latin"?.008:.012);
 const stretch=seg=>seg.kind==="latin"?1.015:(seg.kind==="ar"?1:1.045);
 const segWidth=(x,seg,fs)=>{x.font=fontOf(seg,fs);const tr=tracking(seg,fs);
  if(arabic&&seg.kind==="ar")return x.measureText(seg.t).width;
  let w=0;for(const ch of seg.t)w+=x.measureText(ch).width*stretch(seg)+tr;
  return Math.max(0,w-tr);};
 const layout=(x,fs)=>{const ws=segs.map(seg=>segWidth(x,seg,fs));
  const gaps=segs.slice(0,-1).reduce((a,seg)=>a+seg.gap,0);
  return{ws,total:ws.reduce((a,w)=>a+w,0)+fs*gaps};};
 const drawSeg=(x,seg,fs,left,cy,side)=>{
  x.font=fontOf(seg,fs);x.textAlign="left";x.textBaseline="middle";x.lineJoin="round";x.miterLimit=2;
  const grad=x.createLinearGradient(0,cy-fs*.52,0,cy+fs*.52);
  if(seg.num){grad.addColorStop(0,"#FFFFFF");grad.addColorStop(.42,zoneSoft);grad.addColorStop(1,zone);}
  else{grad.addColorStop(0,"#FFFFFF");grad.addColorStop(.55,"#F4F7FF");grad.addColorStop(1,"#C9D8FF");}
  const paint=(ch,px,py)=>{
   if(side){x.fillStyle="#050A18";x.fillText(ch,px,py);return;}
   x.strokeStyle="#050A18";x.lineWidth=fs*.105;x.strokeText(ch,px,py);
   x.fillStyle=grad;x.fillText(ch,px,py);
   x.strokeStyle="rgba(255,255,255,.34)";x.lineWidth=Math.max(1.5,fs*.008);
   x.strokeText(ch,px,py-fs*.012);};
  if(arabic&&seg.kind==="ar"){paint(seg.t,left,cy);return;}
  const tr=tracking(seg,fs),st=stretch(seg);let cx=left;
  for(const ch of seg.t){x.save();x.translate(cx,cy);x.scale(st,1);
   paint(ch,0,0);x.restore();
   cx+=x.measureText(ch).width*st+tr;}};
 const mk=side=>{const c=document.createElement("canvas");c.width=W;c.height=H;
  const x=c.getContext("2d");const draw=()=>{x.clearRect(0,0,W,H);
  let fs=238;while(layout(x,fs).total>W-150&&fs>64)fs-=6;
  const{ws,total}=layout(x,fs);
  const order=arabic?[...segs.keys()].reverse():[...segs.keys()];
  let left=(W-total)/2;const cy=H/2+6;
  x.save();
  if(!arabic){x.translate(W/2,H/2);x.transform(1,0,-.055,1,0,0);x.translate(-W/2,-H/2);}
  if(!side){x.shadowColor=zone;x.shadowBlur=fs*.16;x.shadowOffsetY=fs*.035;}
  order.forEach((i,k)=>{drawSeg(x,segs[i],fs,left,cy,side);
   if(k<order.length-1)left+=ws[i]+fs*(arabic?(order[k+1]===0?.42:segs[order[k+1]].gap):segs[i].gap);});
  x.restore();};
  draw();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=maxAniso;
  t.userData.redraw=()=>{draw();t.needsUpdate=true;};return t;};
 return{face:mk(false),side:mk(true)};
}
const gateTitleTexes=[0,1,2].map(gi=>gateTitleTex(gi,GAMES[gi][6])); // 사이클 2벌이 같은 텍스처 공유
if(document.fonts){
 const lang=(document.documentElement.lang||"ko").toLowerCase();
 const wanted=[["NJ Title Latin","01ONE"]];
 if(lang.startsWith("ko"))wanted.push(["NJ Title KR","한판더"]);
 else if(lang.startsWith("ja"))wanted.push(["NJ Title JP","もう一回"]);
 else if(lang.startsWith("zh"))wanted.push(["NJ Title TC","再來一次"]);
 else if(lang.startsWith("ar"))wanted.push(["NJ Title AR","مرة"]);
 const loads=wanted.map(([f,t])=>document.fonts.load('100px "'+f+'"',t).catch(()=>{}));
 Promise.all(loads).then(()=>gateTitleTexes.forEach(t=>{t.face.userData.redraw();t.side.userData.redraw();}));
}
for(let cyc=0;cyc<2;cyc++)for(let gi=0;gi<3;gi++){
 const g=new THREE.Group();
 const mat=new THREE.LineBasicMaterial({color:GATE_COLORS[gi],transparent:true,opacity:.5});
 const pts=[];
 const frame=(hw,top,z)=>{pts.push(-hw,-1.85,z,-hw,top,z, -hw,top,z,hw,top,z, hw,top,z,hw,-1.85,z);};
 frame(7.6,6.6,0);frame(7.25,6.3,.4);
 pts.push(-7.6,6.6,0,-7.25,6.3,.4, 7.6,6.6,0,7.25,6.3,.4, -7.6,-1.85,0,-7.25,-1.85,.4, 7.6,-1.85,0,7.25,-1.85,.4);
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));
 g.add(new THREE.LineSegments(geo,mat));
 // 3D 타이틀: 어두운 실루엣 레이어 8장 + 평면 페이스(글로우 없음, 로고처럼 절제)
 const lab=new THREE.Group();
 const labMats=[];
 const TW=8.35,TH=TW*448/2048;
 const LAYERS=8;
 for(let i=LAYERS;i>=1;i--){
  const m=new THREE.MeshBasicMaterial({map:gateTitleTexes[gi].side,transparent:true,opacity:1,depthWrite:false});
  const layer=new THREE.Mesh(new THREE.PlaneGeometry(TW,TH),m);
  layer.position.set(.011*i,-.008*i,-.02*i); // 오른쪽 아래로 쌓여 두께가 보임
  lab.add(layer);labMats.push({m,base:1});
 }
 const faceMat=new THREE.MeshBasicMaterial({map:gateTitleTexes[gi].face,transparent:true,opacity:1,depthWrite:false});
 const face=new THREE.Mesh(new THREE.PlaneGeometry(TW,TH),faceMat);
 lab.add(face);labMats.push({m:faceMat,base:1});
 lab.position.set(0,6.14,.2);lab.rotation.x=-.06;
 g.add(lab);
 // 도착 보상: 게이트 양옆 빛기둥(문틀 조명, 안착 시 켜짐)
 const pillarMat=new THREE.MeshBasicMaterial({map:glowTex(),color:GATE_COLORS[gi],transparent:true,opacity:0,depthWrite:false,blending:2,side:2});
 [-7.6,7.6].forEach(px=>{
  const pil=new THREE.Mesh(new THREE.PlaneGeometry(1.5,8.6),pillarMat);
  pil.position.set(px,2.35,-.1);g.add(pil);});
 g.position.set(0,0,-5.4-(cyc*3+gi)*10.5);
 g.userData={mat,lab,labMats,gi,pillarMat,labY:6.14};
 scene.add(g);gates.push(g);
}


// 시그니처: 방문자는 인형뽑기 기계 안에 있고, 천장에서 내려온 집게가 포인터를 따라다닌다.
// 호버하면 패널 위로 내려와 벌어지고, 클릭하면 움켜쥐어 들어올리며 돌진 전환과 이어진다.
// 입력이 없으면 옆에 주차해 흔들리다가, 오래 비우면 시범 하강(어트랙트)으로 존재를 알린다.
const claw=new THREE.Group();
const clawMetal=new THREE.MeshPhysicalMaterial({color:0xd9e1ec,metalness:.92,roughness:.26,envMapIntensity:1.5});
const clawDark=new THREE.MeshPhysicalMaterial({color:0x2a3342,metalness:.85,roughness:.38,envMapIntensity:1.1});
const clawAccent=new THREE.MeshBasicMaterial({color:0x2f7bff});
const cable=new THREE.Mesh(new THREE.CylinderGeometry(.042,.042,1,8),new THREE.MeshBasicMaterial({color:0xc7d8ee,transparent:true,opacity:.95}));
claw.add(cable);
const hub=new THREE.Group();claw.add(hub);
const hubBody=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,.42,24),clawMetal);hub.add(hubBody);
const hubCap=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,.3,18),clawDark);hubCap.position.y=.34;hub.add(hubCap);
const hubRing=new THREE.Mesh(new THREE.TorusGeometry(.4,.045,12,36),clawAccent);
hubRing.rotation.x=Math.PI/2;hubRing.position.y=-.16;hub.add(hubRing);
const hubLight=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.05,16),clawAccent);
hubLight.position.y=-.24;hub.add(hubLight);
const prongs=[];
for(let i=0;i<3;i++){
 const a=i/3*Math.PI*2+Math.PI/6;
 const pr=new THREE.Group();pr.rotation.order="YXZ";pr.rotation.y=-a;
 pr.position.set(Math.cos(a)*.3,-.18,Math.sin(a)*.3);
 const upper=new THREE.Mesh(new THREE.CylinderGeometry(.05,.042,.82,10),clawMetal);
 upper.position.set(.17,-.36,0);upper.rotation.z=.46;pr.add(upper);
 const joint=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.13,14),clawDark);
 joint.rotation.x=Math.PI/2;joint.position.set(.35,-.72,0);pr.add(joint);
 const lower=new THREE.Mesh(new THREE.CylinderGeometry(.04,.016,.78,10),clawMetal);
 lower.position.set(.24,-1.06,0);lower.rotation.z=-.34;pr.add(lower);
 const tip=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.07,10),clawAccent);
 tip.position.set(.11,-1.42,0);pr.add(tip);
 hub.add(pr);prongs.push(pr);
}
// 허브 램프 빛기둥 + 바닥 빛웅덩이: 집게가 공간에 박혀 보이게(하강할수록 진해짐)
const clawConeMat=new THREE.MeshBasicMaterial({color:0x2f7bff,transparent:true,opacity:.05,depthWrite:false,blending:2,side:2});
const clawCone=new THREE.Mesh(new THREE.CylinderGeometry(.1,1.05,1,24,1,true),clawConeMat);
hub.add(clawCone);
const clawPoolMat=new THREE.MeshBasicMaterial({map:glowTex(),color:0x2f7bff,transparent:true,opacity:.16,depthWrite:false,blending:2});
const clawPool=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),clawPoolMat);
clawPool.rotation.x=-Math.PI/2;clawPool.position.y=-1.82;scene.add(clawPool);
scene.add(claw);
// 경품 캡슐: 집게가 움켜쥐면 실제로 집어 올리고, 놓으면 떨어져 한 번 튄 뒤 사라진다(시그니처 완성 동작)
function sphereGeo(r,t0,t1){ // 슬림 번들에 SphereGeometry가 없어 직접 생성
 const W=28,H=14,pos=[],nor=[],idx=[];
 for(let j=0;j<=H;j++){const th=t0+(t1-t0)*j/H,st=Math.sin(th),ct=Math.cos(th);
  for(let i=0;i<=W;i++){const ph=i/W*Math.PI*2,x=-r*Math.cos(ph)*st,y=r*ct,z=r*Math.sin(ph)*st;
   pos.push(x,y,z);nor.push(x/r,y/r,z/r);}}
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,b=a+W+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();
 g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
 g.setIndex(idx);return g;
}
const prizeTopMat=new THREE.MeshPhysicalMaterial({color:0x2f7bff,roughness:.32,metalness:.05,clearcoat:.7,transparent:true});
const prizeBotMat=new THREE.MeshPhysicalMaterial({color:0xf4f7fc,roughness:.4,metalness:.02,clearcoat:.5,transparent:true});
const prizeBandMat=new THREE.MeshBasicMaterial({color:0x2f7bff,transparent:true});
const prize=new THREE.Group();
const prizeTop=new THREE.Mesh(sphereGeo(.27,0,Math.PI/2),prizeTopMat);prize.add(prizeTop);
const prizeBot=new THREE.Mesh(sphereGeo(.27,Math.PI/2,Math.PI),prizeBotMat);prize.add(prizeBot);
const prizeBand=new THREE.Mesh(new THREE.TorusGeometry(.265,.03,10,36),prizeBandMat);prizeBand.rotation.x=Math.PI/2;prize.add(prizeBand);
const prizeBtn=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.05,16),prizeBandMat);prizeBtn.position.y=.28;prize.add(prizeBtn);
prize.visible=false;scene.add(prize);
const prizeSt={state:"hidden",vy:0,vx:0,pop:0,rest:0,x:0,y:0,rot:0};
const clawSt={x:innerWidth<innerHeight?-2.08:3.6,entered:false,vx:0,drop:0,grip:0,swing:0,parked:true,dipping:false,down:false,pressBtn:false,touchUntil:0,focusX:null,kbd:false,lastInput:performance.now(),prizeState:"hidden",prizeY:0};
window.__claw=clawSt;
window.__clawForceIdle=()=>{clawSt.lastInput=performance.now()-13000;};
function clawInput(){clawSt.lastInput=performance.now();}
addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){clawSt.parked=false;clawSt.kbd=false;clawInput();}
 else{clawSt.touchUntil=performance.now()+2600;clawInput();}},{passive:true});
addEventListener("pointerdown",e=>{clawInput();
 if(e.pointerType!=="mouse")clawSt.touchUntil=performance.now()+2600;
 if(e.target.closest&&e.target.closest(".btns a"))clawSt.pressBtn=true;},{passive:true});
addEventListener("pointerup",()=>{clawSt.pressBtn=false;},{passive:true});
addEventListener("pointercancel",()=>{clawSt.pressBtn=false;},{passive:true});
// 키보드 동등성: Tab/화살표로 이동 중이면 집게가 포커스된 선택지 위로 와서 벌어진다(마우스를 움직이면 해제)
addEventListener("keydown",e=>{if(e.key==="Tab"||e.key.indexOf("Arrow")===0)clawSt.kbd=true;});
document.addEventListener("focusin",e=>{
 const el=e.target;
 if(!el.closest||!el.closest(".btns a,#dots button,#hint,.topbar a,.topbar button")){clawSt.focusX=null;return;}
 const r=el.getBoundingClientRect();
 clawSt.focusX=r.width?r.left+r.width/2:null;clawInput();
});
document.addEventListener("focusout",()=>{clawSt.focusX=null;});
addEventListener("touchstart",clawInput,{passive:true});
addEventListener("wheel",clawInput,{passive:true});
addEventListener("keydown",clawInput);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)clawInput();});
function updateClaw(dt,t,camZ,nearest,dist,phaseVel){
 const now=performance.now();
 if(enterE>=1&&!clawSt.entered){clawSt.entered=true;clawSt.lastInput=now;} // 진입이 끝난 뒤부터 유휴 시간을 셈(느린 로딩에서 바로 시범 하강 방지)
 const menuOpen=panelMenuEl&&panelMenuEl.classList.contains("open");
 const idleMs=now-clawSt.lastInput;
 // 어트랙트: 12초 무입력 + 패널 안착 + 메뉴 닫힘일 때만 9초 주기로 한 번 시범 하강
 let dipK=0;clawSt.dipping=false;
 if(idleMs>12000&&dist<.12&&!menuOpen&&!trans&&enterE>=1){
  const cyc=(idleMs-12000)%9000;
  if(cyc<3400){dipK=Math.sin(cyc/3400*Math.PI);clawSt.dipping=true;}
 }
 const curPanel=panels.find(p=>p.userData.gi===nearest&&Math.abs((camZ-p.position.z)-9.6)<3.4);
 const hoverCur=hovered&&camZ-hovered.position.z<=13.5;
 const hoverFar=hovered&&camZ-hovered.position.z>13.5;
 let targetX;
 if(trans)targetX=trans.panel.position.x;
 else if(clawSt.dipping&&curPanel)targetX=curPanel.position.x+1.15;
 else if(clawSt.kbd&&clawSt.focusX!=null&&!menuOpen){const lim=camera.aspect<0.8?1.7:3.8;targetX=Math.max(-lim,Math.min(lim,(clawSt.focusX/innerWidth-.5)*7.6));}
 else if(now<clawSt.touchUntil){const lim=camera.aspect<0.8?1.7:3.8;targetX=Math.max(-lim,Math.min(lim,mx*6.4));} // 터치/펜 드래그 중 손가락 x 추종, 놓은 뒤 2.6초 뒤 주차 복귀
 else if(clawSt.parked)targetX=camera.aspect<0.8?-2.08:(curPanel&&curPanel.position.x>0?-1:1)*3.6; // 모바일은 썸네일을 가리지 않게 왼쪽 가장자리로 주차
 else if(hoverFar)targetX=Math.sign(hovered.position.x||1)*(camera.aspect<0.8?1.5:3.4);
 else{const lim=camera.aspect<0.8?1.7:3.8;targetX=Math.max(-lim,Math.min(lim,mx*6.4));
  if(hoverCur)targetX=hovered.position.x*.72+targetX*.28;} // 패널 호버 시 패널 중심 쪽으로 모여 내려옴
 // 진자 스프링: 목표를 늦게 따라가며 살짝 넘치는 물리감, 스크롤 속도가 흔들림을 키움
 const stiff=16,damp=6.4,steps=Math.max(1,Math.ceil(dt/(1/60))),sdt=dt/steps;
 for(let i=0;i<steps;i++){clawSt.vx+=((targetX-clawSt.x)*stiff-clawSt.vx*damp)*sdt;clawSt.x+=clawSt.vx*sdt;} // 저프레임에서도 진자가 튀지 않게 서브스텝
 const swingTarget=Math.max(-.34,Math.min(.34,-clawSt.vx*.055-phaseVel*.16))+Math.sin(t*1.15)*.028;
 clawSt.swing+=(swingTarget-clawSt.swing)*Math.min(1,dt*5);
 let dropT=0,gripT=.25; // 기본은 살짝 벌어진 상태
 if(clawSt.kbd&&clawSt.focusX!=null&&!menuOpen){dropT=.4;gripT=0;}
 if(clawSt.pressBtn){dropT=.55;gripT=1;}
 if(hoverCur){dropT=.62;gripT=0;}
 if(clawSt.down&&hoverCur){dropT=.85;gripT=1;}
 if(trans){dropT=.18;gripT=1;}
 if(clawSt.dipping){dropT=Math.max(dropT,dipK*.72);gripT=dipK>.72?1:0;}
 const k=1-Math.exp(-dt*(clawSt.down||trans?11:5.2));
 clawSt.drop+=(dropT-clawSt.drop)*k;
 clawSt.grip+=(gripT-clawSt.grip)*Math.min(1,dt*9);
 const mobScale=camera.aspect<0.8?.78:1;
 const hubY=(5.18-clawSt.drop*.78+(1-enterE)*2.6)*(camera.aspect<0.8?1.04:.93); // 데스크톱은 허브 상단이 잘리지 않게 한 단 낮게
 claw.scale.setScalar(mobScale);
 claw.position.set(clawSt.x,0,camZ-8.55);
 hub.position.y=hubY;
 hub.rotation.z=clawSt.swing;
 hub.rotation.y=Math.sin(t*.4)*.14+clawSt.vx*.03;
 const open=.3-clawSt.grip*.46; // 벌어짐(+.3) → 움켜쥠(-.16)
 prongs.forEach(pr=>{pr.rotation.z=open;});
 const topY=7.6,len=Math.max(.1,topY-hubY);
 cable.scale.y=len;cable.position.y=hubY+len/2;
 cable.rotation.z=clawSt.swing*.55;
 cable.position.x=-Math.sin(clawSt.swing)*len*.28;
 clawAccent.color.copy(edgeMat.color);
 clawConeMat.color.copy(edgeMat.color);clawPoolMat.color.copy(edgeMat.color);
 const coneLen=2.5+clawSt.drop*1.1;
 clawCone.scale.y=coneLen;clawCone.position.y=-.26-coneLen/2;
 clawConeMat.opacity=(.035+clawSt.drop*.075)*(enterE>.02?1:0);
 clawPool.position.x=clawSt.x;clawPool.position.z=camZ-8.55;
 const poolS=(camera.aspect<0.8?.8:1)*(1-clawSt.drop*.22);
 clawPool.scale.set(poolS,poolS,1);
 clawPoolMat.opacity=(.13+clawSt.drop*.2)*(enterE>.02&&!menuOpen?1:0);
 claw.visible=enterE>.02&&!menuOpen;
 // 경품 캡슐 상태 기계: 움켜쥠(시범 하강·배지 press·패널 press·전환)에서 집히고, 풀리면 낙하→바운스→휴식→소멸
 const wantHeld=clawSt.grip>.6&&(clawSt.dipping||clawSt.pressBtn||clawSt.down||!!trans);
 if(wantHeld&&prizeSt.state==="hidden"){prizeSt.state="held";prizeSt.pop=0;prizeSt.vy=0;} // 낙하·휴식 중에는 다시 집히지 않음
 if(prizeSt.state==="held"){
  if(!wantHeld&&clawSt.grip<.35&&!trans&&!clawSt.dipping&&!clawSt.pressBtn&&!clawSt.down){prizeSt.state="falling";prizeSt.vy=0;prizeSt.vx=clawSt.vx*.35;}
  else{
   prizeSt.pop=Math.min(1,prizeSt.pop+dt*5);
   const popE=1+Math.sin(prizeSt.pop*Math.PI)*.22*(1-prizeSt.pop); // 집히는 순간 살짝 부풀었다 가라앉음
   const squash=1-.16*clawSt.grip;
   prize.scale.set(mobScale*popE*(2-squash)*.92,mobScale*popE*squash,mobScale*popE*(2-squash)*.92);
   prizeSt.x=clawSt.x-Math.sin(clawSt.swing)*.55; // 진자보다 늦게 끌려오는 무게감
   prizeSt.y=hubY*mobScale-1.04*mobScale;
   prize.position.set(prizeSt.x,prizeSt.y,camZ-8.55);
   prize.rotation.z=-clawSt.swing*1.35+Math.sin(t*2.2)*.05;
   prize.rotation.y+=dt*.7;
   prize.visible=enterE>.02&&!menuOpen;
  }
 }
 if(prizeSt.state==="falling"||prizeSt.state==="rest"){
  const floorY=-1.82+.27*mobScale;
  if(prizeSt.state==="falling"){
   prizeSt.vy-=15*dt;prizeSt.y+=prizeSt.vy*dt;prizeSt.x+=prizeSt.vx*dt;
   prizeSt.rot+=prizeSt.vx*dt*2.4;
   if(prizeSt.y<=floorY){prizeSt.y=floorY;
    if(Math.abs(prizeSt.vy)>1.6){prizeSt.vy*=-.42;prizeSt.vx*=.6;} // 한 번만 통통
    else{prizeSt.state="rest";prizeSt.rest=0;}}
   prize.scale.setScalar(mobScale);
  }else{
   prizeSt.rest+=dt;
   const fade=prizeSt.rest<1.5?1:Math.max(0,1-(prizeSt.rest-1.5)/.7);
   prizeTopMat.opacity=prizeBotMat.opacity=prizeBandMat.opacity=fade;
   if(fade<=0){prizeSt.state="hidden";prize.visible=false;prizeTopMat.opacity=prizeBotMat.opacity=prizeBandMat.opacity=1;}
  }
  prize.position.set(prizeSt.x,prizeSt.y,camZ-8.55);
  prize.rotation.z*=.92;prize.rotation.x=prizeSt.rot;
  if(prizeSt.state!=="hidden")prize.visible=enterE>.02&&!menuOpen;
 }
 if(prizeSt.state==="held"){prizeTopMat.opacity=prizeBotMat.opacity=prizeBandMat.opacity=1;}
 prizeTopMat.color.copy(edgeMat.color);prizeBandMat.color.copy(edgeMat.color);
 clawSt.prizeState=prizeSt.state;clawSt.prizeY=+prizeSt.y.toFixed(3);
 clawSt.hubY=+hubY.toFixed(3);clawSt.targetX=+targetX.toFixed(3);
}

let mx=0,my=0;
addEventListener("pointermove",e=>{mx=e.clientX/innerWidth-.5;if(e.pointerType==="mouse")my=e.clientY/innerHeight-.5;},{passive:true});
addEventListener("pointerdown",e=>{mx=e.clientX/innerWidth-.5;},{passive:true});

// 패널 클릭: 레이캐스트, 드래그/스크롤과 구분
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
const hitMeshes=[];panels.forEach(p=>p.children.forEach(c=>{if(c.userData.panel)hitMeshes.push(c);}));
let hovered=null,downAt=null;
function pick(cx,cy){
 ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);
 ray.setFromCamera(ndc,camera);
 const hits=ray.intersectObjects(hitMeshes,false).filter(h=>{const d=camera.position.z-h.object.userData.panel.position.z;return d>2&&d<26&&h.object.userData.panel.visible;});
 return hits.length?hits[0].object.userData.panel:null;
}
let pickQueued=false,pickX=0,pickY=0;
function clearHover(){hovered=null;canvas.style.cursor="";}
canvas.addEventListener("pointermove",e=>{
 if(e.pointerType!=="mouse")return;
 pickX=e.clientX;pickY=e.clientY;
 if(pickQueued)return;pickQueued=true;
 requestAnimationFrame(()=>{pickQueued=false;
  hovered=pick(pickX,pickY);
  canvas.style.cursor=hovered?"pointer":"";});
},{passive:true});
// 호버 잔류 방지: 캔버스를 떠나거나 스크롤/터치/창 포커스 상실 시 해제(title 툴팁은 쓰지 않음)
canvas.addEventListener("pointerleave",clearHover,{passive:true});
addEventListener("wheel",clearHover,{passive:true});
addEventListener("touchstart",clearHover,{passive:true});
addEventListener("blur",clearHover);
canvas.addEventListener("pointerdown",e=>{downAt={x:e.clientX,y:e.clientY,t:e.timeStamp};hovered=pick(e.clientX,e.clientY);clawSt.down=!!hovered&&camera.position.z-hovered.position.z<=13.5;},{passive:true}); // t는 이벤트 시각(핸들러 지연과 무관하게 탭 판정)
addEventListener("pointerup",()=>{clawSt.down=false;},{passive:true});
addEventListener("pointercancel",()=>{clawSt.down=false;},{passive:true});
const fadeEl=document.getElementById("fade");
canvas.addEventListener("pointerup",e=>{
 if(!downAt||trans)return;
 const dx=e.clientX-downAt.x,dy=e.clientY-downAt.y,dt=e.timeStamp-downAt.t;
 downAt=null;
 if(dx*dx+dy*dy>100||dt>2500)return; // 스크롤/드래그면 무시(느린 프레임의 핸들러 지연 감안)
 const p=pick(e.clientX,e.clientY);
 if(!p||!p.userData.href)return;
 // 다음(먼) 태블릿 클릭: 무반응이 아니라 해당 게임으로 이동해 정중앙에 멈춤
 if(camera.position.z-p.position.z>13.5){
  if(window.__loop)window.__loop.goGame(p.userData.gi);
  return;
 }
 // 이미 보고 있는 게임의 패널(scroll:N 자기 자신)은 돌진 후 제자리로 튀므로 무시
 if(p.userData.href.indexOf("scroll:")===0&&window.__loop&&
    parseInt(p.userData.href.slice(7),10)===((Math.round(window.__loop.phase())%3)+3)%3)return;
 // 썸네일 반응: 카메라 돌진 + 패널 확대 후 게임 페이지 접속
 trans={panel:p,t0:performance.now(),href:p.userData.href,
   fromPos:camera.position.clone(),fromFov:camera.fov};
 window.__transitioning=true;
 if(window.__lenis)window.__lenis.stop();
 clearTimeout(transTimer);
 transTimer=setTimeout(()=>{if(trans)completeTransition();},1600); // 전환 실패 시 블랙아웃 방지 안전 타이머
},{passive:true});

function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setSize(w,h);camera.aspect=w/h;
 camera.updateProjectionMatrix(); // FOV는 프레임 루프가 진입 진행도까지 포함해 설정
 // 썸네일 안전 영역: 현재 camera.fov는 인트로 중 +15까지 벌어져 있어 그대로 쓰면
 // 리사이즈 시점에 따라 패널이 과대해져 가장자리가 잘린다. 안착 FOV 기준으로 계산하고,
 // 패널 좌우 오프셋·호버 확대·패럴랙스 여유까지 빼서 정중앙 태블릿 전체가 항상 보이게 한다.
 const baseFov=camera.aspect<1?62:52;
 const visH=2*Math.tan(baseFov*Math.PI/360)*9.6,visW=visH*camera.aspect;
 const xs=camera.aspect<0.8?.16:Math.min(1.85,Math.max(.3,camera.aspect/1.25)); // 세로 화면은 패널을 중앙에 가깝게(프레임 가장자리 잘림 방지)
 const fitW=(visW/2-.42-1.3*xs)/(3.98*1.06); // 가장 넓은 태블릿 반폭 3.98 + 호버/패럴랙스 여유
 const fitH=(visH*.72)/(5.73*1.06); // 가장 높은 태블릿(미니게임 정사각) + 제목·배지 공간
 const s=Math.max(.32,Math.min(1,visW/10.1,fitW,fitH));
 panels.forEach(p=>{p.userData.baseScale=s;p.position.x=p.userData.baseX*xs;p.scale.setScalar(s*(1+p.userData.hs*.045));});
 const gs=Math.min(1,Math.max(.6,camera.aspect/1.4));
 gates.forEach(g=>g.scale.set(gs,1,1));
 // 제목 안전 영역: 세로 FOV가 좁은 데스크톱에서는 간판 상단이 화면 위로 잘려(1440x900 실측)
 // 간판을 줄이고 내려 패널과 겹치지 않는 선에서 전부 보이게 한다. 모바일은 기존 크기 유지.
 const labK=camera.aspect<0.8?1:camera.aspect<1.2?.88:.82;
 gates.forEach(g=>{g.userData.lab.scale.setScalar(labK);g.userData.labY=camera.aspect<0.8?6.14:5.86;});
}
addEventListener("resize",resize);resize();

const btnGroups=[...document.querySelectorAll("[data-gamebtn]")];
const legalEl=document.getElementById("legal");
const hintEl=document.getElementById("hint");
const navGames=[...document.querySelectorAll(".panel-menu nav a[data-game]")];
let curZ=6;const clock=new THREE.Clock();const dotBtns=[...document.querySelectorAll("#dots button")];let lastNearest=-1;const maxDpr=Math.min(devicePixelRatio,isMobile?1.75:2);let slowFrames=0,fastFrames=0,dprLevel=maxDpr,lastDprChangeAt=performance.now();
const frameStats={renders:0,capped:0};window.__frameStats=frameStats;
const panelMenuEl=document.getElementById("panelMenu");
let lastBtnKey="",lastLegal=null,lastHintOff=null;
function wrapZ(obj,camZ){
 while(obj.position.z>camZ+2.5)obj.position.z-=63;
 while(obj.position.z<camZ-60.5)obj.position.z+=63;
}
function resetCamera(){
 camera.fov=innerWidth<innerHeight?62:52;camera.updateProjectionMatrix();
 camera.position.set(0,1.75,curZ);
 panels.forEach(p=>p.scale.setScalar(p.userData.baseScale));
 if(fadeEl)fadeEl.style.opacity="0";
}
function completeTransition(){
 if(!trans)return;
 const href=trans.href;trans=null;clearTimeout(transTimer);window.__transitioning=false;
 if(href.indexOf("scroll:")===0){
  resetCamera();
  if(window.__lenis&&!document.documentElement.classList.contains("gl-failed"))window.__lenis.start();
  if(window.__loop)window.__loop.goGame(parseInt(href.slice(7),10));
 }else{
  location.href=href;
 }
}
// bfcache 뒤로가기: 돌진 FOV/카메라/페이드 잔류 리셋
window.__resetTransition=function(){
 trans=null;clearTimeout(transTimer);window.__transitioning=false;resetCamera();
};
addEventListener("pageshow",e=>{if(e.persisted)window.__resetTransition();});
let lastRenderAt=0,pendingDt=0,lastPhase=null,lastMx=0,lastMy=0,idleSince=performance.now();
let prevCamZ=null,camVel=0,enterE=window.__enterPending?0:1,prevPhaseForClaw=null,phaseVel=0;
function focusDot(i){const b=dotBtns[i];if(b)b.focus({preventScroll:true});}
function frame(){
 requestAnimationFrame(frame);
 if(glLost)return;
 if(panelMenuEl&&panelMenuEl.classList.contains("open")&&!trans){clock.getDelta();pendingDt=0;return;}
 const rawDt=clock.getDelta();pendingDt+=rawDt;
 const now=performance.now();
 const loop=window.__loop;
 const phase=loop?loop.phase():0;
 // 유휴 판정: 스크롤/전환/마우스/카메라 정착/호버 애니메이션이 없을 때만 30fps로 캡
 const active=!!trans||enterE<1||lastPhase===null||Math.abs(phase-lastPhase)>0.0004||
  Math.abs(mx-lastMx)+Math.abs(my-lastMy)>0.0004||
  Math.abs((6-phase*10.5)-curZ)>0.02||Math.abs(mx*1.5-camera.position.x)>0.01||
  panels.some(p=>Math.abs(((hovered===p)?1:0)-p.userData.hs)>0.01);
 if(active)idleSince=now;
 else if(now-lastRenderAt<33){frameStats.capped++;return;} // 캡된 프레임은 DPR 표본에서 제외
 lastPhase=phase;lastMx=mx;lastMy=my;lastRenderAt=now;frameStats.renders++;
 const dt=Math.min(pendingDt,.1),t=clock.elapsedTime;pendingDt=0;
 if(active){
  if(rawDt>.034&&dprLevel>1){fastFrames=0;if(++slowFrames>90){dprLevel=Math.max(1,dprLevel-.25);renderer.setPixelRatio(dprLevel);slowFrames=0;lastDprChangeAt=now;}}
  else if(rawDt<.019&&dprLevel<maxDpr){slowFrames=0;if(++fastFrames>300&&now-lastDprChangeAt>5000){dprLevel=Math.min(maxDpr,dprLevel+.25);renderer.setPixelRatio(dprLevel);fastFrames=0;lastDprChangeAt=now;}}
  else{if(slowFrames>0)slowFrames--;if(fastFrames>0)fastFrames--;}
 }else if(dprLevel<maxDpr&&now-idleSince>8000&&now-lastDprChangeAt>8000){
  // 유휴가 길면 한 단계 회복 시도(느려지면 active 표본에서 다시 내림)
  dprLevel=Math.min(maxDpr,dprLevel+.25);renderer.setPixelRatio(dprLevel);lastDprChangeAt=now;idleSince=now;
 }
 const targetZ=6-phase*10.5;
 // 사이클 경계에서 카메라가 31.5 점프해도 패턴이 주기적이라 화면은 연속
 if(Math.abs(targetZ-curZ)>15.75)curZ=targetZ;
 curZ+=(targetZ-curZ)*(1-Math.exp(-dt*5.2));
 const camZ=curZ;
 if(trans){
  const k=Math.min(1,(performance.now()-trans.t0)/820);
  const e=Math.pow(k,1.7); // 초반 반응을 살린 가속 돌진(기존 easeInCubic은 첫 1/3이 거의 안 움직였음)
  const p=trans.panel;
  const dest=new THREE.Vector3(p.position.x*.85,p.position.y+.1,p.position.z+3.1);
  camera.position.lerpVectors(trans.fromPos,dest,e);
  camera.lookAt(p.position.x,p.position.y,p.position.z);
  camera.fov=trans.fromFov+(46-trans.fromFov)*e;camera.updateProjectionMatrix();
  p.scale.setScalar(p.userData.baseScale*(1+e*.18));
  if(fadeEl)fadeEl.style.opacity=String(Math.max(0,(k-.45)/.55));
  if(k>=1)completeTransition(); // trans가 비워지므로 아래에서는 p를 쓴다 (12턴: 돌진 완료 프레임 예외 수정)
  updateClaw(dt,t,curZ,p.userData.gi,0,0);
  renderer.render(scene,camera);
  return;
 }
 // 공간 진입: 인트로가 걷히는 동안 카메라가 공간 밖에서 런웨이 안으로 돌진해 들어옴
 if(window.__enterStart){
  const k=Math.min(1,(performance.now()-window.__enterStart)/1750);
  enterE=1-Math.pow(1-k,3); // easeOutCubic: 빠르게 들어와 부드럽게 안착
  if(k>=1){window.__enterStart=0;window.__enterPending=false;}
 }else if(window.__enterPending)enterE=0;
 const enterOff=(1-enterE)*15;
 const baseFov=camera.aspect<1?62:52;
 const wantFov=baseFov+(1-enterE)*15;
 if(Math.abs(camera.fov-wantFov)>.02){camera.fov=wantFov;camera.updateProjectionMatrix();}
 // 전진 속도(스트릭·먼지 반응용)
 if(prevCamZ!==null&&dt>0)camVel+=(Math.abs(camZ-prevCamZ)/dt-camVel)*Math.min(1,dt*6);
 prevCamZ=camZ;
 const driftX=Math.sin(t*.23)*.13,driftY=Math.sin(t*.31)*.055; // 가만히 있어도 공간에 떠 있는 미세한 부유
 camera.position.z=camZ+enterOff;
 camera.position.x+=((mx*1.5*enterE+driftX)-camera.position.x)*(1-Math.exp(-dt*3));
 camera.position.y+=((1.75-my*.7*enterE+(1-enterE)*.85+driftY)-camera.position.y)*(1-Math.exp(-dt*3));
 camera.lookAt(mx*2*enterE+driftX*.6,camera.aspect<0.8?1.88:1.2,camZ-14); // R17: 세로 화면에서 패널을 아래로 내려 빈 공간 축소
 floor.position.z=camZ-42+enterOff*.55;
 floorMat.uniforms.uCam.value=camZ;
 // 구간 색이 공간 전체에 스며듦(배경·안개·가장자리 빛이 다음 구간 색으로 서서히 전이)
 const zf=((phase%3)+3)%3,zi=Math.floor(zf),zk=zf-zi;
 const tint=ZONE_TINT[zi].clone().lerp(ZONE_TINT[(zi+1)%3],zk);
 scene.background.copy(tint);scene.fog.color.copy(tint);
 edgeMat.color.copy(ZONE_EDGE[zi]).lerp(ZONE_EDGE[(zi+1)%3],zk);
 // 림 라이트가 카메라를 따라오며 구간 색으로 물들고, 안착하면 밝아짐(고정 위치면 스크롤 후 뒤에 남음)
 const settleK=Math.pow(Math.max(0,1-Math.min(zk,1-zk)*2),2);
 rimLight.position.set(-9,4,camZ-12);
 rimLight.color.copy(edgeMat.color);
 rimLight.intensity=55+80*settleK;
 edgeStrips.forEach(m=>m.position.z=camZ-42+enterOff*.55);
 dust.position.z=camZ-4-(((camZ*1.6)%1)+1)%1;
 dust.position.x=Math.sin(t*.17)*.3;
 // 속도 스트릭: 빠를수록 길고 밝게(진입 돌진 때 가장 강함)
 const streakK=Math.min(1,camVel/9+(1-enterE)*.85);
 streakMat.opacity=streakK*.55;
 if(streakK>.02){
  const len=.35+streakK*2.6;
  for(let i=0;i<STREAKS;i++){
   const sd=streakSeed[i];
   let rz=sd.z-((camZ%62)+62)%62; if(rz>4)rz-=62;
   streakPos.set([sd.x,sd.y,camZ+rz,sd.x,sd.y,camZ+rz+len],i*6);
  }
  streakGeo.attributes.position.needsUpdate=true;
  streaks.visible=true;
 }else streaks.visible=false;
 if(hovered){const hd=camZ-hovered.position.z;if(!hovered.visible||hd<=2||hd>=26)clearHover();}
 const xsF=camera.aspect<0.8?.16:Math.min(1.85,Math.max(.3,camera.aspect/1.25));
 panels.forEach((p,i)=>{
   wrapZ(p,camZ);
   const d=camZ-p.position.z;
   const farK=THREE.MathUtils.clamp((d-10)/10,0,1);
   p.position.x=p.userData.baseX*xsF+Math.sign(p.userData.baseX)*farK*.3; // 다음 패널을 바깥으로 벌려 미리보기·클릭 영역 확보
   p.position.y=p.userData.baseY+Math.sin(t*.8+i*1.7)*.035;
   p.rotation.x=p.userData.tilt+THREE.MathUtils.clamp((d-11)*.006,-.1,.14);
   p.rotation.y=(i%2?-1:1)*.15+mx*.1*(i%2?-1:1);
   p.userData.hs+=(((hovered===p)?1:0)-p.userData.hs)*(1-Math.exp(-dt*7.5));
   p.scale.setScalar(p.userData.baseScale*(1+farK*.18)*(1+p.userData.hs*(d>13.5?.1:.045))); // 먼(다음) 패널을 키워 미리보기·클릭 영역 확보
   const fo=THREE.MathUtils.clamp((d-1.1)/2.4,0,1);
   if(p.userData.texFailed)p.userData.texFade=1;
   else p.userData.texFade+=(((p.userData.tex.userData.ready)?1:0)-p.userData.texFade)*Math.min(1,dt*5);
   const detailOn=d<=18; // 먼 패널 디테일 LOD
   if(detailOn!==p.userData.detailOn){p.userData.detailOn=detailOn;p.userData.detail.forEach(m=>m.visible=detailOn);}
   p.userData.mats.forEach(m=>{m.opacity=fo*m.userData.base*(m.map?p.userData.texFade:1);});
   p.userData.shadow.opacity=.5*fo;
   // 도착 보상: 정중앙 거리(d=9.6)에 가까울수록 뒤 글로우·바닥 빛·본체 발광이 켜짐
   const arr=Math.exp(-Math.pow((d-9.6)/3.1,2));
   p.userData.arrival+=(arr-p.userData.arrival)*Math.min(1,dt*6);
   const ak=p.userData.arrival*fo*(.93+.07*Math.sin(t*1.7+i*2.1));
   p.userData.glowMat.opacity=.34*ak;
   p.userData.poolMat.opacity=.5*ak;
   p.userData.bodyMat.emissiveIntensity=.85+.55*p.userData.arrival;
   (window.__arrivals=window.__arrivals||[])[i]=+p.userData.arrival.toFixed(3);
   p.visible=fo>0.01;
 });
 towers.forEach(tw=>wrapZ(tw,camZ));
 gates.forEach((g,i)=>{wrapZ(g,camZ);
  const gd=camZ-g.position.z;
  const go=THREE.MathUtils.clamp((gd-2.2)/3.5,0,1);
  const ga=Math.exp(-Math.pow((gd-11.4)/3.4,2)); // 게이트 정중앙 거리에서 도착 보상 최대
  g.userData.mat.opacity=(.42+.5*ga)*go;
  g.userData.pillarMat.opacity=.5*ga*go*(.93+.07*Math.sin(t*1.7+i*1.3));
  g.userData.labMats.forEach(o=>o.m.opacity=o.base*go);
  const lab=g.userData.lab;
  lab.position.y=g.userData.labY+Math.sin(t*1.15+i*1.9)*.07; // 간판 부유(기준 높이는 resize가 화면비로 정함)
  lab.rotation.y=Math.sin(t*.55+i*2.3)*.07+mx*.12;
  lab.rotation.x=-.06+Math.sin(t*.8+i)*.025;
  g.visible=go>0.01;});
 particles.position.z=camZ-6-((camZ%1)+1)%1;
 const nearest=((Math.round(phase)%3)+3)%3;
 const dist=Math.abs(phase-Math.round(phase));
 if(prevPhaseForClaw!==null&&dt>0){let dp=phase-prevPhaseForClaw;if(dp>1.5)dp-=3;else if(dp<-1.5)dp+=3;phaseVel+=(dp/dt-phaseVel)*Math.min(1,dt*7);}
 prevPhaseForClaw=phase;
 updateClaw(dt,t,camZ,nearest,dist,phaseVel);
 const btnKey=dist<.45?nearest:-1;
 if(btnKey!==lastBtnKey){lastBtnKey=btnKey;
  const ae=document.activeElement,aeGroup=ae&&ae.closest?ae.closest("[data-gamebtn]"):null;
  btnGroups.forEach((b,i)=>b.classList.toggle("on",i===btnKey));
  // 숨는 배지에 포커스가 있으면 도트로 옮겨 포커스 소실 방지
  if(aeGroup&&parseInt(aeGroup.getAttribute("data-gamebtn"),10)!==btnKey)focusDot(nearest);}
 if(nearest!==lastNearest){lastNearest=nearest;
  navGames.forEach((a,i)=>a.classList.toggle("active",i===nearest));
  dotBtns.forEach((b,i)=>{b.classList.toggle("on",i===nearest);if(i===nearest)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
 }
 // 해시 동기화는 home.js HUD 루프가 담당(GL 실패 시에도 일관, 첫 화면 URL은 깨끗하게 유지)
 const legalOn=nearest===1&&dist<.38;
 if(legalEl&&legalOn!==lastLegal){lastLegal=legalOn;
  legalEl.style.opacity=legalOn?"1":"0";legalEl.setAttribute("aria-hidden",legalOn?"false":"true");}
 const hintOff=!!(loop&&loop.scrolled)||legalOn;
 if(hintEl&&hintOff!==lastHintOff){lastHintOff=hintOff;hintEl.classList.toggle("off",hintOff);
  if(hintOff&&document.activeElement===hintEl)focusDot(nearest);}
 renderer.render(scene,camera);
}
frame();window.__glReady=true;window.__sceneReady=true;dispatchEvent(new CustomEvent("nj:scene-ready"));
}catch(e){window.__glError=String(e&&e.stack||e);// three 로드/WebGL 초기화 실패 시 3.5초 기다리지 않고 즉시 정적 폴백
 if(window.__activateGlFailed)window.__activateGlFailed();
 else{document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});}
}}
