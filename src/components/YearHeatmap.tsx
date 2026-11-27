import { memo } from 'react'
import { MONTHS, MONTHS_SHORT, dayKey, daysInMonth, weekday, ymdNum, type Ymd } from '../lib/dates'
import { countDone } from '../lib/prayers'
import type { DaysMap } from '../lib/store'

interface Props {
  year: number
  month: number
  days: DaysMap | undefined
  today: Ymd
  firstDay: number
  onMonth: (m: number) => void
}

export const YearHeatmap = memo(function YearHeatmap({ year, month, days, today, firstDay, onMonth }: Props) {
  const todayNum = ymdNum(today)
  return (
    <section className="card heat-card" aria-labelledby="heat-title">
      <header className="heat-head">
        <h2 id="heat-title">{year} at a glance</h2>
        <div className="heat-legend" aria-hidden="true">
          <span>0</span>
          {[0, 1, 2, 3, 4, 5].map((l) => (
            <i key={l} data-l={l} />
          ))}
          <span>5</span>
        </div>
      </header>
      <div className="heat-months">
        {MONTHS_SHORT.map((label, m) => {
          const total = daysInMonth(year, m)
          const lead = (weekday({ y: year, m, d: 1 }) - firstDay + 7) % 7
          return (
            <button
              key={label}
              className={`heat-month ${m === month ? 'is-active' : ''}`}
              onClick={() => onMonth(m)}
              aria-pressed={m === month}
              aria-label={`Open ${MONTHS[m]} ${year}`}
            >
              <span className="heat-name">{label}</span>
              <span className="heat-grid" aria-hidden="true">
                {Array.from({ length: lead }, (_, i) => (
                  <i key={`b${i}`} className="blank" />
                ))}
                {Array.from({ length: total }, (_, i) => {
                  const d = i + 1
                  const future = ymdNum({ y: year, m, d }) > todayNum
                  const level = countDone(days?.[dayKey(m, d)] ?? 0)
                  return <i key={d} data-l={future ? 'f' : level} />
                })}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
})
