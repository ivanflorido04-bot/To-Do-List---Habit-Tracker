import { useState } from 'react'
import { Popover, usePopover } from './Popover'

/**
 * Campo de texto con sugerencias, con el mismo estilo que el resto de la app.
 * Sustituye al <datalist> nativo (que cada navegador pinta a su manera).
 * Se puede escribir un valor nuevo o elegir uno de los existentes.
 */
export default function Combobox({ value, onChange, options = [], placeholder, maxLength, label, className = 'habit-input' }) {
  const pop = usePopover()
  const [active, setActive] = useState(-1)
  const q = value.trim().toLowerCase()
  const matches = options.filter((o) => o.toLowerCase() !== q && (!q || o.toLowerCase().includes(q))).slice(0, 8)
  const open = pop.open && matches.length > 0

  const choose = (o) => {
    onChange(o)
    pop.close()
    setActive(-1)
  }

  const onKeyDown = (e) => {
    if (!matches.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      pop.setOpen(true)
      setActive((i) => (i + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      pop.setOpen(true)
      setActive((i) => (i - 1 + matches.length) % matches.length)
    } else if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault()
      choose(matches[active])
    } else if (e.key === 'Tab') pop.close()
  }

  return (
    <>
      <input
        ref={pop.triggerRef}
        className={className}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={label}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        onFocus={() => pop.setOpen(true)}
        onClick={() => pop.setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value)
          pop.setOpen(true)
          setActive(-1)
        }}
        onKeyDown={onKeyDown}
      />
      <Popover open={open} triggerRef={pop.triggerRef} panelRef={pop.panelRef}>
        <ul className="menu" role="listbox" aria-label={label}>
          {matches.map((o, i) => (
            <li
              key={o}
              role="option"
              aria-selected={i === active}
              className={`menu-item ${i === active ? 'is-active' : ''}`}
              style={{ '--i': i }}
              onPointerEnter={() => setActive(i)}
              // pointerdown: elegir antes de que el campo pierda el foco
              onPointerDown={(e) => (e.preventDefault(), choose(o))}
            >
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </Popover>
    </>
  )
}
