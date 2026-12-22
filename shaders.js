// Coordinates in metres near the coil. In the overview one unit is the orbit radius.
const common = `
uniform sampler2D galaxy;
uniform mat3 galactic;
uniform float pixelAngle;
uniform vec3 sunlight;
const float PI=3.14159265359;
const vec3 ice=vec3(.64,.80,1.);
const vec3 warm=vec3(1.,.82,.59);
vec2 sphere(vec3 d){
  return vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
}
vec3 haze(vec3 d,float bias){
  vec2 uv=sphere(galactic*d);
  vec3 v=texture2D(galaxy,uv,bias).rgb;
  return v*vec3(.74,.91,1.19);
}
vec3 hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yxz+33.33);
  return fract((p3.xxy+p3.yzz)*p3.zyx);
}
vec3 stars(vec2 p,float freq,float density,float gain,float width){
  vec2 coord=p*freq;
  vec3 h=hash(floor(coord));
  vec2 dif=fract(coord)-(.18+.64*h.xy);
  float r2=dot(dif,dif);
  float r=width*freq;
  float lum=pow(h.z,9.);
  float v=r*r*(.21+.6*lum);
  float light=exp(-r2/v)+.054*lum*exp(-r2/(v*12.));
  return (h.z>1.-density?1.:0.)*light*gain*(.25+lum)*mix(vec3(.55,.76,1.),vec3(1.,.88,.73),h.x);
}
float sq(float x){return x*x;}
float gauss(float a,float b){return exp(-sq(a/b));}
`;
const skyVertex=`
uniform mat4 invProj;
uniform mat4 orientation;
varying vec3 direction;
void main(){
  gl_Position=vec4(position.xy,1.,1.);
  direction=mat3(orientation)*(invProj*vec4(position.xy,1.,1.)).xyz;
}
`;
const skyFragment=common+`
uniform float overview;
uniform float solarRadius;
uniform vec3 rightDir;
uniform vec3 upDir;
varying vec3 direction;
void main(){
  vec3 d=normalize(direction);
  vec3 neb=haze(d,-.6);
  vec3 sky=vec3(.009,.016,.029)+neb*vec3(.39,.45,.53)+neb*neb*.42;
  vec2 p=sphere(d)*vec2(6.2831853,3.14159265);
  float w=max(.0006,pixelAngle*.59);
  sky+=stars(p,105.,.51,.82,w)+stars(p,46.,.41,1.33,w*1.35)+stars(p,14.,.27,2.15,w*2.);
  sky*=mix(1.,.69,overview);
  vec3 delta=d-sunlight;
  float r=length(delta);
  float x=abs(dot(delta,rightDir)), y=abs(dot(delta,upDir));
  float radiance=1.-smoothstep(max(0.,solarRadius-.45*pixelAngle),solarRadius+.45*pixelAngle,r);
  float l=mix(1.,.68,overview);
  r/=l; x/=l; y/=l;
  // Optical bloom and diffraction are independent of the physical photosphere.
  float glow=.76/(1.+sq(r/.010))+.27*exp(-r*16.)+.095*exp(-r*4.);
  float ray=gauss(y,.0006+.001*x)*exp(-13.*x)*.57+gauss(x,.00085)*exp(-55.*y)*.37;
  float a=atan(dot(delta,rightDir),dot(delta,upDir));
  float spikes=pow(abs(cos(a*4.+.33)),74.)*.46*exp(-r*55.);
  sky+=vec3(1.,.68,.36)*glow+vec3(1.,.85,.65)*(ray+spikes+1.45*gauss(r,.0058));
  sky+=vec3(1.8,1.77,1.6)*radiance;
  gl_FragColor=vec4(sky,1.);
}
`;
const ringVertex=`
varying vec3 worldPos;
#ifdef ARRAY_VIEW
uniform float metresToScene;
varying vec3 localEye;
varying vec2 turn;
#endif
void main(){
  worldPos=position;
#ifdef ARRAY_VIEW
  // +X points toward the Sun, +Z along the tangent at each station.
  vec3 radial=instanceMatrix[0].xyz;
  vec3 tangent=instanceMatrix[2].xyz;
  vec3 eye=cameraPosition-instanceMatrix[3].xyz;
  localEye=vec3(dot(eye,radial),eye.y,dot(eye,tangent))/metresToScene;
  turn=vec2(radial.x,tangent.x);
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*metresToScene,1.);
#else
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#endif
}
`;
const ringFragment=common+`
varying vec3 worldPos;
#ifdef ARRAY_VIEW
varying vec3 localEye;
varying vec2 turn;
#endif
float band(float x,float pos,float width){return gauss(x-pos,width);}
float micro(float x){return fract(sin(x)*4375.123);}
void main(){
  vec3 p=worldPos;
  vec3 radial=vec3(normalize(p.xy),0.);
  vec3 n=normalize(p-75.*radial);
#ifdef ARRAY_VIEW
  vec3 v=normalize(localEye-p);
  vec3 source=vec3(1.,0.,0.);
#else
  vec3 v=normalize(cameraPosition-p);
  vec3 source=sunlight;
#endif
  vec3 refl=reflect(-v,n);
  vec3 tangent=vec3(-radial.y,radial.x,0.);
  float u=atan(radial.y,radial.x);
  float t=atan(n.z,dot(n,radial));
  float facing=max(0.,dot(n,v));
  float sun=dot(n,source);
  float front=clamp(.5+.5*sun,0.,1.);
  float edge=pow(1.-facing,3.);
  float longitude=dot(refl,radial);
  float az=atan(refl.z,longitude);
  // Polished metal, with narrow anisotropic highlights along the circumference.
  float b=sin(az+.38+.17*dot(refl,tangent)+.09*sin(3.*u));
  float c=sin(az-.83+.23*cos(u+.3));
  float phase=.5+.5*cos(u-1.);
  float strand=.5+.5*sin(310.*t+.8*sin(22.*t));
  vec3 metal=vec3(.022,.031,.047);
  vec3 skyRay=refl;
#ifdef ARRAY_VIEW
  skyRay.xz=mat2(turn.x,-turn.y,turn.y,turn.x)*refl.xz;
#endif
  vec3 dust=haze(skyRay,1.1);
  metal+=dust*vec3(.51,.61,.78)+dust*dust*1.38;
  metal+=ice*(.10+.21*phase)*band(b,0.,.32);
  metal+=ice*(.52*band(b,0.,.069)+.25*band(b,.094,.012)+.1*band(b,-.139,.022))*(.24+phase*.86);
  metal+=vec3(.95,.97,1.)*band(b,-.028,.013)*(.34+.65*phase);
  metal+=vec3(.55,.68,.87)*(.3*band(c,.0,.13)+.53*band(c,.028,.018))*(1.-.68*phase);
  metal+=ice*.11*band(c,-.19,.034);
  float lightDir=dot(refl,source);
  float highlight=length(refl-source);
  float visibility=1.-smoothstep(0.,.32,-sun);
  metal+=warm*(.07*front+.27*pow(max(lightDir,0.),8.)+.09*max(sun,0.));
  metal+=warm*(1.7*band(highlight,0.,.092)+.26*band(highlight,0.,.34)+.96*band(highlight,0.,.027))*visibility;
  metal+=mix(ice,warm,front)*(.28+.46*front)*edge;
  // Dark interrupted reflection of the opposite wall inside the aperture.
  float bore=smoothstep(.15,.97,-dot(n,radial));
  float other=1.-smoothstep(.19,.39,abs(refl.z));
  metal*=1.-.62*bore*other;
  metal+=ice*.31*bore*band(abs(refl.z),.28,.034);
  // Specular star streaks and a fine circumferential brushing pattern.
  vec2 starplane=vec2(u*1.25+.4*sin(t),t*3.8);
  metal+=stars(starplane,9.,.65,1.2,.0029)+stars(starplane,19.,.7,.72,.003);
  float fine=micro(floor(t*1353.));
  metal*=.96+.022*strand+.056*fine;
  float panel=abs(fract((u/6.2831853+.5)*36.+.5)-.5);
  float thin=clamp(fwidth(panel)*.58,.001,.032);
  float seam=1.-smoothstep(.001,.001+thin,panel);
  metal*=1.-.34*seam;
  metal+=vec3(.076)*band(panel,.002+thin,.55*thin);
  float trim=abs(abs(t)-1.04);
  metal*=1.-.42*band(trim,0.,.009);
  metal+=ice*.23*band(trim,.017,.005);
  metal*=.77+.28*front;
  gl_FragColor=vec4(metal,1.);
}
`;
const pointsVertex=`
uniform float marker;
varying float depth;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  depth=clamp(3./(-p.z),.65,1.65);
  gl_Position=projectionMatrix*p;
  gl_PointSize=marker*depth;
}
`;
const pointsFragment=`
varying float depth;
void main(){
  float r=distance(gl_PointCoord,vec2(.5));
  float opacity=1.-smoothstep(.07,.5,r);
  gl_FragColor=vec4(mix(vec3(.76,.86,1.),vec3(1.,.82,.56),smoothstep(.9,1.35,depth)),opacity*.94);
}
`;
