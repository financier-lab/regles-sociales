/**
 * Plan d'épargne retraite — plafond de déductibilité des versements.
 *
 * L'intérêt de ce module, comparé aux simulateurs de PER courants, tient à
 * l'année de référence : le plafond d'un salarié se calcule sur les revenus et
 * le plafond de sécurité sociale de l'année PRÉCÉDENTE, celui d'un travailleur
 * non salarié sur l'année en cours. Beaucoup d'outils appliquent la même année
 * aux deux, et se trompent d'environ 2 %.
 */
import Engine from "publicodes";

import { chargerRegles, evalNombre } from "./moteur.js";

export const regles = chargerRegles("per/2026.yaml");

export const ANNEE = 2026;

export interface PlafondPerInput {
  /**
   * Revenus professionnels de référence : salaires nets de cotisations de
   * l'année précédente, ou bénéfice imposable de l'année en cours pour un TNS.
   */
  revenusProfessionnels: number;
  /** Montant envisagé sur le PER. */
  versement?: number;
  /** Régime de travailleur non salarié (art. 154 bis du CGI). */
  travailleurNonSalarie?: boolean;
  /** Tranche marginale d'imposition, pour l'économie d'impôt (ex. 0.30). */
  tmi?: number;
}

export interface PlafondPerResult {
  /** Plafond annuel de déduction. */
  plafond: number;
  /** Part du versement effectivement déductible. */
  versementDeductible: number;
  /** Part du versement excédant le plafond — investie, mais sans avantage à l'entrée. */
  versementNonDeductible: number;
  /** Économie d'impôt de l'année, au taux marginal. */
  economieImpot: number;
  /** Effort d'épargne réel = versement − économie d'impôt. */
  effortEpargneNet: number;
}

export function creerMoteurPer(): Engine {
  return new Engine(regles);
}

export function plafondPer(
  input: PlafondPerInput,
  engine: Engine = creerMoteurPer(),
): PlafondPerResult {
  const versement = Math.max(0, input.versement ?? 0);

  engine.setSituation({
    "épargnant . travailleur non salarié": input.travailleurNonSalarie ? "oui" : "non",
    "épargnant . revenus professionnels": `${Math.max(0, input.revenusProfessionnels)} €`,
    "épargnant . versement": `${versement} €`,
    // publicodes attend un pourcentage dans son unité : 30 pour « 30 % ».
    "épargnant . taux marginal d'imposition": `${(input.tmi ?? 0) * 100} %`,
  });

  return {
    plafond: evalNombre(engine, "plafond"),
    versementDeductible: evalNombre(engine, "versement déductible"),
    versementNonDeductible: evalNombre(engine, "versement non déductible"),
    economieImpot: evalNombre(engine, "économie d'impôt"),
    effortEpargneNet: evalNombre(engine, "effort d'épargne net"),
  };
}
