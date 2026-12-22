#!/bin/sh
# Explicitly synthetic decoder/synchronization fixture, never a film download.
set -eu
[ "${CINECHAT_TEST_MEDIA:-}" = true ] || { echo 'Set CINECHAT_TEST_MEDIA=true for isolated automated tests only.' >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo 'FFmpeg is required.' >&2; exit 1; }
mkdir -p .data/test-media
ffmpeg -nostdin -hide_banner -loglevel error -y \
  -f lavfi -i 'testsrc2=size=320x180:rate=12' -f lavfi -i 'sine=frequency=440:sample_rate=22050' \
  -t 600 -vf "drawbox=x=0:y=0:w=iw:h=48:color=black:t=fill,drawtext=text='CINECHAT AUTOMATED TEST':fontcolor=white:fontsize=14:x=8:y=6,drawtext=text='Test pattern - NOT the movie':fontcolor=white:fontsize=12:x=8:y=27" \
  -c:v libx264 -preset ultrafast -crf 36 -c:a aac -b:a 32k -movflags +faststart .data/test-media/big-buck-bunny.mp4
echo 'Synthetic ten-minute test pattern ready under .data/test-media; the film catalog and normal media directory were not changed.'
