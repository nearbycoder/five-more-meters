import {FX} from './engine.js'
import {icon} from '../icons.js'
const $=id=>document.getElementById(id)
const write=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str}
const phases=['The nightstand','The laundry gap','The red button']
const help={
  mouse:['Move','Left','Right'],
  keys:['↑ ↓','Space','Shift'],
  pad:['Stick','A / RT','B / LT'],
  touch:['Slide','Feed','Brake']
}
export const feedText={mouse:'Hold left to feed',keys:'Hold Space to feed',pad:'Hold A to feed',touch:'Hold FEED to start'}
export const brakeText={mouse:'Hold right to brake',keys:'Hold Shift to brake',pad:'Hold B to brake',touch:'Tap BRAKE to lock'}

function advice(s,control) {
  const d=control.device
  if(control.hold)return ['brake','Safe on the brake. Feed when ready.']
  if(s.whip||s.speed<-120)return ['brake',brakeText[d]+' now!']
  if(s.caught)return ['feed','Feed against the drawer to spring free']
  if(s.handle&&s.length>455)return ['tilt','Brake and lift high to free the mug loop']
  if(s.quiet)return ['brake',s.brake?'Lower the case. Hold until it clicks.':'Almost. Brake, then press down.']
  if(s.reach>s.goal+15)return s.reach<s.goal+17?['brake','Brake and lower to bring the hook back.']:['restart','Past the bar. Reel in a few centimeters.']
  if(s.reach>=s.goal)return ['brake','Brake over the red bar. Bow down.']
  if(s.strain>.28)return ['tilt','Lift fast! The gap is pulling you down.']
  if(s.block) {
    if(s.block===4)return ['tilt','Ease down to slip under the sock']
    if(s.block===7)return ['tilt','Duck under the key. The suitcase will hold.']
    if(s.block===2)return ['tilt',s.folded?'Brake! Flick up or dip through the handle.':'Lift over the rim, or dip through the handle']
    if(s.block===6)return ['tilt','Brake, dip, then flick up with the breeze']
    if(s.block===8)return ['tilt','Flick up to clear the blue trunk']
    if(s.block===10)return ['tilt','Lift above the red bar before pressing down']
    return ['tilt','Steady the brake and lift over the edge']
  }
  if(s.crease>.5)return ['tilt','Brake. Lift until the crease fades.']
  if(s.length===0)return ['feed',feedText[d]+' · '+(d==='mouse'?'move up to lift':d==='keys'?'↑ to lift':d==='pad'?'stick up to lift':'slide up to lift')]
  if(s.reach<76)return ['tilt',s.runs?'A quick lift sends a bigger wave':'Flick up to clear the mug']
  if(s.reach<138)return s.handle?['mug','Through the handle. That costs extra tape.']:['brake',brakeText[d]]
  if(s.reach<187&&s.speed<0)return ['brake','Brake low to hook the drawer']
  if(s.reach<215)return ['tilt','Lower just enough to pass under the sock']
  if(s.reach<260)return ['fan','Ride the cuff or flick over the gap']
  if(s.reach<330)return ['tilt',s.cuff?'Lift as you ride the cuff':'Flick upward with the fan to clear the case']
  if(s.reach<375)return ['tilt','Stay low. Slide under the key.']
  if(s.reach<424)return ['tilt','Lift again for the blue trunk']
  if(s.length>498&&s.reach<s.goal)return ['tilt','Ease the bends to gain a few centimeters']
  return ['clock','Clear the red bar before you lower the case']
}

export class Hud{
  constructor(){
    this.reset()
  }
  reset(){
    this.expire=-1
    this.soundEnd=-1
    this.flash=''
    this.mark=''
    this.device=''
    this.reading=-1
    $('sub').hidden=true
    $('callout').hidden=true
    $('snooze').hidden=true
  }
  event(s,b){
    if(!b)return
    const flash=(t,n=100)=>{this.flash=t;this.expire=s.time+n}
    const sound=(t,n=89)=>{write('sub',t);this.soundEnd=s.time+n}
    if(b&FX.MUG)sound('[ mug rings ]',120)
    if(b&FX.CUFF){sound('[ cloth flaps ]');flash('Cuff caught')}
    if(b&FX.BRAKE)sound('[ brake clicks ]',53)
    if(b&FX.WARN)sound('[ metal ticks ]')
    if(b&FX.BUCKLE)sound('[ steel buckles ]')
    if(b&FX.SPRING){sound('[ spring snaps ]');flash('Brake now!',60)}
    if(b&FX.DRAWER){flash('Hooked the drawer');sound('[ wood knocks ]')}
    if(b&FX.SAVED)flash('Caught it!')
    if(b&FX.VAULT)flash('Spring vault')
    if(b&FX.UNLOOP){flash('Loop free');sound('[ steel pops ]')}
    if(b&FX.MISSED){sound('[ alarm resumes ]',135);flash('Just a tap…')}
    if(b&FX.MUTED)sound('[ alarm falls silent ]',120)
    if(b&FX.LOST){sound('[ tape snaps home ]');flash('Back to bed',105)}
    if(b&FX.STOP)flash('End of the tape',88)
  }
  update(s,inpt){
    const d=inpt.device
    if(d!==this.device){
      this.device=d
      const [tilt,feed,brake]=help[d]
      $('input-help').innerHTML='<span>'+icon(d)+' <b class="key">'+tilt+'</b> Tilt</span><span id="help-feed"><b class="key">'+feed+'</b> Feed</span><span id="help-brake"><b class="key">'+brake+'</b> Brake</span>'
    }
    write('scene-name',phases[s.chapter])
    write('chapter',(s.mode?'Headwind · ':'')+'0'+(s.chapter+1)+' / 03')
    write('paid',(s.length/100).toFixed(2))
    write('gap',(Math.max(0,s.goal-s.reach)/100).toFixed(2)+' m')
    write('cost',Math.round(s.balance)+' cm in bends')
    $('needle').style.left=(s.reach/5)+'%'
    $('advance').style.width=(s.reach/5)+'%'
    $('spent').style.width=(s.length/5)+'%'
    $('map').querySelector('.finish').style.setProperty('--x',s.goal/5+'%')
    $('map').querySelector('[data-icon=mug]').classList.toggle('rung',!!s.touched)
    $('sub').hidden=s.time>this.soundEnd
    $('snooze').hidden=!s.quiet
    $('pressure').value=s.pressure
    const danger=s.crease>=.50&&!s.whip
    const label=danger?(s.folded?'Folded · stay on the brake':'Crease forming'):s.time<this.expire?this.flash:s.handle?'Loop in handle':inpt.hold?'Held safely':s.brake?'Brake on':''
    $('callout').hidden=!!s.quiet||!label
    $('callout').classList.toggle('warn',danger||!!s.whip)
    write('callout',label)
    const [mark,hint]=advice(s,inpt)
    if(mark!==this.mark){
      this.mark=mark
      $('action-icon').innerHTML=icon(mark)
    }
    write('hint',hint)
    $('lever').setAttribute('aria-valuenow',String(Math.round(s.pitch*100)))
    $('game').style.setProperty('--tilt',s.pitch.toFixed(3))
    $('feed').classList.toggle('pressing',!!s.motor)
    $('brake').setAttribute('aria-pressed',String(!!s.brake))
    write('brake-label',s.brake?'Release':'Brake')
    $('help-feed').classList.toggle('active',!!s.motor)
    $('help-brake').classList.toggle('active',!!s.brake)
  }
}
