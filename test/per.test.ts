import { describe, expect, it } from "vitest";

import { plafondPer } from "../src/per.js";

const PASS_2025 = 47_100;
const PASS_2026 = 48_060;

describe("plafond d'un salarié (art. 163 quatervicies du CGI)", () => {
  it("retient 10 % des revenus de l'année précédente", () => {
    expect(plafondPer({ revenusProfessionnels: 80_000 }).plafond).toBeCloseTo(8000, 2);
  });

  it("applique le plancher de 10 % du PASS de l'année précédente", () => {
    // Un revenu faible — ou nul — ouvre tout de même 4 710 € de déduction.
    expect(plafondPer({ revenusProfessionnels: 20_000 }).plafond).toBeCloseTo(
      0.1 * PASS_2025,
      2,
    );
    expect(plafondPer({ revenusProfessionnels: 0 }).plafond).toBeCloseTo(4710, 2);
  });

  it("plafonne à 10 % de huit fois le PASS de l'année précédente", () => {
    expect(plafondPer({ revenusProfessionnels: 400_000 }).plafond).toBeCloseTo(37_680, 2);
    expect(plafondPer({ revenusProfessionnels: 400_000 }).plafond).toBeCloseTo(
      0.1 * 8 * PASS_2025,
      2,
    );
  });
});

describe("plafond d'un travailleur non salarié (art. 154 bis du CGI)", () => {
  const tns = (revenus: number) =>
    plafondPer({ revenusProfessionnels: revenus, travailleurNonSalarie: true }).plafond;

  it("ajoute 15 % de la fraction du bénéfice comprise entre 1 et 8 PASS", () => {
    // 10 % × 80 000 = 8 000, plus 15 % × (80 000 − 48 060) = 4 791.
    expect(tns(80_000)).toBeCloseTo(8000 + 0.15 * (80_000 - PASS_2026), 2);
  });

  it("n'ajoute rien sous un PASS", () => {
    expect(tns(40_000)).toBeCloseTo(0.1 * PASS_2026, 2); // plancher
    expect(tns(48_060)).toBeCloseTo(4806, 2);
  });

  it("plafonne à 88 911 € — le maximum du dispositif", () => {
    expect(tns(400_000)).toBeCloseTo(88_911, 2);
    expect(tns(400_000)).toBeCloseTo(
      0.1 * 8 * PASS_2026 + 0.15 * 7 * PASS_2026,
      2,
    );
  });

  it("est nettement plus généreux que celui d'un salarié à revenu égal", () => {
    expect(tns(400_000)).toBeGreaterThan(plafondPer({ revenusProfessionnels: 400_000 }).plafond);
  });
});

describe("année de référence", () => {
  it("distingue le PASS de l'année précédente (salarié) de celui de l'année en cours (TNS)", () => {
    // C'est l'écart que la plupart des simulateurs manquent : les deux plafonds
    // planchers ne portent pas sur le même plafond de sécurité sociale.
    expect(plafondPer({ revenusProfessionnels: 0 }).plafond).toBeCloseTo(0.1 * PASS_2025, 2);
    expect(
      plafondPer({ revenusProfessionnels: 0, travailleurNonSalarie: true }).plafond,
    ).toBeCloseTo(0.1 * PASS_2026, 2);
  });
});

describe("versement et économie d'impôt", () => {
  it("scinde le versement en part déductible et part excédentaire", () => {
    const r = plafondPer({ revenusProfessionnels: 40_000, versement: 5_000, tmi: 0.3 });
    expect(r.plafond).toBeCloseTo(4710, 2);
    expect(r.versementDeductible).toBeCloseTo(4710, 2);
    expect(r.versementNonDeductible).toBeCloseTo(290, 2);
    expect(r.economieImpot).toBeCloseTo(1413, 2);
    expect(r.effortEpargneNet).toBeCloseTo(5000 - 1413, 2);
  });

  it("ne déduit rien au-delà du plafond, même à TMI élevée", () => {
    const r = plafondPer({ revenusProfessionnels: 400_000, versement: 60_000, tmi: 0.45 });
    expect(r.versementDeductible).toBeCloseTo(37_680, 2);
    expect(r.versementNonDeductible).toBeCloseTo(22_320, 2);
    expect(r.economieImpot).toBeCloseTo(0.45 * 37_680, 2);
  });
});
