const clamp=x=>Math.max(-1,Math.min(1,x))
const up=['KeyW','ArrowUp'], down=['KeyS','ArrowDown']
const brake=['ShiftLeft','ShiftRight','KeyX'], feed=['Space','KeyZ']
const playKeys=new Set([...up,...down,...brake,...feed,'KeyF','KeyR','KeyP','KeyM','Escape','Enter','KeyB'])
const isUp=(pad,i)=>!!pad.buttons[i]?.pressed||pad.buttons[i]?.value>.45
export const DEVICES = {
  mouse:[['Lift / lower','Move up or down'],['Feed','Hold left button'],['Brake','Hold right button'],['Reel in','Let go of both'],['Flick','Sweep up quickly']],
  keys:[['Lift / lower','↑ / ↓ or W / S'],['Feed','Hold Space or Z'],['Brake','Hold Shift or X'],['Reel in','Release both'],['Flick','F'],['Retry / pause','R / Esc']],
  touch:[['Lift / lower','Slide the left dial'],['Feed','Hold FEED'],['Brake','Tap BRAKE to latch'],['Reel in','Unlock and release'],['Flick','Swipe up quickly']],
  pad:[['Lift / lower','Left stick or D-pad'],['Feed','Hold A or RT'],['Brake','Hold B or LT'],['Reel in','Release both'],['Flick','X'],['Retry / pause','Y / Start']]
}

export class Controls {
  constructor(canvas,actions) {
    this.canvas=canvas
    this.act=actions
    this.device=(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches)?'touch':'mouse'
    this.keys=new Set()
    this.pointers=new Map()
    this.padLast=[]
    this.padLocked=false
    this.clear()
    this.enable()
  }
  setDevice(name) {
    if(this.device===name)return
    this.device=name;this.act.device(name)
  }
  clear(aim=0,safety=false){
    this.keys.clear()
    this.pointers.clear()
    this.left=this.right=this.lock=this.touchFeed=false
    this.padFeed=this.padBrake=this.padUp=this.padDown=false
    this.padAxis=0;this.padMoved=false;this.padLocked=true
    this.aim=aim; this.flick=0;this.dir=0;this.held=0;this.hold=safety
    this.lastPointer=null
  }
  get isFeeding(){return this.left||this.touchFeed||this.padFeed||feed.some(k=>this.keys.has(k))}
  get isBraking(){return this.right||this.padBrake||this.lock||this.hold||brake.some(k=>this.keys.has(k))}
  get pitch(){return this.flick>0?1:this.aim}
  enable(){
    const active=()=>this.act.scene()==='play'
    const area=this.canvas
    const pad=document.getElementById('lever')
    const bind=(node,kind)=>{
      node.addEventListener('pointerdown',e=>{
        if(!active())return
        if(e.pointerType==='mouse'&&kind==='field')return
        e.preventDefault()
        this.act.gesture()
        this.setDevice('touch')
        node.setPointerCapture(e.pointerId)
        this.pointers.set(e.pointerId,{kind,y:e.clientY,p:this.aim})
        if(kind==='feed'){
          this.touchFeed=true;this.lock=false;this.hold=false
        }else if(kind==='brake'){
          this.lock=this.hold?false:!this.lock;this.hold=false
        }else if(kind==='dial'){
          this.drag(e)
        }
      })
      node.addEventListener('pointermove',e=>this.drag(e))
      node.addEventListener('lostpointercapture',e=>this.up(e))
    }
    bind(area,'field'); bind(pad,'dial')
    bind(document.getElementById('feed'),'feed')
    bind(document.getElementById('brake'),'brake')
    window.addEventListener('pointerup',e=>this.up(e),true)
    window.addEventListener('pointercancel',e=>{
      this.up(e)
      if(active()){this.hold=true}
    },true)
    area.addEventListener('contextmenu',e=>e.preventDefault())
    // A mouse may change buttons while still holding the first. Mouse
    // down/up and the complete buttons mask cover that multi-button case.
    area.addEventListener('mousedown',e=>{
      if(!active()||e.sourceCapabilities?.firesTouchEvents)return
      if(e.button!==0&&e.button!==2)return
      e.preventDefault()
      this.act.gesture();this.setDevice('mouse')
      this.hold=false;this.lock=false
      this.mouse(e)
    })
    window.addEventListener('mousemove',e=>{
      if(!active()||e.sourceCapabilities?.firesTouchEvents)return
      if(e.target!==area&&!this.left&&!this.right)return
      if(this.device==='touch'&&!e.buttons&&Math.abs(e.movementX)+Math.abs(e.movementY)<3)return
      if(!e.buttons&&Math.abs(e.movementY)<1&&this.device!=='mouse')return
      this.setDevice('mouse')
      this.mouse(e)
    })
    window.addEventListener('mouseup',e=>{
      if(!active()||this.device!=='mouse')return
      this.left=!!(e.buttons&1)
      this.right=!!(e.buttons&2)
    })
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const key=e.code
      if(!active()){
        if(e.target.matches('input[type=range]')&&(key==='ArrowLeft'||key==='ArrowRight'))return
        if(e.repeat&&['Space','Enter','Escape','KeyP'].includes(key)){e.preventDefault();return}
        if(key==='Tab'){this.setDevice('keys');return}
        if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Enter','Space','KeyP','KeyR','KeyM'].includes(key)){
          e.preventDefault();this.setDevice('keys')
          if(!e.repeat)this.act.menu(key)
        }
        return
      }
      if(key==='Tab'){
        e.preventDefault();this.act.pause();return
      }
      if(!playKeys.has(key))return
      e.preventDefault();this.setDevice('keys')
      if(e.repeat)return
      this.act.gesture()
      if(key==='KeyP'||key==='Escape'||key==='Enter')return this.act.pause()
      if(key==='KeyR')return this.act.retry()
      if(key==='KeyM')return this.act.mute()
      if(key==='KeyF'){this.flick=19;return}
      if(key==='KeyB'){this.hold=false;this.lock=!this.lock;return}
      if(feed.includes(key)||brake.includes(key)){this.hold=false;this.lock=false}
      this.keys.add(key)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{if(active())this.act.pause()})
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())this.act.pause()})
  }
  mouse(e) {
    this.left=!!(e.buttons&1);this.right=!!(e.buttons&2)
    const h=this.canvas.clientHeight
    this.aim=clamp((h*.52-e.clientY)/(h*.34))
  }
  drag(e) {
    const state=this.pointers.get(e.pointerId)
    if(!state)return
    if(state.kind==='dial'){
      const box=document.getElementById('lever').getBoundingClientRect()
      this.aim=clamp((box.top+box.height/2-e.clientY)/(box.height*.39))
    }else if(state.kind==='field'||state.kind==='feed'){
      this.aim=clamp(state.p+(state.y-e.clientY)/Math.min(120,innerHeight*.2))
    }
  }
  up(e){
    const state=this.pointers.get(e.pointerId)
    if(!state)return
    this.pointers.delete(e.pointerId)
    if(state.kind==='feed')this.touchFeed=[...this.pointers.values()].some(p=>p.kind==='feed')
  }
  tick(){
    const d=Number(this.padUp||up.some(k=>this.keys.has(k)))-Number(this.padDown||down.some(k=>this.keys.has(k)))
    this.held=d===this.dir&&d!==0?this.held+1:0
    this.dir=d
    if(d)this.aim=clamp(this.aim+d*(this.held<13?.0095:.019))
    if(this.flick>0)this.flick--
  }
  gamepad(){
    if(!navigator.getGamepads)return
    let p
    try{ p=Array.from(navigator.getGamepads()).find(v=>v&&v.connected!==false) }catch{return}
    if(!p){
      if(this.padLast.some(Boolean)&&this.act.scene()==='play')this.act.pause()
      this.padFeed=this.padBrake=this.padUp=this.padDown=false
      this.padLast=[];return
    }
    const y=-(p.axes[1]||0),x=p.axes[0]||0
    const b=Array.from({length:16},(_,i)=>isUp(p,i))
    const was=this.padLast
    const hit=i=>b[i]&&!was[i]
    if(this.act.scene()!=='play'){
      b[12]||=y>.55;b[13]||=y<-.55;b[14]||=x<-.55;b[15]||=x>.55
      this.padLast=b
      if(!b.some((v,i)=>v&&!was[i]))return
      this.setDevice('pad')
      const cmd=hit(0)?'Enter':hit(1)?'Escape':hit(9)?'KeyP':hit(3)?'KeyR':
        hit(12)?'ArrowUp':hit(13)?'ArrowDown':hit(14)?'ArrowLeft':hit(15)?'ArrowRight':''
      if(cmd)this.act.menu(cmd)
      return
    }
    if(this.padLocked){
      this.padLast=b
      if(b[0]||b[1]||b[7]||b[6]||b[9]||b[3])return
      this.padLocked=false
    }
    this.padLast=b
    if(b.some(Boolean)||Math.abs(y)>.17){
      this.setDevice('pad')
      this.act.gesture()
    }
    if(hit(9))return this.act.pause()
    if(hit(3))return this.act.retry()
    if(hit(2))this.flick=19
    this.padFeed=b[0]||b[7];this.padBrake=b[1]||b[6]
    this.padUp=b[12];this.padDown=b[13]
    if(this.padBrake||this.padFeed){this.hold=false;this.lock=false}
    if(Math.abs(y)>.14) {
      this.padMoved=true;this.aim=clamp(y)
    }else if(this.padMoved && !this.padUp && !this.padDown){
      this.aim=0;this.padMoved=false
    }
  }
}
