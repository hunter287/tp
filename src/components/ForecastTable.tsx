import { useState } from 'react'
import { type TimelineRow } from '../engine/types'
import { fmtInt, fmtMoney, fmtMonth, fmtWeek } from '../format'

interface Props {
  weekly: TimelineRow[]
  monthly: TimelineRow[]
}

export function ForecastTable({ weekly, monthly }: Props) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly')
  const rows = view === 'weekly' ? weekly : monthly
  const label = (r: TimelineRow) => (view === 'weekly' ? fmtWeek(r.period) : fmtMonth(r.period))

  return (
    <div className="table-wrap">
      <div className="panel-head">
        <h3>Таблица прогноза</h3>
        <div className="toggle">
          <button className={view === 'weekly' ? 'on' : ''} onClick={() => setView('weekly')}>Недели</button>
          <button className={view === 'monthly' ? 'on' : ''} onClick={() => setView('monthly')}>Месяцы</button>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Период</th>
              <th>Визитёры</th>
              <th>Регистрации</th>
              <th>FTD</th>
              <th>Рейк-игроки</th>
              <th>Выручка</th>
              <th>Net deposits</th>
              <th>Стоим. бонусов</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period} className={r.kind === 'forecast' ? 'fc-row' : ''}>
                <td>{label(r)}</td>
                <td>{fmtInt(r.visitors)}</td>
                <td>{fmtInt(r.registrations)}</td>
                <td>{fmtInt(r.ftd)}</td>
                <td>{fmtInt(r.activeRakePlayers)}</td>
                <td>{fmtMoney(r.revenue)}</td>
                <td>{fmtMoney(r.netDeposits)}</td>
                <td>{fmtMoney(r.bonusCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
