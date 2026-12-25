// Optional painterly integrator: deposit pigment along local isophotes, then
// restore fine edges with a smaller bristle. Only uses this camera's ray samples.
void paintFrame(vector<unsigned char>& rgb,int w,int h){
 vector<V> samples(w*h),canvas(w*h);
 auto pixel=[&](int x,int y){return max(0,min(w-1,x))+w*max(0,min(h-1,y));};
 for(int i=0;i<w*h;i++){
   V c={float(rgb[i*3]),float(rgb[i*3+1]),float(rgb[i*3+2])};
   float l=c.dot({.24,.65,.11});
   c=V{l,l,l}+(c-V{l,l,l})*1.18;
   samples[i]=canvas[i]=c*.98f+mix({-2,1,6},{10,4,-3},l/195.f);
 }
 state=601;
 auto lum=[&](int x,int y){return samples[pixel(x,y)].dot({.27,.59,.14});};
 for(int pass=0;pass<3;pass++){
   const int r=pass==0?8:pass==1?4:2;
   const int trials=(int)(1.2f*w*h/(r*r));
   for(int j=0;j<trials;j++){
     int x=int(w*rnd()),y=int(h*rnd()),k=pixel(x,y);
     V base=samples[k],delta=base-canvas[k];
     if(pass>0&&delta.dot(delta)<(pass==1?145.f:55.f)&&rnd()>.16)continue;
     float gx=lum(x+r,y)-lum(x-r,y),gy=lum(x,y+r)-lum(x,y-r);
     float theta=1.4f*(noise(.008f*x,.011f*y)-.5f)+.25f*(rnd()-.5f);
     if(gx*gx+gy*gy>80)theta=atan2f(gx,-gy)+.24f*(rnd()-.5f);
     const float cs=cosf(theta),sn=sinf(theta),length=(2.1f+2.9f*rnd())*r,width=(.55f+.59f*rnd())*r;
     const int rx=1+int(fabsf(cs)*length+width),ry=1+int(fabsf(sn)*length+width);
     const float bend=(rnd()-.5f)*.58f, tone=(rnd()-.5f)*9;
     const V tint=base+V{tone+3*rnd(),tone,tone-3*rnd()};
     for(int yy=max(0,y-ry);yy<=min(h-1,y+ry);yy++)for(int xx=max(0,x-rx);xx<=min(w-1,x+rx);xx++){
       float a=((xx-x)*cs+(yy-y)*sn)/length;if(fabsf(a)>1)continue;
       float b=(-(xx-x)*sn+(yy-y)*cs)/width-bend*a*a;
       float m=1.f-a*a-b*b;if(m<=0)continue;
       int to=pixel(xx,yy);V diff=samples[to]-base;
       float dist=diff.dot(diff);
       float bristle=noise(53.7f+b*width*.87f,31.4f+.77f*a+j%37);
       float opacity=smooth(m*3.7f)*(.36f+.52f*bristle)/(1.f+dist/(pass==0?1550.f:680.f));
       float glint=(bristle-.5f)*12.f+5.5f*b;
       canvas[to]=mix(canvas[to],tint+V{glint,glint,glint},opacity);
     }
   }
 }
 for(int i=0;i<w*h;i++){
   V e=samples[i]-canvas[i];
   V c=mix(canvas[i],samples[i],.10f+.61f*smooth(e.dot(e)/1400));
   float linen=(rnd()+rnd()-1)*3.f+1.19f*sinf((i%w)*2.5f)*sinf((i/w)*2.4f);
   for(int j=0;j<3;j++)rgb[3*i+j]=max(0.f,min(255.f,c[j]+linen));
 }
}
