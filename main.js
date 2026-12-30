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
