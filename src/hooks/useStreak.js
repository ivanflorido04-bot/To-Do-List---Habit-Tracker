import { useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { useToday } from './useToday'
import { activeDays, bestStreak, currentStreak, prevDay } from '../utils/streak'

const isValidLog = (v) =>
  v && typeof v === 'object' && !Array.isArray(v) &&
  Object.entries(v).every(([k, n]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isInteger(n) && n > 0)

// Registro de días cumplidos y cálculo de rachas.
// Se guarda en localStorage, igual que las tareas.
export function useStreak() {
  const today = useToday()
  const [storedLog, setLog] = useLocalStorage('todo.streak.log', {})
  const [meta, setMeta] = useLocalStorage('todo.streak.meta', { last: 0, lastEnd: null })

  // Si los datos guardados están corruptos, se ignoran en lugar de romper la app
  const log = useMemo(() => (isValidLog(storedLog) ? storedLog : {}), [storedLog])

  const current = useMemo(() => currentStreak(log, today), [log, today])
  const best = useMemo(() => bestStreak(log), [log])
  const firstDay = useMemo(() => activeDays(log)[0] ?? null, [log])

  // Valor con el que arranca el contador (para animar si la racha cambió mientras no estabas)
  const [initialCount] = useState(() => meta?.last ?? 0)
  const [event, setEvent] = useState(null) // { type: 'extend' | 'record', id }
  const [ended, setEnded] = useState(null) // { count } racha que terminó

  // Detecta que una racha terminó por paso del tiempo (no por desmarcar una tarea hoy)
  useEffect(() => {
    const last = meta?.last ?? 0
    const lastEnd = meta?.lastEnd ?? null
    if (last > 0 && current.count === 0 && lastEnd && lastEnd < prevDay(today)) {
      setEnded({ count: last })
    }
    if (last !== current.count || lastEnd !== current.end) {
      setMeta({ last: current.count, lastEnd: current.end })
    }
  }, [current.count, current.end, today, meta, setMeta])

  // Se llama al completar una tarea
  const recordCompletion = () => {
    const wasActive = (log[today] ?? 0) > 0
    const nextLog = { ...log, [today]: (log[today] ?? 0) + 1 }
    setLog(nextLog)
    if (!wasActive) {
      const after = currentStreak(nextLog, today).count
      const isRecord = after > best.count && after >= 2
      setEvent({ type: isRecord ? 'record' : 'extend', id: Date.now() })
      setEnded(null)
    }
  }

  // Se llama al desmarcar una tarea que se completó hoy
  const undoCompletion = () => {
    const n = log[today] ?? 0
    if (n <= 0) return
    const nextLog = { ...log }
    if (n === 1) delete nextLog[today]
    else nextLog[today] = n - 1
    setLog(nextLog)
  }

  return {
    today,
    log,
    current,
    best,
    firstDay,
    initialCount,
    event,
    ended,
    dismissEnded: () => setEnded(null),
    recordCompletion,
    undoCompletion,
  }
}
