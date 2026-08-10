/**
 * La promesse du dépôt est que chaque paramètre porte sa source. Ces tests la
 * vérifient sur la forme — les URL sont bien formées, et les règles qui portent
 * un chiffre légal citent bien quelque chose.
 *
 * Ils ne vérifient PAS que les liens répondent : c'est le rôle de
 * `npm run verifier-sources`, tenu hors CI pour qu'une panne de service-public.fr
 * ne casse pas le build.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { SOURCE_BAREME } from "../src/rachat-trimestres.js";

const RACINE = join(import.meta.dirname, "..", "regles");

function fichiersRegles(): string[] {
  return readdirSync(RACINE, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => join(RACINE, f));
}

type Regle = { références?: Record<string, string> } & Record<string, unknown>;

function reglesDe(fichier: string): [string, Regle][] {
  const contenu = parse(readFileSync(fichier, "utf8")) as Record<string, Regle>;
  return Object.entries(contenu ?? {}).filter(([, r]) => r && typeof r === "object");
}

describe("références des règles publicodes", () => {
  const fichiers = fichiersRegles();

  it("trouve les trois fichiers de règles", () => {
    expect(fichiers.length).toBe(3);
  });

  it.each(fichiers)("%s : toutes les références sont des URL https bien formées", (fichier) => {
    for (const [nom, regle] of reglesDe(fichier)) {
      for (const [titre, url] of Object.entries(regle.références ?? {})) {
        expect(titre.length, `${nom} : intitulé de référence vide`).toBeGreaterThan(0);
        expect(url, `${nom} → « ${titre} »`).toMatch(/^https:\/\/[^\s]+$/);
        // Une référence doit pointer vers une source primaire ou officielle.
        expect(url, `${nom} → « ${titre} » : source non officielle`).toMatch(
          /(legifrance|bofip|impots|service-public|ameli|agirc-arrco|retraitesdeletat|lassuranceretraite|urssaf)\.(gouv\.)?fr/,
        );
      }
    }
  });

  it.each(fichiers)("%s : au moins une référence par fichier", (fichier) => {
    const avecRef = reglesDe(fichier).filter(([, r]) => r.références);
    expect(avecRef.length).toBeGreaterThan(0);
  });

  it("le barème de rachat cite la circulaire dont il est extrait", () => {
    expect(SOURCE_BAREME.reference).toMatch(/Circulaire Cnav/);
    expect(SOURCE_BAREME.url).toMatch(/^https:\/\/legislation\.lassuranceretraite\.fr\//);
  });
});
