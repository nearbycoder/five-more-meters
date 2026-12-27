// Original Sound stems and selected spoken lines only. The generated
// narration is cut to picture, with room tone under gaps and a short breath
// in the score reserved for the little ceramic bell.
import {execFileSync} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
const voice=[
  ['takes/steel',.57,1,'My son moves out at seven.',3.27],
  ['takes/spring',3.5,1.1,'I’ve got five meters of spring steel',6.53],
  ['takes/twenty',6.76,.7,'and twenty centimeters to spare.',9.79],
  ['takes/over',12.12,1,'Over the books.',13.84],
  ['takes/mind',14.13,1,'Mind the mug.',15.83],
  ['takes/ride',19.26,.4,'Ride the laundry.',21.33],
  ['takes/let-go',25.93,1,'Now, whatever you do,\ndon’t let go.',30.09],
  ['voice/no',35.64,1.5,'The tape says five.\nThe clock says no.',40.55]
]
const effects=[
  ['dawn',0,-6,12.4],
  ['beep',.23,-11],['beep',2.095,-17],
  ['feed',3.46,-5,1.6],['brake',4.96,-4],['feed',5.77,-6,1.24],
  ['ring',6.79,-2],['cloth',8.01,-7],
  ['beep',9.93,-12],['thud',10.93,-4],['brake',11.31,-5],
  ['feed',12.01,-3,2.72],['ring',14.92,.4],['tick',15.39,0],
  ['kink',15.86,-4,.94],['reel',16.5,-1,.73,.82],['thud',17.085,-1],
  ['brake',17.56,0],['click',17.62,-2],['feed',18.54,-2,1.78],
  ['cloth',20.67,.5],['tap',21.37,-4],['feed',21.56,-5,1.06],
  ['reel',22.09,-4,1.39,.1],['brake',23.54,0],['thud',23.61,-1],
  ['kink',24.77,-4,1.1],['cloth',25.31,-4],
  ['feed',25.84,-3,2.71],['beep',26.59,-15],['beep',28.10,-12],
  ['brake',28.57,-3],['tap',29.55,-2],
  ['beep',31.28,-11],['reel',30.89,0,1.69,.05],
  ['clink',32.527,2],['thud',32.95,-7],
  ['dawn',33.02,-4,10.2],['feed',34.98,-3,2.15],['cloth',35.14,-3],
  ['tap',37.0,-7],['feed',37.24,-5,1.33],['kink',38.9,-8],
  ['beep',40.13,-13],['click',41.24,-1],['ring',44.39,-4]
]
const subs=[
  [0,.68,'[ Alarm beeps. Plucked strings. ]'],
  [10.01,11.84,'[ Beeping and a metallic stop ]'],
  [15.88,17.32,'[ Steel buckles. The tape snaps back. ]'],
  [17.44,19.2,'[ The brake clicks ]'],
  [21.38,22.56,'[ Cloth flaps in the fan ]'],
  [22.85,25.58,'[ A whir, a knock, then a springing twang ]'],
  [30.12,31.27,'[ The alarm goes quiet ]'],
  [31.28,32.48,'[ Alarm resumes. The tape reels in. ]'],
  [32.50,34.94,'[ The mug rings ]'],
  [41.04,43.6,'[ Music swells ]'],
  [44.34,46.4,'[ A final clink ]']
]
for(const [id,start,,words,end] of voice)subs.push([start+.14,end,words+(id==='takes/mind'?'\n[ Mug rings ]':'')])
subs.sort((a,b)=>a[0]-b[0])
function timestamp(t){
  const ms=Math.round(t*1000)
  return '00:00:'+String(Math.floor(ms/1000)).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
function ff(args,quiet=true){
  const common=['-nostdin','-hide_banner','-y']
  if(quiet)common.push('-v','error')
  try {
    const result=execFileSync('bash',['-c','exec ffmpeg "$@" 2>&1','-',...common,...args],{encoding:'utf8'})
    return result
  }catch(e){console.error(e.stdout?.slice(-3000));throw Error('FFmpeg failed')}
}
export async function mix(){
  const vtt='WEBVTT\n\n'+subs.map(([a,b,words])=>timestamp(a)+' --> '+timestamp(b)+'\n'+words+'\n').join('\n')
  await writeFile('docs/media/trailer.en.vtt',vtt)
  const inputs=[],graph=[],all=[]
  function layer(id,at,db,seconds,start=0,score=false){
    const i=all.length
    inputs.push('-i','docs/'+id+'.mp3')
    const effects=['aresample=48000','aformat=sample_fmts=fltp:channel_layouts=stereo']
    if(seconds)effects.push('atrim=start='+start+':duration='+seconds,'afade=t=out:st='+(start+seconds-.105)+':d=0.1')
    effects.push('asetpts=PTS-STARTPTS')
    if(score) {
      // Ease the score down just before each phrase, then let it breathe.
      const moves=voice.map(([,a,,,b])=>'max(0,min(1,min((t-'+Math.max(0,a-.28)+')/0.32,('+Number((b+.5).toFixed(3))+'-t)/0.48)))')
      const talk=moves.reduce((a,b)=>'max('+a+','+b+')')
      effects.push("volume='0.47-0.25*("+talk+")':eval=frame")
    }
    else effects.push('volume='+db+'dB')
    effects.push('adelay='+Math.round(at*1000)+':all=1')
    graph.push('['+i+':a]'+effects.join(',')+'[s'+i+']')
    all.push('[s'+i+']')
  }
  layer('sounds/trailer-score',0,0,48,0,true)
  const trim={feed:-5,dawn:-7,cloth:-3,kink:-1}
  for(const [id,t,g] of voice)layer(id,t,g+(id==='voice/no'?1.7:.4))
  for(const [id,t,g,len,offset] of effects)layer('sounds/'+id,t,g+(trim[id]||0),len,offset)
  graph.push(all.join('')+'amix=inputs='+all.length+':normalize=0:duration=first:dropout_transition=0,alimiter=limit=0.82:level=false:attack=4:release=80:latency=true[mix]')
  const dir='.work/movie/'
  ff([...inputs,'-filter_complex',graph.join(';'),'-map','[mix]','-c:a','pcm_f32le',dir+'mix.wav'])
  const stats=(file)=>ff(['-i',file,'-af','loudnorm=I=-16:TP=-1.7:LRA=11:print_format=json','-vn','-f','null','-'],false)
  const measure=s=>JSON.parse(s.slice(s.lastIndexOf('{'),s.lastIndexOf('}')+1))
  const l=measure(stats(dir+'mix.wav'))
  const norm=['I=-16','TP=-1.7','LRA=11','linear=true','measured_I='+l.input_i,'measured_TP='+l.input_tp,
    'measured_LRA='+l.input_lra,'measured_thresh='+l.input_thresh,'offset='+l.target_offset].join(':')
  const out='docs/media/trailer.mp4'
  ff(['-i',dir+'picture.mp4','-i',dir+'mix.wav','-i','docs/media/trailer.en.vtt',
    '-map','0:v','-map','1:a','-map','2:s','-af','loudnorm='+norm+',aresample=48000',
    '-c:v','copy','-c:a','aac','-ar','48000','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=eng',
    '-metadata:s:a:0','language=eng','-disposition:s:0','0','-movflags','+faststart','-t','48','-map_metadata','-1',
    '-metadata','title=Five More Meters | Official Gameplay Trailer','-metadata','artist=nearbycoder',out])
  const final=measure(stats(out))
  console.log('Finished mix',final.input_i,'LUFS,',final.input_tp,'dBTP, LRA',final.input_lra)
}
