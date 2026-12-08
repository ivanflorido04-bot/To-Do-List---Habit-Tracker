import { useCallback, useMemo, useRef, useState } from 'react'
import { useLocalStorage, writeNow } from './useLocalStorage'
import * as G from '../utils/gamification'

/**
 * Coins, XP, niveles y tienda. Mismo almacenamiento que el resto de la app, con claves propias:
 *   todo.rewards.ledger → registro de movimientos
 *   todo.rewards.items  → recompensas creadas por el usuario
 * Las escrituras usan una referencia síncrona para que dos premios seguidos nunca se pisen.
 */
export function useGamification({ onLevelUp } = {}) {
  const [storedLedger, setLedger] = useLocalStorage('todo.rewards.ledger', [])
  const [storedItems, setItems] = useLocalStorage('todo.rewards.items', [])
  const ledger = useMemo(() => G.sanitizeLedger(storedLedger), [storedLedger])
  const items = useMemo(() => G.sanitizeItems(storedItems), [storedItems])
  const summary = useMemo(() => G.summarize(ledger), [ledger])

  const ref = useRef(ledger)
  ref.current = ledger
  const levelRef = useRef(onLevelUp)
  levelRef.current = onLevelUp

  // Animaciones: los premios que llegan seguidos se agrupan en una sola ráfaga
  const [burst, setBurst] = useState(null)
  const emit = useCallback((events) => {
    if (!events || (!events.coins && !events.xp)) return
    setBurst((b) => {
      const now = Date.now()
      const merge = b && now - b.updatedAt < 1500
      return {
        id: merge ? b.id : now,
        updatedAt: now,
        coins: (merge ? b.coins : 0) + events.coins,
        xp: (merge ? b.xp : 0) + events.xp,
      }
    })
    events.levelUps?.forEach((l) => levelRef.current?.(l))
  }, [])

  const commit = (next) => {
    ref.current = next
    setLedger(next)
  }

  const awardActivity = (source, key, reason) => {
    const amounts = G.REWARDS[source]
    const res = G.award(ref.current, { key, source, reason, ...amounts })
    if (!res.events) return
    commit(res.ledger)
    emit(res.events)
  }
  const awardBonus = (key, reason, amounts) => {
    const res = G.award(ref.current, { key, source: 'milestone', reason, type: 'bonus', ...amounts })
    if (!res.events) return
    commit(res.ledger)
    emit(res.events)
  }
  const revokeActivity = (key, reason) => {
    const res = G.revoke(ref.current, key, reason)
    if (!res.events) return
    commit(res.ledger)
    emit(res.events)
  }

  const redeem = (item) => {
    const res = G.redeem(ref.current, item)
    if (!res.ok) return res
    commit(res.ledger)
    emit({ coins: -item.price, xp: 0 })
    return res
  }
  const refund = (redemptionId) => {
    const res = G.refund(ref.current, redemptionId)
    if (!res.ok) return res
    commit(res.ledger)
    emit({ coins: res.ledger.at(-1).amount, xp: 0 })
    return res
  }

  const saveItem = (input, id = null) => {
    const res = G.validateReward(input)
    if (!res.ok) return res
    if (!id && items.length >= G.STORE_LIMITS.items) return { ok: false, error: 'Has llegado al máximo de recompensas' }
    const next = id
      ? items.map((it) => (it.id === id ? { ...it, ...res.value } : it))
      : [...items, { id: G.newRewardId(), createdAt: new Date().toISOString(), ...res.value }]
    if (!writeNow('todo.rewards.items', next)) return { ok: false, error: 'No hay espacio para guardar. Prueba con una imagen más pequeña o sin imagen.' }
    setItems(next)
    return { ok: true }
  }
  const deleteItem = (id) => {
    // El historial conserva el nombre de cada canje, así que borrar la recompensa no lo altera
    const next = items.filter((it) => it.id !== id)
    writeNow('todo.rewards.items', next)
    setItems(next)
  }

  return { ledger, items, summary, burst, awardActivity, awardBonus, revokeActivity, redeem, refund, saveItem, deleteItem }
}
