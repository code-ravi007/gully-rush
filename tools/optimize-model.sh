#!/bin/sh
# Usage: tools/optimize-model.sh input.glb name   ->  assets/models/name.glb (1024px textures, Meshopt) and name.lo.glb (512px, half the triangles)
set -e
mkdir -p assets/models
cd tools && npx @gltf-transform/cli optimize "../$1" "../assets/models/$2.glb" --compress meshopt --texture-compress webp --texture-size 1024 && \
npx @gltf-transform/cli optimize "../$1" "../assets/models/$2.lo.glb" --compress meshopt --texture-compress webp --texture-size 512 --simplify-ratio 0.5 --simplify-error 0.01
