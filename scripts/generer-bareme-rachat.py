#!/usr/bin/env python3
"""Régénère `src/data/bareme-rachat-2026.ts` depuis la circulaire Cnav officielle.

    python3 scripts/generer-bareme-rachat.py

Le barème du versement pour la retraite n'est publié que sous forme de tableau,
en annexe d'une circulaire PDF. Ce script l'ingère et produit le module
TypeScript à l'identique : à circulaire inchangée, sortie inchangée. C'est ce
qui rend le chiffre vérifiable — n'importe qui peut relancer le script et
comparer au fichier commité.

Dépendance : pdfplumber (`pip install pdfplumber`).
"""
from __future__ import annotations

import re
import sys
import urllib.request
from pathlib import Path

import pdfplumber

CIRCULAIRE_URL = (
    "https://legislation.lassuranceretraite.fr/Pdf/circulaire_cnav_2026_04_05022026.pdf"
)
CIRCULAIRE_REF = "Circulaire Cnav n° 2026-04 du 5 février 2026"
ANNEE = 2026
SORTIE = Path(__file__).resolve().parent.parent / "src" / "data" / "bareme-rachat-2026.ts"

# « 20 ans 1 055 € 3,80 % 1 407 € 1 564 € 5,63 % 2 085 € »
#   âge      ── taux seul ──────────    ── taux et durée ─────────
LIGNE = re.compile(
    r"^(?P<age>\d{2}) ans\s+"
    r"(?P<ts_bas>[\d\s]+) €\s+(?P<ts_pct>[\d,]+) %\s+(?P<ts_haut>[\d\s]+) €\s+"
    r"(?P<td_bas>[\d\s]+) €\s+(?P<td_pct>[\d,]+) %\s+(?P<td_haut>[\d\s]+) €\s*$"
)

# Le barème lui-même est gelé depuis 2013 (arrêté du 21 octobre 2012) : seules
# les tranches de revenus suivent le plafond de la sécurité sociale. Les
# montants forfaitaires sont donc le pourcentage appliqué au plafond de 2013 —
# c'est ce que vérifie `verifier_structure`, et c'est l'origine de l'anomalie de
# la tranche intermédiaire documentée dans le README.
PASS_2013 = 37_032


def euro(txt: str) -> int:
    return int(txt.replace(" ", "").replace(" ", ""))


def pourcent(txt: str) -> float:
    return float(txt.replace(",", "."))


def telecharger() -> bytes:
    req = urllib.request.Request(
        CIRCULAIRE_URL,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/126 Safari/537.36"
            )
        },
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def extraire(pdf_path: Path) -> list[dict]:
    lignes: list[dict] = []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            for ligne in (page.extract_text() or "").splitlines():
                m = LIGNE.match(ligne.strip())
                if not m:
                    continue
                lignes.append(
                    {
                        "age": int(m["age"]),
                        "tauxSeul": {
                            "bas": euro(m["ts_bas"]),
                            "pourcentage": pourcent(m["ts_pct"]),
                            "haut": euro(m["ts_haut"]),
                        },
                        "tauxEtDuree": {
                            "bas": euro(m["td_bas"]),
                            "pourcentage": pourcent(m["td_pct"]),
                            "haut": euro(m["td_haut"]),
                        },
                    }
                )
    lignes.sort(key=lambda l: l["age"])
    return lignes


# Le pourcentage n'est publié qu'à deux décimales : une demi-unité de la
# dernière décimale (0,005 point) vaut déjà 0,00005 × 37 032 ≈ 1,85 € sur le
# forfait haut, auxquels s'ajoute l'arrondi à l'euro du montant lui-même. Un
# écart résiduel inférieur à 3 € est donc de l'affichage, pas de la structure.
# Constaté sur la circulaire 2026 : 2,07 € au pire, soit 0,128 %.
TOLERANCE_ARRONDI = 3.0


def verifier_structure(lignes: list[dict]) -> None:
    """Le forfait bas vaut pourcentage × 75 % du PASS 2013, le forfait haut
    pourcentage × PASS 2013, aux arrondis d'affichage près. Si la Cnav dégèle un
    jour le barème, cette vérification saute et le script refuse de générer en
    silence."""
    for l in lignes:
        for option in ("tauxSeul", "tauxEtDuree"):
            p = l[option]["pourcentage"] / 100
            for attendu, reel, quoi in (
                (p * 0.75 * PASS_2013, l[option]["bas"], "bas"),
                (p * PASS_2013, l[option]["haut"], "haut"),
            ):
                if abs(attendu - reel) > TOLERANCE_ARRONDI:
                    raise SystemExit(
                        f"structure inattendue à {l['age']} ans ({option}, {quoi}) : "
                        f"{reel} € contre {attendu:.2f} € attendus depuis le PASS 2013. "
                        "Le barème a peut-être été dégelé — vérifier la circulaire."
                    )


def rendre(lignes: list[dict]) -> str:
    ages = [l["age"] for l in lignes]
    corps = "\n".join(
        "  {{ age: {age}, tauxSeul: {{ bas: {tsb}, pourcentage: {tsp}, haut: {tsh} }},"
        " tauxEtDuree: {{ bas: {tdb}, pourcentage: {tdp}, haut: {tdh} }} }},".format(
            age=l["age"],
            tsb=l["tauxSeul"]["bas"],
            tsp=l["tauxSeul"]["pourcentage"],
            tsh=l["tauxSeul"]["haut"],
            tdb=l["tauxEtDuree"]["bas"],
            tdp=l["tauxEtDuree"]["pourcentage"],
            tdh=l["tauxEtDuree"]["haut"],
        )
        for l in lignes
    )
    return f'''// Généré par scripts/generer-bareme-rachat.py — NE PAS MODIFIER À LA MAIN.
//
// Source : {CIRCULAIRE_REF}
// {CIRCULAIRE_URL}
//
// Barème du versement pour la retraite (VPLR) applicable aux demandes déposées
// en {ANNEE}, pour UN trimestre. Établi par l'arrêté du 21 octobre 2012 pour
// l'année 2013, il demeure applicable depuis : seules les tranches de
// salaires/revenus, exprimées en fraction du plafond de la sécurité sociale,
// évoluent chaque année.
//
// `bas`  : montant forfaitaire si le revenu annuel moyen n'excède pas 75 % du PASS.
// `pourcentage` : part du revenu si celui-ci est compris entre 75 % et 100 % du PASS.
// `haut` : montant forfaitaire si le revenu excède le PASS.

export interface CoutOption {{
  /** Forfait applicable sous 75 % du PASS (€). */
  bas: number;
  /** Pourcentage du revenu applicable entre 75 % et 100 % du PASS. */
  pourcentage: number;
  /** Forfait applicable au-delà du PASS (€). */
  haut: number;
}}

export interface LigneBareme {{
  /** Âge de l'assuré à la date de la demande. */
  age: number;
  /** Option « taux seul » : agit sur la décote uniquement. */
  tauxSeul: CoutOption;
  /** Option « taux et durée d'assurance » : décote + durée d'assurance. */
  tauxEtDuree: CoutOption;
}}

export const BAREME_RACHAT_{ANNEE}: readonly LigneBareme[] = [
{corps}
];

/** Âge minimum et âge maximum couverts par le barème (art. D. 351-8 CSS). */
export const AGE_MIN = {min(ages)};
export const AGE_MAX = {max(ages)};

/** Plafond de la sécurité sociale sur lequel le barème a été figé en 2013. */
export const PASS_2013 = {PASS_2013};

export const SOURCE_BAREME = {{
  reference: "{CIRCULAIRE_REF}",
  url: "{CIRCULAIRE_URL}",
}} as const;
'''


def main() -> None:
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if cache and cache.exists():
        pdf_path = cache
    else:
        pdf_path = Path("/tmp/circulaire_cnav_2026_04.pdf")
        pdf_path.write_bytes(telecharger())

    lignes = extraire(pdf_path)
    if len(lignes) != 47:
        raise SystemExit(
            f"{len(lignes)} lignes extraites, 47 attendues (20 à 66 ans). "
            "Le format de la circulaire a peut-être changé."
        )
    verifier_structure(lignes)
    SORTIE.write_text(rendre(lignes), encoding="utf8")
    print(f"{len(lignes)} lignes écrites dans {SORTIE.relative_to(SORTIE.parent.parent.parent)}")


if __name__ == "__main__":
    main()
