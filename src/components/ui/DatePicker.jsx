import { useState } from 'react'
import { Popover, usePopover } from './Popover'
import { CalendarIcon, ChevronIcon } from '../Icons'
import { addDays, formatRelative, monthCells, parseISO, toISO, todayISO } from '../../utils/dates'
import { formatDate } from '../../utils/format'

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export default function DatePicker({ value, onChange, label = 'Fecha límite' }) {
  const pop = usePopover()
  const [view, setView] = useState(() => (value ? parseISO(value) : new Date()))
  const [direction, setDirection] = useState(0)

  const today = todayISO()
  const monthKey = `${view.getFullYear()}-${view.getMonth()}`
  const monthName = formatDate(view, { month: 'long' })

  const openPicker = () => {
    setView(value ? parseISO(value) : new Date())
    setDirection(0)
    pop.setOpen(true)
  }

  const go = (n) => {
    setDirection(n)
    setView((v) => new Date(v.getFullYear(), v.getMonth() + n, 1))
  }

  const pick = (iso) => {
    onChange(iso)
    pop.close()
  }

  const quick = [
    { label: 'Hoy', iso: today },
    { label: 'Mañana', iso: toISO(addDays(new Date(), 1)) },
    { label: 'En una semana', iso: toISO(addDays(new Date(), 7)) },
  ]

  return (
    <>
      <button
        type="button"
        ref={pop.triggerRef}
        className={`field date-trigger ${pop.open ? 'is-open' : ''} ${value ? 'has-value' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={pop.open}
        aria-label={label}
        onClick={() => (pop.open ? pop.close() : openPicker())}
      >
        <CalendarIcon width={15} height={15} />
        <span className="field-text">{value ? formatRelative(value) : 'Fecha'}</span>
      </button>

      <Popover open={pop.open} triggerRef={pop.triggerRef} panelRef={pop.panelRef} matchWidth={false} mobileSheet onClose={pop.close} className="calendar">
        <div className="cal-quick">
          {quick.map((q) => (
            <button key={q.label} type="button" className={`chip ${value === q.iso ? 'is-selected' : ''}`} onClick={() => pick(q.iso)}>
              {q.label}
            </button>
          ))}
          {value && (
            <button type="button" className="chip chip-muted" onClick={() => pick('')}>
              Quitar
            </button>
          )}
        </div>

        <div className="cal-head">
          <span key={monthKey} className="cal-title">
            {monthName} <span className="cal-year">{view.getFullYear()}</span>
          </span>
          <div className="cal-nav">
            <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Mes anterior">
              <ChevronIcon style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Mes siguiente">
              <ChevronIcon style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>

        <div className="cal-week">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div key={monthKey} className={`cal-grid ${direction > 0 ? 'from-right' : direction < 0 ? 'from-left' : 'fade'}`}>
          {monthCells(view).map((c) => (
            <button
              key={c.iso}
              type="button"
              className={[
                'cal-day',
                c.outside && 'is-outside',
                c.iso === today && 'is-today',
                c.iso === value && 'is-selected',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => pick(c.iso)}
              aria-label={formatDate(c.date, { dateStyle: 'full' })}
            >
              {c.date.getDate()}
            </button>
          ))}
        </div>
      </Popover>
    </>
  )
}
