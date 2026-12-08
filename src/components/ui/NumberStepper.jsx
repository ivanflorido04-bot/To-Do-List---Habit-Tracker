import { MinusIcon, PlusIcon } from '../Icons'

// Selector numérico con botones − / + y campo editable (valor siempre dentro de [min, max])
export default function NumberStepper({ value, onChange, min = 1, max = 9999, step = 1, unit, label }) {
  const clamp = (v) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)))
  return (
    <div className="stepper">
      <button type="button" className="icon-btn" onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label={`Restar ${step}`}>
        <MinusIcon width={16} height={16} />
      </button>
      <label className="stepper-value">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          // el campo mide lo que su número: así el conjunto queda centrado
          style={{ width: `${Math.max(2, String(value).length) + 0.6}ch` }}
          onChange={(e) => e.target.value !== '' && onChange(clamp(e.target.value))}
        />
        {unit && <span>{unit}</span>}
      </label>
      <button type="button" className="icon-btn" onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label={`Sumar ${step}`}>
        <PlusIcon width={16} height={16} />
      </button>
    </div>
  )
}
