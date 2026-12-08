import { CheckIcon } from '../Icons'
import { parseISO } from '../../utils/dates'
import { formatDate } from '../../utils/format'

export const STATUS_TEXT = {
  done: 'completado',
  today: 'hoy, pendiente',
  future: 'próximamente',
  missed: 'sin actividad',
  idle: 'sin registro',
}

export default function DayDot({ iso, label, status, selected, burst, index, onSelect }) {
  const date = parseISO(iso)
  const full = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <button
      type="button"
      className={`day ${selected ? 'is-selected' : ''} ${burst ? 'is-burst' : ''}`}
      data-status={status}
      style={{ '--i': index }}
      aria-pressed={selected}
      aria-label={`${full}: ${STATUS_TEXT[status]}`}
      onClick={() => onSelect(iso)}
    >
      <span className="day-label">{label}</span>
      <span className="day-circle">
        {status === 'done' && <CheckIcon className="day-check" width={14} height={14} />}
        {status === 'today' && (
          <svg className="day-progress" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="16" />
          </svg>
        )}
        {status === 'missed' && <span className="day-miss" />}
      </span>
      <span className="day-num">{date.getDate()}</span>
    </button>
  )
}
