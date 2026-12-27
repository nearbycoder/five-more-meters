import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {browser} from '../tools/browser.mjs'
import {serve} from '../tools/serve.mjs'
const host=process.env.TEST_URL||await serve()
const base=host.url||host
const chrome=await browser(process.env.ENGINE)
const errors=[]
const capture=process.env.SHOTS
const sizes=[[320,568],[390,844],[568,320],[667,375],[700,950],[701,480],[780,1024],[980,650],[1024,768],[1270,800],[1440,900],[1920,1080]]
async function open(width,height,touch=false){
  const p=await chrome.newPage({viewport:{width,height},hasTouch:touch,
    isMobile:touch&&process.env.ENGINE!=='firefox',deviceScaleFactor:1,reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e))
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await p.goto(base)
  await p.waitForSelector('.rule',{state:'attached'})
  await p.evaluate(()=>document.fonts.ready)
  return p
}
async function shot(p,name){
  if(!capture)return
  await mkdir(capture,{recursive:true})
  await p.screenshot({path:capture+'/site-'+name+'.jpg',type:'jpeg',quality:91})
}
async function viewports(){
  const p=await open(1440,900)
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const src=width>700||(width>500&&height<=500&&width>height)?'cover.webp':'portrait.webp'
    await p.waitForFunction(name=>document.querySelector('picture img').currentSrc.endsWith(name),src)
    await p.evaluate(()=>Promise.all([...document.querySelectorAll('.hero img')].map(im=>im.decode())))
    const verify=await p.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const getPoint=(el)=>{
        const r=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }
      return {
        fullwidth:document.documentElement.scrollWidth,
        clipped:[...document.querySelectorAll('header a,.hero button,.hero-links a,#schemes button')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&& (r.x<0||r.right>innerWidth+1)
        }).map(el=>el.id||el.textContent),
        hidden:[...document.querySelectorAll('header a,.hero-links a')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&&r.bottom<innerHeight&&!getPoint(el)
        }).map(el=>el.id||el.textContent),
        intro:rect('#name').top-rect('#top').bottom,
        buttons:rect('.hero-links').bottom,
        hero:rect('.hero').bottom-rect('.hero-links').bottom,
        picture:document.querySelector('picture img').currentSrc
      }
    })
    assert.equal(verify.fullwidth,width,'Unintended overflow '+width)
    assert.deepEqual(verify.clipped,[])
    assert.deepEqual(verify.hidden,[])
    assert(verify.intro>0&&verify.hero>0,'Header at '+width+' '+JSON.stringify(verify))
    assert(verify.picture.endsWith(src))
    assert(verify.buttons<=height,'Hero buttons are below fold at '+width+'px')
    await shot(p,width)
  }
  console.log('✓ Twelve responsive layouts from 320 to 1920 px')
  await p.close()
}
async function essentials(touch){
  const p=await open(...(touch?[390,844]:[1280,800]),touch)
  const hit=selector=>touch?p.tap(selector):p.click(selector)
  for(const el of ['#mug','#snoozer']){
    await hit(el)
    assert(await p.locator('.whisper').isVisible())
  }
  if(touch)await hit('#bookmark')
  else {
    await p.focus('#bookmark')
    await p.keyboard.press('Enter')
  }
  assert(await p.locator('#dentist').isVisible())
  assert.equal(await p.textContent('#dentist-line'),'Sir Clove will see you now.')
  await hit('#wider')
  assert.match(await p.textContent('#dentist-line'),/shield/)
  await shot(p,touch?'knight-phone':'knight')
  await hit('#wider')
  assert.match(await p.textContent('#dentist-line'),/flossing/)
  await hit('#wider')
  assert.equal(await p.textContent('#dentist-line'),'Sir Clove will see you now.')
  assert.equal(await p.textContent('#wider'),'Open a little wider')
  if(touch)await hit('#dentist [data-close]')
  else await p.keyboard.press('Escape')
  // The first still loads on approach so it cannot starve a cold Play.
  await p.locator('#zoom').scrollIntoViewIfNeeded()
  await p.waitForFunction(()=>document.querySelector('#zoom img')?.naturalWidth===1600)
  assert.match(await p.locator('#zoom img').getAttribute('src'),/nightstand\.jpg$/)
  assert.equal(await p.locator('#film').evaluate(el=>el.poster),new URL('media/cover.jpg',base).href)
  await hit('.scene[data-scene=laundry]')
  await hit('#zoom')
  assert(await p.locator('#gallery').isVisible())
  assert.equal(await p.textContent('#still-name'),'The laundry gap')
  if(touch)await hit('#gallery [data-step="1"]')
  else await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('#still-name'),'The red button')
  await p.evaluate(()=>document.querySelector('#still').decode())
  await hit('#gallery [data-close]')
  for(const [key,word] of Object.entries({keys:'Shift',mouse:'Hold left',touch:'Slide',pad:'D-pad'})){
    await hit('[data-device='+key+']')
    assert((await p.textContent('#chart')).includes(word))
  }
  await p.locator('#toy').scrollIntoViewIfNeeded()
  await p.waitForFunction(()=>document.querySelector('#flex').width===1190)
  assert.equal(await p.getByRole('button',{name:'Try a flick',exact:true}).getAttribute('id'),'toy')
  await hit('#toy')
  assert.equal(await p.getByRole('button',{name:'Nice flick!',exact:true}).getAttribute('id'),'toy')
  await shot(p,touch?'manual-phone':'manual')
  await hit('.hero-links [data-film]')
  const video=p.locator('#film')
  if(process.env.DEBUG){
    await p.waitForTimeout(1300)
    console.log('Trailer',await video.evaluate(v=>[v.paused,v.currentTime,v.readyState,v.error?.message,v.duration,v.videoWidth,
      Array.from(v.textTracks,t=>[t.label,t.language,t.mode,t.cues?.length,t.activeCues?.[0]?.text])]))
  }
  await p.waitForFunction(()=>{
    const v=document.querySelector('#film')
    return v.currentTime>.11&&v.readyState>=2&&v.textTracks[0]?.cues?.length>14
  },null,{timeout:30000})
  const data=await video.evaluate(v=>({
    duration:v.duration,width:v.videoWidth,height:v.videoHeight,src:v.currentSrc,
    cues:v.querySelector('track').track.cues.length,
    native:v.controls&&v.hasAttribute('playsinline')&&!document.fullscreenElement,
    shown:[...v.textTracks].filter(t=>t.mode==='showing').map(t=>t.label),
    playing:!v.paused,error:v.error?.message||null
  }))
  assert(!data.error&&data.playing&&data.native&&Math.abs(data.duration-48)<.1,JSON.stringify(data))
  assert.deepEqual([data.width,data.height],[1280,720])
  assert.equal(data.src,new URL('media/trailer-720.mp4',base).href)
  assert.deepEqual(data.shown,['English'])
  const master=p.getByRole('link',{name:'Download original (1080p)'})
  assert.equal(await master.evaluate(el=>el.href),new URL('media/trailer.mp4',base).href)
  assert(await master.evaluate(el=>el.hasAttribute('download')))
  assert.equal(await p.locator('.hero-links [data-film]').getAttribute('href'),'./media/trailer.mp4')
  assert.equal(await p.locator('#cinema .media-links a[download]').last().getAttribute('href'),'./media/trailer.en.vtt')
  assert(await p.locator('#cinema').evaluate(el=>el.scrollWidth<=el.clientWidth))
  const speeds=await video.evaluate(v=>Array.from(v.textTracks[0].cues,cue=>
    cue.text.length/(cue.endTime-cue.startTime)))
  assert.equal(speeds.length,19)
  assert(Math.max(...speeds)<=20,'Every caption should stay within 20 characters per second')
  await video.evaluate(v=>v.currentTime=32.63)
  await p.waitForFunction(()=>document.querySelector('#film').textTracks[0].activeCues?.[0]?.text.includes('mug rings'))
  await shot(p,touch?'film-phone':'film')
  // A user's CC choice must survive subsequent playing events after a seek.
  await video.evaluate(v=>{v.pause();v.querySelector('track').track.mode='disabled';v.currentTime=13;return v.play()})
  await p.waitForFunction(()=>document.querySelector('#film').currentTime>13.05)
  assert.equal(await video.evaluate(v=>[...v.textTracks].filter(t=>t.mode==='showing').length),0)
  await hit('#cinema [data-close]')
  assert(await video.evaluate(v=>v.paused))
  const source=await p.locator('#top .source').getAttribute('href')
  assert.equal(source,'https://github.com/nearbycoder/five-more-meters')
  await hit('.hero-links a[href="./play/"]')
  await p.waitForSelector('body[data-scene=title]')
  await hit('#go')
  assert.equal(await p.getAttribute('body','data-scene'),'play')
  await p.close()
  console.log('✓',touch?'Tap':'Desktop','eggs, guide, gallery, playback, seeking, '+data.cues+' caption cues, direct Play')
}
async function media(){
  const paths=['play/blade.wasm','art/knight.svg','media/cover.jpg','media/social.jpg','media/nightstand.jpg','media/laundry.jpg','media/clock.jpg','media/crease.jpg','media/trailer.en.vtt','media/trailer.mp4','media/trailer-720.mp4','voice/stop-time.mp3']
  for(const path of paths){
    const r=await fetch(new URL(path,base),{headers:{Origin:'https://games.nearbycoder.com'}})
    assert.equal(r.status,200,path)
    assert.equal(r.headers.get('access-control-allow-origin'),'*',path)
    const local=await readFile('docs/'+path)
    const served=Buffer.from(await r.arrayBuffer())
    assert(served.equals(local),'Mismatched release file '+path)
    if(path==='art/knight.svg')assert.match(served.toString(),/<title>[^<]*Sir Clove/)
    if(path.endsWith('.mp4')){
      assert.match(r.headers.get('content-type'),/^video\/mp4/)
      assert(served.indexOf('moov')>=0&&served.indexOf('moov')<served.indexOf('mdat'),'Fast start MP4')
      const part=await fetch(new URL(path,base),{headers:{Origin:'https://games.nearbycoder.com',Range:'bytes=250-284'}})
      assert.equal(part.status,206)
      assert.equal(part.headers.get('access-control-allow-origin'),'*')
      assert.equal(part.headers.get('content-range'),'bytes 250-284/'+local.length)
      assert(Buffer.from(await part.arrayBuffer()).equals(local.subarray(250,285)))
    }
    if(path.endsWith('.vtt'))assert.match(r.headers.get('content-type'),/^text\/vtt/)
  }
  console.log('✓ Public-facing game, stills, voice, trailer and WebVTT match the build, CORS and MP4 byte ranges work')
}
const tasks={viewports,desktop:()=>essentials(false),phone:()=>essentials(true),media}
try {
  for(const name of (process.argv.length>2?process.argv.slice(2):Object.keys(tasks)))await tasks[name]()
  assert.deepEqual(errors,[])
}finally{
  await chrome.close()
  host.server?.close()
}
