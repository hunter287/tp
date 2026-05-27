import { COHORTS, type Cohort, type ScenarioParams } from '../engine/types'
import { fmtMoney, fmtPct } from '../format'

interface Props {
  params: ScenarioParams
  baseline: ScenarioParams
  onChange: (next: ScenarioParams) => void
  onReset: () => void
}

const COHORT_LABELS: Record<Cohort, string> = {
  '0d': '0 дней (новые)',
  '1-14d': '1–14 дней',
  '15-30d': '15–30 дней',
  '31-60d': '31–60 дней',
  '61-180d': '61–180 дней',
  '181-360d': '181–360 дней',
  '360+d': '360+ дней',
}

interface SliderProps {
  label: string
  value: number
  baseline: number
  min: number
  max: number
  step: number
  format: (n: number) => string
  onChange: (n: number) => void
}

function Slider({ label, value, baseline, min, max, step, format, onChange }: SliderProps) {
  return (
    <div className="slider">
      <div className="slider-head">
        <span className="slider-label">{label}</span>
        <span className="slider-value">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <div className="slider-baseline">факт: {format(baseline)}</div>
    </div>
  )
}

export function SliderPanel({ params, baseline, onChange, onReset }: Props) {
  const set = (patch: Partial<ScenarioParams>) => onChange({ ...params, ...patch })
  const setCohort = (c: Cohort, v: number) =>
    onChange({ ...params, cohortRetention: { ...params.cohortRetention, [c]: v } })

  return (
    <aside className="panel sliders">
      <div className="panel-head">
        <h2>Рычаги</h2>
        <button className="btn-ghost" onClick={onReset}>
          Сбросить к факту
        </button>
      </div>

      <section>
        <h3>Воронка</h3>
        <Slider label="Рост визитёров / нед" value={params.visitorGrowthPct} baseline={baseline.visitorGrowthPct}
          min={-0.3} max={0.5} step={0.005} format={(n) => fmtPct(n, 1)} onChange={(v) => set({ visitorGrowthPct: v })} />
        <Slider label="Визитёр → регистрация" value={params.visitorToRegConversion} baseline={baseline.visitorToRegConversion}
          min={0} max={1} step={0.005} format={(n) => fmtPct(n, 1)} onChange={(v) => set({ visitorToRegConversion: v })} />
        <Slider label="Регистрация → FTD" value={params.regToFtdConversion} baseline={baseline.regToFtdConversion}
          min={0} max={0.2} step={0.001} format={(n) => fmtPct(n, 2)} onChange={(v) => set({ regToFtdConversion: v })} />
      </section>

      <section>
        <h3>Удержание когорт</h3>
        {COHORTS.filter((c) => c !== '0d').map((c) => (
          <Slider key={c} label={COHORT_LABELS[c]} value={params.cohortRetention[c]} baseline={baseline.cohortRetention[c]}
            min={0} max={1} step={0.01} format={(n) => fmtPct(n, 0)} onChange={(v) => setCohort(c, v)} />
        ))}
      </section>

      <section>
        <h3>Монетизация</h3>
        <Slider label="ARPPU рейка (нед)" value={params.arppu} baseline={baseline.arppu}
          min={0} max={200} step={0.5} format={fmtMoney} onChange={(v) => set({ arppu: v })} />
        <Slider label="Отыгрыш бонусов" value={params.bonusWagerRate} baseline={baseline.bonusWagerRate}
          min={0} max={1} step={0.01} format={(n) => fmtPct(n, 0)} onChange={(v) => set({ bonusWagerRate: v })} />
        <Slider label="pgp + прочее / нед" value={params.pgpPerWeek} baseline={baseline.pgpPerWeek}
          min={0} max={100000} step={500} format={fmtMoney} onChange={(v) => set({ pgpPerWeek: v })} />
      </section>
    </aside>
  )
}
