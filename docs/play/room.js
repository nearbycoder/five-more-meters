// Coordinates in the illustration share the simulation's centimeter grid.
// Every crop is a separate photographed-looking miniature in a WebP atlas.
import {FX} from './engine.js'
const sheet = {
  hand:['bedside',16,77,629,368], pillow:['bedside',724,156,709,248],
  books:['bedside',29,593,686,444], mug:['bedside',798,569,554,468],
  clock:['fixtures',79,122,641,378], fan:['fixtures',951,14,405,520],
  cabinet:['fixtures',9,585,752,416], quilt:['fixtures',775,596,750,381],
  sock:['laundry',230,26,258,527], shirt:['laundry',718,17,700,542],
  case:['laundry',2,642,712,404], trunk:['laundry',735,611,695,434],
  key:['keepsakes',252,3,216,521], hook:['keepsakes',857,177,413,194],
  boxes:['keepsakes',48,531,639,533], ivy:['keepsakes',721,529,699,500],
}
const tau = Math.PI * 2
const ease = x => { x = Math.max(0,Math.min(1,x)); return x*x*(3-2*x) }
const clamp = (x, lo, hi) => Math.max(lo,Math.min(hi,x))
const noise = n => {
  const x = Math.sin(n*313.75+4.3)*13583.47
  return x - Math.floor(x)
}
export async function picture(name) {
  const img = new Image()
  img.src = new URL('../art/'+name+'.webp',import.meta.url)
  await img.decode()
  return img
}
export async function loadRoom(){
  const files = ['room','bedside','fixtures','laundry','keepsakes']
  const textures = await Promise.all(files.map(picture))
  const images = Object.fromEntries(files.map((k,i)=>[k,textures[i]]))
  // Cache a gentle optical blur once, away from the moving foreground.
  const distant=document.createElement('canvas')
  distant.width=images.room.width
  distant.height=images.room.height
  const c=distant.getContext('2d')
  c.filter='blur(1.45px)'
  c.drawImage(images.room,0,0)
  images.room=distant
  return images
}
function line(c,color,a,b,x,y,w) {
  c.beginPath(); c.moveTo(a,b); c.lineTo(x,y)
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function disc(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau); c.fill()
}
function gradient(c,x,y,xx,yy,...colors) {
  const g=c.createLinearGradient(x,y,xx,yy)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'rgba(255,156,62,0)')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function shadow(c,x,y,w,h,alpha=0.72) {
  c.save()
  c.translate(x,-y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(17,10,18,'+alpha+')');g.addColorStop(1,'rgba(17,10,18,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
function rays(c,x,y,strength,color,count=7,len=4){
  if(strength<=0)return
  c.save();c.translate(x,-y); c.lineCap='round'
  c.globalAlpha*=Math.min(1,strength*2)
  for(let k=0;k<count;k++){
    const a=(-.93+.86*k/(count-1))*Math.PI
    const r=(1.2-strength*.52)*len
    const end=r+len*(.34+noise(k)*.73)*strength
    line(c,color,r*Math.cos(a),r*Math.sin(a),end*Math.cos(a),end*Math.sin(a),.48)
  }
  c.restore()
}

export class Room {
  constructor(canvas,images) {
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.images=images
    this.clear()
  }
  clear(){
    this.left=null;this.tracked=null;this.bursts=[];this.ring=-1000;this.shake=-1000
    this.hit=-1000;this.brake=-1000;this.blink=-1000
    this.last=-1;this.tug=0
  }
  preloadEnding(){
    if(this.endingArt)return
    this.endingArt=true
    for(const name of ['nudge','tea'])picture(name).then(img=>this.images[name]=img).catch(()=>{})
  }
  effects(s,bits){
    if(bits&FX.MUG)this.ring=s.time
    if(bits&(FX.BUCKLE|FX.LOST|FX.CLICK|FX.SPRING))this.shake=s.time
    if(bits&(FX.BRAKE|FX.SAVED))this.brake=s.time
    if(bits&(FX.TAP|FX.CUFF|FX.DRAWER|FX.UNLOOP|FX.VAULT|FX.BRAKE|FX.CLICK)){
      this.bursts.push({t:s.time,x:s.reach,y:s.tip,tag:bits})
      this.hit=s.time
    }
    if(bits&FX.MUTED)this.blink=s.time
  }
  size(w,h,dpr){
    this.width=w;this.height=h
    this.dpr=Math.min(dpr,2.35,Math.sqrt(3300000/(w*h)))
    this.canvas.width=Math.round(w*this.dpr)
    this.canvas.height=Math.round(h*this.dpr)
    this.left=null
  }
  sprite(name,x,top,w,h,flip=false) {
    const [src,u,v,sw,sh]=sheet[name]
    const c=this.c
    if(!h)h=w*sh/sw
    if(!flip) c.drawImage(this.images[src],u,v,sw,sh,x,-top,w,h)
    else {c.save();c.translate(x+w,0);c.scale(-1,1);c.drawImage(this.images[src],u,v,sw,sh,0,-top,w,h);c.restore()}
  }
  draw(s,{reduced=false,clock=s.time,ending=0,tea=0,beep=0,settle=false}={}){
    const {c,width:w,height:h,dpr}=this
    const portrait=h>w*1.06
    const delta=this.last<0?1:clamp(clock-this.last,0,12)
    this.last=clock
    this.now=clock;this.motion=reduced?0:1
    this.sec=clock/120; this.beep=beep
    const close=ease((s.reach-375)/103)
    const base=portrait?clamp(w/3.45,117,158):clamp(w/h*123,165,252)
    const span=base*(1-close*(reduced?.12:portrait?.24:.31))
    const amount=s.reach
    const start=portrait?-44:Math.min(-39, -span*.269)
    const target=clamp(amount-span*(.573-.085*close),start,s.goal+76-span)
    const rewind=s.speed < -85
    const smooth=1-Math.exp(-delta*(rewind?.22:.115))
    if(this.left===null||settle||reduced)this.left=target
    else this.left+=(target-this.left)*smooth
    this.left=Math.min(this.left,amount-span*.14)
    this.span=span
    const scale=w/span
    const y0=(portrait?.464:.561)*h+close*4.6*scale
    this.scale=scale;this.y0=y0
    const j=(clock-this.shake)
    const shake=this.motion*clamp((32-j)/32,0,1)**2
    c.setTransform(dpr,0,0,dpr,0,0)
    c.fillStyle='#111725';c.fillRect(0,0,w,h)
    c.save()
    c.translate(-this.left*scale+shake*Math.sin(j*.7)*3.4,y0+shake*Math.cos(j*1.1)*2.2)
    c.scale(scale,scale)
    c.lineJoin='round';c.lineCap='round'
    this.background(s)
    this.furniture(s)
    this.laundry(s)
    if(!s.handle && this.left<138) {
      c.save(); c.translate(116,29.5)
      const t=this.now-this.ring
      c.rotate(this.motion*Math.sin(t*.46)*.065*clamp(1-t/56,0,1)**2)
      this.sprite("mug",-29,42.45,47.8,44.42)
      c.restore()
    }
    this.tug=ease((ending-7.15)/1.45)
    this.alarm(s,ending)
    this.blade(s)
    if(this.left<142)this.bedside(s)
    c.save()
    c.globalCompositeOperation='lighter'
    glow(c,this.sun,-25,116,'#ff85302b')
    glow(c,this.left+this.span*.15,-57,121,'#ff9c351a')
    c.restore()
    this.motes(s)
    for(const b of this.bursts) {
      const age=clock-b.t
      if(age>50) continue
      rays(c,b.x,b.y+1,(1-age/50)*(reduced?.25:1),b.tag&FX.BRAKE?'#d0f8ed':'#fff1a2',6,7)
    }
    this.bursts=this.bursts.filter(b=>clock-b.t<52)
    c.restore()
    c.fillStyle=gradient(c,0,0,0,h,'#0a101edf','#0c152000','#0c152000','#0c152000','#0c152000','#0c1421e6')
    c.fillRect(0,0,w,h)
    c.fillStyle=gradient(c,0,0,w,0,'#0d0e1f42','#10152100','#10152100','#10152100','#1015212a')
    c.fillRect(0,0,w,h)
    if(portrait){
      c.fillStyle=gradient(c,0,0,0,h,'#101624','#101624cc','#10162400','#10162400','#101624cc','#101624')
      c.fillRect(0,0,w,h)
    }
    if(tea>0&&this.images.tea){
      const im=this.images.tea
      const sw=Math.max(w,Math.min(h*im.width/im.height,w*1.52))
      const sh=sw*im.height/im.width
      const y=(h-sh)*.44
      c.save()
      c.globalAlpha=reduced?1:ease(tea/.85)
      c.fillStyle='#101624';c.fillRect(0,0,w,h)
      c.drawImage(im,(w-sw)/2,y,sw,sh)
      c.fillStyle=gradient(c,0,y,0,y+sh,'#101624ac','#10162400','#10162400','#10162400','#101624c8')
      c.fillRect(0,y,w,sh)
      c.restore()
    }
  }
  background(s){
    const c=this.c, left=this.left, span=this.span
    // Inertial parallax is small enough that the bedroom remains a room.
    const bgW=490, bgH=bgW*770/2041
    const sun=left+65-(left+60)*.312
    const x=sun-.23*bgW
    const top=92
    c.drawImage(this.images.room,x,-top,bgW,bgH)
    c.fillStyle=gradient(c,0,-top,0,-top+bgH,'#121622','#13172500','#090f1b19','#11162188','#111725')
    c.fillRect(x,-top,bgW,bgH+1)
    c.fillStyle='#10182b29'; c.fillRect(left-5,-top,span+10,bgH)
    // Stripes from the window, attenuated across the attic.
    const g=gradient(c,sun-9,-31,sun+135,25,'#ffc97218','#ffbb631c','#f3a17300')
    c.fillStyle=g
    for(let i=0;i<5;i++){
      const px=sun-32+i*14
      c.beginPath()
      c.moveTo(px,-37);c.lineTo(px+6,-37);c.lineTo(px+192,84);c.lineTo(px+175,84);c.fill()
    }
    glow(c,sun,-30,94,'#ffad5850')
    this.sun=sun
  }
  furniture(s){
    const c=this.c, left=this.left
    if(left<195){
      this.sprite('cabinet',8,-28,148,82)
      this.sprite('cabinet',147,-50,50,29)
      this.sprite('cabinet',151,-3.1,38,51)
      // Rolled lip on the partly open drawer.
      c.fillStyle=gradient(c,0,3,0,7,'#ffcd88','#b66637','#643524')
      c.beginPath();c.roundRect(151.8,2.9,36.6,4.2,1.4);c.fill()
      line(c,'#f8b367',153,3.15,186.3,3.15,.36)
      shadow(c,110,-29.5,36,4.7)
      shadow(c,54,-28.7,42,5)
      this.sprite('books',17,-1,55,30.5)
      shadow(c,116,-29,23,2.8,.94)
      this.sprite('case',120.5,-37,66,39)
    }
    if(left<321){
      this.sprite('trunk',189,-23.2,65)
      shadow(c,220,-24.1,22,4)
      this.fan(s)
      this.sprite('boxes',263,-37,62)
    }
    if(left+this.span>310){
      this.sprite('cabinet',322,-25,132,82)
      this.sprite('cabinet',381,-17,64,42)
      shadow(c,365,-25,38,6)
      this.sprite('case',329,9,60.5,36.5)
      shadow(c,417,-18,32,3.2)
      this.sprite('trunk',392,15.3,51.8,34.6)
      this.sprite('cabinet',442,-20,116,72)
      shadow(c,s.goal,-20,35,4)
      shadow(c,544,-20,35,4)
      this.sprite('boxes',521,23,55,45.1)
      shadow(c,512,-21,14,2.7)
      this.sprite('ivy',504,6,42,27.7)
    }
    if(left<25){
      this.sprite('quilt',-117,-31,158,79)
      this.sprite('pillow',-90,-5.6,106,38)
      shadow(c,-22,-8.5,36,6.8,.84)
    }
  }
  fan(s){
    const c=this.c,x=218,y=4.6
    // Rotate the rotor inside its circular bearing. A fixed wire grille
    // over it keeps the cage visually anchored.
    const r=15.6
    this.sprite('fan',201.8,21.1,32.5,46.95)
    c.save();c.translate(x,-y+.99)
    c.beginPath();c.arc(0,0,r*.946,0,tau);c.clip()
    c.fillStyle='#172c33';c.fillRect(-17,-17,34,34)
    c.rotate(this.sec*(s.mode?7.4:3.1)*this.motion)
    c.drawImage(this.images.fixtures,952,14,403,405,-16.1,-16.1,32.2,32.2)
    c.restore()
    c.save();c.translate(x,-y+.99)
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      line(c,'#3a3027',0,0,r,0,.32)
      line(c,'#ffe29f91',0,-.1,r,-.1,.095)
    }
    for(let i of [5,9,12,15.7]){
      c.strokeStyle='#865c3d';c.lineWidth=.24;c.beginPath();c.arc(0,0,i,0,tau);c.stroke()
    }
    disc(c,0,0,3.2,'#744131');disc(c,-.38,-.33,2.88,'#cb9360')
    disc(c,-1.1,-1.56,.7,'#fbd591')
    c.restore()
  }
  laundry(s) {
    const c=this.c
    if(this.left>446||this.left+this.span<150)return
    c.save()
    const a=(s.sleeve-1.5)*.013
    const sx=310+Math.sin(a)*45,sy=-48.2-(s.sleeve-1.5)*.45
    // Pin the line to the spring of each peg. The shirt tugs the line
    // slightly when the cuff rides the air, even with a stationary rotor.
    const peg=x=>[sx+x*Math.cos(a)-2.8*Math.sin(a),sy+x*Math.sin(a)+2.8*Math.cos(a)]
    const [lx,ly]=peg(-21.6),[rx,ry]=peg(9.5)
    c.beginPath()
    c.moveTo(104,-135)
    c.quadraticCurveTo(138,-60,212,-46.5)
    c.quadraticCurveTo(246,-41,lx,ly)
    c.quadraticCurveTo(sx-6,sy+3.8,rx,ry)
    c.quadraticCurveTo(345,ry+1.5,368.75,-53)
    c.quadraticCurveTo(422,-69,455,-139)
    c.lineWidth=.8;c.strokeStyle='#512e21';c.stroke()
    c.lineWidth=.34;c.strokeStyle='#e6b882';c.stroke()
    c.save()
    c.translate(212,-50)
    c.rotate(this.motion*.036*s.wind)
    this.sprite('sock',-8.5,1,18.8,40.9)
    c.restore()
    // A rigid-body swing about the clothes peg. The cuff rides along the
    // Blood support plane even with nonessential movement switched off.
    c.save();c.translate(sx,sy);c.rotate(a)
    this.sprite('shirt',-52,2,87,85)
    c.restore()
    // A stitched edge on the folded cuff marks its actual contact plane.
    c.save()
    c.translate(270,-s.sleeve);c.rotate(a*.43)
    c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-4,-1.1,5,.8)
    c.strokeStyle='#603e2aa1';c.lineWidth=.76;c.stroke()
    c.setLineDash([.77,.43]);c.strokeStyle='#ffe6b9';c.lineWidth=.38;c.stroke()
    c.restore()
    if(s.cuff>0 && s.reach < 350){
      glow(c,270,-s.sleeve,16,'#ffe99470')
    }
    // Sparse strokes chart the fan cycle without obscuring the steel.
    if(this.motion){
      for(let i=0;i<7;i++){
        const age=(this.sec*(.52+(i%3)*.08)+i*.27)%1
        const length=6+5*noise(i+55)
        const start=223+age*57
        const height=7-i*3.8+(start-245)*s.wind*.28
        c.strokeStyle='rgba(233,239,236,'+Math.max(0,Math.sin(age*Math.PI)*.32)+')'
        c.lineWidth=.31;c.beginPath();c.moveTo(start,-height)
        c.quadraticCurveTo(start+length*.6,-height-.65,start+length,-height-length*.25*s.wind);c.stroke()
      }
    }
    const keyWobble=this.motion*(.024*Math.sin(this.sec*1.73)+
      (s.block===7?.054*Math.sin(this.sec*13):0))
    c.translate(368.75,-51)
    c.rotate(keyWobble)
    line(c,'#4f361e',0,-2,0,8,1.1);line(c,'#dfa65c',-.18,-2,-.18,8,.48)
    disc(c,0,-2,.88,'#bc8040')
    this.sprite('key',-6.25,-6.9,12.5,30.9)
    c.restore()
  }
  bedside(s){
    const c=this.c, age=this.now-this.ring
    c.save()
    c.translate(116,29.5)
    const wobble=clamp(1-age/56,0,1)
    c.rotate(Math.sin(age*.46)*.065*wobble*wobble*this.motion)
    if(s.handle>0){
      c.save()
      c.beginPath()
      c.rect(-32,-43,55,44)
      c.rect(-26,-27,9,9)
      c.clip('evenodd')
      this.sprite('mug',-29,42.45,47.8,44.42)
      c.restore()
      c.setLineDash([.38,1.6])
      line(c,'#fff2b1c4',-17,21,15,30,.5)
    }
    c.restore()
    if(age<56){
      rays(c,101,14,wobble,'#ffe785',5,8)
      rays(c,132,13,wobble*.79,'#ffdf7f',4,5)
    }
    if(this.left<3){
      c.save()
      const press=s.brake?.52:s.motor?.23:0
      const breath=this.motion*.26*Math.sin(this.sec*1.74)
      c.translate(-27,1.7+press+breath)
      c.rotate(-s.pitch*.119+this.motion*(s.motor?.004*Math.sin(this.now):0))
      this.sprite('hand',-44,31.5,72.2,42.2)
      c.restore()
      if(s.brake){
        rays(c,-2,13+s.pitch*3,.79,'#bfffdc',3,3.3)
      }
    }
  }
  alarm(s,ending){
    if(this.left+this.span<s.goal-44)return
    const c=this.c, x=s.goal
    const buzz=this.beep*(1-s.quiet)
    const tug=this.tug
    c.save()
    c.translate(x-tug*7.5,0)
    const vib=.33*buzz*this.motion
    c.translate(vib*Math.sin(this.now*1.37),vib*Math.cos(this.now*.94))
    const top=15-2.4*s.pressure
    c.fillStyle='#391315';c.fillRect(-.4,-top+1.5,16,4.7)
    c.fillStyle='#fb3d2b'; c.fillRect(.9,-12.4,13.2,2.45*(1-s.pressure))
    if(s.pressure<1) glow(c,7.5,-12.2,9,'#ff1f1055')
    const g=gradient(c,0,-top,0,-top+3.65,'#ffb488','#f5472d','#c1170c','#5b110e')
    c.fillStyle=g;c.beginPath();c.roundRect(-.67,-top,16.4,3.15,1.12);c.fill()
    line(c,'#ffded1',.8,-top+.34,13.5,-top+.34,.22)
    shadow(c,1,-20.7,33,3.3)
    shadow(c,-17,-20.5,7,1.5);shadow(c,18,-20.5,7,1.5)
    this.sprite('clock',-25.4,10.55,53.7,32.39)
    const amber='#ffbc49'
    c.save()
    c.translate(-14.8,.03)
    c.transform(1,0,-.044,1,0,0)
    const light=s.quiet?1:.74+.24*buzz
    glow(c,15,4.4,22,'rgba(255,82,8,'+(.26*light)+')')
    c.globalAlpha=light
    c.lineCap='round'
    c.shadowColor='#ff4c00';c.shadowBlur=this.scale*this.dpr*1.42
    // Actual powered segments, including warm spill into smoked glass.
    const digit=(n,xx)=>{
      const lines=[[1,0,6,0],[6.7,.75,6.7,4.1],[6.7,5.8,6.7,9.25],[1,10,6,10],[.3,5.8,.3,9.25],[.3,.75,.3,4.1],[1,5,6,5]]
      const lit=n===6?'1011111':n===5?'1011011':'1111110'
      lines.forEach(([ax,ay,bx,by],i)=>line(c,lit[i]==='1'?amber:'#913c2428',xx+ax,ay,xx+bx,by,1.2))
    }
    digit(6,0)
    const colon=(Math.floor(this.sec*2)%2===0||s.quiet)?amber:'#763418'
    disc(c,10.25,3.05,.74,colon);disc(c,10.25,6.9,.74,colon)
    digit(0,13.7);digit(s.won&&ending>.48?5:0,24.4)
    c.restore()
    if(buzz>0) {
      rays(c,-22,9,buzz,'#ffd59a',4,6)
      rays(c,25,10,buzz,'#ffd59a',4,6)
    }
    if(s.quiet && !s.won){
      // Always leave a clearly readable red gap until the latch catches.
      line(c,'#ffd485',.2,-11.61,15,-11.61,.32)
      line(c,'#ff3026',.2,-11.1,15,-11.1,Math.max(.2,1.35*(1-s.pressure)))
    }
    if(ending>0){
      const q=ease(ending/2.2)
      const left=39-30*q
      c.save()
      c.globalAlpha=q
      c.beginPath();c.moveTo(left,-13);c.quadraticCurveTo(left+29,-27,116,-13)
      c.strokeStyle='#16444e';c.lineWidth=3.4;c.stroke()
      c.strokeStyle='#77d4ba';c.lineWidth=2.68;c.stroke()
      for(let i=0;i<74;i++){
        const k=i/74
        const xx=left + 58*(1-k)*k+(116-left)*k*k
        const yy=-13-28*(1-k)*k
        line(c,'#204754',xx,yy-1.06,xx,yy+(i%5?.02:.79),.22)
      }
      this.sprite('hook',left-1,15.1,8.45,3.98,true)
      c.restore()
      rays(c,7,19,clamp(1-(ending-1.62)*1.27,0,1)*ease((ending-1.24)/.4),'#ffe396',9,10)
      if(this.images.nudge && ending>5.25 && ending<10.8){
        const reach=ease((ending-5.25)/1.9)-ease((ending-9.1)/1.7)
        const xx=23.45+70*(1-reach)
        shadow(c,xx+21,-20,34,5,.55)
        c.drawImage(this.images.nudge,xx,-16+3*(1-reach),114,38)
      }
    }
    c.restore()
  }
  motes(s){
    const {c,span,now,motion,left}=this
    const n=span>194?156:89
    for(let i=0;i<n;i++){
      const depth=noise(i+6.2)
      const px=((noise(i*71+5)*span+left*(.49*depth-.33)+Math.sin(now*.0023+i*5)*motion*2.4+span*4)%span)+left
      const yy=(noise(i*29+5)*122+now*motion*(.0019+.0022*depth))%122-65
      const d=Math.abs(px-this.sun)
      const opacity=(1-ease(d/172)*.54)*(.14+noise(i+9)*.49)
      disc(c,px,yy,.035+depth*.25,'rgba(255,222,165,'+opacity+')')
    }
  }
  blade(s){
    const {c,scale}=this
    const n=Math.ceil(s.reach/2.5)
    const slide=ease(s.slack/15)*Math.min(1,s.reach/35)
    const kink=s.reach-Math.min(20,s.reach*.46)
    const thickness=clamp(11/scale,2.91,3.72)
    const p=[]
    let traveled=0
    for(let i=0;i<=n;i++){
      let x=i===n?s.reach:2.5*i
      let y=-(i===n?s.tip:s.y[i])
      // Carry the hook with the nudge. Spend those centimeters in a bow
      // along the last span, keeping the far end planted on the trunk.
      if(this.tug>0){
        const u=clamp((x-444)/(s.reach-444),0,1)
        x-=this.tug*7.5*ease(u)
        y-=this.tug*9.3*Math.sin(Math.PI*u)**2
      }
      // Convert stored excess at the stopped hook into a local buckle. A
      // rounded bend sharpens to a white V as compression reaches the limit.
      if(slide>0 && x>0){
        const t=clamp(1-Math.abs((x-kink)/17.5),0,1)
        y-=slide*(15.8*t+4.6*t**3)
        x+=slide*(x<kink?1:-1)*Math.sin(Math.PI*t)*4.1
      }
      if(i>0)traveled+=Math.hypot(x-p[i-1].x,y-p[i-1].y)
      p.push({x,y,arc:i===n?s.length-s.slack:s.arc[i],d:traveled})
    }
    const tail=p[n], before=p[n-1]||tail
    const rot=n?Math.atan2(tail.y-before.y,tail.x-before.x):-s.pitch*.17
    if(n){
      const start=clamp(Math.floor((this.left-14)/2.5),0,n-1)
      const path=new Path2D()
      path.moveTo(p[start].x,p[start].y)
      for(let i=start+1;i<n;i++){
        const a=p[i],b=p[i+1]
        path.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)
      }
      path.lineTo(tail.x,tail.y)
      const ribbon=(color,w,offset=0)=>{
        c.save()
        c.translate(0,offset);c.lineWidth=w;c.strokeStyle=color;c.stroke(path);c.restore()
      }
      c.lineCap='butt'
      ribbon('#120d1c29',thickness+1.18,.87)
      ribbon('#271a16',thickness+.54)
      const shine=gradient(c,this.left,0,this.left+this.span,0,'#f6a320','#ffcc36','#fff393','#ffa400','#ffdb4f','#ffac26')
      ribbon(shine,thickness)
      ribbon('#ad530d96',thickness*.19,thickness*.398)
      ribbon('#ffed877d',thickness*.24,-thickness*.06)
      ribbon('#fff6c7',thickness*.086,-thickness*.435)
      const tickPath=new Path2D()
      const bigPath=new Path2D()
      c.fillStyle='#492411';c.textBaseline='middle';c.textAlign='center';c.font='bold 1.17px monospace'
      let j=n
      for(let m=1;m<s.length-s.slack;m++){
        const v=s.length-s.slack-m
        while(j>1&&p[j-1].arc>v)j--
        const a=p[j-1],b=p[j]
        if(b.x<this.left-5)break
        const f=(v-a.arc)/Math.max(.001,b.arc-a.arc)
        const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f
        const t=Math.atan2(b.y-a.y,b.x-a.x)
        const tx=Math.sin(t),ty=-Math.cos(t)
        const half=thickness*.423, z=(m%10===0?-.25:m%5===0?.05:.21)*thickness
        const ticks=m%5===0?bigPath:tickPath
        ticks.moveTo(x+tx*half,y+ty*half);ticks.lineTo(x+tx*z,y+ty*z)
        if(m%10===0&&scale>4.1) {
          c.save();c.translate(x+1.71,y+.39);c.rotate(t)
          c.fillStyle=m%100===0?'#af210d':'#3a1d14'
          c.fillText(String(m),0,.1)
          c.restore()
        }
      }
      c.strokeStyle='#39240d';c.lineWidth=Math.max(.123,.71/scale);c.stroke(tickPath)
      c.lineWidth=.24;c.stroke(bigPath)
      c.lineCap='round'
      if(s.crease>.32||s.strain>.25){
        const index=clamp(Math.round(kink/2.5),0,n)
        const v=p[index]
        const intensity=.14+s.crease*.85
        glow(c,v.x,v.y,11,'rgba(255,245,205,'+(intensity*.8)+')')
        line(c,'#fff7dc',v.x-1.6,v.y+1.43,v.x+1.3,v.y-1.42,.32+intensity*.85)
        if(s.crease>=.5)rays(c,v.x,2-v.y,intensity,s.folded?'#ff614d':'#fff4be',5,5.3)
      }
      if(s.whip||s.speed<-112){
        for(let i=0;i<4;i++){
          const t=tail.x+5+noise(i)*6,dy=tail.y-3.7+i*1.95
          line(c,'#fff7bdab',t,dy,t+clamp(-s.speed/12,4,24)*(i%2?.65:1),dy,.29)
        }
      }
    }
    c.save()
    c.translate(tail.x,tail.y)
    c.rotate(clamp(rot,-.85,.85))
    if(s.brake)glow(c,0,0,8,'#b7ffec5a')
    if(s.handle && s.reach<131)c.globalAlpha=.48
    const ww=clamp(32/scale,8.1,10.6)
    c.translate(.15,0)
    this.sprite('hook',-ww+1.09,thickness*.61,ww,ww*.68)
    line(c,'#ffedb5',-ww+.95,-thickness*.39,-.84,-thickness*.39,.145)
    c.restore()
  }
}
