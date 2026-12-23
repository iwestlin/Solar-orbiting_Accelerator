'use strict';
const $=id=>document.getElementById(id);
const T=THREE, V=T.Vector3, canvas=$('space');
const view=new T.PerspectiveCamera(43,1,.1,100);
const scene=new T.Scene();
let renderer;
try {
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
} catch(e) {
  $('loading').textContent='无法启动 WebGL，请在浏览器中开启硬件加速。';
  throw e;
}
const data=new Uint8Array(256*256);
let seed=205;
for(let i=0;i<data.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  data[i]=seed>>>24;
}
const noiseMap=new T.DataTexture(data,256,256,renderer.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat);
noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
noiseMap.magFilter=noiseMap.minFilter=T.LinearFilter;
noiseMap.needsUpdate=true;
const U={
  inverseProjection:{value:view.projectionMatrixInverse},galaxy:{value:null},noiseMap:{value:noiseMap},
  galactic:{value:new T.Matrix3()},locationId:{value:0},
  planetAxis:{value:new V(.13,-.98,-.075).normalize()},sunDir:{value:new V(.366,-.226,-1).normalize()}
};
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:U, vertexShader:skyVertex, fragmentShader:skyFragment,
  depthWrite:false,depthTest:false,extensions:{derivatives:true}
}));
sky.frustumCulled=false;
sky.renderOrder=-1;
scene.add(sky);
const drop=new T.Mesh(makeDroplet(),new T.ShaderMaterial({
  uniforms:U,vertexShader:mirrorVertex,fragmentShader:mirrorFragment,extensions:{derivatives:true}
}));
scene.add(drop);
let zoom=1,loaded=false;
function setEnvironment(id){
  U.locationId.value=id;
  $('ui').classList.toggle('contrast',id!==0);
  const center=(id===1?new V(-.95,.29,.12):new V(.53,.33,.78)).normalize();
  const side=new V().crossVectors(center,id===1?new V(.3,1,-.02):new V(-.54,1,0)).normalize();
  const north=new V().crossVectors(side,center);
  U.galactic.value.set(...center.toArray(),...north.toArray(),...side.toArray());
  draw();
}
function draw(){
  if(!loaded) return;
  renderer.render(scene,view);
}
function resize(){
  const w=innerWidth,h=innerHeight,portrait=w/h<1.04;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(6500000/(w*h))));
  renderer.setSize(w,h,false);
  view.setViewOffset(w,h,portrait?0:-.094*w,portrait?-.008*h:.053*h,w,h);
  const pixels=portrait?Math.min(w*1.01,h*.59):Math.min(w*.595,h*.995);
  view.position.z=3.5*h/(2*pixels*Math.tan(view.fov*Math.PI/360));
  view.zoom=zoom;
  view.updateProjectionMatrix();
  draw();
}
function reset(){
  zoom=1;
  drop.rotation.set(0,.11,innerWidth/innerHeight<1.04 ? .75 : .445,'ZYX');
  resize();
}
setEnvironment(0);
reset();
window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextrestored',()=>requestAnimationFrame(draw));
new T.TextureLoader().load(window.MILKY_WAY,map=>{
  map.wrapS=T.RepeatWrapping;
  U.galaxy.value=map;
  loaded=true;
  draw();
  $('loading').hidden=true;
},undefined,()=>{$('loading').textContent='银河贴图载入失败，请刷新页面。'});

const icons={
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  eye:'<path d="M1.8 12S5 5 12 5s10.2 7 10.2 7S19 19 12 19 1.8 12 1.8 12Z"/><circle cx="12" cy="12" r="3.1"/>',
  hidden:'<path d="M3 3l18 18M6 6.8A18 18 0 0 0 2 12s3 7 10 7q2 0 4-1M10 5q8-1 12 7l-2 3M9.8 10a3 3 0 0 0 4.2 4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 1 1 1h14q1 0 1-1v-4"/>',
  planet:'<g transform="rotate(-32 12 12)"><circle cx="12" cy="12" r="7.6"/><path d="M5 9.8C-7 14 7 16 18.7 14c6-1.4 5.1-3 0-4.2"/></g>',
  galaxy:'<ellipse cx="12" cy="12" rx="4.2" ry="3.2" transform="rotate(-38 12 12)"/><path d="M7 15C1 9 12 1 18 3M17 9c6 6-5 14-11 12M2 14C2 6 13 4 17 9M22 10c0 8-11 10-15 5"/>',
  cabin:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><circle cx="12" cy="12" r="5"/><path d="M3 12h4m10 0h4M12 3v4m0 10v4"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  reset:'<path d="M4 5v5h5M4.4 10a8 8 0 1 1 1 7"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  exit:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  drag:'<path d="M12 2v20m-3-17 3-3 3 3m-6 14 3 3 3-3M2 12h20M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>'
};
function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const choices=[...document.querySelectorAll('[data-scene]')];
function choose(id){
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',i===id));
  setEnvironment(id);
}
choices.forEach((button,i)=>button.onclick=()=>choose(i));
let frame=0;
function schedule(){
  if(!frame) frame=requestAnimationFrame(()=>{frame=0;draw()});
}
function magnify(factor){
  zoom=T.MathUtils.clamp(zoom*factor,.45,4);
  view.zoom=zoom;
  view.updateProjectionMatrix();
  schedule();
}
const pointers=new Map();
function distance(){
  const [a,b]=pointers.values();
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
function trackball(x,y){
  const k=2.2/Math.min(innerWidth,innerHeight);
  const v=new V((x+view.view.offsetX-innerWidth/2)*k,(innerHeight/2-view.view.offsetY-y)*k,0);
  const d=v.lengthSq();
  v.z=d<.5?Math.sqrt(1-d):.5/Math.sqrt(d);
  return v.normalize();
}
canvas.onpointerdown=e=>{
  if(e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);
  if(!old) return;
  const before=pointers.size===2?distance():0;
  const pos={x:e.clientX,y:e.clientY};
  pointers.set(e.pointerId,pos);
  if(pointers.size===1){
    const turn=new T.Quaternion().setFromUnitVectors(trackball(old.x,old.y),trackball(pos.x,pos.y));
    drop.quaternion.premultiply(turn).normalize();
    schedule();
  }else if(before) magnify(distance()/before);
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  magnify(Math.exp(T.MathUtils.clamp(-e.deltaY*(e.deltaMode?16:1)*.0014,-.32,.32)));
},{passive:false});
canvas.ondblclick=reset;
$('minus').onclick=()=>magnify(.8);
$('plus').onclick=()=>magnify(1.25);
$('reset').onclick=reset;

let timer;
function notice(message){
  $('notice').textContent=message;
  $('notice').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('notice').hidden=true,2400);
}
function toggleUI(){
  $('ui').hidden=!$('ui').hidden;
  $('show').hidden=!$('ui').hidden;
}
$('hide').onclick=$('show').onclick=toggleUI;
function toggleInfo(open){
  $('shade').hidden=!open;
  (open?$('close'):$('info')).focus();
}
$('info').onclick=()=>toggleInfo(true);
$('shade').onclick=e=>{if(e.target===$('shade')) toggleInfo(false)};
$('close').onclick=()=>toggleInfo(false);
const root=document.documentElement;
function fullScreen(){
  return document.fullscreenElement||document.webkitFullscreenElement;
}
async function toggleFull(){
  try{
    if(fullScreen()) await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch(e){notice('当前浏览器不支持全屏显示')}
}
$('full').hidden=!(root.requestFullscreen||root.webkitRequestFullscreen);
$('full').onclick=toggleFull;
document.onfullscreenchange=document.onwebkitfullscreenchange=()=>{
  $('full').innerHTML=icon(fullScreen()?'exit':'full');
  $('full').title=(fullScreen()?'退出全屏':'全屏')+' (F)';
  $('full').setAttribute('aria-label',$('full').title);
};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey) return;
  if(!$('shade').hidden){
    if(e.key==='Escape') toggleInfo(false);
    if(e.key==='Tab') e.preventDefault();
    return;
  }
  switch(e.key.toLowerCase()){
    case '1':case '2':case '3': choose(Number(e.key)-1); break;
    case 'r':reset(); break;
    case 'h':toggleUI(); break;
    case 'f':toggleFull(); break;
    case 'escape':if($('ui').hidden) toggleUI();break;
    case '=':case '+':magnify(1.25);break;
    case '-':magnify(.8);break;
  }
});
$('download').onclick=()=>{
  if(!loaded) return;
  $('download').disabled=true;
  const ratio=renderer.getPixelRatio();
  try {
    const scale=Math.min(3840,renderer.capabilities.maxTextureSize)/Math.max(innerWidth,innerHeight);
    renderer.setDrawingBufferSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),1);
    draw();
    canvas.toBlob(blob=>{
      $('download').disabled=false;
      if(!blob) return notice('导出失败，请重试');
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='水滴 · '+choices[U.locationId.value].textContent+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    },'image/png');
  }catch(e){
    $('download').disabled=false;
    notice('导出失败，请重试');
  }finally{
    renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
    draw();
  }
};
