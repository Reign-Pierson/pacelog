/* Log Run: add a new run or edit an existing one (?id=...) with live pace preview */

const EFFORT_LABELS = {
  1: 'Very easy', 2: 'Very easy', 3: 'Easy', 4: 'Easy', 5: 'Moderate',
  6: 'Moderate', 7: 'Hard', 8: 'Hard', 9: 'Very hard', 10: 'All out',
};

document.addEventListener('DOMContentLoaded', () => {
  const form = $('#run-form');
  const fields = {
    date: $('#date'),
    type: $('#type'),
    distance: $('#distance'),
    duration: $('#duration'),
    effort: $('#effort'),
    notes: $('#notes'),
  };

  fields.type.append(...RUN_TYPES.map((t) => h('option', { value: t }, t)));
  fields.date.value = toISO(today());
  fields.date.max = toISO(today());

  // Edit mode
  const editId = new URLSearchParams(location.search).get('id');
  const existing = editId ? Store.getRun(editId) : null;
  if (editId && !existing) {
    $('#form-title').textContent = 'Run not found';
    form.replaceChildren(h('p', {}, 'That run doesn’t exist anymore. '), h('a', { class: 'btn btn-primary', href: 'log.html' }, 'Log a new run'));
    return;
  }
  if (existing) {
    $('#form-title').textContent = 'Edit run';
    document.title = 'Edit Run · PaceLog';
    $('#submit-btn').textContent = 'Save changes';
    fields.date.value = existing.date;
    fields.type.value = existing.type;
    fields.distance.value = existing.distance;
    fields.duration.value = formatTime(existing.duration);
    fields.effort.value = existing.effort;
    fields.notes.value = existing.notes || '';
  }

  // Everything else logged (excluding the run being edited) for the "vs average" comparison
  const others = Store.getRuns().filter((r) => r.id !== editId);
  const othersMiles = others.reduce((s, r) => s + r.distance, 0);
  const avgPace = othersMiles ? others.reduce((s, r) => s + r.duration, 0) / othersMiles : NaN;
  const gp = goalPace(Store.getGoal());

  function compare(el, pace, target) {
    el.className = '';
    if (!isFinite(pace) || !isFinite(target)) return;
    const diff = Math.round(pace - target);
    if (Math.abs(diff) < 1) {
      el.textContent = 'Right on it';
      return;
    }
    el.textContent = `${formatTime(Math.abs(diff))} ${diff < 0 ? 'faster' : 'slower'}`;
    el.className = diff < 0 ? 'faster' : 'slower';
  }

  function updatePreview() {
    const distance = parseFloat(fields.distance.value);
    const duration = parseTime(fields.duration.value);
    const pace = distance > 0 && duration > 0 ? duration / distance : NaN;

    $('#preview-pace').textContent = formatPace(pace);
    $('#preview-km').textContent = isFinite(pace) ? `${formatPace(pace / 1.609344)} /km` : '—';

    const goalEl = $('#preview-goal');
    if (isFinite(gp)) {
      goalEl.textContent = '—';
      compare(goalEl, pace, gp);
    }
    const avgEl = $('#preview-avg');
    avgEl.textContent = isFinite(avgPace) ? '—' : 'No other runs yet';
    compare(avgEl, pace, avgPace);
  }

  function updateEffort() {
    $('#effort-value').textContent = fields.effort.value;
    $('#effort-label').textContent = `· ${EFFORT_LABELS[fields.effort.value]}`;
  }

  function updateNotesCount() {
    $('#notes-count').textContent = fields.notes.value.length;
  }

  function setError(name, message) {
    const input = fields[name];
    const box = $(`[data-error-for="${name}"]`);
    input.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (box) box.textContent = message || '';
  }

  function validate() {
    let ok = true;
    const date = fields.date.value;
    if (!date) {
      setError('date', 'Pick a date.');
      ok = false;
    } else if (toDate(date) > today()) {
      setError('date', 'You can’t log a run in the future.');
      ok = false;
    } else setError('date', '');

    const distance = parseFloat(fields.distance.value);
    if (!(distance > 0) || distance > 200) {
      setError('distance', 'Enter a distance between 0.1 and 200 miles.');
      ok = false;
    } else setError('distance', '');

    const duration = parseTime(fields.duration.value);
    if (!isFinite(duration)) {
      setError('duration', 'Use mm:ss or h:mm:ss, like 52:10 or 1:45:00.');
      ok = false;
    } else if (distance > 0 && duration / distance < 180) {
      setError('duration', 'That’s faster than 3:00/mi. Double-check the time.');
      ok = false;
    } else setError('duration', '');

    return ok;
  }

  form.addEventListener('input', (e) => {
    if (e.target === fields.effort) updateEffort();
    if (e.target === fields.notes) updateNotesCount();
    if (e.target === fields.distance || e.target === fields.duration) updatePreview();
    if (e.target.classList.contains('invalid')) validate();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) {
      form.querySelector('.invalid')?.focus();
      return;
    }
    const run = {
      id: existing ? existing.id : uid(),
      date: fields.date.value,
      type: fields.type.value,
      distance: Math.round(parseFloat(fields.distance.value) * 100) / 100,
      duration: parseTime(fields.duration.value),
      effort: Number(fields.effort.value),
      notes: fields.notes.value.trim(),
      createdAt: existing ? existing.createdAt : Date.now(),
    };
    Store.saveRun(run);
    flash(existing ? 'Run updated' : 'Run saved');
    location.href = `run.html?id=${encodeURIComponent(run.id)}`;
  });

  updateEffort();
  updateNotesCount();
  updatePreview();
});
