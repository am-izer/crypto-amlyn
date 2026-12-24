# 🔍 L'interro a fuité : Enquête empreinte et message chiffré

**Team 32** · Module BSD · Cryptographie

> Une trace de doigt a été relevée sur la clé USB qui contenait le sujet de l'examen. Il faut retrouver
> à qui elle appartient en la comparant à toutes les empreintes de la promo, puis utiliser la clé du
> coupable pour déchiffrer un message Vigenère qui cache un code.

## ✅ Résultat en bref

| | |
|---|---|
| **Coupable** | **Team 26, clé `MYRTILLE`** |
| **Score** | **0,707** (seuil : 0,60) |
| **Message déchiffré** | « VOTRE ENQUETE ETAIT PARFAITE. DOMMAGE, LE COUPABLE N'AVAIT RIEN VOLE. LE CODE EST AUBERGINE. » |
| **Code saisi sur la plateforme** | **`AUBERGINE`** |
| **Piège rencontré** | Faux jumeaux : ORANGER (0,442) et CUMIN (0,433) |

---

## 1. Les données de départ

La **trace** relevée sur la clé est un morceau de doigt tourné, flou, avec des trous, sur un fond gris.
Elle forme un **tourbillon** (crêtes en spirale autour d'un centre).

<p align="center"><img src="trace.png" alt="Trace relevée sur la clé USB" width="300"></p>
<p align="center"><em>La trace de la Team 32</em></p>

Mon **carnet** contenait 5 empreintes complètes : NOISETTE (Team 7), ORANGER (Team 19), PIVOINE (Team 32,
moi), BAMBOU (Team 28) et GLYCINE (Team 34). Le sujet précise que le coupable n'est jamais dans le
carnet, donc il fallait chercher plus loin.

## 2. Méthode

### 2.1 Constituer la liste de suspects
Les teams se sont échangé leurs carnets sur Discord. J'ai rassemblé toutes les empreintes dans un même
dossier `empreintes/`, avec un fichier par clé (`MYRTILLE.png`, `ORANGER.png`, etc.) : mes empreintes de carnet, celles partagées
par les autres teams, puis le fichier de police de l'enseignant. Au total :
**49 suspects différents** (liste complète de la promo). La trace de ma team n'est jamais mise dans ce dossier, sinon elle se
compare à elle-même et donne un score de 1,000.

### 2.2 Le programme de score
Le programme `enquete.py` utilise la fonction `score` fournie dans l'énoncé, sans la modifier :

```python
def score(trace, empreinte):
    t = cv2.resize(trace, None, fx=0.5, fy=0.5)
    e = cv2.resize(empreinte, None, fx=0.5, fy=0.5)
    h, w = t.shape
    meilleur = -1
    for angle in range(-60, 61, 3):
        M = cv2.getRotationMatrix2D((w/2, h/2), angle, 1)
        r = cv2.warpAffine(t, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
        centre = r[h//4:3*h//4, w//4:3*w//4]
        res = cv2.matchTemplate(e, centre, cv2.TM_CCOEFF_NORMED)
        meilleur = max(meilleur, res.max())
    return meilleur
```

Comment il fonctionne :
1. Les deux images sont chargées en **niveaux de gris** et **réduites de moitié** (calcul plus rapide).
2. La trace est **tournée** de −60° à +60° par pas de 3° (41 angles), puisque le doigt est posé de travers.
3. On ne garde que le **centre** de la trace : le fond gris de la clé fausserait la comparaison.
4. `cv2.matchTemplate` fait glisser ce centre sur toute l'empreinte et mesure, à chaque position, la
   corrélation (`TM_CCOEFF_NORMED`, entre −1 et 1).
5. Le **meilleur** résultat sur tous les angles et toutes les positions est le score de l'empreinte.

Un score proche de 1 signifie que le centre de la trace se superpose presque parfaitement à un endroit
de l'empreinte.

### 2.3 Le seuil
**Seuil retenu : 0,60**, celui de l'énoncé. Au-dessus, l'empreinte est celle du coupable. En dessous
pour toutes les empreintes, personne dans la promo n'a ce doigt et la réponse est `INCONNU`.

### 2.4 Le déchiffrement Vigenère
La clé de Vigenère est celle du coupable, `MYRTILLE`. Chaque lettre du message est décalée en arrière
du rang de la lettre de la clé qui lui correspond :

`lettre claire = (lettre chiffrée − lettre de la clé) mod 26`

Règles appliquées, comme l'énoncé le demande : la clé **n'avance que sur les lettres** ; les espaces,
la ponctuation, l'apostrophe et les retours à la ligne sont recopiés tels quels.

Exemple sur les premières lettres :

| Chiffré | H | M | K | K | M |
|---|:-:|:-:|:-:|:-:|:-:|
| Clé | M | Y | R | T | I |
| Clair | V | O | T | R | E |

On lit « VOTRE », donc la clé est correcte.

Le programme se lance avec :
```bash
python enquete.py trace.png empreintes
```

## 3. Tableau de tous les scores

Seuil utilisé : **0,60**. Les teams marquées « — » ne sont pas indiquées dans les listes que j'ai reçues.
La liste comprend ma trace comparée à **toutes les empreintes de la promo** (fichier de police publié par
l'enseignant), soit **49 suspects**.

| Rang | Clé | Team | Score | Résultat |
|:-:|---|:-:|:-:|---|
| 1 | **MYRTILLE** | **26** | **0,707** | 🔴 **COUPABLE** (> 0,60) |
| 2 | ORANGER *(mon carnet)* | 19 | 0,442 | 🟠 faux jumeau |
| 3 | CUMIN | — | 0,433 | 🟠 faux jumeau |
| 4 | TILLEUL | — | 0,374 | 🟡 proche, mais rejeté |
| 5 | OLIVIER | — | 0,328 | rejeté |
| 6 | PIMENT | 49 | 0,322 | rejeté |
| 7 | VANILLE | 14 | 0,297 | rejeté |
| 8 | PEUPLIER | 40 | 0,286 | rejeté |
| 9 | COTON | 27 | 0,277 | rejeté |
| 10 | CANNELLE | 9 | 0,259 | rejeté |
| 11 | BASILIC | 18 | 0,253 | rejeté |
| 12 | MIMOSA | — | 0,252 | rejeté |
| 13 | NOISETTE *(mon carnet)* | 7 | 0,249 | rejeté |
| 14 | CITRON | — | 0,248 | rejeté |
| 15 | CERISIER | 23 | 0,246 | rejeté |
| 16 | MELEZE | 45 | 0,245 | rejeté |
| 17 | PIVOINE *(mon carnet)* | 32 | 0,244 | rejeté |
| 18 | MUSCADE | 15 | 0,243 | rejeté |
| 19 | GINGEMBRE | 13 | 0,243 | rejeté |
| 20 | ROMARIN | 17 | 0,240 | rejeté |
| 21 | HETRE | — | 0,240 | rejeté |
| 22 | GLYCINE *(mon carnet)* | 34 | 0,239 | rejeté |
| 23 | EBENE | — | 0,239 | rejeté |
| 24 | BOULEAU | — | 0,238 | rejeté |
| 25 | ACACIA | — | 0,237 | rejeté |
| 26 | SEQUOIA | 42 | 0,236 | rejeté |
| 27 | AMANDE | 15 / 21 | 0,234 | rejeté |
| 28 | BAMBOU *(mon carnet)* | 28 | 0,231 | rejeté |
| 29 | ANIS | 52 | 0,230 | rejeté |
| 30 | JASMIN | 2 | 0,230 | rejeté |
| 31 | PLATANE | — | 0,227 | rejeté |
| 32 | FRAMBOISE | — | 0,226 | rejeté |
| 33 | FIGUIER | 11 | 0,226 | rejeté |
| 34 | POIVRIER | — | 0,225 | rejeté |
| 35 | ORCHIDEE | 35 | 0,225 | rejeté |
| 36 | MENTHE | 5 | 0,224 | rejeté |
| 37 | TAMARIN | 3 | 0,221 | rejeté |
| 38 | CYPRES | 41 | 0,221 | rejeté |
| 39 | ERABLE | 38 | 0,221 | rejeté |
| 40 | FUSAIN | — | 0,221 | rejeté |
| 41 | CHENE | — | 0,219 | rejeté |
| 42 | TULIPE | — | 0,218 | rejeté |
| 43 | SAPIN | — | 0,218 | rejeté |
| 44 | LAVANDE | 10 | 0,217 | rejeté |
| 45 | CORIANDRE | 50 | 0,215 | rejeté |
| 46 | SAFRAN | 2 | 0,214 | rejeté |
| 47 | NOYER | 24 | 0,214 | rejeté |
| 48 | PECHER | — | 0,212 | rejeté |
| 49 | LILAS | 29 | 0,210 | rejeté |

**Statistiques :** 49 empreintes comparées, 1 seule au-dessus du seuil. Les 48 autres ont des scores
entre 0,210 et 0,442, avec une médiane de **0,236**. Le coupable (0,707) est séparé du suivant par
un écart de **0,265**.

<p align="center"><img src="scores.png" alt="Graphique des scores de toutes les empreintes" width="650"></p>
<p align="center"><em>En rouge, le coupable. En orange, les faux jumeaux. La ligne en pointillé est le seuil de 0,60.</em></p>

**Vérification avec le fichier de police :** avant la publication de ce fichier, j'avais déjà trouvé le
coupable avec les empreintes partagées entre teams. Je l'ai relancé sur la base complète de la promo :
le résultat est identique, MYRTILLE reste la seule empreinte au-dessus de 0,60, aucune autre ne s'en
approche. Seul BAMBOU change légèrement (0,219 contre 0,231 dans la base complète), ce qui n'a aucune
conséquence.

## 4. 🎭 Le piège rencontré : le faux jumeau

Un **faux jumeau** est une empreinte qui ressemble beaucoup à la trace mais qui n'est pas celle du
coupable : son score est nettement plus bas.

**Dans mon enquête :**
- La trace est un tourbillon. **ORANGER** (Team 19, de mon propre carnet), **CUMIN** et, dans une
  moindre mesure, **TILLEUL** sont aussi des tourbillons.
- À l'œil, elles ressemblent à la trace, et elles obtiennent les meilleurs scores après le coupable :
  **0,442**, **0,433** et **0,374**.
- Pourtant elles restent **bien sous le seuil de 0,60**, et loin des 0,707 de MYRTILLE.

**Pourquoi ce piège fonctionne :** deux doigts du même type (tourbillon, boucle, arche) ont la même
forme générale. Seuls les détails fins des crêtes (leur position exacte, leurs terminaisons, leurs
séparations) les distinguent, et c'est ce que mesure la corrélation pixel par pixel.

**Ce qu'il ne fallait pas faire :** choisir « l'empreinte qui ressemble le plus » à l'œil, ou prendre
la plus proche du seuil. Avec la clé `ORANGER`, le déchiffrement donne un texte sans sens. C'est donc le score,
avec un seuil fixé à l'avance, qui tranche, et le message déchiffré confirme le choix.

**Pourquoi ce n'est pas un faux doigt :** le faux doigt est le cas où la trace n'appartient à personne
de la promo, c'est-à-dire où **aucun** score ne dépasse 0,60 (la réponse serait alors `INCONNU`). Ici,
MYRTILLE dépasse le seuil, et le message déchiffré avec sa clé est une vraie phrase française, donc le
coupable est bien dans la liste de suspects.

## 5. 🖼️ Bonus : empreinte du coupable annotée

Voici l'empreinte de MYRTILLE. Le **rectangle rouge** montre l'endroit où le centre de la trace a été
retrouvé, avec l'angle de rotation du meilleur score :

<p align="center"><img src="coupable_annote.png" alt="Empreinte de MYRTILLE avec la zone de la trace annotée" width="400"></p>

Le programme indique que le meilleur score est obtenu avec la trace **tournée de −21°** : le doigt a donc été
posé un peu de travers sur la clé. Le rectangle entoure la **boucle centrale en spirale** de l'empreinte
(juste sous le cœur du tourbillon), ce qui correspond au tourbillon visible sur la trace. La trace
correspond donc bien à cette zone de l'empreinte du coupable, après rotation.

## 6. Conclusion

- 49 empreintes ont été comparées à la trace avec le programme de score de l'énoncé.
- Une seule dépasse le seuil de 0,60 : **MYRTILLE (Team 26), 0,707**.
- Sa clé déchiffre le message Vigenère : *« VOTRE ENQUETE ETAIT PARFAITE. DOMMAGE, LE COUPABLE N'AVAIT
  RIEN VOLE. LE CODE EST AUBERGINE. »*
- **Réponse saisie sur la plateforme : `AUBERGINE`.**

## 7. Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `enquete.py` | Programme : score, tableau, déchiffrement Vigenère, image annotée |
| `trace.png` | La trace relevée sur la clé |
| `empreintes/` | Les 49 suspects (fichier de police), un fichier par clé |
| `scores.png` | Graphique des scores |
| `coupable_annote.png` | Empreinte du coupable annotée (bonus) |
