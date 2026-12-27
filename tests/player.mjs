// UI runs use only real page control paths. Keyboard, mouse, touch, and a
// simulated standard-mapping pad each play independently, from the title
// through the snooze and back to the menus.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {browser} from '../tools/browser.mjs'
import {installClock} from '../tools/clock.mjs'
import {serve} from '../tools/serve.mjs'
import {player} from '../tools/footage.mjs'

const host=process.env.TEST_URL || await serve()
const base=new URL('play/',host.url||host).href
const browserName=process.env.ENGINE || 'chromium'
const chrome=await browser(browserName)
const errors=[]
const capture=process.env.SHOTS
const built=await readFile(new URL('../docs/play/blade.wasm',import.meta.url))
const sizes={mouse:[1280,720],keys:[800,600],touch:[375,667],pad:[960,540]}
const key='five-more-meters.1.'
async function room(device,options={}){
  const [width,height]=sizes[device]
  const p=await chrome.newPage({viewport:{width,height},deviceScaleFactor:1,
    isMobile:device==='touch'&&browserName!=='firefox',hasTouch:device==='touch',...options})
  p.on('pageerror',err=>errors.push(err))
  p.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())})
  await p.addInitScript(installClock)
  if(device==='pad')await p.addInitScript(()=>{
    window.analog=(y,...indices)=>{
      const pad={id:'Standard simulation',connected:true,mapping:'standard',axes:[0,-y,0,0],
        buttons:Array.from({length:17},(_,i)=>({pressed:indices.includes(i),value:+indices.includes(i)}))}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
    }
    window.analog(0)
  })
  const wasm=p.waitForResponse(r=>r.url().endsWith('/blade.wasm'))
  await p.goto(base)
  const binary=await wasm
  assert.equal(binary.status(),200)
  assert.match(binary.headers()['content-type'],/application\/wasm/)
  assert.deepEqual(await binary.body(),built,'Browser shipped the exact Blood build')
  await wait(p,'title')
  await p.evaluate(()=>document.fonts.ready)
  return p
}
async function wait(p,scene) {
  await p.waitForFunction(s=>document.body.dataset.scene===s,scene,{polling:50,timeout:15000})
}
function frame(p,ticks=1){return p.evaluate(t=>advance(t),ticks)}
async function box(p,id) {
  return p.locator('#'+id).boundingBox().then(b=>{
    assert(b,id+' is hidden')
    return {x:b.x+b.width/2,y:b.y+b.height/2,h:b.height,w:b.width}
  })
}
async function click(p,id,touch=false){
  const {x,y}=await box(p,id)
  return touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
}
const read=p=>p.evaluate(()=>Object.fromEntries(['paid','gap','hint','brake-label','scene-name','voice','callout','sub'].map(id=>[id,document.getElementById(id).textContent]).concat([['scene',document.body.dataset.scene],['device',document.body.dataset.device],['focus',document.activeElement.id]])))
const readSave=(p,k)=>p.evaluate(tag=>JSON.parse(localStorage.getItem(tag)),key+k)
async function check(p,s){
  const values=await read(p)
  for(const [k,v] of Object.entries(s)){
    if(v instanceof RegExp)assert.match(values[k],v,JSON.stringify(values))
    else assert.equal(values[k],v,JSON.stringify(values))
  }
}
async function shot(p,id) {
  if(!capture)return
  await mkdir(capture,{recursive:true})
  await p.screenshot({path:capture+'/'+id+'.jpg',type:'jpeg',quality:92})
}
function pad(p,y,...buttons) {
  return p.evaluate(([y,keys])=>analog(y,...keys),[y,buttons])
}
async function padTap(p,id){
  await pad(p,0,id);await frame(p,2)
  await pad(p,0);await frame(p,2)
}
async function gestures(p) {
  const client=await p.context().newCDPSession(p)
  let points=new Map()
  const event=type=>client.send('Input.dispatchTouchEvent',{type,touchPoints:[...points.values()]})
  async function down(id,element,tilt=0){
    const b=await box(p,element)
    const had=points.has(id)
    points.set(id,{x:b.x,y:b.y-b.h*.39*tilt,id})
    // Chrome coalesces continuous input at the compositor frame boundary.
    // Let it deliver the move before fast-forwarding the game's clock.
    if(had)await p.evaluate(()=>{window.moved=false;addEventListener('pointermove',()=>window.moved=true,{once:true})})
    await event(had?'touchMove':'touchStart')
    if(had)await p.waitForFunction(()=>window.moved,null,{polling:15,timeout:1500})
  }
  async function up(id){points.delete(id);await event('touchEnd')}
  return {down,up}
}
async function win(device,options={}) {
  const p=await room(device,options)
  const input=p.keyboard
  const width=p.viewportSize().width,height=p.viewportSize().height
  const touch=device==='touch'?await gestures(p):null
  const aim=async (tilt,feeding=true,braking=false)=>{
    if(device==='mouse')await p.mouse.move(width*.57,height*(.52-tilt*.34))
    if(device==='touch')await touch.down(1,'lever',tilt)
    if(device==='pad')await pad(p,tilt,...feeding?[0]:[],...braking?[1]:[])
  }
  const angle=async (key,ticks)=>{
    await input.down(key);await frame(p,ticks);await input.up(key)
  }
  const name=device+(options.viewport?'-wide':'')
  await shot(p,name+'-title')
  if(device==='keys')await input.press('Enter')
  else if(device==='pad')await padTap(p,0)
  else await click(p,'go',!!touch)
  await check(p,{scene:'play',device,voice:/My son/})
  await shot(p,name+'-opening')
  if(touch){
    await touch.down(1,'lever',0.86)
    await touch.down(2,'feed')
  }else if(device==='mouse'){
    await aim(.86);await p.mouse.down()
  }else if(device==='pad')await aim(.86)
  else await input.down('Space')
  let ticks=0
  async function stage(to,a,key,keyTicks){
    const extra=key&&device==='keys'?keyTicks:0
    if(extra)await angle(key,keyTicks)
    else if(a!=null)await aim(a)
    await frame(p,to-ticks-extra)
    ticks=to
    if(process.env.DEBUG)console.log(device,to,await read(p))
  }
  await stage(365,null,'ArrowUp',52)
  await shot(p,name+'-rim')
  await stage(620)
  await stage(822,.49,'ArrowDown',26)
  await check(p,{'scene-name':'The laundry gap'})
  await stage(1030,1,'ArrowUp',39)
  await shot(p,name+'-cuff')
  await stage(1258)
  await stage(1405,.49,'ArrowDown',34)
  await shot(p,name+'-key')
  await stage(1744,1,'ArrowUp',39)
  await check(p,{'scene-name':'The red button'})
  await stage(1828)
  await shot(p,name+'-clock')
  if(device==='keys'){
    await input.down('Shift');await input.down('ArrowDown')
  }else if(device==='mouse'){
    await p.mouse.down({button:'right'});await aim(-.74)
  }else if(device==='pad')await aim(-.74,true,true)
  else{
    await touch.up(1)
    await touch.down(3,'brake');await touch.up(3)
    await touch.up(2);await touch.down(1,'lever',-.74)
  }
  await frame(p,127)
  await shot(p,name+'-bow')
  await frame(p,190)
  if(device==='mouse'){
    await p.mouse.up({button:'right'});await p.mouse.up()
  }else if(device==='keys'){
    await input.up('ArrowDown');await input.up('Shift');await input.up('Space')
  }else if(device==='pad'){await pad(p,0);await frame(p,2)}
  else await touch.up(1)
  await check(p,{scene:'end',device})
  assert.equal(await readSave(p,'in-hand'),null)
  const score=await readSave(p,'best')
  assert(score.wins===1&&score.record>1800&&score.record<2200)
  if(device==='mouse'){
    await frame(p,850);await shot(p,'end-slide')
    await frame(p,1440);await shot(p,'end-tea')
    await frame(p,1800)
  }else if(device==='keys')await input.press('Enter')
  else if(device==='pad')await padTap(p,0)
  else await click(p,'skip',true)
  await check(p,{scene:'won',device})
  await shot(p,name+'-receipt')
  if(device==='keys')await input.press('Enter')
  else if(device==='pad')await padTap(p,0)
  else await click(p,'wind',!!touch)
  await check(p,{scene:'play',gap:'4.72 m'})
  await frame(p,5)
  if(device==='keys')await input.press('Escape')
  else if(device==='pad')await padTap(p,9)
  else await click(p,'pause',!!touch)
  await check(p,{scene:'paused'})
  if(device==='pad')await padTap(p,3)
  else if(device==='keys')await input.press('r')
  else await click(p,'again',!!touch)
  await check(p,{scene:'play',paid:'0.00'})
  console.log('✓',name,'snooze, ending, Headwind, pause, retry',score.record,'ticks')
  await p.close()
}

async function controls(){
  const p=await room('pad')
  await padTap(p,13)
  await check(p,{focus:'go'})
  await padTap(p,13)
  await check(p,{focus:'learn'})
  await padTap(p,0)
  await check(p,{scene:'guide'})
  assert.equal(await p.locator('.tabs [aria-pressed=true]').textContent(),'Pad')
  await padTap(p,1)
  await padTap(p,13)
  await padTap(p,0)
  await check(p,{scene:'settings',focus:'set-master'})
  await padTap(p,14)
  for(let i=0;i<4;i++)await padTap(p,13)
  await check(p,{focus:'set-mute'})
  await padTap(p,0)
  await padTap(p,1)
  const saved=await readSave(p,'settings')
  assert.equal(saved.master,.85)
  assert(saved.mute)
  await p.keyboard.press('m')
  await p.keyboard.press('Enter')
  await check(p,{scene:'settings',focus:'set-master'})
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowLeft')
  for(let i=0;i<6;i++)await p.keyboard.press('ArrowDown')
  await check(p,{focus:'set-reduced'})
  await p.keyboard.press('Space')
  await p.keyboard.press('Escape')
  await p.reload()
  await wait(p,'title')
  const prefs=await readSave(p,'settings')
  assert(!prefs.mute&&prefs.reduced&&prefs.master===.9&&prefs.music===.55)
  await p.keyboard.press('Enter')
  await p.keyboard.down('Space')
  await frame(p,233)
  const paid=(await read(p)).paid
  await p.keyboard.press('Escape')
  await p.keyboard.up('Space')
  await p.reload()
  await wait(p,'title')
  assert.equal(await p.locator('#go-label').textContent(),'Continue')
  await p.keyboard.press('Enter')
  await frame(p,220)
  await check(p,{scene:'play',paid,hint:/Safe on the brake/})
  await p.keyboard.down('Space')
  await frame(p,25)
  assert(Number((await read(p)).paid)>Number(paid))
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await check(p,{scene:'paused'})
  await p.keyboard.up('Space')
  await p.keyboard.press('r')
  await check(p,{paid:'0.00'})
  await p.close()
  console.log('✓ Pad and key focus, settings persistence, page reload, held resume and focus loss')
}
async function recovery(){
  const p=await room('mouse')
  await click(p,'go')
  const aim=a=>p.mouse.move(624,720*(.52-a*.34))
  await aim(0)
  await p.mouse.down()
  await frame(p,370)
  await check(p,{callout:/Crease/,sub:/metal ticks/})
  await shot(p,'warning')
  await frame(p,57)
  await check(p,{callout:/Folded/})
  await shot(p,'fold')
  await frame(p,108)
  await check(p,{callout:'Back to bed'})
  await p.mouse.up()
  await click(p,'retry')
  await aim(0)
  await p.mouse.down()
  await frame(p,504)
  await p.mouse.down({button:'right'})
  await frame(p,1)
  await aim(1)
  await frame(p,127)
  const held=Number((await read(p)).paid)
  assert(held>.9)
  await p.mouse.up({button:'right'})
  await frame(p,133)
  assert(Number((await read(p)).paid)>held+.3)
  await p.mouse.up()
  await click(p,'retry')
  await aim(.86)
  await p.mouse.down()
  const play=async (a,n)=>{await aim(a);await frame(p,n)}
  await frame(p,620)
  await play(.49,202)
  await play(1,436)
  await play(.49,147)
  await play(1,399)
  await p.mouse.down({button:'right'})
  await play(.52,200)
  await check(p,{sub:/alarm falls silent/})
  await p.mouse.up()
  await p.mouse.up({button:'right'})
  await aim(0)
  await frame(p,45)
  await check(p,{sub:/alarm resumes/})
  await frame(p,113)
  await p.mouse.down({button:'right'})
  await play(-.5,31)
  await check(p,{callout:/Hooked the drawer/})
  await shot(p,'drawer')
  await p.mouse.down()
  await p.mouse.up({button:'right'})
  await play(.4,45)
  await check(p,{callout:'Spring vault'})
  await p.mouse.up()
  await p.close()
  console.log('✓ Warning, fold, whip, full loss, mid-whip save, false snooze, drawer catch and vault')
}
async function routes(){
  const {p,cue}=await player(chrome,host.url||host,{width:1280,height:720})
  await cue('thread',1870)
  await check(p,{paid:'5.00',hint:/free the mug loop/})
  await p.mouse.up({button:'right'})
  await click(p,'pause')
  await click(p,'tape-details')
  await check(p,{scene:'bends'})
  const costs=await p.locator('#ledger b').allTextContents()
  assert(costs.length===4&&parseFloat(costs[0])>20)
  await shot(p,'ledger')
  await click(p,'got-it')
  await click(p,'again')
  await cue('win',1995)
  await check(p,{scene:'end'})
  await p.mouse.up({button:'right'})
  await click(p,'skip')
  await check(p,{scene:'won'})
  assert.equal(await p.locator('.award').count(),1,'A clean run earns the silent mug')
  assert.equal((await readSave(p,'best')).quiet,1)
  for(const [width,height] of [[568,320],[667,375],[844,390],[1280,720]]){
    await p.setViewportSize({width,height})
    await frame(p,2)
    const bounds=await p.evaluate(()=>['heading','score','wind','again','done'].map(id=>{
      const r=document.getElementById(id).getBoundingClientRect()
      return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
    }))
    assert(bounds.every(Boolean),'Score and replay options fit at '+width+' px')
    await shot(p,'quiet-'+width)
  }
  await click(p,'wind')
  await p.mouse.move(500,169)
  await p.mouse.down()
  await frame(p,205)
  await p.mouse.up()
  await click(p,'pause')
  await click(p,'to-title')
  assert.equal(await p.textContent('#challenge'),'Moving day')
  await click(p,'challenge')
  await check(p,{gap:'4.80 m'})
  await p.close()
  console.log('✓ Handle loop breakdown, silent badge, switching modes with an unfinished run')
}
async function small(){
  const p=await room('touch')
  for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[844,390],[820,1180],[1180,820]]){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>dispatchEvent(new Event('resize')))
    await click(p,'learn',true)
    await check(p,{scene:'guide'})
    const overflow=await p.evaluate(()=>document.getElementById('modal').scrollWidth>innerWidth)
    assert(!overflow,'Controls overflow at '+width)
    await shot(p,'guide-'+width)
    await click(p,'dismiss',true)
    await check(p,{scene:'title'})
    await click(p,'go',true)
    await frame(p,1)
    await check(p,{scene:'play',device:'touch'})
    for(const id of ['lever','feed','brake','pause','retry','audio','coach','voice','measure']){
      const b=await box(p,id)
      assert(b.x-b.w/2>=-1&&b.y-b.h/2>=-1&&b.x+b.w/2<=width+1&&b.y+b.h/2<=height+1,id+' offscreen at '+width)
    }
    await shot(p,'screen-'+width)
    await click(p,'pause',true)
    await click(p,'to-title',true)
  }
  await p.close()
  console.log('✓ Portrait and landscape controls at seven phone and tablet sizes')
}
async function embedded(){
  const p=await chrome.newPage({viewport:{width:920,height:612},deviceScaleFactor:1})
  p.on('pageerror',err=>errors.push(err))
  await p.addInitScript(installClock)
  await p.addInitScript(()=>{
    if(window.parent!==window){
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}})
      window.sounds=[]
      if(window.AudioContext){
        const original=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          window.mixContext=this.context
          sounds.push({seconds:this.buffer.duration,state:this.context.state})
          return original.apply(this,args)
        }
      }
    }
  })
  const foreign=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8')
    res.end('<link rel="icon" href="data:,"><body style="margin:0;height:250vh"><iframe style="width:90vw;height:500px;border:none" src="'+base+'" allow="gamepad; autoplay; fullscreen"></iframe></body>')
  })
  await new Promise(resolve=>foreign.listen(0,'127.0.0.1',resolve))
  const endpoint='http://127.0.0.1:'+foreign.address().port+'/'
  if(process.env.DEBUG){
    p.on('requestfailed',r=>console.log(r.url(),r.failure()?.errorText))
    p.on('console',m=>console.log(m.type(),m.text().slice(0,230)))
  }
  try{await p.goto(endpoint)}finally{foreign.close()}
  if(process.env.DEBUG)console.log('frames',p.frames().map(f=>f.url()),base)
  const f=p.frames().find(f=>f.url()===base)
  assert(f,'The game can be embedded cross-origin')
  await wait(f,'title')
  const b=await box(f,"go");await p.mouse.click(b.x,b.y)
  await check(f,{scene:'play'})
  await p.keyboard.down('Space')
  await frame(f,253)
  await p.keyboard.up('Space')
  await p.keyboard.press('Escape')
  await check(f,{scene:'paused'})
  assert.match(await f.locator('#contents').textContent(),/Storage unavailable/)
  assert.equal(await p.evaluate(()=>scrollY),0)
  await p.keyboard.press('Escape')
  await p.setViewportSize({width:785,height:560})
  await frame(f,18)
  await f.waitForFunction(()=>sounds.some(s=>s.seconds>4.7&&s.seconds<5.4),null,{polling:100,timeout:15000})
  if(process.env.DEBUG){
    await p.waitForTimeout(1000)
    console.log('Audio progress',await f.evaluate(()=>[sounds,window.mixContext?.currentTime,window.mixContext?.state]))
  }
  await f.waitForFunction(()=>window.mixContext?.state==='running'&&mixContext.currentTime>.04&&sounds.some(s=>s.seconds>25),null,{polling:100,timeout:15000})
  await check(f,{scene:'play',hint:/Safe on the brake/})
  const played=await f.evaluate(()=>sounds.length)
  console.log('✓ Cross-origin embed, focus, resize, blocked storage, gesture starts music and speech ('+played+' Web Audio sources)')
  await p.close()
}

async function missingCore(){
  const p=await chrome.newPage()
  await p.route('**/blade.wasm',route=>route.fulfill({status:404,body:'missing'}))
  await p.goto(base)
  await p.waitForSelector('#issue:not([hidden])',{timeout:10000})
  assert.match(await p.textContent('#failure'),/WebAssembly/)
  assert(await p.isDisabled('#go'))
  assert.equal(await p.getAttribute('body','data-scene'),'boot')
  await p.close()
  console.log('✓ Removing the Blood module prevents play and displays a recovery message')
}

const cases={...Object.fromEntries(Object.keys(sizes).map(key=>[key,()=>win(key)])),
  touchWide:()=>win('touch',{viewport:{width:667,height:375}}),controls,recovery,routes,small,embedded,missingCore}
try{
  // The two-finger test uses a Chromium-specific touch protocol.
  const defaults=Object.keys(cases).filter(id=>browserName==='chromium'||!id.startsWith('touch'))
  for(const id of (process.argv.slice(2).length?process.argv.slice(2):defaults))await cases[id]()
  assert.deepEqual(errors,[])
} finally {
  await chrome.close()
  host.server?.close()
}
