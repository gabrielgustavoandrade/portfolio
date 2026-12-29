"""Renders the Earth at the end of the page (public/deep), for phone and desktop.

    mkdir maps && for f in map lights clouds spec; do
      git show cd0ba5d:public/textures/earth/hi/earth$f.jpg > maps/earth$f.jpg
    done
    python3 scripts/earth/render.py maps public/deep

The maps are NASA's (see public/credits.txt).

Needs numpy, scipy and Pillow. The projection is the one in
src/components/footer/nightEarth.ts: if a view changes in jobs.json, change it
there too (the Madrid pin is placed from it).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
Image.MAX_IMAGE_PIXELS=None
T=sys.argv[1].rstrip('/')+'/'
lin=lambda a: np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def tex(p,mode='RGB'): return np.asarray(Image.open(T+p).convert(mode),dtype=np.float32)/255
DAY=lin(tex('earthmap.jpg')); NIGHT=lin(tex('earthlights.jpg'))
from scipy.ndimage import grey_opening
_l=NIGHT.max(-1); _b=gaussian_filter(grey_opening(_l,size=(21,21)),9); _s=gaussian_filter(_l,3)
_d=gaussian_filter(DAY.mean(-1),2); _t=np.clip((_d-.13)/.12,0,1)   # bare desert: the map's ground glow is not city light
CITY=np.clip(_l-_b*1.15-.012,0,None)*(1-_t)+np.clip(_l-_s*1.25-.06,0,None)*1.6*_t; CITY=np.where(CITY>.004,CITY,0)
DAY=np.clip(DAY.mean(-1,keepdims=True)*.28+DAY*.72,0,1)
DAY=DAY/(1+1.5*np.clip(DAY.min(-1,keepdims=True)-.12,0,1))   # a December map: keep the snow from blowing out
im=Image.open(T+'earthclouds.jpg').convert('RGBA'); c=np.asarray(im,dtype=np.float32)/255; CL=c[...,3]*c[...,0] if c[...,3].min()<.99 else c[...,0]
W8=np.asarray(Image.open(T+'earthspec.jpg').convert('L').resize((4096,2048),Image.LANCZOS),dtype=np.float32)/255
def samp(a,u,v,order=1):
    H,W=a.shape[:2]; X=(u*W-.5)%W; Y=np.clip(v*H-.5,0,H-1)
    if a.ndim==2: return map_coordinates(a,[Y,X],order=order,mode='grid-wrap' if order==1 else 'nearest')
    return np.stack([map_coordinates(a[...,i],[Y,X],order=order,mode='grid-wrap') for i in range(a.shape[2])],-1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(shape,seed,scale):
    r=np.random.default_rng(seed); h,w=shape; a=r.standard_normal((int(h/scale)+3,int(w/scale)+3)).astype(np.float32)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)/scale; return map_coordinates(a,[yy,xx],order=3 if scale>2 else 1)
def aces(v):
    m1=np.array([[.59719,.35458,.04823],[.07600,.90834,.01566],[.02840,.13383,.83777]],np.float32); m2=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]],np.float32)
    v=v@m1.T; a=v*(v+.0245786)-.000090537; b=v*(.983729*v+.4329510)+.238081; return np.clip((a/b)@m2.T,0,1)
def render(o):
    D=o.get('dpr',1.4)*o.get('k',2)/1.0
    """o: w,h px; cx,cy,r px; lat0,lon0,roll deg; sun [x,y,z] view space (z to viewer)."""
    k=o.get('k',2); w,h=o['w']*k,o['h']*k; cx,cy,r=o['cx']*k,o['cy']*k,o['r']*k
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); x=(xx+.5-cx)/r; y=-(yy+.5-cy)/r; q=np.sqrt(x*x+y*y); px=1/r
    cov=1-ss(1-px*k*.5,1+px*k*.5,q)
    s=np.minimum(1,.9998/np.maximum(q,1e-6)); nx,ny=x*s,y*s; nz=np.sqrt(np.maximum(0,1-nx*nx-ny*ny))
    ro=np.radians(o.get('roll',0)); ax=nx*np.cos(ro)-ny*np.sin(ro); ay=nx*np.sin(ro)+ny*np.cos(ro)
    p0=np.radians(o['lat0']); sl=np.sin(p0)*nz+np.cos(p0)*ay; lat=np.arcsin(np.clip(sl,-1,1)); lon=np.radians(o['lon0'])+np.arctan2(ax,np.cos(p0)*nz-np.sin(p0)*ay)
    u=lon/(2*np.pi)+.5; v=.5-lat/np.pi
    S=np.array(o['sun'],np.float32); S/=np.linalg.norm(S)
    nl=nx*S[0]+ny*S[1]+nz*S[2]
    day,ni=samp(DAY,u,v),samp(CITY,u,v); cl=samp(CL,u,v); wa=samp(W8,u,v)
    d1=noise((h,w),3,5*D*o.get('ns',1))*.5+noise((h,w),4,2.4*D*o.get('ns',1))*.3; cl=np.clip(cl*(1+.35*d1),0,1)*o.get('clouds',1)
    # lights: drop the map's blue moonlit ground, keep the cities, warm them
    city=np.clip(ni,0,None)**1.05*o.get('lights',5.5); cg=gaussian_filter(city,1.1*D)*.8+gaussian_filter(city,5*D)*.5
    warm=np.array([1,.66,.30],np.float32); hot=np.array([1,.86,.62],np.float32); mix=np.clip(city/2.2,0,1)[...,None]
    dark=1-ss(-.10,.06,nl); limbfade=ss(0,.22,nz)
    lights=((city*1.0+cg)[...,None]*(warm*(1-mix)+hot*mix))*(dark*limbfade*(1-.72*cl))[...,None]
    lit=ss(-.05,.22,nl)*(.22+.78*np.maximum(nl,0))
    path=np.exp(-np.maximum(nl,0)*7)[...,None]; sunc=np.array([1.0,.95,.88],np.float32)*(1-path)+np.array([1.0,.50,.22],np.float32)*path
    surf=day*1.35*(1-.86*cl[...,None])+np.array([.86,.9,.96],np.float32)*.86*cl[...,None]
    H=S+np.array([0,0,1]); H/=np.linalg.norm(H); spec=np.maximum(0,nx*H[0]+ny*H[1]+nz*H[2])**60*wa*(1-cl)*.8
    c=surf*(lit*o.get('sunk',3.2))[...,None]*sunc+(spec*lit)[...,None]*sunc*2.5+lights
    moon=np.array([.0045,.0085,.019],np.float32); c+= moon*(.35+2.2*day.mean(-1,keepdims=True)*3+cl[...,None]*2.6)*o.get('moon',1)
    # air: thin shell, blue by day, a warm band along the terminator
    qx,qy=x/np.maximum(q,1e-6),y/np.maximum(q,1e-6); lim=qx*S[0]+qy*S[1]
    lk=lim/np.hypot(S[0],S[1]); near=ss(o.get('d0',-.55),1.0,lk)**1.4; tw=np.exp(-((lk-1)/.16)**2)*o.get('dawn',1)
    blue=np.array([.13,.36,1.0],np.float32); pale=np.array([.45,.70,1.0],np.float32); ora=np.array([1.0,.50,.16],np.float32)
    f=np.maximum(q-1,0); inner=np.maximum(1-q,0)
    out=(np.exp(-f*260)*1.5+np.exp(-f*70)*.42+np.exp(-f*20)*.07)
    base=.055+near*1.0
    halo=(out*base)[...,None]*(blue*(1-near[...,None]*.55)+pale*near[...,None]*.55)
    halo+=(np.exp(-f*330)*1.5+np.exp(-f*110)*.35)[...,None]*tw[...,None]*ora
    rim=(np.exp(-inner*150)*.95+np.exp(-inner*32)*.26+np.exp(-inner*9)*.05)*base
    c+=rim[...,None]*(blue*(1-near[...,None]*.5)+pale*near[...,None]*.5)+(np.exp(-inner*190)*tw)[...,None]*ora*.9
    img=halo*(1-cov[...,None])+c*cov[...,None]
    # the sun breaking the limb
    if o.get('flare',0):
        a=np.arctan2(S[1],S[0]); fx,fy=np.cos(a)*1.0,np.sin(a)*1.0; dd=np.hypot(x-fx,y-fy); g=np.exp(-(dd/.012)**2)*9+np.exp(-(dd/.045))*1.1+np.exp(-(dd/.16))*.20
        img+=(g*o['flare'])[...,None]*np.array([1,.80,.55],np.float32)*(1-.55*cov*ss(0,.05,1-q))[...,None]
        cov=np.clip(cov,0,1)
    b=sum(gaussian_filter(np.clip(img-.8,0,6),(s1*D/1.4,s1*D/1.4,0))*w1 for s1,w1 in((3,.25),(12,.12)))
    img=aces((img+b)*o.get('expo',1.0))
    img=np.where(img<=.0031308,img*12.92,1.055*np.maximum(img,1e-7)**(1/2.4)-.055)
    al=np.maximum(cov,np.clip(img.max(-1)*1.0,0,1)); rgb=np.where(al[...,None]>1e-3,img/np.maximum(al,1e-3)[...,None],0); rgb=np.where(cov[...,None]>.999,img,rgb)
    out=np.concatenate([np.clip(rgb,0,1)*al[...,None],al[...,None]],-1).reshape(o['h'],k,o['w'],k,4).mean((1,3)).astype(np.float32)
    if 'fade' in o:   # rows: top edge in between the first two, bottom out between the last two
        Y=np.arange(o['h'],dtype=np.float32)+.5; a0,a1,b0,b1=o['fade']; out*=(ss(a0,a1,Y)*(1-ss(b0,b1,Y)))[:,None,None]
    A=out[...,3:]; out[...,:3]=np.where(A>1e-4,out[...,:3]/np.maximum(A,1e-4),0)
    out[...,:3]+=(np.random.default_rng(1).random(out.shape[:2]+(1,))-.5)/255*1.6
    return Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8),'RGBA')
if __name__=='__main__':
    here=os.path.dirname(os.path.abspath(__file__))
    for f in json.load(open(os.path.join(here,'jobs.json'))):
        im=render(f); im.save(os.path.join(sys.argv[2],f['n']+'.webp'),quality=80,alpha_quality=85,method=6); print(f['n'],im.size)
