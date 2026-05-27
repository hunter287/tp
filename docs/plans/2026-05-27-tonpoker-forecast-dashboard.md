# TonPoker Forecast Dashboard Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A browser-only dashboard that parses the TonPoker weekly metrics
spreadsheet, projects a driver-based funnel forecast with adjustable sliders,
and solves backward from a target metric to the required drivers (goal-seek).

**Architecture:** Vite + React + TypeScript SPA. A pure, framework-free engine
(`src/engine/`) handles parsing, the forecast model, and goal-seek — fully unit
tested with Vitest. React components are thin wrappers over the engine. No
backend; the uploaded file is parsed in-browser with SheetJS. Deployed to Vercel
via GitHub auto-deploy.

**Tech Stack:** Vite, React 18, TypeScript, Vitest, SheetJS (`xlsx`), Recharts.

---

## Conventions

- Money in USD, weekly granularity. Week index 0 = first forecast week after history.
- Engine functions are pure: `(inputs) => outputs`, no DOM, no I/O.
- Label matching is by normalized Russian text (trim, collapse spaces, lowercase).
- Commit after every green test (TDD). Use `feat:`/`test:`/`chore:` prefixes.

---

## Task 1: Scaffold Vite + React + TS project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`

**Step 1: Scaffold**

Run:
```bash
npm create vite@latest . -- --template react-ts
npm install
npm install xlsx recharts
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

**Step 2: Configure Vitest** — add to `vite.config.ts`:

```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test-setup.ts' },
})
```

Create `src/test-setup.ts`:
```ts
import '@testing-library/jest-dom'
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.

**Step 3: Verify dev server + test runner boot**

Run: `npm run build` → Expected: succeeds. `npm run test` → Expected: "no test files" (exit 0 or 1, no crash).

**Step 4: Commit**

```bash
git add -A && git commit -m "chore: scaffold vite react-ts project with vitest"
```

---

## Task 2: Define domain types

**Files:**
- Create: `src/engine/types.ts`

**Step 1: Write types**

```ts
export const COHORTS = ['0d','1-14d','15-30d','31-60d','61-180d','181-360d','360+d'] as const
export type Cohort = typeof COHORTS[number]

/** One week of parsed historical metrics. */
export interface WeekMetrics {
  weekStart: string          // ISO date "2026-01-05"
  weekEnd: string
  revenue: number            // выручка
  rake: number               // рейк (б/а)
  pgp: number                // pgp аниматоров
  otherIncome: number        // другие доходы
  deposits: number
  withdrawals: number
  netDeposits: number
  registrations: number      // новых регистраций
  ftdConversion: number      // конверсия в FTD (fraction, e.g. 0.017)
  newRakePlayers: number     // новых рейк-игроков (= FTD)
  uniqueVisitors: number     // WAU уник визитёры
  activeRakePlayers: number  // WAU рейк игроков (б/а)
  cohorts: Record<Cohort, number>
  bonusesIssued: number
  bonusesWagered: number
  arppu: number
}

/** Tunable scenario levers (sliders). */
export interface ScenarioParams {
  visitorGrowthPct: number       // weekly growth, e.g. 0.02
  visitorToRegConversion: number // fraction
  regToFtdConversion: number     // fraction (конверсия в FTD)
  cohortRetention: Record<Cohort, number> // fraction kept week-over-week
  arppu: number
  bonusWagerRate: number         // % отыгранных бонусов, fraction
  pgpPerWeek: number             // projected flat pgp + other income
}

export interface ForecastWeek {
  index: number
  visitors: number
  registrations: number
  ftd: number
  activeRakePlayers: number
  cohorts: Record<Cohort, number>
  revenue: number
  netDeposits: number
  bonusCost: number
}

export type TargetMetric = 'revenue' | 'netDeposits' | 'activeRakePlayers' | 'ftd' | 'registrations'
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit` → Expected: no errors.

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add engine domain types"
```

---

## Task 3: Spreadsheet parser (TDD)

Parses sheet `General (weekly)` into `WeekMetrics[]`. Match metrics by label text
in columns A–D; read week columns until first service column (`Diff`, `Var`,
`median`, `chart`, empty header). Input is a SheetJS array-of-arrays (AOA).

**Files:**
- Create: `src/engine/parse.ts`
- Test: `src/engine/parse.test.ts`
- Create fixture: `src/engine/__fixtures__/sample.ts` (small AOA mirroring real layout)

**Step 1: Write the failing test**

Build a fixture AOA with 2 week columns and the key labels, then:

```ts
import { describe, it, expect } from 'vitest'
import { parseWeeklySheet } from './parse'
import { SAMPLE_AOA } from './__fixtures__/sample'

describe('parseWeeklySheet', () => {
  it('extracts weeks with correct values and stops at service columns', () => {
    const weeks = parseWeeklySheet(SAMPLE_AOA)
    expect(weeks).toHaveLength(2)
    expect(weeks[0].weekStart).toBe('2026-01-05')
    expect(weeks[0].revenue).toBe(36100.4)
    expect(weeks[0].registrations).toBe(12741)
    expect(weeks[0].ftdConversion).toBeCloseTo(0.017, 3)
    expect(weeks[0].newRakePlayers).toBe(216)
    expect(weeks[0].cohorts['0d']).toBe(142)
    expect(weeks[0].arppu).toBeCloseTo(34.58, 1)
  })

  it('validates funnel identity: registrations × ftdConv ≈ newRakePlayers', () => {
    const w = parseWeeklySheet(SAMPLE_AOA)[0]
    expect(w.registrations * w.ftdConversion).toBeCloseTo(w.newRakePlayers, 0)
  })
})
```

**Step 2: Run test to verify it fails**

Run: `npm run test -- parse` → Expected: FAIL (`parseWeeklySheet` not defined).

**Step 3: Write minimal implementation**

`parse.ts`: normalize labels; build a `LABEL_MAP` from normalized Russian label →
field name; for cohort rows match the cohort label set; iterate header row to find
the contiguous week-data columns (stop when header is empty or matches
`/diff|var|median|chart/i`); for each week column, walk rows and assign.

Header dates like `"2026-01-05 -\n2026-01-11"` → split on `-`/newline → trim →
`weekStart`, `weekEnd`.

**Step 4: Run test to verify it passes**

Run: `npm run test -- parse` → Expected: PASS.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add weekly sheet parser with funnel-identity test"
```

---

## Task 4: Derive baseline ScenarioParams from history (TDD)

Slider defaults = median of last 8 weeks (or all weeks if fewer).

**Files:**
- Create: `src/engine/baseline.ts`
- Test: `src/engine/baseline.test.ts`

**Step 1: Failing test**

```ts
import { deriveBaseline } from './baseline'
import { parseWeeklySheet } from './parse'
import { SAMPLE_AOA } from './__fixtures__/sample'

it('derives median-based scenario params', () => {
  const weeks = parseWeeklySheet(SAMPLE_AOA)
  const p = deriveBaseline(weeks)
  expect(p.regToFtdConversion).toBeGreaterThan(0)
  expect(p.visitorToRegConversion).toBeCloseTo(weeks[0].registrations / weeks[0].uniqueVisitors, 1)
  expect(p.cohortRetention['360+d']).toBeGreaterThan(0)
  expect(p.cohortRetention['360+d']).toBeLessThanOrEqual(1)
})
```

**Step 2: Verify fail** — Run: `npm run test -- baseline` → FAIL.

**Step 3: Implement** — `deriveBaseline(weeks)`:
- `visitorToRegConversion` = median(registrations/uniqueVisitors).
- `regToFtdConversion` = median(ftdConversion).
- `arppu` = median(arppu).
- `bonusWagerRate` = median(bonusesWagered/bonusesIssued) clamped [0,1].
- `pgpPerWeek` = median(pgp + otherIncome).
- `visitorGrowthPct` = median week-over-week visitor growth, clamped [-0.5, 0.5].
- `cohortRetention[c]` = median over weeks of `min(1, cohort_c(t) / activeBaseFeeding)` —
  approximate as `cohort_c(t) / (sum of older cohorts at t-1 contributing)`; for the
  minimal version use `clamp(cohort_c(t)/cohort_{c}(t-1), 0, 1)` aging proxy. Document
  the simplification in a comment.

**Step 4: Verify pass** — Run: `npm run test -- baseline` → PASS.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: derive median baseline scenario params"
```

---

## Task 5: Forecast engine (TDD)

Projects N weeks forward from the last historical week using ScenarioParams.

**Files:**
- Create: `src/engine/forecast.ts`
- Test: `src/engine/forecast.test.ts`

**Step 1: Failing test**

```ts
import { forecast } from './forecast'

const params = { /* simple round numbers */ }
const lastWeek = { /* minimal WeekMetrics */ }

it('week 0 visitors grow from last historical visitors', () => {
  const out = forecast(lastWeek, params, 4)
  expect(out).toHaveLength(4)
  expect(out[0].visitors).toBeCloseTo(lastWeek.uniqueVisitors * (1 + params.visitorGrowthPct))
  expect(out[0].registrations).toBeCloseTo(out[0].visitors * params.visitorToRegConversion)
  expect(out[0].ftd).toBeCloseTo(out[0].registrations * params.regToFtdConversion)
})

it('revenue = activeRakePlayers × arppu + pgpPerWeek', () => {
  const out = forecast(lastWeek, params, 1)
  expect(out[0].revenue).toBeCloseTo(out[0].activeRakePlayers * params.arppu + params.pgpPerWeek)
})

it('active base = aged cohorts + new ftd', () => {
  const out = forecast(lastWeek, params, 1)
  const sum = Object.values(out[0].cohorts).reduce((a,b)=>a+b,0)
  expect(out[0].activeRakePlayers).toBeCloseTo(sum)
})
```

**Step 2: Verify fail** — Run: `npm run test -- forecast` → FAIL.

**Step 3: Implement** — `forecast(lastWeek, params, nWeeks)`:
- Seed cohorts from `lastWeek.cohorts`.
- Each week: visitors = prev × (1+growth); regs = visitors × conv; ftd = regs × conv.
- Age cohorts: each cohort retains `retention[c]` of itself; `0d` = ftd (new);
  carried survivors flow into the next bucket (minimal: each bucket = prev bucket ×
  retention, `0d` reset to ftd). Document the aging rule in a comment.
- activeRakePlayers = sum of cohorts.
- revenue = activeRakePlayers × arppu + pgpPerWeek.
- bonusCost = bonusesIssued_proxy × (1 − bonusWagerRate) (use last week's issued as proxy).
- netDeposits = carry last week's ratio × revenue (simple proxy; documented).

**Step 4: Verify pass** — Run: `npm run test -- forecast` → PASS.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add driver-based forecast engine"
```

---

## Task 6: Goal-seek solver (TDD)

Given a target metric + value + week index, find the visitor-input scale factor
that hits the target under current params; report required drivers.

**Files:**
- Create: `src/engine/goalSeek.ts`
- Test: `src/engine/goalSeek.test.ts`

**Step 1: Failing test**

```ts
import { goalSeek } from './goalSeek'

it('finds scale so that target revenue is met at the chosen week', () => {
  const res = goalSeek(lastWeek, params, { metric: 'revenue', value: TARGET, weekIndex: 3 })
  expect(res.forecast[3].revenue).toBeCloseTo(TARGET, -1)
  expect(res.requiredVisitors).toBeGreaterThan(0)
  expect(res.requiredFtd).toBeGreaterThan(0)
})

it('is monotonic: higher target ⇒ more required visitors', () => {
  const a = goalSeek(lastWeek, params, { metric: 'ftd', value: 100, weekIndex: 2 })
  const b = goalSeek(lastWeek, params, { metric: 'ftd', value: 200, weekIndex: 2 })
  expect(b.requiredVisitors).toBeGreaterThan(a.requiredVisitors)
})
```

**Step 2: Verify fail** — Run: `npm run test -- goalSeek` → FAIL.

**Step 3: Implement** — bisection on a `visitorScale` multiplier applied to the
seed visitor count (output metrics are monotonic in visitor input for the chosen
metrics). 40 iterations, tolerance relative 1e-4. Return `{ forecast, scale,
requiredVisitors, requiredRegistrations, requiredFtd }` read off the target week.

**Step 4: Verify pass** — Run: `npm run test -- goalSeek` → PASS.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add bisection goal-seek solver"
```

---

## Task 7: Monthly aggregation helper (TDD)

**Files:**
- Create: `src/engine/aggregate.ts`
- Test: `src/engine/aggregate.test.ts`

**Step 1: Failing test** — `toMonthly(weeks)` groups forecast/history weeks by
calendar month of `weekStart`, summing flow metrics (revenue, ftd, registrations)
and averaging stock metrics (activeRakePlayers).

```ts
it('sums flows and averages stocks per month', () => {
  const m = toMonthly(rows)
  expect(m[0].revenue).toBeCloseTo(sumOfThatMonth)
  expect(m[0].activeRakePlayers).toBeCloseTo(avgOfThatMonth)
})
```

**Step 2–4:** verify fail → implement → verify pass. Run: `npm run test -- aggregate`.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add monthly aggregation"
```

---

## Task 8: File upload + parse wiring (UI)

**Files:**
- Create: `src/components/FileUpload.tsx`
- Modify: `src/App.tsx`

**Step 1:** `FileUpload` reads a File via `xlsx.read`, picks sheet
`General (weekly)`, converts to AOA (`utils.sheet_to_json(ws,{header:1})`), calls
`parseWeeklySheet`, and lifts `WeekMetrics[]` via `onLoaded` callback. Show a clear
error if the sheet is missing.

**Step 2:** In `App.tsx`, hold `weeks` state; on load, compute `deriveBaseline`.

**Step 3: Verify** — Run: `npm run build` → succeeds. Manual: `npm run dev`, upload
the real file, confirm 20 weeks parse (log to console).

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: file upload and parse wiring"
```

---

## Task 9: Sliders panel (UI)

**Files:**
- Create: `src/components/SliderPanel.tsx`

**Step 1:** Render grouped range inputs bound to `ScenarioParams` (funnel
conversions, per-cohort retention, ARPPU, bonus wager rate, visitor growth, pgp).
Each slider labeled with its baseline actual value. `onChange` lifts updated params.
Add a "Reset to actuals" button restoring `deriveBaseline`.

**Step 2: Verify** — Run: `npm run build` → succeeds. Manual: moving a slider updates
state (temporary on-screen JSON dump).

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: scenario sliders panel"
```

---

## Task 10: Goals block + forecast view (UI)

**Files:**
- Create: `src/components/GoalsPanel.tsx`, `src/components/ForecastChart.tsx`, `src/components/ForecastTable.tsx`
- Modify: `src/App.tsx`

**Step 1:** GoalsPanel: metric picker (TargetMetric), target value, target week/date;
toggle Forecast vs Goal-seek. Wire to `forecast` / `goalSeek`. Highlight plan-vs-goal
gap.

**Step 2:** ForecastChart: Recharts line chart of selected metric (history + forecast,
visually separated). ForecastTable: weekly rows + monthly aggregation (`toMonthly`),
gap column colored.

**Step 3:** App composes: upload → [sliders | goals + chart + table]. Recompute via
`useMemo` on (weeks, params, goal).

**Step 4: Verify** — Run: `npm run build`. Manual: full flow with real file — set a
revenue goal, move ARPPU slider, confirm chart/table react and goal-seek reports
required FTD/registrations.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: goals panel, forecast chart and table"
```

---

## Task 11: Polish + deploy config

**Files:**
- Create: `vercel.json` (optional), `README.md`

**Step 1:** README: what it does, how to run (`npm i`, `npm run dev`), how to deploy
(push to GitHub → import in Vercel → auto-deploy). Note: data stays in-browser.

**Step 2:** Confirm `npm run build` output in `dist/` is static (Vite default → Vercel
auto-detects, no config usually needed).

**Step 3: Final verification** — Run: `npm run test` (all green) and `npm run build`
(succeeds).

**Step 4: Commit**

```bash
git add -A && git commit -m "docs: readme and deploy notes"
```

---

## Deploy handoff (after build)

1. Create a GitHub repo (`gh repo create`), push.
2. In Vercel: New Project → Import the repo → framework auto-detected (Vite) → Deploy.
3. Every `git push` to the default branch redeploys. Public URL provided by Vercel.
