// Time is in seconds of playback. Hold each historical marker briefly.
const flight=(()=>{
 const node=document.getElementById('journey'),el=id=>document.getElementById(id)
 const range=el('lightRange'),play=el('lightPlay'),track=el('pathway')
 const milestones=[
   [0,'约两万年前','人类已开始烧制陶器','pot'],
   [10000,'约一万年前','一些地方已有了农田','grain'],
   [15500,'约四千五百年前','埃及人建造胡夫金字塔','pyramid'],
   [20000,'今天','韦布接收到这束星光','today']
 ]
 const stops=[[0,0],[.9,0],[5.1,10000],[6.2,10000],[8.51,15500],[9.61,15500],[11.5,20000],[12.1,20000]]
 let second=0,stamp=0,playing=false,finished=false,id=0,stage=-1,pointer=null,dragging=false,years=0
 function display(n){
   years=Math.round(n)
   let progress=years/20000,k=years>=20000?3:years>=15500?2:years>=10000?1:0
   node.style.setProperty('--flight',progress*100+'%')
   range.value=years
   el('lightCount').textContent=years.toLocaleString('en-US')
   range.setAttribute('aria-valuetext','已飞行 '+years+' 年')
   if(k!==stage){
     stage=k
     el('era').textContent='地球纪事 · '+milestones[k][1]
     el('earthStory').textContent=milestones[k][2]
     for(let [,,,name] of milestones)el(name).style.display=name===milestones[k][3]?'':'none'
     node.classList.toggle('receiving',k===3)
     el('destination').textContent=k===3?'韦布':'地球附近'
   }
 }
 function run(on){
   playing=on;stamp=performance.now()
   play.setAttribute('aria-label',on?'暂停':'播放')
   play.querySelector('path').setAttribute('d',on?'M8 5v14M16 5v14':'M7 5l11 7-11 7Z')
   play.querySelector('path').setAttribute('fill',on?'none':'currentColor')
   play.querySelector('path').setAttribute('stroke-width',on?'3':'1')
 }
 function tick(now){
   let dt=Math.max(0,(now-stamp)/1000);stamp=now
   if(playing&&!document.hidden&&!document.querySelector('dialog').open){
     second+=dt
     if(second>=12.1){arrive();return}
     let j=stops.findIndex(s=>s[0]>second)
     let [ta,a]=stops[j-1],[tb,b]=stops[j]
     display(a+Math.floor((b-a)*(second-ta)/(tb-ta)/10)*10)
   }
   id=requestAnimationFrame(tick)
 }
 function seek(n){
   run(false)
   const magnet=milestones.find(([mark])=>Math.abs(n-mark)<135)
   const target=magnet?magnet[0]:clamp(Math.round(n/10)*10,0,20000)
   display(target)
   let j=stops.findIndex(s=>s[1]>=target)
   if(j===0)second=0
   else{
     let [ta,a]=stops[j-1],[tb,b]=stops[j]
     second=ta+(target-a)*(tb-ta)/(b-a)
   }
 }
 function arrive(){
   if(finished)return
   cancelAnimationFrame(id)
   run(false);finished=true;second=0;display(20000)
   node.classList.add('arrival')
   el('lightTools').inert=true
   el('lightEnd').hidden=false
 }
 function reset(){
   cancelAnimationFrame(id)
   stage=-1;pointer=null;finished=dragging=false
   node.classList.remove('arrival','receiving')
   el('lightTools').inert=false
   el('lightEnd').hidden=true
 }
 function start(){
   reset();second=0;display(0);run(false)
   id=requestAnimationFrame(tick)
 }
 play.onclick=()=>{if(!finished)run(!playing)}
 el('lightSkip').onclick=()=>{
   if(current!==5||finished)return
   arrive()
   el('lightMessage').focus({preventScroll:true})
 }
 el('lightContinue').onclick=()=>{if(current===5&&finished)route(2)}
 range.onpointerdown=()=>{dragging=true;run(false)}
 range.oninput=()=>{seek(+range.value);if(!dragging&&years===20000)run(true)}
 function release(){dragging=false;if(years===20000&&!finished)run(true)}
 range.onpointerup=range.onpointercancel=range.onlostpointercapture=release
 function drag(e){
   let rect=track.getBoundingClientRect()
   seek((e.clientX-rect.left)/rect.width*20000)
 }
 track.onpointerdown=e=>{
   if(finished||pointer!==null||e.button!==0)return
   pointer=e.pointerId;track.setPointerCapture(pointer);drag(e)
 }
 track.onpointermove=e=>{if(!finished&&pointer===e.pointerId)drag(e)}
 track.onlostpointercapture=()=>{pointer=null;release()}
 document.addEventListener('visibilitychange',()=>{stamp=performance.now()})
 return {start,reset,done:()=>finished}
})()
