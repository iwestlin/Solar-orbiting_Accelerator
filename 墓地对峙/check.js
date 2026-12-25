const T=require('./vendor/three.min.js'),layout=require('./layout');
for(const shift of [0,-.7,.7]){
 const {actor,camera,spheres,spec,project}=layout(T,{shift});
 const xyz=p=>project(p).map(x=>+x.toFixed(4));
 const points=[actor.clone().add(new T.Vector3(0,1.66,-.08)),actor.clone().setY(.90),actor.clone().setY(.04)];
 console.log('shift',shift,'actor',points.map(xyz));
 for(let s of spheres){
 const hit=points.map(p=>spec(s,p));if(hit.some(h=>h.err>1e-7))throw Error('reflection');
 console.log('sphere',xyz(s.center),'rays',hit.map(h=>xyz(h.pt)),'max error',Math.max(...hit.map(h=>h.err)));
 }
}
