// Capture the scene identity once. The live view can continue to animate
// while an independent canvas draws its settled composition.
;(()=>{
 const names={cover:'探索两万光年之外的星海',webb:'韦布空间望远镜',field:'韦斯特隆德 2 星团全景',
   light:'一束光的旅程',birth:'一颗恒星诞生',single:'褐矮星',group:'褐矮星族群',
   disk:'星周盘',end:'地球与星座',free:'自由探索'}
 function scene(){
   let id,point=null,frame=null
   switch(current){
     case 0:id='cover';break
     case 1:id=firstLight.hidden?'webb':'field';break
     case 2:
       if(formation.active())id='birth'
       else if(selected>=0){id='point';point=selected}
       else{
         id='free'
         const span=Math.min(innerWidth,innerHeight)/v.w
         frame=[(.5*innerWidth-v.x)/v.w,(.5*innerHeight-v.y)/(v.w*ratio),span]
       }
       break
     case 3:id=discovery?'disk':groupView?'group':'single';break
     case 4:id='end';break
     case 5:id='light';break
   }
   const name=id==='point'?(point===recap?recapText[0]:stories[point][3]):names[id]
   return {id,name,point,frame,original:['cover','field','point','free'].includes(id)}
 }
 // Work in 720 logical units on the short axis to keep line weights and
 // particle sizes independent of the device's pixel density.
 function plate(c,w,h,{id,point,frame}){
   const image=decodedPlate||photo,tall=h>w
   c.imageSmoothingQuality='high'
   if(id==='light'){
     const size=Math.max(w,h/ratio)
     c.filter='brightness(.948) contrast(1.125) saturate(1.065)'
     c.drawImage(image,(w-size)/2,(h-size*ratio)/2,size,size*ratio)
     return
   }
   if((id==='point'&&point!==recap)||(id==='free'&&frame[2]<.72)){
     const [u,vv,z]=frame||stories[point]
     // The long axis on phones needs its own crop. In particular, keep
     // the diffraction spikes clear of the dock and the core below the clock.
     const phoneScale=[3.8,3.45,2.92,2.39,3.14,2.5]
     const wideScale=[1.7,1.6,1.42,1.21,1.39,1.14]
     const size=frame?Math.max(w,h/ratio,720/z):
       w*(tall?phoneScale:wideScale)[point]
     const x=clamp(.5*w-u*size,w-size,0)
     const upper=!frame&&stories[point][5]?.upper
     const y=upper?Math.max(0,(tall?.36:.40)*h-vv*ratio*size):
       clamp(.5*h-vv*ratio*size,h-size*ratio,0)
     c.drawImage(image,x,y,size,size*ratio)
     if(y>0){
       c.globalCompositeOperation='destination-in'
       fieldMask('portrait')
       c.drawImage(fieldMasks.get('portrait').canvas,x,y,size,size*ratio)
       backdrop(c,w,h,size)
     }
     return
   }
   // Feather edges into the project's star field. Keep the cluster core
   // and cloud wall together in the last exploration view.
   let size=Math.min(w,h/ratio),x=(w-size)/2,y=(h-size*ratio)/2
   let mask=tall?'portrait':'landscape'
   c.save()
   if(id==='cover'){
     size=tall?h*.77:w*.78
     c.translate(w*(tall?.58:.58),h*(tall?.24:.27))
     c.rotate((tall?-20:-19)*Math.PI/180)
     x=-.4*size;y=-.09*size*ratio
     c.filter='brightness(.96) contrast(1.36) saturate(1.26)'
     mask='explore'
   }else if(id==='point'){
     size=tall?w*1.58:h*1.42
     x=.5*w-size*.405;y=(tall?.48:.50)*h-size*ratio*(tall?.40:.35)
     mask='explore'
   }
   c.drawImage(image,x,y,size,size*ratio)
   c.filter='none'
   fieldMask(mask)
   c.globalCompositeOperation='destination-in'
   c.drawImage(fieldMasks.get(mask).canvas,x,y,size,size*ratio)
   c.restore()
   backdrop(c,w,h,size)
 }
 function backdrop(c,w,h,size){
   const bg=document.createElement('canvas')
   bg.width=w;bg.height=h
   const b=bg.getContext('2d')
   paintSky(b,w,h)
   b.globalAlpha=.28
   b.filter='blur(54px) saturate(1.3)'
   b.drawImage(decodedPlate||photo,(w-size*1.34)/2,(h-size*ratio*1.34)/2,size*1.34,size*ratio*1.34)
   c.globalCompositeOperation='destination-over'
   c.drawImage(bg,0,0,w,h)
   bg.width=1
 }
 async function render(view,mobile){
   const canvas=document.createElement('canvas'),w=mobile?720:1280,h=mobile?1560:720
   canvas.width=w*3;canvas.height=h*3
   try{
     const c=canvas.getContext('2d')
     c.scale(3,3)
     if(view.original||view.id==='light'){
       if(!plateReady)await photo.decode()
       plate(c,w,h,view)
     }else if(view.id==='end'){
       await earth.decode()
       film.wallpaper(c,w,h)
     }else{
       paintSky(c,w,h)
       c.translate(w/2,h/2)
       switch(view.id){
         case 'webb':await webb.wallpaper(c,720);break
         case 'single':renderDwarfs(c,w,h,0,buildDwarf(1250));break
         case 'group':renderDwarfs(c,w,h,1);break
         case 'disk':renderDisk(c,mobile?660:880,3);break
         case 'birth':
           c.fillStyle='#030816db';c.fillRect(-w/2,-h/2,w,h)
           c.scale(720/520,720/520);drawCloud(c,makeCloud(),20,1)
           break
       }
     }
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
     if(!blob||blob.type!=='image/jpeg')throw Error('JPEG encoder unavailable')
     return blob
   }finally{canvas.width=canvas.height=1}
 }
 async function open(){
   // If tapped halfway through a transition, wait for its destination.
   const transition=departure
   while(transition&&transition===departure)await new Promise(requestAnimationFrame)
   if(departure||$('dialog').open||(transition&&current!==transition.page)||!this.getClientRects().length)return
   const view=scene()
   sheet('#saveSheet')
   $('#sceneName').textContent=view.name
   $('#original').hidden=!view.original
   const panel=$('.saveSheet'),status=$('#saveStatus'),choices=all('#saveOptions button')
   const options=$('#saveOptions'),preview=$('#savePreview'),image=$('#savePreview img')
   const download=$('#downloadImage'),original=$('#openImage'),share=$('#shareImage'),dialog=$('dialog')
   const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches
   let exporting=false,press
   image.onpointerdown=e=>{
     press=e.pointerType==='touch'&&e.isPrimary?e:null
   }
   image.oncontextmenu=image.onpointercancel=image.onpointerleave=()=>{press=null}
   image.onpointerup=e=>{
     const start=press
     press=null
     if(!start||start.pointerId!==e.pointerId||e.timeStamp-start.timeStamp<600)return
     if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>12)return
     if(share.hidden)original.click()
     else share.click()
   }
   function clearPreview(){
     press=null
     if(original.href)URL.revokeObjectURL(original.href)
     original.removeAttribute('href')
     image.removeAttribute('src')
     download.removeAttribute('href')
     share.onclick=null
     preview.hidden=true
     options.hidden=false
     status.textContent=''
   }
   dialog.addEventListener('close',clearPreview,{once:true})
   $('#chooseSize').onclick=()=>{
     clearPreview()
     choices[0].focus()
   }
   for(const choice of choices)choice.onclick=async()=>{
     if(exporting)return
     exporting=true
     const mobile=choice.dataset.size==='phone'
     choices.forEach(b=>b.setAttribute('aria-disabled','true'))
     status.textContent='正在生成高清壁纸…'
     try{
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
       const blob=await render(view,mobile)
       // Some mobile image menus cannot save blob URLs directly.
       const previewSrc=touch&&await new Promise(resolve=>{
         const reader=new FileReader()
         reader.onloadend=()=>resolve(reader.result)
         reader.readAsDataURL(blob)
       })
       if(!panel.isConnected||!dialog.open)return
       const url=URL.createObjectURL(blob)
       download.href=url
       download.download='星海拾光-'+view.name+'-'+(mobile?'手机':'电脑')+'.jpg'
       if(!touch){
         download.click()
         setTimeout(()=>URL.revokeObjectURL(url),60000)
         status.textContent='已请求下载，请查看浏览器的下载列表。'
         return
       }
       original.href=url
       image.src=previewSrc||url
       image.alt=view.name+'壁纸预览'
       options.hidden=true
       preview.hidden=false
       status.textContent=''
       share.hidden=true
       if(navigator.share&&navigator.canShare){
         const files=[new File([blob],download.download,{type:blob.type})]
         if(navigator.canShare({files})){
           share.hidden=false
           share.onclick=async()=>{
             status.textContent=''
             try{await navigator.share({files})}
             catch(error){
               if(error.name!=='AbortError'&&original.href===url)status.textContent='无法打开分享菜单，请打开原图或下载文件。'
             }
           }
         }
       }
       dialog.scrollTop=0
       ;(share.hidden?download:share).focus({preventScroll:true})
     }catch(error){
       console.error(error)
       status.textContent='壁纸生成失败，请稍后重试或换用其他浏览器。'
     }finally{
       exporting=false
       choices.forEach(b=>b.removeAttribute('aria-disabled'))
     }
   }
 }
 for(const button of all('.export'))button.onclick=open
})()
