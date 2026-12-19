// The first shot uses the real field. Subsequent shots model one possible
// compression and collapse, without assigning an observed star to this event.
function createFormation(){
 const canvas=$('#birthScene'),controls=$('#birthControls'),startButton=$('#birthOpen')
 const buttons=all('#birthControls [data-phase]'),playButton=$('#birthPlay'),regions=$('#nursery')
 const shots=[
   [0,2.25,'年轻恒星释放能量','上方大质量恒星的强烈辐射和恒星风，推挤着下方的橙红色云墙。'],
   [4.2,7.55,'云气被挤得更密','看云墙里的这团气体。压力从一侧传来，原本分散的粒子靠得更近了。'],
   [9.2,12.35,'引力让气体向内收缩','气团足够密时，可能在自身引力下收缩。中心逐渐升温，形成原恒星。'],
   [14.2,17.6,'一颗恒星诞生','原恒星吸收气体，逐渐长成恒星。']
 ]
 const duration=20,end=i=>shots[i+1]?.[0]??duration
 let active=false,playing=false,time=0,stamp=0,frame=0,phase=-1
 let field,layout,photoView,gas
 const easing=(a,b,t)=>smooth((t-a)/(b-a))
 const mix=(a,b,f)=>a+(b-a)*f
 function run(on){
   playing=on
   cancelAnimationFrame(frame)
   const done=time>=duration
   playButton.title=on?'暂停演示':done?'重新播放':'播放演示'
   playButton.setAttribute('aria-label',playButton.title)
   const icon=playButton.querySelector('path')
   icon.setAttribute('d',on?'M8 5v14M16 5v14':done?'M4 10a8 8 0 1 1 1 7M4 4v6h6':'M7 4l12 8-12 8Z')
   icon.setAttribute('stroke-width',on?'3':done?'2':'1')
   icon.setAttribute('fill',on||done?'none':'currentColor')
   if(on){stamp=performance.now();frame=requestAnimationFrame(tick)}
 }
 function tick(now){
   if(!active||!playing)return
   const elapsed=now-stamp
   if(elapsed>=30){
     stamp=now
     time=Math.min(duration,time+Math.min(elapsed,120)*.001)
     render()
   }
   if(time>=duration)run(false)
   else frame=requestAnimationFrame(tick)
 }
 function toggle(){
   if(time>=duration){time=0;render()}
   run(!playing)
 }
 function go(i){
   time=shots[clamp(i,0,3)][1]
   run(false)
   render()
 }
 function open(){
   if(active)return
   cancelAnimationFrame(anim);clearTimeout(tapTimer);clearTimeout(idleTimer)
   fingers.clear();last=0
   explore.classList.remove('idle');explore.classList.add('forming')
   voyage.style.transition='none';voyage.style.transform='none'
   active=true;phase=-1;time=reduced?shots[0][1]:0
   canvas.hidden=controls.hidden=$('#storyBack span').hidden=false
   map.inert=startButton.hidden=$('#ticks').hidden=true
   $('#storyBack').setAttribute('aria-label','返回全景')
   $('#dismiss').setAttribute('aria-label','关闭演示')
   $('#progress').textContent='科学示意 · 时间与尺度已压缩'
   if(!gas)gas=makeCloud()
   resize()
   run(!reduced)
   playButton.focus({preventScroll:true})
 }
 function stop(){
   if(!active)return
   active=false
   run(false)
   canvas.hidden=controls.hidden=$('#storyBack span').hidden=true
   map.inert=startButton.hidden=$('#ticks').hidden=false
   $('#storyBack').setAttribute('aria-label','上一处')
   $('#dismiss').setAttribute('aria-label','收起讲解')
   explore.classList.remove('forming')
   regions.style.removeProperty('opacity')
   canvas.width=canvas.height=1
   field=layout=null
 }
 function back(){
   focusStory(recap,false)
   startButton.focus({preventScroll:true})
 }
 function key(e){
   if(e.key==='Escape')back()
   else if(e.key==='ArrowLeft')go(phase-1)
   else if(e.key==='ArrowRight')go(phase+1)
   else if(e.key===' '&&!e.target.closest('button'))toggle()
   else return
   e.preventDefault()
 }
 buttons.forEach((button,i)=>button.onclick=()=>go(i))
 startButton.onclick=open
 playButton.onclick=toggle
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)run(false)})
 $('#about').addEventListener('click',()=>{if(active)run(false)})
 function update(){
   let step=0
   while(step+1<shots.length&&time>=end(step))step++
   if(phase!==step){
     phase=step
     $('#storyTitle').textContent=shots[step][2]
     $('#storyText').textContent=shots[step][3]
     setInsight($('#storyAnswer'),step===3?2:null)
     buttons.forEach((b,i)=>i===phase?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
   }
   buttons.forEach((b,i)=>b.style.setProperty('--filled',100*clamp((time-shots[i][0])/(end(i)-shots[i][0]))+'%'))
 }
 function resize(){
   update()
   photoView=recapFrame()
   const card=$('.story').getBoundingClientRect()
   const top=$('header').offsetHeight,bottom=portrait()?card.top:innerHeight-$('nav').offsetHeight
   const left=portrait()?0:card.right
   const width=innerWidth-left-(portrait()?0:innerWidth*.035)
   const size=Math.min(width,bottom-top)
   layout={x:left+width*.5,y:(top+bottom)*.5,size}
   field=context(canvas,Math.min(2,1800/Math.max(innerWidth,innerHeight)))
   render()
 }
 function render(){
   update()
   const [c,w,h]=field,{x,y,size}=layout
   const t=time,zoom=easing(3.15,5.55,t),scene=easing(3.8,5.55,t)
   const view=photoView
   if(scene<1){
     const scale=view.w*(1+zoom*1.55)
     const targetX=mix(view.x+.24*view.w,x,zoom)-.24*scale
     const targetY=mix(view.y+.60*view.w*ratio,y,zoom)-.60*scale*ratio
     if(v.w!==scale||v.x!==targetX||v.y!==targetY){
       v={w:scale,x:targetX,y:targetY};drawPlane()
     }
   }
   regions.style.opacity=1-easing(2.85,3.65,t)
   c.clearRect(0,0,w,h)
   c.save()
   if(scene<1){
     c.globalAlpha=1-scene
     paintWind(c,t,v)
   }
   if(scene>0){
     const k=size/520*(.74+.26*zoom)
     c.globalAlpha=scene
     c.fillStyle='#030816ed'
     c.fillRect(0,0,w,h)
     c.translate(x,y);c.scale(k,k)
     drawCloud(c,gas,t,scene)
   }
   c.restore()
 }
 return {active:()=>active,stop,back,resize,key}
}

// Light and wind travel from the cluster towards the illuminated ridge.
function paintWind(c,t,view){
 const x=view.x+view.w*.38,y=view.y+view.w*ratio*.12
 const dx=-.14*view.w,dy=.48*view.w*ratio
 const length=Math.hypot(dx,dy),scale=length/300,angle=Math.atan2(-dx,dy)
 const fade=c.globalAlpha*smooth(t/.65)
 c.save()
 c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
 const shade=c.createRadialGradient(0,145,0,0,145,260)
 shade.addColorStop(0,'#020f27b8');shade.addColorStop(.73,'#05112930');shade.addColorStop(1,'#020f2700')
 c.globalAlpha=fade;c.fillStyle=shade;c.fillRect(-270,-130,540,545)
 c.globalCompositeOperation='lighter'
 haze(c,0,0,85,[[0,'#fffffc'],[.25,'#8fcbff9a'],[1,'#539aff00']])
 const rng=rand(54)
 for(let i=0;i<150;i++){
   let a=(rng()-.5)*.85,r=(rng()+t*(.46+rng()*.32))%1
   if(r>t*.64)continue
   let wave=r*282,tip=3+rng()*23
   c.globalAlpha=fade* Math.sin(r*Math.PI)**.45*(.28+rng()*.55)
   c.save();c.rotate(a)
   let g=c.createLinearGradient(0,wave-tip,0,wave)
   g.addColorStop(0,'#66caff00');g.addColorStop(1,i%4?'#a2dfff':'#ffffe6')
   c.fillStyle=g;c.fillRect(0,wave-tip,.45+rng()*.9,tip)
   c.restore()
 }
 // The fan and the three arrows deliberately share a direction.
 for(let i=-1;i<=1;i++){
   c.save();c.rotate(.21*i)
   let b=72+smooth((t-.2-.13*i)/1.6)*182
   c.globalAlpha=fade*.95
   arrow(c,0,64,0,b,1.65/Math.sqrt(scale),12)
   c.restore()
 }
 for(let i=0;i<3;i++){
   const p=(t*.59+i/3)%1
   if(p>t*.59)continue
   c.globalAlpha=fade*Math.sin(p*Math.PI)*.66
   c.strokeStyle='#b9ebff';c.lineWidth=1.3
   c.beginPath();c.arc(0,0,38+236*p,1.17,1.97);c.stroke()
 }
 c.globalAlpha=fade*smooth((t-1.65)/1.5)
 haze(c,0,289,81,[[0,'#fff2b4cc'],[.45,'#ff994932'],[1,'#ff6b3300']])
 c.restore()
}

function arrow(c,x1,y1,x2,y2,width,tip){
 const distance=Math.hypot(x2-x1,y2-y1)
 if(distance<=tip)return
 c.save();c.translate(x2,y2);c.rotate(Math.atan2(y2-y1,x2-x1))
 let g=c.createLinearGradient(-distance,0,0,0)
 g.addColorStop(0,'#ffedbc00');g.addColorStop(.52,'#ffe8b9');g.addColorStop(1,'#fff9e6')
 c.lineWidth=width;c.strokeStyle=g;c.lineCap=c.lineJoin='round'
 c.beginPath();c.moveTo(-distance,0);c.lineTo(0,0);c.moveTo(-tip,-tip*.52);c.lineTo(0,0);c.lineTo(-tip,tip*.52);c.stroke()
 c.restore()
}

// Reusable wisps with a turbulent density field. Only textures are cached.
// Each gas parcel below has its own depth, compression and inward trajectory.
function makeCloud(){
 const rng=rand(1978)
 const table=Float32Array.from({length:16384},rng)
 function noise(x,y){
   let i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
   const row=(j&127)*128,next=((j+1)&127)*128
   i&=127
   const k=(i+1)&127
   return (table[row+i]*(1-a)+table[row+k]*a)*(1-b)
         +(table[next+i]*(1-a)+table[next+k]*a)*b
 }
 function wisp(red,green,blue){
   const n=160,buffer=document.createElement('canvas')
   buffer.width=buffer.height=n
   const c=buffer.getContext('2d'),im=c.createImageData(n,n)
   const ox=rng()*100,oy=rng()*100
   for(let i=0;i<n*n;i++){
     const u=2*(i%n)/n-1,v=2*Math.floor(i/n)/n-1
     let edge=1-u*u-v*v
     if(edge<0)continue
     const x=ox+u*2.2+noise(ox+u,oy+v)*2,y=oy+v*2+noise(ox+u*2,oy+v*2)
     let density=0
     for(let j=1,p=.52;j<=64;j*=2,p*=.58)density+=p*noise(x*j,y*j)
     let filaments=Math.max(0,density-.29)*2.5
     const bright=.42+.60*filaments
     im.data[i*4]=red*bright;im.data[i*4+1]=green*bright;im.data[i*4+2]=blue*bright
     im.data[i*4+3]=255*clamp(filaments**2.6*edge**2)
   }
   c.putImageData(im,0,0)
   return buffer
 }
 const textures=[[223,63,30],[241,112,40],[185,52,31],[246,158,74],[72,122,174],[16,11,28]].map(rgb=>wisp(...rgb))
 const bell=()=>rng()+rng()+rng()-1.5
 const gas=[],dust=[]
 for(let i=0;i<3900;i++){
   const fog=i<290
   let x=bell()*196,z=bell()*175
   let y=bell()*136-39+24*Math.sin(x*.027+1)+14*Math.cos(x*.05+z*.04)
   const outer=Math.hypot(x,y+39,z)
   const layer=clamp((outer-93)/146)
   const parcel={
     x,y,z,layer,shift:rng(),phase:rng()*tau,
     temp:Math.min(3,Math.floor(rng()*3+(y<0?.98:0))),
     r:fog?42+rng()*72:.32+rng()**3*1.32,
     alpha:fog?.095+rng()*.17:.33+rng()*.65
   }
   if(fog){
     if(i%7===0)parcel.temp=5
     else if(outer>145&&i%3===0)parcel.temp=4
     gas.push(parcel)
   }else dust.push(parcel)
 }
 gas.sort((a,b)=>a.z-b.z)
 return {textures,gas,dust}
}

function drawCloud(c,field,t,opacity){
 const {textures,gas,dust}=field
 const ramp=(a,b)=>smooth((t-a)/(b-a))
 const press=ramp(5.45,9.18),fall=ramp(9.12,15),hot=ramp(11.3,15.6)
 const ignition=ramp(15.9,18.55),blow=ramp(17.2,20)
 c.save()
 c.globalAlpha=opacity
 haze(c,0,0,550,[[0,'#1f2b43c7'],[.56,'#12224082'],[1,'#05091500']])
 const rng=rand(752)
 for(let i=0;i<660;i++){
   const x=(rng()-.5)*1160,y=(rng()-.5)*860,r=rng()
   c.globalAlpha=opacity*(.12+r*.62)
   if(i%30===0)star(c,x,y,r*.85+.32,'164,202,251',false)
   else {c.fillStyle='#cfe6ff';c.fillRect(x,y,r+.3,r+.3)}
 }
 c.translate(0,20*(1-fall))
 c.rotate(.27-.53*fall)
 c.globalAlpha=opacity
 haze(c,0,-56*(1-press),309,[[0,'#ff672148'],[.5,'#b749352f'],[1,'#46103d00']])
 // Maintain a faint outer cloud as the dense part contracts.
 c.globalCompositeOperation='lighter'
 for(let i=0;i<24;i++){
   let a=i*2.4+Math.sin(t*.13+i)*.03,d=130+(i%6)*20
   c.globalAlpha=opacity*(.06+.10*fall)
   c.drawImage(textures[i%3?4:i%4],d*Math.cos(a)-130,d*Math.sin(a)*.71-130,260,260)
 }
 function parcel(p,fog){
   // A pressure front sweeps down the near face. The far side moves less.
   const q=smooth((t-5.18-(p.y+180)*.0045-p.shift*.35)/2.63)
   let x=p.x,y=p.y*(1-.56*q)+18*q,z=p.z
   // Inner, denser material falls first. Angular momentum leaves orbiting dust.
   const infall=smooth((t-9.1-p.layer*1.9-p.shift*1.15)/(5.15+p.shift*1.6))
   let radius=1-infall*(1-p.layer*.96)*(.91+.06*p.shift)
   let tilt=1-infall*.83*(1-p.layer)
   const orbit=(.11+.36*(1-p.layer))*infall*(t-9.1)*(.6+.59*p.shift)
   let co=Math.cos(orbit),si=Math.sin(orbit)
   const dx=x*co-z*si,dz=x*si+z*co
   radius+=blow*(.25+.58*p.shift)*(1-p.layer)
   x=dx*radius;z=dz*radius
   y=y*radius*tilt+z*infall*.23
   const projection=650/(650-z)
   let px=x*projection,py=y*projection
   let a=opacity*p.alpha
   if(fog){
     const r=p.r*projection*(.38+.62*radius)
     a*=.80*(1-.88*infall*(1-p.layer))*(1-.22*blow)
     c.globalCompositeOperation=p.temp===5?'source-over':'lighter'
     c.globalAlpha=clamp(a*(p.temp===5?2.7:1))
     c.drawImage(textures[p.temp],px-r,py-r,r*2,r*2)
   }else{
     const r=p.r*projection
     c.globalAlpha=clamp(a*(.51+.16*infall+.10*Math.sin(t+p.phase)))
     c.fillStyle=p.layer>.76?'#9bbcef':p.temp===3?'#ffeba5':p.temp===2?'#ffba68':'#fe8752'
     c.fillRect(px-r*.5,py-r*.5,r,r)
   }
 }
 for(let p of gas)parcel(p,true)
 c.globalCompositeOperation='lighter'
 for(let p of dust)parcel(p,false)
 if(t<10){
   const strength=opacity*ramp(5.1,5.84)*(1-ramp(8.82,9.54))
   const front=-145+100*press
   c.globalAlpha=strength
   c.save();c.translate(0,front-18);c.scale(1,.28)
   haze(c,0,0,229,[[0,'#aeebff54'],[.64,'#94cdff21'],[1,'#70b5ff00']])
   c.restore()
   for(let i=0;i<90;i++){
     const x=(rng()-.5)*369,r=(t*.82+rng())%1
     const y=front-122+119*r-x*x*.00075
     c.globalAlpha=strength*.72*Math.sin(r*Math.PI)
     c.fillStyle='#8fd3ff';c.fillRect(x,y,1.15,8*rng()+1)
   }
   for(let j=-1;j<=1;j++){
     let x=j*103,y=front-8-j*j*12
     c.globalAlpha=strength
     arrow(c,x,-235,x,y,2.3,13)
   }
 }
 if(t>9.1&&t<15.5){
   // All four directions now point to the same centre.
   const a=opacity*ramp(9.13,10)*(1-ramp(13.35,14.94))
   const pull=ramp(9.2,14.1)
   c.globalAlpha=a
   for(let i=0;i<4;i++){
     c.save();c.rotate(i*Math.PI*.5+.4)
     arrow(c,-234+73*pull,0,-142+94*pull,0,2.4,13)
     c.restore()
   }
 }
 if(hot>0){
   c.globalAlpha=hot*opacity
   const r=53+26*hot+60*ignition
   haze(c,0,0,r,[[0,'#fff5bb'],[.12,'#ffbd64b2'],[.39,'#f66e2965'],[1,'#f34e0a00']])
   star(c,0,0,2+4*hot+2*ignition,'255,174,82',false)
   // Viewed at an angle, the infalling material forms a flattened envelope.
   for(let i=0;i<420;i++){
     const d=20+Math.pow(rng(),1.6)*127
     let a=rng()*tau+(t-12)*25/Math.pow(d,.92)
     const k=.185+(rng()-.5)*.13
     c.globalAlpha=hot*opacity*rng()*(1-.6*blow)
     c.strokeStyle=i%4?'#ff9b46':'#ffe7a8';c.lineWidth=.35+rng()*.67
     c.beginPath();c.ellipse(0,0,d,d*k,0,a,a+rng()*.65);c.stroke()
   }
   c.globalAlpha=opacity*ignition
   haze(c,0,0,129,[[0,'#ffffff'],[.16,'#ffe5b075'],[1,'#ff7e1500']])
   star(c,0,0,12,'255,232,197',true)
 }
 c.restore()
}
