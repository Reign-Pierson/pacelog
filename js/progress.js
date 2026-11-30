/* Progress: weekly mileage chart, pace trend chart, type breakdown, personal bests (SVG built with DOM APIs) */

const tip = { el: null };

function showTip(e, text) {
  if (!tip.el) {
    tip.el = h('div', { class: 'chart-tip', role: 'tooltip' });
    document.body.append(tip.el);
  }
  tip.el.textContent = text;
  tip.el.style.left = `${e.clientX}px`;
  tip.el.style.top = `${e.clientY}px`;
  tip.el.hidden = false;
}

function hideTip() {
  if (tip.el) tip.el.hidden = true;
}

function attachTip(node, text) {
  node.addEventListener('mousemove', (e) => showTip(e, text));
  node.addEventListener('mouseleave', hideTip);
  node.append(svg('title', {}, text)); // also readable by screen readers
}

function niceMax(value, step) {
  return Math.max(step, Math.ceil(value / step) * step);
}

function mileageChart(weeks, targets) {
  const W = 760, H = 260, pad = { t: 20, r: 10, b: 34, l: 40 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const maxVal = niceMax(Math.max(...weeks.map((w) => w.miles), ...targets.filter(Boolean), 1), 10);
  const y = (v) => pad.t + innerH - (v / maxVal) * innerH;
  const slot = innerW / weeks.length;
  const barW = Math.min(38, slot * 0.62);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Weekly mileage bar chart' });

  for (let v = 0; v <= maxVal; v += maxVal / 4) {
    root.append(svg('line', { class: 'grid-line', x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) }), svg('text', { class: 'axis-label', x: pad.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(Math.round(v))));
  }

  const nowWeek = startOfWeek(today()).getTime();
  const labelEvery = weeks.length > 14 ? 3 : weeks.length > 9 ? 2 : 1;

  weeks.forEach((w, i) => {
    const cx = pad.l + slot * i + slot / 2;
    const top = y(w.miles);
    const isCurrent = w.start.getTime() === nowWeek;
    const bar = svg('rect', { class: `bar${isCurrent ? ' current' : ''}`, x: cx - barW / 2, y: top, width: barW, height: Math.max(0, pad.t + innerH - top), rx: 5 });
    const target = targets[i];
    attachTip(bar, `Week of ${formatShortDate(w.start)}: ${w.miles.toFixed(1)} mi${target ? ` (plan ${target} mi)` : ''}${isCurrent ? ' · in progress' : ''}`);
    root.append(bar);

    if (w.miles > 0 && slot > 34) root.append(svg('text', { class: 'value-label', x: cx, y: top - 6, 'text-anchor': 'middle' }, w.miles.toFixed(0)));
    if (target) root.append(svg('line', { class: 'target', x1: cx - barW / 2 - 4, x2: cx + barW / 2 + 4, y1: y(target), y2: y(target) }));
    if (i % labelEvery === 0) root.append(svg('text', { class: 'axis-label', x: cx, y: H - 12, 'text-anchor': 'middle' }, formatShortDate(w.start)));
  });
  return root;
}

function paceChart(runs, gp) {
  const W = 520, H = 260, pad = { t: 16, r: 14, b: 34, l: 48 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const paces = runs.map(paceOf);
  const all = isFinite(gp) ? [...paces, gp] : paces;
  const range = Math.max(...all) - Math.min(...all);
  const step = range > 240 ? 60 : 30; // gridlines on whole 30s or 60s
  const lo = Math.floor((Math.min(...all) - 10) / step) * step;
  const hi = Math.ceil((Math.max(...all) + 10) / step) * step;
  const first = toDate(runs[0].date).getTime();
  const last = toDate(runs[runs.length - 1].date).getTime();
  const span = Math.max(1, last - first);
  const x = (iso) => pad.l + ((toDate(iso).getTime() - first) / span) * innerW;
  // Faster (smaller) pace sits higher on the chart
  const y = (p) => pad.t + ((p - lo) / (hi - lo)) * innerH;

  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Pace trend line chart' });
  for (let v = lo; v <= hi; v += step) {
    root.append(svg('line', { class: 'grid-line', x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) }), svg('text', { class: 'axis-label', x: pad.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, formatPace(v)));
  }
  if (isFinite(gp)) root.append(svg('line', { class: 'goal-line', x1: pad.l, x2: W - pad.r, y1: y(gp), y2: y(gp) }));

  // 3-run rolling average keeps the line readable
  const smooth = paces.map((_, i) => {
    const slice = paces.slice(Math.max(0, i - 2), i + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
  const d = runs.map((r, i) => `${i ? 'L' : 'M'}${x(r.date).toFixed(1)},${y(smooth[i]).toFixed(1)}`).join(' ');
  root.append(svg('path', { class: 'pace-line', d }));

  runs.forEach((r, i) => {
    const dot = svg('circle', { class: 'pace-dot', cx: x(r.date), cy: y(paces[i]), r: 3.5 });
    attachTip(dot, `${formatDate(r.date)} · ${r.type} · ${formatMiles(r.distance)} @ ${formatPace(paces[i])} /mi`);
    root.append(dot);
  });

  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const t = new Date(first + (span * i) / ticks);
    root.append(svg('text', { class: 'axis-label', x: pad.l + (innerW * i) / ticks, y: H - 12, 'text-anchor': i === 0 ? 'start' : i === ticks ? 'end' : 'middle' }, formatShortDate(t)));
  }
  return root;
}

function render() {
  const allRuns = Store.getRuns();
  const goal = Store.getGoal();
  const weeksBack = Number($('#range').value);
  const empty = $('#progress-empty');
  const content = $('#progress-content');

  if (!allRuns.length) {
    empty.hidden = false;
    content.hidden = true;
    empty.replaceChildren(h('h3', {}, 'Nothing to chart yet'), h('p', {}, 'Log a few runs and your mileage and pace trends will show up here.'), h('a', { class: 'btn btn-primary', href: 'log.html' }, 'Log a run'));
    return;
  }
  empty.hidden = true;
  content.hidden = false;

  const thisWeek = startOfWeek(today());
  const rangeStart = addDays(thisWeek, -7 * (weeksBack - 1));
  const runs = allRuns.filter((r) => toDate(r.date) >= rangeStart).sort((a, b) => a.date.localeCompare(b.date));
  const byWeek = milesByWeek(runs);
  const weeks = Array.from({ length: weeksBack }, (_, i) => {
    const start = addDays(rangeStart, 7 * i);
    return { start, miles: byWeek.get(toISO(start)) || 0 };
  });

  const plan = buildPlan(goal);
  const planMap = new Map(plan.map((w) => [toISO(w.start), w.miles]));
  const targets = weeks.map((w) => planMap.get(toISO(w.start)) || null);
  $('#legend-target').hidden = !targets.some(Boolean);
  $('#legend-goal').hidden = !goal;

  /* Personal bests (all time) */
  const longest = allRuns.reduce((a, b) => (b.distance > a.distance ? b : a));
  const paceEligible = allRuns.filter((r) => r.distance >= 3);
  const fastest = paceEligible.length ? paceEligible.reduce((a, b) => (paceOf(b) < paceOf(a) ? b : a)) : null;
  const allWeeks = [...milesByWeek(allRuns).entries()];
  const [bigWeekKey, bigWeekMiles] = allWeeks.reduce((a, b) => (b[1] > a[1] ? b : a));
  const rangeMiles = runs.reduce((s, r) => s + r.distance, 0);

  const pb = (label, value, unit, sub, href) =>
    h(href ? 'a' : 'div', { class: 'stat', href, style: href ? 'text-decoration:none' : null }, h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value' }, value, h('small', {}, unit)), h('div', { class: 'stat-sub' }, sub));

  $('#pb-grid').replaceChildren(
    pb(`Last ${weeksBack} weeks`, rangeMiles.toFixed(1), 'mi', `${runs.length} runs · ${(rangeMiles / weeksBack).toFixed(1)} mi/week avg`),
    pb('Longest run', longest.distance.toFixed(1), 'mi', formatDate(longest.date), `run.html?id=${encodeURIComponent(longest.id)}`),
    fastest ? pb('Fastest pace (3+ mi)', formatPace(paceOf(fastest)), '/mi', `${formatMiles(fastest.distance)} · ${formatDate(fastest.date)}`, `run.html?id=${encodeURIComponent(fastest.id)}`) : pb('Fastest pace (3+ mi)', '—', '', 'No runs of 3+ miles yet'),
    pb('Biggest week', bigWeekMiles.toFixed(1), 'mi', `Week of ${formatShortDate(toDate(bigWeekKey))}`)
  );

  $('#mileage-chart').replaceChildren(mileageChart(weeks, targets));

  const paceBox = $('#pace-chart');
  if (runs.length >= 2) paceBox.replaceChildren(paceChart(runs, goalPace(goal)));
  else paceBox.replaceChildren(h('p', { class: 'empty-inline' }, 'Log at least 2 runs in this range to see a trend.'));

  /* Miles by type */
  const typeMiles = RUN_TYPES.map((t) => ({ type: t, miles: runs.filter((r) => r.type === t).reduce((s, r) => s + r.distance, 0) })).filter((t) => t.miles > 0).sort((a, b) => b.miles - a.miles);
  const maxType = Math.max(...typeMiles.map((t) => t.miles), 1);
  $('#type-breakdown').replaceChildren(
    ...(typeMiles.length
      ? typeMiles.map((t) =>
          h(
            'div',
            { class: 'type-bar-row' },
            typeBadge(t.type),
            h('div', { class: 'type-bar-track' }, h('div', { class: 'type-bar-fill', style: `width:${(t.miles / maxType) * 100}%` })),
            h('span', { class: 'num' }, `${Math.round((t.miles / rangeMiles) * 100)}%`)
          )
        )
      : [h('p', { class: 'empty-inline' }, 'No runs in this range.')])
  );
}

document.addEventListener('DOMContentLoaded', () => {
  const range = $('#range');
  const saved = new URLSearchParams(location.search).get('weeks');
  if (saved && [...range.options].some((o) => o.value === saved)) range.value = saved;
  range.addEventListener('input', () => {
    history.replaceState(null, '', `?weeks=${range.value}`);
    render();
  });
  render();
});
