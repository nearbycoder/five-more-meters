// Cold, unmuted playback in the actual site, using Chromium's network
// emulator. The browser clock and media pipeline run in real time.
import assert from 'node:assert/strict'
import {browser} from '../tools/browser.mjs'
import {serve} from '../tools/serve.mjs'

const host=process.env.TEST_URL||await serve()
const base=host.url||host
const chromium=await browser()
const bytesPerSecond=512*1024
const videoURL=new URL('media/trailer-720.mp4',base).href
const masterURL=new URL('media/trailer.mp4',base).href

async function coldPlayer(){
  const p=await chromium.newPage({
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2
  })
  const dev=await p.context().newCDPSession(p)
  await dev.send('Network.enable')
  await dev.send('Network.setCacheDisabled',{cacheDisabled:true})
  await dev.send('Network.emulateNetworkConditions',{
    offline:false,latency:90,downloadThroughput:bytesPerSecond,uploadThroughput:bytesPerSecond
  })
  const ranges=[],errors=[]
  const transfer={first:0,last:0}
  p.on('request',r=>{
    if(r.url()===masterURL)errors.push('1080p fetched on mobile')
    if(r.url()===videoURL&&!transfer.first)transfer.first=performance.now()
  })
  p.on('requestfinished',r=>{if(r.url()===videoURL)transfer.last=performance.now()})
  p.on('response',r=>{
    if(r.url()===videoURL)ranges.push([r.status(),r.headers()['content-range']])
    if(r.status()>=400)errors.push([r.url(),r.status()])
  })
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base,{waitUntil:'domcontentloaded',timeout:60000})
  await p.waitForSelector('.rule',{state:'attached'})
  assert.deepEqual(ranges,[],'Opening the page should not download the film')
  await p.evaluate(()=>{
    const v=document.querySelector('#film')
    const track=v.querySelector('track').track
    const stats=window.stats={cues:[],interruptions:[],samples:[0,0],duplicates:0,
      started:0,gesture:0,ended:0,muted:false,maxGap:0}
    const ctx=new AudioContext()
    const source=ctx.createMediaElementSource(v)
    source.connect(ctx.destination)
    const split=ctx.createChannelSplitter(2)
    source.connect(split)
    const meters=stats.samples.map((_,i)=>{
      const meter=ctx.createAnalyser()
      split.connect(meter,i)
      return meter
    })
    const pcm=new Float32Array(2048)
    let last=0
    function frame(){
      if(last)stats.maxGap=Math.max(stats.maxGap,performance.now()-last)
      last=performance.now()
      if(!v.ended)v.requestVideoFrameCallback(frame)
    }
    window.addEventListener('click',()=>{
      stats.gesture=performance.now()
      ctx.resume()
    },{capture:true,once:true})
    track.addEventListener('cuechange',()=>{
      for(const cue of track.activeCues||[])stats.cues.push(cue.startTime)
      if([...v.textTracks].filter(t=>t.mode==='showing'&&t.activeCues?.length).length>1)stats.duplicates++
    })
    for(const type of ['waiting','stalled','error']){
      v.addEventListener(type,()=>{
        if(stats.started&&!v.ended)stats.interruptions.push([type,v.currentTime])
      })
    }
    v.addEventListener('playing',()=>{
      stats.started=performance.now()
      v.requestVideoFrameCallback(frame)
      const timer=setInterval(()=>{
        if(v.muted||!v.volume||ctx.state!=='running')stats.muted=true
        for(const [i,meter] of meters.entries()){
          meter.getFloatTimeDomainData(pcm)
          if(pcm.some(x=>Math.abs(x)>.0001))stats.samples[i]++
        }
      },100)
      v.addEventListener('ended',()=>{
        clearInterval(timer)
        stats.ended=performance.now()
        const q=v.getVideoPlaybackQuality()
        stats.frames=q.totalVideoFrames
        stats.dropped=q.droppedVideoFrames
      },{once:true})
    },{once:true})
  })
  await p.tap('.hero-links [data-film]')
  await p.waitForFunction(()=>window.stats.started>0)
  assert.equal(await p.locator('#film').evaluate(v=>v.currentSrc),videoURL)
  return {p,ranges,errors,transfer}
}
async function watch(){
  const {p,ranges,errors,transfer}=await coldPlayer()
  await p.waitForFunction(()=>window.stats.ended>0,null,{timeout:75000})
  const r=await p.evaluate(()=>window.stats)
  const startup=Math.round(r.started-r.gesture)
  const elapsed=(r.ended-r.started)/1000
  console.log('512 KiB/s, 90 ms, '+startup+' ms startup, '+elapsed.toFixed(2)+' s of playback',r)
  assert.deepEqual(errors,[])
  assert.deepEqual(r.interruptions,[])
  assert(ranges.length>0&&ranges[0][0]===206)
  const bytes=Number(ranges[0][1].split('/')[1])
  const seconds=(transfer.last-transfer.first)/1000
  assert(seconds>=.95*bytes/bytesPerSecond,'The emulator should limit the actual MP4 transfer')
  console.log('✓ Cold download of '+bytes+' bytes in '+seconds.toFixed(2)+' s')
  assert.equal(r.cues.length,19)
  assert.equal(new Set(r.cues).size,19)
  assert.equal(r.duplicates,0)
  assert(!r.muted&&r.samples.every(n=>n>420),'Both stereo channels should contain audio')
  assert(r.frames>=1439&&r.dropped<30&&r.maxGap<500)
  assert(Math.abs(elapsed-48)<.65)
  await p.close()
  console.log('✓ Uninterrupted mobile playback with unmuted stereo and a single set of captions')
}
async function seek(){
  const {p,ranges,errors}=await coldPlayer()
  const v=p.locator('#film')
  for(const [at,cue] of [[42,'Music swells'],[32.7,'mug rings'],[1,'son moves out']]){
    await v.evaluate((film,n)=>film.currentTime=n,at)
    await p.waitForFunction(([n,text])=>{
      const film=document.querySelector('#film')
      return !film.seeking&&!film.paused&&film.currentTime>n+.08&&
        film.querySelector('track').track.activeCues?.[0]?.text.includes(text)
    },[at,cue],{timeout:14000})
  }
  await p.tap('#cinema [data-close]')
  assert(await v.evaluate(film=>film.paused))
  assert(ranges.some(([status,range])=>status===206&&/^bytes [1-9]/.test(range)))
  assert.deepEqual(errors,[])
  console.log('✓ Forward and backward seeks with captions on a second cold connection',ranges)
  await p.close()
}
try{
  await watch()
  await seek()
}finally{
  await chromium.close()
  host.server?.close()
}
