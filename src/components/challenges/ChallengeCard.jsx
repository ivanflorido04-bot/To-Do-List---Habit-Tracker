import HabitIcon from '../habits/HabitIcon'
import { CheckIcon, PlusIcon } from '../Icons'
import { Ring, StatusChip, fmtDate, remainingText } from './shared'
import { TYPE_LABEL, dailyState, effectiveDeadline, progress, status } from '../../utils/challenges'
import { onColor } from '../../utils/habits'

export default function ChallengeCard({ challenge: c, today, index = 0, onOpen, onToggleToday, onAdd, preview = false }) {
  const st = status(c, today)
  const p = progress(c, today)
  const pct = Math.round(p.pct * 100)
  const daily = c.type === 'daily' ? dailyState(c, today) : null
  const deadline = effectiveDeadline(c, today)
  const live = ['active', 'overdue'].includes(st)

  let meta
  if (c.type === 'daily') meta = st === 'scheduled' ? `Empieza el ${fmtDate(c.startDate)}` : `${daily.remaining} día${daily.remaining === 1 ? '' : 's'} restante${daily.remaining === 1 ? '' : 's'}`
  else if (deadline) meta = remainingText(deadline, today)
  else meta = 'Sin fecha límite'

  const Tag = preview ? 'div' : 'article'
  return (
    <Tag
      className={`glass c-card s-${st} ${preview ? 'is-preview' : ''}`}
      style={{ '--h': c.color, '--on-h': onColor(c.color), '--i': index }}
      onClick={preview ? undefined : () => onOpen?.(c.id)}
      onKeyDown={preview ? undefined : (e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && (e.preventDefault(), onOpen?.(c.id))}
      tabIndex={preview ? undefined : 0}
      role={preview ? undefined : 'button'}
      aria-label={preview ? undefined : `${c.name}, ${pct}%`}
    >
      <header className="c-card-head">
        <span className="habit-icon-tile">
          <HabitIcon name={c.icon} size={22} />
        </span>
        <div className="c-card-title">
          <h3>{c.name}</h3>
          <span className="c-type">{TYPE_LABEL[c.type]}</span>
        </div>
        <StatusChip status={st} />
      </header>

      {c.description && <p className="c-desc">{c.description}</p>}

      <div className="c-progress">
        <div className="c-progress-row">
          <span className="c-progress-label">{p.label}</span>
          <span className="c-progress-pct">{pct}%</span>
        </div>
        <span className="c-bar">
          <span style={{ transform: `scaleX(${p.pct})` }} />
        </span>
      </div>

      <footer className="c-card-foot">
        <span>
          {fmtDate(c.startDate)}
          {c.type === 'daily' && ` → ${fmtDate(daily.endDate)}`}
          {deadline && ` → ${fmtDate(deadline)}`}
        </span>
        <span className={`c-meta ${st === 'overdue' ? 'is-alert' : ''}`}>{meta}</span>

        {/* Acción rápida: marcar hoy (Daily) o +1 (Quantity) */}
        {!preview && live && c.type === 'daily' && daily.today !== 'locked' && (
          <button
            type="button"
            className="c-quick"
            role="checkbox"
            aria-checked={daily.today === 'done'}
            aria-label={daily.today === 'done' ? 'Desmarcar hoy' : 'Marcar hoy como completado'}
            onClick={(e) => (e.stopPropagation(), onToggleToday?.(c.id))}
          >
            <CheckIcon width={16} height={16} />
          </button>
        )}
        {!preview && live && c.type === 'quantity' && (
          <button type="button" className="c-quick is-add" aria-label={`Añadir 1 ${c.quantity.unit}`} onClick={(e) => (e.stopPropagation(), onAdd?.(c.id, 1))}>
            <PlusIcon width={16} height={16} />
          </button>
        )}
        {st === 'completed' && (
          <span className="c-done-badge" aria-hidden="true">
            <Ring pct={1} size={22} stroke={3} />
          </span>
        )}
      </footer>
    </Tag>
  )
}
