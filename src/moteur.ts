/**
 * Chargement des règles publicodes et helpers d'évaluation.
 *
 * Chaque module expose deux niveaux : `creerMoteur…()` rend le moteur complet
 * (situation, évaluation règle par règle, arbre d'explication), et une fonction
 * de haut niveau reproduit le contrat d'un calculateur classique. Le premier
 * est ce qui rend le résultat explicable ; le second est ce qui le rend
 * utilisable.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import Engine, { type RawPublicodes } from "publicodes";
import { parse } from "yaml";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Règles brutes telles que lues depuis le YAML, avant construction du moteur. */
export type Regles = RawPublicodes<string>;

/** Charge un fichier de règles, relatif au dossier `regles/`. */
export function chargerRegles(chemin: string): Regles {
  return parse(readFileSync(join(racine, "regles", chemin), "utf8")) as Regles;
}

export function evalNombre(engine: Engine, regle: string): number {
  const v = engine.evaluate(regle).nodeValue;
  return typeof v === "number" ? v : 0;
}

export function evalBooleen(engine: Engine, regle: string): boolean {
  return engine.evaluate(regle).nodeValue === true;
}

export { Engine };
