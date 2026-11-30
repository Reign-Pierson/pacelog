/* Run Details: one run's stats compared to the runner's averages and goal */

document.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(location.search).get('id');
  const run = id ? Store.getRun(id) : null;
  const container = $('#run-details');

  if (!run) {
    $('#run-title').textContent = 'Run not found';
    container.replaceChildren(
      h('div', { class: 'card empty' }, h('h3', {}, 'We couldn’t find that run'), h('p', {}, 'It may have been deleted.'), h('a', { class: 'btn btn-primary', href: 'history.html' }, 'Back to history'))
    );
    return;
  }

  const pace = paceOf(run);
  const goal = Store.getGoal();
  const all = Store.getRuns();
  const sameType = all.filter((r) => r.type === run.type && r.id !== run.id);

  $('#run-title').textContent = `${run.type} run · ${formatDate(run.date)}`;
  document.title = `${run.type} run, ${formatDate(run.date)} · PaceLog`;

  $('#run-actions').append(
    h('a', { class: 'btn btn-ghost', href: `log.html?id=${encodeURIComponent(run.id)}` }, 'Edit'),
    h(
      'button',
      {
        class: 'btn btn-ghost danger-text',
        type: 'button',
        onclick: async () => {
          const ok = await confirmDialog({ title: 'Delete this run?', message: 'This can’t be undone.' });
          if (!ok) return;
          Store.deleteRun(run.id);
          flash('Run deleted');
          location.href = 'history.html';
        },
      },
      'Delete'
    )
  );

  const stat = (label, value, unit, sub) =>
    h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value' }, value, unit ? h('small', {}, unit) : null), sub ? h('div', { class: 'stat-sub' }, sub) : null);

  const effortMeter = h('div', { class: 'effort-meter' }, Array.from({ length: 10 }, (_, i) => h('i', { class: i < run.effort ? 'on' : '' })));

  const grid = h(
    'section',
    { class: 'detail-grid' },
    stat('Distance', run.distance.toFixed(2), 'mi', `${(run.distance * 1.609344).toFixed(2)} km`),
    stat('Time', formatTime(run.duration), null, formatDate(run.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })),
    stat('Pace', formatPace(pace), '/mi', `${formatPace(pace / 1.609344)} /km`),
    h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Effort'), h('div', { class: 'stat-value' }, String(run.effort), h('small', {}, '/10')), effortMeter)
  );

  // Comparisons
  function diffText(target) {
    const diff = Math.round(pace - target);
    if (Math.abs(diff) < 1) return h('strong', {}, 'Same pace');
    return h('strong', { class: diff < 0 ? 'faster' : 'slower' }, `${formatTime(Math.abs(diff))} /mi ${diff < 0 ? 'faster' : 'slower'}`);
  }
  const items = [];
  if (goal) items.push(h('li', {}, h('span', {}, `vs. goal pace (${formatPace(goalPace(goal))})`), diffText(goalPace(goal))));
  if (sameType.length) {
    const miles = sameType.reduce((s, r) => s + r.distance, 0);
    const avg = sameType.reduce((s, r) => s + r.duration, 0) / miles;
    items.push(h('li', {}, h('span', {}, `vs. your other ${run.type.toLowerCase()} runs (${formatPace(avg)})`), diffText(avg)));
    const rank = [...sameType, run].sort((a, b) => b.distance - a.distance).findIndex((r) => r.id === run.id) + 1;
    items.push(h('li', {}, h('span', {}, `Distance rank among ${sameType.length + 1} ${run.type.toLowerCase()} runs`), h('strong', {}, `#${rank}`)));
  }
  const weekMiles = milesByWeek(all).get(toISO(startOfWeek(toDate(run.date)))) || 0;
  items.push(h('li', {}, h('span', {}, 'Share of that week’s mileage'), h('strong', {}, `${Math.round((run.distance / weekMiles) * 100)}% of ${weekMiles.toFixed(1)} mi`)));

  container.replaceChildren(
    grid,
    h(
      'div',
      { class: 'grid-2' },
      h('section', { class: 'card' }, h('h2', {}, 'Notes'), run.notes ? h('p', { class: 'notes-text' }, run.notes) : h('p', { class: 'muted' }, 'No notes for this run.'), h('p', { class: 'hint' }, 'Type: ', typeBadge(run.type))),
      h('section', { class: 'card' }, h('h2', {}, 'How it compares'), h('ul', { class: 'compare-list' }, items))
    )
  );
});
