// D3-Celestial: right ascension and declination (degrees), apparent magnitude, B−V color index.
const Leo={
 center:[162,19],
 stars:[
  [152.093,11.9672,1.36,-.087],
  [151.8331,16.7627,3.48,-.031],
  [154.9931,19.8415,2.01,1.128],
  [168.5271,20.5237,2.56,.128],
  [177.2649,14.5721,2.14,.090],
  [168.56,15.4296,3.33,-.003],
  [154.1726,23.4173,3.43,.307],
  [148.1909,26.007,3.88,1.222],
  [146.4628,23.7743,2.97,.808]
 ],
 paths:[[0,1,2,3,4,5,0],[2,6,7,8]]
}
const Tau={
 center:[67,15],
 stars:[
  [84.4112,21.1425,2.97,-.148],
  [68.9802,16.5093,.87,1.538],
  [67.1656,15.8709,3.4,.179],
  [64.9483,15.6276,3.65,.981],
  [65.7337,17.5425,3.77,.983],
  [67.1542,19.1804,3.53,1.014],
  [81.573,28.6075,1.65,-.130],
  [60.1701,12.4903,3.41,-.099],
  [51.7923,9.7327,3.73,-.082],
  [60.7891,5.9893,3.91,.032],
  [51.2033,9.0289,3.61,.887],
  [54.2183,.4017,4.29,.575]
 ],
 paths:[[0,1,2,3,4,5,6],[3,7,8,9],[8,10,11]]
}
const earth=new Image()
earth.src='earth.jpg'
const rad=Math.PI/180
const smooth=k=>(k=clamp(k),k*k*(3-2*k))
const film=(()=>{
const duration=33.7
const finale=26.5,quietAt=13.2
const wuhu={lon:118.37,lat:31.33,phase:2.2,rise:14.4,on:10.4}
const daqing={lon:125.03,lat:46.59,phase:0,rise:20.4,on:19.4}
const beijing={lon:116.4,lat:39.9,phase:1.1,on:24.85}
const canvas=document.querySelector('#end canvas')
const overlay=document.querySelector('#cityLights')
let lights,toolsTimer
let time=0,last=0,paused=false,playing=false,caption,sky,globe
const gold='255,199,106',pale='132,197,255'
const lon=114,tilt=26*rad
const mix=(a,b,p)=>a+(b-a)*p
const ramp=(t,a,b)=>smooth((t-a)/(b-a))
const span=(t,a,b,fade=.8)=>ramp(t,a,a+fade)*(1-ramp(t,b-fade,b))
const cues=[
 [1.55,7.65,'在浩瀚的宇宙中，\n有一颗行星，我们再熟悉不过。'],
 [7.65,13.75,'在这颗行星上，\n每天都在发生着无数的故事。']
]
function showText(t){
 const entry=cues.find(([a,b])=>t>=a&&t<b)
 const node=$('#verse')
 if(entry!==caption){
   caption=entry
   node.className='side'
   node.querySelector('p').textContent=entry?.[2]||''
 }
 node.style.opacity=entry?span(t,entry[0],entry[1],1.12):0
}
// Orthographic inverse projection. Cache texture coordinates during rotation.
function makeGlobe(d){
 const disk=document.createElement('canvas')
 disk.width=d;disk.height=d
 const ctx=disk.getContext('2d'),frame=ctx.createImageData(d,d)
 const temp=document.createElement('canvas')
 const W=temp.width=earth.naturalWidth,H=temp.height=earth.naturalHeight
 const g=temp.getContext('2d')
 g.drawImage(earth,0,0)
 // Use the night map only for relief and coastlines. Gold belongs to the
 // three animated lights on the separate overlay.
 const raw=g.getImageData(0,0,W,H).data
 const tex=new Uint8Array(W*H)
 for(let i=0;i<tex.length;i++){
   const l=.32*raw[4*i]+.5*raw[4*i+1]+.18*raw[4*i+2]
   tex[i]=l<=32?l:32+17*(l-32)/(l-15)
 }
 const uv=new Float32Array(d*d),rim=new Uint8Array(d*d)
 const cs=Math.cos(tilt),sn=Math.sin(tilt)
 for(let j=0;j<d;j++)for(let i=0;i<d;i++){
   const x=(2*i+1)/d-1,y=1-(2*j+1)/d,z=Math.sqrt(1-x*x-y*y)
   if(!z)continue
   const lambda=Math.atan2(x,z*cs-y*sn),phi=Math.asin(y*cs+z*sn),k=j*d+i
   uv[k]=(Math.floor((.5-phi/Math.PI)*H)*W)+((lambda/tau+.5)*W)
   rim[k]=255*(1-z)**2
   frame.data[4*k+3]=255
 }
 let drawn,drawnLight
 function turn(angle,light){
   if(drawn===angle&&drawnLight===light)return disk
   const pixels=frame.data,offset=angle*W/360
   for(let k=0;k<uv.length;k++){
     if(!uv[k])continue
     const u=uv[k],x=(u%W+offset)%W,l=x|0,f=x-l
     const idx=Math.floor(u/W)*W+l,next=idx+(l===W-1?1-W:1)
     const e=rim[k],a=e*e/255
     const tone=mix(tex[idx],tex[next],f)*(.86+.14*light)
     pixels[4*k]=tone*.96+.38*a
     pixels[4*k+1]=tone*1.29+.48*a+.20*e
     pixels[4*k+2]=tone*1.95+7+.45*a+.62*e
   }
   ctx.putImageData(frame,0,0);drawn=angle;drawnLight=light
   return disk
 }
 return {turn,d}
}
function prepare(c,w,h){
 const bg=document.createElement('canvas')
 bg.width=c.canvas.width;bg.height=c.canvas.height
 const b=bg.getContext('2d');b.scale(bg.width/w,bg.height/h)
 b.fillStyle='#030611';b.fillRect(0,0,w,h)
 haze(b,.28*w,.42*h,.78*w,[[0,'#10203b'],[.6,'#0a1225'],[1,'#04071500']])
 haze(b,.72*w,.73*h,.57*w,[[0,'#39253aaa'],[1,'#10091400']])
 scatter(b,w,h,61)
 const rng=rand(70)
 for(let i=0;i<3600;i++){
   const x=rng()*w,y=.83*h-x*h*.75/w+(rng()+rng()+rng()-1.5)*.48*h
   b.fillStyle='rgba(183,205,255,'+(.35*rng())+')'
   b.fillRect(x,y,rng()*1.1,rng()*1.1)
 }
 return bg
}
function chart({center:[ra,dec],stars,paths},cx,cy,size){
 const scale=size/31,scaleX=Math.cos(dec*rad)*scale
 const points=stars.map(([u,v])=>[cx+(ra-u)*scaleX,cy+(dec-v)*scale])
 return {points,stars,paths}
}
function stellarColor(bv){
 if(bv<0)return '166,201,255'
 if(bv<.4)return '214,230,255'
 if(bv<.8)return '255,244,216'
 if(bv<1.3)return '255,205,142'
 return '255,148,76'
}
function cityPoint(city,x,y,R,angle){
 const a=(city.lon-angle)*rad,b=city.lat*rad
 return [x+R*Math.cos(b)*Math.sin(a),
         y-R*(Math.sin(b)*Math.cos(tilt)-Math.cos(b)*Math.cos(a)*Math.sin(tilt))]
}
// Every grain has a fixed launch delay and orbit, so pausing or resizing
// never scatters a new set of particles.
const dust=(()=>{
 const rng=rand(815)
 return Array.from({length:465},(_,i)=>({
   delay:rng()**1.4,phase:tau*rng(),size:.23+rng()**3*.72,
   orbit:(rng()+rng())*.5,drift:rng()-.5,glint:i%43===0
 }))
})()
function rise(c,map,source,city,rgb,age,r,R,h){
 if(reduced||age<=0||age>4.26)return
 const [sx,sy]=source,[ex,ey]=map.points[0],golden=city===wuhu
 // Start above each city and ease outward toward the nearest star.
 const ax=sx+R*(golden?.18:-.025),ay=sy-(golden?R*.77:Math.min(R*.77,(sy-ey)*.82))
 const bx=golden?ex+R*.57:ex-Math.min(R*.51,(ex-sx)*.60+R*.14)
 const by=golden?Math.max(.04*h,ey-R*.19):ey+Math.min(R*.06,(sy-ey)*.14)
 function curve(p){
   const q=1-p,a=q*q*q,b=3*q*q*p,d=3*q*p*p,e=p*p*p
   return [a*sx+b*ax+d*bx+e*ex,a*sy+b*ay+d*by+e*ey]
 }
 const head=2.15
 const travel=k=>k*(.76+k*(1.06-.82*k))
 const point=sec=>curve(travel(clamp(sec/head)))
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
 c.strokeStyle='rgb('+rgb+')'
 const fade=1-ramp(age,head,head+1.1)
 if(fade){
   // A narrow, tapered moving core with a soft halo.
   let last=point(age)
   for(let j=1;j<=44;j++){
     const sec=age-j*.028,q=1-j/45
     if(sec<0)break
     const next=point(sec)
     c.beginPath();c.moveTo(...last);c.lineTo(...next)
     c.globalAlpha=fade*q*q*.12;c.lineWidth=r*(2+4*q);c.stroke()
     c.globalAlpha=fade*q*.49;c.lineWidth=r*(.22+.64*q);c.stroke()
     last=next
   }
   c.globalAlpha=fade*ramp(age,0,.32)
   star(c,...point(age),r*1.38,rgb)
 }
 const spread=Math.min(R*.092,32)
 for(let i=0;i<dust.length;i++){
   const d=dust[i],lag=d.delay*1.48,sec=age-lag
   if(sec<=0)continue
   const target=map.points[i%map.points.length]
   const fan=ramp(age,head-.45+lag*.58,head+.58+lag*.77)
   const opacity=ramp(sec,0,.25)*(1-ramp(age,head+.35+lag*.7,head+.93+lag*.78))
   if(!opacity)continue
   const [u,v]=point(sec)
   const spin=d.phase+sec*3.45+fan*1.8
   const width=spread*d.orbit*(.18+1.3*d.delay)*Math.sin(Math.PI*clamp(sec/(head+.55)))
   const curl=spread*4*d.drift*Math.sin(Math.PI*fan)
   const x=mix(u,target[0],fan)+Math.cos(spin)*width+curl*.53
   const y=mix(v,target[1],fan)+Math.sin(spin)*width+curl
   const size=r*d.size*(.84+.18*Math.cos(spin))
   c.globalAlpha=opacity*(.33+.46*Math.sin(d.phase*5+age*4)**2)*(.97-.47*d.delay)
   if(d.glint)star(c,x,y,size*.85,rgb)
   else{
     c.fillStyle=i%5?'rgb('+rgb+')':'#fff9ed'
     c.beginPath();c.arc(x,y,size*.69,0,tau);c.fill()
   }
 }
 c.restore()
}
function constellation(c,map,rgb,t,start,r){
 const age=t-start
 if(age<1.88)return
 const breathe=reduced?.7:.5+.5*Math.cos((age-4)*1.45)
 c.save()
 c.globalCompositeOperation='lighter'
 c.globalAlpha=ramp(age,2.58,4.06)*(.12+.17*breathe)
 c.strokeStyle='rgb('+rgb+')';c.lineWidth=clamp(r*.51,.68,1.1)
 for(const path of map.paths){
   c.beginPath()
   path.forEach((index,i)=>i?c.lineTo(...map.points[index]):c.moveTo(...map.points[index]))
   c.stroke()
 }
 map.points.forEach(([x,y],i)=>{
   const arrival=i===0?1.94:2.36+.78*i/map.points.length
   const appear=ramp(age,arrival,arrival+.53)
   if(!appear)return
   const [,,mag,bv]=map.stars[i],color=stellarColor(bv)
   // Compress the flux range so faint stars stay legible on small screens.
   const light=10**(.1*(1-mag))
   const flare=reduced?0:span(age,arrival,arrival+1.05,.47)
   const k=r*(.1+1.22*light)*(1+.49*flare)
   const shimmer=reduced?1:.96+.04*Math.sin(t*1.86+i*13.8)
   c.globalAlpha=appear*(.38+.48*light)*shimmer
   haze(c,x,y,k*10,[[0,'rgba('+color+',.23)'],[.38,'rgba('+color+',.085)'],[1,'rgba('+color+',0)']])
   const rays=mag<2.2
   let rayRadius=k
   if(rays){
     // Leave a gap to nearby stars along the 4:6 diffraction spikes.
     for(const [u,v] of map.points){
       if(u!==x||v!==y)rayRadius=Math.min(rayRadius,.65*Math.hypot((u-x)/4,(v-y)/6))
     }
   }
   star(c,x,y,k,color,rays,rayRadius)
 })
 c.restore()
}
// Precompute points on the unit sphere. The camera uses the same meridian
// and axial tilt as the night map and the three city lights.
const outlines=chinaRings.map(ring=>{
 const points=[]
 for(let i=0;i<ring.length;i+=2){
   const u=ring[i]*rad/1000,v=ring[i+1]*rad/1000
   points.push([Math.cos(v)*Math.cos(u),Math.cos(v)*Math.sin(u),Math.sin(v)])
 }
 return points
})
function outline(c,t,x,y,R,angle){
 const fade=ramp(t,6.6,10.3)
 if(!fade)return
 const cs=Math.cos(angle*rad),sn=Math.sin(angle*rad)
 const pitch=Math.cos(tilt),lift=Math.sin(tilt)
 const land=new Path2D(),islets=new Path2D()
 // All rings face the viewer throughout the camera's 60–114° E sweep.
 outlines.forEach((ring,index)=>{
   const path=index<3?land:islets
   for(let j=0;j<ring.length;j++){
     const [u,v,z]=ring[j]
     const px=x+R*(v*cs-u*sn),py=y-R*(z*pitch-(u*cs+v*sn)*lift)
     if(j)path.lineTo(px,py)
     else path.moveTo(px,py)
   }
   path.closePath()
 })
 c.save()
 c.globalAlpha*=fade
 c.lineJoin=c.lineCap='round'
 const pen=clamp(R*.0042,.73,1.7)
 c.fillStyle='rgba(97,176,255,.065)'
 c.fill(land)
 c.lineWidth=pen*3.2
 c.strokeStyle='rgba(85,160,255,.12)'
 c.stroke(land)
 c.lineWidth=pen
 c.strokeStyle='rgba(172,219,255,.78)'
 c.stroke(land)
 c.lineWidth=pen*.64
 c.strokeStyle='rgba(157,205,255,.52)'
 c.stroke(islets)
 c.restore()
}
function earthScene(c,t,w,h,print=false){
 const portrait=w<=h,tall=w/h<=.8
 const pull=reduced?ramp(t,13.4,14.3):ramp(t,12.5,17)
 const radius=portrait?Math.min(w*.42,h*.28):Math.min(w*.21,h*.365)
 const finalR=Math.min(w*.327,h*(tall?.218:.262))
 const R=mix(radius,finalR,pull)
 const x=mix((portrait?.5:.74)*w,w*.5,pull)
 const y=mix((portrait?.66:.515)*h,h*mix(.465,.5,ramp(.82-w/h,0,.32)),pull)
 const angle=reduced?lon:lon-54*(1-ramp(t,.65,15.6))
 const light=ramp(t,3,10.8)
 if(!print&&!globe&&earth.naturalWidth)globe=makeGlobe(Math.round(clamp(radius*2*Math.min(devicePixelRatio,1.7),520,890)))
 const sphere=print?makeGlobe(Math.ceil(2*R*c.getTransform().a)):globe
 if(!sphere)return
 c.save()
 c.globalAlpha=ramp(t,.92,3.75)
 haze(c,x,y,R*1.22,[[0,'#10213b'],[.8,'#244ea7'],[.82,'#84caffc2'],[.836,'#3977d158'],[.9,'#1546951f'],[1,'#05316b00']])
 c.drawImage(sphere.turn(angle,light),x-R,y-R,2*R,2*R)
 // A cool crescent of atmosphere along the northern limb.
 c.beginPath();c.arc(x,y,R,0,tau);c.clip()
 const shade=c.createLinearGradient(x-R*.45,y-R,x+R*.45,y+R)
 shade.addColorStop(0,'#5bc4ff42');shade.addColorStop(.37,'#1f4e9a0d')
 shade.addColorStop(.69,'#03092033');shade.addColorStop(1,'#010619bd')
 c.fillStyle=shade;c.fillRect(x-R,y-R,2*R,2*R)
 outline(c,t,x,y,R,angle)
 c.restore()
 // Keep a small transparent layer alive when the rest of the film has finished.
 if(print)cityStars(c,t,x,y,R,angle,true)
 else overlay.hidden=t<9.4
 if(!print&&!overlay.hidden){
   const side=Math.ceil(R*.84+44),scale=Math.min(devicePixelRatio,2)
   const pixels=Math.ceil(side*scale)
   if(overlay.width!==pixels){
     overlay.width=overlay.height=pixels
     overlay.style.width=overlay.style.height=side+'px'
   }
   const left=x-side*.40,top=y-side*.80
   overlay.style.left=left+'px'
   overlay.style.top=top+'px'
   lights={x:x-left,y:y-top,R,angle,side,scale:pixels/side}
   twinkle(t)
 }
 if(t<wuhu.rise)return
 const S=Math.min(w*.36,h*(tall?.22:.292))
 const r=clamp(S*.0075,1.22,1.89)
 const lift=print?(tall?.085:.08):0
 const left=chart(Leo,w*(tall?.25:.218),h*((tall?.157:.135)+lift),S)
 const right=chart(Tau,w*(tall?.75:.782),h*((tall?.157:.155)+lift),S*.84)
 for(const [city,map,rgb] of [[wuhu,left,gold],[daqing,right,pale]]){
   rise(c,map,cityPoint(city,x,y,R,angle),city,rgb,t-city.rise,r,R,h)
   constellation(c,map,rgb,t,city.rise,r)
 }
}
function twinkle(t){
 if(!lights)return
 const {x,y,R,angle,side,scale}=lights
 const c=overlay.getContext('2d')
 c.setTransform(scale,0,0,scale,0,0)
 c.clearRect(0,0,side,side)
 cityStars(c,t,x,y,R,angle)
}
function cityStars(c,t,x,y,R,angle,print=false){
 c.save()
 // Keep the centre below saturation even with reduced motion.
 c.globalCompositeOperation=reduced?'source-over':'lighter'
 // Use the same central meridian and latitude as the globe texture.
 for(const city of [wuhu,daqing,beijing]){
   if(t<=city.on)continue
   const [px,py]=cityPoint(city,x,y,R,angle)
   const pulse=city.rise?span(t,city.rise-1.02,city.rise+.85,.8):span(t,city.on,city.on+2.25,.95)
   const wave=print?.88:Math.max(pulse,(.5+.5*Math.cos((t-11.8)*(reduced?1:1.8)-city.phase*1.9))**2)
   const r=clamp(R*.011,1.38,3.6)*(.82+wave*.60+.32*pulse)
   c.globalAlpha=ramp(t,city.on,city.on+.95)*(reduced?.48+.46*wave:.26+.74*wave)
   haze(c,px,py,r*6,[[0,'#fff5cd'],[.16,'#ffc363c9'],[.48,'#ffaf4145'],[1,'#ff9f3500']])
   c.fillStyle='#fff8d9';c.beginPath();c.arc(px,py,r*.79,0,tau);c.fill()
 }
 c.restore()
}
function draw(t){
 const [c,w,h]=context(canvas,2)
 if(!w||!h)return
 if(!sky||sky.width!==canvas.width||sky.height!==canvas.height)sky=prepare(c,w,h)
 c.fillStyle='#020511';c.fillRect(0,0,w,h)
 c.drawImage(sky,0,0,w,h)
 earthScene(c,Math.min(t,duration),w,h)
 if(t>duration)twinkle(t)
 if(reduced && t>13 && t<14.7){
   const veil=span(t,13,14.7,.4)
   c.fillStyle='rgba(2,5,17,'+veil+')'
   c.fillRect(0,0,w,h)
   overlay.style.opacity=1-veil
 }else overlay.style.opacity=1
 showText(t)
 const end=$('#epilogue')
 end.hidden=t<finale
 if(!end.hidden){
   end.querySelector('span').style.opacity=ramp(t,finale,finale+1.65)
   end.querySelector('small').style.opacity=ramp(t,finale+3.65,finale+5.3)
 }
 $('#filmTools').classList.toggle('quiet',t>=quietAt&&!paused)
 $('#replay').hidden=t<duration
 $('#hold').hidden=t>=duration
 $('#filmTools').hidden=t<1.5
 $('#filmTools').style.opacity=ramp(t,1.5,2.6)*.9
}
function pause(on){
 paused=on;last=0
 $('#filmTools').classList.toggle('quiet',time>=quietAt&&!paused)
 $('#hold').setAttribute('aria-label',on?'继续播放':'暂停片尾')
 $('#hold path').setAttribute('d',on?'M7 5l11 7-11 7Z':'M8 5v14M16 5v14')
 updateVolume()
}
function stop(){
 playing=false;sky=globe=lights=null;paused=false
 clearTimeout(toolsTimer)
}
function start(){
 time=last=0;playing=true
 $('#filmTools').classList.remove('awake')
 overlay.hidden=true
 pause(false)
 $('#end').focus({preventScroll:true})
 draw(0)
}
function tick(ms){
 if(paused||!playing||document.hidden)return
 const settled=time>=duration
 if(settled&&last&&ms-last<55)return
 if(last)time+=Math.min(.2,Math.max(0,(ms-last)/1000))
 last=ms
 if(settled){twinkle(time);return}
 draw(time)
}
function init(){
 function reveal(){
   if(time<quietAt-1)return
   $('#filmTools').classList.add('awake')
   clearTimeout(toolsTimer)
   toolsTimer=setTimeout(()=>$('#filmTools').classList.remove('awake'),2400)
 }
 $('#end').addEventListener('pointermove',reveal)
 $('#end').addEventListener('pointerdown',reveal)
 $('#hold').onclick=()=>pause(!paused)
 document.addEventListener('visibilitychange',()=>{last=0})
}
function key(e){
 if(e.key==='Escape')route(0)
 if(e.repeat)return
 if(e.key===' '&&!e.target.closest('button')&&!$('#filmTools').hidden&&!$('#hold').hidden){e.preventDefault();pause(!paused)}
}
function wallpaper(c,w,h){
 const background=prepare(c,w,h)
 c.drawImage(background,0,0,w,h)
 background.width=1
 earthScene(c,duration,w,h,true)
}
return {init,start,tick,redraw:()=>draw(time),stop,paused:()=>paused,key,wallpaper}
})()
