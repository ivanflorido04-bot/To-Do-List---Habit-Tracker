import { useEffect, useState } from 'react'

/*
 * Persistencia en localStorage, optimizada:
 *  - No se reescribe lo que se acaba de leer (antes, abrir la app reescribía todas las claves).
 *  - Las escrituras se agrupan y se hacen cuando el navegador está libre (como mucho ~0,4 s
 *    después), para que convertir a JSON datos grandes no frene la animación del clic.
 *  - Al ocultar o cerrar la página se guarda al instante todo lo pendiente: no se pierde nada.
 */
const written = new Map() // clave → último valor guardado (o leído)
const setters = new Map() // clave → setState de los componentes montados
const changeListeners = new Set() // avisos de cambios hechos en este dispositivo (sincronización)
const pending = new Map() // clave → valor por guardar
let scheduled = false

function flush() {
  scheduled = false
  for (const [key, value] of pending) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* almacenamiento no disponible o lleno */
    }
  }
  pending.clear()
}

const notifyChange = (key, value) => changeListeners.forEach((fn) => fn(key, value))

/** Avisa de cada cambio hecho en este dispositivo (no de los que llegan de la nube) */
export function onLocalChange(fn) {
  changeListeners.add(fn)
  return () => changeListeners.delete(fn)
}

/** Valor actual de una clave (undefined si no hay nada guardado) */
export function readStored(key) {
  if (written.has(key)) return written.get(key)
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** Aplica un valor que llega de fuera (la nube): se guarda y se muestra sin volver a subirlo */
export function applyExternal(key, value) {
  written.set(key, value)
  pending.delete(key)
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* almacenamiento no disponible */
  }
  setters.get(key)?.forEach((set) => set(value))
}

function schedule(key, value) {
  written.set(key, value)
  pending.set(key, value)
  if (scheduled) return
  scheduled = true
  if (typeof requestIdleCallback === 'function') requestIdleCallback(flush, { timeout: 400 })
  else setTimeout(flush, 50)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
}

/** Escritura inmediata (para comprobar si cabe, p. ej. imágenes). Devuelve false si no hay espacio. */
export function writeNow(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    written.set(key, value)
    pending.delete(key)
    notifyChange(key, value)
    return true
  } catch {
    return false
  }
}

// Guarda un estado en localStorage para que persista al recargar la página.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      if (stored !== null) {
        const parsed = JSON.parse(stored)
        written.set(key, parsed)
        return parsed
      }
    } catch {
      /* dato corrupto: se usa el valor inicial */
    }
    // Sin dato guardado: el valor inicial no hace falta escribirlo hasta que cambie
    written.set(key, initialValue)
    return initialValue
  })

  useEffect(() => {
    if (written.get(key) === value) return
    schedule(key, value)
    notifyChange(key, value)
  }, [key, value])

  // Para recibir los cambios que llegan de otros dispositivos
  useEffect(() => {
    if (!setters.has(key)) setters.set(key, new Set())
    const set = setters.get(key)
    set.add(setValue)
    return () => set.delete(setValue)
  }, [key])

  return [value, setValue]
}
