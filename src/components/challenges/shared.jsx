import { parseISO } from '../../utils/dates'
import { daysLeft } from '../../utils/challenges'
import { formatDate } from '../../utils/format'

export const STATUS_LABEL = {
  active: 'En curso',
  scheduled: 'Programado',
  paused: 'En pausa',
  overdue: 'Vencido',
  completed: 'Completado',
  failed: 'Fallido',
  deleted: 'Eliminado',
}

export const fmtDate = (iso, opts = { day: 'numeric', month: 'short' }) =>
  iso ? formatDate(parseISO(iso), opts).replace('.', '') : '—'

export function remainingText(iso, today) {
  const n = daysLeft(iso, today)
  if (n == null) return null
  if (n < 0) return `Venció hace ${-n} día${n === -1 ? '' : 's'}`
  if (n === 0) return 'Vence hoy'
  return `${n} día${n === 1 ? '' : 's'} restante${n === 1 ? '' : 's'}`
}

// Anillo de progreso animado
export function Ring({ pct, size = 64, stroke = 6, className = '', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className={`c-ring ${className}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="c-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle
          className="c-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, pct)))}
        />
      </svg>
      {children && <span className="c-ring-center">{children}</span>}
    </span>
  )
}

export function StatusChip({ status }) {
  return <span className={`c-status s-${status}`}>{STATUS_LABEL[status]}</span>
}
