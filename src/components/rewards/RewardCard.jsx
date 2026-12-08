import { useState } from 'react'
import { Popover, usePopover } from '../ui/Popover'
import { PencilIcon, TrashIcon } from '../Icons'
import { CoinIcon, GiftIcon, UndoIcon } from './RewardIcons'
import { rewardState } from '../../utils/gamification'

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  )
}

export default function RewardCard({ item, ledger, index, onRedeem, onRefund, onEdit, onDelete }) {
  const st = rewardState(ledger, item)
  const [confirm, setConfirm] = useState(false)
  const [celebrate, setCelebrate] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pop = usePopover()

  const redeem = () => {
    const res = onRedeem(item)
    setConfirm(false)
    if (res?.ok) setCelebrate(Date.now())
  }

  return (
    <article className={`glass reward-card ${st.claimed ? 'is-claimed' : ''} ${!st.affordable && !st.claimed ? 'is-locked' : ''}`} style={{ '--i': index }}>
      <div className="rc-media">
        {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className="rc-placeholder"><GiftIcon width={34} height={34} /></span>}
        {item.category && <span className="rc-category">{item.category}</span>}
        {st.claimed && <span className="rc-claimed">Canjeada</span>}
        {celebrate > 0 && <span key={celebrate} className="rc-burst" aria-hidden="true" />}
        <button type="button" ref={pop.triggerRef} className="icon-btn rc-more" aria-label={`Opciones de ${item.name}`} onClick={() => (setConfirmDelete(false), pop.toggle())}>
          <MoreIcon />
        </button>
      </div>

      <div className="rc-body">
        <h3>{item.name}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="rc-meta">
          <span className="rc-price">
            <CoinIcon size={16} /> {item.price.toLocaleString('es-ES')}
          </span>
          {item.repeatable && st.times > 0 && <span className="rc-times">Canjeada ×{st.times}</span>}
        </div>
      </div>

      <div className="rc-actions">
        {st.claimed ? (
          <button type="button" className="btn btn-glass rc-btn" onClick={() => onRefund(st.lastRedemption.id)}>
            <UndoIcon /> Deshacer canje
          </button>
        ) : confirm ? (
          <div className="rc-confirm">
            <span>
              ¿Canjear por <strong>{item.price}</strong> Coins?
            </span>
            <button type="button" className="btn btn-glass" onClick={() => setConfirm(false)}>
              No
            </button>
            <button type="button" className="btn btn-coin" onClick={redeem}>
              Canjear
            </button>
          </div>
        ) : st.affordable ? (
          <button type="button" className="btn btn-coin rc-btn" onClick={() => setConfirm(true)}>
            Canjear
          </button>
        ) : (
          <div className="rc-missing">
            <span>
              Te faltan <strong>{st.missing.toLocaleString('es-ES')}</strong> Coins
            </span>
            <span className="rc-missing-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.min(1, st.coins / item.price)})` }} />
            </span>
          </div>
        )}
      </div>

      <Popover open={pop.open} triggerRef={pop.triggerRef} panelRef={pop.panelRef} align="end" matchWidth={false}>
        {!confirmDelete ? (
          <ul className="menu" role="menu">
            <li role="menuitem" tabIndex={0} className="menu-item" style={{ '--i': 0 }} onClick={() => (pop.close(), onEdit(item))} onKeyDown={(e) => e.key === 'Enter' && (pop.close(), onEdit(item))}>
              <PencilIcon width={16} height={16} />
              <span>Editar</span>
            </li>
            <li role="menuitem" tabIndex={0} className="menu-item is-danger" style={{ '--i': 1 }} onClick={() => setConfirmDelete(true)} onKeyDown={(e) => e.key === 'Enter' && setConfirmDelete(true)}>
              <TrashIcon width={16} height={16} />
              <span>Eliminar</span>
            </li>
          </ul>
        ) : (
          <div className="menu-confirm">
            <p>
              ¿Eliminar <strong>{item.name}</strong>? Tus canjes anteriores se conservan en el historial.
            </p>
            <div>
              <button type="button" className="btn btn-glass" onClick={() => setConfirmDelete(false)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-danger" onClick={() => (pop.close(), onDelete(item.id))}>
                Eliminar
              </button>
            </div>
          </div>
        )}
      </Popover>
    </article>
  )
}
