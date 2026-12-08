# PaceLog

**CPSC 349 – Web Front-End Application Development · Final Project**
Charles Reign Pierson (solo)

PaceLog is a marathon training tracker. You set a goal race, log your runs, follow a weekly plan, and see your progress. Built with plain **HTML, CSS and JavaScript** (no frameworks). Data is saved in the browser with `localStorage`.

## Running it

Open `index.html` in a browser (or use the VS Code **Live Server** extension). Click **Load demo data** on the Dashboard to fill every page with sample runs.

## Files

```
index.html      Dashboard        -> js/dashboard.js
log.html        Log / edit a run -> js/log.js
history.html    Run history      -> js/history.js
run.html        Run details      -> js/run.js
plan.html       Goal + plan      -> js/plan.js
progress.html   Charts           -> js/progress.js
css/styles.css  All styling
js/storage.js   Save/load data + helpers (loaded on every page)
```

## How it works

**Every page works the same way:**
1. The HTML has empty containers with an `id` (like `<tbody id="run-rows">`).
2. The page's JS file loads data with `getRuns()` / `getGoal()` from `storage.js`.
3. It builds HTML with a template string and puts it on the page with `innerHTML`.
4. It adds event listeners (`submit`, `input`, `click`) for anything interactive.

**Layout / columns** are in `css/styles.css` under "Layout":
- `.two-columns` uses CSS Grid: `grid-template-columns: 1fr 1fr` (two equal columns)
- `.stats` uses `repeat(4, 1fr)` (four boxes in a row)
- On phones (`@media (max-width: 700px)`) the columns stack into one

**Creating a run** happens in `js/log.js`: the form's `submit` listener reads the inputs, builds a `run` object, adds it to the array, calls `saveRuns()`, then goes to the history page.

**Data** is an array of run objects saved in `localStorage` as JSON:

```js
{ id: '1733600000000', date: '2026-12-01', type: 'Easy', miles: 5, seconds: 2700, effort: 5, notes: 'Felt good' }
```
