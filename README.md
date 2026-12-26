# Crypto Amlyn 🔐

Outil de cryptographie classique (projet CryptoBox), construit brique par brique au fil des séances de TP.
Les chiffrements et RSA sont codés à la main en JavaScript. Seul SHA-256 utilise la bibliothèque standard
du navigateur (`crypto.subtle`).

**Version en ligne :** https://am-izer.github.io/crypto-amlyn/

![Interface](captures/cesar.png)

## Lancer l'outil

- **En ligne :** ouvrir le lien ci-dessus.
- **En local :** télécharger le dépôt, puis double-cliquer sur `index.html`. Il s'ouvre dans le navigateur, rien à installer.

## Organisation du code

| Fichier | Rôle |
|---|---|
| `script.js` | Logique de tous les chiffrements, RSA et SHA-256 (aucun affichage) |
| `interface.js` | Affichage : boutons, onglets, roue de César, grille, résultats |
| `index.html` | Structure de la page (un onglet par technique) |
| `style.css` | Mise en forme |
| `captures/` | Captures d'écran du README |

---

## Brique 1 · César, substitution, transposition

Convention : lettres majuscules A à Z uniquement. La fonction `nettoyer()` retire accents, espaces,
ponctuation et chiffres avant le chiffrement.

### César
- **Principe :** chaque lettre est décalée de k positions : `C = (M + k) mod 26`.
- **Code :** `cesar(texte, k)` parcourt les lettres, prend leur rang dans l'alphabet et ajoute k modulo 26.
  Déchiffrer revient à décaler de −k.
- **Force brute** (`forceBrute`) : on teste les 25 clés et on garde le texte qui ressemble le plus au
  français. La note combine le **test du χ²** sur la fréquence des lettres et un bonus pour les mots
  français reconnus (`score`).

### Substitution
- **Principe :** la clé est un alphabet de 26 lettres. A est remplacé par la 1re lettre de la clé, B par la 2e…
- **Code :** `substitution(texte, cle, chiffrer)` cherche la position de la lettre dans l'alphabet et prend
  la lettre de même position dans la clé (l'inverse pour déchiffrer). `genererCle()` mélange l'alphabet
  (algorithme de Fisher-Yates). La clé est vérifiée : 26 lettres, chacune une seule fois.

### Transposition par colonnes
- **Principe :** on écrit le message en lignes sous le mot-clé (dernière ligne complétée par des X),
  puis on lit les colonnes dans l'ordre alphabétique des lettres du mot-clé.
- **Code :** `ordreColonnes(motCle)` trie les indices des colonnes selon leurs lettres.
  `transpositionChiffrer` lit chaque colonne de haut en bas dans cet ordre. `transpositionDechiffrer`
  fait l'inverse : il remplit les colonnes dans l'ordre de lecture, puis relit ligne par ligne.

### Multi-couches (challenge du TP 1)
- `dechiffrerCouches` retire les couches dans l'ordre inverse du chiffrement.
- `forceBruteCouches` : si la clé César est inconnue, pour chaque k de 1 à 25, on retire **toutes** les
  couches puis on note le résultat. On garde le plus lisible.

![Multi-couches](captures/multicouches.png)

### Tests (exemples du sujet)
| Technique | Clé | Entrée | Sortie |
|---|---|---|---|
| César | 3 | BONJOUR | ERQMRXU |
| Substitution | QWERTYUIOPASDFGHJKLZXCVBNM | ATTAQUE | QZZQJXT |
| Transposition | PORTE | RENDEZVOUSAMIDI | ESIEVMRZANOIDUD |

---

## Brique 2 · Vigenère et casseur

### Vigenère (partie A)
- **Principe :** un César dont le décalage change à chaque lettre. La clé est répétée sous le message,
  et chaque lettre est décalée du rang de la lettre de clé correspondante (A = 0, B = 1…).
- **Conventions du TP 2 :** tout en majuscules, accents retirés (`sansAccents`), espaces, chiffres et
  ponctuation recopiés tels quels. **La clé n'avance que sur les lettres.**
- **Code :** `vigenere(texte, cle, sens)` garde un compteur `j` qui n'augmente que lorsqu'une lettre est
  chiffrée. Lettre chiffrée = `(lettre + sens × cle[j mod longueur]) mod 26`, avec `sens = +1` pour
  chiffrer et `−1` pour déchiffrer.

| Clé | Entrée | Sortie |
|---|---|---|
| CLE | ATTAQUE A L'AUBE | CEXCBYG L P'CFFG |
| TP | LA CLE, 14H | EP VAX, 14W |

![Vigenère](captures/vigenere.png)

### Casseur, longueur connue (partie B)
`casserVigenere(texte, L)` :
1. garde seulement les lettres du texte chiffré ;
2. découpe en L colonnes (lettres 1, 1+L, 1+2L… dans la colonne 1, etc.) : chaque colonne est un simple
   César ;
3. compte les lettres de chaque colonne : la plus fréquente est un **E** chiffré (E est la lettre la plus
   fréquente en français) ;
4. lettre de clé = `(lettre la plus fréquente − E) mod 26` ;
5. assemble les L lettres pour obtenir la clé. On vérifie en déchiffrant avec la partie A.

![Casseur](captures/casseur.png)

### Casseur, longueur inconnue (bonus)
`casserVigenereSansLongueur(texte)` essaie L = 2 à 10. Pour chaque L, il casse la clé, déchiffre, et
mesure l'écart avec le français (χ² divisé par le nombre de lettres). Un texte lisible a un écart très
faible. Les multiples de la vraie longueur donnent aussi un texte lisible : on garde donc **la plus
petite** longueur dont l'écart est proche du meilleur.

![Bonus](captures/bonus.png)

### Corrections après la remarque de l'enseignant
- **Ligatures :** « œ » et « æ » ne sont pas décomposées comme les accents. `remplacerLigatures()` les
  transforme en OE et AE avant le chiffrement : « cœur » devient COEUR, et la clé avance bien sur les deux
  lettres. Avant, « œ » était recopié sans être chiffré, ce qui décalait la clé pour tout le reste du message.
- **Texte trop court :** `avertissementCasseur(texte, L)` prévient quand il y a moins de 25 lettres par
  colonne : « la lettre la plus fréquente est un E » n'est alors plus fiable.

---

## Brique 3 · RSA jouet et empreintes SHA-256

### RSA jouet (partie A), onglet « RSA »
- **Principe :** deux clés. Clé publique (n, e) pour chiffrer, clé privée (n, d) pour déchiffrer.
  Aucune bibliothèque, sans `**` ni `pow` : tout est fait avec des boucles et des modulos.

#### Fabriquer les clés
- **Principe :** on choisit deux nombres premiers p et q, puis n = p × q et φ = (p − 1)(q − 1).
- **Code :**
  - `eValide(e, phi)` : aucun nombre de 2 à e ne divise à la fois e et φ ;
  - `trouverD(e, phi)` : essaie d = 1, 2, 3… jusqu'à `(e × d) % φ === 1` ;
  - `rsaCles(p, q, e)` : calcule n, φ, d. Elle vérifie que p et q sont premiers et différents, que n > 25
    et que e est premier avec φ.

| p, q, e | n | φ | d |
|---|---|---|---|
| 5, 11, 3 | 55 | 40 | 27 |
| 61, 53, 17 | 3233 | 3120 | 2753 |

![RSA : fabrication des clés](captures/rsa-cles.png)

#### Chiffrer
- **Code :** `puissanceMod(m, e, n)` : `r = 1`, puis e fois `r = (r × m) % n`. `rsaChiffrerEntree` détecte
  automatiquement le type d'entrée et utilise la clé publique (n, e) des champs.
  - un **nombre** est chiffré directement ;
  - un **mot** est converti en nombres (A = 0 … Z = 25), chaque lettre étant chiffrée seule.

| Clés | Entrée | Sortie |
|---|---|---|
| n = 55, e = 3 | 9 | 14 |
| n = 55, e = 3 | BSD | 1 2 27 |
| n = 3233, e = 17 | 65 | 2790 |

![RSA : chiffrer](captures/rsa-chiffrer.png)

#### Déchiffrer
- **Code :** `rsaDechiffrerEntree` utilise la clé privée (n, d) avec la même `puissanceMod`.
  - un **nombre seul** donne un résultat numérique, jamais converti en lettre ;
  - **plusieurs nombres** sont déchiffrés un par un, puis convertis en lettres.

| Clés | Entrée | Sortie |
|---|---|---|
| n = 55, d = 27 | 14 | 9 |
| n = 55, d = 27 | 1 2 27 | BSD |
| n = 3233, d = 2753 | 2790 | 65 |

![RSA : déchiffrer](captures/Flag%20_RSA.jpeg)

#### Casseur
- **Code :** `rsaCasser(n, e)` essaie les diviseurs 2, 3, 4… de n pour trouver p, en déduit q, φ puis d,
  et l'outil déchiffre le message. Cela marche parce que n est petit ; avec 2048 bits, c'est hors de portée.
- **Exemple :** n = 55, e = 3 et le message `1 2 27` : n = 5 × 11, φ = 40, d = 27, résultat `BSD`.

![RSA : casseur](captures/Flag%20_casse%20_RSA.jpeg)

#### Théorie : pourquoi RSA est sûr
- **Fonction à sens unique avec « trappe » :** multiplier deux nombres premiers p et q pour obtenir
  n = p × q est instantané. Faire le chemin inverse, retrouver p et q à partir de n seul, c'est la
  **factorisation**, et on ne connaît aucune méthode rapide pour de très grands nombres.
- **Pourquoi la factorisation protège la clé privée :** la clé publique (n, e) est connue de tous. Pour
  en déduire d, il faut φ = (p − 1)(q − 1), donc il faut connaître p et q. Sans eux, impossible de
  calculer d : casser RSA revient (en pratique) à factoriser n.
- **La « trappe » :** celui qui connaît p et q (le propriétaire) calcule d facilement ; les autres ne
  peuvent pas.
- **Ordre de grandeur :** notre casseur `rsaCasser` essaie les diviseurs 2, 3, 4… : il fait au plus √n
  essais. Pour n = 55 ou 3233, c'est immédiat. Pour un n de 2048 bits (environ 617 chiffres), √n a
  environ 308 chiffres : même avec tous les ordinateurs du monde, c'est irréalisable en un temps
  raisonnable. C'est la **taille de n**, et non le secret de l'algorithme, qui fait la sécurité
  (principe de Kerckhoffs : l'algorithme est public, seule la clé est secrète).
- **Limite de notre version :** avec de petits nombres, n se factorise en quelques essais, et chaque
  lettre étant chiffrée seule, c'est une simple substitution. Un vrai RSA utilise un grand n et un
  remplissage (padding).

### Empreintes SHA-256 (partie B), onglet « SHA-256 »
- **Code :** `crypto.subtle.digest("SHA-256", …)` du navigateur (bibliothèque standard), résultat converti en
  hexadécimal (`versHex`).

#### Théorie : ce qu'est une fonction de hachage et pourquoi SHA-256 est solide
SHA-256 transforme **n'importe quelle donnée** (un mot, un livre, un fichier de 1 Go) en une empreinte de
**256 bits** (64 caractères hexadécimaux). Trois propriétés la rendent utile :

- **Sens unique (résistance à la préimage) :** à partir de l'empreinte, on ne peut pas retrouver le
  message. Le calcul dans un sens est rapide, mais il perd de l'information : une infinité de messages
  possibles pour seulement 2²⁵⁶ empreintes. La seule attaque est d'**essayer** des messages jusqu'à
  tomber sur la bonne empreinte, ce que fait notre bonus `casserMotDePasse` (456 976 essais pour 4 lettres
  majuscules : faisable ; pour un mot de passe long et varié : hors de portée).
- **Effet avalanche :** changer **un seul caractère** du message change environ la moitié des bits de
  l'empreinte, sans lien visible avec l'ancienne. Exemples mesurés avec notre outil :

| Message | Empreinte SHA-256 | Bits différents |
|---|---|---|
| abc | ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad | |
| abd | a52d159f262b2c6ddb724a61840befc36eb30c88877a4030b65cbe86298449c9 | 122 sur 256 (≈ 48 %) |
| BSD | 49d9777da612e1f4e9269fa9f93ea324a66f9dcc7722ad812de124ef3f266d93 | |
| BSE | a44616f05ef4f6545d49ed023eb3c9a3fc4638ddab9c070de94ff615805da786 | 140 sur 256 (≈ 55 %) |

  Cela empêche de « deviner » qu'un mot de passe est proche : deux messages presque identiques donnent
  deux empreintes sans aucun rapport.
- **Résistance aux collisions :** il est (pratiquement) impossible de trouver deux messages différents
  de même empreinte. Par le paradoxe des anniversaires, il faudrait environ 2¹²⁸ essais.
- **Déterministe :** le même message donne toujours la même empreinte. C'est ce qui permet de **comparer
  deux fichiers** (empreintes égales = fichiers identiques) ou de vérifier un mot de passe sans le stocker.
- **Fonctionnement interne (résumé) :** le message est complété (padding) puis découpé en blocs de 512
  bits. Chaque bloc passe par 64 tours qui mélangent les bits (décalages, rotations, XOR, additions
  modulo 2³²) avec huit registres de 32 bits ; le résultat d'un bloc alimente le suivant. Ce mélange
  répété est ce qui produit l'effet avalanche.
- **À ne pas confondre avec le chiffrement :** on ne peut pas « déchiffrer » une empreinte, il n'y a pas
  de clé. Pour des mots de passe réels, on ajoute en plus un **sel** (valeur aléatoire) et on utilise
  une fonction volontairement lente.

#### Empreinte d'un texte
- **Code :** `sha256Texte(texte)`. Le texte est haché tel quel, sans nettoyage.

| Entrée | Empreinte |
|---|---|
| abc | ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad |
| (texte vide) | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 |
| BSD | 49d9777da612e1f4e9269fa9f93ea324a66f9dcc7722ad812de124ef3f266d93 |

![SHA-256 : texte](captures/sha-texte.png)

#### Empreinte d'un fichier et comparaison
- **Code :** `sha256Fichier(fichier)` calcule l'empreinte du contenu du fichier. Pour comparer deux fichiers,
  on compare leurs empreintes : identiques si elles sont égales, modifiés sinon.


#### Bonus : retrouver un mot de passe
- **Code :** `casserMotDePasse(empreinte)` essaie AAAA… ZZZZ (26⁴ = 456 976 mots) par paquets et affiche
  le mot de passe dont l'empreinte correspond.

![SHA-256 : bonus](captures/sha-force.png)

---

## Brique 4 · L'interro a fuité (empreinte digitale et Vigenère)

Tout le TP 4 est dans le dossier `L'interro a fuité (BSD)`, qui a **son propre README** avec le
compte rendu complet de l'enquête :

👉 **[Lire le README du TP 4](L'interro%20a%20fuit%C3%A9%20%28BSD%29/README.md)**

**Emplacement :** `L'interro a fuité (BSD)/README.md`, à la racine du dépôt, à côté de `index.html`.

```
crypto-amlyn/
├── README.md                  ← ce fichier (briques 1 à 4)
├── index.html, script.js, interface.js, style.css
├── captures/
└── L'interro a fuité (BSD)/
    ├── README.md              ← compte rendu du TP 4
    ├── enquete.py
    ├── trace.png
    ├── empreintes/            (49 suspects)
    ├── scores.png
    └── coupable_annote.png
```

On y trouve : le programme `enquete.py` (Python + OpenCV) et son fonctionnement, le tableau des
49 scores avec le seuil, le piège du faux jumeau expliqué et l'empreinte du coupable annotée.

| | |
|---|---|
| Coupable | Team 26, clé `MYRTILLE`, score 0,707 (seuil 0,60) |
| Faux jumeaux | ORANGER (0,442), CUMIN (0,433) |
| Code | **AUBERGINE** |

```bash
cd "L'interro a fuité (BSD)"
pip install opencv-python
python enquete.py trace.png empreintes
```

---

## Limites
- Les casseurs (César, Vigenère) sont réglés pour le **français** : ils comparent le texte aux fréquences
  des lettres en français.
- Le casseur de Vigenère a besoin d'un texte assez long : sur quelques mots, la lettre la plus fréquente
  d'une colonne n'est pas forcément un E.
- La fabrication des clés RSA est limitée à n ≤ 94 000 000 : au-delà, les multiplications dépassent la précision des nombres JavaScript.
- Chaque lettre étant chiffrée seule, ce RSA jouet est une simple substitution (une lettre donne toujours le
  même nombre) : il sert à comprendre le principe, pas à protéger un message.

