'use strict';
const $=id=>document.getElementById(id);
const icons={
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 array:'<ellipse cx="6" cy="12" rx="4" ry="9"/><ellipse cx="14" cy="12" rx="2.6" ry="5.7"/><ellipse cx="20.5" cy="12" rx="1.5" ry="3"/>',
 coil:'<ellipse cx="12" cy="12" rx="7" ry="10" transform="rotate(-37 12 12)"/><ellipse cx="12" cy="12" rx="3.3" ry="6.4" transform="rotate(-37 12 12)"/>',
 axis:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 orbit:'<ellipse cx="12" cy="12" rx="10.5" ry="5" transform="rotate(-24 12 12)"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="5.6" r="1.3" fill="currentColor"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
 reset:'<path d="M4 5v5h5M4.4 10A8 8 0 1 1 5 16"/>',
 eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 hidden:'<path d="M3 3l18 18M9 5.4Q16 3 22 12l-3 4M5 8l-3 4q6 9 14 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 drag:'<path d="M12 2v20m-3-17 3-3 3 3m-6 14 3 3 3-3M2 12h20M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'
};
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[el.dataset.icon]+'</svg>';
});
const canvas=$('space'),T=THREE,V=T.Vector3;
const modes=[...document.querySelectorAll('[data-mode]')];
const TAU=2*Math.PI,AU=149597870.7,orbitRadius=AU*5.2,count=3200,solarKm=695700;
const clamp=T.MathUtils.clamp;
let mode=0,yaw,pitch,distance,roll,dirty=false,loaded=false,toastTimer,renderer;
function toast(s){$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2100)}
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
}catch(e){$('loading').textContent='当前浏览器无法启用 WebGL，请开启硬件加速后重试。';throw e}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,1,3000);
const basisX=new V(.96,-.21,-.19).normalize(),basisY=new V(.13,1,-.24).normalize();
const basisZ=new V().crossVectors(basisX,basisY).normalize();
basisY.crossVectors(basisZ,basisX);
const galactic=new T.Matrix3().set(...basisX.toArray(),...basisY.toArray(),...basisZ.toArray());
const U={
  galaxy:{value:null},galactic:{value:galactic},pixelAngle:{value:0},sunlight:{value:new V(1,0,0)},
  invProj:{value:cam.projectionMatrixInverse},orientation:{value:cam.matrixWorld},
  rightDir:{value:new V()},upDir:{value:new V()},solarRadius:{value:0},overview:{value:0},marker:{value:3}
};
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader:skyVertex,fragmentShader:skyFragment,uniforms:U,depthTest:false,depthWrite:false
}));
sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
// The torus major radius is 75 m and the circular tube radius is 25 m.
const ring=new T.Mesh(new T.TorusGeometry(75,25,160,512),new T.ShaderMaterial({
  vertexShader:ringVertex,fragmentShader:ringFragment,uniforms:U,extensions:{derivatives:true}
}));
scene.add(ring);
// The close-up coil is at (-1,0,0) in orbit coordinates, with its axis along +Z.
const locations=new Float32Array(count*3);
for(let i=0;i<count;i++){
  const a=i*TAU/count;
  locations[3*i]=-Math.cos(a);locations[3*i+2]=Math.sin(a);
}
const orbit=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(locations,3)),new T.ShaderMaterial({
  vertexShader:pointsVertex,fragmentShader:pointsFragment,uniforms:U,transparent:true,depthWrite:false
}));
scene.add(orbit);
// The enhanced view uses one chord between neighbours as the unit of length.
// Its origin is the first coil, avoiding precision loss close to the camera.
const radiusInGaps=1/(2*Math.sin(Math.PI/count));
const gapMetres=orbitRadius*1000/radiusInGaps;
const train=new T.Group();
scene.add(train);
U.metresToScene={value:0};
function createTrain(){
  const material=new T.ShaderMaterial({
    defines:{ARRAY_VIEW:1},uniforms:U,vertexShader:ringVertex,fragmentShader:ringFragment,
    extensions:{derivatives:true}
  });
  // Nearby stations need smooth rims. Distant silhouettes use fewer triangles.
  const groups=[[0,5,80,240],[5,28,32,80],[28,120,12,36],[120,count/2+1,6,12]];
  for(const [first,end,tube,segments] of groups){
    const indices=[];
    for(let i=first;i<end;i++){
      indices.push(i);
      if(i>0 && i<count/2)indices.push(-i);
    }
    const mesh=new T.InstancedMesh(new T.TorusGeometry(75,25,tube,segments),material,indices.length);
    const matrix=new T.Matrix4();
    indices.forEach((index,j)=>{
      const a=index*TAU/count;
      matrix.makeRotationY(a);
      matrix.setPosition(radiusInGaps*(1-Math.cos(a)),0,radiusInGaps*Math.sin(a));
      mesh.setMatrixAt(j,matrix);
    });
    mesh.frustumCulled=false;
    train.add(mesh);
  }
}
function setScale(){
  const value=Number($('magnification').value);
  U.metresToScene.value=value*10000/gapMetres;
  $('factor').textContent=value+' 万倍';
  $('magnification').setAttribute('aria-valuetext',value+' 万倍');
  $('magnification').style.setProperty('--fill',(value-50)/4.5+'%');
  requestDraw();
}
$('magnification').oninput=setScale;
let facingSun=false;
function trainView(sunward){
  facingSun=sunward;
  yaw=sunward ? -.94 : 42*TAU/360;
  pitch=sunward ? .30 : .36;
  distance=sunward ? 2.9 : .96;
  const label=sunward?'沿轨道看':'朝向太阳';
  $('towardSun').setAttribute('aria-pressed',String(sunward));
  $('towardSun').setAttribute('aria-label',label);
  $('towardSun').querySelector('span').textContent=label;
  requestDraw();
}
$('towardSun').onclick=()=>trainView(!facingSun);
function sceneData(){
  const heading=mode===3?['增强显示','仅放大线圈尺寸']:mode===2?['木星轨道','线圈位置已放大标示']:['掩体纪元 11 年','木星轨道'];
  const values=mode>=2?[['线圈数量','3,200','枚'],['轨道半径','5.2','AU'],['间距约','150','万 km']]:
    [['线圈外径','200','m'],['环箍直径','50','m'],['距太阳','5.2','AU']];
  return {heading,values};
}
function select(id){
  mode=id;const wide=mode===2,enhanced=mode===3;
  roll=mode===0?-.43:0;
  if(enhanced)trainView(false);
  else {
    yaw=[-50,0,-28][mode]*TAU/360;pitch=wide ? .48 : 0;
    distance=wide ? 3.15 : 280;
  }
  if(enhanced&&!train.children.length)createTrain();
  document.body.classList.toggle('enhanced',enhanced);
  if(enhanced)setScale();
  train.visible=enhanced;ring.visible=!wide&&!enhanced;orbit.visible=wide;U.overview.value=+wide;
  modes.forEach((el,i)=>el.setAttribute('aria-pressed',i===mode?'true':'false'));
  const {heading,values}=sceneData();
  $('metrics').innerHTML=values.map(a=>'<div><label>'+a[0]+'</label><strong>'+a[1]+'</strong><b>'+a[2]+'</b></div>').join('');
  document.querySelector('.data .location').innerHTML='<em></em>'+heading.join('<span>/</span>');
  requestDraw();
}
function trainRoll(aspect){
  return (facingSun ? .62 : -.78)*(1-T.MathUtils.smoothstep(aspect,.45,1.1));
}
function draw(w,h){
  if(!loaded)return;
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
  const aspect=w/h,wide=mode===2,enhanced=mode===3;
  cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance);
  // Dolly toward the near arc to keep individual markers in view at large magnification.
  const focus=wide ? 1-T.MathUtils.smoothstep(distance,.68,3.15) : 0;
  const target=new V(Math.sin(yaw)*focus,0,Math.cos(yaw)*focus);
  cam.position.add(target);
  cam.lookAt(target);
  if(enhanced){cam.rotateY(-.335);cam.rotateX(.065);cam.rotateZ(trainRoll(aspect))}
  cam.rotateZ(roll);cam.updateMatrixWorld();
  const half=enhanced?Math.max(.445,.76/aspect):wide?Math.max(.29,.44/aspect):mode===0?Math.max(.505,.70/aspect):Math.max(.506,.48/aspect);
  cam.fov=2*Math.atan(half)*360/TAU;cam.aspect=aspect;
  cam.near=enhanced ? .015 : wide ? .002 : .5;cam.far=enhanced?1100:wide?20:4500;
  // Shift the film back for composition. The Sun and the geometry share this projection.
  const shift=mode===0?(.102+.042*(1-T.MathUtils.smoothstep(aspect,.8,1.55))):0;
  cam.setViewOffset(w,h,w*shift,h*(aspect<.85 ? .018 : 0),w,h);
  U.rightDir.value.setFromMatrixColumn(cam.matrixWorld,0);
  U.upDir.value.setFromMatrixColumn(cam.matrixWorld,1);
  U.pixelAngle.value=2*half/h;
  const unitKm=enhanced?gapMetres/1000:wide?orbitRadius:.001;
  const sunVector=U.sunlight.value.set(wide?0:orbitRadius/unitKm,0,0).sub(cam.position);
  U.solarRadius.value=Math.asin(solarKm/(unitKm*sunVector.length()));
  sunVector.normalize();
  U.marker.value=Math.max(1.65,Math.min(w,h*1.9)*.00175)*(1+focus*.22);
  renderer.render(scene,cam);
}
function drawScreen(){
  const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(3700000/(innerWidth*innerHeight)));
  draw(Math.round(innerWidth*scale),Math.round(innerHeight*scale));
}
function requestDraw(){
  if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;drawScreen()})}
}
function zoom(factor){
  distance=mode===3?clamp(distance*factor,.42,18):mode===2?clamp(distance*factor,.12,9):clamp(distance*factor,108,2200);
  requestDraw();
}
function rotate(dx,dy){
  const s=Math.min(innerWidth,innerHeight);
  const tilt=mode===3?trainRoll(innerWidth/innerHeight):roll;
  yaw-=3.1*(dx*Math.cos(tilt)+dy*Math.sin(tilt))/s;
  pitch=clamp(pitch+3.1*(dy*Math.cos(tilt)-dx*Math.sin(tilt))/s,-1.56,1.56);
  requestDraw();
}
const fingers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])};
function separation(){const [a,b]=[...fingers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const [x,y]=fingers.get(e.pointerId),old=fingers.size===2?separation():0;
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size===1)rotate(e.clientX-x,e.clientY-y);
  else if(old>0)zoom(old/Math.max(1,separation()));
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.001,-.35,.35)))},{passive:false});
canvas.ondblclick=()=>select(mode);
modes.forEach((b,i)=>b.onclick=()=>select(i));
$('reset').onclick=()=>select(mode);$('plus').onclick=()=>zoom(.82);$('minus').onclick=()=>zoom(1/.82);
$('hide').onclick=$('show').onclick=()=>document.body.classList.toggle('clean');
$('info').onclick=()=>{$('shade').hidden=false;$('close').focus()};
$('close').onclick=()=>{$('shade').hidden=true;$('info').focus()};
$('shade').onclick=e=>{if(e.target===$('shade'))$('close').click()};
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else {const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
  }catch(e){toast('浏览器未允许全屏，可按 H 隐藏界面')}
};
// Composite only the scene data at output resolution, independent of display zoom.
function annotatedFrame(){
  const {heading,values}=sceneData();
  if(mode===3)values.push(['线圈放大倍数',$('magnification').value,'万倍']);
  const image=document.createElement('canvas');
  const w=image.width=canvas.width,h=image.height=canvas.height;
  const ctx=image.getContext('2d');
  ctx.drawImage(canvas,0,0);
  const fonts='"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif';
  const font=size=>{ctx.font=size+'px '+fonts};
  const measure=(text,size)=>{font(size);return ctx.measureText(text).width};
  const widths=values.map(([label,value,unit])=>
    Math.max(measure(label,13),measure(value,25)+6+measure(unit,14)));
  const gap=42;
  const total=widths.reduce((sum,v)=>sum+v,0)+gap*(values.length-1);
  const scale=Math.min(h/890,w/Math.max(710,total+74));
  const marginX=.031*w,marginY=Math.min(.04*h,38*scale);
  ctx.translate(marginX,h-marginY);
  ctx.scale(scale,scale);
  // Fade only behind the caption to keep text legible over a bright reflection.
  ctx.save();
  ctx.scale((total+120)/150,1);
  const shade=ctx.createRadialGradient(40,0,10,40,0,150);
  shade.addColorStop(0,'rgba(1,4,10,.78)');
  shade.addColorStop(.65,'rgba(1,4,10,.52)');
  shade.addColorStop(1,'rgba(1,4,10,0)');
  ctx.fillStyle=shade;
  ctx.fillRect(-110,-150,300,200);
  ctx.restore();
  ctx.shadowColor='rgba(0,0,0,.95)';
  ctx.shadowBlur=4*scale;
  const gold='#e5c598';
  ctx.fillStyle=gold;
  ctx.fillRect(0,-80,24,1);
  font(13);
  ctx.fillText(heading.join('   /   '),35,-75);
  let x=0;
  values.forEach(([label,value,unit],i)=>{
    if(i){
      ctx.fillStyle='rgba(225,233,245,.34)';
      ctx.fillRect(x-gap/2,-49,1,48);
    }
    ctx.fillStyle='#c0c9d5';
    font(13);
    ctx.fillText(label,x,-38);
    ctx.fillStyle=i===3?gold:'#f4f5f6';
    font(25);
    ctx.fillText(value,x,-3);
    const unitX=x+ctx.measureText(value).width+6;
    ctx.fillStyle=i===3?gold:'#cbd2dc';
    font(14);
    ctx.fillText(unit,unitX,-3);
    x+=widths[i]+gap;
  });
  return image;
}
$('export').onclick=event=>{
  if(!loaded)return;
  const aspect=innerWidth/innerHeight,size=Math.min(3840,renderer.capabilities.maxTextureSize);
  const w=Math.round(size*Math.min(1,aspect)),h=Math.round(size/Math.max(1,aspect));
  const name='环日加速器-'+modes[mode].textContent.trim()+(mode===3?(facingSun?'-朝向太阳-':'-沿轨道看-')+$('magnification').value+'万倍':'')+(event.shiftKey?'':'-含参数')+'.png';
  toast('正在渲染高清图像…');
  try{
    draw(w,h);
    const frame=event.shiftKey?canvas:annotatedFrame();
    frame.toBlob(blob=>{
      if(!blob){toast('图像导出失败');return}
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);toast('已导出 '+w+' × '+h+' PNG');
    },'image/png');
  }finally{drawScreen()}
};
window.onkeydown=e=>{
  const key=e.key.toLowerCase();
  if(!$('shade').hidden){if(key==='escape')$('close').click();return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(key==='s' && mode===3)$('towardSun').click();
  if(['1','2','3','4'].includes(key))select(+key-1);
  const button={h:'hide',r:'reset',f:'full','+':'plus','=':'plus','-':'minus'}[key];
  if(button)$(button).click();
  if(key==='escape')document.body.classList.remove('clean');
};
window.addEventListener('resize',requestDraw);
canvas.addEventListener('webglcontextrestored',requestDraw);
function openPreset(){select(location.hash==='#enhanced'?3:0)}
window.addEventListener('hashchange',openPreset);
openPreset();
new T.TextureLoader().load(window.MILKY_WAY,map=>{
  map.wrapS=T.RepeatWrapping;U.galaxy.value=map;loaded=true;
  drawScreen();$('loading').hidden=true;
},undefined,()=>{$('loading').textContent='星空素材载入失败，请检查文件是否完整。'});

