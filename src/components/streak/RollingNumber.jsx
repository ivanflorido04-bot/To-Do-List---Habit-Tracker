// Número cuyos dígitos ruedan verticalmente al cambiar (como en iOS).
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

export default function RollingNumber({ value, className = '' }) {
  const digits = String(Math.max(0, value)).split('')
  return (
    <span className={`roll ${className}`} aria-label={String(value)} role="text">
      {digits.map((d, i) => (
        // La key cuenta desde la derecha: las unidades siempre son la misma columna
        <span className="roll-col" key={digits.length - i} aria-hidden="true">
          <span className="roll-strip" style={{ transform: `translateY(${-Number(d) * 10}%)` }}>
            {DIGITS.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}
