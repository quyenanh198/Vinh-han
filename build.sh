#!/bin/zsh
# build.sh [render] [anim] [export]
cd ${0:h}; export PATH=/opt/homebrew/opt/node@22/bin:/opt/homebrew/bin:$PATH
blender -b --factory-startup -P blender/mage.py -- $@ > out/log.txt 2>&1
grep -E "TRIS|CHECK|GLB|Error|Traceback|line [0-9]+, in|Warning" out/log.txt | head -20
cd out; [[ "$*" == *render* ]] && node ../sheet.mjs s.jpg 3 1500 front.png q.png back.png game.png face.png waist.png &
cd ${0:h}/out 2>/dev/null; [[ "$*" == *anim* ]] && node ../sheet.mjs a.jpg 6 1560 a_Run_*.png a_Cast_*.png a_Idle_*.png &
wait
