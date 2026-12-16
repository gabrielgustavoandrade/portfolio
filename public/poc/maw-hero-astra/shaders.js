export const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*uv-1.,0.,1.);
}`

const common = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 screen,center,cam;
uniform float time, radius, phone;
const float PI=3.14159265, BC=2.59807621;
mat2 rot(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
float sq(float x){return x*x;}
float gauss(float x){return exp(-x*x);}
vec2 position(){return (uv-center)*screen/radius;}
`

export const scene = common+`
uniform highp sampler2D path;
uniform sampler2D atlas,milky,dayMap,nightMap,cloudMap,noiseMap,stars,ramp;
uniform vec2 planet;
uniform float earthSize;
float samplePath(float col,float row){
  return textureLod(path,vec2(col,(row+0.5)/514.),0.).r;
}

vec3 galaxy(vec2 q,vec4 rect, float gain){
  vec2 p=vec2(q.x,-q.y);
  vec2 uvAtlas=rect.xy+rect.zw*(p+.5);
  vec2 dx=dFdx(uvAtlas),dy=dFdy(uvAtlas);
  if(max(abs(p.x),abs(p.y))>.499) return vec3(0.);
  vec3 rgb=textureGrad(atlas,uvAtlas,dx*.57,dy*.57).rgb;
  return pow(rgb,vec3(1.27,1.23,1.07))*gain*(1.-smoothstep(.41,.505,length(q)));
}

float atmosphere=0.;
vec3 earth(vec3 sky,vec2 q){
  float d=length(q);
  if(d>1.14)return sky;
  vec3 sun=normalize(vec3(-.8,.46,-.41));
  if(phone>.5) sun=normalize(vec3(-.55,.86,-.46));
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
  float nl=dot(n,sun);
  float light=smoothstep(-.19,.42,nl);
  float glint=pow(max(dot(n,normalize(sun+vec3(0,0,1))),0.),48.);
  float scatter=.045+.955*smoothstep(-.36,.69,nl);
  vec3 air=mix(vec3(.18,.54,1.),vec3(.69,.96,1.47),light);
  sky+=air*scatter*(.33*exp(-abs(d-1.)*36.)+.14*exp(-abs(d-1.)*17.));
  atmosphere=1.-smoothstep(.99,1.05,d);
  if(d>1.003)return sky;
  vec3 axis=n;
  axis.xy=rot(-.21)*n.xy;
  axis.yz=rot(.04)*axis.yz;
  vec2 st=vec2(.32+atan(axis.x,axis.z)/(2.*PI)-.0017*time,.5-asin(clamp(axis.y,-1.,1.))/PI);
  vec2 cs=textureLod(cloudMap,st,.3).rg;
  vec3 day=textureLod(dayMap,st,.3).rgb;
  vec3 night=textureLod(nightMap,st,.15).rgb;
  vec3 albedo=mix(day*vec3(.87,.99,1.14),vec3(1.),cs.r*.51);
  vec3 land=albedo*(.08+.96*sqrt(max(0.,nl))*light)
    +vec3(.016,.082,.22)*light+glint*cs.g*.43;
  land+=(1.-light)*night*vec3(.55,1.65,2.45)*(1.32-.46*cs.r)+vec3(.012,.045,.13)*cs.g*(1.-light);
  land+=air*scatter*(.41*pow(1.-n.z,2.)+.47*exp(-abs(d-1.)*74.));
  return mix(land,sky,smoothstep(.995,1.003,d));
}

vec3 heavens(vec2 dir,float s,float bend){
  // Project each source plane with the same geodesic bend, varying distance.
  vec2 source=dir*(s-3.1*bend)-cam;
  vec2 m=rot(-.88)*source;
  vec2 st=vec2(.51,.408)+m*vec2(.051,.115);
  vec3 dust=texture(milky,st).rgb;
  float star=texture(stars,source*.212,-.62).r;
  star+=.49*texture(stars,rot(.91)*source*.37+.23,-.6).r;
  vec3 sky=vec3(.008,.008,.013)+dust*dust*vec3(.21,.21,.23)
    +star*vec3(.9,.94,1.)*(.53+1.28*dust.r);
  // Drag changes apparent depth and brings the core close to the axis.
  float depth=2.84-.45*smoothstep(0.,.53,cam.x);
  vec2 deep=dir*(s-depth*bend)-vec2(.64*cam.x,cam.y-.56*cam.x);
  vec3 arcs=galaxy(rot(-.3)*(deep-vec2(-.248,.259))/.636,vec4(.5,.5,.25,.25),.96);
  vec2 local=dir*(s-1.34*bend)-vec2(.32*cam.x,cam.y-.3*cam.x);
  vec2 spiral=mix(vec2(1.53,.78),vec2(-.83,-1.015),phone);
  vec3 objects=galaxy(rot(-.13)*(local-spiral)/.93,vec4(0,0,.5,.5),1.17);
  vec2 edge=mix(vec2(-1.69,-.57),vec2(.938,1.07),phone);
  objects+=galaxy(rot(1.31)*(local-edge)/1.05,vec4(.5,0,.5,.5),1.22);
  if(phone<.5)objects+=galaxy(rot(.1)*(local-vec2(-1.24,-1.6))/.68,vec4(0,.5,.5,.5),.91);
  // Add in linear light, especially when the two source planes overlap.
  sky=sqrt(sky*sky+arcs*arcs+objects*objects)*smoothstep(1.,1.14,s);
  vec2 earthRay=(dir*(s-.93*bend)-planet-cam*.58)/earthSize;
  return earth(sky,earthRay);
}

// The sheared coordinates periodically renew in overlapping pairs to keep
// the flow resolved after long sessions.
// Advect a low-frequency density wave and finer streaks with the flow.
// The angular coordinate is circular so there is no seam across the arch.
vec2 gas(float angle,float r){
  vec2 v=vec2(cos(angle*2.*PI),sin(angle*2.*PI));
  float wave=textureLod(noiseMap,(v*3.7+vec2(r*1.34,0.))/512.,0.).r-.5;
  float ripple=textureLod(noiseMap,(v*11.+vec2(0.,r*3.2))/512.,0.).r-.5;
  float d=r+.26*wave+.095*ripple;
  float a=texture(noiseMap,(v*6.+vec2(0.,d*5.2))/512.,-.4).r-.5;
  float b=texture(noiseMap,(v*17.+vec2(d*10.,0.))/512.,-.6).r-.5;
  float c=texture(noiseMap,(v*37.+vec2(0.,d*23.))/512.,-.7).r-.5;
  return vec2(.7*a+.76*b+.49*c+.22*ripple,.22*wave+.1*ripple);
}
vec4 disk(float invR,float az,float bx,float face,float nearSide){
  float r=1./max(.08,invR);
  if(r<=3.||r>=9.)return vec4(0.);
  float omega=pow(3./r,1.5);
  float a=fract(time*.083)-.5;
  float b=fract(time*.083+.5)-.5;
  vec2 field=mix(gas(az+b*omega,r+9.),gas(az+a*omega,r),sq(cos(PI*a)));
  float x=3./r;
  float T=pow(x*x*x*(1.-sqrt(x)),.25)/.488;
  // Projected orbital velocity beta*cos(theta) from the conserved Lz/E.
  float g=sqrt(1.-1.5/r)/(1.-bx*sqrt(.5/(r*r*r)));
  float phase=T*g;
  float dist=r-3.66+field.y*.85;
  float edge=1.-smoothstep(5.,8.25,r);
  float core=gauss(dist/(.119+.23*nearSide+.041*field.x));
  float tail=gauss((dist-.24)/(dist<.24?.45:.78));
  float streak=exp(3.94*field.x);
  float emission=(core*(.87+.59*streak)+
      (.239*tail+.017*exp(-abs(dist)*.93)+.003*edge)*streak)*edge;
  float kelvin=7000.*phase*(.49+.75*smoothstep(.016,1.55,emission));
  vec3 bb=textureLod(ramp,vec2((clamp((kelvin-1500.)/10500.,0.,1.)*63.+.5)/64.,.5),0.).rgb;
  bb.gb=pow(bb.gb,vec2(2.14,2.43));
  vec3 light=bb*max(.117,phase*phase*phase)*emission*face*2.29;
  float opacity=smoothstep(3.,3.25,r)*(1.-smoothstep(4.35,6.6,r));
  return vec4(light,opacity);
}

void main(){
  vec2 p=position();
  float s=max(.0001,length(p));
  vec2 dir=p/s;
  float col=((1.+sign(s-1.)*sqrt(abs(s-1.)))*(2047./3.5)+.5)/2048.;
  float bend=samplePath(col,0.);
  vec3 sky=heavens(dir,s,bend)*smoothstep(1.008,1.044,s);
  // A ray lies in the plane of its impact vector and the line of sight.
  // Dot with the tilted disk normal to solve both crossings, pi apart.
  vec2 n=rot(-.106-cam.x*.43)*dir;
  float tilt=clamp(.114+cam.x*.28-cam.y*.27,.065,.31);
  float phi=atan(sin(tilt),-n.y*cos(tilt));
  float az=atan(n.x*sin(phi),cos(phi))/(2.*PI);
  float bx=n.x*s*BC*cos(tilt);
  float row=phi*256./PI+1.;
  vec4 front=disk(samplePath(col,row),az,bx,1.,1.-smoothstep(.35,1.35,phi));
  vec4 back=disk(samplePath(col,row+256.),az+.5,bx,.72,0.);
  back.rgb*=smoothstep(1.041,1.078,s);
  float visible=(1.-front.a)*(1.-back.a)*(1.-atmosphere)*smoothstep(1.09,1.25,s);
  vec3 light=front.rgb+(1.-front.a)*(back.rgb+sky*sky*(1.-back.a));
  color=vec4(sqrt(light)*.25,(.5+.5*min(1.,sqrt(max(front.r,back.r))*.52))-.5*visible);
}`

export const composite=common+`
uniform sampler2D frame,stars;
uniform highp sampler2D path;
uniform float lod;
vec4 blur(float l){
  vec2 v=exp2(l)*.66/vec2(textureSize(frame,0));
  return (textureLod(frame,uv+v,l)+textureLod(frame,uv-v,l)+
          textureLod(frame,uv+vec2(v.x,-v.y),l)+textureLod(frame,uv-vec2(v.x,-v.y),l))*.25;
}
void main(){
  vec2 p=position();
  float s=length(p);
  vec4 base=textureLod(frame,uv,0.);
  vec4 bloom=.34*blur(lod-1.7)+.54*blur(lod)+.63*blur(lod+1.66);
  float mask=smoothstep(.987,1.02,s);
  vec3 c=base.rgb*4.;
  c*=c;
  float sharp=gauss((s-1.)*min(radius*.95,198.));
  c+=vec3(1.,.42,.16)*sharp*(.54+.32*p.x);
  c+=vec3(1.,.19,.05)*gauss((s-1.)*87.)*.052;
  float lum=max(0.,bloom.r-bloom.b)*2.;
  vec3 glow=bloom.rgb*vec3(1.43,1.04,.73)+vec3(.57,.136,.038)*lum;
  c=sqrt(1.-exp(-c*1.15))+glow*(mask+.39*max(0.,base.a*2.-1.));
  // Unresolved stars need the full output grid even on low quality settings.
  float col=((1.+sqrt(abs(s-1.)))*(2047./3.5)+.5)/2048.;
  float bend=textureLod(path,vec2(col,.5/514.),0.).r;
  vec2 ray=p*(1.-1.63*bend/max(.01,s))-cam;
  float speck=texture(stars,ray*.165+.414,-.5).r;
  c+=vec3(.94,.96,1.)*speck*1.19*max(0.,1.-base.a*2.);
  float vignette=smoothstep(.29,.79,length((uv-.5)*vec2(.91,1.)));
  c*=1.-.58*vignette;
  if(phone>.5){
    c*=1.-.5*smoothstep(.67,.94,uv.y);
    c*=1.-.29*gauss((uv.y-.25)*39.);
    c*=1.-.18*gauss((uv.y-.824)*39.);
    c*=1.-.68*smoothstep(.17,.31,.38-uv.y)*(1.-smoothstep(.55,.83,uv.x));
  }else{
    c*=1.-.62*(1.-smoothstep(.21,.45,uv.x))*smoothstep(.09,.35,.45-uv.y);
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c+=(grain-.5)*(.011*mask+.047*min(1.,c.r));
  color=vec4(c,1.);
}`
