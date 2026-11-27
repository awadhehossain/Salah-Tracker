import { Flame, Star, Target, Trophy, Lightbulb } from 'lucide-react'
import { PRAYERS } from '../lib/prayers'
import { MONTHS } from '../lib/dates'
import { pct, type MonthStats } from '../lib/stats'

interface Props {
  year: number
  month: number
  stats: MonthStats
  streak: number
  best: number
  yearDone: number
  yearPossible: number
}

function insight(stats: MonthStats): string {
  if (stats.elapsed === 0) return 'This month has not started yet. Your progress will appear here.'
  if (stats.done === 0) return 'Log your first prayer this month to see insights here.'
  const rates = stats.perPrayer.map((n) => n / stats.elapsed)
  const min = Math.min(...rates)
  if (min === 1) return 'Every prayer, every day so far this month. MashaAllah!'
  const weakest = PRAYERS[rates.indexOf(min)]
  const strongest = PRAYERS[rates.indexOf(Math.max(...rates))]
  return `${strongest.name} is your strongest prayer this month. ${weakest.name} could use a little more care: try setting a reminder.`
}

function Ring({ value }: { value: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1">
          {PRAYERS.map((p, i) => (
            <stop key={p.id} offset={i / (PRAYERS.length - 1)} stopColor={p.hex} />
          ))}
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r={r} className="ring-track" />
      <circle
        cx="50"
        cy="50"
        r={r}
        className="ring-value"
        stroke="url(#ring-g)"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        transform="rotate(-90 50 50)"
      />
    </svg>
  )
}

export function StatsPanel({ year, month, stats, streak, best, yearDone, yearPossible }: Props) {
  const monthPct = pct(stats.done, stats.possible)
  return (
    <section className="card stats-card" aria-labelledby="stats-title">
      <h2 id="stats-title">Your progress</h2>
      <div className="ring-wrap">
        <div className="ring-box">
          <Ring value={monthPct} />
          <span className="ring-label">
            <b>{monthPct}%</b>
          </span>
        </div>
        <div>
          <p className="ring-title">{MONTHS[month]} completion</p>
          <p className="muted">
            {stats.done} of {stats.possible} prayers logged
          </p>
        </div>
      </div>

      <div className="stat-tiles">
        <div className="stat-tile flame">
          <Flame size={18} />
          <b>{streak}</b>
          <span>day streak</span>
        </div>
        <div className="stat-tile trophy">
          <Trophy size={18} />
          <b>{best}</b>
          <span>best in {year}</span>
        </div>
        <div className="stat-tile star">
          <Star size={18} />
          <b>{stats.perfectDays}</b>
          <span>perfect {stats.perfectDays === 1 ? 'day' : 'days'}</span>
        </div>
        <div className="stat-tile target">
          <Target size={18} />
          <b>{yearDone}</b>
          <span>of {yearPossible} in {year}</span>
        </div>
      </div>

      <h3 className="sub-h">By prayer · {MONTHS[month]}</h3>
      <ul className="bars">
        {PRAYERS.map((p, i) => {
          const v = stats.elapsed ? Math.round((stats.perPrayer[i] / stats.elapsed) * 100) : 0
          return (
            <li key={p.id}>
              <span className="bar-name">{p.name}</span>
              <span className="bar" aria-hidden="true">
                <i style={{ width: `${v}%`, background: p.hex }} />
              </span>
              <span className="bar-val">{v}%</span>
            </li>
          )
        })}
      </ul>
      <p className="insight">
        <Lightbulb size={16} />
        <span>{insight(stats)}</span>
      </p>
    </section>
  )
}
