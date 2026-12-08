import { useState } from 'react'
import HabitCard from './HabitCard'
import HabitForm from './HabitForm'
import HabitIcon from './HabitIcon'
import Sheet from '../ui/Sheet'
import { ChevronIcon, PlusIcon } from '../Icons'
import { MAX_HABITS } from '../../utils/habits'
import { formatDate } from '../../utils/format'

export default function HabitsSection({ habitsApi, onCompleted, onToggled }) {
  const { today, habits, archived, log, addHabit, updateHabit, archiveHabit, restoreHabit, toggleToday } = habitsApi
  // El contenido del panel se conserva mientras se anima el cierre
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheet, setSheetData] = useState(null) // { mode: 'new' } | { mode: 'edit', habit }
  const setSheet = (value) => {
    if (value) setSheetData(value)
    setSheetOpen(Boolean(value))
  }
  const [showArchived, setShowArchived] = useState(false)

  const doneToday = habits.filter((h) => log[h.id]?.[today]).length
  const dateText = formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })
  const full = habits.length >= MAX_HABITS

  const handleToggle = (id) => {
    const done = toggleToday(id)
    const habit = habits.find((h) => h.id === id)
    if (done) onCompleted?.(habit)
    onToggled?.(habit, done)
    return done
  }

  const submit = (input) => {
    const res = sheet?.mode === 'edit' ? updateHabit(sheet.habit.id, input) : addHabit(input)
    if (res.ok) setSheet(null)
    return res
  }

  return (
    <div className="habits">
      <header className="hero habits-hero">
        <div>
          <p className="hero-date">{dateText}</p>
          <h1>Mis hábitos</h1>
          <p className="hero-sub">
            {habits.length === 0
              ? 'Crea tu primer hábito para empezar'
              : `${doneToday} de ${habits.length} completado${habits.length === 1 ? '' : 's'} hoy`}
          </p>
        </div>
        {habits.length > 0 && (
          <button type="button" className="btn btn-primary new-habit" onClick={() => setSheet({ mode: 'new' })} disabled={full} title={full ? `Máximo ${MAX_HABITS} hábitos` : undefined}>
            <PlusIcon width={16} height={16} />
            Nuevo hábito
          </button>
        )}
      </header>

      {habits.length > 0 && (
        <div className="habits-progress" aria-hidden="true">
          <span style={{ width: `${(doneToday / habits.length) * 100}%` }} />
        </div>
      )}

      {habits.length === 0 ? (
        <div className="glass habits-empty">
          <span className="habits-empty-icon">
            <HabitIcon name="sparkle" size={28} />
          </span>
          <strong>Construye tus hábitos, un día a la vez</strong>
          <p>Crea hábitos diarios, márcalos con un check y mira cómo se llena tu calendario.</p>
          <button type="button" className="btn btn-primary" onClick={() => setSheet({ mode: 'new' })}>
            <PlusIcon width={16} height={16} />
            Crear hábito
          </button>
        </div>
      ) : (
        <div className="habits-grid">
          {habits.map((h, i) => (
            <HabitCard
              key={h.id}
              habit={h}
              index={i}
              days={log[h.id] ?? {}}
              today={today}
              onToggle={handleToggle}
              onEdit={(habit) => setSheet({ mode: 'edit', habit })}
              onArchive={archiveHabit}
            />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <div className="archived">
          <button type="button" className={`history-toggle ${showArchived ? 'is-open' : ''}`} onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived}>
            Eliminados ({archived.length})
            <ChevronIcon />
          </button>
          <div className={`history-reveal ${showArchived ? 'is-open' : ''}`}>
            <div className="history-clip">
              <ul className="archived-list">
                {archived.map((h) => (
                  <li key={h.id} style={{ '--h': h.color }}>
                    <span className="habit-icon-tile is-small">
                      <HabitIcon name={h.icon} size={16} />
                    </span>
                    <span className="archived-name">{h.name}</span>
                    <span className="archived-meta">{Object.keys(log[h.id] ?? {}).length} días registrados</span>
                    <button type="button" className="chip" onClick={() => restoreHabit(h.id)} disabled={full}>
                      Restaurar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <Sheet open={sheetOpen} onClose={() => setSheet(null)} labelledBy="habit-form-title">
        {sheet && (
          <HabitForm
            key={sheet.mode === 'edit' ? sheet.habit.id : `new-${sheetOpen}`}
            initial={sheet.mode === 'edit' ? sheet.habit : null}
            onSubmit={submit}
            onCancel={() => setSheet(null)}
          />
        )}
      </Sheet>
    </div>
  )
}
