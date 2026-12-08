import { useMemo } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { useToday } from './useToday'
import * as C from '../utils/challenges'
import { todayISO } from '../utils/dates'

// Las acciones usan siempre la fecha del momento del clic (todayISO()), no la del último
// render: así un cambio de día nunca hace que se marque o pause el día equivocado.

// Retos personales. Mismo almacenamiento que el resto (localStorage vía useLocalStorage),
// con su propia clave. Toda la lógica vive en utils/challenges.js.
export function useChallenges({ onCompleted, onReopened } = {}) {
  const today = useToday()
  const [stored, setStored] = useLocalStorage('todo.challenges', [])
  const all = useMemo(() => C.sanitizeChallenges(stored), [stored])

  const find = (id) => all.find((c) => c.id === id)
  // Aplica un cambio y avisa si el reto acaba de completarse
  const update = (id, fn) => {
    const prev = find(id)
    if (!prev) return null
    const now = todayISO()
    const nextC = fn(prev, now)
    if (nextC === prev) return prev
    setStored(all.map((c) => (c.id === id ? nextC : c)))
    const was = C.status(prev, now) === 'completed'
    const is = C.status(nextC, now) === 'completed'
    if (is && !was) onCompleted?.(nextC)
    if (was && !is) onReopened?.(nextC)
    return nextC
  }

  return {
    today,
    all,
    create: (input) => {
      const res = C.validateChallenge(input, todayISO(), { isNew: true })
      if (!res.ok) return res
      const c = C.createChallenge(res.value)
      setStored([...all, c])
      return { ok: true, value: c }
    },
    edit: (id, input) => {
      const current = find(id)
      if (!current) return { ok: false, error: 'El reto ya no existe' }
      const res = C.validateChallenge(input, todayISO(), { isNew: false, current })
      if (!res.ok) return res
      update(id, (c) => C.applyEdit(c, res.value))
      return { ok: true }
    },
    toggleToday: (id) => update(id, (c, now) => C.toggleDailyToday(c, now)),
    addQuantity: (id, delta) => update(id, (c, now) => C.addQuantity(c, delta, new Date(), now)),
    toggleMilestone: (id, mid) => update(id, (c, now) => C.toggleMilestone(c, mid, new Date(), now)),
    confirmGoal: (id) => update(id, (c) => C.confirmGoal(c)),
    reopenGoal: (id) => update(id, (c) => C.reopenGoal(c)),
    pause: (id) => update(id, (c, now) => C.pause(c, now)),
    resume: (id) => update(id, (c, now) => C.resume(c, now)),
    remove: (id) => update(id, (c) => C.softDelete(c)),
    restore: (id) => update(id, (c) => C.restore(c)),
  }
}
