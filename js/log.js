// ===================================================
// log.js — Log Run page
// Creates a new run, or edits one if the URL has ?id=
// ===================================================

// Get the form inputs
const form = document.getElementById('run-form');
const dateInput = document.getElementById('date');
const typeInput = document.getElementById('type');
const milesInput = document.getElementById('miles');
const timeInput = document.getElementById('time');
const effortInput = document.getElementById('effort');
const notesInput = document.getElementById('notes');
const errorText = document.getElementById('form-error');

// Default the date to today
dateInput.value = todayText();

// ---------- Edit mode: log.html?id=123 ----------
const editId = new URLSearchParams(window.location.search).get('id');

if (editId) {
  const run = getRuns().find((r) => r.id === editId);
  if (run) {
    document.getElementById('page-title').textContent = 'Edit run';
    document.getElementById('save-btn').textContent = 'Save changes';
    dateInput.value = run.date;
    typeInput.value = run.type;
    milesInput.value = run.miles;
    timeInput.value = secondsToTime(run.seconds);
    effortInput.value = run.effort;
    notesInput.value = run.notes;
  }
}

// ---------- Live updates while typing ----------
function updatePacePreview() {
  const miles = Number(milesInput.value);
  const seconds = timeToSeconds(timeInput.value);
  const pace = miles > 0 && seconds > 0 ? secondsToTime(seconds / miles) : '--';
  document.getElementById('pace-preview').textContent = pace;
}

function updateEffortLabel() {
  document.getElementById('effort-value').textContent = effortInput.value;
}

milesInput.addEventListener('input', updatePacePreview);
timeInput.addEventListener('input', updatePacePreview);
effortInput.addEventListener('input', updateEffortLabel);

updatePacePreview();
updateEffortLabel();

// ---------- Save the run ----------
form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading

  const miles = Number(milesInput.value);
  const seconds = timeToSeconds(timeInput.value);

  // Check the inputs
  if (miles <= 0) {
    errorText.textContent = 'Enter a distance greater than 0.';
    return;
  }
  if (seconds <= 0) {
    errorText.textContent = 'Enter a time like 45:30 or 1:05:00.';
    return;
  }

  // Build the run object from the form
  const run = {
    id: editId || String(Date.now()), // new runs get a unique id
    date: dateInput.value,
    type: typeInput.value,
    miles: miles,
    seconds: seconds,
    effort: Number(effortInput.value),
    notes: notesInput.value.trim(),
  };

  // Add it to the list (or replace the old one when editing)
  let runs = getRuns();
  if (editId) {
    runs = runs.map((r) => (r.id === editId ? run : r));
  } else {
    runs.push(run);
  }
  saveRuns(runs);

  // Go to the history page
  window.location.href = 'history.html';
});
