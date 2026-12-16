import {vertex,scene,composite} from './shaders.js'
import {geodesics,fields,spectrum} from './physics.js'

export async function renderer(canvas,size){
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false})
  if(!gl) throw Error('WebGL2 unavailable')
  const images=Promise.all(['atlas','milkyway','earth_day','earth_night','earth_cs'].map(async file=>{
    const im=new Image()
    im.src='./assets/sky/'+file+'.webp'
    await im.decode()
    return im
  }))
  function shader(type,src){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,src)
    gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
    return sh
  }
  const vs=shader(gl.VERTEX_SHADER,vertex)
  function program(source){
    const p=gl.createProgram()
    gl.attachShader(p,vs)
    gl.attachShader(p,shader(gl.FRAGMENT_SHADER,source))
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    const uniforms={}
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const {name}=gl.getActiveUniform(p,i)
      uniforms[name]=gl.getUniformLocation(p,name)
    }
    return {p,u:uniforms}
  }
  const sky=program(scene), post=program(composite)
  const tt=gl.TEXTURE_2D
  let slot=0
  function sampler(pass,name,repeat,mips){
    gl.useProgram(pass.p)
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.uniform1i(pass.u[name],slot++)
    const tex=gl.createTexture()
    gl.bindTexture(tt,tex)
    gl.texParameteri(tt,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    gl.texParameteri(tt,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(tt,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(tt,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
    return tex
  }
  const lut=geodesics()
  sampler(sky,'path',false,false)
  gl.texImage2D(tt,0,gl.R16F,lut.w,lut.h,0,gl.RED,gl.FLOAT,lut.data)
  sampler(sky,'ramp',false,false)
  gl.texImage2D(tt,0,gl.RGB,64,1,0,gl.RGB,gl.UNSIGNED_BYTE,spectrum())
  const {noise,stars}=fields()
  for(const [name,n,arr] of [['noiseMap',512,noise],['stars',1536,stars]]){
    sampler(sky,name,true,true)
    gl.texImage2D(tt,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,arr)
    gl.generateMipmap(tt)
  }
  ;(await images).forEach((im,i)=>{
    sampler(sky,['atlas','milky','dayMap','nightMap','cloudMap'][i],i>1,true)
    gl.texImage2D(tt,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
    gl.generateMipmap(tt)
  })
  gl.useProgram(post.p)
  gl.uniform1i(post.u.path,0)
  gl.uniform1i(post.u.stars,3)
  const buffer=gl.createFramebuffer()
  const frame=sampler(post,'frame',false,true)
  function resize(scale){
    const {clientWidth:w,clientHeight:h}=canvas
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt(4500000/(w*h)))
    size.w=canvas.width=Math.round(w*dpr)
    size.h=canvas.height=Math.round(h*dpr)
    size.sw=Math.round(size.w*scale)
    size.sh=Math.round(size.h*scale)
    gl.bindTexture(tt,frame)
    gl.texImage2D(tt,0,gl.RGBA,size.sw,size.sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tt,frame,0)
  }
  function draw(t,x,y){
    const {w,h,sw,sh}=size
    const mobile=w/h<.75
    const radius=mobile?Math.min(w*.297,h*.139):Math.min(h*.181,w*.179)
    const cx=.5+.023*x, cy=(mobile?.545:.5)-.033*y
    const dx=x*.53+.026*Math.sin(t*.25-1.25)
    const dy=y*.37+.023*Math.sin(t*.33-1.65)
    function use({p,u},width,height,target){
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      gl.viewport(0,0,width,height)
      gl.useProgram(p)
      gl.uniform2f(u.screen,w,h)
      gl.uniform2f(u.center,cx,cy)
      gl.uniform1f(u.radius,radius)
      gl.uniform1f(u.phone,mobile?1:0)
      gl.uniform2f(u.cam,dx,dy)
    }
    use(sky,sw,sh,buffer)
    gl.uniform1f(sky.u.time,t)
    const earth=mobile?Math.min(.98,w*.32/radius):Math.min(1.13,w*.156/radius)
    const ex=((mobile?.973:.962)-.5)*w/radius
    const ey=mobile?(.185-.545)*h/radius-earth:.139*h/radius
    const dist=Math.hypot(ex,ey)
    const bend=lut.data[Math.min(2047,Math.round((Math.sqrt(dist-1)+1)/3.5*2047))]
    const ratio=1-.93*bend/dist
    gl.uniform2f(sky.u.planet,ex*ratio,ey*ratio)
    gl.uniform1f(sky.u.earthSize,earth)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.generateMipmap(tt)
    use(post,w,h,null)
    gl.uniform1f(post.u.lod,Math.log2(radius*sw/w*.093))
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {draw,resize}
}
