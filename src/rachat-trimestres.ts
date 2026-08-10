/**
 * Versement pour la retraite (VPLR) et rachats de cotisations alignés —
 * coût d'un trimestre, article L. 351-14-1 du code de la sécurité sociale.
 *
 * Le barème est un tableau publié en annexe d'une circulaire PDF : il vit dans
 * `data/bareme-rachat-2026.ts`, régénérable depuis la source officielle par
 * `scripts/generer-bareme-rachat.py`. Ce module n'implémente que les *règles*
 * qui l'entourent — tranches de revenu, âges couverts, tarifs préférentiels,
 * déduction fiscale.
 */
import {
  AGE_MAX,
  AGE_MIN,
  BAREME_RACHAT_2026,
  type LigneBareme,
} from "./data/bareme-rachat-2026.js";

export const ANNEE_BAREME = 2026;

/** Plafond annuel de la sécurité sociale 2026 (arrêté du 22 décembre 2025). */
export const PASS_2026 = 48_060;
/** Plafond mensuel de la sécurité sociale 2026. */
export const PMSS_2026 = 4_005;

/** Nombre maximum de trimestres rachetables sur toute la carrière (L. 351-14-1 CSS). */
export const MAX_TRIMESTRES = 12;

/**
 * Deux dispositifs partagent le même barème mais pas les mêmes bornes d'âge :
 * le versement pour la retraite s'arrête à 66 ans révolus, les rachats alignés
 * (affiliation tardive, activité hors de France, détenu et travail pénal,
 * organisation internationale, rapatrié) restent ouverts au-delà.
 */
export type Dispositif = "versement pour la retraite" | "rachat aligné";

export type Option = "taux seul" | "taux et durée";

export type Tranche =
  | "n'excédant pas 75 % du PASS"
  | "entre 75 % et 100 % du PASS"
  | "excédant le PASS";

export interface CoutRachatInput {
  /** Âge de l'assuré à la date de la demande. */
  age: number;
  /** Moyenne annuelle des salaires ou revenus retenue par la caisse. */
  revenuAnnuelMoyen: number;
  /**
   * « taux seul » n'agit que sur la décote ; « taux et durée » ajoute aussi le
   * trimestre à la durée d'assurance (et donc au coefficient de proratisation).
   */
  option: Option;
  /** Nombre de trimestres rachetés (défaut 1). */
  nbTrimestres?: number;
  /** Tranche marginale d'imposition, pour l'économie d'impôt (ex. 0.41). */
  tmi?: number;
  /**
   * Tarif préférentiel « années d'études supérieures », réservé aux demandes
   * déposées au plus tard le 31 décembre de l'année des 40 ans de l'assuré, et
   * limité à 4 trimestres.
   */
  tarifEtudesSuperieures?: boolean;
  /** Dispositif concerné (défaut : versement pour la retraite). */
  dispositif?: Dispositif;
  /** Plafond annuel de la sécurité sociale applicable (défaut : 2026). */
  pass?: number;
}

export interface CoutRachatResult {
  tranche: Tranche;
  /** Coût d'un trimestre avant tarif préférentiel. */
  coutUnitaireBrut: number;
  /** Réduction unitaire au titre des études supérieures (0 sinon). */
  reductionUnitaire: number;
  /** Coût d'un trimestre après réduction. */
  coutUnitaire: number;
  /** Coût total pour `nbTrimestres`. */
  coutTotal: number;
  /** Économie d'impôt = TMI × coût total (déduction intégrale, sans plafond). */
  economieImpot: number;
  /** Coût réellement supporté, après déduction fiscale. */
  coutNet: number;
  /**
   * Vrai lorsque la tranche intermédiaire coûte plus cher que la tranche
   * supérieure — conséquence du gel du barème depuis 2013, alors que les
   * seuils, eux, suivent le PASS chaque année.
   */
  anomalieTrancheIntermediaire: boolean;
  avertissements: string[];
}

/**
 * Réduction forfaitaire par trimestre au titre des années d'études supérieures,
 * pour une demande déposée avant la fin de l'année des 40 ans.
 */
export const REDUCTION_ETUDES: Record<Option, number> = {
  "taux seul": 670,
  "taux et durée": 1_000,
};

/** Nombre de trimestres pouvant bénéficier du tarif « études supérieures ». */
export const MAX_TRIMESTRES_ETUDES = 4;

/**
 * Décote appliquée au-delà de 62 ans : le barème retient le montant prévu à
 * 62 ans, diminué de 2,5 % par année révolue (art. R. 351-37-5 CSS). Les lignes
 * 63 à 66 ans de la circulaire en découlent exactement — le test le vérifie.
 */
export const DECOTE_ANNUELLE_APRES_62 = 0.025;
const AGE_PIVOT = 62;

function ligne(age: number): LigneBareme {
  const l = BAREME_RACHAT_2026.find((x) => x.age === age);
  if (!l) throw new Error(`Âge ${age} hors barème (${AGE_MIN}–${AGE_MAX} ans).`);
  return l;
}

/**
 * Coût d'un trimestre au-delà de l'âge maximum du barème publié : montant à
 * 62 ans diminué de 2,5 % par année révolue, sans limitation de durée.
 */
function coutAuDela(age: number, option: Option, tranche: Tranche, revenu: number): number {
  const pivot = ligne(AGE_PIVOT)[option === "taux seul" ? "tauxSeul" : "tauxEtDuree"];
  const coefficient = 1 - DECOTE_ANNUELLE_APRES_62 * (age - AGE_PIVOT);
  const base =
    tranche === "n'excédant pas 75 % du PASS"
      ? pivot.bas
      : tranche === "excédant le PASS"
        ? pivot.haut
        : (pivot.pourcentage / 100) * revenu;
  return Math.round(base * coefficient);
}

function trancheDe(revenu: number, pass: number): Tranche {
  if (revenu <= 0.75 * pass) return "n'excédant pas 75 % du PASS";
  if (revenu <= pass) return "entre 75 % et 100 % du PASS";
  return "excédant le PASS";
}

/** Coût, économie d'impôt et coût net d'un rachat de trimestres. */
export function coutRachat(input: CoutRachatInput): CoutRachatResult {
  const {
    age,
    revenuAnnuelMoyen,
    option,
    nbTrimestres = 1,
    tmi = 0,
    tarifEtudesSuperieures = false,
    dispositif = "versement pour la retraite",
    pass = PASS_2026,
  } = input;

  const avertissements: string[] = [];

  if (age < AGE_MIN) {
    throw new Error(
      `Le rachat n'est ouvert qu'à partir de ${AGE_MIN} ans (art. D. 351-8 CSS) ; âge reçu : ${age}.`,
    );
  }
  if (dispositif === "versement pour la retraite" && age > AGE_MAX) {
    throw new Error(
      `Le versement pour la retraite est réservé aux assurés de moins de 67 ans ; ` +
        `au-delà, seuls les rachats alignés restent ouverts (dispositif: "rachat aligné").`,
    );
  }
  if (nbTrimestres > MAX_TRIMESTRES) {
    avertissements.push(
      `Le nombre de trimestres rachetables est plafonné à ${MAX_TRIMESTRES} sur toute la carrière.`,
    );
  }

  const tranche = trancheDe(revenuAnnuelMoyen, pass);
  const coefs = age <= AGE_MAX ? ligne(age)[option === "taux seul" ? "tauxSeul" : "tauxEtDuree"] : null;

  const coutUnitaireBrut = coefs
    ? tranche === "n'excédant pas 75 % du PASS"
      ? coefs.bas
      : tranche === "excédant le PASS"
        ? coefs.haut
        : Math.round((coefs.pourcentage / 100) * revenuAnnuelMoyen)
    : coutAuDela(age, option, tranche, revenuAnnuelMoyen);

  let reductionUnitaire = 0;
  if (tarifEtudesSuperieures) {
    reductionUnitaire = REDUCTION_ETUDES[option];
    if (nbTrimestres > MAX_TRIMESTRES_ETUDES) {
      avertissements.push(
        `Le tarif « études supérieures » ne s'applique qu'à ${MAX_TRIMESTRES_ETUDES} trimestres ; ` +
          `le calcul l'applique ici à ${nbTrimestres}.`,
      );
    }
    if (age >= 41) {
      avertissements.push(
        "Le tarif « études supérieures » suppose une demande déposée au plus tard le " +
          "31 décembre de l'année des 40 ans de l'assuré.",
      );
    }
  }

  const coutUnitaire = Math.max(0, coutUnitaireBrut - reductionUnitaire);
  const coutTotal = coutUnitaire * nbTrimestres;
  const economieImpot = Math.round(coutTotal * tmi);

  // Le gel du barème depuis 2013 peut rendre la tranche du milieu plus chère
  // que la tranche haute : c'est le cas dès que le revenu dépasse
  // haut / pourcentage, soit le PASS de 2013 — largement sous les seuils actuels.
  const referenceHaut = coefs
    ? coefs.haut
    : coutAuDela(age, option, "excédant le PASS", revenuAnnuelMoyen);
  const anomalieTrancheIntermediaire =
    tranche === "entre 75 % et 100 % du PASS" && coutUnitaireBrut > referenceHaut;

  if (anomalieTrancheIntermediaire) {
    avertissements.push(
      `À ce revenu, la tranche intermédiaire coûte plus cher (${coutUnitaireBrut} €) que la ` +
        `tranche supérieure (${referenceHaut} €) : le barème est gelé depuis 2013 alors que ` +
        `les seuils suivent le PASS. Demander l'évaluation officielle avant de décider.`,
    );
  }

  return {
    tranche,
    coutUnitaireBrut,
    reductionUnitaire,
    coutUnitaire,
    coutTotal,
    economieImpot,
    coutNet: coutTotal - economieImpot,
    anomalieTrancheIntermediaire,
    avertissements,
  };
}

/**
 * Tarif forfaitaire de rachat d'un trimestre de stage en entreprise
 * (convention d'au moins deux mois, depuis mars 2015) : 12 % du plafond mensuel
 * de la sécurité sociale, dans la limite de 2 trimestres.
 */
export function coutStage(pmss: number = PMSS_2026): number {
  return Math.round(0.12 * pmss * 100) / 100;
}

/** Nombre maximum de trimestres de stage rachetables. */
export const MAX_TRIMESTRES_STAGE = 2;

export { BAREME_RACHAT_2026, AGE_MIN, AGE_MAX } from "./data/bareme-rachat-2026.js";
export { SOURCE_BAREME, PASS_2013 } from "./data/bareme-rachat-2026.js";
