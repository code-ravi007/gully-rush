#!/bin/sh
# Usage: tools/optimize-model.sh input.glb name   ->  assets/models/name.glb (1024px textures, Meshopt) and name.lo.glb (512px, same mesh: simplifying opened holes in thin panels)
set -e
mkdir -p assets/models
cd tools && npx @gltf-transform/cli optimize "../$1" "../assets/models/$2.glb" --compress meshopt --texture-compress webp --texture-size 1024 && \
npx @gltf-transform/cli optimize "../$1" "../assets/models/$2.lo.glb" --compress meshopt --texture-compress webp --texture-size 512 --simplify false
