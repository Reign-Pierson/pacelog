// ===================================================
// history.js — Run History page
// Shows every run in a table, with search, filter and delete
// ===================================================

const searchInput = document.getElementById('search');
const typeFilter = document.getElementById('type-filter');
const tableBody = document.getElementById('run-rows');

function showRuns() {
  // 1) Start with all runs, newest first
  let runs = getRuns().sort((a, b) => b.date.localeCompare(a.date));

  // 2) Apply the type filter
  if (typeFilter.value !== 'All') {
    runs = runs.filter((run) => run.type === typeFilter.value);
  }

  // 3) Apply the search box (matches notes or type)
  const search = searchInput.value.toLowerCase();
  if (search) {
    runs = runs.filter((run) => run.notes.toLowerCase().includes(search) || run.type.toLowerCase().includes(search));
  }

  // 4) Build one table row per run
  tableBody.innerHTML = runs
    .map((run) => `
      <tr>
        <td><a href="run.html?id=${run.id}">${formatDate(run.date)}</a></td>
        <td>${run.type}</td>
        <td>${run.miles.toFixed(2)}</td>
        <td>${secondsToTime(run.seconds)}</td>
        <td>${getPace(run)} /mi</td>
        <td>
          <a class="btn btn-small btn-outline" href="log.html?id=${run.id}">Edit</a>
          <button class="btn btn-small btn-outline delete-btn" data-id="${run.id}">Delete</button>
        </td>
      </tr>
    `)
    .join('');

  // 5) Summary and empty message
  const totalMiles = runs.reduce((sum, run) => sum + run.miles, 0);
  document.getElementById('summary').textContent = `${runs.length} runs · ${totalMiles.toFixed(1)} miles`;
  document.getElementById('no-runs').textContent = runs.length === 0 ? 'No runs to show.' : '';

  // 6) Hook up the delete buttons we just created
  document.querySelectorAll('.delete-btn').forEach((button) => {
    button.addEventListener('click', () => deleteRun(button.dataset.id));
  });
}

function deleteRun(id) {
  if (!confirm('Delete this run?')) return;
  const runs = getRuns().filter((run) => run.id !== id); // keep every run except this one
  saveRuns(runs);
  showRuns(); // redraw the table
}

// Redraw whenever the search or filter changes
searchInput.addEventListener('input', showRuns);
typeFilter.addEventListener('change', showRuns);

showRuns();
