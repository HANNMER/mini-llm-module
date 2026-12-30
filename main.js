const articles = [
 ['transformer-w1','从零理解 Transformer','缩放点积、多头注意力与因果掩码'],
 ['week2-3','现代 Transformer 的六个组件改造','从位置编码到门控激活函数'],
 ['week4-optimizer-and-adamw','从 SGD、AdamW 到 Muon','动量、权重衰减与矩阵正交化'],
 ['week4-5-final-math','优化器与分布式训练','从优化器演进到多卡梯度同步'],
 ['llm-inference-deployment-notes','大模型推理与部署','从 GPU 硬件到 vLLM 与 SGLang']
]
document.querySelector('#list').innerHTML=articles.map(([file,title,desc],i)=>
  `<a href="notes/${file}.html"><small>0${i+1}</small><div>${title}<span>${desc}</span></div><i>↗</i></a>`).join('')
const control=document.querySelector('button')
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function motion(){
 document.body.classList.toggle('paused',paused || document.hidden || document.querySelector('#home').hidden)
 control.textContent=paused?'▶':'Ⅱ'
 control.title=paused?'播放航行动画':'暂停航行动画'
 control.setAttribute('aria-label',control.title)
}
control.onclick=()=>{paused=!paused;motion()}
document.addEventListener('visibilitychange',motion)
function route(){
 const page=['#notes','#journey'].includes(location.hash)?location.hash:'#home'
 document.body.classList.toggle('inner',page!=='#home')
 document.querySelectorAll('main').forEach(el=>el.hidden='#'+el.id!==page)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===page))
 document.title='HANNMER · '+document.querySelector('main:not([hidden]) :is(h1,h2)').textContent.trim()
 window.scrollTo(0,0)
 motion()
}
window.onhashchange=route
route()
