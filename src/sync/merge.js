/**
 * Reglas para combinar los datos de este dispositivo con los de la nube.
 * Funciones puras (sin React ni red), probadas por separado.
 *
 * Cada "colección" (tareas, hábitos…) se guarda en Supabase como una fila con el mismo JSON
 * que usa localStorage. Normalmente gana el cambio más reciente; solo cuando los dos lados
 * han cambiado a la vez (p. ej. sin conexión) se combinan sin perder nada:
 *   - listas con id (tareas, hábitos, retos, recompensas, movimientos de Coins): unión por id
 *   - registros por día (rachas, hábitos): unión de días
 *   - valores sueltos (temporizador Focus, resumen de racha): gana este dispositivo
 */

export const SYNC_KEYS = [
  'todo.tasks',
  'todo.streak.log',
  'todo.streak.meta',
  'todo.habits',
  'todo.habits.log',
  'todo.focus',
  'todo.challenges',
  'todo.rewards.ledger',
  'todo.rewards.items',
]

// Valores iniciales (los mismos que usan los hooks cuando no hay nada guardado)
export const DEFAULTS = {
  'todo.tasks': [],
  'todo.streak.log': {},
  'todo.streak.meta': { last: 0, lastEnd: null },
  'todo.habits': [],
  'todo.habits.log': {},
  'todo.focus': null,
  'todo.challenges': [],
  'todo.rewards.ledger': [],
  'todo.rewards.items': [],
}

const BY_ID = new Set(['todo.tasks', 'todo.habits', 'todo.challenges', 'todo.rewards.ledger', 'todo.rewards.items'])
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export const sameValue = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)

/** ¿Está vacío (nada que conservar)? */
export function isEmptyValue(key, v) {
  if (v === undefined || v === null) return true
  if (Array.isArray(v)) return v.length === 0
  if (key === 'todo.streak.meta') return !v.last
  if (isObj(v)) return Object.keys(v).length === 0
  return false
}

function unionById(local, remote, sortByAt) {
  const L = Array.isArray(local) ? local.filter((x) => x && x.id != null) : []
  const R = Array.isArray(remote) ? remote.filter((x) => x && x.id != null) : []
  const seen = new Set(L.map((x) => x.id))
  const out = [...L, ...R.filter((x) => !seen.has(x.id))]
  if (sortByAt) out.sort((a, b) => String(a.at ?? '').localeCompare(String(b.at ?? '')))
  return out
}

function unionDays(local, remote, combine) {
  const out = { ...(isObj(remote) ? remote : {}) }
  for (const [k, v] of Object.entries(isObj(local) ? local : {})) out[k] = k in out ? combine(v, out[k]) : v
  return out
}

/** Combina el valor local y el remoto de una colección */
export function mergeValues(key, local, remote) {
  if (local === undefined) return remote
  if (remote === undefined) return local
  if (BY_ID.has(key)) return unionById(local, remote, key === 'todo.rewards.ledger')
  if (key === 'todo.streak.log') return unionDays(local, remote, (a, b) => Math.max(Number(a) || 0, Number(b) || 0))
  if (key === 'todo.habits.log') return unionDays(local, remote, (a, b) => unionDays(a, b, () => 1))
  return local
}

/**
 * Decide qué hacer con cada colección al conectar.
 * meta: { userId, synced: { key: updated_at }, dirty: { key: true } } (lo que sabe este dispositivo)
 * local: { key: valor | undefined }   remote: { key: { value, updated_at } }
 * Devuelve { key: { apply?, push?, synced? } }:
 *   apply → nuevo valor para este dispositivo · push → subir a la nube · synced → versión de la nube conocida
 */
export function planSync(meta, userId, local, remote) {
  const plan = {}
  const linked = meta?.userId === userId
  const otherUser = Boolean(meta?.userId) && !linked
  for (const key of SYNC_KEYS) {
    const L = local[key]
    const R = remote[key]
    let step = {}
    if (otherUser) {
      // Este dispositivo tenía la cuenta de otra persona: se muestran solo los datos de la nueva
      step = R ? { apply: R.value, synced: R.updated_at } : { apply: DEFAULTS[key], synced: null }
    } else if (!R) {
      if (L !== undefined && !isEmptyValue(key, L)) step = { push: true }
    } else if (!linked) {
      // Primera vez que este dispositivo se une a la cuenta: no se pierde nada de ningún lado
      if (L === undefined || isEmptyValue(key, L)) step = { apply: R.value, synced: R.updated_at }
      else {
        const merged = mergeValues(key, L, R.value)
        step = { synced: R.updated_at }
        if (!sameValue(merged, L)) step.apply = merged
        if (!sameValue(merged, R.value)) step.push = true
      }
    } else {
      const dirty = Boolean(meta.dirty?.[key])
      const remoteChanged = R.updated_at !== meta.synced?.[key]
      if (dirty && remoteChanged) {
        const merged = mergeValues(key, L, R.value)
        step = { synced: R.updated_at }
        if (!sameValue(merged, L)) step.apply = merged
        if (!sameValue(merged, R.value)) step.push = true
      } else if (dirty) step = { push: true }
      else if (remoteChanged) step = { apply: R.value, synced: R.updated_at }
    }
    if (step.apply !== undefined && sameValue(step.apply, L)) delete step.apply
    plan[key] = step
  }
  return plan
}
