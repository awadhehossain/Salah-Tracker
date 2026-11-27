import { ChevronLeft, ChevronRight, CalendarCheck } from 'lucide-react'
import { MAX_YEAR, MIN_YEAR, MONTHS, MONTHS_SHORT } from '../lib/dates'
import { cssVars } from '../lib/css'

interface Props {
  year: number
  month: number
  todayYear: number
  /** Completion % for each month of the selected year. */
  monthPct: number[]
  onYear: (y: number) => void
  onMonth: (m: number) => void
  onToday: () => void
}

export function Picker({ year, month, todayYear, monthPct, onYear, onMonth, onToday }: Props) {
  const years: number[] = []
  for (let y = Math.max(MIN_YEAR, Math.min(year, todayYear) - 6); y <= Math.min(MAX_YEAR, Math.max(year, todayYear) + 6); y++) years.push(y)

  return (
    <nav className="card picker" aria-label="Choose year and month">
      <div className="year-ctl">
        <button className="icon-btn" onClick={() => onYear(year - 1)} disabled={year <= MIN_YEAR} aria-label="Previous year">
          <ChevronLeft size={18} />
        </button>
        <label className="sr-only" htmlFor="year-select">
          Year
        </label>
        <select id="year-select" className="year-select" value={year} onChange={(e) => onYear(Number(e.target.value))}>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <button className="icon-btn" onClick={() => onYear(year + 1)} disabled={year >= MAX_YEAR} aria-label="Next year">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="month-chips">
        {MONTHS_SHORT.map((label, m) => (
          <button
            key={label}
            className={`chip ${m === month ? 'is-active' : ''}`}
            aria-pressed={m === month}
            aria-label={`${MONTHS[m]}, ${monthPct[m] ?? 0}% complete`}
            onClick={() => onMonth(m)}
            style={cssVars({ '--fill': `${monthPct[m] ?? 0}%` })}
          >
            {label}
            <span className="chip-bar" aria-hidden="true" />
          </button>
        ))}
      </div>

      <button className="btn ghost sm today-btn" onClick={onToday}>
        <CalendarCheck size={15} /> Today
      </button>
    </nav>
  )
}
