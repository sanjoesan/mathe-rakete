# Mathe-Rakete 🚀

> Rechne dich durch die Galaxie!

Ein spielerisches **Mathe-Training für Kinder von 8 bis 14 Jahren**. Jede Runde besteht aus **5 Aufgaben**
aus über **20 Mathearten** – von Plus, Minus, Mal, Geteilt über Brüche, Prozent und Geometrie bis zu
Textaufgaben und Gleichungen. In **6 Schwierigkeitsleveln A–F**: auf den leichten Leveln tippt man die
richtige Antwort aus **4 Vorschlägen** an, auf den schweren tippt man die Lösung selbst über ein **Ziffernfeld** ein.

Die Aufgaben werden **zur Laufzeit per Generator** erzeugt – dadurch gibt es praktisch **unendlich viele,
immer neue** Aufgaben (über **70 000 verschiedene Aufgaben-Vorlagen** wurden getestet, die konkreten
Zahlen variieren bei jeder Aufgabe neu).

Reine statische Client-App – **kein Build-Schritt zum Spielen, keine Server, keine Tracker**.
Einfach `index.html` im Browser öffnen.

## ✨ Features

- **6 Schwierigkeitslevel A–F**
  - **A–C:** Multiple Choice – die richtige Antwort aus 4 Vorschlägen antippen.
  - **D–F:** Lösung selbst über ein kindgerechtes Ziffernfeld eintippen (Tastatur geht auch).
- **24 Mathearten** in 4 Bereichen:
  - **Grundrechenarten:** Addition, Subtraktion, Multiplikation, Division, kleines 1×1, Kopfrechnen
  - **Brüche, Prozent & Dezimal:** Bruchrechnen, Prozentrechnen, Dezimalzahlen, Runden, Umwandeln
  - **Geometrie & Größen:** Fläche & Umfang, Volumen, Maßeinheiten, Geld, Zeit & Uhr, Winkel
  - **Textaufgaben & Algebra:** Textaufgaben, Gleichungen, Zahlenrätsel, Zahlenfolgen, negative Zahlen, Teilbarkeit & Primzahlen, Potenzen & Wurzeln
- **Zu jeder Aufgabe ein Merksatz / Lösungsweg** – auch nach Fehlern wird erklärt, wie es geht.
- **Lernfortschritt:** XP, Spieler-Level, Sterne, Tages-Serie, gemeisterte Mathearten.
- **Über 50 Abzeichen** zum Freischalten.
- **12 Design-Skins** (Mathe, Weltraum, Tiefsee, Dschungel, Feenzauber, Zuckerwelt, Roboterfabrik,
  Dino-Land, Regenbogen, Drachenhöhle, Tierwald, Sternennacht).
- Soundeffekte, optionales Vorlesen, Konfetti, voll **responsiv** (Handy/Tablet/PC).
- Fortschritt wird lokal im Browser gespeichert (`localStorage`) – nichts verlässt das Gerät.

## 🗂️ Projektstruktur

| Datei / Ordner          | Inhalt |
|-------------------------|--------|
| `index.html`            | Statische Struktur (Topbar, Home, Spielansicht, Modals) |
| `data.js`               | Stammdaten: Level A–F, Bereiche, Mathearten, Design-Skins, Abzeichen |
| `generators.js`         | **Aufgaben-Generatoren** (ein `gen(level)` je Matheart) + `buildTask()` |
| `app.js`                | Spiel-Logik: State (localStorage), Rendering, Spielablauf, Ziffernfeld, Sounds |
| `styles.css`            | Komplettes Design inkl. aller Skins & Responsive |
| `scripts/selfcheck.mjs` | Prüft alle Generatoren × Level (Invarianten) |
| `tests/app.test.mjs`    | jsdom-Integrationstests + Datenintegrität |

### Generator-Schema

Jede Matheart ist eine Funktion `gen(level)` mit `level = 0..5` (= A..F), die eine Roh-Aufgabe liefert:

```js
{
  q: "7 · 8 = ?",        // Frage (HTML erlaubt)
  ansNum: 56,             // numerische Lösung (für Eingabe-Vergleich)
  ansText: "56",          // Lösung als Anzeige-Text
  unit: "",               // optionale Einheit, z.B. "cm²", "€", "%"
  tipp: "Zerlege: 7·8 = 7·4 + 7·4 …",  // Merksatz / Lösungsweg
  mc: false               // optional true: immer Multiple Choice (z.B. Bruch-Ergebnisse)
}
```

`buildTask(artId, level)` macht daraus die fertige Aufgabe: entscheidet **Multiple Choice** (A–C) vs.
**Eingabe** (D–F), erzeugt 4 plausible Antwortoptionen und liefert `accept(eingabe)` zum Prüfen
(akzeptiert `1,5`, `1.5`, `3/4`, typografisches Minus usw.).

## 🛠️ Entwicklung

```bash
npm install        # nur für Tests nötig (jsdom)
npm run check      # Syntax-Check (node --check)
npm run selfcheck  # alle Generatoren × Level auf Invarianten prüfen
npm test           # jsdom-Integrationstests
```

Neue Matheart? Generator in `generators.js` (`GENERATORS[id]`) ergänzen und denselben `id` als Eintrag
in `MATHEARTEN` (`data.js`) hinzufügen, dann `npm run selfcheck` und `npm test`.

## 🚀 Deployment

Statische Seite via **GitHub Pages** (Branch `main`, Ordner `/`). Die Datei `.nojekyll`
sorgt dafür, dass Pages die Dateien unverändert ausliefert.

## 📄 Lizenz

[MIT](LICENSE) © 2026 Josef Schnelzer (sanjoesan)

---

Schwester-Projekt: **[Rechtschreib-Rakete](https://github.com/sanjoesan/rechtschreib-rakete)** – dasselbe
Spielprinzip für die deutsche Rechtschreibung.
