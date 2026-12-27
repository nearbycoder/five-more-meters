// Cut the actual game's output on a 30 fps timeline. No state injections,
// prerecorded sprites, substitute renderer or editor-only gameplay objects.
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {browser} from './browser.mjs'
import {serve} from './serve.mjs'
import {player} from './footage.mjs'
import {fileURLToPath,pathToFileURL} from 'node:url'

export const fps=30,width=1920,height=1080
// [in frame, run, first and last ticks, optional editorial crop at each end].
// Shots without a crop are full screenshots with the real HUD.
export const film=[
  [0,'wake',1720,2128,[1.73,.709,.555],[1.93,.71,.552]],
  [102,'book',0,220,[1.54,.34,.505],[1.27,.408,.501]],
  [180,'thread',255,495],
  [270,'thread',1757,1875],
  [360,'win',0,261,[1.24,.41,.52],[1.19,.485,.50]],
  [426,'fold',249,553],
  [521,'rescue',473,755,[1.21,.552,.49],[1.25,.55,.48]],
  [590,'win',850,1200],
  [684,'drawer',2075,2476],
  [776,'miss',1400,1864,[1.18,.55,.50],[1.14,.54,.54]],
  [868,'miss',1864,2023],
  [935,'miss',2023,2264],
  [991,'miss',2264,2489,[1.19,.56,.487],[1.35,.63,.482]],
  [1052,'win',982,1304,[1.23,.534,.48],[1.24,.52,.51]],
  [1107,'win',1304,1600],
  [1160,'thread',1853,2054,[1.2,.55,.50],[1.35,.517,.54]],
  [1230,'title',0,0],
  [1440,'cut',0,0]
]
const join=(a,b,t)=>a+(b-a)*t
function frameAt(frame) {
  let k=0
  while(frame>=film[k+1][0])k++
  const [first,id,from,to,at,end]=film[k],T=(frame-first)/(film[k+1][0]-first)
  const frac=T*T*(3-2*T)
  return {id,tick:Math.round(join(from,to,T)),camera:at?.map((x,i)=>join(x,end[i],frac)),first,frame}
}
async function prepare(p){
  await p.evaluate(async()=>{
    const image=async name=>{
      const im=new Image()
      im.src='../art/'+name+'.webp'
      await im.decode()
      return im
    }
    const [bed,logo]=await Promise.all([image('cover'),image('lettering'),document.fonts.load('780 52px Fraunces'),document.fonts.load('670 32px Sans')])
    const room=document.getElementById('room')
    const out=document.createElement('canvas')
    const w=out.width=1920,h=out.height=1080
    const c=out.getContext('2d',{alpha:false})
    c.imageSmoothingQuality='high'
    const sat=t=>Math.max(0,Math.min(1,t))
    const ease=t=>sat(t)*sat(t)*(3-2*sat(t))
    window.readCamera=(take)=>{
      c.save()
      const time=(take.frame-take.first)/30
      if(take.id==='title'){
        // Original poster composition with independently typeset elements.
        c.drawImage(bed,0,0,bed.width,1,0,0,w,121)
        c.drawImage(bed,0,120,w,960)
        const shade=c.createLinearGradient(0,0,0,h)
        shade.addColorStop(0,'#081323a8');shade.addColorStop(.3,'#08132300')
        shade.addColorStop(.72,'#0d101900');shade.addColorStop(1,'#090d21e0')
        c.fillStyle=shade;c.fillRect(0,0,w,h)
        const x=442,y=332
        c.save()
        c.translate(x,y-105*(1-ease(time/.33)))
        c.rotate(-.079+.1*(1-ease(time/.42)))
        c.shadowColor='#140b17cb';c.shadowOffsetY=14;c.shadowBlur=22
        c.globalAlpha=ease(time/.23)
        c.drawImage(logo,-369,-147.6,738,295.2)
        c.restore()
        c.shadowColor='#160d1a';c.shadowBlur=6;c.shadowOffsetY=4
        c.font='780 52px Fraunces, serif';c.textAlign='center'
        c.fillStyle='#fff2cd'
        c.globalAlpha=ease((time-.55)/.4)
        c.fillText('Play free in your browser',960,943)
        c.font='670 34px Sans, sans-serif';c.fillStyle='#ffcf70'
        c.fillText('nearbycoder.github.io/five-more-meters',960,999)
        c.fillStyle='#090e18';c.shadowBlur=0;c.shadowOffsetY=0
        c.globalAlpha=ease((time-6.47)/.5)
        c.fillRect(0,0,w,h)
      }else{
        const [z,x,y]=take.camera
        c.drawImage(room,room.width*(x-.5/z),room.height*(y-.5/z),room.width/z,room.height/z,0,0,w,h)
        if(take.frame<10){
          c.globalAlpha=1-ease(time/.32)
          c.fillStyle='#0b1221';c.fillRect(0,0,w,h)
        }
      }
      c.restore()
      return out.toDataURL('image/jpeg',.955).split(',')[1]
    }
  })
}
async function render(){
  await mkdir('.work/movie',{recursive:true})
  await mkdir('docs/media',{recursive:true})
  const {url,server}=await serve()
  const chrome=await browser()
  let enc
  try {
    const {p,cue,status}=await player(chrome,url,{width,height,hints:false})
    await prepare(p)
    const snapshots=process.argv.includes('--sample')
    if(!snapshots){
      enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
        '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-vcodec','libx264','-threads','4','-crf','21.5','-preset','slow','-g','60','-maxrate','4900k','-bufsize','7200k',
        '-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-an','.work/movie/picture.mp4'],
        {stdio:['pipe','ignore','inherit']})
    }
    let current=-1
    const picks=[42,133,244,346,413,485,562,628,720,764,808,923,964,979,1023,1081,1137,1209,1350]
    for(let n=0;n<film.at(-1)[0];n++){
      if(snapshots&&!picks.includes(n))continue
      const take=frameAt(n)
      if(take.id!=='title')await cue(take.id,take.tick)
      if(current!==take.first){
        current=take.first
        const state=await status()
        console.log((n/fps).toFixed(2)+' s',take.id,state.slice(0,5).join(' '))
        if(state[0]!=='play')throw Error('Unexpected player scene')
      }
      const frame=take.camera||take.id==='title'?
        Buffer.from(await p.evaluate(t=>readCamera(t),take),'base64'):
        await p.screenshot({type:'jpeg',quality:95})
      if(snapshots||picks.includes(n))await writeFile('.work/movie/'+n+'.jpg',frame)
      if(enc&&!enc.stdin.write(frame))await once(enc.stdin,'drain')
    }
    if(enc){
      enc.stdin.end()
      const [code]=await once(enc,'exit')
      if(code!==0)throw Error('Encoder exited '+code)
      console.log('1080p picture cut complete')
    }
  }finally{
    if(enc?.exitCode===null)enc.kill()
    await chrome.close();server.close()
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  process.chdir(fileURLToPath(new URL('..',import.meta.url)))
  if(!process.argv.includes('--remix'))await render()
  if(!process.argv.includes('--sample')&&!process.argv.includes('--picture-only')){
    const {mix}=await import('./soundtrack.mjs')
    await mix()
  }
}
