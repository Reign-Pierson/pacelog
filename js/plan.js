// ===================================================
// plan.js — Training Plan page
// Goal race form, weekly plan table and pace calculator
// ===================================================

const goalForm = document.getElementById('goal-form');
const nameInput = document.getElementById('race-name');
const distanceInput = document.getElementById('race-distance');
const dateInput = document.getElementById('race-date');
const goalTimeInput = document.getElementById('goal-time');

// ---------- Show the plan table ----------
function showPlan() {
  const goal = getGoal();
  if (!goal) return;

  // Put the saved goal back into the form
  nameInput.value = goal.name;
  distanceInput.value = goal.distance;
  dateInput.value = goal.date;
  goalTimeInput.value = secondsToTime(goal.goalTime);

  const plan = buildPlan(goal);
  const runs = getRuns();
  const thisWeek = getWeekStart(todayText());

  document.getElementById('plan-title').textContent = `${plan.length}-week plan for ${goal.name}`;
  document.getElementById('no-plan').textContent = '';

  document.getElementById('plan-rows').innerHTML = plan
    .map((week) => `
      <tr class="${week.start === thisWeek ? 'current-week' : ''}">
        <td>Week ${week.week}</td>
        <td>${formatDate(week.start)}</td>
        <td>${week.phase}</td>
        <td>${week.miles} mi</td>
        <td>${week.longRun} mi</td>
        <td>${week.start <= thisWeek ? milesInWeek(runs, week.start).toFixed(1) + ' mi' : '-'}</td>
      </tr>
    `)
    .join('');
}

// ---------- Save the goal ----------
goalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const errorText = document.getElementById('goal-error');

  if (dateInput.value <= todayText()) {
    errorText.textContent = 'The race date has to be in the future.';
    return;
  }
  if (timeToSeconds(goalTimeInput.value) <= 0) {
    errorText.textContent = 'Enter a goal time like 3:56:00.';
    return;
  }
  errorText.textContent = '';

  const oldGoal = getGoal();
  saveGoal({
    name: nameInput.value.trim(),
    distance: distanceInput.value,
    date: dateInput.value,
    goalTime: timeToSeconds(goalTimeInput.value),
    startDate: oldGoal ? oldGoal.startDate : todayText(), // plan starts the day you first set a goal
  });
  showPlan();
});

// ---------- Pace calculator ----------
function calculatePace() {
  const miles = RACE_MILES[document.getElementById('calc-distance').value];
  const seconds = timeToSeconds(document.getElementById('calc-time').value);
  document.getElementById('calc-pace').textContent = seconds > 0 ? secondsToTime(seconds / miles) : '--';
}

document.getElementById('calc-distance').addEventListener('change', calculatePace);
document.getElementById('calc-time').addEventListener('input', calculatePace);

showPlan();
