import { useLayoutEffect, useRef, useState } from 'react'
import HabitIcon from '../habits/HabitIcon'
import DatePicker from '../ui/DatePicker'
import NumberStepper from '../ui/NumberStepper'
import ChallengeCard from './ChallengeCard'
import { CheckIcon, PlusIcon, TrashIcon } from '../Icons'
import { fmtDate } from './shared'
import { HABIT_COLORS, HABIT_ICONS, onColor } from '../../utils/habits'
import { LIMITS, TYPES, TYPE_LABEL, createChallenge, validateChallenge } from '../../utils/challenges'

const STEPS = ['Type', 'Details', 'Target', 'Review']
const TYPE_INFO = {
  daily: { icon: 'sun', text: 'Cumple una actividad varios días seguidos.', example: 'Leer 30 días seguidos' },
  quantity: { icon: 'run', text: 'Alcanza una cantidad sumando progreso.', example: '20 sesiones de lectura' },
  goal: { icon: 'study', text: 'Llega a una meta paso a paso, con hitos.', example: 'Terminar un proyecto personal' },
}

let keySeq = 0
const newKey = () => `m${++keySeq}`

// Contenedor que anima su altura al cambiar de paso (sin saltos)
function AutoHeight({ children }) {
  const inner = useRef(null)
  const [h, setH] = useState('auto')
  useLayoutEffect(() => {
    const el = inner.current
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    setH(el.offsetHeight)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="cf-height" style={{ height: h }}>
      <div ref={inner}>{children}</div>
    </div>
  )
}

/**
 * Formulario de creación/edición en 4 pasos.
 * En edición el tipo no se puede cambiar (el progreso depende de él).
 */
export default function ChallengeForm({ initial, today, onSubmit, onCancel }) {
  const editing = Boolean(initial)
  const [step, setStep] = useState(editing ? 1 : 0)
  const [dir, setDir] = useState(1)
  const [error, setError] = useState('')
  const [f, setF] = useState(() => ({
    type: initial?.type ?? null,
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    icon: initial?.icon ?? 'book',
    color: initial?.color ?? HABIT_COLORS[0],
    startDate: initial?.startDate ?? today,
    duration: initial?.daily?.duration ?? 30,
    target: initial?.quantity?.target ?? 20,
    unit: initial?.quantity?.unit ?? '',
    deadline: initial?.quantity?.deadline ?? initial?.goal?.deadline ?? null,
    milestones: initial?.goal?.milestones.map((m) => ({ key: newKey(), id: m.id, title: m.title, done: m.done })) ?? [{ key: newKey(), title: '' }],
  }))
  const set = (k) => (v) => {
    setError('')
    setF((s) => ({ ...s, [k]: v }))
  }

  const started =
    editing &&
    ((initial.type === 'daily' && Object.keys(initial.daily.days).length > 0) ||
      (initial.type === 'goal' && initial.goal.milestones.some((m) => m.done)))

  const check = () => validateChallenge(f, today, { isNew: !editing, current: initial })

  const go = (to) => {
    if (to > step) {
      if (step === 0 && !f.type) return setError('Elige un tipo de reto')
      const res = check()
      if (!res.ok && res.step <= step) return setError(res.error)
    }
    setError('')
    setDir(to > step ? 1 : -1)
    setStep(to)
  }

  const submit = () => {
    const res = onSubmit(f)
    if (res && !res.ok) {
      setDir(-1)
      setStep(res.step ?? 1)
      setError(res.error)
    }
  }

  // Vista previa: el mismo componente de tarjeta con los datos del formulario
  const preview = (() => {
    const res = check()
    if (!res.ok) return null
    const c = createChallenge(res.value)
    return editing ? { ...initial, ...c, id: initial.id, daily: initial.daily && { ...initial.daily, duration: c.daily.duration }, quantity: initial.quantity && { ...initial.quantity, ...c.quantity, entries: initial.quantity.entries }, goal: initial.goal && { ...c.goal, milestones: f.milestones.map((m) => ({ id: m.key, title: m.title, done: Boolean(m.done) })), confirmedAt: initial.goal.confirmedAt } } : c
  })()

  const updateMilestone = (key, title) => set('milestones')(f.milestones.map((m) => (m.key === key ? { ...m, title } : m)))
  const removeMilestone = (key) => set('milestones')(f.milestones.filter((m) => m.key !== key))
  const addMilestone = () => f.milestones.length < LIMITS.milestones && set('milestones')([...f.milestones, { key: newKey(), title: '' }])

  return (
    <div className="cf" style={{ '--h': f.color, '--on-h': onColor(f.color) }}>
      <div className="cf-head">
        <h2 id="challenge-form-title">{editing ? 'Editar reto' : 'New Challenge'}</h2>
        <ol className="cf-steps" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s} className={`${i === step ? 'is-current' : ''} ${i < step ? 'is-done' : ''}`} aria-current={i === step ? 'step' : undefined}>
              <span className="cf-dot">{i < step ? <CheckIcon width={10} height={10} /> : i + 1}</span>
              <span className="cf-step-label">{s}</span>
            </li>
          ))}
        </ol>
      </div>

      <AutoHeight>
        <div key={step} className={`cf-step ${dir > 0 ? 'from-right' : 'from-left'}`}>
          {step === 0 && (
            <div className="cf-types" role="radiogroup" aria-label="Tipo de reto">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={f.type === t}
                  disabled={editing && f.type !== t}
                  className={`cf-type ${f.type === t ? 'is-selected' : ''}`}
                  onClick={() => set('type')(t)}
                >
                  <span className="cf-type-icon">
                    <HabitIcon name={TYPE_INFO[t].icon} size={22} />
                  </span>
                  <span className="cf-type-text">
                    <strong>{TYPE_LABEL[t]}</strong>
                    <span>{TYPE_INFO[t].text}</span>
                    <em>Ej.: {TYPE_INFO[t].example}</em>
                  </span>
                  <span className="theme-radio">
                    <CheckIcon width={12} height={12} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="cf-fields">
              <label className="habit-field">
                <span>Nombre</span>
                <input className="habit-input" value={f.name} maxLength={LIMITS.name} placeholder="Ej. Leer 30 días" autoFocus onChange={(e) => set('name')(e.target.value)} />
              </label>
              <label className="habit-field">
                <span>Descripción</span>
                <textarea className="habit-input cf-textarea" rows={2} value={f.description} maxLength={LIMITS.description} placeholder="¿Por qué quieres conseguirlo?" onChange={(e) => set('description')(e.target.value)} />
                <span className="habit-field-meta">{f.description.length}/{LIMITS.description}</span>
              </label>
              <div className="habit-field">
                <span>Icono</span>
                <div className="icon-grid" role="radiogroup" aria-label="Icono">
                  {HABIT_ICONS.map((i) => (
                    <button key={i} type="button" role="radio" aria-checked={f.icon === i} aria-label={i} className={`icon-choice ${f.icon === i ? 'is-selected' : ''}`} onClick={() => set('icon')(i)}>
                      <HabitIcon name={i} size={19} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="habit-field">
                <span>Color</span>
                <div className="color-row" role="radiogroup" aria-label="Color">
                  {HABIT_COLORS.map((c) => (
                    <button key={c} type="button" role="radio" aria-checked={f.color === c} aria-label={c} className={`color-choice ${f.color === c ? 'is-selected' : ''}`} style={{ '--c': c }} onClick={() => set('color')(c)} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="cf-fields">
              {f.type === 'daily' && (
                <>
                  <div className="habit-field">
                    <span>Fecha de inicio</span>
                    {started ? <p className="cf-locked">{fmtDate(f.startDate, { dateStyle: 'long' })} · no se puede cambiar porque ya hay días completados</p> : <DatePicker value={f.startDate} onChange={(v) => set('startDate')(v || today)} />}
                  </div>
                  <div className="habit-field">
                    <span>Duración (días consecutivos)</span>
                    <NumberStepper value={f.duration} onChange={set('duration')} min={2} max={LIMITS.duration} step={1} unit="días" label="Duración en días" />
                    <span className="cf-hint">Si un día no lo completas, el reto termina. Puedes pausarlo cuando lo necesites.</span>
                  </div>
                </>
              )}

              {f.type === 'quantity' && (
                <>
                  <div className="habit-field">
                    <span>Cantidad objetivo</span>
                    <NumberStepper value={f.target} onChange={set('target')} min={1} max={LIMITS.target} step={1} label="Cantidad objetivo" />
                  </div>
                  <label className="habit-field">
                    <span>Unidad o actividad</span>
                    <input className="habit-input" value={f.unit} maxLength={LIMITS.unit} placeholder="Ej. sesiones, km, libros" onChange={(e) => set('unit')(e.target.value)} />
                  </label>
                  <div className="habit-field">
                    <span>Fecha límite (opcional)</span>
                    <DatePicker value={f.deadline ?? ''} onChange={(v) => set('deadline')(v || null)} />
                  </div>
                </>
              )}

              {f.type === 'goal' && (
                <>
                  <div className="cf-row">
                    <div className="habit-field">
                      <span>Fecha de inicio</span>
                      {started ? <p className="cf-locked">{fmtDate(f.startDate)}</p> : <DatePicker value={f.startDate} onChange={(v) => set('startDate')(v || today)} />}
                    </div>
                    <div className="habit-field">
                      <span>Fecha límite (opcional)</span>
                      <DatePicker value={f.deadline ?? ''} onChange={(v) => set('deadline')(v || null)} />
                    </div>
                  </div>
                  <div className="habit-field">
                    <span>Hitos</span>
                    <ol className="cf-milestones">
                      {f.milestones.map((m, i) => (
                        <li key={m.key}>
                          <span className={`cf-ms-num ${m.done ? 'is-done' : ''}`}>{m.done ? <CheckIcon width={11} height={11} /> : i + 1}</span>
                          <input
                            className="habit-input"
                            value={m.title}
                            maxLength={LIMITS.milestone}
                            placeholder={`Hito ${i + 1}`}
                            onChange={(e) => updateMilestone(m.key, e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMilestone())}
                          />
                          <button type="button" className="icon-btn" onClick={() => removeMilestone(m.key)} disabled={f.milestones.length === 1} aria-label={`Eliminar hito ${i + 1}`}>
                            <TrashIcon width={16} height={16} />
                          </button>
                        </li>
                      ))}
                    </ol>
                    <button type="button" className="chip cf-add" onClick={addMilestone} disabled={f.milestones.length >= LIMITS.milestones}>
                      <PlusIcon width={14} height={14} /> Añadir hito
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 3 && preview && (
            <div className="cf-review">
              <ChallengeCard challenge={preview} today={today} preview />
              <dl className="cf-summary">
                <div>
                  <dt>Tipo</dt>
                  <dd>{TYPE_LABEL[f.type]}</dd>
                </div>
                <div>
                  <dt>Inicio</dt>
                  <dd>{fmtDate(preview.startDate, { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                </div>
                {f.type === 'daily' && (
                  <div>
                    <dt>Objetivo</dt>
                    <dd>{f.duration} días seguidos</dd>
                  </div>
                )}
                {f.type === 'quantity' && (
                  <div>
                    <dt>Objetivo</dt>
                    <dd>
                      {f.target} {f.unit}
                    </dd>
                  </div>
                )}
                {f.type === 'goal' && (
                  <div>
                    <dt>Hitos</dt>
                    <dd>{f.milestones.filter((m) => m.title.trim()).length}</dd>
                  </div>
                )}
                {f.type !== 'daily' && (
                  <div>
                    <dt>Fecha límite</dt>
                    <dd>{f.deadline ? fmtDate(f.deadline, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha límite'}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </AutoHeight>

      <p className={`cf-error ${error ? 'is-visible' : ''}`} role="alert">
        {error}
      </p>

      <div className="cf-actions">
        {step > (editing ? 1 : 0) ? (
          <button type="button" className="btn btn-glass" onClick={() => go(step - 1)}>
            Atrás
          </button>
        ) : (
          <button type="button" className="btn btn-glass" onClick={onCancel}>
            Cancelar
          </button>
        )}
        {step === 3 && (
          <button type="button" className="btn btn-glass" onClick={() => go(1)}>
            Editar
          </button>
        )}
        {step < 3 ? (
          <button type="button" className="btn btn-habit" onClick={() => go(step + 1)} disabled={step === 0 && !f.type}>
            Siguiente
          </button>
        ) : (
          <button type="button" className="btn btn-habit" onClick={submit}>
            {editing ? 'Guardar cambios' : 'Crear reto'}
          </button>
        )}
      </div>
    </div>
  )
}
