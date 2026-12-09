const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Logique des chiffrements (l'affichage est dans interface.js)

// Garde uniquement les lettres A-Z : retire accents, espaces, ponctuation, chiffres
// "Ça va ?" -> "CAVA"
// Ligatures : la décomposition des accents ne les sépare pas, on les remplace à la main
// "cœur" -> "COEUR", "ex æquo" -> "EX AEQUO"
function remplacerLigatures(texte) {
  return texte.replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/æ/g, "ae").replace(/Æ/g, "AE");
}

function nettoyer(texte) {
  return remplacerLigatures(texte)
              .normalize("NFD").replace(/[\u0300-\u036f]/g, "")  // é -> e, ç -> c
              .toUpperCase().replace(/[^A-Z]/g, "");
}


// ===================== CÉSAR =====================
// Décale chaque lettre de k positions (k négatif = déchiffrer)
function cesar(texte, k) {
  let resultat = "";
  for (let c of nettoyer(texte)) {
    let i = ALPHABET.indexOf(c);
    resultat += ALPHABET[((i + k) % 26 + 26) % 26];   // "+26" pour gérer k négatif
  }
  return resultat;
}

// Mots français courants : le vrai message en contient, les faux presque jamais
const MOTS_FRANCAIS = ["LES", "DES", "UNE", "EST", "QUE", "QUI", "POUR", "DANS",
  "AVEC", "PAS", "NOUS", "VOUS", "ELLE", "SONT", "MAIS", "TOUT", "PLUS", "CETTE",
  "BONJOUR", "DEMAIN", "MESSAGE", "SECRET", "MONDE", "SOIR", "VOIR", "FAIT",
  "LE", "LA", "DE", "ET", "EN", "UN", "IL", "JE", "TU", "ON", "SE", "NE", "AU", "OU", "CA", "VA"];

// Fréquence (%) de chaque lettre A..Z en français
const FREQUENCES = [7.6, 0.9, 3.3, 3.7, 14.7, 1.1, 0.9, 0.7, 7.5, 0.6, 0.1, 5.5, 3.0,
                    7.1, 5.8, 2.5, 1.4, 6.7, 8.0, 7.2, 6.3, 1.8, 0.1, 0.4, 0.1, 0.3];

// Test du χ² (khi-deux) : mesure l'écart entre les fréquences des lettres du texte
// et celles du français. Plus il est petit, plus le texte ressemble à du français.
//   χ² = Σ (observé - attendu)² / attendu
function khiDeux(texte) {
  let total = 0;
  for (let i = 0; i < 26; i++) {
    let attendu = texte.length * FREQUENCES[i] / 100;     // nb de fois où la lettre devrait apparaître
    let observe = texte.split(ALPHABET[i]).length - 1;    // nb de fois où elle apparaît vraiment
    total += (observe - attendu) ** 2 / attendu;
  }
  return total;
}

// Note un texte en combinant deux indices :
//  1. Statistique : on enlève le χ² (un texte proche du français perd peu de points)
//  2. Mots : bonus pour chaque mot français trouvé (un mot long rapporte plus)
function score(texte) {
  // On ignore le bourrage de la transposition : une même lettre répétée à la fin (XXX)
  texte = texte.replace(/(.)\1+$/, "");
  let points = -khiDeux(texte);
  for (let mot of MOTS_FRANCAIS) {
    let nb = texte.split(mot).length - 1;      // nombre d'apparitions du mot
    // Les mots de 2 lettres apparaissent souvent par hasard : bonus plus faible
    points += nb * (mot.length === 2 ? 20 : mot.length * mot.length * 10);
  }
  return points;
}

// Essaie les 25 clés (1 à 25) et garde seulement celle qui donne le meilleur score
function forceBrute(texteChiffre) {
  let meilleureCle = 1;
  let meilleurScore = -Infinity;
  for (let k = 1; k <= 25; k++) {
    let s = score(cesar(texteChiffre, -k));
    if (s > meilleurScore) {
      meilleurScore = s;
      meilleureCle = k;
    }
  }
  return { cle: meilleureCle, message: cesar(texteChiffre, -meilleureCle) };
}

function cesarChiffrer(texte, k)   { return cesar(texte, k); }
function cesarDechiffrer(texte, k) { return cesar(texte, -k); }


// ===================== SUBSTITUTION =====================
// Mélange l'alphabet au hasard pour faire une clé
function genererCle() {
  let lettres = ALPHABET.split("");
  for (let i = lettres.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [lettres[i], lettres[j]] = [lettres[j], lettres[i]];
  }
  return lettres.join("");
}

// Chiffrer : A -> cle[0], B -> cle[1]...  Déchiffrer : l'inverse
function substitution(texte, cle, chiffrer) {
  cle = cle.toUpperCase();
  if (cle.length !== 26 || new Set(cle).size !== 26) {
    throw new Error("La clé doit contenir les 26 lettres, chacune une seule fois.");
  }
  let source = chiffrer ? ALPHABET : cle;
  let cible  = chiffrer ? cle : ALPHABET;

  let resultat = "";
  for (let c of nettoyer(texte)) {
    resultat += cible[source.indexOf(c)];
  }
  return resultat;
}


// ===================== TRANSPOSITION =====================
// Ordre de lecture des colonnes : ordre alphabétique des lettres du mot-clé
// Exemple : "CLE" -> C, E, L -> colonnes [0, 2, 1]
function ordreColonnes(motCle) {
  let indices = [...Array(motCle.length).keys()];
  return indices.sort((a, b) => motCle[a].localeCompare(motCle[b]) || a - b);
}

// On écrit le message ligne par ligne (dernière ligne complétée par des X),
// puis on lit colonne par colonne
function transpositionChiffrer(texte, motCle) {
  motCle = motCle.trim().toUpperCase();
  texte = nettoyer(texte);
  let n = motCle.length;
  while (texte.length % n !== 0) texte += "X";   // bourrage
  let resultat = "";
  for (let col of ordreColonnes(motCle)) {
    for (let i = col; i < texte.length; i += n) {
      resultat += texte[i];
    }
  }
  return resultat;
}

function transpositionDechiffrer(texte, motCle) {
  motCle = motCle.trim().toUpperCase();
  texte = nettoyer(texte);   // un espace en trop décalerait toutes les lettres
  let n = motCle.length;
  let nbLignes = Math.ceil(texte.length / n);
  let reste = texte.length % n;   // nb de colonnes pleines si la dernière ligne est incomplète

  // Remplir les colonnes dans l'ordre de lecture
  let colonnes = [];
  let pos = 0;
  for (let col of ordreColonnes(motCle)) {
    let longueur = (reste === 0 || col < reste) ? nbLignes : nbLignes - 1;
    colonnes[col] = texte.slice(pos, pos + longueur);
    pos += longueur;
  }

  // Relire ligne par ligne
  let resultat = "";
  for (let ligne = 0; ligne < nbLignes; ligne++) {
    for (let col = 0; col < n; col++) {
      if (ligne < colonnes[col].length) resultat += colonnes[col][ligne];
    }
  }
  return resultat;
}


// ===================== DÉCHIFFREMENT EN PLUSIEURS COUCHES =====================
// couches : la liste des couches dans l'ORDRE DU CHIFFREMENT, par exemple
//   [{ type: "transposition", cle: "HOMARD" }, { type: "cesar" }, { type: "substitution", cle: "DGUR..." }]
// On les retire dans l'ordre inverse : la dernière appliquée est la première retirée.
function dechiffrerCouches(texte, couches, k) {
  for (let couche of [...couches].reverse()) {
    if (couche.type === "cesar")         texte = cesarDechiffrer(texte, k);
    if (couche.type === "substitution")  texte = substitution(texte, couche.cle, false);
    if (couche.type === "transposition") texte = transpositionDechiffrer(texte, couche.cle);
  }
  return texte;
}

// Clé César inconnue : pour chaque k de 1 à 25, on retire TOUTES les couches,
// puis on note le résultat. Renvoie les candidats du plus probable au moins probable.
function forceBruteCouches(texte, couches) {
  let candidats = [];
  for (let k = 1; k <= 25; k++) {
    let message = dechiffrerCouches(texte, couches, k);
    let s = score(message);
    // Si la transposition est la 1re couche appliquée, le vrai message finit par
    // les X de bourrage : bonus pour chaque X final (une mauvaise clé les change)
    if (couches[0].type === "transposition") {
      s += 10 * (message.length - message.replace(/X+$/, "").length);
    }
    candidats.push({ cle: k, message: message, score: s });
  }
  return candidats.sort((a, b) => b.score - a.score);
}


// ===================== VIGENÈRE =====================
// Convention du TP 2 : majuscules, accents retirés, mais espaces, chiffres et
// ponctuation recopiés tels quels. La clé n'avance que sur les lettres.
function sansAccents(texte) {
  return remplacerLigatures(texte).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

// sens = +1 pour chiffrer, -1 pour déchiffrer
function vigenere(texte, cle, sens) {
  cle = nettoyer(cle);
  if (cle === "") throw new Error("La clé doit contenir au moins une lettre.");
  let resultat = "";
  let j = 0;                                   // position dans la clé
  for (let c of sansAccents(texte)) {
    let i = ALPHABET.indexOf(c);
    if (i === -1) {
      resultat += c;                           // espace, chiffre, ponctuation : recopié, la clé n'avance pas
    } else {
      let decalage = ALPHABET.indexOf(cle[j % cle.length]);
      resultat += ALPHABET[(i + sens * decalage + 26) % 26];
      j++;
    }
  }
  return resultat;
}

function vigenereChiffrer(texte, cle)   { return vigenere(texte, cle, +1); }
function vigenereDechiffrer(texte, cle) { return vigenere(texte, cle, -1); }


// ===================== CASSEUR DE VIGENÈRE =====================
// 1. On garde seulement les lettres.  2. On découpe en L colonnes.
// 3. Dans chaque colonne, la lettre la plus fréquente est un E chiffré.
// 4. Lettre de clé = (lettre la plus fréquente - E) mod 26.
function casserVigenere(texte, L) {
  let lettres = nettoyer(texte);
  let cle = "";
  for (let col = 0; col < L; col++) {
    let compte = new Array(26).fill(0);
    for (let i = col; i < lettres.length; i += L) {
      compte[ALPHABET.indexOf(lettres[i])]++;
    }
    let plusFrequente = compte.indexOf(Math.max(...compte));
    let decalage = (plusFrequente - ALPHABET.indexOf("E") + 26) % 26;
    cle += ALPHABET[decalage];
  }
  return cle;
}

// Un texte trop court ne donne pas assez de lettres par colonne pour que
// "la lettre la plus fréquente = E" soit fiable. Renvoie un avertissement ou "".
const LETTRES_PAR_COLONNE_MIN = 25;

function avertissementCasseur(texte, L) {
  let lettres = nettoyer(texte).length;
  let parColonne = Math.floor(lettres / L);
  if (parColonne >= LETTRES_PAR_COLONNE_MIN) return "";
  return "Attention : texte trop court (" + lettres + " lettres, soit " + parColonne +
         " par colonne). Le résultat n'est pas fiable : il faut au moins " +
         LETTRES_PAR_COLONNE_MIN * L + " lettres pour une clé de " + L + " lettres.";
}

// Longueur inconnue : on essaie L = 2 à 10. Pour chaque L, on casse la clé,
// on déchiffre et on mesure si le texte ressemble au français (χ² par lettre).
// La bonne longueur est la plus petite qui donne un texte lisible.
function casserVigenereSansLongueur(texte) {
  let essais = [];
  for (let L = 2; L <= 10; L++) {
    let cle = casserVigenere(texte, L);
    let clair = nettoyer(vigenereDechiffrer(texte, cle));
    essais.push({ longueur: L, cle: cle, ecart: khiDeux(clair) / clair.length });
  }
  // "Lisible" : écart proche du meilleur obtenu (les multiples de la vraie
  // longueur sont aussi lisibles, d'où le choix de la plus petite)
  let meilleur = Math.min(...essais.map(e => e.ecart));
  let choisi = essais.find(e => e.ecart <= meilleur * 1.5);
  return { choisi: choisi, essais: essais };
}


// ===================== RSA JOUET (TP 3, partie A) =====================
// Aucune bibliothèque : tout est fait avec des boucles et des modulos.

// Vérifie e : aucun nombre de 2 à e ne doit diviser à la fois e et φ
function eValide(e, phi) {
  for (let i = 2; i <= e; i++) {
    if (e % i === 0 && phi % i === 0) return false;
  }
  return true;
}

// Trouve d : on essaie d = 1, 2, 3... jusqu'à (e × d) mod φ = 1
function trouverD(e, phi) {
  for (let d = 1; d < phi; d++) {
    if ((e * d) % phi === 1) return d;
  }
  throw new Error("Pas d'inverse de e modulo φ : e n'est pas premier avec φ.");
}

// Un nombre est premier si aucun entier de 2 à sa racine ne le divise
function estPremier(x) {
  if (x < 2) return false;
  for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
  return true;
}

// Au-delà, (r × m) dépasserait la précision des nombres JavaScript (2^53)
const N_MAX = 94000000;

// Fabrique les clés à partir de p, q, e
function rsaCles(p, q, e) {
  if (![p, q, e].every(Number.isInteger) || p < 2 || q < 2 || e < 2) {
    throw new Error("p, q et e doivent être des nombres entiers (au moins 2).");
  }
  if (!estPremier(p)) throw new Error("p = " + p + " n'est pas un nombre premier.");
  if (!estPremier(q)) throw new Error("q = " + q + " n'est pas un nombre premier.");
  if (p === q) throw new Error("p et q doivent être différents.");
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  if (n <= 25) throw new Error("Il faut n > 25 pour chiffrer des lettres (ici n = " + n + ").");
  if (n > N_MAX) throw new Error("n = " + n + " est trop grand pour cet outil (maximum " + N_MAX + ").");
  if (e >= phi) throw new Error("e doit être inférieur à φ = " + phi + ".");
  if (!eValide(e, phi)) throw new Error("e = " + e + " n'est pas premier avec φ = " + phi + ".");
  return { n: n, phi: phi, e: e, d: trouverD(e, phi) };
}

// m^e mod n : r = 1, puis on répète e fois r = (r × m) mod n
function puissanceMod(m, e, n) {
  let r = 1;
  for (let i = 0; i < e; i++) r = (r * m) % n;
  return r;
}

function rsaChiffrerNombre(m, e, n)   { return puissanceMod(m, e, n); }
function rsaDechiffrerNombre(c, d, n) { return puissanceMod(c, d, n); }

// Mot -> liste de nombres (A = 0 ... Z = 25), une lettre à la fois
function rsaChiffrerMot(texte, e, n) {
  return [...nettoyer(texte)].map(c => puissanceMod(ALPHABET.indexOf(c), e, n));
}

// Liste de nombres -> mot
function rsaDechiffrerMot(nombres, d, n) {
  return nombres.map(c => ALPHABET[puissanceMod(c, d, n)] || "?").join("");
}

// Lit une suite d'entiers positifs séparés par des espaces (ou , ;). Renvoie null si ce n'en est pas une.
function lireNombresRSA(texte) {
  const morceaux = texte.trim().split(/[\s,;]+/).filter(Boolean);
  if (morceaux.length === 0 || !morceaux.every(m => /^\d+$/.test(m))) return null;
  return morceaux.map(Number);
}

// Chiffre une entrée avec la clé publique (n, e).
// mode : "auto" (nombres -> nombres, sinon texte), "texte" ou "nombre".
// Renvoie { resultat, mode }.
function rsaChiffrerEntree(texte, e, n, mode) {
  const nombres = lireNombresRSA(texte);
  if (!mode || mode === "auto") mode = nombres ? "nombre" : "texte";

  if (mode === "nombre") {
    if (!nombres) throw new Error("Mode nombres : écris des entiers positifs séparés par des espaces.");
    const trop = nombres.find(m => m >= n);
    if (trop !== undefined) throw new Error("Le nombre " + trop + " doit être inférieur à n = " + n + ".");
    return { resultat: nombres.map(m => puissanceMod(m, e, n)).join(" "), mode: "nombre" };
  }

  if (/\d/.test(texte)) throw new Error("Un texte ne doit contenir que des lettres. Pour chiffrer des nombres, écris uniquement des nombres.");
  if (nettoyer(texte) === "") throw new Error("Écris un mot (lettres A à Z) ou des nombres.");
  if (n <= 25) throw new Error("Il faut n > 25 pour chiffrer des lettres.");
  return { resultat: rsaChiffrerMot(texte, e, n).join(" "), mode: "texte" };
}

// Déchiffre une suite de nombres avec la clé privée (n, d).
// auto : un seul nombre -> nombre ; plusieurs nombres qui donnent tous 0..25 -> lettres ; sinon nombres.
// Un résultat numérique n'est jamais converti en lettre sans que ce soit le mode texte (ou auto cohérent).
function rsaDechiffrerEntree(texte, d, n, mode) {
  const nombres = lireNombresRSA(texte);
  if (!nombres) throw new Error("Pour déchiffrer, écris des nombres entiers positifs séparés par des espaces.");
  const trop = nombres.find(c => c >= n);
  if (trop !== undefined) throw new Error("Le nombre " + trop + " doit être inférieur à n = " + n + ".");

  const clairs = nombres.map(c => puissanceMod(c, d, n));
  const toutesLettres = clairs.every(m => m <= 25);
  if (!mode || mode === "auto") mode = (nombres.length > 1 && toutesLettres) ? "texte" : "nombre";

  if (mode === "texte") {
    if (!toutesLettres) throw new Error("Le résultat contient un nombre supérieur à 25 : ce n'est pas une lettre. Choisis le mode Nombres.");
    return { resultat: clairs.map(m => ALPHABET[m]).join(""), mode: "texte" };
  }
  return { resultat: clairs.join(" "), mode: "nombre" };
}

// Casse RSA : on cherche p en essayant les diviseurs de n (2, 3, 4...)
function rsaCasser(n, e) {
  for (let p = 2; p * p <= n; p++) {
    if (n % p === 0) {
      const q = n / p;
      const phi = (p - 1) * (q - 1);
      return { p: p, q: q, phi: phi, d: trouverD(e, phi) };
    }
  }
  throw new Error("n est premier : impossible de le factoriser.");
}


// ===================== SHA-256 (TP 3, partie B) =====================
// On utilise la bibliothèque standard du navigateur : crypto.subtle
function versHex(buffer) {
  return [...new Uint8Array(buffer)].map(o => o.toString(16).padStart(2, "0")).join("");
}

async function sha256Octets(octets) {
  return versHex(await crypto.subtle.digest("SHA-256", octets));
}

function sha256Texte(texte) {
  return sha256Octets(new TextEncoder().encode(texte));
}

async function sha256Fichier(fichier) {
  return sha256Octets(await fichier.arrayBuffer());
}

// Compare deux fichiers sur leur CONTENU (octets), jamais sur leur nom.
// Chaque fichier est lu une seule fois ; on hache ces octets, puis on compare les deux empreintes.
// Si elles diffèrent, on indique aussi les tailles et la position du premier octet différent.
async function comparerFichiers(fichier1, fichier2) {
  const [buf1, buf2] = await Promise.all([fichier1.arrayBuffer(), fichier2.arrayBuffer()]);
  const [h1, h2] = await Promise.all([sha256Octets(buf1), sha256Octets(buf2)]);
  const o1 = new Uint8Array(buf1), o2 = new Uint8Array(buf2);

  let difference = -1;   // position (à partir de 1) du premier octet différent
  if (h1 !== h2) {
    const min = Math.min(o1.length, o2.length);
    difference = min + 1;   // si l'un est le début de l'autre : la différence commence après
    for (let i = 0; i < min; i++) {
      if (o1[i] !== o2[i]) { difference = i + 1; break; }
    }
  }
  return { h1: h1, h2: h2, identiques: h1 === h2, taille1: o1.length, taille2: o2.length, difference: difference };
}

// Bonus : essaie AAAA, AAAB... ZZZZ et garde le mot de passe qui a la bonne empreinte.
// Par paquets de 4000 pour ne pas bloquer la page ; rapport(pourcentage) met à jour l'affichage.
async function casserMotDePasse(empreinte, rapport) {
  empreinte = empreinte.trim().toLowerCase();
  const encodeur = new TextEncoder();
  const total = 26 ** 4;
  const mot = (i) => ALPHABET[Math.floor(i / 17576)] + ALPHABET[Math.floor(i / 676) % 26] +
                     ALPHABET[Math.floor(i / 26) % 26] + ALPHABET[i % 26];
  for (let debut = 0; debut < total; debut += 4000) {
    const fin = Math.min(debut + 4000, total);
    const mots = [];
    for (let i = debut; i < fin; i++) mots.push(mot(i));
    const hashs = await Promise.all(mots.map(m => sha256Octets(encodeur.encode(m))));
    const trouve = hashs.indexOf(empreinte);
    if (trouve !== -1) return mots[trouve];
    if (rapport) rapport(Math.round(fin * 100 / total));
  }
  return null;
}

