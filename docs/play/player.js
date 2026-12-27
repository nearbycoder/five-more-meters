import {icon,symbols} from '../icons.js'
import {loadCore,Engine,FX} from './engine.js'
import {loadRoom,Room} from './room.js'
import {Mix} from './audio.js'
import {Controls,DEVICES} from './input.js'
import {Story} from './story.js'
import {Hud} from './hud.js'

const $=id=>document.getElementById(id)
const scene=()=>document.body.dataset.scene
const show=(mode)=>{document.body.dataset.scene=mode}
const KEY='five-more-meters.1.'
function read(key, fallback) {
  try {return JSON.parse(localStorage.getItem(KEY+key))??fallback}
  catch {return fallback}
}
function write(key,value){
  try {
    if(value===null)localStorage.removeItem(KEY+key)
    else localStorage.setItem(KEY+key,JSON.stringify(value))
    return true
  }catch{return false}
}
const defaults={master:.9,music:.6,effects:.75,voice:1,mute:false,captions:true,hints:true,
  reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
const settings={...defaults}
const prefs=read('settings',{})
for(const [id,v] of Object.entries(settings)){
  const x=prefs[id]
  if(typeof v==='boolean'?typeof x==='boolean':Number.isFinite(x)&&x>=0&&x<=1)settings[id]=x
}
const best={wins:0,gust:0,quiet:0,attempts:0,returns:0,record:0,gustRecord:0,least:7,max:0}
const savedBest=read('best',{})
for(const id of Object.keys(best))if(Number.isFinite(savedBest[id])&&savedBest[id]>=0)best[id]=savedBest[id]
const hud=new Hud()
const mix=new Mix(settings)
let engine,room,input,story
let pending=read('in-hand',null)
let holdMenu='title',focusId='go'
let ending=0,acc=0,last=0,wall=0,timer=0
let ready=false,lastSave=-200,saveOK=true
let medal=false,supportCount=0
const duration=t=>Math.floor(t/7200)+':'+String(Math.floor(t/120)%60).padStart(2,'0')+'.'+Math.floor(t%120/12)
const count=n=>n.toString(2).split('1').length-1
const setFocus=(el)=>{
  if(el&&input?.device!=='touch'){
    el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'})
  }
}
function device(name){
  document.body.dataset.device=name
}
function applySettings(){
  document.body.classList.toggle('reduced',settings.reduced)
  document.body.classList.toggle('no-hints',!settings.hints)
  document.body.classList.toggle('no-captions',!settings.captions)
  $('audio').innerHTML=icon(settings.mute?'muted':'sound')
  $('audio').title=settings.mute?'Enable audio (M)':'Mute (M)'
  $('audio').setAttribute('aria-label',settings.mute?'Enable audio':'Mute')
  mix.update()
}
function mute(){
  settings.mute=!settings.mute
  if(scene()==='play'||scene()==='end')mix.unlock()
  applySettings();write('settings',settings)
  if(scene()==='settings')$('set-mute').checked=settings.mute
}
function save(){
  if(!ready||!['play','paused','settings','guide'].includes(scene())||!story||engine.won||engine.start===0)return
  pending={v:1,values:engine.save(),heard:[...story.heard]}
  saveOK=write('in-hand',pending)
  best.max=Math.max(engine.farthest,best.max)
  write('best',best)
}
function clearSave(){
  pending=null;write('in-hand',null)
}
function changeScreen(full){
  $('screen').innerHTML=icon(full?'shrink':'full')
  $('screen').setAttribute('aria-label',full?'Exit fullscreen':'Enter fullscreen')
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await $('game').requestFullscreen()
  }catch{$('screen').hidden=true}
}
function size(){
  if(!room)return
  const box=$('game').getBoundingClientRect()
  if(!box.width||!box.height)return
  room.size(box.width,box.height,devicePixelRatio||1)
  draw(true)
}
function play(mode=0,restore=false,retry=false){
  if(!ready)return
  const saved=restore?pending:null
  const current=retry&&story?Array.from(story.heard):[]
  if(story)story.clear()
  engine.reset(mode)
  let resumed=false
  if(saved&&saved.v===1)resumed=engine.restore(saved.values)
  if(!resumed)clearSave()
  story=new Story(mix,$('voice'),resumed&&Array.isArray(saved.heard)?saved.heard:current)
  hud.reset();room.clear()
  input.clear(engine.pitch,resumed&&engine.length>0)
  $('modal').hidden=true
  $('curtain').hidden=true
  $('note').scrollTop=0
  ending=0;last=performance.now();acc=0;lastSave=-200
  show('play')
  $('room').focus({preventScroll:true})
  mix.begin()
  room.preloadEnding()
  if(engine.start>0||!resumed)story.begin(engine)
  if(!resumed){best.attempts++;write('best',best)}
  if(resumed)engine.step(engine.pitch,false,true)
  hud.update(engine,input)
  draw(true)
}
function pause(){
  if(scene()!=='play')return
  save();mix.pause()
  input.clear(engine.pitch,true)
  showPause()
}
function resume(){
  hideSheet()
  input.clear(engine.pitch,engine.length>0)
  last=performance.now();acc=0
  mix.unlock();show('play')
  $('room').focus({preventScroll:true})
}
function restart(){
  if(!ready)return
  const mode=engine.mode
  if(story&&engine.length>18)best.returns++
  play(mode,false,true)
}
function title(){
  mix.quiet()
  if(story)story.clear()
  story=undefined;engine.reset(0)
  room.clear();input.clear()
  hideSheet();show('title');$('curtain').hidden=true
  $('go-label').textContent=pending?'Continue':'Play'
  $('go').disabled=false
  const gustHeld=pending?.values?.[1]===1
  $('challenge').hidden=best.wins<1
  $('challenge').innerHTML=gustHeld?icon('sun')+'Moving day':icon('fan')+'Headwind'
  $('challenge').onclick=()=>play(gustHeld?0:1)
  $('promise').textContent=pending?(gustHeld?'Your Headwind run is saved.':'Your tape is right where you left it.'):'The alarm is 4.80 m away. Stay in bed.'
  $('record').textContent=best.wins?'Best '+duration(best.record)+' · '+best.least+' supports · '+best.quiet+' quiet':best.max?'Farthest reach '+(best.max/100).toFixed(2)+' m':''
  if(input.device==='keys'||input.device==='pad')setFocus($('go'))
  draw(true)
}
function finish(){
  saveOK=true
  clearSave()
  const ticks=engine.time-engine.start+1
  best.wins++
  best.max=Math.max(best.max,engine.farthest)
  if(engine.mode)best.gust++
  if(!engine.touched)best.quiet++
  const key=engine.mode?'gustRecord':'record'
  medal=!best[key]||best[key]>ticks
  if(medal)best[key]=ticks
  supportCount=count(engine.supports)
  best.least=Math.min(best.least,supportCount)
  write('best',best)
  input.clear();mix.finale()
  $('sub').hidden=true
  $('curtain').hidden=false
  show('end')
  story.end()
  ending=0
}
function results(){
  story.clear()
  $('curtain').hidden=true
  const recordTime=duration(engine.time-engine.start+1)
  sheet('won','6:05 AM  /  '+(engine.mode?'Headwind':'Moving day'),'Five more minutes.')
  $('contents').innerHTML='<p class="objective">His hook met yours halfway across the button. You put the kettle on. For five whole minutes, nobody had to go anywhere.</p>'+
    '<div id="score"><div><strong class="serif">'+recordTime+'</strong><span class="mono">'+(medal?'Best time':'Time')+'</span></div><div><strong class="serif">'+supportCount+'</strong><span class="mono">Supports</span></div><div><strong class="serif">'+engine.bells+'</strong><span class="mono">Clinks</span></div></div>'+
    (!engine.touched?'<p class="award">'+icon('star')+'The mug stayed silent</p>':'')+
    (engine.mode?'<p>Headwind best '+duration(best.gustRecord)+'. Fewest supports across both mornings, '+best.least+'.</p>':
      '<p>Kit nudged the clock closer. In Headwind the fan blows straight at the tape. Can you use fewer supports?</p>')+
    '<button class="btn gold" id="wind">'+icon('fan')+'Try Headwind</button>'+
    '<div class="rowbtns"><button id="again" class="btn navy">'+icon('restart')+'Replay</button><button id="done" class="btn navy">Title</button></div>'
  $('wind').onclick=()=>play(1)
  $('again').onclick=()=>play(0)
  $('done').onclick=title
  setFocus($('wind'))
}

function sheet(kind,kicker,heading){
  show(kind)
  $('modal').hidden=false
  $('modal').scrollTop=0
  $('kicker').textContent=kicker
  $('heading').textContent=heading
  $('contents').replaceChildren()
  $('dismiss').hidden=kind==='won'
}
function hideSheet(){$('modal').hidden=true}
function showPause(){
  sheet('paused','Time out  /  '+(engine.mode?'Headwind':'Moving day'),'Brake on.')
  const distance=(engine.reach/100).toFixed(2)
  $('contents').innerHTML='<p class="objective">'+distance+' m across the room. '+(engine.touched?'The mug heard you.':'The mug is still quiet.')+'</p>'+
    '<p>'+(saveOK?'Your place is held. Feed to move again.':'Storage unavailable. Keep this tab open to hold your place.')+'</p>'+
    '<button class="tally" id="tape-details">'+icon('feed')+'<span>'+Math.round(engine.balance)+' cm in bends</span>'+icon('arrow')+'</button>'+
    '<button class="btn gold" id="resume">'+icon('play')+'Resume</button>'+
    '<div class="rowbtns"><button class="btn navy" id="how">'+icon('book')+'Controls</button><button class="btn navy" id="prefs">'+icon('gear')+'Settings</button></div>'+
    '<div class="rowbtns"><button class="subtle" id="again">'+icon('restart')+'Retry</button><button class="subtle" id="to-title">Title screen</button></div>'
  $('resume').onclick=resume
  $('tape-details').onclick=measurements
  $('how').onclick=()=>guide(input.device)
  $('prefs').onclick=preferences
  $('again').onclick=restart
  $('to-title').onclick=title
  setFocus($('resume'))
}
function measurements(){
  remember()
  sheet('bends','Tape diagram  /  '+(engine.length/100).toFixed(2)+' m out','Where it went')
  const labels=['Nightstand','Laundry gap','Clock','Fold']
  const values=engine.bends()
  const spare=500-engine.goal
  const widest=Math.max(spare,...values)
  const rows=values.map((n,i)=>'<div><strong>'+labels[i]+'</strong>'+
    '<span><i style="width:'+(n/widest*100)+'%"></i></span><b>'+n.toFixed(1)+' cm</b></div>').join('')
  const hint=engine.handle?'There’s a loop in the mug handle. Once past the mug, brake and hold the case high to lift it out.':
    engine.slack>4?'Your hook is stuck. Hold the brake and steer around the obstacle until the fold relaxes.':
    engine.balance>spare?'You’ve spent more than your spare length. Brake and ease the deepest bend.':
    'Keep the bends under '+spare+' cm and the hook can still reach the red bar.'
  $('contents').innerHTML='<p class="objective">The hook reached '+(engine.reach/100).toFixed(2)+' m. The bends used '+engine.balance.toFixed(1)+' cm.</p>'+
    '<div id="ledger">'+rows+'</div><p class="tip">'+hint+'</p><button class="btn navy" id="got-it">Back to pause</button>'
  $('got-it').onclick=back
  setFocus($('got-it'))
}
function back(){
  if(scene()==='paused')return resume()
  if(scene()==='won')return title()
  if(scene()==='end')return results()
  if(holdMenu==='paused')return showPause()
  hideSheet()
  show('title')
  setFocus($(focusId)||$('go'))
}
function remember(){
  if(['paused','title'].includes(scene())) {
    holdMenu=scene()
    focusId=document.activeElement?.id||'go'
  }
}
function guide(which){
  remember()
  sheet('guide','Field notes  /  01','Stay in bed.')
  const buttons=Object.keys(DEVICES)
  $('contents').innerHTML='<p class="objective">Get the hook over the red bar, brake and lower the tape until the switch clicks.</p>'+
    '<div class="tabs">'+buttons.map((id,i)=>'<button data-for="'+id+'" aria-pressed="'+(which===id)+'">'+icon(id)+['Mouse','Keys','Touch','Pad'][i]+'</button>').join('')+'</div>'+
    DEVICES[which].map(([a,b])=>'<div class="row"><strong>'+a+'</strong><span>'+b+'</span></div>').join('')+
    '<p class="tip">White crease? Brake and lift. Try catching the drawer on the way back.</p>'+
    '<button class="btn navy" id="got-it">Got it</button>'
  for(const b of $('contents').querySelectorAll('[data-for]')){
    b.onclick=()=>{guide(b.dataset.for);setFocus($('contents').querySelector('[aria-pressed=true]'))}
  }
  $('got-it').onclick=back
  setFocus($('contents').querySelector('[aria-pressed=true]'))
}
function preferences(){
  remember()
  sheet('settings','Field notes  /  02','Settings')
  const labels={master:'Master',music:'Music',effects:'Effects',voice:'Voice (AI)',mute:'Mute all',captions:'Captions & sound cues',hints:'Show hints',reduced:'Reduced motion'}
  $('contents').innerHTML=Object.keys(labels).map(key=>{
    const v=settings[key]
    const control=typeof v==='boolean'?
      '<input id="set-'+key+'" type="checkbox" '+(v?'checked':'')+'>':
      '<span class="group"><input id="set-'+key+'" type="range" min="0" max="100" step="5" value="'+Math.round(v*100)+'"><output class="count" for="set-'+key+'">'+Math.round(v*100)+'</output></span>'
    return '<label class="row" for="set-'+key+'">'+labels[key]+control+'</label>'
  }).join('')+'<button class="btn navy" id="save">Done</button>'
  for(const key of Object.keys(labels)){
    const el=$('set-'+key)
    el.oninput=()=>{
      if(el.type==='range'){
        settings[key]=Number(el.value)/100
        el.nextElementSibling.value=el.value
      }else settings[key]=el.checked
      applySettings();write('settings',settings)
    }
  }
  $('save').onclick=back;setFocus($('set-master'))
}
function focusables(){
  const root=$('modal').hidden?document:$('note')
  return Array.from(root.querySelectorAll('a[href],button,input')).filter(el=>el.getClientRects().length>0&&!el.disabled)
}
function menu(key){
  if(!ready)return
  if(key==='KeyM')return mute()
  if(key==='KeyR'&&scene()==='paused')return restart()
  if(key==='KeyP'){
    if(scene()==='paused')return resume()
    if(scene()==='title')return $('go').click()
    if(scene()==='end')return results()
  }
  if(key==='Escape'){
    if(scene()!=='title')back()
    return
  }
  const all=focusables(), el=document.activeElement
  const i=all.indexOf(el)
  if(key==='Enter'||key==='Space'){
    if(i>=0&&el.type!=='range')el.click()
    else if(scene()==='title')$('go').click()
    else if(scene()==='end')results()
    else if(scene()==='paused')resume()
    return
  }
  if(i>=0&&el.type==='range'&&['ArrowLeft','ArrowRight'].includes(key)){
    if(key==='ArrowLeft')el.stepDown()
    else el.stepUp()
    el.dispatchEvent(new Event('input'));return
  }
  if(!key.startsWith('Arrow'))return
  const sign=key==='ArrowUp'||key==='ArrowLeft'?-1:1
  if(i<0&&scene()==='title')return setFocus($('go'))
  setFocus(all[(i+sign+all.length)%all.length])
}

function simulate(){
  input.tick()
  const events=engine.step(input.pitch,input.isFeeding,input.isBraking)
  if(events){
    room.effects(engine,events);hud.event(engine,events)
    mix.event(engine,events);story.event(engine,events)
  }
  if(events&FX.LOST){best.returns++;write('best',best)}
  if(events&FX.CLICK){finish();return}
  story.update(engine)
  if(engine.time-lastSave>=155){
    lastSave=engine.time
    save()
  }
}
function draw(settle=false){
  if(!room||!engine)return
  const state=scene()
  const playing=state==='play'
  if(playing)hud.update(engine,input)
  const beep=playing?mix.track(engine):0
  room.draw(engine,{
    reduced:settings.reduced,
    clock:story?engine.time+ending:wall,
    ending:ending/120,
    tea:state==='end'?(story.time-story.teaAt)/120:0,
    beep,settle
  })
}
function loop(now){
  input.gamepad()
  const dt=Math.min(100,Math.max(0,now-last))*.12
  last=now
  if(scene()==='play'){
    acc+=dt
    while(acc>=1&&scene()==='play'){simulate();acc--}
    draw()
  }else if(scene()==='end'){
    if(!document.hidden){
      ending+=dt
      story.update(engine,dt)
      draw()
      if(story.done)results()
    }
  }else if(scene()==='title'&&!settings.reduced){
    wall+=dt
    if(wall-timer>=4){
      timer=wall
      draw()
    }
  }
  requestAnimationFrame(loop)
}
async function bootstrap(){
  symbols()
  applySettings()
  $('reload').onclick=()=>location.reload()
  const [module,images]=await Promise.all([loadCore(),loadRoom()])
  engine=new Engine(module)
  room=new Room($('room'),images)
  if(!pending||pending.v!==1||!engine.restore(pending.values))clearSave()
  input=new Controls($('room'),{
    scene, menu, device, mute, pause, retry:restart,
    gesture:()=>{if(mix.ctx?.state!=='running')mix.unlock()}
  })
  device(input.device)
  $('go').onclick=()=>play(0,true)
  $('learn').onclick=()=>guide(input.device)
  $('settings').onclick=preferences
  $('pause').onclick=pause
  $('retry').onclick=restart
  $('audio').onclick=mute
  $('screen').onclick=fullscreen
  $('screen').hidden=!document.fullscreenEnabled
  $('dismiss').onclick=back
  $('skip').onclick=results
  $('modal').addEventListener('keydown',e=>{
    if(e.code!=='Tab')return
    const all=focusables()
    if(e.target===all.at(-1)&&!e.shiftKey){e.preventDefault();setFocus(all[0])}
    else if(e.shiftKey&&e.target===all[0]){e.preventDefault();setFocus(all.at(-1))}
  })
  document.addEventListener('fullscreenchange',()=>{changeScreen(!!document.fullscreenElement);size()})
  window.addEventListener('resize',size)
  window.addEventListener('pagehide',()=>{save();mix.pause()})
  document.addEventListener('visibilitychange',()=>{
    if(scene()==='end'){
      if(document.hidden)mix.pause()
      else mix.unlock()
    }
  })
  document.addEventListener('contextmenu',e=>{if(scene()==='play')e.preventDefault()})
  size()
  ready=true
  title()
  last=performance.now()
  requestAnimationFrame(loop)
}
bootstrap().catch(error=>{
  $('issue').hidden=false
  $('failure').textContent='The room couldn’t load. Check your connection and browser support for WebAssembly.'
  console.error(error)
})
