// All props, including the human, use one coordinate system. Materials use display RGB.
function world(T,setup) {
 const V=T.Vector3, scene=new T.Scene(), O=new V(), up=new V(0,1,0);
 const items=[], paints=[], shared=new Map(), pi=Math.PI;
 let seed=208; function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function mat(rgb,kind=0){const i=paints.length;paints.push([rgb>>16,(rgb>>8)&255,rgb&255,kind]);return i}
 const stone=mat(0x44464b,1),lightStone=mat(0x777369,1),marble=mat(0x262b32,1),ink=mat(0xc8b59a),wood=mat(0x664632,2),wet=mat(0x5b5144,3),edge=mat(0x544033,2),rock=mat(0x716152,2),water=mat(0x6a747f,4),grass=mat(0x857150,5),reed=mat(0xb99e6d,5),metal=mat(0x677078,6);
 const coat=mat(0x544a3c,7),seam=mat(0x302e2a,7),shirt=mat(0x3c3937),trousers=mat(0x343436,7),sole=mat(0x18191b),boot=mat(0x322c2b,7),skin=mat(0xbe8768,8),lip=mat(0x784634,8),eye=mat(0x302322),hair=mat(0x17191f,9),hair2=mat(0x28272a,9),watch=mat(0x202528,6);
 function cached(id,make){if(!shared.has(id))shared.set(id,make());return shared.get(id)}
 function add(parent,g,id,p=O) {
   const mesh=new T.Mesh(g,null);mesh.userData.m=id;mesh.position.copy(p);parent.add(mesh);return mesh
 }
 function group(parent,p){const g=new T.Group();parent.add(g);g.position.copy(p);return g}
 const boxG=new T.BoxGeometry(1,1,1);
 function box(parent,p,x,y,z,c){let m=add(parent,boxG,c,new V(...p));m.scale.set(x,y,z);return m}
 function ball(parent,p,x,y,z,c,n=12){const g=cached('s'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n>>1)));let m=add(parent,g,c,new V(...p));m.scale.set(x,y,z);return m}
 function rod(parent,a,b,rad,c,rb=rad,n=8) {
   const u=new V(...a),v=new V(...b),d=v.clone().sub(u);
   let g=cached('c'+rb/rad+':'+n,()=>new T.CylinderGeometry(rb/rad,1,1,n,1,false));
   const m=add(parent,g,c,u.lerp(v,.5));m.scale.set(rad,d.length(),rad);m.quaternion.setFromUnitVectors(up,d.normalize());return m;
 }
 function geom(buf,idx){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(buf,3));if(idx)g.setIndex(idx);g.computeVertexNormals();return g}
 function strip(p,points,c,rad){for(let i=1;i<points.length;i++)rod(p,points[i-1],points[i],rad,c,rad,6)}
 // Cross sections [y, radius x, radius z, center x, center z]. Subtle slant and wrinkling for fabric.
 function loft(p,rows,c,n=24,wr=0){
   const b=[],ind=[];for(let j=0;j<rows.length;j++){
    let [y,w,d,x=0,z=0]=rows[j];
    for(let k=0;k<n;k++){const a=k*pi*2/n,s=1+wr*(.043*Math.cos(7*a+4*y)+.03*Math.sin(13*a+8*y)+.02*Math.cos(4*a+67*y));
      b.push(x+w*Math.cos(a)*s,y+wr*.006*Math.cos(5*a+9*y),z+d*Math.sin(a)*s);
      const i=j*n+k,l=j*n+(k+1)%n;if(j)ind.push(i-n,i,l,l,l-n,i-n);
    }
   }
   for(let j=1;j<n-1;j++){const end=(rows.length-1)*n;ind.push(0,j,j+1,end,end+j+1,end+j)}
   return add(p,geom(b,ind),c)
 }
 const man=group(scene,setup.actor);man.rotation.y=-Math.atan2(setup.axis.x,-setup.axis.z);man.name='Luo';
 for(const s of [-1,1]){
   const x=.12*s,z=s*.056;const shoe=group(man,new V(x,0,z));shoe.rotation.y=-s*.11;
   ball(shoe,[0,.035,-.045],.064,.03,.15,sole,16);ball(shoe,[0,.068,-.049],.064,.054,.148,boot,18);
   ball(shoe,[0,.105,.006],.059,.09,.077,boot);for(let j=0;j<4;j++)rod(shoe,[-.034,.105+j*.009,-.125+j*.017],[.034,.105+j*.009,-.12+j*.017],.003,seam);
   loft(man,[[.126,.067,.084,x,z],[.157,.077,.089,x,z],[.184,.07,.076,x,z],[.198,.08,.087,x,z],[.26,.072,.082,x,z],[.4,.078,.084,x,z-.016],[.474,.074,.085,x,z-.03],[.51,.088,.089,x,z-.028],[.54,.082,.08,x,z-.022],[.57,.079,.08,x,z-.012],[.72,.095,.103,.105*s,z*.6],[.84,.105,.113,s*.089,z*.36],[.96,.104,.115,s*.082,0]],trousers,24,1)
 }
 ball(man,[0,.91,0],.185,.132,.122,trousers);
 loft(man,[[.798,.21,.16,0,.015],[.82,.212,.16,0,.012],[.9,.204,.144],[.975,.198,.132],[1.03,.183,.137],[1.05,.189,.132],[1.09,.183,.131],[1.15,.187,.135,0,-.008],[1.235,.202,.145,0,-.018],[1.31,.211,.139,0,-.025],[1.381,.213,.123,0,-.028],[1.417,.187,.11,0,-.036],[1.465,.103,.083,0,-.041]],coat,44,1);
 strip(man,[[0,.805,-.151],[.005,1.03,-.14],[0,1.24,-.171],[0,1.38,-.156]],seam,.006);
 for(let i=0;i<5;i++)ball(man,[-.01,.87+i*.099,-.153-.01*(i>2)],.006,.006,.005,metal,8);
 strip(man,[[-.182,1.358,.041],[-.12,1.341,.093],[0,1.334,.113],[.12,1.341,.093],[.182,1.358,.041]],seam,.0025);
 loft(man,[[1.389,.081,.071,0,-.04],[1.532,.064,.067,0,-.053],[1.599,.077,.077,0,-.058]],skin);
 loft(man,[[1.396,.132,.112,0,-.038],[1.445,.116,.101,0,-.037],[1.495,.108,.091,0,-.035]],seam,32,.5);
 for(let s of [-1,1]){let lapel=box(man,[s*.074,1.39,-.14],.074,.14,.017,coat);lapel.rotation.z=-s*.415}
 // Left sleeve and slim monitor
 loft(man,[[.854,.051,.05,-.253,-.041],[.874,.055,.055,-.253,-.038],[.93,.063,.067,-.25,-.018],[1.025,.065,.067,-.249,0],[1.085,.073,.077,-.242,.016],[1.11,.069,.08,-.24,.012],[1.16,.073,.079,-.23,.003],[1.292,.08,.095,-.212,-.026],[1.356,.081,.09,-.197,-.03],[1.401,.047,.06,-.183,-.035],[1.416,.026,.03,-.174,-.037]],coat,22,1.2);
 rod(man,[-.253,.887,-.041],[-.255,.762,-.065],.035,skin,.031);
 rod(man,[-.254,.846,-.049],[-.254,.818,-.054],.04,sole);
 box(man,[-.292,.832,-.05],.009,.04,.035,metal);box(man,[-.298,.832,-.05],.004,.033,.029,watch);
 ball(man,[-.257,.759,-.065],.028,.061,.043,skin);
 for(let i=0;i<4;i++)rod(man,[-.26,.738,-.096+i*.019],[-.246,.676+Math.abs(i-1)*.009,-.105+i*.018],.0105,skin,.008);
 rod(man,[-.25,.786,-.092],[-.24,.733,-.125],.014,skin,.009);
 // Right upper arm and bent forearm, empty hand curled at chest.
 const S=[.196,1.337,-.034],E=[.265,1.06,-.097],W=[.098,1.18,-.22];
 ball(man,S,.083,.082,.098,coat);rod(man,S,E,.085,coat,.068,18);ball(man,E,.073,.074,.077,coat);
 rod(man,E,W,.074,coat,.053,18);
 for(let j=0;j<10;j++){
   let a=j<5?S:E,b=j<5?E:W,t=(j%5)*.185+.07,d=new V(...b).sub(new V(...a)),p=new V(...a).lerp(new V(...b),t);
   const w=(j<5?.087:.077)-t*.02;let f=ball(man,p.toArray(),w,.033,w*1.06,coat,14);f.quaternion.setFromUnitVectors(up,d.normalize());f.rotateZ(.22*Math.sin(j*4));
 }
 rod(man,[.124,1.163,-.203],W,.057,seam,.053,12);
 ball(man,[.066,1.197,-.213],.052,.041,.033,skin);
 for(let j=0;j<4;j++)ball(man,[.036+j*.003,1.23-j*.018,-.211],.033,.0115,.024,skin);
 rod(man,[.088,1.215,-.224],[.044,1.241,-.222],.014,skin,.012);
 // Head rotates about upper neck, with facial planes built around a shared midline.
 const head=group(man,new V(0,1.619,-.066));head.rotation.x=.44;
 loft(head,[[-.126,.032,.031,0,-.051],[-.114,.049,.058,0,-.031],[-.088,.065,.078,0,-.015],[-.054,.075,.09,0,-.007],[-.021,.082,.097,0,.001],[.014,.081,.101,0,.009],[.054,.082,.101,0,.009],[.099,.066,.08,0,.011],[.121,.047,.056,0,.01],[.133,.016,.02,0,.012]],skin,40);
 for(const s of [-1,1]){
   ball(head,[s*.081,-.03,.006],.015,.031,.017,skin);
   ball(head,[s*.09,-.03,.005],.006,.018,.009,lip);
   ball(head,[s*.034,-.008,-.089],.019,.004,.007,eye,16);
   rod(head,[s*.013,.006,-.096],[s*.058,.009,-.075],.0055,hair,.003);
   ball(head,[s*.032,-.041,-.087],.026,.02,.008,skin);
 }
 ball(head,[0,-.032,-.1],.012,.033,.012,skin);ball(head,[0,-.052,-.108],.014,.01,.013,skin);
 ball(head,[0,-.081,-.096],.026,.003,.004,lip,18);
 ball(head,[0,.058,.014],.096,.098,.119,hair,24);ball(head,[0,.009,.056],.085,.102,.066,hair,22);
 for(let j=0;j<240;j++){
   let a=j*2.4,h=r(),w=Math.sqrt(1-h*h),q=[.087*w*Math.cos(a),.048+h*.093,.014+.107*w*Math.sin(a)];
   if(j<115)q=[.083*Math.cos(a),.01+.045*r(),.017+.098*Math.sin(a)];
   const v=new V(...q);let d=new V(-.012+.026*r(),-.05-.025*r(),.011+.03*r());
   if(q[1]>.055)d.set(-.052,-.016,.036);if(q[2]<-.053)d.z=-.013;
   let m=ball(head,v.toArray(),.008+r()*.009,d.length(),.013,r()>.8?hair2:hair,7);m.quaternion.setFromUnitVectors(up,d.normalize());
 }
 // Cut the opening directly out of the ground mesh. The water plane is cut too.
 const gx=.15,gz=-.45,gw=.785,gl=1.99;
 function height(x,z){
  let detail=.016*Math.sin(3.1*x+z)*Math.cos(2.7*z-x)+.008*Math.cos(8*x+4*z)*Math.sin(5*z-.3*x)+.004*Math.cos(14*x+13*z);
  let far=Math.min(1,Math.max(0,(Math.hypot(x,z)-3)*.11));
  return .002+detail+far*(.147*Math.sin(.69*x+.61*z)+.24*Math.sin(x*.25-z*.35)+.09*Math.cos(.73*z));
 }
 function ground(x0,x1,z0,z1,step){
   const b=[],idx=[],m=Math.ceil((x1-x0)/step),n=Math.ceil((z1-z0)/step);
   for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
    let x=x0+i/m*(x1-x0),z=z0+j/n*(z1-z0);b.push(x,height(x,z),z);
    let k=j*(m+1)+i;if(i*j)idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
   }
   add(scene,geom(b,idx),wet);
   box(scene,[(x0+x1)/2,-.016,(z0+z1)/2],x1-x0,.018,z1-z0,water)
 }
 const x0=gx-gw/2,x1=gx+gw/2,z0=gz-gl/2,z1=gz+gl/2;
 ground(-6,x0,-6,6,.082);ground(x1,6,-6,6,.082);ground(x0,x1,-6,z0,.08);ground(x0,x1,z1,6,.08);
 ground(-45,-6,-45,45,.64);ground(6,45,-45,45,.64);ground(-6,6,-45,-6,.48);ground(-6,6,6,45,.48);
 for(let s of [-1,1]){
   box(scene,[gx+s*(gw/2+.024),-.185,gz],.054,.419,gl+.05,edge);
   box(scene,[gx,-.185,gz+s*(gl/2+.022)],gw,.418,.05,edge);
 }
 box(scene,[gx,-.37,gz],gw,.06,gl,edge);
 function rubble(x,y,z,d,c,stretch=1){const m=add(scene,cached('rock',()=>new T.DodecahedronGeometry(1,0)),c,new V(x,y,z));m.scale.set(d,d*(.55+r()*.5),d*stretch);m.rotation.y=r()*6;return m}
 for(let j=0;j<350;j++){
  const a=r(),b=r(),s=j%2?1:-1;
  if(j<155)rubble(gx+(a-.5)*gw,-.336,gz+(b-.5)*gl,.015+.055*r(),r()<.6?edge:rock);
  else if(j<277)rubble(gx+s*gw/2,.004,gz+(b-.5)*gl,.014+.045*r(),edge);
  else rubble(gx+(a-.5)*gw,.006,gz+s*gl/2,.016+.035*r(),edge);
 }
 for(let j=0;j<260;j++){
   let a=(r()-.5)*.71,b=(r()-.5)*1.94,h=.275*Math.max(0,1-(a/.39)**2-(b/1.07)**2);
   rubble(.997+a,h*.89-.018,gz+b,.04+.09*r(),r()<.9?edge:rock,1.16)
 }
 const shovel=group(scene,new V(1.03,.32,-.383));shovel.rotation.y=-.14;shovel.rotation.x=.075;
 rod(shovel,[0,0,-.39],[0,0,.302],.018,wood);
 for(const s of [-1,1])rod(shovel,[0,0,-.354],[.084*s,0,-.515],.014,metal);
 rod(shovel,[-.088,0,-.514],[.088,0,-.514],.021,wood);
 rod(shovel,[0,0,.21],[0,0,.361],.024,metal);
 box(shovel,[0,0,.409],.212,.014,.232,metal);ball(shovel,[0,0,.51],.107,.009,.091,metal);
 function marker(x,z,h,w,c,angle=0,pair=false){
   let base=group(scene,new V(x,height(x,z)-.024,z));base.rotation.y=angle;
   box(base,[0,h*.46,0],w,h,.122,c);
   box(base,[0,.054,0],w+.146,.112,.295,c);
   box(base,[0,h*.958,0],w-.029,.027,.105,c);
   if(pair){
    box(base,[0,.125,0],w+.064,.045,.187,stone);
    for(const s of [-1,1])box(base,[s*(w/2-.029),h*.556,.061],.003,h*.65,.002,lightStone);
    for(const t of [.234,.876])box(base,[0,h*t,.061],w-.058,.003,.002,lightStone);
   }
 }
 marker(1.49,-2.36,.868,.468,marble,-.08,true);marker(2.31,-2.36,.868,.468,marble,-.08,true);
 for(let i=-13;i<=13;i++)for(let j=-10;j<=12;j++){
   let x=i*1.82+.28*r(),z=j*2.57+.4*r();
   if(Math.abs(x)<1.48||Math.hypot(x,z)<4.91||r()<.15)continue;
   const h=.39+r()*.61;
   marker(x,z,h,.32+.23*r(),r()<.4?lightStone:stone,.21*(r()-.5));
 }
 const straw=[[],[]];
 for(let j=0;j<1500;j++){
   let x=r()*32-16,z=r()*32-16,h=height(x,z)-.012;
   if(Math.abs(x)<1.62||h<-.014)continue;
   const b=straw[j%2],a=.045+r()*.14;
   for(let i=0;i<12;i++){
     let t=r()*6.28,c=Math.cos(t),s=Math.sin(t),l=a*r(),v=.045*r();
     b.push(x+c*v,h,z+s*v,x+c*v+.008,h,z+s*v+.005,x+c*l+.037,h+.027+a*r(),z+s*l)
   }
 }
 add(scene,geom(straw[0]),grass);add(scene,geom(straw[1]),reed);
 for(let j=0;j<280;j++){
   const x=r()*10-5,z=r()*9-5;if(Math.abs(x)<1.35&&Math.abs(z)<1.6)continue;
   rubble(x,height(x,z)-.009,z,.011+.046*r(),rock);
 }
 // Flatten world-space triangles. A separate object flag allows numerical ray tests.
 scene.updateMatrixWorld(true);
 const nmat=new T.Matrix3();
 scene.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,pos=g.attributes.position,nor=g.attributes.normal,I=g.index&&g.index.array;
   let cur=m;while(cur.parent&&cur!==man)cur=cur.parent;
   nmat.getNormalMatrix(m.matrixWorld);
   const vv=[],nn=[];
   for(let i=0;i<pos.count;i++){
    vv.push(new V().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld));
    nn.push(new V().fromBufferAttribute(nor,i).applyMatrix3(nmat).normalize());
   }
   for(let k=0;k<(I?I.length:pos.count);k+=3){
    let a=I?I[k]:k,b=I?I[k+1]:k+1,c=I?I[k+2]:k+2;
    let v=vv[a],u=vv[b].clone().sub(v),w=vv[c].clone().sub(v);
    if(u.clone().cross(w).lengthSq()<1e-21)continue;
    items.push([v.x,v.y,v.z,u.x,u.y,u.z,w.x,w.y,w.z,...nn[a].toArray(),...nn[b].toArray(),...nn[c].toArray(),m.userData.m,cur===man?1:0]);
   }
 });
 return {items,paints}
}
if(typeof module!=='undefined')module.exports=world;
