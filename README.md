# Tower D3 test

Le premier niveau jouable de **VEILLEURS III** : une nuit au Faubourg, sous la pluie, avec l'aspect prévu pour le jeu entier.

### ▶ [Jouer dans le navigateur](https://cerendil1313.github.io/Tower-D3-test/)

Sur ordinateur, à la souris, avec Chrome, Edge ou Firefox. Une partie dure environ 12 minutes en ×1.

![Une vague de nuit dans le Faubourg](apercu.jpg)

## Par où commencer
- **Jouer la nuit → Flâneur** : la vraie partie, avec un guide pas à pas.
- **Jouer la nuit → Visite libre** : tout est gratuit et chaque évolution est immédiate, pour regarder les 36 formes de tourelles. La molette rapproche la vue.
- Si l'image saccade : **Réglages → Netteté de l'image → Légère**.

C'est un niveau de test. Il manque encore trois familles de tourelles (Cryogène, Caserne, Alambic), 13 des 29 créatures, l'Atelier, la campagne et la musique.

## Ce que contient le dépôt
| Dossier | Contenu |
|---|---|
| `index.html`, `css/`, `fonts/` | la page, les styles, les polices et leurs licences |
| `js/d2data.js`, `js/d2engine.js`, `js/recolte.js` | les règles, sans aucun dessin. Les réglages de la récolte sont en haut de `recolte.js` |
| `js/gl.js`, `js/scene.js` | le moteur d'image (WebGL2, éclairage en direct) et tout ce qu'on voit dans la rue |
| `js/jeu.js`, `js/son.js` | l'interface, les écrans, les touches, le guide ; les sons, fabriqués par le navigateur |
| `assets/` | les images. `nom.webp` : couleur ; `nom_g.webp` : matière, relief, hauteur ; `meta.json` : tailles et ancres |
| `atelier/` | les scripts Blender qui fabriquent les images. Lire `atelier/NOTES.md` d'abord |
| `test/` | les joueurs automatiques et les vérifications |

Aucune étape de construction : modifier un fichier suffit.

## Pour modifier le jeu
- **Difficulté** : `NUIT.hp` et `DIFF3` dans `js/recolte.js`, puis `node test/calib.js 0.65` pour mesurer l'effet avec les joueurs automatiques.
- **Refaire une image** : `pip install bpy opencv-python-headless OpenEXR`, puis dans `atelier/` : `python3 prod_tours.py t_gun5A`, `python3 prod_monstres.py m_rat rat`, `python3 prod_recolte.py r_forge2`, `python3 prod_carte.py nuit` (30 min), `python3 ui.py icones`. Terminer par `python3 planches_ui.py` pour l'interface.
- Les scripts de `atelier/` et de `test/` gardent les chemins de l'espace de travail d'origine (`/home/claude/v3`, `/home/claude/d3`) : les adapter dans `kit.py`, `assise.py` et `nav.py`. Les fichiers `d3_lib.py`, `d3_d1.py`, `d3_d2.py`, `d3_d3.py` vont dans `/home/claude/d3/` sous les noms `lib.py`, `d1.py`, `d2.py`, `d3.py`.
