/* Run History: search, filter, sort and delete runs */

function effortPips(effort) {
  return h('span', { class: 'effort-pips', title: `Effort ${effort}/10`, 'aria-label': `Effort ${effort} of 10` }, Array.from({ length: 10 }, (_, i) => h('i', { class: i < effort ? 'on' : '' })));
}

document.addEventListener('DOMContentLoaded', () => {
  const search = $('#search');
  const typeFilter = $('#filter-type');
  const sort = $('#sort');
  const rows = $('#run-rows');
  const empty = $('#history-empty');

  typeFilter.append(...RUN_TYPES.map((t) => h('option', { value: t }, t)));

  // Keep filters in the URL so refresh/back keeps them
  const params = new URLSearchParams(location.search);
  if (params.get('q')) search.value = params.get('q');
  if (params.get('type')) typeFilter.value = params.get('type');
  if (params.get('sort')) sort.value = params.get('sort');

  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    oldest: (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt,
    longest: (a, b) => b.distance - a.distance,
    fastest: (a, b) => paceOf(a) - paceOf(b),
  };

  function render() {
    const all = Store.getRuns();
    const q = search.value.trim().toLowerCase();
    const type = typeFilter.value;

    const runs = all
      .filter((r) => type === 'all' || r.type === type)
      .filter((r) => !q || r.notes.toLowerCase().includes(q) || r.type.toLowerCase().includes(q) || formatDate(r.date).toLowerCase().includes(q))
      .sort(sorters[sort.value] || sorters.newest);

    const miles = runs.reduce((s, r) => s + r.distance, 0);
    $('#history-summary').textContent = runs.length === all.length ? `${all.length} runs · ${miles.toFixed(1)} mi total` : `Showing ${runs.length} of ${all.length} runs · ${miles.toFixed(1)} mi`;

    rows.replaceChildren(
      ...runs.map((run) => {
        const link = `run.html?id=${encodeURIComponent(run.id)}`;
        return h(
          'tr',
          { dataset: { id: run.id } },
          h('td', {}, h('a', { class: 'row-link', href: link }, formatDate(run.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }))),
          h('td', {}, typeBadge(run.type)),
          h('td', { class: 'num' }, formatMiles(run.distance)),
          h('td', { class: 'num' }, formatTime(run.duration)),
          h('td', { class: 'num' }, `${formatPace(paceOf(run))} /mi`),
          h('td', { class: 'num' }, effortPips(run.effort)),
          h(
            'td',
            {},
            h(
              'div',
              { class: 'actions' },
              h('a', { class: 'icon-btn', href: link }, 'View'),
              h('a', { class: 'icon-btn', href: `log.html?id=${encodeURIComponent(run.id)}` }, 'Edit'),
              h('button', { class: 'icon-btn danger-text', type: 'button', dataset: { action: 'delete', id: run.id } }, 'Delete')
            )
          )
        );
      })
    );

    rows.closest('table').hidden = runs.length === 0;
    empty.hidden = runs.length !== 0;
    if (!runs.length) {
      empty.replaceChildren(
        all.length
          ? h('div', {}, h('h3', {}, 'No runs match'), h('p', {}, 'Try a different search or filter.'), h('button', { class: 'btn btn-ghost', type: 'button', onclick: clearFilters }, 'Clear filters'))
          : h('div', {}, h('h3', {}, 'No runs yet'), h('p', {}, 'Your logged runs will show up here.'), h('a', { class: 'btn btn-primary', href: 'log.html' }, 'Log your first run'))
      );
    }
  }

  function syncURL() {
    const p = new URLSearchParams();
    if (search.value.trim()) p.set('q', search.value.trim());
    if (typeFilter.value !== 'all') p.set('type', typeFilter.value);
    if (sort.value !== 'newest') p.set('sort', sort.value);
    const qs = p.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }

  function clearFilters() {
    search.value = '';
    typeFilter.value = 'all';
    sort.value = 'newest';
    syncURL();
    render();
  }

  [search, typeFilter, sort].forEach((el) =>
    el.addEventListener('input', () => {
      syncURL();
      render();
    })
  );

  // One listener on the table body handles every delete button (event delegation)
  rows.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action="delete"]');
    if (!btn) return;
    const run = Store.getRun(btn.dataset.id);
    if (!run) return;
    const ok = await confirmDialog({
      title: 'Delete this run?',
      message: `${run.type} run on ${formatDate(run.date)}, ${formatMiles(run.distance)}. This can’t be undone.`,
    });
    if (!ok) return;
    Store.deleteRun(run.id);
    render();
    showToast('Run deleted');
  });

  render();
});
