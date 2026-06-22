/* Integrationstests für Mathe-Rakete.
   Lädt index.html + data.js + generators.js + app.js in jsdom und spielt durch. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { JSDOM } from "jsdom";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

function boot() {
  const html = read("index.html");
  const dom = new JSDOM(html, { url: "https://example.org/", runScripts: "dangerously", pretendToBeVisual: true });
  const { window } = dom;
  window.scrollTo = () => {};
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(0), 0);
  window.HTMLCanvasElement.prototype.getContext = () => null;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.Element.prototype.scrollIntoView = () => {};
  window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  for (const f of ["data.js", "generators.js", "app.js"]) {
    const s = window.document.createElement("script");
    s.textContent = read(f);
    window.document.body.appendChild(s);
  }
  window.eval("typeof init === 'function' && init()");
  return window;
}

test("App startet und zeigt Home mit 6 Leveln, Mathearten und Designs", () => {
  const w = boot();
  assert.ok(!w.document.getElementById("viewHome").classList.contains("hidden"));
  assert.equal(w.document.querySelectorAll("#levelGrid .level-card").length, 6);
  assert.ok(w.document.querySelectorAll("#artGrid .theme-card").length > 0);
  const DESIGNS = w.eval("DESIGNS");
  assert.equal(w.document.querySelectorAll("#designGridHome .design-chip").length, DESIGNS.length);
});

test("Jede Matheart hat einen Generator", () => {
  const w = boot();
  const ids = w.eval("MATHEARTEN.map(a=>a.id)");
  for (const id of ids) {
    assert.equal(w.eval(`typeof GENERATORS[${JSON.stringify(id)}]`), "function", `Generator fehlt: ${id}`);
  }
  assert.ok(ids.length >= 20, "mindestens 20 Mathearten");
});

test("buildTask-Invarianten über alle Mathearten × Level (Stichprobe)", () => {
  const w = boot();
  const ids = w.eval("MATHEARTEN.map(a=>a.id)");
  for (const id of ids) {
    for (let L = 0; L < 6; L++) {
      for (let n = 0; n < 25; n++) {
        const t = w.eval(`(()=>{const t=buildTask(${JSON.stringify(id)},${L}); return {mode:t.mode, q:t.q, correct:t.correct, options:t.options, ok:t.accept(t.ansText), numeric:t.numeric};})()`);
        assert.ok(typeof t.q === "string" && t.q.length > 0, `${id} L${L}: Frage`);
        if (t.mode === "mc") {
          assert.equal(t.options.length, 4, `${id} L${L}: 4 Optionen`);
          assert.equal(new Set(t.options).size, 4, `${id} L${L}: eindeutig`);
          assert.ok(t.options.includes(t.correct), `${id} L${L}: Lösung in Optionen`);
        } else {
          assert.ok(t.ok, `${id} L${L}: accept(ansText) true`);
        }
        if (L <= 2) assert.equal(t.mode, "mc", `${id} L${L}: A–C ist Multiple Choice`);
      }
    }
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test("Runde spielen (Multiple Choice, Level A): 5 Aufgaben → Ergebnis", () => {
  const w = boot();
  const doc = w.document;
  w.eval('startRound("addition","A")');
  assert.ok(!doc.getElementById("viewGame").classList.contains("hidden"), "Spielansicht sichtbar");

  for (let i = 0; i < 5; i++) {
    const correct = w.eval("game.task.correct");
    const btn = [...doc.querySelectorAll(".options .option")].find((b) => b.textContent === correct);
    assert.ok(btn, "richtige Option vorhanden für " + correct);
    btn.dispatchEvent(new w.Event("click"));
    const weiter = doc.querySelector(".step-next .btn");
    assert.ok(weiter, "Weiter-Knopf erscheint");
    weiter.dispatchEvent(new w.Event("click"));
  }
  assert.ok(doc.querySelector(".result-card"), "Ergebnis-Karte erscheint");
  assert.ok(w.eval("state.stats.geloest") >= 5, "gelöst-Zähler erhöht");
  assert.ok(w.eval('state.badges.includes("start")'), "Start-Abzeichen freigeschaltet");
});

test("Runde spielen (Eingabe, Level D): Ziffernfeld akzeptiert die Lösung", () => {
  const w = boot();
  const doc = w.document;
  w.eval('startRound("addition","D")');
  assert.equal(w.eval("game.task.mode"), "input", "Level D ist Eingabe-Modus");
  assert.ok(doc.querySelector(".keypad"), "Ziffernfeld sichtbar");

  for (let i = 0; i < 5; i++) {
    // korrekte Lösung „eintippen" und absenden
    w.eval("game.input = game.task.ansText; submitInput();");
    assert.ok(w.eval("game.solved"), "Aufgabe als gelöst markiert");
    doc.querySelector(".step-next .btn").dispatchEvent(new w.Event("click"));
  }
  assert.ok(doc.querySelector(".result-card"), "Ergebnis-Karte erscheint");
});

test("Falsche Eingabe wird abgelehnt, nach 3 Versuchen Auflösung", () => {
  const w = boot();
  w.eval('startRound("addition","E")');
  const startSolved = w.eval("game.solved");
  assert.equal(startSolved, false);
  // drei klar falsche Eingaben
  w.eval("game.input = '999999'; submitInput();");
  assert.equal(w.eval("game.solved"), false, "nach 1. Fehlversuch nicht gelöst");
  w.eval("game.input = '999998'; submitInput();");
  w.eval("game.input = '999997'; submitInput();");
  assert.equal(w.eval("game.solved"), true, "nach 3 Fehlversuchen aufgelöst");
  assert.equal(w.eval("game.results[0].firstTry"), false, "nicht als auf-Anhieb gewertet");
});

test("Negative Lösung per typografischem Minus wird akzeptiert", () => {
  const w = boot();
  // accept muss U+2212 (Tastenfeld-Minus) wie ASCII-Minus behandeln
  const ok = w.eval(`(()=>{
    for(let i=0;i<50;i++){const t=buildTask("negative",3);
      if(t.numeric && t.ansNum<0){ return t.accept("\\u2212"+Math.abs(t.ansNum)); }}
    return true; })()`);
  assert.ok(ok, "typografisches Minus akzeptiert");
});

test("Skin wechseln setzt body-Klasse und Tracking", () => {
  const w = boot();
  w.eval('setSkin("weltraum")');
  assert.equal(w.document.body.className, "skin-weltraum");
  assert.ok(w.eval('state.triedSkins.includes("weltraum")'));
});

test("Level-Auswahl wird gespeichert", () => {
  const w = boot();
  const cards = [...w.document.querySelectorAll("#levelGrid .level-card")];
  cards[5].dispatchEvent(new w.Event("click")); // Level F
  assert.equal(w.eval("state.level"), "F");
});
