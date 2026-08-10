/**
 * Vérifie que chaque URL citée en `références:` répond encore.
 *
 *   npm run verifier-sources
 *
 * Hors CI volontairement : un lien mort est une information à traiter, pas un
 * build à casser. Certains sites (Légifrance, economie.gouv.fr) répondent 403
 * aux clients non navigateurs — signalés « bloqué », pas « mort ».
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RACINE = join(import.meta.dirname, "..", "regles");
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";

const urls = new Set<string>();
for (const f of readdirSync(RACINE, { recursive: true, encoding: "utf8" })) {
  if (!f.endsWith(".yaml")) continue;
  const contenu = readFileSync(join(RACINE, f), "utf8");
  for (const m of contenu.matchAll(/https:\/\/\S+/g)) urls.add(m[0].trim());
}

let morts = 0;

await Promise.all(
  [...urls].map(async (url) => {
    let etat: string;
    try {
      const r = await fetch(url, {
        redirect: "follow",
        headers: { "user-agent": UA },
        signal: AbortSignal.timeout(25_000),
      });
      if (r.ok) etat = `✓ ${r.status}`;
      else if (r.status === 403 || r.status === 429)
        etat = `~ ${r.status} (bloqué, à vérifier à la main)`;
      else {
        etat = `✗ ${r.status}`;
        morts++;
      }
    } catch (e) {
      etat = `✗ ${e instanceof Error ? e.message : String(e)}`;
      morts++;
    }
    console.log(`${etat.padEnd(36)} ${url}`);
  }),
);

console.log(`\n${urls.size} URL vérifiées, ${morts} injoignable(s).`);
process.exit(morts > 0 ? 1 : 0);
