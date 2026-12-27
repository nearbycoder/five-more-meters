#!/bin/sh
# Build only the streaming copy from the published 1080p master.
set -eu
cd "$(dirname "$0")/.."
mkdir -p .work
scratch="$(mktemp -d .work/trailer-720.XXXXXXXX)"
trap 'rm -rf "$scratch"' EXIT
trap 'exit 1' INT TERM HUP

# Seek to actual cuts. Divide longer shots evenly without putting two
# expensive keyframes either side of a cut. Use exact frame numbers.
keys=$(node --input-type=module - <<'JS'
import {film,fps} from './tools/trailer.mjs'
const frames=[]
for(const [i,[start]] of film.slice(0,-1).entries()){
  const length=film[i+1][0]-start
  const parts=Math.ceil(length/(2*fps))
  for(let j=0;j<parts;j++)frames.push('eq(n,'+Math.round(start+length*j/parts)+')')
}
console.log('expr:'+frames.join('+'))
JS
)

# Allow the buffer to grow while the poster and other page images finish
# downloading. Spend fewer bits on the opening clock push (frames 0–101).
# A single encoder thread keeps VBV decisions repeatable on the same build.
encode_picture() {
  ffmpeg -hide_banner -nostdin -loglevel warning -y -i docs/media/trailer.mp4 \
    -map 0:v:0 -vf 'scale=1280:720:flags=lanczos+accurate_rnd,setsar=1' \
    -c:v libx264 -preset slower -refs 5 -me_range 48 -threads:v 1 -profile:v high -level:v 3.1 \
    -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -b:v 2210k -maxrate:v 2410k -bufsize:v 520k -g 60 -sc_threshold 0 -force_key_frames "$keys" \
    -x264-params 'vbv-init=0.5:rc-lookahead=90:nal-hrd=vbr:zones=0,59,b=0.4/60,101,b=0.68' \
    -passlogfile "$scratch/pass" "$@"
}

encode_picture -pass 1 -an -f null /dev/null
# Preserve the stereo AAC packets. The site supplies the original English
# WebVTT, so this copy needs no second, competing subtitle stream.
encode_picture -pass 2 -map 0:a:0 -c:a copy -sn -movflags +faststart "$scratch/web.mp4"
mv "$scratch/web.mp4" docs/media/trailer-720.mp4
