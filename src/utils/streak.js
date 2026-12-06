// Lógica pura del sistema de rachas (sin React), fácil de probar.
//
// El registro (log) es un objeto { 'AAAA-MM-DD': nº de tareas completadas ese día }.
// Las fechas son días locales del usuario, así que un cambio de zona horaria
// no parte un día en dos.
//
// Regla: un día cuenta si se completó al menos una tarea.
// La racha sigue viva durante el día de hoy aunque aún no haya actividad;
// solo se rompe cuando pasa un día completo sin actividad.

import { addDays, parseISO, startOfWeek, toISO } from './dates'

export const prevDay = (iso) => toISO(addDays(parseISO(iso), -1))
export const nextDay = (iso) => toISO(addDays(parseISO(iso), 1))

const isActive = (log, iso) => (log[iso] ?? 0) > 0

export function activeDays(log) {
  return Object.keys(log).filter((d) => isActive(log, d)).sort()
}

// Racha actual. `end` es el último día cumplido de la racha (hoy o ayer).
export function currentStreak(log, today) {
  const yesterday = prevDay(today)
  const end = isActive(log, today) ? today : isActive(log, yesterday) ? yesterday : null
  if (!end) return { count: 0, start: null, end: null, doneToday: false }

  let count = 0
  let day = end
  while (isActive(log, day)) {
    count++
    day = prevDay(day)
  }
  return { count, start: nextDay(day), end, doneToday: end === today }
}

// Mejor racha de todo el historial
export function bestStreak(log) {
  let best = { count: 0, start: null, end: null }
  let run = 0
  let runStart = null
  let last = null
  for (const day of activeDays(log)) {
    if (last && nextDay(last) === day) run++
    else {
      run = 1
      runStart = day
    }
    if (run > best.count) best = { count: run, start: runStart, end: day }
    last = day
  }
  return best
}

// Estado visual de un día
// done: cumplido · today: hoy sin completar aún · future: aún no ha llegado
// missed: día pasado sin actividad (después de empezar a usar las rachas)
// idle: antes del primer día registrado
export function dayStatus(iso, log, today, firstDay) {
  if (isActive(log, iso)) return 'done'
  if (iso === today) return 'today'
  if (iso > today) return 'future'
  if (!firstDay || iso < firstDay) return 'idle'
  return 'missed'
}

// Los 7 días (lunes a domingo) de la semana desplazada `offset` semanas respecto a hoy
export function weekDays(today, offset = 0) {
  const monday = addDays(startOfWeek(parseISO(today)), offset * 7)
  return Array.from({ length: 7 }, (_, i) => toISO(addDays(monday, i)))
}

// Estadísticas de constancia de un mes
export function monthStats(log, year, month, today, firstDay) {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  let active = 0
  let tracked = 0
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toISO(new Date(year, month, d))
    if (isActive(log, iso)) active++
    // Días que "contaban": desde el primer registro hasta hoy
    if (firstDay && iso >= firstDay && iso <= today) tracked++
  }
  return { active, tracked, ratio: tracked ? Math.round((active / tracked) * 100) : 0 }
}
