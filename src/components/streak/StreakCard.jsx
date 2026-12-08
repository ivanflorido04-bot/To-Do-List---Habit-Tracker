import { useEffect, useState } from 'react'
import RollingNumber from './RollingNumber'
import DayDot from './DayDot'
import MonthHistory from './MonthHistory'
import { ChevronIcon, CloseIcon, FlameIcon } from '../Icons'
import { formatRelative, parseISO } from '../../utils/dates'
import { dayStatus, weekDays } from '../../utils/streak'
import { formatDate } from '../../utils/format'

const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const PARTICLES = Array.from({ length: 10 }, (_, i) => i)

function weekLabel(days, offset) {
  if (offset === 0) return 'Esta semana'
  if (offset === -1) return 'Semana pasada'
  const a = parseISO(days[0])
  const b = parseISO(days[6])
  const fmt = (d, month) => formatDate(d, month ? { day: 'numeric', month: 'short' } : { day: 'numeric' })
  return `${fmt(a, a.getMonth() !== b.getMonth())} – ${fmt(b, true)}`.replaceAll('.', '')
}

function dayDetail(iso, status, log, today, streakCount) {
  const raw = formatDate(parseISO(iso), { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '')
  const label = iso === today ? 'Hoy' : raw.charAt(0).toUpperCase() + raw.slice(1)
  const n = log[iso] ?? 0
  const text = {
    done: `${n} tarea${n === 1 ? '' : 's'} completada${n === 1 ? '' : 's'}`,
    today: streakCount > 0 ? 'Completa una tarea para mantener la racha' : 'Completa una tarea para empezar una racha',
    future: 'Todavía no ha llegado',
    missed: 'Sin actividad',
    idle: 'Antes de tu primera racha',
  }[status]
  return { label, text }
}

export default function StreakCard({ streak }) {
  const { today, log, current, best, firstDay, initialCount, event, ended, dismissEnded } = streak

  // Contador: arranca en el último valor conocido y rueda hasta el actual
  const [display, setDisplay] = useState(initialCount)
  useEffect(() => {
    const t = setTimeout(() => setDisplay(current.count), 500)
    return () => clearTimeout(t)
  }, [current.count])

  // Efectos al completar el día o batir el récord
  const [burst, setBurst] = useState(null)
  useEffect(() => {
    if (!event) return
    setBurst(event)
    const t = setTimeout(() => setBurst(null), event.type === 'record' ? 2800 : 1600)
    return () => clearTimeout(t)
  }, [event])

  const [offset, setOffset] = useState(0)
  const [direction, setDirection] = useState(0)
  const [selected, setSelected] = useState(today)
  const [historyOpen, setHistoryOpen] = useState(false)

  // Cambio de día: volver a la semana actual
  useEffect(() => {
    setSelected(today)
    setOffset(0)
  }, [today])

  const days = weekDays(today, offset)
  const goWeek = (n) => {
    setDirection(n)
    setOffset((o) => Math.min(0, o + n))
  }

  const flame = current.doneToday ? 'lit' : current.count > 0 ? 'waiting' : 'out'
  const isRecordRun = current.count >= 2 && current.count >= best.count
  const selStatus = dayStatus(selected, log, today, firstDay)
  const detail = dayDetail(selected, selStatus, log, today, current.count)

  return (
    <section className="glass streak" data-flame={flame} aria-label="Racha">
      {/* Cabecera: racha actual + mejor racha */}
      <div className="streak-head">
        <div className={`flame ${burst ? `is-${burst.type}` : ''}`}>
          <span className="flame-glow" aria-hidden="true" />
          <FlameIcon width={28} height={28} />
          {burst?.type === 'record' && (
            <span className="particles" aria-hidden="true">
              {PARTICLES.map((i) => (
                <i key={i} style={{ '--a': `${i * 36}deg`, '--d': `${(i % 3) * 60}ms` }} />
              ))}
            </span>
          )}
        </div>

        <div className="streak-main">
          <span className="streak-label">
            STREAK
            {isRecordRun && (
              <span key={burst?.type === 'record' ? burst.id : 'static'} className={`record-pill ${burst?.type === 'record' ? 'is-new' : ''}`}>
                {burst?.type === 'record' ? 'Nuevo récord' : 'Récord'}
              </span>
            )}
          </span>
          <span className="streak-count">
            <RollingNumber value={display} />
            <span className="streak-unit">{current.count === 1 ? 'día' : 'días'}</span>
          </span>
        </div>

        <dl className="streak-meta">
          <div>
            <dt>Mejor</dt>
            <dd>
              {best.count} {best.count === 1 ? 'día' : 'días'}
            </dd>
          </div>
          <div>
            <dt>Desde</dt>
            <dd>{current.start ? formatRelative(current.start) : '—'}</dd>
          </div>
        </dl>
      </div>

      {/* Aviso amable cuando una racha termina */}
      <div className={`streak-ended ${ended ? 'is-visible' : ''}`} aria-live="polite">
        <div className="streak-ended-clip">
          <div className="streak-ended-inner">
            <p>
              Tu racha de <strong>{ended?.count ?? 0} días</strong> ha terminado. Tu mejor marca sigue siendo{' '}
              <strong>{best.count} días</strong>. Hoy es un buen día para empezar otra.
            </p>
            <button type="button" className="icon-btn" onClick={dismissEnded} aria-label="Cerrar aviso">
              <CloseIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Semana */}
      <div className="week-head">
        <span key={offset} className="week-title">
          {weekLabel(days, offset)}
        </span>
        <div className="week-nav">
          <button type="button" className="icon-btn" onClick={() => goWeek(-1)} aria-label="Semana anterior">
            <ChevronIcon style={{ transform: 'rotate(90deg)' }} />
          </button>
          <button type="button" className="icon-btn" onClick={() => goWeek(1)} disabled={offset === 0} aria-label="Semana siguiente">
            <ChevronIcon style={{ transform: 'rotate(-90deg)' }} />
          </button>
        </div>
      </div>

      <div key={offset} className={`week ${direction > 0 ? 'from-right' : direction < 0 ? 'from-left' : ''}`}>
        {days.map((iso, i) => (
          <DayDot
            key={iso}
            iso={iso}
            index={i}
            label={WEEKDAY_LETTERS[i]}
            status={dayStatus(iso, log, today, firstDay)}
            selected={iso === selected}
            burst={burst && iso === today}
            onSelect={setSelected}
          />
        ))}
      </div>

      {/* Detalle del día + historial */}
      <div className="streak-foot">
        <p key={selected + selStatus} className="day-detail">
          <strong>{detail.label}</strong>
          <span>{detail.text}</span>
        </p>
        <button
          type="button"
          className={`history-toggle ${historyOpen ? 'is-open' : ''}`}
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen((v) => !v)}
        >
          Historial
          <ChevronIcon />
        </button>
      </div>

      <div className={`history-reveal ${historyOpen ? 'is-open' : ''}`}>
        <div className="history-clip">
          <MonthHistory log={log} today={today} firstDay={firstDay} />
        </div>
      </div>
    </section>
  )
}
