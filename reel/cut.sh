#!/bin/zsh
# encode frames/seq + audio/temp.wav -> exports/kinepedia-reel-v1.mp4 (1080x1920, 30 fps, -14 LUFS, -1 dBTP)
set -e
cd ${0:A:h}
ffmpeg -v error -y -framerate 30 -start_number 0 -i frames/${SEQ:-seq}/%05d.jpg -i ${AUDIO:-audio/temp.wav} \
  -filter_complex "[1:a]atrim=0:32,afade=t=out:st=30.6:d=1.4,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.85:level=false[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart -t 32 exports/${OUT:-kinepedia-reel-v1}.mp4
echo CHAIN-OK
