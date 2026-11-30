/* PaceLog — shared helpers used on every page:
   storage (localStorage), time/pace/date formatting, DOM building, nav, toasts. */

const DAY_MS = 24 * 60 * 60 * 1000;

const DISTANCES = {
  '5k': { label: '5K', miles: 3.107, peak: 20, longCap: 6 },
  '10k': { label: '10K', miles: 6.214, peak: 25, longCap: 9 },
  half: { label: 'Half Marathon', miles: 13.109, peak: 30, longCap: 12 },
  marathon: { label: 'Marathon', miles: 26.219, peak: 40, longCap: 20 },
};

const RUN_TYPES = ['Easy', 'Long', 'Tempo', 'Intervals', 'Recovery', 'Race'];

/* ---------- Storage ---------- */
const Store = (() => {
  const RUNS_KEY = 'pacelog.runs';
  const GOAL_KEY = 'pacelog.goal';

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error('PaceLog: could not read', key, err);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error('PaceLog: could not save', key, err);
    }
  }

  return {
    getRuns() {
      return read(RUNS_KEY, []).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    },
    getRun(id) {
      return read(RUNS_KEY, []).find((r) => r.id === id) || null;
    },
    saveRun(run) {
      const runs = read(RUNS_KEY, []);
      const i = runs.findIndex((r) => r.id === run.id);
      if (i >= 0) runs[i] = run;
      else runs.push(run);
      write(RUNS_KEY, runs);
    },
    deleteRun(id) {
      write(RUNS_KEY, read(RUNS_KEY, []).filter((r) => r.id !== id));
    },
    setRuns(runs) {
      write(RUNS_KEY, runs);
    },
    getGoal() {
      return read(GOAL_KEY, null);
    },
    saveGoal(goal) {
      write(GOAL_KEY, goal);
    },
    clearGoal() {
      localStorage.removeItem(GOAL_KEY);
    },
    clearAll() {
      localStorage.removeItem(RUNS_KEY);
      localStorage.removeItem(GOAL_KEY);
    },
  };
})();

/* ---------- Time & pace ---------- */

// "45:30" -> 2730, "1:45:30" -> 6330. Returns NaN when invalid.
function parseTime(text) {
  const parts = String(text).trim().split(':');
  if (parts.length < 2 || parts.length > 3) return NaN;
  if (!parts.every((p) => /^\d+$/.test(p))) return NaN;
  const nums = parts.map(Number);
  const [h, m, s] = nums.length === 3 ? nums : [0, nums[0], nums[1]];
  if (s >= 60 || (nums.length === 3 && m >= 60)) return NaN;
  const total = h * 3600 + m * 60 + s;
  return total > 0 ? total : NaN;
}

// 6330 -> "1:45:30", 2730 -> "45:30"
function formatTime(totalSeconds) {
  const secs = Math.round(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

// seconds per mile -> "9:05"
function formatPace(secPerMile) {
  if (!isFinite(secPerMile) || secPerMile <= 0) return '—';
  return formatTime(secPerMile);
}

function paceOf(run) {
  return run.duration / run.distance;
}

function formatMiles(miles) {
  return `${(Math.round(miles * 10) / 10).toFixed(1)} mi`;
}

/* ---------- Dates (stored as "YYYY-MM-DD", handled in local time) ---------- */
function toDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toISO(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function today() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// Weeks start on Monday
function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  return addDays(d, -offset);
}

function daysBetween(a, b) {
  return Math.round((b - a) / DAY_MS);
}

function formatDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return toDate(iso).toLocaleDateString('en-US', opts);
}

function formatShortDate(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* ---------- DOM helpers ---------- */

// h('div', { class: 'card' }, 'text', childNode) — builds elements safely (textContent, no innerHTML)
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  appendChildren(el, children);
  return el;
}

function appendChildren(el, children) {
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  appendChildren(el, children);
  return el;
}

function $(selector, root = document) {
  return root.querySelector(selector);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function typeBadge(type) {
  return h('span', { class: `badge badge-${type.toLowerCase()}` }, type);
}

/* ---------- Toasts (survive a page redirect via sessionStorage) ---------- */
function showToast(message) {
  const toast = h('div', { class: 'toast', role: 'status' }, message);
  document.body.append(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

function flash(message) {
  try {
    sessionStorage.setItem('pacelog.flash', message);
  } catch {}
}

function showFlash() {
  try {
    const msg = sessionStorage.getItem('pacelog.flash');
    if (msg) {
      sessionStorage.removeItem('pacelog.flash');
      showToast(msg);
    }
  } catch {}
}

/* ---------- Confirm dialog (custom modal instead of window.confirm) ---------- */
function confirmDialog({ title, message, confirmText = 'Delete' }) {
  return new Promise((resolve) => {
    const close = (result) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    const confirmBtn = h('button', { class: 'btn btn-danger', onclick: () => close(true) }, confirmText);
    const overlay = h(
      'div',
      { class: 'modal-overlay', onclick: (e) => e.target === overlay && close(false) },
      h(
        'div',
        { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' },
        h('h2', { id: 'modal-title' }, title),
        h('p', {}, message),
        h(
          'div',
          { class: 'modal-actions' },
          h('button', { class: 'btn btn-ghost', onclick: () => close(false) }, 'Cancel'),
          confirmBtn
        )
      )
    );
    document.body.append(overlay);
    document.addEventListener('keydown', onKey);
    confirmBtn.focus();
  });
}

/* ---------- Training plan (shared by Dashboard, Plan and Progress) ---------- */
function buildPlan(goal) {
  if (!goal) return [];
  const dist = DISTANCES[goal.distanceKey];
  const start = startOfWeek(toDate(goal.startDate));
  const raceWeek = startOfWeek(toDate(goal.raceDate));
  const totalWeeks = Math.round(daysBetween(start, raceWeek) / 7) + 1;
  if (totalWeeks < 1) return [];

  const taper = totalWeeks >= 10 ? 3 : totalWeeks >= 6 ? 2 : 1;
  const buildWeeks = totalWeeks - taper;
  const taperFactors = { 3: [0.75, 0.55, 0.35], 2: [0.65, 0.35], 1: [0.35] }[taper];
  const workouts = ['Tempo run', 'Intervals', 'Goal-pace run', 'Hill repeats'];
  const weeks = [];

  for (let i = 0; i < totalWeeks; i++) {
    const isRace = i === totalWeeks - 1;
    let miles;
    let phase;
    let cutback = false;
    let workout;

    if (i < buildWeeks) {
      const t = buildWeeks <= 1 ? 1 : i / (buildWeeks - 1);
      miles = dist.peak * (0.55 + 0.45 * t);
      cutback = (i + 1) % 4 === 0 && i !== buildWeeks - 1;
      if (cutback) miles *= 0.8;
      phase = 'Build';
      workout = cutback ? 'Easy week + strides' : workouts[i % workouts.length];
    } else {
      miles = dist.peak * taperFactors[i - buildWeeks];
      phase = isRace ? 'Race' : 'Taper';
      workout = isRace ? `Race day: ${dist.label}` : 'Short tempo';
    }

    miles = Math.round(miles);
    const longRun = isRace
      ? Math.round(dist.miles * 10) / 10
      : Math.min(Math.round(miles * 0.33), dist.longCap);
    if (isRace) miles = Math.round(miles + dist.miles);

    weeks.push({ number: i + 1, start: addDays(start, 7 * i), miles, longRun, workout, phase, cutback, isRace });
  }
  return weeks;
}

function milesByWeek(runs) {
  const map = new Map();
  for (const run of runs) {
    const key = toISO(startOfWeek(toDate(run.date)));
    map.set(key, (map.get(key) || 0) + run.distance);
  }
  return map;
}

function goalPace(goal) {
  return goal ? goal.goalTime / DISTANCES[goal.distanceKey].miles : NaN;
}

/* ---------- Demo data so the app has something to show ---------- */
function loadDemoData() {
  const now = today();
  const thisWeek = startOfWeek(now);
  const startDate = addDays(thisWeek, -7 * 8);
  const goal = {
    raceName: 'Sample City Marathon',
    distanceKey: 'marathon',
    raceDate: toISO(addDays(thisWeek, 7 * 10 + 6)),
    goalTime: 3 * 3600 + 55 * 60 + 58, // ~9:00 /mi
    startDate: toISO(startDate),
  };

  const runs = [];
  const notesPool = [
    'Felt smooth the whole way.',
    'Legs were heavy from yesterday.',
    'Windy on the way back.',
    'Negative split, strong finish.',
    'Hot out, took it easy.',
    '',
    '',
  ];
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

  for (let w = 0; w <= 8; w++) {
    const weekStart = addDays(startDate, 7 * w);
    const growth = w * 0.6;
    const week = [
      { day: 1, type: 'Easy', miles: 4 + growth * 0.3, pace: 600 },
      { day: 2, type: w % 2 ? 'Intervals' : 'Tempo', miles: 5 + growth * 0.3, pace: 510 },
      { day: 3, type: 'Recovery', miles: 3, pace: 640 },
      { day: 5, type: 'Easy', miles: 4 + growth * 0.4, pace: 595 },
      { day: 6, type: 'Long', miles: 9 + growth * 1.1, pace: 575 },
    ];
    week.forEach((r, idx) => {
      const date = addDays(weekStart, r.day);
      if (date > now) return;
      if ((w * 5 + idx) % 11 === 4) return; // the odd skipped day
      const distance = Math.round((r.miles + (rand() - 0.5)) * 100) / 100;
      const pace = r.pace - w * 2 + (rand() - 0.5) * 30;
      runs.push({
        id: uid() + w + r.day,
        date: toISO(date),
        type: r.type,
        distance,
        duration: Math.round(distance * pace),
        effort: r.type === 'Long' || r.type === 'Intervals' ? 7 : r.type === 'Tempo' ? 8 : 4,
        notes: notesPool[Math.floor(rand() * notesPool.length)],
        createdAt: date.getTime(),
      });
    });
  }

  Store.setRuns(runs);
  Store.saveGoal(goal);
}

/* ---------- Page chrome ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  document.querySelectorAll('.nav-links a').forEach((link) => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
  });

  const toggle = $('.nav-toggle');
  const links = $('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  showFlash();
});
