import { useState } from 'react'
import { ChevronIcon } from '../Icons'
import { monthCells, parseISO } from '../../utils/dates'
import { activeDays, dayStatus, monthStats, nextDay, prevDay } from '../../utils/streak'
import { formatDate } from '../../utils/format'

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export default function MonthHistory({ log, today, firstDay }) {
  const [view, setView] = useState(() => parseISO(today))
  const [direction, setDirection] = useState(0)

  const y = view.getFullYear()
  const m = view.getMonth()
  const t = parseISO(today)
  const isCurrentMonth = y === t.getFullYear() && m === t.getMonth()
  const stats = monthStats(log, y, m, today, firstDay)
  const total = activeDays(log).length
  const monthKey = `${y}-${m}`
  const isActive = (iso) => (log[iso] ?? 0) > 0
  // Quita la última fila si es entera del mes siguiente
  const all = monthCells(view)
  const cells = all.slice(35).every((c) => c.outside) ? all.slice(0, 35) : all

  const go = (n) => {
    setDirection(n)
    setView(new Date(y, m + n, 1))
  }

  return (
    <div className="history">
      <div className="history-head">
        <span key={monthKey} className="history-title">
          {formatDate(view, { month: 'long' })} <span>{y}</span>
        </span>
        <div className="history-nav">
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Mes anterior">
            <ChevronIcon style={{ transform: 'rotate(90deg)' }} />
          </button>
          <button type="button" className="icon-btn" onClick={() => go(1)} disabled={isCurrentMonth} aria-label="Mes siguiente">
            <ChevronIcon style={{ transform: 'rotate(-90deg)' }} />
          </button>
        </div>
      </div>

      <div className="history-week">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div key={monthKey} className={`history-grid ${direction > 0 ? 'from-right' : direction < 0 ? 'from-left' : ''}`}>
        {cells.map((c, i) => {
          if (c.outside) return <span key={c.iso} className="hday is-outside" />
          const status = dayStatus(c.iso, log, today, firstDay)
          // Días seguidos se unen visualmente (dentro de la misma fila)
          const joinL = status === 'done' && i % 7 !== 0 && !cells[i - 1].outside && isActive(prevDay(c.iso))
          const joinR = status === 'done' && i % 7 !== 6 && !cells[i + 1]?.outside && isActive(nextDay(c.iso))
          return (
            <span
              key={c.iso}
              className={`hday ${joinL ? 'join-l' : ''} ${joinR ? 'join-r' : ''}`}
              data-status={status}
              title={formatDate(c.date, { dateStyle: 'long' })}
            >
              <span>{c.date.getDate()}</span>
            </span>
          )
        })}
      </div>

      <div className="history-stats">
        <div className="hstat">
          <strong>{stats.active}</strong>
          <span>Días activos</span>
        </div>
        <div className="hstat">
          <strong>
            {stats.ratio}
            <small>%</small>
          </strong>
          <span>Constancia</span>
        </div>
        <div className="hstat">
          <strong>{total}</strong>
          <span>En total</span>
        </div>
      </div>
    </div>
  )
}
