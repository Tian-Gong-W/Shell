#!/usr/bin/env bash
# 角标+箭头+字幕+配乐一站式合成（全屏版布局）
# 用法: ./compose.sh <master.mp4> <cap_N.png> <out.mp4> [bgm.m4a]
#   assets 目录取 out 同级或环境变量 ASSETS_DIR（含 pip.png / arrow.png）
#   bgm 缺省 /tmp/fbwork/bgm_5s.m4a；无 BGM 时输出无声版
set -euo pipefail

MASTER=${1:?master.mp4}
CAP=${2:?cap_N.png}
OUT=${3:?out.mp4}
BGM=${4:-/tmp/fbwork/bgm_5s.m4a}
ASSETS_DIR=${ASSETS_DIR:-$(dirname "$CAP")}
PIP="$ASSETS_DIR/pip.png"
ARROW="$ASSETS_DIR/arrow.png"

[ -f "$MASTER" ] || { echo "missing $MASTER"; exit 1; }
[ -f "$PIP" ] || { echo "missing $PIP"; exit 1; }
[ -f "$ARROW" ] || { echo "missing $ARROW"; exit 1; }

# 全屏版布局: 角标(12,12) 箭头(70,382) 字幕中下(0,1516)
if [ -f "$BGM" ]; then
  ffmpeg -y -hide_banner -loglevel error -i "$MASTER" -i "$PIP" -i "$ARROW" -i "$CAP" -stream_loop -1 -i "$BGM" \
    -filter_complex "[0:v][1:v]overlay=12:12[a];[a][2:v]overlay=70:382[b];[b][3:v]overlay=0:1516,format=yuv420p,fps=30[v]" \
    -map "[v]" -map 4:a -c:v libx264 -crf 18 -preset medium -c:a aac -b:a 192k -shortest "$OUT"
else
  ffmpeg -y -hide_banner -loglevel error -i "$MASTER" -i "$PIP" -i "$ARROW" -i "$CAP" \
    -filter_complex "[0:v][1:v]overlay=12:12[a];[a][2:v]overlay=70:382[b];[b][3:v]overlay=0:1516,format=yuv420p,fps=30[v]" \
    -map "[v]" -c:v libx264 -crf 18 -preset medium -an "$OUT"
fi
echo "composed: $OUT"
