/* GLSL for the Maw. Units: Rs = 1, c = 1. See BUILD-NOTES.md for the map of techniques. */
(function () {
  'use strict';

  var VERT = `#version 300 es
  in vec2 p; out vec2 vUv;
  void main(){ vUv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

  /* ---------- one-time bake: tileable disk turbulence (x = azimuth, y = radius) ---------- */
  var BAKE = `#version 300 es
  precision highp float; precision highp int;
  in vec2 vUv; out vec4 o;
  uint h3(uvec3 v){ v = v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v.x^v.z; }
  float h(ivec2 c, ivec2 per, int s){ c = ((c%per)+per)%per; return float(h3(uvec3(c, s))&0xffffffu)/16777215.; }
  vec2 gr(ivec2 c, ivec2 per, int s){ float a = h(c,per,s)*6.2831853; return vec2(cos(a),sin(a)); }
  float gn(vec2 uv, ivec2 per, int s){
    vec2 x = uv*vec2(per), i = floor(x), f = x-i; ivec2 c = ivec2(i);
    vec2 w = f*f*f*(f*(f*6.-15.)+10.);
    float a = dot(gr(c,per,s),f), b = dot(gr(c+ivec2(1,0),per,s),f-vec2(1,0)),
          d = dot(gr(c+ivec2(0,1),per,s),f-vec2(0,1)), e = dot(gr(c+ivec2(1,1),per,s),f-vec2(1,1));
    return mix(mix(a,b,w.x),mix(d,e,w.x),w.y)*1.5;
  }
  float ridge(float n){ return 1.-min(1.,abs(n)*1.9); }
  void main(){
    vec2 uv = vUv;
    vec2 w = vec2(gn(uv,ivec2(5,9),1), gn(uv,ivec2(7,14),2));
    vec2 w2 = vec2(gn(uv,ivec2(17,40),3), gn(uv,ivec2(19,46),4));
    vec2 w3 = vec2(gn(uv,ivec2(41,90),5), gn(uv,ivec2(47,104),6));
    // strong radial warp: filaments cross, merge and fray instead of running parallel
    vec2 q = uv + w*vec2(.05,.030) + w2*vec2(.012,.0050) + w3*vec2(.003,.0012);
    // R: hair-fine filaments, five octaves
    float r = ridge(gn(q,ivec2(8,38),11))*.30 + ridge(gn(q,ivec2(15,84),12))*.26 + ridge(gn(q,ivec2(29,170),13))*.20
            + ridge(gn(q,ivec2(34,300),14))*.14 + ridge(gn(q,ivec2(40,440),15))*.10;
    // G: torn wisps
    float g = ridge(gn(q,ivec2(4,11),21))*.42 + ridge(gn(q,ivec2(9,25),22))*.29 + ridge(gn(q,ivec2(21,58),23))*.18 + ridge(gn(q,ivec2(34,130),24))*.11;
    // B: clumps and voids, six octaves of billow
    vec2 c = uv + w*vec2(.04,.03) + w2*.008;
    float b = .5 + .50*gn(c,ivec2(4,5),31) + .36*gn(c,ivec2(9,12),32) + .25*gn(q,ivec2(19,27),33)
            + .17*gn(q,ivec2(31,62),34) + .11*gn(q,ivec2(40,130),35) + .07*gn(q,ivec2(52,260),36);
    // A: short broken dashes
    float a = pow(clamp(.5+.8*gn(q,ivec2(30,300),41),0.,1.),3.);
    o = vec4(r,g,clamp(b,0.,1.),a);
  }`;

  /* ---------- the scene: lens + disk + sky + Earth, in HDR ---------- */
  var SCENE = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  in vec2 vUv; out vec4 o;
  uniform vec2 uRes, uCenter; uniform float uS, uK, uD, uBmax;
  uniform vec3 uC, uR, uU;             // camera direction from the hole, screen right, screen up
  uniform vec3 uN, uE1, uE2;           // disk normal and in-plane basis
  uniform sampler2D uOrbit, uBend, uRamp, uTurb, uMilky, uAtlas, uDay, uNight, uCS;
  uniform vec4 uPh;                    // tau0, tau1, w0, w1 of the two shear phases
  uniform vec4 uPo;                    // texture offsets of the two phases
  uniform float uLensK, uEarthK, uGlow, uSkyOn, uGalOn, uEarthOn, uEnc, uStarGain, uTime, uOut, uDust;
  uniform mat3 uMW;
  const int NG = 6;
  uniform vec3 uGd[NG], uGx[NG], uGy[NG]; uniform vec4 uGr[NG]; uniform float uGg[NG], uGk[NG];
  uniform vec3 uEd, uEx, uEy, uEl; uniform float uErad; uniform mat3 uErot;

  const float PI = 3.14159265359, BC = 2.59807621, R_IN = 3., OMEGA0 = .46;

  // signed cube root spreads texels around the critical impact parameter, where the bending diverges
  float cbrtS(float x){ return sign(x)*pow(abs(x),1./3.); }
  float lutX(float b){ float s0 = cbrtS(-BC), s1 = cbrtS(uBmax-BC); return (cbrtS(b-BC)-s0)/(s1-s0); }
  float bend(float b){
    float n = float(textureSize(uBend,0).x), x = clamp(lutX(b),0.,1.)*(n-1.), i = floor(x);
    float a = texelFetch(uBend,ivec2(int(i),0),0).r, c = texelFetch(uBend,ivec2(int(min(i+1.,n-1.)),0),0).r;
    return mix(a,c,x-i);
  }
  float orbitU(float b, float phi){
    vec2 n = vec2(textureSize(uOrbit,0));
    // full floats, filtered by hand: half floats step by a quarter of a strand at r = 6 and turn the gas into dots
    vec2 x = vec2(phi/(3.*PI), clamp(lutX(b),0.,1.))*(n-1.), i = min(floor(x),n-2.), f = x-i; ivec2 c = ivec2(i);
    return mix(mix(texelFetch(uOrbit,c,0).r,texelFetch(uOrbit,c+ivec2(1,0),0).r,f.x), mix(texelFetch(uOrbit,c+ivec2(0,1),0).r,texelFetch(uOrbit,c+1,0).r,f.x), f.y);
  }
  vec3 planck(float T){ return texture(uRamp, vec2(clamp((T-1000.)/15000.,0.,1.)*(255./256.)+.5/256., .5)).rgb; }

  /* ---- accretion disk ---- */
  vec4 turb(float th, float r, float dthx, float dthy, float drx, float dry, float tau, vec2 off){
    float om = OMEGA0*pow(R_IN/r,1.5), dom = -1.5*om/r;
    vec2 uv = vec2((th + om*tau)/(2.*PI), r/8.) + off;
    vec2 gx = vec2((dthx + dom*tau*drx)/(2.*PI), drx/8.), gy = vec2((dthy + dom*tau*dry)/(2.*PI), dry/8.);
    return textureGrad(uTurb, uv, gx*1.6, gy*1.6);   // a little soft on purpose: strands under a pixel turn into dots
  }
  vec4 disk(float r, vec2 h, float lz, vec2 hx, vec2 hy, float near){
    float r2 = r*r, th = atan(h.y,h.x);
    float dthx = (h.x*hx.y-h.y*hx.x)/r2, dthy = (h.x*hy.y-h.y*hy.x)/r2;
    float drx = dot(h,hx)/r, dry = dot(h,hy)/r;
    // slow large-scale structure: turns rigidly, so it never winds up into rings
    vec4 lo = textureLod(uTurb, vec2((th+.30*uTime)/(2.*PI), r/13.+.21), 4.2);   // smooth on purpose: the filter below cannot see how it bends r
    float rw = r + (lo.g-.6)*.38;                         // bends whole bundles of filaments off the circle
    vec4 a = turb(th,rw,dthx,dthy,drx,dry,uPh.x,uPo.xy), b = turb(th,rw,dthx,dthy,drx,dry,uPh.y,uPo.zw);
    // keep the contrast constant while the two sheared phases cross-fade
    const vec4 MEAN = vec4(.66,.64,.5,.14);
    vec4 n = MEAN + ((a-MEAN)*uPh.z + (b-MEAN)*uPh.w)/sqrt(uPh.z*uPh.z+uPh.w*uPh.w);

    // relativistic shift: gravitational redshift x Doppler, exact for circular orbits
    float om = sqrt(.5/(r2*r));
    float g = sqrt(max(0.,1.-1.5/r))/(1.-om*lz);

    // ---- gas: a narrow white-hot core, a softer tail, and a faint sheet of embers that fills the frame ----
    float x = R_IN/r;
    float f = 1.25*(n.r-.66) + 1.30*(n.g-.64) + .50*(n.b-.5);              // filaments, centred on zero
    float sway = .34*(lo.g-.6) + .26*(lo.b-.5) + .10*(n.b-.5);            // bends the core off a perfect circle
    float dist = r-3.66+sway, xo = smoothstep(3.9,5.6,r);
    float edge = 1.-smoothstep(4.9,uOut,r+(.5-n.b)*1.5*xo);
    float fr = length(vec2(drx,dry)), c0 = .17+.20*near+.06*f, cw = sqrt(c0*c0+fr*fr*.8), core = exp(-dist*dist/(cw*cw))*c0/cw;
    float td = (dist-.30)/(dist<.30?.50:1.15), tail = exp(-td*td);
    float streak = exp(3.3*f/(1.+fr*fr*90.));              // contrast eases off where a pixel covers several strands
    float torn = mix(1.,smoothstep(.12,.62,n.b*.65+lo.b*.45)*1.35,.35+.5*xo);   // dark tears, strongest in the outer gas
    float em = (core*(.74+.50*streak)*mix(.72,1.25,smoothstep(.18,.66,n.b*.75+lo.b*.25)) + (.70*tail+.15*exp(-abs(dist)*.60))*streak*torn + .055*exp(-abs(dist)*.45))*edge*smoothstep(3.,3.32,r);

    // thin-disk temperature times the shift; denser gas is hotter, so gaps cool to deep red
    float ph = pow(x*x*x*(1.-sqrt(x)),.25)/.488*g;
    float T = 7000.*ph*(.44+.74*smoothstep(.05,1.7,em));
    vec3 bb = planck(max(T,1500.)); bb.gb = pow(bb.gb,vec2(2.05,2.2));
    em *= max(.20,ph*ph*ph)*4.6; em /= 1.+em*.07;                         // the hot side keeps some structure
    vec3 col = bb*em*uGlow;
    float al = smoothstep(3.,3.25,r)*(1.-smoothstep(4.35,6.6,r));
    return vec4(col,al);
  }

  /* ---- point stars: resolved on the sky, then mapped back to the screen through the lens Jacobian ---- */
  uint hu(uint x){ x^=x>>16u; x*=0x7feb352du; x^=x>>15u; x*=0x846ca68bu; x^=x>>16u; return x; }
  vec4 h4(ivec2 c, int f, int s){
    uint a = hu(uint(c.x+4096)+hu(uint(c.y+4096)+hu(uint(f*31+s*977+7)))); uint b = hu(a+1u), d = hu(b+2u), e = hu(d+3u);
    return vec4(a,b,d,e)/4294967295.;
  }
  vec2 gTan; float gSq;                  // screen tangent around the hole, and 1 - 1/stretch^2 along it
  vec3 starLayer(vec3 d, vec3 dx, vec3 dy, float det, vec3 gm, float N, float dens, int s, float sig, float mu, float cloud){
    vec3 ad = abs(d); int f; vec2 q; float m;
    if(ad.z>=ad.x&&ad.z>=ad.y){ f=d.z>0.?0:1; m=ad.z; q=d.xy/m; }
    else if(ad.x>=ad.y){ f=d.x>0.?2:3; m=ad.x; q=d.yz/m; }
    else { f=d.y>0.?4:5; m=ad.y; q=d.zx/m; }
    vec2 gq = q*N + float(s)*.37; ivec2 c = ivec2(floor(gq)); vec4 k = h4(c,f,s);
    if(k.x > dens*cloud) return vec3(0);
    vec2 sp = (vec2(c)+.16+.68*k.yz-float(s)*.37)/N; vec3 sd;
    if(f<2) sd=vec3(sp,d.z>0.?1.:-1.); else if(f<4) sd=vec3(d.x>0.?1.:-1.,sp); else sd=vec3(sp.y,d.y>0.?1.:-1.,sp.x);
    vec3 dl = normalize(sd)-d;
    float A = dot(dl,dx), B = dot(dl,dy);
    vec2 px = vec2(gm.z*A-gm.y*B, gm.x*B-gm.y*A)/det;   // screen offset in pixels
    float al = dot(px,gTan), r2 = dot(px,px)-al*al*gSq;
    float cellPx = 1./(N*sqrt(max(gm.x,gm.z)));         // fade where one cell shrinks below the star image
    float mag = pow(k.w,7.);
    float I = (.10+1.5*mag)*exp(-r2/(2.*sig*sig*(1.+.9*mag)));
    I += mag*mag*.07/(1.+r2*.35)*smoothstep(14.,2.,sqrt(r2));
    float T = mix(3400.,13000.,pow(fract(k.x*791.7/dens),1.4));
    return mix(vec3(1),planck(T),.65)*I*mu*smoothstep(2.5,7.,cellPx);
  }

  vec3 skyColor(vec3 d, vec3 dx, vec3 dy, vec3 e, vec3 ex, vec3 ey, float pxAng, float dif, float gdif){
    vec3 gm = vec3(dot(dx,dx),dot(dx,dy),dot(dy,dy));
    float det = max(gm.x*gm.z-gm.y*gm.y, 1e-20);
    float mu = clamp(pxAng*pxAng/sqrt(det), 0., 4.);
    float foot = sqrt(max(gm.x,gm.z));
    // Milky Way panorama (diffuse light, keeps its surface brightness)
    vec3 m = uMW*d;
    vec2 eq = vec2(atan(m.x,-m.z)/(2.*PI)+.5, acos(clamp(m.y,-1.,1.))/PI);
    float lod = log2(max(foot*3072./(2.*PI),1e-4));
    vec3 mw = textureLod(uMilky, eq, max(lod,0.)).rgb; mw *= mw;
    float ml = dot(mw,vec3(.33));
    vec3 col = mw*mix(vec3(.80,.93,1.15),vec3(1.06,.97,.88),min(ml*2.,1.))*(.02+.36*min(ml*1.8,1.))*vec3(1.1,.95,.83)*uDust*uSkyOn*dif;
    float cloud = .55 + uSkyOn*min(1.6, ml*7.);
    float sig = .62*max(1.,uS/210.);
    vec3 st = starLayer(d,dx,dy,det,gm,210.,.46,1,sig*.72,mu,cloud)*.62
            + starLayer(d,dx,dy,det,gm,118.,.40,2,sig*.82,mu,cloud)*.85
            + starLayer(d,dx,dy,det,gm,52.,.22,3,sig*.95,mu,1.)*1.5
            + starLayer(d,dx,dy,det,gm,17.,.16,4,sig*1.25,mu,1.)*3.2;
    col += st*uStarGain;
    // galaxies: extended sources, gain 1, so arcs and mirrored counter-images come from the geometry alone
    for(int i=0;i<NG;i++){
      bool nr = uGk[i]>.5;                           // far galaxies get the full bend, nearer ones a gentle one
      vec3 v = nr?e:d, vx = nr?ex:dx, vy = nr?ey:dy;
      float q = dot(v,uGd[i]); if(q<.2) continue;
      vec2 l = vec2(dot(v,uGx[i]),dot(v,uGy[i]));
      if(max(abs(l.x),abs(l.y))>=.985) continue;
      vec2 hs = uGr[i].zw*.5, uv = uGr[i].xy + (l*vec2(1,-1)+1.)*hs;
      vec2 gx = vec2(dot(vx,uGx[i]),-dot(vx,uGy[i]))*hs, gy = vec2(dot(vy,uGx[i]),-dot(vy,uGy[i]))*hs;
      vec3 g = textureGrad(uAtlas,uv,gx*.75,gy*.75).rgb;
      col += g*g*(.25+.75*g)*uGg[i]*uGalOn*(nr?1.:gdif);
    }
    return col;
  }

  /* ---- Earth, lit by the disk ---- */
  vec4 earth(vec3 d, vec3 dx, vec3 dy){
    if(dot(d,uEd)<.2 || uEarthOn<=0.) return vec4(0);
    vec2 q = vec2(dot(d,uEx),dot(d,uEy))/uErad; float q2 = dot(q,q);
    if(q2>1.5) return vec4(0);
    float rr = sqrt(q2), px = sqrt(max(dot(dx,dx),dot(dy,dy)))/uErad;
    float cov = 1.-smoothstep(1.-px,1.+px*.5,rr);
    vec2 qd = q/max(rr,1e-4);
    float lim = dot(vec3(qd,0.),uEl);
    float day1 = smoothstep(-.35,.75,lim);
    vec3 halo = vec3(.20,.46,1.)*day1*(exp(-(max(rr,1.)-1.)*34.)*.95 + exp(-(max(rr,1.)-1.)*9.)*.10)*smoothstep(1.22,1.02,rr);
    vec3 col = halo;
    if(cov>0.){
      vec2 qc = q*min(1.,.9995/max(rr,1e-4));
      vec3 n = vec3(qc,sqrt(max(0.,1.-dot(qc,qc))));
      vec3 w = uErot*n;
      vec2 uv = vec2(atan(w.x,w.z)/(2.*PI)+.5, acos(clamp(w.y,-1.,1.))/PI);
      float lod = log2(max(px*2048./(2.*PI)/max(n.z,.25),1e-4)); lod = max(lod-.6,0.);
      vec3 day = textureLod(uDay,uv,lod).rgb, night = textureLod(uNight,uv,lod).rgb;
      vec2 cs = textureLod(uCS,uv,lod).rg;
      vec2 sh = vec2(dot(uErot[0],uEl),dot(uErot[1],uEl))*.0;
      day *= day; night *= night;
      float nl = dot(n,uEl), lit = smoothstep(-.10,.28,nl)*(.25+.75*max(nl,0.));
      float cl = smoothstep(.12,.85,cs.r);
      vec3 sun = vec3(1.,.93,.82)*1.9;
      vec3 H = normalize(uEl+vec3(0,0,1));
      float spec = pow(max(dot(n,H),0.),46.)*cs.g*(1.-cl)*.9;
      vec3 surf = mix(day*1.15+vec3(.004,.012,.03), vec3(.80,.84,.90), cl*.88);
      vec3 c = surf*lit*sun + spec*lit*sun;
      c += vec3(1.,.28,.08)*.10*smoothstep(.16,.0,abs(nl-.02))*(.3+cl);
      float dark = 1.-smoothstep(-.12,.10,nl);
      c += night*vec3(1.,.74,.42)*2.1*dark*(1.-.75*cl);
      c += day*vec3(.10,.16,.32)*.05 + vec3(.0015,.003,.008);
      float fr = pow(1.-n.z,3.2);
      c += vec3(.16,.40,1.)*fr*day1*1.25;
      c = mix(c, c*vec3(.75,.88,1.1)+vec3(.02,.06,.15)*lit, .35*(1.-n.z));
      col = mix(halo, c, cov);
    }
    return vec4(col, max(cov, 0.));
  }

  void main(){
    vec2 p = (gl_FragCoord.xy-uCenter)/uS;
    float rp = max(length(p),1e-4); vec2 pd = p/rp;
    float ta = rp*uK, al = atan(ta), b = uD*sin(al)/sqrt(1.-1./uD);
    vec3 t = pd.x*uR + pd.y*uU;                       // the ray lives in the plane (uC, t)
    float cn = dot(uC,uN), tn = dot(t,uN);
    float phi1 = atan(cn,-tn);                        // first crossing of the disk plane, 0..pi
    float lz = dot(cross(uC,t),uN)*b;                 // photon angular momentum about the disk axis
    float pxB = uK*uD/uS;                             // one pixel, in units of b

    vec3 col = vec3(0); float tr = 1.;
    // two crossings = direct image (front band + arch) and underside arc; the ring below stands in for all higher images. No ray marching: r comes from the LUT.
    for(int n=0;n<2;n++){
      float phi = phi1+float(n)*PI;
      float u = orbitU(b,phi), r = 1./max(u,.02);
      vec3 pos = (cos(phi)*uC+sin(phi)*t)*r;
      vec2 h = vec2(dot(pos,uE1),dot(pos,uE2));
      vec2 hx = dFdx(h), hy = dFdy(h);
      if(r>R_IN && r<uOut+.8 && tr>.01){
        float s = max(length(hx),length(hy));
        vec4 d = disk(r,h,lz,hx,hy,n==0?1.-smoothstep(.35,1.35,phi):0.);
        // the underside arc collapses to under a pixel beside b_c and would alias into dashes: fade it out before that
        if(n==1) d *= smoothstep(.9,.15,s)*smoothstep(1.09,1.18,b/BC)*vec4(.72,.72,.72,1.);
        col += tr*d.rgb; tr *= 1.-d.a;
      }
    }
    // photon ring: one even warm line, never thinner than the pixel grid can draw, with a soft skirt.
    // The gas it images only breathes in it; it does not break it.
    float ringW = max(.0052*BC,pxB*1.3), ringB = (b-BC*1.0015)/ringW;
    vec3 ring = vec3(0);
    if(abs(b-BC)<.12){
      vec3 rh = cos(phi1)*uC+sin(phi1)*t;
      float rth = (atan(dot(rh,uE2),dot(rh,uE1))+OMEGA0*uTime)/(2.*PI);
      float gas = smoothstep(.30,.70,textureLod(uTurb, vec2(rth,.37), 4.).b);
      float lift = (.50+.34*lz/BC)*(.72+.5*gas);
      float sk = (b-BC)/(.0115*BC);
      ring = (vec3(1.,.44,.17)*exp(-ringB*ringB) + vec3(1.,.20,.05)*.06*exp(-sk*sk))*lift*1.5*uGlow;
    }

    float psi0 = PI-al, dl = bend(max(b,BC+1e-5))-psi0;
    float open = smoothstep(3.,14.,(b-BC)/pxB);         // the sky piles up infinitely thin at b_c: same pixel fade
    float psi = psi0+uLensK*dl, psiE = psi0+uEarthK*dl;
    vec3 ds = cos(psi)*uC+sin(psi)*t, de = cos(psiE)*uC+sin(psiE)*t;
    vec3 dsx = dFdx(ds), dsy = dFdy(ds), dex = dFdx(de), dey = dFdy(de);
    gTan = vec2(-pd.y,pd.x);
    float mt = uK/(uS*max(length(gTan.x*dsx+gTan.y*dsy),1e-7)), is = 1./clamp(mt,1.,5.); gSq = 1.-is*is;
    if(open>0. && tr>.004){
      vec4 e = earth(de,dex,dey);
      vec3 s = e.a<.995 ? skyColor(ds,dsx,dsy,de,dex,dey,uK/uS,smoothstep(1.55,2.35,b/BC),smoothstep(1.10,1.30,b/BC)) : vec3(0);
      col += tr*open*(s*(1.-e.a)+e.rgb);
    }
    col += tr*ring;
    col = min(col,vec3(24.));
    o = vec4(uEnc>0. ? sqrt(col/24.) : col, 1.);
  }`;

  /* ---------- bloom ---------- */
  var DOWN = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst, uEnc;
  vec3 s(vec2 d){ vec3 c = texture(uT,vUv+d*uPx).rgb; if(uEnc>0.) c = c*c*24.; return c; }
  vec3 k(vec3 c){ return uFirst>0. ? c/(1.+max(c.r,max(c.g,c.b))*.12) : c; }
  void main(){
    vec3 c = k(s(vec2(0)))*.125
     + (k(s(vec2(-1,-1)))+k(s(vec2(1,-1)))+k(s(vec2(-1,1)))+k(s(vec2(1,1))))*.125
     + (k(s(vec2(-2,0)))+k(s(vec2(2,0)))+k(s(vec2(0,-2)))+k(s(vec2(0,2))))*.0625
     + (k(s(vec2(-2,-2)))+k(s(vec2(2,-2)))+k(s(vec2(-2,2)))+k(s(vec2(2,2))))*.03125;
    if(uFirst>0.){ float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.12,1.3,l); }
    o = vec4(uEnc>0. ? sqrt(c/24.) : c,1.);
  }`;
  var UP = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uMix, uEnc;
  vec3 s(sampler2D t, vec2 d){ vec3 c = texture(t,vUv+d).rgb; return uEnc>0. ? c*c*24. : c; }
  void main(){
    vec3 c = s(uT,vec2(0))*4.;
    c += (s(uT,vec2(-1,0)*uPx)+s(uT,vec2(1,0)*uPx)+s(uT,vec2(0,-1)*uPx)+s(uT,vec2(0,1)*uPx))*2.;
    c += s(uT,vec2(-1,-1)*uPx)+s(uT,vec2(1,-1)*uPx)+s(uT,vec2(-1,1)*uPx)+s(uT,vec2(1,1)*uPx);
    c = s(uB,vec2(0)) + c/16.*uMix;
    o = vec4(uEnc>0. ? sqrt(c/24.) : c,1.);
  }`;

  /* ---------- composite: upscale, bloom, film curve, grain, quiet sky under the text ---------- */
  var COMP = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform sampler2D uT, uB; uniform vec2 uRes, uTRes, uCenter; uniform float uS, uEnc, uBloom, uExpo, uSeed; uniform vec4 uRect[4]; uniform float uRectK[4]; uniform float uFeather;
  vec3 dec(vec3 c){ return uEnc>0. ? c*c*24. : c; }
  // 5-tap Catmull-Rom upscale keeps strands and stars crisp when the scene is rendered small
  vec3 cat(vec2 uv){
    vec2 p = uv*uTRes, c = floor(p-.5)+.5, f = p-c;
    vec2 w0 = f*(-.5+f*(1.-.5*f)), w1 = 1.+f*f*(-2.5+1.5*f), w2 = f*(.5+f*(2.-1.5*f)), w3 = f*f*(-.5+.5*f);
    vec2 w12 = w1+w2, t0 = (c-1.)/uTRes, t3 = (c+2.)/uTRes, t12 = (c+w2/w12)/uTRes;
    vec3 r = dec(texture(uT,vec2(t12.x,t0.y)).rgb)*w12.x*w0.y + dec(texture(uT,vec2(t0.x,t12.y)).rgb)*w0.x*w12.y
      + dec(texture(uT,t12).rgb)*w12.x*w12.y + dec(texture(uT,vec2(t3.x,t12.y)).rgb)*w3.x*w12.y + dec(texture(uT,vec2(t12.x,t3.y)).rgb)*w12.x*w3.y;
    float w = w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;
    // stay inside the four nearest texels: no halos or stair-steps around the hot edges
    ivec2 q = ivec2(c-.5), hi = ivec2(uTRes)-1;
    vec3 a = dec(texelFetch(uT,clamp(q,ivec2(0),hi),0).rgb), b = dec(texelFetch(uT,clamp(q+ivec2(1,0),ivec2(0),hi),0).rgb),
         d = dec(texelFetch(uT,clamp(q+ivec2(0,1),ivec2(0),hi),0).rgb), e = dec(texelFetch(uT,clamp(q+1,ivec2(0),hi),0).rgb);
    return clamp(r/w,min(min(a,b),min(d,e)),max(max(a,b),max(d,e)));
  }
  vec3 film(vec3 v){ // ACES fit (Hill): rolls hot light to white, keeps embers saturated
    v = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;
    vec3 a = v*(v+.0245786)-.000090537, b = v*(.983729*v+.4329510)+.238081; v = a/b;
    return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);
  }
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){
    vec2 fp = gl_FragCoord.xy;
    vec3 c = abs(uTRes.x-uRes.x)<1. ? dec(texelFetch(uT,ivec2(fp),0).rgb) : cat(vUv);
    vec3 bl = dec(texture(uB,vUv).rgb);
    // warm spill; the shadow keeps most of its black
    float sh = length(fp-uCenter)/uS;
    c += (bl*vec3(1.3,1.,.78)+max(bl.r-bl.b,0.)*vec3(1.1,.24,.05))*uBloom*mix(.22,1.,smoothstep(.985,1.03,sh));
    float vg = length((fp-uRes*.5)/uRes); c *= 1.-.42*smoothstep(.36,.78,vg);
    for(int i=0;i<4;i++){
      vec4 r = uRect[i]; vec2 d = max(abs(fp-r.xy)-r.zw,0.);
      c *= 1.-uRectK[i]*(1.-smoothstep(0.,uFeather,length(d)));
    }
    c = film(c*uExpo);
    c = mix(12.92*c, 1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055, step(.0031308,c));
    float g = hash(fp+uSeed*vec2(37.,17.))+hash(fp+uSeed*vec2(11.,53.)+91.)-1.;
    float l = dot(c,vec3(.3,.6,.1));
    float inHole = smoothstep(1.0,.985,length(fp-uCenter)/uS);
    c += g*mix(.016*(.4+sqrt(l)*(1.-.9*l)), .005, inHole*step(l,.05));
    o = vec4(c,1.);
  }`;

  /* ---------- the galaxy being pulled apart: photo mesh, gas ribbon and stars, drawn over the scene in HDR ---------- */
  // Units: shadow radii from the hole, y up. uP.xy is the stream's centre line, evenly spaced: it starts on one of the
  // galaxy's own arms (0), leaves the disc at uCut and ends in the black hole's disk (1). uP.zw is the place in the photo that each sample came from.
  var TIDE = `#version 300 es
  precision highp float; precision highp int;
  uniform vec4 uP[97]; uniform vec2 uMid, uToClip, uDir; uniform vec4 uGal; uniform vec3 uTilt; uniform float uT, uStar, uWide, uCut, uTurn, uFlip;
  vec2 path(float s, out vec2 n){
    float x = clamp(s,0.,1.)*96., i = min(floor(x),95.); int k = int(i);
    vec2 a = uP[k].xy, b = uP[k+1].xy, t0 = uP[min(k+1,96)].xy-uP[max(k-1,0)].xy, t1 = uP[min(k+2,96)].xy-a, t = normalize(mix(t0,t1,x-i));
    n = vec2(-t.y,t.x); return mix(a,b,x-i);
  }
  vec2 photo(float s, out vec2 n){                       // the same, in the photo
    float x = clamp(s,0.,1.)*96., i = min(floor(x),95.); int k = int(i);
    vec2 a = uP[k].zw, b = uP[k+1].zw, c = mix(a,b,x-i); n = -normalize(c)*uFlip; return c;  // an arm is close to a circle: inward will do for across
  }
  float gone(float s){ return (s-uCut)/(1.-uCut); }      // below 0 the arm is still in the disc, then 0..1 along the bridge
  // as wide as the arm where it leaves the galaxy, a tight neck, then it fans out before the disk takes it
  float wide(float x){ float a = max(x,0.)/.30, b = (x-.74)/.15; return uWide*(.058 + .030*exp(-a*a) + .032*exp(-b*b))*(1.-.68*smoothstep(.72,.95,x)); }
  float along(float q){ return pow(q,1.5); }            // gas speeds up as it falls
  // a step of h across the path. On the inside of a tight bend the steps get shorter, so strands bunch up there and never fold over.
  vec2 across(float s, float h, vec2 n){
    vec2 n0, n1, a = path(s-.03,n0), b = path(s+.03,n1); float k = (n0.x*n1.y-n0.y*n1.x)/max(length(b-a),1e-4);
    return n*h/(1.+max(0.,h*k)*1.2);
  }
  // a point of the galaxy's own plane (unit disk) to the sky: spin, tilt, then the tide draws out the side facing the hole (galaxyAt in maw.js is the same map)
  vec2 galaxy(vec2 g){
    float c = cos(uGal.w), s = sin(uGal.w); g = vec2(c*g.x-s*g.y, s*g.x+c*g.y);
    g.y *= uTilt.z; g = vec2(uTilt.x*g.x-uTilt.y*g.y, uTilt.y*g.x+uTilt.x*g.y);
    vec2 d = uDir, e = vec2(-d.y,d.x); float u = dot(g,d), v = dot(g,e);
    float near = smoothstep(.05,.85,u), far = smoothstep(.2,.9,-u);
    u += .42*near*near - .16*far*far; v = v*(1.-.34*near) + .10*far*far;
    return uGal.xy + (d*u+e*v)*uGal.z;
  }
  vec4 clip(vec2 p){ return vec4(uMid+p*uToClip,0.,1.); }
  `;
  var SHOT = `uniform sampler2D uAtlas; uniform vec4 uCell; uniform float uFlip;
  vec4 shot(vec2 p){                                     // the photo, arms brightened and core calmed; a = opacity
    vec3 g = texture(uAtlas, uCell.xy+(vec2(p.x*uFlip,-p.y)*.5+.5)*uCell.zw).rgb; float r = length(p);
    return vec4(g*g*(.35+.95*g)*mix(vec3(1.12,.98,.80),vec3(.82,1.,1.32),smoothstep(.15,.6,r))*mix(.62,2.1,smoothstep(.10,.42,r)), min(.97,max(g.r,max(g.g,g.b))*2.));
  }
  `;
  var GALV = TIDE + `in vec2 p; out vec2 vP;
  void main(){ vP = p; gl_Position = clip(galaxy(p)); }`;
  var GALF = `#version 300 es
  precision highp float; in vec2 vP; out vec4 o; uniform float uGain, uEnc, uPeel;
  ` + SHOT + `void main(){
    float r = length(vP), th = degrees(atan(vP.y,vP.x*uFlip)); if(th<0.) th += 360.;
    // the outer part of the long arm is no longer in the disc: the ribbon carries it away
    float y = th-100., arm = .44+.0017*y+.000017*y*y;
    float out_ = smoothstep(uPeel-16.,uPeel+14.,th)*(1.-smoothstep(212.,245.,th))*smoothstep(arm-.22,arm-.05,r);
    vec4 g = shot(vP)*(1.-out_); vec3 c = g.rgb*uGain*smoothstep(1.,.86,r);
    o = vec4(uEnc>0. ? sqrt(c/24.) : c, g.a*smoothstep(1.,.8,r)*step(1e-3,uGain));
  }`;
  // In the disc the ribbon lies exactly on the photo's arm; past uCut it lets go of the disc and follows the path.
  var GASV = TIDE + `in vec2 p; out vec2 vP, vQ; out float vX, vK;
  void main(){
    vec2 n, m, c = path(p.x,n), q = photo(p.x,m); float x = gone(p.x), w = p.y*.17;
    vec2 in_ = galaxy(q+m*w)-galaxy(q);
    vP = p; vQ = q+m*w; vX = x; vK = smoothstep(.55,.95,p.x/uCut);
    gl_Position = clip(c+mix(in_, across(p.x,p.y*2.3*wide(x),n), smoothstep(0.,.16,x)));
  }`;
  var HEAT = `vec3 heat(float s){ // starlight, then gold, then the disk's own ember
    vec3 c = mix(vec3(.46,.62,1.30),vec3(1.36,.68,.36),smoothstep(.18,.50,s)); return mix(c,vec3(1.50,.42,.08),smoothstep(.48,.76,s)); }
  `;
  var GASF = `#version 300 es
  precision highp float; in vec2 vP, vQ; in float vX, vK; out vec4 o; uniform sampler2D uTurb; uniform vec2 uFlow; uniform float uGain, uEnc, uFeed;
  ` + HEAT + SHOT + `void main(){
    float s = vP.x, v = vP.y*2.3, q = pow(max(s,1e-4),1./1.5);
    vec4 lo = textureLod(uTurb, vec2(.6*q-uFlow.x+.13, .4), 3.5);
    v += (lo.b-.5)*1.1 + (lo.g-.6)*.9*vP.y;                 // the whole bundle wavers and frays
    vec4 a = texture(uTurb, vec2(.6*q-uFlow.x, v*.030+.31)), b = texture(uTurb, vec2(q-uFlow.y, v*.011+.67));
    float thread = smoothstep(.62,1.02,a.r*.62+b.r*.46), wisp = smoothstep(.50,.86,a.g*.5+b.g*.5), clump = smoothstep(.28,.72,a.b);
    float edge = smoothstep(1.,.72,abs(vP.y)), body = exp(-v*v*.95)*edge, core = exp(-v*v*4.)*edge;
    float d = body*(.07+2.1*thread*thread*(.35+.65*clump)+.55*wisp*clump) + core*(.07+1.5*thread*(.4+.6*clump));
    // near the disk the gas is drawn out into fine strands, and compressed so it cannot pile up into a blob
    float fine = texture(uTurb, vec2(.6*q-uFlow.x+.5, v*.075+.11)).r, x = vX, close = smoothstep(.42,.70,x);
    d *= mix(1., .18+1.5*smoothstep(.48,.92,fine), close); d /= 1.+d*1.5*close;
    float env = smoothstep(0.,.10,s)*mix(.25,1.,smoothstep(-.06,.20,x))*(1.-smoothstep(.86,1.,x));
    vec3 c = heat(x)*d*env*uGain*(.75+.35*smoothstep(.2,.6,x)+.8*smoothstep(.2,.36,x)*smoothstep(.66,.5,x)+4.2*smoothstep(.56,.84,x));
    // the photo's own arm, drawn out along the path until only gas is left of it
    vec4 ph = shot(vQ); float pw = vK*smoothstep(1.,.55,abs(vP.y))*(1.-smoothstep(.18,.58,x));
    c += ph.rgb*mix(vec3(1.15),heat(x)*1.2,smoothstep(.12,.45,x))*pw*uGain*(1.+.5*smoothstep(0.,.2,x));
    // where it lands the gas is shocked white-hot: a long flare that tapers into the band, lumpy with the same strands and clumps
    float land = smoothstep(.52,.84,x)*(1.-smoothstep(.88,1.,x));
    c += mix(vec3(1.5,.46,.10),vec3(1.6,1.02,.58),land*core)*uFeed*land*(exp(-v*v*2.6)*(.10+1.9*smoothstep(.45,.95,fine)*(.35+.65*clump))+.08*body)*uGain;
    o = vec4(uEnc>0. ? sqrt(c/24.) : c, max(ph.a*pw, min(.85,body*(.55+.6*wisp))*env*(1.-.85*smoothstep(.5,.72,x)))*step(1e-3,uGain));
  }`;
  // a: place in the stream (or galaxy radius), strand, scatter, brightness. k: 0 star, 1 soft gas, 2 galaxy star.
  var STARV = TIDE + `in vec4 a; in float k; out vec3 vC; out float vS; uniform float uGain;
  ` + HEAT + `float gs(float x){ return (x-.5)*2.2*(.35+abs(x-.5)*1.6); }
  void main(){
    vec2 pos; vec3 c; float hot = pow(a.w,5.), I = .22+1.5*hot, sz = uStar*(.50+.38*hot);
    if(k<1.5){
      float q = fract(a.x+uT), s = along(q); vec2 n, m = path(s,n);
      float x = gone(s), id = floor(a.y*9.), w = wide(x)*mix(.7,1.,smoothstep(0.,.2,x));
      float off = (id/8.-.5)*1.5 + .5*sin(6.2832*(s*1.1+id*.37)) + gs(a.z)*1.15;
      pos = m+across(s,off*w,n);
      I *= smoothstep(0.,.14,q)*mix(.6,1.,smoothstep(-.1,.1,x))*(1.-smoothstep(.56,.86,x));
      c = heat(x);
      float h = fract(a.y*91.7); c = h<.13 ? mix(vec3(1.5,.42,.62),c,smoothstep(.3,.7,x)) : mix(c,vec3(1.05,1.,.95),h*.30);
      if(k>.5){ sz = uStar*(5.+9.*a.w); I = .026*smoothstep(0.,.12,x)*(1.-smoothstep(.80,1.,x)); pos = m+across(s,off*w*.8,n); }
    } else {                                          // stars of the galaxy itself, and the ones shed around it
      float r = .22+.75*a.x, th = (a.y+uTurn)*6.2832; pos = galaxy(r*vec2(cos(th),sin(th)));
      I *= .75*(1.-smoothstep(.5,.85,r)); c = a.z<.2 ? vec3(1.5,.45,.65) : mix(vec3(.70,.84,1.25),vec3(1.1,.95,.8),step(.75,a.z));
    }
    vC = c*I*uGain; vS = sz;
    gl_Position = clip(pos); gl_PointSize = ceil(sz*5.)+1.;
  }`;
  var STARF = `#version 300 es
  precision highp float; in vec3 vC; in float vS; out vec4 o; uniform float uEnc;
  void main(){ vec2 d = (gl_PointCoord-.5)*(ceil(vS*5.)+1.); vec3 c = vC*max(0.,exp(-dot(d,d)/(2.*vS*vS))-.04); o = vec4(uEnc>0. ? sqrt(c/24.) : c, 0.); }`;

  window.MAW_SHADERS = { VERT: VERT, BAKE: BAKE, SCENE: SCENE, DOWN: DOWN, UP: UP, COMP: COMP, GAL: [GALV, GALF], GAS: [GASV, GASF], STAR: [STARV, STARF] };
})();
