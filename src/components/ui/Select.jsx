import { useState } from 'react'
import { Popover, usePopover } from './Popover'
import { CheckIcon, ChevronIcon } from '../Icons'

// Desplegable propio con estilo iOS. options: [{ value, label, color? }]
export default function Select({ value, onChange, options, label, align, className = '' }) {
  const pop = usePopover()
  const [active, setActive] = useState(-1)
  const selectedIndex = options.findIndex((o) => o.value === value)
  const current = options[selectedIndex]

  const openMenu = () => {
    setActive(selectedIndex)
    pop.setOpen(true)
  }

  const choose = (v) => {
    onChange(v)
    pop.close()
    pop.triggerRef.current?.focus()
  }

  const onKeyDown = (e) => {
    if (!pop.open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openMenu()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % options.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + options.length) % options.length)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (active >= 0) choose(options[active].value)
    } else if (e.key === 'Tab') {
      pop.close()
    }
  }

  return (
    <>
      <button
        type="button"
        ref={pop.triggerRef}
        className={`field select-trigger ${pop.open ? 'is-open' : ''} ${className}`}
        aria-haspopup="listbox"
        aria-expanded={pop.open}
        aria-label={label}
        onClick={() => (pop.open ? pop.close() : openMenu())}
        onKeyDown={onKeyDown}
      >
        {current?.color && <i className="dot" style={{ background: current.color }} />}
        <span className="field-text">{current?.label}</span>
        <ChevronIcon className="chevron" />
      </button>

      <Popover open={pop.open} triggerRef={pop.triggerRef} panelRef={pop.panelRef} align={align}>
        <ul className="menu" role="listbox" aria-label={label}>
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`menu-item ${i === active ? 'is-active' : ''}`}
              style={{ '--i': i }}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o.value)}
            >
              {o.color && <i className="dot" style={{ background: o.color }} />}
              <span>{o.label}</span>
              <CheckIcon className="menu-check" width={14} height={14} />
            </li>
          ))}
        </ul>
      </Popover>
    </>
  )
}
