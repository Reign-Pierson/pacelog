/* Training Plan: goal race form, generated weekly plan, training paces, pace calculator */

document.addEventListener('DOMContentLoaded', () => {
  const form = $('#goal-form');
  const f = {
    name: $('#race-name'),
    distance: $('#race-distance'),
    date: $('#race-date'),
    time: $('#goal-time'),
  };
  const distanceOptions = () => Object.entries(DISTANCES).map(([key, d]) => h('option', { value: key }, d.label));
  f.distance.append(...distanceOptions());
  f.distance.value = 'marathon';
  f.date.min = toISO(addDays(today(), 7));

  /* ---------- Goal form ---------- */
  function fillForm(goal) {
    $('#goal-form-title').textContent = goal ? 'Your goal race' : 'Set your goal race';
    $('#goal-submit').textContent = goal ? 'Update plan' : 'Build my plan';
    $('#goal-clear').hidden = !goal;
    if (!goal) return;
    f.name.value = goal.raceName;
    f.distance.value = goal.distanceKey;
    f.date.value = goal.raceDate;
    f.time.value = formatTime(goal.goalTime);
  }

  function updatePaceHint() {
    const secs = parseTime(f.time.value);
    const dist = DISTANCES[f.distance.value];
    $('#goal-pace-hint').textContent = isFinite(secs) ? `That’s ${formatPace(secs / dist.miles)} /mi (${formatPace(secs / dist.miles / 1.609344)} /km) for the ${dist.label.toLowerCase()}.` : '';
  }

  function setError(key, input, message) {
    input.classList.toggle('invalid', Boolean(message));
    $(`[data-error-for="${key}"]`).textContent = message || '';
  }

  function validate() {
    let ok = true;
    if (!f.name.value.trim()) {
      setError('race-name', f.name, 'Give your race a name.');
      ok = false;
    } else setError('race-name', f.name, '');

    if (!f.date.value) {
      setError('race-date', f.date, 'Pick the race date.');
      ok = false;
    } else {
      const days = daysBetween(today(), toDate(f.date.value));
      if (days < 7) {
        setError('race-date', f.date, 'Race needs to be at least a week away.');
        ok = false;
      } else if (days > 40 * 7) {
        setError('race-date', f.date, 'Plans go up to 40 weeks out.');
        ok = false;
      } else setError('race-date', f.date, '');
    }

    const secs = parseTime(f.time.value);
    const pace = secs / DISTANCES[f.distance.value].miles;
    if (!isFinite(secs)) {
      setError('goal-time', f.time, 'Use h:mm:ss, like 3:55:00 (or mm:ss for short races).');
      ok = false;
    } else if (pace < 240 || pace > 1200) {
      setError('goal-time', f.time, 'That works out to a pace between 4:00 and 20:00 /mi only. Double-check it.');
      ok = false;
    } else setError('goal-time', f.time, '');
    return ok;
  }

  form.addEventListener('input', (e) => {
    if (e.target === f.time || e.target === f.distance) updatePaceHint();
    if (e.target.classList.contains('invalid')) validate();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;
    const existing = Store.getGoal();
    const goal = {
      raceName: f.name.value.trim(),
      distanceKey: f.distance.value,
      raceDate: f.date.value,
      goalTime: parseTime(f.time.value),
      // Keep the original start date when editing so past weeks stay in the plan
      startDate: existing && toDate(existing.startDate) <= today() ? existing.startDate : toISO(today()),
    };
    if (daysBetween(toDate(goal.startDate), toDate(goal.raceDate)) > 40 * 7) goal.startDate = toISO(today());
    Store.saveGoal(goal);
    render();
    showToast(existing ? 'Plan updated' : 'Plan created');
    $('#plan-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#goal-clear').addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Remove your goal race?', message: 'Your runs stay. Only the goal and plan are removed.', confirmText: 'Remove' });
    if (!ok) return;
    Store.clearGoal();
    form.reset();
    f.distance.value = 'marathon';
    updatePaceHint();
    render();
    showToast('Goal removed');
  });

  /* ---------- Plan table + training paces ---------- */
  function render() {
    const goal = Store.getGoal();
    fillForm(goal);
    updatePaceHint();

    const planCard = $('#plan-card');
    const pacesCard = $('#paces-card');
    planCard.hidden = !goal;
    pacesCard.hidden = !goal;
    if (!goal) return;

    const gp = goalPace(goal);
    const paces = [
      { label: 'Easy / recovery', pace: gp * 1.18, note: 'Most of your miles' },
      { label: 'Long run', pace: gp * 1.1, note: 'Steady, conversational' },
      { label: 'Tempo', pace: gp * 0.94, note: 'Comfortably hard' },
      { label: 'Intervals', pace: gp * 0.88, note: 'Short, fast repeats' },
    ];
    $('#pace-chips').replaceChildren(...paces.map((p) => h('div', { class: 'pace-chip' }, h('span', {}, p.label), h('strong', {}, `${formatPace(p.pace)} /mi`), h('span', {}, p.note))));

    const plan = buildPlan(goal);
    const logged = milesByWeek(Store.getRuns());
    const nowWeek = startOfWeek(today()).getTime();

    $('#plan-title').textContent = `${plan.length}-week plan for ${goal.raceName}`;
    const peak = Math.max(...plan.map((w) => w.miles));
    $('#plan-meta').textContent = `Peak week ${peak} mi · Goal ${formatTime(goal.goalTime)}`;

    $('#plan-rows').replaceChildren(
      ...plan.map((week) => {
        const actual = logged.get(toISO(week.start)) || 0;
        const pct = Math.min(100, (actual / week.miles) * 100);
        const t = week.start.getTime();
        const isCurrent = t === nowWeek;
        const isPast = t < nowWeek;

        let status = null;
        if (isPast) status = pct >= 90 ? h('span', { class: 'status status-done' }, '✓ Done') : h('span', { class: 'status status-missed' }, `${Math.round(pct)}% done`);
        else if (isCurrent) status = h('span', { class: 'status status-current' }, 'This week');

        const phaseBadge = week.cutback ? h('span', { class: 'badge badge-cutback' }, 'Cutback') : h('span', { class: `badge badge-${week.phase.toLowerCase()}` }, week.phase);

        return h(
          'tr',
          { class: isCurrent ? 'current' : isPast ? 'past' : '' },
          h('td', {}, h('strong', {}, `Week ${week.number}`), h('span', { class: 'plan-week-dates' }, `${formatShortDate(week.start)} – ${formatShortDate(addDays(week.start, 6))}`)),
          h('td', {}, phaseBadge),
          h('td', { class: 'num' }, `${week.miles} mi`),
          h('td', { class: 'num' }, `${week.longRun} mi`),
          h('td', {}, week.workout),
          h(
            'td',
            { class: 'logged-cell' },
            isPast || isCurrent
              ? [h('div', {}, `${actual.toFixed(1)} mi `, status), h('div', { class: 'progress' }, h('div', { class: `progress-fill${pct >= 90 ? ' done' : ''}`, style: `width:${pct}%` }))]
              : h('span', { class: 'muted' }, 'Upcoming')
          )
        );
      })
    );
  }

  /* ---------- Pace calculator ---------- */
  const calcDist = $('#calc-distance');
  const calcTime = $('#calc-time');
  calcDist.append(...distanceOptions());
  calcDist.value = 'half';

  function predict(seconds, fromMiles, toMiles) {
    return seconds * Math.pow(toMiles / fromMiles, 1.06); // Riegel formula
  }

  function renderCalc() {
    const out = $('#calc-result');
    const secs = parseTime(calcTime.value);
    const dist = DISTANCES[calcDist.value];
    if (!isFinite(secs)) {
      out.replaceChildren(h('p', { class: calcTime.value ? 'error' : 'muted' }, calcTime.value ? 'Use h:mm:ss or mm:ss.' : 'Enter a distance and time to see your pace and predicted times for other races.'));
      return;
    }
    const pace = secs / dist.miles;
    out.replaceChildren(
      h(
        'div',
        { class: 'calc-pace' },
        h('div', {}, h('span', {}, 'Per mile'), h('strong', {}, formatPace(pace))),
        h('div', {}, h('span', {}, 'Per km'), h('strong', {}, formatPace(pace / 1.609344))),
        h('div', {}, h('span', {}, 'Speed'), h('strong', {}, `${(3600 / pace).toFixed(1)} mph`))
      ),
      h(
        'table',
        { class: 'predict-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Race'), h('th', { class: 'num' }, 'Predicted time'), h('th', { class: 'num' }, 'Pace'))),
        h(
          'tbody',
          {},
          Object.entries(DISTANCES).map(([key, d]) => {
            const t = key === calcDist.value ? secs : predict(secs, dist.miles, d.miles);
            return h('tr', {}, h('td', {}, key === calcDist.value ? h('strong', {}, d.label) : d.label), h('td', { class: 'num' }, formatTime(t)), h('td', { class: 'num' }, `${formatPace(t / d.miles)} /mi`));
          })
        )
      ),
      h('p', { class: 'hint' }, 'Predictions use the Riegel formula and assume you’ve trained for the distance.')
    );
  }

  calcDist.addEventListener('input', renderCalc);
  calcTime.addEventListener('input', renderCalc);

  render();
  renderCalc();
});
