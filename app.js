"use strict";

const THEMES = {
  animals: ["🦊","🐼","🦁","🐸","🦉","🐢","🦋","🐙","🦄","🐳","🦜","🐞"],
  food: ["🍎","🍌","🍇","🍓","🥑","🍕","🍔","🍩","🍦","🌮","🍣","🧀"],
  space: ["🚀","🪐","🌙","⭐","☄️","🛸","🌍","🔭","👽","🌌","🛰️","☀️"]
};
const PAIRS = { easy: 6, normal: 8, hard: 12 };
const COLUMNS = { easy: 4, normal: 4, hard: 6 };

const els = {};
["difficulty","theme","newGame","moves","matched","time","best","board","message","copyResult"]
  .forEach(id => { els[id] = document.getElementById(id); });

let deck = [], first = null, lock = false, moves = 0, matchedPairs = 0;
let startedAt = null, timerId = null, finishedSeconds = null;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(theme, pairs) {
  const faces = THEMES[theme].slice(0, pairs);
  return shuffle(faces.concat(faces));
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return m + ":" + String(s).padStart(2, "0");
}

function bestKey() {
  return "memory-card-best-" + els.difficulty.value + "-" + els.theme.value;
}

function showBest() {
  try {
    const raw = localStorage.getItem(bestKey());
    if (!raw) { els.best.textContent = "—"; return; }
    const b = JSON.parse(raw);
    els.best.textContent = b.moves + " · " + formatTime(b.seconds);
  } catch (e) { els.best.textContent = "—"; }
}

function updateStats() {
  els.moves.textContent = String(moves);
  els.matched.textContent = matchedPairs + "/" + PAIRS[els.difficulty.value];
}

function stopTimer() {
  if (timerId !== null) { clearInterval(timerId); timerId = null; }
}

function startTimerIfNeeded() {
  if (startedAt !== null) return;
  startedAt = Date.now();
  timerId = setInterval(() => {
    els.time.textContent = formatTime(Math.floor((Date.now() - startedAt) / 1000));
  }, 500);
}

function finish() {
  stopTimer();
  finishedSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  els.time.textContent = formatTime(finishedSeconds);
  els.message.textContent = "🎉 You matched all " + matchedPairs + " pairs in " +
    moves + " moves and " + formatTime(finishedSeconds) + "!";
  els.copyResult.disabled = false;
  try {
    const raw = localStorage.getItem(bestKey());
    const prev = raw ? JSON.parse(raw) : null;
    if (!prev || moves < prev.moves || (moves === prev.moves && finishedSeconds < prev.seconds)) {
      localStorage.setItem(bestKey(), JSON.stringify({ moves, seconds: finishedSeconds }));
      els.message.textContent += " New best!";
    }
  } catch (e) { /* localStorage unavailable */ }
  showBest();
}

function flip(tile) {
  if (lock || tile.classList.contains("flipped") || tile.classList.contains("matched")) return;
  startTimerIfNeeded();
  tile.classList.add("flipped");
  tile.textContent = tile.dataset.face;
  if (first === null) { first = tile; return; }

  moves++;
  const a = first, b = tile;
  first = null;
  if (a.dataset.face === b.dataset.face) {
    a.classList.replace("flipped", "matched");
    b.classList.replace("flipped", "matched");
    a.disabled = true; b.disabled = true;
    matchedPairs++;
    updateStats();
    if (matchedPairs === PAIRS[els.difficulty.value]) finish();
  } else {
    lock = true;
    updateStats();
    setTimeout(() => {
      a.classList.remove("flipped"); b.classList.remove("flipped");
      a.textContent = "?"; b.textContent = "?";
      lock = false;
    }, 750);
  }
}

function newGame() {
  stopTimer();
  deck = buildDeck(els.theme.value, PAIRS[els.difficulty.value]);
  first = null; lock = false; moves = 0; matchedPairs = 0;
  startedAt = null; finishedSeconds = null;
  els.time.textContent = "0:00";
  els.message.textContent = "";
  els.copyResult.disabled = true;
  els.board.style.gridTemplateColumns = "repeat(" + COLUMNS[els.difficulty.value] + ", 1fr)";
  els.board.innerHTML = "";
  deck.forEach(face => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.textContent = "?";
    tile.dataset.face = face;
    tile.setAttribute("aria-label", "Hidden card");
    tile.addEventListener("click", () => flip(tile));
    els.board.appendChild(tile);
  });
  updateStats();
  showBest();
}

els.newGame.addEventListener("click", newGame);
els.difficulty.addEventListener("change", newGame);
els.theme.addEventListener("change", newGame);
els.copyResult.addEventListener("click", async () => {
  const text = "Memory Card Game (" + els.difficulty.value + ", " + els.theme.value +
    "): matched " + matchedPairs + " pairs in " + moves + " moves, " +
    formatTime(finishedSeconds || 0) + ".";
  try {
    await navigator.clipboard.writeText(text);
    els.copyResult.textContent = "Copied!";
    setTimeout(() => { els.copyResult.textContent = "Copy result"; }, 1500);
  } catch (e) {
    els.message.textContent = text;
  }
});

newGame();
