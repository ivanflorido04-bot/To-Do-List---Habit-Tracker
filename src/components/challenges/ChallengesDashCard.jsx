import HabitIcon from '../habits/HabitIcon'
import { ChevronIcon, PlusIcon } from '../Icons'
import { Ring, remainingText } from './shared'
import { TYPE_LABEL, dailyState, effectiveDeadline, featured, goalState, progress, quantityState, status } from '../../utils/challenges'
import { onColor } from '../../utils/habits'

// Tarjeta compacta del dashboard: solo el reto destacado y un acceso a la sección
export default function ChallengesDashCard({ api, onOpenSection }) {
  const { all, today } = api
  const c = featured(all, today)
  const activeCount = all.filter((x) => ['active', 'overdue', 'scheduled', 'paused'].includes(status(x, today))).length

  if (!c) {
    return (
      <button type="button" className="glass c-dash is-empty" onClick={onOpenSection}>
        <span className="c-dash-icon"><HabitIcon name="run" size={20} /></span>
        <span className="c-dash-body">
          <span className="c-dash-eyebrow">CHALLENGES</span>
          <strong>{activeCount ? 'Tus retos están en pausa o programados' : all.length ? 'Sin retos activos · crea uno nuevo' : 'Crea tu primer reto'}</strong>
        </span>
        <span className="c-dash-go">{activeCount ? <ChevronIcon style={{ transform: 'rotate(-90deg)' }} /> : <PlusIcon width={16} height={16} />}</span>
      </button>
    )
  }

  const p = progress(c, today)
  let meta
  if (c.type === 'daily') {
    const s = dailyState(c, today)
    meta = `${s.remaining} día${s.remaining === 1 ? '' : 's'} restante${s.remaining === 1 ? '' : 's'}${s.today === 'pending' ? ' · hoy pendiente' : ''}`
  } else if (c.type === 'quantity') {
    const s = quantityState(c)
    meta = `Faltan ${s.target - s.value} ${c.quantity.unit}`
  } else {
    const s = goalState(c)
    meta = `${s.total - s.done} hito${s.total - s.done === 1 ? '' : 's'} pendiente${s.total - s.done === 1 ? '' : 's'}`
  }
  const dl = effectiveDeadline(c, today)

  return (
    <button type="button" className="glass c-dash" style={{ '--h': c.color, '--on-h': onColor(c.color) }} onClick={onOpenSection} aria-label={`Challenges: ${c.name}, ${Math.round(p.pct * 100)}%. Abrir retos`}>
      <Ring pct={p.pct} size={52} stroke={5}>
        <span className="c-dash-ring-icon"><HabitIcon name={c.icon} size={18} /></span>
      </Ring>
      <span className="c-dash-body">
        <span className="c-dash-eyebrow">CHALLENGES · {activeCount} activo{activeCount === 1 ? '' : 's'}</span>
        <strong>{c.name}</strong>
        <span className="c-dash-meta">
          {TYPE_LABEL[c.type]} · {meta}
          {dl && ` · ${remainingText(dl, today)}`}
        </span>
      </span>
      <span className="c-dash-pct">{Math.round(p.pct * 100)}%</span>
      <span className="c-dash-go"><ChevronIcon style={{ transform: 'rotate(-90deg)' }} /></span>
    </button>
  )
}
