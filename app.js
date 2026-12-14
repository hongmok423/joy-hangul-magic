/* 조이와 미르의 마법 글자 나라 — 앱 */
'use strict';

/* ---------- 기본 도구 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const rand = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rand(a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => Array.from(new Set(a));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

const KEY = 'joy-magic-v1';
const INTERVAL = [0, 1, 2, 4, 7, 14];
function dayKey(d = new Date()) { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
function dayNum(d = new Date()) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

/* ---------- 저장 ---------- */
const DEFAULT = () => ({
  v: 1, items: {}, stars: {}, cur: 1, st: {}, eggs: 0, days: {}, conf: {}, letter: '', letterNew: false,
  opt: { rate: 0.85, sfx: true, openAll: false, startStage: 1 }, world: { bg: 'forest', scenes: {} },
  words: [], albumDone: {}, flowered: {}, eggGiven: {}, shinyGiven: {}, arcadeEnv: {},
});
let S = DEFAULT();
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(DEFAULT(), JSON.parse(raw)); } catch (e) { /* 사생활 보호 모드 */ }
  S.opt = Object.assign(DEFAULT().opt, S.opt || {});
  S.world = Object.assign({ bg: 'forest', scenes: {} }, S.world || {});
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 무시 */ } }
function today() { const k = dayKey(); if (!S.days[k]) S.days[k] = { s: 0, a: 0, ms: 0 }; return S.days[k]; }

/* ---------- 소리 ---------- */
let VOICE = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
    VOICE = vs.find((v) => /yuna|sora|유나|heami|sunhi/i.test(v.name)) || vs[0] || null;
  } catch (e) { VOICE = null; }
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, rate) {
  return new Promise((res) => {
    if (!('speechSynthesis' in window) || !text) { res(); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (VOICE) u.voice = VOICE;
      u.rate = rate || S.opt.rate; u.pitch = 1.15;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 900 + text.length * 260);
      speechSynthesis.speak(u);
    } catch (e) { res(); }
  });
}
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function tone(freq, dur, type = 'sine', vol = 0.15, delay = 0) {
  const ac = audio(); if (!ac || !S.opt.sfx) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  ok() { tone(784, 0.18, 'triangle'); tone(1175, 0.3, 'triangle', 0.13, 0.1); },
  no() { tone(330, 0.25, 'sine', 0.1); tone(294, 0.3, 'sine', 0.08, 0.12); },
  pop() { tone(600, 0.08, 'square', 0.06); tone(900, 0.12, 'triangle', 0.1, 0.05); },
  tap() { tone(520, 0.06, 'triangle', 0.06); },
  magic() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, i * 0.07)); },
  win() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.12)); },
};

/* ---------- 미르(아기 용) ---------- */
const MIR = `<svg class="mir-svg" viewBox="0 0 120 120" aria-hidden="true">
 <g class="mir-wing"><path d="M22 62 Q4 44 10 30 Q22 40 34 52 Z" fill="#B9A6FF"/><path d="M98 62 Q116 44 110 30 Q98 40 86 52 Z" fill="#B9A6FF"/></g>
 <path d="M88 92 Q110 96 112 80 Q104 86 92 82 Z" fill="#8FD98F"/>
 <ellipse cx="60" cy="84" rx="30" ry="26" fill="#9BE39B"/>
 <ellipse cx="60" cy="90" rx="18" ry="16" fill="#FFF3C4"/>
 <path d="M52 82h16M50 90h20M52 98h16" stroke="#F0D98A" stroke-width="2" stroke-linecap="round"/>
 <path d="M38 22 L44 8 L50 22 Z" fill="#FFD36B"/><path d="M70 22 L76 8 L82 22 Z" fill="#FFD36B"/>
 <circle cx="60" cy="46" r="30" fill="#A8EAA8"/>
 <ellipse cx="60" cy="58" rx="16" ry="11" fill="#C9F5C2"/>
 <circle cx="56" cy="57" r="1.8" fill="#4A3F6B"/><circle cx="64" cy="57" r="1.8" fill="#4A3F6B"/>
 <g class="mir-eye"><ellipse cx="47" cy="42" rx="6" ry="7" fill="#4A3F6B"/><ellipse cx="73" cy="42" rx="6" ry="7" fill="#4A3F6B"/>
 <circle cx="49" cy="39" r="2.2" fill="#fff"/><circle cx="75" cy="39" r="2.2" fill="#fff"/></g>
 <ellipse cx="38" cy="54" rx="6" ry="3.5" fill="#FFB3C7" opacity=".8"/><ellipse cx="82" cy="54" rx="6" ry="3.5" fill="#FFB3C7" opacity=".8"/>
 <path d="M54 64 Q60 69 66 64" stroke="#4A3F6B" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <ellipse cx="42" cy="104" rx="8" ry="5" fill="#8FD98F"/><ellipse cx="78" cy="104" rx="8" ry="5" fill="#8FD98F"/>
</svg>`;
function mirHop() { $$('.mir').forEach((m) => { m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); }); }
function mirTilt() { $$('.mir').forEach((m) => { m.classList.remove('tilt'); void m.offsetWidth; m.classList.add('tilt'); }); }
function bubble(text) { const b = $('#bubble'); if (b) b.textContent = text; }

/* ---------- 반짝 효과 ---------- */
function burst(x, y, n = 14, set = ['✨', '⭐', '💖', '🌟', '💫']) {
  for (let i = 0; i < n; i++) {
    const p = h(`<div class="particle">${pick(set)}</div>`);
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px');
    document.body.appendChild(p); setTimeout(() => p.remove(), 1100);
  }
}
function burstAt(elm, n) { if (!elm) return; const r = elm.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n); }
function confetti() {
  const cs = ['#FFB3C7', '#B9E2FF', '#FFE08A', '#B9A6FF', '#A8E6CF'];
  for (let i = 0; i < 40; i++) {
    const c = h('<div class="confetti"></div>');
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = pick(cs);
    c.style.animationDelay = Math.random() * 0.6 + 's'; c.style.transform = `rotate(${rand(360)}deg)`;
    document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
  }
}

/* ---------- 항목 ---------- */
function info(key) {
  const i = key.indexOf(':'), t = key.slice(0, i), id = key.slice(i + 1);
  if (t === 'c' || t === 'v') {
    const d = t === 'c' ? CONS[id] : VOWS[id];
    return { key, t, id, glyph: id, call: d.name, say: d.say, pic: d.pic, word: d.word, story: d.story, snd: d.snd };
  }
  if (t === 's') { const [w, p] = SYLS[id]; return { key, t, id, glyph: id, call: id, say: `${id}! ${w}의 ${id}!`, pic: p, word: w, parts: decompose(id) }; }
  if (t === 'w' || t === 'b') {
    const p = WORDS[id] || BWORDS[id] || EXTRA_WORDS[id];
    return { key, t, id, glyph: id, call: id, say: id, pic: p, word: id, parts: decompose(id), syls: Array.from(id) };
  }
  const s = SENTS[+id.slice(1)];
  return { key, t, id, glyph: s.s, call: s.s, say: s.s + '.', pic: s.pic, word: s.blank, sent: s };
}
const stageKeys = (st) => st.items.map((x) => st.type + ':' + x);
const ALLKEYS = STAGES.flatMap(stageKeys);
const STAGE_OF = {}; STAGES.forEach((st) => stageKeys(st).forEach((k) => { if (!STAGE_OF[k]) STAGE_OF[k] = st.id; }));
function rec(key) { if (!S.items[key]) S.items[key] = { box: 0, due: 0, seen: 0, right: 0, wrong: 0 }; return S.items[key]; }
function unlocked(id) {
  if (id <= 1 || S.opt.openAll || id <= (S.opt.startStage || 1)) return true;
  return (S.stars[id - 1] || 0) >= 6;
}
const maxUnlocked = () => STAGES.filter((s) => unlocked(s.id)).reduce((m, s) => Math.max(m, s.id), 1);
const unlockedKeys = () => STAGES.filter((s) => unlocked(s.id)).flatMap(stageKeys);
function level(key) { const r = S.items[key]; if (!r || !r.seen) return 0; return r.box >= 4 ? 3 : r.box >= 2 ? 2 : 1; }
const LEVEL_ICON = ['·', '🌱', '🌿', '🌸'];

function keyOfGlyph(g) { if (CONS[g]) return 'c:' + g; if (VOWS[g]) return 'v:' + g; return null; }
function distract(inf, n) {
  const t = inf.t, pool = unlockedKeys(), st = STAGES[(STAGE_OF[inf.key] || 1) - 1];
  let tiers = [];
  if (t === 'c' || t === 'v') {
    const sim = (SIMILAR[inf.id] || []).map(keyOfGlyph).filter((k) => k && (pool.includes(k) || stageKeys(st).includes(k)));
    tiers = [shuffle(sim), shuffle(stageKeys(st)), shuffle(pool.filter((k) => /^[cv]:/.test(k))), shuffle(ALLKEYS.filter((k) => k[0] === t))];
  } else if (t === 's') {
    const [c, v] = inf.parts;
    const near = Object.keys(SYLS).filter((x) => { const [c2, v2] = decompose(x); return c2 === c || v2 === v; }).map((x) => 's:' + x);
    tiers = [shuffle(near), shuffle(stageKeys(st))];
  } else {
    tiers = [shuffle(stageKeys(st)), shuffle(ALLKEYS.filter((k) => k[0] === t))];
  }
  const out = [];
  tiers.flat().forEach((k) => { if (k !== inf.key && !out.includes(k) && out.length < n) { if (info(k).pic !== inf.pic || t === 'c' || t === 'v' || t === 's') out.push(k); } });
  return out.map(info);
}

/* ---------- 화면 틀 ---------- */
const app = () => $('#app');
let SCREEN = 'start';
function screen(name, html) {
  SCREEN = name; speechSynthesisCancel();
  const a = app(); a.className = 'screen-' + name; a.innerHTML = html; a.scrollTop = 0; window.scrollTo(0, 0);
}
function speechSynthesisCancel() { try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ } }
function on(sel, fn, root) { $$(sel, root).forEach((e) => e.addEventListener('click', (ev) => { SFX.tap(); fn(ev, e); })); }

/* ---------- 시작 ---------- */
function startScreen() {
  screen('start', `
  <div class="start">
    <div class="mir big-mir">${MIR}</div>
    <h1 class="title">조이와 미르의<br><span>마법 글자 나라</span></h1>
    <button class="btn huge glow" id="go" aria-label="시작하기">✨ 마법 시작! ✨</button>
    <p class="hint">소리를 켜 주세요 🔊</p>
  </div>`);
  on('#go', () => {
    audio() && AC.resume && AC.resume();
    try { const u = new SpeechSynthesisUtterance(' '); u.lang = 'ko-KR'; speechSynthesis.speak(u); } catch (e) { /* 무시 */ }
    home(true);
  });
}

/* ---------- 홈 ---------- */
function streak() {
  let n = 0, d = new Date();
  for (;;) { const k = dayKey(d); if (S.days[k] && (S.days[k].s + S.days[k].a) > 0) { n++; d = new Date(d.getTime() - 86400000); } else break; }
  return n;
}
function weekStamps() {
  const d = new Date(), dow = (d.getDay() + 6) % 7, names = ['월', '화', '수', '목', '금', '토', '일'];
  let out = '';
  for (let i = 0; i < 7; i++) {
    const day = new Date(d.getTime() + (i - dow) * 86400000), k = dayKey(day), rec_ = S.days[k];
    const done = rec_ && (rec_.s + rec_.a) > 0, goal = rec_ && rec_.s >= 2;
    out += `<div class="stamp ${done ? 'on' : ''} ${i === dow ? 'today' : ''}"><b>${names[i]}</b><span>${goal ? '🌟' : done ? '⭐' : ''}</span></div>`;
  }
  return out;
}
function ownedCount() { return Object.keys(S.st).length; }
function home(greet) {
  const cur = STAGES[Math.min(S.cur, maxUnlocked()) - 1]; S.cur = cur.id;
  const t = today();
  screen('home', `
  <div class="topbar"><div class="pill">🔥 ${streak()}일</div><div class="pill">🎟️ ${ownedCount()}/120</div>${S.eggs ? `<div class="pill">🥚 ${S.eggs}</div>` : ''}
   <button class="parent-btn" id="parent" aria-label="부모님">👨‍👩‍👧</button></div>
  <div class="hero">
    <div class="mir">${MIR}</div>
    <div class="bubble" id="bubble">안녕, 조이! 오늘은 어떤 마법을 부려 볼까?</div>
  </div>
  <button class="btn huge adventure" id="adv" style="--c:${cur.color}">
    <span class="adv-ico">${cur.icon}</span><span><small>오늘의 모험</small><br>${cur.name}</span>
    <span class="goal">${t.s >= 2 ? '🌟 목표 완료!' : `오늘 ${t.s}/2`}</span>
  </button>
  <div class="menu">
    <button class="tile" id="map"><span>🗺️</span>마법 지도</button>
    <button class="tile" id="arcade"><span>🎪</span>놀이터</button>
    <button class="tile" id="book"><span>📒</span>스티커 책</button>
    <button class="tile" id="world"><span>🌈</span>상상 세계</button>
  </div>
  <div class="week">${weekStamps()}</div>`);
  on('#adv', () => startSession(S.cur));
  on('#map', mapScreen); on('#arcade', arcadeScreen); on('#book', () => bookScreen(0)); on('#world', worldScreen);
  on('#parent', parentLock);
  on('.hero .mir', () => { mirHop(); say(pick(['나는 아기 용 미르야!', '조이야, 같이 놀자!', '글자는 마법 열쇠야!'])); });
  if (greet) say('안녕, 조이! 오늘은 어떤 마법을 부려 볼까?');
}

/* ---------- 마법 지도 ---------- */
function mapScreen() {
  screen('map', `
  <div class="topbar"><button class="back" id="back" aria-label="홈">🏠</button><h2>🗺️ 마법 지도</h2></div>
  <div class="map">${STAGES.map((st) => {
    const ok = unlocked(st.id), stars = S.stars[st.id] || 0, keys = stageKeys(st);
    const bloom = keys.filter((k) => level(k) === 3).length;
    return `<button class="land ${ok ? '' : 'locked'} ${st.id === S.cur ? 'cur' : ''}" data-id="${st.id}" style="--c:${st.color}">
      <span class="land-ico">${ok ? st.icon : '🔒'}</span><b>${st.id}. ${st.name}</b>
      <span class="land-sub">${st.type === 'sent' ? '문장' : st.items.slice(0, 6).join(' ')}${st.items.length > 6 ? ' …' : ''}</span>
      <span class="land-stars">⭐ ${stars}${ok ? '' : ' · 앞 나라 별 6개'} ${bloom ? '· 🌸' + bloom : ''}</span></button>`;
  }).join('')}</div>`);
  on('#back', () => home());
  on('.land', (e, b) => {
    const id = +b.dataset.id;
    if (!unlocked(id)) { say('앞 나라에서 별을 여섯 개 모으면 열려!'); mirTilt(); return; }
    S.cur = id; save(); landMenu(id);
  });
  say('어느 나라로 갈까?');
}
function landMenu(id) {
  const st = STAGES[id - 1];
  const ov = h(`<div class="overlay"><div class="sheet">
    <div class="sheet-ico">${st.icon}</div><h2>${st.name}</h2>
    <button class="btn big" id="lgo">✨ 모험 떠나기</button>
    <button class="btn big soft" id="lgal">👀 글자 구경하기</button>
    <button class="btn soft" id="lx">닫기</button></div></div>`);
  document.body.appendChild(ov);
  on('#lgo', () => { ov.remove(); startSession(id); }, ov);
  on('#lgal', () => { ov.remove(); gallery(id); }, ov);
  on('#lx', () => ov.remove(), ov);
  say(st.name + '!');
}
function gallery(id) {
  const st = STAGES[id - 1];
  screen('gallery', `
  <div class="topbar"><button class="back" id="back">🗺️</button><h2>${st.icon} ${st.name}</h2></div>
  <p class="center hint">누르면 미르가 읽어 줘요</p>
  <div class="gal ${st.type}">${stageKeys(st).map((k) => { const i = info(k); return `<button class="gcard t-${i.t}" data-k="${k}"><span class="g">${esc(i.glyph)}</span><span class="p">${i.pic}</span><span class="lv">${LEVEL_ICON[level(k)]}</span></button>`; }).join('')}</div>`);
  on('#back', mapScreen);
  on('.gcard', (e, b) => { const i = info(b.dataset.k); burstAt(b, 6); say(i.say); });
}

/* ---------- 세션 만들기 ---------- */
let RUN = null;
function chooseGame(inf, prev, used) {
  let gs = GAMES_BY_TYPE[inf.t].filter((g) => g !== prev);
  if (used.memory) gs = gs.filter((g) => g !== 'memory');
  if (used.draw) gs = gs.filter((g) => g !== 'draw');
  // 기억 카드·상상 그리기는 가끔만
  const weighted = gs.flatMap((g) => (g === 'memory' || g === 'draw') ? [g] : [g, g, g]);
  return pick(weighted.length ? weighted : GAMES_BY_TYPE[inf.t]);
}
function buildSession(stageId) {
  const st = STAGES[stageId - 1], tn = dayNum(), keys = stageKeys(st);
  const due = unlockedKeys().filter((k) => S.items[k] && S.items[k].seen && S.items[k].due <= tn && !keys.includes(k))
    .sort((a, b) => S.items[a].box - S.items[b].box).slice(0, 3);
  const unseen = keys.filter((k) => !S.items[k] || !S.items[k].seen);
  const fresh = unseen.slice(0, st.type === 'w' || st.type === 'b' || st.type === 's' ? 2 : 1);
  if (!S.items[keys[0]] || !S.items[keys[0]].seen) { if (!fresh.includes(keys[0])) fresh.unshift(keys[0]); }
  const seenStage = shuffle(keys.filter((k) => S.items[k] && S.items[k].seen)).sort((a, b) => (S.items[a].box) - (S.items[b].box));
  let list = uniq([...fresh, ...due, ...seenStage]);
  if (list.length < 8) list = uniq([...list, ...shuffle(keys)]);
  list = list.slice(0, 8);
  while (list.length < 8) list.push(pick(keys));
  // 같은 글자가 붙지 않게 섞기(새 글자는 앞쪽 유지)
  const head = list.filter((k) => fresh.includes(k)), tail = shuffle(list.filter((k) => !fresh.includes(k)));
  list = [...head, ...tail];
  const q = []; let prev = null; const used = {};
  list.forEach((k) => {
    const inf = info(k);
    if (fresh.includes(k) && !q.some((x) => x.key === k && x.game === 'meet')) q.push({ key: k, game: 'meet' });
    const g = chooseGame(inf, prev, used); used[g] = 1; prev = g; q.push({ key: k, game: g });
  });
  return q;
}
function startSession(stageId, arcadeGame) {
  const q = arcadeGame ? buildArcade(arcadeGame) : buildSession(stageId);
  RUN = { stage: stageId, arcade: arcadeGame || null, q, i: 0, total: q.filter((x) => x.game !== 'meet').length, done: 0, mistakes: 0, streak: 0, requeued: {}, t0: Date.now(), words: [] };
  playScreen();
}

/* ---------- 놀이 화면 ---------- */
function playScreen() {
  screen('play', `
  <div class="topbar play-top"><button class="back" id="quit" aria-label="나가기">🏠</button>
    <div class="dots" id="dots"></div>
    <button class="speak" id="again" aria-label="다시 듣기">🔊</button></div>
  <div class="play-head"><div class="mir small">${MIR}</div><div class="bubble" id="bubble"></div></div>
  <div class="game" id="game"></div>`);
  on('#quit', () => { RUN = null; home(); });
  on('#again', () => { if (RUN && RUN.replay) RUN.replay(); });
  nextQ();
}
function drawDots() {
  const d = $('#dots'); if (!d || !RUN) return;
  let s = '';
  for (let i = 0; i < RUN.total; i++) s += `<span class="${i < RUN.done ? 'on' : ''}">${i < RUN.done ? '⭐' : '☆'}</span>`;
  d.innerHTML = s;
}
function nextQ() {
  if (!RUN) return;
  drawDots();
  if (RUN.i >= RUN.q.length) { endSession(); return; }
  const q = RUN.q[RUN.i], inf = info(q.key), g = $('#game');
  g.innerHTML = ''; g.className = 'game g-' + q.game; g.dataset.qi = RUN.i;
  RUN.replay = null;
  GAME[q.game](inf, g, (res) => finishQ(q, inf, res), q);
}
function finishQ(q, inf, res) {
  if (!RUN) return;
  const r = rec(q.key), tn = dayNum();
  if (res.meet) { r.seen++; if (!r.due) r.due = tn; save(); RUN.i++; setTimeout(nextQ, 300); return; }
  if (!res.free) {
    r.seen++;
    if (res.first) {
      r.right++; r.box = Math.min(5, r.box + 1); RUN.streak++;
    } else {
      r.wrong++; r.box = 1; RUN.streak = 0; RUN.mistakes++;
      if ((RUN.requeued[q.key] || 0) < 1 && !RUN.arcade) {
        RUN.requeued[q.key] = (RUN.requeued[q.key] || 0) + 1;
        const g2 = chooseGame(inf, q.game, { memory: 1, draw: 1 });
        RUN.q.push({ key: q.key, game: g2 }); RUN.total++;
      }
    }
    r.due = tn + INTERVAL[r.box];
  }
  if ((inf.t === 'w' || inf.t === 'b' || inf.t === 'sent') && !S.words.includes(inf.t === 'sent' ? inf.word : inf.id)) {
    const w = inf.t === 'sent' ? inf.word : inf.id; S.words.push(w); RUN.words.push(w);
  }
  RUN.done++; RUN.i++;
  let msg = res.first ? pick(PRAISE.right) : pick(PRAISE.retry);
  if (res.free) msg = res.msg || '멋진 상상이야!';
  if (RUN.streak === 3) msg = PRAISE.streak3; else if (RUN.streak === 5) msg = PRAISE.streak5;
  if (r.box >= 4 && !S.flowered[q.key] && (inf.t === 'c' || inf.t === 'v')) { S.flowered[q.key] = 1; msg = PRAISE.bloom(inf.call); }
  save(); drawDots(); bubble(msg); mirHop();
  say(msg).then(() => setTimeout(nextQ, 250));
}

/* 고르기 공통: 두 번 틀리면 정답이 반짝 */
function chooser(target, done, opts = {}) {
  let tries = 0, over = false;
  return function choose(btn, value) {
    if (over) return;
    if (value === target) {
      over = true; btn.classList.add('right'); SFX.ok(); burstAt(btn);
      const pr = opts.onRight ? opts.onRight(btn) : null;
      const first = tries === 0;
      Promise.resolve(pr).then(() => setTimeout(() => done({ first }), opts.delay || 700));
    } else {
      tries++; btn.classList.add('wrong'); SFX.no(); mirTilt();
      if (opts.confKey) { const k = opts.confKey + '>' + value; S.conf[k] = (S.conf[k] || 0) + 1; }
      setTimeout(() => btn.classList.remove('wrong'), 500);
      if (tries >= 2) { const r = opts.findRight ? opts.findRight() : null; if (r) r.classList.add('hintme'); bubble('반짝이는 걸 눌러 봐!'); say('반짝이는 걸 눌러 봐!'); }
      else { const m = pick(PRAISE.wrong); bubble(m); say(m + (opts.wrongSay ? ' ' + opts.wrongSay : '')); }
    }
  };
}
const glyphCls = (i) => 't-' + i.t;

/* ---------- 게임 12가지 ---------- */
const GAME = {};

GAME.meet = (inf, g, done) => {
  let body;
  if (inf.t === 'c' || inf.t === 'v') {
    body = `<div class="meet-card ${glyphCls(inf)}"><div class="meet-glyph">${inf.glyph}</div></div>
      <div class="meet-side"><div class="meet-pic">${inf.pic}</div><div class="meet-word">${inf.word}</div>
      <div class="meet-story">🐉 ${inf.story}</div></div>`;
  } else if (inf.t === 's') {
    body = `<div class="meet-card t-s"><div class="meet-glyph">${inf.glyph}</div><div class="meet-eq"><span class="t-c">${inf.parts[0]}</span>+<span class="t-v">${inf.parts[1]}</span></div></div>
      <div class="meet-side"><div class="meet-pic">${inf.pic}</div><div class="meet-word">${inf.word}</div></div>`;
  } else if (inf.t === 'sent') {
    body = `<div class="meet-side wide"><div class="meet-pic">${inf.pic}</div><div class="sentence">${inf.glyph.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</div></div>`;
  } else {
    body = `<div class="meet-side wide"><div class="meet-pic">${inf.pic}</div><div class="meet-wordbig">${inf.syls.map((s) => `<span>${s}</span>`).join('')}</div></div>`;
  }
  g.innerHTML = `<div class="meet">${body}</div><button class="btn big glow" id="ok">✨ 알았어!</button>`;
  const play = async () => {
    bubble(inf.t === 'sent' ? '같이 읽어 볼까?' : '새 친구를 만나 볼까?');
    if (inf.t === 'sent') { await readAlong($$('.sentence span', g), inf.say); return; }
    if (inf.t === 'w' || inf.t === 'b') { await readAlong($$('.meet-wordbig span', g), inf.say); return; }
    await say(inf.say);
  };
  RUN.replay = play;
  on('.meet-card, .meet-pic', play, g);
  on('#ok', () => { burstAt($('#ok')); SFX.magic(); bubble(PRAISE.newOne(inf.call)); say(PRAISE.newOne(inf.call)).then(() => done({ meet: true })); }, g);
  setTimeout(play, 250);
};
async function readAlong(spans, text) {
  spans.forEach((s) => s.classList.remove('lit'));
  const p = say(text);
  for (const s of spans) { s.classList.add('lit'); await wait(Math.max(380, 900 * (s.textContent.length / 3))); }
  await p;
}

function promptFind(inf) { return `${josa(inf.call, '을/를')} 찾아볼까?`; }

GAME.star = (inf, g, done) => {
  const opts = shuffle([inf, ...distract(inf, 3)]);
  g.innerHTML = `<div class="sky">${opts.map((o, i) => `<button class="star-btn ${glyphCls(o)}" data-v="${esc(o.key)}" style="left:${6 + i * (88 / opts.length)}%;animation-delay:-${(i * 2.1 + Math.random()).toFixed(1)}s"><span>⭐</span><b>${o.glyph}</b></button>`).join('')}</div>`;
  const ask = () => { bubble('🌠 🔊 잘 듣고 맞는 별을 잡아 봐!'); return say(promptFind(inf)); };
  RUN.replay = ask;
  const choose = chooser(inf.key, done, { findRight: () => $(`[data-v="${inf.key}"]`, g), confKey: inf.glyph, onRight: (b) => b.classList.add('caught') });
  on('.star-btn', (e, b) => choose(b, b.dataset.v), g);
  ask();
};

GAME.stone = (inf, g, done) => {
  const opts = shuffle([inf, ...distract(inf, 2)]);
  g.innerHTML = `<div class="river"><div class="bank left"><div class="mir tiny" id="hopper">${MIR}</div></div>
    <div class="stones">${opts.map((o) => `<button class="stone ${glyphCls(o)}" data-v="${esc(o.key)}">${o.glyph}</button>`).join('')}</div>
    <div class="bank right"><span>🏁</span></div></div>`;
  const ask = () => { const t = `징검다리를 건너자! ${promptFind(inf)}`; bubble('🪨 🔊 잘 듣고 맞는 돌을 밟아 봐!'); return say(t); };
  RUN.replay = ask;
  const choose = chooser(inf.key, done, { delay: 1100, findRight: () => $(`[data-v="${inf.key}"]`, g), confKey: inf.glyph, onRight: (b) => {
    const hp = $('#hopper', g); const br = b.getBoundingClientRect(), hr = hp.getBoundingClientRect();
    hp.style.transform = `translate(${br.left - hr.left}px, ${br.top - hr.top - 20}px)`;
    setTimeout(() => { const rb = $('.bank.right', g).getBoundingClientRect(); hp.style.transform = `translate(${rb.left - hr.left + 10}px, ${rb.top - hr.top}px)`; }, 550);
  } });
  on('.stone', (e, b) => choose(b, b.dataset.v), g);
  ask();
};

GAME.shadow = (inf, g, done) => {
  const opts = shuffle([inf, ...distract(inf, 2)]);
  g.innerHTML = `<div class="spot"><div class="shadow-pic" id="sp">${inf.pic}</div></div>
    <div class="choices">${opts.map((o) => `<button class="choice ${glyphCls(o)}" data-v="${esc(o.key)}">${o.glyph}</button>`).join('')}</div>`;
  const q = inf.t === 'v' ? `${inf.word}! ${inf.word}에는 어떤 모음이 들어 있을까?` : `${inf.word}! ${inf.word}${hasBatchim(inf.word) ? '은' : '는'} 어떤 글자로 시작할까?`;
  const ask = () => { bubble('🔦 🔊 그림자 친구는 어떤 글자로 시작할까?'); return say(q); };
  RUN.replay = ask;
  const choose = chooser(inf.key, done, { delay: 1000, findRight: () => $(`[data-v="${inf.key}"]`, g), confKey: inf.glyph, onRight: () => $('#sp', g).classList.add('reveal') });
  on('.choice', (e, b) => choose(b, b.dataset.v), g);
  ask();
};

GAME.potion = (inf, g, done) => {
  const parts = inf.parts, extra = [];
  parts.forEach((p) => { const s = (SIMILAR[p] || []).filter((x) => !parts.includes(x)); if (s.length) extra.push(pick(s)); });
  const pool = shuffle(uniq([...parts, ...extra]));
  const slotLabel = ['자음', '모음', '받침'];
  g.innerHTML = `<div class="cauldron-wrap"><div class="slots">${parts.map((p, i) => `<div class="slot s${i}" data-i="${i}"><small>${slotLabel[i]}</small><b></b></div>`).join('<span class="plus">+</span>')}
    <span class="plus">=</span><div class="result-syl" id="rs">?</div></div>
    <div class="cauldron">🫕<div class="bubbles">🫧</div></div></div>
    <div class="bottles">${pool.map((p) => `<button class="bottle ${CONS[p] ? 't-c' : 't-v'}" data-v="${p}"><span class="flask">🧪</span><b>${p}</b></button>`).join('')}</div>`;
  const ask = () => { const t = `마법 물약으로 '${inf.glyph}'${hasBatchim(inf.glyph) ? '을' : '를'} 만들어 볼까?`; bubble('🧪 🔊 잘 듣고 병을 차례로 넣어 봐!'); return say(`마법 물약으로 ${josa(inf.glyph, '을/를')} 만들어 볼까?`); };
  RUN.replay = ask;
  let step = 0, tries = 0, mistakes = 0, over = false;
  on('.bottle', (e, b) => {
    if (over) return;
    const v = b.dataset.v;
    if (v === parts[step]) {
      SFX.pop(); burstAt(b, 6); const slot = $(`.slot.s${step} b`, g); slot.textContent = v; slot.parentElement.classList.add('filled');
      $$('.bottle', g).forEach((x) => x.classList.remove('hintme'));
      step++; tries = 0;
      if (step === parts.length) {
        over = true; const rs = $('#rs', g); rs.textContent = inf.glyph; rs.classList.add('pop'); $('.cauldron', g).classList.add('boil');
        SFX.magic(); burstAt(rs, 18);
        say(inf.glyph).then(() => setTimeout(() => done({ first: mistakes === 0 }), 300));
      }
    } else {
      tries++; mistakes++; b.classList.add('wrong'); SFX.no(); mirTilt(); setTimeout(() => b.classList.remove('wrong'), 500);
      const k = parts[step] + '>' + v; S.conf[k] = (S.conf[k] || 0) + 1;
      if (tries >= 2) { const r = $(`.bottle[data-v="${parts[step]}"]`, g); if (r) r.classList.add('hintme'); say('반짝이는 병을 넣어 봐!'); }
      else say(pick(PRAISE.wrong) + ' ' + inf.glyph + '!');
    }
  }, g);
  ask();
};

GAME.spell = (inf, g, done) => {
  const syls = inf.syls, others = shuffle(Object.keys(WORDS).concat(Object.keys(BWORDS)).join('').split('').filter((s) => !syls.includes(s))).slice(0, syls.length > 1 ? 2 : 3);
  const blocks = shuffle([...syls.map((s, i) => ({ s, i })), ...others.map((s) => ({ s, i: -1 }))]);
  g.innerHTML = `<div class="spell-top"><div class="spell-pic" id="pic">${inf.pic}</div>
    <div class="spell-slots">${syls.map((s, i) => `<div class="sslot" data-i="${i}"></div>`).join('')}</div></div>
    <div class="blocks">${blocks.map((b, k) => `<button class="block" data-s="${b.s}" data-k="${k}">${b.s}</button>`).join('')}</div>`;
  const ask = () => { const t = `마법 주문! 글자 블록으로 '${inf.id}'${hasBatchim(inf.id) ? '을' : '를'} 만들어 봐!`; bubble('✨ 그림을 보고 글자 블록을 차례로 놓아 봐!'); return say(`마법 주문! 글자 블록으로 ${josa(inf.id, '을/를')} 만들어 봐!`); };
  RUN.replay = ask;
  let step = 0, tries = 0, mistakes = 0, over = false;
  on('.block', (e, b) => {
    if (over || b.classList.contains('used')) return;
    if (b.dataset.s === syls[step]) {
      SFX.pop(); b.classList.add('used'); $(`.sslot[data-i="${step}"]`, g).textContent = b.dataset.s; $(`.sslot[data-i="${step}"]`, g).classList.add('filled');
      $$('.block', g).forEach((x) => x.classList.remove('hintme'));
      step++; tries = 0;
      if (step === syls.length) {
        over = true; SFX.magic(); $('#pic', g).classList.add('alive'); burstAt($('#pic', g), 20);
        say(inf.id + '! 마법 낱말이 생겼어!').then(() => done({ first: mistakes === 0 }));
      }
    } else {
      tries++; mistakes++; b.classList.add('wrong'); SFX.no(); mirTilt(); setTimeout(() => b.classList.remove('wrong'), 500);
      if (tries >= 2) { const r = $$('.block', g).find((x) => !x.classList.contains('used') && x.dataset.s === syls[step]); if (r) r.classList.add('hintme'); say('반짝이는 블록!'); }
      else say(pick(PRAISE.wrong) + ' ' + inf.id + '!');
    }
  }, g);
  ask();
};

GAME.fish = (inf, g, done) => {
  const target = inf.t === 'sent' ? inf.word : inf.id;
  let words = [target];
  if (inf.t === 'sent') words = words.concat(inf.sent.ch.filter((w) => w !== target));
  else words = words.concat(distract(inf, 2).map((x) => x.id));
  words = shuffle(words.slice(0, 3));
  g.innerHTML = `<div class="pond">${words.map((w, i) => `<button class="fish" data-v="${esc(w)}" style="top:${12 + i * 29}%;animation-delay:-${i * 1.7}s"><span class="fish-ico">${pick(['🐟', '🐠', '🐡'])}</span><b>${esc(w)}</b></button>`).join('')}
    <div class="rod">🎣</div></div>`;
  const ask = () => { const t = `낱말 낚시! ${josa(target, '을/를')} 낚아 볼까?`; bubble('🎣 🔊 잘 듣고 맞는 물고기를 낚아 봐!'); return say(t); };
  RUN.replay = ask;
  const choose = chooser(target, done, { delay: 900, findRight: () => $(`[data-v="${target}"]`, g), confKey: target, onRight: (b) => b.classList.add('caught') });
  on('.fish', (e, b) => choose(b, b.dataset.v), g);
  ask();
};

GAME.pair = (inf, g, done) => {
  let opts;
  if (inf.t === 'sent') opts = shuffle([inf, ...shuffle(SENTS.map((s, i) => 'sent:S' + i).filter((k) => k !== inf.key && info(k).pic !== inf.pic)).slice(0, 2).map(info)]);
  else opts = shuffle([inf, ...distract(inf, 2)]);
  g.innerHTML = `<div class="read-box ${inf.t === 'sent' ? 'sent' : ''}">${esc(inf.glyph)}</div>
    <div class="shadows">${opts.map((o) => `<button class="shadow-opt" data-v="${esc(o.key)}"><span>${o.pic}</span></button>`).join('')}</div>`;
  const ask = () => { const t = inf.t === 'sent' ? '이 문장을 읽고 맞는 그림자를 찾아봐!' : '이 낱말을 읽고 맞는 그림자를 찾아봐!'; bubble('🌑 ' + t); return say(t); };
  RUN.replay = ask;
  const choose = chooser(inf.key, done, { delay: 300, wrongSay: inf.say, findRight: () => $(`[data-v="${inf.key}"]`, g), onRight: (b) => { b.classList.add('reveal'); return say(inf.say); } });
  on('.shadow-opt', (e, b) => choose(b, b.dataset.v), g);
  on('.read-box', () => say(inf.say), g);
  ask();
};

/* 마법봉 쓰기: 흐린 글자를 손가락으로 덮기 */
GAME.trace = (inf, g, done) => {
  g.innerHTML = `<div class="trace-wrap"><canvas id="tc" width="600" height="600" aria-label="쓰기 칸"></canvas>
    <div class="meter"><div id="mfill"></div></div></div>
    <div class="row"><button class="btn soft" id="clr">🧽 지우기</button><button class="btn soft" id="lis">🔊 ${inf.glyph}</button></div>`;
  const cv = $('#tc', g), ctx = cv.getContext('2d'), W = 600;
  const font = (px) => `bold ${px}px "Jua", "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;
  const size = inf.glyph.length > 1 ? 300 : 440;
  const mask = document.createElement('canvas'); mask.width = mask.height = 150; const mc = mask.getContext('2d');
  const paint = document.createElement('canvas'); paint.width = paint.height = 150; const pc = paint.getContext('2d');
  let pts = [];
  function prepMask() {
    mc.clearRect(0, 0, 150, 150); mc.fillStyle = '#000'; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.font = font(size / 4); mc.fillText(inf.glyph, 75, 80);
    const d = mc.getImageData(0, 0, 150, 150).data; pts = [];
    for (let y = 0; y < 150; y += 2) for (let x = 0; x < 150; x += 2) if (d[(y * 150 + x) * 4 + 3] > 128) pts.push([x, y]);
  }
  function base() {
    ctx.clearRect(0, 0, W, W);
    ctx.strokeStyle = 'rgba(185,166,255,.35)'; ctx.setLineDash([12, 12]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, 20); ctx.lineTo(W / 2, W - 20); ctx.moveTo(20, W / 2); ctx.lineTo(W - 20, W / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(74,63,107,.16)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(size); ctx.fillText(inf.glyph, W / 2, W / 2 + 20);
  }
  prepMask(); base();
  let drawing = false, last = null, hue = 0, over = false;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * W]; };
  function line(a, b) {
    hue = (hue + 7) % 360;
    ctx.strokeStyle = `hsl(${hue},85%,68%)`; ctx.lineWidth = 46; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    pc.strokeStyle = '#000'; pc.lineWidth = 46 / 4; pc.lineCap = 'round';
    pc.beginPath(); pc.moveTo(a[0] / 4, a[1] / 4); pc.lineTo(b[0] / 4, b[1] / 4); pc.stroke();
  }
  function coverage() {
    if (!pts.length) return 1;
    const d = pc.getImageData(0, 0, 150, 150).data; let n = 0;
    pts.forEach(([x, y]) => { if (d[(y * 150 + x) * 4 + 3] > 0) n++; });
    return n / pts.length;
  }
  function check() {
    const c = coverage(); $('#mfill', g).style.width = Math.min(100, c / 0.6 * 100) + '%';
    if (c >= 0.6 && !over) {
      over = true; SFX.magic(); burstAt(cv, 20);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, W, W);
      ctx.fillStyle = '#FF7BA5'; ctx.font = font(size); ctx.fillText(inf.glyph, W / 2, W / 2 + 20);
      say(inf.call + '! 마법봉으로 멋지게 썼어!').then(() => done({ first: true }));
    }
  }
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; last = pos(e); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); line(last, last); });
  cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pos(e); line(last, p); last = p; if (Math.random() < 0.08) { const r = cv.getBoundingClientRect(); burst(e.clientX, e.clientY, 1, ['✨']); void r; } });
  const up = () => { if (drawing) { drawing = false; check(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  on('#clr', () => { if (over) return; pc.clearRect(0, 0, 150, 150); base(); check(); }, g);
  on('#lis', () => say(inf.say), g);
  const ask = () => { const t = `마법봉으로 ${josa(inf.call, '을/를')} 따라 써 볼까? 흐린 글자를 꼭꼭 칠해 봐!`; bubble('🪄 흐린 글자를 마법봉으로 꼭꼭 칠해 봐!'); return say(t); };
  RUN.replay = ask;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { prepMask(); if (!over) base(); });
  g.__cov = coverage; g.__fill = () => { pts.forEach(([x, y]) => line([x * 4, y * 4], [x * 4 + 1, y * 4 + 1])); check(); };
  ask();
};

GAME.memory = (inf, g, done) => {
  const set = [inf, ...distract(inf, 3)].filter((x, i, a) => a.findIndex((y) => y.pic === x.pic) === i).slice(0, 4);
  const cards = shuffle(set.flatMap((x) => [{ k: x.key, face: x.glyph, kind: 'g', t: x.t }, { k: x.key, face: x.pic, kind: 'p', t: x.t }]));
  g.innerHTML = `<div class="mem n${set.length}">${cards.map((c, i) => `<button class="card" data-i="${i}"><span class="back-face">🐉</span><span class="front-face ${c.kind === 'g' ? 't-' + c.t : 'pic'}">${esc(c.face)}</span></button>`).join('')}</div>`;
  const ask = () => { const t = '기억 카드! 글자와 그림 짝을 찾아봐!'; bubble('🃏 ' + t); return say(t); };
  RUN.replay = ask;
  let open = [], matched = 0, lock = false, miss = 0;
  on('.card', (e, b) => {
    if (lock || b.classList.contains('flip')) return;
    const c = cards[+b.dataset.i]; b.classList.add('flip');
    const inf2 = info(c.k); say(c.kind === 'g' ? inf2.call : inf2.word);
    open.push([b, c]);
    if (open.length === 2) {
      lock = true;
      const [[b1, c1], [b2, c2]] = open;
      if (c1.k === c2.k && c1.kind !== c2.kind) {
        setTimeout(() => { b1.classList.add('matched'); b2.classList.add('matched'); SFX.ok(); burstAt(b2, 8); matched++; open = []; lock = false;
          if (matched === set.length) { SFX.win(); setTimeout(() => done({ first: miss <= set.length }), 500); } }, 450);
      } else {
        miss++;
        setTimeout(() => { b1.classList.remove('flip'); b2.classList.remove('flip'); open = []; lock = false; }, 1000);
      }
    }
  }, g);
  ask();
};

GAME.draw = (inf, g, done) => {
  g.innerHTML = `<div class="draw-wrap"><canvas id="dc" width="800" height="600"></canvas></div>
    <div class="row colors">${DRAW_COLORS.map((c, i) => `<button class="color ${i === 0 ? 'sel' : ''}" data-c="${c}" style="background:${c}" aria-label="색"></button>`).join('')}
    <button class="btn soft" id="dclr">🧽</button><button class="btn glow" id="ddone">다 그렸어!</button></div>`;
  const cv = $('#dc', g), ctx = cv.getContext('2d');
  ctx.fillStyle = '#FFFDF7'; ctx.fillRect(0, 0, 800, 600);
  let color = DRAW_COLORS[0], drawing = false, last = null, strokes = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 600]; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; last = pos(e); strokes++; });
  cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => cv.addEventListener(ev, () => { drawing = false; }));
  on('.color', (e, b) => { color = b.dataset.c; $$('.color', g).forEach((x) => x.classList.toggle('sel', x === b)); }, g);
  on('#dclr', () => { ctx.fillStyle = '#FFFDF7'; ctx.fillRect(0, 0, 800, 600); }, g);
  on('#ddone', (e, btn) => {
    if (btn.disabled) return; btn.disabled = true;
    const ov = h(`<div class="reveal-draw"><div class="rd-pic">${inf.pic}</div><div class="rd-word">조이의 ${esc(inf.id)}!</div></div>`);
    g.appendChild(ov); SFX.magic(); burstAt(ov, 16);
    done({ free: true, msg: `조이만의 멋진 ${inf.id}${strokes > 2 ? '! 상상력이 반짝반짝해!' : '! 멋진 상상이야!'}` });
  }, g);
  const ask = () => { const t = `상상 그리기! ${josa(inf.id, '을/를')} 상상해서 마음대로 그려 볼까?`; bubble('🎨 ' + t); return say(t); };
  RUN.replay = ask; ask();
};

GAME.story = (inf, g, done) => {
  const s = inf.sent, parts = s.s.split(' ');
  const html = parts.map((w) => w.startsWith(s.blank) ? `<span class="blank" id="blank">( &nbsp; )${esc(w.slice(s.blank.length))}</span>` : `<span>${esc(w)}</span>`).join(' ');
  g.innerHTML = `<div class="story-pic">${inf.pic}</div><div class="sentence" id="sen">${html}</div>
    <div class="choices words">${shuffle(s.ch).map((w) => `<button class="choice wordc" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
  const ask = () => { const t = '이야기 빈칸! 그림을 보고 알맞은 낱말 카드를 골라 봐!'; bubble('📖 ' + t); return say(t); };
  RUN.replay = ask;
  const choose = chooser(s.blank, done, { delay: 300, findRight: () => $(`[data-v="${s.blank}"]`, g), confKey: s.blank, onRight: async () => {
    const bl = $('#blank', g); bl.className = 'filled-w'; bl.textContent = parts.find((w) => w.startsWith(s.blank));
    await wait(200); await readAlong($$('#sen span', g), inf.say);
  } });
  on('.wordc', (e, b) => choose(b, b.dataset.v), g);
  ask();
};

/* ---------- 놀이터(아이가 고르는 게임) ---------- */
function arcadeStageFor(game) {
  const ok = STAGES.filter((s) => unlocked(s.id) && GAMES_BY_TYPE[s.type].includes(game));
  if (!ok.length) return null;
  const cur = ok.find((s) => s.id === S.cur); return cur || ok[ok.length - 1];
}
function arcadeScreen() {
  const list = Object.keys(GAMES).filter((k) => k !== 'meet');
  screen('arcade', `
  <div class="topbar"><button class="back" id="back">🏠</button><h2>🎪 미르의 놀이터</h2></div>
  <p class="center hint">하고 싶은 놀이를 골라요!</p>
  <div class="arcade">${list.map((k) => { const st = arcadeStageFor(k); return `<button class="agame ${st ? '' : 'locked'}" data-g="${k}"><span>${st ? GAMES[k].icon : '🔒'}</span><b>${GAMES[k].name}</b><small>${st ? st.name : '더 가면 열려요'}</small></button>`; }).join('')}</div>`);
  on('#back', () => home());
  on('.agame', (e, b) => {
    const k = b.dataset.g, st = arcadeStageFor(k);
    if (!st) { say('이 놀이는 마법 지도에서 더 가면 열려!'); return; }
    startSession(st.id, k);
  });
  say('미르의 놀이터야! 하고 싶은 놀이를 골라 봐!');
}
function buildArcade(game) {
  const st = arcadeStageFor(game), keys = stageKeys(st);
  const seen = keys.filter((k) => S.items[k] && S.items[k].seen);
  const base = seen.length >= 3 ? seen : keys;
  const n = game === 'memory' ? 2 : game === 'draw' ? 3 : 6;
  return shuffle(base).concat(shuffle(base)).slice(0, n).map((k) => ({ key: k, game }));
}

/* ---------- 결과와 스티커 ---------- */
function openAlbums() { const out = [0]; for (let i = 1; i < ALBUMS.length; i++) { const c = ALBUMS[i - 1].items.filter((id) => S.st[id]).length; if (c >= 6 || S.albumDone[i - 1]) out.push(i); else break; } return out; }
function grantSticker(opt = {}) {
  let pool;
  if (opt.egg) {
    pool = ALBUMS[3].items.filter((id) => !S.st[id]);
    if (!pool.length) pool = STICKERS.map((s) => s.id).filter((id) => !S.st[id]);
  } else pool = openAlbums().flatMap((a) => ALBUMS[a].items).filter((id) => !S.st[id]);
  let id, isNew = true, shiny = !!opt.shiny || Math.random() < 0.08;
  if (pool.length) id = pick(pool);
  else { const owned = Object.keys(S.st).map(Number); const ns = owned.filter((x) => !S.st[x].shiny); id = pick(ns.length ? ns : owned); isNew = false; shiny = true; }
  if (opt.shinyUpgrade) { const owned = Object.keys(S.st).map(Number).filter((x) => !S.st[x].shiny); if (owned.length) { id = pick(owned); isNew = false; shiny = true; } }
  const r = S.st[id] || { n: 0, shiny: false }; r.n++; if (shiny) r.shiny = true; S.st[id] = r;
  const st = STICKERS[id], al = st.album; const msgs = [];
  if (!S.albumDone[al] && ALBUMS[al].items.every((x) => S.st[x])) { S.albumDone[al] = 1; S.eggs++; msgs.push(`「${ALBUMS[al].name}」 앨범 완성! 👑 마법 알을 받았어!`); }
  save();
  return { st, isNew, shiny, msgs };
}
function endSession() {
  const r = RUN; RUN = null;
  const t = today(), arcade = !!r.arcade;
  t.ms += Date.now() - r.t0;
  const stars = r.mistakes === 0 ? 3 : r.mistakes <= 2 ? 2 : 1;
  const rewards = [];
  const notes = [];
  // 알 부화(이미 가진 알)
  if (S.eggs > 0) { S.eggs--; rewards.push({ egg: true }); }
  if (arcade) {
    t.a++; const used = S.arcadeEnv[dayKey()] || 0;
    if (used < 4) { S.arcadeEnv = { [dayKey()]: used + 1 }; rewards.push({}); } else notes.push('오늘 놀이터 봉투는 다 받았어요. 모험에서 더 받을 수 있어요!');
  } else {
    t.s++; S.stars[r.stage] = (S.stars[r.stage] || 0) + stars;
    rewards.push({}); if (r.mistakes === 0) rewards.push({});
    if (t.s === 2 && !S.shinyGiven[dayKey()]) { S.shinyGiven[dayKey()] = 1; rewards.push({ shinyUpgrade: true }); notes.push('오늘 목표 두 판 완료! ✨반짝이 스티커!'); }
    const nextOpen = r.stage < 10 && (S.stars[r.stage] >= 6) && (S.stars[r.stage] - stars < 6);
    if (nextOpen) notes.push(`새 나라 「${STAGES[r.stage].name}」${hasBatchim(STAGES[r.stage].name) ? '이' : '가'} 열렸어!`);
  }
  const sk = streak();
  if ((sk === 3 || (sk > 0 && sk % 7 === 0)) && !S.eggGiven[dayKey()]) { S.eggGiven[dayKey()] = 1; S.eggs++; notes.push(`${sk}일 연속 출석! 🥚 마법 알을 받았어! 다음 판이 끝나면 깨어나요.`); }
  save();
  const praise = arcade ? '놀이터에서 신나게 놀았네!' : pick(PRAISE.end);
  const whatif = arcade ? '' : pick(WHATIF);
  const letter = S.letterNew && S.letter ? S.letter : '';
  screen('result', `
  <div class="result">
    <div class="mir big-mir hop">${MIR}</div>
    <div class="stars-big">${'⭐'.repeat(arcade ? 3 : stars)}</div>
    <h2>${esc(praise)}</h2>
    ${r.words.length ? `<p class="center">새 마법 낱말: ${r.words.map((w) => `<b class="mw">${(WORDS[w] || BWORDS[w] || EXTRA_WORDS[w] || '')} ${esc(w)}</b>`).join(' ')}<br><small>상상 세계 서랍에 생겼어요!</small></p>` : ''}
    ${notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
    ${whatif ? `<div class="whatif"><b>💭 만약에…</b><p>${esc(whatif)}</p><small>엄마 아빠에게 이야기해 줘!</small></div>` : ''}
    ${letter ? `<div class="letter"><b>💌 부모님 편지</b><p>${esc(letter)}</p></div>` : ''}
    <button class="btn huge glow" id="env">🎁 선물 ${rewards.length}개 열기</button>
    <div class="row"><button class="btn soft" id="home2">🏠 홈</button>${arcade ? '<button class="btn soft" id="more">🎪 놀이터</button>' : '<button class="btn soft" id="again2">✨ 한 판 더</button>'}</div>
  </div>`);
  confetti(); SFX.win();
  (async () => {
    await say(praise + (r.mistakes === 0 && !arcade ? ' 실수 없이 해냈어!' : '') + (Math.random() < 0.3 ? ' ' + pick(PRAISE.verse) : ''));
    if (whatif) { await wait(300); await say('만약에! ' + whatif); }
    if (letter) { await wait(300); await say('부모님 편지가 왔어! ' + letter); S.letterNew = false; save(); }
  })();
  let opened = false;
  on('#env', () => { if (opened) return; opened = true; $('#env').disabled = true; openEnvelopes(rewards); });
  on('#home2', () => home());
  on('#again2', () => startSession(r.stage));
  on('#more', arcadeScreen);
}
async function openEnvelopes(list) {
  for (const rw of list) {
    const g = grantSticker(rw.egg ? { egg: true } : rw);
    await showSticker(g, rw.egg);
  }
  const b = $('#env'); if (b) { b.textContent = '📒 스티커 책 보기'; b.disabled = false; b.onclick = () => bookScreen(g0album()); }
}
let lastAlbum = 0; function g0album() { return lastAlbum; }
function showSticker(g, egg) {
  return new Promise((res) => {
    lastAlbum = g.st.album;
    const ov = h(`<div class="overlay env-ov"><div class="envelope ${egg ? 'egg' : ''}" id="envl">${egg ? '🥚' : '💌'}</div>
      <div class="sticker-show hidden" id="sst"><div class="sticker ${g.shiny ? 'shiny' : ''}">${g.st.e}</div>
      <b>${g.shiny ? '✨반짝 ' : ''}${esc(g.st.name)}</b><small>${g.isNew ? '새 스티커!' : '반짝이로 변신!'}</small>
      ${g.msgs.map((m) => `<p class="note">${esc(m)}</p>`).join('')}<button class="btn big" id="sok">좋아!</button></div></div>`);
    document.body.appendChild(ov);
    const env = $('#envl', ov);
    env.classList.add('shake');
    say(egg ? '마법 알이 흔들흔들! 누가 나올까?' : '두근두근!');
    const reveal = () => {
      if (!env.isConnected || env.classList.contains('gone')) return;
      env.classList.add('gone'); SFX.magic(); burstAt(env, 24);
      $('#sst', ov).classList.remove('hidden');
      say((egg ? '알에서 ' + josa(g.st.name, '이/가') + ' 태어났어! ' : '') + g.st.name + ' 스티커!' + (g.msgs.length ? ' ' + g.msgs.join(' ') : ''));
    };
    env.addEventListener('click', reveal); setTimeout(reveal, 1400);
    on('#sok', () => { ov.remove(); res(); }, ov);
  });
}

/* ---------- 스티커 책 ---------- */
function bookScreen(al) {
  const open = openAlbums();
  if (!open.includes(al)) al = 0;
  const A = ALBUMS[al], have = A.items.filter((id) => S.st[id]).length;
  screen('book', `
  <div class="topbar"><button class="back" id="back">🏠</button><h2>📒 스티커 책 <small>${ownedCount()}/120</small></h2>${S.eggs ? `<div class="pill">🥚 ${S.eggs}</div>` : ''}</div>
  <div class="tabs">${ALBUMS.map((x, i) => `<button class="tab ${i === al ? 'on' : ''} ${open.includes(i) ? '' : 'locked'}" data-a="${i}">${open.includes(i) ? x.icon : '🔒'}${S.albumDone[i] ? '👑' : ''}</button>`).join('')}</div>
  <h3 class="center">${A.icon} ${A.name} <small>${have}/12</small> ${S.albumDone[al] ? '👑 완성!' : ''}</h3>
  <div class="album">${A.items.map((id) => { const s = STICKERS[id], o = S.st[id];
    return o ? `<button class="slot-st ${o.shiny ? 'shiny' : ''}" data-id="${id}"><span>${s.e}</span><b>${esc(s.name)}</b>${o.n > 1 ? `<i>×${o.n}</i>` : ''}</button>`
      : `<div class="slot-st empty"><span>${s.e}</span><b>?</b></div>`; }).join('')}</div>
  ${al < 9 && !open.includes(al + 1) ? `<p class="center hint">이 앨범에서 6장을 모으면 다음 앨범이 열려요 (${Math.min(have, 6)}/6)</p>` : ''}`);
  on('#back', () => home());
  on('.tab', (e, b) => { const i = +b.dataset.a; if (!open.includes(i)) { say('앞 앨범에서 스티커를 여섯 장 모으면 열려!'); return; } bookScreen(i); });
  on('.slot-st[data-id]', (e, b) => { const s = STICKERS[+b.dataset.id]; burstAt(b, 6); say(s.name + '!'); });
  say(A.name + ' 앨범!');
}

/* ---------- 상상 세계 ---------- */
let WSEL = null, DRAWER = 'st';
function worldOpen(w) { return ownedCount() >= w.need; }
function scene() { const bg = S.world.bg; if (!S.world.scenes[bg]) S.world.scenes[bg] = []; return S.world.scenes[bg]; }
function catOf(it) { return it.album != null && it.album >= 0 ? ALBUMS[it.album] : null; }
function worldScreen() {
  const W = WORLDS.find((w) => w.id === S.world.bg && worldOpen(w)) || WORLDS[0]; S.world.bg = W.id;
  screen('world', `
  <div class="topbar"><button class="back" id="back">🏠</button><h2>🌈 조이의 상상 세계</h2></div>
  <div class="wtabs">${WORLDS.map((w) => `<button class="wtab ${w.id === W.id ? 'on' : ''} ${worldOpen(w) ? '' : 'locked'}" data-w="${w.id}">${worldOpen(w) ? '' : '🔒'}${w.name}${worldOpen(w) ? '' : ` <small>${w.need}장</small>`}</button>`).join('')}</div>
  <div class="wstage" id="ws" style="background:linear-gradient(180deg,${W.grad[0]},${W.grad[1]})">
    ${W.deco.map(([e, x, y, s]) => `<span class="deco" style="left:${x}%;top:${y}%;font-size:calc(var(--u) * ${s})">${e}</span>`).join('')}
    <div id="wlayer"></div><div class="wfind hidden" id="wfind"></div>
  </div>
  <div class="wtools" id="wtools">
    <button class="btn soft" id="wstory">📖 이야기 들려줘</button>
    <button class="btn soft" id="whide">🔍 숨바꼭질</button>
    <button class="btn soft" id="wphoto">📷 사진</button>
    <button class="btn soft" id="wclear">🧹</button>
  </div>
  <div class="selbar hidden" id="selbar"><button class="btn soft" data-a="up">➕ 크게</button><button class="btn soft" data-a="down">➖ 작게</button><button class="btn soft" data-a="flip">↔️</button><button class="btn soft" data-a="del">🗑️</button></div>
  <div class="drawer">
    <div class="dtabs"><button class="dtab ${DRAWER === 'st' ? 'on' : ''}" data-d="st">🎟️ 스티커</button><button class="dtab ${DRAWER === 'w' ? 'on' : ''}" data-d="w">✨ 마법 낱말 (${S.words.length})</button></div>
    <div class="dlist" id="dlist"></div>
  </div>`);
  const ws = $('#ws'); const setU = () => ws.style.setProperty('--u', ws.clientWidth / 600 + 'px'); setU();
  window.onresize = () => { if (SCREEN === 'world') setU(); };
  drawDrawer(); drawLayer();
  on('#back', () => { WSEL = null; home(); });
  on('.wtab', (e, b) => { const w = WORLDS.find((x) => x.id === b.dataset.w); if (!worldOpen(w)) { say(`스티커를 ${w.need}장 모으면 ${w.name}${hasBatchim(w.name) ? '이' : '가'} 열려!`); return; } S.world.bg = w.id; save(); WSEL = null; worldScreen(); });
  on('.dtab', (e, b) => { DRAWER = b.dataset.d; $$('.dtab').forEach((x) => x.classList.toggle('on', x === b)); drawDrawer(); });
  on('#wstory', tellStory); on('#whide', hideSeek); on('#wphoto', photo);
  let clr = 0; on('#wclear', (e, b) => { if (!clr) { clr = 1; b.textContent = '정말 지울까?'; say('한 번 더 누르면 모두 지워져!'); setTimeout(() => { clr = 0; b.textContent = '🧹'; }, 2500); return; } S.world.scenes[S.world.bg] = []; save(); drawLayer(); b.textContent = '🧹'; clr = 0; });
  on('#selbar [data-a]', (e, b) => {
    const sc = scene(), it = sc[WSEL]; if (!it) return;
    const a = b.dataset.a;
    if (a === 'up') it.s = Math.min(3, it.s + 0.25); if (a === 'down') it.s = Math.max(0.5, it.s - 0.25); if (a === 'flip') it.f = !it.f;
    if (a === 'del') { sc.splice(WSEL, 1); WSEL = null; }
    save(); drawLayer();
  });
  say('조이의 상상 세계! 스티커를 꾹 눌러 붙여 봐!');
}
function drawerItems() {
  if (DRAWER === 'st') return Object.keys(S.st).map(Number).sort((a, b) => a - b).map((id) => ({ e: STICKERS[id].e, name: STICKERS[id].name, album: STICKERS[id].album, shiny: S.st[id].shiny }));
  return S.words.map((w) => ({ e: WORDS[w] || BWORDS[w] || EXTRA_WORDS[w] || '✨', name: w, album: -1 }));
}
function drawDrawer() {
  const items = drawerItems(), d = $('#dlist');
  if (!items.length) { d.innerHTML = `<p class="hint">${DRAWER === 'st' ? '모험을 하면 스티커가 생겨요!' : '낱말 정원에서 낱말을 읽으면 마법 낱말이 생겨요!'}</p>`; return; }
  d.innerHTML = items.map((it, i) => `<button class="ditem ${it.shiny ? 'shiny' : ''}" data-i="${i}"><span>${it.e}</span><small>${esc(it.name)}</small></button>`).join('');
  on('.ditem', (e, b) => {
    const it = items[+b.dataset.i], sc = scene();
    if (sc.length >= 30) { say('세계가 꽉 찼어! 몇 개를 지워 볼까?'); return; }
    sc.push({ e: it.e, name: it.name, album: it.album, x: 14 + Math.random() * 72, y: 22 + Math.random() * 56, s: 1, f: false, shiny: !!it.shiny });
    WSEL = sc.length - 1; save(); drawLayer(); say(it.name + '!');
  }, d);
}
function drawLayer() {
  const L = $('#wlayer'); if (!L) return; const sc = scene();
  L.innerHTML = sc.map((it, i) => `<div class="wst ${i === WSEL ? 'sel' : ''} ${it.shiny ? 'shiny' : ''}" data-i="${i}" style="left:${it.x}%;top:${it.y}%;--s:${it.s}">
    <span class="we" style="transform:scaleX(${it.f ? -1 : 1})">${it.e}</span><span class="wl">${esc(it.name)}</span></div>`).join('');
  $('#selbar').classList.toggle('hidden', WSEL == null || !sc[WSEL]);
  $$('.wst', L).forEach((node) => {
    const i = +node.dataset.i; let start = null, moved = false;
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault(); node.setPointerCapture && node.setPointerCapture(e.pointerId);
      start = [e.clientX, e.clientY, sc[i].x, sc[i].y]; moved = false;
      if (WSEL !== i) { WSEL = i; $$('.wst', L).forEach((n) => n.classList.toggle('sel', n === node)); $('#selbar').classList.remove('hidden'); }
    });
    node.addEventListener('pointermove', (e) => {
      if (!start) return; const r = $('#ws').getBoundingClientRect();
      const dx = (e.clientX - start[0]) / r.width * 100, dy = (e.clientY - start[1]) / r.height * 100;
      if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
      sc[i].x = Math.max(2, Math.min(98, start[2] + dx)); sc[i].y = Math.max(4, Math.min(96, start[3] + dy));
      node.style.left = sc[i].x + 'px'; node.style.left = sc[i].x + '%'; node.style.top = sc[i].y + '%';
    });
    const end = () => { if (!start) return; start = null; save(); if (!moved) { say(sc[i].name + '!'); burstAt(node, 5); } };
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
  });
}
function storyLines() {
  const sc = scene(), W = WORLDS.find((w) => w.id === S.world.bg), lines = [];
  const used = shuffle(sc.map((x, i) => i)).slice(0, 4);
  if (!used.length) return [];
  const first = sc[used[0]];
  lines.push({ text: `${W.place}에 ${josa(first.name, '이/가')} 살았어요.`, idx: [used[0]] });
  used.slice(1).forEach((i, k) => {
    const it = sc[i], cat = catOf(it);
    if (k === 0 && sc[used[0]]) lines.push({ text: `${josa(first.name, '와/과')} ${josa(it.name, '은/는')} 친구예요.`, idx: [used[0], i] });
    else lines.push({ text: `${josa(it.name, '이/가')} ${cat ? pick(cat.verb) : '반짝반짝 빛나요'}.`, idx: [i] });
  });
  if (used.length > 1) lines.push({ text: '모두 함께 행복하게 놀았어요.', idx: used });
  return lines;
}
let STORY_TOKEN = 0;
async function tellStory() {
  const my = ++STORY_TOKEN;
  const lines = storyLines();
  if (!lines.length) { say('먼저 스티커를 붙여 볼까?'); return; }
  const f = $('#wfind'); f.classList.remove('hidden');
  for (const ln of lines) {
    if (SCREEN !== 'world' || my !== STORY_TOKEN) return;
    f.innerHTML = ln.text.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ');
    $$('.wst').forEach((n) => n.classList.toggle('glow', ln.idx.includes(+n.dataset.i)));
    await readAlong($$('span', f), ln.text);
    await wait(250);
  }
  if (my !== STORY_TOKEN) return;
  $$('.wst').forEach((n) => n.classList.remove('glow'));
  f.classList.add('hidden');
}
function hideSeek() {
  STORY_TOKEN++; $$('.wst').forEach((n) => n.classList.remove('glow'));
  const sc = scene(); const names = uniq(sc.map((x) => x.name));
  if (names.length < 3) { say('스티커를 세 개 넘게 붙이면 숨바꼭질을 할 수 있어!'); return; }
  const targets = shuffle(names).slice(0, 3); let k = 0, tries = 0;
  const f = $('#wfind'); f.classList.remove('hidden');
  const ask = () => { f.innerHTML = `🔍 <b class="seek">${esc(targets[k])}</b> <small>(${k + 1}/3)</small>`; tries = 0; say('어디 있을까? 이 낱말을 읽고 찾아봐!'); };
  ask();
  const handler = (e) => {
    const n = e.target.closest('.wst'); if (!n) return;
    const it = sc[+n.dataset.i];
    if (it.name === targets[k]) {
      SFX.ok(); burstAt(n, 12); say(it.name + '! 찾았다!'); k++;
      if (k === 3) { $('#wlayer').removeEventListener('pointerup', handler, true); setTimeout(() => { f.innerHTML = '🎉 다 찾았어! 낱말 탐정 조이!'; SFX.win(); confetti(); say('다 찾았어! 낱말 탐정 조이!'); setTimeout(() => f.classList.add('hidden'), 2500); }, 900); }
      else setTimeout(ask, 1100);
    } else { tries++; SFX.no(); say(tries >= 2 ? targets[k] + '! 소리를 듣고 다시 찾아봐!' : '다시 찾아볼까?'); }
  };
  $('#wlayer').addEventListener('pointerup', handler, true);
}
async function photo() {
  const W = WORLDS.find((w) => w.id === S.world.bg), cw = 1200, ch = 900, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'), u = cw / 600;
  const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, W.grad[0]); gr.addColorStop(1, W.grad[1]); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const emo = (px) => `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  W.deco.forEach(([e, px, py, s]) => { x.font = emo(s * u); x.fillText(e, px / 100 * cw, py / 100 * ch); });
  scene().forEach((it) => {
    const X = it.x / 100 * cw, Y = it.y / 100 * ch, sz = 64 * u * it.s;
    x.save(); x.translate(X, Y); if (it.f) x.scale(-1, 1); x.font = emo(sz); x.fillText(it.e, 0, 0); x.restore();
    x.font = `bold ${15 * u}px "Jua","Apple SD Gothic Neo",sans-serif`; const tw = x.measureText(it.name).width + 16 * u;
    x.fillStyle = 'rgba(255,255,255,.88)'; x.beginPath(); x.roundRect ? x.roundRect(X - tw / 2, Y + sz * 0.55, tw, 24 * u, 12 * u) : x.rect(X - tw / 2, Y + sz * 0.55, tw, 24 * u); x.fill();
    x.fillStyle = '#4A3F6B'; x.fillText(it.name, X, Y + sz * 0.55 + 12 * u);
  });
  x.font = `bold ${18 * u}px "Jua",sans-serif`; x.fillStyle = 'rgba(74,63,107,.7)'; x.textAlign = 'right'; x.fillText('조이의 상상 세계 ✨', cw - 16 * u, ch - 16 * u);
  const url = c.toDataURL('image/png');
  const ov = h(`<div class="overlay"><div class="sheet photo-sheet"><img src="${url}" alt="조이의 상상 세계 그림"><p class="hint">그림을 길게 눌러 “사진에 저장”을 고르세요</p>
    <div class="row"><button class="btn" id="pshare">📤 보내기·저장</button><button class="btn soft" id="px">닫기</button></div></div></div>`);
  document.body.appendChild(ov); SFX.magic();
  on('#px', () => ov.remove(), ov);
  on('#pshare', async () => {
    try {
      const blob = await (await fetch(url)).blob(); const file = new File([blob], 'joy-world.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: '조이의 상상 세계' }); return; }
    } catch (e) { /* 공유 취소 */ }
    const a = document.createElement('a'); a.href = url; a.download = 'joy-world.png'; document.body.appendChild(a); a.click(); a.remove();
  }, ov);
  say('찰칵! 조이의 상상 세계 사진이야!');
}

/* ---------- 부모님 ---------- */
function parentLock() {
  const a = 11 + rand(20), b = 5 + rand(15), ans = a + b;
  const opts = shuffle([ans, ans + 10, ans - 3, ans + 1]);
  const ov = h(`<div class="overlay"><div class="sheet"><h2>부모님 확인</h2><p class="big-q">${a} + ${b} = ?</p>
    <div class="row">${opts.map((o) => `<button class="btn soft" data-v="${o}">${o}</button>`).join('')}</div><button class="btn soft" id="lx">닫기</button></div></div>`);
  document.body.appendChild(ov);
  on('[data-v]', (e, btn) => { ov.remove(); if (+btn.dataset.v === ans) parentScreen(); }, ov);
  on('#lx', () => ov.remove(), ov);
}
function parentScreen() {
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000), k = dayKey(d); days.push([['일', '월', '화', '수', '목', '금', '토'][d.getDay()], S.days[k] || { s: 0, a: 0, ms: 0 }]); }
  const maxS = Math.max(2, ...days.map(([, r]) => r.s + r.a));
  const conf = Object.entries(S.conf).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const totalMin = Math.round(Object.values(S.days).reduce((s, r) => s + (r.ms || 0), 0) / 60000);
  const lv = [0, 0, 0, 0]; ALLKEYS.forEach((k) => lv[level(k)]++);
  screen('parent', `
  <div class="topbar"><button class="back" id="back">🏠</button><h2>👨‍👩‍👧 부모님 화면</h2></div>
  <div class="pgrid">
   <section class="card-p"><h3>요약</h3><p>모은 스티커 <b>${ownedCount()}</b>/120 · 마법 낱말 <b>${S.words.length}</b>개 · 누적 공부 <b>${totalMin}</b>분 · 연속 <b>${streak()}</b>일</p>
     <p>🌱 처음 만남 ${lv[1]} · 🌿 자라는 중 ${lv[2]} · 🌸 활짝 핀 ${lv[3]} · 아직 ${lv[0]}</p></section>
   <section class="card-p"><h3>최근 7일 (판 수)</h3><div class="bars">${days.map(([n, r]) => `<div class="bar"><i style="height:${(r.s + r.a) / maxS * 100}%"></i><small>${r.s + r.a}</small><b>${n}</b></div>`).join('')}</div></section>
   <section class="card-p wide"><h3>익힘 지도</h3>${STAGES.map((st) => `<div class="lvrow"><b>${st.icon} ${st.name}</b> ${unlocked(st.id) ? '' : '🔒'} ⭐${S.stars[st.id] || 0}<div>${stageKeys(st).map((k) => `<span class="lv l${level(k)}" title="${esc(info(k).glyph)}">${esc(st.type === 'sent' ? info(k).word : info(k).glyph)}${LEVEL_ICON[level(k)] === '·' ? '' : LEVEL_ICON[level(k)]}</span>`).join('')}</div></div>`).join('')}</section>
   <section class="card-p"><h3>헷갈리는 것 TOP 5</h3>${conf.length ? `<ol>${conf.map(([k, n]) => { const [a, b] = k.split('>'); return `<li><b>${esc(a)}</b> 대신 <b>${esc(b)}</b>를 고름 · ${n}번</li>`; }).join('')}</ol>` : '<p class="hint">아직 없어요</p>'}</section>
   <section class="card-p"><h3>💌 칭찬 편지</h3><p class="hint">적어 두면 다음 판이 끝날 때 미르가 읽어 줘요.</p>
     <textarea id="letter" rows="3" maxlength="120" placeholder="조이야, 오늘 끝까지 해내서 아빠가 정말 자랑스러워!">${esc(S.letter || '')}</textarea><button class="btn soft" id="lsave">편지 보내기</button></section>
   <section class="card-p"><h3>설정</h3>
     <label>말 빠르기 <input type="range" id="rate" min="0.6" max="1.1" step="0.05" value="${S.opt.rate}"></label>
     <label><input type="checkbox" id="sfx" ${S.opt.sfx ? 'checked' : ''}> 효과음</label>
     <label><input type="checkbox" id="openall" ${S.opt.openAll ? 'checked' : ''}> 모든 나라 열기</label>
     <label>여기까지 열어 두기 <select id="startst">${STAGES.map((s) => `<option value="${s.id}" ${s.id === (S.opt.startStage || 1) ? 'selected' : ''}>${s.id}. ${s.name}</option>`).join('')}</select></label>
     <button class="btn soft" id="reset">기록 모두 지우기</button></section>
   <section class="card-p wide"><h3>이 프로그램의 교육 설계</h3><ul class="design">
     <li><b>상상 놀이·서사</b>: 낱말을 읽으면 그 사물이 조이의 상상 세계에 생겨요. 글자가 "세상을 부르는 열쇠"가 되는 경험(의미 중심 해독).</li>
     <li><b>자율성</b>: 오늘의 모험(추천)과 놀이터(아이가 고르기), 자유 창작(상상 세계·상상 그리기)을 함께 둡니다.</li>
     <li><b>소리값 먼저</b>: "기역. 그. 기린의 기"처럼 이름보다 소리를 강조합니다.</li>
     <li><b>간격 반복</b>: 맞히면 다음 만남이 1·2·4·7·14일 뒤로 늘고, 틀리면 다시 내일. 오늘의 모험은 복습 차례 글자를 먼저 넣습니다.</li>
     <li><b>무오류 학습</b>: 두 번 틀리면 정답이 반짝이고, 틀린 것은 같은 판 뒤에 다른 놀이로 한 번 더 나옵니다.</li>
     <li><b>비슷한 글자 구별</b>: ㄱ/ㅋ/ㄲ, ㄷ/ㅌ/ㄸ, ㅂ/ㅍ/ㅃ, ㅅ/ㅈ/ㅊ, ㅏ/ㅓ, ㅗ/ㅜ를 일부러 보기로 섞습니다.</li>
     <li><b>과정 칭찬</b>: "똑똑하다"보다 "끝까지 찾았구나"처럼 노력·끈기를 칭찬합니다.</li>
     <li><b>만약에 질문</b>: 판이 끝나면 상상 질문이 나와요. 조이의 대답을 들어 주세요 — 말하기가 읽기의 바탕입니다.</li>
     <li>기록은 이 기기 안에만 저장되고 밖으로 보내지 않습니다.</li></ul></section>
  </div>`);
  on('#back', () => home());
  on('#lsave', () => { S.letter = $('#letter').value.trim(); S.letterNew = !!S.letter; save(); $('#lsave').textContent = '보냈어요 ✓'; });
  $('#rate').addEventListener('change', (e) => { S.opt.rate = +e.target.value; save(); say('이 빠르기로 읽어 줄게요.'); });
  $('#sfx').addEventListener('change', (e) => { S.opt.sfx = e.target.checked; save(); });
  $('#openall').addEventListener('change', (e) => { S.opt.openAll = e.target.checked; save(); });
  $('#startst').addEventListener('change', (e) => { S.opt.startStage = +e.target.value; S.cur = +e.target.value; save(); });
  let r = 0; on('#reset', (e, b) => { if (!r) { r = 1; b.textContent = '한 번 더 누르면 지워져요'; return; } S = DEFAULT(); save(); home(); });
}

/* ---------- 시작 ---------- */
load();
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => { if (e.target.closest('canvas, .wst')) e.preventDefault(); });
startScreen();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('sw.js').catch(() => {}); }
window.__JOY = { S: () => S, info, GAME, buildSession, startSession, grantSticker, endSession: () => endSession, RUN: () => RUN, save };
