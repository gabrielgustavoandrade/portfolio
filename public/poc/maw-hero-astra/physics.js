// Lengths in Schwarzschild radii. Columns cluster quadratically about b_crit.
// Rows 1..513 store inverse radii at angles 0..2pi, row 0 the escape bend.
export function geodesics() {
  const w = 2048, h = 514, data = new Float32Array(w*h)
  const step = Math.PI/256, bc = Math.sqrt(27)/2
  for (let j=0; j<w; j++) {
    const x = 3.5*j/(w-1)-1
    const b = bc * (1+x*Math.abs(x))
    // Schwarzschild null Binet equation, u'' = 1.5u² - u
    // Leapfrog, with the exact initial step through order phi³.
    let u = 0, delta = Math.sin(step)/Math.max(.001,b), i=0
    for (; i<1800 && u>=0 && u<1; i++) {
      if (i<=512) data[(1+i)*w+j] = u
      delta += step*step*u*(1.5*u-1)
      u += delta
    }
    if (u>=1) {
      for (;i<=512;i++) data[(1+i)*w+j] = 1
    } else {
      data[j] = (i-u/delta)*step - Math.PI
    }
  }
  return {w,h,data}
}

// Sample Planck radiance in three bands relative to daylight, in linear light.
export function spectrum(){
  const data = new Uint8Array(64*3)
  for(let i=0;i<64;i++){
    const temp = 1500 + 10500*i/63
    const rgb = [680,535,445].map(nm =>
      Math.expm1(14387769/(nm*6500))/Math.expm1(14387769/(nm*temp)))
    const peak = Math.max(...rgb)
    rgb.forEach((c,j)=>data[3*i+j]=Math.round(255*c/peak))
  }
  return data
}

export function fields(){
  let seed=2150
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const noise = Uint8Array.from({length:512*512},()=>random()*256)
  const n=1536, stars=new Uint8Array(n*n)
  for(let k=0;k<85000;k++){
    const x=random()*n,y=random()*n
    const mag = random()**6
    const amp = 11+random()*23+mag*180, width=.36+mag**6*.52
    const r=mag>.88?6:2
    for(let i=Math.floor(x)-r;i<=x+r;i++){
      for(let j=Math.floor(y)-r;j<=y+r;j++){
        const d=(i-x)**2+(j-y)**2, idx=((j+n)%n)*n+(i+n)%n
        const intensity=Math.exp(-d/(2*width*width))+.12*mag**6*Math.exp(-d/10)
        stars[idx]=Math.min(255,stars[idx]+Math.round(amp*intensity))
      }
    }
  }
  return {noise,stars}
}
