# VEILLEURS III, niveau vitrine : notes de fabrication
Décor « Faubourg sous la pluie » : Lutèce, la nuit, pavés mouillés, becs de gaz, immeubles éventrés, barricades. Quatre familles (Mitrailleuse, Mortier, Tesla, Phare), rangs 1 à 6, deux voies. Joué sur PC.
Dossier : /home/claude/v3 (rend = scripts Blender, raw = rendus bruts, assets = images webp, js = jeu, test).
Règles du jeu : /home/claude/d3p/src (recolte.js, jeu.js…). Boîte à outils 3D : /home/claude/d3/lib.py, d1 (Fort), d2 (Tranchée), d3 (Cathédrale).

## Conventions
- 1 unité Blender = 32 px logiques. Case = 1,25 u, bloc 2×2 = 2,5 u. X = x/32, Y = -y/32.
- Caméra orthographique, élévation E avec sin E = 0,75 (cos E = 0,6614). Écran : sx = x ; sy = 0,75·y − z·32·0,6614.
- Images à 64 px par unité (2 px par px logique).
- Occultation : au même pixel, la plus grande hauteur z est devant (caméra ortho). Donc carte de hauteur = profondeur.
## Fabrication
- kit.py : chaîne (reset, lights, T, bake, planche_poses, enc, seul). Chaque image X donne X.webp (couleur + alpha, linéaire/2 puis ^1/2.2) et X_g.webp (demi-taille : matière | relief | hauteur/8, empilés).
- assise.py + armes.py : les 36 formes. prod_tours.py → b_<fam><rang>[voie] (assise ou tourelle fixe), t_<fam><rang><voie> (tête, 24 orientations, 15° chacune, sens trigonométrique).
- monstres.py : 16 créatures. prod_monstres.py → m_<type> (colonnes = marche ; lignes = droite, haut, gauche, bas).
- recolte3d.py : 7 machines × 3 niveaux, pièces mobiles, rails, wagon, charges, tas, épaves, socles, enseignes de doctrine, barricades, Lanterne. prod_recolte.py → r_*.
- carte.py : le faubourg. prod_carte.py nuit|becs|aube → carte.webp, carte_g.webp, carte_becs.webp (÷1, le jeu multiplie par 3,7), carte_aube.webp (÷2, le jeu multiplie par 4). meta.carte.becs = positions des lampes.
- ui.py : plaques et icônes de l'interface, portraits du bestiaire. planches_ui.py : vignettes composées à partir des images du jeu, et css/icones.css.
- retouche_z.py : répare la hauteur au bord des silhouettes des planches. Déjà appliqué, et appelé par kit.enc pour les prochains rendus.
- file.sh : file d'attente (saute ce qui existe). Un processus par image, sinon la mémoire (8 Go) déborde.
## Pièges connus
- meta.n des têtes à plusieurs canons donne le nombre de canons, pas le nombre d'orientations (toujours 24).
- Deux gros rendus à la fois au plus. La carte de nuit prend 30 min sur deux cœurs partagés.
- Dans scene.js, un objet posé sur un autre est relevé d'un rien (paramètre bi) pour ne pas scintiller.
