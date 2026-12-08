// Challenges — lógica pura (sin React).
//
// Datos (localStorage 'todo.challenges', separados de tareas y hábitos):
//   { id, type: 'daily'|'quantity'|'goal', name, description, icon, color,
//     createdAt, startDate, paused, pauses: [{ from, to }], deletedAt,
//     daily:    { duration, days: { 'AAAA-MM-DD': 1 } }
//     quantity: { target, unit, deadline, entries: [{ id, at, delta }] }
//     goal:     { deadline, milestones: [{ id, title, done, doneAt }], confirmedAt } }
//
// El estado (activo, completado, fallido…) se DERIVA de los registros: nunca se guarda
// a mano, así no puede quedar desincronizado. Todas las fechas son días locales.

import { HABIT_COLORS, HABIT_ICONS, cleanName } from './habits'
import { addDays, parseISO, toISO } from './dates'

export const TYPES = ['daily', 'quantity', 'goal']
export const TYPE_LABEL = { daily: 'Daily Challenge', quantity: 'Quantity Challenge', goal: 'Final Goal' }
export const LIMITS = { name: 50, description: 160, unit: 24, milestone: 80, milestones: 30, duration: 365, target: 100000 }

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/
const isISO = (v) => typeof v === 'string' && ISO_RE.test(v) && toISO(parseISO(v)) === v
const next = (iso) => toISO(addDays(parseISO(iso), 1))
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000)
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`)
const cleanText = (v, max) => cleanName(v).slice(0, max)

/* ---------------------------------------------------------------- validación */

/**
 * Valida los datos del formulario.
 * isNew: en retos nuevos la fecha de inicio no puede estar en el pasado (un Daily
 * empezado en el pasado nacería fallido).
 */
export function validateChallenge(input, today, { isNew = true, current = null } = {}) {
  const type = current?.type ?? input?.type
  if (!TYPES.includes(type)) return { ok: false, step: 0, error: 'Elige un tipo de reto' }
  const name = cleanText(input.name, LIMITS.name + 1)
  if (!name) return { ok: false, step: 1, error: 'Ponle un nombre al reto' }
  if (name.length > LIMITS.name) return { ok: false, step: 1, error: `Máximo ${LIMITS.name} caracteres` }
  const value = {
    type,
    name,
    description: String(input.description ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, LIMITS.description),
    icon: HABIT_ICONS.includes(input.icon) ? input.icon : HABIT_ICONS[0],
    color: HABIT_COLORS.includes(input.color) ? input.color : HABIT_COLORS[0],
  }

  if (type === 'daily') {
    const duration = Math.round(Number(input.duration))
    if (!Number.isFinite(duration) || duration < 2 || duration > LIMITS.duration) return { ok: false, step: 2, error: `La duración debe estar entre 2 y ${LIMITS.duration} días` }
    const started = current && Object.keys(current.daily.days).length > 0
    const startDate = started ? current.startDate : input.startDate
    if (!isISO(startDate)) return { ok: false, step: 2, error: 'Elige una fecha de inicio' }
    if (!started && (isNew || startDate !== current?.startDate) && startDate < today) return { ok: false, step: 2, error: 'La fecha de inicio no puede ser anterior a hoy' }
    const done = current ? Object.keys(current.daily.days).length : 0
    if (duration < done) return { ok: false, step: 2, error: `Ya llevas ${done} días: la duración no puede ser menor` }
    return { ok: true, value: { ...value, startDate, duration } }
  }

  if (type === 'quantity') {
    const target = Math.round(Number(input.target))
    if (!Number.isFinite(target) || target < 1 || target > LIMITS.target) return { ok: false, step: 2, error: 'Indica una cantidad objetivo válida' }
    const unit = cleanText(input.unit, LIMITS.unit)
    if (!unit) return { ok: false, step: 2, error: 'Indica qué vas a contar (p. ej. sesiones)' }
    const startDate = current?.startDate ?? today
    const deadline = input.deadline || null
    if (deadline && (!isISO(deadline) || deadline < startDate)) return { ok: false, step: 2, error: 'La fecha límite debe ser posterior al inicio' }
    return { ok: true, value: { ...value, startDate, target, unit, deadline } }
  }

  // goal
  const started = current && current.goal.milestones.some((m) => m.done)
  const startDate = started ? current.startDate : input.startDate
  if (!isISO(startDate)) return { ok: false, step: 2, error: 'Elige una fecha de inicio' }
  const deadline = input.deadline || null
  if (deadline && (!isISO(deadline) || deadline < startDate)) return { ok: false, step: 2, error: 'La fecha límite debe ser posterior al inicio' }
  const milestones = (Array.isArray(input.milestones) ? input.milestones : [])
    .map((m) => ({ id: typeof m.id === 'string' ? m.id : null, title: cleanText(m.title, LIMITS.milestone) }))
    .filter((m) => m.title)
  if (milestones.length === 0) return { ok: false, step: 2, error: 'Añade al menos un hito' }
  if (milestones.length > LIMITS.milestones) return { ok: false, step: 2, error: `Máximo ${LIMITS.milestones} hitos` }
  return { ok: true, value: { ...value, startDate, deadline, milestones } }
}

/* ---------------------------------------------------------------- creación y edición */

export function createChallenge(v, now = new Date()) {
  const base = {
    id: uid(),
    type: v.type,
    name: v.name,
    description: v.description,
    icon: v.icon,
    color: v.color,
    createdAt: now.toISOString(),
    startDate: v.startDate,
    paused: false,
    pauses: [],
    deletedAt: null,
  }
  if (v.type === 'daily') return { ...base, daily: { duration: v.duration, days: {} } }
  if (v.type === 'quantity') return { ...base, quantity: { target: v.target, unit: v.unit, deadline: v.deadline, entries: [] } }
  return {
    ...base,
    goal: {
      deadline: v.deadline,
      milestones: v.milestones.map((m) => ({ id: uid(), title: m.title, done: false, doneAt: null })),
      confirmedAt: null,
    },
  }
}

/** Aplica una edición conservando todo el progreso */
export function applyEdit(c, v) {
  const out = { ...c, name: v.name, description: v.description, icon: v.icon, color: v.color, startDate: v.startDate }
  if (c.type === 'daily') out.daily = { ...c.daily, duration: v.duration }
  if (c.type === 'quantity') {
    // Si el nuevo objetivo es menor que lo conseguido, el valor se ajusta (nunca lo supera)
    out.quantity = { ...c.quantity, target: v.target, unit: v.unit, deadline: v.deadline }
  }
  if (c.type === 'goal') {
    const prev = new Map(c.goal.milestones.map((m) => [m.id, m]))
    out.goal = {
      ...c.goal,
      deadline: v.deadline,
      milestones: v.milestones.map((m) => (m.id && prev.has(m.id) ? { ...prev.get(m.id), title: m.title } : { id: uid(), title: m.title, done: false, doneAt: null })),
    }
  }
  return out
}

/* ---------------------------------------------------------------- pausas */

export const isPausedDay = (c, iso) => c.pauses.some((p) => iso >= p.from && (p.to == null || iso < p.to))

/** Días de pausa transcurridos hasta `today` (para no penalizar plazos) */
export function pausedDaysUntil(c, today) {
  let n = 0
  for (const p of c.pauses) {
    const end = p.to ?? next(today)
    const from = p.from
    const to = end < next(today) ? end : next(today)
    if (to > from) n += daysBetween(from, to)
  }
  return n
}

export function pause(c, today) {
  const s = status(c, today)
  if (!['active', 'scheduled', 'overdue'].includes(s)) return c
  // Si hoy ya está marcado (Daily), la pausa empieza mañana
  const from = c.type === 'daily' && c.daily.days[today] ? next(today) : today
  return { ...c, paused: true, pauses: [...c.pauses, { from, to: null }] }
}

export function resume(c, today) {
  if (!c.paused) return c
  const pauses = c.pauses
    .map((p) => (p.to == null ? { ...p, to: today } : p))
    .filter((p) => p.to > p.from)
  return { ...c, paused: false, pauses }
}

/* ---------------------------------------------------------------- Daily */

/**
 * Estado de un reto diario. Recorre los días desde el inicio:
 * - día marcado → suma; - día en pausa → no cuenta ni penaliza;
 * - día pasado sin marcar (y sin pausa) → el reto queda fallido;
 * - hoy sin marcar → pendiente (todavía no ha terminado el día).
 */
export function dailyState(c, today) {
  const N = c.daily.duration
  const days = c.daily.days
  const res = { done: 0, remaining: N, current: 0, best: 0, completed: false, completedOn: null, failed: false, failedOn: null, today: 'pending', timeline: [] }
  if (today < c.startDate) res.today = 'scheduled'

  let run = 0
  let d = c.startDate
  let slots = 0
  let guard = 0
  // Línea de tiempo: N huecos (los días de pausa ocupan su fecha sin gastar hueco)
  while (slots < N && guard++ < 3000) {
    // Una pausa abierta solo cubre hasta hoy: el futuro se proyecta como si se reanudara mañana
    const paused = c.pauses.some((p) => d >= p.from && (p.to == null ? d <= today : d < p.to))
    let st
    if (res.failed) st = 'void'
    else if (days[d] && !(res.completed)) {
      st = 'done'
      res.done++
      run++
      res.best = Math.max(res.best, run)
      if (res.done === N) {
        res.completed = true
        res.completedOn = d
      }
    } else if (d > today) st = paused ? 'paused' : 'future'
    else if (paused) st = 'paused'
    else if (d === today) st = 'today'
    else {
      st = 'missed'
      res.failed = true
      res.failedOn = d
      run = 0
    }
    res.timeline.push({ date: d, status: st })
    if (st !== 'paused') slots++
    d = next(d)
  }

  res.remaining = N - res.done
  res.current = res.failed ? 0 : run
  if (res.completed) res.today = 'locked'
  else if (res.failed) res.today = 'locked'
  else if (c.paused || isPausedDay(c, today)) res.today = 'paused'
  else if (today >= c.startDate) res.today = days[today] ? 'done' : 'pending'
  // Fecha prevista de fin (última fecha de la línea de tiempo)
  res.endDate = res.timeline.length ? res.timeline[res.timeline.length - 1].date : c.startDate
  return res
}

/** Marca o desmarca SOLO el día de hoy */
export function toggleDailyToday(c, today) {
  const st = dailyState(c, today)
  const markedToday = Boolean(c.daily.days[today])
  // Se permite desmarcar hoy aunque esa marca completara el reto (corrección del mismo día)
  const canUnmark = markedToday && !st.failed && (!st.completed || st.completedOn === today)
  const canMark = !markedToday && st.today === 'pending'
  if (!canMark && !canUnmark) return c
  const days = { ...c.daily.days }
  if (markedToday) delete days[today]
  else days[today] = 1
  return { ...c, daily: { ...c.daily, days } }
}

/* ---------------------------------------------------------------- Quantity */

export function quantityState(c) {
  const target = c.quantity.target
  // Cada registro ya se guardó dentro de los límites, así que basta con sumarlos.
  // (Si luego se baja el objetivo, lo conseguido se conserva y se muestra como completado.)
  let raw = 0
  let completedAt = null
  for (const e of c.quantity.entries) {
    const before = raw
    raw = Math.max(0, raw + e.delta)
    if (raw >= target && before < target) completedAt = e.at
    if (raw < target) completedAt = null
  }
  if (raw >= target && !completedAt && c.quantity.entries.length) completedAt = c.quantity.entries.at(-1).at
  const value = Math.min(target, raw)
  return { value, raw, target, completed: value >= target, completedAt }
}

/** Suma o resta progreso. Nunca baja de 0 ni pasa del objetivo. */
export function addQuantity(c, delta, now = new Date(), today = toISO(now)) {
  const s = status(c, today)
  if (c.paused || c.deletedAt || s === 'scheduled') return c
  const d = Math.round(Number(delta))
  if (!Number.isFinite(d) || d === 0) return c
  const { value, raw, target } = quantityState(c)
  if (d > 0 && s === 'completed') return c
  // El cambio se calcula sobre el valor visible (el registro lo deja exactamente ahí)
  const nextValue = Math.min(target, Math.max(0, value + d))
  if (nextValue === value) return c
  const real = nextValue - raw
  return { ...c, quantity: { ...c.quantity, entries: [...c.quantity.entries, { id: uid(), at: now.toISOString(), delta: real }] } }
}

/* ---------------------------------------------------------------- Final Goal */

export function goalState(c) {
  const total = c.goal.milestones.length
  const done = c.goal.milestones.filter((m) => m.done).length
  const allDone = total > 0 && done === total
  return { total, done, allDone, completed: allDone && Boolean(c.goal.confirmedAt), completedAt: allDone ? c.goal.confirmedAt : null }
}

export function toggleMilestone(c, id, now = new Date(), today = toISO(now)) {
  const s = status(c, today)
  if (c.paused || c.deletedAt || s === 'completed' || s === 'scheduled') return c
  return {
    ...c,
    goal: {
      ...c.goal,
      milestones: c.goal.milestones.map((m) => (m.id === id ? { ...m, done: !m.done, doneAt: m.done ? null : now.toISOString() } : m)),
    },
  }
}

export const confirmGoal = (c, now = new Date()) => (goalState(c).allDone && !c.paused ? { ...c, goal: { ...c.goal, confirmedAt: now.toISOString() } } : c)
export const reopenGoal = (c) => ({ ...c, goal: { ...c.goal, confirmedAt: null } })

/* ---------------------------------------------------------------- estado común */

export function progress(c, today) {
  if (c.type === 'daily') {
    const s = dailyState(c, today)
    return { pct: s.done / c.daily.duration, current: s.done, total: c.daily.duration, label: `${s.done} / ${c.daily.duration} días` }
  }
  if (c.type === 'quantity') {
    const s = quantityState(c)
    return { pct: s.value / s.target, current: s.value, total: s.target, label: `${s.value} / ${s.target} ${c.quantity.unit}` }
  }
  const s = goalState(c)
  return { pct: s.total ? s.done / s.total : 0, current: s.done, total: s.total, label: `${s.done} / ${s.total} hitos` }
}

/** Fecha límite efectiva: los días en pausa amplían el plazo */
export function effectiveDeadline(c, today) {
  const dl = c.type === 'quantity' ? c.quantity.deadline : c.type === 'goal' ? c.goal.deadline : null
  if (!dl) return null
  return toISO(addDays(parseISO(dl), pausedDaysUntil(c, today)))
}

/**
 * Estado del reto: deleted | completed | failed | paused | scheduled | overdue | active
 * La fecha límite NUNCA completa ni hace fallar un reto: solo lo marca como vencido.
 */
export function status(c, today) {
  if (c.deletedAt) return 'deleted'
  if (c.type === 'daily') {
    const s = dailyState(c, today)
    if (s.completed) return 'completed'
    if (s.failed) return 'failed'
  }
  if (c.type === 'quantity' && quantityState(c).completed) return 'completed'
  if (c.type === 'goal' && goalState(c).completed) return 'completed'
  if (c.paused) return 'paused'
  if (today < c.startDate) return 'scheduled'
  const dl = effectiveDeadline(c, today)
  if (dl && dl < today) return 'overdue'
  return 'active'
}

/** Fecha en que terminó (para ordenar el historial) */
export function endedOn(c, today) {
  const s = status(c, today)
  if (s === 'deleted') return c.deletedAt.slice(0, 10)
  if (c.type === 'daily') {
    const d = dailyState(c, today)
    return d.completedOn ?? d.failedOn
  }
  if (c.type === 'quantity') return quantityState(c).completedAt?.slice(0, 10) ?? null
  return c.goal.confirmedAt?.slice(0, 10) ?? null
}

export const daysLeft = (iso, today) => (iso ? daysBetween(today, iso) : null)

export const softDelete = (c, now = new Date()) => ({ ...c, deletedAt: now.toISOString() })
export const restore = (c) => ({ ...c, deletedAt: null })

/** Reto destacado para el dashboard: el que pide acción hoy, si no el más avanzado */
export function featured(list, today) {
  const live = list.filter((c) => ['active', 'overdue'].includes(status(c, today)))
  if (!live.length) return null
  const pendingToday = live.find((c) => c.type === 'daily' && dailyState(c, today).today === 'pending')
  if (pendingToday) return pendingToday
  return [...live].sort((a, b) => progress(b, today).pct - progress(a, today).pct)[0]
}

/* ---------------------------------------------------------------- saneado de datos guardados */

export function sanitizeChallenges(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const out = []
  for (const c of list) {
    try {
      if (!c || typeof c.id !== 'string' || seen.has(c.id) || !TYPES.includes(c.type) || !isISO(c.startDate) || !cleanName(c.name)) continue
      const base = {
        ...c,
        icon: HABIT_ICONS.includes(c.icon) ? c.icon : HABIT_ICONS[0],
        color: HABIT_COLORS.includes(c.color) ? c.color : HABIT_COLORS[0],
        description: typeof c.description === 'string' ? c.description : '',
        paused: Boolean(c.paused),
        pauses: Array.isArray(c.pauses) ? c.pauses.filter((p) => isISO(p?.from) && (p.to == null || isISO(p.to))) : [],
        deletedAt: typeof c.deletedAt === 'string' ? c.deletedAt : null,
      }
      if (c.type === 'daily') {
        const duration = Math.min(LIMITS.duration, Math.max(2, Math.round(Number(c.daily?.duration)) || 2))
        const days = {}
        for (const [k, v] of Object.entries(c.daily?.days ?? {})) if (isISO(k) && v) days[k] = 1
        base.daily = { duration, days }
      } else if (c.type === 'quantity') {
        const target = Math.min(LIMITS.target, Math.max(1, Math.round(Number(c.quantity?.target)) || 1))
        const entries = (Array.isArray(c.quantity?.entries) ? c.quantity.entries : []).filter((e) => e && Number.isFinite(e.delta) && typeof e.at === 'string')
        base.quantity = { target, unit: cleanText(c.quantity?.unit, LIMITS.unit) || 'unidades', deadline: isISO(c.quantity?.deadline) ? c.quantity.deadline : null, entries }
      } else {
        const milestones = (Array.isArray(c.goal?.milestones) ? c.goal.milestones : [])
          .filter((m) => m && typeof m.id === 'string' && cleanName(m.title))
          .map((m) => ({ id: m.id, title: cleanText(m.title, LIMITS.milestone), done: Boolean(m.done), doneAt: m.done && typeof m.doneAt === 'string' ? m.doneAt : null }))
        if (!milestones.length) continue
        base.goal = { deadline: isISO(c.goal?.deadline) ? c.goal.deadline : null, milestones, confirmedAt: typeof c.goal?.confirmedAt === 'string' ? c.goal.confirmedAt : null }
      }
      seen.add(c.id)
      out.push(base)
    } catch {
      /* reto corrupto: se ignora */
    }
  }
  return out
}
