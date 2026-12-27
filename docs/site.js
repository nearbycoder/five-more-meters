import {icon,symbols} from './icons.js'
import {DEVICES} from './play/input.js'
const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const listen=(selector,callback)=>document.querySelectorAll(selector).forEach(el=>el.addEventListener('click',e=>callback(el,e)))
symbols()
document.querySelector('.yardstick').innerHTML=Array.from({length:34},(_,i)=>'<span>'+i*10+'</span>').join('')

// Native modal focus and escape behavior work for keyboard, mouse and touch.
const movie=$('film')
// Browsers fetch a poster even inside a closed dialog with preload="none".
// Give an immediate tap the connection while the hero is still loading.
function loadPoster(){
  if(!$('cinema').open&&!movie.poster)movie.poster=movie.dataset.poster
}
if(document.readyState==='complete')loadPoster()
else window.addEventListener('load',loadPoster,{once:true})
// The streaming copy uses one external caption track. Select it once
// and respect subsequent changes through the native CC controls.
movie.addEventListener('playing',()=>{
  const english=movie.querySelector('track').track
  for(const track of movie.textTracks)if(track!==english&&track.mode==='showing')track.mode='disabled'
  english.mode='showing'
},{once:true})
function watch(){
  $('cinema').showModal()
  $('cinema').scrollTop=0
  const watch=movie.play()
  watch?.catch(()=>{}) // Native controls remain usable under autoplay limits.
}
listen('[data-film]',(_,e)=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  e.preventDefault();watch()
})
function closeDialog(dialog) {
  if(dialog.id==='cinema')movie.pause()
  dialog.close()
}
listen('[data-close]',el=>closeDialog(el.closest('dialog')))
for(const modal of document.querySelectorAll('dialog')){
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)closeDialog(modal)
  })
}
$('cinema').addEventListener('cancel',()=>movie.pause())
$('cinema').addEventListener('close',()=>{
  movie.pause()
  if(movie.readyState)movie.currentTime=0
  loadPoster()
})

const photos=Array.from(document.querySelectorAll('.scene'))
const alts=[
  'The steel blade arches over books toward a speckled mug.',
  'A brass fan blows the shirt sleeve up to catch the end of the tape.',
  'The steel hook teeters on the red switch of a clock reading six.'
]
let index=0
// Native lazy loading can fetch the gallery a full screen in advance.
// Wait until the reader approaches it, or chooses a scene directly.
const albumImage=new Image(1600,900)
albumImage.alt=alts[0]
$('zoom').prepend(albumImage)
const waitForAlbum=new IntersectionObserver(([entry],observer)=>{
  if(!entry.isIntersecting)return
  if(!albumImage.src)select(index)
  observer.disconnect()
},{rootMargin:'64px 0px'})
waitForAlbum.observe($('zoom'))
function select(n){
  index=(n+photos.length)%photos.length
  const current=photos[index]
  const title=current.children[1].firstChild.textContent
  for(const [i,b] of photos.entries())b.setAttribute('aria-pressed',String(i===index))
  const src='./media/'+current.dataset.scene+'.jpg'
  albumImage.alt=alts[index];albumImage.src=src
  $('frame-caption').textContent='0'+(index+1)+' / 03  ·  '+title
  $('still-name').textContent=title
  if($('gallery').open){
    $('still').alt=albumImage.alt;$('still').src=src
  }
}
photos.forEach((button,i)=>button.addEventListener('click',()=>select(i)))
listen('[data-step]',el=>select(index+Number(el.dataset.step)))
$('zoom').onclick=()=>{$('gallery').showModal();select(index)}
for(const id of ['gallery','rooms']){
  $(id).addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault()
    select(index+(e.key==='ArrowLeft'?-1:1))
    if(photos.includes(document.activeElement))photos[index].focus({preventScroll:true})
  })
}
for(const el of [$('still'),$('zoom')]){
  let start
  el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
  el.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return
    const dx=e.changedTouches[0].clientX-start.clientX
    const dy=e.changedTouches[0].clientY-start.clientY
    if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.5))select(index-Math.sign(dx))
    start=null
  },{passive:true})
}

const scheme=$('schemes')
const devices=Object.keys(DEVICES)
scheme.innerHTML=devices.map((id,i)=>'<button data-device="'+id+'">'+icon(id)+['Mouse','Keys','Touch','Pad'][i]+'</button>').join('')
function choose(id){
  for(const b of scheme.children)b.setAttribute('aria-pressed',String(b.dataset.device===id))
  $('chart').innerHTML=DEVICES[id].map(([a,b])=>'<div class="rule"><b>'+a+'</b><span>'+b+'</span></div>').join('')
}
listen('#schemes button',el=>choose(el.dataset.device))
choose(navigator.maxTouchPoints>0?'touch':'mouse')
scheme.addEventListener('keydown',e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const i=devices.indexOf(e.target.dataset.device)
  const next=(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?3:1))%4
  choose(devices[next]);scheme.children[next].focus()
})

// A few things from the nightstand still work on the outside of the game.
let playing
function sound(name){
  let muted=false
  try{muted=JSON.parse(localStorage.getItem('five-more-meters.1.settings'))?.mute}catch{}
  if(muted)return
  playing?.pause()
  playing=new Audio('./sounds/'+name+'.mp3')
  playing.volume=.42
  playing.play().catch(()=>{})
}
let msgTimer
function whisper(str,alarm=false){
  const el=document.querySelector('.whisper')
  el.classList.toggle('alarm',alarm)
  el.textContent=str;el.hidden=false
  clearTimeout(msgTimer)
  msgTimer=setTimeout(()=>el.hidden=true,2550)
}
let rings=0,bells=0
function repeat(button,name,ms){
  if(button.classList.contains(name))return
  button.classList.add(name)
  setTimeout(()=>button.classList.remove(name),ms)
}
$('snoozer').onclick=()=>{
  sound('beep')
  repeat($('snoozer'),'ringing',1150)
  const lines=['Nice try. Use the tape.','Still six o’clock.','You drive a hard bargain.','Another minute? Make it five.']
  whisper(lines[bells++%lines.length],true)
}
$('mug').onclick=()=>{
  sound(rings%2?'clink':'ring')
  repeat($('mug'),'fly',2020)
  const lines=['Good morning to you, too.','Kit painted that at eight.','Three clinks. That’s a chorus.','Shh. The mug is sleeping.']
  whisper(lines[rings++%lines.length])
}
let wider=0
$('bookmark').onclick=()=>{$('dentist').showModal()}
$('wider').onclick=()=>{
  wider=(wider+1)%3
  const ending=[
    ['Sir Clove will see you now.','Open a little wider'],
    ['A thorn, a sheep and… my shield!','Give it a polish'],
    ['All clear. No flossing with knights.','One more checkup']
  ][wider]
  const img=$('dentist').querySelector('img')
  img.src='./art/knight.svg'+(wider===1?'#open':wider===2?'#shine':'')
  $('dentist-line').textContent=ending[0]
  $('wider').textContent=ending[1]
}

// Static sleep motes under reduced motion. Suspend the canvas out of view.
const dust=$('dust'),d=dust.getContext('2d')
let drift=0,visible=true,last=-100
function grains(time=0){
  drift=0
  if(!visible||document.hidden)return
  if(time-last>40||time===0){
    last=time
    const {width:w,height:h}=dust
    d.clearRect(0,0,w,h)
    const phase=reduced.matches?0:time*.000023
    for(let i=1;i<=84;i++){
      const r=Math.sin(i*41.32)*.5+.5
      const x=(i*79.54%1)*.77+.19+Math.sin(phase*7+i)*.011
      const y=((i*.317-phase*(.7+r))%1+1)%1
      const opacity=Math.sin(y*Math.PI)*(.4+r*.53)*(.54+.32*Math.sin(phase*22+i))
      d.beginPath()
      d.fillStyle='rgba(255,222,148,'+opacity+')'
      d.arc(x*w,y*h,(.4+r)*Math.max(1.1,w/1350),0,Math.PI*2)
      d.fill()
    }
  }
  if(!reduced.matches)drift=requestAnimationFrame(grains)
}
function fit(){
  const scale=Math.min(1.45,devicePixelRatio||1)
  dust.width=Math.round(dust.clientWidth*scale)
  dust.height=Math.round(dust.clientHeight*scale)
  cancelAnimationFrame(drift);grains()
}
new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;fit()}).observe(dust)
new ResizeObserver(fit).observe(dust)
document.addEventListener('visibilitychange',fit)
reduced.addEventListener('change',fit)

// A small spring toy in the manual. This decorative diagram is independent
// of the Blood simulation in /play/.
const demo=$('flex'),c=demo.getContext('2d')
let start=-1,run=0
const hand=new Image(),metal=new Image()
async function loadToy(){
  hand.src='./art/bedside.webp';metal.src='./art/keepsakes.webp'
  await Promise.all([hand.decode(),metal.decode()])
  demo.width=1190;demo.height=340
  paint()
}
function paint(ts=0){
  const age=start<0?3:(ts-start)/1000
  const t=Math.min(1,age/1.14)
  const wave=x=>{
    const dx=(x-295)/818
    const v=(dx-t*1.7+.23)*7
    return 157+20*Math.sin(dx*Math.PI*1.68)-11*dx-
      (reduced.matches?0:Math.exp(-v*v)*112*Math.sin(t*Math.PI)**.56)
  }
  c.clearRect(0,0,demo.width,demo.height)
  const path=new Path2D()
  for(let x=285;x<=1105;x+=2)path.lineTo(x,wave(x))
  c.lineWidth=39;c.strokeStyle='#713212';c.stroke(path)
  c.lineWidth=35;c.strokeStyle='#ffc64d';c.stroke(path)
  c.lineWidth=2;c.strokeStyle='#57331c'
  c.beginPath()
  for(let x=302;x<1100;x+=10){
    const y=wave(x)
    c.moveTo(x,y-16);c.lineTo(x,y-(x%50===2?-6:6))
  }
  c.stroke()
  c.drawImage(hand,16,77,629,368,-12,17,369,216)
  const sleeve=c.createLinearGradient(0,0,47,0)
  sleeve.addColorStop(0,'rgba(0,0,0,1)');sleeve.addColorStop(1,'rgba(0,0,0,0)')
  c.globalCompositeOperation='destination-out';c.fillStyle=sleeve;c.fillRect(0,0,47,340)
  c.globalCompositeOperation='source-over'
  c.drawImage(metal,857,177,413,194,1036,wave(1105)-19,110,61)
  if(t<1)run=requestAnimationFrame(paint)
}
$('toy').onclick=()=>{
  if(!hand.naturalWidth||!metal.naturalWidth)return
  sound('brake')
  $('toy').querySelector('.tag').innerHTML=icon('star')+'Nice flick!'
  cancelAnimationFrame(run)
  start=performance.now()
  run=requestAnimationFrame(paint)
}
const waitToy=new IntersectionObserver(rows=>{
  if(!rows[0].isIntersecting)return
  loadToy().catch(()=>$('toy').hidden=true);waitToy.disconnect()
},{rootMargin:'450px'})
waitToy.observe(demo)
