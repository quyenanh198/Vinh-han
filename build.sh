#!/bin/sh
# build.sh : builds every model of the game. Needs blender on the path (or BLENDER=/path/to/blender).
cd "$(dirname "$0")" || exit 1; B="${BLENDER:-blender} -b --factory-startup"
for n in mage fire archer warrior brawler; do $B -P blender/hero.py -- $n check || exit 1; done 2>&1 | grep -E "HERO|CHECK|GLB|Error"
$B -P blender/mobs.py 2>&1 | grep -E "MOB|JSON|Error"
$B -P blender/props.py 2>&1 | grep -E "PROP|JSON|Error"
