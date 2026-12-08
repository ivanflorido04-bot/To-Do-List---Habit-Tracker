import { useEffect, useState } from 'react'
import RollingNumber from '../streak/RollingNumber'
import { CoinIcon, XpIcon } from './RewardIcons'

// Pastillas de recompensa (Coins doradas, XP violeta) en la parte inferior.
// No bloquean nada (pointer-events: none) y los premios seguidos se suman en la misma ráfaga.
export default function RewardToasts({ burst, level }) {
  const [shown, setShown] = useState(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!burst) return
    setShown(burst)
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 2400)
    return () => clearTimeout(t)
  }, [burst])

  if (!shown) return null
  const neg = (n) => n < 0
  return (
    <div className={`reward-toasts ${visible ? 'is-visible' : ''}`} aria-live="polite">
      {shown.coins !== 0 && (
        <div className={`reward-pill is-coins ${neg(shown.coins) ? 'is-negative' : ''}`} key={`c-${shown.id}`}>
          <CoinIcon size={18} className="reward-pill-icon" />
          <span className="reward-pill-amount">
            {neg(shown.coins) ? '−' : '+'}
            <RollingNumber value={Math.abs(shown.coins)} />
          </span>
          <span className="reward-pill-unit">Coins</span>
        </div>
      )}
      {shown.xp !== 0 && (
        <div className={`reward-pill is-xp ${neg(shown.xp) ? 'is-negative' : ''}`} key={`x-${shown.id}`}>
          <XpIcon size={16} className="reward-pill-icon" />
          <span className="reward-pill-amount">
            {neg(shown.xp) ? '−' : '+'}
            <RollingNumber value={Math.abs(shown.xp)} />
          </span>
          <span className="reward-pill-unit">XP</span>
          <span className="reward-pill-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${level.progress})` }} />
          </span>
          <span className="reward-pill-level">Nv. {level.level}</span>
        </div>
      )}
    </div>
  )
}
