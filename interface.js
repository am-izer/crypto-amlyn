// Affichage : relie les boutons de la page aux fonctions de script.js

const $ = (id) => document.getElementById(id);

function afficher(id, texte, info = "") {
  $(id).textContent = texte;
  $(id).classList.remove("vide", "erreur");
  $(id.replace("Resultat", "Info")).textContent = info;
}

function afficherErreur(id, message) {
  $(id).textContent = message;
  $(id).classList.remove("vide");
  $(id).classList.add("erreur");
  $(id.replace("Resultat", "Info")).textContent = "";
}

// Si le message est vide, on le dit au lieu d'afficher un résultat vide
function messageVide(idTexte, idResultat) {
  if (nettoyer($(idTexte).value) === "") {
    afficherErreur(idResultat, "Écris d'abord un message contenant au moins une lettre.");
    return true;
  }
  return false;
}


// ---------- Onglets ----------
document.querySelectorAll(".onglet").forEach((onglet) => {
  onglet.addEventListener("click", () => {
    document.querySelectorAll(".onglet, .panneau").forEach((el) => el.classList.remove("actif"));
    onglet.classList.add("actif");
    $(onglet.dataset.panneau).classList.add("actif");
    // La remarque ne concerne que les techniques du TP 1 (Vigenère garde la ponctuation)
    $("remarque").hidden = ["vigenere", "rsa", "sha"].includes(onglet.dataset.panneau);
  });
});


// ---------- Copier ----------
document.querySelectorAll(".copier").forEach((bouton) => {
  bouton.addEventListener("click", () => {
    const cible = $(bouton.dataset.cible);
    if (cible.classList.contains("vide") || cible.classList.contains("erreur")) return;
    navigator.clipboard.writeText(cible.textContent);
    bouton.textContent = "Copié";
    setTimeout(() => (bouton.textContent = "Copier"), 1500);
  });
});


// ---------- Roue de César ----------
// Anneau extérieur : alphabet clair. Anneau intérieur : alphabet chiffré, tourné de k lettres.
function dessinerRoue() {
  const svg = $("roue");
  const ns = "http://www.w3.org/2000/svg";
  const el = (nom, attributs) => {
    const e = document.createElementNS(ns, nom);
    for (const a in attributs) e.setAttribute(a, attributs[a]);
    return e;
  };

  svg.append(el("circle", { r: 108, class: "anneau-ext" }));
  svg.append(el("circle", { r: 82, class: "anneau-int" }));
  svg.append(el("circle", { r: 56, class: "centre" }));

  const ext = el("g", { class: "ext" });
  const int = el("g", { class: "int", id: "anneauInterieur" });
  for (let i = 0; i < 26; i++) {
    const angle = (i * 360) / 26;
    const lettreExt = el("text", { transform: `rotate(${angle}) translate(0 -95) rotate(${-angle})` });
    lettreExt.textContent = ALPHABET[i];
    ext.append(lettreExt);
    const lettreInt = el("text", { transform: `rotate(${angle}) translate(0 -69) rotate(${-angle})` });
    lettreInt.textContent = ALPHABET[i];
    int.append(lettreInt);
  }
  svg.append(ext, int);
  svg.append(el("path", { d: "M -5 -110 L 5 -110 L 0 -101 Z", class: "repere" }));

  const cle = el("text", { class: "cle-centre", id: "roueCle", y: 1 });
  svg.append(cle);
}

function tournerRoue(k) {
  // Sous le A extérieur doit apparaître la lettre chiffrée de A, donc on tourne de -k lettres
  $("anneauInterieur").style.transform = `rotate(${(-k * 360) / 26}deg)`;
  $("roueCle").textContent = k;
  $("cesarCleValeur").textContent = k;
  $("cesarCle").value = k;
}

dessinerRoue();
tournerRoue(3);


// ---------- César ----------
$("cesarCle").addEventListener("input", (e) => tournerRoue(+e.target.value));

$("cesarChiffrer").addEventListener("click", () => {
  if (messageVide("cesarTexte", "cesarResultat")) return;
  const k = +$("cesarCle").value;
  afficher("cesarResultat", cesarChiffrer($("cesarTexte").value, k), "Chiffré avec la clé " + k);
});

$("cesarDechiffrer").addEventListener("click", () => {
  if (messageVide("cesarTexte", "cesarResultat")) return;
  const k = +$("cesarCle").value;
  afficher("cesarResultat", cesarDechiffrer($("cesarTexte").value, k), "Déchiffré avec la clé " + k);
});

$("cesarBrute").addEventListener("click", () => {
  if (messageVide("cesarTexte", "cesarResultat")) return;
  const r = forceBrute($("cesarTexte").value);
  tournerRoue(r.cle);
  afficher("cesarResultat", r.message, "Clé trouvée : " + r.cle);
});


// ---------- Substitution ----------
function afficherBande() {
  const cle = $("subCle").value.toUpperCase();
  $("subBande").innerHTML = "";
  for (let i = 0; i < 26; i++) {
    const case_ = document.createElement("div");
    case_.innerHTML = `${ALPHABET[i]}<span>${cle[i] || "·"}</span>`;
    $("subBande").append(case_);
  }
}

function lancerSubstitution(chiffrer) {
  if (messageVide("subTexte", "subResultat")) return;
  try {
    const r = substitution($("subTexte").value, $("subCle").value, chiffrer);
    afficher("subResultat", r, chiffrer ? "Chiffré" : "Déchiffré");
  } catch (erreur) {
    afficherErreur("subResultat", erreur.message);
  }
}

$("subGenerer").addEventListener("click", () => {
  $("subCle").value = genererCle();
  afficherBande();
});
$("subCle").addEventListener("input", afficherBande);
$("subChiffrer").addEventListener("click", () => lancerSubstitution(true));
$("subDechiffrer").addEventListener("click", () => lancerSubstitution(false));

$("subCle").value = genererCle();
afficherBande();


// ---------- Transposition ----------
// Dessine la grille : le mot-clé en en-tête (avec son rang de lecture), le message en lignes
function afficherGrille(message, motCle) {
  const texte = nettoyer(message);
  const cle = motCle.trim().toUpperCase();
  const ordre = ordreColonnes(cle);
  const rang = [];
  ordre.forEach((col, i) => (rang[col] = i + 1));

  let html = "<table class='grille'><tr>";
  for (let c = 0; c < cle.length; c++) html += `<th>${cle[c]}<small>${rang[c]}</small></th>`;
  html += "</tr>";
  for (let i = 0; i < texte.length; i += cle.length) {
    html += "<tr>";
    for (let c = 0; c < cle.length; c++) html += `<td>${texte[i + c] || ""}</td>`;
    html += "</tr>";
  }
  $("trGrille").innerHTML = html + "</table>";
}

function cleValide() {
  if (!/^[A-Za-z]+$/.test($("trCle").value.trim())) {
    afficherErreur("trResultat", "Le mot-clé doit contenir uniquement des lettres, sans accents.");
    $("trGrille").innerHTML = "";
    return false;
  }
  return true;
}

$("trChiffrer").addEventListener("click", () => {
  if (messageVide("trTexte", "trResultat") || !cleValide()) return;
  const message = $("trTexte").value;
  afficher("trResultat", transpositionChiffrer(message, $("trCle").value), "Chiffré : lecture des colonnes dans l'ordre 1, 2, 3…");
  afficherGrille(message, $("trCle").value);
});

$("trDechiffrer").addEventListener("click", () => {
  if (messageVide("trTexte", "trResultat") || !cleValide()) return;
  const clair = transpositionDechiffrer($("trTexte").value, $("trCle").value);
  afficher("trResultat", clair, "Déchiffré");
  afficherGrille(clair, $("trCle").value);
});


// ---------- Multi-couches ----------
const TYPES = { cesar: "César", substitution: "Substitution", transposition: "Transposition" };
const DEFAUT = ["transposition", "cesar", "substitution"];   // ordre du binôme 32

["mcCouche1", "mcCouche2", "mcCouche3"].forEach((id, i) => {
  for (const type in TYPES) {
    const option = new Option(TYPES[type], type);
    $(id).append(option);
  }
  $(id).value = DEFAUT[i];
});

$("mcDechiffrer").addEventListener("click", () => {
  $("mcFlag").textContent = "";
  $("mcCandidats").hidden = true;
  if (messageVide("mcTexte", "mcResultat")) return;

  const types = ["mcCouche1", "mcCouche2", "mcCouche3"].map((id) => $(id).value);
  if (new Set(types).size !== 3) {
    afficherErreur("mcResultat", "Chaque technique doit apparaître une seule fois dans l'ordre.");
    return;
  }
  if (!/^[A-Za-z]+$/.test($("mcCleTr").value.trim())) {
    afficherErreur("mcResultat", "Le mot-clé de transposition doit contenir uniquement des lettres.");
    return;
  }

  const couches = types.map((type) => ({
    type: type,
    cle: type === "substitution" ? $("mcCleSub").value : $("mcCleTr").value,
  }));

  try {
    const k = $("mcCleCesar").value;
    let message, info;

    if (k === "") {
      // Clé inconnue : force brute sur les 25 clés
      const candidats = forceBruteCouches($("mcTexte").value, couches);
      message = candidats[0].message;
      info = "Clé César trouvée par force brute : " + candidats[0].cle;
      tournerRoue(candidats[0].cle);

      $("mcListe").innerHTML = candidats.slice(1)
        .map((c) => `<li>k = ${String(c.cle).padStart(2)} · ${c.message}</li>`).join("");
      $("mcCandidats").hidden = false;
    } else {
      message = dechiffrerCouches($("mcTexte").value, couches, +k);
      info = "Déchiffré avec la clé César " + k;
    }

    afficher("mcResultat", message, info);
    $("mcFlag").textContent = "Flag : BSD{" + message.slice(0, 8) + "}";
  } catch (erreur) {
    afficherErreur("mcResultat", erreur.message);
  }
});


// ---------- Vigenère ----------
function lancerVigenere(chiffrer) {
  if (messageVide("vigTexte", "vigResultat")) return;
  $("vigEssais").hidden = true;
  try {
    const cle = $("vigCle").value;
    const r = chiffrer ? vigenereChiffrer($("vigTexte").value, cle) : vigenereDechiffrer($("vigTexte").value, cle);
    afficher("vigResultat", r, (chiffrer ? "Chiffré" : "Déchiffré") + " avec la clé " + nettoyer(cle));
  } catch (erreur) {
    afficherErreur("vigResultat", erreur.message);
  }
}

$("vigChiffrer").addEventListener("click", () => lancerVigenere(true));
$("vigDechiffrer").addEventListener("click", () => lancerVigenere(false));

$("vigCasser").addEventListener("click", () => {
  $("vigEssais").hidden = true;
  if (messageVide("vigTexte", "vigResultat")) return;
  const texte = $("vigTexte").value;
  const L = $("vigLongueur").value;
  let cle, info;

  if (L === "") {
    const r = casserVigenereSansLongueur(texte);
    cle = r.choisi.cle;
    info = "Longueur trouvée : " + r.choisi.longueur + " · clé trouvée : " + cle;
    $("vigListe").innerHTML = r.essais
      .map((e) => `<li>L = ${String(e.longueur).padStart(2)} · ${e.cle.padEnd(10)} · écart ${e.ecart.toFixed(2)}</li>`).join("");
    $("vigEssais").hidden = false;
  } else {
    cle = casserVigenere(texte, +L);
    info = "Clé trouvée : " + cle;
  }

  $("vigCle").value = cle;
  afficher("vigResultat", vigenereDechiffrer(texte, cle), info);

  // Avertissement si le texte est trop court pour que le casseur soit fiable
  const longueur = L === "" ? casserVigenereSansLongueur(texte).choisi.longueur : +L;
  const alerte = avertissementCasseur(texte, longueur);
  if (alerte) $("vigInfo").textContent = info + " — " + alerte;
});


// ---------- RSA ----------
// Lit un champ de clé : entier positif obligatoire, sinon null
function lireCle(id) {
  const v = $(id).value.trim();
  return /^\d+$/.test(v) && +v > 0 ? +v : null;
}

const texteRSAVide = () => $("rsaTexte").value.trim() === "";
const NOMS_MODE = { nombre: "nombres", texte: "texte" };

$("rsaGenerer").addEventListener("click", () => {
  try {
    const c = rsaCles(+$("rsaP").value, +$("rsaQ").value, +$("rsaE").value);
    $("rsaN").value = c.n; $("rsaEc").value = c.e; $("rsaD").value = c.d;
    afficher("rsaResultat", "n = " + c.n + "\nφ = " + c.phi + "\nd = " + c.d,
      "Clé publique (" + c.n + ", " + c.e + ") · clé privée (" + c.n + ", " + c.d + ")");
    $("rsaResultat").style.whiteSpace = "pre-wrap";
  } catch (erreur) {
    afficherErreur("rsaResultat", erreur.message);
  }
});

$("rsaChiffrer").addEventListener("click", () => {
  const n = lireCle("rsaN"), e = lireCle("rsaEc");
  if (!n || !e) return afficherErreur("rsaResultat", "Renseigne n et e (clé publique) : entiers positifs, ou fabrique les clés.");
  if (texteRSAVide()) return afficherErreur("rsaResultat", "Écris un mot (BSD) ou un nombre (65).");
  try {
    const r = rsaChiffrerEntree($("rsaTexte").value, e, n, "auto");
    $("rsaResultat").style.whiteSpace = "";
    afficher("rsaResultat", r.resultat, "Chiffré (" + NOMS_MODE[r.mode] + ") avec (n = " + n + ", e = " + e + ")");
  } catch (erreur) {
    afficherErreur("rsaResultat", erreur.message);
  }
});

$("rsaDechiffrer").addEventListener("click", () => {
  const n = lireCle("rsaN"), d = lireCle("rsaD");
  if (!n || !d) return afficherErreur("rsaResultat", "Renseigne n et d (clé privée) : entiers positifs, ou fabrique les clés.");
  if (texteRSAVide()) return afficherErreur("rsaResultat", "Écris un nombre (2790) ou des nombres séparés par des espaces (1 2 27).");
  try {
    const r = rsaDechiffrerEntree($("rsaTexte").value, d, n, "auto");
    $("rsaResultat").style.whiteSpace = "";
    afficher("rsaResultat", r.resultat, "Déchiffré (" + NOMS_MODE[r.mode] + ") avec (n = " + n + ", d = " + d + ")");
  } catch (erreur) {
    afficherErreur("rsaResultat", erreur.message);
  }
});

$("rsaCasser").addEventListener("click", () => {
  const n = lireCle("rsaN"), e = lireCle("rsaEc");
  if (!n || !e) return afficherErreur("rsaResultat", "Renseigne n et e (clé publique) : entiers positifs.");
  if (texteRSAVide()) return afficherErreur("rsaResultat", "Écris le message chiffré : des nombres séparés par des espaces.");
  try {
    const r = rsaCasser(n, e);
    $("rsaD").value = r.d;
    const m = rsaDechiffrerEntree($("rsaTexte").value, r.d, n, "auto");
    $("rsaResultat").style.whiteSpace = "";
    afficher("rsaResultat", m.resultat);   // uniquement le résultat retrouvé
  } catch (erreur) {
    afficherErreur("rsaResultat", erreur.message);
  }
});


// ---------- SHA-256 ----------
$("shaHacher").addEventListener("click", async () => {
  // Ici le texte est haché tel quel (pas de nettoyage), même vide
  $("shaResultat").style.whiteSpace = "";
  afficher("shaResultat", await sha256Texte($("shaTexte").value), "SHA-256 du texte (" + $("shaTexte").value.length + " caractères)");
  $("shaResultat").style.wordBreak = "break-all";
});

$("shaHacherFichier").addEventListener("click", async () => {
  const f = $("shaFichier1").files[0];
  if (!f) return afficherErreur("shaResultat", "Choisis d'abord le fichier 1.");
  $("shaResultat").style.whiteSpace = "";
  afficher("shaResultat", await sha256Fichier(f), "SHA-256 de " + f.name);
});

$("shaComparer").addEventListener("click", async () => {
  const f1 = $("shaFichier1").files[0], f2 = $("shaFichier2").files[0];
  if (!f1 || !f2) return afficherErreur("shaResultat", "Choisis les deux fichiers.");
  try {
    // Comparaison sur le contenu (octets) : les noms ne servent qu'à l'affichage
    const r = await comparerFichiers(f1, f2);
    $("shaResultat").style.whiteSpace = "pre-wrap";
    $("shaResultat").style.wordBreak = "break-all";
    let info = f1.name + " (" + r.taille1 + " octets) · " + f2.name + " (" + r.taille2 + " octets)";
    if (!r.identiques) info += " · premier octet différent : n° " + r.difference;
    afficher("shaResultat",
      (r.identiques ? "Identiques (mêmes octets)" : "Modifiés (empreintes différentes)") +
      "\nFichier 1 : " + r.h1 + "\nFichier 2 : " + r.h2, info);
  } catch (erreur) {
    afficherErreur("shaResultat", "Lecture impossible : " + erreur.message);
  }
});

$("shaForce").addEventListener("click", async () => {
  const empreinte = $("shaEmpreinte").value.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(empreinte)) return afficherErreur("shaResultat", "L'empreinte doit faire 64 caractères hexadécimaux.");
  $("shaForce").disabled = true;
  const mot = await casserMotDePasse(empreinte, (p) => ($("shaInfo").textContent = "Recherche… " + p + " %"));
  $("shaForce").disabled = false;
  if (mot) afficher("shaResultat", mot);
  else afficherErreur("shaResultat", "Aucun mot de 4 lettres majuscules ne correspond.");
});


// Résultats vides au départ
document.querySelectorAll(".resultat").forEach((r) => r.classList.add("vide"));
