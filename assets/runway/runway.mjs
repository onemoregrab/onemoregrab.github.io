const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!reduced){try{const THREE=await import("three");
const canvas=document.getElementById("gl");
let glLost=false,trans=null,transTimer=null;
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();glLost=true;trans=null;clearTimeout(transTimer);window.__transitioning=false;canvas.style.display="none";if(window.__activateGlFailed)window.__activateGlFailed();else{document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});}});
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

// ── 사이버 시티 배경 ─────────────────────────────────────────────
// 레퍼런스: NOCTURNE(인스턴싱+셰이더 창문+젖은 바닥), Neon District(절차적 타워·네온 간판·
// 호버 교통), CyberCityThreeJS(구간 스트리밍+인스턴스 1드로우). 슬림 번들에는 InstancedMesh가
// 없어 같은 원리를 병합 지오메트리(구간당 1드로우)+커스텀 셰이더로 구현한다.
// 게임 N개가 한 사이클(CYC). 도시 구간은 두 사이클(SPAN)치이고 두 벌이 같은 모양이라 경계에서 끊기지 않는다.
const N=window.__GAMES.length,CYC=N*10.5,SPAN=CYC*2;
const cityUniforms={uTime:{value:0},uZone:{value:new THREE.Color(0x2f7bff)},uFog:{value:new THREE.Color(0x000a24)}};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const NEON=[[.16,.85,1],[1,.16,.72],[1,.52,.1],[.18,1,.52],[.55,.34,1],[1,.84,.22],[.14,.46,1],[1,.3,.3]];

// 바닥: 젖은 아스팔트 대로 — 네온 반사 스트릭·물웅덩이·차선·연석, 구간 색은 반사에 스며듦
const floorMat=new THREE.ShaderMaterial({
 uniforms:{uCam:{value:0},uTime:cityUniforms.uTime,uZone:cityUniforms.uZone},
 vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vW;uniform float uCam;uniform float uTime;uniform vec3 uZone;
 float hash(float n){return fract(sin(n)*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i.x+i.y*57.),hash(i.x+1.+i.y*57.),f.x),
             mix(hash(i.x+(i.y+1.)*57.),hash(i.x+1.+(i.y+1.)*57.),f.x),f.y);}
 vec3 zone(float z){
  float m=mod(-z+1.65,${CYC.toFixed(1)});
  vec3 c=vec3(.05,.3,1.);
  c=mix(c,vec3(.05,.95,.42),smoothstep(10.5,14.5,m));
  c=mix(c,vec3(1.,.12,.72),smoothstep(20.5,24.5,m));
  c=mix(c,vec3(1.,.6,.06),smoothstep(31.,35.,m));
  c=mix(c,vec3(.05,.3,1.),smoothstep(${(CYC-1.5).toFixed(1)},${CYC.toFixed(1)},m));
  return c;}
 void main(){
  float ax=abs(vW.x);
  float ahead=uCam-vW.z;
  vec3 zc=zone(vW.z);
  // 아스팔트 베이스: 거의 검정, 구간 색이 은은히 배어 나옴
  vec3 col=mix(vec3(.006,.008,.016),zc*.045,.7);
  float puddle=smoothstep(.42,.72,noise(vec2(vW.x*.5,vW.z*.13)));
  // 네온 반사 스트릭: 세로로 길게 번지는 빛기둥(간판이 젖은 노면에 비친 모습)
  float lane=floor((vW.x+10.5)/1.35);
  float lh=hash(lane*3.17);
  float sx=abs(fract((vW.x+10.5)/1.35)-.5);
  float streak=exp(-sx*sx*30.)*step(.38,lh);
  streak*= .3+.7*noise(vec2(lane*9.1,vW.z*.16-uTime*.12));
  vec3 neon=mix(vec3(.1,.8,1.),vec3(1.,.15,.7),step(.55,lh));
  neon=mix(neon,vec3(1.,.55,.12),step(.82,lh));
  neon=mix(neon,zc,.45);
  float edgeBoost=.58+.42*smoothstep(2.2,8.4,ax);
  col+=neon*streak*edgeBoost*(.2+.72*puddle)*smoothstep(9.2,7.6,ax)*(.75+.55*exp(-max(ahead,0.)*.06));
  col+=zc*exp(-ax*.16)*(.028+.05*puddle);
  // 차선 대시 + 중앙 유도선
  float dash=step(fract(vW.z/3.),.52)*exp(-pow((ax-2.9)*7.,2.));
  col+=vec3(.55,.68,.85)*dash*.22;
  col+=zc*exp(-pow(ax*10.,2.))*.1;
  // 연석 네온 라인 + 인도
  col+=uZone*exp(-pow((ax-8.55)*13.,2.))*.85;
  float walk=smoothstep(8.6,9.1,ax)*smoothstep(11.6,10.6,ax);
  col=mix(col,vec3(.02,.024,.04)+zc*.02,walk*.8);
  col+=vec3(.3,.42,.6)*walk*smoothstep(.47,.5,abs(fract(vW.z/1.5)-.5))*.12;
  // 건물 너머 도시 지면: 블록 가로등 격자 점광
  float beyond=smoothstep(11.4,13.,ax);
  vec2 bg=abs(fract(vec2(vW.x/7.,vW.z/10.5))-.5);
  col=mix(col,vec3(.004,.006,.012)+zc*.012,beyond);
  col+=neon*beyond*smoothstep(.46,.5,max(bg.x,bg.y))*.05;
  // 거리: 멀수록 안개·지평선 글로우로 녹음
  float dist=clamp(1.-ahead/86.,0.,1.);
  col*= .3+.7*dist;
  col+=uZone*smoothstep(42.,82.,ahead)*.1;
  gl_FragColor=vec4(col,1.);}`
});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(78,125),floorMat);
floor.rotation.x=-Math.PI/2;floor.position.set(0,-1.85,-42);scene.add(floor);

// 하늘: 그라데이션 + 별 + 달 + 홀로그램 링(구간 색)
const skyMat=new THREE.ShaderMaterial({
 uniforms:{uTime:cityUniforms.uTime,uZone:cityUniforms.uZone},
 depthWrite:false,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform float uTime;uniform vec3 uZone;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  vec3 col=mix(vec3(.012,.02,.05),vec3(.002,.003,.012),smoothstep(.18,.85,vUv.y));
  col+=uZone*exp(-abs(vUv.y-.335)*7.)*.16;              // 지평선 구간 글로우
  col+=vec3(.32,.1,.5)*exp(-abs(vUv.y-.43)*4.5)*.1;   // 보랏빛 스모그 밴드
  vec2 g=vUv*vec2(320.,160.);
  vec2 cell=floor(g);
  float star=step(.997,hash(cell))*smoothstep(.42,.62,vUv.y);
  star*= .6+.4*sin(uTime*2.+hash(cell+7.)*40.);
  col+=vec3(.75,.85,1.)*star*(1.-smoothstep(.05,.28,length(fract(g)-.5)));
  vec2 p=(vUv-vec2(.5,.5))*vec2(2.15,1.);
  float r=length(p);
  float ang=atan(p.y,p.x);
  float ring=exp(-pow((r-.135)*130.,2.))*(.55+.45*sin(ang*24.-uTime*.7));
  col+=uZone*ring*.32;                                  // 홀로그램 링
  col+=uZone*exp(-pow((r-.16)*200.,2.))*.14;
  vec2 mp=(vUv-vec2(.72,.66))*vec2(2.15,1.);
  float moon=1.-smoothstep(.026,.03,length(mp));
  col+=vec3(.82,.88,1.)*moon*.8+vec3(.4,.55,.9)*exp(-length(mp)*16.)*.16;
  gl_FragColor=vec4(col,1.);}`
});
const sky=new THREE.Mesh(new THREE.PlaneGeometry(290,135),skyMat);
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

// 건물 셰이더: 셰이더 창문 격자 + 1층 네온 상점가 + 모서리 네온 트림 + 옥상 비콘
const buildingMat=new THREE.ShaderMaterial({
 uniforms:{uTime:cityUniforms.uTime,uZone:cityUniforms.uZone,uFog:cityUniforms.uFog},
 vertexShader:`
 attribute vec3 aLocal;attribute vec3 aDims;attribute float aSeed;attribute vec3 aNeon;
 varying vec3 vLocal;varying vec3 vDims;varying vec3 vNormal;varying vec3 vWorld;
 varying float vSeed;varying vec3 vNeon;varying float vDist;
 void main(){
  vLocal=aLocal;vDims=aDims;vNormal=normal;vSeed=aSeed;vNeon=aNeon;
  vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;
  vDist=distance(cameraPosition,w.xyz);
  gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`
 varying vec3 vLocal;varying vec3 vDims;varying vec3 vNormal;varying vec3 vWorld;
 varying float vSeed;varying vec3 vNeon;varying float vDist;
 uniform float uTime;uniform vec3 uZone;uniform vec3 uFog;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  float v=vLocal.y;
  vec3 col;
  if(abs(vNormal.y)>.5){
   // 옥상: 어두운 슬래브 + 가장자리 파라펫 글로우 + 가끔 비콘
   col=vec3(.008,.01,.02);
   float edge=max(abs(vLocal.x)/(vDims.x*.5),abs(vLocal.z)/(vDims.z*.5));
   col+=vNeon*smoothstep(.9,.99,edge)*.35;
   float beacon=step(.72,fract(vSeed*7.31))*smoothstep(.3,.05,length(vLocal.xz));
   col+=vec3(1.,.12,.12)*beacon*(.4+.6*pow(.5+.5*sin(uTime*2.2+vSeed*40.),3.));
  }else{
   float u=abs(vNormal.x)>.5?vLocal.z:vLocal.x;
   float faceW=abs(vNormal.x)>.5?vDims.z:vDims.x;
   // 파사드 베이스: 층마다 어둡고 위로 갈수록 살짝 밝음, 건물별 색조
   float tint=fract(vSeed*3.7);
   col=mix(vec3(.012,.016,.03),vec3(.03,.026,.045),tint);
   col*= .65+.5*clamp(v/vDims.y,0.,1.);
   col+=uZone*.012;
   // 패널 이음선·층 슬래브
   col*= .82+.18*smoothstep(.02,.06,abs(fract(u/1.86)-.5)*1.86);
   col*= .85+.15*smoothstep(.015,.05,abs(fract(v/.78)-.5)*.78);
   // 창문 격자(해시로 점등, 따뜻함/차가움/구간 색)
   vec2 cell=vec2(floor(u/.62),floor((v-1.95)/.78));
   vec2 f=vec2(fract(u/.62),fract((v-1.95)/.78));
   float win=smoothstep(.2,.28,f.x)*smoothstep(.8,.72,f.x)
            *smoothstep(.24,.34,f.y)*smoothstep(.78,.68,f.y)
            *step(1.95,v)*step(v,vDims.y-.45);
   float h=hash(cell+vec2(vSeed*61.7,floor(abs(vNormal.x)*2.+abs(vNormal.z))*17.));
   float lit=step(.62,h);
   float flick=step(.985,hash(cell+floor(uTime*.5)))*.6;
   vec3 warm=vec3(1.,.68,.36),cool=vec3(.5,.82,1.);
   vec3 wc=mix(warm,cool,step(.42,fract(h*13.7)));
   wc=mix(wc,uZone,step(.9,fract(h*29.3))*.8);
   float bright=(.26+.68*fract(h*7.9))*(1.-flick);
   col+=wc*win*lit*bright*exp(-vDist*.008);
   col+=vec3(.1,.16,.26)*win*(1.-lit)*.34;   // 꺼진 창 유리 반사
   // 1층 네온 상점가: 구간 분할 + 간판 띠
   float shop=step(.12,v)*step(v,1.7);
   float seg=floor(u/1.15);
   float sh=hash(vec2(seg,vSeed*41.));
   float shopOn=step(.22,sh);
   float mull=smoothstep(.03,.1,abs(fract(u/1.15)-.5)*1.15);
   vec3 shopCol=mix(vNeon,uZone,.25);
   col+=shopCol*shop*shopOn*mull*(.34+.4*smoothstep(1.7,.4,v))*.62;
   col+=vec3(1.)*shop*shopOn*mull*smoothstep(1.45,1.62,v)*step(v,1.7)*.32;
   // 모서리 네온 트림(일부 건물) + 상단 림
   float trim=step(.5,fract(vSeed*5.13));
   float edgeLine=exp(-pow((abs(u)-(faceW*.5-.07))*16.,2.));
   col+=vNeon*edgeLine*trim*.55*step(1.7,v);
   col+=vNeon*smoothstep(vDims.y-.16,vDims.y-.04,v)*trim*.55;
  }
  float fogF=smoothstep(30.,94.,vDist);
  col=mix(col,uFog,fogF*.92);
  gl_FragColor=vec4(col,1.);}`
});

// 병합 지오메트리 헬퍼(구간당 1드로우)
function mergeBoxes(list,mode){
 const pos=[],nor=[],col=[],loc=[],dim=[],seed=[],neon=[],idx=[];let base=0;
 for(const b of list){
  const g=new THREE.BoxGeometry(b.w,b.h,b.d);
  const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array;
  const c=Math.cos(b.ry||0),s=Math.sin(b.ry||0);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   pos.push(b.x+x*c+z*s,b.y+y,b.z-x*s+z*c);
   nor.push(n.getX(i)*c+n.getZ(i)*s,n.getY(i),-n.getX(i)*s+n.getZ(i)*c);
   if(mode==="dark")col.push(Math.pow(b.c[0],2.2),Math.pow(b.c[1],2.2),Math.pow(b.c[2],2.2));
   else{loc.push(x,y+b.h/2,z);dim.push(b.w,b.h,b.d);seed.push(b.seed);neon.push(b.neon[0],b.neon[1],b.neon[2]);}
  }
  for(let i=0;i<ix.length;i++)idx.push(base+ix[i]);
  base+=p.count;g.dispose();
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
 if(mode==="dark")geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 else{
  geo.setAttribute("aLocal",new THREE.Float32BufferAttribute(loc,3));
  geo.setAttribute("aDims",new THREE.Float32BufferAttribute(dim,3));
  geo.setAttribute("aSeed",new THREE.Float32BufferAttribute(seed,1));
  geo.setAttribute("aNeon",new THREE.Float32BufferAttribute(neon,3));
 }
 geo.setIndex(idx);return geo;
}
const darkMat=new THREE.MeshBasicMaterial({vertexColors:true});

// 네온 간판 아틀라스(캔버스, 흰 글자 → 셰이더에서 네온 틴트+깜빡임)
function signAtlas(vertical){
 const cols=vertical?4:2,rows=vertical?2:4;
 const cw=vertical?128:512,ch=vertical?512:128;
 const c=document.createElement("canvas");c.width=cols*cw;c.height=rows*ch;
 const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,c.width,c.height);
 const texts=vertical?["NJ","GAME","24H","PLAY","OPEN","ARCADE","HOTEL","RAMEN"]
                     :["NJ STUDIO","ONE MORE","ARCADE","CYBER CITY","GAME ON","OPEN 24H","PLAY NOW","NEON DREAM"];
 texts.forEach((t,i)=>{
  const ox=(i%cols)*cw,oy=Math.floor(i/cols)*ch;
  x.save();x.translate(ox,oy);
  x.strokeStyle="rgba(255,255,255,.95)";x.lineWidth=5;
  x.shadowColor="#fff";x.shadowBlur=14;
  x.strokeRect(9,9,cw-18,ch-18);
  x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";
  if(vertical){
   const fs=t.length>4?52:66;
   x.font="900 "+fs+"px Arial,system-ui,sans-serif";
   const step=Math.min(78,(ch-70)/t.length);
   [...t].forEach((ch2,k)=>x.fillText(ch2,cw/2,ch/2+(k-(t.length-1)/2)*step));
  }else{
   let fs=62;x.font="900 "+fs+"px Arial,system-ui,sans-serif";
   while(x.measureText(t).width>cw-56&&fs>30){fs-=4;x.font="900 "+fs+"px Arial,system-ui,sans-serif";}
   x.fillText(t,cw/2,ch/2-8);
   x.shadowBlur=8;
   for(let k=0;k<5;k++)x.fillRect(cw/2-90+k*40,ch-30,26,5);
  }
  x.restore();
 });
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 return{tex,cols,rows};
}
function signMaterial(atlas){
 return new THREE.ShaderMaterial({
  uniforms:{uMap:{value:atlas.tex},uTime:cityUniforms.uTime},
  transparent:true,depthWrite:false,blending:2,side:2,
  vertexShader:`
  attribute vec3 aTint;attribute float aSeed;
  varying vec2 vUv;varying vec3 vTint;varying float vSeed;varying float vDist;
  void main(){vUv=uv;vTint=aTint;vSeed=aSeed;
   vec4 w=modelMatrix*vec4(position,1.);vDist=distance(cameraPosition,w.xyz);
   gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`
  varying vec2 vUv;varying vec3 vTint;varying float vSeed;varying float vDist;
  uniform sampler2D uMap;uniform float uTime;
  void main(){
   vec3 t=texture2D(uMap,vUv).rgb;
   float n=fract(sin(floor(uTime*11.+vSeed*97.)*12.9898)*43758.5453);
   float fl=n>.965?.18:.9+.1*sin(uTime*36.+vSeed*80.);
   vec3 col=t*vTint*1.55*fl*exp(-vDist*.013);
   gl_FragColor=vec4(col,1.);}`});
}
const vAtlas=signAtlas(true),hAtlas=signAtlas(false);
const vSignMat=signMaterial(vAtlas),hSignMat=signMaterial(hAtlas);
function mergeSigns(list,atlas){
 const pos=[],uv=[],tint=[],seed=[],idx=[];let base=0;
 for(const b of list){
  const g=new THREE.PlaneGeometry(b.w,b.h);
  const p=g.attributes.position,u=g.attributes.uv,ix=g.index.array;
  const c=Math.cos(b.ry||0),s=Math.sin(b.ry||0);
  const col=b.cell%atlas.cols,row=Math.floor(b.cell/atlas.cols);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);
   pos.push(b.x+x*c,b.y+y,b.z-x*s);
   uv.push((col+u.getX(i))/atlas.cols,1-(row+1)/atlas.rows+u.getY(i)/atlas.rows);
   tint.push(b.tint[0],b.tint[1],b.tint[2]);seed.push(b.seed);
  }
  for(let i=0;i<ix.length;i++)idx.push(base+ix[i]);
  base+=p.count;g.dispose();
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute("aTint",new THREE.Float32BufferAttribute(tint,3));
 geo.setAttribute("aSeed",new THREE.Float32BufferAttribute(seed,1));
 geo.setIndex(idx);return geo;
}
// 간판·가로등 글로우(방사형 텍스처, 정점 색)
let cityGlowTexCache=null;
function cityGlowTex(){
 if(cityGlowTexCache)return cityGlowTexCache;
 const c=document.createElement("canvas");c.width=c.height=128;
 const ctx=c.getContext("2d");
 const gr=ctx.createRadialGradient(64,64,2,64,64,62);
 gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.4,"rgba(255,255,255,.4)");gr.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
 cityGlowTexCache=new THREE.CanvasTexture(c);return cityGlowTexCache;
}
const glowMat=new THREE.MeshBasicMaterial({map:cityGlowTex(),transparent:true,opacity:.3,depthWrite:false,blending:2,vertexColors:true,side:2});
function mergeGlows(list){
 const pos=[],uv=[],col=[],idx=[];let base=0;
 for(const b of list){
  const g=new THREE.PlaneGeometry(b.w,b.h);
  const p=g.attributes.position,u=g.attributes.uv,ix=g.index.array;
  const c=Math.cos(b.ry||0),s=Math.sin(b.ry||0);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);
   pos.push(b.x+x*c,b.y+y,b.z-x*s);uv.push(u.getX(i),u.getY(i));
   col.push(b.c[0],b.c[1],b.c[2]);
  }
  for(let i=0;i<ix.length;i++)idx.push(base+ix[i]);
  base+=p.count;g.dispose();
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 geo.setIndex(idx);return geo;
}

// 도시 구간 생성(결정적 시드)
const citySegments=[];let cityBuildingCount=0,citySignCount=0;
const BASE_Y=-1.85;
for(let seg=0;seg<N*2;seg++){
 if(seg>=N){const twin=citySegments[seg-N].clone();twin.position.z=-5.25-seg*10.5;scene.add(twin);citySegments.push(twin);continue;} // 둘째 사이클은 지오메트리 공유
 const rng=mulberry32(20261222+seg*7919);
 const buildings=[],dark=[],vSigns=[],hSigns=[],glows=[],cablePts=[];
 const addBuilding=(x,z,w,d,h,ry=0)=>{
  const seed=rng()*100,neon=NEON[Math.floor(rng()*NEON.length)];
  buildings.push({x,y:BASE_Y+h/2,z,w,h,d,ry,seed,neon});cityBuildingCount++;
  if(rng()<.55){ // 셋백 상층부로 실루엣 다양화
   const sh=1.4+rng()*3.2;
   buildings.push({x,y:BASE_Y+h+sh/2,z,w:w*.6,h:sh,d:d*.6,ry,seed,neon});
  }
  if(rng()<.7)dark.push({x:x+(rng()-.5)*w*.4,y:BASE_Y+h+.35,z:z+(rng()-.5)*d*.4,w:w*.3,h:.7,d:d*.3,c:[.02,.025,.045],ry});
  if(rng()<.45){const ah=1.6+rng()*2.6;
   dark.push({x,y:BASE_Y+h+ah/2,z,w:.07,h:ah,d:.07,c:[.05,.06,.09]});
   dark.push({x,y:BASE_Y+h+ah,z,w:.16,h:.16,d:.16,c:[.9,.1,.1]});}
  return{seed,neon};
 };
 for(const side of[-1,1]){
  // 근거리 행: 대로 양옆 상점가 타워
  for(let slot=0;slot<3;slot++){
   const z=-3.9+slot*3.9+(rng()-.5)*.8;
   if(rng()<.1){ // 골목: 네온 빛이 새어 나오는 틈
    dark.push({x:side*10.6,y:BASE_Y+1.1,z,w:.3,h:2.2,d:1.6,c:NEON[Math.floor(rng()*NEON.length)].map(v=>v*.5)});
    continue;
   }
   const w=3.6+rng()*2.1,d=3.1+rng()*1.5,h=8.5+rng()*11.5;
   const face=9.6+rng()*.9,x=side*(face+w/2);
   const{neon}=addBuilding(x,z,w,d,h);
   // 어닝 + 상점가 글로우
   dark.push({x:side*(face-.32),y:.12,z,w:.68,h:.1,d:d*.82,c:neon.map(v=>v*.55)});
   glows.push({x:side*(face-.5),y:-.7,z,w:d*.95,h:2.6,ry:side>0?-Math.PI/2:Math.PI/2,c:neon.map(v=>v*.5)});
   if(rng()<.8){ // 돌출 세로 간판(카메라를 향해)
    const sy=2.7+rng()*3.8,sh=2.7+rng()*1.2,sz=z+(rng()-.5)*1.6;
    const tint=NEON[Math.floor(rng()*NEON.length)];
    dark.push({x:side*8.95,y:sy,z:sz-.07,w:1.02,h:sh+.08,d:.09,c:[.015,.02,.04]});
    vSigns.push({x:side*8.95,y:sy,z:sz,w:.95,h:sh,ry:0,cell:Math.floor(rng()*8),tint,seed:rng()*10});
    glows.push({x:side*8.95,y:sy,z:sz-.12,w:2.4,h:sh+1.3,ry:0,c:tint.map(v=>v*.55)});
    citySignCount++;
   }
   if(rng()<.55){ // 파사드 가로 간판(대로를 향해)
    const sy=4.6+rng()*4.2,sw=d*.85,tint=NEON[Math.floor(rng()*NEON.length)];
    dark.push({x:side*(face-.04),y:sy,z,w:.09,h:1.24,d:sw+.08,c:[.015,.02,.04]});
    hSigns.push({x:side*(face-.11),y:sy,z,w:sw,h:1.16,ry:side>0?-Math.PI/2:Math.PI/2,cell:Math.floor(rng()*8),tint,seed:rng()*10});
    citySignCount++;
   }
  }
  // 중거리·원거리 행
  for(let slot=0;slot<3;slot++){
   const w=5+rng()*3.2,d=4+rng()*2.2,h=15+rng()*16;
   const face=15.5+rng()*3.4,x=side*(face+w/2),z=-4.4+slot*4.4+(rng()-.5)*1.4;
   addBuilding(x,z,w,d,h,(rng()-.5)*.05);
   if(rng()<.4){
    const tint=NEON[Math.floor(rng()*NEON.length)];
    hSigns.push({x:side*(face-.12),y:6+rng()*7,z,w:d*.9,h:1.5,ry:side>0?-Math.PI/2:Math.PI/2,cell:Math.floor(rng()*8),tint,seed:rng()*10});
    citySignCount++;
   }
  }
  for(let slot=0;slot<2;slot++){
   const w=7+rng()*4.5,d=5.5+rng()*3,h=22+rng()*21;
   const face=25+rng()*7,x=side*(face+w/2),z=-2.8+slot*5.6+(rng()-.5)*2;
   addBuilding(x,z,w,d,h,(rng()-.5)*.14);
  }
  // 가로등: 폴 + 암 + 램프 + 글로우
  for(let k=0;k<2;k++){
   const z=-2.7+k*5.25+(side>0?2.62:0);
   dark.push({x:side*6.55,y:BASE_Y+2.3,z,w:.09,h:4.6,d:.09,c:[.04,.05,.08]});
   dark.push({x:side*6.2,y:BASE_Y+4.58,z,w:.85,h:.07,d:.07,c:[.04,.05,.08]});
   dark.push({x:side*5.85,y:BASE_Y+4.52,z,w:.42,h:.08,d:.18,c:[1,.78,.45]});
   glows.push({x:side*5.85,y:BASE_Y+4.5,z,w:1.9,h:1.9,ry:0,c:[.9,.66,.34]});
  }
 }
 // 건물 사이 케이블(처짐 곡선)
 for(let k=0;k<2;k++){
  const z=-4.6+rng()*9.2,y1=8.2+rng()*3,y2=8.2+rng()*3,sag=1.1+rng()*.9;
  let px=-10.2,py=y1;
  for(let i=1;i<=12;i++){
   const fx=i/12,x=-10.2+fx*20.4,y=y1+(y2-y1)*fx-Math.sin(fx*Math.PI)*sag;
   cablePts.push(px,py,z,x,y,z);px=x;py=y;
  }
 }
 // 스카이브리지(구간마다 하나씩, 21유닛 간격)
 if(seg%2===0){
  const z=4.85,neon=NEON[[0,4,1][seg/2]];
  dark.push({x:0,y:9.68,z,w:19.8,h:.26,d:1.75,c:[.025,.03,.055]});
  dark.push({x:0,y:10.28,z,w:19.8,h:.92,d:1.5,c:[.05,.17,.27]});
  dark.push({x:0,y:10.82,z,w:19.8,h:.14,d:1.7,c:[.03,.04,.07]});
  for(let i=0;i<=8;i++)dark.push({x:-9.6+i*2.4,y:10.28,z:z+.78,w:.09,h:.92,d:.06,c:[.06,.08,.12]});
  dark.push({x:0,y:9.5,z:z+.86,w:19.8,h:.07,d:.07,c:neon});
  dark.push({x:0,y:9.5,z:z-.86,w:19.8,h:.07,d:.07,c:neon});
  for(const side of[-1,1])dark.push({x:side*8.95,y:(BASE_Y+9.68)/2,z,w:.36,h:9.68-BASE_Y,d:.36,c:[.03,.04,.07]});
  glows.push({x:0,y:10.28,z:z+.9,w:15,h:2.6,ry:0,c:[.1,.3,.45]});
 }
 const grp=new THREE.Group();
 const add=(geo,mat)=>{if(!geo)return;const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;grp.add(m);};
 add(mergeBoxes(buildings,"building"),buildingMat);
 add(mergeBoxes(dark,"dark"),darkMat);
 if(vSigns.length)add(mergeSigns(vSigns,vAtlas),vSignMat);
 if(hSigns.length)add(mergeSigns(hSigns,hAtlas),hSignMat);
 if(glows.length)add(mergeGlows(glows),glowMat);
 const cableGeo=new THREE.BufferGeometry();
 cableGeo.setAttribute("position",new THREE.Float32BufferAttribute(cablePts,3));
 const cables=new THREE.LineSegments(cableGeo,new THREE.LineBasicMaterial({color:0x7fa8e8,transparent:true,opacity:.3}));
 cables.frustumCulled=false;grp.add(cables);
 grp.position.z=-5.25-seg*10.5;
 scene.add(grp);citySegments.push(grp);
}

// 원경 스카이라인: 대로 끝 지평선 + 탐조등
const skyline=new THREE.Group();scene.add(skyline);
{
 const rng=mulberry32(777),buildings=[];
 for(let x=-74;x<74;x+=4.5+rng()*5){
  if(Math.abs(x)<7)continue; // 대로 소실점 개방
  const w=5.5+rng()*7,d=6+rng()*5,h=13+rng()*27;
  buildings.push({x,y:BASE_Y+h/2,z:-68-rng()*18,w,h,d,ry:(rng()-.5)*.2,seed:rng()*100,neon:NEON[Math.floor(rng()*NEON.length)]});
  cityBuildingCount++;
 }
 for(const sx of[-19,21]){ // 랜드마크 스파이어
  buildings.push({x:sx,y:BASE_Y+24,z:-76,w:7,h:48,d:7,ry:.1,seed:rng()*100,neon:[.16,.85,1]});
  buildings.push({x:sx,y:BASE_Y+51,z:-76,w:1.2,h:7,d:1.2,ry:0,seed:rng()*100,neon:[1,.16,.72]});
  cityBuildingCount+=2;
 }
 const m=new THREE.Mesh(mergeBoxes(buildings,"building"),buildingMat);
 m.frustumCulled=false;skyline.add(m);
}
const searchPivots=[];
[[-24,0x37d5ff],[27,0xff3fc4]].forEach(([x,color],i)=>{
 const pivot=new THREE.Group();pivot.position.set(x,16,-70);
 const cone=new THREE.Mesh(new THREE.CylinderGeometry(.25,3.4,34,18,1,true),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.05,depthWrite:false,blending:2,side:2}));
 cone.position.y=17;pivot.add(cone);skyline.add(pivot);searchPivots.push(pivot);
});

// 교통: 지상 호버 차선 + 상공 비행 차선 빛줄기
const TRAFFIC=isMobile?44:76;
const trafficPos=new Float32Array(TRAFFIC*6),trafficCol=new Float32Array(TRAFFIC*6);
const trafficHeadPos=new Float32Array(TRAFFIC*3),trafficHeadCol=new Float32Array(TRAFFIC*3);
const trafficSeed=[];
{
 const rng=mulberry32(4242);
 const lanes=[
  {x:-5.7,y:-1.12,dir:1,sp:13,col:[1,.92,.78]},
  {x:5.7,y:-1.12,dir:-1,sp:13,col:[1,.22,.22]},
  {x:-7.9,y:6.9,dir:1,sp:21,col:[.3,.85,1]},
  {x:7.9,y:8.7,dir:-1,sp:24,col:[1,.35,.85]},
  {x:-4.6,y:10.6,dir:-1,sp:28,col:[.65,.5,1]},
  {x:4.6,y:11.8,dir:1,sp:26,col:[.3,1,.75]},
 ];
 for(let i=0;i<TRAFFIC;i++){
  const lane=lanes[i%lanes.length];
  trafficSeed.push({x:lane.x+(rng()-.5)*.5,y:lane.y+(rng()-.5)*.3,dir:lane.dir,
   sp:lane.sp*(.75+rng()*.6),z:rng()*88,len:(lane.y>0?2.2:1.3)+rng()*2.1,col:lane.col});
 }
}
const trafficGeo=new THREE.BufferGeometry();
trafficGeo.setAttribute("position",new THREE.Float32BufferAttribute(trafficPos,3));
trafficGeo.setAttribute("color",new THREE.Float32BufferAttribute(trafficCol,3));
const traffic=new THREE.LineSegments(trafficGeo,
 new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.85,blending:2,depthWrite:false}));
traffic.frustumCulled=false;scene.add(traffic);
const trafficHeadGeo=new THREE.BufferGeometry();
trafficHeadGeo.setAttribute("position",new THREE.Float32BufferAttribute(trafficHeadPos,3));
trafficHeadGeo.setAttribute("color",new THREE.Float32BufferAttribute(trafficHeadCol,3));
const trafficHeads=new THREE.Points(trafficHeadGeo,
 new THREE.PointsMaterial({size:.36,vertexColors:true,transparent:true,opacity:.95,blending:2,depthWrite:false,sizeAttenuation:true}));
trafficHeads.frustumCulled=false;scene.add(trafficHeads);

// 비: 젖은 도시의 공기(카메라 주변 상자에서 순환)
const RAIN=isMobile?150:280;
const rainPos=new Float32Array(RAIN*6),rainSeed=[];
{
 const rng=mulberry32(9911);
 for(let i=0;i<RAIN;i++)rainSeed.push({x:(rng()-.5)*30,y:rng()*15,z:-rng()*48,sp:11+rng()*7});
}
const rainGeo=new THREE.BufferGeometry();
rainGeo.setAttribute("position",new THREE.Float32BufferAttribute(rainPos,3));
const rain=new THREE.LineSegments(rainGeo,
 new THREE.LineBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.14,blending:2,depthWrite:false}));
rain.frustumCulled=false;scene.add(rain);

function updateCity(t,camZ){
 cityUniforms.uTime.value=t;
 sky.position.set(camera.position.x*.3,25,camZ-97);
 skyline.position.set(camera.position.x*.16,0,camZ);
 searchPivots.forEach((p,i)=>{p.rotation.z=Math.sin(t*.24+i*2.4)*.52;p.rotation.x=.16+Math.sin(t*.17+i)*.1;});
 for(let i=0;i<TRAFFIC;i++){
  const s=trafficSeed[i];
  let rel=((s.z+s.dir*s.sp*t)%88+88)%88-74; // 카메라 기준 -74..14 순환
  const z=camZ+rel;
  trafficPos.set([s.x,s.y,z,s.x,s.y,z-s.dir*s.len],i*6);
  trafficCol.set([s.col[0],s.col[1],s.col[2],s.col[0]*.05,s.col[1]*.05,s.col[2]*.05],i*6);
  trafficHeadPos.set([s.x,s.y,z],i*3);
  trafficHeadCol.set(s.col,i*3);
 }
 trafficGeo.attributes.position.needsUpdate=true;
 trafficGeo.attributes.color.needsUpdate=true;
 trafficHeadGeo.attributes.position.needsUpdate=true;
 trafficHeadGeo.attributes.color.needsUpdate=true;
 for(let i=0;i<RAIN;i++){
  const s=rainSeed[i];
  const y=((s.y-t*s.sp)%15+15)%15-1.8;
  const x=camera.position.x+s.x;
  rainPos.set([x,y,camZ+s.z,x+.09,y+.55,camZ+s.z],i*6);
 }
 rainGeo.attributes.position.needsUpdate=true;
}
window.__cityStats={buildings:cityBuildingCount,signs:citySignCount,segments:citySegments.length,traffic:TRAFFIC,rain:RAIN};

// 상단 공간 파티클
const pGeo=new THREE.BufferGeometry();const pPos=[];
for(let i=0;i<420;i++){pPos.push((Math.sin(i*127.1)*.5)*36,Math.abs(Math.sin(i*311.7))*13-1,-(i%60)-2);}
pGeo.setAttribute("position",new THREE.Float32BufferAttribute(pPos,3));
const particles=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0x9fc2ff,size:.055,transparent:true,opacity:.55,sizeAttenuation:true}));
scene.add(particles);

// 공간 속에 있다는 느낌: 구간 색이 배경·안개·가장자리 빛까지 스며듦
const ZONE_TINT=[0x000a24,0x001a0e,0x1c0016,0x1f1200].map(c=>new THREE.Color(c));
const ZONE_EDGE=[0x2f7bff,0x2fe07a,0xff3fc4,0xffb61f].map(c=>new THREE.Color(c));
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
const ZONE_GLOW=[0x2f7bff,0x2fe07a,0xff3fc4,0xffb61f];
// 게임별 구간 색에 맞춘 화려한 태블릿 본체 컬러(형님 지시 2026-12-21)
// 01 한 판 더! 일렉트릭 블루 / 02 붐힐마을 비비드 그린 / 03 미니게임 핫 마젠타 / 04 바나나런 골드
const TABLET_COLORS=[
 {body:0x0057ff,back:0x2f7bff,btn:0x8fc0ff,ant:0xbcd7ff,glow:0x002fa3,dot:0xcfe4ff},
 {body:0x00b84a,back:0x2fe07a,btn:0x9df2b8,ant:0xc4ffd6,glow:0x00662a,dot:0xd8ffe2},
 {body:0xe600a8,back:0xff3fc4,btn:0xff9add,ant:0xffc7ee,glow:0x7a0058,dot:0xffd9f4},
 {body:0xf59a00,back:0xffb61f,btn:0xffe08a,ant:0xfff0c2,glow:0x7a4300,dot:0xfff3d6},
];
function panel(src,x,y,z,w,ar,tilt,href,label,ci=0){
 const C=TABLET_COLORS[ci];
 const g=new THREE.Group();
 const initGi=(location.hash.match(/^#game-([0-3])$/)||[])[1];
 const tex=panelTexture(src,g,ci===+(initGi||0)?0:ci===1?(LIGHT?2500:450):(LIGHT?4500:900));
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
   new THREE.MeshBasicMaterial({map:glowTex(),color:ZONE_GLOW[ci],transparent:true,opacity:0,depthWrite:false,blending:2}));
 backGlow.position.set(0,0,-.4);g.add(backGlow);
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(w*1.55,w*.62),
   new THREE.MeshBasicMaterial({map:glowTex(),color:ZONE_GLOW[ci],transparent:true,opacity:0,depthWrite:false,blending:2}));
 pool.rotation.x=-Math.PI/2;pool.position.set(0,-BH/2-.6,.7);g.add(pool);
 g.position.set(x,y,z);g.rotation.x=tilt;g.userData={baseX:x,baseY:y,tilt,href,label,gi:ci,hs:0,baseScale:1,mats,shadow:sh.material,tex:tex,texFade:0,texFailed:false,imgMat:img.material,detail,detailOn:true,glowMat:backGlow.material,poolMat:pool.material,bodyMat:body.material,arrival:0};
 [body,bezel,img,glass].forEach(m=>m.userData.panel=g);
 scene.add(g);panels.push(g);return g;
}
const W=8.6;const MOB=matchMedia("(max-width:760px)").matches;
/* Save-Data/2G 경량: 데스크톱에서도 축소 텍스처(-m)를 쓰고, 첫 패널 외
   텍스처는 더 늦게 받아 초기 전송량을 줄인다(연출·레이아웃은 그대로). */
const CONN=navigator.connection||{};const LIGHT=!!(CONN.saveData||/(^|-)2g$/.test(CONN.effectiveType||""));
const texSrc=u=>(MOB||LIGHT)?u.replace("-hq.webp","-m.webp"):u;
const GAMES=window.__GAMES;
for(let cyc=0;cyc<2;cyc++)for(let gi=0;gi<N;gi++){
 const g=GAMES[gi];
 panel(texSrc(g[0]),g[1],g[2],-3.6-(cyc*N+gi)*10.5,g[3],g[4],-.18,g[5],g[6],gi);
}

// 게임별 게이트: 패널 뒤 아치 프레임 + 상단 라벨(상단 빈 검정 공간 밀도·다음 게임 예고)
const gates=[];
const GATE_COLORS=ZONE_GLOW;
// 태블릿 위 게임 제목: 픽셀 타이포(형님 지시 2026-12-22, 시안 2번 네오둥근모)
// 한글/라틴/숫자 NeoDunggeunmo, 일본어 DotGothic16, 번체 Fusion Pixel 12px,
// 아랍어 Handjet. 전부 SIL OFL 1.1 서브셋 자체 호스팅
// (라이선스: /assets/runway/vendor/TITLE-FONT-LICENSE.txt).
// 기울임·가로 확장 없이 반듯하게, 밝은 페이스 + 얇은 짙은 아웃라인 + 구간 색 네온 글로우.
function gateTitleTex(gi,label){
 const W=2048,H=448;
 const arabic=/[\u0600-\u06FF]/.test(label);
 const lang=(document.documentElement.lang||"ko").toLowerCase();
 const zone=["#2F7BFF","#20E070","#FF3FC4","#FFB61F"][gi];
 const zoneSoft=["#8FC1FF","#8FFFC0","#FF9BDD","#FFE08A"][gi];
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
 const FAM={latin:'"NJ Title Neo"',kr:'"NJ Title Neo"',jp:'"NJ Title JP"',tc:'"NJ Title TC"',ar:'"NJ Title AR"'};
 const segs=[{t:"0"+(gi+1),kind:"latin",num:true,gap:.34}];
 runs.forEach(r=>segs.push({t:r.kind==="latin"?r.t.toUpperCase():r.t,kind:r.kind,
  gap:/^[!¡]+$/.test(r.t.trim())?.015:.12}));
 const fontOf=(seg,fs)=>fs+"px "+FAM[seg.kind]+","+stack;
 const tracking=(seg,fs)=>arabic?0:fs*.018;
 const stretch=seg=>1; // 픽셀 글자는 가로로 늘이지 않는다;
 const segWidth=(x,seg,fs)=>{x.font=fontOf(seg,fs);const tr=tracking(seg,fs);
  if(arabic&&seg.kind==="ar")return x.measureText(seg.t).width;
  let w=0;for(const ch of seg.t)w+=x.measureText(ch).width*stretch(seg)+tr;
  return Math.max(0,w-tr);};
 const layout=(x,fs)=>{const ws=segs.map(seg=>segWidth(x,seg,fs));
  const gaps=segs.slice(0,-1).reduce((a,seg)=>a+seg.gap,0);
  return{ws,total:ws.reduce((a,w)=>a+w,0)+fs*gaps};};
 const drawSeg=(x,seg,fs,left,cy,side)=>{
  x.font=fontOf(seg,fs);x.textAlign="left";x.textBaseline="middle";x.lineJoin="miter";x.miterLimit=2;
  const sideCol=["#0A2A66","#063D22","#5C0A44","#5C3A00"][gi];
  const paint=(ch,px,py)=>{
   if(side){x.fillStyle=sideCol;x.fillText(ch,px,py);return;}
   x.strokeStyle="#04101F";x.lineWidth=fs*.05;x.strokeText(ch,px,py);
   x.fillStyle=seg.num?zoneSoft:"#F4FFF9";x.fillText(ch,px,py);};
  if(arabic&&seg.kind==="ar"){paint(seg.t,left,cy);return;}
  const tr=tracking(seg,fs),st=stretch(seg);let cx=left;
  for(const ch of seg.t){x.save();x.translate(cx,cy);x.scale(st,1);
   paint(ch,0,0);x.restore();
   cx+=x.measureText(ch).width*st+tr;}};
 const mk=side=>{const c=document.createElement("canvas");c.width=W;c.height=H;
  const x=c.getContext("2d");const draw=()=>{x.clearRect(0,0,W,H);
  let fs=256;while(layout(x,fs).total>W-110&&fs>64)fs-=8;
  const{ws,total}=layout(x,fs);
  const order=arabic?[...segs.keys()].reverse():[...segs.keys()];
  let left=(W-total)/2;const cy=H/2+6;
  x.save();
  if(!side){x.shadowColor=zone;x.shadowBlur=fs*.15;x.shadowOffsetY=fs*.02;}
  order.forEach((i,k)=>{drawSeg(x,segs[i],fs,left,cy,side);
   if(k<order.length-1)left+=ws[i]+fs*(arabic?(order[k+1]===0?.34:segs[order[k+1]].gap):segs[i].gap);});
  x.restore();};
  draw();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=maxAniso;t.magFilter=1003; // NearestFilter: 픽셀 모서리 유지
  t.userData.redraw=()=>{draw();t.needsUpdate=true;};return t;};
 return{face:mk(false),side:mk(true)};
}
const gateTitleTexes=GAMES.map((g,gi)=>gateTitleTex(gi,g[6])); // 사이클 2벌이 같은 텍스처 공유
if(document.fonts){
 const lang=(document.documentElement.lang||"ko").toLowerCase();
 const wanted=[["NJ Title Neo","01한판더ONE"]];
 if(lang.startsWith("ja"))wanted.push(["NJ Title JP","もう一回"]);
 else if(lang.startsWith("zh"))wanted.push(["NJ Title TC","再來一次"]);
 else if(lang.startsWith("ar"))wanted.push(["NJ Title AR","مرة"]);
 const loads=wanted.map(([f,t])=>document.fonts.load('100px "'+f+'"',t).catch(()=>{}));
 Promise.all(loads).then(()=>gateTitleTexes.forEach(t=>{t.face.userData.redraw();t.side.userData.redraw();}));
}
for(let cyc=0;cyc<2;cyc++)for(let gi=0;gi<N;gi++){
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
 g.position.set(0,0,-5.4-(cyc*N+gi)*10.5);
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
    parseInt(p.userData.href.slice(7),10)===((Math.round(window.__loop.phase())%N)+N)%N)return;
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
 while(obj.position.z>camZ+2.5)obj.position.z-=SPAN;
 while(obj.position.z<camZ+2.5-SPAN)obj.position.z+=SPAN;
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
 if(glLost||document.documentElement.classList.contains("gl-failed"))return;
 requestAnimationFrame(frame);
 try{frameBody();}catch(e){glLost=true;window.__glError=String(e&&e.stack||e);trans=null;clearTimeout(transTimer);window.__transitioning=false;
  if(window.__activateGlFailed)window.__activateGlFailed();
  else{document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});}}
}
function frameBody(){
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
 // 사이클 경계: 카메라를 한 사이클만큼 옮겨도 공간이 같은 모양이라 화면·속도가 이어진다. 그 밖의 큰 차이(해시 진입 등)는 즉시 배치
 const dz=targetZ-curZ;
 if(Math.abs(dz)>CYC*.75){const sh=Math.sign(dz)*CYC;curZ+=sh;if(prevCamZ!==null)prevCamZ+=sh;}
 else if(Math.abs(dz)>15.75)curZ=targetZ;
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
  updateCity(t,curZ);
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
 const zf=((phase%N)+N)%N,zi=Math.floor(zf),zk=zf-zi;
 const tint=ZONE_TINT[zi].clone().lerp(ZONE_TINT[(zi+1)%N],zk);
 scene.background.copy(tint);scene.fog.color.copy(tint);
 edgeMat.color.copy(ZONE_EDGE[zi]).lerp(ZONE_EDGE[(zi+1)%N],zk);
 cityUniforms.uZone.value.copy(edgeMat.color);cityUniforms.uFog.value.copy(tint);
 updateCity(t,camZ);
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
 citySegments.forEach(tw=>{wrapZ(tw,camZ);tw.visible=tw.position.z>camZ-66;}); // 안개 너머 구간은 그리지 않음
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
 const nearest=((Math.round(phase)%N)+N)%N;
 const dist=Math.abs(phase-Math.round(phase));
 if(prevPhaseForClaw!==null&&dt>0){let dp=phase-prevPhaseForClaw;if(dp>N/2)dp-=N;else if(dp<-N/2)dp+=N;phaseVel+=(dp/dt-phaseVel)*Math.min(1,dt*7);}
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
frame();if(!glLost){window.__glReady=true;window.__sceneReady=true;dispatchEvent(new CustomEvent("nj:scene-ready"));}
}catch(e){window.__glError=String(e&&e.stack||e);// three 로드/WebGL 초기화 실패 시 3.5초 기다리지 않고 즉시 정적 폴백
 if(window.__activateGlFailed)window.__activateGlFailed();
 else{document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});}
}}
