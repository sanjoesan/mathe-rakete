/* =========================================================
   Mathe-Rakete 🚀 — Stammdaten
   ---------------------------------------------------------
   Diese Datei enthält KEINE Aufgaben, sondern:
   • LEVELS     — die 6 Schwierigkeitslevel A–F
   • GRUPPEN    — Bereiche (für die Filterleiste)
   • MATHEARTEN — die Mathearten (id, name, emoji, farbe, gruppe)
   • DESIGNS    — einstellbare Design-Skins (Mathe, Weltraum, Tiefsee …)
   • ACHIEVEMENTS — Abzeichen (deklarative Bedingungen)

   Die Aufgaben werden zur Laufzeit von  generators.js  erzeugt
   (ein Generator pro Matheart, Level 0–5 = A–F). Dadurch gibt es
   praktisch unendlich viele, immer neue Aufgaben.

   Level → Eingabe:  A,B,C (Index 0–2) = Multiple Choice (4 Antworten)
                     D,E,F (Index 3–5) = Lösung selbst eintippen
   (Ein Generator kann eine einzelne Aufgabe per  mc:true  trotzdem
    als Multiple-Choice erzwingen, z.B. bei Bruch-Ergebnissen.)
   ========================================================= */

/* ---------- Die 6 Schwierigkeitslevel A–F ---------- */
const LEVELS = [
  { id: "A", idx: 0, name: "Start",    emoji: "🟢", farbe: "#22a06b", eingabe: "mc",
    blurb: "Ganz leicht – perfekt zum Warmrechnen." },
  { id: "B", idx: 1, name: "Leicht",   emoji: "🔵", farbe: "#2f8fd0", eingabe: "mc",
    blurb: "Schon ein kleines bisschen mehr." },
  { id: "C", idx: 2, name: "Mittel",   emoji: "🟡", farbe: "#e0a516", eingabe: "mc",
    blurb: "Mittelschwer – jetzt wird gerechnet." },
  { id: "D", idx: 3, name: "Knifflig", emoji: "🟠", farbe: "#e8771f", eingabe: "input",
    blurb: "Knifflig – ab hier tippst du selbst ein." },
  { id: "E", idx: 4, name: "Schwer",   emoji: "🔴", farbe: "#d23f3f", eingabe: "input",
    blurb: "Schwer – nur für geübte Rechner." },
  { id: "F", idx: 5, name: "Profi",    emoji: "🟣", farbe: "#7b3fd2", eingabe: "input",
    blurb: "Profi-Level – die Königsklasse!" }
];
const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
const ROUND_SIZE = 5; // Aufgaben pro Runde

/* ---------- Bereiche (Filterleiste) ---------- */
const GRUPPEN = [
  { id: "alle",  name: "Alle",                       emoji: "✨" },
  { id: "grund", name: "Grundrechenarten",           emoji: "➕" },
  { id: "bruch", name: "Brüche, Prozent & Dezimal",  emoji: "🍕" },
  { id: "geo",   name: "Geometrie & Größen",         emoji: "📐" },
  { id: "text",  name: "Textaufgaben & Algebra",     emoji: "📖" }
];

/* ---------- Mathearten ---------- */
/* id MUSS zu einem Generator in generators.js (GENERATORS[id]) passen. */
const MATHEARTEN = [
  // — Grundrechenarten —
  { id: "addition",       name: "Addition (+)",        emoji: "➕", farbe: "#2e7d32", gruppe: "grund" },
  { id: "subtraktion",    name: "Subtraktion (−)",     emoji: "➖", farbe: "#c62828", gruppe: "grund" },
  { id: "multiplikation", name: "Multiplikation (·)",  emoji: "✖️", farbe: "#1565c0", gruppe: "grund" },
  { id: "division",       name: "Division (:)",        emoji: "➗", farbe: "#6a1b9a", gruppe: "grund" },
  { id: "einmaleins",     name: "Das kleine 1×1",      emoji: "🔢", farbe: "#00838f", gruppe: "grund" },
  { id: "kopfrechnen",    name: "Kopfrechnen",         emoji: "🧠", farbe: "#ad1457", gruppe: "grund" },

  // — Brüche, Prozent & Dezimal —
  { id: "bruchrechnen",   name: "Bruchrechnen",        emoji: "🍕", farbe: "#e64a19", gruppe: "bruch" },
  { id: "prozent",        name: "Prozentrechnen",      emoji: "💯", farbe: "#00897b", gruppe: "bruch" },
  { id: "dezimal",        name: "Dezimalzahlen",       emoji: "🔟", farbe: "#5e35b1", gruppe: "bruch" },
  { id: "runden",         name: "Runden & Schätzen",   emoji: "🔄", farbe: "#455a64", gruppe: "bruch" },
  { id: "umwandeln",      name: "Bruch · Dezimal · %", emoji: "🔀", farbe: "#0097a7", gruppe: "bruch" },

  // — Geometrie & Größen —
  { id: "flaeche",        name: "Fläche & Umfang",     emoji: "📐", farbe: "#3949ab", gruppe: "geo" },
  { id: "volumen",        name: "Volumen",             emoji: "📦", farbe: "#6d4c41", gruppe: "geo" },
  { id: "einheiten",      name: "Maßeinheiten",        emoji: "📏", farbe: "#0277bd", gruppe: "geo" },
  { id: "geld",           name: "Rechnen mit Geld",    emoji: "💶", farbe: "#2e7d32", gruppe: "geo" },
  { id: "zeit",           name: "Zeit & Uhr",          emoji: "🕐", farbe: "#5d4037", gruppe: "geo" },
  { id: "winkel",         name: "Winkel",              emoji: "🧭", farbe: "#c0392b", gruppe: "geo" },

  // — Textaufgaben & Algebra —
  { id: "textaufgaben",   name: "Textaufgaben",        emoji: "📖", farbe: "#8d6e63", gruppe: "text" },
  { id: "gleichungen",    name: "Gleichungen (x)",     emoji: "⚖️", farbe: "#283593", gruppe: "text" },
  { id: "zahlenraetsel",  name: "Zahlenrätsel",        emoji: "🔍", farbe: "#546e7a", gruppe: "text" },
  { id: "folgen",         name: "Zahlenfolgen",        emoji: "📈", farbe: "#00695c", gruppe: "text" },
  { id: "negative",       name: "Negative Zahlen",     emoji: "🌡️", farbe: "#1565c0", gruppe: "text" },
  { id: "teilbarkeit",    name: "Teilbarkeit & Primzahlen", emoji: "🧮", farbe: "#6a1b9a", gruppe: "text" },
  { id: "potenzen",       name: "Potenzen & Wurzeln",  emoji: "🔺", farbe: "#d84315", gruppe: "text" }
];
const ART_BY_ID = Object.fromEntries(MATHEARTEN.map((a) => [a.id, a]));
const ART_GRUPPE = Object.fromEntries(MATHEARTEN.map((a) => [a.id, a.gruppe]));

/* ---------- Design-Skins (oben über 🎨 oder auf der Startseite wählbar) ---------- */
/* Jeder Skin = CSS-Klasse  skin-<id>  am <body>. */
const DESIGNS = [
  { id: "mathe",        name: "Mathe (Standard)",  emoji: "🚀", farbe: "#0d9488" },
  { id: "weltraum",     name: "Weltraum",          emoji: "🌌", farbe: "#1a237e" },
  { id: "ozean",        name: "Tiefsee",           emoji: "🐠", farbe: "#0277bd" },
  { id: "dschungel",    name: "Dschungel",         emoji: "🌴", farbe: "#2e7d32" },
  { id: "feen",         name: "Feenzauber",        emoji: "🧚", farbe: "#ec5fa0" },
  { id: "suessigkeiten",name: "Zuckerwelt",        emoji: "🍭", farbe: "#ec407a" },
  { id: "roboter",      name: "Roboterfabrik",     emoji: "🤖", farbe: "#546e7a" },
  { id: "dino",         name: "Dino-Land",         emoji: "🦕", farbe: "#558b2f" },
  { id: "regenbogen",   name: "Regenbogen",        emoji: "🌈", farbe: "#d500f9" },
  { id: "drache",       name: "Drachenhöhle",      emoji: "🐉", farbe: "#b71c1c" },
  { id: "tiere",        name: "Tierwald",          emoji: "🦊", farbe: "#e67e22" },
  { id: "nacht",        name: "Sternennacht",      emoji: "🌙", farbe: "#263238" }
];

/* =========================================================
   ACHIEVEMENTS  —  Abzeichen
   Bedingung deklarativ:  { stat, val }  → freigeschaltet, sobald stats[stat] >= val.
   stats werden in app.js geführt (siehe computeStats / state.stats).
   ========================================================= */
const ACHIEVEMENTS = [
  // — Gesamt gelöste Aufgaben —
  { id: "start",     name: "Countdown!",          emoji: "🚀", stat: "geloest",   val: 1,    txt: "Deine erste Aufgabe ist geschafft." },
  { id: "los10",     name: "Abheben",             emoji: "🛫", stat: "geloest",   val: 10,   txt: "10 Aufgaben gelöst." },
  { id: "los25",     name: "Im Orbit",            emoji: "🛰️", stat: "geloest",   val: 25,   txt: "25 Aufgaben gelöst." },
  { id: "los50",     name: "Rechen-Astronaut",    emoji: "👨‍🚀", stat: "geloest",  val: 50,   txt: "50 Aufgaben gelöst." },
  { id: "los100",    name: "Hundert-Marke",       emoji: "💯", stat: "geloest",   val: 100,  txt: "100 Aufgaben gelöst." },
  { id: "los250",    name: "Zahlengalaxie",       emoji: "🌠", stat: "geloest",   val: 250,  txt: "250 Aufgaben gelöst." },
  { id: "los500",    name: "Lichtgeschwindigkeit",emoji: "⚡", stat: "geloest",   val: 500,  txt: "500 Aufgaben gelöst." },
  { id: "los1000",   name: "Tausend Sterne",      emoji: "🌌", stat: "geloest",   val: 1000, txt: "1000 Aufgaben gelöst." },

  // — Sterne —
  { id: "stern10",   name: "Sternensammler",      emoji: "⭐", stat: "sterne",    val: 10,   txt: "10 Sterne gesammelt." },
  { id: "stern50",   name: "Sternenstaub",        emoji: "✨", stat: "sterne",    val: 50,   txt: "50 Sterne gesammelt." },
  { id: "stern100",  name: "Sternschnuppe",       emoji: "💫", stat: "sterne",    val: 100,  txt: "100 Sterne gesammelt." },
  { id: "stern250",  name: "Sternbild",           emoji: "🌟", stat: "sterne",    val: 250,  txt: "250 Sterne gesammelt." },
  { id: "stern500",  name: "Sternenmeer",         emoji: "🌠", stat: "sterne",    val: 500,  txt: "500 Sterne gesammelt." },
  { id: "stern1000", name: "Sternenkaiser",       emoji: "👑", stat: "sterne",    val: 1000, txt: "1000 Sterne gesammelt." },

  // — Auf Anhieb richtig (ohne Fehlversuch) —
  { id: "perf1",     name: "Volltreffer",         emoji: "🎯", stat: "perfekt",   val: 1,    txt: "Erste Aufgabe auf Anhieb richtig." },
  { id: "perf25",    name: "Treffsicher",         emoji: "🏹", stat: "perfekt",   val: 25,   txt: "25 Aufgaben auf Anhieb richtig." },
  { id: "perf100",   name: "Scharfschütze",       emoji: "🦅", stat: "perfekt",   val: 100,  txt: "100 Aufgaben auf Anhieb richtig." },
  { id: "perf250",   name: "Makellos",            emoji: "💎", stat: "perfekt",   val: 250,  txt: "250 Aufgaben auf Anhieb richtig." },

  // — Perfekte Runden (alle 5 auf Anhieb) —
  { id: "round1",    name: "Saubere Runde",       emoji: "🧼", stat: "perfektRunden", val: 1,  txt: "Eine Runde komplett ohne Fehler." },
  { id: "round10",   name: "Perfektionist",       emoji: "🏆", stat: "perfektRunden", val: 10, txt: "10 perfekte Runden gespielt." },
  { id: "round25",   name: "Fehlerlos durchs All",emoji: "🛸", stat: "perfektRunden", val: 25, txt: "25 perfekte Runden gespielt." },

  // — Tagesserie (Streak) —
  { id: "streak2",   name: "Dranbleiber",         emoji: "📌", stat: "streakBest", val: 2,   txt: "2 Tage in Folge geübt." },
  { id: "streak3",   name: "Drei am Stück",       emoji: "🔥", stat: "streakBest", val: 3,   txt: "3 Tage in Folge geübt." },
  { id: "streak7",   name: "Wochenheld",          emoji: "🗓️", stat: "streakBest", val: 7,   txt: "7 Tage in Folge geübt." },
  { id: "streak14",  name: "Zwei Wochen!",        emoji: "🏅", stat: "streakBest", val: 14,  txt: "14 Tage in Folge geübt." },
  { id: "streak30",  name: "Monatsmeister",       emoji: "👑", stat: "streakBest", val: 30,  txt: "30 Tage in Folge geübt." },

  // — Combo (perfekte Runden hintereinander) —
  { id: "combo3",    name: "Dreierkette",         emoji: "🔗", stat: "comboBest",  val: 3,   txt: "3 perfekte Runden hintereinander." },
  { id: "combo5",    name: "Fünferserie",         emoji: "🎲", stat: "comboBest",  val: 5,   txt: "5 perfekte Runden hintereinander." },
  { id: "combo10",   name: "Unaufhaltbar",        emoji: "🌪️", stat: "comboBest",  val: 10,  txt: "10 perfekte Runden hintereinander." },

  // — Level A–F —
  { id: "lvlA",      name: "A wie Anfang",        emoji: "🟢", stat: "levelA",     val: 20,  txt: "20 Aufgaben auf Level A gelöst." },
  { id: "lvlC",      name: "Mittendrin",          emoji: "🟡", stat: "levelC",     val: 20,  txt: "20 Aufgaben auf Level C gelöst." },
  { id: "lvlD",      name: "Selbst getippt",      emoji: "🟠", stat: "levelD",     val: 20,  txt: "20 Aufgaben auf Level D gelöst." },
  { id: "lvlF",      name: "Profi-Pilot",         emoji: "🟣", stat: "levelF",     val: 20,  txt: "20 Aufgaben auf Level F gelöst." },
  { id: "alleLevel", name: "Allrounder",          emoji: "🎖️", stat: "alleLevel",  val: 1,   txt: "Auf allen 6 Leveln je 5 Aufgaben gelöst." },

  // — Bereiche gemeistert —
  { id: "grund50",   name: "Grundrechen-Held",    emoji: "➕", stat: "areaGrund",  val: 50,  txt: "50 Grundrechenaufgaben gelöst." },
  { id: "grund200",  name: "Rechenmaschine",      emoji: "🤖", stat: "areaGrund",  val: 200, txt: "200 Grundrechenaufgaben gelöst." },
  { id: "bruch50",   name: "Bruch-Boss",          emoji: "🍕", stat: "areaBruch",  val: 50,  txt: "50 Aufgaben mit Brüchen/Prozent/Dezimal." },
  { id: "geo50",     name: "Geometrie-Genie",     emoji: "📐", stat: "areaGeo",    val: 50,  txt: "50 Geometrie- & Größen-Aufgaben." },
  { id: "text50",    name: "Text-Detektiv",       emoji: "📖", stat: "areaText",   val: 50,  txt: "50 Textaufgaben & Gleichungen gelöst." },

  // — Mathearten erkundet —
  { id: "art1",      name: "Neugierig",           emoji: "🧭", stat: "arten",      val: 1,   txt: "Deine erste Matheart gespielt." },
  { id: "art5",      name: "Entdecker",           emoji: "🌍", stat: "arten",      val: 5,   txt: "5 verschiedene Mathearten gespielt." },
  { id: "art10",     name: "Vielrechner",         emoji: "🧳", stat: "arten",      val: 10,  txt: "10 verschiedene Mathearten gespielt." },
  { id: "artAll",    name: "Alleskönner",         emoji: "🏆", stat: "arten",      val: 24,  txt: "Alle Mathearten ausprobiert." },

  // — Mathearten gemeistert (≥ 25 Aufgaben in einer Art) —
  { id: "meister1",  name: "Arten-Meister",       emoji: "🥇", stat: "gemeistert", val: 1,   txt: "Eine Matheart gemeistert (25 Aufgaben)." },
  { id: "meister5",  name: "Fünffach-Meister",    emoji: "🏅", stat: "gemeistert", val: 5,   txt: "5 Mathearten gemeistert." },
  { id: "meister10", name: "Großmeister",         emoji: "👑", stat: "gemeistert", val: 10,  txt: "10 Mathearten gemeistert." },

  // — Besondere —
  { id: "level5",    name: "Aufgestiegen",        emoji: "📈", stat: "level",      val: 5,   txt: "Spieler-Level 5 erreicht." },
  { id: "level10",   name: "Routinier",           emoji: "🎓", stat: "level",      val: 10,  txt: "Spieler-Level 10 erreicht." },
  { id: "level20",   name: "Mathe-Raketen-Profi", emoji: "🚀", stat: "level",      val: 20,  txt: "Spieler-Level 20 erreicht." },
  { id: "blitz",     name: "Blitzschnell",        emoji: "⚡", stat: "blitz",      val: 1,   txt: "Eine Aufgabe in unter 5 Sekunden gelöst." },
  { id: "blitz25",   name: "Wirbelwind",          emoji: "🌪️", stat: "blitz",      val: 25,  txt: "25 Aufgaben blitzschnell gelöst." },
  { id: "nachteule", name: "Nachteule",           emoji: "🦉", stat: "nachtSkin",  val: 1,   txt: "Das Sternennacht-Design ausprobiert." },
  { id: "stylist",   name: "Designer-Auge",       emoji: "🎨", stat: "skins",      val: 5,   txt: "5 verschiedene Designs ausprobiert." }
];

/* Im Browser global; in Node (Tests) exportierbar. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    LEVELS, LEVEL_BY_ID, ROUND_SIZE, GRUPPEN, MATHEARTEN, ART_BY_ID, ART_GRUPPE, DESIGNS, ACHIEVEMENTS
  };
}
