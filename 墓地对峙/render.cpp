// Offline CPU renderer. The geometry and camera are produced by Three.js (export.js).
#include <cmath>
#include <vector>
#include <fstream>
#include <iostream>
#include <atomic>
#include <algorithm>
#include <thread>
#include <cstdint>
#include <string>
using namespace std;
const float INF=1e8f;
float sat(float a){return max(0.f,min(1.f,a));}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
struct V {
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator-()const{return{-x,-y,-z};}
 V operator*(float k)const{return{x*k,y*k,z*k};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrtf(max(1.e-26f,dot(*this))));}
 float operator[](int i)const{return i==0?x:i==1?y:z;}
};
istream& operator>>(istream&i,V&v){return i>>v.x>>v.y>>v.z;}
V mix(V a,V b,float t){return a+(b-a)*sat(t);}
V mirror(V d,V n){return d-n*(2*d.dot(n));}
struct Tri{V a,e,f,na,nb,nc;float id,man;float key(int k)const{return a[k]+(e[k]+f[k])/3;}};
struct Mat{V c;float kind;};
struct Sphere{V p;float r;float uv[6];}S[3];
vector<Tri>tris;
vector<Mat>paints;
struct Box{
 V lo={INF,INF,INF},hi={-INF,-INF,-INF};
 int left=0,right=0,first=0,last=0;
 void add(V v){lo={min(lo.x,v.x),min(lo.y,v.y),min(lo.z,v.z)};hi={max(hi.x,v.x),max(hi.y,v.y),max(hi.z,v.z)};}
 bool hit(V o,V iv,float far)const{
  V a=(lo-o)*iv,b=(hi-o)*iv;
  return max(max(.00015f,min(a.x,b.x)),max(min(a.y,b.y),min(a.z,b.z)))<=min(min(far,max(a.x,b.x)),min(max(a.y,b.y),max(a.z,b.z)));
 }
};
vector<Box> tree;
int build(int i,int j){
 int k=tree.size();tree.emplace_back();Box b;
 for(int s=i;s<j;s++){auto&t=tris[s];b.add(t.a);b.add(t.a+t.e);b.add(t.a+t.f);}
 if(j-i<=6)b.first=i,b.last=j;
 else{
  V d=b.hi-b.lo;int ax=d.y>d.x?1:0;if(d.z>d[ax])ax=2;
  int h=(i+j)/2;nth_element(tris.begin()+i,tris.begin()+h,tris.begin()+j,[ax](const Tri&a,const Tri&b){return a.key(ax)<b.key(ax);});
  b.left=build(i,h);b.right=build(h,j);
 }
 tree[k]=b;return k;
}
struct Hit{float t=INF,u=0,v=0;int id=-1;};
Hit intersect(V o,V d,float end=INF,bool any=false){
 V iv={1/(d.x+1e-22f),1/(d.y+1e-22f),1/(d.z+1e-22f)};
 Hit h;h.t=end;
 int q[80]={0},top=1;
 while(top){
  auto&b=tree[q[--top]];if(!b.hit(o,iv,h.t))continue;
  if(b.last==0){q[top++]=b.left;q[top++]=b.right;continue;}
  for(int j=b.first;j<b.last;j++){
   auto&t=tris[j];V p=d.cross(t.f);float a=t.e.dot(p);if(fabsf(a)<1e-13f)continue;
   V s=o-t.a;float u=s.dot(p)/a;if(u<0||u>1)continue;
   V w=s.cross(t.e);float v=d.dot(w)/a;if(v<0||v+u>1)continue;
   float l=t.f.dot(w)/a;
   if(l>.00015f&&l<h.t){h={l,u,v,j};if(any)return h;}
  }
 }
 return h;
}
int sphereHit(V o,V d,float&limit){
 int ret=-1;
 for(int j=0;j<3;j++){
  const auto&s=S[j];V b=s.p-o;float a=b.dot(d),k=s.r*s.r-(b-d*a).dot(b-d*a);
  if(k<=0)continue;float t=a-sqrtf(k);if(t>.0001f&&t<limit){limit=t;ret=j;}
 }
 return ret;
}
unsigned hash32(unsigned h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;return h^(h>>16);}
thread_local unsigned state=1;
float rnd(){state^=state<<13;state^=state>>17;state^=state<<5;return (state>>8)*(1.f/16777216);}
float hash2(int x,int y){return (hash32(uint32_t(x)*15823u+uint32_t(y)*74377u)>>8)*(1.f/16777216);}
float noise(float x,float y){
 int i=floorf(x),j=floorf(y);float a=smooth(x-i),b=smooth(y-j);
 return (1-b)*((1-a)*hash2(i,j)+a*hash2(i+1,j))+b*((1-a)*hash2(i,j+1)+a*hash2(i+1,j+1));
}
float fbm(float x,float y){
 float f=0,w=.52f;for(int i=0;i<5;i++){f+=w*noise(x,y);float a=x;x=1.77f*x-1.24f*y+9;y=1.24f*a+1.77f*y-2;w*=.5f;}return f;
}
const V pale={206,197,182},night={15,27,51},az={64,87,119},fog={135,147,164};
V sky(V d){
 float a=atan2f(d.x,-d.z),h=d.y,e=sat(.5f-.5f*d.z);
 float ridge=.011f+.053f*fbm(a*4,1.4f)+.016f*fbm(a*27,-2);
 if(h<ridge){
   float hill=.009f+.026f*fbm(a*8,22)+.003f*noise(a*111,2);
   V land=mix({54,62,76},{112,122,142},.49f+.2f*e+.4f*fbm(a*5,h*109));
   if(h<hill)land=land*.78f;
   return mix({84,83,85},land,smooth((h+.052f)*17));
 }
 float glow=powf(e,4);
 V hor=mix({166,171,186},{255,212,164},glow);
 V zen=mix({9,19,40},{66,89,123},e*e);
 V c=mix(zen,hor,expf(-h*(6.3f-2.4f*e)));
 c=c+V{36,30,27}*expf(-fabsf(h-.07f)*14)*glow;
 float x=d.x/(h+.08f),z=d.z/(h+.08f),cl=fbm(x*1.35f+15,z*3.3f);
 float veil=smooth((cl-.335f)*3.4f);
 c=mix(c,mix({53,67,89},{163,163,171},expf(-h*3.7f)),veil*(.23f+.42f*e));
 c=c+V{41,28,23}*(glow*expf(-h*6)*smooth((.5f-cl)*12));
 if(h>.12f&&e<.73f){
  float u=a*122,v=asinf(min(1.f,h))*122;int i=floorf(u),j=floorf(v);
  float f=hash2(i,j);if(f>.986f){
   float dx=u-i-.2f-.6f*hash2(j,29+i),dy=v-j-.2f-.6f*hash2(i,19+j);
   c=c+V{161,169,185}*(expf(-52*(dx*dx+dy*dy))*sat(h*2)*(1-e)*(1-veil*.55f));
  }
 }
 return c;
}
V haze(V c,float t,V d){
 return mix(c,mix(fog,pale,sat(-d.z)*.42f),1-expf(-max(0.f,t-4)*.023f));
}
V sampleDir(V n){
 float a=rnd()*6.2831853f,y=rnd()*2-1,w=sqrtf(max(0.f,1-y*y));
 return (n+V{w*cosf(a),y,w*sinf(a)}).unit();
}
const V sun=V{-.33f,.28f,-.95f}.unit();
V shade(Hit h,V p,V d,int depth);
V trace(V o,V d,int depth=0){
 if(depth>6)return {66,76,92};
 float lim=INF;int k=sphereHit(o,d,lim);
 Hit h=intersect(o,d,lim);
 if(h.id>=0)return haze(shade(h,o+d*h.t,d,depth),h.t,d);
 if(k<0)return sky(d);
 V p=o+d*lim,n=(p-S[k].p).unit(),r=mirror(d,n).unit();
 return mix(trace(p+n*.00025f,r,depth+1),fog,lim*.0014f);
}
V shade(Hit h,V p,V d,int depth){
 const auto&t=tris[h.id];auto m=paints[int(t.id)];int k=m.kind;
 V n=(t.na*(1-h.u-h.v)+t.nb*h.u+t.nc*h.v).unit();
 if(n.dot(d)>0)n=-n;
 float u=p.x+.57f*p.y,v=p.z-.81f*p.y;
 float blot=fbm(u*5,v*5),detail=noise(u*135,v*135);
 if(k==4){
   float a=noise(p.x*6,p.z*43)-.5f,b=noise(p.x*10,p.z*92)-.5f;
   V dir=mirror(d,V{.014f*b,1,.036f*a+.017f*b}.unit());
   return mix({59,55,51},trace(p+V{0,.0003f,0},dir,depth+1),.24f+.71f*powf(sat(1+d.y),2.5f));
 }
 float rough=k==3?.26f:k==2?.32f:k==7?.11f:k==1?.038f:.022f;
 n=(n+V{detail-.5f,noise(u*93+77,v*88)-.5f,noise(u*111,v*125)-.5f}*rough).unit();
 V al=m.c;float grain=.8f+.36f*blot+.15f*(detail-.5f);
 if(k==3||k==2)grain=.55f+.78f*blot+.35f*(detail-.5f);
 if(k==7){
   float mud=smooth((fbm(u*19,v*15)-.55f)*7)*(.32f+.55f*sat(.89f-p.y));
   al=mix(al,{126,98,74},mud);
 }
 if(k==1){grain=.88f+.16f*blot+.15f*(detail-.5f);if(p.y<.115f)grain*=.8f;}
 if(k==9)grain*=.65f+.48f*detail;
 V orig=p+n*.00095f;
 float ao=1;
 if(h.t<24){
   Hit a=intersect(orig,sampleDir(n),.75f);
   if(a.id>=0)ao=1-.53f*(1-a.t/.75f);
 }
 float direct=sat(n.dot(sun));
 if(direct>0&&intersect(orig,sun,15,true).id>=0)direct=0;
 V light=mix({.32f,.288f,.281f},{.86f,.975f,1.17f},n.y*.5f+.5f)*ao;
 light=light+V{.87f,.665f,.426f}*direct;
 V c=al*light*grain;
 float f=powf(sat(1+n.dot(d)),3);V r=mirror(d,n);
 float shine=(k==1?.26f:k==3?.52f:k==6?.52f:k==7?.13f:k==8?.075f:k==9?.18f:.025f);
 if(k==3)shine*=smooth((.024f-p.y)*43);
 float spec=powf(sat(r.dot(sun)),k==3?60:19);
 c=c+V{237,208,176}*(shine*spec*ao)+V{130,163,204}*(shine*(f+.16f)*ao*sat(1+r.y));
 if(k==8)c=c+V{17,8,6}*ao;
 return c;
}
V eye,rightV,upV,forwardV;float sy;
V ray(float x,float y){return(forwardV+rightV*((x-.5f)*sy*32/9)+upV*((.5f-y)*2*sy)).unit();}
void load(string camera){
 static_assert(sizeof(Tri)==80,"layout");
 ifstream file("scene.bin",ios::binary);float dims[2];file.read((char*)dims,8);if(!file)throw runtime_error("Run node export.js");
 paints.resize(int(dims[1]));tris.resize(int(dims[0]));
 file.read((char*)paints.data(),paints.size()*sizeof(Mat));file.read((char*)tris.data(),tris.size()*sizeof(Tri));
 if(!file)throw runtime_error("geometry");build(0,tris.size());
 ifstream cam(camera);cam>>eye>>rightV>>upV>>forwardV>>sy;
 for(auto&s:S){cam>>s.p>>s.r;for(auto&v:s.uv)cam>>v;}
 if(!cam)throw runtime_error("camera");
}
// Verify the true center and extent of each reflected silhouette with the same mesh intersection routine.
int actorAt(float x,float y){
 V d=ray(x,y);float l=INF;int i=sphereHit(eye,d,l);
 if(i<0||intersect(eye,d,l,true).id>=0)return -1;
 V p=eye+d*l,n=(p-S[i].p).unit();V r=mirror(d,n).unit();l=INF;
 p=p+n*.00025f;sphereHit(p,r,l);Hit a=intersect(p,r,l);
 return a.id>=0&&tris[a.id].man?i:-1;
}
struct Window{float x=.5f,y=.5f,span=1;};
Window crop(int k,bool report){
 float x=S[k].uv[2],y=S[k].uv[3];
 float x0=1,x1=0,y0=1,y1=0;int count=0;
 for(int i=-95;i<=95;i++)for(int j=-125;j<=125;j++){
   float a=x+i*.0004f,b=y+j*.00055f;
   if(actorAt(a,b)==k){x0=min(x0,a);x1=max(x1,a);y0=min(y0,b);y1=max(y1,b);count++;}
 }
 if(report)cerr<<"Sphere "<<k+1<<" actor hits "<<count<<" bounds "<<x0<<","<<y0<<" to "<<x1<<","<<y1<<"; height "<<(y1-y0)*100<<"%\n";
 if(!count)throw runtime_error("reflection missing");
 return {(x0+x1)/2,(y0+y1)/2,max(y1-y0,.02f)*1.42f};
}
#include "brush.h"
int main(int argc,char**argv){
 if(argc<3)return 1;
 load(argv[1]);int mode=atoi(argv[2]);
 if(mode==-1){for(int k=0;k<3;k++)crop(k,true);return 0;}
 if(argc<7)return 1;
 int w=atoi(argv[3]),h=atoi(argv[4]),ss=atoi(argv[5]);Window region;if(mode)region=crop(mode-1,true);
 vector<unsigned char> rgb(w*h*3);atomic<int>next{0};vector<thread> pool;
 for(int t=0;t<min(8u,max(1u,thread::hardware_concurrency()));t++)pool.emplace_back([&](){
   for(;;){
    int y=next++;if(y>=h)break;
    for(int x=0;x<w;x++){
     state=hash32(x+w*y+1)|1u;
     V c={};for(int a=0;a<ss;a++)for(int b=0;b<ss;b++){
       float dx=(x+(a+rnd())/ss-w*.5f)/h,dy=(y+(b+rnd())/ss-h*.5f)/h;
       c=c+trace(eye,ray(region.x+dx*region.span*9/16,region.y+dy*region.span));
     }
     float u=float(x)/w-.5f,v=float(y)/h-.5f;
     c=c*((1-.39f*(u*u+v*v))/(ss*ss));
     float grain=(rnd()+rnd()-1)*3.4f;
     for(int j=0;j<3;j++)rgb[3*(y*w+x)+j]=max(0.f,min(255.f,1.048f*c[j]-2.8f+grain));
    }
   }
 });
 for(auto&t:pool)t.join();
if(argc>7&&string(argv[7])=="oil")paintFrame(rgb,w,h);
 ofstream f(argv[6],ios::binary);f<<"P6\n"<<w<<" "<<h<<"\n255\n";f.write((char*)rgb.data(),rgb.size());return !f;
}
