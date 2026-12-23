#!/bin/sh
# Usage: tools/vehicles/pack.sh <outdir of make.py>  ->  assets/models/<vehicle>{,.lo,.mid,.far}.glb (WebP pictures, Meshopt shapes)
set -e
cd "$(dirname "$0")/.."; O=../assets/models
K="--compress meshopt --texture-compress webp --simplify false --join false --flatten false --palette false --prune-attributes false"
one() { npx @gltf-transform/cli optimize "$1/$2.glb" $O/$2.glb $K --texture-size $3 >/dev/null; npx @gltf-transform/cli optimize "$1/$2.lo.glb" $O/$2.lo.glb $K --texture-size $4 >/dev/null
  for s in mid far; do npx @gltf-transform/cli meshopt "$1/$2.$s.glb" $O/$2.$s.glb >/dev/null; done; }
one "$1" bus 2048 448; one "$1" truck 2048 448; one "$1" ambassador 1024 320; one "$1" maruti 1024 384; one "$1" scooter 1024 256; one "$1" bike 1024 320
