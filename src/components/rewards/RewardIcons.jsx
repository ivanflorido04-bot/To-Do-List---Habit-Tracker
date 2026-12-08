// Iconos de recompensas (mismo trazo que el resto de la app)
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const CoinIcon = ({ size = 16, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9.5" fill="var(--coin)" />
    <circle cx="12" cy="12" r="6.2" fill="none" stroke="var(--coin-deep)" strokeWidth="1.6" opacity="0.7" />
    <path d="M12 8.6v6.8" stroke="var(--coin-deep)" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
  </svg>
)

export const XpIcon = ({ size = 16, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path fill="var(--xp)" d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6Z" />
  </svg>
)

export const GiftIcon = (p) => (
  <svg width={20} height={20} viewBox="0 0 24 24" {...base} {...p}>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    <path d="M12 8S10.5 3 7.8 3a2.3 2.3 0 0 0 0 5M12 8s1.5-5 4.2-5a2.3 2.3 0 0 1 0 5" />
  </svg>
)

export const ImageIcon = (p) => (
  <svg width={20} height={20} viewBox="0 0 24 24" {...base} {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m21 16-5-5-9 9" />
  </svg>
)

export const UndoIcon = (p) => (
  <svg width={14} height={14} viewBox="0 0 24 24" {...base} strokeWidth={2.2} {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
)
