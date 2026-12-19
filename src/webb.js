// NASA/GSFC JWST (A), simplified for mobile. The virtual camera orbits the telescope.
const webb=(()=>{
 const box=document.querySelector('.scopeBox'),canvas=document.createElement('canvas')
 const field=document.querySelector('.firstField'),cluster=document.getElementById('firstPhoto')
 const still=box.querySelector('.webbStill')
 canvas.setAttribute('aria-hidden','true');box.append(canvas)
 const point=document.getElementById('webbPoint'),dot=point.querySelector('.pinDot')
 const line=point.querySelector('line')
 let render=null,visible=false,active=false,started=0,prev=0,aimAt=0,drag=null,raf,failed=false
 let camera=null,orbit=null,turnFrom=null
 let framing=null,arriving=false
 // Keep the turn at normal speed, then ease the entire camera path down
 // to 55% over 1.2 s. The lens, support arms and photograph stay in sync.
 function approachTime(ms){
   const t=Math.max(0,ms-1700)
   const u=Math.min(t/1200,1)
   const eased=1200*u*u*u*(1-.5*u)+Math.max(0,t-1200)
   return ms-.45*eased
 }
 // Switch to a viewport-sized drawing buffer without moving the initial image.
 function frameViewport(){
   const {left,top,width,height}=box.getBoundingClientRect()
   framing={x:left+width/2,y:top+height/2,size:width*1.7}
   canvas.style.cssText='left:'+(-left)+'px;top:'+(-top)+'px;transform:none;width:100vw;height:100vh'
 }
 // Reveal the actual panorama through the opening. The same image remains
 // on screen after the rim moves outside the viewport.
 function throughLens(radius,elapsed){
   if(elapsed<1700)return
   if(radius>=Math.hypot(innerWidth,innerHeight)*.61){
     field.style.clipPath='none'
     field.style.webkitMaskImage=field.style.maskImage='none'
     cluster.style.removeProperty('transform')
     return
   }
   field.style.clipPath='circle('+radius+'px at center)'
   field.style.webkitMaskImage=field.style.maskImage='radial-gradient(circle '+radius+'px at center,#000 83%,#000e 92%,transparent 100%)'
   const size=Math.min(innerWidth,innerHeight*4125/4175)
   const k=2.5*radius/size
   const scale=1-(1-k/Math.pow(1+k**6,1/6))*(1-smooth((k-1.1)/.8))
   // Frame the blue core and orange cloud together, then settle on the full plate.
   const drift=scale*(1-smooth((k-.54)/.92))
   cluster.style.transform='translate3d('+(5.8*drift)+'%,'+(10.4*drift)+'%,0) scale('+scale+')'
 }
 // The label stays still while the dot follows an upper panel of the main mirror.
 function placePoint(u=.53,v=.32){
   const x=box.offsetLeft+u*box.offsetWidth-point.offsetLeft
   const y=box.offsetTop+v*box.offsetHeight-point.offsetTop-point.offsetHeight
   dot.style.transform='translate('+x+'px,'+y+'px)'
   const length=Math.max(1,Math.hypot(x,y))
   line.setAttribute('x2',x*(1-12/length))
   line.setAttribute('y2',y*(1-12/length))
 }
 const vertex=`
 attribute vec3 xyz,normal;
 attribute float type;
 attribute vec2 tile;
 uniform mat3 view;
 uniform vec2 projection,offset;
 uniform vec3 aimPoint;
 uniform float rangeToScope;
 varying vec3 p,n;
 varying vec2 center;
 varying float material;
 void main(){
   p=xyz*.001;
   vec3 q=view*(p-aimPoint);
   float depth=rangeToScope-q.z;
   gl_Position=vec4(q.xy*projection+offset*depth,depth*1.002-.2002,depth);
   n=view*normal;
   material=type;
   center=tile*.001;
 }`
 const fragment=`
 precision highp float;
 varying vec3 p,n;
 varying vec2 center;
 varying float material;
 uniform float yaw,approach;
 float hash(vec2 q){vec3 a=fract(q.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
 float noise(vec2 q){
   vec2 i=floor(q),r=fract(q);r=r*r*(3.-2.*r);
   return mix(mix(hash(i),hash(i+vec2(1,0)),r.x),mix(hash(i+vec2(0,1)),hash(i+1.),r.x),r.y);
 }
 // A stylised reflection for the fly-through only, on the central opening.
 vec3 glass(vec2 uv){
   float r=length(uv);
   vec2 l=vec2(-.62,.78);
   float light=dot(uv,l);
   float rim=pow(abs(light),4.);
   vec3 blue=vec3(.36,.67,1.),warm=vec3(1.,.72,.38);
   vec3 glint=mix(warm,blue,smoothstep(-.5,.5,light));
   if(r>.83){
     float steel=.035+.085*(1.+light)+.025*cos(r*200.);
     steel+=.36*exp(-pow(abs(r-.977)*155.,2.));
     steel+=.25*exp(-pow(abs(r-.87)*220.,2.));
     if(r>.99||abs(r-.909)<.021)steel*=.2;
     return glint*steel*(.45+rim);
   }
   vec2 v=uv+vec2(.34,-.13)*(1.-approach);
   float d=length(v);
   vec3 color=vec3(.008,.022,.057)+vec3(.025,.087,.175)*smoothstep(.12,.85,d);
   color+=blue*.18*exp(-10.*dot(v-vec2(-.29,.38),v-vec2(-.29,.38)));
   color+=glint*(.08+rim)*(.61*exp(-pow(abs(r-.785)*46.,2.))+
     .31*exp(-pow(abs(r-.716)*12.,2.))+.24*exp(-pow(abs(d-.61)*67.,2.)));
   color+=warm*.16*exp(-32.*dot(v-vec2(.33,-.45),v-vec2(.33,-.45)));
   color+=blue*.15*exp(-8.*d);
   return color*(1.-.82*smoothstep(.79,.83,r));
 }
 void main(){
   if(material>3.5){
     vec2 uv=vec2(-p.z,p.y-6.4)/.211;
     if(length(uv)>1.)discard;
     gl_FragColor=vec4(glass(uv),1.);
     return;
   }
   vec3 N=normalize(n);
   if(N.z<0.)N=-N;
   vec3 col;
   if(material>.5 && material<1.5){
     vec2 q=abs(p.yz-center);
     float edge=max(q.x,dot(q,vec2(.5,.8660254)));
     float tileTone=.7+.3*cos(center.x*23.+center.y*18.);
     float a=p.y*.76+p.z*1.45+tileTone*2.+yaw*7.+approach*.88;
     float t=.51+.24*sin(a)+.235*cos(a*1.86+tileTone+.7);
     col=mix(vec3(.48,.17,.018),vec3(1.21,.86,.32),t)*(.76+tileTone*.51);
     col+=vec3(.14,.24,.35)*smoothstep(.72,.97,t);
     float streak=p.z-.26*p.y+1.9+yaw*12.;
     col+=vec3(.18,.15,.10)*exp(-pow(abs(streak)*2.,2.));
     col+=approach*vec3(.14,.075,.09)*(.45+exp(-pow(abs(p.z-.42*p.y+5.8-approach*2.),2.)));
     col.g-=.105*approach*smoothstep(.64,1.08,col.g);
     if(edge>.635)col=vec3(.065,.052,.04);else if(edge>.625)col*=1.65;
   }else if(material>1.5&&material<2.5){
     vec2 q=p.xz;
     float w=noise(q*vec2(5.,25.))*.08+noise(q*13.)*.12+noise(q*52.)*.05;
     float f=.4*N.x+.92*N.z+.029*sin(8.*p.z)+w*.49+.055*noise(q*2.)+.08*noise(q);
     float v=.15+.62*pow(.5+.5*cos(f*13.+1.2),3.)+.28*pow(.5+.5*cos(f*39.),9.)+.18*w+.06*step(.982,fract(p.x*1.6));
     col=vec3(.79,.87,1.)*v*(.66+.34*smoothstep(-4.,1.,q.y));
   }else{
     float d=max(0.,dot(N,normalize(vec3(-.7,.83,.45))));
     float rim=pow(max(0.,1.-N.z),3.);
     float spec=pow(max(0.,dot(N,normalize(vec3(-.4,.45,1.)))),20.);
     col=vec3(.092,.104,.13)+vec3(.29,.276,.245)*d+vec3(.22,.24,.27)*rim+.29*spec;
     if(material>2.5)col*=1.46;
   }
   gl_FragColor=vec4(col,1.);
 }`
 function init(canvasTarget=canvas,printSize=0){
   let gl=canvasTarget.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})
   if(!gl)throw Error('WebGL unavailable')
   let prog=gl.createProgram()
   for(let [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
     let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
     gl.attachShader(prog,s)
   }
   gl.linkProgram(prog)
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
   gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
   const raw=atob('@@WEBB@@'),bytes=new Uint8Array(raw.length)
   for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
   let split=4+new DataView(bytes.buffer).getUint32(0,true)*16
   function upload(t,a){gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,a,gl.STATIC_DRAW)}
   const vertices=new Uint8Array(split-4+4*16)
   vertices.set(bytes.subarray(4,split))
   const aperture=new DataView(vertices.buffer,split-4)
   for(let i=0;i<4;i++){
     aperture.setInt16(i*16,2130,true)
     aperture.setInt16(i*16+2,6400+(i&1?212:-212),true)
     aperture.setInt16(i*16+4,i&2?212:-212,true)
     aperture.setUint8(i*16+9,4)
   }
   upload(gl.ARRAY_BUFFER,vertices)
   upload(gl.ELEMENT_ARRAY_BUFFER,bytes.subarray(split))
   let count=(bytes.length-split)/2
   for(let [name,k,kind,off] of [['xyz',3,gl.SHORT,0],['normal',3,gl.BYTE,6],['type',1,gl.UNSIGNED_BYTE,9],['tile',2,gl.SHORT,10]]){
     let loc=gl.getAttribLocation(prog,name)
     gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,k,kind,false,16,off)
   }
   const uniform=name=>gl.getUniformLocation(prog,name)
   const view=uniform('view'),yaw=uniform('yaw'),projection=uniform('projection'),offset=uniform('offset')
   const aimPoint=uniform('aimPoint'),range=uniform('rangeToScope'),approach=uniform('approach')
   return (a,b,roll,extent,elapsed,extraDistance)=>{
     const canvas=canvasTarget,viewFrame=printSize?null:framing
     const w=printSize||canvas.clientWidth,h=printSize||canvas.clientHeight
     if(!w||!h)return
     const resolution=printSize?1:Math.min(2.5,devicePixelRatio*1.5,(viewFrame?1920:1560)/Math.max(w,h))
     const W=Math.round(w*resolution),H=Math.round(h*resolution)
     if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
     let sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),s=Math.sin(roll),c=Math.cos(roll)
     const m=[ca*c-sa*sb*s,-ca*s-sa*sb*c,sa*cb,cb*s,cb*c,sb,-sa*c-ca*sb*s,sa*s-ca*sb*c,ca*cb]
     gl.uniformMatrix3fv(view,false,m)
     if(!printSize&&(!aimAt||performance.now()-aimAt<550)){
       const q=i=>m[i]*1.04+m[i+3]*2.995-m[i+6]*1.14
       const factor=1.7*62/(extent*(62+extraDistance-q(2)))
       placePoint(.5+q(0)*factor,.5-q(1)*factor)
     }
     // Keep the optical opening centred as we pass the secondary mirror.
     const focal=(viewFrame?viewFrame.size:w)*62/extent
     const turn=smooth(elapsed/1700),push=smooth((elapsed-1070)/3060)
     const finish=focal*.248/Math.hypot(w,h)
     const distance=59.87*Math.pow(finish/59.87,push)+2.13*(1-turn)+extraDistance
     gl.uniform1f(range,distance)
     if(!printSize&&aimAt)throughLens(.211*.79*focal/distance,elapsed)
     gl.uniform3f(aimPoint,2.13*turn,4.6+1.8*turn,0)
     gl.uniform2f(offset,viewFrame?(2*viewFrame.x/w-1)*(1-turn):0,viewFrame?(1-2*viewFrame.y/h)*(1-turn):0)
     gl.uniform2f(projection,2*focal/w,2*focal/h)
     gl.uniform1f(yaw,a-2.22);gl.uniform1f(approach,push)
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
     gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
     if(elapsed>0)gl.drawArrays(gl.TRIANGLE_STRIP,(split-4)/16,4)
   }
 }
 // Camera coordinates: yaw, pitch, roll and field width.
 function pose(t){
   if(reduced)return [2.19,.2,-.1,26]
   return [2.19+.13*Math.sin(t*.49)-.16*(1-smooth(t/2.4)),
     .19+.055*Math.sin(t*.43),-.095+.036*Math.sin(t*.47),26+.45*Math.cos(t*.54)]
 }
 function mixView(from,to,k){return to.map((v,i)=>from[i]+(v-from[i])*k)}
 function controls(){
   box.classList.toggle('live',active)
   if(active){
     box.tabIndex=0
     box.setAttribute('role','group')
     box.setAttribute('aria-label','韦布望远镜模型，可用方向键旋转，按 Home 复位')
   }else{
     for(const name of ['tabindex','role','aria-label'])box.removeAttribute(name)
     if(visible)placePoint()
   }
 }
 function frame(now){
   if(!visible||document.hidden)return
   const elapsed=aimAt?approachTime(Math.max(0,now-aimAt)):0
   if(failed){
     if(!aimAt)return
     const t=elapsed,turn=smooth(t/1700)
     const diameter=framing.size*1.2/1.7
     const scale=Math.pow(22*Math.hypot(innerWidth,innerHeight)/diameter,smooth((t-1280)/2850))
     const dx=(innerWidth/2-framing.x)*turn,dy=(innerHeight/2-framing.y)*turn
     still.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+') translate('+(4*turn)+'%,'+(9.7*turn)+'%)'
     throughLens(.028*diameter*scale,t)
     if(t<4150)raf=requestAnimationFrame(frame)
     return
   }
   let settled=false
   if(aimAt||now-prev>=1000/60-1||!camera||reduced){
     const dt=Math.min(75,Math.max(0,now-prev));prev=now
     const target=orbit||pose((now-started)*.001)
     if(aimAt){
       const arc=.155*smooth((elapsed-1250)/840)*(1-smooth((elapsed-2370)/850))
       camera=mixView(turnFrom,[Math.PI/2+arc,0,0,turnFrom[3]],smooth(elapsed/1700))
       settled=elapsed>=4230
     }else{
       const k=reduced||!camera?1:1-Math.exp(-dt/(orbit?48:215))
       camera=k===1?target:mixView(camera,target,k)
       settled=orbit&&camera.every((v,i)=>Math.abs(target[i]-v)<.0005)
       if(settled)camera=target
     }
     // A short dolly from deep space, distinct from the later lens approach.
     const extra=arriving&&!aimAt?17*(1-smooth((now-started)/1040)):0
     render(...camera,elapsed,extra)
     if(!active){active=true;controls()}
   }
   if(!settled&&!reduced)raf=requestAnimationFrame(frame)
 }
 function resume(){
   cancelAnimationFrame(raf)
   if(!visible||document.hidden)return
   if(failed){frame(performance.now());return}
   try{if(!render)render=init();frame(performance.now())}
   catch(e){console.warn(e);failed=true;active=false;controls();frame(performance.now())}
 }
 function prepare(){
   if(!render&&!failed){
     try{render=init()}catch(e){console.warn(e);failed=true}
   }
 }
 function show(on,entrance=false){
   arriving=on&&entrance&&!reduced
   visible=on;started=performance.now();prev=aimAt=0
   framing=null
   still.style.removeProperty('transform')
   field.style.clipPath=''
   field.style.webkitMaskImage=field.style.maskImage=''
   cluster.style.removeProperty('transform')
   canvas.removeAttribute('style')
   camera=drag=orbit=turnFrom=null
   box.classList.remove('held');controls()
   resume()
 }
 function aim(){
   if(reduced)return
   frameViewport()
   drag=null;turnFrom=camera||pose(0);aimAt=performance.now()
   resume()
 }
 function restore(){
   orbit=null;drag=null
   resume()
 }
 function rotate(a,b){
   orbit=pose(0)
   orbit[0]=clamp(a,.79,2.93)
   orbit[1]=clamp(b,.025,.52)
   resume()
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;render=null;failed=true;controls();resume()})
 canvas.addEventListener('webglcontextrestored',()=>{failed=false;resume()})
 document.addEventListener('visibilitychange',resume)
 function resize(){
   if(!visible)return
   if(aimAt){frameViewport();resume();return}
   if(failed)placePoint()
   else{prev=0;resume()}
 }
 window.addEventListener('resize',resize)
 if(window.ResizeObserver)new ResizeObserver(resize).observe(box)
 box.onpointerdown=e=>{
   if(aimAt||!active||drag||e.button!==0)return
   box.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,a:camera[0],b:camera[1],id:e.pointerId,moved:false}
   box.classList.add('held')
 }
 box.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||aimAt)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(x,y)<5)return
   drag.moved=true
   rotate(drag.a-x*2.6/box.clientWidth,drag.b+y*.96/box.clientWidth)
 }
 box.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   if(!drag.moved&&orbit)restore()
   drag=null;box.classList.remove('held')
 }
 box.onlostpointercapture=box.onpointercancel=()=>{drag=null;box.classList.remove('held')}
 box.onkeydown=e=>{
   if(aimAt||!active)return
   const [a,b]=orbit||camera
   if(e.key==='Home')restore()
   else if(e.key==='ArrowRight')rotate(a-.15,b)
   else if(e.key==='ArrowLeft')rotate(a+.15,b)
   else if(e.key==='ArrowUp')rotate(a,b-.085)
   else if(e.key==='ArrowDown')rotate(a,b+.085)
   else return
   e.preventDefault()
 }
 async function wallpaper(c,side){
   const tile=document.createElement('canvas')
   try{
     init(tile,2160)(2.19,.2,-.1,21,0,0)
     const gl=tile.getContext('webgl')
     if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL')
     c.drawImage(tile,-side/2,-side/2,side,side)
   }catch{
     const fallback=still.querySelector('img')
     await fallback.decode()
     const width=side*.78,height=width*fallback.naturalHeight/fallback.naturalWidth
     c.drawImage(fallback,-width/2,-height/2,width,height)
   }finally{
     tile.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
     tile.width=1
   }
 }
 return {show,aim,prepare,wallpaper}
})()
