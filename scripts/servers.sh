#!/bin/sh
# start | stop the three repro dev servers (default, GLOBAL=1, SMOOTH=1) on the local nuxt source
cd /Users/abulkosim/Desktop/github/nuxt
if [ "$1" = stop ]; then pkill -f "nuxt dev .repro-37130" ; exit 0; fi
BUILD_DIR=.nuxt-default node_modules/.bin/nuxt dev .repro-37130 --port 3138 > /tmp/n37130/dev-default.log 2>&1 &
GLOBAL=1 BUILD_DIR=.nuxt-global node_modules/.bin/nuxt dev .repro-37130 --port 3139 > /tmp/n37130/dev-global.log 2>&1 &
SMOOTH=1 BUILD_DIR=.nuxt-smooth node_modules/.bin/nuxt dev .repro-37130 --port 3140 > /tmp/n37130/dev-smooth.log 2>&1 &
for p in 3138 3139 3140; do until curl -sf http://localhost:$p/ -o /dev/null; do sleep 2; done; done
echo servers up
