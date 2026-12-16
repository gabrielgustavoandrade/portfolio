import {renderer} from './renderer.js'

const params=new URLSearchParams(location.search)
const capture=params.get('capture')==='1'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const root=document.documentElement
const canvas=document.querySelector('canvas')
const motion=document.querySelector('#motion')
const texts=[...document.querySelectorAll('[data-pt]')]
const languages=[...document.querySelectorAll('.languages button')]
let paused=reduced.matches, view, time=0, scale=.62, last, animation
let resolve
const ready=new Promise(r=>resolve=r)
const api=window.MAW={ready,size:{},render(){
  view?.draw(time,camera.x,camera.y)
}}
const control={ready,webgl:false,script:null,step:dt=>renderAt(time+dt)}
if(capture){
  window.__maw=control
  window.renderAt=renderAt
}

function updateMotion(){
  root.classList.toggle('stopped',paused)
  const labels=root.lang==='pt'?['Pausar animação','Retomar animação']:['Pause motion','Resume motion']
  motion.setAttribute('aria-label',labels[Number(paused)])
}
function translate(lang){
  root.lang=lang==='pt'?'pt':'en'
  for(const el of texts){
    el.dataset.en??=el.textContent
    el.textContent=el.dataset[root.lang]
  }
  languages.forEach(btn=>btn.setAttribute('aria-pressed',btn.lang===root.lang))
  updateMotion()
}
translate(params.get('lang'))
for(const btn of languages) btn.onclick=()=>{
  translate(btn.lang)
  const url=new URL(location.href)
  url.searchParams.set('lang',btn.lang)
  history.replaceState(null,'',url)
}

function spring(){return {x:0,y:0,vx:0,vy:0,anchor:null}}
let camera=spring(),finger=null,activeId=null
function move(cam,point,dt){
  if(!point)cam.anchor=null
  else if(!cam.anchor)cam.anchor=[...point]
  const dx=point?Math.tanh((point[0]-cam.anchor[0])*3.6/canvas.clientWidth):0
  const dy=point?Math.tanh((point[1]-cam.anchor[1])*3.6/canvas.clientHeight):0
  const k=point?16:6
  cam.vx+=(k*k*(dx-cam.x)-1.55*k*cam.vx)*dt
  cam.vy+=(k*k*(dy-cam.y)-1.55*k*cam.vy)*dt
  cam.x+=cam.vx*dt
  cam.y+=cam.vy*dt
}
window.addEventListener('pointerdown',e=>{
  if(paused||activeId!==null||e.target.closest?.('button,a'))return
  activeId=e.pointerId
  finger=[e.clientX,e.clientY]
  camera.anchor=finger
})
window.addEventListener('pointermove',e=>{
  if(e.pointerId===activeId)finger=[e.clientX,e.clientY]
})
function release(){
  activeId=null
  finger=camera.anchor=null
}
for(const type of ['pointercancel','pointerup','blur']) window.addEventListener(type,release)

gsap.ticker.lagSmoothing(0)
if(capture){
  gsap.globalTimeline.pause(0)
  gsap.globalTimeline.autoRemoveChildren=false
}
const intro=gsap.timeline({paused:!capture,defaults:{ease:'expo.out'}})
  .from('.first span',{yPercent:107,duration:.81},.09)
  .from('.last span',{yPercent:107,duration:.84},.24)
  .from('header > *,nav a',{opacity:0,y:-9,duration:.47,stagger:.041},.41)
  .from('section > *',{opacity:0,y:14,duration:.62,stagger:.078},.54)
let entered=reduced.matches
intro.render(entered?intro.duration():0,true,true)
function finishIntro(){
  entered=true
  intro.progress(1)
}

function simulate(dt){
  if(!finger&&!camera.x&&!camera.y&&!camera.vx&&!camera.vy)return
  for(let left=dt;left>0;left-=1/120)move(camera,finger,Math.min(left,1/120))
}
function renderAt(t){
  if(!paused){
    if(control.script){
      camera=spring()
      for(let i=0;i<=Math.floor(t*120);i++)move(camera,control.script(i/120),i===0?0:1/120)
      move(camera,control.script(t),t-Math.floor(t*120)/120)
    }else simulate(Math.max(0,t-time))
    time=t
    if(!entered){
      if(capture){
        gsap.globalTimeline.render(t,true,true)
        gsap.ticker.sleep()
      }else{
        intro.time(t)
        entered=t>=intro.duration()
      }
    }
  }
  api.render()
}
let samples=0,elapsed=0
function live(now){
  const dt=last===undefined?0:(now-last)*.001
  last=now
  if(dt>0){
    elapsed+=dt
    samples++
    if(elapsed>1.2&&samples>=4){
      const fps=samples/elapsed
      const next=fps<32?Math.max(.42,scale-.1):fps>55?Math.min(.62,scale+.05):scale
      if(next!==scale){
        scale=next
        view.resize(scale)
      }
      samples=elapsed=0
    }
  }
  renderAt(time+Math.min(dt,.35))
  animation=requestAnimationFrame(live)
}
function schedule(){
  cancelAnimationFrame(animation)
  last=undefined
  if(!capture&&!paused&&view&&!document.hidden)animation=requestAnimationFrame(live)
}
motion.onclick=()=>{
  paused=!paused
  release()
  if(paused)finishIntro()
  updateMotion()
  schedule()
}
reduced.onchange=()=>{
  paused=reduced.matches
  if(paused)finishIntro()
  updateMotion()
  schedule()
}
document.addEventListener('visibilitychange',schedule)
window.addEventListener('resize',()=>{
  view?.resize(scale)
  api.render()
})
function fallback(){
  cancelAnimationFrame(animation)
  view=null
  control.webgl=false
  root.classList.add('no-webgl')
  intro.progress(1)
  motion.hidden=true
}
canvas.addEventListener('webglcontextlost',fallback)
try{
  ;[view]=await Promise.all([renderer(canvas,api.size),document.fonts.ready])
  view.resize(scale)
  control.webgl=true
  renderAt(0)
  schedule()
}catch(e){
  console.warn(e)
  fallback()
}
window.sceneReady=true
resolve()
