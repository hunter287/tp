import { useMemo, useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { SliderPanel } from './components/SliderPanel'
import { GoalsPanel } from './components/GoalsPanel'
import { ForecastChart } from './components/ForecastChart'
import { ForecastTable } from './components/ForecastTable'
import { deriveBaseline } from './engine/baseline'
import { forecast } from './engine/forecast'
import { goalSeek, metricAt } from './engine/goalSeek'
import { forecastToTimeline, toMonthly, weekToTimeline } from './engine/aggregate'
import { type ScenarioParams, type TargetMetric, type WeekMetrics } from './engine/types'
import { clamp } from './engine/util'

const HORIZONS = [13, 26, 52]

export default function App() {
  const [weeks, setWeeks] = useState<WeekMetrics[] | null>(null)
  const [fileName, setFileName] = useState('')
  const [baseline, setBaseline] = useState<ScenarioParams | null>(null)
  const [params, setParams] = useState<ScenarioParams | null>(null)
  const [horizon, setHorizon] = useState(26)
  const [goalMetric, setGoalMetric] = useState<TargetMetric>('revenue')
  const [goalValue, setGoalValue] = useState(0)
  const [goalWeekIndex, setGoalWeekIndex] = useState(25)

  function handleLoaded(w: WeekMetrics[], name: string) {
    const base = deriveBaseline(w)
    setWeeks(w)
    setFileName(name)
    setBaseline(base)
    setParams(base)
    setGoalWeekIndex(25)
  }

  const model = useMemo(() => {
    if (!weeks || !params) return null
    const lastWeek = weeks[weeks.length - 1]
    const fcWeeks = forecast(lastWeek, params, horizon)
    const history = weeks.map(weekToTimeline)
    const forecastTl = fcWeeks.map(forecastToTimeline)
    const weekly = [...history, ...forecastTl]
    const monthly = toMonthly(weekly)
    const idx = clamp(goalWeekIndex, 0, fcWeeks.length - 1)
    const goalWeek = fcWeeks[idx]
    const gs = goalValue > 0 ? goalSeek(lastWeek, params, { metric: goalMetric, value: goalValue, weekIndex: idx }) : null
    return {
      history, forecastTl, weekly, monthly, fcWeeks, idx, goalWeek,
      projectedValue: metricAt(goalWeek, goalMetric),
      projectedDrivers: { visitors: goalWeek.visitors, registrations: goalWeek.registrations, ftd: goalWeek.ftd },
      goalSeek: gs,
      weekDates: fcWeeks.map((w, i) => ({ index: i, iso: w.weekStart })),
    }
  }, [weeks, params, horizon, goalMetric, goalValue, goalWeekIndex])

  if (!weeks || !params || !baseline || !model) {
    return (
      <div className="empty-screen">
        <h1>TonPoker — прогноз метрик</h1>
        <p>Инструмент постановки целей от метрик: загрузи недельную выгрузку и считай прогноз и обратную воронку.</p>
        <FileUpload onLoaded={handleLoaded} />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-head">
        <div>
          <h1>TonPoker — прогноз метрик</h1>
          <span className="file">{fileName} · {weeks.length} нед. факта</span>
        </div>
        <div className="head-controls">
          <label>
            Горизонт
            <select value={horizon} onChange={(e) => setHorizon(parseInt(e.target.value, 10))}>
              {HORIZONS.map((h) => <option key={h} value={h}>{h} нед.</option>)}
            </select>
          </label>
          <button className="btn-ghost" onClick={() => { setWeeks(null); setParams(null); setBaseline(null) }}>
            Другой файл
          </button>
        </div>
      </header>

      <div className="layout">
        <SliderPanel params={params} baseline={baseline} onChange={setParams} onReset={() => setParams(baseline)} />
        <main className="main">
          <GoalsPanel
            metric={goalMetric}
            value={goalValue}
            weekIndex={model.idx}
            weekDates={model.weekDates}
            projectedValue={model.projectedValue}
            goalSeek={model.goalSeek}
            projectedDrivers={model.projectedDrivers}
            onMetricChange={setGoalMetric}
            onValueChange={setGoalValue}
            onWeekChange={setGoalWeekIndex}
          />
          <ForecastChart
            history={model.history}
            forecast={model.forecastTl}
            metric={goalMetric}
            targetValue={goalValue > 0 ? goalValue : null}
            targetPeriod={goalValue > 0 ? model.goalWeek.weekStart : null}
          />
          <ForecastTable weekly={model.weekly} monthly={model.monthly} />
        </main>
      </div>
    </div>
  )
}
