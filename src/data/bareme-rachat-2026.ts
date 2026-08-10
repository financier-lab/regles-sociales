// Généré par scripts/generer-bareme-rachat.py — NE PAS MODIFIER À LA MAIN.
//
// Source : Circulaire Cnav n° 2026-04 du 5 février 2026
// https://legislation.lassuranceretraite.fr/Pdf/circulaire_cnav_2026_04_05022026.pdf
//
// Barème du versement pour la retraite (VPLR) applicable aux demandes déposées
// en 2026, pour UN trimestre. Établi par l'arrêté du 21 octobre 2012 pour
// l'année 2013, il demeure applicable depuis : seules les tranches de
// salaires/revenus, exprimées en fraction du plafond de la sécurité sociale,
// évoluent chaque année.
//
// `bas`  : montant forfaitaire si le revenu annuel moyen n'excède pas 75 % du PASS.
// `pourcentage` : part du revenu si celui-ci est compris entre 75 % et 100 % du PASS.
// `haut` : montant forfaitaire si le revenu excède le PASS.

export interface CoutOption {
  /** Forfait applicable sous 75 % du PASS (€). */
  bas: number;
  /** Pourcentage du revenu applicable entre 75 % et 100 % du PASS. */
  pourcentage: number;
  /** Forfait applicable au-delà du PASS (€). */
  haut: number;
}

export interface LigneBareme {
  /** Âge de l'assuré à la date de la demande. */
  age: number;
  /** Option « taux seul » : agit sur la décote uniquement. */
  tauxSeul: CoutOption;
  /** Option « taux et durée d'assurance » : décote + durée d'assurance. */
  tauxEtDuree: CoutOption;
}

export const BAREME_RACHAT_2026: readonly LigneBareme[] = [
  { age: 20, tauxSeul: { bas: 1055, pourcentage: 3.8, haut: 1407 }, tauxEtDuree: { bas: 1564, pourcentage: 5.63, haut: 2085 } },
  { age: 21, tauxSeul: { bas: 1076, pourcentage: 3.87, haut: 1434 }, tauxEtDuree: { bas: 1594, pourcentage: 5.74, haut: 2126 } },
  { age: 22, tauxSeul: { bas: 1097, pourcentage: 3.95, haut: 1462 }, tauxEtDuree: { bas: 1625, pourcentage: 5.85, haut: 2167 } },
  { age: 23, tauxSeul: { bas: 1118, pourcentage: 4.03, haut: 1491 }, tauxEtDuree: { bas: 1657, pourcentage: 5.96, haut: 2209 } },
  { age: 24, tauxSeul: { bas: 1168, pourcentage: 4.2, haut: 1557 }, tauxEtDuree: { bas: 1731, pourcentage: 6.23, haut: 2308 } },
  { age: 25, tauxSeul: { bas: 1219, pourcentage: 4.39, haut: 1625 }, tauxEtDuree: { bas: 1806, pourcentage: 6.5, haut: 2408 } },
  { age: 26, tauxSeul: { bas: 1271, pourcentage: 4.58, haut: 1694 }, tauxEtDuree: { bas: 1883, pourcentage: 6.78, haut: 2511 } },
  { age: 27, tauxSeul: { bas: 1324, pourcentage: 4.77, haut: 1765 }, tauxEtDuree: { bas: 1961, pourcentage: 7.06, haut: 2615 } },
  { age: 28, tauxSeul: { bas: 1377, pourcentage: 4.96, haut: 1836 }, tauxEtDuree: { bas: 2041, pourcentage: 7.35, haut: 2721 } },
  { age: 29, tauxSeul: { bas: 1432, pourcentage: 5.16, haut: 1909 }, tauxEtDuree: { bas: 2122, pourcentage: 7.64, haut: 2829 } },
  { age: 30, tauxSeul: { bas: 1487, pourcentage: 5.35, haut: 1983 }, tauxEtDuree: { bas: 2204, pourcentage: 7.93, haut: 2938 } },
  { age: 31, tauxSeul: { bas: 1543, pourcentage: 5.55, haut: 2057 }, tauxEtDuree: { bas: 2286, pourcentage: 8.23, haut: 3048 } },
  { age: 32, tauxSeul: { bas: 1599, pourcentage: 5.76, haut: 2132 }, tauxEtDuree: { bas: 2370, pourcentage: 8.53, haut: 3160 } },
  { age: 33, tauxSeul: { bas: 1656, pourcentage: 5.96, haut: 2208 }, tauxEtDuree: { bas: 2454, pourcentage: 8.84, haut: 3272 } },
  { age: 34, tauxSeul: { bas: 1713, pourcentage: 6.17, haut: 2284 }, tauxEtDuree: { bas: 2539, pourcentage: 9.14, haut: 3385 } },
  { age: 35, tauxSeul: { bas: 1771, pourcentage: 6.38, haut: 2361 }, tauxEtDuree: { bas: 2624, pourcentage: 9.45, haut: 3499 } },
  { age: 36, tauxSeul: { bas: 1828, pourcentage: 6.58, haut: 2438 }, tauxEtDuree: { bas: 2709, pourcentage: 9.76, haut: 3613 } },
  { age: 37, tauxSeul: { bas: 1886, pourcentage: 6.79, haut: 2515 }, tauxEtDuree: { bas: 2795, pourcentage: 10.06, haut: 3727 } },
  { age: 38, tauxSeul: { bas: 1945, pourcentage: 7.0, haut: 2593 }, tauxEtDuree: { bas: 2882, pourcentage: 10.38, haut: 3843 } },
  { age: 39, tauxSeul: { bas: 2005, pourcentage: 7.22, haut: 2673 }, tauxEtDuree: { bas: 2971, pourcentage: 10.7, haut: 3961 } },
  { age: 40, tauxSeul: { bas: 2065, pourcentage: 7.43, haut: 2753 }, tauxEtDuree: { bas: 3060, pourcentage: 11.02, haut: 4080 } },
  { age: 41, tauxSeul: { bas: 2126, pourcentage: 7.65, haut: 2834 }, tauxEtDuree: { bas: 3150, pourcentage: 11.34, haut: 4201 } },
  { age: 42, tauxSeul: { bas: 2187, pourcentage: 7.87, haut: 2915 }, tauxEtDuree: { bas: 3240, pourcentage: 11.67, haut: 4320 } },
  { age: 43, tauxSeul: { bas: 2247, pourcentage: 8.09, haut: 2995 }, tauxEtDuree: { bas: 3329, pourcentage: 11.99, haut: 4439 } },
  { age: 44, tauxSeul: { bas: 2306, pourcentage: 8.3, haut: 3075 }, tauxEtDuree: { bas: 3418, pourcentage: 12.3, haut: 4557 } },
  { age: 45, tauxSeul: { bas: 2366, pourcentage: 8.52, haut: 3154 }, tauxEtDuree: { bas: 3506, pourcentage: 12.62, haut: 4674 } },
  { age: 46, tauxSeul: { bas: 2426, pourcentage: 8.74, haut: 3235 }, tauxEtDuree: { bas: 3596, pourcentage: 12.95, haut: 4794 } },
  { age: 47, tauxSeul: { bas: 2488, pourcentage: 8.96, haut: 3317 }, tauxEtDuree: { bas: 3687, pourcentage: 13.27, haut: 4915 } },
  { age: 48, tauxSeul: { bas: 2549, pourcentage: 9.18, haut: 3398 }, tauxEtDuree: { bas: 3777, pourcentage: 13.6, haut: 5036 } },
  { age: 49, tauxSeul: { bas: 2610, pourcentage: 9.4, haut: 3479 }, tauxEtDuree: { bas: 3867, pourcentage: 13.92, haut: 5156 } },
  { age: 50, tauxSeul: { bas: 2672, pourcentage: 9.62, haut: 3563 }, tauxEtDuree: { bas: 3960, pourcentage: 14.26, haut: 5279 } },
  { age: 51, tauxSeul: { bas: 2734, pourcentage: 9.84, haut: 3646 }, tauxEtDuree: { bas: 4052, pourcentage: 14.59, haut: 5402 } },
  { age: 52, tauxSeul: { bas: 2796, pourcentage: 10.07, haut: 3728 }, tauxEtDuree: { bas: 4143, pourcentage: 14.92, haut: 5525 } },
  { age: 53, tauxSeul: { bas: 2857, pourcentage: 10.29, haut: 3810 }, tauxEtDuree: { bas: 4234, pourcentage: 15.25, haut: 5646 } },
  { age: 54, tauxSeul: { bas: 2919, pourcentage: 10.51, haut: 3891 }, tauxEtDuree: { bas: 4325, pourcentage: 15.57, haut: 5767 } },
  { age: 55, tauxSeul: { bas: 2980, pourcentage: 10.73, haut: 3973 }, tauxEtDuree: { bas: 4416, pourcentage: 15.9, haut: 5888 } },
  { age: 56, tauxSeul: { bas: 3041, pourcentage: 10.95, haut: 4055 }, tauxEtDuree: { bas: 4507, pourcentage: 16.23, haut: 6009 } },
  { age: 57, tauxSeul: { bas: 3103, pourcentage: 11.17, haut: 4138 }, tauxEtDuree: { bas: 4599, pourcentage: 16.56, haut: 6132 } },
  { age: 58, tauxSeul: { bas: 3162, pourcentage: 11.39, haut: 4216 }, tauxEtDuree: { bas: 4686, pourcentage: 16.87, haut: 6248 } },
  { age: 59, tauxSeul: { bas: 3220, pourcentage: 11.59, haut: 4294 }, tauxEtDuree: { bas: 4772, pourcentage: 17.18, haut: 6363 } },
  { age: 60, tauxSeul: { bas: 3275, pourcentage: 11.79, haut: 4367 }, tauxEtDuree: { bas: 4854, pourcentage: 17.48, haut: 6472 } },
  { age: 61, tauxSeul: { bas: 3329, pourcentage: 11.99, haut: 4439 }, tauxEtDuree: { bas: 4933, pourcentage: 17.76, haut: 6578 } },
  { age: 62, tauxSeul: { bas: 3383, pourcentage: 12.18, haut: 4510 }, tauxEtDuree: { bas: 5013, pourcentage: 18.05, haut: 6684 } },
  { age: 63, tauxSeul: { bas: 3298, pourcentage: 11.87, haut: 4397 }, tauxEtDuree: { bas: 4888, pourcentage: 17.6, haut: 6517 } },
  { age: 64, tauxSeul: { bas: 3214, pourcentage: 11.57, haut: 4285 }, tauxEtDuree: { bas: 4762, pourcentage: 17.15, haut: 6350 } },
  { age: 65, tauxSeul: { bas: 3129, pourcentage: 11.27, haut: 4172 }, tauxEtDuree: { bas: 4637, pourcentage: 16.7, haut: 6183 } },
  { age: 66, tauxSeul: { bas: 3044, pourcentage: 10.96, haut: 4059 }, tauxEtDuree: { bas: 4512, pourcentage: 16.24, haut: 6015 } },
];

/** Âge minimum et âge maximum couverts par le barème (art. D. 351-8 CSS). */
export const AGE_MIN = 20;
export const AGE_MAX = 66;

/** Plafond de la sécurité sociale sur lequel le barème a été figé en 2013. */
export const PASS_2013 = 37032;

export const SOURCE_BAREME = {
  reference: "Circulaire Cnav n° 2026-04 du 5 février 2026",
  url: "https://legislation.lassuranceretraite.fr/Pdf/circulaire_cnav_2026_04_05022026.pdf",
} as const;
