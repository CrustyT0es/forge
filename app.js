const WEB = true, VERSION = '4.1';
'use strict';
/* ============================================================
   FORGE 4 — utilities: DOM, dates, numbers, units, sound, storage
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad2 = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => dkey(new Date());
const daysAgo = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return dkey(d); };
const keyDate = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1, 12); };
const dayDiff = (a, b) => Math.round((keyDate(b) - keyDate(a)) / 864e5);
const niceDate = (k, o) => keyDate(k).toLocaleDateString(undefined, o || { month: 'short', day: 'numeric' });
const relDay = k => { const n = dayDiff(k, today()); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? n + ' days ago' : niceDate(k); };
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const seedOf = str => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const fmt = n => Math.round(+n || 0).toLocaleString();
const fmt1 = n => (Math.round((+n || 0) * 10) / 10).toLocaleString(undefined, { maximumFractionDigits: 1 });
const plural = (n, w, pl) => `${fmt(n)} ${Math.round(n) === 1 ? w : (pl || w + 's')}`;
const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${pad2(m)}:${pad2(x)}` : `${m}:${pad2(x)}`; };
const durWords = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + pad2(m % 60) + 'm'; };
const hourNow = () => new Date().getHours();
const ic = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + (+f(x) || 0), 0);

/* "130" -> 90s (1:30), "45" -> 45s, "2:05" -> 125s, "1.5" -> 90s is NOT supported on purpose */
function parseClock(v) {
  v = String(v ?? '').trim();
  if (!v) return null;
  if (v.includes(':')) { const [m, s] = v.split(':'); const t = (parseInt(m, 10) || 0) * 60 + Math.min(59, parseInt(s, 10) || 0); return t > 0 ? t : null; }
  const d = v.replace(/\D/g, '');
  if (!d) return null;
  if (d.length <= 2) return +d || null;
  return (+d.slice(0, -2)) * 60 + Math.min(59, +d.slice(-2)) || null;
}
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };

/* ---------- units (storage is metric: kg, cm, km) ---------- */
const KG = 0.45359237, INCH = 2.54, MILE = 1.609344;
function trimNum(v, dp = 1) { const p = Math.pow(10, dp), r = Math.round(v * p) / p; return r.toLocaleString(undefined, { maximumFractionDigits: dp }); }
const U = {
  imp() { return !(typeof S !== 'undefined' && S && S.set && S.set.unit === 'kg'); },
  wu() { return this.imp() ? 'lb' : 'kg'; },
  w(kg) { return kg == null ? null : this.imp() ? kg / KG : kg; },
  wIn(v) { return v == null ? null : this.imp() ? v * KG : v; },
  wf(kg, unit = true) { return kg == null ? '—' : trimNum(this.w(kg)) + (unit ? ' ' + this.wu() : ''); },
  wStep() { return this.imp() ? 5 : 2.5; },
  big(kg) { const v = this.w(kg) || 0; return (v >= 1e6 ? trimNum(v / 1e6, 2) + 'M' : v >= 1e4 ? trimNum(v / 1e3, 1) + 'k' : fmt(v)) + ' ' + this.wu(); },
  lu() { return this.imp() ? 'in' : 'cm'; },
  l(cm) { return cm == null ? null : this.imp() ? cm / INCH : cm; },
  lIn(v) { return v == null ? null : this.imp() ? v * INCH : v; },
  lf(cm) { return cm == null ? '—' : trimNum(this.l(cm)) + ' ' + this.lu(); },
  du() { return this.imp() ? 'mi' : 'km'; },
  d(km) { return km == null ? null : this.imp() ? km / MILE : km; },
  dIn(v) { return v == null ? null : this.imp() ? v * MILE : v; },
  df(km) { return km == null ? '—' : trimNum(this.d(km), 2) + ' ' + this.du(); },
};

/* ---------- storage ---------- */
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return e; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } },
};
const IDB = {
  p: null,
  open() {
    if (this.p) return this.p;
    this.p = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('forge', 1);
        r.onupgradeneeded = () => { const d = r.result; for (const s of ['photos', 'kv']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); };
        r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); IDB.p = null; }; res(d); };   // a newer Forge in another tab may need it
        r.onerror = () => rej(r.error);
        r.onblocked = () => rej(new Error('blocked'));
      } catch (e) { rej(e); }
    });
    this.p.catch(() => { this.p = null; });
    return this.p;
  },
  async run(store, mode, fn) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  put(s, k, v) { return this.run(s, 'readwrite', o => o.put(v, k)); },
  get(s, k) { return this.run(s, 'readonly', o => o.get(k)); },
  del(s, k) { return this.run(s, 'readwrite', o => o.delete(k)); },
  keys(s) { return this.run(s, 'readonly', o => o.getAllKeys()); },
};

/* ---------- feel: sound + haptics + wake lock ---------- */
let AC = null;
function snd(kind) {
  if (typeof S === 'undefined' || !S || !S.set || !S.set.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime;
    const tone = (f, st, d, type, g, f2) => {
      const o = AC.createOscillator(), v = AC.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t + st);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + st + d);
      v.gain.setValueAtTime(0.0001, t + st); v.gain.exponentialRampToValueAtTime(g || .06, t + st + .012); v.gain.exponentialRampToValueAtTime(.0001, t + st + d);
      o.connect(v); v.connect(AC.destination); o.start(t + st); o.stop(t + st + d + .02);
    };
    if (kind === 'tap') tone(1800, 0, .04, 'sine', .025);
    if (kind === 'xp') { tone(660, 0, .1); tone(990, .06, .16); }
    if (kind === 'set') { tone(220, 0, .09, 'triangle', .09, 140); tone(880, .02, .08, 'sine', .035); }
    if (kind === 'lvl') [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * .085, .34, 'triangle', .085));
    if (kind === 'quest') { tone(587, 0, .1); tone(880, .09, .22); }
    if (kind === 'chest') [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * .065, .26, 'triangle', .075));
    if (kind === 'pr') { [523, 784, 1046].forEach((f, i) => tone(f, i * .07, .3, 'triangle', .08)); tone(1568, .24, .5, 'sine', .04); }
    if (kind === 'rest') [0, .22, .44].forEach((s, i) => tone(i === 2 ? 1175 : 880, s, .14, 'square', .045));
    if (kind === 'beep') tone(880, 0, .12, 'square', .04);
    if (kind === 'go') tone(1320, 0, .25, 'square', .05);
  } catch (e) { }
}
function buzz(p) { try { if (S && S.set && S.set.haptic && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
const Wake = {
  want: false, lock: null,
  async on() { this.want = true; try { if ('wakeLock' in navigator && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); } } catch (e) { } },
  off() { this.want = false; try { if (this.lock) this.lock.release(); } catch (e) { } this.lock = null; },
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Wake.want) Wake.on(); });

function makeGrain() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), d = x.createImageData(128, 128), r = mulberry32(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = 70 + r() * 185; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
  } catch (e) { }
}

/* ============================================================
   STATE — shape, load/save, migration from Forge 3 (forge_v1)
   ============================================================ */
let KEY = 'forge_v4';   // on the web: forge_u_<account id>, set when someone signs in
const V1 = 'forge_v1', V1B = 'forge_v1_backup';
const STAT_IDS = ['str', 'dis', 'mnd', 'soc', 'skl'];
const zeroStats = () => ({ str: 0, dis: 0, mnd: 0, soc: 0, skl: 0 });
let S = null;            // the save
let SHOT = false;        // screenshot/test mode: never touches real storage
let MIGRATION = null;    // {raw, photos:[{id,date,data}]} when coming from Forge 3

const DEFAULT_HABITS = [
  ['h1', 'Wake up by 6:30', 1], ['h2', 'Cold shower', 1], ['h3', 'No scroll first hour', 1],
  ['h4', 'Read 10 pages', 1], ['h6', 'In bed on time', 1], ['h5', 'Train or walk 30 min', 0],
  ['h7', 'Sunlight in the first hour', 0], ['h8', '3L of water', 0], ['h9', 'Made your bed', 0], ['h10', '10 min stretch / mobility', 0],
];
function defaultState() {
  return {
    v: 4, sid: uid('s'), name: '', focus: '', created: today(),
    xp: zeroStats(), day: { date: today(), xp: zeroStats() }, hist: {},
    streak: { count: 0, last: '', best: 0 }, shields: 0, active: {},
    habits: DEFAULT_HABITS.map(([id, name, nn]) => ({ id, name, nn, hist: {}, awd: {} })),
    customEx: [], templates: [], workouts: [], prs: {}, live: null, legacyW: {},
    meas: [], photos: [],
    journal: [], wins: [], soc: { week: '', done: {}, reps: [] },
    nut: { target: 150, log: {}, water: {}, cups: 8 },
    skills: { active: [], data: {} },
    q: { date: '', ids: [], done: {}, chest: 0 },
    ach: {}, title: '', disMode: 'light',
    set: { unit: 'lb', sound: 1, haptic: 1, bed: '23:00', bedRemind: 1, rest: 90, board: 0 },
    seen: { streakDay: '', greet: '', bed: '', whatsNew: 4, risk: '' },
    life: { workouts: 0, sets: 0, volume: 0, prs: 0, habits: 0, journals: 0, wins: 0, reps: 0, photos: 0, chests: 0, shieldsEarned: 0, ultraDays: 0, bed: 0, mastered: 0, customSkills: 0, focus: 0 },
    demo: false,
  };
}
/* fill anything missing (older saves, imports) without touching what exists */
/* a save can arrive from a link or a pasted backup: nothing in it may turn into page markup.
   Ids and map keys go into attributes, so they lose quotes and angle brackets; any other text loses only
   what would start a tag ("<b" becomes "‹b"; "I <3 it" is left alone). Text is escaped when shown anyway. */
const UNSAFE_ID = /["'<>&`]/g, TAG_START = /<(?=[a-zA-Z!\/?])/g;
function scrubSave(v, key, depth) {
  if (depth > 14) return v;
  if (typeof v === 'string') return key === 'id' || /Id$/.test(key) ? v.replace(UNSAFE_ID, '_') : TAG_START.test(v) ? (TAG_START.lastIndex = 0, v.replace(TAG_START, '\u2039')) : v;
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = scrubSave(v[i], key, depth + 1); return v; }
  for (const k of Object.keys(v)) {
    let nk = k;
    if (/["<>`]/.test(k)) { nk = k.replace(/["<>`]/g, '_'); if (nk in v) nk += '_'; v[nk] = v[k]; delete v[k]; }
    v[nk] = scrubSave(v[nk], nk, depth + 1);
  }
  return v;
}
function normalize(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  scrubSave(s, '', 0);
  for (const k in d) if (k !== 'sid' && (!(k in s) || s[k] == null)) s[k] = d[k];   // a save id is only ever made with a new save
  for (const k of ['set', 'seen', 'life', 'nut', 'soc', 'q', 'streak']) s[k] = Object.assign({}, d[k], s[k]);
  s.xp = Object.assign(zeroStats(), s.xp);
  if (!s.day || !s.day.xp) s.day = d.day; else s.day.xp = Object.assign(zeroStats(), s.day.xp);
  if (!s.skills.data) s.skills = d.skills;
  for (const k of ['habits', 'customEx', 'templates', 'workouts', 'meas', 'photos', 'journal', 'wins']) if (!Array.isArray(s[k])) s[k] = [];
  s.habits.forEach(h => { h.hist = h.hist || {}; h.awd = h.awd || {}; });
  if (!['lb', 'kg'].includes(s.set.unit)) s.set.unit = 'lb';
  if (!DMODES[s.disMode]) s.disMode = 'light';
  s.v = 4;
  return s;
}

/* ---------- Forge 3 -> Forge 4 ---------- */
function migrateV1(o, raw) {
  const s = defaultState();
  const lbKg = v => (v == null || v === '' || isNaN(v)) ? null : +v * KG;
  const inCm = v => (v == null || v === '' || isNaN(v)) ? null : +v * INCH;
  const mapX = x => ({ str: +(x && x.str) || 0, dis: +(x && x.dis) || 0, mnd: +(x && x.mnd) || 0, soc: +(x && x.soc) || 0, skl: +(x && (x.skl ?? x.sty)) || 0 });
  s.name = o.name || ''; s.focus = o.focus === 'sty' ? 'skl' : (o.focus || ''); s.created = o.created || today();
  s.xp = mapX(o.xp);
  if (o.day && o.day.date === today()) { s.day = Object.assign({}, o.day, { xp: mapX(o.day.xp) }); }
  s.hist = o.hist || {};
  s.streak = { count: +(o.streak && o.streak.count) || 0, last: (o.streak && o.streak.last) || '', best: +(o.streak && o.streak.best) || 0 };
  s.shields = +o.shields || 0; s.active = o.active || {};
  if (Array.isArray(o.habits) && o.habits.length) s.habits = o.habits.map(h => ({ id: h.id || uid('h'), name: h.name || 'Habit', nn: h.nn ? 1 : 0, hist: h.hist || {}, awd: h.awd || {} }));
  s.workouts = (Array.isArray(o.workouts) ? o.workouts : []).map((w, i) => {
    const st = +keyDate(w.date || today()) - 36e5 * 4;
    return { id: 'v3_' + i, name: w.plan || 'Workout', start: st, end: st + 50 * 60000, ex: [], sets: +w.sets || 0, vol: lbKg(+w.vol || 0) || 0, prs: [], xp: +w.xp || 0, legacy: 1 };
  }).sort((a, b) => b.start - a.start);
  s.meas = (Array.isArray(o.meas) ? o.meas : []).map(m => ({ date: m.date || today(), weight: lbKg(m.weight), arms: inCm(m.arms), chest: inCm(m.chest), waist: inCm(m.waist) }));
  const photos = (Array.isArray(o.photos) ? o.photos : []).filter(p => p && p.data).map(p => ({ id: uid('p'), date: p.date || today(), data: p.data }));
  s.photos = photos.map(p => ({ id: p.id, date: p.date }));
  s.journal = Array.isArray(o.journal) ? o.journal : []; s.wins = Array.isArray(o.wins) ? o.wins : [];
  s.soc = { week: (o.soc && o.soc.week) || '', done: (o.soc && o.soc.done) || {}, reps: (o.soc && o.soc.reps) || [] };
  s.nut = { target: +(o.nut && o.nut.target) || 150, log: (o.nut && o.nut.log) || {}, water: (o.nut && o.nut.water) || {}, cups: 8 };
  if (o.skills && o.skills.data) s.skills = { active: o.skills.active || [], data: o.skills.data };
  if (o.q && Array.isArray(o.q.ids)) s.q = o.q;
  s.ach = o.ach || {}; s.title = o.title || ''; s.disMode = DMODES[o.disMode] ? o.disMode : 'light';
  const os = o.set || {};
  s.set = Object.assign(s.set, { sound: os.sound ?? 1, haptic: os.haptic ?? 1, bed: os.bed || '23:00', bedRemind: os.bedRemind ?? 1, unit: 'lb' });
  s.life = Object.assign(s.life, o.life || {}); s.life.volume = lbKg(+(o.life && o.life.volume) || 0) || 0;
  s.seen = Object.assign(s.seen, { streakDay: (o.seen && o.seen.streakDay) || '', greet: (o.seen && o.seen.greet) || '', bed: (o.seen && o.seen.bed) || '', whatsNew: 0 });
  // last-used weights by old plan exercise names -> seed "previous" values
  if (o.lastW) for (const [n, lb] of Object.entries(o.lastW)) { const e = exByName(n); if (e && +lb > 0) s.legacyW[e.id] = +lb * KG; }
  MIGRATION = { raw, photos };
  return normalize(s);
}

function load() {
  const raw = LS.get(KEY);
  if (raw) { try { return normalize(JSON.parse(raw)); } catch (e) { console.warn('Forge: save unreadable', e); } }
  const v1 = LS.get(V1);
  if (v1) {
    try {
      let old = JSON.parse(v1);
      if (old && old.demo) { const b = LS.get(V1B); if (b) { try { old = JSON.parse(b); } catch (e) { } } }
      if (old && (old.name || old.xp)) return migrateV1(old, v1);
    } catch (e) { console.warn('Forge: migration failed', e); }
  }
  return defaultState();
}

let saveT = 0, saveWarned = false;
/* a change: write it on this device, then (web) tell the cloud */
function save(now) {
  if (SHOT || ASLEEP_NOW()) return;
  if (CLOUD_ON) cloudTouch();
  clearTimeout(saveT);
  if (now) writeLocal(); else saveT = setTimeout(writeLocal, 150);
}
/* write what is in memory to this device (no cloud): localStorage, plus IndexedDB on the web */
function writeLocal() {
  clearTimeout(saveT); saveT = 0;
  if (SHOT || ASLEEP_NOW() || !S) return;
  if (CLOUD_ON && (!ME || S.demo)) return;   // nobody signed in, or a preview: nothing is written
  const json = JSON.stringify(S), t = Date.now();
  const r = LS.set(KEY, json);
  if (CLOUD_ON) {
    if (r === true) LS.set(KEY + '_t', String(t));
    else { LS.del(KEY); LS.del(KEY + '_t'); }   // full: an old copy here must never look newest
    mirrorSave(json, t); if (r !== true) flushMirror();
  }
  if (r !== true && !saveWarned && !CLOUD_ON) { saveWarned = true; toast('Progress could not be saved: this browser blocked storage or it is full.', null, { icon: 'i-info' }); }
}
const ASLEEP_NOW = () => typeof ASLEEP !== 'undefined' && ASLEEP;
/* the web keeps a second copy in IndexedDB: bigger, and still there if localStorage fills up */
let MIRROR = null, MIRROR_T = 0, mirrorWarned = false;
function mirrorSave(json, t) { MIRROR = { id: ME.id, json, t }; if (!MIRROR_T) MIRROR_T = setTimeout(flushMirror, 300); }
async function flushMirror() {
  MIRROR_T = 0; const m = MIRROR; MIRROR = null; if (!m) return;
  try { await IDB.put('kv', 'save_' + m.id, { t: m.t, json: m.json }); }
  catch (e) { if (!mirrorWarned && LS.get(ukey(m.id) + '_t') !== String(m.t)) { mirrorWarned = true; toast('This device is out of space for Forge. Your progress still saves to your account.', null, { icon: 'i-info', ms: 6000 }); } }
}
/* the newest copy this device has of someone's save */
async function readLocal(id) {
  const raw = LS.get(ukey(id)), lt = +LS.get(ukey(id) + '_t') || 0;
  let idb = null; try { idb = await IDB.get('kv', 'save_' + id); } catch (e) { }
  const cands = [];
  if (idb && idb.json) cands.push(idb);
  if (raw) cands.push({ t: lt, json: raw });
  cands.sort((a, b) => b.t - a.t);
  for (const c of cands) { try { const s = JSON.parse(c.json); if (s && s.xp) return normalize(s); } catch (e) { } }
  return null;
}
addEventListener('pagehide', () => { if (saveT) writeLocal(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveT) writeLocal(); });

/* after a migration: keep the Forge 3 save safe in IndexedDB, move photos out of localStorage */
async function finishMigration() {
  if (!MIGRATION || SHOT) return;
  const m = MIGRATION; MIGRATION = null;
  save(true);
  try {
    for (const p of m.photos) await IDB.put('photos', p.id, p.data);
    await IDB.put('kv', 'backup-forge3', m.raw);
    LS.del(V1); LS.del(V1B);
  } catch (e) { console.warn('Forge: could not move the old save into IndexedDB; it stays in localStorage', e); }
}

/* ---------- day rollover ---------- */
function ensureDay() {
  const t = today();
  if (S.day.date === t) return;
  if (S.day.date > t) return;   // the clock went back (travel, a wrong date): keep the newer day
  const tot = STAT_IDS.reduce((a, k) => a + (S.day.xp[k] || 0), 0);
  if (tot > 0) {
    S.hist[S.day.date] = (S.hist[S.day.date] || 0) + tot;
    const ks = Object.keys(S.hist).sort();
    while (ks.length > 120) delete S.hist[ks.shift()];
  }
  S.day = { date: t, xp: zeroStats() };
}
const xpToday = () => { ensureDay(); return STAT_IDS.reduce((a, k) => a + (S.day.xp[k] || 0), 0); };
const xpOn = k => k === today() ? xpToday() : (S.hist[k] || 0);

/* ============================================================
   GAME — stats, levels, ranks, streaks, achievements, quests, popups
   ============================================================ */
const STATS = [
  { id: 'str', name: 'Strength', ab: 'STR', icon: 'i-dumbbell', hex: '#FF4A1C', go: 'train', what: 'Workouts and PRs' },
  { id: 'dis', name: 'Discipline', ab: 'DIS', icon: 'i-shield', hex: '#FF6B1A', go: 'habits', what: 'Habits, sleep, water, focus' },
  { id: 'mnd', name: 'Mind', ab: 'MND', icon: 'i-mind', hex: '#FF9437', go: 'mind', what: 'Journal and wins' },
  { id: 'soc', name: 'Social', ab: 'SOC', icon: 'i-users', hex: '#FFB547', go: 'social', what: 'Social reps and challenges' },
  { id: 'skl', name: 'Skill', ab: 'SKL', icon: 'i-star', hex: '#FFD878', go: 'skills', what: 'Practising real skills' },
];
const statById = id => STATS.find(s => s.id === id) || STATS[0];
const DMODES = {
  light: { name: 'Light', mult: 1, desc: 'Build the habit of showing up. Shields protect your streak.' },
  heavy: { name: 'Heavy', mult: 1.25, desc: '+25% Discipline XP. The contract is every non-negotiable.' },
  ultra: { name: 'Ultra', mult: 1.5, desc: '+50% Discipline XP, six quests, two directives a day, no shields.' },
};
function levelFromXp(xp, base, step) { let l = 0, need = base, rem = Math.max(0, xp); while (rem >= need) { rem -= need; l++; need = base + l * step; } return { level: l, cur: rem, need, pct: rem / need }; }
const statLvl = xp => levelFromXp(xp || 0, 80, 45);
const totalXp = () => STAT_IDS.reduce((a, k) => a + (S.xp[k] || 0), 0);
const overall = () => levelFromXp(totalXp(), 100, 90);
const xpForLevel = L => { let t = 0; for (let l = 0; l < L; l++) t += 100 + l * 90; return t; };
const TIERS = ['IRON', 'BRONZE', 'STEEL', 'SILVER', 'GOLD', 'OBSIDIAN', 'MOLTEN'];
function rankFor(level) {
  if (level <= 0) return 'UNRANKED';
  const sub = Math.floor((level - 1) / 2), t = Math.floor(sub / 3);
  return t >= TIERS.length ? 'MOLTEN ETERNAL' : TIERS[t] + ' ' + ['III', 'II', 'I'][sub % 3];
}
const STAGES = [
  { at: 0, name: 'Unforged', desc: 'Raw material. Everything starts here.' },
  { at: 3, name: 'Kindled', desc: 'The first heat. Habits are catching.' },
  { at: 7, name: 'Tempered', desc: 'Shaped by repetition. Harder to break.' },
  { at: 12, name: 'Honed', desc: 'Edges sharpened. Momentum is real.' },
  { at: 18, name: 'Forged', desc: 'Built under pressure. It shows.' },
  { at: 25, name: 'Molten', desc: 'Peak form. You are the standard.' },
];
const stageFor = lv => { let i = 0; STAGES.forEach((s, k) => { if (lv >= s.at) i = k; }); return i; };
const liveStreak = () => (S.streak.last === today() || S.streak.last === daysAgo(1)) ? S.streak.count : 0;
const daysOnPath = () => Math.max(1, dayDiff(S.created, today()) + 1);

/* ---------- XP ---------- */
function award(stat, xp, label, opt = {}) {
  ensureDay();
  if (stat === 'dis') xp = Math.round(xp * DMODES[S.disMode].mult);
  const st = statById(stat), prevStat = statLvl(S.xp[stat]).level, prevAll = overall().level, prevStage = stageFor(prevAll);
  S.xp[stat] += xp; S.day.xp[stat] += xp;
  touchStreak();
  if (!opt.quiet) { toast(label || st.name, '+' + xp + ' XP', { icon: st.icon }); snd('xp'); buzz(12); }
  const nowStat = statLvl(S.xp[stat]).level, all = overall().level;
  if (nowStat > prevStat) setTimeout(() => toast(`${st.name} reached level ${nowStat}`, null, { gold: 1, icon: st.icon }), opt.quiet ? 0 : 900);
  if (all > prevAll) {
    snd('lvl'); buzz([40, 60, 120]);
    levelUp(all);
    const ns = stageFor(all);
    if (ns > prevStage) evolution(ns);
  }
  checkAch(); checkQuests(); save();
  return xp;
}

/* ---------- streak + shields ---------- */
function touchStreak() {
  const t = today();
  if (S.streak.last === t) return;
  S.streak.count = S.streak.last === daysAgo(1) ? S.streak.count + 1 : 1;
  S.streak.last = t; S.active[t] = 1;
  if (S.streak.count > S.streak.best) S.streak.best = S.streak.count;
  if (S.disMode === 'ultra') S.life.ultraDays++;
  if (S.seen.streakDay === t) return;
  S.seen.streakDay = t;
  if (S.streak.count >= 2) celebrate({ ic: 'i-flame', fill: 1, eyebrow: 'Streak extended', title: 'Day streak', big: S.streak.count, text: S.streak.count >= 7 ? 'The fire does not go out. Neither do you.' : 'Show up tomorrow and the flame grows.', btn: 'Keep it burning' });
  else toast('Streak started. Day one.', null, { icon: 'i-flame-o' });
  if (S.streak.count % 7 === 0 && S.disMode !== 'ultra' && S.shields < 2) {
    S.shields++; S.life.shieldsEarned++;
    celebrate({ ic: 'i-shield', gold: 1, eyebrow: 'Streak shield earned', title: 'Insurance', text: 'Seven days straight. Miss a day and this shield burns instead of your streak. You can hold two.', btn: 'Armored' });
  }
}
function bootStreak() {
  const t = today();
  if (!S.streak.last || S.streak.last === t) return;
  const gap = dayDiff(S.streak.last, t);
  if (gap === 2 && S.shields > 0 && S.disMode !== 'ultra' && S.streak.count > 0) {
    S.shields--; S.streak.last = daysAgo(1); save();
    celebrate({ ic: 'i-shield', gold: 1, eyebrow: 'Shield burned', title: 'Streak saved', text: `You missed a day, so a shield took the hit instead of your ${S.streak.count}-day streak. ${S.shields ? 'One shield left.' : 'That was your last one.'}`, btn: 'Back to work' });
  } else if (gap >= 2 && S.streak.count >= 3 && S.seen.greet !== t) {
    celebrate({ ic: 'i-flame-o', eyebrow: 'The forge went cold', title: 'Relight it', text: `A ${S.streak.count}-day flame went out. Champions relight fast. One non-negotiable, right now.`, btn: 'Relight' });
  }
}

/* ---------- achievements (ids kept from Forge 3) ---------- */
const ACH = [
  { id: 'spark', ic: 'i-bolt', n: 'First Spark', d: 'Earn your first XP', p: () => [totalXp(), 1] },
  { id: 'streak3', ic: 'i-flame-o', n: 'Lit Fuse', d: '3-day streak', p: () => [S.streak.best, 3] },
  { id: 'streak7', ic: 'i-flame-o', n: 'Week of Fire', d: '7-day streak', p: () => [S.streak.best, 7] },
  { id: 'streak30', ic: 'i-flame-o', n: 'Iron Month', d: '30-day streak', p: () => [S.streak.best, 30] },
  { id: 'streak100', ic: 'i-flame-o', n: 'Century Flame', d: '100-day streak', p: () => [S.streak.best, 100] },
  { id: 'w1', ic: 'i-dumbbell', n: 'First Session', d: 'Log a workout', p: () => [S.life.workouts, 1] },
  { id: 'w10', ic: 'i-dumbbell', n: 'Ten Deep', d: '10 workouts logged', p: () => [S.life.workouts, 10] },
  { id: 'w100', ic: 'i-trophy', n: 'Hundred Club', d: '100 workouts logged', p: () => [S.life.workouts, 100] },
  { id: 'tpl1', ic: 'i-layers', n: 'Architect', d: 'Build your own workout', p: () => [S.templates.length, 1] },
  { id: 'pr1', ic: 'i-pr', n: 'New Ground', d: 'Set a personal record', p: () => [S.life.prs, 1] },
  { id: 'pr25', ic: 'i-pr', n: 'Record Breaker', d: '25 personal records', p: () => [S.life.prs, 25] },
  { id: 'vol100k', ic: 'i-weight', n: 'Heavy Hauler', d: () => `Move ${U.big(45359.237)} in total`, p: () => [S.life.volume, 45359.237] },
  { id: 'lv5', ic: 'i-crown', n: 'Tempered', d: 'Reach level 5', p: () => [overall().level, 5] },
  { id: 'lv10', ic: 'i-crown', n: 'Double Digits', d: 'Reach level 10', p: () => [overall().level, 10] },
  { id: 'lv25', ic: 'i-crown', n: 'Molten', d: 'Reach level 25', p: () => [overall().level, 25] },
  { id: 'j7', ic: 'i-book', n: 'Inner Work', d: '7 journal entries', p: () => [S.life.journals, 7] },
  { id: 'wins25', ic: 'i-bolt', n: 'Stacked Wins', d: 'Log 25 wins', p: () => [S.life.wins, 25] },
  { id: 'soc25', ic: 'i-users', n: 'Out There', d: '25 social reps', p: () => [S.life.reps, 25] },
  { id: 'hab100', ic: 'i-shield', n: 'Discipline Engine', d: '100 habits completed', p: () => [S.life.habits, 100] },
  { id: 'photo1', ic: 'i-cam', n: 'Progress Proof', d: 'First progress photo', p: () => [S.life.photos, 1] },
  { id: 'meas1', ic: 'i-ruler', n: 'Data Driven', d: 'Log body measurements', p: () => [S.meas.length, 1] },
  { id: 'balance', ic: 'i-target', n: 'Balanced Forge', d: 'All five attributes level 3+', p: () => [Math.min(...STAT_IDS.map(k => statLvl(S.xp[k]).level)), 3] },
  { id: 'skl1', ic: 'i-star', n: 'Certified', d: 'Master your first skill', p: () => [S.life.mastered, 1] },
  { id: 'skl5', ic: 'i-mind', n: 'Renaissance Man', d: 'Master 5 skills', p: () => [S.life.mastered, 5] },
  { id: 'sklc', ic: 'i-pen', n: 'Self-Directed', d: 'Create your own skill', p: () => [S.life.customSkills, 1] },
  { id: 'chest10', ic: 'i-chest', n: 'Quest Hunter', d: 'Open 10 quest chests', p: () => [S.life.chests, 10] },
  { id: 'shield1', ic: 'i-shield', n: 'Insured', d: 'Earn a streak shield', p: () => [S.life.shieldsEarned, 1] },
  { id: 'ultra7', ic: 'i-skull', n: 'Ultra Lord', d: '7 active days on Ultra', p: () => [S.life.ultraDays, 7] },
  { id: 'bed7', ic: 'i-moon', n: 'Sleep Lord', d: 'In bed on time 7 times', p: () => [S.life.bed, 7] },
  { id: 'focus1', ic: 'i-target', n: 'First Block', d: 'Finish a focus session', p: () => [S.life.focus, 1] },
  { id: 'focus10', ic: 'i-target', n: 'Deep Worker', d: '10 focus sessions', p: () => [S.life.focus, 10] },
  // brutal: years, not weeks
  { id: 'streak365', hard: 1, ic: 'i-flame-o', n: 'Eternal Flame', d: '365-day streak', p: () => [S.streak.best, 365] },
  { id: 'lv50', hard: 1, ic: 'i-crown', n: 'Apex', d: 'Reach level 50', p: () => [overall().level, 50] },
  { id: 'w500', hard: 1, ic: 'i-trophy', n: 'Five Hundred', d: '500 workouts', p: () => [S.life.workouts, 500] },
  { id: 'pr100', hard: 1, ic: 'i-pr', n: 'Untouchable', d: '100 personal records', p: () => [S.life.prs, 100] },
  { id: 'hab1000', hard: 1, ic: 'i-shield', n: 'Unbreakable', d: '1,000 habits completed', p: () => [S.life.habits, 1000] },
  { id: 'skl15', hard: 1, ic: 'i-gem', n: 'Polymath', d: 'Master 15 skills', p: () => [S.life.mastered, 15] },
  { id: 'vol1m', hard: 1, ic: 'i-weight', n: 'Million Pound Club', d: '1,000,000 lb lifted in total', p: () => [S.life.volume, 453592.37] },
  { id: 'chest50', hard: 1, ic: 'i-chest', n: 'Vault Breaker', d: 'Open 50 quest chests', p: () => [S.life.chests, 50] },
  { id: 'ultra30', hard: 1, ic: 'i-skull', n: 'The Demon', d: '30 active days on Ultra', p: () => [S.life.ultraDays, 30] },
  { id: 'j100', hard: 1, ic: 'i-book', n: 'Examined Life', d: '100 journal entries', p: () => [S.life.journals, 100] },
  { id: 'focus100', hard: 1, ic: 'i-sparkle', n: 'Monk Mode', d: '100 focus sessions', p: () => [S.life.focus, 100] },
  { id: 'allst10', hard: 1, ic: 'i-target', n: 'Perfect Balance', d: 'All five attributes level 10+', p: () => [Math.min(...STAT_IDS.map(k => statLvl(S.xp[k]).level)), 10] },
];
const achDesc = a => typeof a.d === 'function' ? a.d() : a.d;
function achProgress(a) { try { const [c, t] = a.p(); return { c: +c || 0, t, pct: clamp((+c || 0) / t, 0, 1) }; } catch (e) { return { c: 0, t: 1, pct: 0 }; } }
function checkAch() {
  for (const a of ACH) {
    if (S.ach[a.id]) continue;
    if (achProgress(a).pct >= 1) {
      S.ach[a.id] = today();
      celebrate({ ic: a.ic, gold: 1, eyebrow: a.hard ? 'Brutal achievement' : 'Achievement unlocked', title: a.n, text: achDesc(a), btn: 'Claim' });
    }
  }
}
const TITLES = [
  ['spark', 'The Ignited'], ['streak7', 'Week One Survivor'], ['streak30', 'The Consistent'], ['streak100', 'Centurion'],
  ['w10', 'Gym Rat'], ['w100', 'Iron Immortal'], ['tpl1', 'The Architect'], ['pr25', 'Record Breaker'], ['lv10', 'Double Digits'],
  ['lv25', 'Molten One'], ['balance', 'The Balanced'], ['skl1', 'The Learner'], ['skl5', 'Renaissance Man'], ['soc25', 'The Fearless'],
  ['ultra7', 'Ultra Lord'], ['bed7', 'Sleep Lord'], ['focus10', 'Deep Worker'], ['streak365', 'Eternal'], ['lv50', 'Apex'],
  ['skl15', 'Polymath'], ['ultra30', 'The Demon'], ['focus100', 'Monk Mode'], ['pr100', 'Untouchable'],
];

/* ---------- daily quests ---------- */
const doneToday = (h, t = today()) => !!(h.hist && h.hist[t]);
const workoutsOn = k => S.workouts.filter(w => !w.legacy && dkey(new Date(w.start)) === k);
const QUESTS = [
  { id: 'qw', ic: 'i-dumbbell', n: 'Log a workout', t: () => workoutsOn(today()).length > 0 },
  { id: 'qsets', ic: 'i-dumbbell', n: 'Finish 15+ sets in one workout', t: () => workoutsOn(today()).some(w => w.sets >= 15) },
  { id: 'qpr', ic: 'i-pr', n: 'Set a personal record', t: () => workoutsOn(today()).some(w => (w.prs || []).length) },
  { id: 'qnn', ic: 'i-shield', n: 'Clear the daily contract', t: () => !!S.day.nnb },
  { id: 'qhab', ic: 'i-habit', n: 'Complete 5 habits', t: () => S.habits.filter(h => doneToday(h)).length >= 5 },
  { id: 'qall', ic: 'i-habit', n: 'Complete every habit', t: () => S.habits.length > 0 && S.habits.every(h => doneToday(h)) },
  { id: 'qwin', ic: 'i-bolt', n: 'Log 2 wins', t: () => S.wins.filter(w => w.date === today()).length >= 2 },
  { id: 'qwin3', ic: 'i-bolt', n: 'Log 3 wins', t: () => S.wins.filter(w => w.date === today()).length >= 3 },
  { id: 'qj', ic: 'i-book', n: 'Seal a journal entry', t: () => S.journal.some(j => j.date === today()) },
  { id: 'qgrat', ic: 'i-book', n: 'Journal three gratitudes', t: () => S.journal.some(j => j.date === today() && (j.grat || []).filter(Boolean).length >= 3) },
  { id: 'qrep', ic: 'i-users', n: 'Bank a social rep', t: () => S.soc.reps.some(r => r.date === today()) },
  { id: 'qchal', ic: 'i-users', n: 'Finish a weekly challenge', t: () => Object.values(S.soc.done).includes(today()) },
  { id: 'qsk', ic: 'i-star', n: 'Practise a skill', t: () => Object.values(S.skills.data).some(d => d.pr && d.pr[today()]) },
  { id: 'q2sk', ic: 'i-star', n: 'Practise 2 different skills', t: () => Object.values(S.skills.data).filter(d => d.pr && d.pr[today()]).length >= 2 },
  { id: 'qpro', ic: 'i-fuel', n: 'Hit your protein target', t: () => (S.nut.log[today()] || 0) >= S.nut.target },
  { id: 'qh2o', ic: 'i-drop', n: 'Drink all your water', t: () => (S.nut.water[today()] || 0) >= S.nut.cups },
  { id: 'qph', ic: 'i-cam', n: 'Take a progress photo', t: () => S.photos.some(p => p.date === today()) },
  { id: 'qmeas', ic: 'i-ruler', n: 'Log body measurements', t: () => S.meas.some(m => m.date === today()) },
  { id: 'qfoc', ic: 'i-target', n: 'Finish a focus block', t: () => !!S.day.focus },
  { id: 'qxp', ic: 'i-crown', n: 'Earn 200 XP today', t: () => xpToday() >= 200 },
];
const questCount = () => S.disMode === 'ultra' ? 6 : 3;
function dailyQuests() {
  const t = today(), want = questCount();
  const valid = S.q.date === t && S.q.ids.length === want && S.q.ids.every(id => QUESTS.some(q => q.id === id));
  if (!valid) {
    const r = mulberry32(seedOf(t) + want), ids = [];
    while (ids.length < want) { const id = QUESTS[Math.floor(r() * QUESTS.length)].id; if (!ids.includes(id)) ids.push(id); }
    S.q = { date: t, ids, done: S.q.date === t ? S.q.done : {}, chest: S.q.date === t ? S.q.chest : 0 };
  }
  return S.q.ids.map(id => QUESTS.find(q => q.id === id));
}
function checkQuests() {
  const qs = dailyQuests();
  for (const q of qs) if (!S.q.done[q.id] && q.t()) { S.q.done[q.id] = 1; snd('quest'); toast('Quest complete: ' + q.n, null, { gold: 1, icon: q.ic }); }
  if (qs.every(q => S.q.done[q.id]) && !S.q.chest) {
    S.q.chest = 1; S.life.chests++;
    const bonus = S.disMode === 'ultra' ? 90 : 45;
    const low = STATS.reduce((a, s) => S.xp[s.id] < S.xp[a.id] ? s : a, STATS[0]);
    snd('chest'); buzz([30, 40, 90]);
    celebrate({ ic: 'i-chest', gold: 1, eyebrow: S.disMode === 'ultra' ? 'All six cleared' : 'All quests complete', title: 'Chest opened', big: '+' + bonus, text: `Bonus XP goes to your lowest attribute, ${low.name}. Balance is forged, not found.`, btn: 'Take it' });
    award(low.id, bonus, 'Quest chest', { quiet: true });
  }
}

/* ---------- popups (one at a time, like Duolingo) ---------- */
const PQ = []; let POPEN = false;
function pushPopup(html, wire) { PQ.push({ html, wire }); pumpPopups(); }
function pumpPopups() {
  if (POPEN || !PQ.length) return;
  POPEN = true; const p = PQ.shift();
  $('#pop').innerHTML = p.html;
  if (p.wire) p.wire($('#pop'));
  const b = $('#pop .btn.primary, #pop .btn.gold'); if (b && KEYS_USED) setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) { } }, 60);
}
function closePopup() { $('#pop').innerHTML = ''; POPEN = false; setTimeout(pumpPopups, 260); }
function embersHTML(n, seed = 3) { const r = mulberry32(seed); let h = ''; for (let i = 0; i < n; i++) { const s = 2 + r() * 3; h += `<i style="left:${(r() * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;--dx:${(r() * 60 - 30) | 0}px;animation-duration:${(2.6 + r() * 3).toFixed(2)}s;animation-delay:${(r() * 3).toFixed(2)}s"></i>`; } return `<div class="embers">${h}</div>`; }
function celebrate(o) {
  const icon = o.avatar ? `<div style="margin:-12px auto 2px;display:flex;justify-content:center">${o.avatar}</div>`
    : `<div class="mic">${o.fill ? `<svg style="width:46px;height:46px"><use href="#${o.ic}"/></svg>` : ic(o.ic || 'i-flame-o')}</div>`;
  pushPopup(`<div class="modal" role="dialog" aria-modal="true"><div class="scrim" data-a="popClose"></div><div class="mcard ${o.gold ? 'gold' : ''}">
    ${embersHTML(o.gold ? 10 : 7, o.title ? seedOf(o.title) : 3)}
    ${icon}
    ${o.eyebrow ? `<div class="over ${o.gold ? 'gd' : 'em'}">${esc(o.eyebrow)}</div>` : ''}
    <h2>${esc(o.title)}</h2>
    ${o.big != null ? `<div class="mbig n">${esc(o.big)}</div>` : ''}
    ${o.text ? `<p>${esc(o.text)}</p>` : '<div style="height:18px"></div>'}
    ${o.extra || ''}
    <button class="btn block ${o.gold ? 'gold' : 'primary'}" data-a="${o.act || 'popClose'}" ${o.actArg ? `data-v="${esc(o.actArg)}"` : ''}>${esc(o.btn || 'Keep going')}</button>
    ${o.second ? `<button class="btn quiet block" data-a="popClose" style="margin-top:6px">${esc(o.second)}</button>` : ''}
  </div></div>`);
}
function levelUp(lv) {
  pushPopup(`<div class="lvlup" role="dialog" aria-modal="true"><div class="rays"></div>${embersHTML(28, lv)}
    <div class="e1">Level up</div><div class="e2">FORGE LEVEL</div>
    <div class="lvlnum n">${lv}</div>
    <span class="plate">${ic('i-crown')}${rankFor(lv)}</span>
    <p>Every rep, every page, every cold morning counts. This is the proof.</p>
    <button class="btn primary lg" data-a="popClose">Rise</button></div>`);
}
function evolution(stage) {
  celebrate({ avatar: avatarSVG(stage, 170, { still: 0 }), gold: 1, eyebrow: 'Evolution', title: STAGES[stage].name, text: STAGES[stage].desc, btn: 'Witness it' });
}

/* ---------- toasts ---------- */
function toast(msg, xp, o = {}) {
  const host = $('#toasts'); if (!host) return;
  while (host.children.length > 2) host.firstChild.remove();
  const t = document.createElement('div');
  t.className = 'toast' + (o.gold ? ' gold' : '');
  t.innerHTML = (o.icon ? `<span class="tic">${ic(o.icon)}</span>` : '') + `<span style="flex:1;min-width:0">${esc(msg)}</span>` + (xp ? `<span class="xp n">${esc(xp)}</span>` : '') + (o.action ? `<button data-a="${o.action}" ${o.arg ? `data-v="${esc(o.arg)}"` : ''}>${esc(o.label || 'Open')}</button>` : '');
  host.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, o.ms || 2600);
}
let KEYS_USED = false; addEventListener('keydown', e => { if (e.key === 'Tab') KEYS_USED = true; }); addEventListener('pointerdown', () => { KEYS_USED = false; });

/* ============================================================
   AVATAR — rim-lit bust that evolves over six stages
   viewBox 200x220; light comes from the forge, low on the right
   ============================================================ */
const BUST = [
  { sh: 47, nk: 10.6, hw: 21.5, ty: 128 },
  { sh: 51, nk: 11.2, hw: 21.5, ty: 126 },
  { sh: 56, nk: 12.2, hw: 21.8, ty: 123 },
  { sh: 61, nk: 13.2, hw: 22, ty: 121 },
  { sh: 65, nk: 14.2, hw: 22.2, ty: 119 },
  { sh: 69, nk: 15.2, hw: 22.5, ty: 117 },
];
let AVN = 0;
function bustPath(p) {
  const C = 100, { sh, nk, hw, ty } = p, f = n => +n.toFixed(2);
  const segs = [
    [C + hw * .6, 26, C + hw, 35, C + hw, 50.5],
    [C + hw + 2.4, 53.5, C + hw + 2.6, 64, C + hw - .4, 70],
    [C + hw - 1.5, 75, C + hw - 3, 80, C + hw - 6.5, 84.5],
    [C + hw - 9.5, 88.5, C + nk + 5, 91, C + nk + .8, 93],
    [C + nk + .2, 98, C + nk + .6, 102, C + nk + 2.5, 105.5],
    [C + nk + 11, 110.5, C + sh - 27, ty - 7, C + sh - 14, ty - 2.5],
    [C + sh - 5, ty, C + sh + 1.5, ty + 8, C + sh + 2.2, ty + 23],
    [C + sh + 3.2, ty + 44, C + sh + 1, 196, C + sh - 1, 220],
  ];
  const pts = [[C, 26]]; segs.forEach(s => pts.push([s[4], s[5]]));
  let d = `M${C},26`;
  segs.forEach(s => { d += 'C' + s.map(f).join(','); });
  d += `L${f(2 * C - (C + sh - 1))},220`;
  for (let i = segs.length - 1; i >= 0; i--) { const s = segs[i], a = pts[i]; d += `C${f(2 * C - s[2])},${f(s[3])},${f(2 * C - s[0])},${f(s[1])},${f(2 * C - a[0])},${f(a[1])}`; }
  return d + 'Z';
}
const mx = x => 200 - x; // mirror around the centre line

function avatarSVG(stage, w = 150, o = {}) {
  stage = clamp(stage | 0, 0, 5);
  const p = BUST[stage], C = 100, d = bustPath(p), id = 'av' + (++AVN), { sh, nk, ty } = p;
  const h = Math.round(w * 220 / 200);
  const molten = stage >= 4, hot = stage >= 3;
  const rimA = ['#7C6E66', '#B8743F', '#E07A2E', '#FF8A33', '#FF9A3D', '#FFC07A'][stage];
  const rimB = ['#3A3438', '#6E3A1C', '#9C3F12', '#C2410C', '#D9480F', '#FF6B1A'][stage];
  const spill = [0, .1, .16, .22, .28, .36][stage];
  const halo = [0, .18, .26, .34, .42, .55][stage];
  const steel = `url(#${id}m)`, edge = molten ? '#FF8A3D' : '#6A6470';

  // aura behind the figure
  let aura = '';
  if (stage >= 1) aura += `<circle cx="${C}" cy="118" r="${70 + stage * 6}" fill="url(#${id}a)"/>`;
  if (stage >= 3) aura += `<circle cx="${C}" cy="118" r="94" fill="none" stroke="#FF9A3D" stroke-opacity=".22" stroke-width="1" stroke-dasharray="2 7"/>`;
  if (stage >= 5) aura += `<g style="transform-origin:100px 118px;animation:spin 40s linear infinite"><circle cx="${C}" cy="118" r="103" fill="none" stroke="#FFC547" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="1 11"/></g>`;

  // muscle + anatomy lines (inside the body clip)
  let inner = '';
  const lit = `stroke="#FF7A2B" stroke-opacity="${(.1 + stage * .05).toFixed(2)}"`, dark = 'stroke="#000" stroke-opacity=".55"';
  inner += `<path d="M${C + sh - 15} ${ty + 26}C${C + sh - 17} ${ty + 50} ${C + sh - 15} 200 ${C + sh - 13} 222" fill="none" ${dark} stroke-width="2.2"/>`;
  inner += `<path d="M${mx(C + sh - 15)} ${ty + 26}C${mx(C + sh - 17)} ${ty + 50} ${mx(C + sh - 15)} 200 ${mx(C + sh - 13)} 222" fill="none" ${dark} stroke-width="2.2"/>`;
  inner += `<path d="M${C + sh - 13.5} ${ty + 28}C${C + sh - 15} ${ty + 52} ${C + sh - 13} 200 ${C + sh - 11} 222" fill="none" ${lit} stroke-width="1.2"/>`;
  if (stage >= 1) {
    const pd = 14 + stage * 2.6;
    inner += `<path d="M${C + 1} ${ty + pd}Q${C + sh * .36} ${ty + pd + 14} ${C + sh - 19} ${ty + 12}" fill="none" ${dark} stroke-width="1.8"/>`;
    inner += `<path d="M${C - 1} ${ty + pd}Q${C - sh * .36} ${ty + pd + 14} ${mx(C + sh - 19)} ${ty + 12}" fill="none" ${dark} stroke-width="1.8"/>`;
    inner += `<path d="M${C + 3} ${ty + pd - 2}Q${C + sh * .34} ${ty + pd + 10} ${C + sh - 20} ${ty + 10}" fill="none" ${lit} stroke-width="1"/>`;
  }
  if (stage >= 2) {
    inner += `<path d="M${C + nk - 2} 108L${C + sh - 24} ${ty - 1}M${mx(C + nk - 2)} 108L${mx(C + sh - 24)} ${ty - 1}" fill="none" ${dark} stroke-width="1.5"/>`;
    inner += `<path d="M${C} ${ty + 8}V222" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.4"/>`;
  }
  inner += `<path d="${d}" fill="url(#${id}s)"/>`; // forge light spilling on the right

  // gear
  let gear = '';
  const strap = stage === 2 || stage === 3;
  if (strap) {
    gear += `<path d="M${C + sh - 26} ${ty - 6}L${C + sh - 15} ${ty + 2}L${mx(C + sh - 18)} 222L${mx(C + sh - 32)} 222Z" fill="#2C211C" stroke="#120C0A" stroke-width="1"/>`;
    gear += `<path d="M${C + sh - 21} ${ty}L${mx(C + sh - 25)} 220" stroke="#8A5A36" stroke-opacity=".55" stroke-width=".9" stroke-dasharray="3 3"/>`;
  }
  if (stage >= 4) {
    const plate = `M${C - sh + 21} ${ty + 8}Q${C} ${ty - 5} ${C + sh - 21} ${ty + 8}C${C + sh - 16} ${ty + 42} ${C + sh - 20} 192 ${C + sh - 25} 222L${C - sh + 25} 222C${C - sh + 20} 192 ${C - sh + 16} ${ty + 42} ${C - sh + 21} ${ty + 8}Z`;
    gear += `<path d="${plate}" fill="${steel}" stroke="${edge}" stroke-opacity=".6" stroke-width="1.2"/><path d="${plate}" fill="url(#${id}s)"/>`;
    gear += `<path d="M${C} ${ty + 34}Q${C + sh * .36} ${ty + 46} ${C + sh - 23} ${ty + 24}M${C} ${ty + 34}Q${C - sh * .36} ${ty + 46} ${mx(C + sh - 23)} ${ty + 24}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1.6"/>`;
    gear += `<path d="M${C + 2} ${ty + 32}Q${C + sh * .36} ${ty + 43} ${C + sh - 24} ${ty + 22}" fill="none" stroke="${molten ? '#FF9A3D' : '#8A8590'}" stroke-opacity=".45" stroke-width="1"/>`;
    gear += `<path d="M${C - sh + 27} 204Q${C} 211 ${C + sh - 27} 204M${C - sh + 26} 214Q${C} 221 ${C + sh - 26} 214" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1.4"/>`;
    gear += `<path d="M${C} ${ty + 1}V200" stroke="#000" stroke-opacity=".4" stroke-width="1.4"/><path d="M${C + 1.3} ${ty + 3}V200" stroke="#FF9A3D" stroke-opacity=".16" stroke-width="1"/>`;
    gear += `<path d="M${C - nk - 11} 103Q${C} 118 ${C + nk + 11} 103L${C + nk + 13} 110Q${C} 126 ${C - nk - 13} 110Z" fill="${steel}" stroke="${edge}" stroke-opacity=".7" stroke-width="1.1"/>`;
  }
  const pauldron = (side) => {
    const X = x => side > 0 ? x : mx(x), S2 = sh;
    let g = '';
    for (let k = 2; k >= 0; k--) {
      const oy = k * 7, ox = k * 2.2;
      g += `<path d="M${X(C + S2 - 30 + ox)} ${ty - 3 + oy}Q${X(C + S2 - 6 + ox)} ${ty - 17 + oy} ${X(C + S2 + 9 + ox)} ${ty + 14 + oy}L${X(C + S2 + 5 + ox)} ${ty + 20 + oy}Q${X(C + S2 - 9 + ox)} ${ty - 3 + oy} ${X(C + S2 - 27 + ox)} ${ty + 6 + oy}Z" fill="${steel}" stroke="${k === 0 ? edge : '#0A090C'}" stroke-opacity="${k === 0 ? .85 : .9}" stroke-width="1.2"/>`;
    }
    if (molten) g += `<path d="M${X(C + S2 - 24)} ${ty - 3}Q${X(C + S2 - 6)} ${ty - 13} ${X(C + S2 + 6)} ${ty + 11}" fill="none" stroke="#FFB066" stroke-width="1.1" stroke-opacity=".8" filter="url(#fGlow)"/>`;
    return g;
  };
  if (stage >= 2) gear += pauldron(1);
  if (stage >= 3) gear += pauldron(-1);
  if (hot) {
    const sy = ty + 22;
    gear += `<circle cx="${C}" cy="${sy + 8}" r="${10 + stage * 2}" fill="url(#gCore)" opacity="${stage >= 5 ? .85 : .5}"/>`;
    gear += `<path d="M${C - 10} ${sy}L${C} ${sy + 15}L${C + 10} ${sy}" fill="none" stroke="${stage >= 5 ? '#FFF1D6' : '#FFB066'}" stroke-width="${stage >= 5 ? 3 : 2.2}" stroke-linecap="round" stroke-linejoin="round" filter="url(#fGlow)"/>`;
  }
  if (stage >= 5) {
    const cr = (x, y, s) => `<path d="M${x} ${y}l${6 * s} ${9 * s}l${-4 * s} ${6 * s}l${7 * s} ${8 * s}" fill="none" stroke="#FFA552" stroke-width="1.3" stroke-linecap="round" filter="url(#fGlow)" opacity=".85"/>`;
    gear += cr(C + 18, ty + 36, 1) + cr(C - 28, ty + 46, .9) + cr(C + 30, ty + 64, .8);
  }
  // eyes
  let eyes = '';
  if (stage >= 3) {
    const ec = stage >= 5 ? '#FFF6E2' : '#FFC86B';
    eyes = `<g filter="url(#fGlow)"><path d="M${C - 13} 58.5Q${C - 8.5} 56.6 ${C - 4} 58.6L${C - 5} 60.2Q${C - 9} 58.9 ${C - 12.6} 60Z" fill="${ec}"/><path d="M${mx(C - 13)} 58.5Q${mx(C - 8.5)} 56.6 ${mx(C - 4)} 58.6L${mx(C - 5)} 60.2Q${mx(C - 9)} 58.9 ${mx(C - 12.6)} 60Z" fill="${ec}"/></g>`;
  }
  // crown of flame
  let crown = '';
  if (stage >= 5) {
    const fl = (x, y, s, o) => `<path class="flick" style="animation-delay:${o}s" d="M${x} ${y - 20 * s}C${x + 4 * s} ${y - 12 * s} ${x + 8 * s} ${y - 8 * s} ${x + 6 * s} ${y}L${x - 6 * s} ${y}C${x - 8 * s} ${y - 8 * s} ${x - 4 * s} ${y - 13 * s} ${x} ${y - 20 * s}Z" fill="url(#gFlame)" filter="url(#fGlow)"/>`;
    crown = `<ellipse cx="${C}" cy="22" rx="26" ry="10" fill="url(#gCore)" opacity=".7"/>` + fl(C - 17, 30, .72, .35) + fl(C + 17, 30, .72, .7) + fl(C - 8, 25, .95, .5) + fl(C + 8, 25, .95, .2) + fl(C, 24, 1.35, 0);
  }
  const still = o.still ? '' : 'avbody';
  return `<svg viewBox="0 0 200 220" width="${w}" height="${h}" role="img" aria-label="Your character, ${STAGES[stage].name} stage" style="overflow:visible">
  <defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2630"/><stop offset=".45" stop-color="#17151C"/><stop offset="1" stop-color="#0B0A0E"/></linearGradient>
    <linearGradient id="${id}r" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${rimA}"/><stop offset="1" stop-color="${rimB}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#46424E"/><stop offset=".5" stop-color="#25232B"/><stop offset="1" stop-color="#141318"/></linearGradient>
    <radialGradient id="${id}s" cx=".92" cy="1.02" r=".85"><stop offset="0" stop-color="#FF6A1F" stop-opacity="${spill}"/><stop offset="1" stop-color="#FF6A1F" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}a" cx=".5" cy=".5" r=".5"><stop offset=".25" stop-color="#FF6B1A" stop-opacity="${(halo * .55).toFixed(2)}"/><stop offset=".7" stop-color="#FF6B1A" stop-opacity="${(halo * .18).toFixed(2)}"/><stop offset="1" stop-color="#FF6B1A" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}c"><path d="${d}" transform="translate(-2.4 1.4)"/></clipPath>
  </defs>
  ${aura}
  <g class="${still}">
    ${stage >= 1 ? `<path d="${d}" fill="#FF6A1F" opacity="${halo}" filter="url(#fSoft)"/>` : ''}
    <path d="${d}" fill="url(#${id}r)"/>
    <path d="${d}" fill="url(#${id}b)" transform="translate(-2.4 1.4)"/>
    <g clip-path="url(#${id}c)">${inner}</g>
    ${gear}${eyes}${crown}
  </g>
</svg>`;
}
/* small silhouettes for the evolution track */
function miniBust(stage, w = 44, on = true) {
  const d = bustPath(BUST[stage]);
  return `<svg viewBox="0 0 200 220" width="${w}" height="${Math.round(w * 1.1)}" aria-hidden="true"><path d="${d}" fill="${on ? '#FF8A3D' : '#3A3A46'}"/><path d="${d}" fill="${on ? '#17151C' : '#1A1A22'}" transform="translate(-6 3)"/></svg>`;
}

/* ============================================================
   UI CORE — router + back button, sheets, layers, actions, charts
   ============================================================ */
const SCREENS = Object.create(null);
const TABS = [['home', 'Today', 'i-home'], ['train', 'Train', 'i-dumbbell'], ['habits', 'Habits', 'i-habit'], ['me', 'You', 'i-user']];
const ACT = Object.create(null), INP = Object.create(null);
let CUR = 'home', DEPTH = 0, BACKS = [], SKIP_POP = 0, PEND = null, LAYER = null, ERRORS = [];
const scrollerEl = () => $('#scroller');
const tabOf = id => { const s = SCREENS[id]; return !s ? 'home' : s.tab ? id : (s.parent || 'home'); };

function hist(kind, hash) { if (SHOT) return; try { history[kind](null, '', hash); } catch (e) { } }
/* history pops are batched: closing a sheet and the workout together must be ONE pop */
let POPN = 0, POPT = 0;
function queuePops(n) { POPN += n; if (!POPT) POPT = setTimeout(flushPops, 0); }
function flushPops() {
  POPT = 0; const n = POPN; POPN = 0;
  if (!n || SHOT) { runPend(); return; }
  SKIP_POP++;
  try { history.go(-n); } catch (e) { SKIP_POP--; runPend(); return; }
  setTimeout(() => { if (SKIP_POP > 0 && PEND) { SKIP_POP = 0; runPend(); } }, 800);
}
function runPend() { if (PEND) { const p = PEND; PEND = null; go(p.id, p.o); } }
function go(id, o = {}) {
  if (!SCREENS[id]) id = 'home';
  if (BACKS.length) {                      // unwind open sheets/layers first, then navigate
    const k = BACKS.length; BACKS.slice().reverse().forEach(b => b.close(true)); BACKS = [];
    PEND = { id, o }; queuePops(k); return;
  }
  if (POPN || POPT) { PEND = { id, o }; return; }
  const sc = SCREENS[id];
  if (id === CUR && !o.force) { scrollerEl().scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (sc.tab) {
    if (id === 'home') { if (DEPTH > 0) { const n = DEPTH; DEPTH = 0; SKIP_POP++; try { history.go(-n); } catch (e) { SKIP_POP--; } } else hist('replaceState', '#home'); }
    else if (tabOf(CUR) === 'home' && DEPTH === 0) { hist('pushState', '#' + id); DEPTH = 1; }
    else hist('replaceState', '#' + id);
  } else { hist('pushState', '#' + id); DEPTH++; }
  CUR = id; draw();
}
function back() { if (DEPTH > 0) { try { history.back(); return; } catch (e) { } } go(SCREENS[CUR].parent || 'home'); }
addEventListener('popstate', () => {
  if (SKIP_POP > 0) { SKIP_POP--; if (!SKIP_POP) runPend(); return; }
  if (BACKS.length) { BACKS.pop().close(false); return; }
  DEPTH = Math.max(0, DEPTH - 1);
  const id = (location.hash || '#home').slice(1), next = SCREENS[id] ? id : 'home';
  if (next !== CUR) { CUR = next; draw(); }
});
/* sheets and layers register a back entry so the phone's back gesture closes them */
function pushBack(close) { const b = { close }; BACKS.push(b); hist('pushState', location.hash || '#' + CUR); return b; }
function dropBack(b) { const i = BACKS.indexOf(b); if (i < 0) return; BACKS.splice(i, 1); queuePops(1); }

function headHTML(sc) {
  const backBtn = sc.tab ? '' : `<button class="ibtn" data-a="back" aria-label="Back">${ic('i-back')}</button>`;
  return sc.head ? sc.head() : `${backBtn}<div class="ttl">${sc.eyebrow ? `<div class="eyebrow">${sc.eyebrow()}</div>` : ''}<h1>${sc.title()}</h1></div>${sc.actions ? sc.actions() : ''}`;
}
function draw(o = {}) {
  const sc = SCREENS[CUR], el = scrollerEl();
  if (!o.keep) VID.open = '';   // a new page: a video from before does not start playing again
  el.innerHTML = `<header class="top ${sc.tab ? '' : 'sub'}">${headHTML(sc)}</header><main class="page ${o.still ? '' : 'anim'}" id="page">${sc.render()}</main>`;
  if (!o.keep) el.scrollTop = 0;
  drawTabbar();
  if (sc.after) sc.after();
}
function rerender() { const sc = SCREENS[CUR]; if (sc && sc.refresh && sc.refresh()) return; if (sc && keepVideo(sc)) return; const el = scrollerEl(), y = el.scrollTop; draw({ still: 1, keep: 1 }); el.scrollTop = y; }
/* a playing video would restart if the page were drawn again (an iframe reloads when it is replaced or even moved),
   so then everything round it is drawn again and the video card itself is left where it is */
function keepVideo(sc) {
  const old = $('#vid'), page = $('#page'), head = $('header.top');
  if (!$('#vid-live') || !old || !page || old.parentNode !== page || !head) return false;
  const tmp = document.createElement('template'); tmp.innerHTML = sc.render();
  const nv = tmp.content.querySelector('#vid');
  if (!nv || nv.parentNode !== tmp.content) return false;
  const y = scrollerEl().scrollTop;
  [...page.childNodes].forEach(n => { if (n !== old) n.remove(); });
  while (tmp.content.firstChild !== nv) page.insertBefore(tmp.content.firstChild, old);
  nv.remove(); page.append(tmp.content);
  head.innerHTML = headHTML(sc); drawTabbar(); if (sc.after) sc.after();
  scrollerEl().scrollTop = y; return true;
}
function drawTabbar() {
  const t = tabOf(CUR), btn = ([id, n, i]) => `<button class="tab ${t === id ? 'on' : ''}" data-a="tab" data-v="${id}" aria-label="${n}"${t === id ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span></button>`;
  $('#tabbar').innerHTML = (S.live && !(LAYER && LAYER.kind === 'session') ? miniBar() : '') +
    `<nav class="pill">${btn(TABS[0])}${btn(TABS[1])}<button class="fab" data-a="quick" aria-label="Log something">${ic('i-plus')}</button>${btn(TABS[2])}${btn(TABS[3])}</nav>`;
}
ACT.tab = d => go(d.v);
ACT.go = d => go(d.v);
ACT.back = () => back();
ACT.popClose = () => closePopup();

/* ---------- events ---------- */
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('form[data-submit]'); if (!f) return;
  e.preventDefault();
  const fn = ACT[f.dataset.submit]; if (!fn) return;
  try { const r = fn(Object.assign({}, f.dataset), f); if (r && r.catch) r.catch(fail); } catch (err) { fail(err); }
});
function fail(err) { console.error(err); ERRORS.push(String(err && err.stack || err)); toast('Something broke: ' + (err && err.message || err), null, { icon: 'i-info', ms: 4000 }); }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.hasAttribute('disabled')) return;
  const f = ACT[el.dataset.a]; if (!f) { console.warn('Forge: no action', el.dataset.a); return; }
  e.preventDefault();
  try { f(el.dataset, el, e); } catch (err) { fail(err); }
});
document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('[data-i]'); if (el && INP[el.dataset.i]) { try { INP[el.dataset.i](el.value, el.dataset, el, e); } catch (err) { fail(err); } } });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') { const el = e.target.closest && e.target.closest('[data-enter]'); if (el && ACT[el.dataset.enter]) { e.preventDefault(); try { ACT[el.dataset.enter](el.dataset, el, e); } catch (err) { fail(err); } } }
  if (e.key === 'Escape') { if (POPEN) closePopup(); else if (BACKS.length) { const b = BACKS[BACKS.length - 1]; b.close(false); dropBack(b); } }
});
addEventListener('error', e => ERRORS.push(String(e.message)));
addEventListener('unhandledrejection', e => ERRORS.push('promise: ' + String(e.reason)));

/* ---------- sheets (stackable bottom sheets) ---------- */
const SHEETS = [];
function sheet(html, o = {}) {
  const root = $('#sheets');
  if (!SHEETS.length) {
    const sc = document.createElement('div'); sc.className = 'scrim'; sc.id = 'sheet-scrim';
    sc.addEventListener('click', () => closeTopSheet());
    root.appendChild(sc); requestAnimationFrame(() => sc.classList.add('show'));
  } else SHEETS[SHEETS.length - 1].el.classList.remove('show');
  const el = document.createElement('div');
  el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="grab" aria-hidden="true"><i></i></div><div class="sbody">${html}</div>`;
  root.appendChild(el);
  if (SHOT) el.classList.add('show'); else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  const rec = { el, o };
  rec.back = pushBack(silent => removeSheet(rec, silent));
  SHEETS.push(rec); dragToClose(rec);
  if (o.focus) setTimeout(() => { const f = el.querySelector(o.focus); if (f) f.focus(); }, 320);
  return el;
}
function removeSheet(rec, silent) {
  const i = SHEETS.indexOf(rec); if (i < 0) return;
  SHEETS.splice(i, 1);
  const done = () => rec.el.remove();
  if (silent || SHOT) done(); else { rec.el.classList.remove('show'); setTimeout(done, 380); }
  if (rec.o.onClose) try { rec.o.onClose(); } catch (e) { }
  const top = SHEETS[SHEETS.length - 1];
  if (top) top.el.classList.add('show');
  else { const sc = $('#sheet-scrim'); if (sc) { sc.classList.remove('show'); setTimeout(() => sc.remove(), silent ? 0 : 260); } }
}
function closeTopSheet() { const rec = SHEETS[SHEETS.length - 1]; if (!rec) return; removeSheet(rec); dropBack(rec.back); }
function closeSheets() { while (SHEETS.length) closeTopSheet(); }
function setSheet(html) { const rec = SHEETS[SHEETS.length - 1]; if (!rec) return; const b = rec.el.querySelector('.sbody'), y = b.scrollTop; b.innerHTML = html; b.scrollTop = y; }
function dragToClose(rec) {
  const g = rec.el.querySelector('.grab'); let y0 = null, dy = 0;
  g.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; rec.el.style.transition = 'none'; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); rec.el.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (y0 == null) return; y0 = null; rec.el.style.transition = ''; rec.el.style.transform = ''; if (dy > 90) closeTopSheet(); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
}
ACT.closeSheet = () => closeTopSheet();

/* ---------- full-screen layers (workout, builder) ---------- */
function openLayer(kind, html, o = {}) {
  closeLayer(true);
  const el = document.createElement('div');
  el.className = 'layer'; el.setAttribute('role', 'dialog'); el.innerHTML = html;
  $('#layer-root').appendChild(el);
  LAYER = { kind, el, o };
  LAYER.back = pushBack(silent => closeLayer(silent, true));
  drawTabbar();
  return el;
}
function closeLayer(silent, fromBack) {
  if (!LAYER) return;
  const L = LAYER; LAYER = null;
  if (!fromBack && L.back) dropBack(L.back);
  if (L.o.onClose) try { L.o.onClose(); } catch (e) { }
  if (silent || SHOT) L.el.remove(); else { L.el.classList.add('out'); setTimeout(() => L.el.remove(), 230); }
  drawTabbar();
}

/* ---------- small components ---------- */
function ring(pct, size, sw, color, inner = '', track = '#23232E') {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(pct, 0, 1));
  return `<div class="ringw" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" aria-hidden="true"><circle class="ring-bg" style="stroke:${track}" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${sw}"/><circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/></svg><div class="in">${inner}</div></div>`;
}
const heat = (pct, cls = '') => `<div class="heat ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(clamp(pct, 0, 1) * 100)}"><i style="width:${Math.max(clamp(pct, 0, 1) * 100, pct > 0 ? 3 : 0).toFixed(1)}%"></i></div>`;
const tile = (k, v, small = '') => `<div class="tile"><div class="k">${k}</div><div class="v n">${v}${small ? `<small>${small}</small>` : ''}</div></div>`;
/* the look of a switch, for inside a button that is the switch itself (a button can't hold a button) */
const toggleMark = on => `<span class="toggle ${on ? 'on' : ''}" aria-hidden="true"></span>`;
const toggleHTML = (on, a, v = '') => `<button class="toggle ${on ? 'on' : ''}" data-a="${a}" ${v ? `data-v="${v}"` : ''} role="switch" aria-checked="${on ? 'true' : 'false'}"></button>`;
function emptyHTML(icon, title, text, btn) { return `<div class="empty"><div class="eic">${ic(icon)}</div><b>${title}</b>${text ? `<p>${text}</p>` : ''}${btn || ''}</div>`; }
function flamePill() {
  const n = liveStreak(), u = S.disMode === 'ultra';
  return `<button class="flame-pill ${n ? '' : 'cold'}" data-a="go" data-v="habits" aria-label="${n}-day streak">${ic(u ? 'i-flameu' : 'i-flame')}<span class="n">${n}</span>${S.shields ? `<span class="sh">${ic('i-shield')}${S.shields}</span>` : ''}</button>`;
}

/* ---------- charts (single axis, thin marks, tap for values) ---------- */
function lineChart({ pts, w = 340, h = 156, yf = v => fmt(v), color = '#FF6B1A', id = 'lc', label = '' }) {
  if (!pts || pts.length < 2) return `<div class="hr-note">Log this ${pts && pts.length ? 'once more' : 'twice'} to draw the trend.</div>`;
  const L = 38, R = w - 10, T = 14, B = h - 24;
  let lo = Math.min(...pts.map(p => p.y)), hi = Math.max(...pts.map(p => p.y));
  if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * .14; lo -= pad; hi += pad;
  const t0 = pts[0].x, t1 = pts[pts.length - 1].x, span = Math.max(1, t1 - t0);
  const X = x => L + (x - t0) / span * (R - L), Y = y => B - (y - lo) / (hi - lo) * (B - T);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('');
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  const last = pts[pts.length - 1];
  return `<div class="chart" data-tips="1"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(v => `<line x1="${L}" x2="${R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="grid-l"/><text x="${L - 7}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end" class="ax n">${esc(yf(v))}</text>`).join('')}
    <path d="${line}L${X(last.x).toFixed(1)} ${B}L${L} ${B}Z" fill="url(#${id}g)"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${i === pts.length - 1 ? 4.5 : 2.6}" fill="${i === pts.length - 1 ? '#FFC547' : color}" stroke="#0E0E14" stroke-width="1.6" data-tx="${X(p.x).toFixed(1)}" data-ty="${Y(p.y).toFixed(1)}" data-tip="${esc(yf(p.y))}" data-sub="${esc(p.l || '')}"/>`).join('')}
    <text x="${L}" y="${h - 6}" class="ax">${esc(pts[0].l || '')}</text><text x="${R}" y="${h - 6}" text-anchor="end" class="ax">${esc(last.l || '')}</text>
  </svg></div>`;
}
function barChart({ vals, w = 340, h = 130, yf = v => fmt(v), color = '#FF6B1A', every = 1, label = '' }) {
  const L = 8, R = w - 8, T = 16, B = h - 22, n = vals.length, gap = 4;
  const bw = (R - L - gap * (n - 1)) / n, mxv = Math.max(1, ...vals.map(v => v.v));
  return `<div class="chart" data-tips="1"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
    <line x1="${L}" x2="${R}" y1="${B + .5}" y2="${B + .5}" class="grid-l"/>
    ${vals.map((v, i) => { const x = L + i * (bw + gap), bh = v.v > 0 ? Math.max(3, v.v / mxv * (B - T)) : 0, y = B - bh, r = Math.min(4, bw / 2, bh);
      const fill = v.hl ? '#FFC547' : color;
      return `${bh ? `<path d="M${x.toFixed(1)} ${B}V${(y + r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + bw - r).toFixed(1)}Q${(x + bw).toFixed(1)} ${y.toFixed(1)} ${(x + bw).toFixed(1)} ${(y + r).toFixed(1)}V${B}Z" fill="${fill}" opacity="${v.v ? 1 : .3}"/>` : `<rect x="${x.toFixed(1)}" y="${B - 2}" width="${bw.toFixed(1)}" height="2" rx="1" fill="#2B2B38"/>`}
      <rect x="${x.toFixed(1)}" y="${T}" width="${bw.toFixed(1)}" height="${B - T}" fill="transparent" data-tx="${(x + bw / 2).toFixed(1)}" data-ty="${y.toFixed(1)}" data-tip="${esc(yf(v.v))}" data-sub="${esc(v.full || v.l || '')}"/>
      ${i % every === 0 || i === n - 1 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${h - 7}" text-anchor="middle" class="ax">${esc(v.l || '')}</text>` : ''}`; }).join('')}
  </svg></div>`;
}
/* one tooltip handler for every chart */
(function chartTips() {
  let tip = null, hideT = 0;
  const show = (chart, e) => {
    const svg = chart.querySelector('svg'); if (!svg) return;
    const pts = Array.from(svg.querySelectorAll('[data-tx]')); if (!pts.length) return;
    const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, sx = box.width / vb.width, sy = box.height / vb.height;
    const mx = (e.clientX - box.left) / sx;
    let best = pts[0], bd = 1e9; for (const p of pts) { const dd = Math.abs(+p.dataset.tx - mx); if (dd < bd) { bd = dd; best = p; } }
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; }
    if (tip.parentNode !== chart) chart.appendChild(tip);
    tip.innerHTML = `${best.dataset.tip}${best.dataset.sub ? `<small>${best.dataset.sub}</small>` : ''}`;
    const cb = chart.getBoundingClientRect();
    tip.style.left = clamp(box.left - cb.left + (+best.dataset.tx) * sx, 40, cb.width - 40) + 'px';
    tip.style.top = (box.top - cb.top + (+best.dataset.ty) * sy - 8) + 'px';
    tip.hidden = false; clearTimeout(hideT); hideT = setTimeout(() => { if (tip) tip.hidden = true; }, 2200);
  };
  document.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('.chart[data-tips]'); if (c) show(c, e); });
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) { const c = e.target.closest && e.target.closest('.chart[data-tips]'); if (c) show(c, e); } });
})();

/* ============================================================
   EXERCISE LIBRARY — id, name, muscle, equipment, log type, cue
   types: wr weight×reps · r reps · t time · d distance+time · wt weight+time
   ============================================================ */
const MUSCLES = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core', forearms: 'Forearms', full: 'Full body', cardio: 'Cardio' };
const EQUIP = { barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable', bodyweight: 'Bodyweight', kettlebell: 'Kettlebell', band: 'Band', cardio: 'Cardio', other: 'Other' };
const TYPES = { wr: 'Weight & reps', r: 'Reps only', t: 'Time', d: 'Distance & time', wt: 'Weight & time' };
const EXLIB = [
  ['bench', 'Bench Press', 'chest', 'barbell', 'wr', 'Feet planted, shoulder blades pinned. Bar to mid-chest, then drive up and slightly back.'],
  ['incbench', 'Incline Bench Press', 'chest', 'barbell', 'wr', '30 to 45 degree bench. Touch the upper chest, elbows about 45 degrees from your sides.'],
  ['decbench', 'Decline Bench Press', 'chest', 'barbell', 'wr', 'Lock your legs in. Lower to the lower chest under control.'],
  ['dbbench', 'Dumbbell Bench Press', 'chest', 'dumbbell', 'wr', 'Let the dumbbells sink to a deep stretch, then press them together over your chest.'],
  ['incdb', 'Incline Dumbbell Press', 'chest', 'dumbbell', 'wr', 'Bench around 30 degrees. Elbows slightly tucked; do not clang at the top.'],
  ['dbfly', 'Dumbbell Fly', 'chest', 'dumbbell', 'wr', 'Soft elbows, open wide like hugging a tree, stop at a comfortable stretch.'],
  ['cablefly', 'Cable Crossover', 'chest', 'cable', 'wr', 'Step forward, slight lean. Sweep the handles together and squeeze for a second.'],
  ['chestpress', 'Chest Press Machine', 'chest', 'machine', 'wr', 'Handles at mid-chest height. Press smoothly, control the return.'],
  ['pecdeck', 'Pec Deck', 'chest', 'machine', 'wr', 'Chest up, arms soft. Squeeze the pads together and pause.'],
  ['pushup', 'Push-up', 'chest', 'bodyweight', 'r', 'Body in one straight line. Chest to the floor, full lockout at the top.'],
  ['dipchest', 'Chest Dip', 'chest', 'bodyweight', 'r', 'Lean forward, elbows out a little. Go deep, but stay pain-free.'],
  ['deadlift', 'Deadlift', 'back', 'barbell', 'wr', 'Bar over mid-foot, chest proud, brace hard. Push the floor away; never round under load.'],
  ['bbrow', 'Barbell Row', 'back', 'barbell', 'wr', 'Hinge to about 45 degrees. Pull to the lower ribs and squeeze the back.'],
  ['pendlay', 'Pendlay Row', 'back', 'barbell', 'wr', 'Torso flat to the floor. Each rep starts from a dead stop on the ground.'],
  ['pullup', 'Pull-up', 'back', 'bodyweight', 'r', 'Dead hang to chin over the bar. No kipping; every inch under control.'],
  ['chinup', 'Chin-up', 'back', 'bodyweight', 'r', 'Palms facing you. Drive the elbows down to your ribs.'],
  ['wpullup', 'Weighted Pull-up', 'back', 'other', 'wr', 'Log the added weight. Same strict reps as bodyweight pull-ups.'],
  ['latpull', 'Lat Pulldown', 'back', 'cable', 'wr', 'Chest tall. Pull your elbows to your back pockets, bar to the collarbone.'],
  ['cablerow', 'Seated Cable Row', 'back', 'cable', 'wr', 'Sit tall, pull to the stomach, squeeze the shoulder blades together.'],
  ['dbrow', 'One-Arm Dumbbell Row', 'back', 'dumbbell', 'wr', 'Flat back, pull the dumbbell toward your hip, not your chest.'],
  ['tbar', 'T-Bar Row', 'back', 'barbell', 'wr', 'Hinge, brace, pull the handles into your chest without heaving.'],
  ['csrow', 'Chest-Supported Row', 'back', 'machine', 'wr', 'Chest stays on the pad. Pure back work, no momentum.'],
  ['sapull', 'Straight-Arm Pulldown', 'back', 'cable', 'wr', 'Arms nearly straight. Sweep the bar to your thighs using the lats.'],
  ['rackpull', 'Rack Pull', 'back', 'barbell', 'wr', 'Pull from knee height. Lock out with glutes, do not lean back.'],
  ['invrow', 'Inverted Row', 'back', 'bodyweight', 'r', 'Under a bar or table, body straight. Pull your chest to the bar.'],
  ['facepull', 'Face Pull', 'shoulders', 'cable', 'wr', 'Rope at eye level. Pull apart toward your ears, thumbs back.'],
  ['backext', 'Back Extension', 'back', 'bodyweight', 'r', 'Hinge at the hips, rise until straight. Do not hyperextend.'],
  ['ohp', 'Overhead Press', 'shoulders', 'barbell', 'wr', 'Squeeze glutes, ribs down. Press up and slightly back, head through at the top.'],
  ['dbpress', 'Seated Dumbbell Press', 'shoulders', 'dumbbell', 'wr', 'Back on the bench. Press up without arching; lower to ear level.'],
  ['arnold', 'Arnold Press', 'shoulders', 'dumbbell', 'wr', 'Start palms in, rotate out as you press. Smooth, not rushed.'],
  ['latraise', 'Lateral Raise', 'shoulders', 'dumbbell', 'wr', 'Lead with the elbows, slight forward lean, stop at shoulder height.'],
  ['clatraise', 'Cable Lateral Raise', 'shoulders', 'cable', 'wr', 'Cable from the low pulley across your body. Constant tension.'],
  ['frontraise', 'Front Raise', 'shoulders', 'dumbbell', 'wr', 'Raise to eye level with a soft elbow. No swinging.'],
  ['reardelt', 'Rear Delt Fly', 'shoulders', 'dumbbell', 'wr', 'Hinge forward, open the arms out wide, pinkies leading.'],
  ['uprow', 'Upright Row', 'shoulders', 'barbell', 'wr', 'Wide grip, pull to mid-chest. Stop if your shoulders pinch.'],
  ['shpress', 'Shoulder Press Machine', 'shoulders', 'machine', 'wr', 'Seat so the handles start at shoulder height. Press, control down.'],
  ['pikepush', 'Pike Push-up', 'shoulders', 'bodyweight', 'r', 'Hips high, head travels between your hands. Shoulders do the work.'],
  ['hspu', 'Handstand Push-up', 'shoulders', 'bodyweight', 'r', 'Against a wall. Lower with control until your head nearly touches.'],
  ['bbcurl', 'Barbell Curl', 'biceps', 'barbell', 'wr', 'Elbows pinned. Curl up, then lower slowly; the way down builds the muscle.'],
  ['dbcurl', 'Dumbbell Curl', 'biceps', 'dumbbell', 'wr', 'Twist the pinky up at the top. No body swing.'],
  ['hammer', 'Hammer Curl', 'biceps', 'dumbbell', 'wr', 'Neutral grip, thumbs up. Hits the forearm and brachialis too.'],
  ['inccurl', 'Incline Dumbbell Curl', 'biceps', 'dumbbell', 'wr', 'Arms hang behind you on an incline bench for a deep stretch.'],
  ['preacher', 'Preacher Curl', 'biceps', 'machine', 'wr', 'Armpits snug on the pad. Do not let the weight drop at the bottom.'],
  ['cablecurl', 'Cable Curl', 'biceps', 'cable', 'wr', 'Step back so the cable pulls at the bottom. Squeeze at the top.'],
  ['conccurl', 'Concentration Curl', 'biceps', 'dumbbell', 'wr', 'Elbow braced on your inner thigh. Slow and strict.'],
  ['cgbench', 'Close-Grip Bench Press', 'triceps', 'barbell', 'wr', 'Hands shoulder width, elbows tucked. Touch the lower chest.'],
  ['skull', 'Skull Crusher', 'triceps', 'barbell', 'wr', 'Elbows point at the ceiling. Lower behind your head, extend fully.'],
  ['pushdown', 'Triceps Pushdown', 'triceps', 'cable', 'wr', 'Elbows glued to your sides. Full lockout, slow return.'],
  ['ohext', 'Overhead Triceps Extension', 'triceps', 'cable', 'wr', 'Face away from the cable. Big stretch behind the head, extend up.'],
  ['dips', 'Triceps Dip', 'triceps', 'bodyweight', 'r', 'Stay upright, elbows back. Lower until upper arms are parallel.'],
  ['diamond', 'Diamond Push-up', 'triceps', 'bodyweight', 'r', 'Hands together under the chest. Elbows brush your ribs.'],
  ['kickback', 'Triceps Kickback', 'triceps', 'dumbbell', 'wr', 'Upper arm parallel to the floor. Straighten fully and squeeze.'],
  ['squat', 'Back Squat', 'quads', 'barbell', 'wr', 'Brace like a punch is coming. Knees out over toes, break parallel, drive up.'],
  ['fsquat', 'Front Squat', 'quads', 'barbell', 'wr', 'Elbows high, torso upright. Sit straight down between your heels.'],
  ['goblet', 'Goblet Squat', 'quads', 'dumbbell', 'wr', 'Hold the weight at your chest. Elbows push the knees out at the bottom.'],
  ['legpress', 'Leg Press', 'quads', 'machine', 'wr', 'Full depth without your hips rolling off the pad. Do not slam the lockout.'],
  ['hack', 'Hack Squat', 'quads', 'machine', 'wr', 'Shoulders under the pads, deep and controlled.'],
  ['legext', 'Leg Extension', 'quads', 'machine', 'wr', 'Pause and squeeze at the top. Control the drop.'],
  ['bulgarian', 'Bulgarian Split Squat', 'quads', 'dumbbell', 'wr', 'Back foot on a bench. Drop straight down; the front leg does the work.'],
  ['lunge', 'Walking Lunge', 'quads', 'dumbbell', 'wr', 'Long step, back knee kisses the floor, push through the front heel.'],
  ['stepup', 'Step-up', 'quads', 'dumbbell', 'wr', 'Drive through the top foot, do not push off the bottom one.'],
  ['bwsquat', 'Bodyweight Squat', 'quads', 'bodyweight', 'r', 'Sit between your heels, chest up, full depth.'],
  ['pistol', 'Pistol Squat', 'quads', 'bodyweight', 'r', 'One leg, other leg out front. Hold a doorframe if you need to.'],
  ['wallsit', 'Wall Sit', 'quads', 'bodyweight', 't', 'Thighs parallel to the floor, back flat to the wall. Breathe.'],
  ['rdl', 'Romanian Deadlift', 'hamstrings', 'barbell', 'wr', 'Soft knees, push hips back until the hamstrings stretch. Flat back always.'],
  ['dbrdl', 'Dumbbell Romanian Deadlift', 'hamstrings', 'dumbbell', 'wr', 'Weights slide down your thighs. Hips back, then snap them forward.'],
  ['legcurl', 'Leg Curl', 'hamstrings', 'machine', 'wr', 'Hips pressed down. Curl fully, lower slowly.'],
  ['nordic', 'Nordic Curl', 'hamstrings', 'bodyweight', 'r', 'Feet anchored. Lower yourself as slowly as you can.'],
  ['goodmorning', 'Good Morning', 'hamstrings', 'barbell', 'wr', 'Bar on your back, hinge forward with a flat back. Go light.'],
  ['hipthrust', 'Hip Thrust', 'glutes', 'barbell', 'wr', 'Upper back on a bench, chin tucked. Drive hips up and squeeze for 2 seconds.'],
  ['bridge', 'Glute Bridge', 'glutes', 'bodyweight', 'r', 'Heels close to your hips. Drive up and squeeze at the top.'],
  ['ckick', 'Cable Kickback', 'glutes', 'cable', 'wr', 'Kick back and slightly out. Do not arch your lower back.'],
  ['sumo', 'Sumo Deadlift', 'glutes', 'barbell', 'wr', 'Wide stance, toes out, hands inside the knees. Push the knees out.'],
  ['calfraise', 'Standing Calf Raise', 'calves', 'machine', 'wr', 'Pause 2 seconds in the stretch, rise all the way up.'],
  ['scalf', 'Seated Calf Raise', 'calves', 'machine', 'wr', 'Slow reps, full range. Calves love time under tension.'],
  ['plank', 'Plank', 'core', 'bodyweight', 't', 'Glutes tight, ribs down, one straight line. Breathe; do not hold your breath.'],
  ['splank', 'Side Plank', 'core', 'bodyweight', 't', 'Elbow under the shoulder, hips high. Switch sides.'],
  ['hlr', 'Hanging Leg Raise', 'core', 'bodyweight', 'r', 'No swinging. Curl the pelvis up, do not just lift the legs.'],
  ['cablecrunch', 'Cable Crunch', 'core', 'cable', 'wr', 'Kneel, rope by your head. Crunch ribs toward hips.'],
  ['abwheel', 'Ab Wheel Rollout', 'core', 'other', 'r', 'Roll out as far as you can keep your back flat, then pull back.'],
  ['twist', 'Russian Twist', 'core', 'bodyweight', 'r', 'Lean back, feet up if you can. Rotate from the ribs.'],
  ['hollow', 'Hollow Hold', 'core', 'bodyweight', 't', 'Lower back pressed to the floor, arms and legs long. Shaking means working.'],
  ['deadbug', 'Dead Bug', 'core', 'bodyweight', 'r', 'Back flat. Extend opposite arm and leg slowly.'],
  ['crunch', 'Crunch', 'core', 'bodyweight', 'r', 'Short range, slow. Exhale as you curl up.'],
  ['climbers', 'Mountain Climbers', 'core', 'bodyweight', 't', 'Hips level, knees drive to the chest fast.'],
  ['kbswing', 'Kettlebell Swing', 'full', 'kettlebell', 'wr', 'Hinge, snap the hips. The bell floats; your arms do not lift it.'],
  ['clean', 'Power Clean', 'full', 'barbell', 'wr', 'Explode from the floor, catch on the shoulders. Learn it light.'],
  ['thruster', 'Thruster', 'full', 'barbell', 'wr', 'Front squat into an overhead press in one smooth drive.'],
  ['burpee', 'Burpee', 'full', 'bodyweight', 'r', 'Chest to floor, jump at the top. Steady pace beats sloppy speed.'],
  ['farmer', "Farmer's Carry", 'full', 'dumbbell', 'wt', 'Heavy weights at your sides, tall posture, short quick steps.'],
  ['wristcurl', 'Wrist Curl', 'forearms', 'dumbbell', 'wr', 'Forearms on your knees, curl with the wrists only.'],
  ['hang', 'Dead Hang', 'forearms', 'bodyweight', 't', 'Hang from a bar, shoulders active. Grip and shoulder health.'],
  ['run', 'Run', 'cardio', 'cardio', 'd', 'Easy pace you could talk at, most days. Fast days are earned.'],
  ['treadmill', 'Treadmill', 'cardio', 'cardio', 'd', 'Set a 1% incline to mimic outdoor running.'],
  ['bike', 'Cycling', 'cardio', 'cardio', 'd', 'Steady cadence. Zone 2 builds the engine.'],
  ['rower', 'Rowing Machine', 'cardio', 'cardio', 'd', 'Legs, then back, then arms. Reverse on the way in.'],
  ['walk', 'Walk', 'cardio', 'cardio', 'd', 'Brisk walk. The most underrated training there is.'],
  ['swim', 'Swim', 'cardio', 'cardio', 'd', 'Long strokes, steady breathing.'],
  ['rope', 'Jump Rope', 'cardio', 'cardio', 't', 'Small hops, wrists turn the rope. Stay light on your feet.'],
  ['stairs', 'Stair Climber', 'cardio', 'cardio', 't', 'Do not lean on the rails. Let the legs work.'],
].map(([id, n, m, e, t, c]) => ({ id, n, m, e, t, c }));
const EXMAP = Object.fromEntries(EXLIB.map(x => [x.id, x]));
const exById = id => EXMAP[id] || (typeof S !== 'undefined' && S && S.customEx.find(x => x.id === id)) || { id, n: 'Removed exercise', m: 'full', e: 'other', t: 'wr', c: '' };
const allEx = () => EXLIB.concat(S.customEx || []);
function exByName(name) { const k = String(name).toLowerCase().replace(/[^a-z]/g, ''); return EXLIB.find(x => x.n.toLowerCase().replace(/[^a-z]/g, '') === k) || EXLIB.find(x => k && x.n.toLowerCase().replace(/[^a-z]/g, '').startsWith(k)); }

/* starter programs: copy into My Workouts or start as-is */
const PROGRAMS = [
  { id: 'p-push', name: 'Push', tag: 'Push · Pull · Legs', ex: [['bench', 4, 6], ['ohp', 3, 8], ['incdb', 3, 10], ['latraise', 3, 14], ['pushdown', 3, 12], ['ohext', 2, 12]] },
  { id: 'p-pull', name: 'Pull', tag: 'Push · Pull · Legs', ex: [['deadlift', 3, 5], ['pullup', 3, 8], ['bbrow', 3, 8], ['facepull', 3, 15], ['bbcurl', 3, 10], ['hammer', 2, 12]] },
  { id: 'p-legs', name: 'Legs', tag: 'Push · Pull · Legs', ex: [['squat', 4, 6], ['rdl', 3, 8], ['legpress', 3, 10], ['legcurl', 3, 12], ['calfraise', 4, 12], ['plank', 3, 60]] },
  { id: 'p-upper', name: 'Upper', tag: 'Upper · Lower', ex: [['bench', 4, 8], ['bbrow', 4, 8], ['dbpress', 3, 10], ['latpull', 3, 10], ['dbcurl', 3, 12], ['pushdown', 3, 12]] },
  { id: 'p-lower', name: 'Lower', tag: 'Upper · Lower', ex: [['squat', 4, 8], ['rdl', 3, 10], ['bulgarian', 3, 10], ['legcurl', 3, 12], ['calfraise', 3, 15], ['hlr', 3, 12]] },
  { id: 'p-full', name: 'Full Body', tag: '3 days a week', ex: [['squat', 3, 8], ['bench', 3, 8], ['dbrow', 3, 10], ['ohp', 2, 10], ['rdl', 2, 10], ['plank', 3, 45]] },
  { id: 'p-home-a', name: 'Home A', tag: 'No equipment', ex: [['pushup', 4, 12], ['pikepush', 3, 8], ['bwsquat', 4, 20], ['bulgarian', 3, 10], ['bridge', 3, 15], ['hollow', 3, 30]] },
  { id: 'p-home-b', name: 'Home B', tag: 'Pull-up bar', ex: [['pullup', 4, 6], ['invrow', 3, 10], ['diamond', 3, 10], ['lunge', 3, 12], ['nordic', 3, 5], ['plank', 3, 60]] },
  { id: 'p-cond', name: 'Conditioning', tag: 'Engine', ex: [['kbswing', 5, 15], ['burpee', 4, 10], ['climbers', 4, 40], ['rope', 4, 60], ['farmer', 3, 40]] },
];
/* program -> a template-shaped object (targets in the right fields) */
function programTpl(p) {
  return {
    id: p.id, name: p.name, preset: 1, notes: '',
    ex: p.ex.map(([id, sets, val]) => {
      const t = exById(id).t;
      return { id, rest: t === 'd' ? 0 : (val <= 6 ? 150 : val <= 10 ? 105 : 75), note: '', sets: Array.from({ length: sets }, () => targetFor(t, val)) };
    }),
  };
}
function targetFor(t, val) {
  const s = { k: 'n' };
  if (t === 'wr' || t === 'r') s.r = val;
  if (t === 't' || t === 'wt') s.t = val;
  if (t === 'd') { s.d = null; s.t = null; }
  return s;
}
/* columns per log type: [field, header] */
function cols(t) {
  return {
    wr: [['w', () => U.wu()], ['r', () => 'Reps']],
    r: [['r', () => 'Reps']],
    t: [['t', () => 'Time']],
    d: [['d', () => U.du()], ['t', () => 'Time']],
    wt: [['w', () => U.wu()], ['t', () => 'Time']],
  }[t] || [['w', () => U.wu()], ['r', () => 'Reps']];
}
/* value display / parse per field (storage metric, seconds) */
function fieldShow(f, v) { if (v == null || v === '') return ''; if (f === 'w') return trimNum(U.w(v)); if (f === 'd') return trimNum(U.d(v), 2); if (f === 't') return clock(v); return String(v); }
function fieldParse(f, raw) { if (raw == null || String(raw).trim() === '') return null; if (f === 't') return parseClock(raw); const n = num(raw); if (n == null) return null; if (f === 'w') return U.wIn(n); if (f === 'd') return U.dIn(n); return Math.round(n); }
const fieldMode = f => f === 'r' || f === 't' ? 'numeric' : 'decimal';
/* one-line description of a set */
function setText(t, s) {
  const w = s.w != null ? U.wf(s.w, false) : '', r = s.r, tm = s.t != null ? clock(s.t) : '', d = s.d != null ? U.df(s.d) : '';
  if (t === 'wr') return (w ? w + ' × ' : '') + (r != null ? r : '—');
  if (t === 'r') return r != null ? r + ' reps' : '—';
  if (t === 't') return tm || '—';
  if (t === 'wt') return (w ? w + ' ' + U.wu() + ' · ' : '') + (tm || '—');
  if (t === 'd') return [d, tm].filter(Boolean).join(' · ') || '—';
  return '—';
}
/* strength maths */
const e1rm = (w, r) => (!w || !r) ? 0 : r === 1 ? w : w * (1 + r / 30);
function setScore(t, s) { // what "better" means for PRs and best sets
  if (t === 'wr') return e1rm(s.w || 0, s.r || 0);
  if (t === 'r') return s.r || 0;
  if (t === 't') return s.t || 0;
  if (t === 'wt') return (s.w || 0) * 1000 + (s.t || 0);
  if (t === 'd') return s.d || 0;
  return 0;
}
const scoreLabel = t => ({ wr: 'Est. 1RM', r: 'Most reps', t: 'Longest hold', wt: 'Heaviest carry', d: 'Longest distance' }[t] || 'Best');
function scoreShow(t, v) { if (t === 'wr') return U.wf(v); if (t === 'r') return fmt(v) + ' reps'; if (t === 't') return clock(v); if (t === 'd') return U.df(v); if (t === 'wt') return U.wf(Math.floor(v / 1000)); return fmt(v); }

/* ============================================================
   HOW-TO VIDEOS — one short form demo per library exercise, played
   in the exercise's page (youtube-nocookie, only once tapped).
   id -> 'videoId' (wide) or 'videoId|v' (an upright Short).
   Every id was checked with YouTube's oEmbed (exists, can be embedded).
   ============================================================ */
const DEMOS = {
  bench: 'rT7DgCr-3pg',       // ScottHermanFitness
  incbench: 'jPLdzuHckI8',    // Buff Dudes Workouts
  dbbench: 'VmB1G1K7v94',     // ScottHermanFitness
  incdb: '8iPEnn-ltC8',       // ScottHermanFitness
  decbench: 'LfyQBUKR8SE',    // ScottHermanFitness
  dbfly: 'eozdVDA78K0',       // ScottHermanFitness
  cablefly: 'taI4XduLpTk',    // LIVESTRONG
  chestpress: 'xUm0BiZCWlQ',  // ScottHermanFitness
  pecdeck: 'hZ0CGRaKwbQ',     // Hammer Fitness
  pushup: 'WDIpL0pjun0',      // National Academy of Sports Medicine (NASM)
  dipchest: 'dX_nSOOJIsE',    // Howcast
  deadlift: '8np3vKDBJfc|v',  // Jeremy Ethier
  bbrow: 'HamNqVyElPc|v',     // Bodybuilding.com
  pendlay: 'h4nkoayPFWw',     // Buff Dudes
  pullup: 'eGo4IYlbE5g',      // Calisthenicmovement
  chinup: 'brhRXlOhsAM',      // Buff Dudes Workouts
  wpullup: 'HuuyDNGrCI8',     // ScottHermanFitness
  latpull: 'hnSqbBk15tw|v',   // Jeff Nippard
  cablerow: '7o2oolbmzeI',    // ScottHermanFitness
  dbrow: 'pYcpY20QaE8',       // ScottHermanFitness
  tbar: 'j3Igk5nyZE4',        // ScottHermanFitness
  csrow: 'H75im9fAUMc',       // Men's Health
  sapull: 'wcVDItawocI',      // Bodybuilding.com
  rackpull: 'aAjN8zS7Idg',    // Buff Dudes Workouts
  invrow: 'KOaCM1HMwU0',      // Renaissance Periodization
  facepull: 'eTCBSFlCJ_s',    // National Academy of Sports Medicine (NASM)
  backext: 'qtjJUWCnDyE',     // Bodybuilding.com
  ohp: 'F3QY5vMz_6I',         // Buff Dudes
  dbpress: 'lfb3ffbrd4Q',     // Buff Dudes Workouts
  arnold: '3ml7BH7mNwQ',      // Men's Health
  latraise: '3VcKaXpzqRo',    // ScottHermanFitness
  clatraise: 'qitQHqNZbeM',   // Colossus Fitness
  frontraise: '-t7fuZ0KhDA',  // ScottHermanFitness
  reardelt: '0GSu6Z-Oj7U',    // BowFlex
  uprow: 'amCU-ziHITM',       // ScottHermanFitness
  shpress: '3R14MnZbcpw',     // Colossus Fitness
  pikepush: 'x7_I5SUAd00',    // LivestrongWoman
  hspu: 'PDKmh0OJ6Ic',        // FitnessFAQs
  bbcurl: 'dDI8ClxRS04',      // Bodybuilding.com
  dbcurl: 'ykJmrZ5v0Oo',      // Howcast
  hammer: 'zC3nLlEvin4',      // ScottHermanFitness
  inccurl: 'soxrZlIl35U',     // ScottHermanFitness
  preacher: 'fIWP-FRFNU0',    // KAGED
  cablecurl: '5z4y7QRTx1w',   // Physique Development
  conccurl: 'Jvj2wV0vOYU',    // ScottHermanFitness
  cgbench: 'nEF0bv2FW94',     // ScottHermanFitness
  skull: 'd_KZxkY_0cM',       // ScottHermanFitness
  pushdown: '2-LAMcpzODU',    // ScottHermanFitness
  ohext: '-Vyt2QdsR7E',       // ScottHermanFitness
  dips: '6MwtkyNC2ZY',        // Muscle & Strength
  diamond: '1KKU5_p7oH8',     // EvolveYou
  kickback: '6SS6K3lAwZ8',    // ScottHermanFitness
  squat: '-bJIpOq-LWk',       // National Academy of Sports Medicine (NASM)
  fsquat: 'tCS4p5lS5rk',      // Runna
  goblet: 'MeIiIdhvXT4',      // ScottHermanFitness
  legpress: 'IZxyjW7MPJQ',    // ScottHermanFitness
  hack: '0tn5K9NlCfo',        // Bodybuilding.com
  legext: 'YyvSfVjQeL0',      // ScottHermanFitness
  bulgarian: '9p5e2BSvoLs|v', // Bodybuilding.com
  lunge: 'Pbmj6xPo-Hw',       // Buff Dudes Workouts
  stepup: 'vOiHvzj5XhA',      // Runna
  bwsquat: 'm0GcZ24pK6k',     // Bupa Health
  pistol: 'NTf8YRWfOHY',      // Simonster Strength
  wallsit: 'y-wV4Venusw',     // ScottHermanFitness
  rdl: '7j-2w4-P14I',         // Nuffield Health
  dbrdl: 'FQKfr1YDhEk',       // ScottHermanFitness
  legcurl: '1Tq3QdYUuHs',     // ScottHermanFitness
  nordic: '3-4pKUhkzoQ',      // Movement Project PT
  goodmorning: '0Syp9iyINZ4', // Runna
  hipthrust: 'SEdqd1n0cvg',   // ScottHermanFitness
  bridge: '8bbE64NuDTU',      // ScottHermanFitness
  ckick: 'n-cgsNePyFo|v',     // Gerardi Performance
  sumo: '1ltxpKdXkG4',        // Runna
  calfraise: 'MAMzF7iZNkc',   // Bodybuilding.com
  scalf: 'ORY-ke6vcgk',       // Runna
  plank: 'pSHjTRCQxIw',       // ScottHermanFitness
  splank: 'XeN4pEZZJNI',      // Well+Good
  hlr: 'Pr1ieGZ5atk',         // ATHLEAN-X
  cablecrunch: 'ToJeyhydUxU', // Testosterone Nation
  abwheel: 'rqiTPdK1c_I',     // Mind Pump TV
  twist: 'wkD8rjkodUI',       // Howcast
  hollow: 'hf00_b2sRdc',      // Men's Health
  deadbug: 'GbSC02oU3To',     // Hinge Health
  crunch: '0t4t3IpiEao',      // Well+Good
  climbers: 'cnyTQDSE884',    // Well+Good
  kbswing: 'YSxHifyI6s8',     // Men's Health
  clean: 'ORGBFvyUwGs',       // Peak Strength
  thruster: 'L219ltL15zk',    // CrossFit
  burpee: 'G2hv_NYhM-A',      // BuiltLean
  farmer: 'Fkzk_RqlYig',      // Buff Dudes
  wristcurl: '7ac_qmBjkFI',   // LIVESTRONG
  hang: 'OT-wTpxP9uo',        // Flow Motion Fitness
  run: 'LnNse_AwPyE',         // Sunny Health & Fitness
  treadmill: 'E7sgqy7r6yc',   // Naomi Kong
  bike: 'UuOCJlwkeXA',        // Spinning
  rower: '4zWu1yuJ0_g',       // concept2usa
  walk: 'lrhkfx2sWVU',        // SIKANA English
  swim: 'Tz2aUjNFu_s',        // Brio Leisure
  rope: 'fm0WpJsWBA8',        // 12 Minute Athlete
  stairs: 'nsMRH2cEybM',      // LA Fitness
};
let DEMO_OPEN = '';
function demoOf(x) { const d = x && DEMOS[x.id]; if (!d) return null; const [id, v] = d.split('|'); return { id, tall: v === 'v' }; }
function demoCard(x) {
  const d = demoOf(x);
  if (!d) return WEB ? `<a class="btn ghost block" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.n + ' exercise proper form')}" target="_blank" rel="noopener">${ic('i-play')}Find a how-to video on YouTube</a>` : '';
  if (!WEB) return '';   // the claude.ai copy cannot show YouTube
  const live = DEMO_OPEN === x.id;
  return `<div class="card vid demo ${d.tall ? 'tall' : ''}" id="demo"><div class="over" style="padding:12px 14px 8px">Watch how</div>
    ${live ? `<div class="vid-frame"><iframe src="https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&amp;rel=0&amp;playsinline=1" title="How to do ${esc(x.n)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      : `<button class="vid-frame" data-a="demoPlay" data-v="${x.id}" aria-label="Play how to do ${esc(x.n)}"><img src="https://i.ytimg.com/vi/${d.id}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="vid-play">${ic('i-play')}</span></button>`}
    <div class="vid-meta"><div class="grow tiny t3">A short form demo from YouTube</div><a class="btn ghost sm" href="https://www.youtube.com/watch?v=${d.id}" target="_blank" rel="noopener">YouTube</a></div></div>`;
}
ACT.demoPlay = d => { DEMO_OPEN = d.v; const c = $('#demo'); if (c) c.outerHTML = demoCard(exById(d.v)); };

/* ---------- the "Watch how" dropdown on exercise cards (workout, focus mode, builder) ----------
   key = where it sits + the exercise ('s:bench'); it stays shut until tapped, and only the
   thumbnail shows until ▶ is tapped, so nothing loads from YouTube unless asked. */
const DROP = { open: new Set(), play: '' };
function demoDrop(x, where) {
  if (!WEB || !x) return '';
  const key = where + ':' + x.id, open = DROP.open.has(key), d = demoOf(x);
  const head = `<button class="ddrop-t" data-a="ddToggle" data-k="${key}" aria-expanded="${open}">${ic('i-play')}<span>Watch how</span>${ic('i-down', 'ddrop-c')}</button>`;
  if (!open) return `<div class="ddrop" data-dd="${key}">${head}</div>`;
  if (!d) return `<div class="ddrop open" data-dd="${key}">${head}<a class="btn ghost sm block" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.n + ' exercise proper form')}" target="_blank" rel="noopener">Find a how-to video on YouTube</a></div>`;
  const live = DROP.play === key;
  return `<div class="ddrop open ${d.tall ? 'tall' : ''} ${live ? 'playing' : ''}" data-dd="${key}">${head}
    ${live ? `<div class="vid-frame"><iframe src="https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&amp;rel=0&amp;playsinline=1" title="How to do ${esc(x.n)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      : `<button class="vid-frame" data-a="ddPlay" data-k="${key}" aria-label="Play how to do ${esc(x.n)}"><img src="https://i.ytimg.com/vi/${d.id}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="vid-play">${ic('i-play')}</span></button>`}</div>`;
}
function ddRedraw(key) {
  const [where, id] = key.split(':'), x = exById(id);
  document.querySelectorAll(`.ddrop[data-dd="${key}"]`).forEach(el => { el.outerHTML = demoDrop(x, where); });
}
ACT.ddToggle = d => { const k = d.k; if (DROP.open.has(k)) { DROP.open.delete(k); if (DROP.play === k) DROP.play = ''; } else DROP.open.add(k); ddRedraw(k); };
ACT.ddPlay = d => { const was = DROP.play; DROP.play = d.k; if (was && was !== d.k) ddRedraw(was); ddRedraw(d.k); };
// redraw host with html but keep a playing video playing: a moved iframe normally reloads, but
// moveBefore (Chrome 133+, so Brave/Chrome on Android) moves it with its state intact
function redrawKeeping(host, html) {
  const live = DROP.play && host.querySelector('.ddrop.playing');
  if (!live || typeof host.moveBefore !== 'function') { host.innerHTML = html; return; }
  const tmp = document.createElement('template'); tmp.innerHTML = html;
  const slot = tmp.content.querySelector(`.ddrop[data-dd="${live.dataset.dd}"]`);
  if (!slot) { DROP.play = ''; host.innerHTML = html; return; }
  try {
    host.moveBefore(live, host.firstChild);
    [...host.childNodes].forEach(n => { if (n !== live) n.remove(); });
    host.append(tmp.content);               // slot is now in the page, where the video belongs
    slot.parentNode.moveBefore(live, slot); slot.remove();
  } catch (e) { host.innerHTML = html; }
}

/* ============================================================
   TRAIN — custom workouts first: templates, builder, picker,
   exercises, history, records, body
   ============================================================ */
let TSEG = LS.get('forge_tseg') || 'workouts';
const tplById = id => S.templates.find(t => t.id === id) || null;
const progById = id => { const p = PROGRAMS.find(x => x.id === id); return p ? programTpl(p) : null; };
const anyTpl = id => tplById(id) || progById(id);
function tplStats(t) {
  let sets = 0, sec = 0;
  t.ex.forEach(e => { const n = e.sets.length; sets += n; sec += n * (exById(e.id).t === 'd' ? 600 : 45) + Math.max(0, n - 1) * (e.rest || 0); });
  return { ex: t.ex.length, sets, min: Math.max(5, Math.round(sec / 60 / 5) * 5) };
}
const tplMuscles = t => [...new Set(t.ex.map(e => exById(e.id).m))].slice(0, 4).map(m => MUSCLES[m] || m);
function lastDone(tid) { const w = S.workouts.find(x => x.tplId === tid); return w ? w.start : 0; }
function suggestTpl() {
  if (!S.templates.length) return null;
  return S.templates.slice().sort((a, b) => (lastDone(a.id) || 0) - (lastDone(b.id) || 0))[0];
}
const sinceText = ts => ts ? relDay(dkey(new Date(ts))) : 'Not done yet';

SCREENS.train = {
  tab: 1,
  eyebrow: () => { const l = statLvl(S.xp.str); return `Strength level ${l.level} · ${fmt(l.cur)} / ${fmt(l.need)} XP`; },
  title: () => 'Train',
  actions: () => `<button class="ibtn" data-a="go" data-v="tools" aria-label="Timers">${ic('i-timer')}</button>`,
  render() {
    const segs = [['workouts', 'Workouts'], ['exercises', 'Exercises'], ['history', 'History'], ['body', 'Body']];
    return `<div class="seg" role="tablist">${segs.map(([k, n]) => `<button class="${TSEG === k ? 'on' : ''}" data-a="tseg" data-v="${k}" role="tab" aria-selected="${TSEG === k}">${n}</button>`).join('')}</div>
      ${({ workouts: trainWorkouts, exercises: trainExercises, history: trainHistory, body: trainBody })[TSEG]()}`;
  },
};
ACT.tseg = d => { TSEG = d.v; LS.set('forge_tseg', d.v); rerender(); };

/* ---------- workouts ---------- */
function tplCard(t) {
  const st = tplStats(t), names = t.ex.slice(0, 4), more = t.ex.length - names.length;
  return `<div class="tplcard" data-a="tplOpen" data-v="${t.id}" role="button" tabindex="0">
    <div style="display:flex;gap:12px;align-items:flex-start">
      <div style="flex:1;min-width:0"><div class="tn">${esc(t.name)}</div><div class="small t3" style="margin-top:6px">${st.ex} exercises · about ${st.min} min · ${sinceText(lastDone(t.id))}</div></div>
      <button class="play" data-a="tplStart" data-v="${t.id}" aria-label="Start ${esc(t.name)}">${ic('i-play')}</button>
    </div>
    <ul>${names.map(e => `<li><b>${e.sets.length}×</b><span>${esc(exById(e.id).n)}</span></li>`).join('')}${more > 0 ? `<li class="t3"><b></b><span>+ ${more} more</span></li>` : ''}</ul>
    <div class="chips">${tplMuscles(t).map(m => `<span class="tag">${m}</span>`).join('')}</div>
  </div>`;
}
function trainWorkouts() {
  const sug = suggestTpl();
  const live = S.live ? `<div class="card steel glow-edge" style="display:flex;align-items:center;gap:14px">
      <div style="flex:1;min-width:0"><div class="over em">In progress</div><div class="disp" style="font-size:30px;margin-top:4px">${esc(S.live.name)}</div><div class="small t3" style="margin-top:4px">${liveDone()} of ${liveTotal()} sets done</div></div>
      <button class="btn primary" data-a="sOpen">Resume</button></div>` : '';
  const start = `<div class="card steel glow-edge" style="padding:18px">
      ${embersHTML(6, 11)}
      <div class="over em">${sug ? 'Up next' : 'Start training'}</div>
      ${sug ? `<div class="disp" style="font-size:40px;margin:6px 0 4px">${esc(sug.name)}</div><div class="small t2">${tplStats(sug).ex} exercises · about ${tplStats(sug).min} min · ${sinceText(lastDone(sug.id))}</div>`
      : `<div class="disp" style="font-size:36px;margin:6px 0 4px">Your workouts</div><div class="small t2">Build a workout once, run it forever. Every set you log earns Strength XP and tracks your records.</div>`}
      <div style="display:flex;gap:10px;margin-top:16px;position:relative">
        ${sug ? `<button class="btn primary" style="flex:1" data-a="tplStart" data-v="${sug.id}">${ic('i-play')}Start</button><button class="btn ghost" data-a="startEmpty">Empty</button>`
      : `<button class="btn primary" style="flex:1" data-a="tplNew">${ic('i-plus')}Build a workout</button><button class="btn ghost" data-a="startEmpty">Quick start</button>`}
      </div></div>`;
  const mine = S.templates.length ? S.templates.map(tplCard).join('')
    : `<div class="card flat">${emptyHTML('i-layers', 'No workouts of your own yet', 'Pick exercises, set your sets, reps and rest, and save it. Copy a starter program below, or paste a plan a chatbot made for you.', `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn primary sm" data-a="tplNew">${ic('i-plus')}New workout</button><button class="btn ghost sm" data-a="planOpen">${ic('i-copy')}From a chatbot</button></div>`)}</div>`;
  return `${live}${start}
    <div class="sec"><h2>My workouts</h2>${S.templates.length ? `<span style="display:flex;gap:14px"><button class="link" data-a="planOpen">From a chatbot</button><button class="link" data-a="tplNew">+ New</button></span>` : ''}</div>
    ${mine}
    <div class="sec"><h2>Starter programs</h2><span class="meta">Copy and edit</span></div>
    <div class="carousel">${PROGRAMS.map(p => { const t = programTpl(p); return `<div class="prog" data-a="tplOpen" data-v="${p.id}" role="button" tabindex="0">
      <div class="over">${esc(p.tag)}</div><div class="pn">${esc(p.name)}</div>
      <div class="small t3">${t.ex.slice(0, 3).map(e => esc(exById(e.id).n)).join(', ')}${t.ex.length > 3 ? '…' : ''}</div>
      <div style="display:flex;gap:8px;margin-top:auto"><button class="btn ghost sm" style="flex:1" data-a="tplCopy" data-v="${p.id}">${ic('i-copy')}Copy</button><button class="play" style="width:38px;height:38px" data-a="tplStart" data-v="${p.id}" aria-label="Start ${esc(p.name)}">${ic('i-play')}</button></div>
    </div>`; }).join('')}</div>`;
}
ACT.tplOpen = d => {
  const t = anyTpl(d.v); if (!t) return;
  const st = tplStats(t);
  sheet(`<div class="shead"><div><div class="over em">${t.preset ? 'Starter program' : 'Your workout'}</div><h3 style="margin-top:6px">${esc(t.name)}</h3><div class="small t3" style="margin-top:6px">${st.ex} exercises · ${st.sets} sets · about ${st.min} min</div></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    ${t.notes ? `<div class="starter">${esc(t.notes)}</div>` : ''}
    <div class="list">${t.ex.map(e => { const x = exById(e.id); return `<button class="row press" data-a="exInfo" data-v="${x.id}"><div class="ic">${ic(x.t === 'd' ? 'i-run' : x.t === 't' ? 'i-timer' : 'i-dumbbell')}</div><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${tplSetLine(x.t, e)}</div></div>${ic('i-chev', 'chev')}</button>`; }).join('')}</div>
    <button class="btn primary block lg" data-a="tplStart" data-v="${t.id}">${ic('i-play')}Start workout</button>
    ${t.preset ? `<button class="btn ghost block" data-a="tplCopy" data-v="${t.id}">${ic('i-copy')}Copy to my workouts</button>`
      : `<div class="grid3"><button class="btn ghost sm" data-a="tplEdit" data-v="${t.id}">${ic('i-edit')}Edit</button><button class="btn ghost sm" data-a="tplDup" data-v="${t.id}">${ic('i-copy')}Copy</button><button class="btn danger sm" data-a="tplDel" data-v="${t.id}">${ic('i-trash')}Delete</button></div>`}`);
};
function tplSetLine(t, e) {
  const s0 = e.sets[0] || {}, n = e.sets.length;
  const tgt = t === 'wr' || t === 'r' ? (s0.r ? `${n} × ${s0.r}${s0.w ? ' @ ' + U.wf(s0.w) : ''}` : `${n} sets`) : t === 't' || t === 'wt' ? `${n} × ${s0.t ? clock(s0.t) : '—'}` : `${n} × ${s0.d ? U.df(s0.d) : 'distance'}`;
  return `${tgt}${e.rest ? ' · ' + clock(e.rest) + ' rest' : ''} · ${MUSCLES[exById(e.id).m] || ''}`;
}
ACT.tplStart = d => { closeSheets(); startWorkout(d.v); };
ACT.startEmpty = () => { closeSheets(); startWorkout(null); };
ACT.tplCopy = d => {
  const t = anyTpl(d.v); if (!t) return;
  const c = JSON.parse(JSON.stringify(t)); c.id = uid('t'); delete c.preset; c.created = Date.now();
  if (tplById(d.v)) c.name = c.name + ' (copy)';
  S.templates.unshift(c); save(); closeSheets(); checkAch();
  toast(`${c.name} added to My workouts`, null, { icon: 'i-layers', action: 'tplEdit', arg: c.id, label: 'Edit' });
  TSEG = 'workouts'; if (CUR === 'train') rerender();
};
ACT.tplDup = d => ACT.tplCopy(d);
ACT.tplDel = (d, el) => {
  if (!el.dataset.sure) { el.dataset.sure = 1; el.innerHTML = ic('i-trash') + 'Sure?'; return; }
  S.templates = S.templates.filter(t => t.id !== d.v); save(); closeSheets(); toast('Workout deleted', null, { icon: 'i-trash' }); rerender();
};

/* ---------- builder ---------- */
let DRAFT = null;
ACT.tplNew = () => { closeSheets(); if (!DRAFT || DRAFT.id) DRAFT = { id: null, name: '', notes: '', ex: [] }; openBuilder(); };
ACT.tplEdit = d => { closeSheets(); const t = tplById(d.v); if (!t) return; DRAFT = JSON.parse(JSON.stringify(t)); openBuilder(); };
function openBuilder() {
  openLayer('builder', `<div class="lhead"><button class="ibtn clear" data-a="bClose" aria-label="Close">${ic('i-x')}</button><div style="flex:1;min-width:0"><div class="over">${DRAFT.id ? 'Edit workout' : 'New workout'}</div></div><button class="btn primary sm" data-a="bSave">Save</button></div><div class="lbody" id="b-body"></div>`);
  drawBuilder(true);
}
function drawBuilder(first) {
  const b = $('#b-body'); if (!b) return; const y = b.scrollTop;
  redrawKeeping(b, `<div style="display:flex;flex-direction:column;gap:14px">
    <input class="inp big" id="b-name" placeholder="Name it: Push Day, Legs, Home…" value="${esc(DRAFT.name)}" data-i="bName" maxlength="40" autocomplete="off">
    <textarea class="inp" id="b-notes" rows="2" style="min-height:64px" placeholder="Notes (optional)" data-i="bNotes" maxlength="300">${esc(DRAFT.notes || '')}</textarea>
    ${DRAFT.ex.map(builderBlock).join('') || `<div class="card flat">${emptyHTML('i-dumbbell', 'Add your first exercise', `Search ${EXLIB.length}+ exercises or make your own.`)}</div>`}
    <button class="btn ghost block lg" data-a="bAdd">${ic('i-plus')}Add exercises</button></div>`);
  if (!first) b.scrollTop = y;
}
function builderBlock(e, i) {
  const x = exById(e.id), cs = cols(x.t);
  return `<div class="excard" id="bx-${i}">
    <div class="exh"><div class="grow"><div class="exn">${esc(x.n)}</div><div class="exm">${MUSCLES[x.m] || ''} · ${TYPES[x.t]}</div></div><button class="ibtn sm clear" data-a="bMenu" data-x="${i}" aria-label="Exercise options">${ic('i-more')}</button></div>
    ${demoDrop(x, 'b')}
    <div class="brow head"><span>Set</span>${cs.map(([, h]) => `<span>${h()}</span>`).join('')}<span></span></div>
    ${e.sets.map((s, si) => `<div class="brow"><span class="sn">${si + 1}</span>${cs.map(([f]) => `<input inputmode="${fieldMode(f)}" data-i="bSet" data-x="${i}" data-s="${si}" data-f="${f}" value="${fieldShow(f, s[f])}" placeholder="${f === 'w' || f === 'd' ? 'any' : f === 't' ? '0:45' : '—'}" aria-label="Set ${si + 1} ${f}" autocomplete="off">`).join('')}<button class="ibtn sm clear" data-a="bDelSet" data-x="${i}" data-s="${si}" aria-label="Remove set">${ic('i-x')}</button></div>`).join('')}
    <div style="display:flex;gap:8px;align-items:center;margin-top:4px">
      <button class="addset" style="flex:1;margin:0" data-a="bAddSet" data-x="${i}">${ic('i-plus')}Add set</button>
      <span class="lbl" style="flex:none">Rest</span><div class="stepper" aria-label="Rest time"><button data-a="bRest" data-x="${i}" data-v="-15" aria-label="Less rest">−</button><b class="n" style="font-size:17px;min-width:62px">${e.rest ? clock(e.rest) : 'No rest'}</b><button data-a="bRest" data-x="${i}" data-v="15" aria-label="More rest">+</button></div>
    </div></div>`;
}
INP.bName = v => { DRAFT.name = v; };
INP.bNotes = v => { DRAFT.notes = v; };
INP.bSet = (v, d) => { const s = DRAFT.ex[+d.x].sets[+d.s]; s[d.f] = fieldParse(d.f, v); };
ACT.bAddSet = d => { const e = DRAFT.ex[+d.x], last = e.sets[e.sets.length - 1]; e.sets.push(last ? Object.assign({}, last) : targetFor(exById(e.id).t, 8)); drawBuilder(); };
ACT.bDelSet = d => { const e = DRAFT.ex[+d.x]; e.sets.splice(+d.s, 1); if (!e.sets.length) DRAFT.ex.splice(+d.x, 1); drawBuilder(); };
ACT.bRest = d => { const e = DRAFT.ex[+d.x]; e.rest = clamp((e.rest || 0) + (+d.v), 0, 600); drawBuilder(); };
ACT.bAdd = () => openPicker({ title: 'Add exercises', onDone: ids => { ids.forEach(id => { const t = exById(id).t; DRAFT.ex.push({ id, rest: t === 'd' ? 0 : S.set.rest || 90, note: '', sets: Array.from({ length: t === 'd' ? 1 : 3 }, () => targetFor(t, t === 't' || t === 'wt' ? 45 : 8)) }); }); drawBuilder(); setTimeout(() => { const b = $('#b-body'); if (b) b.scrollTop = b.scrollHeight; }, 50); } });
ACT.bMenu = d => {
  const i = +d.x, e = DRAFT.ex[i];
  sheet(`<div class="shead"><div><h3>${esc(exById(e.id).n)}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="list">
      ${i > 0 ? `<button class="row press" data-a="bMove" data-x="${i}" data-v="-1"><div class="ic">${ic('i-arr-up')}</div><div class="grow t">Move up</div></button>` : ''}
      ${i < DRAFT.ex.length - 1 ? `<button class="row press" data-a="bMove" data-x="${i}" data-v="1"><div class="ic">${ic('i-arr-down')}</div><div class="grow t">Move down</div></button>` : ''}
      <button class="row press" data-a="bSwap" data-x="${i}"><div class="ic">${ic('i-swap')}</div><div class="grow t">Replace exercise</div></button>
      <button class="row press" data-a="exInfo" data-v="${e.id}"><div class="ic">${ic('i-chart')}</div><div class="grow t">History and records</div></button>
      <button class="row press" data-a="bRemove" data-x="${i}"><div class="ic">${ic('i-trash')}</div><div class="grow t" style="color:var(--bad)">Remove from workout</div></button>
    </div>`);
};
ACT.bMove = d => { const i = +d.x, j = i + (+d.v); [DRAFT.ex[i], DRAFT.ex[j]] = [DRAFT.ex[j], DRAFT.ex[i]]; closeTopSheet(); drawBuilder(); };
ACT.bRemove = d => { DRAFT.ex.splice(+d.x, 1); closeTopSheet(); drawBuilder(); };
ACT.bSwap = d => { const i = +d.x; closeTopSheet(); openPicker({ title: 'Replace with', single: true, onDone: ([id]) => { const t = exById(id).t; DRAFT.ex[i].id = id; DRAFT.ex[i].sets = DRAFT.ex[i].sets.map(() => targetFor(t, t === 't' || t === 'wt' ? 45 : 8)); drawBuilder(); } }); };
ACT.bClose = () => { closeLayer(); if (DRAFT && !DRAFT.id && (DRAFT.name || DRAFT.ex.length)) toast('Draft kept. Tap New workout to carry on.', null, { icon: 'i-edit' }); else DRAFT = null; };
ACT.bSave = () => {
  const name = (DRAFT.name || '').trim();
  if (!name) { const n = $('#b-name'); n.classList.add('shake'); n.focus(); setTimeout(() => n.classList.remove('shake'), 450); toast('Give the workout a name', null, { icon: 'i-edit' }); return; }
  if (!DRAFT.ex.length) { toast('Add at least one exercise', null, { icon: 'i-dumbbell' }); return; }
  DRAFT.name = name;
  const exists = tplById(DRAFT.id);
  if (exists) Object.assign(exists, DRAFT, { updated: Date.now() });
  else { DRAFT.id = uid('t'); DRAFT.created = Date.now(); S.templates.unshift(DRAFT); }
  const saved = DRAFT; DRAFT = null; save(); closeLayer(); checkAch();
  snd('quest'); toast(`${saved.name} saved`, null, { icon: 'i-layers', action: 'tplStart', arg: saved.id, label: 'Start' });
  TSEG = 'workouts'; if (CUR === 'train') rerender(); else if (CUR === 'home') rerender();
};

/* ---------- exercise picker ---------- */
let PICK = null;
function openPicker(o) {
  PICK = Object.assign({ sel: [], q: '', m: 'all' }, o);
  sheet(`<div class="shead"><div><h3>${esc(o.title || 'Exercises')}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <input class="inp" id="pk-q" type="search" placeholder="Search ${allEx().length} exercises" data-i="pkQ" autocomplete="off" enterkeyhint="search">
    <div class="chips scroll" id="pk-m">${pickChips()}</div>
    <div id="pk-list"></div>
    <div style="position:sticky;bottom:0;padding-top:8px;background:linear-gradient(180deg,transparent,#101016 30%)" ${o.single ? 'hidden' : ''}><button class="btn primary block" id="pk-go" data-a="pkDone" disabled>Add exercises</button></div>`);
  drawPick();
}
const pickChips = () => [['all', 'All'], ['recent', 'Recent'], ...Object.entries(MUSCLES)].map(([k, n]) => `<button class="chip sm ${PICK.m === k ? 'on' : ''}" data-a="pkM" data-v="${k}">${n}</button>`).join('');
function usedRecently() { const seen = []; for (const w of S.workouts) for (const e of (w.ex || [])) if (!seen.includes(e.id)) seen.push(e.id); return seen; }
function drawPick() {
  const q = PICK.q.trim().toLowerCase(), rec = usedRecently();
  let list = allEx();
  if (PICK.m === 'recent') list = rec.map(exById).filter(x => x.n !== 'Removed exercise');
  else if (PICK.m !== 'all') list = list.filter(x => x.m === PICK.m);
  if (q) list = list.filter(x => (x.n + ' ' + (MUSCLES[x.m] || '') + ' ' + (EQUIP[x.e] || '')).toLowerCase().includes(q));
  if (PICK.m === 'all' && !q) list = list.slice().sort((a, b) => a.n.localeCompare(b.n));
  const exact = q && allEx().some(x => x.n.toLowerCase() === q);
  const create = q && !exact ? `<button class="row press" data-a="cxNew" data-v="${esc(PICK.q.trim())}"><div class="ic em">${ic('i-plus')}</div><div class="grow"><div class="t">Create “${esc(PICK.q.trim())}”</div><div class="s">Your own exercise</div></div></button>` : '';
  $('#pk-list').innerHTML = `<div class="list">${create}${list.map(x => { const on = PICK.sel.includes(x.id);
    return `<button class="row press" data-a="pkTog" data-v="${x.id}" aria-pressed="${on}"><div class="ic ${on ? 'em' : ''}">${ic(on ? 'i-check' : x.t === 'd' ? 'i-run' : x.t === 't' ? 'i-timer' : 'i-dumbbell')}</div><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${MUSCLES[x.m] || ''} · ${EQUIP[x.e] || ''}${x.id.startsWith('cx') ? ' · yours' : ''}</div></div>${on ? `<span class="tag em">Added</span>` : ''}</button>`; }).join('') || (create ? '' : `<div class="empty"><p>No exercises match. Try another word.</p></div>`)}</div>
    <button class="btn quiet block" data-a="cxNew" data-v="" style="margin-top:6px">${ic('i-plus')}Create your own exercise</button>`;
  const go = $('#pk-go'); if (go) { go.disabled = !PICK.sel.length; go.textContent = PICK.sel.length ? `Add ${plural(PICK.sel.length, 'exercise')}` : 'Add exercises'; }
}
INP.pkQ = v => { PICK.q = v; drawPick(); };
ACT.pkM = d => { PICK.m = d.v; $('#pk-m').innerHTML = pickChips(); drawPick(); };
ACT.pkTog = d => {
  if (PICK.single) { const f = PICK.onDone; closeTopSheet(); f([d.v]); return; }
  const i = PICK.sel.indexOf(d.v); if (i >= 0) PICK.sel.splice(i, 1); else PICK.sel.push(d.v); snd('tap'); drawPick();
};
ACT.pkDone = () => { const ids = PICK.sel.slice(), f = PICK.onDone; closeTopSheet(); if (ids.length) f(ids); };

/* ---------- custom exercises ---------- */
let CX = null;
ACT.cxNew = d => { CX = { id: null, n: d.v || '', m: PICK && PICK.m && MUSCLES[PICK.m] ? PICK.m : 'chest', e: 'dumbbell', t: 'wr', c: '' }; cxSheet(); };
ACT.cxEdit = d => { const x = S.customEx.find(e => e.id === d.v); if (!x) return; CX = Object.assign({}, x); cxSheet(); };
function cxSheet() {
  const chipsOf = (obj, key) => Object.entries(obj).map(([k, n]) => `<button class="chip sm ${CX[key] === k ? 'on' : ''}" data-a="cxSet" data-k="${key}" data-v="${k}">${n}</button>`).join('');
  const html = `<div class="shead"><div><div class="over em">${CX.id ? 'Edit exercise' : 'Your own exercise'}</div><h3 style="margin-top:6px">${CX.id ? esc(CX.n) : 'New exercise'}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="field"><label for="cx-n">Name</label><input class="inp" id="cx-n" value="${esc(CX.n)}" data-i="cxN" placeholder="Zercher squat" maxlength="40" autocomplete="off"></div>
    <div class="field"><label>Main muscle</label><div class="chips">${chipsOf(MUSCLES, 'm')}</div></div>
    <div class="field"><label>Equipment</label><div class="chips">${chipsOf(EQUIP, 'e')}</div></div>
    <div class="field"><label>Log it as</label><div class="chips">${chipsOf(TYPES, 't')}</div></div>
    <div class="field"><label for="cx-c">Form cue (optional)</label><textarea class="inp" id="cx-c" rows="2" style="min-height:70px" data-i="cxC" placeholder="What to remember on every rep" maxlength="200">${esc(CX.c)}</textarea></div>
    <button class="btn primary block lg" data-a="cxSave">${CX.id ? 'Save changes' : 'Create exercise'}</button>
    ${CX.id ? `<button class="btn danger block" data-a="cxDel">${ic('i-trash')}Delete exercise</button>` : ''}`;
  if (SHEETS.length && SHEETS[SHEETS.length - 1].o.cx) setSheet(html); else sheet(html, { cx: 1, focus: CX.n ? null : '#cx-n' });
}
INP.cxN = v => { CX.n = v; };
INP.cxC = v => { CX.c = v; };
ACT.cxSet = d => { CX.n = ($('#cx-n') || {}).value ?? CX.n; CX.c = ($('#cx-c') || {}).value ?? CX.c; CX[d.k] = d.v; cxSheet(); };
ACT.cxSave = () => {
  const n = (CX.n || '').trim();
  if (!n) { toast('Name the exercise first', null, { icon: 'i-edit' }); return; }
  if (!CX.id && allEx().some(x => x.n.toLowerCase() === n.toLowerCase())) { toast(`“${n}” already exists`, null, { icon: 'i-info' }); return; }
  CX.n = n;
  if (CX.id) Object.assign(S.customEx.find(x => x.id === CX.id), CX);
  else { CX.id = uid('cx'); S.customEx.push(Object.assign({}, CX)); if (PICK && !PICK.single && SHEETS.length > 1) PICK.sel.push(CX.id); }
  const id = CX.id; save(); closeTopSheet();
  toast(`${n} saved`, null, { icon: 'i-dumbbell' });
  if ($('#pk-list')) { PICK.q = ''; const q = $('#pk-q'); if (q) q.value = ''; if (PICK.single) { const f = PICK.onDone; closeTopSheet(); f([id]); } else drawPick(); }
  else if (CUR === 'train') rerender();
};
ACT.cxDel = (d, el) => {
  if (!el.dataset.sure) { el.dataset.sure = 1; el.innerHTML = ic('i-trash') + 'Tap again to delete'; return; }
  const id = CX.id;
  S.customEx = S.customEx.filter(x => x.id !== id);
  S.templates.forEach(t => { t.ex = t.ex.filter(e => e.id !== id); });
  save(); closeSheets(); toast('Exercise deleted', null, { icon: 'i-trash' }); rerender();
};

/* ---------- records ---------- */
function prevSets(exId, skipId) {
  for (const w of S.workouts) { if (w.id === skipId) continue; const e = (w.ex || []).find(x => x.id === exId); if (e && e.sets.length) return e.sets; }
  return null;
}
function exHistory(exId) {
  const t = exById(exId).t, out = [];
  for (const w of S.workouts) { const e = (w.ex || []).find(x => x.id === exId); if (!e) continue; const work = e.sets.filter(s => s.k !== 'w'); if (!work.length) continue;
    let best = work[0]; for (const s of work) if (setScore(t, s) > setScore(t, best)) best = s;
    out.push({ w, sets: e.sets, best, score: setScore(t, best), vol: t === 'wr' ? sum(work, s => (s.w || 0) * (s.r || 0)) : 0 }); }
  return out; // newest first
}
function rebuildPRs() {
  S.prs = {};
  S.workouts.slice().reverse().forEach(w => (w.ex || []).forEach(e => notePR(e, w)));
}
function notePR(e, w) {
  const t = exById(e.id).t; const r = S.prs[e.id] || (S.prs[e.id] = { best: 0, at: 0, wMax: 0 });
  for (const s of e.sets) { if (s.k === 'w') continue; const v = setScore(t, s); if (v > r.best) { r.best = v; r.at = w.end || w.start; r.set = { w: s.w, r: s.r, t: s.t, d: s.d }; } if ((s.w || 0) > r.wMax) r.wMax = s.w || 0; }
}

/* ---------- exercises tab ---------- */
let EXQ = '', EXM = 'all';
function trainExercises() {
  return `<input class="inp" type="search" id="ex-q" placeholder="Search exercises" value="${esc(EXQ)}" data-i="exQ" autocomplete="off">
    <div class="chips scroll">${[['all', 'All'], ['mine', 'Yours'], ...Object.entries(MUSCLES)].map(([k, n]) => `<button class="chip sm ${EXM === k ? 'on' : ''}" data-a="exM" data-v="${k}">${n}</button>`).join('')}</div>
    <div id="ex-list">${exList()}</div>
    <button class="btn ghost block" data-a="cxNew" data-v="">${ic('i-plus')}Create your own exercise</button>`;
}
function exList() {
  const q = EXQ.trim().toLowerCase();
  let list = EXM === 'mine' ? S.customEx.slice() : allEx();
  if (EXM !== 'all' && EXM !== 'mine') list = list.filter(x => x.m === EXM);
  if (q) list = list.filter(x => (x.n + ' ' + (MUSCLES[x.m] || '') + ' ' + (EQUIP[x.e] || '')).toLowerCase().includes(q));
  const used = new Set(usedRecently());
  list = list.slice().sort((a, b) => (used.has(b.id) - used.has(a.id)) || a.n.localeCompare(b.n));
  if (!list.length) return `<div class="card flat">${emptyHTML('i-search', EXM === 'mine' ? 'No exercises of your own yet' : 'Nothing matches', EXM === 'mine' ? 'Create one below; it works everywhere the built-in ones do.' : 'Try a different word, or create it.')}</div>`;
  return `<div class="list">${list.map(x => { const r = S.prs[x.id];
    return `<button class="row press" data-a="exInfo" data-v="${x.id}"><div class="ic ${r ? 'em' : ''}">${ic(x.t === 'd' ? 'i-run' : x.t === 't' ? 'i-timer' : 'i-dumbbell')}</div><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${MUSCLES[x.m] || ''} · ${EQUIP[x.e] || ''}${x.id.startsWith('cx') ? ' · yours' : ''}</div></div><div class="end">${r && r.best ? `<span class="n" style="color:var(--fg-2);font-weight:650">${scoreShow(x.t, r.best)}</span>` : ''}${ic('i-chev', 'chev')}</div></button>`; }).join('')}</div>`;
}
INP.exQ = v => { EXQ = v; $('#ex-list').innerHTML = exList(); };
ACT.exM = d => { EXM = d.v; rerender(); };
ACT.exInfo = d => {
  const x = exById(d.v), h = exHistory(d.v), r = S.prs[d.v], t = x.t;
  const pts = h.slice(0, 24).reverse().map(e => ({ x: e.w.start, y: t === 'wr' ? U.w(e.score) : t === 'd' ? U.d(e.score) : e.score, l: niceDate(dkey(new Date(e.w.start))) }));
  const yf = t === 'wr' ? v => trimNum(v) : t === 't' ? v => clock(v) : t === 'd' ? v => trimNum(v, 1) : v => fmt(v);
  sheet(`<div class="shead"><div><div class="over em">${MUSCLES[x.m] || ''} · ${EQUIP[x.e] || ''}</div><h3 style="margin-top:6px">${esc(x.n)}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    ${(DEMO_OPEN = '', demoCard(x))}
    ${x.c ? `<div class="starter">${esc(x.c)}</div>` : ''}
    <div class="grid2">${tile(scoreLabel(t), r && r.best ? scoreShow(t, r.best) : '—')}${tile(t === 'wr' || t === 'wt' ? 'Heaviest' : 'Sessions', t === 'wr' || t === 'wt' ? (r && r.wMax ? U.wf(r.wMax) : '—') : h.length)}
      ${tile('Best set', r && r.set ? esc(setText(t, r.set)) : '—')}${tile(t === 'wr' ? 'Total volume' : 'Sessions', t === 'wr' ? U.big(sum(h, e => e.vol)) : h.length)}</div>
    <div class="card flat"><div class="over" style="margin-bottom:8px">${scoreLabel(t)} over time${t === 'wr' ? ' (' + U.wu() + ')' : t === 'd' ? ' (' + U.du() + ')' : ''}</div>${lineChart({ pts, yf, id: 'exc', label: x.n + ' progress' })}</div>
    ${h.length ? `<div class="sec" style="margin-top:0"><h2>Recent</h2></div><div class="list">${h.slice(0, 8).map(e => `<div class="row"><div class="grow"><div class="t">${esc(niceDate(dkey(new Date(e.w.start)), { weekday: 'short', month: 'short', day: 'numeric' }))}</div><div class="s">${e.sets.map(s => esc(setText(t, s))).join(' · ')}</div></div></div>`).join('')}</div>`
      : `<div class="hr-note">No sets logged yet. Your history and records show up here after your first workout with it.</div>`}
    ${x.id.startsWith('cx') ? `<button class="btn ghost block" data-a="cxEdit" data-v="${x.id}">${ic('i-edit')}Edit exercise</button>` : ''}`);
};

/* ---------- history ---------- */
function weekBack(ts, i) { const d = new Date(ts); d.setDate(d.getDate() - i * 7); d.setHours(0, 0, 0, 0); return +d; }
function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return +d; }
function trainHistory() {
  const ws = S.workouts;
  if (!ws.length) return `<div class="card flat">${emptyHTML('i-history', 'No workouts yet', 'Finish your first workout and it lands here with every set, your volume and any records.', `<button class="btn primary sm" data-a="tseg" data-v="workouts">${ic('i-play')}Start one</button>`)}</div>`;
  const now = weekStart(Date.now()), weeks = [];
  for (let i = 9; i >= 0; i--) { const s = weekBack(now, i); const inW = ws.filter(w => weekStart(w.start) === s); weeks.push({ v: U.w(sum(inW, w => w.vol)), n: inW.length, l: new Date(s).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }), full: `Week of ${new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${plural(inW.length, 'workout')}`, hl: i === 0 }); }
  const thisW = ws.filter(w => weekStart(w.start) === now);
  let lastMonth = '', rows = '';
  for (const w of ws.slice(0, 80)) {
    const d = new Date(w.start), mo = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    if (mo !== lastMonth) { rows += `${lastMonth ? '</div>' : ''}<div class="sec"><h2>${esc(mo)}</h2></div><div class="list">`; lastMonth = mo; }
    rows += `<button class="row press" data-a="wOpen" data-v="${w.id}"><div class="ic" style="flex-direction:column;gap:0;line-height:1"><b class="disp n" style="font-size:19px">${d.getDate()}</b><span style="font-size:9px;font-weight:800;color:var(--fg-3);letter-spacing:.08em">${d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</span></div>
      <div class="grow"><div class="t">${esc(w.name)}</div><div class="s">${w.legacy ? 'Logged in Forge 3' : durWords(w.end - w.start)} · ${plural(w.sets, 'set')}${w.vol ? ' · ' + U.big(w.vol) : ''}</div></div>
      <div class="end">${(w.prs || []).length ? `<span class="tag gd">${ic('i-star-f')}${w.prs.length} PR</span>` : ''}${ic('i-chev', 'chev')}</div></button>`;
  }
  return `<div class="grid3">${tile('This week', thisW.length, thisW.length === 1 ? 'workout' : 'workouts')}${tile('Volume', U.big(sum(thisW, w => w.vol)).replace(' ' + U.wu(), ''), U.wu())}${tile('All time', S.life.workouts)}</div>
    <div class="card flat"><div class="over" style="margin-bottom:6px">Weekly volume (${U.wu()})</div>${barChart({ vals: weeks, yf: v => fmt(v) + ' ' + U.wu(), every: 3, label: 'Weekly training volume' })}</div>
    ${rows}</div>`;
}
ACT.wOpen = d => {
  const w = S.workouts.find(x => x.id === d.v); if (!w) return;
  const d0 = new Date(w.start);
  sheet(`<div class="shead"><div><div class="over em">${esc(d0.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</div><h3 style="margin-top:6px">${esc(w.name)}</h3><div class="small t3" style="margin-top:6px">${w.legacy ? 'Logged in Forge 3, before set-by-set tracking' : `${d0.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · ${durWords(w.end - w.start)}`}</div></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="grid3">${tile('Volume', w.vol ? U.big(w.vol).replace(' ' + U.wu(), '') : '—', w.vol ? U.wu() : '')}${tile('Sets', w.sets)}${tile('XP', '+' + (w.xp || 0))}</div>
    ${(w.prs || []).length ? `<div class="list">${w.prs.map(p => { const x = exById(p.id); return `<div class="row"><div class="ic gd">${ic('i-pr')}</div><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">New ${scoreLabel(x.t).toLowerCase()}: ${scoreShow(x.t, p.v)}</div></div></div>`; }).join('')}</div>` : ''}
    ${(w.ex || []).map(e => { const x = exById(e.id); let n = 0; return `<div class="card flat" style="padding:14px"><button class="exn" style="font-weight:750;color:var(--ember-2)" data-a="exInfo" data-v="${x.id}">${esc(x.n)}</button>
      <div style="display:flex;flex-direction:column;gap:5px;margin-top:8px">${e.sets.map(s => { const lab = s.k === 'w' ? 'W' : s.k === 'd' ? 'D' : s.k === 'f' ? 'F' : ++n; return `<div style="display:flex;gap:12px;font-size:14px"><b class="n" style="width:20px;color:${s.k === 'w' ? 'var(--gold)' : 'var(--fg-3)'}">${lab}</b><span class="n">${esc(setText(x.t, s))}</span></div>`; }).join('')}</div></div>`; }).join('')}
    ${!w.legacy ? `<button class="btn ghost block" data-a="tplFromW" data-v="${w.id}">${ic('i-layers')}Save as a workout</button>` : ''}
    <button class="btn danger block" data-a="wDel" data-v="${w.id}">${ic('i-trash')}Delete from history</button>`);
};
ACT.wDel = (d, el) => {
  if (!el.dataset.sure) { el.dataset.sure = 1; el.innerHTML = ic('i-trash') + 'Tap again to delete'; return; }
  const w = S.workouts.find(x => x.id === d.v); if (!w) return;
  S.workouts = S.workouts.filter(x => x.id !== d.v); allowShrinkNow();   // asked for: the cloud keeps a restore point
  S.life.workouts = Math.max(0, S.life.workouts - 1); S.life.sets = Math.max(0, S.life.sets - (w.sets || 0)); S.life.volume = Math.max(0, S.life.volume - (w.vol || 0)); S.life.prs = Math.max(0, S.life.prs - (w.prs || []).length);
  rebuildPRs(); save(); closeSheets(); toast('Workout removed from history', null, { icon: 'i-trash' }); rerender();
};
ACT.tplFromW = d => {
  const w = S.workouts.find(x => x.id === d.v); if (!w) return;
  const t = { id: uid('t'), name: w.name, notes: '', created: Date.now(), ex: w.ex.map(e => ({ id: e.id, rest: S.set.rest || 90, note: '', sets: e.sets.filter(s => s.k !== 'w').map(s => ({ k: 'n', w: s.w, r: s.r, t: s.t, d: s.d })) })).filter(e => e.sets.length) };
  if (!t.ex.length) { toast('Nothing to save from this one', null, { icon: 'i-info' }); return; }
  S.templates.unshift(t); save(); closePopupIfOpen(); closeSheets(); checkAch();
  toast(`${t.name} saved to My workouts`, null, { icon: 'i-layers' });
  if (CUR === 'train') rerender();
};
function closePopupIfOpen() { if (POPEN) closePopup(); }

/* ---------- body ---------- */
let BODYM = 'weight';
const BODY_FIELDS = [['weight', 'Weight'], ['waist', 'Waist'], ['chest', 'Chest'], ['arms', 'Arms'], ['thighs', 'Thighs']];
function trainBody() {
  const m = S.meas, last = m[m.length - 1], first = m.find(x => x[BODYM] != null);
  const unitOf = f => f === 'weight' ? U.wu() : U.lu(), show = (f, v) => f === 'weight' ? U.wf(v) : U.lf(v), conv = (f, v) => f === 'weight' ? U.w(v) : U.l(v);
  const series = m.filter(x => x[BODYM] != null);
  const lastV = series.length ? series[series.length - 1][BODYM] : null, ch = series.length > 1 ? conv(BODYM, lastV) - conv(BODYM, series[0][BODYM]) : null;
  return `<div class="card steel" style="padding:18px">
      <div class="over em">${BODY_FIELDS.find(f => f[0] === BODYM)[1]}</div>
      <div style="display:flex;align-items:baseline;gap:10px;margin-top:6px"><div class="big-num n" style="font-size:58px">${lastV != null ? trimNum(conv(BODYM, lastV)) : '—'}</div><span class="t3" style="font-weight:700">${unitOf(BODYM)}</span>
      ${ch != null ? `<span class="tag ${ch < 0 ? (BODYM === 'waist' || BODYM === 'weight' ? 'ok' : 'red') : 'em'}" style="margin-left:auto">${ch > 0 ? '+' : ''}${trimNum(ch)} since ${esc(niceDate(first.date))}</span>` : ''}</div>
    </div>
    <div class="chips scroll">${BODY_FIELDS.map(([k, n]) => `<button class="chip sm ${BODYM === k ? 'on' : ''}" data-a="bodyM" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="card flat">${lineChart({ pts: series.map(x => ({ x: +keyDate(x.date), y: conv(BODYM, x[BODYM]), l: niceDate(x.date) })), yf: v => trimNum(v), id: 'body', label: 'Body measurement trend' })}</div>
    <button class="btn primary block" data-a="measOpen">${ic('i-ruler')}Log measurements</button>
    ${last ? `<div class="list">${BODY_FIELDS.filter(([k]) => last[k] != null).map(([k, n]) => `<div class="row"><div class="grow"><div class="t">${n}</div><div class="s">${esc(niceDate(last.date))}</div></div><div class="end n" style="color:var(--fg);font-weight:700">${show(k, last[k])}</div></div>`).join('')}</div>` : ''}
    <button class="row press list" data-a="go" data-v="photos" style="border-radius:var(--r)"><div class="ic em">${ic('i-cam')}</div><div class="grow"><div class="t">Progress photos</div><div class="s">${S.photos.length ? plural(S.photos.length, 'photo') + ' · compare then and now' : 'The mirror lies. Photos do not.'}</div></div>${ic('i-chev', 'chev')}</button>`;
}
ACT.bodyM = d => { BODYM = d.v; rerender(); };
ACT.measOpen = () => {
  const last = S.meas[S.meas.length - 1] || {};
  sheet(`<div class="shead"><div><div class="over em">${esc(niceDate(today(), { weekday: 'long', month: 'short', day: 'numeric' }))}</div><h3 style="margin-top:6px">Body log</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="list">${BODY_FIELDS.map(([k, n]) => `<label class="row" for="ms-${k}"><div class="grow"><div class="t">${n}</div><div class="s">${last[k] != null ? 'Last: ' + (k === 'weight' ? U.wf(last[k]) : U.lf(last[k])) : 'Not logged yet'}</div></div><input class="inp n" id="ms-${k}" inputmode="decimal" style="width:96px;height:44px;text-align:center" placeholder="${k === 'weight' ? U.wu() : U.lu()}" autocomplete="off"></label>`).join('')}</div>
    <button class="btn primary block lg" data-a="measSave">Save measurements</button>`, { focus: '#ms-weight' });
};
ACT.measSave = () => {
  const rec = { date: today() }; let any = false;
  for (const [k] of BODY_FIELDS) { const v = num($('#ms-' + k).value); if (v != null && v > 0) { rec[k] = k === 'weight' ? U.wIn(v) : U.lIn(v); any = true; } }
  if (!any) { toast('Enter at least one number', null, { icon: 'i-ruler' }); return; }
  const same = S.meas.findIndex(x => x.date === rec.date);
  if (same >= 0) S.meas[same] = Object.assign(S.meas[same], rec); else S.meas.push(rec);
  closeTopSheet();
  if (!S.day.meas) { S.day.meas = 1; award('dis', 10, 'Measurements logged'); } else { save(); checkQuests(); }
  rerender();
};

/* ============================================================
   WORKOUTS FROM A CHATBOT, the reading part: a plan pasted from
   ChatGPT, Claude, Gemini... -> workouts. No page and no save here
   (tests/plan.test.mjs runs it in node):
   readPlan(text, exercises) -> { workouts, skipped, warmups }
   Forge's own request (planRequest) asks for one line per exercise,
   "Bench Press | 4 x 6-8 | 135 lb | rest 150s"; the usual chatbot
   answers (bullets, "3 sets of 8-10 reps", tables, "Sets: 4" on its
   own line under the name) are read too.
   ============================================================ */
const PLAN_MAX = 20000;

function planRequest(goal, unit) {
  const kg = unit === 'kg', w = (lb, k) => kg ? k + ' kg' : lb + ' lb';
  return `I use a workout app called Forge. Write my workouts so Forge can read them.
My goal: ${String(goal || '').trim() || '(write your goal here: days a week, minutes per workout, the equipment you have)'}

Reply with only the workouts, in exactly this plain-text format. No tables, no bold, nothing else:

Workout: Push Day
Bench Press | 4 x 6-8 | ${w(135, 60)} | rest 150s
Incline Dumbbell Press | 3 x 8-10 | ${w(50, 22.5)} | rest 90s
Plank | 3 x 45s | rest 60s
Run | ${kg ? '3 km' : '2 mi'}

Rules:
- Start every workout with a "Workout:" line, then one exercise per line.
- Each exercise line is: name | sets x reps | weight | rest.
- Use common gym names for the exercises.
- Weights in ${kg ? 'kg' : 'lb'}. Leave the weight out for bodyweight exercises.
- Timed exercises use seconds, like 3 x 45s. Cardio is a distance (${kg ? 'km' : 'mi'}) or minutes.`;
}

/* ---------- exercise names ---------- */
const PLAN_ALIAS = {   // squashed name (letters and digits only, singular) -> library id
  bench: 'bench', benchpress: 'bench', flatbench: 'bench', flatbenchpress: 'bench', barbellbench: 'bench', barbellbenchpress: 'bench', barbellflatbenchpress: 'bench',
  squat: 'squat', squats: 'squat', barbellsquat: 'squat', barbellbacksquat: 'squat', highbarsquat: 'squat', lowbarsquat: 'squat',
  overheadpress: 'ohp', ohp: 'ohp', militarypres: 'ohp', militarypress: 'ohp', standingoverheadpress: 'ohp', barbellOverheadpress: 'ohp', barbelloverheadpress: 'ohp', barbellshoulderpress: 'ohp', standingshoulderpress: 'ohp', press: 'ohp',
  shoulderpress: 'dbpress', dumbbellshoulderpress: 'dbpress', dumbbelloverheadpress: 'dbpress', seatedshoulderpress: 'dbpress', seateddumbbellshoulderpress: 'dbpress', seateddumbbellpress: 'dbpress', dbshoulderpress: 'dbpress',
  pullup: 'pullup', widegrippullup: 'pullup', chinup: 'chinup', weightedpullup: 'wpullup',
  pulldown: 'latpull', latpulldown: 'latpull', widegriplatpulldown: 'latpull', cablepulldown: 'latpull',
  row: 'bbrow', bentoverrow: 'bbrow', barbellbentoverrow: 'bbrow', bentoverbarbellrow: 'bbrow', barbellrow: 'bbrow',
  dumbbellrow: 'dbrow', onearmrow: 'dbrow', singlearmrow: 'dbrow', singlearmdumbbellrow: 'dbrow', onearmdumbbellrow: 'dbrow', bentoverdumbbellrow: 'dbrow',
  cablerow: 'cablerow', seatedrow: 'cablerow', seatedcablerow: 'cablerow',
  romaniandeadlift: 'rdl', rdl: 'rdl', stiffleggeddeadlift: 'rdl', stifflegdeadlift: 'rdl', barbellrdl: 'rdl', dumbbellrdl: 'dbrdl',
  conventionaldeadlift: 'deadlift', barbelldeadlift: 'deadlift',
  triceppushdown: 'pushdown', tricepspushdown: 'pushdown', ropepushdown: 'pushdown', triceprope: 'pushdown', tricepropepushdown: 'pushdown', cablepushdown: 'pushdown', cabletricepspushdown: 'pushdown', cabletriceppushdown: 'pushdown', pushdown: 'pushdown',
  skullcrusher: 'skull', lyingtricepextension: 'skull', lyingtricepsextension: 'skull', ezbarskullcrusher: 'skull',
  overheadtricepextension: 'ohext', overheadtricepsextension: 'ohext', overheadextension: 'ohext', cableoverheadtricepextension: 'ohext',
  dip: 'dips', tricepdip: 'dips', benchdip: 'dips', parallelbardip: 'dips', chestdip: 'dipchest',
  curl: 'dbcurl', bicepcurl: 'dbcurl', bicepscurl: 'dbcurl', dumbbellbicepcurl: 'dbcurl', alternatingdumbbellcurl: 'dbcurl', dumbbellcurl: 'dbcurl', barbellbicepcurl: 'bbcurl', ezbarcurl: 'bbcurl',
  lateralraise: 'latraise', sideraise: 'latraise', sidelateralraise: 'latraise', dumbbelllateralraise: 'latraise', dumbbellsideraise: 'latraise',
  reversefly: 'reardelt', reardeltfly: 'reardelt', bentoverreversefly: 'reardelt', reversedumbbellfly: 'reardelt', reardeltraise: 'reardelt',
  calfraise: 'calfraise', standingcalfraise: 'calfraise', seatedcalfraise: 'scalf',
  legcurl: 'legcurl', lyinglegcurl: 'legcurl', seatedlegcurl: 'legcurl', hamstringcurl: 'legcurl',
  lunge: 'lunge', walkinglunge: 'lunge', dumbbelllunge: 'lunge', reverselunge: 'lunge', forwardlunge: 'lunge', alternatinglunge: 'lunge',
  splitsquat: 'bulgarian', bulgariansplitsquat: 'bulgarian', rearfootelevatedsplitsquat: 'bulgarian', dumbbellbulgariansplitsquat: 'bulgarian',
  hipthrust: 'hipthrust', barbellhipthrust: 'hipthrust', glutebridge: 'bridge', hipbridge: 'bridge',
  kettlebellswing: 'kbswing', kbswing: 'kbswing', russiankettlebellswing: 'kbswing',
  fly: 'dbfly', chestfly: 'dbfly', dumbbellfly: 'dbfly', dumbbellchestfly: 'dbfly', flatdumbbellfly: 'dbfly', cablefly: 'cablefly', cablecrossover: 'cablefly', cablechestfly: 'cablefly', pecfly: 'pecdeck', machinefly: 'pecdeck',
  inclinedumbbellpress: 'incdb', inclinedumbbellbenchpress: 'incdb', inclinedbpress: 'incdb', inclinepress: 'incbench', inclinebench: 'incbench', inclinebarbellbenchpress: 'incbench', inclinebarbellpress: 'incbench',
  dumbbellbench: 'dbbench', dumbbellbenchpress: 'dbbench', dumbbellchestpress: 'dbbench', flatdumbbellpress: 'dbbench', flatdumbbellbenchpress: 'dbbench', dbbench: 'dbbench',
  closegripbench: 'cgbench', closegripbenchpress: 'cgbench',
  hanginglegraise: 'hlr', legraise: 'hlr', hangingkneeraise: 'hlr',
  mountainclimber: 'climbers', pushup: 'pushup', pressup: 'pushup', diamondpushup: 'diamond', pikepushup: 'pikepush', situp: 'crunch', abcrunch: 'crunch', abwheel: 'abwheel', abrollout: 'abwheel',
  facepull: 'facepull', cablefacepull: 'facepull', shrug: 'uprow', goblet: 'goblet', gobletsquat: 'goblet', frontsquat: 'fsquat', hacksquat: 'hack', legpress: 'legpress', legextension: 'legext',
  jumprope: 'rope', skipping: 'rope', skiprope: 'rope', running: 'run', run: 'run', jog: 'run', jogging: 'run', easyrun: 'run', outdoorrun: 'run', sprint: 'run', sprints: 'run',
  cycling: 'bike', bike: 'bike', stationarybike: 'bike', exercisebike: 'bike', spinbike: 'bike', bikeride: 'bike', rowing: 'rower', rowingmachine: 'rower', rowerg: 'rower', erg: 'rower',
  walk: 'walk', walking: 'walk', briskwalk: 'walk', inclinewalk: 'treadmill', treadmillwalk: 'treadmill', treadmillrun: 'treadmill', swimming: 'swim', stairmaster: 'stairs', stairclimber: 'stairs', stairs: 'stairs',
  farmerwalk: 'farmer', farmerscarry: 'farmer', farmercarry: 'farmer', farmerswalk: 'farmer',
};
const PLAN_ABBR = { db: 'dumbbell', dbs: 'dumbbell', bb: 'barbell', kb: 'kettlebell', bw: 'bodyweight', ohp: 'overhead press', rdl: 'romanian deadlift', rdls: 'romanian deadlift', sldl: 'romanian deadlift', ez: 'ez', tricep: 'triceps', bicep: 'biceps', alt: 'alternating', '1': 'one', single: 'one', flye: 'fly', flyes: 'fly', flies: 'fly' };
function planWords(name) {
  return String(name).toLowerCase().replace(/&/g, ' and ').replace(/\([^)]*\)/g, ' ').replace(/[’']s\b/g, 's').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean)
    .flatMap(w => (PLAN_ABBR[w] || w).split(' '))
    .map(w => ['triceps', 'biceps', 'abs', 'press', 'plus', 'was', 'has', 'its', 'yes'].includes(w) || w.length <= 2 ? w : w.endsWith('sses') ? w.slice(0, -2) : w.endsWith('ches') ? w.slice(0, -2) : w.endsWith('ies') ? w.slice(0, -3) + 'y' : /[^s]s$/.test(w) ? w.slice(0, -1) : w)
    .map(w => PLAN_ABBR[w] || w)
    .filter(w => !['the', 'a', 'an', 'of', 'on', 'with', 'and', 'or', 'your', 'using', 'standard', 'regular', 'normal'].includes(w));
}
// the closest exercise in the list, or null when nothing is close enough
function planMatch(name, exercises) {
  const words = planWords(name); if (!words.length) return null;
  const sq = words.join(''), byId = id => exercises.find(x => x.id === id) || null;
  const exact = exercises.find(x => planWords(x.n).join('') === sq); if (exact) return exact;
  if (PLAN_ALIAS[sq] && byId(PLAN_ALIAS[sq])) return byId(PLAN_ALIAS[sq]);
  const q = new Set(words); let best = null, top = 0;
  for (const x of exercises) {
    const a = new Set(planWords(x.n)); if (!a.size) continue;
    let both = 0; a.forEach(w => { if (q.has(w)) both++; });
    if (!both) continue;
    const union = new Set([...a, ...q]).size;
    const score = both === a.size ? both / q.size + .2 : both / union * .8;
    if (score > top + 1e-9) { top = score; best = x; }
  }
  return top >= .5 ? best : null;
}
// a new exercise's details, from its name and how it is written
function planGuess(name, it) {
  const n = ' ' + planWords(name).join(' ') + ' ';
  const has = re => re.test(n);
  const t = it.dist ? 'd' : it.time && !it.reps && !it.amrap ? (it.w ? 'wt' : 't')
    : it.w ? 'wr' : has(/ (push ?up|pull ?up|chin ?up|dip|sit ?up|crunch|burpee|jump|plank|raise leg|leg raise|muscle ?up|bodyweight) /) ? 'r' : 'wr';
  const m = has(/ (run|jog|sprint|bike|cycl|row(ing)? machine|rower|swim|walk|elliptical|stair|rope|hiit|cardio) /) ? 'cardio'
    : has(/ (plank|crunch|ab|abs|core|twist|pallof|leg raise|sit ?up|hollow|bug|woodchop|rollout|oblique|v ?up) /) ? 'core'
    : has(/ (calf) /) ? 'calves' : has(/ (wrist|grip|farmer|carry|forearm) /) ? 'forearms'
    : has(/ (hamstring|leg curl|good morning|nordic|rdl|romanian) /) ? 'hamstrings'
    : has(/ (glute|hip thrust|bridge|kickback|abduct) /) ? 'glutes'
    : has(/ (squat|lunge|leg press|leg extension|step ?up|quad|split) /) ? 'quads'
    : has(/ (tricep|triceps|pushdown|skull|dip|kickback|extension) /) ? 'triceps'
    : has(/ (curl) /) ? 'biceps'
    : has(/ (shoulder|overhead|lateral|delt|arnold|upright|military|raise|shrug|face pull) /) ? 'shoulders'
    : has(/ (row|pull|lat|deadlift|back|chin) /) ? 'back'
    : has(/ (bench|chest|fly|pec|push ?up|press up|dip|press) /) ? 'chest' : 'full';
  const e = has(/ (barbell|ez|trap bar|landmine) /) ? 'barbell' : has(/ (dumbbell) /) ? 'dumbbell' : has(/ (cable|rope) /) ? 'cable'
    : has(/ (machine|smith|leg press|pec deck) /) ? 'machine' : has(/ (kettlebell) /) ? 'kettlebell' : has(/ (band) /) ? 'band'
    : m === 'cardio' ? 'cardio' : t === 'r' || t === 't' ? 'bodyweight' : 'other';
  return { t, m, e };
}

/* ---------- one line ---------- */
const PN = '(\\d+(?:[.,]\\d+)?)', PTO = '\\s*(?:-|–|—|to)\\s*';
const PRE = {
  sx: new RegExp('(?<![\\d.])(\\d{1,2})\\s*(?:sets?|rounds?)?\\s*[x×*]\\s*(\\d{1,4}(?:[.,]\\d+)?|amrap|max|failure)(?:' + PTO + '(\\d{1,4}))?\\s*(reps?|repetitions?|s|secs?|seconds?|mins?|minutes?|m|km|mi|miles?|meters?|metres?|yards?|yds?|steps?)?\\b', 'i'),
  so: new RegExp('(?<![\\d.])(\\d{1,2})(?:' + PTO + '\\d{1,2})?\\s*(?:sets?|rounds?)\\s*(?:of|,|x|×|:|-|–|with|@)?\\s*(\\d{1,4}(?:[.,]\\d+)?|amrap|max)(?:' + PTO + '(\\d{1,4}))?\\s*(reps?|repetitions?|s|secs?|seconds?|mins?|minutes?|m|km|mi|miles?|meters?|metres?|yards?|yds?|steps?)?\\b', 'i'),
  sets: /(?<![\d.])(\d{1,2})(?:\s*(?:-|–|—|to)\s*\d{1,2})?\s*(?:sets?|rounds?)\b|\bsets?\s*[:=]\s*(\d{1,2})\b/i,
  reps: /(?<![\d.])(\d{1,3})(?:\s*(?:-|–|—|to)\s*(\d{1,3}))?\s*(?:reps?|repetitions?)\b|\breps?\s*[:=]\s*(\d{1,3})(?:\s*(?:-|–|—|to)\s*(\d{1,3}))?/i,
  amrap: /\b(amrap|as many (?:reps )?as possible|to failure|max(?:imum)? reps)\b/i,
  rest1: /\brest(?:ing)?\b[^\d\n]{0,24}?(\d+:\d\d|\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|to)\s*(\d+:\d\d|\d+(?:[.,]\d+)?))?\s*(s|secs?|seconds?|m|mins?|minutes?)?\b/i,
  rest2: /(?<![\d.])(\d+:\d\d|\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|to)\s*(\d+:\d\d|\d+(?:[.,]\d+)?))?\s*(s|secs?|seconds?|m|mins?|minutes?)\s*(?:of\s+)?rest\b/i,
  w1: new RegExp('@\\s*' + PN + '(?:' + PTO + PN + ')?\\s*(lbs?|pounds?|#|kgs?|kilos?|kilograms?)?', 'i'),
  w2: new RegExp('(?<![\\d.])' + PN + '(?:' + PTO + PN + ')?\\s*(lbs?|pounds?|kgs?|kilos?|kilograms?)\\b', 'i'),
  w3: /\b(?:weight|load)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(lbs?|pounds?|kgs?|kilos?|kilograms?)?/i,
  bw: /\b(body ?weight|bw)\b/i,
  time: new RegExp('(?<![\\d.:])' + PN + '(?:' + PTO + PN + ')?\\s*(s|secs?|seconds?|mins?|minutes?|hrs?|hours?|h)\\b', 'i'),
  clock: /(?<![\d:])(\d{1,2}):(\d\d)\b/,
  dist: new RegExp('(?<![\\d.])' + PN + '\\s*(km|kilomet(?:er|re)s?|mi|miles?|meters?|metres?|m|yards?|yds?)\\b', 'i'),
  rpe: /\b(?:@\s*)?RPE\s*\d+(?:[.,]\d)?(?:\s*(?:-|–)\s*\d+(?:[.,]\d)?)?|(?<![\d.])\d{2,3}\s*%(?:\s*(?:of\s*)?(?:1\s*RM|max|one[- ]rep max))?|\bRIR\s*\d+(?:\s*(?:-|–)\s*\d+)?|\btempo\s*[:=]?\s*[\dx]+(?:-[\dx]+){2,3}\b|(?<![\d.-])\d-\d-\d(?:-\d)?(?![\d-])/gi,
  side: /\b(?:each|per)\s+(side|leg|arm|hand)\b|\/\s*(side|leg|arm)\b/i,
};
const pnum = s => parseFloat(String(s).replace(',', '.'));
const secsOf = (v, unit, bare) => {
  if (/:/.test(v)) { const [m, s] = v.split(':').map(Number); return m * 60 + s; }
  const n = pnum(v), u = (unit || '').toLowerCase();
  return n * (u.startsWith('h') ? 3600 : u.startsWith('m') ? 60 : u.startsWith('s') ? 1 : bare);
};
const DIST_KM = { km: 1, kilometer: 1, kilometers: 1, kilometre: 1, kilometres: 1, mi: 1.609344, mile: 1.609344, miles: 1.609344, m: .001, meter: .001, meters: .001, metre: .001, metres: .001, yard: .0009144, yards: .0009144, yd: .0009144, yds: .0009144 };
const unitKind = u => { u = (u || '').toLowerCase(); return !u ? '' : /^reps?|^repetition|^steps?/.test(u) ? 'reps' : /^(s|secs?|seconds?|mins?|minutes?)$/.test(u) ? 'time' : u === 'm' ? 'm' : DIST_KM[u] ? 'dist' : ''; };

// the numbers in one line; what is left over is its name
function planSpec(line) {
  let s = ' ' + line + ' ';
  const it = { sets: null, reps: null, repsHi: null, amrap: false, time: null, timeHi: null, dist: null, w: null, bw: false, rest: null, notes: [] };
  const take = (re, f) => { const m = s.match(re); if (!m) return false; f(m); s = s.slice(0, m.index) + ' \u0001 ' + s.slice(m.index + m[0].length); return true; };
  s = s.replace(PRE.rpe, m => { it.notes.push(m.trim().replace(/^@\s*/, '')); return ' \u0001 '; });
  take(PRE.side, m => it.notes.push((m[1] || m[2] || 'side').toLowerCase() === 'side' ? 'each side' : 'each ' + (m[1] || m[2]).toLowerCase()));
  take(PRE.rest1, m => it.rest = (secsOf(m[1], m[3], pnum(m[1]) <= 10 ? 60 : 1) + secsOf(m[2] || m[1], m[3], pnum(m[2] || m[1]) <= 10 ? 60 : 1)) / 2)
    || take(PRE.rest2, m => it.rest = (secsOf(m[1], m[3], 1) + secsOf(m[2] || m[1], m[3], 1)) / 2);
  const wt = (v, u) => ({ v: pnum(v), u: !u ? null : /^k/i.test(u) ? 'kg' : 'lb' });
  take(PRE.w1, m => it.w = wt(m[1], m[3])) || take(PRE.w2, m => it.w = wt(m[1], m[3])) || take(PRE.w3, m => it.w = wt(m[1], m[2]));
  if (take(PRE.bw, () => { })) it.bw = true;
  const per = (n, hi, unit) => {   // what one set is: reps, a time or a distance
    let k = unitKind(unit);
    if (k === 'm') k = n >= 50 ? 'dist' : 'time';
    if (k === 'time') { it.time = secsOf(String(n), unit === 'm' ? 'min' : unit, 1); if (hi) it.timeHi = secsOf(String(hi), unit === 'm' ? 'min' : unit, 1); }
    else if (k === 'dist') it.dist = { v: n, u: (unit || '').toLowerCase() };
    else { it.reps = Math.round(n); if (hi) it.repsHi = Math.round(+hi); }
  };
  const sr = m => { it.sets = +m[1]; if (/amrap|max|failure/i.test(m[2])) it.amrap = true; else per(pnum(m[2]), m[3], m[4]); };
  if (!take(PRE.sx, sr)) take(PRE.so, sr);
  if (it.sets == null) take(PRE.sets, m => it.sets = +(m[1] || m[2]));
  if (it.reps == null && it.time == null && it.dist == null) take(PRE.reps, m => { it.reps = +(m[1] || m[3]); const hi = m[2] || m[4]; if (hi) it.repsHi = +hi; });
  if (take(PRE.amrap, () => { })) it.amrap = true;
  if (it.time == null) take(PRE.time, m => { it.time = secsOf(m[1], m[3], 1); if (m[2]) it.timeHi = secsOf(m[2], m[3], 1); }) || take(PRE.clock, m => it.time = +m[1] * 60 + +m[2]);
  if (it.dist == null) take(PRE.dist, m => { const n = pnum(m[1]), u = m[2].toLowerCase(); if (u === 'm' && n < 50) { if (it.time == null) it.time = n * 60; } else it.dist = { v: n, u }; });
  // the name: the words before the first number (or after it, for "3x10 push-ups"), notes in brackets kept
  s = s.replace(/\(([^)]*)\)/g, (a, b) => { b = b.replace(/\u0001/g, '').replace(/^[\s,;:]+|[\s,;:]+$/g, ''); if (/[a-z]{3}/i.test(b) && b.length <= 80) it.notes.push(b); return ' '; });
  const parts = s.split('\u0001'), tidy = t => t
    .replace(/[()[\]]/g, ' ').replace(/\b(sets?|reps?|repetitions?|rounds?|of|for|x|each|per|at|rest|with|then|do|perform|between)\b/gi, ' ')
    .replace(/^[\s:;,.|–—\-*+=/]+|[\s:;,.|–—\-*+=/]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  let name = tidy(parts[0]);
  if (!name && parts.length > 1) name = tidy(parts.slice(1).join(' ')).split(/[;,|]/)[0].trim();
  it.name = name.slice(0, 60);
  it.spec = it.sets != null || it.reps != null || it.amrap || it.time != null || it.dist != null || it.w != null;
  if (it.rest != null) it.rest = Math.max(0, Math.min(600, Math.round(it.rest / 5) * 5));
  return it;
}

/* ---------- the whole answer ---------- */
const PLAN_SKIP = /^(?:warm[\s-]?ups?|cool[\s-]?downs?|stretch(?:ing|es)?|mobility|dynamic warm[\s-]?up|recovery|notes?|tips?|progression|nutrition|diet|key (?:notes|tips))\b/i;
const PLAN_SECTION = /^(?:main (?:workout|lifts?|sets?|block|part)|accessor(?:y|ies)(?: work)?|finisher|circuit(?: \d+)?|superset(?: [a-z\d]+)?|core(?: work| finisher)?|abs|conditioning|strength(?: block)?|hypertrophy|power|cardio(?: block)?|exercises?|workout|training|giant set)$/i;
const PLAN_DAY = /^(?:(?:week\s*\d+\s*[,:–—-]?\s*)?day\s*\d+|workout\s*[a-z\d]{1,2}|session\s*\d+|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:mon|tue|wed|thu|fri|sat|sun)\b)/i;

function planClean(raw) {
  let t = String(raw).replace(/[​-‍﻿]/g, '').replace(/ /g, ' ').replace(/\t/g, ' ').trim();
  let head = false, list = false;
  if (/^#{1,6}\s/.test(t)) { head = true; t = t.replace(/^#+\s*/, ''); }
  t = t.replace(/^>\s*/, '');
  if (/^(?:[-*•+▪◦‣·]|\d{1,2}[.)]|[a-h]\d?[.)]|[A-H]\d[:.)]?)\s+/.test(t)) { list = true; t = t.replace(/^(?:[-*•+▪◦‣·]|\d{1,2}[.)]|[a-h]\d?[.)]|[A-H]\d[:.)]?)\s+/, ''); }
  t = t.replace(/^\[[ x]\]\s*/i, '').replace(/^exercise\s*\d+\s*[:.)–—-]\s*/i, '');
  if (/^(\*\*|__)[^*_]+(\*\*|__)\s*:?$/.test(t)) head = true;
  t = t.replace(/\*\*|__|`|~~/g, '').replace(/(^|\s)[*_](\S[^*_]*\S|\S)[*_](?=\s|$|[:.,])/g, '$1$2');
  try { t = t.replace(/\p{Extended_Pictographic}️?/gu, ''); } catch (e) { }
  return { t: t.replace(/\s{2,}/g, ' ').trim(), head, list };
}
const PLAN_TABLE = { name: /exercise|movement|lift|name/i, sr: /sets?\s*(?:x|×|\/|&|and)\s*reps?/i, sets: /^sets?$|rounds?/i, reps: /reps?|repetitions?|target/i, w: /weight|load|kg|lb/i, rest: /rest/i, time: /time|duration|hold/i, dist: /distance/i, note: /notes?|tips?|cues?|comments?/i, day: /^day$|^workout$|^session$/i };

function readPlan(text, exercises) {
  const out = [], skipped = []; let warmups = 0;
  let cur = null, skipping = false, lastItem = null, table = null, headWk = null;
  const start = (name, how) => {
    cur = { name: planName(name), items: [], rest: null, how }; out.push(cur);
    skipping = false; lastItem = null; headWk = how === 'loose' ? cur : null; return cur;
  };
  const add = it => {
    if (!cur) start('', 'none');
    if (skipping) { warmups++; return; }
    if (cur.items.length >= 40) return;
    it.match = planMatch(it.name, exercises);
    cur.items.push(it); lastItem = it; headWk = null;
  };
  const fill = (into, it) => {   // a line that only has numbers, under the exercise it belongs to
    for (const k of ['sets', 'reps', 'repsHi', 'time', 'timeHi', 'dist', 'w', 'rest']) if (into[k] == null && it[k] != null) into[k] = it[k];
    into.amrap = into.amrap || it.amrap; into.bw = into.bw || it.bw; into.notes.push(...it.notes); into.spec = into.spec || it.spec;
  };
  const lines = String(text || '').slice(0, PLAN_MAX).split(/\r?\n/);
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) { table = table && table.cols ? table : null; continue; }
    // markdown tables
    if (/^\|.*\|$/.test(trimmed) || (table && trimmed.split('|').length >= 3)) {
      const cells = trimmed.replace(/^\||\|$/g, '').split('|').map(c => planClean(c).t);
      if (cells.every(c => /^:?-{2,}:?$/.test(c) || !c)) continue;
      if (!table || !table.cols) {
        if (cells.some(c => PLAN_TABLE.name.test(c)) && !cells.some(c => /\d/.test(c))) {
          const cols = {}; cells.forEach((c, i) => { for (const k of ['sr', 'name', 'day', 'sets', 'reps', 'w', 'rest', 'time', 'dist', 'note']) if (cols[k] == null && PLAN_TABLE[k].test(c) && !Object.values(cols).includes(i)) { cols[k] = i; break; } });
          if (cols.name != null) { table = { cols, day: null }; continue; }
        }
        table = { cols: null };
      }
      if (table.cols) {
        const c = table.cols, cell = k => c[k] != null ? (cells[c[k]] || '').trim() : '';
        if (c.day != null && cell('day') && cell('day') !== table.day) { table.day = cell('day'); start(table.day, 'day'); }
        const name = cell('name'); if (!name || /^(rest|off)$/i.test(name)) continue;
        const bits = [];
        if (cell('sr')) bits.push(cell('sr'));
        if (cell('sets')) bits.push(/^\d+(\s*(-|–|to)\s*\d+)?$/.test(cell('sets')) ? cell('sets') + ' sets' : cell('sets'));
        if (cell('reps')) bits.push(/^\d+(\s*(-|–|to)\s*\d+)?$/.test(cell('reps')) ? cell('reps') + ' reps' : cell('reps'));
        if (cell('time')) bits.push(/^\d+$/.test(cell('time')) ? cell('time') + 's' : cell('time'));
        if (cell('dist')) bits.push(cell('dist'));
        if (cell('w') && !/body ?weight|^bw$|^-$|^—$/i.test(cell('w'))) bits.push(/^\d+(?:[.,]\d+)?$/.test(cell('w')) ? '@ ' + cell('w') : cell('w'));
        if (cell('rest')) bits.push('rest ' + cell('rest'));
        const it = planSpec(bits.join(' ; ')); it.name = planSpec(name).name || name; it.raw = trimmed;
        if (cell('note')) it.notes.push(cell('note').slice(0, 80));
        add(it); continue;
      }
      // a table with no header row: read its cells like a line
    } else table = null;
    const { t, head, list } = planClean(raw.replace(/^\s*\|\s*|\s*\|\s*$/g, ''));
    if (!t) continue;
    if (/^[-=_*]{3,}$/.test(t)) continue;
    // Forge's own format and its friends: "Workout: Push Day"
    const named = t.match(/^(?:workout|routine|session|program|plan)\s*(?:[a-z\d]{1,2}\s*)?[:–—-]\s*(.+)$/i);
    if (named && !planSpec(named[1]).spec) { start(named[1], 'named'); continue; }
    const day = t.match(PLAN_DAY);
    if (day && !(t.includes('|'))) {
      const after = t.slice(day[0].length).replace(/^[\s:.)–—-]+/, '');
      const sp = planSpec(after);
      if (!sp.spec || !sp.name) {
        const label = after.replace(/\([^)]*\)/g, '').replace(/[:\s]+$/, '').trim();
        start(label || day[0], /\b(rest|off|recovery)\b/i.test(label) && !/\bactive\b/i.test(label) ? 'rest' : 'day');
        if (cur.how === 'rest') skipping = true;
        continue;
      }
    }
    const bare = t.replace(/[:\s]+$/, '');
    if (PLAN_SKIP.test(bare) && (head || list || t.endsWith(':') || bare.split(' ').length <= 5)) {
      const rest = t.replace(PLAN_SKIP, '').replace(/^[\s:–—-]+/, '');
      if (rest) { warmups++; continue; }   // "Warm-up: 5 min easy bike" is just that line
      skipping = true; lastItem = null; continue;   // a warm-up heading: its lines follow
    }
    if (PLAN_SECTION.test(bare)) { skipping = false; lastItem = null; continue; }
    // "Name | 3 x 8 | 135 lb | rest 90s"
    let it;
    if (t.includes('|')) { const cells = t.split('|').map(c => c.trim()).filter(Boolean); it = planSpec(cells.slice(1).join(' ; ')); const nm = planSpec(cells[0]); it.name = nm.name; if (nm.spec) fill(it, nm); }
    else it = planSpec(t);
    it.raw = t;
    const restOnly = it.rest != null && !it.spec;
    if (restOnly && !it.name) { if (lastItem) lastItem.rest = it.rest; else if (cur) cur.rest = it.rest; continue; }
    if (restOnly && /^(rest|rest between sets|rest periods?)$/i.test(it.name)) { if (lastItem) lastItem.rest = it.rest; else if (cur) cur.rest = it.rest; continue; }
    if (it.spec && !it.name) {   // "Sets: 4", "3 x 8-10" under its exercise
      if (lastItem && !skipping) fill(lastItem, it);
      else if (headWk && cur === headWk && !cur.items.length) {   // that "heading" was an exercise's name after all
        out.pop(); const nm = headWk.name; cur = out[out.length - 1] || null; headWk = null; it.name = nm; it.raw = nm + ' ' + t; add(it);
      } else if (!skipping) skipped.push(t);
      continue;
    }
    if (it.spec) { add(it); continue; }
    // no numbers: an exercise named on its own line, a heading, or words
    const words = bare.split(/\s+/).length, match = planMatch(bare, exercises);
    if (skipping && !head) continue;
    if (match && words <= 6 && !/^(?:here|this|sure|great|below|these|note|tip|focus|goal)\b/i.test(bare) && !t.endsWith('?')) {
      if (list || head || words <= 4) { const p = planSpec(bare); p.raw = t; p.name = p.name || bare; add(p); continue; }
    }
    if ((head || t.endsWith(':')) && words <= 7 && !/^(?:here|this|sure|great|below|these|note|tip|focus|goal|why|how|key|important|remember|optional)\b/i.test(bare)) {
      start(bare, head ? 'loose' : 'loose'); continue;
    }
    if (list && words <= 6 && !/[.!?]$/.test(t)) { const p = planSpec(bare); p.raw = t; p.name = p.name || bare; add(p); continue; }
    // a line with numbers that is not chat ("Here is your 3-day plan:") may be an exercise Forge missed
    if (/\d/.test(t) && words <= 12 && !t.endsWith(':') && !/[.!?]$/.test(t) && !/^(?:here|this|sure|great|below|these|that|i |i'|you|your|stay|aim|try|make|keep)\b/i.test(bare)) skipped.push(t);
  }
  const workouts = out.filter(w => w.items.length && w.how !== 'rest').slice(0, 12);
  workouts.forEach(w => w.items.forEach(it => { if (it.rest == null && w.rest != null) it.rest = w.rest; }));
  return { workouts, skipped: skipped.slice(0, 20), warmups };
}
function planName(s) {
  let n = String(s || '').replace(/\([^)]*\)/g, ' ').replace(/^(?:workout|routine|session|program|plan)\s*[:–—-]\s*/i, '').replace(/[:\s]+$/, '').replace(/\s{2,}/g, ' ').trim();
  const d = n.match(/^(?:(?:week\s*\d+\s*[,:–—-]?\s*)?day\s*\d+|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\s*[:.)–—-]\s*(.+)$/i);
  if (d && d[1].trim()) n = d[1].trim();
  return n.slice(0, 40).trim();
}
if (typeof module !== 'undefined') module.exports = { readPlan, planSpec, planMatch, planGuess, planWords, planRequest, planName };

/* ============================================================
   WORKOUTS FROM A CHATBOT, the screens: copy Forge's request,
   paste the answer, check what Forge read, save the workouts
   ============================================================ */
let PLAN = null;   // { goal, text, read, keep, names }
ACT.planOpen = () => { closeSheets(); PLAN = { goal: '', text: '', read: null }; sheet(planAskHTML(), { plan: 1 }); };
function planAskHTML() {
  const canPaste = !!(navigator.clipboard && navigator.clipboard.readText);
  return `<div class="shead"><div><div class="over em">Workouts from a chatbot</div><h3 style="margin-top:6px">Use a plan from ChatGPT, Claude or Gemini</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="card flat"><div class="over">1 · Ask your chatbot</div>
      <div class="small t2" style="margin-top:6px">Copy Forge's request and paste it into the chatbot. It asks for the plan in a format Forge reads exactly.</div>
      <input class="inp" id="pl-goal" data-i="planGoal" placeholder="Your goal (optional): 3 days a week, build muscle…" maxlength="200" value="${esc(PLAN.goal)}" style="margin-top:12px" autocomplete="off">
      <button class="btn ghost block" style="margin-top:10px" data-a="planCopy">${ic('i-copy')}Copy the request</button>
      <div id="pl-req"></div></div>
    <div class="card flat"><div class="over">2 · Paste its answer here</div>
      <div class="small t3" style="margin-top:6px">Any plan works. Forge reads lists, tables and "3 sets of 8-10" too.</div>
      <textarea class="inp" id="pl-text" data-i="planText" rows="8" style="min-height:170px;margin-top:10px;font-size:14px" placeholder="Paste the chatbot's answer" maxlength="${PLAN_MAX}">${esc(PLAN.text)}</textarea>
      <div style="display:flex;gap:10px;margin-top:10px">${canPaste ? `<button class="btn ghost" data-a="planPaste">${ic('i-copy')}Paste</button>` : ''}<button class="btn primary" style="flex:1" data-a="planRead">Read it</button></div></div>`;
}
INP.planGoal = v => { PLAN.goal = v; };
INP.planText = v => { PLAN.text = v; };
INP.planName = (v, d) => { PLAN.names[+d.x] = v; };
ACT.planCopy = () => {
  const txt = planRequest(PLAN.goal, U.wu());
  const byHand = () => { const h = $('#pl-req'); if (!h) return; h.innerHTML = `<div class="small t3" style="margin-top:10px">Copy this by hand:</div><textarea class="inp" readonly rows="6" style="margin-top:6px;font-size:13px">${esc(txt)}</textarea>`; const a = h.querySelector('textarea'); a.focus(); a.select(); };
  try { navigator.clipboard.writeText(txt).then(() => toast('Copied. Paste it into your chatbot.', null, { icon: 'i-copy', gold: 1 }), byHand); } catch (e) { byHand(); }
};
ACT.planPaste = () => {
  navigator.clipboard.readText().then(t => {
    PLAN.text = String(t || '').slice(0, PLAN_MAX); const a = $('#pl-text'); if (a) a.value = PLAN.text;
    if (!PLAN.text.trim()) toast('Nothing to paste. Copy the chatbot\'s answer first.', null, { icon: 'i-info' });
  }, () => toast('Hold the box and tap Paste instead', null, { icon: 'i-info' }));
};
ACT.planRead = () => {
  const a = $('#pl-text'); if (a) PLAN.text = a.value;
  if (!PLAN.text.trim()) { toast('Paste the chatbot\'s answer first', null, { icon: 'i-info' }); return; }
  const r = readPlan(PLAN.text, allEx());
  if (!r.workouts.length) { toast('No exercises found in that. Try Copy the request first.', null, { icon: 'i-info', ms: 4500 }); return; }
  const many = r.workouts.length > 1;
  PLAN.read = r; PLAN.keep = r.workouts.map(() => true);
  PLAN.names = r.workouts.map((w, i) => w.name || 'Chatbot workout' + (many ? ' ' + (i + 1) : ''));
  setSheet(planPreviewHTML());
};
ACT.planBack = () => { PLAN.read = null; setSheet(planAskHTML()); };
ACT.planKeep = d => { const i = +d.x; PLAN.keep[i] = !PLAN.keep[i]; setSheet(planPreviewHTML()); };

// how one exercise will be set up, in words
function planLine(it, x) {
  const t = x ? x.t : planGuess(it.name, it).t, sets = planSets(it, t);
  const per = it.amrap ? 'as many as you can' : it.dist ? trimNum(it.dist.v, 2) + ' ' + it.dist.u
    : it.time != null ? clock(it.time) + (it.timeHi ? '–' + clock(it.timeHi) : '') : it.reps != null ? it.reps + (it.repsHi ? '–' + it.repsHi : '') + ' reps' : '';
  const w = it.w && !it.bw ? trimNum(it.w.v) + ' ' + (it.w.u || U.wu()) : '';
  return [per ? (t === 'd' && sets === 1 ? per : sets + ' × ' + per) : sets + ' sets', w, it.rest ? 'rest ' + clock(it.rest) : ''].filter(Boolean).join(' · ');
}
const planSets = (it, t) => clamp(Math.round(it.sets || (t === 'd' ? 1 : 3)), 1, 10);
function planPreviewHTML() {
  const r = PLAN.read, kept = PLAN.keep.filter(Boolean).length, all = r.workouts.reduce((n, w) => n + w.items.length, 0);
  const fresh = new Set(); r.workouts.forEach(w => w.items.forEach(it => { if (!it.match) fresh.add(it.name.toLowerCase()); }));
  return `<div class="shead"><div><div class="over em">Here is what Forge read</div><h3 style="margin-top:6px">${r.workouts.length} workout${r.workouts.length > 1 ? 's' : ''} · ${all} exercises</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    ${r.workouts.map((w, i) => `<div class="card flat" style="${PLAN.keep[i] ? '' : 'opacity:.55'}">
      <div style="display:flex;gap:10px;align-items:center"><input class="inp" style="flex:1;min-width:0" data-i="planName" data-x="${i}" value="${esc(PLAN.names[i])}" maxlength="40" aria-label="Workout name" autocomplete="off">
        <button class="chip sm ${PLAN.keep[i] ? 'on' : ''}" data-a="planKeep" data-x="${i}" aria-pressed="${PLAN.keep[i]}">${PLAN.keep[i] ? ic('i-check') + 'Saving' : 'Left out'}</button></div>
      <div class="list" style="margin-top:10px">${w.items.map(it => { const x = it.match;
        return `<div class="row" style="min-height:52px"><div class="ic">${ic((x ? x.t : planGuess(it.name, it).t) === 'd' ? 'i-run' : 'i-dumbbell')}</div><div class="grow" style="min-width:0">
          <div class="t">${esc(x ? x.n : planTitle(it.name))}${x ? '' : ' <span class="tiny em">· new exercise</span>'}</div>
          <div class="s">${esc(planLine(it, x))}${x && planWords(x.n).join('') !== planWords(it.name).join('') ? ` · from “${esc(it.name)}”` : ''}</div></div></div>`; }).join('')}</div></div>`).join('')}
    ${fresh.size ? `<div class="small t3">${fresh.size === 1 ? 'One exercise is' : fresh.size + ' exercises are'} not in Forge yet, so ${fresh.size === 1 ? 'it gets' : 'they get'} added to your exercises.</div>` : ''}
    ${r.warmups ? `<div class="small t3">Warm-ups and cool-downs were left out.</div>` : ''}
    ${r.skipped.length ? `<details class="small t3"><summary>${r.skipped.length} line${r.skipped.length > 1 ? 's' : ''} Forge could not read</summary><div style="margin-top:6px">${r.skipped.map(s => `<div>${esc(s)}</div>`).join('')}</div></details>` : ''}
    <button class="btn primary block lg" data-a="planSave" ${kept ? '' : 'disabled'}>${ic('i-check')}Save ${kept === 1 ? 'the workout' : kept + ' workouts'}</button>
    ${kept === 1 ? `<button class="btn ghost block" data-a="planEdit">${ic('i-edit')}Change it before saving</button>` : ''}
    <button class="btn ghost block" data-a="planBack">Back</button>`;
}
const planTitle = n => String(n).replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, c => c.toUpperCase()).slice(0, 40);
// a new exercise, or the one already made with that name
function planExercise(it) {
  if (it.match) return it.match;
  const n = planTitle(it.name), had = allEx().find(x => x.n.toLowerCase() === n.toLowerCase()); if (had) return had;
  const g = planGuess(it.name, it), x = { id: uid('cx'), n, m: g.m, e: g.e, t: g.t, c: '' };
  S.customEx.push(x); return x;
}
// one read workout -> a Forge workout (weights kept in kg, distances in km, like everything else)
function planTpl(w, name) {
  return { id: null, name, notes: '', ex: w.items.map(it => {
    const x = planExercise(it), t = x.t, s = { k: 'n' }, notes = [];
    const kg = it.w && !it.bw ? (it.w.u === 'kg' ? it.w.v : it.w.u === 'lb' ? it.w.v * KG : U.wIn(it.w.v)) : null;
    if (t === 'wr' || t === 'wt') s.w = kg; else if (kg != null) notes.push(trimNum(it.w.v) + ' ' + (it.w.u || U.wu()));
    if (t === 'wr' || t === 'r') { s.r = it.amrap ? null : it.reps; if (it.reps == null && it.time != null) notes.push(clock(it.time)); }
    if (t === 't' || t === 'wt') s.t = it.time != null ? it.time : it.reps;   // "Plank 3 x 30" is 30 seconds
    if (t === 'd') { s.d = it.dist ? it.dist.v * (DIST_KM[it.dist.u] || 1) : null; s.t = it.time; }
    if (it.amrap) notes.push('as many reps as you can');
    else if (it.repsHi && (t === 'wr' || t === 'r')) notes.push(it.reps + '–' + it.repsHi + ' reps');
    if (it.timeHi) notes.push(clock(it.time) + '–' + clock(it.timeHi));
    notes.push(...it.notes);
    return { id: x.id, rest: it.rest != null ? it.rest : t === 'd' ? 0 : (S.set.rest || 90), note: notes.join(' · ').slice(0, 140), sets: Array.from({ length: planSets(it, t) }, () => Object.assign({}, s)) };
  }) };
}
function planFreeName(name) {
  const base = (name || '').trim() || 'Chatbot workout', taken = n => S.templates.some(t => t.name.toLowerCase() === n.toLowerCase());
  let n = base, k = 2; while (taken(n)) n = (base.slice(0, 36) + ' ' + k++); return n;
}
ACT.planSave = () => {
  if (!PLAN || !PLAN.read) return;
  const picked = PLAN.read.workouts.map((w, i) => [w, i]).filter(([, i]) => PLAN.keep[i]); if (!picked.length) return;
  const made = [];
  for (const [w, i] of picked) { const t = planTpl(w, planFreeName(PLAN.names[i])); t.id = uid('t'); t.created = Date.now(); made.push(t); S.templates.unshift(t); }
  S.templates.splice(0, made.length, ...made);   // in the plan's order, on top
  PLAN = null; save(); closeSheets(); checkAch(); snd('quest');
  toast(made.length === 1 ? `${made[0].name} saved` : `${made.length} workouts saved`, null, { icon: 'i-layers', gold: 1, action: 'tplStart', arg: made[0].id, label: 'Start' });
  TSEG = 'workouts'; if (CUR === 'train') rerender(); else go('train');
};
ACT.planEdit = () => {
  const i = PLAN.keep.indexOf(true); if (i < 0) return;
  DRAFT = planTpl(PLAN.read.workouts[i], planFreeName(PLAN.names[i])); save();
  PLAN = null; closeSheets(); openBuilder();
};

/* ============================================================
   LIVE WORKOUT — logging, previous numbers, live PRs, rest timer,
   guided focus mode, finish + summary, minimised bar
   ============================================================ */
const liveTotal = () => S.live ? sum(S.live.ex, e => e.sets.length) : 0;
const liveDone = () => S.live ? sum(S.live.ex, e => e.sets.filter(s => s.done).length) : 0;
const PREV = {};
function prevFor(exId) { if (!(exId in PREV)) PREV[exId] = prevSets(exId) || null; return PREV[exId]; }

function startWorkout(tplId) {
  if (S.live) {
    sheet(`<div class="shead"><div><div class="over em">Workout in progress</div><h3 style="margin-top:6px">${esc(S.live.name)}</h3></div></div>
      <p class="t2">You already have a workout going with ${liveDone()} sets logged. Finish or discard it before starting another.</p>
      <button class="btn primary block" data-a="sOpen">Back to ${esc(S.live.name)}</button>
      <button class="btn danger block" data-a="sDiscard">Discard it</button>`);
    return;
  }
  const t = tplId ? anyTpl(tplId) : null;
  for (const k in PREV) delete PREV[k];
  const ultra = S.disMode === 'ultra';
  S.live = {
    id: uid('w'), name: t ? t.name : 'Workout', tplId: t && !t.preset ? t.id : null, start: Date.now(), restEnd: 0, restTotal: 0, focus: 0,
    ex: t ? t.ex.map(e => ({ id: e.id, rest: Math.round((e.rest || 0) * (ultra ? .75 : 1)), note: e.note || '', sets: e.sets.map(s => ({ k: s.k || 'n', tw: s.w ?? null, tr: s.r ?? null, tt: s.t ?? null, td: s.d ?? null, w: null, r: null, t: null, d: null, done: 0 })) })) : [],
  };
  save(); snd('go'); buzz(30);
  openSession();
  if (!t) setTimeout(() => ACT.sAddEx(), 380);
}
function openSession() {
  if (!S.live) return;
  openLayer('session', `<div class="lhead">
      <button class="ibtn clear" data-a="sMin" aria-label="Minimise workout">${ic('i-down')}</button>
      <button style="flex:1;min-width:0;text-align:left" data-a="sRename" aria-label="Rename workout"><div class="over em n" id="s-clock">0:00</div><div id="s-name" style="font-weight:750;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(S.live.name)}</div></button>
      ${S.disMode === 'ultra' ? `<span class="ultra-tag">${ic('i-skull')}ULTRA</span>` : ''}
      <button class="ibtn ${S.live.focus ? 'em' : ''}" id="s-focus" data-a="sFocus" aria-label="Guided focus mode" aria-pressed="${!!S.live.focus}">${ic('i-target')}</button>
      <button class="btn primary sm" data-a="sFinish">Finish</button>
    </div><div class="lbody" id="s-body"></div><div class="restbar" id="s-rest" hidden></div>`, { onClose: () => { drawTabbar(); if (CUR === 'train' || CUR === 'home') rerender(); } });
  drawSession(true); Wake.on(); ensureTick(); tick();
}
ACT.sOpen = () => { closeSheets(); if (!S.live) return; if (LAYER && LAYER.kind === 'session') return; openSession(); };
ACT.sMin = () => closeLayer();
ACT.sFocus = () => { S.live.focus = S.live.focus ? 0 : 1; save(); const b = $('#s-focus'); if (b) { b.classList.toggle('em', !!S.live.focus); b.setAttribute('aria-pressed', !!S.live.focus); } drawSession(); };
ACT.sRename = () => {
  sheet(`<div class="shead"><div><h3>Rename</h3></div></div><input class="inp big" id="s-rn" value="${esc(S.live.name)}" maxlength="40" data-enter="sRenameOk" autocomplete="off"><button class="btn primary block" data-a="sRenameOk">Save name</button>`, { focus: '#s-rn' });
};
ACT.sRenameOk = () => { const v = ($('#s-rn').value || '').trim(); if (v) { S.live.name = v; save(); const n = $('#s-name'); if (n) n.textContent = v; } closeTopSheet(); };

function drawSession(first) {
  const b = $('#s-body'); if (!b || !S.live) return;
  const y = b.scrollTop;
  redrawKeeping(b, S.live.focus ? focusView() : listView());
  if (!first) b.scrollTop = y;
  drawRest();
}
function sessionStats() {
  let vol = 0, prs = 0;
  S.live.ex.forEach(e => { const t = exById(e.id).t; e.sets.forEach(s => { if (!s.done) return; if (s.pr) prs++; if (t === 'wr' && s.k !== 'w') vol += (s.w || 0) * (s.r || 0); }); });
  return { done: liveDone(), total: liveTotal(), vol, prs };
}
function statStrip() {
  const st = sessionStats();
  return `<div class="grid3" id="s-stats">${tile('Sets', `${st.done}<small>/ ${st.total}</small>`)}${tile('Volume', U.big(st.vol).replace(' ' + U.wu(), ''), U.wu())}${tile('Records', st.prs)}</div>`;
}
function listView() {
  const L = S.live;
  return `<div style="display:flex;flex-direction:column;gap:12px">${statStrip()}
    ${L.ex.map((e, i) => exCard(e, i)).join('') || `<div class="card flat">${emptyHTML('i-dumbbell', 'Empty workout', 'Add exercises as you go. Each one remembers what you did last time.')}</div>`}
    <button class="btn ghost block lg" data-a="sAddEx">${ic('i-plus')}Add exercise</button>
    <button class="btn quiet block" data-a="sDiscard" style="color:var(--bad)">Discard workout</button></div>`;
}
function setLabel(e, si) { const s = e.sets[si]; if (s.k === 'w') return 'W'; let n = 0; for (let i = 0; i <= si; i++) if (e.sets[i].k !== 'w') n++; return s.k === 'd' ? 'D' : s.k === 'f' ? 'F' : String(n); }
function hintVal(e, si, f) {
  const s = e.sets[si];
  if (s['t' + f] != null) return s['t' + f];
  const p = prevFor(e.id), ps = p && (p[si] || p[p.length - 1]);
  if (ps && ps[f] != null) return ps[f];
  if (f === 'w' && S.legacyW[e.id]) return S.legacyW[e.id];
  // same field from the set above in this workout
  for (let i = si - 1; i >= 0; i--) if (e.sets[i][f] != null) return e.sets[i][f];
  return null;
}
function exCard(e, i) {
  const x = exById(e.id), cs = cols(x.t), two = cs.length === 2;
  return `<div class="excard" id="sx-${i}">
    <div class="exh"><div class="grow"><button class="exn" data-a="exInfo" data-v="${x.id}" style="text-align:left">${esc(x.n)}</button><div class="exm">${MUSCLES[x.m] || ''}${e.rest ? ` · ${clock(e.rest)} rest` : ''}${S.prs[x.id] && S.prs[x.id].best ? ` · Best ${scoreShow(x.t, S.prs[x.id].best)}` : ''}</div></div><button class="ibtn sm clear" data-a="sExMenu" data-x="${i}" aria-label="Exercise options">${ic('i-more')}</button></div>
    ${e.note ? `<div class="small t2" style="padding:0 2px">${esc(e.note)}</div>` : ''}
    ${demoDrop(x, 's')}
    <div class="sethead ${two ? '' : 'c2'}"><span>Set</span><span>Previous</span>${cs.map(([, h]) => `<span>${h()}</span>`).join('')}<span></span></div>
    ${e.sets.map((s, si) => setRow(e, i, si)).join('')}
    <button class="addset" data-a="sAddSet" data-x="${i}">${ic('i-plus')}Add set</button></div>`;
}
function setRow(e, i, si) {
  const s = e.sets[si], x = exById(e.id), cs = cols(x.t), p = prevFor(e.id), ps = p && p[si];
  return `<div class="setrow ${cs.length === 2 ? '' : 'c2'} ${s.done ? 'done' : ''} ${s.pr ? 'pr' : ''}" id="sr-${i}-${si}">
    <button class="sn ${s.k === 'n' ? '' : s.k}" data-a="sKind" data-x="${i}" data-s="${si}" aria-label="Set type">${setLabel(e, si)}</button>
    <div class="pv n">${ps ? esc(setText(x.t, ps)) : (S.legacyW[e.id] && si === 0 ? esc(U.wf(S.legacyW[e.id])) : '—')}</div>
    ${cs.map(([f]) => { const h = hintVal(e, si, f); return `<input id="si-${i}-${si}-${f}" class="n" inputmode="${fieldMode(f)}" data-i="sVal" data-x="${i}" data-s="${si}" data-f="${f}" value="${fieldShow(f, s[f])}" placeholder="${h != null ? fieldShow(f, h) : f === 't' ? '0:00' : '—'}" aria-label="Set ${si + 1} ${f === 'w' ? 'weight' : f === 'r' ? 'reps' : f === 't' ? 'time' : 'distance'}" autocomplete="off" enterkeyhint="done">`; }).join('')}
    <button class="ck ${s.done ? 'on' : ''}" data-a="sDone" data-x="${i}" data-s="${si}" aria-label="Complete set" aria-pressed="${!!s.done}">${ic('i-check')}</button></div>`;
}
function patchRow(i, si, burst) {
  const el = $(`#sr-${i}-${si}`), e = S.live.ex[i]; if (!el) return;
  const tmp = document.createElement('div'); tmp.innerHTML = setRow(e, i, si);
  const nw = tmp.firstElementChild; el.replaceWith(nw);
  if (burst) { const ck = nw.querySelector('.ck'); ck.classList.add('burst'); }
  const st = $('#s-stats'); if (st) st.outerHTML = statStrip();
}
INP.sVal = (v, d) => {
  const e = S.live.ex[+d.x], s = e.sets[+d.s];
  s[d.f] = fieldParse(d.f, v);
  if (s.done) { s.pr = livePR(e, s) ? 1 : 0; }
  save();
};
document.addEventListener('focusout', e => {
  const el = e.target; if (!el.dataset || el.dataset.f !== 't') return;
  const v = parseClock(el.value); if (v != null) el.value = clock(v);
});
function livePR(e, s) {
  if (s.k === 'w') return false;
  const r = S.prs[e.id]; if (!r || !r.best) return false;
  const t = exById(e.id).t, v = setScore(t, s);
  return v > r.best * 1.0005;
}
function setOk(t, s) { return t === 'wr' || t === 'r' ? s.r > 0 : t === 't' || t === 'wt' ? s.t > 0 : t === 'd' ? (s.d > 0 || s.t > 0) : true; }
ACT.sDone = d => {
  const i = +d.x, si = +d.s, e = S.live.ex[i], s = e.sets[si], x = exById(e.id);
  if (s.done) { s.done = 0; s.pr = 0; patchRow(i, si); save(); if (S.live.focus) drawSession(); return; }
  for (const [f] of cols(x.t)) if (s[f] == null) { const h = hintVal(e, si, f); if (h != null) s[f] = h; }
  if (!setOk(x.t, s)) {
    const el = $(`#sr-${i}-${si}`); if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 420); }
    toast(x.t === 't' || x.t === 'wt' ? 'Enter a time first' : x.t === 'd' ? 'Enter a distance or time first' : 'Enter your reps first', null, { icon: 'i-info' });
    return;
  }
  s.done = 1; s.at = Date.now(); s.pr = livePR(e, s) ? 1 : 0;
  if (s.pr) { snd('pr'); buzz([20, 40, 80]); toast(`New record: ${x.n}, ${scoreLabel(x.t).toLowerCase()} ${scoreShow(x.t, setScore(x.t, s))}`, null, { gold: 1, icon: 'i-pr', ms: 3200 }); }
  else { snd('set'); buzz(14); }
  if (e.rest) startRest(e.rest);
  save();
  if (S.live.focus) drawSession(); else patchRow(i, si, true);
  if (liveDone() === liveTotal() && liveTotal() > 0) setTimeout(() => toast('Every set done. Tap Finish when you are ready.', null, { icon: 'i-trophy', ms: 3500 }), 700);
};
ACT.sKind = d => {
  const i = +d.x, si = +d.s, s = S.live.ex[i].sets[si];
  sheet(`<div class="shead"><div><h3>Set ${setLabel(S.live.ex[i], si)}</h3></div></div>
    <div class="list">${[['n', 'Normal set', 'Counts for volume and records'], ['w', 'Warm-up', 'Logged, but not counted'], ['d', 'Drop set', 'Lighter weight straight after'], ['f', 'To failure', 'Every rep you had']].map(([k, n, sub]) => `<button class="row press" data-a="sKindSet" data-x="${i}" data-s="${si}" data-v="${k}"><div class="ic ${s.k === k ? 'em' : ''}">${ic(s.k === k ? 'i-check' : 'i-dot')}</div><div class="grow"><div class="t">${n}</div><div class="s">${sub}</div></div></button>`).join('')}
    <button class="row press" data-a="sDelSet" data-x="${i}" data-s="${si}"><div class="ic">${ic('i-trash')}</div><div class="grow"><div class="t" style="color:var(--bad)">Delete set</div></div></button></div>`);
};
ACT.sKindSet = d => { const e = S.live.ex[+d.x]; e.sets[+d.s].k = d.v; if (d.v === 'w') e.sets[+d.s].pr = 0; save(); closeTopSheet(); drawSession(); };
ACT.sDelSet = d => { const e = S.live.ex[+d.x]; e.sets.splice(+d.s, 1); if (!e.sets.length) S.live.ex.splice(+d.x, 1); save(); closeTopSheet(); drawSession(); };
ACT.sAddSet = d => { const e = S.live.ex[+d.x], last = e.sets[e.sets.length - 1]; e.sets.push({ k: 'n', tw: last ? last.tw : null, tr: last ? last.tr : null, tt: last ? last.tt : null, td: last ? last.td : null, w: null, r: null, t: null, d: null, done: 0 }); save(); drawSession(); };
ACT.sAddEx = () => openPicker({ title: 'Add exercises', onDone: ids => { ids.forEach(id => { const t = exById(id).t; S.live.ex.push({ id, rest: t === 'd' ? 0 : Math.round((S.set.rest || 90) * (S.disMode === 'ultra' ? .75 : 1)), note: '', sets: Array.from({ length: t === 'd' ? 1 : 3 }, () => ({ k: 'n', tw: null, tr: null, tt: null, td: null, w: null, r: null, t: null, d: null, done: 0 })) }); }); save(); drawSession(); setTimeout(() => { const b = $('#s-body'); if (b && !S.live.focus) b.scrollTop = b.scrollHeight; }, 60); } });
ACT.sExMenu = d => {
  const i = +d.x, e = S.live.ex[i], x = exById(e.id);
  sheet(`<div class="shead"><div><h3>${esc(x.n)}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="card flat" style="display:flex;align-items:center;gap:12px;padding:12px 14px"><div style="flex:1"><div class="t" style="font-weight:650">Rest timer</div><div class="s small t3">Starts when you tick a set</div></div>
      <div class="stepper"><button data-a="sRest" data-x="${i}" data-v="-15" aria-label="Less rest">−</button><b class="n" id="s-rest-v" style="font-size:17px;min-width:62px">${e.rest ? clock(e.rest) : 'Off'}</b><button data-a="sRest" data-x="${i}" data-v="15" aria-label="More rest">+</button></div></div>
    <input class="inp" id="s-note" placeholder="Note for this exercise (seat height, grip…)" value="${esc(e.note)}" data-i="sNote" data-x="${i}" maxlength="120" autocomplete="off">
    <div class="list">
      <button class="row press" data-a="exInfo" data-v="${x.id}"><div class="ic">${ic('i-chart')}</div><div class="grow t">History and records</div></button>
      ${i > 0 ? `<button class="row press" data-a="sMove" data-x="${i}" data-v="-1"><div class="ic">${ic('i-arr-up')}</div><div class="grow t">Move up</div></button>` : ''}
      ${i < S.live.ex.length - 1 ? `<button class="row press" data-a="sMove" data-x="${i}" data-v="1"><div class="ic">${ic('i-arr-down')}</div><div class="grow t">Move down</div></button>` : ''}
      <button class="row press" data-a="sSwap" data-x="${i}"><div class="ic">${ic('i-swap')}</div><div class="grow t">Replace exercise</div></button>
      <button class="row press" data-a="sRemoveEx" data-x="${i}"><div class="ic">${ic('i-trash')}</div><div class="grow t" style="color:var(--bad)">Remove exercise</div></button>
    </div>`, { onClose: () => drawSession() });
};
INP.sNote = (v, d) => { S.live.ex[+d.x].note = v; save(); };
ACT.sRest = d => { const e = S.live.ex[+d.x]; e.rest = clamp((e.rest || 0) + (+d.v), 0, 600); save(); const v = $('#s-rest-v'); if (v) v.textContent = e.rest ? clock(e.rest) : 'Off'; };
ACT.sMove = d => { const i = +d.x, j = i + (+d.v), a = S.live.ex; [a[i], a[j]] = [a[j], a[i]]; save(); closeTopSheet(); };
ACT.sRemoveEx = d => { S.live.ex.splice(+d.x, 1); save(); closeTopSheet(); };
ACT.sSwap = d => { const i = +d.x; closeTopSheet(); openPicker({ title: 'Replace with', single: true, onDone: ([id]) => { const e = S.live.ex[i]; e.id = id; e.sets.forEach(s => { Object.assign(s, { w: null, r: null, t: null, d: null, tw: null, tr: null, tt: null, td: null, done: 0, pr: 0 }); }); save(); drawSession(); } }); };
ACT.sDiscard = () => {
  sheet(`<div class="shead"><div><div class="over" style="color:var(--bad)">Discard workout</div><h3 style="margin-top:6px">Throw it away?</h3></div></div>
    <p class="t2">${liveDone() ? `${plural(liveDone(), 'logged set')} will be lost. No XP is awarded.` : 'Nothing has been logged yet.'}</p>
    <button class="btn danger block lg" data-a="sDiscardOk">Discard workout</button><button class="btn ghost block" data-a="closeSheet">Keep training</button>`);
};
ACT.sDiscardOk = () => { S.live = null; save(); closeSheets(); closeLayer(); Wake.off(); toast('Workout discarded', null, { icon: 'i-trash' }); drawTabbar(); if (CUR === 'train' || CUR === 'home') rerender(); };

/* ---------- guided focus mode ---------- */
function curSet() { const L = S.live; for (let i = 0; i < L.ex.length; i++) { const si = L.ex[i].sets.findIndex(s => !s.done); if (si >= 0) return { i, si }; } return null; }
function focusView() {
  const L = S.live, c = curSet(), resting = L.restEnd > Date.now();
  if (!L.ex.length) return listView();
  if (!c) return `<div class="focusview">${emptyHTML('i-trophy', '', '')}<div class="disp" style="font-size:44px;margin-top:-18px">Every set done</div><div style="width:100%">${statStrip()}</div><button class="btn primary block lg" data-a="sFinish">Finish workout</button><button class="btn ghost block" data-a="sAddEx">${ic('i-plus')}Add another exercise</button></div>`;
  const e = L.ex[c.i], x = exById(e.id), s = e.sets[c.si], nSet = e.sets.length, p = prevFor(e.id), ps = p && p[c.si];
  if (resting) {
    return `<div class="focusview"><div class="over em" style="margin-top:6px">Rest</div>
      <div class="bigtimer" id="f-timer">${bigRing(clamp((L.restEnd - Date.now()) / 1000 / (L.restTotal || 1), 0, 1))}<div class="in"><div class="tv n" id="f-t">${clock((L.restEnd - Date.now()) / 1000)}</div><div class="small t3" style="margin-top:6px">of ${clock(L.restTotal)}</div></div></div>
      <div style="display:flex;gap:10px"><button class="btn ghost" data-a="restAdj" data-v="-15">−15s</button><button class="btn ghost" data-a="restAdj" data-v="15">+15s</button><button class="btn primary" data-a="restSkip">Skip rest</button></div>
      <div class="card flat" style="width:100%;text-align:left"><div class="over">Up next</div><div style="font-weight:750;font-size:18px;margin-top:5px">${esc(x.n)}</div><div class="small t3" style="margin-top:3px">Set ${setLabel(e, c.si)} of ${nSet} · ${esc(cols(x.t).map(([f]) => { const h = s[f] ?? hintVal(e, c.si, f); return h != null ? fieldShow(f, h) + (f === 'w' ? ' ' + U.wu() : f === 'r' ? ' reps' : f === 'd' ? ' ' + U.du() : '') : '—'; }).join(' × '))}</div>${demoDrop(x, 'f')}</div></div>`;
  }
  const field = f => { const v = s[f] ?? hintVal(e, c.si, f); const lab = f === 'w' ? U.wu() : f === 'r' ? 'reps' : f === 't' ? 'time' : U.du();
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px"><div class="lbl">${lab}</div><div class="stepper"><button data-a="fStep" data-f="${f}" data-v="-1" aria-label="Less">−</button><b class="n" style="min-width:86px;font-size:30px">${v != null ? fieldShow(f, v) : '—'}</b><button data-a="fStep" data-f="${f}" data-v="1" aria-label="More">+</button></div></div>`; };
  const exIdx = c.i + 1;
  return `<div class="focusview">
    <div class="over em">Exercise ${exIdx} of ${L.ex.length} · Set ${setLabel(e, c.si)} of ${nSet}${s.k === 'w' ? ' · warm-up' : ''}</div>
    <div class="disp" style="font-size:44px;text-wrap:balance">${esc(x.n)}</div>
    ${x.c ? `<p class="t2" style="max-width:320px">${esc(x.c)}</p>` : ''}
    <div style="width:100%;text-align:left">${demoDrop(x, 'f')}</div>
    <div class="small t3">Last time: ${ps ? esc(setText(x.t, ps)) : 'first time'}${S.prs[x.id] && S.prs[x.id].best ? ` · Best ${scoreShow(x.t, S.prs[x.id].best)}` : ''}</div>
    <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;margin:6px 0">${cols(x.t).map(([f]) => field(f)).join('')}</div>
    <button class="btn primary block lg" data-a="sDone" data-x="${c.i}" data-s="${c.si}">${ic('i-check')}Log set${e.rest ? ' · rest ' + clock(e.rest) : ''}</button>
    <button class="btn quiet block" data-a="sFocus">Show all sets</button>
    ${statStrip()}</div>`;
}
function bigRing(pct) { const r = 112, c = 2 * Math.PI * r; return `<svg width="240" height="240" aria-hidden="true"><circle cx="120" cy="120" r="${r}" fill="none" stroke="#23232E" stroke-width="10"/><circle id="f-ring" cx="120" cy="120" r="${r}" fill="none" stroke="url(#gHot)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}" style="transition:stroke-dashoffset .3s linear"/></svg>`; }
ACT.fStep = d => {
  const c = curSet(); if (!c) return;
  const e = S.live.ex[c.i], s = e.sets[c.si], f = d.f, dir = +d.v;
  let v = s[f] ?? hintVal(e, c.si, f) ?? 0;
  if (f === 'w') { const disp = U.w(v) + dir * U.wStep(); v = U.wIn(Math.max(0, Math.round(disp / U.wStep()) * U.wStep())); }
  else if (f === 'r') v = Math.max(0, Math.round(v) + dir);
  else if (f === 't') v = Math.max(0, v + dir * 5);
  else if (f === 'd') v = Math.max(0, U.dIn(Math.round((U.d(v) + dir * .1) * 10) / 10));
  s[f] = v; snd('tap'); save(); drawSession();
};

/* ---------- rest timer ---------- */
let REST_FLASH = 0;
function startRest(sec) { if (!S.live || !sec) return; S.live.restEnd = Date.now() + sec * 1000; S.live.restTotal = sec; REST_FLASH = 0; ensureTick(); drawRest(); }
ACT.restAdj = d => { if (!S.live || !S.live.restEnd) return; S.live.restEnd += (+d.v) * 1000; S.live.restTotal = Math.max(5, S.live.restTotal + (+d.v)); if (S.live.restEnd < Date.now()) S.live.restEnd = Date.now(); save(); drawRest(); tick(); };
ACT.restSkip = () => { if (!S.live) return; S.live.restEnd = 0; REST_FLASH = 0; save(); drawRest(); if (S.live.focus) drawSession(); };
function drawRest() {
  const host = $('#s-rest'); if (!host || !S.live) return;
  const L = S.live, left = (L.restEnd - Date.now()) / 1000;
  if (S.live.focus || (left <= 0 && !REST_FLASH)) { host.hidden = true; return; }
  host.hidden = false;
  const done = left <= 0, pct = done ? 1 : 1 - left / L.restTotal;
  // the time gets the whole top row; the -15 / +15 buttons sit on their own row under it, so they can never cover it
  host.innerHTML = `<div class="rb ${done ? 'done' : ''}"><div class="rb-top">${ring(pct, 46, 5, done ? '#3DDC97' : 'url(#gHot)', ic(done ? 'i-check' : 'i-hourglass'))}
    <div class="rb-time"><div class="over">${done ? 'Rest over' : 'Resting'}</div><div class="rt n" id="rb-t">${done ? 'Go' : clock(left)}</div></div>
    ${done ? `<button class="btn ghost sm" data-a="restSkip">Hide</button>` : `<button class="btn primary sm" data-a="restSkip">Skip</button>`}</div>
    ${done ? '' : `<div class="rb-adj"><button class="btn ghost sm" data-a="restAdj" data-v="-15" aria-label="15 seconds less rest">−15s</button><button class="btn ghost sm" data-a="restAdj" data-v="15" aria-label="15 seconds more rest">+15s</button></div>`}</div>`;
  const svg = host.querySelector('.ringw svg circle.ring-fg'); if (svg) svg.style.transition = 'stroke-dashoffset .25s linear';
}

/* ---------- one ticker for the workout clock, rest and tools ---------- */
let TICK = 0;
function ensureTick() { if (!TICK) TICK = setInterval(tick, 250); }
function tick() {
  const toolOn = typeof TOOL !== 'undefined' && TOOL.run;
  if (!S.live && !toolOn) { clearInterval(TICK); TICK = 0; return; }
  if (S.live) {
    const L = S.live, el = clock((Date.now() - L.start) / 1000);
    const c = $('#s-clock'); if (c) c.textContent = el;
    const m = $('#mb-clock'); if (m) m.textContent = el;
    if (L.restEnd) {
      const left = (L.restEnd - Date.now()) / 1000;
      if (left <= 0) {
        L.restEnd = 0; REST_FLASH = Date.now(); save();
        snd('rest'); buzz([60, 50, 60, 50, 120]);
        if (L.focus) drawSession(); else drawRest();
        if (!(LAYER && LAYER.kind === 'session')) toast('Rest over. Next set.', null, { icon: 'i-hourglass', action: 'sOpen', label: 'Open' });
      } else {
        const t = $('#rb-t'); if (t) t.textContent = clock(left);
        const rf = $('#s-rest .ring-fg'); if (rf) { const len = +rf.getAttribute('stroke-dasharray'); rf.setAttribute('stroke-dashoffset', (len * (left / L.restTotal)).toFixed(2)); }
        const ft = $('#f-t'); if (ft) ft.textContent = clock(left);
        const fr = $('#f-ring'); if (fr) { const len = +fr.getAttribute('stroke-dasharray'); fr.setAttribute('stroke-dashoffset', (len * (1 - left / L.restTotal)).toFixed(1)); }
      }
    } else if (REST_FLASH && Date.now() - REST_FLASH > 4000) { REST_FLASH = 0; drawRest(); }
  }
  if (toolOn) toolTick();
}
function miniBar() {
  const L = S.live;
  return `<button class="minibar" data-a="sOpen" aria-label="Resume ${esc(L.name)}"><span class="pulse"></span><div class="grow" style="text-align:left"><b>${esc(L.name)}</b><div class="small t3"><span id="mb-clock" class="n">${clock((Date.now() - L.start) / 1000)}</span> · ${liveDone()} of ${liveTotal()} sets</div></div><span class="btn primary sm">Resume</span></button>`;
}

/* ---------- finish ---------- */
ACT.sFinish = () => {
  const L = S.live; if (!L) return;
  const typed = [], empty = [];
  L.ex.forEach(e => e.sets.forEach(s => { if (s.done) return; (s.w != null || s.r != null || s.t != null || s.d != null ? typed : empty).push(s); }));
  const done = liveDone();
  if (!done && !typed.length) {
    sheet(`<div class="shead"><div><h3>Nothing logged yet</h3></div></div><p class="t2">Tick off at least one set to finish. Or throw this one away.</p>
      <button class="btn primary block" data-a="closeSheet">Keep training</button><button class="btn danger block" data-a="sDiscardOk">Discard workout</button>`);
    return;
  }
  if (typed.length || empty.length) {
    sheet(`<div class="shead"><div><div class="over em">Finish workout</div><h3 style="margin-top:6px">${plural(typed.length + empty.length, 'set')} not ticked</h3></div></div>
      <p class="t2">${typed.length ? `${plural(typed.length, 'set')} ${typed.length === 1 ? 'has' : 'have'} numbers but no tick. ` : ''}${empty.length ? `${plural(empty.length, 'empty set')} will be dropped.` : ''}</p>
      ${typed.length ? `<button class="btn primary block lg" data-a="sFinishOk" data-v="1">Count them and finish</button>` : ''}
      <button class="btn ${typed.length ? 'ghost' : 'primary'} block" data-a="sFinishOk" data-v="0">Finish with ${plural(done, 'ticked set')}</button>
      <button class="btn quiet block" data-a="closeSheet">Keep training</button>`);
    return;
  }
  completeWorkout(false);
};
ACT.sFinishOk = d => { closeSheets(); completeWorkout(d.v === '1'); };
function completeWorkout(countTyped) {
  const L = S.live; if (!L) return;
  if (countTyped) L.ex.forEach(e => { const t = exById(e.id).t; e.sets.forEach((s, si) => { if (s.done) return; if (s.w != null || s.r != null || s.t != null || s.d != null) { for (const [f] of cols(t)) if (s[f] == null) { const h = hintVal(e, si, f); if (h != null) s[f] = h; } if (setOk(t, s)) s.done = 1; } }); });
  const end = Date.now();
  const ex = L.ex.map(e => ({ id: e.id, note: e.note || '', sets: e.sets.filter(s => s.done).map(s => ({ k: s.k, w: s.w ?? null, r: s.r ?? null, t: s.t ?? null, d: s.d ?? null })) })).filter(e => e.sets.length);
  let vol = 0, sets = 0; const prs = [];
  ex.forEach(e => {
    const t = exById(e.id).t; let best = 0;
    e.sets.forEach(s => { if (s.k === 'w') return; sets++; if (t === 'wr') vol += (s.w || 0) * (s.r || 0); best = Math.max(best, setScore(t, s)); });
    const r = S.prs[e.id]; if (r && r.best && best > r.best * 1.0005) prs.push({ id: e.id, v: best, old: r.best });
  });
  const xp = clamp(25 + sets * 3 + Math.min(prs.length, 3) * 12, 25, 150);
  const rec = { id: L.id, name: L.name || 'Workout', tplId: L.tplId, start: L.start, end, ex, sets, vol, prs, xp };
  S.workouts.unshift(rec);
  ex.forEach(e => notePR(e, rec));
  S.life.workouts++; S.life.sets += sets; S.life.volume += vol; S.life.prs += prs.length;
  const tpl = tplById(L.tplId); if (tpl) tpl.lastDone = end;
  const changed = tpl ? tplChanged(tpl, ex) : !L.tplId;
  S.live = null; for (const k in PREV) delete PREV[k];
  closeLayer(true); Wake.off();
  workoutSummary(rec, tpl, changed);
  award('str', xp, 'Workout complete', { quiet: true });
  drawTabbar(); if (CUR === 'train' || CUR === 'home') rerender();
}
function tplChanged(tpl, ex) {
  if (tpl.ex.length !== ex.length) return true;
  return tpl.ex.some((e, i) => e.id !== ex[i].id || e.sets.length !== ex[i].sets.filter(s => s.k !== 'w').length);
}
function workoutSummary(w, tpl, changed) {
  const stl = statLvl(S.xp.str + w.xp);
  pushPopup(`<div class="modal" role="dialog" aria-modal="true"><div class="scrim"></div><div class="mcard" style="max-width:360px;padding-top:26px">
    ${embersHTML(12, 21)}
    <div class="over em">Workout complete</div>
    <h2>${esc(w.name)}</h2>
    <div class="small t3" style="margin-top:6px">${esc(new Date(w.start).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }))} · ${durWords(w.end - w.start)}</div>
    <div class="grid3" style="margin:18px 0 12px;text-align:left">${tile('Volume', U.big(w.vol).replace(' ' + U.wu(), ''), U.wu())}${tile('Sets', w.sets)}${tile('Records', w.prs.length)}</div>
    ${w.prs.length ? `<div class="list" style="text-align:left;margin-bottom:12px">${w.prs.map(p => { const x = exById(p.id); return `<div class="row" style="min-height:50px"><div class="ic gd">${ic('i-pr')}</div><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${scoreLabel(x.t)} ${scoreShow(x.t, p.v)} · up from ${scoreShow(x.t, p.old)}</div></div></div>`; }).join('')}</div>` : ''}
    <div style="text-align:left;margin-bottom:16px"><div style="display:flex;justify-content:space-between;margin-bottom:7px"><span class="over em">+${w.xp} Strength XP</span><span class="tiny t3 n">Strength level ${stl.level}</span></div>${heat(stl.pct)}</div>
    ${!tpl && !w.tplId ? `<button class="btn ghost block" data-a="tplFromW" data-v="${w.id}" style="margin-bottom:8px">${ic('i-layers')}Save as a workout</button>` : ''}
    ${tpl && changed ? `<button class="btn ghost block" data-a="tplUpdate" data-v="${w.id}" style="margin-bottom:8px">${ic('i-refresh')}Update ${esc(tpl.name)}</button>` : ''}
    <button class="btn primary block" data-a="popClose">Done</button>
  </div></div>`);
}
ACT.tplUpdate = d => {
  const w = S.workouts.find(x => x.id === d.v), t = w && tplById(w.tplId); if (!t) return;
  t.ex = w.ex.map(e => { const old = t.ex.find(o => o.id === e.id); return { id: e.id, rest: old ? old.rest : (S.set.rest || 90), note: old ? old.note : '', sets: e.sets.filter(s => s.k !== 'w').map(s => ({ k: 'n', w: s.w, r: s.r, t: s.t, d: s.d })) }; }).filter(e => e.sets.length);
  t.updated = Date.now(); save(); closePopup(); toast(`${t.name} updated`, null, { icon: 'i-refresh' });
};

/* ============================================================
   TODAY — character, attributes, quests, contract, training,
   fuel, the big picture, quick log
   ============================================================ */
function greeting() { const h = hourNow(); return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
SCREENS.home = {
  tab: 1,
  head: () => `<div class="ttl"><div class="eyebrow">${esc(greeting())} · Day ${daysOnPath()}</div><h1>${esc(S.name || "Forge")}</h1></div>
    ${flamePill()}${cloudBtn()}<button class="ibtn" data-a="go" data-v="prefs" aria-label="Settings">${ic('i-gear')}</button>`,
  render() {
    return [movedCard(), WEB ? videoCard() : '', heroCard(), riskBanner(), attrStrip(), questCard(), contractCard(), directiveCard(), trainCard(), fuelCard(), bigPictureCard(), pathsGrid()].filter(Boolean).join('');
  },
};
function heroCard() {
  const o = overall(), st = stageFor(o.level), nx = STAGES[st + 1], dx = xpToday();
  return `<div class="card steel glow-edge" style="padding:0" data-a="go" data-v="me" role="button" tabindex="0" aria-label="Your character">
    ${embersHTML(3 + st * 2, 5)}
    ${S.disMode === 'ultra' ? `<span class="ultra-tag" style="position:absolute;top:14px;left:16px;z-index:2">${ic('i-skull')}ULTRA</span>` : ''}
    <div class="char">
      <div class="av"><div class="av-glow"></div>${avatarSVG(st, 150)}</div>
      <div class="lvlbox"><div class="over em" style="margin-bottom:6px">Level</div><div class="lvlnum n">${o.level}</div><div style="margin-top:10px"><span class="plate">${ic('i-crown')}${rankFor(o.level)}</span></div></div>
      <div class="info" style="text-align:right"><div style="font-family:var(--display);font-weight:800;font-size:19px;letter-spacing:.08em;text-transform:uppercase">${STAGES[st].name}</div>
        ${S.title ? `<div class="tiny" style="color:var(--gold);font-weight:700;letter-spacing:.06em;margin-top:2px">${esc(S.title)}</div>` : `<div class="tiny t3" style="margin-top:2px">${nx ? `Evolves at level ${nx.at}` : 'Final form'}</div>`}</div>
      <div class="xpline">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="small t2 n"><b style="color:var(--fg)">${fmt(o.cur)}</b> / ${fmt(o.need)} XP to level ${o.level + 1}</span>${dx ? `<span class="small n" style="color:var(--gold);font-weight:800">+${fmt(dx)} today</span>` : `<span class="small t3">No XP yet today</span>`}</div>
        ${heat(o.pct)}
      </div>
    </div></div>`;
}
function riskBanner() {
  const n = S.streak.count, t = today();
  if (!n || S.streak.last === t || S.streak.last !== daysAgo(1) || hourNow() < 17) return '';
  return `<div class="card" style="display:flex;align-items:center;gap:12px;border-color:rgba(255,140,66,.35);background:linear-gradient(90deg,rgba(255,107,26,.16),rgba(255,107,26,.04))">
    <svg style="width:34px;height:34px;flex:none"><use href="#i-flame"/></svg>
    <div style="flex:1;min-width:0"><div style="font-weight:750">Your ${n}-day streak ends at midnight</div><div class="small t2">Log anything at all to keep it alive.</div></div>
    <button class="btn primary sm" data-a="quick">Log</button></div>`;
}
function attrStrip() {
  return `<div class="card" style="padding:14px 8px 12px"><div style="display:grid;grid-template-columns:repeat(5,1fr)">${STATS.map(s => { const l = statLvl(S.xp[s.id]);
    return `<button data-a="go" data-v="${s.go}" style="display:flex;flex-direction:column;align-items:center;gap:6px" aria-label="${s.name} level ${l.level}">
      ${ring(l.pct, 54, 5, s.hex, `<svg style="width:20px;height:20px;stroke:${s.hex};fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#${s.icon}"/></svg>`)}
      <span class="disp n" style="font-size:20px;line-height:1">${l.level}</span><span class="tiny" style="font-weight:800;letter-spacing:.12em;color:var(--fg-3)">${s.ab}</span></button>`; }).join('')}</div></div>`;
}
function questCard() {
  const qs = dailyQuests(), done = qs.filter(q => S.q.done[q.id]).length;
  return `<div class="sec"><h2>Daily quests</h2><span class="meta n">${done} of ${qs.length}${S.q.chest ? ' · chest opened' : ''}</span></div>
    <div class="list">${qs.map(q => { const d = S.q.done[q.id]; return `<div class="row"><div class="ic ${d ? 'gd' : 'em'}">${ic(d ? 'i-check' : q.ic)}</div><div class="grow"><div class="t ${d ? 'done-t' : ''}">${esc(q.n)}</div></div>${d ? `<span class="tag gd">Done</span>` : ''}</div>`; }).join('')}
      <div class="row" style="min-height:52px"><div class="ic ${S.q.chest ? 'gd' : ''}">${ic('i-chest')}</div><div class="grow">${heat(done / qs.length, 'gold thin')}</div><span class="tiny n" style="font-weight:800;color:${S.q.chest ? 'var(--gold)' : 'var(--fg-3)'}">${S.q.chest ? 'CLAIMED' : '+' + (S.disMode === 'ultra' ? 90 : 45) + ' XP'}</span></div></div>`;
}
function contractCard() {
  const nn = S.habits.filter(h => h.nn), done = nn.filter(h => doneToday(h)).length;
  if (!nn.length) return '';
  return `<div class="sec"><h2>Today's contract</h2><span class="meta n">${done} of ${nn.length}</span></div>
    <div class="list">${nn.map(h => habitRow(h, true)).join('')}</div>`;
}
function directiveCard() {
  if (S.disMode !== 'ultra') return '';
  S.day.dir = S.day.dir || {};
  return `<div class="sec"><h2 style="color:#FF6A4A">Ultra directives</h2><span class="meta">No negotiation</span></div>
    <div class="list" style="border-color:rgba(255,70,50,.3)">${todaysDirectives().map(([id, n]) => { const on = !!S.day.dir[id]; return `<div class="row"><button class="ck ${on ? 'on' : ''}" data-a="dirTog" data-v="${id}" aria-pressed="${on}" aria-label="${esc(n)}">${ic('i-check')}</button><div class="grow"><div class="t ${on ? 'done-t' : ''}">${esc(n)}</div></div><span class="tag ${on ? '' : 'red'}">+20</span></div>`; }).join('')}</div>`;
}
function trainCard() {
  if (S.live) return `<div class="sec"><h2>Training</h2></div><div class="card" style="display:flex;align-items:center;gap:14px;border-color:rgba(255,140,66,.35)"><span class="minibar pulse" style="all:unset;width:10px;height:10px;border-radius:50%;background:var(--ember);animation:pulse 1.6s infinite;flex:none"></span><div style="flex:1;min-width:0"><div style="font-weight:750">${esc(S.live.name)} in progress</div><div class="small t3">${liveDone()} of ${liveTotal()} sets done</div></div><button class="btn primary sm" data-a="sOpen">Resume</button></div>`;
  const t = suggestTpl(), trainedToday = workoutsOn(today()).length;
  return `<div class="sec"><h2>Training</h2><button class="link" data-a="go" data-v="train">All workouts</button></div>
    <div class="card" style="display:flex;align-items:center;gap:14px">
      <div class="ic" style="width:48px;height:48px;border-radius:15px;background:var(--ember-a);display:flex;align-items:center;justify-content:center;flex:none"><svg style="width:24px;height:24px;stroke:var(--ember-2);fill:none;stroke-width:2;stroke-linecap:round"><use href="#i-dumbbell"/></svg></div>
      <div style="flex:1;min-width:0">${trainedToday ? `<div style="font-weight:750">Trained today</div><div class="small t3">${esc(workoutsOn(today())[0].name)} · ${plural(workoutsOn(today())[0].sets, 'set')}</div>`
        : t ? `<div class="over em">Up next</div><div style="font-weight:750;font-size:17px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.name)}</div><div class="small t3">${tplStats(t).ex} exercises · ${sinceText(lastDone(t.id))}</div>`
        : `<div style="font-weight:750">Build your first workout</div><div class="small t3">Your exercises, your sets, your rest.</div>`}</div>
      ${trainedToday ? `<button class="btn ghost sm" data-a="wOpen" data-v="${workoutsOn(today())[0].id}">View</button>` : t ? `<button class="play" data-a="tplStart" data-v="${t.id}" aria-label="Start ${esc(t.name)}">${ic('i-play')}</button>` : `<button class="btn primary sm" data-a="tplNew">Build</button>`}
    </div>`;
}
function fuelCard() {
  const t = today(), w = S.nut.water[t] || 0, p = S.nut.log[t] || 0;
  return `<div class="grid2">
    <button class="tile" data-a="go" data-v="fuel" style="text-align:left"><div class="k" style="display:flex;justify-content:space-between">Protein<span style="color:${p >= S.nut.target ? 'var(--gold)' : 'var(--fg-4)'}">${p >= S.nut.target ? '✓' : ''}</span></div><div class="v n">${p}<small>/ ${S.nut.target}g</small></div><div class="bar" style="margin-top:10px"><i style="width:${clamp(p / S.nut.target, 0, 1) * 100}%"></i></div></button>
    <div class="tile"><div class="k" style="display:flex;justify-content:space-between">Water<button data-a="water" data-v="1" style="color:var(--water);font-weight:800" aria-label="Add a cup of water">+ cup</button></div><div class="v n">${w}<small>/ ${S.nut.cups} cups</small></div><div class="bar" style="margin-top:10px"><i style="width:${clamp(w / S.nut.cups, 0, 1) * 100}%;background:var(--water)"></i></div></div></div>`;
}
function pathsGrid() {
  const P = [['mind', 'Mind', 'i-mind', 'Journal and wins'], ['social', 'Social', 'i-users', 'Weekly challenges'], ['skills', 'Skills', 'i-star', `${SKILLS.length}+ to master`], ['fuel', 'Fuel', 'i-fuel', 'Protein and water'],
    ['photos', 'Photos', 'i-cam', 'Then versus now'], ['tools', 'Timers', 'i-timer', 'Focus, intervals, breath'], ['report', 'Report', 'i-bars', 'Your week, honestly'], ['ranks', 'Ranks', 'i-trophy', 'Leaderboard']];
  return `<div class="sec"><h2>Paths</h2></div><div class="grid2">${P.map(([id, n, i, s]) => `<button class="path" data-a="go" data-v="${id}"><span class="pi">${ic(i)}</span><span><b>${n}</b><span>${s}</span></span></button>`).join('')}</div>`;
}

/* ---------- the big picture ---------- */
let BPH = 90;
function bigPictureCard() {
  const W = 352, H = 236, L = 30, R = W - 12, T = 16, B = H - 34, XMAX = 365, YMAX = 50;
  const px = v => L + clamp(v, 0, XMAX) / XMAX * (R - L), py = v => B - clamp(v, 0, YMAX) / YMAX * (B - T);
  const rng = mulberry32(42), pop = [];
  let dots = '';
  for (let i = 0; i < 260; i++) {
    const days = Math.floor(Math.pow(rng(), 2.1) * 358) + 2, grit = rng();
    const lv = Math.min(48, Math.round(Math.pow(days, .72) * (.1 + grit * .42) * (.75 + rng() * .5)));
    pop.push({ days, lv });
    dots += `<circle cx="${px(days).toFixed(1)}" cy="${py(lv).toFixed(1)}" r="2.1" fill="#4A4A58" opacity=".7"/>`;
  }
  const curve = q => { let d = ''; for (let x = 5; x <= XMAX; x += 15) d += (d ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(Math.pow(x, .72) * (.1 + q * .42) * 1.02).toFixed(1); return d; };
  const days = Math.min(XMAX, daysOnPath()), lv = overall().level;
  const ahead = Math.round(100 * pop.filter(p => p.lv < lv || (p.lv === lv && p.days > days)).length / pop.length);
  const pace = totalXp() / Math.max(1, daysOnPath());
  const fut = levelFromXp(totalXp() + pace * BPH, 100, 90).level, fx = Math.min(XMAX, days + BPH);
  const lbl = (x, y, t, c, a = 'start') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="ax" style="fill:${c};font-weight:800">${t}</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Where you stand compared with others who started">
    ${[0, 10, 20, 30, 40, 50].map(v => `<line x1="${L}" x2="${R}" y1="${py(v)}" y2="${py(v)}" class="grid-l"/><text x="${L - 6}" y="${py(v) + 3.5}" text-anchor="end" class="ax n">${v}</text>`).join('')}
    ${[0, 90, 180, 270, 365].map(v => `<text x="${px(v)}" y="${B + 14}" text-anchor="middle" class="ax n">${v}</text>`).join('')}
    <text x="${(L + R) / 2}" y="${H - 4}" text-anchor="middle" class="ax">Days since starting</text>
    ${dots}
    <path d="${curve(.5)}" fill="none" stroke="#8A8A98" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"/>
    <path d="${curve(.9)}" fill="none" stroke="#FFB547" stroke-width="1.2" stroke-dasharray="3 4" opacity=".55"/>
    ${lbl(R, py(Math.pow(XMAX, .72) * .31 * 1.02) - 5, 'Median', '#8A8A98', 'end')}${lbl(R, py(Math.min(YMAX, Math.pow(XMAX, .72) * .478 * 1.02)) - 5, 'Top 10%', '#FFB547', 'end')}
    ${totalXp() > 0 ? `<path d="M${px(days).toFixed(1)} ${py(lv).toFixed(1)}L${px(fx).toFixed(1)} ${py(Math.min(YMAX, fut)).toFixed(1)}" stroke="#FFC547" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>
      <circle cx="${px(fx).toFixed(1)}" cy="${py(Math.min(YMAX, fut)).toFixed(1)}" r="6" fill="#0E0E14" stroke="#FFC547" stroke-width="2"/>` : ''}
    <circle cx="${px(days).toFixed(1)}" cy="${py(lv).toFixed(1)}" r="11" fill="rgba(255,107,26,.22)"><animate attributeName="r" values="8;14;8" dur="2.4s" repeatCount="indefinite"/></circle>
    <circle cx="${px(days).toFixed(1)}" cy="${py(lv).toFixed(1)}" r="5.5" fill="#FF6B1A" stroke="#0E0E14" stroke-width="2"/>
    ${lbl(Math.min(px(days) + 10, R - 30), Math.max(py(lv) - 10, 12), 'YOU', '#FF8C42')}
  </svg>`;
  return `<div class="sec"><h2>The big picture</h2><span class="meta">Where you stand</span></div>
    <div class="card">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <div><div class="big-num n" style="font-size:44px;color:var(--ember-2)">${ahead}%</div><div class="small t2" style="margin-top:4px">of people who started are behind you</div></div>
        <div style="text-align:right"><div class="big-num n" style="font-size:44px;color:var(--gold)">${fut}</div><div class="small t2" style="margin-top:4px">your level in ${BPH === 365 ? 'a year' : BPH + ' days'} at this pace</div></div>
      </div>
      <div class="chart" style="margin-top:12px">${svg}</div>
      <div class="legend"><span><i style="background:#4A4A58;border-radius:50%"></i>Others</span><span><i style="background:#FF6B1A;border-radius:50%"></i>You, day ${daysOnPath()}</span><span><i style="background:none;border:2px solid #FFC547;border-radius:50%"></i>Your pace</span></div>
      <div class="seg" style="margin-top:12px">${[30, 90, 365].map(v => `<button class="${BPH === v ? 'on' : ''}" data-a="bph" data-v="${v}">${v === 365 ? '1 year' : v + ' days'}</button>`).join('')}</div>
      <p class="tiny t3" style="margin-top:10px">An illustrative model of ${pop.length} people who started. Most stop within the first month; the chart is won by staying on it.</p>
    </div>`;
}
ACT.bph = d => { BPH = +d.v; rerender(); };

/* ---------- quick log (the centre button) ---------- */
ACT.quick = () => {
  const t = today(), w = S.nut.water[t] || 0;
  sheet(`<div class="shead"><div><div class="over em">Quick log</div><h3 style="margin-top:6px">What did you do?</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="quickgrid">
      ${S.live ? `<button class="qa hero" data-a="sOpen"><span class="qi">${ic('i-play')}</span>Resume ${esc(S.live.name)}</button>`
        : `<button class="qa hero" data-a="qStart"><span class="qi">${ic('i-dumbbell')}</span>Start a workout</button>`}
      <button class="qa" data-a="go" data-v="habits"><span class="qi">${ic('i-habit')}</span>Habits</button>
      <button class="qa" data-a="qWin"><span class="qi">${ic('i-bolt')}</span>A win</button>
      <button class="qa" data-a="go" data-v="mind"><span class="qi">${ic('i-book')}</span>Journal</button>
      <button class="qa" data-a="water" data-v="1" data-close="1"><span class="qi" style="background:var(--water-a)"><svg style="width:21px;height:21px;stroke:var(--water);fill:none;stroke-width:1.9"><use href="#i-drop"/></svg></span>Water ${w}/${S.nut.cups}</button>
      <button class="qa" data-a="qProtein"><span class="qi">${ic('i-fuel')}</span>Protein</button>
      <button class="qa" data-a="go" data-v="social"><span class="qi">${ic('i-users')}</span>Social rep</button>
      <button class="qa" data-a="go" data-v="skills"><span class="qi">${ic('i-star')}</span>Practise</button>
      <button class="qa" data-a="measOpen"><span class="qi">${ic('i-scale')}</span>Body</button>
      <button class="qa" data-a="go" data-v="tools"><span class="qi">${ic('i-timer')}</span>Timer</button>
    </div>`);
};
ACT.qStart = () => {
  const list = S.templates;
  setSheet(`<div class="shead"><div><div class="over em">Start a workout</div><h3 style="margin-top:6px">Pick one</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="list">${list.map(t => `<button class="row press" data-a="tplStart" data-v="${t.id}"><div class="ic em">${ic('i-play')}</div><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${tplStats(t).ex} exercises · ${sinceText(lastDone(t.id))}</div></div></button>`).join('')}
      <button class="row press" data-a="startEmpty"><div class="ic">${ic('i-plus')}</div><div class="grow"><div class="t">Empty workout</div><div class="s">Add exercises as you go</div></div></button>
      <button class="row press" data-a="tplNew"><div class="ic">${ic('i-layers')}</div><div class="grow"><div class="t">Build a new workout</div><div class="s">Save it to run again</div></div></button></div>`);
};
ACT.qWin = () => {
  setSheet(`<div class="shead"><div><div class="over em">Mind · +10 XP</div><h3 style="margin-top:6px">Log a win</h3></div></div>
    <input class="inp" id="qw-in" placeholder="Small victory. Name it." maxlength="70" data-enter="qWinOk" autocomplete="off">
    <button class="btn primary block lg" data-a="qWinOk">Bank it</button>`);
  setTimeout(() => { const i = $('#qw-in'); if (i) i.focus(); }, 80);
};
ACT.qWinOk = () => { const v = ($('#qw-in').value || '').trim(); if (!v) { toast('Name the win first', null, { icon: 'i-bolt' }); return; } addWin(v); closeTopSheet(); rerender(); };
ACT.qProtein = () => {
  setSheet(`<div class="shead"><div><div class="over em">Fuel</div><h3 style="margin-top:6px">Add protein</h3><div class="small t3" style="margin-top:6px">${S.nut.log[today()] || 0} of ${S.nut.target}g today</div></div></div>
    <div class="grid4">${[10, 20, 30, 40].map(n => `<button class="btn ghost" data-a="protein" data-v="${n}" data-close="1">+${n}g</button>`).join('')}</div>`);
};

/* ============================================================
   DISCIPLINE — modes, contract, habits, consistency, bedtime
   ============================================================ */
const PRESET_NN = [['pn1', 'No alcohol'], ['pn2', 'No nicotine'], ['pn3', 'No sugar today'], ['pn4', 'Up at 05:00'], ['pn5', 'Phone sleeps outside the bedroom'],
  ['pn6', 'No video games'], ['pn7', 'No fast food'], ['pn8', 'Meditate 10 minutes'], ['pn9', 'No porn'], ['pn10', 'Track every meal']];
const DIRECTIVES = [['d1', 'No sugar today'], ['d2', 'No feeds. Zero scrolling'], ['d3', 'Phone out of the bedroom tonight'], ['d4', 'Cold shower, two full minutes'],
  ['d5', 'No complaining out loud'], ['d6', '8,000+ steps'], ['d7', 'No food after 21:00'], ['d8', 'Screens off an hour before bed'], ['d9', 'Speak to one stranger'],
  ['d10', 'No music while training'], ['d11', 'Up before 06:00'], ['d12', '20 minutes of silence, no input']];
function todaysDirectives() { const r = mulberry32(seedOf(today()) + 7), out = []; while (out.length < 2) { const d = DIRECTIVES[Math.floor(r() * DIRECTIVES.length)]; if (!out.includes(d)) out.push(d); } return out; }
ACT.dirTog = d => {
  S.day.dir = S.day.dir || {};
  if (S.day.dir[d.v]) { delete S.day.dir[d.v]; save(); rerender(); return; }
  S.day.dir[d.v] = 1; S.day.dirAwd = S.day.dirAwd || {};
  if (!S.day.dirAwd[d.v]) { S.day.dirAwd[d.v] = 1; award('dis', 20, (DIRECTIVES.find(x => x[0] === d.v) || [, 'Directive'])[1]); } else save();
  rerender();
};
function habitStreak(h) { let n = 0, i = doneToday(h) ? 0 : 1; while (h.hist[daysAgo(i)]) { n++; i++; } return n; }
const isBed = h => /in bed on time/i.test(h.name);
function habitRow(h, compact) {
  const on = doneToday(h), st = habitStreak(h);
  return `<div class="row"><button class="ck ${on ? 'on' : ''}" data-a="hTog" data-v="${h.id}" aria-pressed="${on}" aria-label="${esc(h.name)}">${ic('i-check')}</button>
    <div class="grow"><div class="t ${on ? 'done-t' : ''}">${esc(h.name)}</div>${compact ? '' : `<div class="week" style="margin-top:8px;max-width:190px">${[6, 5, 4, 3, 2, 1, 0].map(i => `<i class="${h.hist[daysAgo(i)] ? 'on' : ''} ${i === 0 ? 'today' : ''}"></i>`).join('')}</div>`}</div>
    ${st > 0 ? `<span class="tag ${st >= 7 ? 'gd' : ''} n" aria-label="${st}-day streak">${ic('i-flame')}${st}</span>` : ''}</div>`;
}
function contractMet() {
  const t = today(), nn = S.habits.filter(h => h.nn);
  if (!nn.length || !nn.every(h => h.hist[t])) return false;
  return S.disMode !== 'ultra' || S.habits.filter(h => h.hist[t]).length >= nn.length + 5 || S.habits.every(h => h.hist[t]);
}
ACT.hTog = (d, el) => {
  const h = S.habits.find(x => x.id === d.v); if (!h) return;
  const t = today();
  if (h.hist[t]) { delete h.hist[t]; save(); rerender(); return; }
  h.hist[t] = 1;
  if (el) { el.classList.add('on', 'burst'); }
  if (!h.awd[t]) {
    h.awd[t] = 1; S.life.habits++;
    if (isBed(h)) S.life.bed++;
    award('dis', isBed(h) ? 15 : 10, h.name);
  } else save();
  if (contractMet() && !S.day.nnb) {
    S.day.nnb = 1;
    award('dis', 25, 'Contract fulfilled', { quiet: true });
    celebrate({ ic: S.disMode === 'ultra' ? 'i-skull' : 'i-shield', eyebrow: S.disMode === 'ultra' ? 'Ultra contract' : 'Daily contract', title: S.disMode === 'ultra' ? 'Ultra cleared' : 'Contract fulfilled', big: '+' + Math.round(25 * DMODES[S.disMode].mult), text: S.disMode === 'ultra' ? 'Every non-negotiable plus five habits. Almost nobody lives here.' : 'You did what you said you would. That is the whole game.', btn: 'Locked in' });
  }
  setTimeout(rerender, el ? 260 : 0);
};

SCREENS.habits = {
  tab: 1,
  eyebrow: () => { const l = statLvl(S.xp.dis); return `Level ${l.level} · ${DMODES[S.disMode].name} mode`; },
  title: () => 'Discipline',
  actions: () => `${flamePill()}<button class="ibtn" data-a="hAdd" aria-label="Add a habit">${ic('i-plus')}</button>`,
  render() {
    const nn = S.habits.filter(h => h.nn), rest = S.habits.filter(h => !h.nn), t = today();
    const nd = nn.filter(h => h.hist[t]).length, all = S.habits.filter(h => h.hist[t]).length;
    const need = S.disMode === 'ultra' ? `every non-negotiable plus 5 habits (${all}/${nn.length + 5})` : 'every non-negotiable';
    return `<div class="card steel glow-edge" style="display:flex;align-items:center;gap:16px;padding:18px">
        ${ring(nn.length ? nd / nn.length : 0, 92, 9, S.day.nnb ? '#FFC547' : 'url(#gHot)', `<span class="disp n" style="font-size:30px">${nd}<span style="font-size:18px;color:var(--fg-3)">/${nn.length}</span></span>`)}
        <div style="flex:1;min-width:0"><div class="over ${S.day.nnb ? 'gd' : 'em'}">${S.day.nnb ? 'Contract fulfilled' : "Today's contract"}</div>
          <div class="disp" style="font-size:28px;margin-top:5px">${S.day.nnb ? 'Locked in' : nd === nn.length && nn.length ? 'Almost there' : `${nn.length - nd} to go`}</div>
          <div class="small t3" style="margin-top:4px">Clear ${need} for +${Math.round(25 * DMODES[S.disMode].mult)} XP.</div></div></div>
      <div class="sec"><h2>Mode</h2><span class="meta">Discipline XP ×${DMODES[S.disMode].mult}</span></div>
      <div class="seg">${Object.entries(DMODES).map(([k, m]) => `<button class="${S.disMode === k ? 'on' : ''}" data-a="mode" data-v="${k}" ${k === 'ultra' ? 'style="color:' + (S.disMode === k ? '#FF6A4A' : '') + '"' : ''}>${m.name}</button>`).join('')}</div>
      <div class="hr-note" style="text-align:left;padding:0 2px">${esc(DMODES[S.disMode].desc)}</div>
      ${directiveCard()}
      <div class="sec"><h2>Non-negotiables</h2><span class="meta n">${nd} of ${nn.length}</span></div>
      <div class="list">${nn.map(h => habitRow(h)).join('') || `<div class="empty"><p>No non-negotiables. Add the promises you refuse to break.</p></div>`}</div>
      <div class="sec"><h2>Habits</h2><button class="link" data-a="hAdd">+ Add</button></div>
      <div class="list">${rest.map(h => habitRow(h)).join('') || `<div class="empty"><p>Stack small daily habits here.</p></div>`}</div>
      <div class="sec"><h2>Consistency</h2><span class="meta">16 weeks</span></div>
      <div class="card">${heatmapHTML()}<div class="legend" style="justify-content:flex-end"><span>Less</span>${['#14141C', '#3A1A0C', '#7A3412', '#C9551A', '#FF6B1A'].map(c => `<span><i style="background:${c}"></i></span>`).join('')}<span>More</span></div></div>
      ${bedCard()}
      <button class="btn ghost block" data-a="hManage">${ic('i-sliders')}Manage habits</button>`;
  },
};
function heatmapHTML() {
  const end = new Date(); end.setHours(12, 0, 0, 0);
  const start = new Date(end); start.setDate(start.getDate() - (15 * 7) - ((end.getDay() + 6) % 7));
  const tot = S.habits.length || 1; let h = '';
  for (let c = 0; c < 16; c++) for (let r = 0; r < 7; r++) {
    const d = new Date(start); d.setDate(start.getDate() + c * 7 + r);
    if (d > end) { h += '<i class="fut"></i>'; continue; }
    const k = dkey(d), n = S.habits.filter(x => x.hist[k]).length, f = n / tot;
    h += `<i class="${f === 0 ? '' : f < .34 ? 'h1' : f < .67 ? 'h2' : f < 1 ? 'h3' : 'h4'} ${k === today() ? 'today' : ''}" title="${k}: ${n} of ${tot}"></i>`;
  }
  return `<div class="heatmap" role="img" aria-label="Habit completion over the last 16 weeks">${h}</div>`;
}
function bedCard() {
  const bed = S.habits.find(isBed);
  return `<div class="card" style="display:flex;align-items:center;gap:14px"><div class="ic" style="width:46px;height:46px;border-radius:15px;background:rgba(90,176,255,.12);display:flex;align-items:center;justify-content:center;flex:none"><svg style="width:23px;height:23px;stroke:var(--water);fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#i-moon"/></svg></div>
    <div style="flex:1;min-width:0"><div style="font-weight:750">Bedtime ${esc(S.set.bed)}</div><div class="small t3">${bed ? `In bed on time ${S.life.bed} ${S.life.bed === 1 ? 'night' : 'nights'} · ${habitStreak(bed)} in a row` : 'Add an “In bed on time” habit to track it'}</div></div>
    <button class="btn ghost sm" data-a="go" data-v="prefs">Change</button></div>`;
}
ACT.mode = d => {
  if (d.v === S.disMode) return;
  if (d.v === 'ultra') {
    sheet(`<div class="shead"><div><div class="ultra-tag">${ic('i-skull')}ULTRA</div><h3 style="margin-top:10px">The forge overclocks</h3></div></div>
      <div class="list">${[['i-shield', 'Bigger contract', 'Every non-negotiable plus 5 habits, every day'], ['i-chest', 'Six quests', 'Double the dailies, double the chest'], ['i-flag', 'Two directives', 'Fresh brutal orders each morning'], ['i-bolt', '+50% Discipline XP', 'And the whole app runs hot'], ['i-skull', 'No shields', 'Miss a day and the flame dies']].map(([i, t, s]) => `<div class="row"><div class="ic em">${ic(i)}</div><div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div></div>`).join('')}</div>
      <p class="small t3">Most people should not pick this. That is the point.</p>
      <button class="btn primary block lg" data-a="modeOk" data-v="ultra">Go Ultra</button><button class="btn ghost block" data-a="closeSheet">Not yet</button>`);
    return;
  }
  ACT.modeOk(d);
};
ACT.modeOk = d => { S.disMode = d.v; save(); closeSheets(); syncTheme(); toast(`${DMODES[d.v].name} mode`, null, { icon: d.v === 'ultra' ? 'i-skull' : 'i-shield' }); rerender(); };
function syncTheme() { document.body.classList.toggle('ultra', S.disMode === 'ultra'); }
ACT.hAdd = () => {
  sheet(`<div class="shead"><div><div class="over em">Discipline · +10 XP a day</div><h3 style="margin-top:6px">New habit</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <input class="inp" id="h-name" placeholder="Small enough to never miss" maxlength="48" data-enter="hAddOk" autocomplete="off">
    <button class="optcard" id="h-nn" data-a="hNNTog" aria-pressed="false"><span class="oc"><b>Make it a non-negotiable</b><span>Part of the daily contract</span></span>${toggleMark(false)}</button>
    <div class="lbl">Or pick a harder promise</div>
    <div class="chips">${PRESET_NN.filter(([id]) => !S.habits.some(h => h.id === id)).map(([id, n]) => `<button class="chip sm" data-a="hPreset" data-v="${id}">${esc(n)}</button>`).join('')}</div>
    <button class="btn primary block lg" data-a="hAddOk">Add habit</button>`, { focus: '#h-name' });
};
ACT.hNNTog = () => { const b = $('#h-nn'); const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); b.querySelector('.toggle').classList.toggle('on', on); };
ACT.hAddOk = () => {
  const n = ($('#h-name').value || '').trim(); if (!n) { toast('Name the habit', null, { icon: 'i-habit' }); return; }
  S.habits.push({ id: uid('h'), name: n, nn: $('#h-nn').getAttribute('aria-pressed') === 'true' ? 1 : 0, hist: {}, awd: {} });
  save(); closeSheets(); toast('Habit added', null, { icon: 'i-habit' }); rerender();
};
ACT.hPreset = d => { const p = PRESET_NN.find(x => x[0] === d.v); if (!p || S.habits.some(h => h.id === d.v)) return; S.habits.push({ id: p[0], name: p[1], nn: 1, hist: {}, awd: {} }); save(); closeSheets(); toast(`${p[1]} added to the contract`, null, { icon: 'i-shield' }); rerender(); };
ACT.hManage = () => {
  sheet(`<div class="shead"><div><h3>Manage habits</h3><div class="small t3" style="margin-top:6px">Non-negotiables form the daily contract.</div></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="list">${S.habits.map(h => `<div class="row"><div class="grow"><div class="t">${esc(h.name)}</div><div class="s">${h.nn ? 'Non-negotiable' : 'Habit'} · ${habitStreak(h)} in a row</div></div>
      <button class="chip sm ${h.nn ? 'on' : ''}" data-a="hNN" data-v="${h.id}">${h.nn ? 'Contract' : 'Habit'}</button><button class="ibtn sm clear" data-a="hDel" data-v="${h.id}" aria-label="Delete ${esc(h.name)}">${ic('i-trash')}</button></div>`).join('')}</div>
    <button class="btn primary block" data-a="closeSheet">Done</button>`);
};
ACT.hNN = d => { const h = S.habits.find(x => x.id === d.v); if (!h) return; h.nn = h.nn ? 0 : 1; save(); ACT.hManageRedraw(); };
ACT.hDel = (d, el) => { if (!el.dataset.sure) { el.dataset.sure = 1; el.classList.add('em'); el.innerHTML = ic('i-check'); toast('Tap again to delete it', null, { icon: 'i-trash' }); return; } S.habits = S.habits.filter(x => x.id !== d.v); save(); ACT.hManageRedraw(); };
ACT.hManageRedraw = () => { closeTopSheet(); setTimeout(() => { ACT.hManage(); rerender(); }, 20); };

/* ============================================================
   PATHS — Mind, Social, Skills, Fuel, Photos
   ============================================================ */
const PROMPTS = ['What would the strongest version of you do today?', 'What are you avoiding, and what is the first two-minute move?', 'Who did you show up for today?', 'What did discipline cost you today? What did it pay?', 'What did you do today that your past self could not?', 'Where did you waste energy today? Where will it go tomorrow?', 'What fear shrank a little today?', 'What are you building that nobody sees yet?', 'If today repeated for a year, where would you end up?', 'What did you say no to today?', 'What uncomfortable conversation do you need to have?', 'What made you feel alive this week?', 'What standard did you hold when nobody was watching?', 'One year from now, what will you thank yourself for?', 'Where are you lying to yourself?', 'What would you do today if nobody could see it?', 'What drains you that you keep allowing?', 'What compliment do you want to deserve?', 'Which habit is quietly building you? Which is quietly burying you?', 'What would you attempt if failure cost nothing?', 'Who do you envy, and what does that tell you?', 'What did you do today that scared you a little?', 'What promise to yourself needs renewing?', 'What are you tolerating?', 'When did you last feel proud? Recreate the conditions.', 'What is the smallest thing that would make tomorrow 1% better?', 'What advice do you give others but ignore?', 'What does enough look like for you?', 'Whose respect matters to you, and why?', 'What are you pretending not to know?'];
const dayOfYear = () => Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
const todayPrompt = () => PROMPTS[dayOfYear() % PROMPTS.length];

SCREENS.mind = {
  parent: 'home', title: () => 'Mind', eyebrow: () => { const l = statLvl(S.xp.mnd); return `Mind level ${l.level} · ${S.life.journals} entries · ${S.life.wins} wins`; },
  render() {
    const t = today(), entry = S.journal.find(j => j.date === t), wins = S.wins.filter(w => w.date === t), past = S.journal.filter(j => j.date !== t).slice(-6).reverse();
    return `<div class="card steel" style="padding:20px">${embersHTML(4, 9)}<div class="over em">Today's prompt</div><div style="font-family:var(--display);font-weight:800;font-size:28px;line-height:1.05;margin-top:8px;text-wrap:balance;position:relative">${esc(todayPrompt())}</div></div>
      ${entry ? `<div class="card"><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><span class="tag gd">${ic('i-check')}Sealed</span><span class="tiny t3">+30 Mind XP</span></div>
        ${(entry.grat || []).filter(Boolean).map(g => `<div class="starter"><span class="lbl" style="display:block;margin-bottom:2px">Grateful for</span>${esc(g)}</div>`).join('')}
        ${entry.text ? `<p class="t2" style="margin-top:10px;white-space:pre-wrap">${esc(entry.text)}</p>` : ''}</div>`
      : `<div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div class="lbl">Three real gratitudes</div>
        ${[1, 2, 3].map(i => `<input class="inp" id="jg${i}" placeholder="${i}." maxlength="90" autocomplete="off">`).join('')}
        <div class="lbl" style="margin-top:6px">Reflection</div>
        <textarea class="inp" id="jt" rows="4" placeholder="Write it straight. Nobody else reads this."></textarea>
        <button class="btn primary block" data-a="jSave">Seal the entry · +30 XP</button></div>`}
      <div class="sec"><h2>Wins</h2><span class="meta n">${wins.length} today · ${S.life.wins} total</span></div>
      <div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;gap:8px"><input class="inp" id="win-in" placeholder="Small victory. Log it." maxlength="70" data-enter="winAdd" autocomplete="off"><button class="btn primary" data-a="winAdd" aria-label="Add win" style="padding:0 18px">${ic('i-plus')}</button></div>
        ${wins.length ? `<div class="list" style="background:transparent;border:0">${wins.map(w => `<div class="row" style="padding:8px 2px;min-height:44px"><div class="ic gd" style="width:32px;height:32px">${ic('i-bolt')}</div><div class="grow t" style="font-size:14px">${esc(w.text)}</div><span class="tag">+10</span></div>`).join('')}</div>` : `<div class="tiny t3">Wins stack. Confidence is evidence you collect.</div>`}
      </div>
      ${past.length ? `<div class="sec"><h2>Past entries</h2></div><div class="list">${past.map(j => `<button class="row press" data-a="jOpen" data-v="${j.date}"><div class="ic">${ic('i-book')}</div><div class="grow"><div class="t" style="font-size:14px;white-space:nowrap">${esc(j.prompt || 'Journal')}</div><div class="s">${esc(niceDate(j.date, { weekday: 'short', month: 'short', day: 'numeric' }))}</div></div>${ic('i-chev', 'chev')}</button>`).join('')}</div>` : ''}`;
  },
};
ACT.jSave = () => {
  const grat = [1, 2, 3].map(i => ($('#jg' + i).value || '').trim()), text = ($('#jt').value || '').trim();
  if (!grat.some(Boolean) && !text) { toast('Write something true first', null, { icon: 'i-pen' }); return; }
  S.journal.push({ date: today(), prompt: todayPrompt(), grat, text }); S.life.journals++;
  award('mnd', 30, 'Journal sealed'); rerender();
};
ACT.jOpen = d => { const j = S.journal.find(x => x.date === d.v); if (!j) return;
  sheet(`<div class="shead"><div><div class="over em">${esc(niceDate(j.date, { weekday: 'long', month: 'long', day: 'numeric' }))}</div><h3 style="margin-top:6px;font-size:24px;text-transform:none;letter-spacing:0">${esc(j.prompt || 'Journal')}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    ${(j.grat || []).filter(Boolean).map(g => `<div class="starter">${esc(g)}</div>`).join('')}${j.text ? `<p class="t2" style="white-space:pre-wrap">${esc(j.text)}</p>` : ''}`); };
function addWin(text) { S.wins.push({ date: today(), text }); S.life.wins++; award('mnd', 10, 'Win logged'); }
ACT.winAdd = () => { const i = $('#win-in'), v = (i.value || '').trim(); if (!v) { toast('Name the win', null, { icon: 'i-bolt' }); return; } addWin(v); rerender(); setTimeout(() => { const n = $('#win-in'); if (n) n.focus(); }, 30); };

/* ---------- social ---------- */
const SOC_POOL = [['c1', 'Talk to 2 people you do not know', 'Low stakes. Cashier, classmate, the person next to you at the rack.'], ['c2', 'Give 3 genuine compliments', 'Specific beats generic. Mean it.'], ['c3', 'Hold eye contact and smile with 5 strangers', 'Two seconds. Calm, not weird.'], ['c4', 'Ask a question in class or at work', 'Being visible is a rep.'], ['c5', 'Call someone instead of texting', 'Your voice builds presence.'], ['c6', 'Introduce yourself to someone new', 'Name, handshake, one question.'], ['c7', 'Tell a story in a group', 'Practise holding attention.'], ['c8', 'Invite someone to do something', 'You set the plan. A no is a rep too.'], ['c9', 'Say no to something you do not want', 'Boundaries read as confidence.'], ['c10', 'Start a conversation in a queue', 'Captive audience, zero stakes.'], ['c11', 'Ask for a small discount anywhere', 'Rejection practice. The answer does not matter.'], ['c12', 'Firm handshake and your name to someone new', 'Thirty seconds of presence.'], ['c13', 'Make a group laugh once', 'Timing is a rep like any other.'], ['c14', 'Ask someone their story and just listen', 'No topping it. Only questions.'], ['c15', 'Compliment someone on their craft', 'Rarer than you think. It lands.'], ['c16', 'Speak first in a silence', 'Someone has to. Be the one.'], ['c17', 'Message someone you admire with one real question', 'Most people never do.'], ['c18', 'Voice a different opinion, kindly', 'Disagreement without heat is a skill.']];
const STARTERS = [['Openers', ['How is your day actually going?', 'You look like you know this place. What is good here?', 'Settle something for us: (fun either-or question)', 'I am (name). Figured I would introduce myself instead of standing here silently.']], ['Go deeper', ['What are you into outside of work or school?', 'What are you looking forward to?', 'How did you get into that?', 'What is the best thing that happened this week?']], ['Groups', ['Wait, how do you all know each other?', 'What did I miss? Catch me up.', 'Hot take incoming. Who disagrees?', 'Best food spot around here. Go.']]];
const REPS = ['Started a conversation', 'Gave a compliment', 'Held eye contact', 'Asked a question', 'Spoke up in a group', 'Made a new contact', 'Made plans with someone'];
function weekKey() { const d = new Date(), o = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + 'w' + Math.floor(((d - o) / 864e5 + o.getDay()) / 7); }
function weekChallenges() {
  if (S.soc.week !== weekKey()) { S.soc.week = weekKey(); S.soc.done = {}; save(); }
  const wk = parseInt(weekKey().split('w')[1], 10) || 0;
  return [0, 1, 2].map(i => SOC_POOL[(wk * 3 + i) % SOC_POOL.length]);
}
SCREENS.social = {
  parent: 'home', title: () => 'Social', eyebrow: () => { const l = statLvl(S.xp.soc); return `Social level ${l.level} · ${S.life.reps} reps banked`; },
  render() {
    const ch = weekChallenges(), done = ch.filter(c => S.soc.done[c[0]]).length, repsToday = S.soc.reps.filter(r => r.date === today()).length;
    return `<div class="sec" style="margin-top:4px"><h2>This week</h2><span class="meta n">${done} of 3 · resets Sunday</span></div>
      <div class="list">${ch.map(([id, n, s]) => { const on = !!S.soc.done[id]; return `<div class="row"><button class="ck ${on ? 'on' : ''}" data-a="socDo" data-v="${id}" aria-pressed="${on}" aria-label="${esc(n)}">${ic('i-check')}</button><div class="grow"><div class="t ${on ? 'done-t' : ''}">${esc(n)}</div><div class="s">${esc(s)}</div></div><span class="tag ${on ? '' : 'em'}">+30</span></div>`; }).join('')}</div>
      <div class="sec"><h2>Log a rep</h2><span class="meta n">${repsToday} today</span></div>
      <div class="card"><div class="chips">${REPS.map(r => `<button class="chip" data-a="socRep" data-v="${esc(r)}">${esc(r)}</button>`).join('')}</div><div class="tiny t3" style="margin-top:12px">Each rep is +15 Social XP. Courage is trainable, like a deadlift.</div></div>
      <div class="sec"><h2>Conversation starters</h2></div>
      ${STARTERS.map(([g, list]) => `<div class="card"><div class="over em" style="margin-bottom:8px">${g}</div><div style="display:flex;flex-direction:column;gap:8px">${list.map(s => `<div class="starter">${esc(s)}</div>`).join('')}</div></div>`).join('')}`;
  },
};
ACT.socDo = d => { if (S.soc.done[d.v]) return; S.soc.done[d.v] = today(); S.life.reps++; award('soc', 30, 'Challenge complete'); rerender(); };
ACT.socRep = d => { S.soc.reps.push({ date: today(), text: d.v }); if (S.soc.reps.length > 400) S.soc.reps.shift(); S.life.reps++; award('soc', 15, d.v); rerender(); };

/* ---------- skills ---------- */
const SKCATS = { PHY: 'Physical', PRA: 'Practical', MND: 'Mental', CRE: 'Creative', TEC: 'Tech', SOC: 'Social' };
const SKICON = { PHY: 'i-run', PRA: 'i-weight', MND: 'i-mind', CRE: 'i-pen', TEC: 'i-grid', SOC: 'i-users' };
const SKILLS = [['sk_hand', 'PHY', 'Handstand hold', 20], ['sk_box', 'PHY', 'Boxing fundamentals', 15], ['sk_swim', 'PHY', 'Freestyle swimming', 10], ['sk_sprint', 'PHY', 'Sprint form', 8], ['sk_jugg', 'PHY', 'Juggling 3 balls', 8], ['sk_skate', 'PHY', 'Skateboard basics', 12], ['sk_cook', 'PRA', 'Cook 5 signature meals', 10], ['sk_knife', 'PRA', 'Knife skills', 6], ['sk_car', 'PRA', 'Basic car maintenance', 6], ['sk_aid', 'PRA', 'First aid and CPR', 5], ['sk_tie', 'PRA', 'Tie a tie, iron a shirt', 3], ['sk_budget', 'PRA', 'A budgeting system', 5], ['sk_invest', 'PRA', 'Investing basics', 8], ['sk_fix', 'PRA', 'Home repairs 101', 8], ['sk_groom', 'PRA', 'Grooming and style system', 6], ['sk_read', 'MND', 'Speed reading', 10], ['sk_mem', 'MND', 'Memory palace', 8], ['sk_math', 'MND', 'Mental math', 10], ['sk_chess', 'MND', 'Chess openings', 12], ['sk_med', 'MND', 'Meditation, 10 minutes', 15], ['sk_lang', 'MND', 'A new language, basics', 30], ['sk_guitar', 'CRE', 'Guitar, first 5 songs', 25], ['sk_draw', 'CRE', 'Drawing fundamentals', 15], ['sk_photo', 'CRE', 'Photography basics', 8], ['sk_video', 'CRE', 'Video editing', 10], ['sk_write', 'CRE', 'Writing, 10 short pieces', 10], ['sk_type', 'TEC', 'Touch typing 80+ WPM', 15], ['sk_excel', 'TEC', 'Spreadsheet power user', 10], ['sk_code', 'TEC', 'Code and ship a first project', 20], ['sk_speak', 'SOC', 'Public speaking', 10], ['sk_story', 'SOC', 'Storytelling', 8], ['sk_nego', 'SOC', 'Negotiation basics', 6], ['sk_dance', 'SOC', 'Dance basics', 10]].map(([id, cat, name, target]) => ({ id, cat, name, target }));
function skillById(id) { const s = SKILLS.find(x => x.id === id); if (s) return s; const d = S.skills.data[id]; return d && d.c ? { id, cat: d.c.cat, name: d.c.name, target: d.c.target, custom: 1 } : null; }
const allSkills = () => SKILLS.concat(Object.keys(S.skills.data).filter(id => S.skills.data[id].c).map(skillById));
let SKF = 'ALL';
SCREENS.skills = {
  parent: 'home', title: () => 'Skills', eyebrow: () => { const l = statLvl(S.xp.skl); return `Skill level ${l.level} · ${S.life.mastered} mastered`; },
  actions: () => `<button class="ibtn" data-a="skNew" aria-label="Add your own skill">${ic('i-plus')}</button>`,
  render() {
    const t = today(), active = S.skills.active.map(skillById).filter(Boolean), lib = allSkills().filter(s => SKF === 'ALL' || s.cat === SKF), mastered = allSkills().filter(s => S.skills.data[s.id] && S.skills.data[s.id].done);
    return `<div class="sec" style="margin-top:4px"><h2>Now learning</h2><span class="meta n">${active.length} of 3 slots</span></div>
      ${active.length ? active.map(s => { const d = S.skills.data[s.id] || { sess: 0 }, did = d.pr && d.pr[t];
        return `<div class="card" style="display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:12px"><div class="ic" style="width:42px;height:42px;border-radius:13px;background:var(--ember-a);display:flex;align-items:center;justify-content:center;flex:none"><svg style="width:21px;height:21px;stroke:var(--ember-2);fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#${SKICON[s.cat] || 'i-star'}"/></svg></div>
          <div style="flex:1;min-width:0"><div style="font-weight:750;font-size:16px">${esc(s.name)}</div><div class="small t3 n">${d.sess || 0} of ${s.target} sessions · ${SKCATS[s.cat] || ''}</div></div>
          <button class="ibtn sm clear" data-a="skDrop" data-v="${s.id}" aria-label="Stop learning ${esc(s.name)}">${ic('i-x')}</button></div>
          ${heat((d.sess || 0) / s.target)}
          <button class="btn ${did ? 'ghost' : 'primary'} block" data-a="skPractice" data-v="${s.id}" ${did ? 'disabled' : ''}>${did ? ic('i-check') + 'Practised today' : 'Log a practice session · +15 XP'}</button></div>`; }).join('')
      : `<div class="card flat">${emptyHTML('i-star', 'Pick up to 3 skills', 'One practice session a day each. Mastery is just sessions stacked.')}</div>`}
      ${mastered.length ? `<div class="sec"><h2>Mastered</h2><span class="meta n">${mastered.length}</span></div><div class="chips">${mastered.map(s => `<span class="tag gd" style="height:30px;font-size:12px;padding:0 12px">${ic('i-star-f')}${esc(s.name)}</span>`).join('')}</div>` : ''}
      <div class="sec"><h2>Library</h2><span class="meta n">${allSkills().length} skills</span></div>
      <div class="chips scroll">${[['ALL', 'All'], ...Object.entries(SKCATS)].map(([k, n]) => `<button class="chip sm ${SKF === k ? 'on' : ''}" data-a="skF" data-v="${k}">${n}</button>`).join('')}</div>
      <div class="list">${lib.map(s => { const d = S.skills.data[s.id], st = d && d.done ? 'done' : S.skills.active.includes(s.id) ? 'on' : '';
        return `<div class="row"><div class="ic ${st === 'done' ? 'gd' : ''}">${ic(SKICON[s.cat] || 'i-star')}</div><div class="grow"><div class="t">${esc(s.name)}${s.custom ? ' <span class="tiny t3">yours</span>' : ''}</div><div class="s">${SKCATS[s.cat] || ''} · ${s.target} sessions${d && d.sess && !d.done ? ` · ${d.sess} done` : ''}</div></div>
          ${st === 'done' ? '<span class="tag gd">Mastered</span>' : st === 'on' ? '<span class="tag em">Learning</span>' : `<button class="btn ghost sm" data-a="skStart" data-v="${s.id}">Start</button>`}</div>`; }).join('')}</div>
      <button class="btn ghost block" data-a="skNew">${ic('i-plus')}Add your own skill</button>`;
  },
};
ACT.skF = d => { SKF = d.v; rerender(); };
ACT.skStart = d => { if (S.skills.active.length >= 3) { toast('Three at a time. Finish or drop one first.', null, { icon: 'i-star' }); return; } S.skills.active.push(d.v); S.skills.data[d.v] = S.skills.data[d.v] || { sess: 0 }; save(); toast('Now learning: ' + skillById(d.v).name, null, { icon: 'i-star' }); rerender(); };
ACT.skDrop = d => { S.skills.active = S.skills.active.filter(x => x !== d.v); save(); rerender(); };
ACT.skPractice = d => {
  const s = skillById(d.v); if (!s) return;
  const r = S.skills.data[d.v] = S.skills.data[d.v] || { sess: 0 }; r.pr = r.pr || {};
  if (r.pr[today()]) return;
  r.pr[today()] = 1; r.sess = (r.sess || 0) + 1;
  if (r.sess >= s.target && !r.done) {
    r.done = 1; S.skills.active = S.skills.active.filter(x => x !== d.v); S.life.mastered++;
    celebrate({ ic: SKICON[s.cat] || 'i-star', gold: 1, eyebrow: 'Skill mastered', title: s.name, text: `${s.target} sessions, banked for good. Nobody can take a skill from you.`, btn: 'Claim +100 XP' });
    award('skl', 100, s.name + ' mastered', { quiet: true });
  } else award('skl', 15, s.name);
  rerender();
};
let SKD = null;
ACT.skNew = () => { SKD = { name: '', cat: 'PRA', target: 10 }; skSheet(); };
function skSheet() {
  const html = `<div class="shead"><div><div class="over em">Your own skill</div><h3 style="margin-top:6px">New skill</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <input class="inp" id="sk-n" value="${esc(SKD.name)}" placeholder="Solve a Rubik's cube" maxlength="40" autocomplete="off">
    <div class="lbl">Category</div><div class="chips">${Object.entries(SKCATS).map(([k, n]) => `<button class="chip sm ${SKD.cat === k ? 'on' : ''}" data-a="skCat" data-v="${k}">${n}</button>`).join('')}</div>
    <div style="display:flex;align-items:center;gap:12px"><span class="t2" style="flex:1">Sessions to master</span><div class="stepper"><button data-a="skTgt" data-v="-1" aria-label="Fewer">−</button><b class="n">${SKD.target}</b><button data-a="skTgt" data-v="1" aria-label="More">+</button></div></div>
    <button class="btn primary block lg" data-a="skSave">Create skill</button>`;
  if (SHEETS.length && SHEETS[SHEETS.length - 1].o.sk) setSheet(html); else sheet(html, { sk: 1, focus: '#sk-n' });
}
const keepSkName = () => { const i = $('#sk-n'); if (i) SKD.name = i.value; };
ACT.skCat = d => { keepSkName(); SKD.cat = d.v; skSheet(); };
ACT.skTgt = d => { keepSkName(); SKD.target = clamp(SKD.target + (+d.v), 3, 60); skSheet(); };
ACT.skSave = () => {
  keepSkName(); const n = SKD.name.trim(); if (!n) { toast('Name the skill', null, { icon: 'i-star' }); return; }
  const id = uid('cu'); S.skills.data[id] = { sess: 0, c: { name: n, cat: SKD.cat, target: SKD.target } }; S.life.customSkills++;
  if (S.skills.active.length < 3) S.skills.active.push(id);
  save(); checkAch(); closeSheets(); toast('Skill created', null, { icon: 'i-star' }); rerender();
};

/* ---------- fuel ---------- */
SCREENS.fuel = {
  parent: 'home', title: () => 'Fuel', eyebrow: () => 'Protein first. Water always.',
  render() {
    const t = today(), g = S.nut.log[t] || 0, tg = S.nut.target, w = S.nut.water[t] || 0, pct = g / tg;
    const days = [...Array(7)].map((_, i) => { const k = daysAgo(6 - i); return { v: S.nut.log[k] || 0, l: weekdayShort(k), full: niceDate(k), hl: k === t }; });
    const bw = (S.meas.filter(m => m.weight).slice(-1)[0] || {}).weight;
    return `<div class="card steel glow-edge" style="display:flex;align-items:center;gap:18px;padding:18px">
        ${ring(pct, 112, 11, pct >= 1 ? '#FFC547' : 'url(#gHot)', `<span class="disp n" style="font-size:34px">${g}</span><span class="tiny t3">of ${tg}g</span>`)}
        <div style="flex:1;min-width:0"><div class="over ${pct >= 1 ? 'gd' : 'em'}">${pct >= 1 ? 'Target hit' : 'Protein today'}</div><div class="disp" style="font-size:30px;margin:4px 0 12px">${pct >= 1 ? 'Fed' : (tg - g) + 'g to go'}</div>
          <div class="grid2" style="gap:8px">${[10, 20, 30, 40].map(n => `<button class="btn ghost sm" data-a="protein" data-v="${n}">+${n}g</button>`).join('')}</div></div></div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><b>Water</b><span class="small t3 n">${w} of ${S.nut.cups} cups · +10 XP when full</span></div>
        <div class="cups">${[...Array(S.nut.cups)].map((_, i) => `<button class="${i < w ? 'on' : ''}" data-a="waterSet" data-v="${i + 1}" aria-label="Cup ${i + 1}"></button>`).join('')}</div>
        <div style="display:flex;gap:8px"><button class="btn ghost sm" style="flex:1" data-a="water" data-v="1">+ Cup</button><button class="btn ghost sm" data-a="water" data-v="-1" aria-label="Remove a cup">−</button></div></div>
      <div class="card"><div class="over" style="margin-bottom:8px">Protein, last 7 days</div>${barChart({ vals: days, yf: v => v + 'g', label: 'Protein per day' })}</div>
      <div class="card" style="display:flex;align-items:center;gap:12px"><div style="flex:1"><b>Daily target</b><div class="small t3">${bw ? `About ${Math.round(U.w(bw) * (U.imp() ? .8 : 1.8))}g suits ${U.wf(bw)} (${U.imp() ? '0.8g per lb' : '1.8g per kg'})` : 'Log your body weight for a suggestion'}</div></div>
        <div class="stepper"><button data-a="pTarget" data-v="-10" aria-label="Lower">−</button><b class="n">${tg}</b><button data-a="pTarget" data-v="10" aria-label="Higher">+</button></div></div>
      <div class="sec"><h2>Easy protein</h2></div>
      <div class="list">${[['Chicken breast, 8 oz', 50], ['Greek yogurt and a scoop of whey', 45], ['Lean beef bowl, 6 oz', 42], ['Tuna and rice', 40], ['Cottage cheese cup', 28], ['Four eggs and toast', 26], ['Protein shake', 25]].map(([n, p]) => `<button class="row press" data-a="protein" data-v="${p}"><div class="ic">${ic('i-fuel')}</div><div class="grow t" style="font-size:14px">${n}</div><span class="tag em n">+${p}g</span></button>`).join('')}</div>`;
  },
};
const weekdayShort = k => keyDate(k).toLocaleDateString(undefined, { weekday: 'narrow' });
ACT.protein = (d, el) => {
  const t = today(), prev = S.nut.log[t] || 0; S.nut.log[t] = Math.max(0, prev + (+d.v));
  toast(`+${d.v}g protein · ${S.nut.log[t]} of ${S.nut.target}g`, null, { icon: 'i-fuel' });
  if (prev < S.nut.target && S.nut.log[t] >= S.nut.target && !S.day.pro) { S.day.pro = 1; award('dis', 20, 'Protein target hit'); } else { save(); checkQuests(); }
  if (el && el.dataset.close) closeTopSheet();
  rerender();
};
ACT.pTarget = d => { S.nut.target = clamp(S.nut.target + (+d.v), 40, 400); save(); rerender(); };
function setWater(n) {
  const t = today(), prev = S.nut.water[t] || 0; S.nut.water[t] = clamp(n, 0, 16);
  if (prev < S.nut.cups && S.nut.water[t] >= S.nut.cups && !S.day.h2o) { S.day.h2o = 1; award('dis', 10, 'Fully hydrated'); } else { save(); checkQuests(); }
}
ACT.water = (d, el) => { const t = today(); setWater((S.nut.water[t] || 0) + (+d.v)); if (+d.v > 0) toast(`Water · ${S.nut.water[t]} of ${S.nut.cups} cups`, null, { icon: 'i-drop' }); if (el && el.dataset.close) closeTopSheet(); rerender(); };
ACT.waterSet = d => { const t = today(), cur = S.nut.water[t] || 0; setWater(+d.v === cur ? cur - 1 : +d.v); rerender(); };

/* ---------- photos (IndexedDB, never localStorage) ---------- */
const PHOTO_URLS = {};
async function photoURL(id) {
  if (PHOTO_URLS[id]) return PHOTO_URLS[id];
  let v = null; try { v = await IDB.get('photos', id); } catch (e) { }
  if (!v && CLOUD_ON && ME) v = await photoFetch(id);
  if (!v) return null;
  PHOTO_URLS[id] = typeof v === 'string' ? v : URL.createObjectURL(v); return PHOTO_URLS[id];
}
SCREENS.photos = {
  parent: 'home', title: () => 'Progress', eyebrow: () => `${plural(S.photos.length, 'photo')} · ${CLOUD_ON && ME ? 'private to your account' : 'private to this device'}`,
  actions: () => `<label class="ibtn" for="ph-file" aria-label="Add a photo">${ic('i-cam')}</label>`,
  render() {
    const ph = S.photos;
    return `<input type="file" id="ph-file" accept="image/*" hidden>
      ${ph.length >= 2 ? `<div class="sec" style="margin-top:4px"><h2>Then and now</h2><span class="meta">${esc(niceDate(ph[0].date))} to ${esc(niceDate(ph[ph.length - 1].date))}</span></div>
        <div class="compare" id="cmp" style="--cx:50%"><img id="cmp-a" alt="Earliest photo"><img id="cmp-b" class="after" alt="Latest photo"><span class="lb" style="left:12px">THEN</span><span class="lb" style="right:12px">NOW</span><div class="cbar"></div><div class="knob">${ic('i-swap')}</div></div>
        <div class="hr-note">Drag across the photo to compare.</div>`
      : `<div class="card steel" style="padding:24px;text-align:center">${emptyHTML('i-cam', ph.length ? 'One more and the slider unlocks' : 'Evidence beats memory', 'Same spot, same light, every couple of weeks. In 90 days you will not believe the slider.', `<label class="btn primary" for="ph-file">${ic('i-cam')}${ph.length ? 'Add another' : 'Take the first one'}</label>`)}</div>`}
      ${ph.length ? `<div class="sec"><h2>Timeline</h2></div><div class="gallery">${ph.map((p, i) => `<button data-a="phOpen" data-v="${i}" aria-label="Photo from ${esc(niceDate(p.date))}"><img data-ph="${p.id}" alt=""><span>${esc(niceDate(p.date))}</span></button>`).join('')}</div><div class="hr-note">${CLOUD_ON && ME ? 'Photos are private to your account: only you can see them, on any device you sign in on.' : 'Photos stay on this phone. They are never uploaded anywhere.'}</div>` : ''}`;
  },
  after() {
    const f = $('#ph-file'); if (f) f.addEventListener('change', () => addPhoto(f));
    $$('img[data-ph]').forEach(async im => { const u = await photoURL(im.dataset.ph); if (u) im.src = u; });
    const ph = S.photos;
    if (ph.length >= 2) {
      photoURL(ph[0].id).then(u => { const a = $('#cmp-a'); if (a && u) a.src = u; });
      photoURL(ph[ph.length - 1].id).then(u => { const b = $('#cmp-b'); if (b && u) b.src = u; });
      const c = $('#cmp');
      const mv = e => { const r = c.getBoundingClientRect(); c.style.setProperty('--cx', clamp((e.clientX - r.left) / r.width * 100, 3, 97) + '%'); };
      c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); mv(e); });
      c.addEventListener('pointermove', e => { if (e.buttons) mv(e); });
    }
  },
};
function addPhoto(inp) {
  const file = inp.files && inp.files[0]; if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    try {
      const sc = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      cv.toBlob(async blob => {
        const id = uid('p');
        try { await IDB.put('photos', id, blob); } catch (e) { toast('Could not store the photo on this device', null, { icon: 'i-info' }); return; }
        S.photos.push({ id, date: today() }); S.life.photos++;
        if (CLOUD_ON && ME) setTimeout(photoSweep, 50);
        if (!S.day.pxp) { S.day.pxp = 1; award('str', 15, 'Progress photo'); } else save();
        rerender();
      }, 'image/jpeg', .82);
    } catch (e) { toast('That photo could not be read', null, { icon: 'i-info' }); }
  };
  img.onerror = () => toast('That file is not a photo this browser can read', null, { icon: 'i-info' });
  img.src = url; inp.value = '';
}
ACT.phOpen = async d => {
  const p = S.photos[+d.v]; if (!p) return; const u = await photoURL(p.id);
  sheet(`<div class="shead"><div><h3>${esc(niceDate(p.date, { weekday: 'short', month: 'long', day: 'numeric' }))}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    ${u ? `<img src="${u}" alt="Progress photo" style="width:100%;border-radius:16px">` : `<div class="hr-note">This photo could not be loaded.</div>`}
    <button class="btn danger block" data-a="phDel" data-v="${d.v}">${ic('i-trash')}Delete photo</button>`);
};
ACT.phDel = async (d, el) => {
  if (!el.dataset.sure) { el.dataset.sure = 1; el.innerHTML = ic('i-trash') + 'Tap again to delete'; return; }
  const p = S.photos[+d.v]; if (!p) return; S.photos.splice(+d.v, 1); save();
  try { await IDB.del('photos', p.id); } catch (e) { }
  if (CLOUD_ON && ME && p.up) photoForget(p.id);
  closeSheets(); rerender();
};

/* ============================================================
   TIMERS, REPORT, RANKS, YOU, SETTINGS, VAULT
   ============================================================ */
const TOOL = { tool: 'focus', run: false, endAt: 0, startAt: 0, acc: 0, seg: -1, seq: null, hit: 0, focusMin: 25, hiit: { work: 40, rest: 20, rounds: 8 }, breath: 'box', hold: 60, target: 6 };
const BREATH = { box: { n: 'Box 4·4·4·4', p: [['Inhale', 4], ['Hold', 4], ['Exhale', 4], ['Hold', 4]], d: 'Calm and focus under pressure.' }, relax: { n: 'Relax 4·7·8', p: [['Inhale', 4], ['Hold', 7], ['Exhale', 8]], d: 'Slow everything down. Good before sleep.' }, calm: { n: 'Coherent 5·5', p: [['Inhale', 5], ['Exhale', 5]], d: 'Steady breathing, steady heart rate.' } };
SCREENS.tools = {
  parent: 'home', title: () => 'Timers', eyebrow: () => 'Every timer pays XP',
  render() {
    const tabs = [['focus', 'Focus'], ['hiit', 'Intervals'], ['breath', 'Breathe'], ['hold', 'Hold'], ['stop', 'Stopwatch']];
    return `<div class="chips scroll">${tabs.map(([k, n]) => `<button class="chip ${TOOL.tool === k ? 'on' : ''}" data-a="toolPick" data-v="${k}">${n}</button>`).join('')}</div>${toolBody()}
      <div class="hr-note">Timers keep running if you switch screens, so you can start one and put the phone down.</div>`;
  },
};
const toolRunning = k => TOOL.run && TOOL.tool === k;
function toolBody() {
  const T = TOOL;
  if (T.tool === 'focus') return `<div class="card steel glow-edge focusview" style="padding:24px 18px">
      <div class="over em">Deep work</div>
      <div class="bigtimer">${bigRing2(toolRunning('focus') ? 1 - (T.endAt - Date.now()) / (T.focusMin * 60000) : 0)}<div class="in"><div class="tv n" id="tl-read">${toolRunning('focus') ? clock((T.endAt - Date.now()) / 1000) : T.focusMin + ':00'}</div><div class="small t3" style="margin-top:6px">${toolRunning('focus') ? 'Phone down. One task.' : `+${Math.min(45, T.focusMin)} Discipline XP`}</div></div></div>
      ${toolRunning('focus') ? `<button class="btn ghost block" data-a="toolStop">Stop</button>` : `<div class="seg" style="width:100%">${[15, 25, 45, 60].map(m => `<button class="${T.focusMin === m ? 'on' : ''}" data-a="focusMin" data-v="${m}">${m} min</button>`).join('')}</div><button class="btn primary block lg" data-a="focusGo">${ic('i-play')}Lock in</button>`}
      <div class="small t3">${plural(S.life.focus, 'session')} finished</div></div>`;
  if (T.tool === 'hiit') {
    if (toolRunning('hiit')) return `<div class="card steel glow-edge focusview" style="padding:24px 18px"><div class="over" id="tl-round">Get ready</div><div class="disp" id="tl-phase" style="font-size:52px;color:var(--gold)">PREP</div><div class="big-num n" id="tl-read" style="font-size:96px">0:05</div><button class="btn ghost block" data-a="toolStop">Stop</button></div>`;
    const h = T.hiit;
    return `<div class="card" style="display:flex;flex-direction:column;gap:14px">${[['work', 'Work', 's'], ['rest', 'Rest', 's'], ['rounds', 'Rounds', '']].map(([k, n, u]) => `<div style="display:flex;align-items:center;gap:12px"><span style="flex:1;font-weight:650">${n}</span><div class="stepper"><button data-a="hiitCfg" data-k="${k}" data-v="${k === 'rounds' ? -1 : -5}" aria-label="Less ${n}">−</button><b class="n">${h[k]}${u}</b><button data-a="hiitCfg" data-k="${k}" data-v="${k === 'rounds' ? 1 : 5}" aria-label="More ${n}">+</button></div></div>`).join('')}
      <div class="small t3">About ${clock(h.rounds * (h.work + h.rest))} total · beeps between rounds · +20 Strength XP</div>
      <button class="btn primary block lg" data-a="hiitGo">${ic('i-play')}Start intervals</button></div>`;
  }
  if (T.tool === 'breath') {
    const b = BREATH[T.breath];
    if (toolRunning('breath')) return `<div class="card steel focusview" style="padding:24px 18px"><div style="position:relative;width:220px;height:220px;display:flex;align-items:center;justify-content:center"><div style="position:absolute;inset:0;border-radius:50%;border:1px solid var(--line-2)"></div><div id="tl-circle" style="width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(255,140,66,.4),rgba(255,107,26,.05));border:2px solid var(--ember);transform:scale(.55);transition:transform .25s linear;display:flex;align-items:center;justify-content:center"><span class="disp" id="tl-phase" style="font-size:30px">INHALE</span></div></div><div class="small t3 n" id="tl-read">Starting</div><button class="btn ghost block" data-a="toolStop">Stop</button></div>`;
    return `<div class="card" style="display:flex;flex-direction:column;gap:12px"><div class="chips">${Object.entries(BREATH).map(([k, v]) => `<button class="chip ${T.breath === k ? 'on' : ''}" data-a="breathPick" data-v="${k}">${v.n}</button>`).join('')}</div><p class="t2">${b.d}</p><div class="small t3">Six guided cycles · +15 Mind XP</div><button class="btn primary block lg" data-a="breathGo">${ic('i-wind')}Begin</button></div>`;
  }
  if (T.tool === 'hold') return `<div class="card steel glow-edge focusview" style="padding:24px 18px"><div class="over em">Hold timer</div><div class="small t3">Plank · wall sit · dead hang · cold shower</div>
      <div class="big-num n" id="tl-read" style="font-size:96px">${clock(toolRunning('hold') ? (Date.now() - T.startAt) / 1000 : T.acc)}</div><div class="small n" id="tl-tgt" style="font-weight:700;color:var(--fg-3)">Target ${clock(T.hold)}</div>
      ${toolRunning('hold') ? `<button class="btn primary block lg" data-a="holdStop">Stop and log</button>` : `<div class="seg" style="width:100%">${[30, 60, 90, 120].map(n => `<button class="${T.hold === n ? 'on' : ''}" data-a="holdSet" data-v="${n}">${clock(n)}</button>`).join('')}</div><button class="btn primary block lg" data-a="holdGo">${ic('i-play')}Start</button>`}
      <div class="small t3">Beat your target for +10 Strength XP</div></div>`;
  return `<div class="card steel focusview" style="padding:28px 18px"><div class="big-num n" id="tl-read" style="font-size:96px">${clock(T.acc + (toolRunning('stop') ? (Date.now() - T.startAt) / 1000 : 0))}</div>
    <div style="display:flex;gap:10px;width:100%"><button class="btn primary" style="flex:1" data-a="swGo">${toolRunning('stop') ? 'Pause' : 'Start'}</button><button class="btn ghost" data-a="swReset">Reset</button></div></div>`;
}
function bigRing2(p) { const r = 112, c = 2 * Math.PI * r; return `<svg width="240" height="240" aria-hidden="true"><circle cx="120" cy="120" r="${r}" fill="none" stroke="#23232E" stroke-width="10"/><circle id="tl-ring" cx="120" cy="120" r="${r}" fill="none" stroke="url(#gHot)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - clamp(p, 0, 1))).toFixed(1)}"/></svg>`; }
ACT.toolPick = d => { if (TOOL.run && TOOL.tool !== d.v) { toast('Stop the running timer first', null, { icon: 'i-timer' }); return; } TOOL.tool = d.v; if (!TOOL.run) { TOOL.acc = 0; TOOL.hit = 0; } rerender(); };
ACT.toolStop = () => { TOOL.run = false; rerender(); Wake.off(); };
ACT.focusMin = d => { TOOL.focusMin = +d.v; rerender(); };
ACT.focusGo = () => { Object.assign(TOOL, { tool: 'focus', run: true, endAt: Date.now() + TOOL.focusMin * 60000 }); Wake.on(); ensureTick(); snd('go'); rerender(); };
ACT.hiitCfg = d => { const lim = { work: [10, 180], rest: [5, 120], rounds: [2, 20] }[d.k]; TOOL.hiit[d.k] = clamp(TOOL.hiit[d.k] + (+d.v), lim[0], lim[1]); rerender(); };
ACT.hiitGo = () => { const h = TOOL.hiit, seq = [{ k: 'PREP', d: 5 }]; for (let r = 1; r <= h.rounds; r++) { seq.push({ k: 'WORK', d: h.work, r }); if (r < h.rounds) seq.push({ k: 'REST', d: h.rest }); } Object.assign(TOOL, { tool: 'hiit', run: true, seq, startAt: Date.now(), seg: -1 }); Wake.on(); ensureTick(); rerender(); };
ACT.breathPick = d => { TOOL.breath = d.v; rerender(); };
ACT.breathGo = () => { Object.assign(TOOL, { tool: 'breath', run: true, startAt: Date.now() }); Wake.on(); ensureTick(); rerender(); };
ACT.holdSet = d => { TOOL.hold = +d.v; rerender(); };
ACT.holdGo = () => { Object.assign(TOOL, { tool: 'hold', run: true, startAt: Date.now(), hit: 0, acc: 0 }); ensureTick(); snd('go'); rerender(); };
ACT.holdStop = () => { const el = (Date.now() - TOOL.startAt) / 1000; TOOL.run = false; TOOL.acc = el; if (el >= TOOL.hold) award('str', 10, `Held ${clock(el)}`); else toast(`Held ${clock(el)}. Go longer next time.`, null, { icon: 'i-timer' }); rerender(); };
ACT.swGo = () => { if (toolRunning('stop')) { TOOL.acc += (Date.now() - TOOL.startAt) / 1000; TOOL.run = false; } else { Object.assign(TOOL, { tool: 'stop', run: true, startAt: Date.now() }); ensureTick(); } rerender(); };
ACT.swReset = () => { TOOL.run = false; TOOL.acc = 0; rerender(); };
function toolTick() {
  const T = TOOL, now = Date.now(), read = $('#tl-read');
  if (T.tool === 'focus') { const left = (T.endAt - now) / 1000; if (read) read.textContent = clock(left); const rg = $('#tl-ring'); if (rg) { const c = +rg.getAttribute('stroke-dasharray'); rg.setAttribute('stroke-dashoffset', (c * (left / (T.focusMin * 60))).toFixed(1)); }
    if (left <= 0) { T.run = false; Wake.off(); S.life.focus++; S.day.focus = 1; snd('lvl'); buzz([60, 40, 120]); const xp = Math.min(45, T.focusMin);
      celebrate({ ic: 'i-target', eyebrow: 'Deep work', title: 'Focus complete', big: T.focusMin + 'm', text: 'You held your attention on one thing while the world buzzed. That is rare.', btn: `Claim +${xp} XP` }); award('dis', xp, 'Focus block', { quiet: true }); if (CUR === 'tools') rerender(); } }
  if (T.tool === 'hiit') {
    const el = (now - T.startAt) / 1000; let acc = 0, i = 0;
    for (; i < T.seq.length; i++) { if (el < acc + T.seq[i].d) break; acc += T.seq[i].d; }
    if (i >= T.seq.length) { T.run = false; Wake.off(); snd('chest'); celebrate({ ic: 'i-dumbbell', eyebrow: 'Intervals done', title: 'Rounds complete', big: T.hiit.rounds, text: 'Conditioning is built in the seconds you wanted to stop.', btn: 'Claim +20 XP' }); award('str', 20, 'Interval session', { quiet: true }); if (CUR === 'tools') rerender(); return; }
    const cur = T.seq[i];
    if (i !== T.seg) { T.seg = i; if (cur.k === 'WORK') { snd('go'); buzz([40, 30, 40]); } else snd('beep');
      const ph = $('#tl-phase'); if (ph) { ph.textContent = cur.k; ph.style.color = cur.k === 'WORK' ? 'var(--ember-2)' : cur.k === 'REST' ? 'var(--water)' : 'var(--gold)'; }
      const rd = $('#tl-round'); if (rd) rd.textContent = cur.r ? `Round ${cur.r} of ${T.hiit.rounds}` : cur.k === 'REST' ? 'Recover' : 'Get ready'; }
    if (read) read.textContent = clock(acc + cur.d - el);
  }
  if (T.tool === 'breath') {
    const pat = BREATH[T.breath].p, cyc = sum(pat, p => p[1]), el = (now - T.startAt) / 1000, done = Math.floor(el / cyc);
    if (done >= T.target) { T.run = false; Wake.off(); snd('quest'); celebrate({ ic: 'i-wind', eyebrow: 'Breathwork', title: 'Centred', text: 'Six full cycles. You can change your own state on command. Use it before anything hard.', btn: 'Claim +15 XP' }); award('mnd', 15, 'Breathwork', { quiet: true }); if (CUR === 'tools') rerender(); return; }
    let pe = el % cyc, pi = 0; for (; pi < pat.length; pi++) { if (pe < pat[pi][1]) break; pe -= pat[pi][1]; }
    const ph = pat[pi], pr = pe / ph[1], c = $('#tl-circle'), lab = $('#tl-phase');
    if (c) c.style.transform = `scale(${ph[0] === 'Inhale' ? .55 + .45 * pr : ph[0] === 'Exhale' ? 1 - .45 * pr : (pi > 0 && pat[pi - 1][0] === 'Inhale') ? 1 : .55})`;
    if (lab) lab.textContent = ph[0].toUpperCase();
    if (read) read.textContent = `${Math.ceil(ph[1] - pe)}s · cycle ${done + 1} of ${T.target}`;
  }
  if (T.tool === 'hold') { const el = (now - T.startAt) / 1000; if (read) read.textContent = clock(el); if (el >= T.hold && !T.hit) { T.hit = 1; snd('quest'); buzz([40, 60, 40]); const tg = $('#tl-tgt'); if (tg) { tg.textContent = 'Target beaten. Keep going.'; tg.style.color = 'var(--good)'; } } }
  if (T.tool === 'stop' && read) read.textContent = clock(T.acc + (now - T.startAt) / 1000);
}

/* ---------- report ---------- */
SCREENS.report = {
  parent: 'home', title: () => 'Report', eyebrow: () => 'The last 7 days, no spin',
  render() {
    const win = [...Array(7)].map((_, i) => daysAgo(i)), prev = [...Array(7)].map((_, i) => daysAgo(i + 7));
    const xp7 = sum(win, xpOn), xpP = sum(prev, k => S.hist[k] || 0), delta = xpP > 0 ? Math.round((xp7 - xpP) / xpP * 100) : null;
    const act = win.filter(k => S.active[k]).length, wk = S.workouts.filter(w => win.includes(dkey(new Date(w.start))));
    const h7 = sum(S.habits, h => win.filter(k => h.hist[k]).length), sk = sum(Object.values(S.skills.data), d => d.pr ? win.filter(k => d.pr[k]).length : 0);
    const verdict = xp7 === 0 ? 'A quiet week. The anvil is still there. Start with one non-negotiable today.' : act >= 6 ? 'Elite consistency. This is what compounding feels like from the inside.' : act >= 4 ? 'A solid week. The gap between good and great is the days you almost skipped.' : 'You showed up, but the gaps are eating your gains. Protect a daily minimum.';
    const bars = [...Array(14)].map((_, i) => { const k = daysAgo(13 - i); return { v: xpOn(k), l: weekdayShort(k), full: niceDate(k), hl: k === today() }; });
    return `<div class="card steel glow-edge" style="padding:20px"><div class="over em">XP this week</div><div style="display:flex;align-items:baseline;gap:12px;margin-top:6px"><div class="big-num n" style="font-size:64px">${fmt(xp7)}</div>${delta != null ? `<span class="tag ${delta >= 0 ? 'ok' : 'red'} n">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs last week</span>` : '<span class="tag">First tracked week</span>'}</div><p class="t2" style="margin-top:10px">${verdict}</p></div>
      <div class="grid2">${tile('Active days', act, '/ 7')}${tile('Workouts', wk.length)}${tile('Volume', U.big(sum(wk, w => w.vol)).replace(' ' + U.wu(), ''), U.wu())}${tile('Records', sum(wk, w => (w.prs || []).length))}${tile('Habits done', h7)}${tile('Skill sessions', sk)}${tile('Wins', S.wins.filter(w => win.includes(w.date)).length)}${tile('Social reps', S.soc.reps.filter(r => win.includes(r.date)).length)}</div>
      <div class="card"><div class="over" style="margin-bottom:6px">Daily XP, two weeks</div>${barChart({ vals: bars, yf: v => fmt(v) + ' XP', every: 2, label: 'Daily XP for the last 14 days' })}</div>`;
  },
};

/* ---------- ranks: real players only, scored by the week (it resets every Monday) ---------- */
// Weekly so nobody's head start counts forever, and "Beat last week" so the real race stays you against you.
let RTAB = 'week';
const VID = { open: '' };   // the video playing now (Today), until the page is left
// Be Invictus videos, one a week (checked on YouTube: real uploads that allow embedding). Add more to the end.
const VIDEOS = [['YIstArpXdAQ', 'Be That Guy.'], ['ZZlI2c_s_m4', 'Nobody Cares, Work Harder.'], ['yIoIzGrM_xA', 'Outwork Everyone.'], ['EpzuVHglGK8', 'To Win You Must Suffer.'],
  ['bbkfFxQ1Jto', 'The Comeback Is Personal.'], ['mK8XBV85_g4', 'Do It Alone.'], ['Lf9p-xUdPrQ', 'I Will Win.'], ['lwq24uAlKHE', 'Work Harder.'],
  ['2irDmWHRAbc', 'One Life. One Chance.'], ['8s4l5zN9B3s', 'Man Up.'], ['yP9SjQpsOc8', 'Be Delusional.'], ['ZK0ZD8kHgYY', 'You Only Have 2 Months Left.']];
function weekKeys() { const dow = (new Date().getDay() + 6) % 7; return { dow, of: daysAgo(dow), prev: daysAgo(dow + 7) }; }   // weeks start on Monday
// XP earned this week and last week, read from a save without changing it
function weekTotals(s) {
  const dow = (new Date().getDay() + 6) % 7, d = s && s.day, dayTot = d && d.xp ? STAT_IDS.reduce((a, k) => a + (+d.xp[k] || 0), 0) : 0;
  const on = k => (+(s && s.hist && s.hist[k]) || 0) + (d && d.date === k ? dayTot : 0);
  let week = 0, last = 0;
  for (let i = 0; i <= dow; i++) week += on(daysAgo(i));
  for (let i = dow + 1; i <= dow + 7; i++) last += on(daysAgo(i));
  return { week: Math.max(0, Math.round(week)), last: Math.max(0, Math.round(last)), of: daysAgo(dow) };
}
function weekVideo() { const n = Math.round((keyDate(weekKeys().of) - keyDate('2026-01-05')) / 6048e5), L = VIDEOS.length; return VIDEOS[((n % L) + L) % L]; }
SCREENS.ranks = {
  parent: 'home', title: () => 'Ranks', eyebrow: () => CLOUD_ON && ME ? 'Real players · this week' : 'Real players only',
  render() { if (!(CLOUD_ON && ME)) return noBoard(); boardLoad(); return friendsBoard(); },
};
function videoCard() {
  const [id, title] = weekVideo(), live = VID.open === id;
  return `<div class="card vid" id="vid">
    ${live ? `<div class="vid-frame"><iframe id="vid-live" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&amp;rel=0&amp;playsinline=1" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      : `<button class="vid-frame" data-a="vidPlay" aria-label="Play ${esc(title)}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="vid-play">${ic('i-play')}</span></button>`}
    <div class="vid-meta"><div class="grow" style="min-width:0"><div class="over em">Video of the week</div><div class="vid-t">${esc(title)}</div><div class="tiny t3">Be Invictus · a new one every Monday</div></div>
      <a class="btn ghost sm" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">YouTube</a></div></div>`;
}
ACT.vidPlay = () => { VID.open = weekVideo()[0]; const c = $('#vid'); if (c) c.outerHTML = videoCard(); };
ACT.rtab = d => { RTAB = d.v === 'beat' ? 'beat' : 'week'; rerender(); };
// only real people: the players who switched the board on, plus you (only you see yourself while hidden)
function friendsBoard() {
  if (!BOARD.rows && !BOARD.err) return `<div class="card steel" style="padding:28px;text-align:center"><div class="hr-note">Loading the board…</div></div>`;
  const wk = weekKeys(), t = weekTotals(S), beat = RTAB === 'beat';
  const rows = (BOARD.rows || []).filter(r => !r.is_me).map(r => {
    const now = r.week_of === wk.of, was = r.week_of === wk.prev;   // a row last saved before Monday counts as 0 this week
    return { n: r.name, lv: r.level, st: r.streak, wk: now ? +r.week_xp || 0 : 0, last: now ? +r.last_week_xp || 0 : was ? +r.week_xp || 0 : 0 };
  });
  rows.push({ n: S.name || 'You', lv: overall().level, st: liveStreak(), wk: t.week, last: t.last, me: 1 });   // yours always from this device: it is the freshest
  rows.forEach(u => { u.pct = u.last > 0 ? Math.floor(u.wk / u.last * 100) : null; });
  const all = rows.sort(beat ? (a, b) => (a.pct == null) - (b.pct == null) || (b.pct || 0) - (a.pct || 0) || b.wk - a.wk : (a, b) => b.wk - a.wk || b.lv - a.lv);
  const val = u => beat ? (u.pct == null ? 'Fresh' : u.pct + '%') : fmt(u.wk);
  const sub = u => beat ? (u.pct == null ? 'No XP last week, so this week sets the bar' : `${fmt(u.wk)} of ${fmt(u.last)} XP`) : `Lv ${u.lv} · ${rankFor(u.lv)}`;
  const won = u => beat && u.pct != null && u.wk > u.last;
  const others = all.length - 1, mi = all.findIndex(u => u.me), my = all[mi], up = all[mi - 1], left = 7 - wk.dow;
  const note = BOARD.err && !BOARD.rows ? 'Could not reach the board (you look offline). It fills in when you are back online.'
    : beat ? (my.pct == null ? 'You had no XP last week, so everything you log this week is a step up.'
      : my.wk > my.last ? `You beat last week by ${fmt(my.wk - my.last)} XP. Keep going.`
      : my.wk === my.last ? 'You matched last week. One more thing beats it.'
      : `You are at ${my.pct}% of last week. ${fmt(my.last - my.wk + 1)} XP more beats it.`)
    : !others ? 'Nobody else is on the board yet. Send a friend the link below and they show up here.'
    : mi === 0 ? (all[1] && all[1].wk === my.wk ? `You are tied for first with ${esc(all[1].n)}.` : 'You lead this week.')
    : up.wk === my.wk ? `You are tied with ${esc(up.n)} this week.` : `You are #${mi + 1} this week. ${esc(up.n)} is ${fmt(up.wk - my.wk)} XP ahead.`;
  const top = all.slice(0, 3), order = [top[1], top[0], top[2]];
  return `<div class="seg" role="tablist">${[['week', 'This week'], ['beat', 'Beat last week']].map(([k, n]) => `<button class="${RTAB === k ? 'on' : ''}" data-a="rtab" data-v="${k}" role="tab" aria-selected="${RTAB === k}">${n}</button>`).join('')}</div>
    <div class="hr-note">Week of ${esc(niceDate(wk.of))} · ${left === 1 ? 'resets tomorrow' : `resets in ${left} days`}</div>
    ${others ? `<div class="card steel" style="padding:20px 14px 14px"><div class="podium">${order.map((u, k) => u ? `<div class="pd"><div class="nm" style="${u.me ? 'color:var(--ember-2)' : ''}">${esc(u.n)}</div><div class="tiny t3 n">${val(u)}</div><div class="blk n" style="height:${[78, 104, 62][k]}px">${[2, 1, 3][k]}</div></div>` : '<div></div>').join('')}</div></div>` : ''}
    <div class="hr-note">${note}${S.set.board || !others ? '' : ' Only you can see yourself here.'}</div>
    <div class="list">${all.map((u, i) => `<div class="lb-row ${u.me ? 'me' : ''}"><span class="pos n" style="${i < 3 && others ? 'color:var(--gold)' : ''}">${i + 1}</span><div style="flex:1;min-width:0"><div style="font-weight:700;${u.me ? 'color:var(--ember-2)' : ''}">${esc(u.n)}${u.me && S.name ? ' (you)' : ''}</div><div class="tiny t3 n">${sub(u)}</div></div><span class="tag n">${ic('i-flame-o')}${u.st}</span><span class="small n" style="width:62px;text-align:right;${won(u) ? 'color:var(--gold);font-weight:800' : 'color:var(--fg-3)'}">${val(u)}</span></div>`).join('')}</div>
    ${S.set.board ? '' : `<div class="card flat" style="display:flex;gap:12px;align-items:center"><div class="grow small t2">${S.name ? 'You are hidden. Join to race your friends.' : 'Add your name in Settings to join the board.'}</div>${S.name ? '<button class="btn sm primary" data-a="boardTog">Join the board</button>' : '<button class="btn sm ghost" data-a="go" data-v="prefs">Settings</button>'}</div>`}
    ${inviteCard()}`;
}
// the old claude.ai copy has no accounts, so there is nobody real to rank against here
function noBoard() {
  return `<div class="card steel" style="padding:24px 18px;text-align:center">${ic('i-trophy')}
    <h3 style="margin-top:10px">Ranks are for real players</h3>
    <p class="small t2" style="margin-top:8px">The board shows real people with Forge accounts, ranked by the XP they earn each week. ${CLOUD_ON ? 'Sign in to see it.' : 'This copy of Forge has no accounts, so open the new Forge, sign in and race your friends there.'}</p>
    ${CLOUD_ON || typeof NEW_HOME === 'undefined' ? '' : `<a class="btn primary block" style="margin-top:14px" href="${NEW_HOME}" target="_blank" rel="noopener">Open the new Forge</a>`}</div>`;
}
function inviteCard() { return CLOUD_ON ? `<div class="card flat"><div class="small t2">Bring a friend: they open the same link, make their own account, and show up here. Their progress is private to them.</div><button class="btn ghost block" data-a="inviteCopy" style="margin-top:10px">${ic('i-copy')}Copy the Forge link</button></div>` : ''; }
ACT.inviteCopy = () => { const u = SITE(); try { navigator.clipboard.writeText(u).then(() => toast('Link copied. Send it to a friend.', null, { icon: 'i-users', gold: 1 }), () => toast(u, null, { icon: 'i-users', ms: 6000 })); } catch (e) { toast(u, null, { icon: 'i-users', ms: 6000 }); } };

/* ---------- you ---------- */
SCREENS.me = {
  tab: 1, eyebrow: () => `Joined ${esc(niceDate(S.created, { month: 'short', day: 'numeric', year: 'numeric' }))} · ${Object.keys(S.active).length} active days`,
  title: () => esc(S.name || 'You'), actions: () => `<button class="ibtn" data-a="go" data-v="prefs" aria-label="Settings">${ic('i-gear')}</button>`,
  render() {
    const o = overall(), st = stageFor(o.level), nx = STAGES[st + 1];
    const got = ACH.filter(a => S.ach[a.id]).length, titles = TITLES.filter(([a]) => S.ach[a]);
    return `<div class="card steel glow-edge" style="padding:22px 16px 18px;text-align:center;overflow:hidden">${embersHTML(4 + st * 3, 13)}
        <div style="position:relative;display:flex;justify-content:center"><div class="av-glow" style="width:280px;height:280px"></div>${avatarSVG(st, 228)}</div>
        <div class="disp" style="font-size:38px;letter-spacing:.06em;margin-top:6px;position:relative">${STAGES[st].name}</div>
        <div class="small t2" style="position:relative">${esc(STAGES[st].desc)}</div>
        <div style="margin-top:12px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;position:relative"><span class="plate">LV ${o.level} · ${rankFor(o.level)}</span>${S.title ? `<span class="plate" style="color:var(--fg-2);border-color:var(--line-2)">${esc(S.title)}</span>` : ''}</div>
        <div style="margin-top:18px;position:relative"><div class="stage-track">${STAGES.map((s, i) => `<div class="st ${i <= st ? 'on' : ''} ${i === st ? 'cur' : ''}">${miniBust(i, 40, i <= st)}<span class="sl">${i <= st ? s.name.toUpperCase() : 'LV ' + s.at}</span></div>`).join('')}</div>
        ${nx ? `<div style="margin-top:14px">${heat((o.level - STAGES[st].at) / (nx.at - STAGES[st].at), 'gold thin')}<div class="tiny t3" style="margin-top:7px">${plural(nx.at - o.level, 'level')} to ${nx.name}</div></div>` : ''}</div></div>
      <div class="sec"><h2>Attributes</h2><span class="meta n">${fmt(totalXp())} lifetime XP</span></div>
      <div class="card">${radarHTML()}</div>
      <div class="list">${STATS.map(s => { const l = statLvl(S.xp[s.id]); return `<button class="row press" data-a="go" data-v="${s.go}"><div class="ic" style="background:${s.hex}22"><svg style="width:19px;height:19px;stroke:${s.hex};fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#${s.icon}"/></svg></div>
        <div class="grow"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:7px"><span class="t">${s.name}</span><span class="tiny t3 n">LV <b style="color:var(--fg);font-size:14px">${l.level}</b> · ${fmt(l.cur)}/${fmt(l.need)}</span></div><div class="bar"><i style="width:${(l.pct * 100).toFixed(0)}%;background:${s.hex}"></i></div><div class="s" style="margin-top:6px">${s.what}</div></div></button>`; }).join('')}</div>
      <div class="sec"><h2>Lifetime</h2></div>
      <div class="grid3">${tile('Workouts', S.life.workouts)}${tile('Records', S.life.prs)}${tile('Best streak', S.streak.best, 'd')}${tile('Volume', U.big(S.life.volume).replace(' ' + U.wu(), ''), U.wu())}${tile('Habits', fmt(S.life.habits))}${tile('Focus', S.life.focus)}${tile('Journal', S.life.journals)}${tile('Wins', S.life.wins)}${tile('Mastered', S.life.mastered)}</div>
      <div class="sec"><h2>Titles</h2><span class="meta n">${titles.length} of ${TITLES.length}</span></div>
      <div class="card">${titles.length ? `<div class="chips">${titles.map(([, t]) => `<button class="chip ${S.title === t ? 'on' : ''}" data-a="title" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="tiny t3" style="margin-top:10px">${S.title ? 'Worn on your character card. Tap again to take it off.' : 'Tap one to wear it on your character card.'}</div>` : `<div class="small t3">Titles come from achievements. Unlock one and wear it.</div>`}</div>
      <div class="sec"><h2>Achievements</h2><span class="meta n">${got} of ${ACH.length}</span></div>
      <div class="badges">${ACH.map(a => { const g = S.ach[a.id], p = achProgress(a); return `<div class="badge ${g ? 'got' : ''}">${a.hard ? '<span class="brut">BRUTAL</span>' : ''}<div class="bi">${ic(a.ic)}</div><b>${esc(a.n)}</b><span>${g ? esc(niceDate(g)) : esc(achDesc(a))}</span>${!g && p.pct > 0 ? `<div class="bp"><i style="width:${(p.pct * 100).toFixed(0)}%"></i></div>` : ''}</div>`; }).join('')}</div>`;
  },
};
ACT.title = d => { S.title = S.title === d.v ? '' : d.v; save(); rerender(); };
function radarHTML() {
  const W = 320, H = 250, cx = W / 2, cy = 128, R = 92, lv = STATS.map(s => statLvl(S.xp[s.id]).level), mx = Math.max(10, Math.ceil(Math.max(...lv) / 5) * 5);
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const poly = r => STATS.map((_, i) => pt(i, r).map(v => v.toFixed(1)).join(',')).join(' ');
  const shape = STATS.map((_, i) => pt(i, R * clamp(lv[i] / mx, .04, 1)).map(v => v.toFixed(1)).join(',')).join(' ');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Attribute levels: ${STATS.map((s, i) => s.name + ' ' + lv[i]).join(', ')}">
    ${[.25, .5, .75, 1].map(f => `<polygon points="${poly(R * f)}" fill="none" stroke="rgba(255,255,255,${f === 1 ? .12 : .05})"/>`).join('')}
    ${STATS.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.05)"/>`; }).join('')}
    <polygon points="${shape}" fill="rgba(255,107,26,.2)" stroke="#FF8C42" stroke-width="2" stroke-linejoin="round"/>
    ${STATS.map((s, i) => { const [x, y] = pt(i, R * clamp(lv[i] / mx, .04, 1)), [lx, ly] = pt(i, R + 22); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${s.hex}" stroke="#0E0E14" stroke-width="1.5"/><text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" class="ax" style="font-weight:800;fill:var(--fg-2);letter-spacing:.1em">${s.ab}</text><text x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}" text-anchor="middle" class="ax n" style="fill:${s.hex};font-weight:800;font-size:11px">${lv[i]}</text>`; }).join('')}
    <text x="${cx}" y="${H - 4}" text-anchor="middle" class="ax">Outer ring = level ${mx}</text></svg></div>`;
}

/* ---------- settings ---------- */
SCREENS.prefs = {
  parent: 'me', title: () => 'Settings', eyebrow: () => 'Forge ' + VERSION,
  render() {
    const row = (t, s, ctl) => `<div class="row"><div class="grow"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div>${ctl}</div>`;
    return `${accountSection()}<div class="sec" style="${CLOUD_ON ? '' : 'margin-top:4px'}"><h2>You</h2></div>
      <div class="card" style="display:flex;gap:8px"><input class="inp" id="set-name" value="${esc(S.name)}" maxlength="20" placeholder="Your name" data-enter="setName" autocomplete="off"><button class="btn primary" data-a="setName">Save</button></div>
      <div class="sec"><h2>Units</h2></div>
      <div class="seg"><button class="${U.imp() ? 'on' : ''}" data-a="unit" data-v="lb">lb · in · mi</button><button class="${U.imp() ? '' : 'on'}" data-a="unit" data-v="kg">kg · cm · km</button></div>
      <div class="sec"><h2>Training</h2></div>
      <div class="list">${row('Default rest timer', 'For exercises you add', `<div class="stepper"><button data-a="restDef" data-v="-15" aria-label="Less">−</button><b class="n" style="font-size:17px;min-width:60px">${clock(S.set.rest)}</b><button data-a="restDef" data-v="15" aria-label="More">+</button></div>`)}</div>
      <div class="sec"><h2>Discipline</h2></div>
      <div class="seg">${Object.entries(DMODES).map(([k, m]) => `<button class="${S.disMode === k ? 'on' : ''}" data-a="mode" data-v="${k}">${m.name}</button>`).join('')}</div>
      <div class="list">${row('Streak shields', 'Earned every 7 days in a row, auto-saves one missed day', `<span class="tag gd n">${ic('i-shield')}${S.shields}</span>`)}</div>
      <div class="sec"><h2>Sleep</h2></div>
      <div class="list">${row('Bedtime target', 'Used by the wind-down reminder', `<input type="time" class="inp" id="set-bed" value="${esc(S.set.bed)}" style="width:138px;height:44px" data-i="setBed">`)}${row('Wind-down reminder', 'A nudge when you open Forge near bedtime', toggleHTML(S.set.bedRemind, 'setTog', 'bedRemind'))}</div>
      <div class="sec"><h2>Feel</h2></div>
      <div class="list">${row('Sounds', 'Set ticks, level ups, rest timer', toggleHTML(S.set.sound, 'setTog', 'sound'))}${row('Vibration', 'Where your browser allows it', toggleHTML(S.set.haptic, 'setTog', 'haptic'))}</div>
      <div class="sec"><h2>Your data</h2></div>
      <div class="list">
        <button class="row press" data-a="exportOpen"><div class="ic">${ic('i-upload')}</div><div class="grow"><div class="t">Back up</div><div class="s">Copy everything as text to keep somewhere safe</div></div>${ic('i-chev', 'chev')}</button>
        <button class="row press" data-a="importOpen"><div class="ic">${ic('i-download')}</div><div class="grow"><div class="t">Restore</div><div class="s">Paste a backup to bring progress back</div></div>${ic('i-chev', 'chev')}</button>
        <button class="row press" data-a="${S.demo ? 'demoOff' : 'demoOn'}"><div class="ic">${ic('i-sparkle')}</div><div class="grow"><div class="t">${S.demo ? 'Leave the preview' : 'Preview a levelled-up account'}</div><div class="s">${S.demo ? 'Back to your real progress' : 'Level 24, a 47-day streak, months of workouts. Yours is kept safe.'}</div></div>${ic('i-chev', 'chev')}</button>
        <button class="row press" data-a="resetOpen"><div class="ic">${ic('i-trash')}</div><div class="grow"><div class="t" style="color:var(--bad)">Reset the forge</div><div class="s">Start over from level 0</div></div>${ic('i-chev', 'chev')}</button>
        ${CLOUD_ON && ME ? `<button class="row press" data-a="deleteOpen"><div class="ic">${ic('i-x')}</div><div class="grow"><div class="t" style="color:var(--bad)">Delete my account</div><div class="s">Removes everything from the cloud too</div></div>${ic('i-chev', 'chev')}</button>` : ''}
      </div>
      ${CLOUD_ON ? '' : movedCard(true)}
      <div class="card flat"><div class="small t2">${CLOUD_ON ? 'Install it: in your browser menu choose <b>Add to Home screen</b> or <b>Install app</b>. Forge opens full-screen like an app, works offline, and syncs when you are back online.' : 'Install it: in your browser menu choose <b>Add to Home screen</b>. Forge opens full-screen like an app and keeps your progress on this phone. Nothing is ever sent anywhere.'}</div></div>
      <button class="hr-note" data-a="vtap" style="width:100%;padding:16px">FORGE ${VERSION}${WEB ? ' · build ' + esc(([...document.scripts].map(s => (s.src.split('?v=')[1] || '')).find(Boolean) || '?').slice(0, 6)) : ''} · ${CLOUD_ON ? 'your progress, saved for good' : 'built for one person: you'}</button>`;
  },
};
ACT.setName = () => { const v = ($('#set-name').value || '').trim(); if (v) { S.name = v; save(); toast('Name saved', null, { icon: 'i-user' }); rerender(); } };
ACT.unit = d => { S.set.unit = d.v; save(); toast(d.v === 'kg' ? 'Metric units' : 'Imperial units', null, { icon: 'i-scale' }); rerender(); };
ACT.restDef = d => { S.set.rest = clamp(S.set.rest + (+d.v), 15, 600); save(); rerender(); };
INP.setBed = v => { if (/^\d\d:\d\d$/.test(v)) { S.set.bed = v; save(); } };
ACT.setTog = d => { S.set[d.v] = S.set[d.v] ? 0 : 1; save(); if (d.v === 'sound' && S.set.sound) snd('quest'); rerender(); };
ACT.resetOpen = () => sheet(`<div class="shead"><div><div class="over" style="color:var(--bad)">Reset</div><h3 style="margin-top:6px">Melt it all down?</h3></div></div>
  <p class="t2">Level ${overall().level}, a best streak of ${S.streak.best} days, ${plural(S.life.workouts, 'workout')}, every habit and photo record. All gone. ${CLOUD_ON && ME ? 'Your account keeps a restore point of it for 60 days, on every device.' : 'There is no undo: back up first if you might want it.'}</p>
  <button class="btn ghost block" data-a="exportOpen">Back up first</button><button class="btn danger block lg" data-a="resetOk">Reset everything</button><button class="btn quiet block" data-a="closeSheet">Keep my progress</button>`);
ACT.resetOk = async () => {
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  if (CLOUD_ON && ME) await holdSync();
  const old = S;
  if (CLOUD_ON && ME) await keepAside('before a reset', cloudCopy(old));
  else LS.del(KEY);
  if (!(CLOUD_ON && ME)) try { for (const p of old.photos) await IDB.del('photos', p.id); } catch (e) { }
  S = defaultState();
  if (old.sid) S.sid = old.sid;
  Object.assign(S, { name: old.name, focus: old.focus, disMode: 'light' }); S.set = Object.assign({}, old.set); S.seen.whatsNew = WN; S.seen.greet = today();
  allowShrinkNow(); save(true); if (CLOUD_ON && ME) releaseSync('reset'); closeSheets(); syncTheme(); go('home'); rerender();
  celebrate({ avatar: avatarSVG(0, 150), eyebrow: 'Day one, again', title: 'Unforged', text: 'Level 0. Nothing given, everything earnable. Log one real thing today.', btn: 'Light it' });
};

/* backups: the viewer blocks downloads, so copy and paste are the reliable paths */
let EXPH = false;
function exportText() { const o = JSON.parse(JSON.stringify(S)); o.live = null; o.demo = false; return JSON.stringify({ forge: 4, at: new Date().toISOString(), state: o }); }
ACT.exportOpen = () => {
  const txt = exportText();
  const html = `<div class="shead"><div><div class="over em">Back up</div><h3 style="margin-top:6px">Your whole forge</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <p class="t2">${CLOUD_ON ? 'Your account already keeps your progress safe. This is an extra copy: paste it into a note or an email to yourself. Photos are not included.' : 'Copy this and paste it into a note or an email to yourself. Restore pastes it back. Photos stay on this phone and are not included.'}</p>
    <button class="btn primary block lg" data-a="exportCopy">${ic('i-copy')}Copy backup</button>
    <textarea class="inp" id="exp-box" rows="5" readonly style="font-family:ui-monospace,Consolas,monospace;font-size:11px">${esc(txt)}</textarea>
    <div class="tiny t3">${fmt(txt.length / 1024)} KB of text · if Copy does nothing, press and hold the box, Select all, then Copy.</div>`;
  if (SHEETS.length) setSheet(html); else sheet(html);
};
ACT.exportCopy = () => {
  const txt = exportText();
  const fallback = () => { const b = $('#exp-box'); if (!b) return; b.focus(); b.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } toast(ok ? 'Backup copied' : 'Selected. Now choose Copy.', null, { icon: 'i-copy' }); };
  try { navigator.clipboard.writeText(txt).then(() => toast('Backup copied. Paste it somewhere safe.', null, { icon: 'i-copy', gold: 1 }), fallback); } catch (e) { fallback(); }
};
ACT.importOpen = () => sheet(`<div class="shead"><div><div class="over em">Restore</div><h3 style="margin-top:6px">Paste a backup</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
  <p class="t2">${CLOUD_ON ? 'This replaces your progress on every device with the backup. What you have now is kept as a restore point. Backups from Forge 3, Forge 4 and the old Forge\'s "Copy my progress" all work.' : 'This replaces everything on this phone with the backup. Forge 3 backups work too.'}</p>
  <textarea class="inp" id="imp-box" rows="6" placeholder='Paste here. It starts with {"forge"' style="font-family:ui-monospace,Consolas,monospace;font-size:11px"></textarea>
  <button class="btn primary block lg" data-a="importOk">Restore</button>`, { focus: '#imp-box' });
ACT.importOk = async () => {
  const raw = ($('#imp-box').value || '').trim(); if (!raw) { toast('Paste the backup first', null, { icon: 'i-info' }); return; }
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  let got = null;
  try { got = CLOUD_ON ? await unpackMove(raw) : readBackupLocal(raw); } catch (e) { }
  if (!got || !got.state || !got.state.xp) { toast('That is not a Forge backup', null, { icon: 'i-info' }); return; }
  const s = got.state;
  if (CLOUD_ON && ME) await holdSync();
  if (CLOUD_ON && ME) { await keepAside('before a restore from a backup', cloudCopy(S)); await movePhotos(got); keepMovedPhotos(s, got); }
  if (S.sid) s.sid = S.sid;
  if (CLOUD_ON && ME) keepBoard(s, S);   // a backup never puts someone back on the friends board
  MIGRATION = null; s.demo = false; s.live = null; S = s; rebuildPRs(); allowShrinkNow(); save(true); if (CLOUD_ON && ME) releaseSync('import'); closeSheets(); syncTheme(); go('home'); rerender();
  toast('Progress restored', null, { icon: 'i-refresh', gold: 1 });
};
function readBackupLocal(raw) {
  let s = null;
  try { const o = JSON.parse(raw); if (o && o.forge && o.state) s = normalize(o.state); else if (o && (o.xp || o.habits) && (o.v || 0) < 4 && !o.customEx) s = migrateV1(o, raw); else if (o && o.xp) s = normalize(o); } catch (e) { }
  return s && s.xp ? { state: s, photos: [] } : null;
}

/* ---------- preview mode ---------- */
function demoState() {
  const d = defaultState(), r = mulberry32(5);
  Object.assign(d, { name: (S && S.name) || 'Preview', demo: true, created: daysAgo(96) });
  d.xp = { str: 9800, dis: 8200, mnd: 4300, soc: 2800, skl: 2600 };
  d.streak = { count: 47, last: today(), best: 52 }; d.shields = 1;
  for (let i = 0; i < 96; i++) if (r() < .9) d.active[daysAgo(i)] = 1;
  for (let i = 1; i < 30; i++) d.hist[daysAgo(i)] = Math.round(120 + r() * 220);
  d.habits.forEach(h => { for (let i = 1; i < 96; i++) if (r() < (h.nn ? .88 : .6)) { h.hist[daysAgo(i)] = 1; h.awd[daysAgo(i)] = 1; } });
  d.templates = [programTpl(PROGRAMS[0]), programTpl(PROGRAMS[1]), programTpl(PROGRAMS[2])].map((t, i) => Object.assign(t, { id: 'dt' + i, preset: undefined, name: ['Push Day', 'Pull Day', 'Leg Day'][i] }));
  const base = { bench: 60, ohp: 40, incdb: 22, latraise: 9, pushdown: 25, ohext: 20, deadlift: 110, pullup: 0, bbrow: 60, facepull: 20, bbcurl: 30, hammer: 14, squat: 90, rdl: 80, legpress: 160, legcurl: 40, calfraise: 80, plank: 0 };
  for (let k = 0; k < 36; k++) {
    const t = d.templates[k % 3], day = 94 - k * 2.6, st = Date.now() - day * 864e5 - 4 * 36e5, prog = 1 + k * .006;
    const ex = t.ex.map(e => { const x = exById(e.id); return { id: e.id, note: '', sets: e.sets.map(s => ({ k: 'n', w: x.t === "wr" && base[e.id] ? Math.round(base[e.id] * 2.2046 * prog / 5) * 5 * KG : null, r: x.t === 'wr' || x.t === 'r' ? (s.r || 8) + (x.t === 'r' ? Math.floor(k / 9) : 0) : null, t: x.t === 't' ? 60 + k : null, d: null })) }; });
    const vol = sum(ex, e => sum(e.sets, s => (s.w || 0) * (s.r || 0))), sets = sum(ex, e => e.sets.length);
    d.workouts.unshift({ id: 'dw' + k, name: t.name, tplId: t.id, start: st, end: st + (52 + Math.floor(r() * 20)) * 60000, ex, sets, vol, prs: k > 3 && k % 4 === 0 ? [{ id: t.ex[0].id, v: 0, old: 0 }] : [], xp: 25 + sets * 3 });
  }
  d.life = Object.assign(d.life, { workouts: 36, sets: sum(d.workouts, w => w.sets), volume: sum(d.workouts, w => w.vol), prs: 9, habits: 610, journals: 41, wins: 63, reps: 38, chests: 22, shieldsEarned: 6, focus: 14, mastered: 2, bed: 33 });
  for (let i = 9; i >= 0; i--) d.meas.push({ date: daysAgo(i * 9 + 2), weight: (84.5 - (9 - i) * .45), waist: 88 - (9 - i) * .6, chest: 101 + (9 - i) * .35, arms: 36 + (9 - i) * .2 });
  for (let i = 12; i >= 0; i--) d.journal.push({ date: daysAgo(i * 3 + 1), prompt: PROMPTS[i], grat: ['Health', 'The people in my corner', 'Another day to build'], text: 'Showed up again. That is the whole secret.' });
  ['Cold approach at the gym', '5am with no snooze', 'Bench PR', 'Finished the book', 'Spoke up in class'].forEach((w, i) => d.wins.push({ date: daysAgo(i), text: w }));
  d.skills = { active: ['sk_guitar', 'sk_chess'], data: { sk_guitar: { sess: 17, pr: {} }, sk_chess: { sess: 5, pr: {} }, sk_tie: { sess: 3, done: 1, pr: {} }, sk_aid: { sess: 5, done: 1, pr: {} } } };
  d.nut.log[today()] = 110; d.nut.water[today()] = 5;
  const lv = levelFromXp(STAT_IDS.reduce((a, k) => a + d.xp[k], 0), 100, 90).level;
  d.seen = Object.assign(d.seen, { streakDay: today(), greet: today(), whatsNew: 4 });
  const hold = S; S = d; rebuildPRs(); d.title = 'The Consistent';
  for (const a of ACH) if (achProgress(a).pct >= 1) d.ach[a.id] = daysAgo(Math.floor(r() * 60));
  S = hold; void lv;
  return d;
}
const REAL = () => (CLOUD_ON && ME ? KEY + '_real' : 'forge_v4_real');
let DEMO_REAL = null;   // the cloud build keeps the real save in memory during a preview (nothing of the preview is written)
let DEMO_STARTING = false;
ACT.demoOn = async () => {
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  if (S.demo || DEMO_STARTING) return;   // a second tap while the first one waits
  if (CLOUD_ON && ME) {
    DEMO_STARTING = true; await holdSync(); DEMO_STARTING = false;
    if (SY.busy || S.demo) { releaseSync('preview-busy'); if (!S.demo) toast('Saving your progress first. Try again in a moment.', null, { icon: 'i-cloud' }); return; }
    writeLocal(); DEMO_REAL = S;
  }
  else try { LS.set(REAL(), JSON.stringify(S)); } catch (e) { }
  S = demoState(); save(true); syncTheme(); syncDemo(); go('home'); rerender(); toast('Preview account. Your progress is saved.', null, { icon: 'i-sparkle', gold: 1 });
};
ACT.demoOff = () => {
  let s = null;
  if (CLOUD_ON && ME) { s = DEMO_REAL; if (!s) s = SY.base ? normalize(JSON.parse(JSON.stringify(SY.base))) : null; }
  else { const b = LS.get(REAL()); try { s = b ? normalize(JSON.parse(b)) : null; } catch (e) { } LS.del(REAL()); }
  DEMO_REAL = null;
  S = s || defaultState();
  S.demo = false; writeLocal(); if (CLOUD_ON && ME) releaseSync('preview-off'); syncTheme(); syncDemo(); go('home'); rerender(); toast('Back to your real forge', null, { icon: 'i-flame-o' });
};
function syncDemo() { $$('.demo-ban').forEach(b => b.remove()); if (S.demo) { const b = document.createElement('button'); b.className = 'demo-ban'; b.textContent = 'PREVIEW · TAP TO LEAVE'; b.dataset.a = 'demoOff'; $('#app').appendChild(b); } }

/* ---------- the vault (5 quick taps on the version line) ---------- */
let VT = { n: 0, t: 0 };
ACT.vtap = () => { const now = Date.now(); VT.n = now - VT.t < 1600 ? VT.n + 1 : 1; VT.t = now; if (VT.n >= 5) { VT.n = 0; buzz([20, 30, 60]); snd('chest'); go('vault'); } else if (VT.n >= 3) toast(`${5 - VT.n} more…`, null, { icon: 'i-lock', ms: 900 }); };
SCREENS.vault = {
  parent: 'prefs', title: () => 'The Vault', eyebrow: () => 'You were not supposed to find this',
  render() {
    return `<div class="card steel glow-edge" style="padding:28px 18px;text-align:center">${embersHTML(10, 77)}<div class="mcard gold" style="all:unset;display:block"><div class="mic" style="margin:0 auto 14px;width:84px;height:84px;border-radius:26px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,rgba(255,213,120,.32),rgba(255,197,71,.06));border:1px solid rgba(255,197,71,.35)"><svg style="width:44px;height:44px;stroke:var(--gold);fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round"><use href="#i-gem"/></svg></div></div>
      <span class="plate" style="position:relative">FORGE PRO</span><div class="disp" style="font-size:38px;margin:12px 0 6px;position:relative">Sealed, for now</div><p class="t2" style="position:relative">Five taps deep. Curiosity is a stat we do not track, but we respect it.</p></div>
      <div class="list">${[['i-chart', 'Deep analytics', 'Volume by muscle, plateau alerts, stat velocity'], ['i-layers', 'Programs that progress', '12-week strength arcs that add weight for you'], ['i-skull', 'Monthly gauntlets', 'Brutal trials with rare badges'], ['i-sliders', 'Your own attributes', 'Design stats and XP rules'], ['i-gem', 'Everything forever', 'Unlimited history and exports']].map(([i, t, s]) => `<div class="row"><div class="ic gd">${ic(i)}</div><div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div>${ic('i-lock', 'chev')}</div>`).join('')}</div>
      <div class="hr-note">The forge itself stays free. Whatever ends up in here will not change that.</div>`;
  },
};

/* ============================================================
   MERGE — three-way merge of two Forge saves (pure, no app globals)
   base   = the save both sides last agreed on (null when unknown)
   local  = this device's save, remote = the cloud's save
   Rules: an untouched side loses; counters add up their changes;
   lists merge by key; a deletion wins unless the other side edited
   that item; any other real conflict keeps this device's value.
   ============================================================ */
const MERGE_ADDITIVE = [/^xp\.[a-z]+$/, /^life\.[A-Za-z0-9]+$/, /^day\.xp\.[a-z]+$/, /^shields$/, /^hist\.[0-9-]+$/,
  /^nut\.(log|water)\.[0-9-]+$/, /^skills\.data\.[^.]+\.sess$/];
const MERGE_LISTS = {
  habits: x => x.id, customEx: x => x.id, templates: x => x.id, workouts: x => x.id, photos: x => x.id,
  meas: x => x.date, journal: x => x.date, wins: x => x.date + '|' + x.text, 'soc.reps': x => x.date + '|' + x.text,
  'skills.active': x => x, 'q.ids': x => x,
};
/* never leave this device: the workout in progress, the preview account flag */
const MERGE_LOCAL_ONLY = ['live', 'demo'];
const MERGE_STATS = ['str', 'dis', 'mnd', 'soc', 'skl'];

const mHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function mClone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function mIsObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function mEq(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!mEq(a[i], b[i])) return false; return true; }
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!mHas(b, k) || !mEq(a[k], b[k])) return false;
  return true;
}
const mMatch = (list, path) => list.some(r => r.test(path));
/* objects that can hold counters: equal on both sides still hides two separate, equal changes */
const MERGE_ROOTS = ['xp', 'life', 'day', 'shields', 'hist', 'nut', 'skills'];
const mMayAdd = path => path === '' || MERGE_ROOTS.some(r => path === r || path.startsWith(r + '.'));

/* ctx.add: 'sum' (changes on both sides add up) or 'max' (same save seen twice, no base: never inflate) */
function mergeAt(path, b, l, r, ctx) {
  if (typeof l === 'number' && typeof r === 'number' && mMatch(MERGE_ADDITIVE, path)) {
    if (typeof b === 'number') return r + l - b;
    return ctx.add === 'max' ? Math.max(l, r) : l + r;
  }
  if (mEq(l, r) && (!mIsObj(l) || !mMayAdd(path) || (b !== undefined && mEq(b, l)))) return mClone(l);
  if (b !== undefined && mEq(b, l)) return mClone(r);
  if (b !== undefined && mEq(b, r)) return mClone(l);
  const keyFn = MERGE_LISTS[path];
  if (keyFn && Array.isArray(l) && Array.isArray(r)) return mergeList(path, Array.isArray(b) ? b : [], l, r, keyFn, ctx);
  if (mIsObj(l) && mIsObj(r)) {
    const out = {}, hasB = mIsObj(b), bo = hasB ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const p = path ? path + '.' + k : k, inL = mHas(l, k), inR = mHas(r, k), inB = hasB && mHas(bo, k);
      if (!inL) { if (inB && mEq(bo[k], r[k])) continue; out[k] = mClone(r[k]); continue; }   // removed here, untouched there
      if (!inR) { if (inB && mEq(bo[k], l[k])) continue; out[k] = mClone(l[k]); continue; }   // removed there, untouched here
      out[k] = mergeAt(p, inB ? bo[k] : undefined, l[k], r[k], ctx);
    }
    return out;
  }
  return mClone(l);
}
/* keys with the repeat number added: the same rep logged twice in a day is two entries, not one */
function mKeyed(list, keyFn) {
  const n = new Map();
  return list.map(x => { const k = keyFn(x), i = n.get(k) || 0; n.set(k, i + 1); return [k + '#' + i, x]; });
}
function mergeList(path, b, l, r, keyFn, ctx) {
  const kl = mKeyed(l, keyFn), kry = mKeyed(r, keyFn);
  const kb = new Map(mKeyed(b, keyFn)), kr = new Map(kry), seen = new Set(), out = [];
  for (const [k, x] of kl) {
    if (seen.has(k)) continue; seen.add(k);
    if (kr.has(k)) out.push(x !== null && typeof x === 'object' ? mergeAt(path + '[]', kb.get(k), x, kr.get(k), ctx) : x);
    else if (kb.has(k)) { if (!mEq(kb.get(k), x)) out.push(mClone(x)); }   // deleted there: dropped unless edited here
    else out.push(mClone(x));                                               // new here
  }
  for (const [k, y] of kry) {
    if (seen.has(k)) continue; seen.add(k);
    if (kb.has(k)) { if (!mEq(kb.get(k), y)) out.push(mClone(y)); }         // deleted here: dropped unless edited there
    else out.push(mClone(y));                                               // new there
  }
  return out;
}

/* bring a save forward to `target` day the way the app's ensureDay does, so all three sides share one "today" */
function mRoll(s, target) {
  if (!s || !s.day || !s.day.date || !target || s.day.date >= target) return s;
  const c = Object.assign({}, s), tot = MERGE_STATS.reduce((a, k) => a + (+(s.day.xp && s.day.xp[k]) || 0), 0);
  c.hist = Object.assign({}, s.hist);
  if (tot > 0) c.hist[s.day.date] = (+c.hist[s.day.date] || 0) + tot;
  c.day = { date: target, xp: { str: 0, dis: 0, mnd: 0, soc: 0, skl: 0 } };
  return c;
}
const mWeek = k => { const m = /^(\d+)w(\d+)$/.exec(k || ''); return m ? +m[1] * 100 + +m[2] : 0; };
function mergeStreak(l, r) {
  if (!l) return mClone(r); if (!r) return mClone(l);
  const pick = (l.last || '') > (r.last || '') ? l : (r.last || '') > (l.last || '') ? r : ((l.count || 0) >= (r.count || 0) ? l : r);
  return { count: pick.count || 0, last: pick.last || '', best: Math.max(l.best || 0, r.best || 0, pick.count || 0) };
}
function mergePRs(l, r, base, hasBase) {
  const out = {};
  for (const k of new Set([...Object.keys(l || {}), ...Object.keys(r || {})])) {
    const a = l && l[k], b = r && r[k], o = base && base[k];
    if (hasBase && o !== undefined) {   // one side left it as it was: the other side's change stands (a deleted PR stays deleted)
      if (mEq(o, a)) { if (b !== undefined) out[k] = mClone(b); continue; }
      if (mEq(o, b)) { if (a !== undefined) out[k] = mClone(a); continue; }
    }
    if (!a || !b) { out[k] = mClone(a || b); continue; }
    const best = (+b.best || 0) > (+a.best || 0) ? b : a;
    out[k] = Object.assign(mClone(best), { wMax: Math.max(+a.wMax || 0, +b.wMax || 0) });
  }
  return out;
}
const MERGE_DEFAULT = { add: 'sum' };
function mergeSaves(base, local, remote, opts) {
  if (!remote) return mClone(local);
  if (!local) return mClone(remote);
  const ctx = Object.assign({}, MERGE_DEFAULT, opts);
  const strip = s => { if (!s) return s; const c = Object.assign({}, s); for (const k of MERGE_LOCAL_ONLY) delete c[k]; return c; };
  const target = [local.day && local.day.date, remote.day && remote.day.date].filter(Boolean).sort().pop();
  const b = strip(mRoll(base, target)), l = strip(mRoll(local, target)), r = strip(mRoll(remote, target));
  const out = mergeAt('', b || undefined, l, r, ctx);
  const same = (bv, v) => !!b && mEq(bv, v);
  out.streak = same(b && b.streak, l.streak) ? mClone(r.streak) : same(b && b.streak, r.streak) ? mClone(l.streak) : mergeStreak(l.streak, r.streak);
  out.prs = mergePRs(l.prs, r.prs, b && b.prs, !!b);
  // quests belong to one day: the later day wins, the same day keeps every completion
  if (same(b && b.q, l.q) && r.q) out.q = mClone(r.q);
  else if (same(b && b.q, r.q) && l.q) out.q = mClone(l.q);
  else if (l.q && r.q && l.q.date !== r.q.date) out.q = mClone((l.q.date || '') > (r.q.date || '') ? l.q : r.q);
  else if (l.q && r.q) out.q = { date: l.q.date, ids: mClone(l.q.ids), done: Object.assign({}, r.q.done, l.q.done), chest: Math.max(+l.q.chest || 0, +r.q.chest || 0) };
  // weekly social challenges belong to one week
  if (l.soc && r.soc && l.soc.week !== r.soc.week) {
    const later = mWeek(l.soc.week) >= mWeek(r.soc.week) ? l.soc : r.soc;
    out.soc = Object.assign({}, out.soc, { week: later.week, done: mClone(later.done || {}) });
  }
  if (typeof out.shields === 'number') out.shields = Math.max(0, Math.min(2, out.shields));
  if (out.nut && out.nut.water) for (const k in out.nut.water) out.nut.water[k] = Math.max(0, Math.min(16, +out.nut.water[k] || 0));
  if (out.nut && out.nut.log) for (const k in out.nut.log) out.nut.log[k] = Math.max(0, +out.nut.log[k] || 0);
  for (const k of MERGE_STATS) if (out.xp && out.xp[k] < 0) out.xp[k] = 0;
  if (Array.isArray(out.workouts)) out.workouts.sort((a, c) => (c.start || 0) - (a.start || 0));
  for (const k of ['meas', 'journal']) if (Array.isArray(out[k])) out[k].sort((a, c) => String(a.date).localeCompare(String(c.date)));
  if (!out.sid) out.sid = remote.sid || local.sid;
  if (mHas(local, 'live')) out.live = mClone(local.live);
  if (mHas(local, 'demo')) out.demo = false;
  return out;
}

/* ---------- wipe guard ---------- */
const mXp = s => MERGE_STATS.reduce((a, k) => a + (+(s && s.xp && s.xp[k]) || 0), 0);
function saveWeight(s) {
  if (!s) return 0;
  return mXp(s) + 50 * ((s.workouts || []).length + (s.journal || []).length + (s.templates || []).length + (s.meas || []).length);
}
const looksEmpty = s => saveWeight(s) === 0;
/* true when writing `next` over `prev` would look like a wipe rather than progress */
function wouldWipe(next, prev) {
  if (!prev || looksEmpty(prev)) return false;
  if (!next || looksEmpty(next)) return true;
  const xn = mXp(next), xp = mXp(prev);
  if (xp > 300 && xn < xp * 0.6) return true;
  const wn = (next.workouts || []).length, wp = (prev.workouts || []).length;
  return wp >= 5 && wn < wp * 0.5;
}
if (typeof module !== 'undefined') module.exports = { mergeSaves, mergeAt, mEq, mRoll, wouldWipe, looksEmpty, saveWeight };

/* ============================================================
   CLOUD — accounts, sync between devices, photo storage (Supabase)
   This device's copy always comes first: Forge works offline and the
   cloud catches up. Nothing here throws progress away: a copy that is
   replaced is kept on this device (the last 6) and on the server
   (restore points, see supabase/schema.sql).
   ============================================================ */
const CLOUD = { url: 'https://wbqlqllckasbadgqoqgx.supabase.co', key: 'sb_publishable_oa9L2YLoW5AYKkJqfH4vkA_yU0F-81T', test: false };   // test: the stand-in server in tests/
const CLOUD_ON = WEB && typeof supabase !== 'undefined' && (/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(CLOUD.url) || CLOUD.test) && !CLOUD.key.startsWith('__');
const WHO = 'forge_who';                         // { id, email } of the person signed in on this device
const ukey = id => 'forge_u_' + id;              // their save on this device
const dirtyKey = id => 'forge_dirty_' + id;      // '1' while this device has changes the cloud has not seen
let SB = null, ME = null;
const SY = {
  rev: 0, base: null, pending: null,  // what this device and the cloud last agreed on, and a push we never heard back from
  seq: 0, doneSeq: 0,                  // local change counter / the count the cloud has seen
  busy: false, again: false, timer: 0, poll: 0, fails: 0, retryT: 0,
  state: 'off', at: 0, msg: '',        // off | idle | saving | offline | error | signedout | asleep | held
  ready: false, hold: 0, allowShrink: false, started: false, mine: false, snooze: 0,
};
const DEVICE = (() => { const u = navigator.userAgent || ''; return /CrOS/.test(u) ? 'Chromebook' : /Android/.test(u) ? 'Android phone' : /iPhone|iPad/.test(u) ? 'iPhone' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : 'Browser'; })();

/* ---------- the save, as it travels ---------- */
function cloudCopy(s) { const c = JSON.parse(JSON.stringify(s)); delete c.live; delete c.demo; return c; }
function withSave(s, fn) { const keep = S; S = s; try { return fn(); } finally { S = keep; } }
function saveSummary(s) {
  return withSave(s, () => {
    const lv = overall().level, wk = weekTotals(s), nm = String(s.name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 24);
    return { level: lv, xp: Math.round(totalXp()), streak: liveStreak(), best_streak: s.streak.best || 0, rank: rankFor(lv), stage: stageFor(lv), board_name: nm || null, on_board: !!(s.set && s.set.board) && !!nm, week_xp: wk.week, last_week_xp: wk.last, week_of: wk.of };
  });
}
function saveLine(s) {
  if (!s) return 'Nothing saved';
  return withSave(normalize(JSON.parse(JSON.stringify(s))), () => `Level ${overall().level} · ${plural(S.workouts.length, 'workout')} · best streak ${S.streak.best} · ${fmt(totalXp())} XP`);
}

/* ---------- device-side keeping ---------- */
async function keepMeta() {
  if (!ME) return;
  try { await IDB.put('kv', 'sync_' + ME.id, { rev: SY.rev, base: SY.base, pending: SY.pending, shrink: SY.allowShrink, at: Date.now() }); } catch (e) { console.warn('Forge: sync notes not kept', e); }
}
/* the last 6 copies this device replaced or set aside, newest first */
async function keepAside(why, data, id = ME && ME.id) {
  if (!id || !data) return;
  try {
    const k = 'keep_' + id, list = (await IDB.get('kv', k)) || [];
    list.unshift({ at: Date.now(), why, data: typeof data === 'string' ? data : JSON.stringify(data) });
    await IDB.put('kv', k, list.slice(0, 6));
  } catch (e) { console.warn('Forge: could not keep a spare copy', e); }
}
function writeUser() { if (ME && !SHOT) writeLocal(); }

/* ---------- sync status ---------- */
function syncState(st, msg) {
  SY.state = st; SY.msg = msg || '';
  const b = $('#cloud-btn'); if (b) b.outerHTML = cloudBtn();
  const d = $('#acct-sync'); if (d) d.innerHTML = syncWords();
}
function syncWords() {
  const st = SY.state, ago = SY.at ? relAgo(SY.at) : '';
  if (st === 'idle') return SY.seq !== SY.doneSeq ? 'Saving…' : `Saved to your account${ago ? ' · ' + ago : ''}`;
  if (st === 'saving') return 'Saving…';
  if (st === 'offline') return 'Offline. Saved on this device; it syncs when you are back online.';
  if (st === 'asleep') return 'The cloud is asleep. Saved on this device; it syncs once the cloud wakes up.';
  if (st === 'signedout') return 'Signed out. Saved on this device; sign in to sync it.';
  if (st === 'held') return 'Waiting for your choice before syncing.';
  if (st === 'error') return 'Could not sync: ' + (SY.msg || 'unknown problem') + '. Saved on this device.';
  return 'Saved on this device';
}
function relAgo(t) { const s = Math.round((Date.now() - t) / 1000); return s < 45 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : niceDate(dkey(new Date(t))); }
function cloudBtn() {
  if (!CLOUD_ON) return '';
  const st = SY.state, busy = st === 'saving' || (st === 'idle' && SY.seq !== SY.doneSeq);
  const cls = st === 'idle' && !busy ? 'ok' : busy ? 'busy' : st === 'error' || st === 'signedout' || st === 'held' ? 'bad' : 'off';
  return `<button class="ibtn cloud ${cls}" id="cloud-btn" data-a="cloudOpen" aria-label="Sync: ${esc(syncWords())}">${ic(st === 'offline' || st === 'asleep' ? 'i-cloud-off' : 'i-cloud')}<i></i></button>`;
}

/* ---------- local changes ---------- */
function cloudTouch() {
  if (!ME || !S || S.demo || SHOT) return;
  SY.seq++;
  LS.set(dirtyKey(ME.id), '1');
  if (SY.state === 'idle') syncState('idle');
  if (!SY.timer) SY.timer = setTimeout(() => { SY.timer = 0; syncNow('change'); }, 2000);
}
function synced() {
  SY.fails = 0; SY.at = Date.now();
  if (SY.seq === SY.doneSeq && ME) LS.del(dirtyKey(ME.id));
  syncState('idle');
  photoSweep();
}

/* put a save from the cloud on screen, keeping this device's workout in progress */
let PAINT_T = 0;
function applySave(next) {
  const live = S ? S.live : null, demo = S ? S.demo : false, name = S && S.name;
  S = normalize(JSON.parse(JSON.stringify(next)));
  S.live = live; S.demo = demo;
  ensureDay(); writeUser(); syncTheme();
  if (name && !S.name && !$('#onb')) { OB.step = 1; showOnboarding(); return; }
  if (!name && S.name && $('#onb') && !$('#onb .auth')) { $('#onb').remove(); if (enterApp(CUR)) dayStart(); return; }   // onboarding here, but the account already had a save
  repaintSoon();
}
function repaintSoon() {
  clearTimeout(PAINT_T);
  const a = document.activeElement;
  if (a && a.closest && a.closest('#page') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { PAINT_T = setTimeout(repaintSoon, 1500); return; }
  if ($('#onb') || !SCREENS[CUR]) return;
  try { rerender(); } catch (e) { console.warn(e); }
}

/* ---------- the sync loop ---------- */
/* pause syncing while something replaces the save; a sync already on its way finishes first */
async function holdSync() { SY.hold++; for (let i = 0; i < 80 && SY.busy; i++) await new Promise(r => setTimeout(r, 100)); }
function releaseSync(why) { SY.hold = Math.max(0, SY.hold - 1); if (!SY.hold) syncNow(why || 'resume'); }
async function syncNow(why) {
  if (!SB || !ME || !S || S.demo || SY.hold || SHOT || SY.state === 'signedout' || ASLEEP) return;
  if (SY.snooze > Date.now() && why !== 'asked') return;
  if (SY.busy) { SY.again = true; return; }
  if (!navigator.onLine) { syncState('offline'); return; }
  SY.busy = true; clearTimeout(SY.retryT);
  if (!SY.ready) {   // first time: make sure the session really is this person's
    const st = await sessionState(ME.id);
    if (st !== 'ok') { SY.busy = false; if (st === 'out') signedOutQuietly(); else { syncState('offline'); SY.retryT = setTimeout(() => syncNow('retry'), 20000); } return; }
    SY.ready = true;
  }
  const dirtyStart = SY.seq !== SY.doneSeq;
  if (dirtyStart) syncState('saving');
  try {
    let done = false;
    for (let i = 0; i < 4 && !done && !SY.hold; i++) done = await syncOnce();
    if (!done && !SY.hold) throw new Error('the cloud kept changing');
  } catch (e) { syncFailed(e); }
  finally {
    SY.busy = false;
    if (SY.again) { SY.again = false; setTimeout(() => syncNow('again'), 250); }
  }
}
/* a supabase-js result's error, keeping the HTTP status */
function cloudErr(r) {
  const e = (r && r.error) || {};
  return Object.assign(new Error(String(e.message || e.msg || 'cloud error').slice(0, 300)), { code: e.code || '', status: (r && r.status) || e.status || 0 });
}
async function syncFailed(e) {
  const m = String((e && (e.message || e.msg)) || e || ''), st = (e && e.status) || 0, code = (e && e.code) || '';
  console.warn('Forge sync:', st, code, m);
  if (!navigator.onLine || st === 0 && /fetch|network|load failed|timed out|timeout|abort/i.test(m)) syncState('offline');
  else if (st === 540 || st === 502 || st === 503 || st === 504 || /project is paused|paused/i.test(m)) syncState('asleep');
  else if (st === 401 || code === 'PGRST301' || code === 'PGRST303') {
    // the sign-in ran out: try to renew it once; only a refusal means signed out
    let r = null; try { r = await SB.auth.refreshSession(); } catch (x) { }
    if (r && r.data && r.data.session) { SY.retryT = setTimeout(() => syncNow('renewed'), 500); return; }
    if (r && r.error && r.error.name !== 'AuthRetryableFetchError') { SY.ready = false; syncState('signedout'); signedOutQuietly(); return; }
    syncState('offline');
  }
  else syncState('error', m.slice(0, 120));
  SY.fails++;
  const wait = Math.min(300000, 5000 * Math.pow(2, Math.min(SY.fails, 6)));
  SY.retryT = setTimeout(() => syncNow('retry'), wait);
}
/* a push we never heard back from turned out to have landed */
function landed() {
  const p = SY.pending; SY.pending = null;
  SY.base = p.data; SY.rev = p.rev; if (p.shrink && (p.seq == null || p.seq === SY.seq)) SY.allowShrink = false;
  if (p.local) applySave(mergeSaves(p.local, cloudCopy(S), p.data));   // it was a merge: bring this device up to it
}
/* this browser's own id, so the cloud can keep its last push (recent_pushes only holds the last 20 from anyone) */
const INSTALL = (() => { let i = LS.get('forge_install'); if (!i || !/^[a-z0-9]{6,40}$/.test(i)) { i = uid('i'); LS.set('forge_install', i); } return i; })();
const didLand = row => !!(SY.pending && row && (row.push_id === SY.pending.id || (row.recent_pushes || []).includes(SY.pending.id)
  || (row.last_pushes && row.last_pushes[INSTALL] === SY.pending.id)));

/* one pass: look at the cloud, then adopt, merge or push. true = finished, false = go round again */
async function syncOnce() {
  const who = ME.id;
  const r1 = await SB.from('saves').select('rev,push_id,recent_pushes,last_pushes').eq('user_id', who).maybeSingle();
  if (r1.error) throw cloudErr(r1);
  if (!ME || ME.id !== who || S.demo || ASLEEP) return true;
  const row = r1.data;
  if (!row) return await firstUpload(who);
  if (didLand(row)) { landed(); await keepMeta(); }   // our last push landed; we just never heard back
  else if (SY.pending && row.rev >= SY.pending.rev) { SY.pending = null; await keepMeta(); }   // it did not, and now never can
  if (row.rev === SY.rev && SY.base) {
    const seqAt = SY.seq;
    if (seqAt === SY.doneSeq) { synced(); return true; }
    if (!SY.pending && mEq(cloudCopy(S), SY.base)) { SY.doneSeq = seqAt; synced(); return true; }
    return await push(who, row.rev, null, null, seqAt, null);
  }
  const r2 = await SB.from('saves').select('data,rev,push_id,recent_pushes,last_pushes').eq('user_id', who).maybeSingle();
  if (r2.error) throw cloudErr(r2);
  if (!ME || ME.id !== who || S.demo || ASLEEP) return true;
  const full = r2.data;
  if (!full) return false;
  const remote = full.data;
  if (didLand(full)) { landed(); await keepMeta(); return false; }
  const seqAt = SY.seq, dirty = seqAt !== SY.doneSeq, local = cloudCopy(S);
  if (!SY.base) {
    if (looksEmpty(local) || !dirty) { adoptCloud(remote, full.rev); return true; }
    if (local.sid && local.sid === remote.sid) return await push(who, full.rev, mergeSaves(null, local, remote, { add: 'max' }), remote, seqAt, local);
    await askWhich(local, remote, full.rev); return true;
  }
  if (!dirty) { adoptCloud(remote, full.rev); return true; }
  return await push(who, full.rev, mergeSaves(SY.base, local, remote), remote, seqAt, local);
}
function adoptCloud(remote, rev) {
  SY.base = JSON.parse(JSON.stringify(remote)); SY.rev = rev; SY.pending = null;
  SY.doneSeq = SY.seq; keepMeta();
  applySave(remote);
  synced();
}
/* write to the cloud, only if it is still at cloudRev (compare-and-swap) */
async function push(who, cloudRev, merged, remote, seqAt, localSnap) {
  if (SY.pending && SY.pending.rev === cloudRev + 1) return await resend(who, cloudRev);
  const data = merged || cloudCopy(S);
  const against = remote || SY.base;
  if (!SY.allowShrink && wouldWipe(data, against)) return guardTripped(data, cloudRev);
  const id = (SY.allowShrink ? 'keep-' : '') + uid('x'), rev = cloudRev + 1;   // keep- asks the server for a restore point first
  SY.pending = { id, rev, data, local: merged ? localSnap : null, shrink: SY.allowShrink, seq: seqAt }; await keepMeta();
  if (ASLEEP || !ME || ME.id !== who) return true;
  const row = Object.assign({ data, rev, push_id: id, push_from: INSTALL, app_version: 'forge-' + VERSION, device: DEVICE }, saveSummary(data));
  const r = await SB.from('saves').update(row).eq('user_id', who).eq('rev', cloudRev).select('rev');
  if (r.error) throw cloudErr(r);
  if (ASLEEP || !ME || ME.id !== who) return true;   // put to sleep, or signed out, while it was out
  const rows = r.data;
  // the cloud is no longer at cloudRev. Usually another device saved first, but it can also be this very push:
  // a browser re-sends a request whose answer was lost, and the copy is refused. SY.pending stays until the
  // next look at the cloud tells which (its push id is in recent_pushes if it landed).
  if (!rows || !rows.length) return false;
  SY.pending = null; SY.base = data; SY.rev = rows[0].rev;
  if (SY.seq === seqAt) SY.allowShrink = false;   // a reset made while this was out still needs it
  await keepMeta();
  if (merged && !S.demo) {
    if (SY.seq === seqAt) applySave(merged);
    else applySave(mergeSaves(localSnap || null, cloudCopy(S), merged));   // changes made while the push was out stay
  }
  if (SY.seq === seqAt) SY.doneSeq = seqAt;
  if (SY.seq !== SY.doneSeq) { SY.again = true; }
  synced();
  return true;
}
/* a push we never heard back from, against the rev the cloud is still at: send that very push again (same id),
   so whichever copy lands, the other is refused and recognised. A new id would let both count. */
async function resend(who, cloudRev) {
  const p = SY.pending;
  if (ASLEEP || !ME || ME.id !== who) return true;
  const row = Object.assign({ data: p.data, rev: p.rev, push_id: p.id, push_from: INSTALL, app_version: 'forge-' + VERSION, device: DEVICE }, saveSummary(p.data));
  const r = await SB.from('saves').update(row).eq('user_id', who).eq('rev', cloudRev).select('rev');
  if (r.error) throw cloudErr(r);
  if (ASLEEP || !ME || ME.id !== who || SY.pending !== p) return true;
  if (r.data && r.data.length) { landed(); SY.rev = r.data[0].rev; await keepMeta(); }
  return false;   // look again: either it landed now, or the earlier copy did, or another device saved
}
async function firstUpload(who) {
  if (!S || !S.name) return true;   // nothing to save before onboarding
  const data = cloudCopy(S), id = uid('x');
  SY.pending = { id, rev: 1, data }; await keepMeta();
  const seqAt = SY.seq;
  if (ASLEEP || !ME || ME.id !== who) return true;
  const r = await SB.from('saves').insert(Object.assign({ user_id: who, data, rev: 1, push_id: id, push_from: INSTALL, app_version: 'forge-' + VERSION, device: DEVICE }, saveSummary(data)));
  if (ASLEEP || !ME || ME.id !== who) return true;
  if (r.error) { if (r.error.code === '23505') return false; throw cloudErr(r); }   // another device got there first
  SY.pending = null; SY.base = data; SY.rev = 1; await keepMeta();
  if (SY.seq === seqAt) SY.doneSeq = seqAt;
  synced();
  return true;
}
/* a copy that looks like it lost most of the progress never replaces the cloud's */
async function guardTripped(data, cloudRev) {
  await keepAside('looked empty', data);
  const r = await SB.from('saves').select('data,rev').eq('user_id', ME.id).maybeSingle();
  if (r.error) throw cloudErr(r);
  if (r.data) adoptCloud(r.data.data, r.data.rev);
  toast('This device\'s copy looked emptier than your account, so your account was kept. The device copy is set aside in Settings.', null, { icon: 'i-shield', ms: 6000 });
  return true;
}
/* two different saves and no shared history: the person picks (nothing is thrown away) */
function askWhich(local, remote, rev) {
  SY.hold++; syncState('held');
  return new Promise(res => {
    ASK = { local, remote, rev, res };
    const later = () => { if (ASK && ASK.res === res) { ASK = null; SY.hold = Math.max(0, SY.hold - 1); SY.snooze = Date.now() + 600000; syncState('held'); res(); } };
    sheet(`<div class="shead"><div><div class="over em">Two saves</div><h3 style="margin-top:6px">Which one is yours?</h3></div></div>
      <p class="t2">This device has progress your account has never seen, and your account has progress this device has never seen.</p>
      <button class="optcard" data-a="askPick" data-v="cloud"><span class="oc"><b>Keep my account's</b><span>${esc(saveLine(remote))}</span></span></button>
      <button class="optcard" data-a="askPick" data-v="device"><span class="oc"><b>Keep this device's</b><span>${esc(saveLine(local))}</span></span></button>
      <button class="optcard" data-a="askPick" data-v="both"><span class="oc"><b>Combine them</b><span>Adds both together: workouts, habits, XP and all</span></span></button>
      <div class="tiny t3">Whichever you pick, the other copy is kept as a restore point.</div>`, { onClose: later });
  });
}
let ASK = null;
ACT.askPick = async d => {
  if (!ASK) return; const a = ASK; ASK = null; closeSheets();
  SY.hold = Math.max(0, SY.hold - 1);
  await keepAside('before choosing ' + d.v, a.local);
  if (d.v === 'cloud') adoptCloud(a.remote, a.rev);
  else {
    const next = d.v === 'both' ? mergeSaves(null, a.local, a.remote, { add: 'sum' }) : a.local;
    SY.base = JSON.parse(JSON.stringify(a.remote)); SY.rev = a.rev; SY.allowShrink = true; await keepMeta();
    applySave(next); cloudTouch();
  }
  a.res(); syncState('idle'); syncNow('picked');
};

/* ---------- start, sign in, sign out ---------- */
function cloudClient() {
  if (SB || !CLOUD_ON) return SB;
  SB = supabase.createClient(CLOUD.url, CLOUD.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'forge-auth' } });
  SB.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') setTimeout(() => newPasswordSheet(), 300);
    if (ev === 'SIGNED_OUT' && ME && !SY.mine) signedOutQuietly();
    if ((ev === 'TOKEN_REFRESHED' || ev === 'SIGNED_IN') && ME && session && session.user && session.user.id === ME.id && SY.state === 'signedout') { syncState('idle'); syncNow('back'); }
  });
  return SB;
}
/* this device's last person, read without waiting for the network */
function lastWho() { try { const w = JSON.parse(LS.get(WHO) || 'null'); return w && w.id ? w : null; } catch (e) { return null; } }
function useAccount(user) {
  ME = { id: user.id, email: user.email || '' };
  LS.set(WHO, JSON.stringify(ME));
  KEY = ukey(ME.id);
  SY.seq = LS.get(dirtyKey(ME.id)) ? 1 : 0; SY.doneSeq = 0;   // changes left from last time still count
  SY.state = 'idle'; SY.ready = false; SY.fails = 0; SY.snooze = 0;
}
/* a Reset, Restore or deletion was asked for: the next push may shrink the save. Kept on the device at once,
   so a restart before the push does not lose it (the wipe guard would undo the reset) */
function allowShrinkNow() { SY.allowShrink = true; keepMeta(); }
async function loadMeta() {
  SY.ready = false; SY.allowShrink = false;
  try { const m = await IDB.get('kv', 'sync_' + ME.id); if (m) { SY.rev = m.rev || 0; SY.base = m.base || null; SY.pending = m.pending || null; SY.allowShrink = !!m.shrink; } else { SY.rev = 0; SY.base = null; SY.pending = null; } }
  catch (e) { SY.rev = 0; SY.base = null; SY.pending = null; }
}
function startSyncTimers() {
  if (SY.started) return; SY.started = true;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow('visible'); else if (SY.seq !== SY.doneSeq) syncNow('hidden'); });
  addEventListener('online', () => syncNow('online'));
  addEventListener('offline', () => syncState('offline'));
  addEventListener('focus', () => syncNow('focus'));
  SY.poll = setInterval(() => { if (document.visibilityState === 'visible') syncNow('poll'); }, 30000);
}
function signedOutQuietly() {
  if (SY.state !== 'signedout') syncState('signedout');
  if (!$('#onb')) toast('You were signed out. Your progress is safe on this device: sign in again to sync it.', null, { icon: 'i-cloud', action: 'acctOpen', label: 'Sign in', ms: 6000 });
}
async function cloudSignOut(forget) {
  if (!SB) return;
  SY.mine = true;
  try { await SB.auth.signOut({ scope: 'local' }); } catch (e) { }
  SY.mine = false;
  dropMove();
  const id = ME && ME.id;
  if (id && forget) {
    LS.del(ukey(id)); LS.del(ukey(id) + '_t'); LS.del(ukey(id) + '_real'); LS.del(dirtyKey(id));
    for (const k of ['sync_', 'save_', 'keep_']) { try { await IDB.del('kv', k + id); } catch (e) { } }
    for (const p of (S && S.photos) || []) if (p.up) { try { await IDB.del('photos', p.id); } catch (e) { } }
  }
  clearTimeout(SY.timer); clearTimeout(SY.retryT); SY.timer = 0;
  for (const k of Object.keys(PHOTO_URLS)) { try { if (PHOTO_URLS[k].startsWith('blob:')) URL.revokeObjectURL(PHOTO_URLS[k]); } catch (e) { } delete PHOTO_URLS[k]; }   // nothing of theirs stays on screen
  LS.del(WHO); ME = null; KEY = 'forge_v4';
  SY.rev = 0; SY.base = null; SY.pending = null; SY.seq = SY.doneSeq = 0; SY.state = 'off'; SY.ready = false; SY.allowShrink = false;
}

/* ---------- photos in the cloud ---------- */
const photoPath = id => ME.id + '/' + id + '.jpg';
let SWEEP = false;
async function photoSweep() {
  if (SWEEP || !SB || !ME || !S || S.demo) return;
  const todo = S.photos.filter(p => !p.up); if (!todo.length) return;
  SWEEP = true;
  try {
    let sent = 0;
    for (const p of todo) {
      if (sent >= 4 || !ME) break;
      let v = null; try { v = await IDB.get('photos', p.id); } catch (e) { }
      if (!v) continue;   // taken on another device, not uploaded yet: that device sends it
      sent++;
      const blob = typeof v === 'string' ? dataUrlBlob(v) : v;
      const { error } = await SB.storage.from('photos').upload(photoPath(p.id), blob, { upsert: true, contentType: blob.type || 'image/jpeg', cacheControl: '31536000' });
      if (error) { console.warn('Forge: photo upload', error); break; }
      const q = S.photos.find(x => x.id === p.id); if (q) { q.up = 1; save(); }
    }
  } finally { SWEEP = false; }
}
function dataUrlBlob(u) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(u || ''); if (!m) return new Blob([]);
  const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), b = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
  return new Blob([b], { type: m[1] || 'image/jpeg' });
}
async function photoFetch(id) {
  if (!SB || !ME) return null;
  try {
    const { data, error } = await SB.storage.from('photos').download(photoPath(id));
    if (error || !data) return null;
    try { await IDB.put('photos', id, data); } catch (e) { }
    return data;
  } catch (e) { return null; }
}
async function photoForget(id) {
  if (!SB || !ME) return;
  try { await SB.storage.from('photos').remove([photoPath(id)]); } catch (e) { }
}

/* ============================================================
   ACCOUNT — sign up / sign in, first contact with the cloud,
   moving in from the old Forge, settings, restore points,
   one open copy at a time
   ============================================================ */
const SITE = () => location.origin + location.pathname;
let AUTH = { mode: 'up', busy: false, email: '' };
let ASLEEP = false;

/* ---------- the sign-in screen ---------- */
function showAuth(mode, note) {
  if (mode) AUTH.mode = mode;
  AUTH.busy = false;   // a fresh screen: a sign-in from before (now signed out) is long over
  let el = $('#onb'); if (!el) { el = document.createElement('div'); el.id = 'onb'; el.className = 'onb'; $('#app').appendChild(el); }
  drawAuth(note);
}
function drawAuth(note) {
  const up = AUTH.mode === 'up';
  $('#onb').innerHTML = `<div class="ob auth">
      <div style="text-align:center">${brandMark(76)}<h1 style="margin-top:4px">Forge</h1>
        <p class="t2" style="max-width:320px;margin:10px auto 0">Your life is the game. Log real work and watch your character become you.</p></div>
      ${MOVE.code ? `<div class="card movecard"><div class="over em">Your progress is here</div><div class="small t2" style="margin-top:6px">${esc(MOVE.line || 'Your save from the old Forge')} came with the link. ${up ? 'Create your account' : 'Sign in'} and it moves in.</div></div>` : ''}
      <div class="seg" role="tablist"><button role="tab" aria-selected="${up}" class="${up ? 'on' : ''}" data-a="authMode" data-v="up">New here</button><button role="tab" aria-selected="${!up}" class="${up ? '' : 'on'}" data-a="authMode" data-v="in">I have an account</button></div>
      <form class="auth-form" data-submit="authGo" novalidate>
        <label class="lbl" for="au-email">Email</label>
        <input class="inp" id="au-email" type="email" name="email" autocomplete="username email" inputmode="email" autocapitalize="off" spellcheck="false" value="${esc(AUTH.email)}">
        <label class="lbl" for="au-pass">Password</label>
        <div class="pw"><input class="inp" id="au-pass" type="password" name="password" autocomplete="${up ? 'new-password' : 'current-password'}"><button type="button" class="ibtn clear" data-a="authEye" aria-label="Show password" aria-pressed="false">${ic('i-eye')}</button></div>
        <div class="tiny t3">${up ? 'At least 8 characters. Your browser can remember it for you.' : '&nbsp;'}</div>
        <div class="auth-msg" id="au-msg" role="alert">${esc(note || '')}</div>
        <button class="btn primary block lg" type="submit" id="au-go">${up ? 'Create my account' : 'Sign in'}</button>
      </form>
      ${up ? '' : `<button class="btn quiet block" data-a="authForgot">Forgot your password?</button>`}
      ${MOVE.code ? '' : `<button class="btn quiet block" data-a="moveCodeOpen">Moving from the old Forge? Paste your code</button>`}
      <div class="tiny t3" style="text-align:center;max-width:330px;margin:0 auto">${ic('i-lock', 'inl')} Saved to your account, synced to every phone and computer you sign in on. Other players only see what you share on Ranks.</div>
    </div>`;
}
function authMsg(m) { const el = $('#au-msg'); if (el) el.textContent = m || ''; }
function authBusy(on) {
  AUTH.busy = on; const b = $('#au-go');
  if (b) { b.disabled = on; b.textContent = on ? 'One moment…' : AUTH.mode === 'up' ? 'Create my account' : 'Sign in'; }
}
ACT.authMode = d => { const e = $('#au-email'); if (e) AUTH.email = e.value.trim(); AUTH.mode = d.v; drawAuth(); };
ACT.authEye = (d, el) => {
  const i = el && el.parentElement.querySelector('input'); if (!i) return;
  const show = i.type === 'password'; i.type = show ? 'text' : 'password';
  el.setAttribute('aria-pressed', String(show)); el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  el.innerHTML = ic(show ? 'i-eye-off' : 'i-eye');
};
function authError(e) {
  const code = (e && e.code) || '', m = String((e && e.message) || e || '');
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'That email and password do not match.';
  if (code === 'user_already_exists' || code === 'email_exists' || /already registered|already exists/i.test(m)) { AUTH.mode = 'in'; return 'There is already an account with that email. Sign in instead.'; }
  if (code === 'weak_password' || /weak|password should/i.test(m)) return 'That password is too easy to guess. Try a longer one.';
  if (/rate limit|too many/i.test(m) || /rate_limit/.test(code)) return 'Too many tries. Wait a minute, then try again.';
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(m)) return 'That email does not look right.';
  if (code === 'signup_disabled' || /signups? (are )?not allowed|signup.*disabled/i.test(m)) return 'New accounts are switched off right now.';
  if (code === 'email_not_confirmed') return 'Confirm your email first: the link is in your inbox.';
  if ((e && e.name === 'AuthRetryableFetchError') || /fetch|network|load failed/i.test(m)) return 'Could not reach the cloud. Check your connection and try again.';
  return m || 'Something went wrong. Try again.';
}
ACT.authGo = async () => {
  if (AUTH.busy || !SB) return;
  const email = (($('#au-email') || {}).value || '').trim(), pass = ($('#au-pass') || {}).value || '';
  AUTH.email = email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return authMsg('That email does not look right.');
  if (pass.length < 8) return authMsg(AUTH.mode === 'up' ? 'Use at least 8 characters for your password.' : 'That password is too short to be yours: it has at least 8 characters.');
  if (!navigator.onLine) return authMsg('You are offline. Connect to the internet first.');
  authMsg(''); authBusy(true);
  try {
    const r = AUTH.mode === 'up' ? await SB.auth.signUp({ email, password: pass, options: { emailRedirectTo: SITE() } })
      : await SB.auth.signInWithPassword({ email, password: pass });
    if (r.error) throw r.error;
    if (!r.data || !r.data.session) { authBusy(false); AUTH.mode = 'in'; drawAuth('Check your email for a link to confirm your account, then sign in here.'); return; }
    await afterSignIn(r.data.session.user, AUTH.mode === 'up');
    AUTH.busy = false;
  } catch (e) {
    authBusy(false);
    const before = AUTH.mode, msg = authError(e);
    if (AUTH.mode !== before) drawAuth(msg); else authMsg(msg);
  }
};
ACT.authForgot = () => {
  const e = $('#au-email'); if (e) AUTH.email = e.value.trim();
  sheet(`<div class="shead"><div><div class="over em">Password</div><h3 style="margin-top:6px">Reset it by email</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <p class="t2">We will email you a link. Open it on this device and choose a new password.</p>
    <form data-submit="forgotGo" novalidate><input class="inp" id="fg-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Your email" value="${esc(AUTH.email)}">
    <div class="auth-msg" id="fg-msg" role="alert"></div>
    <button class="btn primary block lg" type="submit" id="fg-go">Send the link</button></form>`, { focus: '#fg-email' });
};
ACT.forgotGo = async () => {
  const email = (($('#fg-email') || {}).value || '').trim(), m = $('#fg-msg'), b = $('#fg-go');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { m.textContent = 'That email does not look right.'; return; }
  b.disabled = true; b.textContent = 'Sending…';
  const { error } = await SB.auth.resetPasswordForEmail(email, { redirectTo: SITE() });
  b.disabled = false; b.textContent = 'Send the link';
  if (error && !/rate/i.test(error.message || '')) { m.textContent = authError(error); return; }
  setSheet(`<div class="shead"><div><div class="over em">Check your email</div><h3 style="margin-top:6px">Link on its way</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <p class="t2">If ${esc(email)} has a Forge account, a reset link is on its way. It can take a few minutes; check spam too.</p>
    <p class="small t3">No email at all? The person who shared Forge with you can reset your password for you.</p>
    <button class="btn primary block" data-a="closeSheet">Got it</button>`);
};
function newPasswordSheet() {
  closeSheets();
  sheet(`<div class="shead"><div><div class="over em">Password</div><h3 style="margin-top:6px">Choose a new one</h3></div></div>
    <form data-submit="newPwGo" novalidate><div class="pw"><input class="inp" id="np-pass" type="password" autocomplete="new-password" placeholder="New password, 8 or more characters"><button type="button" class="ibtn clear" data-a="authEye" aria-label="Show password" aria-pressed="false">${ic('i-eye')}</button></div>
    <div class="auth-msg" id="np-msg" role="alert"></div>
    <button class="btn primary block lg" type="submit" id="np-go">Save my new password</button></form>`, { focus: '#np-pass' });
}
ACT.newPwGo = async () => {
  const p = (($('#np-pass') || {}).value || ''), m = $('#np-msg'), b = $('#np-go');
  if (p.length < 8) { m.textContent = 'Use at least 8 characters.'; return; }
  b.disabled = true;
  const { error } = await SB.auth.updateUser({ password: p });
  b.disabled = false;
  if (error) { m.textContent = authError(error); return; }
  closeSheets(); toast('New password saved', null, { icon: 'i-lock', gold: 1 });
};
ACT.pwChange = () => newPasswordSheet();

/* ---------- after signing in: what does this person have, where? ---------- */
async function afterSignIn(user, isNew) {
  useAccount(user);
  await loadMeta();
  let local = await readLocal(ME.id);
  if (local && !local.name) local = null;
  let row = null, reached = true;
  try { const r = await SB.from('saves').select('data,rev,push_id').eq('user_id', ME.id).maybeSingle(); if (r.error) throw r.error; row = r.data; }
  catch (e) { reached = false; console.warn('Forge: first look at the cloud failed', e); }
  const mv = await moveState();
  if (mv && local && SY.seq !== SY.doneSeq && !looksEmpty(cloudCopy(local))) await keepAside('this device before the move', cloudCopy(local));
  if (row) {
    if (mv && !looksEmpty(mv.state)) return pickMoveOrAccount(mv, row);
    if (local && SY.base) { S = pickStart(local, SY.seq !== SY.doneSeq); openApp(); syncNow('signin'); return; }
    if (local && !looksEmpty(cloudCopy(local))) { S = local; cloudTouch(); openApp(); syncNow('signin'); return; }
    S = defaultState(); adoptCloud(row.data, row.rev); dropMove(); openApp(); return;
  }
  if (mv && !looksEmpty(mv.state)) return bringMove(mv);
  if (local) { S = local; cloudTouch(); openApp(); syncNow('signin'); return; }
  if (!reached && !isNew) {
    // could not see the cloud: never start a fresh save over one that may exist
    S = defaultState(); showAuth('in', 'Signed in, but the cloud could not be reached to fetch your progress. Check your connection and sign in again.');
    await cloudSignOut(false); return;
  }
  S = defaultState(); S.set.board = 1;
  const el = $('#onb'); if (el) el.remove();
  OB.step = 1; showOnboarding();
}
/* the app proper, once S is this person's */
function openApp(h) {
  const el = $('#onb'); if (el) el.remove();
  writeUser();
  if (enterApp(h)) dayStart();
}

/* ---------- web start ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function bootWeb(raw) {
  if (raw.startsWith('move=')) { stashMove(raw.slice(5)); raw = ''; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
  const badLink = /(^|&)(error_code|error_description)=/.test(raw), tokenLink = /(^|&)access_token=/.test(raw);
  if (/(^|&)(access_token|refresh_token|error|error_code|error_description|type)=/.test(raw)) raw = '';   // a sign-in link, for supabase-js
  raw = decodeURIComponent(raw);
  cloudClient(); const other = singleTab(); startSyncTimers(); swRegister();
  // a move that waited for the internet is offered again once it is back
  window.addEventListener('online', () => { if (MOVE.code && ME && S && S.name && !MOVE.held && !SHEETS.length && !ASLEEP && SY.state !== 'signedout') offerMoveNow(); });
  await other;   // another open copy writes down its last change first
  const who = lastWho();
  if (who) {
    useAccount(who); await loadMeta();
    const local = await readLocal(who.id), dirty = SY.seq !== SY.doneSeq;
    if (local || SY.base) {
      S = pickStart(local, dirty);
      const inApp = enterApp(raw);
      const first = syncNow('start');
      await Promise.race([first, wait(4500)]);
      // a stale copy must not burn a streak shield another device made unnecessary
      if (inApp) Promise.race([first, wait(20000)]).then(() => { if (!ASLEEP) dayStart(); });
      await loadMoveStash(); if (MOVE.code && SY.state !== 'signedout') offerMoveNow();
      return;
    }
    ME = null; KEY = 'forge_v4'; SY.base = null; SY.pending = null; SY.rev = 0;   // nothing of theirs here after all
  }
  // nobody's progress on this device: maybe a session is there anyway (signed in, then site data cleared; a reset link)
  S = defaultState(); drawTabbar();
  await loadMoveStash(); if (MOVE.code) await moveState();
  let session = null;
  try { const r = await SB.auth.getSession(); session = r.data && r.data.session; } catch (e) { }
  if (session && tokenLink) return confirmLink(session.user);   // a link someone else made could sign this device in to their account
  if (session) return afterSignIn(session.user, false);
  if (badLink) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } showAuth('in', 'That email link has expired or was already used. Ask for a new one below.'); return; }
  showAuth('up');
}
/* a sign-in link on a device nobody uses Forge on yet: show whose account it is before using it */
let LINK_USER = null;
function confirmLink(user) {
  LINK_USER = user;
  const old = $('#onb'); if (old) old.remove();
  const el = document.createElement('div'); el.className = 'onb asleep'; el.id = 'onb';
  el.innerHTML = `<div class="ob" style="align-items:center;text-align:center">${brandMark(64)}<h2>Is this you?</h2><p class="t2" style="max-width:300px">This link signs you in as <b style="color:var(--fg)">${esc(user.email || 'an account')}</b>. Only continue if that is your email.</p></div><button class="btn primary block lg" data-a="linkYes">That's me, continue</button><button class="btn quiet block" data-a="linkNo">Not me</button>`;
  $('#app').appendChild(el);
}
ACT.linkYes = () => { const u = LINK_USER; LINK_USER = null; if (!u) return; const el = $('#onb'); if (el) el.remove(); afterSignIn(u, false); };
ACT.linkNo = async () => {
  LINK_USER = null; closeSheets();
  try { SY.mine = true; await SB.auth.signOut({ scope: 'local' }); } catch (e) { } SY.mine = false;
  const el = $('#onb'); if (el) el.remove();
  showAuth('up', 'Not signed in. That link was for someone else\'s account.');
};
/* no unsynced changes: the copy the cloud agreed to is the truth (a stale localStorage copy never wins) */
function pickStart(local, dirty) {
  if (local && (dirty || !SY.base)) return local;
  const s = normalize(JSON.parse(JSON.stringify(SY.base)));
  if (local) { s.live = local.live || null; s.demo = false; }
  return s;
}
async function sessionState(id) {
  if (!navigator.onLine) return 'offline';
  try {
    const { data, error } = await SB.auth.getSession();
    if (error) return error.name === 'AuthRetryableFetchError' || /fetch|network/i.test(error.message || '') ? 'offline' : 'out';
    if (!data.session) return 'out';
    return data.session.user.id === id ? 'ok' : 'out';
  } catch (e) { return 'offline'; }
}
/* ---------- offline support: the service worker keeps the app files ---------- */
function swRegister() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || CLOUD.test)) return;
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    // a phone keeps the app open for days: look for a new Forge each time it comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
  }).catch(e => console.warn('Forge: offline support unavailable', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }   // the first install, not an update
    UPDATE_READY = true; if (document.visibilityState === 'hidden') { reloadIfQuiet(); return; }
    // on screen: say so, rather than leaving the old version showing until the next time Forge is reopened
    toast('A new version of Forge is ready', null, { icon: 'i-refresh', gold: 1, action: 'updateNow', label: 'Update', ms: 15000 });
  });
  document.addEventListener('visibilitychange', () => reloadIfQuiet());
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }); } catch (e) { }
}
/* a new Forge arrived: switch to it at a quiet moment (never mid-workout, in a sheet, while typing or syncing) */
let UPDATE_READY = false, RELOAD_T = 0;
function reloadIfQuiet() {
  if (!UPDATE_READY || !S || S.live || SHEETS.length || LAYER || $('#onb') || ASLEEP) return;
  if (SY.busy) { clearTimeout(RELOAD_T); RELOAD_T = setTimeout(reloadIfQuiet, 500); return; }   // the sync this same moment started finishes first
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  UPDATE_READY = false; try { if (saveT) writeLocal(); } catch (e) { }
  location.reload();
}
ACT.updateNow = () => {
  if (S && S.live) { toast('Finish or close your workout first, then it updates by itself', null, { icon: 'i-info', ms: 4000 }); return; }
  closeSheets(); reloadIfQuiet();
  if (UPDATE_READY) toast('Updating as soon as this sync finishes', null, { icon: 'i-refresh' });
};

/* ---------- moving in from the old Forge (#move=...) ---------- */
const MOVE = { code: '', line: '', data: null };
const MOVE_KEEP_MS = 86400000;   // a move link waits a day (an email confirm takes minutes), then it is forgotten
function stashMove(code) {
  MOVE.code = code; MOVE.data = null;
  try { sessionStorage.setItem('forge_move', code); } catch (e) { }
  IDB.put('kv', 'move', { code, at: Date.now() }).catch(() => { });
}
async function loadMoveStash() {
  if (MOVE.code) return;
  let kept = null; try { kept = await IDB.get('kv', 'move'); } catch (e) { }
  if (typeof kept === 'string') kept = { code: kept, at: Date.now() };   // saved before it had a time
  if (kept && !(kept.code && Date.now() - (kept.at || 0) < MOVE_KEEP_MS)) { kept = null; dropMove(); }
  let c = null; try { c = sessionStorage.getItem('forge_move'); } catch (e) { }
  if (c && !(kept && kept.code === c)) { try { sessionStorage.removeItem('forge_move'); } catch (e) { } c = null; }   // already moved in (or forgotten) elsewhere
  if (!c && kept) c = kept.code;
  if (c) MOVE.code = c;
}
async function dropMove() {
  MOVE.code = ''; MOVE.data = null; MOVE.line = '';
  try { sessionStorage.removeItem('forge_move'); } catch (e) { }
  try { await IDB.del('kv', 'move'); } catch (e) { }
}
/* "F4." + base64url(deflate-raw(JSON)) -> { state, photos } */
async function unpackMove(code) {
  const c = String(code || '').trim();
  if (c.startsWith('{')) return readBackup(c);
  const m = /^F4\.([A-Za-z0-9_-]+)$/.exec(c); if (!m) return null;
  const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const ds = new DecompressionStream('deflate-raw'), txt = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text();
  return readBackup(txt);
}
function readBackup(raw) {
  let o = null; try { o = JSON.parse(raw); } catch (e) { return null; }
  let s = null;
  if (o && o.forge && o.state) s = normalize(o.state);
  else if (o && (o.xp || o.habits) && (o.v || 0) < 4 && !o.customEx) s = migrateV1(o, raw);
  else if (o && o.xp) s = normalize(o);
  if (!s || !s.xp) return null;
  s.demo = false; s.live = null;
  const photos = Array.isArray(o.photos) ? o.photos.filter(p => p && p.id && p.b64) : [];
  if (MIGRATION && MIGRATION.photos) for (const p of MIGRATION.photos) photos.push({ id: p.id, data: p.data });
  MIGRATION = null;
  return { state: s, photos, left: +o.left || 0 };
}
async function moveState() {
  await loadMoveStash();
  if (!MOVE.code) return null;
  if (!MOVE.data) { try { MOVE.data = await unpackMove(MOVE.code); } catch (e) { console.warn('Forge: moved save unreadable', e); MOVE.data = null; } }
  if (!MOVE.data) { toast('The progress in that link could not be read. Use Copy my progress in the old Forge and paste it in Settings, Restore.', null, { icon: 'i-info', ms: 7000 }); await dropMove(); return null; }
  MOVE.line = saveLine(MOVE.data.state);
  return MOVE.data;
}
async function movePhotos(mv) {
  for (const p of mv.photos || []) {
    try { await IDB.put('photos', p.id, p.b64 ? dataUrlBlob('data:' + (p.type || 'image/jpeg') + ';base64,' + p.b64) : typeof p.data === 'string' ? dataUrlBlob(p.data) : p.data); } catch (e) { }
  }
}
ACT.moveCodeOpen = () => {
  const e = $('#au-email'); if (e) AUTH.email = e.value.trim();
  sheet(`<div class="shead"><div><div class="over em">Moving in</div><h3 style="margin-top:6px">Paste your progress</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <p class="t2">In the old Forge, tap <b>Move my progress</b>, then <b>Copy my progress</b>. Paste it here. A backup from Settings works too.</p>
    <textarea class="inp" id="mc-box" rows="5" placeholder="It starts with F4. or {&quot;forge&quot;" style="font-family:ui-monospace,Consolas,monospace;font-size:11px"></textarea>
    <button class="btn primary block lg" data-a="moveCodeOk">Use it</button>`, { focus: '#mc-box' });
};
ACT.moveCodeOk = async () => {
  const raw = (($('#mc-box') || {}).value || '').trim(); if (!raw) { toast('Paste it first', null, { icon: 'i-info' }); return; }
  let got = null; try { got = await unpackMove(raw); } catch (e) { }
  if (!got) { toast('That is not a Forge progress code', null, { icon: 'i-info' }); return; }
  stashMove(raw); MOVE.data = got; MOVE.line = saveLine(got.state);
  closeSheets(); drawAuth();
  toast('Got it. Make your account (or sign in) and it moves in.', null, { icon: 'i-cloud', gold: 1, ms: 4500 });
};
function keepMovedPhotos(s, mv) {
  const came = new Set((mv.photos || []).map(p => p.id));
  s.photos = s.photos.filter(p => came.has(p.id)); s.photos.forEach(p => { delete p.up; });
}
/* the old Forge never had the friends board: keep the choice this account already made */
function keepBoard(s, from) { s.set = Object.assign({}, s.set); s.set.board = from && from.set && from.set.board ? 1 : 0; }
/* the move sheets pause syncing until a choice is made (exactly once) */
async function moveHold() { if (!MOVE.held) { MOVE.held = 1; await holdSync(); } }
function moveRelease() { if (MOVE.held) { MOVE.held = 0; releaseSync('moved'); } }
const usingForge = () => !!(S && S.name && !$('#onb'));   // the link came while signed in and using Forge
/* no progress in the account yet: offer to bring it */
async function bringMove(mv) {
  if (!usingForge()) { const el = $('#onb'); if (el) el.remove(); S = defaultState(); drawTabbar(); }
  await moveHold();
  sheet(`<div class="shead"><div><div class="over em">Welcome back</div><h3 style="margin-top:6px">Bring your progress?</h3></div></div>
    <div class="card flat"><div class="t" style="font-weight:750">${esc(mv.state.name || 'Your save')}</div><div class="small t2" style="margin-top:4px">${esc(saveLine(mv.state))}</div></div>
    ${mv.left ? `<p class="small t3">${plural(mv.left, 'photo')} stayed behind in the old Forge (too big for the link).</p>` : ''}
    <button class="btn primary block lg" data-a="moveYes">Bring it into my account</button>
    <button class="btn quiet block" data-a="moveNo">${usingForge() ? 'Not now' : 'Start fresh instead'}</button>`, { onClose: () => { if (MOVE.code && !MOVE.busy) setTimeout(() => { if (MOVE.code && MOVE.data === mv && !SHEETS.length) bringMove(mv); }, 0); } });
}
ACT.moveYes = async () => {
  const mv = MOVE.data; if (!mv) return; MOVE.busy = 1; closeSheets(); MOVE.busy = 0;
  await movePhotos(mv);
  if (usingForge()) await keepAside('before moving in the old Forge', cloudCopy(S));
  const s = mv.state; s.sid = (usingForge() && S.sid) || s.sid || uid('s'); keepMovedPhotos(s, mv);
  if (usingForge()) keepBoard(s, S);
  S = s; allowShrinkNow(); await dropMove();
  rebuildPRs(); writeUser(); cloudTouch(); openApp(); moveRelease();
  toast('Your progress moved in. It now saves to your account.', null, { icon: 'i-cloud', gold: 1, ms: 4500 });
};
ACT.moveNo = async () => {
  const keep = MOVE.data && MOVE.data.state;
  await dropMove(); closeSheets();
  if (keep) await keepAside('old Forge (not used)', keep);
  if (usingForge()) { moveRelease(); return; }
  S = defaultState(); S.set.board = 1; OB.step = 1; showOnboarding(); moveRelease();
};
/* the account already has progress: which one? */
async function pickMoveOrAccount(mv, row) {
  if (!usingForge()) { const el = $('#onb'); if (el) el.remove(); S = defaultState(); drawTabbar(); }
  await moveHold();
  MOVE.row = row;
  sheet(`<div class="shead"><div><div class="over em">Two saves</div><h3 style="margin-top:6px">Which one is yours?</h3></div></div>
    <p class="t2">Your account already has progress, and the link brought the save from the old Forge.</p>
    <button class="optcard" data-a="moveKeep" data-v="account"><span class="oc"><b>Keep my account's</b><span>${esc(saveLine(row.data))}</span></span></button>
    <button class="optcard" data-a="moveKeep" data-v="old"><span class="oc"><b>Use the old Forge's</b><span>${esc(saveLine(mv.state))}</span></span></button>
    <div class="tiny t3">The one you do not pick is kept as a restore point.</div>`, { onClose: () => { if (MOVE.row && !MOVE.busy) ACT.moveKeep({ v: 'account' }); } });
}
ACT.moveKeep = async d => {
  const row = MOVE.row, mv = MOVE.data; if (!row) return; MOVE.row = null; MOVE.busy = 1; closeSheets(); MOVE.busy = 0;
  const inApp = usingForge();
  if (d.v === 'old' && mv) {
    await movePhotos(mv);
    await keepAside('your account before the old Forge', inApp ? cloudCopy(S) : row.data);
    // replace what the cloud has now (its changes since are kept on top, like any other edit)
    SY.base = JSON.parse(JSON.stringify(row.data)); SY.rev = row.rev; SY.pending = null; await keepMeta();
    const s = mv.state; s.sid = row.data.sid || uid('s'); keepMovedPhotos(s, mv); keepBoard(s, inApp ? S : row.data);
    allowShrinkNow(); S = normalize(s); rebuildPRs(); writeUser(); cloudTouch();
    toast('Using the old Forge\'s progress. Your account\'s earlier save is a restore point.', null, { icon: 'i-cloud', ms: 5000 });
  } else {
    if (mv) await keepAside('old Forge (not used)', mv.state);
    if (!inApp) adoptCloud(row.data, row.rev);
  }
  await dropMove();
  if (inApp) { syncTheme(); rerender(); } else openApp();
  moveRelease();
};
/* the link arrives while signed in */
async function offerMoveNow() {
  const mv = await moveState(); if (!mv || !ME) return;
  let row = null;
  try { const r = await SB.from('saves').select('data,rev').eq('user_id', ME.id).maybeSingle(); if (r.error) throw cloudErr(r); row = r.data; }
  catch (e) { toast('Connect to the internet to move your progress in. It waits until then.', null, { icon: 'i-cloud-off', ms: 5000 }); return; }
  if (!row || looksEmpty(row.data)) return bringMove(mv);
  pickMoveOrAccount(mv, row);
}

/* ---------- the cloud button and sheet ---------- */
ACT.cloudOpen = () => {
  if (SY.state === 'held' && !ASK) { SY.snooze = 0; syncNow('asked'); return; }
  if (SY.state === 'signedout') return ACT.acctOpen();
  sheet(`<div class="shead"><div><div class="over em">Your account</div><h3 style="margin-top:6px">${esc(ME ? ME.email : '')}</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <div class="card flat"><div class="small" id="acct-sync">${syncWords()}</div></div>
    <p class="small t3">Every change saves on this ${esc(DEVICE.toLowerCase())} first, then to your account within seconds. Sign in on another phone or computer with the same email and it is all there.</p>
    <button class="btn primary block" data-a="syncTap">${ic('i-refresh')}Sync now</button>
    <button class="btn ghost block" data-a="acctOpen">Account settings</button>`);
};
ACT.syncTap = () => { SY.snooze = 0; SY.fails = 0; if (SY.state === 'signedout') return ACT.acctOpen(); syncNow('asked'); toast('Syncing…', null, { icon: 'i-cloud' }); };
ACT.acctOpen = () => {
  closeSheets();
  if (SY.state === 'signedout' || !ME) { relogin(); return; }
  go('prefs'); setTimeout(() => { const a = $('#acct'); if (a) a.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 120);
};
/* signed out somewhere else (or the session ran out): sign in again, same person keeps their device copy */
function relogin() {
  const who = ME || lastWho();
  AUTH.email = (who && who.email) || ''; AUTH.mode = 'in';
  sheet(`<div class="shead"><div><div class="over em">Sign in again</div><h3 style="margin-top:6px">Keep syncing</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
    <p class="t2">Your progress is safe on this device. Sign in to send it to your account.</p>
    <form data-submit="reloginGo" novalidate><input class="inp" id="rl-email" type="email" autocomplete="username email" value="${esc(AUTH.email)}" readonly>
    <div class="pw" style="margin-top:10px"><input class="inp" id="au-pass" type="password" autocomplete="current-password" placeholder="Password"><button type="button" class="ibtn clear" data-a="authEye" aria-label="Show password" aria-pressed="false">${ic('i-eye')}</button></div>
    <div class="auth-msg" id="rl-msg" role="alert"></div>
    <button class="btn primary block lg" type="submit" id="rl-go">Sign in</button></form>
    <button class="btn quiet block" data-a="authForgot">Forgot your password?</button>`, { focus: '#au-pass' });
}
ACT.reloginGo = async () => {
  const email = $('#rl-email').value.trim(), pass = $('#au-pass').value || '', m = $('#rl-msg'), b = $('#rl-go');
  if (pass.length < 8) { m.textContent = 'That password is too short to be yours.'; return; }
  b.disabled = true; b.textContent = 'One moment…';
  const r = await SB.auth.signInWithPassword({ email, password: pass }).catch(e => ({ error: e }));
  b.disabled = false; b.textContent = 'Sign in';
  if (r.error) { m.textContent = authError(r.error); return; }
  const who = ME || lastWho();
  if (who && r.data.session.user.id !== who.id) { m.textContent = 'That is a different account. Use the one you signed up with here.'; await SB.auth.signOut({ scope: 'local' }); return; }
  useAccount(r.data.session.user); await loadMeta();
  closeSheets(); syncState('idle'); syncNow('back'); toast('Signed in. Syncing again.', null, { icon: 'i-cloud', gold: 1 });
};

/* ---------- settings: the account section ---------- */
function accountSection() {
  if (!CLOUD_ON) return '';
  if (!ME) return `<div class="sec" id="acct"><h2>Account</h2></div><div class="list"><button class="row press" data-a="acctOpen"><div class="ic em">${ic('i-cloud')}</div><div class="grow"><div class="t">Sign in</div><div class="s">To save to your account and sync</div></div>${ic('i-chev', 'chev')}</button></div>`;
  return `<div class="sec" id="acct"><h2>Account</h2><span class="meta">${esc(ME.email)}</span></div>
    <div class="list">
      <div class="row"><div class="ic em">${ic('i-cloud')}</div><div class="grow"><div class="t">Sync</div><div class="s" id="acct-sync">${syncWords()}</div></div><button class="btn sm ghost" data-a="syncTap">Now</button></div>
      <div class="row"><div class="grow"><div class="t">Show me on the friends board</div><div class="s">Your name, level and streak on Ranks. Never your data.</div></div>${toggleHTML(S.set.board, 'boardTog', '1')}</div>
      <button class="row press" data-a="restoreOpen"><div class="ic">${ic('i-history')}</div><div class="grow"><div class="t">Restore points</div><div class="s">Go back to an earlier save. Taken automatically.</div></div>${ic('i-chev', 'chev')}</button>
      <button class="row press" data-a="pwChange"><div class="ic">${ic('i-lock')}</div><div class="grow"><div class="t">Change password</div></div>${ic('i-chev', 'chev')}</button>
      <button class="row press" data-a="signOutOpen"><div class="ic">${ic('i-logout')}</div><div class="grow"><div class="t">Sign out</div><div class="s">From this device only</div></div>${ic('i-chev', 'chev')}</button>
    </div>`;
}
ACT.boardTog = () => {
  if (!S.name) { toast('Add your name in Settings first', null, { icon: 'i-user' }); return; }
  S.set.board = S.set.board ? 0 : 1; save(); BOARD.at = 0; rerender();
  toast(S.set.board ? 'You are on the friends board' : 'Hidden from the friends board', null, { icon: 'i-users' });
};
ACT.signOutOpen = () => {
  if (S.demo) { toast('Leave the preview first', null, { icon: 'i-info' }); return; }
  const unsynced = SY.seq !== SY.doneSeq;
  sheet(`<div class="shead"><div><div class="over em">Sign out</div><h3 style="margin-top:6px">Sign out of this device?</h3></div></div>
    <p class="t2">${unsynced ? 'This device has changes your account has not received yet (you look offline). If you sign out now they stay here until you sign back in.' : 'Everything is saved to your account. Sign back in any time and it is all there.'}</p>
    ${unsynced ? `<button class="btn primary block" data-a="syncTap">Try to sync first</button>` : ''}
    <button class="btn ghost block" data-a="signOutGo" data-v="${unsynced ? 'keep' : 'clear'}">Sign out</button>
    <button class="btn quiet block" data-a="closeSheet">Stay signed in</button>`);
};
ACT.signOutGo = async d => {
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  closeSheets();
  const clear = d.v === 'clear' && SY.seq === SY.doneSeq;
  await holdSync(); await cloudSignOut(clear); SY.hold = 0;
  S = defaultState(); CUR = 'home'; $('#scroller').innerHTML = ''; drawTabbar();
  showAuth('in', 'Signed out.');
};

/* ---------- restore points ---------- */
ACT.restoreOpen = async () => {
  if (!SB || !ME) return;
  sheet(`<div class="shead"><div><div class="over em">Restore points</div><h3 style="margin-top:6px">Earlier saves</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div><div id="rp-list" class="hr-note">Loading…</div>`);
  const { data, error } = await SB.from('save_history').select('id,saved_at,xp,level,reason').eq('user_id', ME.id).order('saved_at', { ascending: false }).limit(60);
  const box = $('#rp-list'); if (!box) return;
  let keep = []; try { keep = (await IDB.get('kv', 'keep_' + ME.id)) || []; } catch (e) { }
  const why = { auto: 'Automatic', 'before-shrink': 'Before a big change', 'before-replace': 'Before a big change', 'before-restore': 'Before a restore' };
  const cloudRows = error ? `<div class="hr-note">Could not load them: ${esc(error.message || 'offline')}</div>` : !data.length ? `<div class="hr-note">None yet. The first one is taken within a day of using Forge.</div>`
    : `<div class="list">${data.map(r => `<button class="row press" data-a="restorePick" data-v="${r.id}"><div class="grow"><div class="t">${esc(new Date(r.saved_at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</div><div class="s">Level ${r.level} · ${fmt(r.xp)} XP · ${esc(why[r.reason] || r.reason)}</div></div>${ic('i-chev', 'chev')}</button>`).join('')}</div>`;
  const devRows = keep.length ? `<div class="sec"><h2>Kept on this device</h2></div><div class="list">${keep.map((k, i) => `<button class="row press" data-a="sparePick" data-v="${i}"><div class="grow"><div class="t">${esc(new Date(k.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</div><div class="s">${esc(k.why)} · ${esc(spareLine(k.data))}</div></div>${ic('i-chev', 'chev')}</button>`).join('')}</div>` : '';
  box.className = ''; box.innerHTML = `<p class="small t3">Forge copies your save to the cloud every 12 hours and before anything big changes. The last 20, plus one a day for 60 days.</p>${cloudRows}${devRows}`;
};
function spareLine(d) { try { return saveLine(JSON.parse(d)); } catch (e) { return 'unreadable'; } }
ACT.restorePick = d => setSheet(`<div class="shead"><div><div class="over em">Restore</div><h3 style="margin-top:6px">Go back to this save?</h3></div></div>
  <p class="t2">Your progress is replaced with that earlier save on every device. What you have now becomes a restore point, so you can come back.</p>
  <button class="btn primary block lg" data-a="restoreGo" data-v="${esc(d.v)}">Restore it</button><button class="btn quiet block" data-a="restoreOpen">Back</button>`);
ACT.restoreGo = async (d, el) => {
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  el.disabled = true; await holdSync();
  try {
    await keepAside('before a restore', cloudCopy(S));
    const r = await SB.rpc('restore_save', { hist_id: +d.v }); if (r.error) throw r.error;
    const { data: full, error } = await SB.from('saves').select('data,rev').eq('user_id', ME.id).single(); if (error) throw error;
    const board = S.set && S.set.board ? 1 : 0, was = full.data.set && full.data.set.board ? 1 : 0;
    adoptCloud(full.data, full.rev);
    if (board !== was) { S.set.board = board; save(true); }   // a restore point never changes who sees you on the friends board releaseSync('restored'); closeSheets(); go('home');
    toast('Restored. Your previous save is a restore point now.', null, { icon: 'i-history', gold: 1 });
  } catch (e) { releaseSync('restore-failed'); el.disabled = false; toast('Could not restore: ' + (e.message || 'offline'), null, { icon: 'i-info' }); }
};
ACT.sparePick = async d => {
  let keep = []; try { keep = (await IDB.get('kv', 'keep_' + ME.id)) || []; } catch (e) { }
  const k = keep[+d.v]; if (!k) return;
  setSheet(`<div class="shead"><div><div class="over em">Device copy</div><h3 style="margin-top:6px">Use this copy?</h3></div></div>
    <p class="t2">${esc(spareLine(k.data))}. It replaces your progress on every device; what you have now is kept as a restore point.</p>
    <button class="btn primary block lg" data-a="spareGo" data-v="${esc(d.v)}">Use it</button><button class="btn quiet block" data-a="restoreOpen">Back</button>`);
};
ACT.spareGo = async d => {
  let keep = []; try { keep = (await IDB.get('kv', 'keep_' + ME.id)) || []; } catch (e) { }
  const k = keep[+d.v]; if (!k) return;
  let s = null; try { s = normalize(JSON.parse(k.data)); } catch (e) { }
  if (!s || !s.xp) { toast('That copy cannot be read', null, { icon: 'i-info' }); return; }
  await holdSync();
  await keepAside('before using a device copy', cloudCopy(S));
  keepBoard(s, S); allowShrinkNow(); applySave(s); rebuildPRs(); save(true); releaseSync('spare'); closeSheets(); go('home');
  toast('Using the device copy', null, { icon: 'i-history', gold: 1 });
};

/* ---------- delete the account ---------- */
ACT.deleteOpen = () => sheet(`<div class="shead"><div><div class="over" style="color:var(--bad)">Delete account</div><h3 style="margin-top:6px">Delete everything?</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div>
  <p class="t2">Your account, your progress, every restore point and every photo in the cloud are deleted for good. This cannot be undone. Back up first if you might want any of it.</p>
  <button class="btn ghost block" data-a="exportOpen">Back up first</button>
  <label class="lbl" for="del-word">Type DELETE to confirm</label><input class="inp" id="del-word" autocomplete="off" autocapitalize="characters">
  <label class="lbl" for="del-pass">Your password</label><input class="inp" id="del-pass" type="password" autocomplete="current-password">
  <button class="btn danger block lg" data-a="deleteGo">Delete my account</button>`);
ACT.deleteGo = async (d, el) => {
  if ((($('#del-word') || {}).value || '').trim().toUpperCase() !== 'DELETE') { toast('Type DELETE to confirm', null, { icon: 'i-info' }); return; }
  const pass = ($('#del-pass') || {}).value || '';
  if (!pass) { toast('Type your password to confirm', null, { icon: 'i-info' }); return; }
  el.disabled = true;
  // the password again: a stolen sign-in alone can never delete an account
  const chk = await SB.auth.signInWithPassword({ email: ME.email, password: pass }).catch(e => ({ error: e }));
  if (chk.error || !chk.data || !chk.data.user || chk.data.user.id !== ME.id) { el.disabled = false; toast(chk.error && /fetch|network/i.test(chk.error.message || '') ? 'Could not reach the cloud. Try again online.' : 'That password is not right', null, { icon: 'i-info' }); return; }
  await holdSync();
  try {
    for (let round = 0; round < 50; round++) {
      const list = await SB.storage.from('photos').list(ME.id, { limit: 1000 });
      if (list.error) throw list.error;
      const names = (list.data || []).map(f => ME.id + '/' + f.name);
      if (!names.length) break;
      const rm = await SB.storage.from('photos').remove(names); if (rm.error) throw rm.error;
      if (names.length < 1000) break;
    }
    const r = await SB.rpc('delete_my_account'); if (r.error) throw r.error;
    for (const p of S.photos) { try { await IDB.del('photos', p.id); } catch (e) { } }
    try { await IDB.del('kv', 'keep_' + ME.id); } catch (e) { }
    SY.hold = 0; await cloudSignOut(true);
    closeSheets(); S = defaultState(); $('#scroller').innerHTML = ''; drawTabbar();
    showAuth('up', 'Your account was deleted.');
  } catch (e) { releaseSync('delete-failed'); el.disabled = false; toast('Could not delete: ' + (e.message || 'offline'), null, { icon: 'i-info' }); }
};

/* ---------- friends board ---------- */
const BOARD = { at: 0, rows: null, err: '' };
async function boardLoad() {
  if (!SB || !ME || Date.now() - BOARD.at < 60000) return;
  BOARD.at = Date.now();
  const { data, error } = await SB.rpc('leaderboard', { lim: 50 });
  BOARD.rows = error ? BOARD.rows : data; BOARD.err = error ? (error.message || 'offline') : '';
  if (CUR === 'ranks') repaintSoon();
}

/* ---------- one open copy at a time (two tabs would overwrite each other) ---------- */
function singleTab() {
  if (!('BroadcastChannel' in window)) return Promise.resolve();
  const me = uid('t'), ch = new BroadcastChannel('forge-tabs');
  let heard = null, giveUp = 0;
  const answered = new Promise(r => { heard = r; giveUp = setTimeout(r, 400); });
  ch.onmessage = async e => {
    if (!e.data || e.data.id === me) return;
    if (e.data.t === 'flushed' && e.data.to === me) { heard(); return; }
    if (e.data.t === 'busy' && e.data.to === me) { clearTimeout(giveUp); giveUp = setTimeout(heard, 10000); return; }   // the other copy is finishing a sync
    if (e.data.t !== 'here' || ASLEEP) return;
    ASLEEP = true; SY.hold++;
    clearTimeout(SY.timer); clearTimeout(SY.retryT);
    if (SY.busy) ch.postMessage({ t: 'busy', id: me, to: e.data.id });
    if (saveT) { ASLEEP = false; writeLocal(); ASLEEP = true; }
    if (MIRROR) await flushMirror();
    for (let i = 0; i < 90 && SY.busy; i++) await new Promise(r => setTimeout(r, 100));   // a save on its way settles first
    try { await keepMeta(); } catch (x) { }
    ch.postMessage({ t: 'flushed', id: me, to: e.data.id });
    const el = document.createElement('div'); el.className = 'onb asleep'; el.id = 'asleep';
    el.innerHTML = `<div class="ob" style="align-items:center;text-align:center">${brandMark(64)}<h2>Open somewhere else</h2><p class="t2" style="max-width:300px">Forge is open in another tab or window. Use it there, or bring it back here.</p></div><button class="btn primary block lg" data-a="wakeHere">Use it here</button>`;
    $('#app').appendChild(el);
  };
  ch.postMessage({ t: 'here', id: me });
  return answered;
}
ACT.wakeHere = () => location.reload();

/* ============================================================
   MOVED — the old Forge on claude.ai points to the new home and
   carries the progress there (link or code). The web build has none of it.
   ============================================================ */
const NEW_HOME = 'https://crustyt0es.github.io/forge/';
const MOVE_MAX = 1900000;   // letters in the link: Chromium allows 2 MB
function movedCard(inSettings) {
  if (WEB) return '';
  const went = S.seen.movedAt;
  if (went && !inSettings) return `<div class="card moved went"><div class="over em">You moved</div><div class="small t2" style="margin-top:6px">On ${esc(niceDate(went))} you moved to the new Forge. Changes made here do not reach it, so use the new one.</div><div style="display:flex;gap:8px;margin-top:12px"><a class="btn primary sm" href="${NEW_HOME}" target="_blank" rel="noopener">Open the new Forge</a><button class="btn ghost sm" data-a="moveOutOpen">Move again</button></div></div>`;
  return `<div class="card moved"><div class="over em">${ic('i-cloud', 'inl')} Forge has a new home</div>
    <h3 style="margin-top:8px">Saved for good, on every device</h3>
    <div class="small t2" style="margin-top:6px">The new Forge keeps your progress in your own account, so nothing can wipe it. It syncs to every phone and computer, and friends can join and race you. Everything here comes with you.</div>
    <button class="btn primary block" data-a="moveOutOpen" style="margin-top:12px">${ic('i-upload')}Move my progress</button></div>`;
}
/* "F4." + base64url(deflate-raw(JSON)) */
async function packMove(withPhotos) {
  const enc = async obj => {
    const cs = new CompressionStream('deflate-raw');
    const buf = new Uint8Array(await new Response(new Blob([JSON.stringify(obj)]).stream().pipeThrough(cs)).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return 'F4.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const state = JSON.parse(JSON.stringify(S)); state.live = null; state.demo = false;
  const base = { forge: 4, at: new Date().toISOString(), state, photos: [], left: 0 };
  let code = await enc(base);
  if (!withPhotos || !S.photos.length) return { code, left: S.photos.length };
  const ids = S.photos.map(p => p.id).reverse();   // newest first
  const photos = [];
  for (const id of ids) {
    let v = null; try { v = await IDB.get('photos', id); } catch (e) { }
    if (!v) continue;
    const url = typeof v === 'string' ? v : await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(''); fr.readAsDataURL(v); });
    const m = /^data:([^;,]+);base64,(.*)$/.exec(url || ''); if (!m) continue;
    photos.push({ id, type: m[1], b64: m[2] });
  }
  // fit as many as the link can carry, newest first
  let lo = 0, hi = photos.length, best = code;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2), c = await enc(Object.assign({}, base, { photos: photos.slice(0, mid), left: S.photos.length - mid }));
    if (c.length + NEW_HOME.length + 6 <= MOVE_MAX) { lo = mid; best = c; } else hi = mid - 1;
  }
  if (lo === 0) best = await enc(Object.assign({}, base, { left: S.photos.length }));
  return { code: best, left: S.photos.length - lo };
}
let MOVE_OUT = null;
ACT.moveOutOpen = async () => {
  if (S.live) { toast('Finish or discard the workout first', null, { icon: 'i-info' }); return; }
  save(true);
  sheet(`<div class="shead"><div><div class="over em">Move</div><h3 style="margin-top:6px">Getting your progress ready</h3></div><button class="ibtn" data-a="closeSheet" aria-label="Close">${ic('i-x')}</button></div><div class="hr-note" id="mo-body">Packing it up…</div>`);
  if (!('CompressionStream' in window)) { $('#mo-body').textContent = 'This browser is too old to move it. Update it, or open this Forge in Chrome or Brave.'; return; }
  try { MOVE_OUT = await packMove(true); } catch (e) { $('#mo-body').textContent = 'Could not pack it up: ' + (e.message || e); return; }
  const box = $('#mo-body'); if (!box) return;
  const h = box.closest('.sheet') && box.closest('.sheet').querySelector('h3'); if (h) h.textContent = 'Ready to move';
  box.className = '';
  box.innerHTML = `<p class="t2">Tap the button. The new Forge opens in a new tab: make your account there (an email and a password) and your progress moves in.</p>
    ${MOVE_OUT.left ? `<p class="small t3">${plural(MOVE_OUT.left, 'progress photo')} ${MOVE_OUT.left === 1 ? 'is' : 'are'} too big for the link and stay${MOVE_OUT.left === 1 ? 's' : ''} here.</p>` : ''}
    <a class="btn primary block lg" id="mo-go" href="${NEW_HOME}#move=${MOVE_OUT.code}" target="_blank" rel="noopener" data-a="moveOutWent">Open the new Forge</a>
    <div class="sec"><h2>If that does nothing</h2></div>
    <p class="small t2">Copy your progress, open <b>${NEW_HOME.replace('https://', '')}</b> yourself, tap <b>Moving from the old Forge?</b> and paste it.</p>
    <button class="btn ghost block" data-a="moveOutCopy">${ic('i-copy')}Copy my progress</button>
    <textarea class="inp" id="mo-box" rows="3" readonly style="font-family:ui-monospace,Consolas,monospace;font-size:10px">${esc(MOVE_OUT.code.length > 400000 ? '' : MOVE_OUT.code)}</textarea>`;
};
ACT.moveOutWent = () => { S.seen.movedAt = today(); save(true); setTimeout(rerender, 400); };   // the link opens by itself (it is an <a>)
ACT.moveOutCopy = async () => {
  // the code without photos is small enough for any clipboard
  let code = ''; try { code = (await packMove(false)).code; } catch (e) { toast('Could not pack it up', null, { icon: 'i-info' }); return; }
  const fallback = () => { const b = $('#mo-box'); if (!b) return; b.value = code; b.focus(); b.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } toast(ok ? 'Copied. Paste it into the new Forge.' : 'Selected. Now choose Copy.', null, { icon: 'i-copy' }); };
  try { navigator.clipboard.writeText(code).then(() => { S.seen.movedAt = S.seen.movedAt || today(); save(true); toast('Copied. Paste it into the new Forge (photos stay here).', null, { icon: 'i-copy', gold: 1, ms: 4500 }); }, fallback); } catch (e) { fallback(); }
};

/* ============================================================
   ONBOARDING, WHAT'S NEW, BOOT, SELF-TEST + SCREENSHOT HOOKS
   ============================================================ */
let OB = { step: 0, name: '', unit: 'lb', focus: '', nn: ['h1', 'h2', 'h3', 'h4', 'h6'], board: 1 };
const brandMark = s => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><path d="M6 27c5.5.6 9.8-.7 11.4-2.6H58v6.6c-5.2.9-9.2 3.4-11 7.8H25c-2-5.4-8.6-9-19-11.8Z" fill="#1B1B24" stroke="url(#gHot)" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 38.8h17v6.6H26zM18.5 55.5h32l-4.6-10.1H23.1Z" fill="#1B1B24" stroke="url(#gHot)" stroke-width="2.2" stroke-linejoin="round"/><path d="M38 3c1.4 6.6-1.8 10-5.2 13.8-2.4 2.7-4.3 5-4.3 8.4h18.8c0-4.4-2-8-4.2-10.8-.8 2-2 3.6-3.8 4.8.8-7.4-1.2-12.4-1.3-16.2Z" fill="url(#gFlame)" filter="url(#fGlow)"/></svg>`;
function showOnboarding() {
  let el = $('#onb'); if (!el) { el = document.createElement('div'); el.id = 'onb'; el.className = 'onb'; $('#app').appendChild(el); }
  drawOnb();
}
function drawOnb() {
  const el = $('#onb'), dots = `<div class="dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= OB.step ? 'on' : ''}"></i>`).join('')}</div>`;
  const steps = [
    `<div class="ob" style="align-items:center;text-align:center">${brandMark(92)}<h1 style="margin-top:6px">Forge</h1>
      <p class="t2" style="max-width:310px;font-size:16px">Your life is the game. Log real work in the gym, in your habits, your mind, your social life and your skills, and watch your character become you.</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:6px">${[0, 2, 5].map(s => `<div style="opacity:${s === 5 ? 1 : .55}">${miniBust(s, 52, true)}</div>`).join('')}</div>
      <div class="over" style="margin-top:8px">Level 0 · everything earnable</div></div>
      <button class="btn primary block lg" data-a="obNext">Begin</button>`,
    `<div class="ob"><div class="over em">Step 1</div><h2>What do we call you?</h2><p class="t2">It goes on your character card.</p>
      <input class="inp big" id="ob-name" placeholder="Your name" maxlength="20" value="${esc(OB.name)}" data-enter="obName" autocomplete="off"></div>
      <button class="btn primary block lg" data-a="obName">Next</button>`,
    `<div class="ob"><div class="over em">Step 2</div><h2>How do you lift?</h2><p class="t2">Change it any time in Settings.</p>
      ${[['lb', 'Pounds', 'lb · inches · miles'], ['kg', 'Kilograms', 'kg · cm · km']].map(([k, n, s]) => `<button class="optcard ${OB.unit === k ? 'on' : ''}" data-a="obUnit" data-v="${k}"><span class="oc"><b>${n}</b><span>${s}</span></span>${OB.unit === k ? `<span class="ck on" style="width:30px;height:30px">${ic('i-check')}</span>` : ''}</button>`).join('')}</div>
      <button class="btn primary block lg" data-a="obNext">Next</button>`,
    `<div class="ob"><div class="over em">Step 3</div><h2>Where does the fire start?</h2><p class="t2">You will train all five. Pick the one you care about most right now.</p>
      ${STATS.map(s => `<button class="optcard ${OB.focus === s.id ? 'on' : ''}" data-a="obFocus" data-v="${s.id}"><span class="ic" style="width:40px;height:40px;border-radius:12px;background:${s.hex}22;display:flex;align-items:center;justify-content:center;flex:none"><svg style="width:20px;height:20px;stroke:${s.hex};fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#${s.icon}"/></svg></span><span class="oc"><b>${s.name}</b><span>${s.what}</span></span></button>`).join('')}</div>
      <button class="btn primary block lg" data-a="obNext" ${OB.focus ? '' : 'disabled'}>Next</button>`,
    `<div class="ob"><div class="over em">Step 4</div><h2>Your non-negotiables</h2><p class="t2">Daily promises you refuse to break. Clear them all and the contract pays out. Edit them any time.</p>
      ${DEFAULT_HABITS.filter(h => h[2]).map(([id, n]) => `<button class="optcard ${OB.nn.includes(id) ? 'on' : ''}" data-a="obNN" data-v="${id}" role="switch" aria-checked="${OB.nn.includes(id)}"><span class="oc"><b>${esc(n)}</b></span>${toggleMark(OB.nn.includes(id))}</button>`).join('')}
      ${CLOUD_ON ? `<button class="optcard ${OB.board ? 'on' : ''}" data-a="obBoard" role="switch" aria-checked="${!!OB.board}" style="margin-top:6px"><span class="oc"><b>Show me on the friends board</b><span>Your name, level and streak on Ranks. Change it any time.</span></span>${toggleMark(OB.board)}</button>` : ''}</div>
      <button class="btn primary block lg" data-a="obDone">Enter the forge</button>`,
  ];
  el.innerHTML = dots + steps[OB.step];
  if (OB.step === 1) setTimeout(() => { const i = $('#ob-name'); if (i) i.focus(); }, 80);
}
ACT.obNext = () => { OB.step = Math.min(4, OB.step + 1); drawOnb(); };
ACT.obName = () => { const v = ($('#ob-name').value || '').trim(); if (!v) { toast('Every legend has a name', null, { icon: 'i-user' }); return; } OB.name = v; ACT.obNext(); };
ACT.obUnit = d => { OB.unit = d.v; S.set.unit = d.v; drawOnb(); };
ACT.obFocus = d => { OB.focus = d.v; drawOnb(); };
ACT.obBoard = () => { OB.board = OB.board ? 0 : 1; drawOnb(); };
ACT.obNN = d => { OB.nn = OB.nn.includes(d.v) ? OB.nn.filter(x => x !== d.v) : [...OB.nn, d.v]; drawOnb(); };
ACT.obDone = () => {
  S = defaultState(); S.name = OB.name; S.focus = OB.focus; S.set.unit = OB.unit; S.set.board = CLOUD_ON && OB.board ? 1 : 0;
  S.habits.forEach(h => { if (h.nn && !OB.nn.includes(h.id)) h.nn = 0; });
  S.seen.greet = today(); S.seen.whatsNew = WN; DAY_STARTED = true; save(true);
  const el = $('#onb'); if (el) el.remove();
  CUR = 'home'; draw();
  celebrate({ avatar: avatarSVG(0, 150), eyebrow: 'Day one', title: 'Unforged', text: 'Level 0. Nothing given, everything earnable. Log one real thing today. That is how fires start.', btn: 'Light it' });
};

const WN = WEB ? 5 : 4;   // the last "what's new" this build has
function whatsNew() {
  const had = S.seen.whatsNew || 0;
  S.seen.whatsNew = WN; save();
  if (WEB && had >= 4) return celebrate({ ic: 'i-cloud', gold: 1, eyebrow: 'Forge 4.1', title: 'Saved for good', text: 'Your progress now lives in your account: it saves to the cloud as you go, syncs to every phone and computer you sign in on, and keeps restore points. Friends can make their own accounts and race you on Ranks.', btn: 'Nice' });
  celebrate({ ic: 'i-sparkle', gold: 1, eyebrow: 'Forge 4', title: 'Rebuilt from scratch', text: 'Your level, streak, habits and achievements came with you. New: build your own workouts, log every set with last time\'s numbers beside it, live personal records, an auto rest timer and a guided mode, charts for every lift, and a new look.', btn: 'Show me', act: 'wnGo' });
}
ACT.wnGo = () => { closePopup(); go('train'); };

function bedtimeNudge() {
  if (!S.set.bedRemind || !S.set.bed || S.seen.bed === today()) return;
  const [bh, bm] = S.set.bed.split(':').map(Number), n = new Date(), now = n.getHours() * 60 + n.getMinutes(), bed = bh * 60 + bm;
  if ((bed - now + 1440) % 1440 <= 45 || (now - bed + 1440) % 1440 <= 180) {
    S.seen.bed = today(); save();
    celebrate({ ic: 'i-moon', eyebrow: 'Wind down', title: 'Shut it down', text: `Bedtime target is ${S.set.bed}. Tomorrow is won tonight: screens off, lights low, phone across the room.`, btn: 'In bed soon' });
  }
}
function injectIcon() {
  if (WEB) return;   // the web build has real icon files
  try {
    const href = 'data:image/png;base64,__ICON_B64__';
    for (const [rel, sz] of [['icon', '256x256'], ['apple-touch-icon', '256x256']]) { const l = document.createElement('link'); l.rel = rel; l.href = href; l.sizes = sz; document.head.appendChild(l); }
  } catch (e) { }
}

/* ---------- boot ---------- */
function boot() {
  makeGrain(); injectIcon();
  const raw = (location.hash || '').slice(1), h = window.__FORGE_SHOT ? '__shot-' + window.__FORGE_SHOT : decodeURIComponent(raw);
  const tools = !CLOUD_ON || CLOUD.test;   // screenshots and the self-test replace the save: never on the real site
  if (tools && h.startsWith('__shot')) return shotMode(h);
  if (tools && h === '__test') return selfTest();
  if (CLOUD_ON) { bootWeb(raw).catch(fail); return; }
  S = load();
  if (!enterApp(h)) return;
  const migrated = !!MIGRATION;
  dayStart();
  if (migrated) finishMigration();
}
/* draw the app for the save in S (onboarding when it has no name yet). false = onboarding */
function enterApp(h) {
  ensureDay(); syncTheme(); syncDemo();
  if (!S.name) { OB.step = CLOUD_ON ? 1 : 0; showOnboarding(); drawTabbar(); return false; }
  CUR = SCREENS[h] ? h : 'home';
  try { history.replaceState(null, '', location.pathname + location.search + '#' + CUR); } catch (e) { }
  if (!SCREENS[CUR].tab) { try { history.replaceState(null, '', location.pathname + location.search + '#home'); history.pushState(null, '', location.pathname + location.search + '#' + CUR); DEPTH = 1; } catch (e) { } }
  draw();
  return true;
}
/* once a day's first look is settled (after the cloud had its say): streak checks, greetings, nudges */
let DAY_STARTED = false;
function dayStart() {
  if (DAY_STARTED || !S || !S.name || $('#onb')) return;
  DAY_STARTED = true;
  bootStreak();
  if ((S.seen.whatsNew || 0) < WN) whatsNew();
  const t = today();
  if (S.seen.greet !== t) { S.seen.greet = t; save(); setTimeout(() => toast(`Day ${daysOnPath()}. Make it count.`, null, { icon: 'i-flame-o' }), 700); }
  bedtimeNudge();
  const cups = S.nut.water[t] || 0, hr = hourNow();
  if (hr >= 12 && hr <= 21 && cups < Math.min(S.nut.cups, Math.floor((hr - 8) / 1.7))) setTimeout(() => toast(`Hydration check: ${cups} of ${S.nut.cups} cups`, null, { icon: 'i-drop', action: 'water', arg: '1', label: '+1 cup' }), 3400);
  if (S.live) { ensureTick(); setTimeout(() => toast(`${S.live.name} is still running`, null, { icon: 'i-dumbbell', action: 'sOpen', label: 'Resume' }), 1200); }
}

/* screenshot states for review: #__shot-<what> (never saves, never touches history) */
function shotMode(h) {
  SHOT = true; document.body.classList.add('still');
  const what = h.replace('__shot-', '');
  S = demoState(); S.demo = false; S.name = 'Reese';
  if (what.startsWith('fresh')) { S = defaultState(); S.name = 'Reese'; }
  if (what === 'ultra') { S.disMode = 'ultra'; }
  syncTheme();
  if (what === 'onb') { S = defaultState(); showOnboarding(); drawTabbar(); return; }
  const screen = { home: 'home', ultra: 'home', fresh: 'home', train: 'train', history: 'train', exercises: 'train', body: 'train', habits: 'habits', me: 'me', mind: 'mind', social: 'social', skills: 'skills', fuel: 'fuel', tools: 'tools', report: 'report', ranks: 'ranks', prefs: 'prefs', vault: 'vault', photos: 'photos', 'fresh-train': 'train' }[what] || 'home';
  if (what === 'history') TSEG = 'history'; else if (what === 'exercises') TSEG = 'exercises'; else if (what === 'body') TSEG = 'body'; else TSEG = 'workouts';
  CUR = screen; draw();
  const scrollTo = /-(\d+)$/.exec(what); if (scrollTo) scrollerEl().scrollTop = +scrollTo[1];
  if (what.startsWith('home') && /home-(\d+)/.test(what)) { CUR = 'home'; draw(); scrollerEl().scrollTop = +/home-(\d+)/.exec(what)[1]; }
  if (what === 'session' || what === 'focus' || what === 'rest') {
    startWorkout('dt0');
    const L = S.live; L.start = Date.now() - 23 * 60000;
    [[0, 0], [0, 1], [1, 0]].forEach(([i, si]) => ACT.sDone({ x: i, s: si }));
    PQ.length = 0; $('#toasts').innerHTML = '';
    if (what === 'focus') { L.focus = 1; L.restEnd = 0; drawSession(); }
    else if (what === 'rest') { L.focus = 1; L.restEnd = Date.now() + 74000; L.restTotal = 105; drawSession(); }
    else { L.restEnd = Date.now() + 68000; L.restTotal = 105; drawSession(); }
  }
  if (what === 'summary') {
    startWorkout('dt0'); const L = S.live; L.start = Date.now() - 58 * 60000;
    L.ex.forEach((e, i) => e.sets.forEach((s, si) => { if (i < 4) ACT.sDone({ x: i, s: si }); }));
    PQ.length = 0; $('#toasts').innerHTML = '';
    L.ex[0].sets[0].w = (S.prs.bench.wMax || 60) + 5; L.ex[0].sets[0].r = 6;
    completeWorkout(false); $('#toasts').innerHTML = '';
  }
  if (what === 'builder') { DRAFT = JSON.parse(JSON.stringify(S.templates[0])); openBuilder(); }
  if (what === 'picker') { TSEG = 'workouts'; CUR = 'train'; draw(); ACT.tplNew(); ACT.bAdd(); PICK.sel = ['bench', 'incdb']; drawPick(); }
  if (what === 'quick') ACT.quick();
  if (what === 'exinfo') ACT.exInfo({ v: 'bench' });
  if (what === 'levelup') levelUp(24);
  if (what === 'chest') { S.q.chest = 0; celebrate({ ic: 'i-chest', gold: 1, eyebrow: 'All quests complete', title: 'Chest opened', big: '+45', text: 'Bonus XP goes to your lowest attribute, Skill. Balance is forged, not found.', btn: 'Take it' }); }
  if (what === 'evo') evolution(4);
  if (what === 'tplopen') ACT.tplOpen({ v: 'dt0' });
}

/* in-page test run: #__test, results in <pre id="__out"> (run headless) */
async function selfTest() {
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m), wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    LS.del(KEY); LS.del(V1); LS.del(V1B);
    // 1. migration from a Forge 3 save
    const v3 = { v: 3.1, name: 'Reese', focus: 'sty', created: daysAgo(40), xp: { str: 900, dis: 700, mnd: 300, soc: 120, sty: 200 }, streak: { count: 9, last: daysAgo(1), best: 12 }, shields: 1, active: { [daysAgo(1)]: 1 },
      habits: [{ id: 'h1', name: 'Wake up by 6:30', nn: 1, hist: { [daysAgo(1)]: 1 }, awd: {} }, { id: 'mx', name: 'In bed on time', nn: 1, hist: {}, awd: {} }],
      workouts: [{ date: daysAgo(2), plan: 'PUSH', sets: 15, vol: 10000, xp: 85 }], meas: [{ date: daysAgo(3), weight: 180, arms: 15, chest: 40, waist: 33 }],
      photos: [], journal: [{ date: daysAgo(1), prompt: 'x', grat: ['a'], text: 'b' }], wins: [], soc: { week: '', done: {}, reps: [] }, nut: { target: 160, log: {}, water: {} },
      ach: { spark: daysAgo(30), streak7: daysAgo(10) }, disMode: 'heavy', skills: { active: ['sk_hand'], data: { sk_hand: { sess: 4 } } }, q: { date: '', ids: [], done: {}, chest: 0 }, hist: {}, title: 'The Ignited',
      set: { sound: 1, haptic: 0, bed: '22:30', bedRemind: 1 }, seen: {}, life: { workouts: 1, habits: 30, volume: 10000, journals: 1 }, lastW: { 'Bench Press': 135 } };
    const oldTotal = 900 + 700 + 300 + 120 + 200;
    LS.set(V1, JSON.stringify(v3));
    S = load();
    ok(S.v === 4 && S.name === 'Reese', 'migrated name and version');
    ok(totalXp() === oldTotal && S.xp.skl === 200 && S.focus === 'skl', 'XP carried over, Style became Skill');
    ok(overall().level === levelFromXp(oldTotal, 100, 90).level, 'level unchanged by migration (lv ' + overall().level + ')');
    ok(S.streak.count === 9 && S.shields === 1 && S.disMode === 'heavy', 'streak, shields and mode kept');
    ok(S.workouts.length === 1 && S.workouts[0].legacy && Math.abs(S.workouts[0].vol - 4535.9) < 1, 'old workout kept, volume converted to kg');
    ok(Math.abs(S.meas[0].weight - 81.65) < .05 && Math.abs(S.meas[0].arms - 38.1) < .05, 'measurements converted to kg/cm');
    ok(S.ach.spark && S.ach.streak7 && S.title === 'The Ignited', 'achievements and title kept');
    ok(Math.abs(S.legacyW.bench - 61.235) < .01, 'last bench weight seeded from Forge 3');
    ok(S.set.haptic === 0 && S.set.bed === '22:30' && S.nut.target === 160, 'settings kept');
    await finishMigration();
    ok(LS.get(V1) === null && (await IDB.get('kv', 'backup-forge3')).includes('Reese'), 'Forge 3 save moved into IndexedDB backup');
    ok(JSON.parse(LS.get(KEY)).name === 'Reese', 'new save written');
    // 2. units
    S.set.unit = 'lb';
    ok(fieldShow('w', fieldParse('w', '135')) === '135' && fieldShow('w', fieldParse('w', '137.5')) === '137.5', 'lb round trip exact');
    S.set.unit = 'kg'; ok(fieldShow('w', fieldParse('w', '62.5')) === '62.5', 'kg round trip exact'); S.set.unit = 'lb';
    ok(parseClock('130') === 90 && parseClock('45') === 45 && parseClock('2:05') === 125 && parseClock('') === null, 'clock parsing');
    // 3. screens all render
    CUR = 'home'; draw();
    for (const id of Object.keys(SCREENS)) { try { CUR = id; draw({ still: 1 }); ok($('#page').innerHTML.length > 200, 'screen renders: ' + id); } catch (e) { ok(false, 'screen ' + id + ': ' + e.message); } }
    for (const seg of ['workouts', 'exercises', 'history', 'body']) { TSEG = seg; CUR = 'train'; draw({ still: 1 }); ok($('#page').innerHTML.length > 200, 'train segment renders: ' + seg); }
    TSEG = 'workouts'; CUR = 'home'; draw();
    // 4. build a workout
    ACT.tplNew(); INP.bName('Push Day');
    PICK = null; ACT.bAdd(); ACT.pkTog({ v: 'bench' }); ACT.pkTog({ v: 'pushup' }); ACT.pkDone();
    ok(DRAFT.ex.length === 2 && DRAFT.ex[0].sets.length === 3, 'picker added 2 exercises with 3 sets');
    INP.bSet('8', { x: 0, s: 0, f: 'r' }); INP.bSet('135', { x: 0, s: 0, f: 'w' });
    ACT.bSave();
    ok(S.templates.length === 1 && S.templates[0].name === 'Push Day' && Math.abs(S.templates[0].ex[0].sets[0].w - 61.235) < .01, 'template saved with target weight');
    await wait(50);
    // 5. run it
    const xp0 = S.xp.str;
    startWorkout(S.templates[0].id); PQ.length = 0; closePopupIfOpen();
    ok(S.live && LAYER && LAYER.kind === 'session' && $('#sx-0'), 'workout opened');
    ok($('#si-0-0-w').placeholder === '135', 'target weight shown as the hint');
    ACT.sDone({ x: 0, s: 0 });
    ok(S.live.ex[0].sets[0].done && S.live.ex[0].sets[0].w > 61 && S.live.restEnd > Date.now(), 'ticking a set used the hints and started rest');
    INP.sVal('10', { x: 0, s: 1, f: 'r' }); INP.sVal('140', { x: 0, s: 1, f: 'w' }); ACT.sDone({ x: 0, s: 1 });
    INP.sVal('20', { x: 1, s: 0, f: 'r' }); ACT.sDone({ x: 1, s: 0 });
    ACT.sFinish(); ok(SHEETS.length === 1, 'finish asks about unticked sets'); ACT.sFinishOk({ v: '0' });
    const w1 = S.workouts[0];
    ok(!S.live && w1.sets === 3 && Math.abs(w1.vol - (61.235 * 8 + 63.503 * 10)) < 1, 'workout saved (3 sets, volume right)');
    ok(S.prs.bench && S.prs.bench.best > 0 && w1.prs.length === 0, 'first time sets a baseline, not a PR');
    ok(S.xp.str > xp0 && S.life.workouts === 2, 'Strength XP awarded');
    closePopupIfOpen(); PQ.length = 0; POPEN = false;
    // 6. beat it: a PR
    startWorkout(S.templates[0].id); PQ.length = 0;
    ok($('#sr-0-0 .pv').textContent.includes('135'), 'previous numbers shown');
    INP.sVal('150', { x: 0, s: 0, f: 'w' }); INP.sVal('8', { x: 0, s: 0, f: 'r' }); ACT.sDone({ x: 0, s: 0 });
    ok(S.live.ex[0].sets[0].pr === 1, 'live PR detected');
    completeWorkout(false); closePopupIfOpen(); PQ.length = 0; POPEN = false;
    ok(S.workouts[0].prs.length === 1 && S.life.prs === 1, 'PR recorded on finish');
    // 7. habits + contract + quests
    S.disMode = 'light'; const hb = S.life.habits;
    S.habits.filter(h => h.nn).forEach(h => ACT.hTog({ v: h.id }));
    ok(S.life.habits === hb + S.habits.filter(h => h.nn).length && S.day.nnb === 1, 'contract fulfilled');
    PQ.length = 0; POPEN = false; $('#pop').innerHTML = '';
    ok(dailyQuests().length === 3, '3 quests on light'); S.disMode = 'ultra'; ok(dailyQuests().length === 6, '6 quests on ultra'); S.disMode = 'light';
    // 8. backup round trip
    const txt = exportText(), before = JSON.stringify(S.xp);
    S = defaultState(); S.name = 'x';
    $('#sheets').innerHTML = ''; SHEETS.length = 0; BACKS = [];
    ACT.importOpen(); $('#imp-box').value = txt; ACT.importOk();
    ok(JSON.stringify(S.xp) === before && S.templates.length === 1 && S.workouts.length === 3, 'backup restores exactly');
    // 9. sheets and back button
    await wait(900);
    CUR = 'home'; DEPTH = 0; BACKS = []; SKIP_POP = 0; PEND = null; history.replaceState(null, '', '#home'); draw();
    go('mind'); ok(CUR === 'mind' && location.hash === '#mind', 'navigated to Mind');
    ACT.qWin && sheet('<p>test</p>'); ok(SHEETS.length === 1 && BACKS.length === 1, 'sheet opened with a back entry');
    history.back(); await wait(300);
    ok(SHEETS.length === 0 && CUR === 'mind', 'back closes the sheet first');
    history.back(); await wait(300);
    ok(CUR === 'home', 'back again returns home');
    startWorkout(S.templates[0].id); PQ.length = 0; await wait(50);
    history.back(); await wait(300);
    ok(S.live && !(LAYER && LAYER.kind === 'session') && $('.minibar'), 'back minimises the workout and keeps it running');
    ACT.sOpen(); await wait(50); ACT.sDiscardOk(); await wait(400);
    ok(!S.live && !LAYER && BACKS.length === 0, 'discard closes cleanly');
    // 10. errors
    ok(ERRORS.length === 0, 'no runtime errors' + (ERRORS.length ? ': ' + ERRORS.join(' | ') : ''));
  } catch (e) { out.push('FAIL exception: ' + (e.stack || e)); }
  const pre = document.createElement('pre'); pre.id = '__out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}
boot();

