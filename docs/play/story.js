import {FX} from './engine.js'
import {LINES} from './lines.js'

// The story is heard once per morning. The continuing alarm never queues a
// backlog of one-liners, and stale reaction lines quietly expire.
export class Story {
  constructor(mix,caption,heard=[]){
    this.mix=mix;this.node=caption
    this.heard = new Set(heard)
    this.time=0;this.until=0;this.next=0
    this.scheduled=[]
    this.done=false;this.ending=false
    this.pending=[]
    this.current=''
    this.notice=''
    this.opened=false
    this.tries=0
    this.teaAt=Infinity
  }
  queue(id,life=12,priority=1){
    if(this.heard.has(id)||this.scheduled.some(row=>row.id===id))return
    this.scheduled.push({id,expires:this.time+life*120,priority})
  }
  say(id){
    this.heard.add(id)
    this.current=id
    this.node.textContent=LINES[id][0]
    this.node.hidden=false
    this.mix.speak(id)
    this.until=this.time+Math.max(2.35,LINES[id][1])*120
    this.next=this.until+(this.ending?46:188)
    if(id==='kettle'){
      this.teaAt=this.time+143
      this.next+=353
    }
  }
  begin(s) {
    if(this.opened)return
    this.opened=true
    if(!this.heard.has('stop-time')&&!s.mode) this.say('stop-time')
  }
  event(s,bits){
    if(bits&FX.LOST) {
      this.tries++
      this.scheduled=this.scheduled.filter(r=>r.priority>2)
      const reactions=['bed','again','still']
      this.queue(reactions[(this.tries-1)%3],5,2)
    }
    if(bits&FX.MUG){
      this.queue(s.runs?'morning':'swallow',10,2)
      if(s.handle)this.queue('handle',10,2)
    }
    if(bits&FX.DRAWER)this.queue('caught',4,3)
    if(bits&FX.CUFF)this.queue('weight',6,1)
    if(bits&FX.WARN&&s.runs>0)this.queue('crease',2.5,2)
    if(bits&FX.MISSED)this.queue('no',6,4)
  }
  update(s,dt=1){
    this.time+=dt
    if(this.current&&this.time>=this.until){
      this.current='';this.node.hidden=true;this.node.textContent=''
    }
    if(this.time<this.next)return
    if(this.ending) {
      const id=this.pending.shift()
      if(id)this.say(id)
      else this.done=true
      return
    }
    if(!this.opened)return
    if(s.reach<65&&s.span_best<70&&this.time<2100)this.queue('pillow',3)
    if(s.reach<139&&this.time<3600)this.queue('thumb',3)
    if(s.reach>=72&&s.reach<150)this.queue('swallow',5,2)
    if(s.block===2&&s.blocked_for>34)this.queue('handle',4,2)
    if(s.reach>142&&s.reach<260&&!s.touched)this.queue('mug',4,1)
    if(s.reach>185&&s.reach<337)this.queue('shirt',6,2)
    if(s.reach>254&&s.reach<340&&this.heard.has('shirt'))this.queue('june',5)
    if(s.reach>305)this.queue('toolbox',12,3)
    if(s.reach>349&&this.heard.has('toolbox'))this.queue('door',8,2)
    if(s.reach>394&&this.heard.has('door'))this.queue('other',8,2)
    if(s.reach>447&&this.heard.has('toolbox'))this.queue('pull',5,3)
    if(s.length>=499.8&&s.reach<s.goal)this.queue('no',8,4)
    this.scheduled=this.scheduled.filter(r=>r.expires>=this.time)
    this.scheduled.sort((a,b)=>b.priority-a.priority)
    if(this.scheduled.length) this.say(this.scheduled.shift().id)
  }
  end() {
    if(this.ending)return
    this.ending=true
    this.next=Math.max(this.until+25,this.time+56)
    this.pending=['toolbox','his-hook','steal','there','kettle'].filter(id=>!this.heard.has(id))
  }
  clear(){
    this.mix.stop('speech')
    this.mix.serial++
    this.mix.talking=false;this.mix.update()
    this.current='';this.node.hidden=true;this.node.textContent=''
  }
}
