#!/usr/bin/env bash
# 成品质检: 规格 + 响度 + md5 唯一性 + 抽帧目检图
# 用法: ./verify.sh <out_dir> <file1.mp4> [file2.mp4 ...]
#   抽帧写入 out_dir/qc_<name>_<t>s.png（2.5s 合成层 / 0s 封面帧）
set -euo pipefail

OUT_DIR=${1:?outdir}
shift
mkdir -p "$OUT_DIR"

echo "=== 规格/响度（期望: 1080,1920,30/1,150, dur=5.0, -14.0LUFS）==="
for f in "$@"; do
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  v=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_frames -of csv=p=0 "$f")
  I=$(ffmpeg -hide_banner -i "$f" -af ebur128=framelog=quiet -f null - 2>&1 | grep "    I:" | tail -1 | awk '{print $2}')
  name=$(basename "$f" .mp4)
  echo "$name | dur=$d | $v | ${I}LUFS"
  ffmpeg -y -hide_banner -loglevel error -ss 2.5 -i "$f" -frames:v 1 "$OUT_DIR/qc_${name}_2.5s.png"
  ffmpeg -y -hide_banner -loglevel error -ss 0 -i "$f" -frames:v 1 "$OUT_DIR/qc_${name}_0s.png"
done

echo "=== md5（必须互不相同）==="
md5sum "$@"
