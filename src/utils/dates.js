import { formatDate } from './format'
const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const parseISO = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayISO = () => toISO(new Date())

export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

// "Hoy", "Mañana", "Ayer" o "12 dic"
export function formatRelative(iso) {
  const diff = Math.round((parseISO(iso) - parseISO(todayISO())) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  const d = parseISO(iso)
  const opts = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return formatDate(d, opts).replace('.', '')
}

// Lunes de la semana de una fecha
export const startOfWeek = (date) => addDays(date, -((date.getDay() + 6) % 7))

// 42 celdas (6 semanas, empezando en lunes) para pintar un mes
export function monthCells(view) {
  const y = view.getFullYear()
  const m = view.getMonth()
  const first = startOfWeek(new Date(y, m, 1))
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(first, i)
    return { date, iso: toISO(date), outside: date.getMonth() !== m }
  })
}
