"""TP « L'interro a fuité » - Team 32.

Usage :
    python enquete.py trace.png empreintes/
Le dossier `empreintes/` contient une image par suspect, nommée avec sa clé,
par exemple : NOISETTE.png (un nom du type team07_NOISETTE.png marche aussi).
"""
import sys
import glob
import os
import cv2

SEUIL = 0.60

MESSAGE = """HMKKM PYUGCKX MELMF NRKNLTXQ. BFFULRI, XC
THCALFXC E'TDLTX DGVG DZWI. XC THLP PWF
YLUMCRMZC."""


def score(trace, empreinte, details=False):
    """Programme de score du sujet (inchangé). details=True renvoie aussi angle et position."""
    t = cv2.resize(trace, None, fx=0.5, fy=0.5)
    e = cv2.resize(empreinte, None, fx=0.5, fy=0.5)
    h, w = t.shape
    meilleur = -1
    info = None
    for angle in range(-60, 61, 3):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1)
        r = cv2.warpAffine(t, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
        centre = r[h // 4:3 * h // 4, w // 4:3 * w // 4]
        res = cv2.matchTemplate(e, centre, cv2.TM_CCOEFF_NORMED)
        if res.max() > meilleur:
            meilleur = res.max()
            _, _, _, pos = cv2.minMaxLoc(res)
            info = (angle, pos, centre.shape)
    return (meilleur, info) if details else meilleur


def vigenere_dechiffrer(texte, cle):
    """Les non-lettres (espaces, retours à la ligne, ponctuation) sont recopiés,
    la clé n'avance que sur les lettres."""
    cle = cle.upper()
    sortie, j = [], 0
    for c in texte:
        if "A" <= c <= "Z":
            k = ord(cle[j % len(cle)]) - 65
            sortie.append(chr((ord(c) - 65 - k) % 26 + 65))
            j += 1
        else:
            sortie.append(c)
    return "".join(sortie)


def extraire_code(phrase):
    plat = " ".join(phrase.split())
    if "LE CODE EST" in plat:
        return plat.split("LE CODE EST")[-1].strip(" .")
    return None


def annoter(empreinte_path, trace, info, sortie):
    """Bonus : rectangle rouge là où le centre de la trace a été pris sur l'empreinte."""
    angle, (x, y), (hc, wc) = info
    img = cv2.imread(empreinte_path)
    img = cv2.resize(img, None, fx=0.5, fy=0.5)
    cv2.rectangle(img, (x, y), (x + wc, y + hc), (0, 0, 255), 2)
    cv2.putText(img, f"trace tournee de {angle} deg", (5, 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 1)
    img = cv2.resize(img, None, fx=2, fy=2)
    cv2.imwrite(sortie, img)


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    trace = cv2.imread(sys.argv[1], 0)
    fichiers = sorted(glob.glob(os.path.join(sys.argv[2], "*.png")) +
                      glob.glob(os.path.join(sys.argv[2], "*.jpg")))
    resultats = []
    for f in fichiers:
        e = cv2.imread(f, 0)
        s, info = score(trace, e, details=True)
        nom = os.path.splitext(os.path.basename(f))[0]
        resultats.append((s, nom, f, info))
    resultats.sort(reverse=True)

    print(f"{'Suspect':30} {'Score':>7}  Verdict (seuil {SEUIL})")
    for s, nom, _, _ in resultats:
        print(f"{nom:30} {s:7.3f}  {'COUPABLE' if s > SEUIL else '-'}")

    if not resultats or resultats[0][0] <= SEUIL:
        print("\nAucun score > 0,60 : réponse = INCONNU")
        return
    s, nom, f, info = resultats[0]
    cle = nom.split("_")[-1].upper()
    print(f"\nCoupable : {nom} (score {s:.3f}), clé = {cle}")
    if len(resultats) > 1:
        print(f"Faux jumeau (2e score) : {resultats[1][1]} = {resultats[1][0]:.3f}")
    clair = vigenere_dechiffrer(MESSAGE, cle)
    print("\nMessage déchiffré :\n" + clair)
    print("\nCode :", extraire_code(clair))
    annoter(f, trace, info, "coupable_annote.png")
    print("Image annotée : coupable_annote.png")


if __name__ == "__main__":
    main()
