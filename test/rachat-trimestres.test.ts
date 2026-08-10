/**
 * Le barème étant lui-même la source, l'oracle de ces tests est la circulaire :
 * on vérifie que les valeurs générées correspondent au tableau officiel, que la
 * structure gelée depuis 2013 tient, et que les règles qui l'entourent
 * (tranches, tarifs préférentiels, déduction) produisent les montants publiés.
 */
import { describe, expect, it } from "vitest";

import {
  AGE_MAX,
  BAREME_RACHAT_2026,
  DECOTE_ANNUELLE_APRES_62,
  MAX_TRIMESTRES,
  PASS_2013,
  coutRachat,
  coutStage,
} from "../src/rachat-trimestres.js";

/** Extraits du tableau annexé à la circulaire Cnav n° 2026-04. */
const ANNEXE = [
  { age: 20, ts: [1055, 3.8, 1407], td: [1564, 5.63, 2085] },
  { age: 45, ts: [2366, 8.52, 3154], td: [3506, 12.62, 4674] },
  { age: 58, ts: [3162, 11.39, 4216], td: [4686, 16.87, 6248] },
  { age: 62, ts: [3383, 12.18, 4510], td: [5013, 18.05, 6684] },
  { age: 66, ts: [3044, 10.96, 4059], td: [4512, 16.24, 6015] },
] as const;

describe("barème généré depuis la circulaire", () => {
  it("couvre les 47 âges de 20 à 66 ans", () => {
    expect(BAREME_RACHAT_2026).toHaveLength(47);
    expect(BAREME_RACHAT_2026.map((l) => l.age)).toEqual(
      Array.from({ length: 47 }, (_, i) => 20 + i),
    );
  });

  it.each(ANNEXE)("reproduit la ligne $age ans de l'annexe", ({ age, ts, td }) => {
    const l = BAREME_RACHAT_2026.find((x) => x.age === age)!;
    expect([l.tauxSeul.bas, l.tauxSeul.pourcentage, l.tauxSeul.haut]).toEqual([...ts]);
    expect([l.tauxEtDuree.bas, l.tauxEtDuree.pourcentage, l.tauxEtDuree.haut]).toEqual([...td]);
  });

  it("le barème est bien figé sur le plafond de 2013", () => {
    // Forfait bas = pourcentage × 75 % du PASS 2013 ; forfait haut = pourcentage
    // × PASS 2013. L'écart résiduel tient à l'arrondi du pourcentage à deux
    // décimales — c'est ce gel qui produit l'anomalie de la tranche du milieu.
    for (const l of BAREME_RACHAT_2026) {
      for (const o of [l.tauxSeul, l.tauxEtDuree]) {
        expect(Math.abs((o.pourcentage / 100) * 0.75 * PASS_2013 - o.bas)).toBeLessThan(3);
        expect(Math.abs((o.pourcentage / 100) * PASS_2013 - o.haut)).toBeLessThan(3);
      }
    }
  });

  it("les lignes 63 à 66 ans sont le montant de 62 ans décoté de 2,5 % par année", () => {
    const pivot = BAREME_RACHAT_2026.find((l) => l.age === 62)!;
    for (let age = 63; age <= AGE_MAX; age++) {
      const l = BAREME_RACHAT_2026.find((x) => x.age === age)!;
      const coef = 1 - DECOTE_ANNUELLE_APRES_62 * (age - 62);
      expect(Math.abs(pivot.tauxSeul.haut * coef - l.tauxSeul.haut)).toBeLessThanOrEqual(1);
      expect(Math.abs(pivot.tauxEtDuree.haut * coef - l.tauxEtDuree.haut)).toBeLessThanOrEqual(1);
    }
  });
});

describe("tranches de revenu", () => {
  it("applique le forfait bas sous 75 % du PASS", () => {
    const r = coutRachat({ age: 45, revenuAnnuelMoyen: 30_000, option: "taux seul" });
    expect(r.tranche).toBe("n'excédant pas 75 % du PASS");
    expect(r.coutUnitaire).toBe(2366);
  });

  it("applique le forfait haut au-delà du PASS", () => {
    const r = coutRachat({ age: 45, revenuAnnuelMoyen: 90_000, option: "taux seul" });
    expect(r.tranche).toBe("excédant le PASS");
    expect(r.coutUnitaire).toBe(3154);
  });

  it("applique le pourcentage dans la tranche intermédiaire", () => {
    // 8,52 % × 40 000 € = 3 408 € — plus cher que les 3 154 € payés au-delà du plafond.
    const r = coutRachat({ age: 45, revenuAnnuelMoyen: 40_000, option: "taux seul" });
    expect(r.tranche).toBe("entre 75 % et 100 % du PASS");
    expect(r.coutUnitaire).toBe(3408);
    expect(r.anomalieTrancheIntermediaire).toBe(true);
  });

  it("signale l'anomalie de la tranche intermédiaire à 62 ans", () => {
    const seul = coutRachat({ age: 62, revenuAnnuelMoyen: 47_000, option: "taux seul" });
    expect(seul.coutUnitaire).toBe(5725);
    expect(seul.anomalieTrancheIntermediaire).toBe(true);
    expect(seul.avertissements.join(" ")).toMatch(/gelé depuis 2013/);

    const duree = coutRachat({ age: 62, revenuAnnuelMoyen: 47_000, option: "taux et durée" });
    expect(duree.coutUnitaire).toBe(8484);
  });

  it("ne signale aucune anomalie hors de la tranche intermédiaire", () => {
    const r = coutRachat({ age: 62, revenuAnnuelMoyen: 90_000, option: "taux seul" });
    expect(r.anomalieTrancheIntermediaire).toBe(false);
    expect(r.avertissements).toEqual([]);
  });
});

describe("déduction fiscale", () => {
  // Coût net d'un trimestre à 58 ans, revenu supérieur au plafond (4 216 €).
  it.each([
    [0.11, 464, 3752],
    [0.3, 1265, 2951],
    [0.41, 1729, 2487],
    [0.45, 1897, 2319],
  ])("à TMI %s, économise %i € et coûte %i € net", (tmi, economie, net) => {
    const r = coutRachat({ age: 58, revenuAnnuelMoyen: 60_000, option: "taux seul", tmi });
    expect(r.coutUnitaire).toBe(4216);
    expect(r.economieImpot).toBe(economie);
    expect(r.coutNet).toBe(net);
  });

  it("déduit sans plafond, quel que soit le nombre de trimestres", () => {
    const r = coutRachat({
      age: 58,
      revenuAnnuelMoyen: 60_000,
      option: "taux seul",
      nbTrimestres: 4,
      tmi: 0.41,
    });
    expect(r.coutTotal).toBe(16_864);
    expect(r.economieImpot).toBe(6914);
    expect(r.coutNet).toBe(9950);
  });
});

describe("tarifs préférentiels", () => {
  it("applique la réduction « études supérieures »", () => {
    const seul = coutRachat({
      age: 38,
      revenuAnnuelMoyen: 60_000,
      option: "taux seul",
      tarifEtudesSuperieures: true,
    });
    expect(seul.coutUnitaireBrut).toBe(2593);
    expect(seul.reductionUnitaire).toBe(670);
    expect(seul.coutUnitaire).toBe(1923);

    const duree = coutRachat({
      age: 38,
      revenuAnnuelMoyen: 60_000,
      option: "taux et durée",
      tarifEtudesSuperieures: true,
    });
    expect(duree.reductionUnitaire).toBe(1000);
    expect(duree.coutUnitaire).toBe(2843);
  });

  it("avertit au-delà de 4 trimestres et au-delà de 40 ans", () => {
    const r = coutRachat({
      age: 45,
      revenuAnnuelMoyen: 60_000,
      option: "taux seul",
      nbTrimestres: 5,
      tarifEtudesSuperieures: true,
    });
    expect(r.avertissements.join(" ")).toMatch(/4 trimestres/);
    expect(r.avertissements.join(" ")).toMatch(/40 ans/);
  });

  it("rachète un trimestre de stage à 12 % du plafond mensuel", () => {
    expect(coutStage()).toBe(480.6);
  });
});

describe("bornes d'âge et de nombre", () => {
  it("refuse un rachat avant 20 ans", () => {
    expect(() => coutRachat({ age: 19, revenuAnnuelMoyen: 30_000, option: "taux seul" })).toThrow(
      /20 ans/,
    );
  });

  it("refuse un versement pour la retraite à 67 ans et plus", () => {
    expect(() => coutRachat({ age: 67, revenuAnnuelMoyen: 30_000, option: "taux seul" })).toThrow(
      /rachat aligné/,
    );
  });

  it("prolonge la décote de 2,5 % par an pour un rachat aligné après 66 ans", () => {
    // 4 510 € (62 ans, au-delà du plafond) × (1 − 2,5 % × 8) = 3 608 €.
    const r = coutRachat({
      age: 70,
      revenuAnnuelMoyen: 90_000,
      option: "taux seul",
      dispositif: "rachat aligné",
    });
    expect(r.coutUnitaire).toBe(Math.round(4510 * (1 - 0.025 * 8)));
  });

  it("avertit au-delà de 12 trimestres", () => {
    const r = coutRachat({
      age: 58,
      revenuAnnuelMoyen: 60_000,
      option: "taux seul",
      nbTrimestres: MAX_TRIMESTRES + 1,
    });
    expect(r.avertissements.join(" ")).toMatch(/plafonné à 12/);
  });
});
