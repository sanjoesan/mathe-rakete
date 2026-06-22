/* =========================================================
   Mathe-Rakete 🚀 — Aufgaben-Generatoren
   ---------------------------------------------------------
   Pro Matheart eine Funktion  gen(level)  mit  level = 0..5  (= A..F).
   Sie liefert eine "Roh-Aufgabe":
   {
     q,        // Frage als HTML-String, z.B. "7 · 8 = ?"
     ansNum,   // numerische Lösung (für Eingabe-Vergleich); null = nicht-numerisch
     ansText,  // Lösung als Anzeige-Text, z.B. "56", "3/4", "1,5"
     unit,     // optionale Einheit hinter Eingabe/Lösung, z.B. "cm²", "€", "%"
     tipp,     // Merksatz / Lösungsweg
     options,  // optional: feste 4 Auswahl-Optionen (für nicht-numerische Lösungen)
     mc,       // optional true: diese Aufgabe IMMER als Multiple-Choice
     optSpread // optional: Streubreite für automatische Distraktoren
   }

   buildTask(artId, level)  baut daraus die fertige Aufgabe inkl.
   Modus (mc/input), 4 Optionen und  accept(eingabe).
   Reine Funktionen, kein Zustand — überall identisch nutzbar.
   ========================================================= */
"use strict";

/* ---------- Zufalls- & Format-Helfer ---------- */
const rng = {
  int: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
  pick: (a) => a[Math.floor(Math.random() * a.length)],
  bool: () => Math.random() < 0.5,
  chance: (p) => Math.random() < p
};
function shuffleArr(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* Zahl deutsch formatieren: Ganzzahl plain, sonst mit Dezimal-Komma. */
function fmt(n) {
  if (typeof n === "string") return n;
  if (!isFinite(n)) return String(n);
  if (Number.isInteger(n)) return String(n);
  const s = (Math.round(n * 1e6) / 1e6).toString();
  return s.replace(".", ",");
}
/* Eingabe → Zahl: akzeptiert "1,5", "1.5", "3/4", entfernt gängige Einheiten. */
function parseNum(raw) {
  if (raw == null) return NaN;
  let s = String(raw).trim().toLowerCase();
  s = s.replace(/[−–—]/g, "-"); // typografisches Minus/Gedankenstrich → ASCII-Minus
  s = s.replace(/(cm³|cm²|m²|m³|cm|mm|km|kg|ml|°|€|%|min|std|stück|l\b|g\b|m\b|h\b)/g, "");
  s = s.replace(/\s+/g, "");
  if (s === "" || s === "-") return NaN;
  if (s.includes("/")) {
    const parts = s.split("/");
    if (parts.length !== 2) return NaN;
    const a = parseFloat(parts[0].replace(",", ".")), b = parseFloat(parts[1].replace(",", "."));
    if (!isFinite(a) || !isFinite(b) || b === 0) return NaN;
    return a / b;
  }
  return parseFloat(s.replace(",", "."));
}
const normStr = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");

/* 4 Auswahl-Optionen (als Strings) inkl. der richtigen Lösung. */
function numOpts(ans, ansText, spread) {
  const out = new Set([ansText]);
  const isInt = Number.isInteger(ans);
  const base = spread || Math.max(2, Math.round(Math.abs(ans) * 0.2)) || 2;
  let guard = 0;
  while (out.size < 4 && guard++ < 300) {
    let d;
    if (isInt) {
      d = ans + (rng.bool() ? 1 : -1) * rng.int(1, Math.max(1, base));
    } else {
      const step = rng.int(1, Math.max(1, Math.round(base * 10))) / 10;
      d = Math.round((ans + (rng.bool() ? 1 : -1) * step) * 1000) / 1000;
    }
    const ds = fmt(d);
    if (ds !== ansText) out.add(ds);
  }
  let k = 1;
  while (out.size < 4) { const ds = fmt(ans + k); if (ds !== ansText) out.add(ds); k++; }
  return shuffleArr([...out]);
}
/* eindeutige String-Optionen aus einer Kandidatenliste (1. Eintrag = richtig) */
function fixedOpts(correct, candidates) {
  const out = [String(correct)];
  for (const c of candidates) {
    const cs = String(c);
    if (!out.includes(cs)) out.push(cs);
    if (out.length === 4) break;
  }
  let k = 1;
  while (out.length < 4) { const cs = String((Number(correct) || 0) + k); if (!out.includes(cs)) out.push(cs); k++; }
  return shuffleArr(out);
}
/* 4 String-Optionen mit GARANTIERT genau einer richtigen Lösung.
   makeWrong() liefert einen Distraktor-Kandidaten, isValid(x) === true bedeutet
   "ist (auch) richtig" und wird darum niemals als Distraktor zugelassen. So kann
   bei Aufgaben wie „Welche Zahl ist eine Primzahl?" nie eine zweite richtige
   Antwort in die Auswahl rutschen. */
function mcWrong(correct, makeWrong, isValid) {
  const cs = String(correct);
  const out = new Set([cs]);
  let guard = 0;
  while (out.size < 4 && guard++ < 1000) {
    const x = makeWrong();
    if (x == null || (isValid && isValid(x))) continue;
    const s = String(x);
    if (s !== cs) out.add(s);
  }
  // Notfall-Auffüllung: deterministisch einen sicheren (nicht-richtigen) Wert suchen.
  for (let x = 2; out.size < 4 && x < 100000; x++) {
    if (isValid && isValid(x)) continue;
    const s = String(x);
    if (s !== cs && !out.has(s)) out.add(s);
  }
  return shuffleArr([...out]);
}
function divisors(n) { const r = []; for (let i = 1; i <= n; i++) if (n % i === 0) r.push(i); return r; }

/* ---------- Bruch-Helfer ---------- */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
function reduceFrac(n, d) { const g = gcd(n, d); return [n / g, d / g]; }
const UNI = {
  "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "3/4": "¾", "1/5": "⅕", "2/5": "⅖",
  "3/5": "⅗", "4/5": "⅘", "1/6": "⅙", "5/6": "⅚", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞"
};
function fracText(n, d) {
  [n, d] = reduceFrac(n, d);
  if (d === 1) return String(n);
  return UNI[n + "/" + d] || (n + "/" + d);
}

/* kleines Helferchen für Standard-Aufgaben */
function T(q, ansNum, tipp, extra) {
  return Object.assign({ q, ansNum, ansText: fmt(ansNum), tipp }, extra || {});
}

/* =========================================================
   GRUNDRECHENARTEN
   ========================================================= */
function addition(L) {
  let a, b, c = 0, q;
  if (L === 0) { a = rng.int(1, 9); b = rng.int(1, 9); }
  else if (L === 1) { a = rng.int(10, 49); b = rng.int(2, 9); }
  else if (L === 2) { a = rng.int(11, 89); b = rng.int(11, 99); }
  else if (L === 3) { a = rng.int(100, 899); b = rng.int(50, 199); }
  else if (L === 4) { a = rng.int(120, 999); b = rng.int(120, 999); }
  else { a = rng.int(100, 999); b = rng.int(100, 999); c = rng.int(100, 999); }
  const sum = a + b + c;
  q = c ? `${a} + ${b} + ${c} = ?` : `${a} + ${b} = ?`;
  const tipp = L <= 1
    ? "Zähle vom größeren Wert aus weiter."
    : "Addiere schrittweise: erst die Hunderter, dann die Zehner, dann die Einer.";
  return T(q, sum, tipp);
}

function subtraktion(L) {
  let a, b;
  if (L === 0) { a = rng.int(5, 18); b = rng.int(1, a); }
  else if (L === 1) { a = rng.int(20, 60); b = rng.int(2, 9); }
  else if (L === 2) { a = rng.int(35, 99); b = rng.int(11, a - 1); }
  else if (L === 3) { a = rng.int(200, 900); b = rng.int(50, a - 1); }
  else if (L === 4) { a = rng.int(300, 999); b = rng.int(120, a - 1); }
  else { a = rng.int(1000, 9000); b = rng.int(150, a - 1); }
  const tipp = L <= 1
    ? "Zähle vom kleineren Wert nach oben bis zum großen."
    : "Subtrahiere schrittweise oder ergänze: Wie viel fehlt von " + b + " bis " + a + "?";
  return T(`${a} − ${b} = ?`, a - b, tipp);
}

function multiplikation(L) {
  let a, b;
  if (L === 0) { a = rng.int(2, 5); b = rng.int(2, 5); }
  else if (L === 1) { a = rng.int(2, 9); b = rng.int(2, 9); }
  else if (L === 2) { a = rng.int(11, 99); b = rng.int(2, 9); }
  else if (L === 3) { a = rng.int(11, 30); b = rng.int(11, 20); }
  else if (L === 4) { a = rng.int(12, 99); b = rng.int(12, 99); }
  else { a = rng.int(100, 999); b = rng.int(11, 99); }
  const tipp = L <= 1
    ? "Denk an die Reihe aus dem kleinen Einmaleins."
    : `Zerlege: ${a} · ${b} = ${a} · ${b - (b % 10)} + ${a} · ${b % 10}.`;
  return T(`${a} · ${b} = ?`, a * b, tipp);
}

function division(L) {
  let b, q;
  if (L === 0) { b = rng.int(2, 5); q = rng.int(2, 5); }
  else if (L === 1) { b = rng.int(2, 9); q = rng.int(2, 9); }
  else if (L === 2) { b = rng.int(2, 9); q = rng.int(11, 20); }
  else if (L === 3) { b = rng.int(2, 9); q = rng.int(20, 99); }
  else if (L === 4) { b = rng.int(11, 20); q = rng.int(5, 20); }
  else { b = rng.int(11, 40); q = rng.int(10, 40); }
  const dividend = b * q;
  const tipp = `Frage dich: ${b} · wie viel = ${dividend}? Das Ergebnis ist ${q}.`;
  return T(`${dividend} : ${b} = ?`, q, tipp);
}

function einmaleins(L) {
  if (L <= 2 || L === 3 && rng.bool()) {
    let a, b;
    if (L === 0) { b = rng.pick([2, 5, 10]); a = rng.int(1, 10); }
    else if (L === 1) { b = rng.pick([3, 4, 6]); a = rng.int(1, 10); }
    else if (L === 2) { a = rng.int(1, 10); b = rng.int(1, 10); }
    else { a = rng.int(1, 12); b = rng.int(2, 12); }
    return T(`${a} · ${b} = ?`, a * b, `${b}er-Reihe: zähle in ${b}er-Schritten ${a}-mal.`);
  }
  // Fehlende-Faktor-Aufgabe
  const max = L >= 4 ? 12 : 10;
  const a = rng.int(2, max), f = rng.int(2, max);
  const p = a * f;
  return T(`${a} · ☐ = ${p}<br><span class="q-sub">Welche Zahl steht im Kästchen?</span>`, f,
    `Teile ${p} durch ${a}: ${p} : ${a} = ${f}.`);
}

function kopfrechnen(L) {
  let q, ans, tipp = "";
  if (L === 0) { const a = rng.int(3, 9), b = rng.int(2, 9), c = rng.int(1, Math.min(a + b, 9)); q = `${a} + ${b} − ${c} = ?`; ans = a + b - c; }
  else if (L === 1) { const a = rng.int(6, 20), b = rng.int(6, 20), c = rng.int(2, 9); q = `${a} + ${b} + ${c} = ?`; ans = a + b + c; }
  else if (L === 2) { const a = rng.int(2, 9), b = rng.int(2, 9), c = rng.int(2, 20); q = `${a} · ${b} + ${c} = ?`; ans = a * b + c; tipp = "Punkt vor Strich: erst ·, dann +."; }
  else if (L === 3) { const a = rng.int(2, 9), b = rng.int(2, 12), c = rng.int(2, 20); q = `${a} · ${b} − ${c} = ?`; ans = a * b - c; tipp = "Punkt vor Strich: erst ·, dann −."; }
  else if (L === 4) { const a = rng.int(2, 9), b = rng.int(2, 9), c = rng.int(2, 9), d = rng.int(2, 9); q = `${a} · ${b} + ${c} · ${d} = ?`; ans = a * b + c * d; tipp = "Erst beide Produkte, dann addieren."; }
  else { const a = rng.int(3, 15), b = rng.int(3, 15), c = rng.int(2, 9); q = `(${a} + ${b}) · ${c} = ?`; ans = (a + b) * c; tipp = "Erst die Klammer, dann mal."; }
  return T(q, ans, tipp || "Rechne ruhig Schritt für Schritt.");
}

/* =========================================================
   BRÜCHE · PROZENT · DEZIMAL
   ========================================================= */
function bruchAddMC(L) {
  // Bruch-Addition mit gleichem oder verwandtem Nenner → Ergebnis als Bruch (Multiple Choice)
  let d1, d2, n1, n2;
  if (L <= 2) { const d = rng.pick([3, 4, 5, 6, 8]); d1 = d2 = d; n1 = rng.int(1, d - 1); n2 = rng.int(1, d - n1); }
  else { d1 = rng.pick([2, 3, 4]); d2 = d1 * rng.pick([2, 3]); n1 = rng.int(1, d1 - 1); n2 = rng.int(1, d2 - 1); }
  const lcm = d1 * d2 / gcd(d1, d2);
  const zn = n1 * (lcm / d1) + n2 * (lcm / d2);
  const ansText = fracText(zn, lcm);
  const ansNum = zn / lcm;
  // Distraktoren: typischer Fehler (Zähler+Zähler, Nenner+Nenner), Nachbarbrüche
  const wrong = new Set();
  wrong.add(fracText(n1 + n2, Math.max(d1, d2)));
  wrong.add(fracText(zn + 1, lcm));
  wrong.add(fracText(Math.max(1, zn - 1), lcm));
  wrong.add(fracText(zn + (lcm / Math.min(d1, d2)), lcm));
  const opts = [ansText];
  for (const w of wrong) { if (!opts.includes(w) && opts.length < 4) opts.push(w); }
  let g = 1; while (opts.length < 4) { const w = fracText(zn + g, lcm); if (!opts.includes(w)) opts.push(w); g++; }
  return {
    q: `${fracText(n1, d1)} + ${fracText(n2, d2)} = ?`,
    ansNum, ansText, mc: true, options: shuffleArr(opts),
    tipp: d1 === d2
      ? "Bei gleichem Nenner nur die Zähler addieren, der Nenner bleibt gleich."
      : `Bringe beide Brüche auf den Nenner ${lcm}, dann die Zähler addieren.`
  };
}
function bruchrechnen(L) {
  // Brüche addieren (verwandte Nenner) als Auflockerung auf C und E
  if ((L === 2 || L === 4) && rng.chance(0.5)) return bruchAddMC(L);
  // sonst: Bruchteil einer Menge (Ganzzahl-Ergebnis)
  let dPool, mulMax;
  if (L === 0) { dPool = [2, 4]; mulMax = 6; }
  else if (L === 1) { dPool = [2, 3, 4, 5]; mulMax = 8; }
  else if (L === 2) { dPool = [2, 3, 4, 5]; mulMax = 8; }
  else if (L === 3) { dPool = [3, 4, 5, 6, 8]; mulMax = 12; }
  else if (L === 4) { dPool = [4, 5, 6, 8, 10]; mulMax = 15; }
  else { dPool = [5, 6, 7, 8, 9, 10, 12]; mulMax = 20; }
  const d = rng.pick(dPool);
  const k = (L === 0) ? 1 : rng.int(1, d - 1);
  const whole = d * rng.int(2, mulMax);
  const ans = whole / d * k;
  return T(`${fracText(k, d)} von ${whole} = ?`, ans,
    `Teile ${whole} durch ${d} (= ${whole / d}) und nimm das Ergebnis mal ${k}.`);
}

function prozent(L) {
  if (L === 4) {
    // Wie viel Prozent sind A von B?
    const p = rng.pick([10, 20, 25, 40, 50, 75]);
    const B = 20 * rng.int(2, 12);
    const A = B * p / 100;
    return T(`Wie viel % sind ${fmt(A)} von ${fmt(B)}?`, p,
      `${A} von ${B}: rechne ${A} : ${B} · 100 = ${p} %.`, { unit: "%" });
  }
  if (L === 5) {
    // Rabatt auf Geldbetrag
    const p = rng.pick([10, 15, 20, 25, 50]);
    const preis = rng.pick([20, 40, 60, 80, 120, 200]);
    const rabatt = preis * p / 100;
    const neu = preis - rabatt;
    return T(`Ein Artikel kostet ${fmt(preis)} €. Mit ${p} % Rabatt – was kostet er jetzt?`, neu,
      `${p} % von ${preis} € = ${fmt(rabatt)} €. ${preis} € − ${fmt(rabatt)} € = ${fmt(neu)} €.`, { unit: "€" });
  }
  let pPool, base;
  if (L === 0) { pPool = [50]; base = 2 * rng.int(5, 30); }
  else if (L === 1) { pPool = [10, 25, 50, 75]; base = 20 * rng.int(2, 10); }
  else if (L === 2) { pPool = [10, 20, 25, 50, 75]; base = 20 * rng.int(3, 15); }
  else { pPool = [5, 15, 20, 30, 40, 60]; base = 20 * rng.int(4, 20); }
  const p = rng.pick(pPool);
  const ans = base * p / 100;
  return T(`${p} % von ${fmt(base)} = ?`, ans,
    `1 % von ${base} ist ${base / 100}. Mal ${p} ergibt ${fmt(ans)}.`);
}

function dezimal(L) {
  // in Zehnteln/Hundertsteln rechnen, um Rundungsfehler zu vermeiden
  let q, ans, tipp = "Achte auf das Komma: Komma unter Komma schreiben.";
  if (L === 0) { const a = rng.int(1, 9), b = rng.int(1, 9); q = `${fmt(a / 10)} + ${fmt(b / 10)} = ?`; ans = (a + b) / 10; }
  else if (L === 1) { const a = rng.int(10, 99), b = rng.int(10, 99); q = `${fmt(a / 10)} + ${fmt(b / 10)} = ?`; ans = (a + b) / 10; }
  else if (L === 2) { let a = rng.int(20, 99), b = rng.int(10, a); q = `${fmt(a / 10)} − ${fmt(b / 10)} = ?`; ans = (a - b) / 10; }
  else if (L === 3) { const a = rng.int(11, 99), m = rng.int(2, 9); q = `${fmt(a / 10)} · ${m} = ?`; ans = (a * m) / 10; tipp = "Rechne ohne Komma und setze es am Ende wieder ein."; }
  else if (L === 4) { const a = rng.int(2, 9), b = rng.int(2, 9); q = `${fmt(a / 10)} · ${fmt(b / 10)} = ?`; ans = (a * b) / 100; tipp = "Nachkommastellen zusammenzählen: 1 + 1 = 2 Stellen im Ergebnis."; }
  else { const m = rng.int(2, 9), q2 = rng.int(11, 99); const dividend = m * q2; q = `${fmt(dividend / 10)} : ${m} = ?`; ans = (dividend / m) / 10; tipp = "Teile wie gewohnt; das Komma rutscht gerade nach unten."; }
  ans = Math.round(ans * 1000) / 1000;
  return T(q, ans, tipp);
}

function runden(L) {
  let n, stelle, ans, tipp;
  if (L === 0) { do { n = rng.int(11, 99); } while (n % 10 === 0); stelle = 10; ans = Math.round(n / 10) * 10; }
  else if (L === 1) { do { n = rng.int(101, 999); } while (n % 10 === 0); stelle = 10; ans = Math.round(n / 10) * 10; }
  else if (L === 2) { do { n = rng.int(120, 999); } while (n % 100 === 0); stelle = 100; ans = Math.round(n / 100) * 100; }
  else if (L === 3) { do { n = rng.int(1100, 9999); } while (n % 100 === 0); stelle = 100; ans = Math.round(n / 100) * 100; }
  else if (L === 4) { const x = rng.int(11, 199) / 10; n = x; stelle = 1; ans = Math.round(x); return T(`Runde ${fmt(x)} auf eine ganze Zahl.`, ans, "Ab 5 hinter dem Komma wird aufgerundet, sonst abgerundet."); }
  else { const x = rng.int(101, 999) / 100; n = x; ans = Math.round(x * 10) / 10; return T(`Runde ${fmt(x)} auf eine Stelle nach dem Komma.`, ans, "Schau auf die 2. Nachkommastelle: ab 5 aufrunden."); }
  const stellName = stelle === 10 ? "Zehner" : "Hunderter";
  tipp = `Schau auf die Ziffer rechts vom ${stellName}: ist sie 5 oder größer, wird aufgerundet.`;
  return T(`Runde ${n} auf ${stelle === 10 ? "Zehner" : "Hunderter"} (volle ${stelle}).`, ans, tipp);
}

const CONV = [
  { f: [1, 2], dec: 0.5, pct: 50 }, { f: [1, 4], dec: 0.25, pct: 25 }, { f: [3, 4], dec: 0.75, pct: 75 },
  { f: [1, 5], dec: 0.2, pct: 20 }, { f: [2, 5], dec: 0.4, pct: 40 }, { f: [3, 5], dec: 0.6, pct: 60 },
  { f: [4, 5], dec: 0.8, pct: 80 }, { f: [1, 10], dec: 0.1, pct: 10 }, { f: [3, 10], dec: 0.3, pct: 30 },
  { f: [7, 10], dec: 0.7, pct: 70 }, { f: [1, 20], dec: 0.05, pct: 5 }
];
function umwandeln(L) {
  const c = rng.pick(CONV);
  const fr = fracText(c.f[0], c.f[1]);
  if (L === 0 || (L === 2 && rng.bool())) return T(`${fr} als Dezimalzahl = ?`, c.dec, `${fr} bedeutet ${c.f[0]} geteilt durch ${c.f[1]} = ${fmt(c.dec)}.`);
  if (L === 1) return T(`${fmt(c.dec)} als Prozent = ?`, c.pct, `Dezimalzahl · 100 = Prozent: ${fmt(c.dec)} · 100 = ${c.pct} %.`, { unit: "%" });
  if (L === 2) return T(`${c.pct} % als Dezimalzahl = ?`, c.dec, `Prozent : 100 = Dezimalzahl: ${c.pct} : 100 = ${fmt(c.dec)}.`);
  if (L === 3) return T(`${fr} als Prozent = ?`, c.pct, `${fr} = ${fmt(c.dec)} = ${c.pct} %.`, { unit: "%" });
  if (L === 4) return T(`${fmt(c.dec)} als Prozent = ?`, c.pct, `Komma um zwei Stellen nach rechts: ${fmt(c.dec)} → ${c.pct} %.`, { unit: "%" });
  // L5: Prozent → Bruch (Multiple Choice)
  return {
    q: `${c.pct} % als Bruch (gekürzt) = ?`, ansNum: c.dec, ansText: fr, mc: true,
    options: shuffleArr([fr, fracText(c.f[0] + 1, c.f[1] + 1), fracText(c.pct, 100), fracText(1, Math.max(2, c.f[1] + 1))].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4)),
    tipp: `${c.pct} % = ${c.pct}/100, gekürzt ergibt das ${fr}.`
  };
}

/* =========================================================
   GEOMETRIE & GRÖSSEN
   ========================================================= */
function flaeche(L) {
  const r = rng;
  const quadratF = (mx) => { const a = r.int(2, mx); return T(`Ein <b>Quadrat</b> hat die Seitenlänge ${a} cm.<br><span class="q-sub">Wie groß ist die Fläche?</span>`, a * a, `A = a · a = ${a} · ${a} = ${a * a} cm².`, { unit: "cm²", formel: "Quadrat: A = a · a" }); };
  const quadratU = (mx) => { const a = r.int(2, mx); return T(`Ein <b>Quadrat</b> hat die Seitenlänge ${a} cm.<br><span class="q-sub">Wie groß ist der Umfang?</span>`, 4 * a, `U = 4 · a = 4 · ${a} = ${4 * a} cm.`, { unit: "cm", formel: "Quadrat: U = 4 · a" }); };
  const rechteckF = (mx) => { const a = r.int(3, mx), b = r.int(3, mx); return T(`Ein <b>Rechteck</b> ist ${a} cm lang und ${b} cm breit.<br><span class="q-sub">Wie groß ist die Fläche?</span>`, a * b, `A = Länge · Breite = ${a} · ${b} = ${a * b} cm².`, { unit: "cm²", formel: "Rechteck: A = Länge · Breite" }); };
  const rechteckU = (mx) => { const a = r.int(3, mx), b = r.int(3, mx); return T(`Ein <b>Rechteck</b> ist ${a} cm lang und ${b} cm breit.<br><span class="q-sub">Wie groß ist der Umfang?</span>`, 2 * (a + b), `U = 2 · (Länge + Breite) = 2 · (${a} + ${b}) = ${2 * (a + b)} cm.`, { unit: "cm", formel: "Rechteck: U = 2 · (Länge + Breite)" }); };
  const dreieckF = (mx) => { const g = r.int(4, mx), h = r.pick([2, 4, 6, 8, 10, 12]); return T(`Ein <b>Dreieck</b> hat die Grundseite ${g} cm und die Höhe ${h} cm.<br><span class="q-sub">Wie groß ist die Fläche?</span>`, g * h / 2, `A = (Grundseite · Höhe) : 2 = (${g} · ${h}) : 2 = ${g * h / 2} cm².`, { unit: "cm²", formel: "Dreieck: A = (Grundseite · Höhe) : 2" }); };
  const parallelF = (mx) => { const g = r.int(4, mx), h = r.int(3, mx - 2); return T(`Ein <b>Parallelogramm</b> hat die Grundseite ${g} cm und die Höhe ${h} cm.<br><span class="q-sub">Wie groß ist die Fläche?</span>`, g * h, `A = Grundseite · Höhe = ${g} · ${h} = ${g * h} cm².`, { unit: "cm²", formel: "Parallelogramm: A = Grundseite · Höhe" }); };
  const fehltSeite = () => { const a = r.int(3, 12), b = r.int(3, 12), A = a * b; return T(`Ein <b>Rechteck</b> hat die Fläche ${A} cm² und ist ${a} cm lang.<br><span class="q-sub">Wie breit ist es?</span>`, b, `Breite = Fläche : Länge = ${A} : ${a} = ${b} cm.`, { unit: "cm", formel: "Rechteck: Breite = Fläche : Länge" }); };
  const trapezF = () => { const a = r.int(6, 16), c = r.int(2, a - 2), h = r.pick([2, 4, 6, 8]), A = (a + c) / 2 * h; return T(`Ein <b>Trapez</b> hat die parallelen Seiten ${a} cm und ${c} cm und die Höhe ${h} cm.<br><span class="q-sub">Wie groß ist die Fläche?</span>`, A, `A = (a + c) : 2 · h = (${a} + ${c}) : 2 · ${h} = ${fmt(A)} cm².`, { unit: "cm²", formel: "Trapez: A = (a + c) : 2 · Höhe" }); };
  const kreisF = () => { const rad = r.int(2, 10), A = Math.round(3.14 * rad * rad * 100) / 100; return T(`Ein <b>Kreis</b> hat den Radius ${rad} cm.<br><span class="q-sub">Wie groß ist die Fläche? (π ≈ 3,14)</span>`, A, `A = π · r · r = 3,14 · ${rad} · ${rad} = ${fmt(A)} cm².`, { unit: "cm²", formel: "Kreis: A = π · r · r" }); };
  const kreisU = () => { const rad = r.int(2, 12), U = Math.round(2 * 3.14 * rad * 100) / 100; return T(`Ein <b>Kreis</b> hat den Radius ${rad} cm.<br><span class="q-sub">Wie groß ist der Umfang? (π ≈ 3,14)</span>`, U, `U = 2 · π · r = 2 · 3,14 · ${rad} = ${fmt(U)} cm.`, { unit: "cm", formel: "Kreis: U = 2 · π · r" }); };

  let pool;
  if (L === 0) pool = [() => quadratF(9), () => rechteckF(9), () => quadratU(9)];
  else if (L === 1) pool = [() => rechteckF(12), () => quadratF(12), () => rechteckU(12), () => quadratU(12)];
  else if (L === 2) pool = [() => rechteckU(20), () => quadratU(20), () => rechteckF(15), () => dreieckF(16)];
  else if (L === 3) pool = [() => dreieckF(20), () => parallelF(16), () => rechteckF(25), () => rechteckU(25), fehltSeite];
  else if (L === 4) pool = [() => parallelF(20), () => dreieckF(28), fehltSeite, () => rechteckU(40), trapezF];
  else pool = [kreisF, kreisU, trapezF, () => dreieckF(30)];
  return rng.pick(pool)();
}

function volumen(L) {
  const r = rng;
  const wuerfelV = (mx) => { const a = r.int(2, mx); return T(`Ein <b>Würfel</b> hat die Kantenlänge ${a} cm.<br><span class="q-sub">Wie groß ist das Volumen?</span>`, a * a * a, `V = a · a · a = ${a} · ${a} · ${a} = ${a * a * a} cm³.`, { unit: "cm³", formel: "Würfel: V = a · a · a" }); };
  const quaderV = (mx) => { const a = r.int(2, mx[0]), b = r.int(2, mx[1]), c = r.int(2, mx[2]); return T(`Ein <b>Quader</b> ist ${a} cm × ${b} cm × ${c} cm groß.<br><span class="q-sub">Wie groß ist das Volumen?</span>`, a * b * c, `V = Länge · Breite · Höhe = ${a} · ${b} · ${c} = ${a * b * c} cm³.`, { unit: "cm³", formel: "Quader: V = Länge · Breite · Höhe" }); };
  const wuerfelO = () => { const a = r.int(2, 9); return T(`Ein <b>Würfel</b> hat die Kantenlänge ${a} cm.<br><span class="q-sub">Wie groß ist die Oberfläche?</span>`, 6 * a * a, `O = 6 · a · a = 6 · ${a} · ${a} = ${6 * a * a} cm².`, { unit: "cm²", formel: "Würfel: O = 6 · a · a" }); };
  const literMl = () => { const liter = r.int(1, 9), ml = r.pick([0, 250, 500, 750]), x = liter + ml / 1000; return T(`Wie viele Milliliter sind <b>${fmt(x)} Liter</b>?`, x * 1000, `1 Liter = 1000 ml, also ${fmt(x)} · 1000 = ${fmt(x * 1000)} ml.`, { unit: "ml", formel: "1 l = 1000 ml" }); };

  if (L === 0) return rng.pick([() => wuerfelV(4), () => quaderV([4, 4, 4])])();
  if (L === 1) return rng.pick([() => quaderV([6, 6, 6]), () => wuerfelV(5)])();
  if (L === 2) return rng.pick([() => quaderV([10, 8, 8]), () => wuerfelV(6)])();
  if (L === 3) return rng.pick([() => quaderV([12, 10, 8]), () => wuerfelV(8)])();
  if (L === 4) return rng.pick([() => quaderV([15, 12, 10]), literMl, wuerfelO])();
  return rng.pick([() => quaderV([20, 15, 12]), wuerfelO, () => wuerfelV(12)])();
}

const EINH = [
  { q: "1 m", a: 100, u: "cm", t: "1 m = 100 cm." }, { q: "1 km", a: 1000, u: "m", t: "1 km = 1000 m." },
  { q: "1 kg", a: 1000, u: "g", t: "1 kg = 1000 g." }, { q: "1 l", a: 1000, u: "ml", t: "1 l = 1000 ml." },
  { q: "1 m", a: 1000, u: "mm", t: "1 m = 1000 mm." }, { q: "1 cm", a: 10, u: "mm", t: "1 cm = 10 mm." }
];
function einheiten(L) {
  if (L === 0) { const e = rng.pick(EINH); return T(`${e.q} = ? ${e.u}`, e.a, e.t, { unit: e.u }); }
  if (L === 1) { const e = rng.pick(EINH); const n = rng.int(2, 9); return T(`${n} ${e.q.split(" ")[1]} = ? ${e.u}`, n * e.a, `${e.t} Also ${n}-mal so viel.`, { unit: e.u }); }
  if (L === 2) { const pair = rng.pick([["km", "m", 1000], ["kg", "g", 1000], ["l", "ml", 1000], ["m", "cm", 100]]); const n = rng.int(2, 20); return T(`${n} ${pair[0]} = ? ${pair[1]}`, n * pair[2], `1 ${pair[0]} = ${pair[2]} ${pair[1]}.`, { unit: pair[1] }); }
  if (L === 3) { const pair = rng.pick([["km", "m", 1000], ["kg", "g", 1000], ["l", "ml", 1000]]); const n = rng.int(11, 99) / 10; return T(`${fmt(n)} ${pair[0]} = ? ${pair[1]}`, n * pair[2], `1 ${pair[0]} = ${pair[2]} ${pair[1]}; Komma 3 Stellen nach rechts.`, { unit: pair[1] }); }
  if (L === 4) { const pair = rng.pick([["m", "km", 1000], ["g", "kg", 1000], ["ml", "l", 1000]]); const k = rng.int(2, 9); const big = k * pair[2]; return T(`${fmt(big)} ${pair[0]} = ? ${pair[1]}`, k, `${pair[2]} ${pair[0]} = 1 ${pair[1]}.`, { unit: pair[1] }); }
  const h = rng.int(1, 4), min = rng.pick([10, 15, 20, 30, 45]); return T(`${h} h ${min} min = ? Minuten`, h * 60 + min, `1 Stunde = 60 Minuten: ${h} · 60 + ${min}.`, { unit: "min" });
}

function geld(L) {
  if (L === 0) { const a = rng.int(1, 9) + rng.pick([0, 0.5]), b = rng.int(1, 9) + rng.pick([0, 0.5]); const ans = Math.round((a + b) * 100) / 100; return T(`Du kaufst für ${fmt(a)} € und ${fmt(b)} €.<br><span class="q-sub">Wie viel zusammen?</span>`, ans, "Addiere die beiden Beträge.", { unit: "€" }); }
  if (L === 1) { const cents = rng.int(150, 900); const a = cents / 100; const ans = Math.round((10 - a) * 100) / 100; return T(`Du zahlst mit 10 € und kaufst für ${fmt(a)} €.<br><span class="q-sub">Wie viel Rückgeld?</span>`, ans, "Rückgeld = 10 € − Preis.", { unit: "€" }); }
  if (L === 2) { const n = rng.int(2, 5), c = rng.pick([120, 150, 199, 250, 350]); const ans = Math.round(n * c) / 100; return T(`${n} Hefte kosten je ${fmt(c / 100)} €.<br><span class="q-sub">Wie viel zusammen?</span>`, ans, `Preis · Anzahl = ${fmt(c / 100)} € · ${n}.`, { unit: "€" }); }
  if (L === 3) { const n = rng.int(2, 6), c = rng.pick([90, 120, 175, 250]); const summe = n * c; const zahl = rng.pick([10, 20]) * 100; const ans = Math.round((zahl - summe)) / 100; return T(`${n} Stück à ${fmt(c / 100)} €, bezahlt mit ${zahl / 100} €.<br><span class="q-sub">Rückgeld?</span>`, ans, `Erst ${n} · ${fmt(c / 100)} € = ${fmt(summe / 100)} €, dann ${zahl / 100} € − ${fmt(summe / 100)} €.`, { unit: "€" }); }
  if (L === 4) { const a = rng.int(200, 1500) / 100, b = rng.int(200, 1500) / 100, c = rng.int(100, 900) / 100; const ans = Math.round((a + b + c) * 100) / 100; return T(`Einkauf: ${fmt(a)} € + ${fmt(b)} € + ${fmt(c)} €.<br><span class="q-sub">Gesamtsumme?</span>`, ans, "Alle drei Beträge addieren.", { unit: "€" }); }
  const stueck = rng.int(3, 8), preis = rng.int(150, 450); const summe = stueck * preis; const gezahlt = Math.ceil(summe / 1000) * 1000; const ans = Math.round((gezahlt - summe)) / 100; return T(`${stueck} Tickets à ${fmt(preis / 100)} €, bezahlt mit ${gezahlt / 100} €.<br><span class="q-sub">Rückgeld?</span>`, ans, `${stueck} · ${fmt(preis / 100)} € = ${fmt(summe / 100)} €; Rückgeld = ${gezahlt / 100} € − ${fmt(summe / 100)} €.`, { unit: "€" });
}

function zeit(L) {
  if (L === 0) { const opt = rng.pick([["1 Stunde", 60, "Minuten", "1 Stunde = 60 Minuten."], ["1 Tag", 24, "Stunden", "1 Tag = 24 Stunden."], ["1 Minute", 60, "Sekunden", "1 Minute = 60 Sekunden."], ["1 Woche", 7, "Tage", "1 Woche = 7 Tage."]]); return T(`${opt[0]} = ? ${opt[2]}`, opt[1], opt[3]); }
  if (L === 1) { if (rng.bool()) { const h = rng.int(2, 8); return T(`${h} Stunden = ? Minuten`, h * 60, "1 Stunde = 60 Minuten.", { unit: "min" }); } const h = rng.int(2, 8); return T(`${h * 60} Minuten = ? Stunden`, h, "60 Minuten = 1 Stunde.", { unit: "h" }); }
  if (L === 2) { const h = rng.int(8, 17); const m1 = rng.int(0, 25), m2 = rng.int(m1 + 5, 59); return T(`Von ${h}:${String(m1).padStart(2, "0")} bis ${h}:${String(m2).padStart(2, "0")} – wie viele Minuten?`, m2 - m1, "Ziehe die Startminute von der Endminute ab.", { unit: "min" }); }
  if (L === 3) { const h = rng.int(8, 16); const m1 = rng.int(35, 55), m2 = rng.int(5, 30); return T(`Von ${h}:${String(m1).padStart(2, "0")} bis ${h + 1}:${String(m2).padStart(2, "0")} – wie viele Minuten?`, (60 - m1) + m2, `Bis zur vollen Stunde sind es ${60 - m1} min, danach noch ${m2} min.`, { unit: "min" }); }
  if (L === 4) { const half = rng.bool(); const h = rng.int(1, 5); const x = h + (half ? 0.5 : 0); return T(`${fmt(x)} Stunden = ? Minuten`, x * 60, "1 Stunde = 60 Minuten, eine halbe Stunde = 30 Minuten.", { unit: "min" }); }
  // L5: Endzeit (Multiple Choice mit Uhrzeiten)
  const h = rng.int(8, 20), m = rng.int(0, 45); const dauer = rng.pick([30, 45, 60, 90, 75, 120]);
  const total = h * 60 + m + dauer; const eh = Math.floor(total / 60) % 24, em = total % 60;
  const fmtClock = (hh, mm) => `${hh}:${String(mm).padStart(2, "0")}`;
  const correct = fmtClock(eh, em);
  const distract = [fmtClock((eh + 1) % 24, em), fmtClock(eh, (em + 10) % 60), fmtClock((eh + 24 - 1) % 24, em)];
  return {
    q: `Ein Film startet um ${fmtClock(h, m)} und dauert ${dauer} Minuten.<br><span class="q-sub">Wann ist er zu Ende?</span>`,
    ansNum: null, ansText: correct, mc: true, options: fixedOpts(correct, distract),
    tipp: `${fmtClock(h, m)} + ${dauer} min. Rechne erst bis zur vollen Stunde, dann den Rest.`
  };
}

function winkel(L) {
  const r = rng;
  if (L === 0) {
    if (r.bool()) {
      const opt = r.pick([["ein rechter Winkel", 90], ["ein gestreckter Winkel", 180], ["eine volle Drehung", 360],
        ["ein halber rechter Winkel", 45], ["eine Vierteldrehung", 90], ["eine halbe Drehung", 180]]);
      return { q: `Wie viel Grad hat <b>${opt[0]}</b>?`, ansNum: opt[1], ansText: String(opt[1]), unit: "°", mc: true,
        options: fixedOpts(opt[1], [90, 180, 45, 360, 270, 120, 60]),
        tipp: "Rechter Winkel = 90°, gestreckter Winkel = 180°, volle Drehung = 360°." };
    }
    const a = r.pick([20, 35, 50, 70, 88, 90, 110, 135, 160, 180]);
    const art = a < 90 ? "spitz" : a === 90 ? "recht" : a < 180 ? "stumpf" : "gestreckt";
    return { q: `Welche Art Winkel ist <b>${a}°</b>?`, ansNum: null, ansText: art, mc: true,
      options: shuffleArr(["spitz", "recht", "stumpf", "gestreckt"]),
      tipp: "spitz < 90°, recht = 90°, stumpf zwischen 90° und 180°, gestreckt = 180°." };
  }
  if (L === 1) { const a = r.pick([20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]); return T(`Zwei Winkel ergänzen sich zu <b>90°</b> (Komplementwinkel). Einer ist ${a}°.<br><span class="q-sub">Wie groß ist der andere?</span>`, 90 - a, `β = 90° − α = 90° − ${a}° = ${90 - a}°.`, { unit: "°", formel: "Komplementwinkel: β = 90° − α" }); }
  if (L === 2) { const a = r.int(20, 160); return T(`Zwei Winkel ergänzen sich zu <b>180°</b> (Nebenwinkel). Einer ist ${a}°.<br><span class="q-sub">Wie groß ist der andere?</span>`, 180 - a, `β = 180° − α = 180° − ${a}° = ${180 - a}°.`, { unit: "°", formel: "Nebenwinkel: β = 180° − α" }); }
  if (L === 3) { const a = r.int(30, 90), b = r.int(30, 150 - a); return T(`In einem <b>Dreieck</b> sind zwei Winkel ${a}° und ${b}° groß.<br><span class="q-sub">Wie groß ist der dritte Winkel?</span>`, 180 - a - b, `γ = 180° − α − β = 180° − ${a}° − ${b}° = ${180 - a - b}°.`, { unit: "°", formel: "Dreieck: α + β + γ = 180°" }); }
  if (L === 4) {
    if (r.bool()) { const a = r.int(40, 200); return T(`Um einen <b>Punkt</b> liegen Winkel mit zusammen 360°. Zwei davon sind zusammen ${a}°.<br><span class="q-sub">Wie groß ist der dritte?</span>`, 360 - a, `γ = 360° − ${a}° = ${360 - a}°.`, { unit: "°", formel: "Vollwinkel um einen Punkt = 360°" }); }
    const a = r.int(60, 170); return T(`In einem <b>Viereck</b> sind drei Winkel 90°, 90° und ${a}°.<br><span class="q-sub">Wie groß ist der vierte Winkel?</span>`, 360 - 180 - a, `360° − 90° − 90° − ${a}° = ${360 - 180 - a}°.`, { unit: "°", formel: "Viereck: Winkelsumme = 360°" });
  }
  // L5 – Profi
  if (r.bool()) { const a = 2 * r.int(15, 50), base = (180 - a) / 2; return T(`<b>Gleichschenkliges Dreieck</b>: der Winkel an der Spitze ist ${a}°.<br><span class="q-sub">Wie groß ist EIN Basiswinkel?</span>`, base, `Basiswinkel = (180° − ${a}°) : 2 = ${base}°.`, { unit: "°", formel: "gleichschenklig: Basiswinkel = (180° − Spitze) : 2" }); }
  const x = r.int(30, 70), y = r.int(30, 80), a = x + y; return T(`Ein <b>Außenwinkel</b> eines Dreiecks ist so groß wie die zwei nicht anliegenden Innenwinkel zusammen. Diese sind ${x}° und ${y}°.<br><span class="q-sub">Wie groß ist der Außenwinkel?</span>`, a, `Außenwinkel = ${x}° + ${y}° = ${a}°.`, { unit: "°", formel: "Außenwinkel = Summe der zwei fernen Innenwinkel" });
}

/* =========================================================
   TEXTAUFGABEN & ALGEBRA
   ========================================================= */
const NAMEN = ["Mia", "Ben", "Lena", "Tom", "Emma", "Paul", "Lina", "Finn", "Hexe Hibiskus", "Käpt'n Knurz",
  "Roboter Robi", "Drache Dorian", "Ritterin Runa", "Pirat Pedro", "Astronautin Ada", "Zauberin Zoe", "Kobold Karlo"];
const OBJ = ["Sticker", "Goldmünzen", "Kekse", "Murmeln", "Sterne", "Bonbons", "Karten", "Steine", "Beeren",
  "Diamanten", "Luftballons", "Muscheln", "Äpfel", "Raumschiffe", "Drachen­eier", "Zauberperlen"];
const BEH = ["Kiste", "Korb", "Tüte", "Schachtel", "Truhe", "Box", "Beutel"];
const KIDS = ["Kinder", "Freunde", "Roboter", "Piraten", "Zwerge", "Feen", "Gäste"];

function textaufgaben(L) {
  const r = rng, name = r.pick(NAMEN), name2 = r.pick(NAMEN), obj = r.pick(OBJ), beh = r.pick(BEH), kids = r.pick(KIDS);
  const sub = (s) => `<br><span class="q-sub">${s}</span>`;
  if (L === 0) {
    return r.pick([
      () => { const a = r.int(3, 12), b = r.int(3, 12); return T(`${name} hat ${a} ${obj} und findet noch ${b} dazu.${sub("Wie viele " + obj + " sind es jetzt?")}`, a + b, `${a} + ${b} = ${a + b}.`); },
      () => { const a = r.int(8, 18), b = r.int(2, a - 1); return T(`${name} hat ${a} ${obj} und gibt ${b} davon ab.${sub("Wie viele bleiben übrig?")}`, a - b, `${a} − ${b} = ${a - b}.`); },
      () => { const a = r.int(4, 10); return T(`${name} und ${name2} haben jeweils ${a} ${obj}.${sub("Wie viele sind es zusammen?")}`, 2 * a, `${a} + ${a} = ${2 * a}.`); }
    ])();
  }
  if (L === 1) {
    return r.pick([
      () => { const a = r.int(12, 40), b = r.int(3, a - 1); return T(`${name} hat ${a} ${obj} und verschenkt ${b} davon.${sub("Wie viele bleiben übrig?")}`, a - b, `${a} − ${b} = ${a - b}.`); },
      () => { const a = r.int(2, 6), b = r.int(3, 9); return T(`${name} hat ${a} ${beh}n mit je ${b} ${obj}.${sub("Wie viele " + obj + " sind es insgesamt?")}`, a * b, `${a} · ${b} = ${a * b}.`); },
      () => { const a = r.int(10, 25), b = r.int(5, 15), c = r.int(3, 10); return T(`${name} sammelt am Montag ${a}, am Dienstag ${b} und am Mittwoch ${c} ${obj}.${sub("Wie viele sind es zusammen?")}`, a + b + c, `${a} + ${b} + ${c} = ${a + b + c}.`); }
    ])();
  }
  if (L === 2) {
    return r.pick([
      () => { const a = r.int(3, 9), b = r.int(3, 12); return T(`In jeder ${beh} sind ${b} ${obj}. Es gibt ${a} ${beh}n.${sub("Wie viele " + obj + " insgesamt?")}`, a * b, `${a} · ${b} = ${a * b}.`); },
      () => { const each = r.int(2, 9), k = r.int(2, 6), tot = each * k; return T(`${tot} ${obj} werden gleichmäßig auf ${k} ${kids} verteilt.${sub("Wie viele bekommt jede/r?")}`, each, `${tot} : ${k} = ${each}.`); },
      () => { const a = r.int(20, 60), b = r.int(10, 30), c = r.int(5, 20); return T(`${name} hat ${a} ${obj}, bekommt ${b} dazu und verliert dann ${c}.${sub("Wie viele " + obj + " sind es jetzt?")}`, a + b - c, `${a} + ${b} − ${c} = ${a + b - c}.`); }
    ])();
  }
  if (L === 3) {
    return r.pick([
      () => { const b = r.int(3, 9), each = r.int(3, 12), a = b * each; return T(`${a} ${obj} werden gerecht auf ${b} ${kids} verteilt.${sub("Wie viele bekommt jede/r?")}`, each, `${a} : ${b} = ${each}.`); },
      () => { const voll = r.int(4, 9), pro = r.int(5, 12), extra = r.int(3, 15); return T(`${name} füllt ${voll} ${beh}n mit je ${pro} ${obj} und hat noch ${extra} ${obj} übrig.${sub("Wie viele " + obj + " sind es insgesamt?")}`, voll * pro + extra, `${voll} · ${pro} + ${extra} = ${voll * pro + extra}. (Punkt vor Strich!)`); },
      () => { const alt = r.int(7, 12), diff = r.int(3, 8); return T(`${name} ist ${alt} Jahre alt. ${name2} ist ${diff} Jahre älter.${sub("Wie alt ist " + name2 + "?")}`, alt + diff, `${alt} + ${diff} = ${alt + diff}.`, { unit: "Jahre" }); }
    ])();
  }
  if (L === 4) {
    return r.pick([
      () => { const stk = r.int(3, 8), preis = r.int(2, 9), gezahlt = r.pick([20, 50, 100]), summe = stk * preis; return T(`${name} kauft ${stk} ${obj} für je ${preis} € und zahlt mit ${gezahlt} €.${sub("Wie viel Rückgeld gibt es?")}`, gezahlt - summe, `Erst ${stk} · ${preis} € = ${summe} €, dann ${gezahlt} € − ${summe} € = ${gezahlt - summe} €.`, { unit: "€" }); },
      () => { const speed = r.int(4, 9), h = r.int(2, 6); return T(`${name} läuft ${speed} km pro Stunde und ist ${h} Stunden unterwegs.${sub("Wie viele Kilometer sind das?")}`, speed * h, `Strecke = Tempo · Zeit = ${speed} · ${h} = ${speed * h} km.`, { unit: "km" }); },
      () => { const total = r.int(4, 9) * 6, k = r.pick([2, 3, 6]); return T(`${total} ${obj} werden auf ${k} ${kids} verteilt. Dann gibt jede/r 2 ${obj} ab.${sub("Wie viele behält jede/r?")}`, total / k - 2, `${total} : ${k} = ${total / k}, dann ${total / k} − 2 = ${total / k - 2}.`); }
    ])();
  }
  // L5 – mehrschrittig
  return r.pick([
    () => { const voll = r.int(4, 9), pro = r.int(5, 12), extra = r.int(3, 15); return T(`${name} füllt ${voll} ${beh}n mit je ${pro} ${obj} und hat noch ${extra} ${obj} lose übrig.${sub("Wie viele " + obj + " sind es insgesamt?")}`, voll * pro + extra, `${voll} · ${pro} + ${extra} = ${voll * pro + extra}. (Punkt vor Strich!)`); },
    () => { const preis = r.int(3, 9), stk = r.int(4, 8), rabatt = r.pick([1, 2]), summe = stk * preis - stk * rabatt; return T(`${stk} ${obj} kosten je ${preis} €. Heute gibt es ${rabatt} € Rabatt pro Stück.${sub("Wie viel kosten alle zusammen?")}`, summe, `Neuer Stückpreis: ${preis} − ${rabatt} = ${preis - rabatt} €, mal ${stk} = ${summe} €.`, { unit: "€" }); },
    () => { const erw = r.int(2, 4), kind = r.int(3, 6), pe = r.pick([8, 10, 12]), pk = r.pick([4, 5, 6]), summe = erw * pe + kind * pk; return T(`Eintritt: Erwachsene ${pe} €, Kinder ${pk} €. Es kommen ${erw} Erwachsene und ${kind} Kinder.${sub("Wie viel kostet der Eintritt zusammen?")}`, summe, `${erw} · ${pe} + ${kind} · ${pk} = ${erw * pe} + ${kind * pk} = ${summe} €.`, { unit: "€" }); }
  ])();
}

function gleichungen(L) {
  let q, x, tipp;
  if (L === 0) { x = rng.int(1, 15); const a = rng.int(1, 12); q = `x + ${a} = ${x + a}`; tipp = `x = ${x + a} − ${a}.`; }
  else if (L === 1) { x = rng.int(5, 25); const a = rng.int(1, x); q = `x − ${a} = ${x - a}`; tipp = `x = ${x - a} + ${a}.`; }
  else if (L === 2) { const a = rng.int(2, 9); x = rng.int(2, 12); q = `${a} · x = ${a * x}`; tipp = `x = ${a * x} : ${a}.`; }
  else if (L === 3) { const a = rng.int(2, 9), c = rng.int(1, 15); x = rng.int(2, 12); q = `${a} · x + ${c} = ${a * x + c}`; tipp = `Erst − ${c}, dann : ${a}: x = (${a * x + c} − ${c}) : ${a}.`; }
  else if (L === 4) { const a = rng.int(2, 9), c = rng.int(1, 20); x = rng.int(3, 15); q = `${a} · x − ${c} = ${a * x - c}`; tipp = `Erst + ${c}, dann : ${a}: x = (${a * x - c} + ${c}) : ${a}.`; }
  else { let a, b, c, d; do { a = rng.int(3, 9); b = rng.int(2, a - 1); x = rng.int(2, 12); c = rng.int(1, 15); d = c + (a - b) * x; } while (d <= 0); q = `${a} · x + ${c} = ${b} · x + ${d}`; tipp = `Bringe x auf eine Seite: (${a} − ${b}) · x = ${d} − ${c}, also x = ${(d - c)} : ${a - b}.`; }
  return T(`Löse die Gleichung:<br><b>${q}</b><br><span class="q-sub">x = ?</span>`, x, tipp);
}

function zahlenraetsel(L) {
  let x, q, tipp;
  if (L === 0) { x = rng.int(2, 15); const a = rng.int(1, 10); q = `Ich denke an eine Zahl. Plus ${a} ergibt ${x + a}.`; tipp = `Rechne rückwärts: ${x + a} − ${a} = ${x}.`; }
  else if (L === 1) { x = rng.int(6, 20); const a = rng.int(1, 5); q = `Ich denke an eine Zahl. Minus ${a} ergibt ${x - a}.`; tipp = `Rückwärts: ${x - a} + ${a} = ${x}.`; }
  else if (L === 2) { x = rng.int(2, 12); q = `Ich denke an eine Zahl. Verdoppelt ergibt sie ${2 * x}.`; tipp = `Die Hälfte von ${2 * x} ist ${x}.`; }
  else if (L === 3) { x = rng.int(2, 12); const a = rng.int(2, 5), b = rng.int(1, 10); q = `Ich denke an eine Zahl. Mal ${a} und dann plus ${b} ergibt ${a * x + b}.`; tipp = `Rückwärts: (${a * x + b} − ${b}) : ${a} = ${x}.`; }
  else if (L === 4) { x = rng.int(3, 15); const a = rng.int(2, 6), b = rng.int(1, 12); q = `Ich denke an eine Zahl. Mal ${a} und dann minus ${b} ergibt ${a * x - b}.`; tipp = `Rückwärts: (${a * x - b} + ${b}) : ${a} = ${x}.`; }
  else { x = rng.int(4, 20); const b = rng.int(2, 15); q = `Ich denke an eine Zahl. Ihr Doppeltes plus ${b} ergibt ${2 * x + b}.`; tipp = `Rückwärts: (${2 * x + b} − ${b}) : 2 = ${x}.`; }
  return T(`${q}<br><span class="q-sub">An welche Zahl denke ich?</span>`, x, tipp);
}

function folgen(L) {
  // Baut eine Folge-Aufgabe. Der Tipp nennt IMMER die Regel und die fertige Lösung.
  const make = (seq, next, regel) =>
    T(`${seq.join(", ")}, &nbsp;?<br><span class="q-sub">Welche Zahl kommt als Nächstes?</span>`, next,
      `${regel} → Nächste Zahl: <b>${fmt(next)}</b>.`);
  const arith = (s, d) => make([0, 1, 2, 3].map((i) => s + i * d), s + 4 * d,
    d >= 0 ? `Regel: immer +${d} (immer ${d} dazu).` : `Regel: immer −${-d} (immer ${-d} weniger).`);
  const geo = (s, r) => make([0, 1, 2, 3].map((i) => s * Math.pow(r, i)), s * Math.pow(r, 4),
    `Regel: jede Zahl wird mit ${r} malgenommen (·${r}).`);

  if (L === 0) return arith(rng.int(1, 6), rng.int(2, 5));
  if (L === 1) return rng.bool() ? arith(rng.int(5, 20), rng.int(3, 9)) : arith(rng.int(60, 99), -rng.int(3, 9));
  if (L === 2) {
    return rng.pick([
      () => arith(rng.int(50, 99), -rng.int(4, 9)),
      () => geo(rng.int(2, 4), 2),
      () => arith(rng.int(2, 6), rng.int(6, 12))
    ])();
  }
  if (L === 3) {
    return rng.pick([
      () => geo(rng.int(1, 4), rng.pick([2, 3])),
      () => { // wachsender Abstand (+1 je Schritt)
        let cur = rng.int(1, 5), step = rng.int(1, 3); const seq = [];
        for (let i = 0; i < 4; i++) { seq.push(cur); cur += step; step++; }
        return make(seq, cur, "Regel: der Abstand wird jedes Mal um 1 größer.");
      },
      () => { // abwechselnd +a und +b
        const a = rng.int(2, 5), b = rng.int(6, 9), s = rng.int(1, 6);
        return make([s, s + a, s + a + b, s + 2 * a + b], s + 2 * a + 2 * b,
          `Regel: abwechselnd +${a} und +${b}.`);
      }
    ])();
  }
  if (L === 4) {
    return rng.pick([
      () => { const k = rng.int(1, 4); return make([0, 1, 2, 3].map((i) => (k + i) * (k + i)), (k + 4) * (k + 4),
        `Regel: Quadratzahlen (${k}·${k}, ${k + 1}·${k + 1}, …).`); },
      () => { // wachsender Abstand (+2 je Schritt)
        let cur = rng.int(1, 5), step = rng.int(2, 4); const seq = [];
        for (let i = 0; i < 4; i++) { seq.push(cur); cur += step; step += 2; }
        return make(seq, cur, "Regel: der Abstand wird jedes Mal um 2 größer.");
      },
      () => geo(rng.int(1, 3), rng.pick([3, 4]))
    ])();
  }
  // L5 – Profi
  return rng.pick([
    () => { // Fibonacci-artig: Summe der beiden Vorgänger
      const a = rng.int(1, 4), b = rng.int(a, 6);
      return make([a, b, a + b, a + 2 * b], 2 * a + 3 * b,
        "Regel: jede Zahl ist die Summe der beiden Zahlen davor.");
    },
    () => { const k = rng.int(1, 3); return make([0, 1, 2, 3].map((i) => Math.pow(k + i, 3)), Math.pow(k + 4, 3),
      `Regel: Kubikzahlen (${k}·${k}·${k}, …).`); },
    () => { // ·2, dann +1
      let cur = rng.int(1, 3); const seq = [];
      for (let i = 0; i < 4; i++) { seq.push(cur); cur = cur * 2 + 1; }
      return make(seq, cur, "Regel: jede Zahl · 2, dann + 1.");
    }
  ])();
}

function negative(L) {
  let q, ans, tipp = "Stell dir einen Zahlenstrahl vor: + geht nach rechts, − nach links.";
  if (L === 0) { const a = rng.int(1, 6), b = rng.int(a + 1, 10); q = `${a} − ${b} = ?`; ans = a - b; }
  else if (L === 1) { const a = rng.int(2, 8), b = rng.int(1, 6); q = `−${a} + ${b} = ?`; ans = -a + b; }
  else if (L === 2) { const a = rng.int(2, 8), b = rng.int(2, 8); q = `−${a} − ${b} = ?`; ans = -a - b; }
  else if (L === 3) { const a = rng.int(3, 9), b = rng.int(4, 12), c = rng.int(2, 8); q = `−${a} + ${b} − ${c} = ?`; ans = -a + b - c; }
  else if (L === 4) { const a = rng.int(2, 9), b = rng.int(2, 9); q = `−${a} · ${b} = ?`; ans = -a * b; tipp = "Minus mal Plus ergibt Minus."; }
  else { if (rng.bool()) { const a = rng.int(2, 9), b = rng.int(2, 9); q = `−${a} · (−${b}) = ?`; ans = a * b; tipp = "Minus mal Minus ergibt Plus."; } else { const b = rng.int(2, 9), x = rng.int(2, 9); q = `−${b * x} : ${b} = ?`; ans = -x; tipp = "Minus geteilt durch Plus ergibt Minus."; } }
  return T(q, ans, tipp);
}

function isPrime(n) { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
function teilbarkeit(L) {
  if (L === 0) {
    const n = rng.int(10, 99), gerade = n % 2 === 0;
    return {
      q: `Ist <b>${n}</b> gerade oder ungerade?`, ansNum: null, ansText: gerade ? "gerade" : "ungerade", mc: true,
      options: shuffleArr([gerade ? "gerade" : "ungerade", gerade ? "ungerade" : "gerade", "weder noch", "beides"]),
      tipp: `Endet eine Zahl auf 0, 2, 4, 6 oder 8, ist sie gerade – sonst ungerade. ${n} ist ${gerade ? "gerade" : "ungerade"}.`
    };
  }
  if (L === 1) {
    const d = rng.pick([2, 5, 10]), corr = d * rng.int(3, 12);
    return {
      q: `Welche dieser Zahlen ist durch <b>${d}</b> teilbar?`, ansNum: corr, ansText: String(corr), mc: true,
      options: mcWrong(corr, () => corr + rng.int(-9, 9), (x) => x <= 0 || x % d === 0),
      tipp: d === 2 ? "Durch 2 teilbar = gerade Zahl (endet auf 0, 2, 4, 6, 8)."
        : d === 5 ? "Durch 5 teilbar: die Zahl endet auf 0 oder 5."
          : "Durch 10 teilbar: die Zahl endet auf 0."
    };
  }
  if (L === 2) {
    const d = rng.pick([3, 4, 6]), corr = d * rng.int(4, 25);
    return {
      q: `Welche dieser Zahlen ist durch <b>${d}</b> teilbar?`, ansNum: corr, ansText: String(corr), mc: true,
      options: mcWrong(corr, () => corr + rng.pick([-5, -4, -2, -1, 1, 2, 4, 5]), (x) => x <= 0 || x % d === 0),
      tipp: d === 3 ? "Ist die Quersumme durch 3 teilbar, dann auch die Zahl."
        : d === 4 ? "Durch 4 teilbar: die letzten beiden Ziffern bilden eine durch 4 teilbare Zahl."
          : "Durch 6 teilbar: die Zahl ist gerade UND die Quersumme ist durch 3 teilbar."
    };
  }
  if (L === 3) {
    const n = rng.pick([12, 18, 20, 24, 30, 36, 40, 48, 60]);
    const corr = rng.pick(divisors(n).filter((t) => t > 1 && t < n));
    return {
      q: `Welche dieser Zahlen ist ein <b>Teiler von ${n}</b>?`, ansNum: corr, ansText: String(corr), mc: true,
      options: mcWrong(corr, () => rng.int(2, n - 1), (x) => n % x === 0),
      tipp: `Eine Zahl ist ein Teiler von ${n}, wenn ${n} ohne Rest durch sie teilbar ist: ${n} : ${corr} = ${n / corr}.`
    };
  }
  // L4/L5: Primzahlen
  const top = L === 4 ? 40 : 100, lo = L === 4 ? 5 : 20;
  let p; do { p = rng.int(lo, top); } while (!isPrime(p));
  return {
    q: `Welche dieser Zahlen ist eine <b>Primzahl</b>?`, ansNum: p, ansText: String(p), mc: true,
    options: mcWrong(p, () => rng.int(4, top), (x) => isPrime(x)),
    tipp: `Eine Primzahl ist nur durch 1 und sich selbst teilbar. ${p} ist eine Primzahl.`
  };
}

function potenzen(L) {
  if (L === 0) { const a = rng.int(2, 10); return T(`${a}² = ?`, a * a, `${a}² = ${a} · ${a}.`); }
  if (L === 1) { const a = rng.int(6, 15); return T(`${a}² = ?`, a * a, `${a}² = ${a} · ${a}.`); }
  if (L === 2) { const a = rng.int(2, 12); return T(`√${a * a} = ?`, a, `Welche Zahl mal sich selbst ergibt ${a * a}? Es ist ${a}.`); }
  if (L === 3) { if (rng.bool()) { const a = rng.int(2, 6); return T(`${a}³ = ?`, a * a * a, `${a}³ = ${a} · ${a} · ${a}.`); } const e = rng.int(2, 6); return T(`2<sup>${e}</sup> = ?`, Math.pow(2, e), `2 wird ${e}-mal mit sich selbst malgenommen.`); }
  if (L === 4) { const a = rng.int(11, 20); return T(`${a}² = ?`, a * a, `${a}² = ${a} · ${a}.`); }
  if (rng.bool()) { const a = rng.int(13, 25); return T(`√${a * a} = ?`, a, `${a} · ${a} = ${a * a}, also ist die Wurzel ${a}.`); }
  const a = rng.int(2, 9), b = rng.int(2, 9); return T(`${a}² + ${b}² = ?`, a * a + b * b, `${a}² = ${a * a}, ${b}² = ${b * b}, zusammen ${a * a + b * b}.`);
}

/* ---------- Registry ---------- */
const GENERATORS = {
  addition, subtraktion, multiplikation, division, einmaleins, kopfrechnen,
  bruchrechnen, prozent, dezimal, runden, umwandeln,
  flaeche, volumen, einheiten, geld, zeit, winkel,
  textaufgaben, gleichungen, zahlenraetsel, folgen, negative, teilbarkeit, potenzen
};

/* =========================================================
   buildTask — fertige Aufgabe inkl. Modus, Optionen, accept()
   ========================================================= */
function buildTask(artId, level) {
  const gen = GENERATORS[artId];
  if (!gen) throw new Error("Unbekannte Matheart: " + artId);
  const p = gen(level);
  const numeric = (typeof p.ansNum === "number" && isFinite(p.ansNum));
  const wantInput = level >= 3 && !p.mc && numeric;
  const mode = wantInput ? "input" : "mc";

  // Optionen IMMER als Strings behandeln (Generatoren dürfen Zahlen liefern).
  let options = Array.isArray(p.options) ? p.options.map((o) => String(o)) : null;
  if (mode === "mc") {
    const valid = options && options.length === 4 && new Set(options).size === 4 && options.includes(p.ansText);
    if (!valid) {
      options = numeric ? numOpts(p.ansNum, p.ansText, p.optSpread) : fixedOpts(p.ansText, options || []);
    }
  } else {
    options = null;
  }
  const ansNum = p.ansNum, ansText = p.ansText;
  const accept = (raw) => {
    if (numeric) {
      const v = parseNum(raw);
      if (!isFinite(v)) return false;
      return Math.abs(v - ansNum) <= 1e-6 + Math.abs(ansNum) * 1e-9;
    }
    return normStr(raw) === normStr(ansText);
  };
  return {
    art: artId, level, mode,
    q: p.q, ansText, ansNum, numeric,
    unit: p.unit || "",
    tipp: p.tipp,
    formel: p.formel || "",
    options: options || null,
    correct: ansText,
    accept
  };
}

/* Im Browser global; in Node (Tests/Selfcheck) exportierbar. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { GENERATORS, buildTask, fmt, parseNum, numOpts, fracText, isPrime };
}
