// ===================================================
// progress.js — Progress page
// Stats plus two simple bar charts made out of divs
// ===================================================

const runs = getRuns();

// ---------- Stat boxes ----------
let longest = 0;
let fastest = Infinity; // seconds per mile
let totalMiles = 0;

for (const run of runs) {
  totalMiles += run.miles;
  if (run.miles > longest) longest = run.miles;
  const pace = run.seconds / run.miles;
  if (pace < fastest) fastest = pace;
}

document.getElementById('stats').innerHTML = `
  <div class="stat"><p class="stat-label">Total miles</p><p class="stat-value">${totalMiles.toFixed(1)}</p></div>
  <div class="stat"><p class="stat-label">Runs</p><p class="stat-value">${runs.length}</p></div>
  <div class="stat"><p class="stat-label">Longest run</p><p class="stat-value">${longest.toFixed(1)} mi</p></div>
  <div class="stat"><p class="stat-label">Fastest pace</p><p class="stat-value">${runs.length ? secondsToTime(fastest) : '--'}</p></div>
`;

// ---------- Weekly mileage chart (last 8 weeks) ----------
const thisWeek = getWeekStart(todayText());
const weeks = [];
for (let i = 7; i >= 0; i--) {
  const start = addDays(thisWeek, -7 * i);
  weeks.push({ start: start, miles: milesInWeek(runs, start) });
}

// The biggest week gets the tallest bar; every other bar is a percent of it
const biggestWeek = Math.max(...weeks.map((w) => w.miles), 1);

document.getElementById('weekly-chart').innerHTML = weeks
  .map((week) => `
    <div class="bar-column">
      <strong>${week.miles.toFixed(0)}</strong>
      <div class="bar" style="height: ${(week.miles / biggestWeek) * 80}%"></div>
      <span class="muted">${formatDate(week.start).slice(5)}</span>
    </div>
  `)
  .join('');

// ---------- Miles by run type ----------
const milesByType = {};
for (const run of runs) {
  milesByType[run.type] = (milesByType[run.type] || 0) + run.miles;
}

const biggestType = Math.max(...Object.values(milesByType), 1);

document.getElementById('type-chart').innerHTML =
  Object.entries(milesByType)
    .map(([type, miles]) => `
      <div class="type-row">
        <span>${type}</span>
        <div class="type-bar" style="width: ${(miles / biggestType) * 100}%"></div>
        <span>${miles.toFixed(1)} mi</span>
      </div>
    `)
    .join('') || '<p class="muted">No runs yet.</p>';
