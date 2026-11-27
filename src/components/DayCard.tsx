import { Check, ChevronLeft, ChevronRight, Clock, MapPin, Settings2, Sparkles } from 'lucide-react'
import { PRAYERS, ALL_DONE, countDone, isDone } from '../lib/prayers'
import { formatHijri, formatLong, isFriday, sameDay, toDate, ymdNum, type Ymd } from '../lib/dates'
import { formatCountdown, formatTime, nextPrayerIndex, type DayTimes } from '../lib/prayerTimes'
import { cssVars } from '../lib/css'
import { PRAYER_ICONS } from '../lib/prayerIcons'

interface Props {
  day: Ymd
  today: Ymd
  now: Date
  mask: number
  onToggle: (index: number) => void
  onShift: (delta: number) => void
  onToday: () => void
  times: DayTimes | null
  /** Tomorrow's Fajr, for the countdown once Isha time has begun. */
  nextFajr: Date | null
  hasTimeSettings: boolean
  onRequestLocation: () => void
  onOpenTimeSettings: () => void
  locating: boolean
  timeError: string | null
}

function relativeLabel(day: Ymd, today: Ymd): string {
  if (sameDay(day, today)) return 'Today'
  const diff = Math.round((toDate(today).getTime() - toDate(day).getTime()) / 86_400_000)
  if (diff === 1) return 'Yesterday'
  if (diff > 1) return `${diff} days ago`
  return 'Upcoming'
}

function message(count: number, isToday: boolean): string {
  if (count === PRAYERS.length) return 'MashaAllah! All five prayers complete.'
  if (count === 0) return isToday ? 'A fresh day. Begin with Fajr, one prayer at a time.' : 'Nothing logged for this day yet.'
  if (count >= 3) return `Only ${PRAYERS.length - count} to go. You've got this.`
  return 'Good start. Keep going.'
}

export function DayCard(props: Props) {
  const { day, today, now, mask, onToggle, onShift, onToday, times } = props
  const isToday = sameDay(day, today)
  const friday = isFriday(day)
  const count = countDone(mask)
  const nextIdx = isToday && times ? nextPrayerIndex(times, now) : -1
  const atLatest = ymdNum(day) >= ymdNum(today)

  return (
    <section className={`card day-card ${mask === ALL_DONE ? 'is-perfect' : ''}`} aria-labelledby="day-title" id="day-card">
      <header className="day-head">
        <div>
          <p className="eyebrow">{relativeLabel(day, today)}</p>
          <h2 id="day-title">{formatLong(day)}</h2>
          <p className="hijri">
            {formatHijri(day)}
            {friday && <span className="badge gold">Jumu'ah</span>}
          </p>
        </div>
        <div className="day-nav">
          <button className="icon-btn" onClick={() => onShift(-1)} aria-label="Previous day">
            <ChevronLeft size={18} />
          </button>
          {!isToday && (
            <button className="btn ghost sm" onClick={onToday}>
              Today
            </button>
          )}
          <button className="icon-btn" onClick={() => onShift(1)} aria-label="Next day" disabled={atLatest}>
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      {isToday && times && (
        <p className="next-chip" aria-live="polite">
          <Clock size={15} />
          {nextIdx < 5 ? (
            <>
              <b>{friday && nextIdx === 1 ? "Jumu'ah" : PRAYERS[nextIdx].name}</b> in{' '}
              {formatCountdown(times[nextIdx].getTime() - now.getTime())} · {formatTime(times[nextIdx])}
            </>
          ) : props.nextFajr ? (
            <>
              <b>Fajr</b> tomorrow in {formatCountdown(props.nextFajr.getTime() - now.getTime())} · {formatTime(props.nextFajr)}
            </>
          ) : (
            <>All of today's prayer times have begun</>
          )}
        </p>
      )}

      <div className="prayer-grid">
        {PRAYERS.map((p) => {
          const Icon = PRAYER_ICONS[p.id]
          const done = isDone(mask, p.index)
          const name = friday && p.id === 'dhuhr' ? "Jumu'ah" : p.name
          return (
            <button
              key={p.id}
              className={`prayer-tile ${done ? 'is-done' : ''} ${nextIdx === p.index ? 'is-next' : ''}`}
              data-p={p.id}
              style={cssVars({ '--c': p.hex })}
              aria-pressed={done}
              onClick={() => onToggle(p.index)}
            >
              <span className="tile-check" aria-hidden="true">
                <Check size={14} strokeWidth={3} />
              </span>
              <span className="tile-icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <span className="tile-name">{name}</span>
              <span className="tile-ar" lang="ar" aria-hidden="true">
                {p.arabic}
              </span>
              {times && <span className="tile-time">{formatTime(times[p.index])}</span>}
            </button>
          )
        })}
      </div>

      <footer className="day-foot">
        <div className="progress" role="img" aria-label={`${count} of 5 prayers done`}>
          {PRAYERS.map((p) => (
            <i key={p.id} className={isDone(mask, p.index) ? 'on' : ''} style={cssVars({ '--c': p.hex })} />
          ))}
        </div>
        <p className="day-msg">
          {count === 5 && <Sparkles size={16} />}
          <b>{count}/5</b> {message(count, isToday)}
        </p>
        <div className="times-ctl">
          {props.hasTimeSettings ? (
            <button className="link-btn" onClick={props.onOpenTimeSettings}>
              <Settings2 size={14} /> Prayer time settings
            </button>
          ) : (
            <button className="link-btn" onClick={props.onRequestLocation} disabled={props.locating}>
              <MapPin size={14} /> {props.locating ? 'Finding your location…' : 'Show prayer times for my location'}
            </button>
          )}
          {props.timeError && <span className="err-text">{props.timeError}</span>}
        </div>
      </footer>
    </section>
  )
}
