# PaceLog

**CPSC 349 – Web Front-End Application Development · Final Project**
Charles Reign Pierson (solo)

PaceLog is a marathon / race training tracker. Runners set a goal race, log their runs, follow a generated weekly training plan, and track progress with charts. It's built with plain **HTML, CSS and JavaScript** (DOM programming, no frameworks or libraries). Data is saved in the browser with `localStorage`.

## Milestone #2 – JavaScript & DOM Programming

All dynamic behavior is done with vanilla JavaScript and the DOM API:

| Page | File | Dynamic behavior |
|---|---|---|
| Dashboard | `index.html` / `js/dashboard.js` | Race countdown, stats (total miles, 30-day miles, avg pace vs goal, longest run, streak), this week's progress vs plan, recent runs, load demo data / reset |
| Log Run | `log.html` / `js/log.js` | Add **and edit** runs (`?id=`), live pace preview (per mi / km, vs goal, vs average), effort slider label, notes character counter, inline form validation |
| Run History | `history.html` / `js/history.js` | Live search, filter by run type, sort (newest, oldest, longest, fastest), delete with a confirm modal (event delegation), filters kept in the URL |
| Run Details | `run.html` / `js/run.js` | Stats for one run, effort meter, comparisons vs goal pace and other runs of the same type, edit / delete |
| Training Plan | `plan.html` / `js/plan.js` | Goal race form with validation, auto-generated weekly plan (build / cutback / taper / race weeks), logged miles per week with status, training paces, pace calculator with race-time predictions (Riegel formula) |
| Progress | `progress.html` / `js/progress.js` | Weekly mileage bar chart with plan targets, pace trend line chart vs goal pace (SVG built with `createElementNS`), hover tooltips, miles by run type, personal bests, 8/12/24-week range |

Shared code lives in `js/common.js`: `localStorage` data layer, time/pace/date helpers, a small `h()` helper that builds elements with `createElement` + `textContent` (no `innerHTML` with user data), toast notifications, a custom confirm modal, the plan generator and the mobile nav toggle.

## Running it

No build step. Either:

- Open `index.html` in a browser, or
- Serve the folder: `npx serve .` or `python3 -m http.server`, then go to `http://localhost:8000`

Click **Load demo data** on the Dashboard to fill every screen with 8 weeks of sample runs and a goal race.

## Project structure

```
pacelog/
├── index.html        Dashboard
├── log.html          Log / edit a run
├── history.html      Run history
├── run.html          Run details
├── plan.html         Goal race, training plan, pace calculator
├── progress.html     Charts and personal bests
├── css/styles.css
└── js/
    ├── common.js     Shared helpers, storage, plan generator
    ├── dashboard.js
    ├── log.js
    ├── history.js
    ├── run.js
    ├── plan.js
    └── progress.js
```

## Planned next

- AI coach that suggests changes to the plan based on recent runs (stretch goal)
- Node.js + REST backend so data isn't tied to one browser
