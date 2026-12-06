import { useState } from 'react'
import HabitIcon from './HabitIcon'
import { HABIT_COLORS, HABIT_ICONS, MAX_NAME, onColor } from '../../utils/habits'

const SUGGESTIONS = [
  { name: 'Reading', icon: 'book' },
  { name: 'Training', icon: 'dumbbell' },
  { name: 'Studying', icon: 'study' },
  { name: 'Drinking Water', icon: 'water' },
  { name: 'Skincare', icon: 'sparkle' },
]

export default function HabitForm({ initial, onSubmit, onCancel }) {
  const editing = Boolean(initial)
  const [name, setName] = useState(initial?.name ?? '')
  const [icon, setIcon] = useState(initial?.icon ?? HABIT_ICONS[0])
  const [color, setColor] = useState(initial?.color ?? HABIT_COLORS[0])
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const res = onSubmit({ name, icon, color })
    if (res && !res.ok) setError(res.error)
  }

  return (
    <form className="habit-form" onSubmit={submit} style={{ '--h': color, '--on-h': onColor(color) }}>
      <div className="habit-form-head">
        <h2 id="habit-form-title">{editing ? 'Editar hábito' : 'Nuevo hábito'}</h2>
        <p>Diario · un check por día</p>
      </div>

      {/* Vista previa */}
      <div className="habit-preview">
        <span className="habit-icon-tile">
          <HabitIcon name={icon} size={22} />
        </span>
        <span className="habit-preview-name">{name.trim() || 'Nombre del hábito'}</span>
      </div>

      <label className="habit-field">
        <span>Nombre</span>
        <input
          className={`habit-input ${error ? 'has-error' : ''}`}
          value={name}
          maxLength={MAX_NAME}
          placeholder="Ej. Reading"
          autoFocus
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
        />
        <span className={`habit-field-meta ${error ? 'is-error' : ''}`}>
          {error || `${name.length}/${MAX_NAME}`}
        </span>
      </label>

      {!editing && !name && (
        <div className="habit-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s.name} type="button" className="chip" onClick={() => (setName(s.name), setIcon(s.icon))}>
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="habit-field">
        <span>Icono</span>
        <div className="icon-grid" role="radiogroup" aria-label="Icono">
          {HABIT_ICONS.map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={icon === i}
              aria-label={i}
              className={`icon-choice ${icon === i ? 'is-selected' : ''}`}
              onClick={() => setIcon(i)}
            >
              <HabitIcon name={i} size={19} />
            </button>
          ))}
        </div>
      </div>

      <div className="habit-field">
        <span>Color</span>
        <div className="color-row" role="radiogroup" aria-label="Color">
          {HABIT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={c}
              className={`color-choice ${color === c ? 'is-selected' : ''}`}
              style={{ '--c': c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>

      <div className="habit-form-actions">
        <button type="button" className="btn btn-glass" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-habit" disabled={!name.trim()}>
          {editing ? 'Guardar' : 'Crear hábito'}
        </button>
      </div>
    </form>
  )
}
