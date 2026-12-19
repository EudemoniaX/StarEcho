const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const pages=['cover','align','explore','find','end','journey']
const portrait=()=>innerWidth<=innerHeight
let current=-1, storyIndex=0, guided=true, discovery=0, audio, sounding=true
for(const root of [document,$('#summary').content]){
 for(let i of root.querySelectorAll('[data-icon]'))i.outerHTML='<svg aria-hidden="true"><use href="#ic-'+i.dataset.icon+'"/></svg>'
}
setQuestion($('#lightTitle'),lessons[0].question,true)
$('#lightEnd strong').textContent=lessons[0].answer
const firstLight=$('#firstLight'),firstPhoto=$('#firstPhoto')
let bridgeStart=0,bridgeFrame=0
film.init()
let departure=null
// Both halves share the live sky. Swap the scene only after the foreground
// has cleared, and keep every animation cancellable from the chapter bar.
function stageChange(page,outgoing,swap,incoming){
 const main=$('main'),tracks=[]
 const hadFocus=main.contains(document.activeElement)
 main.inert=true
 const change={page,cancel}
 departure=change
 function play(selector,frames,duration,delay=0,easing='ease-in-out'){
   const node=$(selector)
   tracks.push(node.animate(frames,{duration,delay,easing,fill:'both'}))
 }
 function clear(){for(const track of tracks.splice(0))track.cancel()}
 function cancel(){
   clear()
   main.inert=false
   departure=null
 }
 function phase(make,done){
   make(play)
   Promise.all(tracks.map(a=>a.finished)).then(()=>{
     if(departure!==change)return
     clear()
     done()
   },()=>{if(departure===change)cancel()})
 }
 phase(outgoing,()=>{
   swap()
   phase(incoming,()=>{
     cancel()
     if(hadFocus&&document.activeElement===document.body){
       const next=page===0?'#begin':page===1?'#aim':'#dNext'
       $(next).focus({preventScroll:true})
     }
   })
 })
}
function reveal(play,selector,delay,duration=490){
 play(selector,[{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],duration,delay,'cubic-bezier(.22,.64,.32,1)')
}
function changeObservation(page){
 const launch=page===1,from=pages[current],scope=current===1&&firstLight.hidden
 if(launch)idle(()=>{if(current===0&&departure?.page===1)webb.prepare()})
 stageChange(page,play=>{
   if(launch){
     play('.intro',{opacity:[1,0],translate:['0 0','0 -8px']},460)
     play('.tag',{opacity:[1,0]},300)
     play('.nebula img',{scale:[1,1.085]},1000)
   }else if(scope){
     play('.alignIntro',{opacity:[1,0],translate:['0 0','0 -7px']},350)
     play('#webbPoint',{opacity:[1,0]},280)
     play('.webbStage',{scale:[1,.78]},820)
   }
   const section='#'+from
   play(section,{opacity:[+getComputedStyle($(section)).opacity,0]},launch?760:scope?660:480,launch?240:scope?160:0)
 },()=>showPage(page,false,true),play=>{
   if(launch){
     play('.webbStage',{opacity:[0,1]},860)
     play('.webbStill',{scale:[.78,1]},1040)
     reveal(play,'#webbPoint',780,440)
     reveal(play,'.alignIntro .kicker',505)
     reveal(play,'#webbCopy h2',565)
     reveal(play,'#webbCopy p',690)
     reveal(play,'#aim',845,515)
   }else{
     play('#cover',{opacity:[0,1]},780)
     play('.nebula img',{scale:[1.085,1]},1050)
     play('.tag',{opacity:[0,1]},420,620)
     reveal(play,'.intro .kicker',380)
     reveal(play,'.intro h1',445,540)
     reveal(play,'#begin',620,480)
   }
 })
}
function route(p){
 // Fade the live view in place. Reopening a hidden section restarts its
 // entrance animations, including controls that have already faded away.
 if(departure){
   if(departure.page===p)return
   departure.cancel()
 }
 if(p===0&&current===0)return
 if(!reduced&&((p===1&&current===0)||(p===0&&current>0)))return changeObservation(p)
 const across=current===5&&flight.done()&&p===2
 const launch=current===1&&!firstLight.hidden&&p===5
 const fromDisk=current===3&&discovery===1&&p===4
 if(!reduced&&(across||launch||fromDisk)){
   const section=$('#'+pages[current])
   section.inert=true
   if(fromDisk)setClean(true)
   const fade=section.animate([{opacity:getComputedStyle(section).opacity},{opacity:0}],
     {duration:fromDisk?950:420,easing:'ease-in-out',fill:'forwards'})
   function cancel(){
     fade.onfinish=null
     fade.cancel()
     section.inert=false
     departure=null
   }
   departure={page:p,cancel}
   fade.onfinish=()=>{
     section.hidden=true
     cancel()
     showPage(p,across)
   }
   return
 }
 showPage(p,false)
}
function showPage(p,across,staged=false){
 if(current===2&&p!==2)releaseDetail()
 if(current===1&&p!==1)firstPhoto.width=firstPhoto.height=1
 formation.stop()
 cancelAnimationFrame(viewFrame)
 cancelAnimationFrame(bridgeFrame)
 $('#interlude').hidden=true
 explore.inert=false
 flight.reset()
 clearTimeout(tapTimer);clearTimeout(idleTimer)
 last=0;setClean(false)
 cancelAnimationFrame(anim);fingers.clear();moved=false
 document.querySelector('dialog').close()
 if(current===4)film.stop()
 current=p
 $('#'+pages[p]).classList.toggle('staged',staged)
 pages.forEach((name,i)=>$('#'+name).hidden=p!==i)
 if(p===0||p===5)selectPlate()
 all('nav button').forEach((b,i)=>{
 let active=+b.dataset.page===((p===1||p===5)?0:p)
 b.classList.toggle('active',active)
 if(active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
 })
 $('nav').hidden=p===4||p===5
 $('#journeyHome').hidden=p!==5
 $('header .export').hidden=p!==2&&p!==3
 $('header').hidden=p===4
 $('#align').classList.remove('unveiling')
 $('.alignIntro').inert=false
 $('.webbStage').inert=false
 firstLight.hidden=true
 if(p===1)prepareFirstLight()
 webb.show(p===1,staged)
 if(p===5){flight.start();warmSky()}
 if(p===2){
   prepareSky()
   mode(true,0)
   if(across){
     const goal={...v},w=Math.max(innerWidth,innerHeight/ratio)
     move({x:(innerWidth-w)/2,y:(innerHeight-w*ratio)/2,w},false)
     move(goal,true,1750)
   }
 }
 if(p===3)showDiscovery(0)
 if(p===4)film.start()
 updateVolume()
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-page]')
 if(b){
   if(current===2&&b.dataset.page==='3')revealDiscoveries()
   else route(+b.dataset.page)
 }
})
$('#begin').onclick=()=>route(1)
$('#aim').onclick=()=>{
 if(current!==1||!firstLight.hidden)return
 webb.aim()
 $('.webbStage').inert=$('.alignIntro').inert=true
 setClean(true)
 $('#align').classList.add('unveiling')
 firstLight.hidden=false
 paintFirstDust()
 firstLight.focus({preventScroll:true})
}
// The photograph stays on screen until the viewer chooses to leave it.
$('#firstNext').onclick=()=>route(5)
$('#firstBack').onclick=()=>{route(1);$('#aim').focus({preventScroll:true})}
function sheet(template){
 let d=$('dialog')
 $('#details').replaceChildren($(template).content.cloneNode(true))
 const heading=$('#details h2')
 if(heading){
   heading.id=heading.id||'sheetTitle'
   d.setAttribute('aria-labelledby',heading.id)
 }else d.removeAttribute('aria-labelledby')
 all('dialog a:not([download])').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'})
 d.showModal();d.scrollTop=0
}
$('.tag').onclick=()=>sheet('#summary')
$('#webbPoint').onclick=()=>sheet('#webbInfo')
$('#about').onclick=()=>sheet('#sources')
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()}
let fs=$('#full')
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)fs.hidden=true
fs.onclick=async()=>{
 let el=document.documentElement
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
 }catch{fs.hidden=true}
}
function screenChange(){
 let active=document.fullscreenElement||document.webkitFullscreenElement
 fs.title=active?'退出全屏':'全屏';fs.setAttribute('aria-label',fs.title)
 $('#full use').setAttribute('href',active?'#ic-shrink':'#ic-expand')
}
for(let ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,screenChange)
// Keep the same looping track and playback position across all scenes, including Earth.
const soundtrack=(()=>{
 let buffer,loading,source,gain,started=0,offset=0
 function sync(){
   const enabled=sounding&&!document.hidden&&!film.paused()
   const now=audio.currentTime
   if(!enabled){
     if(!source)return
     offset=(now-started)%buffer.duration
     gain.gain.setTargetAtTime(0,now,.04)
     source.stop(now+.22)
     source=null
     return
   }
   if(source||loading)return
   if(!buffer){
     const bytes=Uint8Array.from(atob('@@SCORE@@'),ch=>ch.charCodeAt(0))
     loading=audio.decodeAudioData(bytes.buffer).then(decoded=>{
       buffer=decoded;loading=null;sync()
     }).catch(error=>{
       loading=null
       console.error('无法读取背景音乐',error)
       sounding=false
       syncControls()
       for(const b of all('#music,#score'))b.title='音乐加载失败，点击重试'
     })
     return
   }
   if(audio.state!=='running')return
   gain=audio.createGain()
   gain.gain.setValueAtTime(0,now)
   gain.gain.setTargetAtTime(.49,now,.35)
   gain.connect(audio.destination)
   source=audio.createBufferSource()
   source.buffer=buffer
   source.loop=true
   source.connect(gain)
   const output=gain
   source.onended=()=>output.disconnect()
   started=now-offset
   source.start(now,offset)
 }
 return {sync}
})()
function syncControls(){
 for(const b of all('#music,#score')){
   b.setAttribute('aria-pressed',sounding)
   b.title=sounding?'关闭音乐':'开启音乐'
   b.setAttribute('aria-label',b.title)
 }
}
function updateVolume(){
 if(!audio)return
 soundtrack.sync()
}
function initAudio(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(audio||!Context)return
 try{audio=new Context()}catch{return}
 audio.onstatechange=()=>{if(audio.state==='running')updateVolume()}
 updateVolume()
}
function unlockAudio(){
 if(!audio)initAudio()
 if(audio&&audio.state!=='running')audio.resume().catch(()=>{})
}
$('#score').onclick=$('#music').onclick=()=>{
 sounding=!sounding
 syncControls();updateVolume()
}
document.addEventListener('keydown',unlockAudio,true)
document.addEventListener('click',unlockAudio,true)
document.addEventListener('visibilitychange',updateVolume)
const stories=[
 [.132,.804,2.1,'亮星的衍射星芒','画面中散布着许多离我们更近的亮星。它们的光经过韦布的光学系统，形成了清晰的衍射星芒。'],
 [.355,.163,2.5,'年轻的大质量恒星','画面上方密布着年轻的大质量恒星。银河系中一些最炽热、最明亮、质量最大的恒星就在这里。',{upper:true}],
 [.245,.598,2.15,'橙红色的云墙','星团下方和四周，橙红色气体翻卷成云墙和缠绕的云团。星团的强烈辐射正推挤、侵蚀并照亮它们。'],
 // For a field story these numbers frame the view, without identifying a source.
 [.39,.394,1.82,'云气间的新生恒星','在这成千上万颗恒星中，有些小恒星刚开始发光，仍被孕育它们的气体和尘埃包裹着。',{field:true}],
 [.735,.418,2.3,'蓝色与粉色的云丝','看这些柔和的蓝色与粉色细丝。它们由较稀薄的物质组成，飘浮在更致密的云气之间。'],
 [.405,.084,1.45,lessons[1].question,'古姆 29 星云里的气体和尘埃，孕育了韦斯特隆德 2 的恒星。这个星团位于船底座，直径约 6 至 13 光年。',{upper:true,lesson:1}]
]
const recap=stories.length
const isField=i=>!!stories[i]?.[5]?.field
const recapText=[lessons[2].question,'年轻恒星的辐射和恒星风雕刻出橙红色的云墙。一些云气受到挤压后，可能在自身引力下收缩，孕育新的恒星。']
let plane=$('#plane'),map=$('#map'),v={x:0,y:0,w:0},anim=0,selected=-1
const ratio=4175/4125
let tapTimer,idleTimer,drift=0,clean=false,tapX=0,tapY=0,returnView=null,rasterWidth=0
const explore=$('#explore'),ambient=$('#ambient'),motes=$('#motes'),voyage=$('#voyage'),photo=$('#plane img')
const coverPhoto=$('.nebula img'),previewURL=coverPhoto.src,detail=$('#detail')
let refineTimer,firstDustKey,skyKey
const skySize=()=>[innerWidth,innerHeight,devicePixelRatio].join('/')
const firstView=()=>innerWidth*ratio<=innerHeight?'portrait':'landscape'
const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:600}):setTimeout(fn,60)
function warmSky(){
 idle(()=>{
   if(current===0||current===5)prepareSky()
 })
}
// Prepare static layers while the preceding page is idle. Reading clientWidth
// on a newly visible scene here would force synchronous layout and paint.
function warmFirstLight(){
 idle(()=>{
   if(current!==0)return
   fieldMask(firstView())
   idle(()=>{if(current===0||current===1&&firstLight.hidden)paintFirstDust()})
 })
}
// Share the already downloaded plate with the cover and full-screen journey.
// Keep the smaller TIFF rendition for thumbnails and soft background layers.
function selectPlate(){
 const full=photo.complete&&photo.naturalWidth>0
 const coverURL=full&&coverPhoto.offsetWidth*devicePixelRatio>2200?photo.src:previewURL
 if(current===0&&coverPhoto.src!==coverURL)coverPhoto.src=coverURL
 if(current===5){
   const image=$('#arrivalPhoto')
   const url=full&&Math.max(innerWidth,innerHeight/ratio)*devicePixelRatio>2200?photo.src:previewURL
   if(image.src!==url)image.src=url
 }
}
photo.addEventListener('load',()=>{
 selectPlate()
 if(current===2)queueDetail()
})
let decodedPlate,plateReady=false
// Retain a decoded source for canvas so the first high-resolution draw does
// not synchronously decode a 17-megapixel JPEG when the pan has finished.
async function decodePlate(){
 try{
   await photo.decode()
   if(window.createImageBitmap)decodedPlate=await createImageBitmap(photo)
 }catch{/* Older engines can draw the original HTML image directly. */}
 plateReady=photo.complete&&photo.naturalWidth>0
 if(current===1)paintLens()
 if(current===2&&detail.hidden)queueDetail()
}
decodePlate()
const formation=createFormation()
// Feather the sides facing open sky. Preserve the full field in the opening view.
const fieldMasks=new Map()
function fieldMask(view){
 if(!fieldMasks.has(view)){
   const size=512,mask=document.createElement('canvas'),rng=rand(284)
   mask.width=mask.height=size
   const c=mask.getContext('2d'),buf=c.createImageData(size,size)
   const waves=Array.from({length:4096},()=>rng()-.5)
   const at=(x,y)=>waves[(x&63)+64*(y&63)]
   function noise(x,y){
     let i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
     return ((1-a)*at(i,j)+a*at(i+1,j))*(1-b)+((1-a)*at(i,j+1)+a*at(i+1,j+1))*b
   }
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     let u=x/(size-1),v=y/(size-1),dx=Math.abs(2*u-1),dy=Math.abs(2*v-1)
     let edge=1-Math.pow(dx**3.1+dy**3.1,1/3.1)
     let texture=noise(u*6,v*6)*.19+noise(u*14,v*14)*.1+noise(u*39,v*39)*.046+noise(u*95,v*95)*.023
     if(view!=='explore'){
       const fade=Math.max(.35,1+texture*4.2+noise(u*3,v*4)*.55)
       // The bright core is close to the top edge of the original image.
       const top=.068+.27*Math.abs(u-.41)
       const opacity=view==='portrait'
         ? smooth(v/(top*fade))*smooth((1-v)/(.205*fade))
         : smooth((1-dx)/((.28+.13*dy*dy)*fade))
       buf.data[(y*size+x)*4+3]=255*opacity
       continue
     }
     let border=smooth((1-Math.max(dx,dy))/.135)
     let alpha=border*smooth((edge+.04+texture*1.5)/.425)
     for(const [sx,sy] of stories){
       const dist=(u-sx)**2+(v-sy)**2
       if(dist<.015)alpha=Math.max(alpha,smooth((.015-dist)/.014)*smooth((1-Math.max(dx,dy))/.15))
     }
     buf.data[(y*size+x)*4+3]=255*alpha
   }
   c.putImageData(buf,0,0)
   fieldMasks.set(view,{canvas:mask,url:'url('+mask.toDataURL()+')'})
 }
 return fieldMasks.get(view).url
}
// Draw one screen-sized plate before the lens opens. During the camera move
// only the transform changes, so the browser never has to decode a new mip.
function paintLens(){
 if(!plateReady)return
 const width=Math.min(3200,Math.round(Math.min(innerWidth,innerHeight/ratio)*devicePixelRatio))
 if(width<=1||firstPhoto.width===width)return
 const c=firstPhoto.getContext('2d')
 if(!c)return
 firstPhoto.width=width
 firstPhoto.height=Math.round(width*ratio)
 c.imageSmoothingQuality='high'
 c.drawImage(decodedPlate||photo,0,0,width,firstPhoto.height)
}
function prepareFirstLight(){
 paintLens()
 if(!firstLight.hidden)paintFirstDust()
 const view=firstView()
 if(firstPhoto.dataset.view===view)return
 firstPhoto.dataset.view=view
 firstPhoto.style.webkitMaskImage=firstPhoto.style.maskImage=fieldMask(view)
}
// A still layer of stardust in the margins, behind the photograph.
function paintFirstDust(){
 const key=skySize()
 if(key===firstDustKey)return
 firstDustKey=key
 const [c,w,h]=context($('#firstDust'),1.5,innerWidth,innerHeight),rng=rand(2802)
 const width=Math.min(w,h/ratio),height=width*ratio
 c.clearRect(0,0,w,h)
 for(let i=0;i<w*h*.017;i++){
   const x=rng()*w,y=rng()*h
   const edge=Math.max(Math.abs(x-w/2)-width/2,Math.abs(y-h/2)-height/2)/width
   if(edge<-.12||edge>.41)continue
   const weight=(1-smooth((edge+.02)/.43))**2
   if(rng()>weight)continue
   const size=rng(),warm=rng()>.74
   c.globalAlpha=(.16+.68*rng())*Math.sqrt(weight)
   if(size>.972)star(c,x,y,.36+rng()*.78,warm?'255,209,157':'173,216,255',size>.997)
   else{c.fillStyle=warm?'#ffdaa5':'#c6e2ff';const d=.28+size**3; c.fillRect(x,y,d,d)}
 }
 c.globalAlpha=1
}
function prepareSky(){
 const key=skySize()
 if(key===skyKey)return
 skyKey=key
 if(!photo.style.maskImage&&!photo.style.webkitMaskImage)photo.style.webkitMaskImage=photo.style.maskImage=fieldMask('explore')
 // These particles sit behind the image. Its opaque interior completely occludes them.
 let [c,w,h]=context(motes,1.5,Math.round(innerWidth*1.2),Math.round(innerHeight*1.2)),rng=rand(720)
 c.clearRect(0,0,w,h)
 for(let i=0;i<w*h*.0016;i++){
   let x=rng()*w,y=rng()*h,r=rng()
   c.globalAlpha=.12+rng()*.64
   if(r>.965)star(c,x,y,.5+1.25*rng(),rng()>.45?'204,227,255':'255,211,159',r>.995)
   else{c.fillStyle='#f6f2e5';c.fillRect(x,y,.3+r,.3+r)}
 }
 c.globalAlpha=1
}
function wake(){
 if(current!==2||formation.active())return
 clearTimeout(idleTimer)
 explore.classList.remove('idle')
 voyage.style.transition=reduced?'none':'transform .85s ease-out'
 voyage.style.transform='translate3d(0,0,0)'
 idleTimer=setTimeout(()=>{
   if(fingers.size)return
   explore.classList.add('idle');drift=performance.now()
   voyage.style.transition='none'
 },4300)
}
function wander(ms){
 if(reduced||!explore.classList.contains('idle')||fingers.size||$('dialog').open)return
 let t=(ms-drift)/1000,amplitude=Math.min(innerWidth*.014,innerHeight*.012,14)
 let dx=amplitude*Math.sin(.29*t),dy=amplitude*.8*Math.sin(.37*t)
 voyage.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
 parallax(dx,dy)
}
function parallax(x=0,y=0){
 if(reduced)return
 let dx=(v.x+v.w/2-innerWidth/2+x)/Math.max(v.w,innerWidth),dy=(v.y+v.w*ratio/2-innerHeight/2+y)/Math.max(v.w,innerHeight)
 ambient.style.transform='translate3d('+dx*8+'%,'+dy*8+'%,0) scale('+(1+Math.min(.25,v.w/innerWidth*.045))+')'
 motes.style.transform='translate3d('+(dx*15+x*.05)+'%,'+(dy*15+y*.05)+'%,0)'
}
function setClean(on){
 clean=on
 $('#app').classList.toggle('clean',on)
}
function toggleClean(){
 if(clean){
   setClean(false)
   if(returnView)move(returnView,true,890)
   returnView=null
 }else{
   setClean(true)
   if(v.w<=baseW()*1.05&&!reduced){
     returnView={...v}
     let scale=Math.min(1.48,Math.max(innerWidth,innerHeight)/v.w)
     move(zoomAt(innerWidth*.5,innerHeight*.5,Math.max(1,scale)),true,1850)
   }
 }
}
explore.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!fingers.size&&!clean)wake()})
explore.addEventListener('pointerdown',wake,true)
explore.addEventListener('focusin',wake)
const hot=stories.map(([x,y,z,title],i)=>{
 let b=document.createElement('button');b.className='hot';b.style.left=x*100+'%';b.style.top=y*100+'%'
 if(isField(i)){
   b.classList.add('field')
   b.innerHTML='<svg aria-hidden="true"><use href="#ic-field"/></svg>'
   b.title='星团探索 · '+title
 }else{
   b.append(document.createElement('i'));b.style.setProperty('--beat',(-i*.68)+'s')
 }
 b.setAttribute('aria-label',b.title||title)
 // Open on the button's click, after touch release. Opening on pointerup
 // can redirect the same tap to a newly visible control on small screens.
 b.onclick=e=>{if(!moved||e.detail===0)focusStory(i)}
 plane.append(b);return b
})
// Use one screen-pixel-aligned pass at rest. Only draw the visible section
// plus a small margin for idle camera drift, even at maximum magnification.
function releaseDetail(){
 clearTimeout(refineTimer)
 photo.style.opacity=''
 detail.hidden=true
 detail.width=detail.height=0
}
function queueDetail(){
 clearTimeout(refineTimer)
 if(!detail.hidden){
   detail.hidden=true
   photo.style.opacity=''
 }
 if(!anim&&!fingers.size&&$('#interlude').hidden)refineTimer=setTimeout(refineView,110)
}
function refineView(){
 if(current!==2||anim||fingers.size||!plateReady||!v.w||!$('#interlude').hidden)return
 const dpr=devicePixelRatio||1,pad=18
 const left=Math.floor(Math.max(-pad,v.x)*dpr)/dpr
 const top=Math.floor(Math.max(-pad,v.y)*dpr)/dpr
 const width=Math.ceil((Math.min(innerWidth+pad,v.x+v.w)-left)*dpr)
 const height=Math.ceil((Math.min(innerHeight+pad,v.y+v.w*ratio)-top)*dpr)
 if(width<=0||height<=0||width*height>12000000||Math.max(width,height)>8192)return
 const c=detail.getContext('2d')
 if(!c)return
 if(detail.width!==width)detail.width=width
 if(detail.height!==height)detail.height=height
 c.clearRect(0,0,width,height)
 c.imageSmoothingQuality='high'
 const rect=[(v.x-left)*dpr,(v.y-top)*dpr,v.w*dpr,v.w*ratio*dpr]
 c.drawImage(decodedPlate||photo,...rect)
 c.globalCompositeOperation='destination-in'
 c.drawImage(fieldMasks.get('explore').canvas,...rect)
 c.globalCompositeOperation='source-over'
 if(c.isContextLost?.())return
 Object.assign(detail.style,{left:(left-v.x)+'px',top:(top-v.y)+'px',width:width/dpr+'px',height:height/dpr+'px'})
 detail.hidden=false
 photo.style.opacity='0'
}
detail.addEventListener('contextlost',releaseDetail)
function drawPlane(){
 queueDetail()
 // Keep the large feathered texture at a stable resolution while gliding and pinching.
 if(!rasterWidth){
   rasterWidth=Math.min(2400/devicePixelRatio,Math.max(960,innerWidth*1.6,innerHeight*1.6))
   photo.style.width=rasterWidth+'px'
   photo.style.height=rasterWidth*ratio+'px'
 }
 photo.style.transform='scale('+v.w/rasterWidth+')'
 plane.style.width=v.w+'px'
 plane.style.transform='translate3d('+v.x+'px,'+v.y+'px,0)'
 parallax()
}
const baseW=()=>Math.max(100,Math.min(innerWidth*1.25,(innerHeight-$('nav').offsetHeight-$('header').offsetHeight-(portrait()?76:18))/(.81*ratio)))
const nurseryWide=()=>selected===recap&&!portrait()
const zoomFloor=()=>nurseryWide()?recapFrame().w*.75:baseW()
const bound=t=>{
 t.w=clamp(t.w,zoomFloor(),Math.max(4750,innerWidth*3))
 let h=t.w*ratio
 const rightLimit=innerWidth*(nurseryWide() ? .65 : .16)
 t.x=clamp(t.x,Math.min((innerWidth-t.w)/2,innerWidth*.84-t.w),Math.max(rightLimit,(innerWidth-t.w)/2))
 t.y=clamp(t.y,innerHeight*.30-h,innerHeight*.38)
 return t
}
function move(t,animate=true,duration=890){
 cancelAnimationFrame(anim);anim=0
 wake()
 let start,from={...v}
 if(!animate||reduced||!v.w){v=t;drawPlane();return}
 clearTimeout(refineTimer)
 function frame(now){
 start??=now
 let k=smooth((now-start)/duration)
 for(let key of ['w','x','y'])v[key]=from[key]+(t[key]-from[key])*k
 if(k>=1)anim=0
 drawPlane()
 if(k<1)anim=requestAnimationFrame(frame)
 }
 anim=requestAnimationFrame(frame)
}
function overview(smooth=true){
 let W=innerWidth,H=innerHeight,w=baseW()
 let top=$('header').offsetHeight+(portrait()?48:0)
 let bottom=H-$('nav').offsetHeight
 move({x:W*.5-w*(portrait()?.46:.5),y:(top+bottom)/2-w*ratio*.444,w},smooth,790)
}
function recapFrame(){
   const W=innerWidth,H=innerHeight,card=$('.story').getBoundingClientRect()
   if(portrait()){
     const top=formation.active()?$('header').offsetHeight:$('.modes').getBoundingClientRect().bottom+8
     const w=Math.min(W*1.1,(card.top-6-top)/.75)
     return {w,x:W*.5-w*.445,y:(top+card.top-6)/2-w*ratio*.365}
   }
   // Frame the two annotated regions, at 12% and 60% of the photograph's height.
   const top=$('header').offsetHeight,bottom=H-$('nav').offsetHeight
   const width=W-card.right-W*.09
   const w=Math.min(width*1.52,(bottom-top)/.66)
   const coreX=card.right+width*.52
   const coreY=top+Math.max((bottom-top)*.09,(bottom-top)*.445-.24*w*ratio)
   return {w,x:coreX-.38*w,y:coreY-.12*w*ratio}
}
function fieldCenter(){
 const card=$('.story').getBoundingClientRect()
 const top=$('.modes').getBoundingClientRect().bottom
 return portrait()?[innerWidth*.47,(top+card.top)/2]:[(card.right+innerWidth*.91)/2,innerHeight*.46]
}
function pointAt(i,smooth=true){
 if(i===recap){
   if(formation.active())formation.resize()
   else move(recapFrame(),smooth,1450)
   return
 }
 let [x,y,z]=stories[i],W=innerWidth,H=innerHeight
 let w=portrait()?Math.max(W*z,H*.87):Math.max(W*1.25,H*z)
 if(isField(i)){
   const [cx,cy]=fieldCenter()
   move(bound({w,x:cx-x*w,y:cy-y*w*ratio}),smooth,1200)
   return
 }
 let tx=portrait()?W*.46:W*.635,ty=portrait()?($('#app .modes').getBoundingClientRect().bottom+$('.story').getBoundingClientRect().top)/2:H*.46
 let px=clamp(tx-x*w,W-w,0)
 let card=$('.story').getBoundingClientRect()
 if(!portrait()&&px+x*w<card.right+35)ty=clamp(card.top*.61,46,H*.42)
 let py=clamp(ty-y*w*ratio,H*(portrait()?.70:.96)-w*ratio,portrait()?H*.16:0)
 if(y*w*ratio+py>card.top-31&&px+x*w<card.right+31)py=Math.max(48,card.top-46)-y*w*ratio
 if(stories[i][5]?.upper)py=Math.max(py,portrait()?Math.max(H*.16,$('.modes').getBoundingClientRect().bottom+36-y*w*ratio):Math.max(0,H*.205-y*w*ratio))
 move({x:px,y:py,w},smooth)
}
function focusStory(i,smooth=true){
 formation.stop()
 returnView=null
 setClean(false)
 selected=storyIndex=i
 const whole=i===recap
 $('#nursery').hidden=!whole
 $('#birthOpen').hidden=!whole
 $('.story').hidden=false;$('#freeHint').hidden=true
 const field=isField(i)
 hot.forEach((b,j)=>{
   b.classList.toggle('chosen',!field&&j===i)
   b.hidden=whole||field||guided&&j!==i
 })
 $('#progress').textContent='0'+(i+1)+'  /  07   ·   星团探索'
 const lesson=whole?2:(stories[i][5]?.lesson??null)
 setQuestion($('#storyTitle'),whole?recapText[0]:stories[i][3],lesson!==null)
 $('#storyText').textContent=whole?recapText[1]:stories[i][4]
 setInsight($('#storyAnswer'),lesson)
 $('#ticks').innerHTML=Array.from({length:recap+1},(_,j)=>'<span class="'+(i===j?'on':'')+'"></span>').join('')
 $('#storyNext span').textContent=whole?'星光背后':'下一处'
 pointAt(i,smooth)
}
function mode(g,i){
 formation.stop()
 returnView=null
 setClean(false)
 guided=g
 for(let b of [$('#guide'),$('#free')]){let on=b.id===(g?'guide':'free');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
 if(g)focusStory(i??storyIndex,i!==0)
 else{
 selected=-1
 $('#nursery').hidden=true
 hot.forEach(b=>{b.hidden=false;b.classList.remove('chosen')})
 $('.story').hidden=true;$('#freeHint').hidden=false
 overview()
 }
}
$('#guide').onclick=()=>mode(true)
$('#free').onclick=$('#fit').onclick=()=>mode(false)
$('#dismiss').onclick=()=>formation.active()?formation.back():mode(false)
$('#panorama').onclick=()=>focusStory(recap)
$('#storyNext').onclick=()=>storyIndex===recap?revealDiscoveries():focusStory(storyIndex+1)
$('#storyBack').onclick=()=>formation.active()?formation.back():storyIndex===0?route(1):focusStory(storyIndex-1)
function zoomAt(x,y,f){
 let w=clamp(v.w*f,Math.min(zoomFloor(),v.w),Math.max(4750,innerWidth*3))
 let k=w/v.w
 return {w,x:x-(x-v.x)*k,y:y-(y-v.y)*k}
}
function zoom(f){
 if(nurseryWide()){
   move(bound(zoomAt(v.x+.31*v.w,v.y+.36*v.w*ratio,f)))
   return
 }
 if(isField(selected)){
   const [cx,cy]=fieldCenter()
   move(bound(zoomAt(cx,cy,f)))
   return
 }
 let pin=hot[selected]?.getBoundingClientRect()
 let x=pin?clamp(pin.x+24,innerWidth*.15,innerWidth*.82):innerWidth*.5
 let y=pin?clamp(pin.y+24,innerHeight*.23,innerHeight*.68):innerHeight*.48
 move(bound(zoomAt(x,y,f)))
}
$('#zin').onclick=()=>zoom(1.45)
$('#zout').onclick=()=>zoom(.69)
map.addEventListener('wheel',e=>{
 e.preventDefault()
 returnView=null
 move(bound(zoomAt(e.clientX,e.clientY,Math.exp(-clamp(e.deltaY,-150,150)*.002))),false)
},{passive:false})
let fingers=new Map(),before,moved=false,last=0,start
function sample(){
 let [a,b=a]=fingers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y)}
}
map.onpointerdown=e=>{
 if(e.button!==0)return
 clearTimeout(tapTimer)
 cancelAnimationFrame(anim);anim=0
 e.target.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,e)
 before=sample();moved=fingers.size>1;start=before
}
map.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 fingers.set(e.pointerId,e)
 let a=sample()
 if(Math.hypot(a.x-start.x,a.y-start.y)>4)moved=true
 if(moved){
 returnView=null
 let t=zoomAt(before.x,before.y,before.d>0&&a.d>0?a.d/before.d:1)
 t.x+=a.x-before.x;t.y+=a.y-before.y;move(bound(t),false)
 }
 before=a
}
map.onpointercancel=map.onpointerup=e=>{
 if(!fingers.delete(e.pointerId))return
 if(fingers.size){before=sample();return}
 if(detail.hidden)queueDetail()
 wake()
 if(!moved&&e.type==='pointerup'&&e.target.closest('.hot')){
   last=0
 }else if(!moved&&e.type==='pointerup'){
 let now=performance.now()
 if(now-last<310&&last&&Math.hypot(tapX-e.clientX,tapY-e.clientY)<46){
   returnView=null
   if(v.w>baseW()*2.4)overview();else move(bound(zoomAt(e.clientX,e.clientY,2)))
   last=0
 }else{
   last=now;tapX=e.clientX;tapY=e.clientY
   tapTimer=setTimeout(()=>{last=0;if(current===2)toggleClean()},310)
 }
 }else last=0
}
function revealDiscoveries(){
 if(formation.active())focusStory(recap,false)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return route(3)
 if(!$('#interlude').hidden)return
 clearTimeout(tapTimer);clearTimeout(idleTimer);cancelAnimationFrame(anim)
 fingers.clear();last=0
 explore.classList.remove('idle')
 voyage.style.transform='translate3d(0,0,0)'
 setClean(true)
 explore.inert=true
 $('#interlude').hidden=false
 $('#skip').focus({preventScroll:true})
 bridgeStart=performance.now()
 const from={...v}
 function bridge(now){
   const elapsed=now-bridgeStart
   if(elapsed>=5000){route(3);return}
   const pull=smooth(elapsed/1650),push=smooth((elapsed-3100)/1850)
   const w=Math.min(innerWidth*1.04,innerHeight*.94/ratio)*(1+.42*push)
   const frame={w,x:innerWidth/2-w*.48,y:innerHeight/2-w*ratio*.45}
   for(const key of ['x','y','w'])v[key]=from[key]+(frame[key]-from[key])*pull
   drawPlane()
   bridgeFrame=requestAnimationFrame(bridge)
 }
 bridgeFrame=requestAnimationFrame(bridge)
}
$('#skip').onclick=()=>route(3)
const discoveries={
 one:{
   title:lessons[3].question,
   body:'有些云气聚成了褐矮星。它们质量太小，无法像太阳那样靠氢聚变持续发光。',
   fact:'在韦斯特隆德 2，韦布发现有些天体的质量仅约为',
   alt:'一颗暗红色的褐矮星，表面有明暗相间的云带。'
 },
 group:{
   title:'为什么要看一群？',
   body:'韦布在韦斯特隆德 2 发现了许多暗淡的褐矮星。它们合在一起，就是这里的褐矮星族群。',
   fact:'亮星的辐射会影响褐矮星的诞生吗？天文学家通过比较不同星团中褐矮星的数量和质量，寻找答案。',
   alt:'视野拉远，原先的褐矮星和散布在周围的同类一起出现在画面中。'
 },
 disk:{
   title:lessons[4].question,
   body:'年轻恒星周围的气体和尘埃绕着它旋转，形成星周盘。盘里的尘粒相撞、黏合，越聚越大。',
   fact:'韦布在这里发现了数百颗带有星周盘的恒星。比较不同阶段的星周盘，能帮助我们了解行星如何形成。',
   alt:'一颗年轻恒星位于中央，气体和尘埃绕着它旋转，铺成扁平的星周盘。'
 }
}
let viewFrame=0,groupView=false
function updateDiscovery(){
 const copy=discoveries[discovery?'disk':groupView?'group':'one']
 setQuestion($('.discover h2'),copy.title,true)
 $('.discover p').textContent=copy.body
 $('#fact span').textContent=copy.fact
 $('#massLink').hidden=copy!==discoveries.one
 setInsight($('#discoveryAnswer'),discovery?4:groupView?null:3)
 $('#diagram canvas').setAttribute('aria-label',copy.alt)
 $('#diagramNote').textContent=!discovery&&groupView?'数量、大小与位置均为示意':'科学示意 · 非等比例'
 for(const button of [$('#seeOne'),$('#seeGroup')]){
   const on=(button.id==='seeGroup')===groupView
   button.classList.toggle('on',on)
   button.setAttribute('aria-pressed',on)
 }
}
function setGroupView(on){
 if(discovery||groupView===on)return
 groupView=on
 updateDiscovery()
 cancelAnimationFrame(viewFrame)
 const start=performance.now(),from=dwarfZoom,to=Number(on)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function zoomView(now){
   const u=motion.matches?1:smooth((now-start)/1050)
   dwarfZoom=from+(to-from)*u
   renderScience(0)
   if(u<1)viewFrame=requestAnimationFrame(zoomView)
 }
 zoomView(start)
}
$('#seeOne').onclick=()=>setGroupView(false)
$('#seeGroup').onclick=()=>setGroupView(true)
$('#massLink').onclick=()=>sheet('#massComparison')
function showDiscovery(i,restore=false){
 cancelAnimationFrame(viewFrame)
 discovery=i
 if(!i&&!restore)groupView=false
 dwarfZoom=Number(groupView)
 $('#dwarfViews').hidden=!!i
 $('#find').classList.toggle('dwarfPage',!i)
 $('#discoveryNo').textContent='0'+(i+1)+'  /  02   ·   星光背后'
 $('#dNext span').textContent=i?'继续':'行星从哪来？'
 updateDiscovery()
 if(i)diskStarted=performance.now()
 renderScience()
}
function changeDiscovery(next){
 if(departure||current!==3)return
 if(reduced)return showDiscovery(next,true)
 cancelAnimationFrame(viewFrame)
 if(next)prepareDisk()
 stageChange(3,play=>{
   play('.discover',{opacity:[1,0],translate:['0 0','0 -7px']},360)
   play('#diagramNote',{opacity:[1,0]},300)
   if(next)play('#dwarfViews',{opacity:[1,0]},320)
   play('#diagram canvas',{scale:[1,next?.44:.67],opacity:[1,0]},next?805:650,105)
 },()=>showDiscovery(next,true),play=>{
   if(!next){
     play('#diagram canvas',{scale:[.44,1],opacity:[0,1]},850,65,'cubic-bezier(.23,.64,.34,1)')
     play('#dwarfViews',{opacity:[0,1]},430,550)
   }
   play('#diagramNote',{opacity:[0,1]},450,530)
   reveal(play,'#discoveryNo',435,390)
   reveal(play,'.discover h2',505)
   reveal(play,'#discoveryAnswer',615)
   reveal(play,'.discover p',700)
   reveal(play,'#fact',760)
   reveal(play,'.discover .stepper',840,450)
 })
}
$('#dNext').onclick=()=>discovery?route(4):changeDiscovery(1)
$('#dBack').onclick=()=>{if(discovery)changeDiscovery(0);else{route(2);focusStory(recap,false)}}
$('#leave').onclick=()=>route(0)
$('#replay').onclick=()=>film.start()
addEventListener('resize',()=>{
 selectPlate()
 if(current===1)prepareFirstLight()
 if(current===2){returnView=null;rasterWidth=0;prepareSky();if($('#interlude').hidden){if(selected<0)overview(false);else pointAt(selected,false)}}
 initSky()
 if(current===3)renderScience()
 if(current===4)film.redraw()
})
document.addEventListener('keydown',e=>{
 if($('dialog').open)return
 if(departure){
   if(e.key==='Escape')route(0)
   return
 }
 if(current===4){film.key(e);return}
 if(current===1&&!firstLight.hidden){
   if(e.key==='Escape'||e.key==='ArrowLeft'){e.preventDefault();$('#firstBack').click()}
   else if(!e.target.closest('button')&&['Enter',' ','ArrowRight'].includes(e.key)&&!e.repeat&&getComputedStyle($('#firstNext')).visibility==='visible'){
     e.preventDefault();$('#firstNext').click()
   }
   return
 }
 if(current===5){
   if(e.key===' '&&!e.target.closest('button,input')){e.preventDefault();$('#lightPlay').click()}
   return
 }
 if(!$('#interlude').hidden){
   if(['Escape','ArrowRight',' ','Enter'].includes(e.key)){e.preventDefault();route(3)}
   return
 }
 if(formation.active()){formation.key(e);return}
 if(current===2&&clean&&['Escape','Tab',' '].includes(e.key)){toggleClean();wake();return}
 if(e.key==='Escape'){if(current===1)route(0);else if(current===2)mode(false)}
 if(current===2){
 if(e.key==='ArrowRight')$('#storyNext').click()
 if(e.key==='ArrowLeft')$('#storyBack').click()
 if(e.key==='+')zoom(1.4)
 if(e.key==='-')zoom(.7)
 }
})
initSky()
route(0)
warmFirstLight()
warmSky()
initAudio()
requestAnimationFrame(play)
