import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Estado y comportamiento de un panel flotante: abrir/cerrar,
// cerrar al hacer clic fuera y con la tecla Escape.
export function usePopover() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return {
    open,
    setOpen,
    triggerRef,
    panelRef,
    toggle: () => setOpen((o) => !o),
    close: () => setOpen(false),
  }
}

// Panel que se pinta en <body> (por encima de todo) y se coloca junto a su botón.
// El panel siempre está montado (la animación de cierre se ve igual de suave que la de apertura),
// pero su contenido solo existe mientras está abierto o cerrándose: un menú o calendario
// cerrado no se vuelve a pintar con cada render de la pantalla que lo contiene.
const CLOSE_MS = 600 // dura lo mismo que la transición de cierre en CSS (0.55 s)

export function Popover({ open, triggerRef, panelRef, align = 'start', matchWidth = true, mobileSheet = false, onClose, className = '', children }) {
  const [pos, setPos] = useState(null)
  const [keep, setKeep] = useState(open)
  useEffect(() => {
    if (open) return setKeep(true)
    const t = setTimeout(() => setKeep(false), CLOSE_MS)
    return () => clearTimeout(t)
  }, [open])

  const update = useCallback(() => {
    const trigger = triggerRef.current
    const panel = panelRef.current
    if (!trigger || !panel) return
    const margin = 12
    // En pantallas estrechas, los paneles grandes se muestran como hoja inferior
    if (mobileSheet && window.innerWidth <= 600) {
      setPos({ sheet: true })
      return
    }
    const r = trigger.getBoundingClientRect()
    const gap = 10
    const ph = panel.offsetHeight
    const pw = Math.max(panel.offsetWidth, matchWidth ? r.width : 0)
    const spaceBelow = window.innerHeight - r.bottom
    const above = spaceBelow < ph + gap + margin && r.top > spaceBelow

    let left = align === 'end' ? r.right - pw : r.left
    left = Math.max(margin, Math.min(left, window.innerWidth - pw - margin))

    // Siempre dentro de la pantalla
    const rawTop = above ? r.top - ph - gap : r.bottom + gap
    const top = Math.max(margin, Math.min(rawTop, window.innerHeight - ph - margin))

    setPos({
      top,
      left,
      minWidth: matchWidth ? r.width : undefined,
      placement: above ? 'top' : 'bottom',
      originX: align === 'end' ? 'right' : 'left',
    })
  }, [triggerRef, panelRef, align, matchWidth, mobileSheet])

  useLayoutEffect(() => {
    if (!open) return
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, update])

  const sheet = Boolean(pos?.sheet)
  return createPortal(
    <>
      {mobileSheet && <div className={`popover-scrim ${open && sheet ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />}
      <div
        ref={panelRef}
        className={`popover ${open ? 'is-open' : ''} ${sheet ? 'is-sheet' : ''} ${className}`}
        data-placement={pos?.placement ?? 'bottom'}
        style={
          sheet
            ? undefined
            : {
                top: pos?.top ?? -9999,
                left: pos?.left ?? -9999,
                minWidth: pos?.minWidth,
                transformOrigin: `${pos?.originX ?? 'left'} ${pos?.placement === 'top' ? 'bottom' : 'top'}`,
              }
        }
      >
        {sheet && <span className="sheet-grabber" aria-hidden="true" />}
        {(open || keep) && children}
      </div>
    </>,
    document.body,
  )
}
