/**
 * regles-sociales — règles de retraite et de prévoyance françaises,
 * citées article par article.
 *
 * Deux formes cohabitent, selon la nature de la règle :
 *
 * - `rachat-trimestres` est un TABLEAU officiel (47 âges × 2 options ×
 *   3 tranches) publié en annexe d'une circulaire. Il est ingéré tel quel par
 *   un script de génération et entouré de règles en TypeScript.
 * - `reversion`, `capital-deces` et `per` sont des ARBRES DE RÈGLES : conditions
 *   d'ouverture, taux, plafonds. Ils sont écrits en publicodes, ce qui rend
 *   chaque résultat explicable et chaque paramètre traçable jusqu'à son texte.
 */

export {
  coutRachat,
  coutStage,
  ANNEE_BAREME,
  AGE_MIN,
  AGE_MAX,
  BAREME_RACHAT_2026,
  DECOTE_ANNUELLE_APRES_62,
  MAX_TRIMESTRES,
  MAX_TRIMESTRES_ETUDES,
  MAX_TRIMESTRES_STAGE,
  PASS_2013,
  PASS_2026,
  PMSS_2026,
  REDUCTION_ETUDES,
  SOURCE_BAREME,
} from "./rachat-trimestres.js";
export type {
  CoutRachatInput,
  CoutRachatResult,
  Dispositif,
  Option,
  Tranche,
} from "./rachat-trimestres.js";

export { reversion, creerMoteurReversion } from "./reversion.js";
export type { ReversionInput, ReversionResult } from "./reversion.js";

export { capitalDeces, creerMoteurCapitalDeces } from "./capital-deces.js";
export type { CapitalDecesInput, CapitalDecesResult } from "./capital-deces.js";

export { plafondPer, creerMoteurPer } from "./per.js";
export type { PlafondPerInput, PlafondPerResult } from "./per.js";
