const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!reduced){const THREE=await import("three");
const canvas=document.getElementById("gl");
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();document.documentElement.classList.add("gl-failed");document.querySelectorAll(".fallback").forEach(el=>{el.style.display="block";el.hidden=false;});canvas.style.display="none";});
const renderer=new THREE.WebGLRenderer({canvas,antialias:!matchMedia("(max-width:760px)").matches,stencil:false,alpha:false,powerPreference:"low-power"});
const isMobile=matchMedia('(max-width:760px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.75:2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x000000);
scene.fog=new THREE.Fog(0x000000,34,88);
const camera=new THREE.PerspectiveCamera(58,1,.1,160);
camera.position.set(0,1.75,6);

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
for(let i=0;i<14;i++){
 const h=10+((i*37)%11),w=2.6+((i*13)%3);
 const geo=new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,w,1,Math.round(h/1.6),1));
 const t=new THREE.LineSegments(geo,towerMat);
 t.position.set((i%2?1:-1)*(8.2+(i%3)*1.6),h/2-1.85,-3-i*4.5);
 scene.add(t);towers.push(t);
}

// 상단 공간 파티클
const pGeo=new THREE.BufferGeometry();const pPos=[];
for(let i=0;i<420;i++){pPos.push((Math.sin(i*127.1)*.5)*36,Math.abs(Math.sin(i*311.7))*13-1,-(i%60)-2);}
pGeo.setAttribute("position",new THREE.Float32BufferAttribute(pPos,3));
const particles=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0x9fc2ff,size:.055,transparent:true,opacity:.55,sizeAttenuation:true}));
scene.add(particles);

// 썸네일 플레인
const loader=new THREE.TextureLoader();
const panels=[];
const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());const texCache={};
function panel(src,x,y,z,w,ar,tilt,href,label){
 const g=new THREE.Group();
 const tex=texCache[src]||(texCache[src]=loader.load(src));tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=maxAniso;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;
 const h=w/ar,bz=Math.max(.16,w*.035),depth=.17,mats=[];
 const mat=(opts,base=1)=>{const m=new THREE.MeshBasicMaterial({transparent:true,...opts});m.userData.base=base;mats.push(m);return m;};
 // 태블릿 목업: 본체(두께 있는 박스) + 베젤 + 화면 + 카메라/버튼/홈바
 const body=new THREE.Mesh(new THREE.BoxGeometry(w+bz*2,h+bz*2,depth),
   mat({color:0x14161d}));
 g.add(body);
 const rim=new THREE.LineSegments(
   new THREE.EdgesGeometry(body.geometry),
   mat({color:0x9db4d8},.75));
 rim.position.z=.002;g.add(rim);
 const bezel=new THREE.Mesh(new THREE.PlaneGeometry(w+bz*.9,h+bz*.9),
   mat({color:0x05060a}));
 bezel.position.z=depth/2+.004;g.add(bezel);
 const img=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
   mat({map:tex}));
 img.position.z=depth/2+.01;g.add(img);
 // 화면 유리 반사(대각선 광택 띠, 화면 안에만)
 const gloss=new THREE.Mesh(new THREE.PlaneGeometry(w*.26,h*.94),
   mat({color:0xffffff,depthWrite:false},.055));
 gloss.position.set(-w*.3,0,depth/2+.016);gloss.rotation.z=.5;g.add(gloss);
 const cam=new THREE.Mesh(new THREE.PlaneGeometry(.075,.075),
   mat({color:0x2c3e5e}));
 cam.position.set(0,h/2+bz*.52,depth/2+.01);cam.rotation.z=Math.PI/4;g.add(cam);
 const home=new THREE.Mesh(new THREE.PlaneGeometry(w*.16,.045),
   mat({color:0x8fa3c7},.85));
 home.position.set(0,-h/2-bz*.52,depth/2+.01);g.add(home);
 // 측면 버튼(전원/볼륨)
 const btnMat=mat({color:0x2a2e3a});
 [[w/2+bz+.02,h*.28,.5],[w/2+bz+.02,h*.05,.34]].forEach(([bx,by,bh])=>{
   const b=new THREE.Mesh(new THREE.BoxGeometry(.045,bh,depth*.55),btnMat);
   b.position.set(bx,by,0);g.add(b);});
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*1.05,w*.24),
   new THREE.MeshBasicMaterial({color:0x000008,transparent:true,opacity:.5,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.set(0,-h/2-bz-.55,.4);g.add(sh);
 g.position.set(x,y,z);g.rotation.x=tilt;g.userData={baseX:x,baseY:y,tilt,href,label,hs:0,baseScale:1,mats,shadow:sh.material,tex:tex,texFade:0};
 [body,bezel,img].forEach(m=>m.userData.panel=g);
 scene.add(g);panels.push(g);return g;
}
const W=8.6;const MOB=matchMedia("(max-width:760px)").matches;const texSrc=u=>MOB?u.replace("-hq.webp","-m.webp"):u;
const GAMES=window.__GAMES;
for(let cyc=0;cyc<2;cyc++)for(let gi=0;gi<3;gi++){
 const g=GAMES[gi];
 panel(texSrc(g[0]),g[1],g[2],-3.6-(cyc*3+gi)*10.5,g[3],g[4],-.18,g[5],g[6]);
}

let mx=0,my=0;
addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;},{passive:true});

// 패널 클릭: 레이캐스트, 드래그/스크롤과 구분
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
const hitMeshes=[];panels.forEach(p=>p.children.forEach(c=>{if(c.userData.panel)hitMeshes.push(c);}));
let hovered=null,downAt=null;
function pick(cx,cy){
 ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);
 ray.setFromCamera(ndc,camera);
 const hits=ray.intersectObjects(hitMeshes,false).filter(h=>{const d=camera.position.z-h.object.userData.panel.position.z;return d>2&&d<17&&h.object.userData.panel.visible;});
 return hits.length?hits[0].object.userData.panel:null;
}
let pickQueued=false,pickX=0,pickY=0;
canvas.addEventListener("pointermove",e=>{
 if(e.pointerType!=="mouse")return;
 pickX=e.clientX;pickY=e.clientY;
 if(pickQueued)return;pickQueued=true;
 requestAnimationFrame(()=>{pickQueued=false;
  hovered=pick(pickX,pickY);
  canvas.style.cursor=hovered?"pointer":"";
  canvas.title=hovered?hovered.userData.label:"";});
},{passive:true});
canvas.addEventListener("pointerdown",e=>{downAt={x:e.clientX,y:e.clientY,t:performance.now()};hovered=pick(e.clientX,e.clientY);},{passive:true});
let trans=null;
const fadeEl=document.getElementById("fade");
canvas.addEventListener("pointerup",e=>{
 if(!downAt||trans)return;
 const dx=e.clientX-downAt.x,dy=e.clientY-downAt.y,dt=performance.now()-downAt.t;
 downAt=null;
 if(dx*dx+dy*dy>100||dt>600)return; // 스크롤/드래그면 무시
 const p=pick(e.clientX,e.clientY);
 if(!p||!p.userData.href)return;
 // 이미 보고 있는 게임의 패널(scroll:N 자기 자신)은 돌진 후 제자리로 튀므로 무시
 if(p.userData.href.indexOf("scroll:")===0&&window.__loop&&
    parseInt(p.userData.href.slice(7),10)===((Math.round(window.__loop.phase())%3)+3)%3)return;
 // 썸네일 반응: 카메라 돌진 + 패널 확대 후 게임 페이지 접속
 trans={panel:p,t0:performance.now(),href:p.userData.href,
   fromPos:camera.position.clone(),fromFov:camera.fov};
 window.__transitioning=true;
 if(window.__lenis)window.__lenis.stop();
},{passive:true});

function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setSize(w,h);camera.aspect=w/h;
 camera.fov=w<h?62:52;camera.updateProjectionMatrix();
 const visW=2*Math.tan(camera.fov*Math.PI/360)*9.6*camera.aspect;
 const s=Math.min(1,visW/(10.1)); // R17: 세로 화면에서 패널 확대(빈 상하 공간 축소)
 const xs=Math.min(1.85,Math.max(.3,camera.aspect/1.25));
 panels.forEach(p=>{p.userData.baseScale=s;p.position.x=p.userData.baseX*xs;p.scale.setScalar(s*(1+p.userData.hs*.045));});
}
addEventListener("resize",resize);resize();

const btnGroups=[...document.querySelectorAll("[data-gamebtn]")];
const legalEl=document.getElementById("legal");
const hintEl=document.getElementById("hint");
const navGames=[...document.querySelectorAll(".panel-menu nav a[data-game]")];
let curZ=6;const clock=new THREE.Clock();const dotBtns=[...document.querySelectorAll("#dots button")];let lastNearest=-1;let slowFrames=0,dprLevel=Math.min(devicePixelRatio,isMobile?1.75:2);
const panelMenuEl=document.getElementById("panelMenu");
let lastBtnKey="",lastLegal=null,lastHintOff=null,lastHash="";
function wrapZ(obj,camZ){
 while(obj.position.z>camZ+2.5)obj.position.z-=63;
 while(obj.position.z<camZ-60.5)obj.position.z+=63;
}
function frame(){
 requestAnimationFrame(frame);
 if(panelMenuEl&&!panelMenuEl.hidden&&!trans){clock.getDelta();return;}
 const rawDt=clock.getDelta();const dt=Math.min(rawDt,.1),t=clock.elapsedTime;
 if(rawDt>.034&&dprLevel>1){if(++slowFrames>90){dprLevel=Math.max(1,dprLevel-.25);renderer.setPixelRatio(dprLevel);slowFrames=0;}}else if(slowFrames>0)slowFrames--;
 const loop=window.__loop;
 const phase=loop?loop.phase():0;
 const targetZ=6-phase*10.5;
 // 사이클 경계에서 카메라가 31.5 점프해도 패턴이 주기적이라 화면은 연속
 if(Math.abs(targetZ-curZ)>15.75)curZ=targetZ;
 curZ+=(targetZ-curZ)*(1-Math.exp(-dt*4.6));
 const camZ=curZ;
 if(trans){
  const k=Math.min(1,(performance.now()-trans.t0)/900);
  const e=k*k*k; // easeInCubic 돌진
  const p=trans.panel;
  const dest=new THREE.Vector3(p.position.x*.85,p.position.y+.1,p.position.z+3.1);
  camera.position.lerpVectors(trans.fromPos,dest,e);
  camera.lookAt(p.position.x,p.position.y,p.position.z);
  camera.fov=trans.fromFov+(46-trans.fromFov)*e;camera.updateProjectionMatrix();
  p.scale.setScalar(p.userData.baseScale*(1+e*.18));
  if(fadeEl)fadeEl.style.opacity=String(Math.max(0,(k-.55)/.45));
  if(k>=1){
   const href=trans.href;trans=null;window.__transitioning=false;
   if(href.indexOf("scroll:")===0){
    if(fadeEl)fadeEl.style.opacity="0";
    camera.fov=innerWidth<innerHeight?62:52;camera.updateProjectionMatrix();
    if(window.__lenis)window.__lenis.start();
    if(loop)loop.goGame(parseInt(href.slice(7),10));
   }else{
    location.href=href;
   }
  }
  renderer.render(scene,camera);
  return;
 }
 camera.position.z=camZ;
 camera.position.x+=((mx*1.5)-camera.position.x)*(1-Math.exp(-dt*3));
 camera.position.y+=((1.75-my*.7)-camera.position.y)*(1-Math.exp(-dt*3));
 camera.lookAt(mx*2,camera.aspect<0.8?1.88:1.2,camZ-14); // R17: 세로 화면에서 패널을 아래로 내려 빈 공간 축소
 floor.position.z=camZ-42;
 floorMat.uniforms.uCam.value=camZ;
 panels.forEach((p,i)=>{
   wrapZ(p,camZ);
   const d=camZ-p.position.z;
   p.position.y=p.userData.baseY+Math.sin(t*.8+i*1.7)*.035;
   p.rotation.x=p.userData.tilt+THREE.MathUtils.clamp((d-11)*.006,-.1,.14);
   p.rotation.y=(i%2?-1:1)*.07+mx*.08*(i%2?-1:1);
   p.userData.hs+=(((hovered===p)?1:0)-p.userData.hs)*(1-Math.exp(-dt*7.5));
   p.scale.setScalar(p.userData.baseScale*(1+p.userData.hs*.045));
   const fo=THREE.MathUtils.clamp((d-1.1)/2.4,0,1);
   p.userData.texFade+=(((p.userData.tex.image)?1:0)-p.userData.texFade)*Math.min(1,dt*5);
   p.userData.mats.forEach(m=>{m.opacity=fo*m.userData.base*(m.map?p.userData.texFade:1);});
   p.userData.shadow.opacity=.5*fo;
   p.visible=fo>0.01;
 });
 towers.forEach(tw=>wrapZ(tw,camZ));
 particles.position.z=camZ-6-((camZ%1)+1)%1;
 const nearest=((Math.round(phase)%3)+3)%3;
 const dist=Math.abs(phase-Math.round(phase));
 const btnKey=dist<.45?nearest:-1;
 if(btnKey!==lastBtnKey){lastBtnKey=btnKey;
  btnGroups.forEach((b,i)=>b.classList.toggle("on",i===btnKey));}
 if(nearest!==lastNearest){lastNearest=nearest;
  navGames.forEach((a,i)=>a.classList.toggle("active",i===nearest));
  dotBtns.forEach((b,i)=>{b.classList.toggle("on",i===nearest);if(i===nearest)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
 }
 // 해시는 패널에 안착했을 때 동기화(천천히 스크롤하면 nearest 전환 시점엔 dist가 커서 놓쳤음)
 if(dist<.2&&lastHash!=="#game-"+nearest){lastHash="#game-"+nearest;
  try{history.replaceState(null,"",lastHash);}catch(e){}}
 const legalOn=nearest===1&&dist<.38;
 if(legalEl&&legalOn!==lastLegal){lastLegal=legalOn;
  legalEl.style.opacity=legalOn?"1":"0";legalEl.setAttribute("aria-hidden",legalOn?"false":"true");}
 const hintOff=!!(loop&&loop.scrolled)||legalOn;
 if(hintEl&&hintOff!==lastHintOff){lastHintOff=hintOff;hintEl.classList.toggle("off",hintOff);}
 renderer.render(scene,camera);
}
frame();window.__glReady=true;
}
