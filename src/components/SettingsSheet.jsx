import Sheet from './ui/Sheet'
import { CheckIcon } from './Icons'
import AccountPanel from './AccountPanel'

const OPTIONS = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
]

// Miniatura de la app en cada apariencia (como en Ajustes de iOS)
function Preview({ kind }) {
  return (
    <span className={`theme-preview is-${kind}`} aria-hidden="true">
      <span className="tp-half tp-dark">
        <span className="tp-island" />
        <span className="tp-card" />
        <span className="tp-card short" />
      </span>
      <span className="tp-half tp-light">
        <span className="tp-island" />
        <span className="tp-card" />
        <span className="tp-card short" />
      </span>
    </span>
  )
}

export default function SettingsSheet({ open, onClose, themeApi }) {
  const { preference, setPreference, theme } = themeApi
  return (
    <Sheet open={open} onClose={onClose} labelledBy="settings-title">
      <div className="settings">
        <div className="settings-head">
          <h2 id="settings-title">Ajustes</h2>
          <button type="button" className="btn btn-glass settings-done" onClick={onClose}>
            Listo
          </button>
        </div>

        <section className="settings-group" aria-labelledby="appearance-title">
          <h3 id="appearance-title">Apariencia</h3>
          <div className="theme-options" role="radiogroup" aria-labelledby="appearance-title">
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={preference === o.value}
                className={`theme-option ${preference === o.value ? 'is-selected' : ''}`}
                onClick={() => setPreference(o.value)}
              >
                <Preview kind={o.value} />
                <span className="theme-option-label">{o.label}</span>
                <span className="theme-radio">
                  <CheckIcon width={12} height={12} />
                </span>
              </button>
            ))}
          </div>
          <p className="settings-note">
            {preference === 'system'
              ? `Sigue la apariencia del dispositivo (ahora: ${theme === 'light' ? 'clara' : 'oscura'}).`
              : 'Tu elección se guarda en este dispositivo.'}
          </p>
        </section>

        <section className="settings-group" aria-labelledby="account-title">
          <h3 id="account-title">Cuenta y sincronización</h3>
          <AccountPanel />
        </section>
      </div>
    </Sheet>
  )
}
