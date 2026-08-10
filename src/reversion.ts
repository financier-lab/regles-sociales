/**
 * Pension de réversion — les trois régimes évalués ensemble.
 *
 * Un même conjoint survivant relève très souvent du régime général ET de
 * l'Agirc-Arrco : une part de sa réversion est plafonnée par ses ressources,
 * l'autre non. C'est pour cela que ce module renvoie les trois montants
 * séparément en plus du total.
 */
import Engine from "publicodes";

import { chargerRegles, evalBooleen, evalNombre } from "./moteur.js";

export const regles = chargerRegles("reversion/2026.yaml");

export const ANNEE = 2026;

export interface ReversionInput {
  /** Retraite de base annuelle du défunt (régime général). */
  retraiteDeBase?: number;
  /** Retraite complémentaire annuelle du défunt (Agirc-Arrco). */
  retraiteComplementaire?: number;
  /** Pension civile ou militaire annuelle du défunt. */
  pensionFonctionPublique?: number;
  /** Trimestres validés par le défunt au régime général (accès au montant minimum). */
  trimestresRegimeGeneral?: number;
  /** Âge du conjoint survivant. */
  ageSurvivant: number;
  /** Ressources annuelles brutes du survivant. */
  ressourcesSurvivant?: number;
  /** Le survivant était-il marié au défunt ? PACS et concubinage n'ouvrent aucun droit. */
  marie?: boolean;
  /** Le survivant vit-il en couple (plafond de ressources majoré) ? */
  vitEnCouple?: boolean;
  /** Le survivant s'est-il remarié (supprime la réversion Agirc-Arrco) ? */
  remarie?: boolean;
}

export interface ReversionResult {
  /** Réversion annuelle du régime général, après condition de ressources. */
  regimeGeneral: number;
  /** Réversion annuelle Agirc-Arrco, sans condition de ressources. */
  agircArrco: number;
  /** Réversion annuelle de la fonction publique. */
  fonctionPublique: number;
  /** Total annuel, tous régimes. */
  total: number;
  /** Plafond de ressources applicable au régime général. */
  plafondRessources: number;
  /** Part de la réversion du régime général perdue par dépassement du plafond. */
  depassement: number;
  /** Le survivant remplit-il les conditions du régime général (mariage, âge) ? */
  eligibleRegimeGeneral: boolean;
}

export function creerMoteurReversion(): Engine {
  return new Engine(regles);
}

const oui = (b: boolean | undefined, defaut = false) => ((b ?? defaut) ? "oui" : "non");

export function reversion(
  input: ReversionInput,
  engine: Engine = creerMoteurReversion(),
): ReversionResult {
  engine.setSituation({
    "défunt . retraite de base": `${Math.max(0, input.retraiteDeBase ?? 0)} €/an`,
    "défunt . retraite complémentaire": `${Math.max(0, input.retraiteComplementaire ?? 0)} €/an`,
    "défunt . pension de fonctionnaire": `${Math.max(0, input.pensionFonctionPublique ?? 0)} €/an`,
    "défunt . trimestres au régime général": Math.max(0, input.trimestresRegimeGeneral ?? 0),
    "survivant . âge": Math.max(0, input.ageSurvivant),
    "survivant . ressources annuelles": `${Math.max(0, input.ressourcesSurvivant ?? 0)} €/an`,
    "survivant . marié": oui(input.marie, true),
    "survivant . vit en couple": oui(input.vitEnCouple),
    "survivant . remarié": oui(input.remarie),
  });

  return {
    regimeGeneral: evalNombre(engine, "régime général . montant"),
    agircArrco: evalNombre(engine, "agirc-arrco . montant"),
    fonctionPublique: evalNombre(engine, "fonction publique . montant"),
    total: evalNombre(engine, "réversion totale"),
    plafondRessources: evalNombre(engine, "régime général . plafond de ressources"),
    depassement: evalNombre(engine, "régime général . dépassement"),
    eligibleRegimeGeneral: evalBooleen(engine, "régime général . éligible"),
  };
}
