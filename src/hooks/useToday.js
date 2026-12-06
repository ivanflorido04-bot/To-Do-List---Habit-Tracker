import { useEffect, useState } from 'react'
import { todayISO } from '../utils/dates'

// Fecha local de hoy ('AAAA-MM-DD') que se actualiza sola a medianoche,
// al volver a la pestaña o si cambia la zona horaria del equipo.
export function useToday() {
  const [today, setToday] = useState(todayISO)

  useEffect(() => {
    const refresh = () => setToday(todayISO())

    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
    const timer = setTimeout(refresh, nextMidnight - now)

    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', refresh)
    }
  }, [today])

  return today
}
