// ===================================================
// storage.js — loaded on every page
// Saves and loads data, plus small helper functions.
// ===================================================

// ---------- Saving and loading (localStorage) ----------
// localStorage only stores text, so we use JSON to turn
// arrays/objects into text and back.

function getRuns() {
  return JSON.parse(localStorage.getItem('runs')) || [];
}

function saveRuns(runs) {
  localStorage.setItem('runs', JSON.stringify(runs));
}

function getGoal() {
  return JSON.parse(localStorage.getItem('goal'));
}

function saveGoal(goal) {
  localStorage.setItem('goal', JSON.stringify(goal));
}

// A run looks like this:
// { id: '123', date: '2026-12-01', type: 'Easy', miles: 5,
//   seconds: 2700, effort: 5, notes: 'Felt good' }

// ---------- Time helpers ----------

// "45:30" -> 2730 seconds, "1:05:00" -> 3900 seconds
function timeToSeconds(text) {
  const parts = text.split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

// 2730 -> "45:30", 3900 -> "1:05:00"
function secondsToTime(totalSeconds) {
  totalSeconds = Math.round(totalSeconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`;
  return `${minutes}:${seconds}`;
}

// Pace = time ÷ distance (seconds per mile), shown like "9:05"
function getPace(run) {
  return secondsToTime(run.seconds / run.miles);
}

// ---------- Date helpers ----------

// "2026-12-01" -> "Tue, Dec 1"
function formatDate(dateText) {
  const date = new Date(dateText + 'T00:00');
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Date object -> "2026-12-01"
function toDateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayText() {
  return toDateText(new Date());
}

// Returns the Monday of the week a date falls in, e.g. "2026-11-30"
function getWeekStart(dateText) {
  const date = new Date(dateText + 'T00:00');
  const daysSinceMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - daysSinceMonday);
  return toDateText(date);
}

// Adds days to "2026-12-01" and returns the new date text
function addDays(dateText, days) {
  const date = new Date(dateText + 'T00:00');
  date.setDate(date.getDate() + days);
  return toDateText(date);
}

// Total miles run in the week that starts on weekStart
function milesInWeek(runs, weekStart) {
  let total = 0;
  for (const run of runs) {
    if (getWeekStart(run.date) === weekStart) total += run.miles;
  }
  return total;
}

// Stops user text (like notes) from being read as HTML
function escapeHTML(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- Training plan ----------

const RACE_MILES = { '5K': 3.1, '10K': 6.2, 'Half Marathon': 13.1, 'Marathon': 26.2 };
const PEAK_MILES = { '5K': 20, '10K': 25, 'Half Marathon': 30, 'Marathon': 40 };

// Builds one row per week from the plan start until race week.
// Miles go up each week, then drop for the last 2 weeks (taper).
function buildPlan(goal) {
  const peak = PEAK_MILES[goal.distance];
  const firstWeek = getWeekStart(goal.startDate);
  const raceWeek = getWeekStart(goal.date);

  // Count the weeks
  let totalWeeks = 1;
  while (addDays(firstWeek, 7 * totalWeeks) <= raceWeek) totalWeeks++;

  const plan = [];
  for (let i = 0; i < totalWeeks; i++) {
    const weeksLeft = totalWeeks - i;
    let miles;
    let phase;

    if (weeksLeft === 1) {
      miles = peak * 0.4;
      phase = 'Race week';
    } else if (weeksLeft === 2) {
      miles = peak * 0.7;
      phase = 'Taper';
    } else {
      const buildWeeks = Math.max(1, totalWeeks - 3);
      miles = peak * (0.5 + 0.5 * Math.min(1, i / buildWeeks)); // 50% up to 100% of peak
      phase = 'Build';
    }

    plan.push({
      week: i + 1,
      start: addDays(firstWeek, 7 * i),
      miles: Math.round(miles),
      longRun: weeksLeft === 1 ? RACE_MILES[goal.distance] : Math.round(miles * 0.3),
      phase: phase,
    });
  }
  return plan;
}

// ---------- Demo data ----------

// Fills the app with 8 weeks of sample runs and a goal race
function loadDemoData() {
  const thisWeek = getWeekStart(todayText());
  const firstWeek = addDays(thisWeek, -7 * 7);
  const runs = [];
  const weekPattern = [
    { day: 1, type: 'Easy', miles: 4, pace: 600 },
    { day: 2, type: 'Tempo', miles: 5, pace: 510 },
    { day: 4, type: 'Easy', miles: 4, pace: 590 },
    { day: 6, type: 'Long', miles: 9, pace: 570 },
  ];

  for (let week = 0; week < 8; week++) {
    for (const item of weekPattern) {
      const date = addDays(firstWeek, week * 7 + item.day);
      if (date > todayText()) continue; // no runs in the future

      const miles = item.miles + (item.type === 'Long' ? week : week * 0.25);
      runs.push({
        id: date + item.type,
        date: date,
        type: item.type,
        miles: miles,
        seconds: Math.round(miles * (item.pace - week * 3)),
        effort: item.type === 'Easy' ? 4 : 7,
        notes: item.type === 'Long' ? 'Long run, kept it steady.' : '',
      });
    }
  }

  saveRuns(runs);
  saveGoal({
    name: 'Sample City Marathon',
    distance: 'Marathon',
    date: addDays(thisWeek, 7 * 10 + 6),
    goalTime: timeToSeconds('3:56:00'),
    startDate: firstWeek,
  });
}
