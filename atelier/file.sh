#!/bin/bash
for tour in 1 2 3; do
# file d'attente des rendus : un processus par image, on saute ce qui existe
cd /home/claude/v3/rend; A=/home/claude/v3/assets
faire(){ [ -s $A/$2_g.webp ] || nice -n 5 python3 $1 ${3:-$2} 2>&1 | grep "OK\|Error\|error" | grep -v CUEW >> /tmp/file.log; }
for n in $(python3 prod_tours.py liste 2>/dev/null | tail -1); do faire prod_tours.py $n; done
for n in rat automate scaph vespere goudron taupe spectre loco araignee golem saboteur forgeron egoutier cuirassier colosse escarbille; do faire prod_monstres.py m_$n $n; done
[ -f prod_recolte.py ] && for n in $(python3 prod_recolte.py liste 2>/dev/null | tail -1); do faire prod_recolte.py $n; done
done
echo FINI >> /tmp/file.log
