import { describe, expect, it } from "vitest";

import { capitalDeces } from "../src/capital-deces.js";

const PASS = 48_060;

describe("régime général", () => {
  it("verse le forfait de 4 009 € pour un salarié en activité", () => {
    const r = capitalDeces({ salarieOuAssimile: true });
    expect(r.montant).toBe(4009);
    expect(r.droitRegimeGeneral).toBe(true);
  });

  it("ne verse rien aux ayants droit d'un retraité ex-salarié", () => {
    // La première cause d'incompréhension du dispositif : le droit tient au
    // statut d'actif, pas à la personne.
    const r = capitalDeces({ salarieOuAssimile: false });
    expect(r.montant).toBe(0);
    expect(r.droitRegimeGeneral).toBe(false);
  });

  it("verse au titre du maintien de droits dans les douze mois", () => {
    const r = capitalDeces({ salarieOuAssimile: false, finActiviteMoinsDe12Mois: true });
    expect(r.montant).toBe(4009);
    expect(r.droitRegimeGeneral).toBe(true);
  });

  it("ne verse pas de capital orphelin au régime général", () => {
    const r = capitalDeces({ salarieOuAssimile: true, enfantsACharge: 3 });
    expect(r.partOrphelins).toBe(0);
    expect(r.montant).toBe(4009);
  });
});

describe("travailleurs indépendants", () => {
  it("verse 20 % du PASS à un indépendant en activité", () => {
    const r = capitalDeces({ independantEnActivite: true });
    expect(r.partPrincipale).toBeCloseTo(0.2 * PASS, 2);
    expect(r.montant).toBeCloseTo(9612, 2);
  });

  it("ajoute 5 % du PASS par enfant à charge", () => {
    const r = capitalDeces({ independantEnActivite: true, enfantsACharge: 2 });
    expect(r.partOrphelins).toBeCloseTo(2 * 0.05 * PASS, 2);
    expect(r.montant).toBeCloseTo(9612 + 4806, 2);
  });

  it("verse 8 % du PASS à un indépendant retraité ayant validé 80 trimestres", () => {
    const r = capitalDeces({ independantRetraite: true, trimestresValides: 80 });
    expect(r.droitIndependantRetraite).toBe(true);
    expect(r.montant).toBeCloseTo(3844.8, 2);
  });

  it("ne verse rien à un indépendant retraité sous 80 trimestres", () => {
    const r = capitalDeces({ independantRetraite: true, trimestresValides: 79 });
    expect(r.droitIndependantRetraite).toBe(false);
    expect(r.montant).toBe(0);
  });
});

describe("ordre d'évaluation des statuts", () => {
  it("fait primer le régime des indépendants sur le régime général", () => {
    const r = capitalDeces({ salarieOuAssimile: true, independantEnActivite: true });
    expect(r.partPrincipale).toBeCloseTo(9612, 2);
  });
});
