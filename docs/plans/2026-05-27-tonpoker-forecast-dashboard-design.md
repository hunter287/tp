# TonPoker Forecast Dashboard — Design

Date: 2026-05-27
Status: Approved

## Purpose

A browser-based dashboard for goal-setting from metrics. The user uploads the
weekly metrics spreadsheet, sets a target (any key metric, by date), and the
tool forecasts the funnel needed to hit it. Conversion/coefficient sliders let
the user explore scenarios; the forecast recalculates instantly.

## Source data

File: `TONPOKER METRICS.xlsx`, sheet `General (weekly)`.

- Week columns F…Y (20 weeks, 2026-01-05 → 2026-05-24). Columns after the first
  service column (`Diff -1`, `Var`, `12 weeks median`, `chart`) are ignored.
- Metrics are identified by Russian label text in columns A–D (hierarchical),
  NOT by row index — robust to row shifts on re-upload.

Validated relationships (confirmed against real data):
- `новых рейк-игроков = новых регистраций × конверсия в FTD` (12741 × 1.7% = 216 ✓).
  → "новые рейк-игроки" = FTD count.
- `выручка = WAU рейк игроков × ARPPU` (1044 × 34.58 = 36 100 ✓). ARPPU is blended
  revenue per active rake player.
- `выручка = рейк (б/а) + pgp аниматоров + другие доходы` ✓.
- `WAU рейк игроков = Σ когорт (0d, 1-14, 15-30, 31-60, 61-180, 181-360, 360+)` ✓.

## Model — chosen approach

Driver-based funnel with simplified cohort retention (chosen over pure trend
extrapolation, because trend extrapolation cannot answer "how many FTD do I
need").

```
Визитёры(t)            = Визитёры(t-1) × (1 + рост%)            [slider: growth]
Регистрации(t)         = Визитёры(t) × conv(визитёр→рег)        [slider]
FTD / новые рейк(t)    = Регистрации(t) × conv(в FTD)           [slider]
Активная база(t)       = Σ_c[ когорта_c(t-1) × удержание_c ] + новые рейк(t)  [sliders per cohort]
Выручка(t)             = Активная база(t) × ARPPU + pgp + другие              [slider: ARPPU]
Стоимость бонусов(t)   = выданные × (1 − %отыгрыша)             [slider]
```

- Slider defaults = median of last 8 weeks (smooths outliers like the $92k week).
- pgp/другие доходы projected as trend by default (note: future option to make
  pgp a separate managed driver).

## Goal-seek (multiple targets)

User picks a target metric (выручка / net deposits / WAU рейк игроков / FTD /
регистрации), a target value, and a date. Solver scales the funnel input
(visitors) to hit the target given current slider settings, then reports the
required visitors / registrations / FTD. Plan-vs-target gap is highlighted.

Two modes:
- **Forecast**: move sliders → see projected outputs vs goal.
- **Goal-seek**: set goal → see required drivers.

## UI

- File upload (.xlsx/.csv), parsed in-browser via SheetJS. No backend; data never
  leaves the browser (private).
- Left panel: sliders grouped (funnel conversions, cohort retention, ARPPU,
  bonus wagering, visitor growth). Each shows its current actual value.
- Goals block: metric picker + target value + date.
- Charts (Recharts) + weekly table with monthly aggregation; gap highlighted.
- Instant recompute on slider change.

## Tech & deploy

- Vite + React + TypeScript, Recharts, SheetJS (`xlsx`).
- Pure calculation functions (unit-testable, no I/O).
- GitHub repo → Vercel import → auto-deploy on push. Public URL, no backend.

## Out of scope (YAGNI)

- No data persistence / accounts.
- No editing of historical data in-app.
- pgp-as-driver deferred unless requested.
