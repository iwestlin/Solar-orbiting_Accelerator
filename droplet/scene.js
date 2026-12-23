'use strict';
// Both the observer and the mirror see this same directional radiance field.
// Values here are display-referred, including the atmosphere and the solar halo.
const environment = `
uniform sampler2D galaxy;
uniform sampler2D noiseMap;
uniform int locationId;
uniform mat3 galactic;
uniform vec3 planetAxis, sunDir;
const float PI = 3.14159265;
float sq(float x) {return x*x;}
vec2 spherical(vec3 d) {
  return vec2(.5 + atan(d.z,d.x)/(2.*PI), .5 + asin(clamp(d.y,-1.,1.))/PI);
}
float noise(vec2 p) {
  vec2 f=fract(p);
  return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
vec3 random3(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xxy+h.yzz)*h.zyx);
}
vec3 stars(vec2 p,float cells,float density,float power,float size) {
  vec2 q=p*cells;
  vec3 h=random3(floor(q));
  vec2 v=fract(q)-.14-.72*h.xy;
  float l=pow(h.z,7.);
  float r2=dot(v,v)/sq(size*cells);
  float light=exp(-r2/(.26+.58*l))+.046*l*exp(-r2*.06);
  return step(1.-density,h.z)*light*power*(.32+l)*mix(vec3(.53,.73,1.),vec3(1.,.89,.74),h.x);
}
vec3 space(vec3 d) {
  vec3 g=galactic*d;
  vec2 uv=spherical(g);
  // Avoid a false low-resolution stripe where the longitude wraps.
  vec3 m=texture2D(galaxy,uv,abs(uv.x-.5)>.49?-14.:-.65).rgb;
  vec3 sky=vec3(.005,.012,.026)+pow(m,vec3(1.78))*vec3(1.14,1.54,2.28);
  sky+=pow(m,vec3(2.6))*vec3(1.2,1.05,.8);
  vec2 p=spherical(d)*vec2(2.*PI,PI);
  float f=clamp(length(fwidth(d))*.48,.00038,.005);
  sky+=stars(p,108.,.59,.69,max(.00052,f))*.00052/max(.00052,f)
      +stars(p,41.,.53,1.15,max(.00084,f))*.00084/max(.00084,f)
      +stars(p,13.,.36,2.6,max(.00136,f))*.00136/max(.00136,f);
  return sky;
}
float clouds(vec3 normal) {
  vec2 p=vec2(atan(normal.x,normal.y),asin(normal.z))*vec2(71.,81.);
  p+=1.4*vec2(noise(p*.42),noise(p*.47+29.));
  mat2 rot=mat2(1.67,-1.21,1.21,1.67);
  float a=.5, v=0.;
  for(int i=0;i<9;i++) {
    v+=noise(p)*a;
    p=rot*p+14.53;
    a*=.535;
  }
  return smoothstep(.37,.76,v);
}
vec3 orbit(vec3 d) {
  float h=dot(d,planetAxis)-.32;
  float width=clamp(fwidth(h),.0001,.012);
  float r=distance(d,sunDir);
  float day=exp(-r*1.86);
  vec3 c=vec3(0.);
  if(h<width) c=space(d);
  if(h>-width) {
    float t=dot(d,planetAxis);
    float b=sqrt(max(0.,t*t-.32*.32));
    vec3 n=normalize((t-b)*d-planetAxis);
    float cloud=clouds(n);
    float light=clamp(dot(n,sunDir)*1.9+.48,0.,1.);
    vec3 land=mix(vec3(.018,.054,.108),vec3(.76,.85,.96),cloud*cloud);
    vec3 surface=vec3(.003,.009,.019)+land*(.18+.82*light)*(.48+day*.79);
    surface+=vec3(.17,.43,.87)*exp(-b*6.)*(.34+light);
    c=mix(c,surface,smoothstep(-width,width,h));
  }
  float air=abs(h);
  c+=vec3(.075,.27,.64)*exp(-air*26.)*(.28+.87*day);
  c+=vec3(.23,.59,1.)*exp(-air*139.)*(.22+.73*day);
  c+=vec3(.72,.91,1.)*exp(-air/max(.002,width))*(.41+day);
  c+=vec3(.54,.78,1.)*(1.45/(1.+sq(r/.019))+.53*exp(-r*9.)+.12*exp(-r*3.));
  c+=vec3(1.,.97,.89)*2.2*exp(-sq(r/.008));
  return c;
}
// Antialias the widths of the lamps and ribs in angular space. The
// reflected field is compressed close to the silhouette of the probe.
float strip(float x,float halfWidth,float pixel) {
  return (1.-smoothstep(halfWidth-pixel,halfWidth+pixel,abs(x)))
         *min(1.,2.*halfWidth/pixel);
}
vec3 cabin(vec3 d) {
  // A spherical bay with a large, recessed observation window.
  float angle=acos(clamp(-d.z,-1.,1.));
  float azimuth=atan(d.y,d.x);
  float panel=azimuth*8./PI;
  float rib=fract(panel+.5)-.5;
  float w=clamp(.65*fwidth(angle),.0003,.08);
  float v=clamp(.65*fwidth(panel),.0007,.26);
  float altitude=abs(asin(clamp(d.y,-1.,1.)));
  float y=clamp(.65*fwidth(altitude),.0004,.06);
  float value=random3(vec2(floor(panel+.5),23.)).x;
  vec3 wall=vec3(.105,.142,.18)*(.65+.4*value+.5*abs(d.y));
  wall*=1.-.8*strip(rib,.022,v);
  wall+=vec3(.19,.23,.27)*strip(abs(rib)-.031,.004,v);
  wall+=vec3(.49,.64,.79)*strip(abs(rib)-.069,.011,v)*strip(angle-1.29,.47,w);
  float seam=abs(fract(angle*3.5+.45)-.5);
  wall*=1.-.6*strip(seam,.024,w*3.5);
  vec3 lamp=vec3(.67,.85,1.);
  for(int i=0;i<2;i++) {
    float delta=altitude-(.42+.49*float(i));
    wall+=lamp*(.28*exp(-abs(delta)*18.)+.94*strip(delta,.04,y));
    wall+=lamp*.57*strip(delta-.064,.006,y);
  }
  wall+=vec3(.48,.63,.77)*strip(angle-2.55,.031,w);
  wall+=vec3(.55,.42,.3)*strip(angle-2.68,.011,w);
  wall+=vec3(.3,.35,.4)*strip(angle-2.91,.148,w);
  float edge=angle-.51;
  vec3 frame=vec3(.026,.037,.059)+vec3(.075,.093,.115)*strip(edge-.061,.026,w);
  frame+=lamp*(.92*strip(edge-.033,.006,w)+.18*exp(-abs(edge-.033)*54.));
  frame+=vec3(.51,.62,.7)*strip(edge-.083,.004,w);
  frame+=vec3(.91,.56,.26)*strip(edge-.11,.003,w);
  wall=mix(frame,wall,smoothstep(.128-w,.128+w,edge));
  if(edge<w) wall=mix(space(d),wall,smoothstep(-w,w,edge));
  return wall;
}
vec3 environment(vec3 d) {
  if(locationId==0) return orbit(d);
  if(locationId==1) return space(d);
  return cabin(d);
}
`;
const skyVertex = `
varying vec3 ray;
uniform mat4 inverseProjection;
void main(){
  gl_Position=vec4(position.xy,1.,1.);
  ray=(inverseProjection*gl_Position).xyz;
}`;
const skyFragment = environment + `
varying vec3 ray;
void main(){gl_FragColor=vec4(environment(normalize(ray)),1.);}
`;
const mirrorVertex = `
varying vec3 incident, surfaceNormal;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  incident=p.xyz;
  surfaceNormal=normalMatrix*normal;
  gl_Position=projectionMatrix*p;
}`;
const mirrorFragment = environment + `
varying vec3 incident, surfaceNormal;
void main(){
  vec3 reflected=reflect(normalize(incident),normalize(surfaceNormal));
  gl_FragColor=vec4(environment(reflected),1.);
}`;

// A surface of revolution about X. Parameter u is sqrt(axial fraction) so
// the round pole has a regular tangent. Use analytic normals at both ends.
function makeDroplet(){
  const vertices=[],normals=[],indices=[];
  const rows=320, segments=384, length=3.5, scale=2.03;
  for(let i=0;i<=rows;i++){
    const u=i/rows, t=u*u;
    const x=length*(t-.5),r=scale*u*(1-t)*(1-.44*t);
    const dx=2*length*u,dr=scale*(1-4.32*t+2.2*t*t);
    const norm=Math.hypot(dx,dr);
    for(let j=0;j<segments;j++){
      const theta=j*2*Math.PI/segments,c=Math.cos(theta),s=Math.sin(theta);
      vertices.push(x,r*c,r*s);
      normals.push(-dr/norm,dx*c/norm,dx*s/norm);
      if(i<rows){
        const p=i*segments+j,q=i*segments+(j+1)%segments;
        indices.push(p,q,p+segments,q,q+segments,p+segments);
      }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  shape.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  shape.setIndex(indices);
  return shape;
}
