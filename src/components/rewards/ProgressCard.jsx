import RollingNumber from '../streak/RollingNumber'
import { CoinIcon, XpIcon } from './RewardIcons'
import { ChevronIcon } from '../Icons'

// Tarjeta compacta del dashboard: nivel, título, barra de XP y saldo
export default function ProgressCard({ summary, onOpen }) {
  const { level, coins, xp } = summary
  return (
    <button type="button" className="glass progress-card" onClick={onOpen} aria-label={`Nivel ${level.level}, ${level.title}. ${coins} Coins. Abrir Rewards`}>
      <span className="pc-level">
        <span className="pc-level-num">{level.level}</span>
      </span>
      <span className="pc-body">
        <span className="pc-top">
          <strong>{level.title}</strong>
          <span className="pc-xp">
            <XpIcon size={12} /> {xp - level.min} / {level.next - level.min} XP
          </span>
        </span>
        <span className="pc-bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${level.progress})` }} />
        </span>
        <span className="pc-next">Siguiente: {level.nextTitle} · faltan {level.toNext} XP</span>
      </span>
      <span className="pc-coins">
        <CoinIcon size={18} />
        <RollingNumber value={coins} />
      </span>
      <span className="c-dash-go">
        <ChevronIcon style={{ transform: 'rotate(-90deg)' }} />
      </span>
    </button>
  )
}
