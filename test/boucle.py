# la vraie boucle tourne : régime d'image, baisse de finesse automatique, aucune erreur
import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
g=G('http://127.0.0.1:8123/index.html',1366,768)
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
time.sleep(4); print('titre',g.ev('()=>[R3.qa,R3.time.toFixed(1),R3.stats.spr]')); g.p.click('text=Jouer la nuit'); g.p.click('[data-diff=veilleur]'); g.p.click('text=Allumer la Lanterne'); time.sleep(3)
x,y=g.ev('()=>R3.toScreen(440,480)'); g.p.mouse.click(x,y); g.p.keyboard.press('1'); g.p.keyboard.press('Escape'); g.p.keyboard.press('f'); g.p.click('#bSpeed [data-s="5"]'); 
for k in range(6): time.sleep(4); print(g.ev('()=>[+R3.qa.toFixed(2),GL3.size().join("x"),"t "+__v3.w.s.t.toFixed(0),"v"+__v3.w.s.wave,__v3.w.s.status,__v3.w.s.lives,document.querySelector("#tClock").textContent]'))
print([l for l in g.log if 'GPU stall' not in l][:6] or 'aucune erreur'); g.shot('/tmp/b1.png'); g.fin()
