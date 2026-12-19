const lessons=[
 {question:'一束光的旅程',answer:'仰望星空，也是在回望过去。'},
 {question:'恒星是在哪里诞生的？',answer:'恒星诞生于星云中的气体和尘埃。'},
 {question:'恒星诞生后，会发生什么？',answer:'恒星也会影响下一代恒星的诞生。'},
 {question:'云气聚在一起，都会变成恒星吗？',answer:'并非所有聚集的云气都能成为恒星。'},
 {question:'行星又是从哪里来的？',answer:'行星可能从微小的尘埃中诞生。'}
]

function setQuestion(node,title,animate){
 if(!animate){node.textContent=title;return}
 const line=document.createElement('span')
 line.className='ask'
 // Break longer questions at a natural pause, including on narrow phones.
 const split=title.indexOf('，')+1
 for(const part of split?[title.slice(0,split),title.slice(split)]:[title]){
   const phrase=document.createElement('span')
   phrase.textContent=part
   line.append(phrase)
 }
 node.replaceChildren(line)
}

function setInsight(node,index){
 node.hidden=index===null
 node.replaceChildren()
 // Restart the explanation on each topic, even when the panel stays open.
 for(const block of node.parentElement.querySelectorAll(':scope > p, :scope > #fact')){
   if(!block.animate)continue
   block.getAnimations().filter(a=>a.id==='explanation').forEach(a=>a.cancel())
   if(!node.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     block.animate([{opacity:0},{opacity:1}],{id:'explanation',delay:560,duration:460,easing:'ease-out',fill:'backwards'})
   }
 }
 if(node.hidden)return
 const line=document.createElement('span')
 line.textContent=lessons[index].answer
 node.append(line)
}
