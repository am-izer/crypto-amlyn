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

### Empreintes SHA-256 (partie B), onglet « SHA-256 »
- **Code :** `crypto.subtle.digest("SHA-256", …)` du navigateur (bibliothèque standard), résultat converti en
  hexadécimal (`versHex`).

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

## Limites
- Les casseurs (César, Vigenère) sont réglés pour le **français** : ils comparent le texte aux fréquences
  des lettres en français.
- Le casseur de Vigenère a besoin d'un texte assez long : sur quelques mots, la lettre la plus fréquente
  d'une colonne n'est pas forcément un E.
- La fabrication des clés RSA est limitée à n ≤ 94 000 000 : au-delà, les multiplications dépassent la précision des nombres JavaScript.
- Chaque lettre étant chiffrée seule, ce RSA jouet est une simple substitution (une lettre donne toujours le
  même nombre) : il sert à comprendre le principe, pas à protéger un message.

