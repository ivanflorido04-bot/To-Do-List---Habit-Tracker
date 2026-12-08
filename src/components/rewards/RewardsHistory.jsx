import { useMemo, useState } from 'react'
import { CoinIcon, UndoIcon, XpIcon } from './RewardIcons'
import { isRefunded } from '../../utils/gamification'
import { toISO } from '../../utils/dates'
import { formatDate } from '../../utils/format'

const FILTERS = [
  { value: 'all', label: 'Todo' },
  { value: 'coins', label: 'Coins' },
  { value: 'xp', label: 'XP' },
  { value: 'store', label: 'Canjes' },
  { value: 'level', label: 'Niveles' },
]

function dayLabel(iso) {
  const today = toISO(new Date())
  const y = new Date()
  y.setDate(y.getDate() - 1)
  if (iso === today) return 'Hoy'
  if (iso === toISO(y)) return 'Ayer'
  const s = formatDate(new Date(iso + 'T00:00:00'), { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Historial de movimientos. Las entradas de una misma operación (Coins + XP) se muestran juntas.
export default function RewardsHistory({ ledger, summary, onRefund }) {
  const [filter, setFilter] = useState('all')
  const [limit, setLimit] = useState(40)

  const rows = useMemo(() => {
    const byOp = new Map()
    for (const e of ledger) {
      const r = byOp.get(e.op) ?? { op: e.op, at: e.at, type: e.type, reason: e.reason, coins: 0, xp: 0, level: null, entry: e }
      if (e.kind === 'coins') r.coins += e.amount
      if (e.kind === 'xp') r.xp += e.amount
      if (e.kind === 'level') {
        r.level = e.level
        r.type = 'level'
        r.reason = e.reason
      }
      if (e.type === 'redeem') r.entry = e
      byOp.set(e.op, r)
    }
    return [...byOp.values()].reverse().filter((r) => {
      if (filter === 'coins') return r.coins !== 0
      if (filter === 'xp') return r.xp !== 0
      if (filter === 'store') return r.type === 'redeem' || r.type === 'refund'
      if (filter === 'level') return r.type === 'level'
      return true
    })
  }, [ledger, filter])

  const groups = []
  for (const r of rows.slice(0, limit)) {
    const d = toISO(new Date(r.at))
    if (!groups.length || groups.at(-1).day !== d) groups.push({ day: d, rows: [] })
    groups.at(-1).rows.push(r)
  }

  return (
    <div className="rh">
      <dl className="rh-stats">
        <div><dt>Coins ganadas</dt><dd>{summary.earned.toLocaleString('es-ES')}</dd></div>
        <div><dt>Coins gastadas</dt><dd>{summary.spent.toLocaleString('es-ES')}</dd></div>
        <div><dt>XP total</dt><dd>{summary.xp.toLocaleString('es-ES')}</dd></div>
        <div><dt>Canjes</dt><dd>{summary.redemptions}</dd></div>
      </dl>

      <div className="rh-filters" role="radiogroup" aria-label="Filtrar historial">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" role="radio" aria-checked={filter === f.value} className={`chip ${filter === f.value ? 'is-selected' : ''}`} onClick={() => setFilter(f.value)}>
            {f.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <p className="c-empty-line rh-empty">Todavía no hay movimientos. Completa tareas, hábitos, sesiones de Focus o retos para ganar Coins y XP.</p>
      ) : (
        groups.map((g) => (
          <section key={g.day} className="rh-group">
            <h4>{dayLabel(g.day)}</h4>
            <ul>
              {g.rows.map((r, i) => {
                const refunded = r.type === 'redeem' && isRefunded(ledger, r.entry.id)
                return (
                  <li key={r.op} className={`rh-row t-${r.type}`} style={{ '--i': Math.min(i, 12) }}>
                    <span className="rh-icon" aria-hidden="true">
                      {r.type === 'level' ? <XpIcon size={16} /> : r.xp !== 0 && r.coins === 0 ? <XpIcon size={16} /> : <CoinIcon size={16} />}
                    </span>
                    <span className="rh-text">
                      <strong>{r.reason}</strong>
                      <span>
                        {formatDate(new Date(r.at), { hour: '2-digit', minute: '2-digit' })}
                        {refunded && ' · devuelto'}
                      </span>
                    </span>
                    <span className="rh-amounts">
                      {r.coins !== 0 && <span className={`rh-coins ${r.coins < 0 ? 'is-neg' : ''}`}>{r.coins > 0 ? '+' : '−'}{Math.abs(r.coins)}</span>}
                      {r.xp !== 0 && <span className={`rh-xp ${r.xp < 0 ? 'is-neg' : ''}`}>{r.xp > 0 ? '+' : '−'}{Math.abs(r.xp)} XP</span>}
                    </span>
                    {r.type === 'redeem' && !refunded && (
                      <button type="button" className="chip rh-undo" onClick={() => onRefund(r.entry.id)}>
                        <UndoIcon /> Deshacer
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
      {rows.length > limit && (
        <button type="button" className="chip rh-more" onClick={() => setLimit((l) => l + 40)}>
          Ver más
        </button>
      )}
    </div>
  )
}
