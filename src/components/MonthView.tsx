import { memo, useMemo } from 'react'
import { Check, LayoutGrid, List } from 'lucide-react'
import { ALL_DONE, PRAYERS, countDone, isDone } from '../lib/prayers'
import { MONTHS, WEEKDAYS_SHORT, dayKey, daysInMonth, sameDay, weekday, ymdNum, type Ymd } from '../lib/dates'
import type { DaysMap } from '../lib/store'
import type { MonthStats } from '../lib/stats'
import { pct } from '../lib/stats'
import { cssVars } from '../lib/css'
import { PRAYER_ICONS } from '../lib/prayerIcons'

export type MonthViewMode = 'calendar' | 'list'

interface Props {
  year: number
  month: number
  days: DaysMap | undefined
  today: Ymd
  selected: Ymd
  stats: MonthStats
  view: MonthViewMode
  firstDay: number
  onView: (v: MonthViewMode) => void
  onSelect: (day: Ymd) => void
  onToggle: (day: Ymd, index: number) => void
}

export function MonthView(props: Props) {
  const { year, month, stats, view, onView } = props
  return (
    <section className="card month-card" aria-labelledby="month-title">
      <header className="month-head">
        <div>
          <h2 id="month-title">
            {MONTHS[month]} <span>{year}</span>
          </h2>
          <p className="muted">
            {stats.possible > 0
              ? `${stats.done} of ${stats.possible} prayers · ${pct(stats.done, stats.possible)}% · ${stats.perfectDays} perfect ${stats.perfectDays === 1 ? 'day' : 'days'}`
              : 'This month is still ahead.'}
          </p>
        </div>
        <div className="segmented" role="group" aria-label="View">
          <button aria-pressed={view === 'calendar'} onClick={() => onView('calendar')}>
            <LayoutGrid size={15} /> Calendar
          </button>
          <button aria-pressed={view === 'list'} onClick={() => onView('list')}>
            <List size={15} /> List
          </button>
        </div>
      </header>
      {view === 'calendar' ? <CalendarGrid {...props} /> : <DayList {...props} />}
    </section>
  )
}

const CalendarGrid = memo(function CalendarGrid({ year, month, days, today, selected, firstDay, onSelect }: Props) {
  const total = daysInMonth(year, month)
  const lead = (weekday({ y: year, m: month, d: 1 }) - firstDay + 7) % 7
  const heads = useMemo(() => Array.from({ length: 7 }, (_, i) => WEEKDAYS_SHORT[(firstDay + i) % 7]), [firstDay])
  const todayNum = ymdNum(today)

  return (
    <div className="cal">
      <div className="cal-heads" aria-hidden="true">
        {heads.map((h) => (
          <span key={h} className={h === 'Fri' ? 'fri' : ''}>
            {h}
          </span>
        ))}
      </div>
      <div className="cal-grid">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} className="cal-blank" />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const d = i + 1
          const day = { y: year, m: month, d }
          const mask = days?.[dayKey(month, d)] ?? 0
          const future = ymdNum(day) > todayNum
          const cls = [
            'cal-cell',
            sameDay(day, today) && 'is-today',
            sameDay(day, selected) && 'is-selected',
            weekday(day) === 5 && 'is-friday',
            mask === ALL_DONE && 'is-perfect',
            future && 'is-future',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={d}
              className={cls}
              disabled={future}
              onClick={() => onSelect(day)}
              aria-label={`${d} ${MONTHS[month]}: ${countDone(mask)} of 5 prayers`}
              aria-current={sameDay(day, selected) ? 'date' : undefined}
            >
              <span className="cal-num">{d}</span>
              <span className="cal-dots" aria-hidden="true">
                {PRAYERS.map((p) => (
                  <i key={p.id} className={isDone(mask, p.index) ? 'on' : ''} style={cssVars({ '--c': p.hex })} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
})

const DayList = memo(function DayList({ year, month, days, today, selected, onSelect, onToggle }: Props) {
  const total = daysInMonth(year, month)
  const todayNum = ymdNum(today)
  return (
    <div className="day-list" aria-label={`${MONTHS[month]} ${year}, day by day`}>
      <div className="list-row list-header" aria-hidden="true">
        <span className="list-date-h">
          Date
        </span>
        <div className="list-toggles">
          {PRAYERS.map((p) => {
            const Icon = PRAYER_ICONS[p.id]
            return (
              <span key={p.id} style={cssVars({ '--c': p.hex })} title={p.name}>
                <Icon size={15} />
                <span className="hide-xs">{p.name}</span>
              </span>
            )
          })}
        </div>
        <span className="list-count">
          Done
        </span>
      </div>
      {Array.from({ length: total }, (_, i) => {
        const d = i + 1
        const day = { y: year, m: month, d }
        const mask = days?.[dayKey(month, d)] ?? 0
        const future = ymdNum(day) > todayNum
        const wd = weekday(day)
        const cls = [
          'list-row',
          sameDay(day, today) && 'is-today',
          sameDay(day, selected) && 'is-selected',
          wd === 5 && 'is-friday',
          mask === ALL_DONE && 'is-perfect',
          future && 'is-future',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <div key={d} className={cls}>
            <button className="list-date" onClick={() => onSelect(day)} disabled={future} aria-label={`Open ${d} ${MONTHS[month]}`}>
              <b>{d}</b>
              <span>{WEEKDAYS_SHORT[wd]}</span>
            </button>
            <div className="list-toggles">
              {PRAYERS.map((p) => {
                const done = isDone(mask, p.index)
                return (
                  <button
                    key={p.id}
                    className={`mini-toggle ${done ? 'on' : ''}`}
                    data-p={p.id}
                    style={cssVars({ '--c': p.hex })}
                    aria-pressed={done}
                    aria-label={`${p.name}, ${d} ${MONTHS[month]}`}
                    disabled={future}
                    onClick={() => onToggle(day, p.index)}
                  >
                    <Check size={16} strokeWidth={3} />
                  </button>
                )
              })}
            </div>
            <span className="list-count">
              {future ? '–' : `${countDone(mask)}/5`}
            </span>
          </div>
        )
      })}
    </div>
  )
})
