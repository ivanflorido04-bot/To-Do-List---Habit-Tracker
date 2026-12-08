/**
 * Formateo de fechas con Intl reutilizable.
 * `toLocaleDateString` crea un formateador nuevo en cada llamada (muy costoso cuando
 * se usa en cada celda de un calendario o mapa de calor). Aquí se crea una sola vez
 * por combinación de opciones y se reutiliza: el texto resultante es idéntico.
 */
const cache = new Map()

export function dateFormatter(opts = {}) {
  const key = JSON.stringify(opts)
  let f = cache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat('es-ES', opts)
    cache.set(key, f)
  }
  return f
}

export const formatDate = (date, opts) => dateFormatter(opts).format(date)
