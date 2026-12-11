#!/bin/sh
# usage: run-all.sh <outDir>
OUT=$1
for b in chromium webkit; do
  for s in overlap out-in hash back stacked; do node /tmp/n37130/measure.mjs http://localhost:3138 $b $s $OUT/default shots; done
  node /tmp/n37130/measure.mjs http://localhost:3139 $b global $OUT/global shots
  node /tmp/n37130/measure.mjs http://localhost:3139 $b overlap $OUT/global
  node /tmp/n37130/measure.mjs http://localhost:3140 $b overlap $OUT/smooth shots
done
