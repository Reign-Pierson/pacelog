// ===================================================
// dashboard.js — Home page
// Steps: 1) load data  2) build HTML  3) put it on the page
// ===================================================

const runs = getRuns();
const goal = getGoal();

// ---------- Goal race box ----------
const goalBox = document.getElementById('goal-box');

if (goal) {
  const daysLeft = Math.round((new Date(goal.date + 'T00:00') - new Date(todayText() + 'T00:00')) / 86400000);
  goalBox.innerHTML = `
    <h2>${escapeHTML(goal.name)}</h2>
    <p>${goal.distance} on ${formatDate(goal.date)} · Goal time ${secondsToTime(goal.goalTime)}</p>
    <p class="big-number">${daysLeft} days to go</p>
  `;
} else {
  goalBox.innerHTML = `
    <h2>No goal race yet</h2>
    <p><a href="plan.html" class="btn">Set a goal race</a></p>
  `;
}

// ---------- Stat boxes ----------
let totalMiles = 0;
let totalSeconds = 0;
for (const run of runs) {
  totalMiles += run.miles;
  totalSeconds += run.seconds;
}
const averagePace = totalMiles > 0 ? secondsToTime(totalSeconds / totalMiles) : '--';
const thisWeekMiles = milesInWeek(runs, getWeekStart(todayText()));

document.getElementById('stats').innerHTML = `
  <div class="stat"><p class="stat-label">Total miles</p><p class="stat-value">${totalMiles.toFixed(1)}</p></div>
  <div class="stat"><p class="stat-label">Runs logged</p><p class="stat-value">${runs.length}</p></div>
  <div class="stat"><p class="stat-label">Average pace</p><p class="stat-value">${averagePace}</p></div>
  <div class="stat"><p class="stat-label">This week</p><p class="stat-value">${thisWeekMiles.toFixed(1)} mi</p></div>
`;

// ---------- This week vs. the plan ----------
const thisWeekBox = document.getElementById('this-week');

if (goal) {
  const plan = buildPlan(goal);
  const week = plan.find((w) => w.start === getWeekStart(todayText()));

  if (week) {
    const percent = Math.min(100, (thisWeekMiles / week.miles) * 100);
    thisWeekBox.innerHTML = `
      <p><strong>${thisWeekMiles.toFixed(1)}</strong> of ${week.miles} miles planned (week ${week.week} of ${plan.length})</p>
      <div class="progress"><div class="progress-fill" style="width: ${percent}%"></div></div>
      <p>Long run this week: <strong>${week.longRun} mi</strong></p>
    `;
  } else {
    thisWeekBox.innerHTML = '<p class="muted">This week is outside your plan dates.</p>';
  }
} else {
  thisWeekBox.innerHTML = '<p class="muted">Set a goal race to get weekly targets.</p>';
}

// ---------- Recent runs (newest 5) ----------
const recentList = document.getElementById('recent-runs');
const newestFirst = [...runs].sort((a, b) => b.date.localeCompare(a.date));

if (runs.length === 0) {
  recentList.innerHTML = '<li class="muted">No runs yet. <a href="log.html">Log your first run</a>.</li>';
} else {
  recentList.innerHTML = newestFirst
    .slice(0, 5)
    .map((run) => `
      <li>
        <a href="run.html?id=${run.id}">${formatDate(run.date)} · ${run.type}</a>
        <span>${run.miles.toFixed(1)} mi @ ${getPace(run)}</span>
      </li>
    `)
    .join('');
}

// ---------- Demo buttons ----------
document.getElementById('demo-btn').addEventListener('click', () => {
  loadDemoData();
  location.reload(); // reload the page to show the new data
});

document.getElementById('reset-btn').addEventListener('click', () => {
  if (confirm('Delete all runs and your goal?')) {
    localStorage.clear();
    location.reload();
  }
});
