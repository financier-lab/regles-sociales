# regles-sociales

[![CI](https://github.com/financier-lab/regles-sociales/actions/workflows/ci.yml/badge.svg)](https://github.com/financier-lab/regles-sociales/actions/workflows/ci.yml)

**Règles françaises de retraite et de prévoyance, open source, citées article par article.**

Ce dépôt contient les règles de calcul qui alimentent les simulateurs de
[anticiper-sa-retraite.com](https://anticiper-sa-retraite.com) et de
[prevoyancedeces.com](https://prevoyancedeces.com). Les arbres de règles sont
écrits en [publicodes](https://publi.codes) — le langage déclaratif utilisé par
[mon-entreprise.urssaf.fr](https://mon-entreprise.urssaf.fr) et le
[Code du travail numérique](https://code.travail.gouv.fr) — ce qui garantit deux
propriétés :

1. **Chaque paramètre cite sa source.** Taux de réversion, plafond de
   ressources, montant du capital décès, plafond de déduction du PER : chaque
   règle porte ses `références:` vers Légifrance, le BOFiP, ameli.fr,
   service-public.fr ou la circulaire Cnav applicable.
2. **Chaque résultat est explicable.** Le moteur publicodes produit l'arbre de
   calcul complet, pas seulement le montant final.

## Pourquoi

La retraite et la prévoyance sont les deux domaines où l'écart entre le conseil
disponible et le conseil désintéressé est le plus grand : la plupart des
simulateurs en ligne sont des formulaires de génération de prospects pour un
contrat. Aucun ne publie sa règle de calcul.

Ce dépôt prend le parti inverse — le même que la DGFiP, qui publie le
[code source M de sa calculette](https://framagit.org/dgfip/ir-calcul), et que
l'Urssaf, qui publie les règles de mon-entreprise en publicodes.

## Contenu

| Module | Règles | Périmètre |
|---|---|---|
| Rachat de trimestres | [`src/rachat-trimestres.ts`](src/rachat-trimestres.ts), [`src/data/bareme-rachat-2026.ts`](src/data/bareme-rachat-2026.ts) | Barème Cnav 2026 complet (47 âges × 2 options × 3 tranches), tarif préférentiel « études supérieures », rachat de périodes de stage, décote au-delà de 62 ans, déduction fiscale intégrale |
| Pension de réversion | [`regles/reversion/2026.yaml`](regles/reversion/2026.yaml) | Régime général (54 %, âge, condition de ressources, montant minimum), Agirc-Arrco (60 %, effet du remariage), fonction publique (50 %) |
| Capital décès | [`regles/capital-deces/2026.yaml`](regles/capital-deces/2026.yaml) | Forfait du régime général, maintien de droits, régime des indépendants (actifs et retraités), capital orphelin |
| Plafond PER | [`regles/per/2026.yaml`](regles/per/2026.yaml) | Plafond de déduction des salariés (art. 163 quatervicies) et des travailleurs non salariés (art. 154 bis), part déductible d'un versement, économie d'impôt |

Le barème du rachat de trimestres est ingéré depuis la
[circulaire Cnav n° 2026-04 du 5 février 2026](https://legislation.lassuranceretraite.fr/Pdf/circulaire_cnav_2026_04_05022026.pdf)
et régénérable à l'identique : [`scripts/generer-bareme-rachat.py`](scripts/generer-bareme-rachat.py).

## Ce que le dépôt montre et que les tableaux officiels ne commentent pas

**Le barème de rachat est gelé depuis 2013.** La circulaire le dit : l'arrêté du
21 octobre 2012 a fixé le barème pour 2013, et « en l'absence de publication
d'un nouveau barème depuis cette date, le barème établi pour l'année 2013
demeure applicable pour les années 2014 à 2026 ». Seules les tranches de revenus
suivent le plafond de la sécurité sociale.

Le script de génération le vérifie arithmétiquement : chaque montant forfaitaire
du tableau 2026 est exactement le pourcentage publié appliqué au plafond de
**2013** (37 032 €), à l'arrondi d'affichage près — 2,07 € au pire. Si la Cnav
dégèle un jour le barème, le script refuse de générer plutôt que de produire un
fichier silencieusement faux.

Ce gel a une conséquence que personne ne signale : **la tranche intermédiaire
peut coûter plus cher que la tranche supérieure.** À 62 ans, un assuré à
47 000 € de revenu moyen paie 12,18 % × 47 000 = 5 725 € le trimestre, quand un
cadre à 90 000 € en paie 4 510. `coutRachat()` le détecte et le signale :

```ts
import { coutRachat } from "regles-sociales";

coutRachat({ age: 62, revenuAnnuelMoyen: 47_000, option: "taux seul" });
// {
//   tranche: "entre 75 % et 100 % du PASS",
//   coutUnitaire: 5725,
//   anomalieTrancheIntermediaire: true,
//   avertissements: ["À ce revenu, la tranche intermédiaire coûte plus cher …"],
//   …
// }
```

**Les trois réversions n'ont presque aucune règle commune.** Le seul régime
soumis à condition de ressources est celui qui verse les pensions les plus
modestes ; le remariage est sans effet au régime général, mais supprime
définitivement la réversion Agirc-Arrco. Un même survivant relevant des deux
voit donc une moitié de sa réversion plafonnée et l'autre pas — d'où le retour
séparé de chaque régime :

```ts
import { reversion } from "regles-sociales";

reversion({
  retraiteDeBase: 15_000,
  retraiteComplementaire: 9_000,
  ageSurvivant: 60,
  ressourcesSurvivant: 18_000,
});
// { regimeGeneral: 7001.6, agircArrco: 5400, total: 12401.6, depassement: 1098.4, … }
```

**Le plafond du PER ne porte pas sur la même année selon le statut.** Celui d'un
salarié se calcule sur les revenus et le plafond de sécurité sociale de l'année
*précédente* ; celui d'un travailleur non salarié sur l'année *en cours*. Les
deux planchers diffèrent donc de 2 %, et beaucoup d'outils appliquent la même
année aux deux.

## Utilisation

```bash
npm install
npm test          # 64 tests
npm run typecheck
```

```ts
import { coutRachat, reversion, capitalDeces, plafondPer } from "regles-sociales";
```

Chaque module publicodes expose aussi son moteur complet, pour obtenir l'arbre
d'explication plutôt que le seul montant :

```ts
import { creerMoteurReversion } from "regles-sociales";

const moteur = creerMoteurReversion();
moteur.evaluate("régime général . dépassement"); // nœud évalué, avec ses dépendances
```

## Vérification des sources

```bash
npm run verifier-sources
```

Tenu **hors CI** : un lien mort est une information à traiter, pas un build à
casser. Légifrance et economie.gouv.fr répondent 403 aux clients non
navigateurs — le script les signale « bloqué », pas « mort ».

## Limites du périmètre

Ce dépôt calcule le **coût** d'un rachat, pas son **rendement**. Le gain de
pension dépend de la carrière complète (durée d'assurance, salaire annuel moyen,
régimes complémentaires), que ce dépôt ne modélise pas. Pour une évaluation
personnelle, l'évaluation officielle de l'Assurance retraite fait foi.

Ne sont pas modélisés :

- **Rachat** — le gain de pension, la décote et le coefficient de
  proratisation, l'effet sur le coefficient de minoration Agirc-Arrco, les
  régimes des professions libérales réglementées, l'échelonnement du paiement et
  sa majoration d'indexation au-delà de douze mois.
- **Réversion** — majoration de 10 % pour trois enfants, majoration forfaitaire
  pour enfant à charge, partage entre ex-conjoints au prorata de la durée des
  mariages, condition de durée de mariage de la fonction publique, régimes
  spéciaux.
- **Capital décès** — capital décès de la fonction publique (régime distinct),
  ordre de dévolution entre bénéficiaires et délais de réclamation (un mois pour
  les prioritaires, deux ans ensuite), qui relèvent de règles de procédure et
  non d'un calcul.
- **PER** — report des plafonds non utilisés des années antérieures,
  mutualisation entre conjoints, versements sur un PER d'entreprise, et
  **fiscalité de sortie**.

Les paramètres transverses (PASS, SMIC, prélèvements sociaux, plafonds
d'épargne réglementée) vivent dans
[`financier-lab/baremes`](https://github.com/financier-lab/baremes) ; les règles
fiscales dans
[`financier-lab/calcul-impot`](https://github.com/financier-lab/calcul-impot).

## Licence

MIT.
