const tau=2*Math.PI
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function context(canvas,dpr=2,w=canvas.clientWidth,h=canvas.clientHeight){
 let k=Math.min(devicePixelRatio,dpr)
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
 canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
 }
 let c=canvas.getContext('2d')
 c.setTransform(k,0,0,k,0,0)
 return [c,w,h]
}
function haze(c,x,y,r,colors){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 for(let [t,col] of colors)g.addColorStop(t,col)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function star(c,x,y,r,rgb,ray=true,rayRadius=r){
 haze(c,x,y,r*8,[[0,'rgba('+rgb+',1)'],[.11,'rgba('+rgb+',.65)'],[.32,'rgba('+rgb+',.18)'],[1,'rgba('+rgb+',0)']])
 c.fillStyle='#fffefa'
 if(ray){
 c.save();c.translate(x,y);c.scale(rayRadius,rayRadius)
 c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(.2,-.2,4,0);c.quadraticCurveTo(.2,.2,0,6);c.quadraticCurveTo(-.2,.2,-4,0);c.quadraticCurveTo(-.2,-.2,0,-6);c.fill();c.restore()
 }
 c.beginPath();c.arc(x,y,r*.67,0,tau);c.fill()
}
function scatter(c,w,h,seed){
 let rng=rand(seed)
 for(let i=0;i<w*h*.0025;i++){
 let x=rng()*w,y=rng()*h,l=rng()
 c.globalAlpha=.14+rng()*.73
 if(l>.983)star(c,x,y,.5+rng()*1.05,rng()>.75?'255,214,160':'175,207,255',l>.996)
 else{
 c.fillStyle=rng()>.45?'#d6e6ff':'#a1c2ec'
 c.beginPath();c.arc(x,y,.15+.8*Math.pow(rng(),3),0,tau);c.fill()
 }
 }
 c.globalAlpha=1
}
function initSky(){
 let [c,w,h]=context($('#sky'))
 paintSky(c,w,h)
}
function paintSky(c,w,h){
 c.fillStyle='#040813';c.fillRect(0,0,w,h)
 haze(c,.61*w,.39*h,.58*w,[[0,'#243d62'],[.62,'#101c35'],[1,'#05091500']])
 haze(c,.23*w,.84*h,.52*w,[[0,'#552b393d'],[1,'#140f2700']])
 scatter(c,w,h,92)
}
let dwarf,particles,lastFrame=-200,dwarfZoom=0
function buildDwarf(d=740){
 let disk=document.createElement('canvas')
 disk.width=d;disk.height=d
 let g=disk.getContext('2d'),im=g.createImageData(d,d),r=rand(81)
 let noise=Array.from({length:65536},()=>r())
 function field(x,y){
 let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
 let n=(x,y)=>noise[(x&255)+256*(y&255)]
 return (n(i,j)*(1-a)+n(i+1,j)*a)*(1-b)+(n(i,j+1)*(1-a)+n(i+1,j+1)*a)*b
 }
 for(let j=0;j<d;j++)for(let i=0;i<d;i++){
 let x=2*i/d-1,y=2*j/d-1,z=Math.sqrt(1-x*x-y*y)
 if(!z)continue
 let u=Math.atan2(x,z),v=Math.asin(y),t=v+.055*field(u*5,v*8)+.016*field(u*16,v*34)+.034*Math.sin(3*u+v*5)
 let n=.32*field(5*u,t*40)+.23*field(u*10,t*94)+.1*field(u*35,t*170)+.06*r()
 let q=(.48+n+.15*Math.sin(t*25)+.08*Math.cos(t*64))*Math.pow(.52-.33*x-.33*y+.12*z,1.5)
 let edge=Math.pow(1-z,3)*(.7-.45*x-.3*y)
 let k=4*(j*d+i)
 im.data[k]=245*q+195*edge;im.data[k+1]=105*q*q+80*edge;im.data[k+2]=30*q*q+34*edge+10;im.data[k+3]=255
 }
 g.putImageData(im,0,0);return disk
}
// Illustration only. Each tuple is a projected offset, depth, relative radius
// and axial tilt. The centre object remains in view as the camera retreats.
const dwarfField=[
 [-.35,-.21,3,.78,-.33],[-.18,-.31,11,.76,.12],[.08,-.275,6,.92,-.42],
 [.305,-.19,.7,.92,.27],[-.135,-.123,2,.8,.23],[.17,-.09,12,.76,-.1],
 [-.28,.035,.25,.82,-.28],[.395,.045,5,.91,.55],[-.393,.192,9,.84,.12],
 [-.105,.21,5,.96,.43],[.223,.18,.48,.96,-.34],[.03,.322,16,.83,-.24],
 [.36,.302,12,.83,.15],[-.255,.327,8,.74,.35],[.003,-.157,20,.75,.37],
 [.105,.104,18,.72,-.31],[-.197,.137,16,.82,.43],[.257,-.332,19,.85,.1]
]
function renderDwarfs(c,w,h,zoom=dwarfZoom,texture=null){
 if(!texture)texture=dwarf||(dwarf=buildDwarf())
 const r=Math.min(w,h),distance=5**zoom
 const spanX=Math.min(w,1.48*h),spanY=Math.min(h,1.22*w)
 function sphere(x,y,radius,angle,alpha){
   c.save()
   c.translate(x,y);c.rotate(angle)
   c.globalAlpha=alpha
   haze(c,0,0,radius*1.85,[[0,'#ff702fb3'],[.53,'#ed4e1857'],[.56,'#c0391630'],[1,'#80221300']])
   c.drawImage(texture,-radius,-radius,2*radius,2*radius)
   c.restore()
 }
 if(zoom>0){
   for(const [u,v,z,size,tilt] of dwarfField){
     const perspective=(5+z)/(distance+z)
     const x=spanX*u*perspective,y=spanY*v*perspective
     const radius=.282*r*size/(distance+z)
     const edge=Math.min(w*.5-Math.abs(x),h*.425-Math.abs(y))
     const alpha=smooth((zoom-.05)/.55)*smooth(edge/(radius*1.65))
     if(alpha>0)sphere(x,y,radius,tilt,alpha)
   }
 }
 sphere(0,0,.282*r/distance,-.24,1)
}
let diskStarted=0
function prepareDisk(){
 if(particles)return
 const rng=rand(104)
 particles=Array.from({length:16800},()=>{
   const ring=[.2,.29,.36,.54,.68,.84][~~(rng()*6)]
   const a=ring+(rng()+rng()-1)*.074
   return [a,rng()*tau,(rng()-.5)*(.016+a*.033),.2+rng()**4*1.3,rng(),.088/Math.pow(a,1.5)]
 })
}
function renderScience(now=performance.now()){
 let [c,w,h]=context($('#diagram canvas')),r=Math.min(w,h)
 c.clearRect(0,0,w,h)
 c.save();c.translate(w*.5,h*.47)
 if(discovery===0){
 renderDwarfs(c,w,h)
 }else{
 // Keep the two objects distinct. Light the central star first, then reveal
 // the orbiting dust from the inner rings outwards, using one continuous clock.
 const t=reduced?0:Math.max(0,now-diskStarted)*.001
 renderDisk(c,r,t)
 }
 c.restore()
}
function renderDisk(c,r,t){
 prepareDisk()
 const light=reduced?1:smooth((t-.055)/.53)
 c.rotate(-.35)
 c.globalCompositeOperation='lighter'
 c.globalAlpha=light
 haze(c,0,0,r*.32,[[0,'#fff'],[.13,'#ffbc74'],[.25,'#ed6f3066'],[1,'#fc3c1000']])
 star(c,0,0,r*.046,'255,189,114',false)
 for(let [a,b,z,s,l,speed] of particles){
 const visibility=reduced||t>=1?1:smooth((t-.16-a*.48)/.39)
 if(!visibility)continue
 let theta=b+t*speed,depth=Math.sin(theta)
 let k=r*.56/(1-.12*a*depth)
 c.globalAlpha=(.38+.58*l)*visibility
 c.fillStyle=a<.37?'#ffba71':l<.7?'#a58275':'#b8d7ff'
 c.fillRect(k*a*Math.cos(theta),k*(a*depth*.31+z),s,s)
 }
}
function play(ms){
 if(current===2&&!document.hidden)wander(ms)
 if(ms-lastFrame>31&&!document.hidden){
 if(current===3&&discovery===1&&!reduced)renderScience(ms)
 if(current===4)film.tick(ms)
 lastFrame=ms
 }
 requestAnimationFrame(play)
}
