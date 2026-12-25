const fs=require('fs'),T=require('./vendor/three.min.js'),layout=require('./layout');
const data=[-.7,0,.7].map((shift,index)=>{
 const {actor,camera,spheres,spec,project}=layout(T,{shift});
 const pick=v=>[v.x,v.z];
 const paths=spheres.map(s=>{
   const p=spec(s,actor.clone().setY(.92)).pt;
   return {uv:project(p),p:pick(p),c:pick(s.center),r:s.radius}
 });
 return {paths,eye:pick(camera.position),man:pick(actor),name:['west','main','east'][index]};
});
const html=fs.readFileSync('template.html','utf8').replace('/*DATA*/[]',JSON.stringify(data));
fs.writeFileSync('index.html',html);
