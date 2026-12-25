// Metres. East = -Z, up = +Y. No mirror images are placed in this scene.
function layout(T, option={}) {
  const V=T.Vector3, shift=option.shift||0;
  const camera=new T.PerspectiveCamera(60,16/9,.01,300);
  camera.position.set(1.29+shift,1.03,3.68);
  camera.lookAt(-.13,3.14,-6.65);
  camera.updateMatrixWorld();
  const radius=4.08, height=6.18+(option.lift||0);
  const spheres=[-1,0,1].map(i=>new T.Sphere(new V(i*8.64,height+(i?-.14:0),-7.18+(i?.46:0)),radius));
  const actor=new V(-.72,0,.02);
  const axis=new V(-actor.x,0,-7.18-actor.z).normalize();
  // Specular point on the visible cap lies on the bisector of the two exterior rays.
  function spec(s,p) {
    const eye=camera.position;
    const a=eye.clone().sub(s.center),b=p.clone().sub(s.center);
    const n=a.clone().normalize(),m=b.clone().normalize();
    let lo=0,hi=1,pt,norm;
    for(let i=0;i<56;i++) {
      const t=(lo+hi)/2;
      norm=n.clone().lerp(m,t).normalize();
      pt=norm.clone().multiplyScalar(s.radius).add(s.center);
      const toward=eye.clone().sub(pt).normalize().add(p.clone().sub(pt).normalize()).normalize();
      if(toward.dot(m.clone().sub(n))>norm.dot(m.clone().sub(n)))lo=t;else hi=t;
    }
    const ray=pt.clone().sub(eye).normalize().reflect(norm);
    return {pt,err:ray.distanceTo(p.clone().sub(pt).normalize())};
  }
  function project(p) {let v=p.clone().project(camera);return [(1+v.x)/2,(1-v.y)/2]}
  return {camera,actor,axis,spheres,spec,project};
}
if(typeof module!=='undefined')module.exports=layout;
