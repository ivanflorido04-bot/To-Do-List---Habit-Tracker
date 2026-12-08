import { useEffect, useRef, useState } from 'react'
import HabitIcon from '../habits/HabitIcon'
import RollingNumber from '../streak/RollingNumber'
import { CheckIcon, MinusIcon, PauseIcon, PencilIcon, PlayIcon, PlusIcon, TrashIcon } from '../Icons'
import { Ring, StatusChip, fmtDate, remainingText } from './shared'
import { parseISO } from '../../utils/dates'
import { onColor } from '../../utils/habits'
import { TYPE_LABEL, dailyState, effectiveDeadline, goalState, pausedDaysUntil, progress, quantityState, status } from '../../utils/challenges'
import { formatDate } from '../../utils/format'

const WEEK = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const CELL_TEXT = { done: 'Completado', missed: 'No completado: el reto terminó aquí', paused: 'En pausa', today: 'Hoy · pendiente', future: 'Próximamente', void: 'Sin efecto (reto terminado)' }
const fmtTime = (iso) => formatDate(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '')

function DailyPanel({ c, today, api }) {
  const s = dailyState(c, today)
  const offset = (parseISO(c.startDate).getDay() + 6) % 7
  const canAct = s.today === 'pending' || s.today === 'done'
  const todayText = {
    pending: 'Marcar hoy como completado',
    done: 'Hoy completado · toca para corregir',
    paused: 'Reto en pausa',
    scheduled: `Empieza el ${fmtDate(c.startDate)}`,
    locked: s.completed ? 'Reto completado' : 'El reto ha terminado',
  }[s.today]
  return (
    <>
      <button type="button" className={`c-today ${s.today === 'done' ? 'is-done' : ''}`} disabled={!canAct} onClick={() => api.toggleToday(c.id)} aria-pressed={s.today === 'done'}>
        <span className="c-today-check">
          <CheckIcon width={18} height={18} />
        </span>
        {todayText}
      </button>

      <div className="c-stats">
        <div><dt>Completados</dt><dd><RollingNumber value={s.done} /></dd></div>
        <div><dt>Restantes</dt><dd><RollingNumber value={s.remaining} /></dd></div>
        <div><dt>Racha actual</dt><dd><RollingNumber value={s.current} /></dd></div>
        <div><dt>Mejor racha</dt><dd><RollingNumber value={s.best} /></dd></div>
      </div>

      <div className="c-block">
        <h4>Calendario</h4>
        <div className="c-cal-week">{WEEK.map((d) => <span key={d}>{d}</span>)}</div>
        <div className="c-cal">
          {Array.from({ length: offset }, (_, i) => <span key={`o${i}`} />)}
          {s.timeline.map((d, i) => (
            <span
              key={d.date + d.status}
              className={`c-cal-day ${d.date === today ? 'is-today' : ''}`}
              data-status={d.status}
              style={{ '--i': i }}
              title={`${fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${CELL_TEXT[d.status]}`}
            >
              {parseISO(d.date).getDate()}
            </span>
          ))}
        </div>
        <div className="c-legend">
          <span><i data-status="done" />Completado</span>
          <span><i data-status="paused" />Pausa</span>
          <span><i data-status="missed" />Perdido</span>
        </div>
      </div>
    </>
  )
}

function QuantityPanel({ c, api, live, canReduce }) {
  const s = quantityState(c)
  const [amount, setAmount] = useState(1)
  const unit = c.quantity.unit
  const add = (d) => api.addQuantity(c.id, d)
  return (
    <>
      <div className="c-counter">
        <button type="button" className="c-counter-btn" onClick={() => add(-1)} disabled={!canReduce || s.value <= 0} aria-label={`Restar 1 ${unit}`}>
          <MinusIcon width={20} height={20} />
        </button>
        <div className="c-counter-value">
          <strong><RollingNumber value={s.value} /></strong>
          <span>de {s.target} {unit}</span>
        </div>
        <button type="button" className="c-counter-btn is-plus" onClick={() => add(1)} disabled={!live || s.completed} aria-label={`Sumar 1 ${unit}`}>
          <PlusIcon width={20} height={20} />
        </button>
      </div>
      <div className="c-amount">
        <input className="c-amount-input" type="number" inputMode="numeric" min={1} value={amount} onChange={(e) => setAmount(Math.max(1, Math.round(Number(e.target.value) || 1)))} aria-label="Cantidad" disabled={!canReduce} />
        <button type="button" className="chip" onClick={() => add(amount)} disabled={!live || s.completed}>Añadir {amount}</button>
        <button type="button" className="chip" onClick={() => add(-amount)} disabled={!canReduce || s.value <= 0}>Restar {amount}</button>
      </div>
      <div className="c-block">
        <h4>Historial</h4>
        {c.quantity.entries.length === 0 ? (
          <p className="c-empty-line">Todavía no hay progreso registrado.</p>
        ) : (
          <ul className="c-history">
            {[...c.quantity.entries].reverse().slice(0, 12).map((e) => (
              <li key={e.id}>
                <strong className={e.delta < 0 ? 'is-neg' : ''}>{e.delta > 0 ? '+' : '−'}{Math.abs(e.delta)} {unit}</strong>
                <span>{fmtTime(e.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function GoalPanel({ c, api, live, st }) {
  const s = goalState(c)
  return (
    <>
      <div className="c-block">
        <h4>Hitos · {s.done} de {s.total}</h4>
        <ul className="c-milestones">
          {c.goal.milestones.map((m, i) => (
            <li key={m.id} style={{ '--i': i }}>
              <button type="button" role="checkbox" aria-checked={m.done} className={`c-ms ${m.done ? 'is-done' : ''}`} disabled={!live} onClick={() => api.toggleMilestone(c.id, m.id)}>
                <span className="c-ms-check"><CheckIcon width={13} height={13} /></span>
                <span className="c-ms-title">{m.title}</span>
                {m.doneAt && <span className="c-ms-date">{fmtTime(m.doneAt)}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {s.allDone && st !== 'completed' && st !== 'deleted' && (
        <div className="c-confirm">
          <p>Has completado todos los hitos. ¿Das el objetivo por conseguido?</p>
          <button type="button" className="btn btn-habit" onClick={() => api.confirmGoal(c.id)} disabled={c.paused}>Confirmar finalización</button>
        </div>
      )}
      {st === 'completed' && (
        <button type="button" className="chip c-reopen" onClick={() => api.reopenGoal(c.id)}>Reabrir objetivo</button>
      )}
    </>
  )
}

export default function ChallengeDetail({ challenge: c, today, api, onEdit, onClose }) {
  const st = status(c, today)
  const p = progress(c, today)
  const pct = Math.round(p.pct * 100)
  const deadline = effectiveDeadline(c, today)
  const daily = c.type === 'daily' ? dailyState(c, today) : null
  const paused = pausedDaysUntil(c, today)
  const live = ['active', 'overdue'].includes(st)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Celebración al completarse mientras el detalle está abierto
  const prev = useRef(st)
  const [celebrate, setCelebrate] = useState(false)
  useEffect(() => {
    if (st === 'completed' && prev.current !== 'completed') {
      setCelebrate(true)
      const t = setTimeout(() => setCelebrate(false), 1600)
      prev.current = st
      return () => clearTimeout(t)
    }
    prev.current = st
  }, [st])

  return (
    <div className={`c-detail s-${st}`} style={{ '--h': c.color, '--on-h': onColor(c.color) }}>
      <header className="c-detail-head">
        <span className="habit-icon-tile"><HabitIcon name={c.icon} size={22} /></span>
        <div className="c-card-title">
          <h2 id="challenge-detail-title">{c.name}</h2>
          <span className="c-type">{TYPE_LABEL[c.type]}</span>
        </div>
        <StatusChip status={st} />
      </header>
      {c.description && <p className="c-detail-desc">{c.description}</p>}

      <div className={`c-hero ${celebrate ? 'is-celebrating' : ''}`}>
        <Ring pct={p.pct} size={168} stroke={10} className="c-hero-ring">
          <strong><RollingNumber value={pct} /><small>%</small></strong>
          <span>{p.label}</span>
        </Ring>
        {celebrate && <span className="c-burst" aria-hidden="true" />}
      </div>

      <dl className="c-info">
        <div><dt>Inicio</dt><dd>{fmtDate(c.startDate, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
        {c.type === 'daily' && <div><dt>{st === 'completed' ? 'Completado' : st === 'failed' ? 'Terminó' : 'Fin previsto'}</dt><dd>{fmtDate(daily.completedOn ?? daily.failedOn ?? daily.endDate, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>}
        {deadline && <div><dt>Fecha límite</dt><dd>{fmtDate(deadline, { day: 'numeric', month: 'short', year: 'numeric' })}{paused > 0 && <small> (+{paused} por pausa)</small>}</dd></div>}
        {c.type !== 'daily' && !deadline && <div><dt>Fecha límite</dt><dd>Sin fecha límite</dd></div>}
        {deadline && st !== 'completed' && <div><dt>Tiempo restante</dt><dd className={st === 'overdue' ? 'is-alert' : ''}>{remainingText(deadline, today)}</dd></div>}
        {c.type === 'daily' && live && <div><dt>Tiempo restante</dt><dd>{daily.remaining} días</dd></div>}
      </dl>

      {st === 'failed' && <p className="c-note">El reto terminó el {fmtDate(daily.failedOn, { day: 'numeric', month: 'long' })} porque ese día no se completó. Tu mejor racha fue de {daily.best} días.</p>}
      {st === 'overdue' && <p className="c-note">La fecha límite ha pasado, pero el reto sigue abierto: puedes terminarlo igualmente.</p>}

      {c.type === 'daily' && <DailyPanel c={c} today={today} api={api} />}
      {c.type === 'quantity' && <QuantityPanel c={c} api={api} live={live} canReduce={live || st === 'completed'} />}
      {c.type === 'goal' && <GoalPanel c={c} api={api} live={live} st={st} />}

      <div className="c-actions">
        {st === 'deleted' ? (
          <button type="button" className="btn btn-habit" onClick={() => api.restore(c.id)}>Restaurar reto</button>
        ) : confirmDelete ? (
          <div className="c-delete-confirm">
            <p>¿Eliminar <strong>{c.name}</strong>? Se guardará en el historial y podrás restaurarlo.</p>
            <div>
              <button type="button" className="btn btn-glass" onClick={() => setConfirmDelete(false)}>Cancelar</button>
              <button type="button" className="btn btn-danger" onClick={() => (api.remove(c.id), onClose())}>Eliminar</button>
            </div>
          </div>
        ) : (
          <>
            {['active', 'overdue', 'scheduled'].includes(st) && (
              <button type="button" className="btn btn-glass" onClick={() => api.pause(c.id)}><PauseIcon width={14} height={14} /> Pausar</button>
            )}
            {st === 'paused' && (
              <button type="button" className="btn btn-habit" onClick={() => api.resume(c.id)}><PlayIcon width={14} height={14} /> Reanudar</button>
            )}
            <button type="button" className="btn btn-glass" onClick={() => onEdit(c)}><PencilIcon width={14} height={14} /> Editar</button>
            <button type="button" className="btn btn-glass c-delete" onClick={() => setConfirmDelete(true)}><TrashIcon width={14} height={14} /> Eliminar</button>
          </>
        )}
        <button type="button" className="btn btn-glass c-close" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  )
}
