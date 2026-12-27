// A wall-clock run with real browser animation frames, network, audio and
// pointer input. Read the painted meter the same way a player would.
import {browser} from '../tools/browser.mjs'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const host=process.env.TEST_URL||await serve()
const base=host.url||host
const shell=await browser(process.env.ENGINE)
const errs=[]
try {
  const p=await shell.newPage({viewport:{width:1366,height:768}})
  p.on('pageerror',e=>errs.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errs.push([r.url(),r.status()])})
  const module=p.waitForResponse(r=>r.url().endsWith('blade.wasm'))
  await p.goto(new URL('play/',base).href,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-scene=title]')
  assert((await (await module).body()).equals(await readFile('docs/play/blade.wasm')))
  const aim=tilt=>p.mouse.move(752,768*(.52-.34*tilt))
  const paid=metres=>p.waitForFunction(n=>Number(document.querySelector('#paid').textContent)>=n,metres,{timeout:10000})
  await p.click('#go')
  await aim(.86)
  await p.evaluate(()=>{
    window.intervals=[]
    function notice(t){
      if(window.prev)intervals.push(t-window.prev)
      window.prev=t
      if(document.body.dataset.scene==='play')requestAnimationFrame(notice)
    }
    requestAnimationFrame(notice)
  })
  const start=performance.now()
  await p.mouse.down()
  for(const [mark,angle] of [[1.64,.49],[2.22,1],[3.4,.49],[3.82,1]]){
    await paid(mark);await aim(angle)
  }
  await paid(4.94)
  await p.mouse.down({button:'right'});await aim(-.72)
  await p.waitForSelector('body[data-scene=end]',{timeout:3500})
  await p.mouse.up();await p.mouse.up({button:'right'})
  const elapsed=(performance.now()-start)/1000
  const rate=await p.evaluate(()=>{
    const sorted=intervals.slice(2).sort((a,b)=>a-b)
    return [sorted.length,sorted[Math.floor(sorted.length*.5)],sorted[Math.floor(sorted.length*.95)]]
  })
  assert.equal(await p.evaluate(()=>document.scrollingElement.scrollTop),0)
  await p.click('#skip')
  await p.waitForSelector('body[data-scene=won]')
  console.log('✓ Real-time mouse snooze in '+elapsed.toFixed(2)+' s · '+rate[0]+' frames, '+rate[1].toFixed(1)+' ms median, '+rate[2].toFixed(1)+' ms P95')
  assert.deepEqual(errs,[])
}finally{await shell.close();host.server?.close()}
