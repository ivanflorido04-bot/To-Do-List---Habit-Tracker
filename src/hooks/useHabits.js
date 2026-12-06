import { useMemo } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { useToday } from './useToday'
import { MAX_HABITS, sanitizeHabits, sanitizeLog, validateHabitInput } from '../utils/habits'

// Hábitos y sus registros diarios. Mismo almacenamiento que el resto de la app
// (localStorage vía useLocalStorage), con claves propias separadas de las tareas.
export function useHabits() {
  const today = useToday()
  const [storedHabits, setHabits] = useLocalStorage('todo.habits', [])
  const [storedLog, setLog] = useLocalStorage('todo.habits.log', {})

  const all = useMemo(() => sanitizeHabits(storedHabits), [storedHabits])
  const log = useMemo(() => sanitizeLog(storedLog), [storedLog])
  const habits = useMemo(() => all.filter((h) => !h.archivedAt), [all])
  const archived = useMemo(() => all.filter((h) => h.archivedAt), [all])

  const addHabit = (input) => {
    const res = validateHabitInput(input)
    if (!res.ok) return res
    if (habits.length >= MAX_HABITS) return { ok: false, error: `Puedes tener hasta ${MAX_HABITS} hábitos activos` }
    const habit = { id: crypto.randomUUID(), ...res.value, createdAt: new Date().toISOString(), archivedAt: null }
    setHabits([...all, habit])
    return { ok: true, value: habit }
  }

  const updateHabit = (id, input) => {
    const res = validateHabitInput(input)
    if (!res.ok) return res
    setHabits(all.map((h) => (h.id === id ? { ...h, ...res.value } : h)))
    return { ok: true }
  }

  // "Eliminar" archiva: el hábito desaparece de la vista pero su historial se conserva
  const archiveHabit = (id) => setHabits(all.map((h) => (h.id === id ? { ...h, archivedAt: new Date().toISOString() } : h)))

  const restoreHabit = (id) => {
    if (habits.length >= MAX_HABITS) return
    setHabits(all.map((h) => (h.id === id ? { ...h, archivedAt: null } : h)))
  }

  // Solo se puede marcar o desmarcar HOY. Nunca se rellenan días pasados.
  // Devuelve true si queda completado.
  const toggleToday = (id) => {
    if (!habits.some((h) => h.id === id)) return false
    const days = { ...(log[id] ?? {}) }
    const nowDone = !days[today]
    if (nowDone) days[today] = 1
    else delete days[today]
    setLog({ ...log, [id]: days })
    return nowDone
  }

  return { today, habits, archived, all, log, addHabit, updateHabit, archiveHabit, restoreHabit, toggleToday }
}
