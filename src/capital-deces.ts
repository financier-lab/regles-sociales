/**
 * Capital décès — régime général et travailleurs indépendants.
 *
 * Le droit tient au statut d'actif du défunt, pas à la personne : un retraité
 * ex-salarié n'ouvre aucun droit, sauf décès dans les douze mois suivant la fin
 * de son activité.
 */
import Engine from "publicodes";

import { chargerRegles, evalBooleen, evalNombre } from "./moteur.js";

export const regles = chargerRegles("capital-deces/2026.yaml");

export const ANNEE = 2026;

export interface CapitalDecesInput {
  /**
   * Le défunt était-il salarié en activité, ou dans une situation assimilée
   * (chômage indemnisé, arrêt de travail indemnisé, pension d'invalidité,
   * rente AT/MP ≥ 66,66 %), dans les trois mois précédant le décès ?
   */
  salarieOuAssimile?: boolean;
  /** Décès survenu moins de douze mois après la fin de la situation ouvrant droit. */
  finActiviteMoinsDe12Mois?: boolean;
  /** Le défunt était-il travailleur indépendant en activité ? */
  independantEnActivite?: boolean;
  /** Le défunt était-il travailleur indépendant retraité ? */
  independantRetraite?: boolean;
  /** Trimestres validés (au moins 80 pour un indépendant retraité). */
  trimestresValides?: number;
  /** Enfants à charge, pour le capital orphelin du régime des indépendants. */
  enfantsACharge?: number;
}

export interface CapitalDecesResult {
  /** Capital principal versé aux bénéficiaires. */
  partPrincipale: number;
  /** Capital orphelin total (régime des indépendants uniquement). */
  partOrphelins: number;
  /** Total versé. */
  montant: number;
  /** Le droit du régime général est-il ouvert ? */
  droitRegimeGeneral: boolean;
  /** Le droit d'un indépendant retraité est-il ouvert (≥ 80 trimestres) ? */
  droitIndependantRetraite: boolean;
}

export function creerMoteurCapitalDeces(): Engine {
  return new Engine(regles);
}

const oui = (b: boolean | undefined, defaut = false) => ((b ?? defaut) ? "oui" : "non");

export function capitalDeces(
  input: CapitalDecesInput,
  engine: Engine = creerMoteurCapitalDeces(),
): CapitalDecesResult {
  engine.setSituation({
    "défunt . salarié ou assimilé": oui(input.salarieOuAssimile, false),
    "défunt . fin d'activité depuis moins de 12 mois": oui(input.finActiviteMoinsDe12Mois),
    "défunt . indépendant en activité": oui(input.independantEnActivite),
    "défunt . indépendant retraité": oui(input.independantRetraite),
    "défunt . trimestres validés": Math.max(0, input.trimestresValides ?? 0),
    "foyer . enfants à charge": Math.max(0, input.enfantsACharge ?? 0),
  });

  return {
    partPrincipale: evalNombre(engine, "capital . part principale"),
    partOrphelins: evalNombre(engine, "capital . part orphelins"),
    montant: evalNombre(engine, "capital . montant"),
    droitRegimeGeneral: evalBooleen(engine, "capital . droit régime général"),
    droitIndependantRetraite: evalBooleen(engine, "capital . droit indépendant retraité"),
  };
}
