// Independent consumer of the public release. Nothing from the player is
// imported here. All requests cross the origin boundary, as in an arcade.
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readdir,readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {browser} from '../tools/browser.mjs'
import {serve} from '../tools/serve.mjs'

const host=process.env.TEST_URL||await serve()
const base=new URL(host.url||host)
const client=createServer((req,res)=>{
  res.setHeader('Content-Type','text/html')
  res.end('<!doctype html><title>Independent player</title><button>Play</button><video controls crossorigin="anonymous"></video><audio crossorigin="anonymous"></audio>')
})
client.listen(0,'127.0.0.1')
await once(client,'listening')
const origin='http://127.0.0.1:'+client.address().port

async function verifyRelease(){
  const tree=await readdir('docs',{recursive:true,withFileTypes:true})
  const paths=tree.filter(item=>item.isFile()&&!item.name.startsWith('.')).map(item=>
    [item.parentPath,item.name].join('/').replace(/^docs\//,''))
  let total=0
  const mime={'.wasm':'application/wasm','.mp4':'video/mp4','.vtt':'text/vtt','.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg'}
  async function verify(path){
    const url=new URL(path,base)
    const r=await fetch(url,{headers:{Origin:origin}})
    assert.equal(r.status,200,url.href)
    assert.equal(r.headers.get('access-control-allow-origin'),'*',path)
    const type=mime[extname(path)]
    // Pages sends audio/mp3. Verify both that and our local audio/mpeg
    // against the actual decoded voice signal in playMedia below.
    const servedType=r.headers.get('content-type')?.split(';')[0]
    if(type==='audio/mpeg')assert(['audio/mpeg','audio/mp3'].includes(servedType),path)
    else if(type)assert.equal(servedType,type,path)
    const build=await readFile('docs/'+path)
    const deployed=Buffer.from(await r.arrayBuffer())
    assert(build.equals(deployed),'Build mismatch at '+url.href)
    total+=build.length
  }
  const queue=paths.slice()
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length)await verify(queue.shift())
  }))
  console.log('✓ All '+paths.length+' deployed assets match byte for byte ('+total+' bytes)')
}
async function playMedia(file,width,height){
  const b=await browser(process.env.ENGINE)
  try{
    const p=await b.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(origin)
    await p.evaluate(([url,file])=>{
      const video=document.querySelector('video')
      const line=document.querySelector('audio')
      const track=document.createElement('track')
      track.default=true
      track.kind='captions'
      track.label='English'
      track.srclang='en'
      track.src=new URL('media/trailer.en.vtt',url)
      video.append(track)
      video.addEventListener('playing',()=>{
        for(const other of video.textTracks)if(other!==track.track)other.mode='disabled'
        track.track.mode='showing'
      },{once:true})
      video.src=new URL('media/'+file,url)
      line.src=new URL('voice/stop-time.mp3',url)
      const context=new AudioContext()
      window.audioStatus=()=>[context.state,context.currentTime,window.peak(),video.currentTime,line.currentTime,
        video.error?.message,line.error?.message,Array.from(video.textTracks,t=>[t.label,t.mode,t.cues?.length])]
      const sources=[video,line].map(media=>{
        const analyser=context.createAnalyser()
        context.createMediaElementSource(media).connect(analyser)
        const mute=context.createGain()
        mute.gain.value=0
        analyser.connect(mute).connect(context.destination)
        return analyser
      })
      let index=0
      document.querySelector('button').onclick=()=>{
        context.resume()
        if(index)video.pause()
        const media=[video,line][index++]
        media.play().catch(err=>{window.decodeError=err.message})
      }
      window.peak=()=>{
        const frequencies=new Uint8Array(1024)
        sources[index-1].getByteFrequencyData(frequencies)
        return Math.max(...frequencies)
      }
    },[base.href,file])
    await p.click('button')
    if(process.env.DEBUG){
      await p.waitForTimeout(1300)
      console.log('Audio and captions',await p.evaluate(()=>audioStatus()))
    }
    await p.waitForFunction(()=>window.decodeError||(
      document.querySelector('video').currentTime>.72&&window.peak()>16&&
      document.querySelector('video').textTracks[0].cues?.length===19))
    assert.equal(await p.evaluate(()=>window.decodeError),undefined)
    const info=await p.evaluate(()=>{
      const v=document.querySelector('video')
      const info=[v.videoWidth,v.videoHeight,v.duration]
      v.currentTime=32.7
      return info
    })
    assert.deepEqual(info.slice(0,2),[width,height])
    assert(Math.abs(info[2]-48)<.1)
    await p.waitForFunction(()=>{
      const v=document.querySelector('video')
      return !v.seeking&&v.textTracks[0].activeCues?.[0]?.text.includes('mug rings')
    })
    assert.equal(await p.evaluate(()=>[...document.querySelector('video').textTracks]
      .filter(t=>t.mode==='showing'&&t.activeCues?.length).length),1)
    await p.click('button')
    if(process.env.DEBUG){
      await p.waitForTimeout(750)
      console.log('Voice',await p.evaluate(()=>audioStatus()))
    }
    await p.waitForFunction(()=>window.decodeError||(
      document.querySelector('audio').currentTime>.18&&window.peak()>16))
    assert.equal(await p.evaluate(()=>window.decodeError),undefined)
    assert(Math.abs(await p.evaluate(()=>document.querySelector('audio').duration)-5.13)<.16)
    assert.deepEqual(errors,[])
    console.log('✓ Cross-origin '+file+', decoded audio, seek, single English caption and standalone voice')
  } finally {await b.close()}
}
try{
  await verifyRelease()
  await playMedia('trailer-720.mp4',1280,720)
  await playMedia('trailer.mp4',1920,1080)
}finally{
  client.close()
  host.server?.close()
}
