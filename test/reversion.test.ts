import { describe, expect, it } from "vitest";

import { reversion } from "../src/reversion.js";

const BASE = { retraiteDeBase: 15_000, ageSurvivant: 60, trimestresRegimeGeneral: 160 };

describe("taux des trois régimes", () => {
  it("verse 54 % de la retraite de base au régime général", () => {
    const r = reversion({ ...BASE, ressourcesSurvivant: 0 });
    expect(r.regimeGeneral).toBeCloseTo(8100, 2);
  });

  it("verse 60 % de la complémentaire, sans condition de ressources", () => {
    const r = reversion({ ...BASE, retraiteComplementaire: 9_000, ressourcesSurvivant: 100_000 });
    expect(r.agircArrco).toBeCloseTo(5400, 2);
    // Les ressources écrasent la réversion de base, jamais la complémentaire.
    expect(r.regimeGeneral).toBe(0);
  });

  it("verse 50 % de la pension de fonctionnaire, sans condition d'âge", () => {
    const r = reversion({ ageSurvivant: 40, pensionFonctionPublique: 20_000 });
    expect(r.fonctionPublique).toBeCloseTo(10_000, 2);
  });
});

describe("condition de ressources du régime général", () => {
  it("retranche le dépassement euro pour euro", () => {
    // 18 000 € de ressources + 8 100 € de réversion = 26 100 €, soit 1 098,40 €
    // au-dessus du plafond de 25 001,60 €.
    const r = reversion({ ...BASE, ressourcesSurvivant: 18_000 });
    expect(r.plafondRessources).toBeCloseTo(25_001.6, 2);
    expect(r.depassement).toBeCloseTo(1098.4, 2);
    expect(r.regimeGeneral).toBeCloseTo(7001.6, 2);
  });

  it("majore le plafond de 60 % lorsque le survivant vit en couple", () => {
    const r = reversion({ ...BASE, ressourcesSurvivant: 18_000, vitEnCouple: true });
    expect(r.plafondRessources).toBeCloseTo(40_002.56, 2);
    expect(r.depassement).toBe(0);
    expect(r.regimeGeneral).toBeCloseTo(8100, 2);
  });

  it("ne descend jamais sous zéro", () => {
    const r = reversion({ ...BASE, ressourcesSurvivant: 200_000 });
    expect(r.regimeGeneral).toBe(0);
  });
});

describe("montant minimum", () => {
  it("s'applique à partir de 60 trimestres au régime général", () => {
    const r = reversion({
      retraiteDeBase: 3_000,
      ageSurvivant: 60,
      trimestresRegimeGeneral: 60,
      ressourcesSurvivant: 0,
    });
    // 54 % × 3 000 € = 1 620 €, relevé au plancher de 4 019,13 €.
    expect(r.regimeGeneral).toBeCloseTo(4019.13, 2);
  });

  it("ne s'applique pas en dessous de 60 trimestres", () => {
    const r = reversion({
      retraiteDeBase: 3_000,
      ageSurvivant: 60,
      trimestresRegimeGeneral: 40,
      ressourcesSurvivant: 0,
    });
    expect(r.regimeGeneral).toBeCloseTo(1620, 2);
  });
});

describe("conditions d'ouverture", () => {
  it("refuse la réversion avant 55 ans au régime général", () => {
    const r = reversion({ ...BASE, ageSurvivant: 54, ressourcesSurvivant: 0 });
    expect(r.eligibleRegimeGeneral).toBe(false);
    expect(r.regimeGeneral).toBe(0);
  });

  it("refuse toute réversion sans mariage — PACS et concubinage exclus", () => {
    const r = reversion({
      ...BASE,
      retraiteComplementaire: 9_000,
      pensionFonctionPublique: 20_000,
      marie: false,
      ressourcesSurvivant: 0,
    });
    expect(r.total).toBe(0);
  });

  it("supprime la réversion Agirc-Arrco en cas de remariage, mais pas celle de base", () => {
    const r = reversion({
      ...BASE,
      retraiteComplementaire: 9_000,
      remarie: true,
      ressourcesSurvivant: 0,
    });
    expect(r.agircArrco).toBe(0);
    expect(r.regimeGeneral).toBeCloseTo(8100, 2);
  });
});

describe("cumul des régimes", () => {
  it("additionne des régimes aux règles opposées pour un même survivant", () => {
    // L'asymétrie du dispositif : la part plafonnée par les ressources et la
    // part qui ne l'est pas coexistent chez la même personne.
    const r = reversion({
      ...BASE,
      retraiteComplementaire: 9_000,
      ressourcesSurvivant: 18_000,
    });
    expect(r.regimeGeneral).toBeCloseTo(7001.6, 2);
    expect(r.agircArrco).toBeCloseTo(5400, 2);
    expect(r.total).toBeCloseTo(12_401.6, 2);
  });
});
