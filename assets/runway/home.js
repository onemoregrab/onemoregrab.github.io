;(function(){"use strict";
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
// 언어 홈(/en/ 등)에 직접 들어오면 그 언어를 기억해 공지·고객센터로 이어지게 함
try{var ls=document.documentElement.getAttribute("data-lang-set");if(ls&&!document.prerendering)localStorage.setItem("omg-lang",ls);}catch(e){}
function searchOpen(){return !!window.__njSearchOpen;}
function glFailed(){return document.documentElement.classList.contains("gl-failed");}
function staticMode(){return reduced||glFailed();}
var GAME_HREFS=["/game/","/boomhill/","/minigames/","/bananarun/"];
var N=document.querySelectorAll("#dots button").length||GAME_HREFS.length; // 한 사이클의 게임 수
function mod(v){return ((v%N)+N)%N;}
// 인트로 정직화(7시간 개선 4턴): 고정 시간 재생이 아니라 실제 준비 상태 게이트.
// 최소 표시(로고 안착이 깜빡임으로 끝나지 않게) + 첫 프레임·첫 텍스처 준비를 모두満た하면 종료,
// 느린 네트워크에서는 상한까지만 기다리고 진행선은 실제 마일스톤만큼만 찬다(가짜 % 없음).
var intro=document.getElementById("intro"),done=false;
window.__introActive=false;window.__skipGuardUntil=0;
var sceneReady=!!window.__sceneReady,texReady=!!window.__firstTexReady,progBar=null,introPoll=null;
function setProg(){if(progBar)progBar.style.transform="scaleX("+(texReady?1:sceneReady?.67:.34)+")";}
function endIntro(instant){
 if(done)return;done=true;window.__introActive=false;clearInterval(introPoll);
 try{sessionStorage.setItem("nj-intro","1");}catch(e){} // 실제로 끝나거나 건너뛴 뒤에만 본 것으로 표시
 if(!intro)return;
 if(instant){window.__enterPending=false;intro.remove();return;}
 window.__enterStart=performance.now();document.documentElement.classList.add("entering");
 setTimeout(function(){document.documentElement.classList.remove("entering");},2400);
 intro.classList.add("done");setTimeout(function(){intro.remove();},1050);
}
window.__endIntro=endIntro;
function maybeEndIntro(){
 if(done||!intro)return;
 var el=performance.now(); // 내비게이션 시작부터의 총 시간(home.js 자체가 늦게 와도 상한은 총량 기준)
 if((sceneReady&&texReady&&el>=1400)||el>=3400)endIntro(); // 상한: 준비가 늦어도 인트로에 가두지 않음
}
function skipIntro(){window.__skipGuardUntil=performance.now()+450;endIntro();} // 스킵 제스처가 페이징까지 하지 않게
var seen=false;try{seen=sessionStorage.getItem("nj-intro")==="1";}catch(e){}
var conn=navigator.connection||{};
if(reduced||location.hash||seen||conn.saveData||/2g/.test(conn.effectiveType||"")||document.hidden){done=true;if(intro)intro.remove();}
else if(intro){
 window.__introHandled=true;window.__introActive=true;window.__enterPending=true;
 progBar=intro.querySelector(".intro-prog i");setProg(); // 진행선은 HTML에 있어 첫 페인트부터 보임
 addEventListener("nj:scene-ready",function(){sceneReady=true;setProg();maybeEndIntro();});
 addEventListener("nj:tex-ready",function(){texReady=true;setProg();maybeEndIntro();});
 introPoll=setInterval(maybeEndIntro,90);setTimeout(maybeEndIntro,1410);setTimeout(maybeEndIntro,3410);maybeEndIntro();
 intro.addEventListener("click",skipIntro);
 addEventListener("wheel",function(){if(window.__introActive)skipIntro();},{passive:true});
 addEventListener("touchmove",function(){if(window.__introActive)skipIntro();},{passive:true});
 addEventListener("keydown",function(e){
  if(!window.__introActive)return;
  if(["Escape","Enter"," ","ArrowDown","ArrowUp","ArrowLeft","ArrowRight","PageDown","PageUp","Home","End"].indexOf(e.key)===-1)return; // Tab·수식키는 스킵 아님
  e.preventDefault();skipIntro();
 });
 document.addEventListener("visibilitychange",function(){if(document.hidden&&window.__introActive)endIntro(true);}); // 안 본 인트로는 재생하지 않음
}
// 무한 루프: 게임 N종이 한 사이클, 스크롤 위치를 사이클 단위로 감아 끝없이 순환
var SPACING_WORLD=10.5;
var loop={spacingPx:innerHeight*1.05,cyclePx:0,scrolled:false};
loop.cyclePx=loop.spacingPx*N;
loop.count=N;loop.mod=mod;window.__loop=loop;window.__progress={value:0};
var spacer=document.getElementById("spacer");
function layout(){
 loop.spacingPx=innerHeight*1.05;loop.cyclePx=loop.spacingPx*N;
 if(spacer)spacer.style.height=(innerHeight+loop.cyclePx*3)+"px";
}
layout();
var lenis=null;
if(!reduced&&window.Lenis){
 lenis=new Lenis({lerp:.09,smoothWheel:false});window.__lenis=lenis; // 휠은 한 칸 페이징이 직접 처리
 function raf(t){if(glFailed())return;lenis.raf(t);requestAnimationFrame(raf);}
 requestAnimationFrame(raf);
}
function jumpTo(y){
 if(lenis)lenis.scrollTo(y,{immediate:true,force:true});
 else scrollTo(0,y);
}
if(!reduced){
 jumpTo(loop.cyclePx); // 중간 사이클에서 시작해 위로도 무한 스크롤
 var lastW=innerWidth,lastH=innerHeight;
 addEventListener("resize",function(){
  if(glFailed())return;
  // 모바일 주소창 접힘/펼침(폭 동일·높이만 소폭)은 간격을 다시 잡지 않음(스크롤 중 점프 방지)
  if(innerWidth===lastW&&Math.abs(innerHeight-lastH)<140&&matchMedia("(pointer:coarse)").matches)return;
  lastW=innerWidth;lastH=innerHeight;cancelPaging();pendingDir=0;
  var phase=(scrollY%loop.cyclePx)/loop.cyclePx;
  layout();jumpTo(loop.cyclePx+phase*loop.cyclePx);
 });
 addEventListener("wheel",function(){loop.scrolled=true;},{passive:true});
 addEventListener("touchmove",function(){loop.scrolled=true;},{passive:true});
 (function wrap(){
  if(glFailed())return;
  requestAnimationFrame(wrap);
  if(staticMode()||window.__transitioning||paging)return;
  var y=scrollY,c=loop.cyclePx;
  if(y>=c*2)jumpTo(y-c);
  else if(y<c)jumpTo(y+c);
  window.__progress.value=((y/c)%1+1)%1;
 })();
}
loop.phase=function(){ // 0~N, 정수 지점이 각 게임 정중앙
 return mod(scrollY/loop.spacingPx);
};
function rebase(target){return target;}
function normalizeY(){var c=loop.cyclePx,y=scrollY;if(y>=c*2-2||y<c){var idx=Math.round(y/loop.spacingPx);jumpTo(c+mod(idx)*loop.spacingPx);}}
loop.rebase=rebase;
loop.goGame=function(i,instant){
 if(window.__transitioning||searchOpen())return;
 if(staticMode()){if(!instant&&GAME_HREFS[i])location.href=GAME_HREFS[i];return;}
 var ph=loop.phase();
 var d=mod(i-ph); if(d>N/2)d-=N;
 if(instant){cancelPaging();pendingDir=0;jumpTo(loop.cyclePx+i*loop.spacingPx);return;} // 해시 진입 등 즉시 배치는 스크롤 힌트를 숨기지 않음
 if(Math.abs(d)<0.04&&!paging)return;
 if(paging&&pageTargetIdx!==null&&mod(pageTargetIdx)===i)return; // 이미 그 게임으로 가는 중
 loop.scrolled=true;
 var targetIdx=Math.round((scrollY+d*loop.spacingPx)/loop.spacingPx);
 var dist=Math.abs(targetIdx*loop.spacingPx-scrollY)/loop.spacingPx;
 pageTo(targetIdx*loop.spacingPx,Math.max(.5,Math.min(1.05,dist*.78)));
};
// 스크롤 물리(7시간 개선 2턴): 모든 페이징/스냅은 세대 토큰으로 취소·재목표 가능.
// 레퍼런스: GSAP ScrollTo autoKill(사용자 입력이 애니메이션을 이김), fullPage.js easeInOutCubic·700ms,
// Lenis lock은 제스처만 막으므로 반대 방향 의도는 여기서 명시적으로 재목표한다.
var paging=false,pageGen=0,pageTimer=null,pageTargetIdx=null,pageDir=0;
var pageEase=function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}; // easeInOutCubic: 출발·안착 모두 부드럽게
var pageDoneAt=0,pageStartAt=0,pendingDir=0;
function cancelPaging(){
 pageGen++;clearTimeout(pageTimer);clearTimeout(snapT);paging=false;pageTargetIdx=null;pageDir=0;pendingDir=0;
 if(lenis&&lenis.reset)lenis.reset(); // Lenis 애니메이션 자체를 현재 위치에서 정지
}
loop.cancelPaging=cancelPaging;
function pageTo(target,duration){
 var gen=++pageGen;clearTimeout(pageTimer);clearTimeout(snapT);
 if(paging&&lenis&&lenis.reset)lenis.reset(); // lock 중 재목표: 기존 Lenis 애니메이션을 끊어야 새 목표가 먹음
 paging=true;loop.scrolled=true;pageStartAt=performance.now();
 pageTargetIdx=Math.round(target/loop.spacingPx);
 pageDir=target>scrollY?1:target<scrollY?-1:0;
 var dur=duration||.78,finished=false;
 function finish(){
  if(finished||gen!==pageGen)return; // 취소·재목표된 이전 애니메이션의 완료 콜백은 무시
  finished=true;paging=false;pageTargetIdx=null;pageDir=0;pageDoneAt=performance.now();normalizeY();
  if(pendingDir){var pd=pendingDir;pendingDir=0;setTimeout(function(){if(gen===pageGen)loop.step(pd);},30);}
  else armSnap();
 }
 if(lenis)lenis.scrollTo(target,{duration:dur,easing:pageEase,lock:true,onComplete:finish});
 else scrollTo({top:target,behavior:"smooth"});
 // 안전 타임아웃은 목표에 실제로 닿았을 때만 완료 처리(프레임 드롭 시 애니메이션 도중 잠금이 풀리는 것 방지)
 pageTimer=setTimeout(function guard(){
  if(gen!==pageGen||finished)return;
  if(Math.abs(scrollY-target)>2&&performance.now()-pageStartAt<dur*1000+2500){pageTimer=setTimeout(guard,180);return;}
  finish();
 },dur*1000+450);
}
// 한 번 스크롤 = 다음/이전 태블릿 하나에 딱 멈춤(형님 지시 2026-12-21)
loop.isPaging=function(){return paging;};
loop.pageState=function(){return{paging:paging,target:pageTargetIdx,dir:pageDir,pending:pendingDir,y:scrollY};};
loop.step=function(dir){
 if(staticMode()||window.__transitioning||searchOpen())return false;
 if(paging){
  if(dir===pageDir){pendingDir=dir;return true;} // 같은 방향 강한 입력은 한 칸 큐잉
  // 반대 방향 의도는 현재 애니메이션을 이기고 즉시 되돌아감(autoKill 원칙)
  pendingDir=0;
  var backIdx=(pageTargetIdx===null?Math.round(scrollY/loop.spacingPx):pageTargetIdx)+dir;
  var dist=Math.abs(backIdx*loop.spacingPx-scrollY)/loop.spacingPx;
  pageTo(backIdx*loop.spacingPx,Math.max(.42,Math.min(.78,dist*.78)));
  return true;
 }
 var idx=Math.round(scrollY/loop.spacingPx);
 pageTo((idx+dir)*loop.spacingPx,.78);
 return true;
};
loop.next=function(){return loop.step(1);};
var snapT=null,snapY=null;
function armSnap(){
 if(staticMode()||paging)return;
 clearTimeout(snapT);snapY=null;
 snapT=setTimeout(function check(){
  if(window.__transitioning||paging)return;
  if(searchOpen()||window.__introActive){snapT=setTimeout(check,400);return;}
  var ls2=document.getElementById("langSwitch");if(ls2&&ls2.classList.contains("is-open")){snapT=setTimeout(check,400);return;}
  var pm=document.getElementById("panelMenu");if(pm&&pm.classList.contains("open"))return;
  if(snapY===null||Math.abs(scrollY-snapY)>2){snapY=scrollY;snapT=setTimeout(check,180);return;}
  var ph=loop.phase(),nearest=Math.round(ph),dist=Math.abs(ph-nearest);
  if(dist<0.06)return;
  var targetIdx=Math.round((scrollY+(nearest-ph)*loop.spacingPx)/loop.spacingPx);
  pageTo(targetIdx*loop.spacingPx,.5); // 스냅도 같은 취소 가능 경로 사용
 },160);
}
loop.armSnap=armSnap;
// 휠 한 번(트랙패드 관성 포함) = 태블릿 한 칸. 이동 중·관성이 끝나기 전 추가 휠은 무시
var wheelAcc=0,wheelQuietT=null,needWheelQuiet=false,lastWheelAt=0;
function menuOpen(){var pm=document.getElementById("panelMenu");return pm&&pm.classList.contains("open");}
addEventListener("wheel",function(e){
 if(e.ctrlKey||searchOpen())return; // Ctrl+휠/핀치는 줌, 검색 모달 스크롤은 모달 몫
 if(performance.now()<window.__skipGuardUntil){e.preventDefault();return;} // 인트로 스킵 휠·관성 꼬리는 페이징하지 않음
 if(staticMode()||menuOpen()||window.__transitioning)return;
 if(e.target&&e.target.closest&&e.target.closest("#langSwitch"))return;
 e.preventDefault();loop.scrolled=true;
 var now=performance.now();
 clearTimeout(wheelQuietT);
 wheelQuietT=setTimeout(function(){wheelAcc=0;needWheelQuiet=false;},220);
 // 관성 꼬리가 길어도 페이징 완료 450ms 뒤의 휠은 새 스크롤로 인정(잠금 영구화 방지)
 if(needWheelQuiet&&!paging&&now-pageDoneAt>450)needWheelQuiet=false;
 var unit=e.deltaMode===1?33:e.deltaMode===2?innerHeight:1;
 var d=(Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX)*unit;
 if(paging){if(Math.abs(d)>=50&&now-pageStartAt>180)loop.step(d>0?1:-1);lastWheelAt=now;return;}
 if(needWheelQuiet){lastWheelAt=now;return;}
 if(now-lastWheelAt>300)wheelAcc=0;
 lastWheelAt=now;
 wheelAcc+=d;
 if(Math.abs(wheelAcc)>=32){
  var dir=wheelAcc>0?1:-1;wheelAcc=0;
  if(loop.step(dir))needWheelQuiet=true;
 }
},{passive:false});
// 터치 스와이프 한 번 = 태블릿 한 칸
var touchY=null,touchX=null,touchSwiped=false,touchLastY=null,touchLastX=null,suppressClickUntil=0;
var rtlDir=document.documentElement.dir==="rtl"?-1:1; // 가로 제스처 방향은 읽기 방향 기준(RTL 반전)
// 스와이프로 페이징한 뒤 따라오는 click(배지·버튼 위에서 시작한 스와이프)이 스토어/버튼을 실행하지 않게 차단
document.addEventListener("click",function(e){
 if(performance.now()<suppressClickUntil){e.preventDefault();e.stopPropagation();}
},true);
addEventListener("touchstart",function(e){
 if(e.touches.length>1){touchY=null;touchX=null;touchLastY=null;touchLastX=null;return;} // 두 손가락 핀치: 스와이프 취소
 if(performance.now()<window.__skipGuardUntil||staticMode()||menuOpen()||searchOpen()||(e.target&&e.target.closest&&e.target.closest("#langSwitch"))){touchY=null;touchX=null;return;} // 배지·버튼 위에서 시작한 스와이프도 페이징(클릭은 suppressClickUntil로 차단)
 touchY=touchLastY=e.touches[0].clientY;touchX=touchLastX=e.touches[0].clientX;touchSwiped=false;
},{passive:true});
addEventListener("touchmove",function(e){
 if(e.touches.length>1){touchY=null;touchX=null;touchLastY=null;touchLastX=null;return;} // 핀치 시작 시 진행 중 스와이프 취소
 if(performance.now()<window.__skipGuardUntil){e.preventDefault();return;}
 if(staticMode()||touchY===null||menuOpen()||searchOpen()||window.__transitioning)return;
 e.preventDefault();loop.scrolled=true;
 touchLastY=e.touches[0].clientY;touchLastX=e.touches[0].clientX;
 if(touchSwiped)return;
 var dy=touchY-touchLastY,dx=touchLastX-touchX;
 // 우세 축만 인정: 세로 스와이프와 가로 스와이프(왼쪽으로 밀면 다음, RTL 반전) 모두 한 칸
 if(Math.abs(dy)>=42&&Math.abs(dy)>=Math.abs(dx)){touchSwiped=true;suppressClickUntil=performance.now()+600;loop.step(dy>0?1:-1);} // 이동 중 두 번째 스와이프는 한 칸 큐잉
 else if(Math.abs(dx)>=42&&Math.abs(dx)>Math.abs(dy)){touchSwiped=true;suppressClickUntil=performance.now()+600;loop.step((dx<0?1:-1)*rtlDir);}
},{passive:false});
function touchDone(){
 if(touchSwiped)suppressClickUntil=performance.now()+600; // 손가락을 오래 붙이고 있어도 뗄 때 click 차단
 if(touchY!==null&&!touchSwiped&&touchLastY!==null&&!staticMode()){
  var dy=touchY-touchLastY,dx=touchLastX-touchX;
  if(Math.abs(dy)>=26&&Math.abs(dy)>=Math.abs(dx)){suppressClickUntil=performance.now()+600;loop.step(dy>0?1:-1);} // 짧은 플릭도 한 칸, 이동 중이면 큐잉
  else if(Math.abs(dx)>=26&&Math.abs(dx)>Math.abs(dy)){suppressClickUntil=performance.now()+600;loop.step((dx<0?1:-1)*rtlDir);}
 }
 touchY=null;touchX=null;touchLastY=null;touchLastX=null;armSnap();
}
addEventListener("touchend",touchDone,{passive:true});
addEventListener("touchcancel",function(){touchY=null;touchX=null;touchLastY=null;touchLastX=null;},{passive:true});
// 마우스/펜 드래그도 한 칸 페이징: 3D 공간은 끌어보고 싶은 화면이라 휠만으로는 부족함.
// 데드존(42px 확정, 26px 플릭) 전에는 클릭 그대로 두고, 확정되면 뒤따르는 click을 억제해
// 패널 돌진·배지 실행과 겹치지 않게 함(터치 스와이프와 동일 규칙).
var dragPt=null,dragMoved=false;
function dragEnd(){dragPt=null;dragMoved=false;document.documentElement.classList.remove("dragging");}
addEventListener("pointerdown",function(e){
 if(e.pointerType==="touch"||e.button!==0||!e.isPrimary)return;
 if(performance.now()<window.__skipGuardUntil||staticMode()||menuOpen()||searchOpen()||window.__transitioning)return;
 if(e.target&&e.target.closest&&e.target.closest("#langSwitch,#panelMenu,.topbar,#dots,#hint"))return; // 조작 요소 위 드래그는 그 요소 몫
 dragPt={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()};dragMoved=false;
},{passive:true});
addEventListener("pointermove",function(e){
 if(!dragPt||e.pointerId!==dragPt.id)return;
 if(e.buttons===0){dragEnd();return;} // 창 밖에서 놓친 pointerup 정리
 if(dragMoved)return;
 var dx=e.clientX-dragPt.x,dy=dragPt.y-e.clientY;
 if(Math.abs(dy)>=42&&Math.abs(dy)>=Math.abs(dx)){dragMoved=true;suppressClickUntil=performance.now()+600;document.documentElement.classList.add("dragging");loop.step(dy>0?1:-1);}
 else if(Math.abs(dx)>=42&&Math.abs(dx)>Math.abs(dy)){dragMoved=true;suppressClickUntil=performance.now()+600;document.documentElement.classList.add("dragging");loop.step((dx<0?1:-1)*rtlDir);}
},{passive:true});
function dragUp(e){
 if(!dragPt||e.pointerId!==dragPt.id)return;
 if(!dragMoved&&!staticMode()&&performance.now()-dragPt.t<350){
  var dx=e.clientX-dragPt.x,dy=dragPt.y-e.clientY;
  if(Math.abs(dy)>=26&&Math.abs(dy)>=Math.abs(dx)){suppressClickUntil=performance.now()+600;loop.step(dy>0?1:-1);} // 짧은 플릭
  else if(Math.abs(dx)>=26&&Math.abs(dx)>Math.abs(dy)){suppressClickUntil=performance.now()+600;loop.step((dx<0?1:-1)*rtlDir);}
 }
 if(dragMoved)suppressClickUntil=performance.now()+600;
 dragEnd();armSnap();
}
addEventListener("pointerup",dragUp,{passive:true});
addEventListener("pointercancel",dragEnd,{passive:true});
addEventListener("blur",dragEnd);
document.addEventListener("dragstart",function(e){if(dragPt)e.preventDefault();}); // 배지 이미지 고스트 드래그 방지
// 스크롤바 드래그·PageDown·Space 등 휠/터치 아닌 스크롤도 멈추면 스냅
// (이동 중에는 check가 scrollY 변화를 보고 재검사하므로 goGame/스냅 애니메이션과 충돌 없음)
addEventListener("scroll",armSnap,{passive:true});
document.addEventListener("click",function(e){
 if(window.__transitioning&&e.target.closest&&e.target.closest(".topbar,#dots,#hint")){e.preventDefault();e.stopPropagation();return;}
 var a=e.target.closest?e.target.closest("a[data-game]"):null;if(!a)return;
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return; // 수정키 클릭은 새 탭 등 기본 동작 허용
 e.preventDefault();loop.goGame(parseInt(a.getAttribute("data-game"),10));
});
var hint=document.getElementById("hint");
if(hint)hint.addEventListener("click",function(){loop.next();});
document.querySelectorAll("#dots button").forEach(function(b){b.addEventListener("click",function(){loop.goGame(parseInt(b.getAttribute("data-dot"),10));});});
addEventListener("pageshow",function(e){if(!e.persisted)return;window.__transitioning=false;cancelPaging();pendingDir=0;endIntro();var fd=document.getElementById("fade");if(fd)fd.style.opacity="0";if(window.__resetTransition)window.__resetTransition();if(window.__lenis&&!glFailed()&&!menuOpen())window.__lenis.start();});
})();

;(function(){"use strict";
var btn=document.getElementById("menuBtn"),panel=document.getElementById("panelMenu"),close=document.getElementById("menuClose");
var menuGen=0,menuTimer=null;
function setMenu(open){
 if(!panel)return;
 var gen=++menuGen;clearTimeout(menuTimer);
 // 메뉴 뒤 배경은 inert로 포커스·클릭 차단(모달 다이얼로그)
 document.querySelectorAll(".topbar,main,#dots,#hint,.sr-links,.fallback").forEach(function(el){if("inert" in el)el.inert=open;});
 if(open){
  if(window.__loop&&window.__loop.cancelPaging)window.__loop.cancelPaging();
  panel.querySelectorAll(".leaving").forEach(function(el){el.classList.remove("leaving");});
  panel.hidden=false;panel.classList.remove("closing");
  void panel.offsetWidth; // 닫힘 도중 재열기에도 진입 전이 재시작
  panel.classList.add("open");document.documentElement.classList.add("menu-open");
  if(close)close.focus();
  // inert가 된 메뉴 버튼에서 브라우저가 포커스를 body로 되돌리는 정리가 늦게 오면
  // 닫기 버튼 포커스까지 떨어질 수 있음(하위 페이지에서 실측). 포커스가 실제로
  // body로 떨어졌을 때만 다시 옮겨, 이미 메뉴 안으로 이동한 포커스는 건드리지 않음
  setTimeout(function(){if(gen===menuGen&&panel.classList.contains("open")&&close&&document.activeElement===document.body)close.focus();},60);
 }else{
  // 닫힘도 공간 이동: 즉시 사라지지 않고 버튼 쪽으로 접히며 뒤 공간이 돌아옴(열림보다 짧게)
  // reduced-motion은 전이가 없어 패널이 그대로 보이는데 클릭만 통과하므로 즉시 숨김
  panel.classList.remove("open");panel.classList.add("closing");
  document.documentElement.classList.remove("menu-open");
  var reducedMenu=matchMedia("(prefers-reduced-motion: reduce)").matches;
  menuTimer=setTimeout(function(){if(gen===menuGen){panel.hidden=true;panel.classList.remove("closing");}},reducedMenu?0:300);
  if(btn)btn.focus();
  setTimeout(function(){if(gen===menuGen&&!panel.classList.contains("open")&&btn&&document.activeElement===document.body)btn.focus();},60);
  if(window.__loop&&window.__loop.armSnap)window.__loop.armSnap(); // 이동 중 메뉴를 열었다 닫으면 가까운 패널에 정착
 }
 if(btn)btn.setAttribute("aria-expanded",String(open));
 if(window.__lenis){if(open||document.documentElement.classList.contains("gl-failed"))window.__lenis.stop();else window.__lenis.start();}
}
if(btn)btn.addEventListener("click",function(){setMenu(!panel.classList.contains("open"));});
if(close)close.addEventListener("click",function(){setMenu(false);});
// bfcache 복귀: 닫힘 페이드 중 떠났으면 반투명 패널이 남지 않게 즉시 정리(하위 페이지와 동일)
addEventListener("pageshow",function(e){
 if(!e.persisted||!panel||!panel.classList.contains("closing"))return;
 menuGen++;clearTimeout(menuTimer);
 panel.hidden=true;panel.classList.remove("closing");
 if(btn)btn.setAttribute("aria-expanded","false");
});
document.addEventListener("keydown",function(e){
 if(e.key==="Tab"&&panel&&panel.classList.contains("open")){var els=panel.querySelectorAll("a[href],button:not([disabled]),summary,[tabindex]:not([tabindex='-1'])");var vis=[].filter.call(els,function(el){return el.getClientRects().length>0;});if(vis.length){var first=vis[0],last=vis[vis.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
 if(e.key==="Escape"&&panel&&panel.classList.contains("open"))setMenu(false);
 if(panel&&panel.classList.contains("open"))return;
 if(window.__njSearchOpen)return; // 검색 모달 키 입력은 모달 몫
 if(performance.now()<window.__skipGuardUntil)return; // 인트로 스킵 키가 페이징까지 하지 않게
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("gl-failed"))return;
 var ls=document.getElementById("langSwitch");if(ls&&ls.classList.contains("is-open"))return;
 var tg=e.target;if(tg&&(tg.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName||"")))return;
 var dotFocus=tg&&tg.closest&&tg.closest("#dots")?tg:null;
 function followDot(i){if(dotFocus){var b=document.querySelector('#dots button[data-dot="'+i+'"]');if(b)b.focus();}}
 if((e.key==="ArrowDown"||e.key==="PageDown"||(e.key===" "&&!e.shiftKey&&!/^(BUTTON|A)$/.test(tg.tagName||"")))&&window.__loop){e.preventDefault();followDot(window.__loop.mod(Math.round(window.__loop.phase())+1));window.__loop.next();}
 if((e.key==="ArrowUp"||e.key==="PageUp"||(e.key===" "&&e.shiftKey&&!/^(BUTTON|A)$/.test(tg.tagName||"")))&&window.__loop){e.preventDefault();followDot(window.__loop.mod(Math.round(window.__loop.phase())-1));window.__loop.step(-1);}
 // 좌우 화살표도 한 칸(APG 캐러셀 관례, RTL에서는 방향 반전)
 if((e.key==="ArrowRight"||e.key==="ArrowLeft")&&window.__loop){e.preventDefault();var dir=(e.key==="ArrowRight"?1:-1)*(document.documentElement.dir==="rtl"?-1:1);followDot(window.__loop.mod(Math.round(window.__loop.phase())+dir));window.__loop.step(dir);}
 if(e.key==="Home"&&window.__loop){e.preventDefault();followDot(0);window.__loop.goGame(0);}
 if(e.key==="End"&&window.__loop){e.preventDefault();followDot(window.__loop.count-1);window.__loop.goGame(window.__loop.count-1);}
});
if(panel)panel.addEventListener("click",function(e){
 var a=e.target.closest?e.target.closest("a"):null;if(!a)return;
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 if(a.hasAttribute("data-game")){a.classList.add("leaving");setMenu(false);}
});
// 언어 선택 저장: 메뉴 안 링크와 왼쪽 언어 레일 모두 (하위 페이지 i18n이 omg-lang을 읽음)
document.addEventListener("click",function(e){
 var a=e.target.closest?e.target.closest("a[data-lang]"):null;if(!a)return;
 try{localStorage.setItem("omg-lang",a.getAttribute("data-lang"));}catch(err){}
});
// 메뉴 1번 NJ Studio 펼침/접힘(사업자 정보는 펼침 영역 최하단)
;(function(){"use strict";
var t=document.getElementById("studioToggle"),sp=document.getElementById("studioPanel");
if(!t||!sp)return;
function setStudio(open){t.setAttribute("aria-expanded",String(open));sp.hidden=!open;}
t.addEventListener("click",function(){setStudio(sp.hidden);});
var btn=document.getElementById("menuBtn");
if(btn)btn.addEventListener("click",function(){setStudio(false);var p=document.getElementById("panelMenu");if(p)p.scrollTop=0;});
})();
// 옛 앵커 별칭: /#collection, /#news, /#start, /#game-N
var m=location.hash.match(/^#game-([0-3])$/);
var alias={"#collection":0,"#start":0,"#games":0,"#physics":0,"#products":0,"#trailer":0,"#boomhill":1,"#minigames":2,"#bananarun":3};
function goHash(){
 if(!window.__loop)return;
 if(m)window.__loop.goGame(parseInt(m[1],10),true);
 else if(location.hash in alias)window.__loop.goGame(alias[location.hash],true);
 else if(location.hash==="#news")location.href="/notice/";
}
if(location.hash)setTimeout(goHash,60);
// WebGL 실패 폴백: 정적 목록으로 통일 전환(lenis 정지, .btns 정적화는 CSS gl-failed 규칙)
window.__activateGlFailed=function(){
 if(document.documentElement.classList.contains("gl-failed"))return;
 document.documentElement.classList.add("gl-failed");
 window.__transitioning=false;
 if(window.__loop&&window.__loop.cancelPaging)window.__loop.cancelPaging();
 var fd=document.getElementById("fade");if(fd)fd.style.opacity="0";
 if(window.__endIntro)window.__endIntro(true);else{var introEl=document.getElementById("intro");if(introEl)introEl.remove();}
 document.querySelectorAll(".fallback").forEach(function(el){el.style.display="block";el.hidden=false;});
 var ae=document.activeElement;
 if(ae&&(ae.id==="hint"||(ae.closest&&ae.closest("#dots")))){var fl=document.querySelector(".fallback a");if(fl)fl.focus({preventScroll:true});}
 var sp=document.getElementById("spacer");if(sp)sp.style.display="none";
 document.querySelectorAll(".btns").forEach(function(el){el.classList.add("on");el.removeAttribute("style");});
 if(window.__lenis){window.__lenis.destroy();window.__lenis=null;} // stop은 휠을 계속 막으므로 폴백 스크롤을 위해 해제
 var pm=document.getElementById("panelMenu");
 if(!pm||!pm.classList.contains("open"))scrollTo(0,0);
};
try{matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",function(e){if(e.matches)window.__activateGlFailed();});}catch(e){}
// 3.5초 안에 캔버스가 그려지지 않으면 폴백
setTimeout(function(){
 var c=document.getElementById("gl");
 if(c&&!window.__glReady)window.__activateGlFailed();
},3500);
})();

// 언어 드롭다운(메뉴 버튼 왼쪽): 열기/닫기, 바깥 클릭·Esc·방향키
;(function(){"use strict";
var wrap=document.getElementById("langSwitch"),btn=document.getElementById("langBtn");
if(!wrap||!btn)return;
var items=[].slice.call(wrap.querySelectorAll(".lang-menu a"));
// 버튼 이름에 현재 언어 이름(기존 메뉴 링크 문구)을 함께 알린다
(function(){var cur=wrap.querySelector('[aria-current="page"] span');var base=btn.getAttribute("aria-label")||"";if(cur&&base&&base.indexOf(cur.textContent.trim())<0)btn.setAttribute("aria-label",base+": "+cur.textContent.trim());})();
function setOpen(open,focus,rescue){
 wrap.classList.toggle("is-open",open);
 btn.setAttribute("aria-expanded",String(open));
 if(!open&&rescue&&wrap.contains(document.activeElement)&&document.activeElement!==btn)btn.focus({preventScroll:true});
 if(open&&focus){var cur=wrap.querySelector('[aria-current="page"]')||items[0];if(cur)cur.focus();}
}
btn.addEventListener("click",function(e){e.stopPropagation();setOpen(!wrap.classList.contains("is-open"),false);});
document.addEventListener("click",function(e){if(!wrap.contains(e.target))setOpen(false);});
wrap.addEventListener("focusout",function(e){if(e.relatedTarget&&!wrap.contains(e.relatedTarget))setOpen(false);});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"&&wrap.classList.contains("is-open")){setOpen(false);btn.focus();}
});
wrap.addEventListener("keydown",function(e){
 var i=items.indexOf(document.activeElement);
 if(e.key==="ArrowDown"){e.preventDefault();if(!wrap.classList.contains("is-open"))setOpen(true,true);else if(items[i+1])items[i+1].focus();}
 else if(e.key==="ArrowUp"){e.preventDefault();if(i>0)items[i-1].focus();else btn.focus();}
 else if(e.key==="Home"&&i>=0){e.preventDefault();items[0].focus();}
 else if(e.key==="End"&&i>=0){e.preventDefault();items[items.length-1].focus();}
});
var menuBtn=document.getElementById("menuBtn");
if(menuBtn)menuBtn.addEventListener("click",function(){setOpen(false,false,true);});
wrap.addEventListener("click",function(e){if(e.target.closest&&e.target.closest(".lang-menu a"))setOpen(false,false,true);});
// 스크롤 페이징·스와이프가 시작되면 언어 메뉴는 닫음(열린 채 패널만 바뀌는 어색함 방지)
addEventListener("wheel",function(e){if(!e.ctrlKey&&wrap.classList.contains("is-open")&&!(e.target&&e.target.closest&&e.target.closest("#langSwitch")))setOpen(false,false,true);},{passive:true});
addEventListener("touchstart",function(e){if(wrap.classList.contains("is-open")&&!wrap.contains(e.target))setOpen(false,false,true);},{passive:true});
})();

// 방향감 HUD(7시간 개선 1턴): GAME_01/04 코너 라벨 + 구간 진행 틱 + 다음/이전 예고 + 딥링크 해시 동기화
// 게임 이름은 도트 aria-label에서 가져와 7개 언어가 자동으로 동기화됨(HTML 중복 없음). HUD 자체는 장식이라 aria-hidden.
;(function(){"use strict";
var dotBtns=[].slice.call(document.querySelectorAll("#dots button"));
if(dotBtns.length<2||!window.__loop)return;
var N=window.__loop.count,mod=window.__loop.mod;
var names=dotBtns.map(function(b){return (b.getAttribute("aria-label")||"").replace(/\s*\(\d+\/\d+\)\s*$/,"");});
// 언어 전환 시 현재 게임 딥링크(#game-N)를 유지
document.addEventListener("click",function(e){
 var a=e.target.closest?e.target.closest("a[data-lang]"):null;
 if(!a||!/^#game-[0-3]$/.test(location.hash))return;
 var href=a.getAttribute("href")||"";
 if(href&&href.indexOf("#")===-1)a.setAttribute("href",href+location.hash);
});
// 도착 알림(스크린리더): HUD는 aria-hidden 장식이라 게임이 바뀌어도 알림이 없었음.
// 도트 aria-label(언어별 게임 이름+순번/전체)을 그대로 읽어 7개 언어가 자동 동기화됨.
var live=document.createElement("div");
live.className="sr-only";live.setAttribute("aria-live","polite");live.setAttribute("aria-atomic","true");
document.body.appendChild(live);
var fullNames=dotBtns.map(function(b){return b.getAttribute("aria-label")||"";});
// 브라우저 크롬 색도 구간을 따라감(runway ZONE_TINT와 동일 계열의 어두운 틴트)
var themeMeta=document.querySelector('meta[name="theme-color"]');
var THEME=["#000A24","#001A0E","#1C0016","#1F1200"];
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return; // 정적 목록에선 HUD·프레임 루프 없음(위 등록은 유지)
var ZONE=["#2F7BFF","#2FE07A","#FF3FC4","#FFB61F"]; // runway 구간 색과 동일
var hud=document.createElement("div");
hud.className="hud";hud.setAttribute("aria-hidden","true");
hud.innerHTML='<div class="hud-label">GAME_<span class="hud-num">01</span><span class="hud-total"> /0'+N+'</span></div>'+
 '<div class="hud-name"></div>'+
 '<div class="hud-ticks">'+dotBtns.map(function(){return '<span class="hud-seg"><i></i></span>';}).join("")+'</div>'+
 '<div class="hud-next"><span class="hud-next-word">NEXT</span> <span class="hud-next-num">02</span> <span class="hud-next-name"></span> <span class="hud-arrow">↓</span></div>';
document.body.appendChild(hud);
var numEl=hud.querySelector(".hud-num"),nameEl=hud.querySelector(".hud-name"),
 nextWord=hud.querySelector(".hud-next-word"),nextNum=hud.querySelector(".hud-next-num"),
 nextName=hud.querySelector(".hud-next-name"),arrowEl=hud.querySelector(".hud-arrow"),
 fills=[].slice.call(hud.querySelectorAll(".hud-seg i"));
fills.forEach(function(f,i){f.style.background=ZONE[i];});
// 딥링크: 해시로 들어왔거나(별칭 포함) 사용자가 스크롤한 뒤에만 안착 시 해시를 동기화(첫 화면 URL은 깨끗하게 유지)
var ALIAS={"#collection":0,"#start":0,"#games":0,"#physics":0,"#products":0,"#trailer":0,"#boomhill":1,"#minigames":2,"#bananarun":3};
var hashArmed=/^#game-[0-3]$/.test(location.hash)||(location.hash in ALIAS);
// 해시를 직접 바꾸거나 뒤로/앞으로 오면 해당 게임으로 이동
addEventListener("hashchange",function(){
 // 정적 폴백(reduced-motion·GL 실패)에서는 해시를 바꿔도 게임 페이지로 끌려가지 않게 함
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("gl-failed"))return;
 var m=location.hash.match(/^#game-([0-3])$/);
 var target=m?parseInt(m[1],10):(location.hash in ALIAS?ALIAS[location.hash]:null);
 if(target===null)return;
 hashArmed=true;
 var nearest=mod(Math.round(window.__loop.phase()));
 // 브라우저 앵커 점프가 스크롤을 사이클 밖으로 빼냈을 수 있어 중간 사이클로 정규화한 뒤 이동
 window.__loop.goGame(nearest,true);
 if(target!==nearest)window.__loop.goGame(target);
});
var lastNearest=-1,lastNextKey="",prevPhase=null,dir=1,dirUntil=0,lastFill=dotBtns.map(function(){return -1;}),wasArrived=null,lastAnnounced=-1;
function pad(n){return "0"+(n+1);}
function frame(){
 if(document.documentElement.classList.contains("gl-failed")){hud.remove();if(themeMeta)themeMeta.setAttribute("content","#0A0B0D");return;} // 정적 폴백에선 HUD·해시 동기화 중단, 크롬 색 복원
 requestAnimationFrame(frame);
 var loop=window.__loop,phase=loop.phase(),now=performance.now();
 if(prevPhase!==null){
  var d=phase-prevPhase;
  if(d>N/2)d-=N;else if(d<-N/2)d+=N; // 사이클 경계 랩 보정
  if(Math.abs(d)>0.0008){dir=d>0?1:-1;dirUntil=now+1400;}
 }
 prevPhase=phase;
 var effDir=now<dirUntil?dir:1; // 유휴 시에는 전진(NEXT) 예고로 복귀
 var nearest=mod(Math.round(phase));
 var dist=Math.abs(phase-Math.round(phase));
 if(nearest!==lastNearest){
  var travel=lastNearest===-1?1:mod(nearest-lastNearest); // 1=전진, N-1=후진
  lastNearest=nearest;
  if(themeMeta)themeMeta.setAttribute("content",THEME[nearest]);
  hud.style.setProperty("--hud-accent",ZONE[nearest]);
  numEl.textContent=pad(nearest);
  nameEl.textContent=names[nearest];
  numEl.classList.remove("tick-fwd","tick-back");
  void numEl.offsetWidth; // 애니메이션 재시작
  numEl.classList.add(travel>N/2?"tick-back":"tick-fwd");
 }
 var target=mod(nearest+effDir);
 var nextKey=nearest+"/"+effDir;
 if(nextKey!==lastNextKey){
  lastNextKey=nextKey;
  nextWord.textContent=effDir>0?"NEXT":"PREV";
  nextNum.textContent=pad(target);
  nextName.textContent=names[target];
  arrowEl.textContent=effDir>0?"↓":"↑";
  arrowEl.style.color=ZONE[target];
  hud.classList.toggle("hud-prev",effDir<0);
 }
 // 진행 틱: 지나온 구간은 가득, 현재 구간은 안착도에 따라 차오름(도착 보상), 앞 구간은 비어 있음
 var arrival=Math.max(0,Math.min(1,1-dist*2));
 for(var i=0;i<N;i++){
  var v=i<nearest?1:i>nearest?0:arrival;
  if(Math.abs(v-lastFill[i])>0.004){lastFill[i]=v;fills[i].style.transform="scaleX("+v+")";}
 }
 var arrived=dist<0.02;
 if(arrived!==wasArrived){wasArrived=arrived;hud.classList.toggle("hud-arrived",arrived);}
 // 안착한 게임만 한 번 알림(지나가는 중간 게임·첫 화면은 알리지 않음, 사용자가 움직인 뒤에만)
 if(arrived&&nearest!==lastAnnounced){
  if(lastAnnounced!==-1&&(loop.scrolled||hashArmed))live.textContent=fullNames[nearest];
  lastAnnounced=nearest;
 }
 // 해시 동기화: 패널에 안착했을 때만, 메뉴/전환 중에는 건드리지 않음
 if(dist<0.2&&(hashArmed||loop.scrolled)&&!window.__transitioning&&!(loop.isPaging&&loop.isPaging())){
  var pm=document.getElementById("panelMenu");
  if((!pm||pm.hidden)&&location.hash!=="#game-"+nearest){
   try{history.replaceState(null,"","#game-"+nearest);}catch(e){}
  }
 }
}
requestAnimationFrame(frame);
})();

/* ===== 7시간 개선 12턴: 다음 페이지 프리렌더/프리페치 (topbar.js와 동일 규칙) =====
   메뉴·카드 링크에 호버/터치다운 신호가 있을 때만(moderate) 다음 페이지를 미리
   렌더해 클릭 즉시 전환+뷰 트랜지션이 매끄럽게 이어지게 한다.
   제외: 홈(WebGL·인트로라 프리렌더하면 숨은 탭에서 인트로가 소진됨 → 프리페치만),
   /install/(스토어 리다이렉트 실행 방지), /pv-site/·/agent/(무변경 구역),
   /legal/(프리페치만), 외부·mailto·해시·download·새 탭 링크.
   Save-Data/2G에서는 주입 자체를 하지 않고, 프리렌더 중인 문서에서는 연쇄 주입 금지.
   GA4 gtag는 프리렌더 중 page_view를 자체 지연하므로 유령 조회수 없음. */
;(function(){
 try{
  if(document.prerendering)return;
  if(!(window.HTMLScriptElement&&HTMLScriptElement.supports&&HTMLScriptElement.supports("speculationrules")))return;
  var c=navigator.connection;
  if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||"")))return;
  var sel='a[href^="/"]:not([download]):not([target="_blank"]),a[href^="?"]:not([target="_blank"]),a[href^="https://onemoregrab.com/"]:not([target="_blank"])';
  var home=["/","/en/","/ja/","/zh-tw/","/es/","/pt/","/ar/"];
  var rules={
   prerender:[{where:{and:[{href_matches:"/*"},
     {not:{href_matches:["/install/*","/pv-site/*","/agent/*","/legal/*","/pv-main-ui/*","/omg-policy/*"].concat(home)}},
     {selector_matches:sel}]},eagerness:"moderate"}],
   prefetch:[{where:{and:[{href_matches:home.concat(["/legal/*"])},
     {selector_matches:sel}]},eagerness:"moderate"}]
  };
  var s=document.createElement("script");
  s.type="speculationrules";s.textContent=JSON.stringify(rules);
  document.head.appendChild(s);
 }catch(e){}
})();

/* 전역 퀵 서치 지연 로드: 초기 로딩과 경합하지 않게 유휴 시점에 불러오고,
   그 전에 Ctrl/Cmd+K가 오면 즉시 불러와 연다. 버튼은 search.js가 만들므로
   유휴 로드 뒤에 나타난다(최대 약 2.5초). */
;(function(){var tried=false,loading=false;
function load(openAfter){if(window.__njSearch){if(openAfter&&window.__njSearchOpenFn)window.__njSearchOpenFn();return;}
 if(loading)return;loading=true;
 var s=document.createElement('script');s.src='/assets/search.js?v=33f828b8'+(tried?'&r=1':'');s.defer=true;
 s.onload=function(){loading=false;if(openAfter&&window.__njSearchOpenFn)window.__njSearchOpenFn();};
 s.onerror=function(){loading=false;if(!tried){tried=true;load(openAfter);}};
 document.head.appendChild(s);}
document.addEventListener('keydown',function(e){
 if(window.__njSearch)return;
 var t=e.target;
 if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||'')))return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){e.preventDefault();load(true);}
},true);
function idle(){if('requestIdleCallback' in window)requestIdleCallback(function(){load(false)},{timeout:2500});else setTimeout(function(){load(false)},1200);}
if(document.readyState==='complete')idle();else window.addEventListener('load',idle);
})()

/* 34턴: 오프라인/PWA 서비스 워커 등록(로드 후 유휴 시점, 프리렌더 문서 제외) */
;(function(){try{if(!('serviceWorker' in navigator)||document.prerendering)return;var go=function(){navigator.serviceWorker.register('/sw.js').then(function(r){if(r&&r.update)r.update();}).catch(function(){})};if(document.readyState==='complete')setTimeout(go,1200);else window.addEventListener('load',function(){setTimeout(go,1200)})}catch(e){}})()
