// Control segmentado reutilizable (mismo estilo que el filtro de tareas).
export default function Segmented({ options, value, onChange, label, size, className = '' }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div
      className={`segmented glass ${size === 'sm' ? 'segmented-sm' : ''} ${className}`}
      role="tablist"
      aria-label={label}
      style={{ '--count': options.length, '--index': index }}
    >
      <span className="segmented-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={`segment ${o.value === value ? 'active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.short ? (
            <>
              <span className="seg-long">{o.label}</span>
              <span className="seg-short">{o.short}</span>
            </>
          ) : (
            o.label
          )}
        </button>
      ))}
    </div>
  )
}
