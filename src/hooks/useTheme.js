import { useEffect, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'

export const THEME_OPTIONS = ['dark', 'light', 'system']
const KEY = 'todo.theme'
const MQ = '(prefers-color-scheme: light)'

const resolve = (pref, systemLight) => (pref === 'light' || (pref === 'system' && systemLight) ? 'light' : 'dark')
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Aplica el tema al documento. Con animación: fundido de toda la pantalla (View Transitions)
// o, si el navegador no lo soporta, transición de colores. Sin animación si se reduce el movimiento.
function applyTheme(theme, animate) {
  const root = document.documentElement
  if (root.dataset.theme === theme) return
  const set = () => {
    root.dataset.theme = theme
    const color = getComputedStyle(root).getPropertyValue('--theme-color').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color || (theme === 'light' ? '#f2f2f7' : '#000000'))
  }
  if (!animate || reducedMotion()) return set()
  if (document.startViewTransition && document.visibilityState === 'visible') {
    root.classList.add('theme-vt')
    const vt = document.startViewTransition(set)
    vt.finished.finally(() => root.classList.remove('theme-vt'))
    return
  }
  root.classList.add('theme-switching')
  set()
  setTimeout(() => root.classList.remove('theme-switching'), 700)
}

// Preferencia de apariencia: 'dark' | 'light' | 'system'. Se guarda en localStorage
// como el resto de la app. En 'system' sigue los cambios del dispositivo en tiempo real.
export function useTheme() {
  const [stored, setStored] = useLocalStorage(KEY, 'dark')
  const preference = THEME_OPTIONS.includes(stored) ? stored : 'dark'
  const [systemLight, setSystemLight] = useState(() => window.matchMedia?.(MQ).matches ?? false)
  const first = useRef(true)

  useEffect(() => {
    const mq = window.matchMedia?.(MQ)
    if (!mq) return
    const onChange = (e) => setSystemLight(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const theme = resolve(preference, systemLight)

  useEffect(() => {
    // La primera vez el tema ya lo ha puesto el script de index.html: sin animación
    applyTheme(theme, !first.current)
    first.current = false
  }, [theme])

  return { preference, theme, setPreference: (p) => THEME_OPTIONS.includes(p) && setStored(p) }
}
