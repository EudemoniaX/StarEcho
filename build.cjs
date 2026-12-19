const fs=require('node:fs')
const {join}=require('node:path')
const src=name=>join(__dirname,'src',name)
const asset=name=>join(__dirname,'assets',name)
const license=name=>fs.readFileSync(join(__dirname,'licenses',name),'utf8')
const dist=join(__dirname,'dist')
const site=join(dist,'site')
const offline=join(dist,'offline')
const original='韦斯特隆德2-ESA-Webb-potm2512a.tif'
const encoded=name=>fs.readFileSync(asset(name)).toString('base64')
const credits=license('OFL.txt')+'\n\n'+license('celestial.txt')
function read(name){
 const source=fs.readFileSync(src(name),'utf8')
 if(name==='webb.js')return source.replace('@@WEBB@@',encoded('webb.bin'))
 if(name==='app.js')return source.replace('@@SCORE@@',encoded('nocturne.mp3'))
 return source
}
const css=['style.css','polish.css','journey.css','lessons.css','ending.css','export.css'].map(read).join('\n')
const template=read('index.html').replace('@@LICENSE@@',()=>credits)
for(const directory of [site,offline]){
 fs.mkdirSync(directory,{recursive:true})
 fs.copyFileSync(asset(original),join(directory,original))
}

// Keep multi-megabyte URLs out of inherited CSS properties and repeated src updates.
function installPlates(preview,full){
 function url(data,type){
   let bytes
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(data)
   else{
     const raw=atob(data)
     bytes=new Uint8Array(raw.length)
     for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   }
   return URL.createObjectURL(new Blob([bytes],{type}))
 }
 const medium=url(preview,'image/webp')
 document.querySelector('.nebula img').src=medium
 document.body.style.setProperty('--cluster','url('+medium+')')
 document.querySelector('#plane img').src=url(full,'image/jpeg')
}

const plates=['medium.webp','large.jpg'].map(name=>JSON.stringify(encoded(name)))
const images={
 'jw.webp':'data:image/webp;base64,'+encoded('jw.webp'),
 'earth.jpg':'data:image/jpeg;base64,'+encoded('earth.jpg'),
 'serif.ttf':'data:font/ttf;base64,'+encoded('serif.ttf')
}

// Single HTML for local viewing, with the full-resolution TIFF alongside.
let html=template
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replaceAll(/<script src="(.*?)"><\/script>/g,(_,f)=>'<script>'+read(f)+'</script>')
 .replace('src="medium.webp"','fetchpriority="high"')
 .replace('src="large.jpg"','fetchpriority="low"')
 .replaceAll('url(medium.webp)','var(--cluster)')
 .replace('<script>',()=>'<script>('+installPlates+')('+plates.join(',')+')</script><script>')
for(const [name,url] of Object.entries(images))html=html.replaceAll(name,url)
fs.writeFileSync(join(offline,'星海拾光.html'),html)
// The ready-to-open copy in a source ZIP uses the existing TIFF in assets/.
const entry=html.replace('href="'+original+'"','href="assets/'+original+'"')
fs.writeFileSync(join(__dirname,'星海拾光.html'),entry)

// Embed images used by Canvas so that exporting also works over file://.
const write=(name,content)=>fs.writeFileSync(join(site,name),content)
for(const f of ['medium.webp','jw.webp','serif.ttf'])fs.copyFileSync(asset(f),join(site,f))
for(const f of ['app.js','webb.js','motion.js','formation.js','lessons.js','export.js','china.js','journey.js']){
 write(f,read(f))
}
write('ending.js',read('ending.js').replace('earth.jpg',images['earth.jpg']))
write('style.css',css)
write('plate.js','document.querySelector("#plane img").src="data:image/jpeg;base64,'+encoded('large.jpg')+'"')
write('index.html',template
 .replace('src="large.jpg"','fetchpriority="low"')
 .replace('src="medium.webp"','src="medium.webp" fetchpriority="high"')
 .replace('jw.webp',images['jw.webp'])
 .replace('<script src="motion.js">','<script src="plate.js"></script><script src="motion.js">'))
console.log('构建完成：星海拾光.html、dist/site/index.html 和 dist/offline/星海拾光.html')
