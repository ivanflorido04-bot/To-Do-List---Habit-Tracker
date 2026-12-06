import { useState } from 'react'
import HabitIcon from './HabitIcon'
import Heatmap from './Heatmap'
import RollingNumber from '../streak/RollingNumber'
import { Popover, usePopover } from '../ui/Popover'
import { CheckIcon, PencilIcon, TrashIcon } from '../Icons'
import { createdDay, habitStats, onColor } from '../../utils/habits'

function SmallFlame({ lit }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" className={`small-flame ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <path fill="currentColor" d="M12.6 2.2c.4 2.6-.5 4.4-1.9 5.9-1.5 1.6-3.7 3.3-3.7 6.6A5 5 0 0 0 12 19.8a5 5 0 0 0 5-5.1c0-1.9-.8-3.4-1.6-4.4-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.6-.9-10.7Z" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  )
}

export default function HabitCard({ habit, days, today, index, onToggle, onEdit, onArchive }) {
  const stats = habitStats(habit, days, today)
  const pop = usePopover()
  const [confirming, setConfirming] = useState(false)
  const [burst, setBurst] = useState(0)

  const toggle = () => {
    const done = onToggle(habit.id)
    if (done) setBurst(Date.now())
  }

  return (
    <article
      className={`glass habit-card ${stats.doneToday ? 'is-done' : ''}`}
      style={{ '--h': habit.color, '--on-h': onColor(habit.color), '--i': index }}
    >
      <header className="habit-head">
        <span className="habit-icon-tile">
          <HabitIcon name={habit.icon} size={22} />
        </span>
        <div className="habit-title">
          <h3>{habit.name}</h3>
          <span className="habit-state">{stats.doneToday ? 'Completado hoy' : 'Pendiente hoy'}</span>
        </div>

        <button
          type="button"
          ref={pop.triggerRef}
          className="icon-btn habit-more"
          aria-label={`Opciones de ${habit.name}`}
          aria-expanded={pop.open}
          onClick={() => {
            setConfirming(false)
            pop.toggle()
          }}
        >
          <MoreIcon />
        </button>

        <button
          type="button"
          role="checkbox"
          aria-checked={stats.doneToday}
          aria-label={stats.doneToday ? `Desmarcar ${habit.name}` : `Completar ${habit.name}`}
          className="habit-check"
          onClick={toggle}
        >
          {burst > 0 && stats.doneToday && <span key={burst} className="habit-check-burst" aria-hidden="true" />}
          <CheckIcon width={20} height={20} />
        </button>
      </header>

      <Heatmap days={days} today={today} start={createdDay(habit)} color={habit.color} />

      <dl className="habit-stats">
        <div>
          <dt>Racha</dt>
          <dd>
            <SmallFlame lit={stats.current > 0} />
            <RollingNumber value={stats.current} />
          </dd>
        </div>
        <div>
          <dt>Mejor</dt>
          <dd>
            <RollingNumber value={stats.best} />
          </dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>
            <RollingNumber value={stats.total} />
          </dd>
        </div>
        <div>
          <dt>Cumplimiento</dt>
          <dd>
            {stats.rate == null ? (
              <span className="habit-na">—</span>
            ) : (
              <>
                <RollingNumber value={stats.rate} />
                <small>%</small>
              </>
            )}
          </dd>
        </div>
      </dl>

      <Popover open={pop.open} triggerRef={pop.triggerRef} panelRef={pop.panelRef} align="end" matchWidth={false}>
        {!confirming ? (
          <ul className="menu" role="menu">
            <li
              role="menuitem"
              tabIndex={0}
              className="menu-item"
              style={{ '--i': 0 }}
              onClick={() => {
                pop.close()
                onEdit(habit)
              }}
              onKeyDown={(e) => e.key === 'Enter' && (pop.close(), onEdit(habit))}
            >
              <PencilIcon width={16} height={16} />
              <span>Editar</span>
            </li>
            <li
              role="menuitem"
              tabIndex={0}
              className="menu-item is-danger"
              style={{ '--i': 1 }}
              onClick={() => setConfirming(true)}
              onKeyDown={(e) => e.key === 'Enter' && setConfirming(true)}
            >
              <TrashIcon width={16} height={16} />
              <span>Eliminar</span>
            </li>
          </ul>
        ) : (
          <div className="menu-confirm">
            <p>
              ¿Eliminar <strong>{habit.name}</strong>? Su historial se conserva y podrás restaurarlo.
            </p>
            <div>
              <button type="button" className="btn btn-glass" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  pop.close()
                  onArchive(habit.id)
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
        )}
      </Popover>
    </article>
  )
}
