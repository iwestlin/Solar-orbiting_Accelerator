const fs=require('fs'),T=require('./vendor/three.min.js'),layout=require('./layout'),world=require('./world');
let base=layout(T);
const {items,paints}=world(T,base);
const stream=fs.createWriteStream('scene.bin');
function write(a){stream.write(Buffer.from(new Float32Array(a).buffer))}
write([items.length,paints.length]);write([].concat(...paints));
for(let i=0;i<items.length;i+=5000)write([].concat(...items.slice(i,i+5000)));
stream.end();
for(const shift of [0,-.7,.7]){
 const {actor,camera,spheres,spec,project}=layout(T,{shift});
 const e=camera.matrixWorld.elements,d=camera.position;
 const num=[...d.toArray(),...e.slice(0,3),...e.slice(4,7),...e.slice(8,11).map(x=>-x),Math.tan(camera.fov*Math.PI/360)];
 for(const s of spheres){
   num.push(...s.center.toArray(),s.radius);
   for(let h of [1.66,.92,.04]){
    const {pt}=spec(s,actor.clone().setY(h));
    num.push(...project(pt));
   }
 }
 fs.writeFileSync('camera'+shift+'.txt',num.join(' ')+'\n');
}
