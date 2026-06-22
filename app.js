/* =========================================================
   Mathe-Rakete 🚀 — App-Logik
   Reine Client-App, kein Build-Schritt. Globale aus data.js + generators.js.
   ========================================================= */
"use strict";

/* ---------- Hilfen ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const todayStr = () => new Date().toISOString().slice(0, 10);
const LEVEL_STEP = 120;
const stripHtml = (s) => String(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/* ---------- State ---------- */
const SAVE_KEY = "mathe_v1";
const DEFAULT_STATE = () => ({
  xp: 0, sterne: 0,
  level: "B",
  gruppe: "alle",
  lastDay: "", streak: 0, streakBest: 0,
  skin: "mathe", sound: true, speech: false,
  triedSkins: ["mathe"],
  badges: [],
  perArt: {},               // artId -> Anzahl gelöster Aufgaben
  stats: {
    geloest: 0, perfekt: 0, runden: 0, perfektRunden: 0,
    comboCur: 0, comboBest: 0,
    level: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
    area: { grund: 0, bruch: 0, geo: 0, text: 0 },
    blitz: 0
  }
});

let state = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!raw) return DEFAULT_STATE();
    return deepMerge(DEFAULT_STATE(), raw);
  } catch { return DEFAULT_STATE(); }
}
function deepMerge(base, over) {
  for (const k in over) {
    if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) && typeof base[k] === "object")
      base[k] = deepMerge(base[k], over[k]);
    else base[k] = over[k];
  }
  return base;
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} }

/* ---------- Abgeleitete Werte ---------- */
function levelInfo(xp) {
  const level = Math.floor(xp / LEVEL_STEP) + 1;
  const inLevel = xp % LEVEL_STEP;
  return { level, inLevel, need: LEVEL_STEP, pct: Math.round((inLevel / LEVEL_STEP) * 100) };
}
function computeStats() {
  const s = state.stats;
  const arten = Object.keys(state.perArt).length;
  const gemeistert = Object.values(state.perArt).filter((n) => n >= 25).length;
  const lvl = levelInfo(state.xp).level;
  const L = s.level, A = s.area;
  return {
    geloest: s.geloest, sterne: state.sterne, perfekt: s.perfekt,
    perfektRunden: s.perfektRunden,
    streakBest: state.streakBest, comboBest: s.comboBest,
    levelA: L.A, levelB: L.B, levelC: L.C, levelD: L.D, levelE: L.E, levelF: L.F,
    alleLevel: (L.A >= 5 && L.B >= 5 && L.C >= 5 && L.D >= 5 && L.E >= 5 && L.F >= 5) ? 1 : 0,
    areaGrund: A.grund, areaBruch: A.bruch, areaGeo: A.geo, areaText: A.text,
    arten, gemeistert, level: lvl,
    blitz: s.blitz,
    nachtSkin: state.triedSkins.includes("nacht") ? 1 : 0,
    skins: state.triedSkins.length
  };
}

/* ---------- Tagesserie ---------- */
function touchStreak() {
  const t = todayStr();
  if (state.lastDay === t) return;
  const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  state.streak = (state.lastDay === y) ? state.streak + 1 : 1;
  state.lastDay = t;
  if (state.streak > state.streakBest) state.streakBest = state.streak;
}

/* ---------- Sounds ---------- */
let actx = null;
function beep(freq, dur = 0.12, type = "sine", vol = 0.15) {
  if (!state.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.value = vol; o.connect(g); g.connect(actx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.stop(actx.currentTime + dur);
  } catch {}
}
const sndGood = () => { beep(660, 0.1, "sine"); setTimeout(() => beep(880, 0.12, "sine"), 90); };
const sndBad = () => beep(160, 0.18, "sawtooth", 0.12);
const sndWin = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.14, "triangle"), i * 110)); };

/* ---------- Sprachausgabe ---------- */
function speak(text) {
  if (!state.speech || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE"; u.rate = 0.95;
    const v = speechSynthesis.getVoices().find((x) => /de/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}

/* ---------- Toast & Konfetti ---------- */
let toastTimer = null;
function toast(msg, ms = 2200) {
  const t = $("#toast");
  t.innerHTML = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
function confetti(n = 120) {
  const cv = $("#confetti"), ctx = cv && cv.getContext && cv.getContext("2d");
  if (!ctx) return;
  cv.width = innerWidth; cv.height = innerHeight; cv.classList.add("show");
  const cols = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2", "#8338ec", "#fb5607"];
  const ps = Array.from({ length: n }, () => ({
    x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.3,
    r: 4 + Math.random() * 6, c: pick(cols), vy: 2 + Math.random() * 4,
    vx: -2 + Math.random() * 4, rot: Math.random() * 6, vr: -0.2 + Math.random() * 0.4
  }));
  let frames = 0;
  (function anim() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); ctx.restore();
    });
    if (++frames < 150) requestAnimationFrame(anim);
    else cv.classList.remove("show");
  })();
}

/* Holt ein Element zuverlässig ins Sichtfeld – auch am Smartphone. */
function scrollIntoViewSoon(elem) {
  if (!elem) return;
  const go = () => { try { elem.scrollIntoView({ behavior: "smooth", block: "center" }); } catch { try { elem.scrollIntoView(); } catch {} } };
  requestAnimationFrame(() => requestAnimationFrame(go));
  setTimeout(go, 150);
  setTimeout(go, 450);
}

/* =========================================================
   SPIEL-ABLAUF  (Runde = ROUND_SIZE Aufgaben)
   ========================================================= */
let game = null;
let journey = null; // Reise-Modus „Losfliegen": { list:[artId…], idx, level, stars }

function startRound(artId, levelId) {
  const art = ART_BY_ID[artId], lvl = LEVEL_BY_ID[levelId];
  if (!art || !lvl) return;
  const inJourney = !!(journey && journey.list[journey.idx] === artId);
  game = {
    art: artId, levelId, levelIdx: lvl.idx,
    total: ROUND_SIZE, cur: 0,
    roundStars: game && game.art === artId ? game.roundStars : 0,
    isJourney: inJourney,
    results: [],
    task: null, attempts: 0, solved: false,
    input: "", startTime: Date.now(), qStartTime: 0
  };
  $("#gameEmoji").textContent = art.emoji;
  $("#gameArt").textContent = art.name;
  $("#gameLevelBadge").textContent = lvl.emoji + " Level " + lvl.id;
  $("#gameLevelBadge").style.background = lvl.farbe;
  $("#roundStars").textContent = game.roundStars;
  showView("game");
  if (inJourney) toast(`🚀 Station ${journey.idx + 1}/${journey.list.length}: ${art.emoji} ${esc(art.name)}`, 1800);
  nextQuestion();
}

/* Reise durch alle Mathearten (der aktuellen Bereichs-Auswahl). */
function startJourney() {
  const list = MATHEARTEN.filter((a) => state.gruppe === "alle" || a.gruppe === state.gruppe).map((a) => a.id);
  if (!list.length) return;
  journey = { list, idx: 0, level: state.level, stars: 0 };
  startRound(list[0], state.level);
}
function nextStation() {
  if (!journey) return;
  journey.idx = (journey.idx + 1) % journey.list.length;
  if (journey.idx === 0) toast("🏁 Ganze Reise geschafft! Es geht von vorne los. 🎉", 2600);
  startRound(journey.list[journey.idx], journey.level);
}
function startSingle(artId, levelId) { journey = null; startRound(artId, levelId); }

function renderRoundBar() {
  const bar = $("#roundBar"); bar.innerHTML = "";
  for (let i = 0; i < game.total; i++) {
    let cls = "round-dot";
    if (i < game.results.length) cls += game.results[i].firstTry ? " done" : " done-soso";
    else if (i === game.cur) cls += " current";
    bar.appendChild(el("span", cls, i < game.results.length ? (game.results[i].firstTry ? "★" : "✓") : (i + 1)));
  }
}

function nextQuestion() {
  if (game.cur >= game.total) { finishRound(); return; }
  game.task = buildTask(game.art, game.levelIdx);
  game.attempts = 0; game.solved = false; game.input = "";
  game.qStartTime = Date.now();
  renderQuestion();
}

function renderQuestion() {
  renderRoundBar();
  const t = game.task;
  const body = $("#gameBody"); body.innerHTML = "";
  const card = el("div", "task-card");

  card.appendChild(el("p", "task-instruct",
    `Aufgabe <b>${game.cur + 1}</b> von ${game.total} &nbsp;·&nbsp; ` +
    (t.mode === "mc" ? "Tippe die richtige Antwort an 👇" : "Tippe deine Lösung ein 👇")));

  card.appendChild(el("div", "question", t.q));

  // Formel-Hilfe (z.B. bei Fläche, Umfang, Volumen, Winkel)
  if (t.formel) card.appendChild(el("div", "formel-chip", `📐 <b>Formel:</b> ${esc(t.formel)}`));

  if (t.mode === "mc") {
    const opts = el("div", "options");
    t.options.forEach((opt) => {
      const b = el("button", "option", esc(opt));
      b.addEventListener("click", () => onMC(opt, b));
      opts.appendChild(b);
    });
    card.appendChild(opts);
    body.appendChild(card);
    scrollIntoViewSoon(opts);
  } else {
    renderInput(card);
    body.appendChild(card);
    scrollIntoViewSoon(card.querySelector(".keypad"));
  }
  if (state.speech) speak(stripHtml(t.q).replace("?", ""));
}

/* ---------- Multiple Choice ---------- */
function onMC(opt, btn) {
  if (game.solved) return;
  const t = game.task;
  if (opt === t.correct) {
    btn.classList.add("correct");
    solveQuestion();
  } else {
    btn.classList.add("wrong"); btn.disabled = true;
    game.attempts++;
    sndBad();
  }
}

/* ---------- Eingabe (Ziffernfeld) ---------- */
function renderInput(card) {
  const t = game.task;
  const wrap = el("div", "input-wrap");
  const row = el("div", "num-row");
  const disp = el("div", "num-display"); disp.id = "numDisplay";
  disp.innerHTML = `<span class="num-val" id="numVal"></span><span class="num-caret"></span>`;
  row.appendChild(disp);
  if (t.unit) row.appendChild(el("span", "num-unit", esc(t.unit)));
  wrap.appendChild(row);

  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "−", "0", ","];
  const pad = el("div", "keypad");
  keys.forEach((k) => {
    const b = el("button", "key" + (k === "−" || k === "," ? " key-soft" : ""), k);
    b.addEventListener("click", () => keyPress(k));
    pad.appendChild(b);
  });
  const del = el("button", "key key-soft", "⌫"); del.addEventListener("click", () => keyPress("del")); pad.appendChild(del);
  const ok = el("button", "key key-ok", "OK ✓"); ok.addEventListener("click", submitInput); pad.appendChild(ok);
  wrap.appendChild(pad);
  card.appendChild(wrap);
  updateNumDisplay();
}
function updateNumDisplay() {
  const v = $("#numVal"); if (v) v.textContent = game.input || "";
  const d = $("#numDisplay"); if (d) d.classList.toggle("empty", !game.input);
}
function keyPress(k) {
  if (!game || game.solved || !game.task || game.task.mode !== "input") return;
  if (k === "del") { game.input = game.input.slice(0, -1); }
  else if (k === "−") { if (game.input === "") game.input = "−"; else if (game.input === "−") game.input = ""; }
  else if (k === ",") { if (!game.input.includes(",") && game.input !== "" && game.input !== "−") game.input += ","; }
  else { if (game.input.replace(/[^0-9]/g, "").length < 8) game.input += k; }
  updateNumDisplay();
}
function submitInput() {
  if (!game || game.solved) return;
  const t = game.task;
  if (game.input === "" || game.input === "−") { shakeDisplay(); return; }
  if (t.accept(game.input)) {
    solveQuestion();
  } else {
    game.attempts++; sndBad(); shakeDisplay();
    if (game.attempts >= 3) revealAnswer();
    else toast(game.attempts === 1 ? "🤔 Noch nicht ganz – versuch's nochmal!" : "💪 Fast! Schau genau hin.", 1600);
  }
}
function shakeDisplay() {
  const d = $("#numDisplay"); if (!d) return;
  d.classList.add("shake"); setTimeout(() => d.classList.remove("shake"), 450);
}

/* ---------- Aufgabe gelöst ---------- */
function solveQuestion() {
  if (game.solved) return;
  game.solved = true;
  const firstTry = game.attempts === 0;
  const secs = (Date.now() - game.qStartTime) / 1000;
  game.results.push({ firstTry, blitz: firstTry && secs < 5 });
  sndGood();
  showSolution({ revealed: false, firstTry });
}
function revealAnswer() {
  if (game.solved) return;
  game.solved = true;
  game.results.push({ firstTry: false, blitz: false });
  showSolution({ revealed: true, firstTry: false });
}

function showSolution({ revealed, firstTry }) {
  const t = game.task;
  const card = $(".task-card"); if (!card) return;
  $$(".options .option").forEach((b) => { b.disabled = true; });
  $$(".keypad .key").forEach((b) => { b.disabled = true; });

  // richtige Option grün markieren (MC)
  if (t.mode === "mc") {
    $$(".options .option").forEach((b) => { if (b.textContent === t.correct) b.classList.add("correct"); });
  } else {
    const d = $("#numDisplay");
    if (d) d.classList.add(revealed ? "wrong" : "ok");
  }

  const head = revealed ? "🙈 Das war die Lösung:" : firstTry ? "✅ Richtig – stark!" : "✅ Geschafft!";
  const box = el("div", "step-tip" + (revealed ? " step-tip-rev" : ""));
  box.innerHTML =
    `<div class="step-tip-head">${head}</div>
     <div class="step-tip-word">${esc(t.correct)}${t.unit ? " " + esc(t.unit) : ""}</div>
     <div class="step-tip-body">💡 ${esc(t.tipp)}</div>`;
  card.appendChild(box);

  const istLetzte = game.cur >= game.total - 1;
  const wrap = el("div", "step-next");
  const btn = el("button", "btn btn-primary", istLetzte ? "🎉 Runde abschließen" : "Weiter ▶");
  btn.addEventListener("click", () => { game.cur++; nextQuestion(); });
  wrap.appendChild(btn);
  card.appendChild(wrap);
  if (state.speech) speak(t.correct);
  scrollIntoViewSoon(wrap);
}

/* ---------- Runde fertig ---------- */
function finishRound() {
  const r = game.results;
  const firstCount = r.filter((x) => x.firstTry).length;
  const perfectRound = firstCount === game.total;
  const blitzCount = r.filter((x) => x.blitz).length;
  const li = game.levelIdx;
  const newBadges = [];

  let stars = Math.max(1, firstCount) + (perfectRound ? 2 : 0);
  let xp = game.total * (8 + 4 * li) + firstCount * 4 + (perfectRound ? 20 : 0);
  state.sterne += stars; state.xp += xp;
  game.roundStars += stars;
  if (game.isJourney && journey) journey.stars += stars;
  $("#roundStars").textContent = game.roundStars;

  const s = state.stats;
  s.geloest += game.total;
  s.perfekt += firstCount;
  s.runden++;
  s.blitz += blitzCount;
  s.level[game.levelId] = (s.level[game.levelId] || 0) + game.total;
  const grp = ART_GRUPPE[game.art];
  s.area[grp] = (s.area[grp] || 0) + game.total;
  state.perArt[game.art] = (state.perArt[game.art] || 0) + game.total;
  if (perfectRound) { s.perfektRunden++; s.comboCur++; if (s.comboCur > s.comboBest) s.comboBest = s.comboCur; }
  else s.comboCur = 0;
  touchStreak();

  const lvlBefore = levelInfo(state.xp - xp).level;
  const lvlAfter = levelInfo(state.xp).level;

  checkBadges(newBadges);
  save();
  refreshTopbar();

  if (perfectRound) { sndWin(); confetti(140); } else sndGood();
  renderResult({ firstCount, perfectRound, stars, xp, newBadges, levelUp: lvlAfter > lvlBefore, lvlAfter });
}

function renderResult({ firstCount, perfectRound, stars, xp, newBadges, levelUp, lvlAfter }) {
  const art = ART_BY_ID[game.art], lvl = LEVEL_BY_ID[game.levelId];
  const body = $("#gameBody"); body.innerHTML = "";
  const card = el("div", "task-card result-card");

  card.appendChild(el("div", "result-emoji", perfectRound ? "🌟" : firstCount >= 3 ? "🎉" : "✅"));
  card.appendChild(el("h3", "result-title", perfectRound ? "Perfekte Runde!" : "Runde geschafft!"));
  card.appendChild(el("p", "result-sub",
    `${art.emoji} ${esc(art.name)} · Level ${lvl.id} — <b>${firstCount} von ${game.total}</b> auf Anhieb richtig.`));

  const reward = el("div", "reward-row");
  reward.innerHTML = `<span class="reward">⭐ +${stars}</span> <span class="reward">✨ +${xp} XP</span>` +
    (perfectRound ? ` <span class="reward perfect">🎯 Perfekt!</span>` : "");
  card.appendChild(reward);

  if (levelUp) card.appendChild(el("div", "levelup", `🎓 Level ${lvlAfter} erreicht!`));
  newBadges.forEach((b) => card.appendChild(el("div", "badge-pop", `🏅 Neues Abzeichen: <b>${b.emoji} ${esc(b.name)}</b>`)));

  const inJourney = game.isJourney && journey;
  if (inJourney) {
    const nextArt = ART_BY_ID[journey.list[(journey.idx + 1) % journey.list.length]];
    card.appendChild(el("div", "journey-note",
      `🚀 Reise · Station <b>${journey.idx + 1}</b> von ${journey.list.length} geschafft &nbsp;·&nbsp; ⭐ ${journey.stars} auf der Reise gesammelt<br>` +
      `Nächste Station: <b>${nextArt.emoji} ${esc(nextArt.name)}</b>`));
  }

  const btns = el("div", "result-btns");
  const next = el("button", "btn btn-primary", inJourney ? "🚀 Nächste Station ▶" : "➡️ Nächste Runde");
  next.addEventListener("click", () => { if (inJourney) nextStation(); else startRound(game.art, game.levelId); });
  const other = el("button", "btn btn-ghost", "🧮 Andere Matheart");
  other.addEventListener("click", () => { journey = null; showView("home"); });
  const home = el("button", "btn btn-ghost", "🏠 Startseite");
  home.addEventListener("click", () => { journey = null; showView("home"); });
  btns.appendChild(next); btns.appendChild(other); btns.appendChild(home);
  card.appendChild(btns);

  body.appendChild(card);
  scrollIntoViewSoon(btns);
}

/* =========================================================
   ABZEICHEN
   ========================================================= */
function checkBadges(collector) {
  const stats = computeStats();
  ACHIEVEMENTS.forEach((a) => {
    if (state.badges.includes(a.id)) return;
    if ((stats[a.stat] || 0) >= a.val) {
      state.badges.push(a.id);
      if (collector) collector.push(a);
      toast(`🏅 Abzeichen freigeschaltet: <b>${a.emoji} ${esc(a.name)}</b>`, 2800);
    }
  });
}

/* =========================================================
   RENDERING: HOME
   ========================================================= */
function refreshTopbar() {
  const li = levelInfo(state.xp);
  $("#statLevel").textContent = li.level;
  $("#xpFill").style.width = li.pct + "%";
  $("#xpText").textContent = `${li.inLevel} / ${li.need}`;
  $("#statStars").textContent = state.sterne;
  $("#statStreak").textContent = state.streak;
}

function renderLevels() {
  const g = $("#levelGrid"); g.innerHTML = "";
  LEVELS.forEach((lv) => {
    const c = el("button", "level-card" + (state.level === lv.id ? " selected" : ""));
    c.style.setProperty("--accent", lv.farbe);
    const modus = lv.eingabe === "mc" ? "👆 Antippen" : "⌨️ Eintippen";
    c.innerHTML = `<div class="level-letter">${lv.id}</div>
      <div class="level-emoji">${lv.emoji}</div>
      <div class="level-name">${esc(lv.name)}</div>
      <div class="level-blurb">${esc(lv.blurb)}</div>
      <div class="level-mode">${modus}</div>`;
    c.addEventListener("click", () => { state.level = lv.id; save(); renderLevels(); toast(`${lv.emoji} Level ${lv.id} – ${lv.name} gewählt`); });
    g.appendChild(c);
  });
}

function renderGroupFilter() {
  const g = $("#groupFilter"); g.innerHTML = "";
  GRUPPEN.forEach((gr) => {
    const b = el("button", "chip" + (state.gruppe === gr.id ? " active" : ""), `${gr.emoji} ${esc(gr.name)}`);
    b.addEventListener("click", () => { state.gruppe = gr.id; save(); renderGroupFilter(); renderArten(); });
    g.appendChild(b);
  });
}

function renderArten() {
  const grid = $("#artGrid"); grid.innerHTML = "";
  const list = MATHEARTEN.filter((a) => state.gruppe === "alle" || a.gruppe === state.gruppe);
  list.forEach((a) => {
    const solved = state.perArt[a.id] || 0;
    const card = el("button", "theme-card");
    card.style.setProperty("--accent", a.farbe);
    const mastered = solved >= 25 ? '<span class="theme-master" title="Gemeistert">🏆</span>' : "";
    card.innerHTML = `<div class="theme-emoji">${a.emoji}</div>
      <div class="theme-name">${esc(a.name)}${mastered}</div>
      <div class="theme-meta">${solved ? "✅ " + solved + " gelöst" : "Level " + state.level}</div>`;
    card.addEventListener("click", () => startSingle(a.id, state.level));
    grid.appendChild(card);
  });
}

function renderProgress() {
  const stats = computeStats();
  const li = levelInfo(state.xp);
  const tiles = [
    { i: "🎓", v: li.level, l: "Level" },
    { i: "⭐", v: state.sterne, l: "Sterne" },
    { i: "✅", v: stats.geloest, l: "gelöste Aufgaben" },
    { i: "🎯", v: stats.perfekt, l: "auf Anhieb" },
    { i: "🔥", v: state.streak, l: "Tage-Serie" },
    { i: "🏅", v: `${state.badges.length}/${ACHIEVEMENTS.length}`, l: "Abzeichen" },
    { i: "🧮", v: `${stats.arten}/${MATHEARTEN.length}`, l: "Mathearten" },
    { i: "🏆", v: stats.gemeistert, l: "gemeistert" }
  ];
  const g = $("#progressTiles"); g.innerHTML = "";
  tiles.forEach((t) => g.appendChild(el("div", "ptile", `<div class="ptile-icon">${t.i}</div><div class="ptile-val">${t.v}</div><div class="ptile-lbl">${t.l}</div>`)));
  const bar = el("div", "stufe-progress");
  LEVELS.forEach((lv) => {
    const n = state.stats.level[lv.id] || 0;
    bar.appendChild(el("div", "sp-item", `<span style="color:${lv.farbe}">${lv.emoji}</span> ${lv.id}: <b>${n}</b>`));
  });
  g.appendChild(bar);
}

function renderBadges(target) {
  const t = $(target); t.innerHTML = "";
  ACHIEVEMENTS.forEach((a) => {
    const got = state.badges.includes(a.id);
    const b = el("div", "badge" + (got ? " got" : " locked"));
    b.innerHTML = `<div class="badge-emoji">${got ? a.emoji : "🔒"}</div>
      <div class="badge-name">${esc(a.name)}</div>
      <div class="badge-txt">${esc(a.txt)}</div>`;
    t.appendChild(b);
  });
}

function renderDesigns() {
  $$(".design-grid").forEach((g) => {
    g.innerHTML = "";
    DESIGNS.forEach((d) => {
      const b = el("button", "design-chip" + (state.skin === d.id ? " active" : ""));
      b.style.setProperty("--accent", d.farbe);
      b.innerHTML = `<span class="design-emoji">${d.emoji}</span><span>${esc(d.name)}</span>`;
      b.addEventListener("click", () => setSkin(d.id));
      g.appendChild(b);
    });
  });
}

function setSkin(id) {
  state.skin = id;
  if (!state.triedSkins.includes(id)) state.triedSkins.push(id);
  document.body.className = "skin-" + id;
  save();
  renderDesigns();
  const newB = []; checkBadges(newB);
  const d = DESIGNS.find((x) => x.id === id);
  if (d) toast(`${d.emoji} Design „${d.name}" aktiviert`);
}

/* =========================================================
   VIEWS & EVENTS
   ========================================================= */
function showView(name) {
  $("#viewHome").classList.toggle("hidden", name !== "home");
  $("#viewGame").classList.toggle("hidden", name !== "game");
  if (name === "home") { renderLevels(); renderGroupFilter(); renderArten(); renderProgress(); renderBadges("#badgeGrid"); renderDesigns(); refreshTopbar(); }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openModal(id) { $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }

function play() { startJourney(); }
function playRandom() { startSingle(pick(MATHEARTEN).id, state.level); }

function init() {
  document.body.className = "skin-" + state.skin;

  $("#brandBtn").addEventListener("click", () => showView("home"));
  $("#settingsBtn").addEventListener("click", () => { $("#soundToggle").checked = state.sound; $("#speechToggle").checked = state.speech; openModal("#settingsModal"); });
  $("#settingsClose").addEventListener("click", () => closeModal("#settingsModal"));
  $("#designBtn").addEventListener("click", () => { renderDesigns(); openModal("#designModal"); });
  $("#designClose").addEventListener("click", () => closeModal("#designModal"));
  $("#badgesBtn").addEventListener("click", () => { renderBadges("#badgeGridModal"); $("#badgesCount").textContent = `${state.badges.length} von ${ACHIEVEMENTS.length} freigeschaltet`; openModal("#badgesModal"); });
  $("#badgesClose").addEventListener("click", () => closeModal("#badgesModal"));

  $("#playBtn").addEventListener("click", play);
  $("#randomBtn").addEventListener("click", playRandom);
  $("#backBtn").addEventListener("click", () => { journey = null; showView("home"); });

  $("#soundToggle").addEventListener("change", (e) => { state.sound = e.target.checked; save(); if (state.sound) sndGood(); });
  $("#speechToggle").addEventListener("change", (e) => { state.speech = e.target.checked; save(); });
  $("#resetBtn").addEventListener("click", () => {
    if (confirm("Wirklich den ganzen Fortschritt löschen? Das kann man nicht rückgängig machen.")) {
      const skin = state.skin;
      state = DEFAULT_STATE(); state.skin = skin; save();
      closeModal("#settingsModal"); showView("home"); toast("🧹 Fortschritt zurückgesetzt.");
    }
  });

  // Physische Tastatur fürs Ziffernfeld (Level D–F)
  document.addEventListener("keydown", (e) => {
    if (!game || game.solved || !game.task || game.task.mode !== "input") return;
    if ($("#viewGame").classList.contains("hidden")) return;
    if (e.key >= "0" && e.key <= "9") { keyPress(e.key); e.preventDefault(); }
    else if (e.key === "," || e.key === ".") { keyPress(","); e.preventDefault(); }
    else if (e.key === "-") { keyPress("−"); e.preventDefault(); }
    else if (e.key === "Backspace") { keyPress("del"); e.preventDefault(); }
    else if (e.key === "Enter") { submitInput(); e.preventDefault(); }
  });

  $$(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".modal-backdrop").forEach((m) => m.classList.add("hidden")); });

  showView("home");
}

document.addEventListener("DOMContentLoaded", init);
