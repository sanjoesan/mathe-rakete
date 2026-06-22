/* Selfcheck: erzeugt für jede Matheart × jedes Level viele Aufgaben und prüft
   die Invarianten. Aufruf:  node scripts/selfcheck.mjs
   Exit-Code 1 bei Problemen (für CI).

   generators.js ist ein Browser-Global-Skript (kein ES-Modul). Wir laden es
   in einer vm-Sandbox und holen die per module.exports bereitgestellten
   Funktionen heraus. */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

const sandbox = {
  module: { exports: {} }, console,
  Math, Number, String, Array, Object, Set, Map, JSON, isFinite, parseFloat, parseInt
};
vm.runInNewContext(read("generators.js"), sandbox);
const { buildTask, GENERATORS, parseNum, isPrime } = sandbox.module.exports;

/* Semantische Prüfung: hat eine Auswahl-Aufgabe GENAU eine richtige Antwort?
   Liefert die Anzahl gültiger Optionen oder null (Prädikat unbekannt → überspringen). */
function countCorrectOptions(t) {
  const num = (o) => Number(String(o).replace(",", "."));
  let m;
  if (/Primzahl/.test(t.q)) return t.options.filter((o) => isPrime(num(o))).length;
  if ((m = t.q.match(/durch <?b?>?(\d+)/))) { const d = +m[1]; return t.options.filter((o) => Number.isInteger(num(o)) && num(o) > 0 && num(o) % d === 0).length; }
  if ((m = t.q.match(/Teiler von (\d+)/))) { const n = +m[1]; return t.options.filter((o) => Number.isInteger(num(o)) && num(o) > 0 && n % num(o) === 0).length; }
  return null;
}

// Mathearten-IDs aus data.js ziehen (data.js ist ebenfalls Browser-global)
const block = (read("data.js").match(/const MATHEARTEN\s*=\s*\[([\s\S]*?)\];/) || [, ""])[1];
const artIds = [...block.matchAll(/id:\s*"([a-z0-9_]+)"/g)].map((m) => m[1]);

const REPEAT = 500;
let total = 0;
const problems = [];
const log = (m) => { if (problems.length < 60) problems.push(m); };

for (const id of artIds) {
  if (typeof GENERATORS[id] !== "function") log(`Matheart "${id}" hat keinen Generator.`);
}
for (const id of Object.keys(GENERATORS)) {
  if (!artIds.includes(id)) log(`Generator "${id}" fehlt in MATHEARTEN (data.js).`);
}

for (const id of artIds) {
  if (typeof GENERATORS[id] !== "function") continue;
  for (let level = 0; level < 6; level++) {
    for (let n = 0; n < REPEAT; n++) {
      total++;
      let t;
      try { t = buildTask(id, level); }
      catch (e) { log(`${id} L${level}: wirft Fehler – ${e.message}`); break; }
      const where = `${id} L${level}`;

      if (typeof t.q !== "string" || t.q.length < 1) log(`${where}: leere Frage`);
      if (typeof t.ansText !== "string" || t.ansText === "") log(`${where}: leere Lösung`);
      if (!t.tipp || String(t.tipp).length < 6) log(`${where}: tipp fehlt/zu kurz`);

      if (t.mode === "mc") {
        if (!Array.isArray(t.options) || t.options.length !== 4) { log(`${where}: braucht 4 Optionen (hat ${t.options ? t.options.length : 0}) – ${t.q}`); continue; }
        if (t.options.some((o) => typeof o !== "string")) log(`${where}: Optionen müssen Strings sein – ${t.q}`);
        if (new Set(t.options).size !== 4) log(`${where}: Optionen nicht eindeutig – [${t.options.join(", ")}] – ${t.q}`);
        if (!t.options.includes(t.correct)) log(`${where}: Lösung "${t.correct}" nicht in Optionen [${t.options.join(", ")}] – ${t.q}`);
        if (id === "teilbarkeit") {
          const nCorrect = countCorrectOptions(t);
          if (nCorrect !== null && nCorrect !== 1) log(`${where}: ${nCorrect} richtige Optionen statt genau 1 – [${t.options.join(", ")}] – ${t.q}`);
        }
      } else {
        if (!t.numeric) log(`${where}: Eingabe-Modus ohne numerische Lösung`);
        if (!t.accept(t.ansText)) log(`${where}: accept(ansText="${t.ansText}") = false – ${t.q}`);
        const off = (parseNum(t.ansText) + 1);
        if (t.accept(String(off).replace(".", ","))) log(`${where}: accept akzeptiert falsche Eingabe ${off} – ${t.q}`);
      }
      if (level <= 2 && t.mode !== "mc") log(`${where}: Level A–C sollte Multiple Choice sein – ${t.q}`);
    }
  }
}

if (problems.length) {
  console.error(`\n❌ Selfcheck: ${problems.length} Problem(e) bei ${total} geprüften Aufgaben:\n`);
  console.error("   " + problems.join("\n   "));
  process.exit(1);
}
console.log(`\n✅ Selfcheck OK — ${total} Aufgaben über ${artIds.length} Mathearten × 6 Level geprüft, keine Fehler.`);
