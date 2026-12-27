// Replayable camera takes. The only inputs sent to the retail player are
// pointer coordinates and button presses. All numbers below are 120 Hz ticks.
import {installClock} from './clock.mjs'

export const route=[
  [0,.8,'feed'],[560,.79],[585,.74],[610,.69],[635,.64],[660,.59],[685,.54],
  [830,1],[1256,.95],[1272,.85],[1287,.75],[1302,.65],[1317,.54],[1374,1],
]
const thread=[
  [0,0,'feed'],[320,-.35],[395,.4],[998,1],[1355,.47],[1468,1],
  [1850,1,'brake'],[1960,-.43]
]
export const takes={
  wake:[[0,.86,'feed'],[620,.49],[822,1],[1258,.49],[1405,1],[1620,.96,'brake']],
  win:[...route,[1820,-.5,'brake']],
  book:[[0,0,'feed'],[137,0,'brake'],[156,.81],[203,.81,'feed']],
  fold:[[0,0,'feed'],[503,0,'free']],
  rescue:[[0,0,'feed'],[504,1,'brake'],[634,1,'feed']],
  miss:[...route,[1820,.52,'brake'],[2020,.52,'free']],
  drawer:[...route,[1820,.52,'brake'],[2020,0,'free'],[2178,-.5,'brake'],[2318,.4,'feed'],[2443,1]],
  thread,
}

export async function player(browser,url,{width=1600,height=900,hints=true,captions=false}={}){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  p.on('pageerror',e=>{throw e})
  await p.addInitScript(installClock)
  await p.goto(new URL('play/',url).href)
  await p.waitForFunction(()=>document.body.dataset.scene==='title',null,{polling:50})
  await p.evaluate(()=>document.fonts.ready)
  async function press(id){
    const r=await p.locator('#'+id).boundingBox()
    await p.mouse.click(r.x+r.width/2,r.y+r.height/2)
  }
  await press('settings')
  if(!hints)await press('set-hints')
  if(!captions)await press('set-captions')
  await press('set-mute')
  await press('save')
  let left=false,right=false,t=0,edits=[],name=''
  const buttons=async action=>{
    if(!action)return
    if(action==='brake'&&!right){await p.mouse.down({button:'right'});right=true}
    if(action==='feed'&&!left){await p.mouse.down();left=true}
    if(action!=='feed'&&left){await p.mouse.up();left=false}
    if(action!=='brake'&&right){await p.mouse.up({button:'right'});right=false}
  }
  const cue=async (id,n)=>{
    if(name!==id||t>n){
      if(!takes[id])throw Error('Unknown take '+id)
      await buttons('free')
      if(!name)await press('go')
      else {
        const mode=await p.evaluate(()=>document.body.dataset.scene)
        if(mode==='end')await press('skip')
        if(mode==='won'||mode==='end')await press('again')
        else await press('retry')
      }
      name=id;t=0;edits=takes[id].slice()
    }
    while(edits[0]?.[0]<=n) {
      const [tick,tilt,action]=edits.shift()
      if(tick>t)await advance(tick-t)
      t=tick
      await p.mouse.move(width*.54,height*(.52-tilt*.34))
      await buttons(action)
    }
    if(n>t)await advance(n-t)
    t=n
  }
  function advance(ticks){return p.evaluate(t=>window.advance(t),ticks)}
  const status=()=>p.evaluate(()=>{
    const s=id=>document.getElementById(id)
    return [document.body.dataset.scene,s('scene-name').textContent,s('paid').textContent,
      s('gap').textContent,s('callout').hidden?'':s('callout').textContent,s('snooze').hidden?'':s('pressure').value,
      s('sub').hidden?'':s('sub').textContent,s('hint').textContent]
  })
  return {p,cue,status}
}

export async function keyArt(p,width,height){
  // This same composition is used as the video end card, social cover and
  // preview image. Keep type and painting separate in the web player.
  return p.evaluate(async ([w,h])=>{
    const art=async name=>{
      const im=new Image()
      im.src='../art/'+name+'.webp'
      await im.decode()
      return im
    }
    const [cover,word]=await Promise.all([art('cover'),art('lettering')])
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')
    const a=w*cover.height/cover.width
    c.drawImage(cover,0,0,cover.width,1,0,0,w,h-a+1)
    c.drawImage(cover,0,h-a,w,a)
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#0509184d');g.addColorStop(.26,'#05091800');g.addColorStop(.82,'#04041100');g.addColorStop(1,'#070b223d')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    const lw=.392*w,lh=lw*word.height/word.width
    c.translate(.221*w,h-a*.718);c.rotate(-.068)
    c.shadowColor='#150b19ee';c.shadowBlur=.011*w;c.shadowOffsetY=.011*w
    c.drawImage(word,-lw*.5,-lh*.5,lw,lh)
    return canvas.toDataURL('image/jpeg',.955).split(',')[1]
  },[width,height]).then(jpg=>Buffer.from(jpg,'base64'))
}
