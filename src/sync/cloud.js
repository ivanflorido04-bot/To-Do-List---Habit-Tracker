/**
 * Sincronización con Supabase.
 *
 * - localStorage sigue siendo la base: la app funciona igual sin cuenta y sin conexión.
 * - Con sesión iniciada, cada cambio se sube a la nube (agrupado, ~0,8 s después) y los
 *   cambios de otros dispositivos llegan al momento (tiempo real) o al volver a la app.
 * - Las subidas son condicionales: solo se sobrescribe la versión de la nube que este
 *   dispositivo conocía. Si otro dispositivo cambió algo entretanto, se combinan (merge.js).
 * - La librería de Supabase solo se descarga si hay sesión o se abre la pantalla de cuenta.
 */
import { useSyncExternalStore } from 'react'
import { AUTH_STORAGE_KEY, SUPABASE_KEY, SUPABASE_URL } from './config'
import { SYNC_KEYS, mergeValues, planSync, sameValue } from './merge'
import { applyExternal, onLocalChange, readStored } from '../hooks/useLocalStorage'

const META_KEY = 'todo.sync' // lo que este dispositivo sabe de la nube
const TABLE = 'user_data'
const PUSH_DELAY = 800
const RETRY_DELAY = 15000

// ---------- Estado visible (pantalla de cuenta) ----------
// status: 'signed-out' | 'connecting' | 'syncing' | 'synced' | 'offline' | 'error'
let state = { status: 'signed-out', user: null, lastSync: null, pending: 0, error: null }
const listeners = new Set()
function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
}
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn))
const getState = () => state
export const useCloud = () => useSyncExternalStore(subscribe, getState)

// ---------- Memoria de sincronización de este dispositivo ----------
function readMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY))
    if (m && typeof m === 'object') return { userId: m.userId ?? null, synced: m.synced ?? {}, dirty: m.dirty ?? {} }
  } catch {
    /* sin datos */
  }
  return { userId: null, synced: {}, dirty: {} }
}
let meta = readMeta()
function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    /* sin espacio: se reintentará en el próximo cambio */
  }
  setState({ pending: Object.keys(meta.dirty).length })
}

// ---------- Cliente de Supabase (carga diferida) ----------
let client = null
let clientPromise = null
let user = null
let channel = null
let started = false

function loadClient() {
  if (client) return Promise.resolve(client)
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => {
      client = createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { storageKey: AUTH_STORAGE_KEY, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
      client.auth.onAuthStateChange((event, session) => {
        // Supabase recomienda no hacer otras llamadas dentro de este aviso: se difiere
        setTimeout(() => onAuth(event, session), 0)
      })
      return client
    })
  }
  return clientPromise
}

function cleanAuthParams() {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('code') && !url.searchParams.has('error_description')) return
  url.searchParams.delete('code')
  url.searchParams.delete('error')
  url.searchParams.delete('error_code')
  url.searchParams.delete('error_description')
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
}

function onAuth(event, session) {
  cleanAuthParams()
  const next = session?.user ?? null
  if (next && next.id !== user?.id) start(next)
  else if (!next && user) stop()
  else if (!next) setState({ status: 'signed-out', user: null })
}

// ---------- Lectura de la nube ----------
async function fetchRows(keys) {
  let q = client.from(TABLE).select('key, value, updated_at').eq('user_id', user.id)
  if (keys) q = q.in('key', keys)
  const { data, error } = await q
  if (error) throw error
  return Object.fromEntries(data.map((r) => [r.key, { value: r.value, updated_at: r.updated_at }]))
}

// ---------- Arranque con una cuenta ----------
async function start(u) {
  user = u
  started = false
  setState({ status: 'syncing', user: { id: u.id, email: u.email }, error: null })
  try {
    const remote = await fetchRows()
    if (user?.id !== u.id) return
    const local = Object.fromEntries(SYNC_KEYS.map((k) => [k, readStored(k)]))
    const plan = planSync(meta, u.id, local, remote)
    const switching = meta.userId && meta.userId !== u.id
    meta = { userId: u.id, synced: switching ? {} : { ...meta.synced }, dirty: switching ? {} : { ...meta.dirty } }
    for (const key of SYNC_KEYS) {
      const step = plan[key]
      if ('synced' in step) {
        if (step.synced) meta.synced[key] = step.synced
        else delete meta.synced[key]
      }
      if (step.apply !== undefined) applyExternal(key, step.apply)
      if (step.push) meta.dirty[key] = true
      else delete meta.dirty[key]
    }
    saveMeta()
    started = true
    subscribeRealtime()
    await pushAll()
    if (!Object.keys(meta.dirty).length) setState({ status: 'synced', lastSync: Date.now() })
  } catch (e) {
    failed(e)
  }
}

function stop() {
  user = null
  started = false
  if (channel) client?.removeChannel(channel)
  channel = null
  clearTimeout(retryTimer)
  setState({ status: 'signed-out', user: null, error: null })
}

// ---------- Cambios hechos aquí → nube ----------
const versions = {} // cada cambio local sube la versión; así se sabe si hubo otro durante la subida
const timers = {}
const inFlight = {}

onLocalChange((key) => {
  if (!SYNC_KEYS.includes(key) || !meta.userId) return
  versions[key] = (versions[key] ?? 0) + 1
  if (!meta.dirty[key]) {
    meta.dirty[key] = true
    saveMeta()
  }
  if (started && user) {
    clearTimeout(timers[key])
    timers[key] = setTimeout(() => push(key), PUSH_DELAY)
  }
})

async function pushAll() {
  await Promise.all(Object.keys(meta.dirty).map((k) => push(k)))
}

async function push(key, attempt = 0) {
  if (!started || !user || !meta.dirty[key]) return
  if (inFlight[key]) {
    inFlight[key].again = true
    return
  }
  inFlight[key] = { again: false }
  setState({ status: 'syncing' })
  const version = versions[key] ?? 0
  const value = readStored(key)
  try {
    const known = meta.synced[key]
    const res = known
      ? await client.from(TABLE).update({ value }).eq('user_id', user.id).eq('key', key).eq('updated_at', known).select('updated_at')
      : await client.from(TABLE).insert({ user_id: user.id, key, value }).select('updated_at')
    if (res.error && res.error.code !== '23505') throw res.error
    if (res.error || !res.data?.length) {
      // Otro dispositivo cambió esta colección entretanto: se combinan y se vuelve a intentar
      delete inFlight[key]
      if (attempt < 3) return resolveConflict(key, attempt)
      throw new Error('conflicto persistente')
    }
    meta.synced[key] = res.data[0].updated_at
    if ((versions[key] ?? 0) === version) delete meta.dirty[key]
    saveMeta()
    const recheck = inFlight[key].again
    delete inFlight[key]
    if (meta.dirty[key]) return push(key)
    if (recheck) return receive([key])
    settle()
  } catch (e) {
    delete inFlight[key]
    failed(e)
  }
}

async function resolveConflict(key, attempt) {
  const rows = await fetchRows([key])
  const remote = rows[key]
  const local = readStored(key)
  if (!remote) delete meta.synced[key]
  else {
    const merged = mergeValues(key, local, remote.value)
    meta.synced[key] = remote.updated_at
    if (!sameValue(merged, local)) applyExternal(key, merged)
    if (sameValue(merged, remote.value)) {
      delete meta.dirty[key]
      saveMeta()
      return settle()
    }
  }
  meta.dirty[key] = true
  saveMeta()
  return push(key, attempt + 1)
}

function settle() {
  if (!Object.keys(meta.dirty).length && !Object.keys(inFlight).length) setState({ status: 'synced', lastSync: Date.now(), error: null })
}

// ---------- Cambios de otros dispositivos → aquí ----------
async function receive(keys) {
  if (!started || !user) return
  const rows = await fetchRows(keys)
  for (const key of keys) {
    const remote = rows[key]
    if (!remote || remote.updated_at === meta.synced[key]) continue
    if (inFlight[key]) {
      // Hay una subida en curso: puede ser nuestro propio eco. Al terminar se comprueba de nuevo
      // (si era de otro dispositivo, la subida condicional lo detecta y se combinan).
      inFlight[key].again = true
      continue
    }
    const local = readStored(key)
    if (meta.dirty[key]) {
      const merged = mergeValues(key, local, remote.value)
      meta.synced[key] = remote.updated_at
      if (!sameValue(merged, local)) applyExternal(key, merged)
      if (!sameValue(merged, remote.value)) {
        meta.dirty[key] = true
        clearTimeout(timers[key])
        timers[key] = setTimeout(() => push(key), PUSH_DELAY)
      } else delete meta.dirty[key]
    } else {
      meta.synced[key] = remote.updated_at
      if (!sameValue(remote.value, local)) applyExternal(key, remote.value)
    }
  }
  saveMeta()
  settle()
}

function subscribeRealtime() {
  if (channel) client.removeChannel(channel)
  channel = client
    .channel(`user_data:${user.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${user.id}` }, (payload) => {
      const row = payload.new
      if (!row?.key || !SYNC_KEYS.includes(row.key)) return
      if (row.updated_at && row.updated_at === meta.synced[row.key]) return // es nuestro propio cambio
      receive([row.key]).catch(failed)
    })
    .subscribe()
}

// Al volver a la app o recuperar la conexión: subir lo pendiente y traer lo nuevo
async function refresh() {
  if (!user || !navigator.onLine) return
  if (!started) return start(user)
  try {
    await pushAll()
    const { data, error } = await client.from(TABLE).select('key, updated_at').eq('user_id', user.id)
    if (error) throw error
    const changed = data.filter((r) => SYNC_KEYS.includes(r.key) && r.updated_at !== meta.synced[r.key]).map((r) => r.key)
    if (changed.length) await receive(changed)
    settle()
  } catch (e) {
    failed(e)
  }
}

let retryTimer = null
function failed(e) {
  const offline = !navigator.onLine || /fetch|network|Failed to fetch|Load failed/i.test(String(e?.message ?? e))
  setState({ status: offline ? 'offline' : 'error', error: offline ? null : 'No se pudo sincronizar. Se reintentará en unos segundos.' })
  clearTimeout(retryTimer)
  retryTimer = setTimeout(() => (started ? refresh() : user && start(user)), RETRY_DELAY)
}

// ---------- Acciones de la pantalla de cuenta ----------
const ERRORS = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/email not confirmed/i, 'Confirma tu correo con el enlace que te hemos enviado y vuelve a entrar.'],
  [/already registered|already been registered|user already exists/i, 'Ya existe una cuenta con ese correo. Prueba a entrar.'],
  [/password should be at least|weak password|password is too weak/i, 'La contraseña es demasiado débil: usa al menos 6 caracteres (mejor con números y letras).'],
  [/invalid email|unable to validate email|email address .* is invalid/i, 'Ese correo no parece válido.'],
  [/rate limit|too many|security purposes/i, 'Demasiados intentos. Espera un momento y vuelve a probar.'],
  [/fetch|network|Load failed/i, 'Sin conexión. Comprueba tu internet e inténtalo de nuevo.'],
]
const friendly = (e) => ERRORS.find(([re]) => re.test(String(e?.message ?? e)))?.[1] ?? 'Algo ha fallado. Inténtalo de nuevo.'

export async function signIn(email, password) {
  try {
    setState({ status: 'connecting', error: null })
    const c = await loadClient()
    const { error } = await c.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    return { ok: true }
  } catch (e) {
    setState({ status: 'signed-out' })
    return { ok: false, error: friendly(e) }
  }
}

export async function signUp(email, password) {
  try {
    setState({ status: 'connecting', error: null })
    const c = await loadClient()
    const { data, error } = await c.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    })
    if (error) throw error
    // Si el proyecto pide confirmar el correo, todavía no hay sesión
    if (!data.session) {
      setState({ status: 'signed-out' })
      return { ok: true, confirm: true }
    }
    return { ok: true }
  } catch (e) {
    setState({ status: 'signed-out' })
    return { ok: false, error: friendly(e) }
  }
}

export async function signOut() {
  // Antes de salir se sube lo pendiente (los datos se quedan también en este dispositivo)
  try {
    await Promise.race([pushAll(), new Promise((r) => setTimeout(r, 4000))])
  } catch {
    /* se intenta salir igualmente */
  }
  const c = await loadClient()
  await c.auth.signOut({ scope: 'local' })
  stop()
}

/** Se llama al abrir la app: si había sesión, carga Supabase y sincroniza */
export function initCloud() {
  const hasSession = (() => {
    try {
      return Boolean(localStorage.getItem(AUTH_STORAGE_KEY))
    } catch {
      return false
    }
  })()
  const params = new URLSearchParams(window.location.search)
  const fromEmail = params.has('code') || params.has('error_description')
  if (params.has('error_description')) {
    setState({ error: 'El enlace del correo no es válido o ha caducado. Entra con tu correo y contraseña.' })
  }
  if (hasSession || fromEmail) {
    setState({ status: 'connecting' })
    loadClient().catch(failed)
  }
  window.addEventListener('online', refresh)
  window.addEventListener('offline', () => user && setState({ status: 'offline' }))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh())
}
