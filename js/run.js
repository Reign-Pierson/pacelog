// ===================================================
// run.js — Run Details page (run.html?id=123)
// Finds one run and fills in the page
// ===================================================

const id = new URLSearchParams(window.location.search).get('id');
const run = getRuns().find((r) => r.id === id);

if (run) {
  document.getElementById('run-title').textContent = `${run.type} run · ${formatDate(run.date)}`;
  document.getElementById('run-miles').textContent = `${run.miles.toFixed(2)} mi`;
  document.getElementById('run-time').textContent = secondsToTime(run.seconds);
  document.getElementById('run-pace').textContent = `${getPace(run)} /mi`;
  document.getElementById('run-effort').textContent = `${run.effort}/10`;
  document.getElementById('run-notes').textContent = run.notes || 'No notes.';
  document.getElementById('edit-link').href = `log.html?id=${run.id}`;

  document.getElementById('delete-btn').addEventListener('click', () => {
    if (confirm('Delete this run?')) {
      saveRuns(getRuns().filter((r) => r.id !== run.id));
      window.location.href = 'history.html';
    }
  });
} else {
  document.getElementById('run-title').textContent = 'Run not found';
  document.querySelector('main').innerHTML += '<p><a href="history.html">Back to history</a></p>';
}
