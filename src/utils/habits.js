// Habit Tracker — lógica pura (sin React).
//
// Datos (localStorage, separados de las tareas):
//   todo.habits     → [{ id, name, icon, color, createdAt, archivedAt }]
//   todo.habits.log → { [habitId]: { 'AAAA-MM-DD': 1 } }
// Un registro por hábito y día (las claves del objeto impiden duplicados).
// El estado "hoy" se calcula con la fecha actual: el reinicio diario no borra nada.

import { addDays, parseISO, startOfWeek, toISO } from './dates'
import { bestStreak, currentStreak } from './streak'

export const MAX_HABITS = 50
export const MAX_NAME = 40

export const HABIT_COLORS = [
  '#c3f553', // lima
  '#30d158', // verde
  '#64d2ff', // cian
  '#0a84ff', // azul
  '#5e5ce6', // índigo
  '#bf5af2', // morado
  '#ff375f', // rosa
  '#ff9f0a', // naranja
  '#ffd60a', // amarillo
  '#ff453a', // rojo
]

export const HABIT_ICONS = [
  'book', 'dumbbell', 'study', 'water', 'sparkle', 'run', 'leaf', 'moon',
  'music', 'code', 'pen', 'heart', 'sun', 'apple', 'bike', 'brain',
]

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/
const localDay = (ts) => {
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? null : toISO(d)
}

// Limpia el nombre: sin caracteres de control, espacios normalizados
export const cleanName = (name) =>
  String(name ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Valida los datos del formulario. Devuelve { ok, value, error }. */
export function validateHabitInput(input) {
  const name = cleanName(input?.name)
  if (!name) return { ok: false, error: 'Ponle un nombre a tu hábito' }
  if (name.length > MAX_NAME) return { ok: false, error: `Máximo ${MAX_NAME} caracteres` }
  const icon = HABIT_ICONS.includes(input?.icon) ? input.icon : HABIT_ICONS[0]
  const color = HABIT_COLORS.includes(input?.color) ? input.color : HABIT_COLORS[0]
  return { ok: true, value: { name, icon, color } }
}

/** Filtra hábitos guardados con formato inválido (datos corruptos no rompen la app). */
export function sanitizeHabits(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  return list.filter((h) => {
    if (!h || typeof h.id !== 'string' || seen.has(h.id)) return false
    if (!cleanName(h.name) || !localDay(h.createdAt)) return false
    seen.add(h.id)
    return true
  })
}

export function sanitizeLog(log) {
  if (!log || typeof log !== 'object' || Array.isArray(log)) return {}
  const out = {}
  for (const [id, days] of Object.entries(log)) {
    if (!days || typeof days !== 'object' || Array.isArray(days)) continue
    const clean = {}
    for (const [day, v] of Object.entries(days)) if (ISO_RE.test(day) && v) clean[day] = 1
    out[id] = clean
  }
  return out
}

export const createdDay = (habit) => localDay(habit.createdAt)
export const archivedDay = (habit) => (habit.archivedAt ? localDay(habit.archivedAt) : null)

/**
 * Estadísticas de un hábito con registros reales.
 * Cumplimiento = días completados / días transcurridos desde que se creó.
 * Hoy solo cuenta si ya está completado (el día aún no ha terminado).
 */
export function habitStats(habit, days = {}, today) {
  const start = createdDay(habit)
  const end = archivedDay(habit) && archivedDay(habit) < today ? archivedDay(habit) : today
  const doneToday = Boolean(days[today])
  const total = Object.keys(days).filter((d) => d >= start && d <= end).length

  let tracked = 0
  if (start && start <= end) {
    tracked = Math.round((parseISO(end) - parseISO(start)) / 86400000) + 1
    if (end === today && !doneToday) tracked -= 1
  }

  return {
    doneToday,
    total,
    tracked,
    rate: tracked > 0 ? Math.round((total / tracked) * 100) : null,
    current: currentStreak(days, today).count,
    best: bestStreak(days).count,
  }
}

/** Estado de un día en el calendario de un hábito */
export function cellStatus(iso, days, today, start) {
  if (iso > today) return 'future'
  if (days[iso]) return 'done'
  if (iso === today) return 'today'
  if (!start || iso < start) return 'before'
  return 'missed'
}

/**
 * Semanas visibles del calendario (columnas de lunes a domingo).
 * offset: cuántos bloques de `weeks` semanas se retrocede.
 */
export function heatmapWeeks(today, weeks, offset = 0) {
  const lastMonday = addDays(startOfWeek(parseISO(today)), -offset * weeks * 7)
  const firstMonday = addDays(lastMonday, -(weeks - 1) * 7)
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => toISO(addDays(firstMonday, w * 7 + d))),
  )
}

/**
 * Registros { id, day, done } para Productivity Analytics:
 * cada hábito está "previsto" cada día desde su creación (hasta que se archivó).
 */
export function habitRecordsForAnalytics(habits, log, today) {
  const out = []
  for (const h of habits) {
    const start = createdDay(h)
    if (!start) continue
    const archived = archivedDay(h)
    const end = archived && archived < today ? archived : today
    const days = log[h.id] ?? {}
    for (let d = parseISO(start); toISO(d) <= end; d = addDays(d, 1)) {
      const iso = toISO(d)
      out.push({ id: h.id, day: iso, done: Boolean(days[iso]) })
    }
  }
  return out
}

/** Color de texto legible sobre el color del hábito */
export function onColor(hex) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? '#0b0b0e' : '#ffffff'
}
