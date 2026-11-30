/* Dashboard: goal countdown, stats, this week's progress, recent runs */

function renderDashboard() {
  const runs = Store.getRuns();
  const goal = Store.getGoal();
  const plan = buildPlan(goal);
  const now = today();

  $('#today-label').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  renderHero(goal, now);
  renderStats(runs, goal, now);
  renderWeek(runs, plan, now);
  renderRecent(runs);
}

function renderHero(goal, now) {
  const hero = $('#goal-hero');
  hero.replaceChildren();

  if (!goal) {
    hero.append(
      h('div', {}, h('h2', {}, 'No goal race yet'), h('p', {}, 'Pick a race and finish time and PaceLog will build a weekly plan for you.')),
      h('a', { class: 'btn btn-primary', href: 'plan.html' }, 'Set a goal race')
    );
    return;
  }

  const dist = DISTANCES[goal.distanceKey];
  const raceDay = toDate(goal.raceDate);
  const daysLeft = daysBetween(now, raceDay);
  const subtitle = `${dist.label} · ${formatDate(goal.raceDate, { month: 'long', day: 'numeric', year: 'numeric' })} · Goal ${formatTime(goal.goalTime)} (${formatPace(goalPace(goal))} /mi)`;

  let countdown;
  if (daysLeft > 0) {
    countdown = h(
      'div',
      { class: 'countdown' },
      h('div', {}, h('strong', {}, String(Math.floor(daysLeft / 7))), h('span', {}, 'weeks')),
      h('div', {}, h('strong', {}, String(daysLeft % 7)), h('span', {}, 'days')),
      h('div', {}, h('strong', {}, String(daysLeft)), h('span', {}, 'total days'))
    );
  } else if (daysLeft === 0) {
    countdown = h('div', { class: 'countdown' }, h('div', {}, h('strong', {}, 'Race day!'), h('span', {}, 'Good luck')));
  } else {
    countdown = h('a', { class: 'btn btn-ghost', href: 'plan.html' }, 'Race is done. Set a new goal');
  }

  hero.append(h('div', {}, h('p', { class: 'eyebrow' }, 'Goal race'), h('h2', {}, goal.raceName), h('p', {}, subtitle)), countdown);
}

function renderStats(runs, goal, now) {
  const grid = $('#stat-grid');
  const totalMiles = runs.reduce((sum, r) => sum + r.distance, 0);
  const cutoff = addDays(now, -30);
  const recent = runs.filter((r) => toDate(r.date) >= cutoff);
  const recentMiles = recent.reduce((s, r) => s + r.distance, 0);
  const recentTime = recent.reduce((s, r) => s + r.duration, 0);
  const avgPace = recentMiles ? recentTime / recentMiles : NaN;
  const longest = runs.reduce((max, r) => Math.max(max, r.distance), 0);

  // Days in a row with at least one run (counting back from today or yesterday)
  const runDays = new Set(runs.map((r) => r.date));
  let streak = 0;
  let cursor = runDays.has(toISO(now)) ? now : addDays(now, -1);
  while (runDays.has(toISO(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  const gp = goalPace(goal);
  let paceSub = 'Last 30 days';
  if (isFinite(avgPace) && isFinite(gp)) {
    const diff = Math.round(avgPace - gp);
    paceSub = diff > 0 ? `${formatTime(diff)} slower than goal pace` : `${formatTime(-diff)} faster than goal pace`;
  }

  const stats = [
    { label: 'Total miles', value: totalMiles.toFixed(1), unit: 'mi', sub: `${runs.length} run${runs.length === 1 ? '' : 's'} logged` },
    { label: 'Last 30 days', value: recentMiles.toFixed(1), unit: 'mi', sub: `${recent.length} runs` },
    { label: 'Avg pace', value: formatPace(avgPace), unit: '/mi', sub: paceSub },
    { label: 'Longest run', value: longest.toFixed(1), unit: 'mi', sub: streak ? `${streak}-day streak` : 'No current streak' },
  ];

  grid.replaceChildren(
    ...stats.map((s) =>
      h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, s.label), h('div', { class: 'stat-value' }, s.value, h('small', {}, s.unit)), h('div', { class: 'stat-sub' }, s.sub))
    )
  );
}

function renderWeek(runs, plan, now) {
  const box = $('#week-summary');
  const weekStart = startOfWeek(now);
  const weekRuns = runs.filter((r) => startOfWeek(toDate(r.date)).getTime() === weekStart.getTime());
  const miles = weekRuns.reduce((s, r) => s + r.distance, 0);
  const planWeek = plan.find((w) => w.start.getTime() === weekStart.getTime());

  const children = [];
  if (planWeek) {
    const pct = Math.min(100, (miles / planWeek.miles) * 100);
    children.push(
      h('div', { class: 'week-numbers' }, h('strong', {}, miles.toFixed(1)), h('span', { class: 'muted' }, `of ${planWeek.miles} mi planned · Week ${planWeek.number} of ${plan.length}`)),
      h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('div', { class: `progress-fill${pct >= 100 ? ' done' : ''}`, style: `width:${pct}%` })),
      h(
        'dl',
        { class: 'week-detail' },
        h('div', {}, h('dt', {}, 'Long run'), h('dd', {}, `${planWeek.longRun} mi`)),
        h('div', {}, h('dt', {}, 'Key workout'), h('dd', {}, planWeek.workout))
      )
    );
  } else {
    children.push(
      h('div', { class: 'week-numbers' }, h('strong', {}, miles.toFixed(1)), h('span', { class: 'muted' }, 'miles this week')),
      h('p', { class: 'hint' }, plan.length ? 'This week is outside your plan dates.' : 'Set a goal race to get weekly targets.')
    );
  }

  // Mon–Sun dots showing which days had a run
  const ranDays = new Set(weekRuns.map((r) => r.date));
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  children.push(
    h(
      'div',
      { class: 'day-dots', 'aria-label': 'Days run this week' },
      labels.map((label, i) => {
        const day = addDays(weekStart, i);
        const iso = toISO(day);
        const cls = ['day-dot', ranDays.has(iso) ? 'ran' : '', iso === toISO(now) ? 'today' : ''].join(' ');
        return h('div', { class: cls, title: formatDate(iso) }, h('i'), label);
      })
    )
  );

  box.replaceChildren(...children);
}

function renderRecent(runs) {
  const list = $('#recent-runs');
  if (!runs.length) {
    list.replaceChildren(
      h('li', { class: 'empty-inline' }, 'No runs yet. ', h('a', { href: 'log.html', class: 'link' }, 'Log your first run'), ' or load the demo data below.')
    );
    return;
  }
  list.replaceChildren(
    ...runs.slice(0, 5).map((run) =>
      h(
        'li',
        {},
        h(
          'a',
          { href: `run.html?id=${encodeURIComponent(run.id)}` },
          h('span', { class: 'run-date' }, formatDate(run.date)),
          typeBadge(run.type),
          h('span', { class: 'run-dist' }, formatMiles(run.distance)),
          h('span', { class: 'run-pace' }, `${formatPace(paceOf(run))} /mi`)
        )
      )
    )
  );
}

document.addEventListener('DOMContentLoaded', () => {
  renderDashboard();

  $('#load-demo').addEventListener('click', async () => {
    const hasData = Store.getRuns().length || Store.getGoal();
    if (hasData) {
      const ok = await confirmDialog({
        title: 'Replace your data?',
        message: 'Loading demo data will replace your current runs and goal.',
        confirmText: 'Load demo',
      });
      if (!ok) return;
    }
    loadDemoData();
    renderDashboard();
    showToast('Demo data loaded');
  });

  $('#reset-data').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset all data?',
      message: 'This deletes every run and your goal race from this browser. It can’t be undone.',
      confirmText: 'Reset',
    });
    if (!ok) return;
    Store.clearAll();
    renderDashboard();
    showToast('All data cleared');
  });
});
