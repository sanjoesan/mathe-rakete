# CLAUDE.md

Kurzanleitung für die Arbeit an **Mathe-Rakete 🚀**.

## Was das ist
Statische, deutschsprachige Web-App: Mathe-Training für Kinder (8–14). Pro Runde **5 Aufgaben** aus
einer gewählten **Matheart** auf einem von **6 Leveln A–F**. Level A–C = Multiple Choice (4 Antworten),
Level D–F = Lösung selbst per Ziffernfeld eintippen. Aufgaben werden **zur Laufzeit generiert**
(kein Korpus, kein Build-Schritt). `index.html` öffnen.

## Dateien
- `index.html` lädt in Reihenfolge `data.js` → `generators.js` → `app.js`, dazu `styles.css`.
- `data.js`: `LEVELS` (A–F), `GRUPPEN`, `MATHEARTEN`, `DESIGNS`, `ACHIEVEMENTS`, `ROUND_SIZE` (globale `const`s).
- `generators.js`: ein `gen(level)` je Matheart in `GENERATORS`, plus `buildTask()`, `fmt()`, `parseNum()`.
  Reines Browser-Global-Skript; für Node (Tests/Selfcheck) via `module.exports` ladbar.
- `app.js`: State (localStorage `mathe_v1`), Spielablauf, Rendering, Ziffernfeld, Sounds, Abzeichen, Skins.
- `scripts/selfcheck.mjs`: lädt `generators.js` in einer `vm`-Sandbox, prüft alle Arten × Level.
- `tests/app.test.mjs`: jsdom-Integration + Invarianten.

## Befehle
```bash
npm run check      # node --check app.js data.js generators.js
npm run selfcheck  # alle Generatoren × 6 Level auf Invarianten prüfen
npm test           # jsdom-Integration
```

## Aufgaben ändern / Matheart ergänzen
1. Generator in `generators.js` schreiben: Funktion `name(L)` mit `L = 0..5`, gibt
   `{ q, ansNum, ansText, unit?, tipp, mc?, options? }` zurück. Hilfen: `T()`, `rng`, `fmt`,
   `numOpts`, `fracText`. In `GENERATORS` registrieren (Schlüssel = id).
2. Gleichen `id` als Eintrag in `MATHEARTEN` (`data.js`) ergänzen (`name`, `emoji`, `farbe`, `gruppe`).
3. Regeln: Level A–C werden automatisch Multiple Choice; D–F werden Eingabe, sofern `ansNum`
   numerisch ist und nicht `mc:true`. Nicht-numerische Lösungen (z.B. Uhrzeit) brauchen `options`
   und werden immer MC. Optionen müssen 4 eindeutige Strings sein, einer == `ansText`.
4. `npm run selfcheck` bis „✅ OK", dann `npm test`.

## Konventionen
- UI-Sprache Deutsch, Kommentare Deutsch.
- Dezimal mit Komma (`fmt`), Eingabe-Vergleich tolerant (`parseNum` akzeptiert `,`/`.`/`a/b`/typo-Minus).
- Design über CSS-Variablen; Skins überschreiben sie in `body.skin-<id>`.
- Neuer Skin = Eintrag in `DESIGNS` (data.js) + `.skin-<id>`-Block in styles.css.
- Neues Abzeichen = Eintrag in `ACHIEVEMENTS` mit `{stat, val}`; `stat` muss in `computeStats()` (app.js) existieren.
