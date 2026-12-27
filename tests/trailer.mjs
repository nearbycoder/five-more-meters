// Verify the delivered files, including the audio bitstream and the
// original subtitle timings, without invoking any of the capture tools.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {film} from '../tools/trailer.mjs'

const master='docs/media/trailer.mp4'
const web='docs/media/trailer-720.mp4'
const vtt='docs/media/trailer.en.vtt'
function probe(file,...args) {
  return JSON.parse(execFileSync('ffprobe',['-v','error',...args,'-of','json',file]))
}
function extract(file,...args){
  return execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,...args,'-'],{encoding:'utf8'})
}
const {streams:[original]}=probe(master,'-show_streams')
const {streams,format}=probe(web,'-show_streams','-show_format')
assert.deepEqual(streams.map(s=>s.codec_name),['h264','aac'],'WebVTT is the single caption source')
const [v,a]=streams
assert.deepEqual([v.width,v.height,v.pix_fmt,v.level],[1280,720,'yuv420p',31])
for(const field of ['avg_frame_rate','r_frame_rate','nb_frames','start_time','duration']){
  assert.equal(v[field],original[field],field)
}
assert.equal(v.avg_frame_rate,'30/1')
assert.equal(Number(v.nb_frames),1440)
assert.equal(Number(format.duration),48)
assert(Number(v.bit_rate)>=2e6&&Number(v.bit_rate)<=2.4e6)
const bytes=readFileSync(web)
assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),'MP4 must be fast start')

const {packets}=probe(web,'-select_streams','v:0','-show_entries','packet=pts_time,size,flags')
const ordered=packets.toSorted((a,b)=>a.pts_time-b.pts_time)
for(const [frame] of film.slice(0,-1)){
  assert(ordered[frame].flags.includes('K'),'Cut at frame '+frame+' needs a seek point')
}
let key=-1,longest=0
for(const [n,packet] of ordered.entries()){
  assert(Math.abs(Number(packet.pts_time)-n/30)<.00001,'Timing mismatch at frame '+n)
  if(packet.flags.includes('K')) {
    if(key!==-1)longest=Math.max(longest,n-key)
    else assert.equal(n,0)
    key=n
  }
}
longest=Math.max(longest,ordered.length-key)
assert(longest<=60)
function rollingPeak(frames) {
  let sum=0,peak=0
  for(const [n,frame] of frames.entries()){
    sum+=Number(frame.size)
    if(n>=30)sum-=Number(frames[n-30].size)
    peak=Math.max(peak,sum*8)
  }
  return peak
}
const peak=rollingPeak(packets)
assert(peak<=2.85e6,'One-second peak in decode order exceeds budget')
assert(rollingPeak(ordered)<=2.9e6,'One-second presentation peak exceeds budget')
console.log('✓ 1280×720 at 30 fps, '+bytes.length+' bytes, '+v.bit_rate+' bps picture, '+peak+
  ' bps peak over 30 packets, maximum '+longest+' frames between keys')

assert.deepEqual([a.profile,a.channels,a.sample_rate,a.start_time],['LC',2,'48000','0.000000'])
const audio=file=>extract(file,'-map','0:a:0','-c:a','copy','-f','hash','-hash','sha256')
assert.equal(audio(web),audio(master),'AAC packets must be copied unchanged')
const timing=file=>probe(file,'-select_streams','a:0','-show_entries','packet=pts_time,duration_time,size')
assert.deepEqual(timing(web),timing(master),'Every audio packet keeps its original timestamp')
const normalize=text=>text.trim().replaceAll('\r','').replaceAll('00:00:', '00:')
const embedded=normalize(extract(master,'-map','0:s:0','-f','webvtt'))
assert.equal(embedded,normalize(readFileSync(vtt,'utf8')))
assert.equal(embedded.split(' --> ').length-1,19)
console.log('✓ Unchanged AAC-LC stereo and timestamps. All 19 original captions match the sidecar.')
