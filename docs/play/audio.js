import {FX} from './engine.js'
import {LINES} from './lines.js'

const fxNames = ['ring','clink','feed','reel','brake','tick','kink','tap','thud','cloth','click','beep','dawn']
const songs = ['measure','house']
const path = id => new URL((id in LINES?'../voice/':'../sounds/')+id+'.mp3',import.meta.url)
function glide(param,value,time,tau=.035) {
  param.setTargetAtTime(value,time,tau)
}

// One context, one limiter, independent buses. All sources originate in
// Sound recordings. No oscillators, external streams or user permissions.
export class Mix {
  constructor(settings) {
    this.settings=settings
    this.buffers={}
    this.loading=new Map()
    this.active={}
    this.talking=false
    this.ready=false
    this.game=false
    this.serial=0
    this.lastBeep=-999
    this.lastReel=-999
    this.lastTick=-999
    this.inCoda=false
    this.session=0
    this.resting=true
  }
  prepare(){
    if(this.ctx||!(window.AudioContext||window.webkitAudioContext))return
    try {
      const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
      const master=this.master=ctx.createGain()
      const comp=ctx.createDynamicsCompressor()
      comp.threshold.value=-12; comp.knee.value=9; comp.ratio.value=6
      comp.attack.value=.002; comp.release.value=.18
      master.connect(comp);comp.connect(ctx.destination)
      this.buses={}
      for(const name of ['music','effects','voice']) {
        const bus=this.buses[name]=ctx.createGain()
        bus.connect(master)
      }
      this.update()
      const first=[...fxNames,'stop-time','swallow','measure']
      this.ready=Promise.all(first.map(n=>this.fetch(n)))
    } catch {this.ctx=null}
  }
  async fetch(id){
    if(!this.ctx)return null
    if(this.buffers[id]) return this.buffers[id]
    if(!this.loading.has(id)){
      this.loading.set(id,fetch(path(id)).then(r=>r.arrayBuffer()).then(data=>this.ctx.decodeAudioData(data))
        .then(clip=>this.buffers[id]=clip).catch(()=>null).finally(()=>this.loading.delete(id)))
    }
    return this.loading.get(id)
  }
  unlock(){
    this.resting=false
    this.prepare()
    if(this.ctx && (this.ctx.state!=='running'||this.suspending) && !this.resuming){
      this.resuming=true
      this.ctx.resume().catch(()=>{}).finally(()=>{
        this.resuming=false
        if(this.resting&&this.ctx.state==='running')this.pause()
      })
    }
  }
  update(){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    const cfg=this.settings
    glide(this.master.gain,cfg.mute?0:cfg.master*.85,t,.013)
    glide(this.buses.music.gain,cfg.music*(this.talking?.29:.74),t,.12)
    glide(this.buses.effects.gain,cfg.effects*(this.talking?.78:.93),t)
    glide(this.buses.voice.gain,cfg.voice*1.22,t)
  }
  sound(id,gain=1,rate=1,bus='effects',loop=false,key='',offset=0) {
    if(!this.ctx || !this.buffers[id])return
    const ctx=this.ctx
    const source=ctx.createBufferSource(), stage=ctx.createGain()
    source.buffer=this.buffers[id]
    source.loop=loop;source.playbackRate.value=rate
    stage.gain.value=gain;source.connect(stage);stage.connect(this.buses[bus])
    if(key) {
      this.stop(key)
      this.active[key]={source,stage}
      source.onended=()=>{if(this.active[key]?.source===source)delete this.active[key]}
    }
    source.start(0,Math.min(offset,source.buffer.duration-.01))
    return source
  }
  stop(key,fade=.04){
    if(!this.active[key])return
    const {source,stage}=this.active[key],t=this.ctx.currentTime
    delete this.active[key]
    glide(stage.gain,0,t,fade/4)
    try{source.stop(t+fade)}catch{}
  }
  async begin(){
    if(this.inCoda)this.stop('score',.25)
    this.session++
    this.inCoda=false;this.unlock();this.game=true
    this.lastBeep=-999;this.lastReel=-999;this.lastTick=-999
    await this.ready
    if(!this.game||this.inCoda)return
    if(!this.active.dawn)this.sound('dawn',.54,1,'effects',true,'dawn')
    if(!this.active.score)this.sound('measure',.77,1,'music',true,'score')
    if(!this.active.motor)this.sound('feed',0,1,'effects',true,'motor')
    if(!this.prefetched){
      this.prefetched=true
      const queue=[...Object.keys(LINES),'house']
      for(let i=0;i<queue.length;i+=3)await Promise.all(queue.slice(i,i+3).map(n=>this.fetch(n)))
    }
  }
  pause(){
    this.resting=true
    if(this.ctx&&this.ctx.state==='running'&&!this.suspending){
      this.suspending=true
      // A fast resume can arrive before WebKit has completed suspend().
      // Reconcile the context with the last action, in either order.
      this.ctx.suspend().catch(()=>{}).finally(()=>{
        this.suspending=false
        if(!this.resting&&this.ctx.state==='suspended')this.unlock()
      })
    }
  }
  quiet(){
    this.serial++;this.talking=false;this.game=false;this.update()
    for(const id of Object.keys(this.active))this.stop(id)
  }
  async speak(id){
    const token=++this.serial
    this.stop('speech',.1)
    this.talking=true;this.update()
    const start=performance.now()
    await this.fetch(id)
    if(token!==this.serial || !this.game)return
    const source=this.sound(id,1,1,'voice',false,'speech',Math.min(.12,(performance.now()-start)/1000))
    if(source){
      source.onended=()=>{
        if(token!==this.serial)return
        this.talking=false;delete this.active.speech;this.update()
      }
    }else {this.talking=false;this.update()}
  }
  finale(){
    this.inCoda=true
    const end=this.session
    this.stop('motor');this.stop('beep');this.stop('score',.6);this.stop('reel')
    this.fetch('house').then(()=>{
      if(this.game&&this.session===end)this.sound('house',.7,1,'music',false,'score')
    })
  }
  event(s,bits){
    if(bits&FX.MUG)this.sound(s.speed<-70?'clink':'ring',.85,s.speed<-70?.96:1)
    if(bits&FX.TAP)this.sound('tap',.44,1.04)
    if(bits&FX.BRAKE)this.sound('brake',.46)
    if(bits&FX.WARN)this.sound('tick',.69,.91)
    if(bits&FX.BUCKLE)this.sound('kink',.69,.95)
    if(bits&FX.CUFF)this.sound('cloth',.39)
    if(bits&(FX.DRAWER|FX.STOP))this.sound('thud',.63)
    if(bits&FX.LOST)this.sound('thud',.65,1.19)
    if(bits&FX.SAVED)this.sound('click',.53,1.35)
    if(bits&(FX.UNLOOP|FX.VAULT))this.sound('kink',.32,1.43)
    if(bits&FX.MUTED)this.stop('beep')
    if(bits&FX.MISSED)this.lastBeep=-999
    if(bits&FX.CLICK)this.sound('click',1,.76)
  }
  track(s) {
    if(!this.game)return 0
    if(this.active.motor) {
      const {source,stage}=this.active.motor
      const g=Math.min(1,Math.abs(s.speed)/31)
      const t=this.ctx.currentTime
      stage.gain.setTargetAtTime(g*(s.speed<0?.31:.42),t,.025)
      source.playbackRate.setTargetAtTime(.69+Math.min(1.6,Math.abs(s.speed)/77),t,.045)
    }
    if(s.speed<-88&&s.time-this.lastReel>146){
      this.lastReel=s.time
      this.sound('reel',.72,s.whip?1.46:1.04,'effects',false,'reel',.32)
    }
    if(s.brake)this.stop('reel',.06)
    if(s.crease>.5&&!s.whip&&s.time-this.lastTick>54){
      this.lastTick=s.time;this.sound('tick',.41,1.18)
    }
    return this.alarm(s)
  }
  alarm(s){
    if(s.quiet)return 0
    if(s.time-this.lastBeep>218){
      this.lastBeep=s.time
      const reach=s.reach/480
      this.sound('beep',(.084+.125*reach*reach)*(this.talking?.62:1),.92,'effects',false,'beep')
    }
    const phase=s.time-this.lastBeep
    return phase<24?1-phase/24:phase>30&&phase<56?1-(phase-30)/26:0
  }
}
