import { useRef, useState } from 'react'
import NumberStepper from '../ui/NumberStepper'
import Combobox from '../ui/Combobox'
import { TrashIcon } from '../Icons'
import { ImageIcon } from './RewardIcons'
import { STORE_LIMITS } from '../../utils/gamification'

// Reduce y comprime la imagen en el navegador (no sale del dispositivo)
async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = () => rej(new Error('No se pudo leer la imagen'))
      i.src = url
    })
    for (const [max, q] of [[720, 0.82], [560, 0.75], [420, 0.68]]) {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/jpeg', q)
      if (data.length <= STORE_LIMITS.imageChars) return data
    }
    throw new Error('La imagen es demasiado grande')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function RewardForm({ initial, categories, onSubmit, onCancel }) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: initial?.price ?? 100,
    category: initial?.category ?? '',
    image: initial?.image ?? null,
    repeatable: initial?.repeatable ?? false,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const set = (k) => (v) => {
    setError('')
    setF((s) => ({ ...s, [k]: v }))
  }

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      set('image')(await compressImage(file))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const res = onSubmit(f)
    if (res && !res.ok) setError(res.error)
  }

  return (
    <form className="reward-form" onSubmit={submit}>
      <div className="habit-form-head">
        <h2 id="reward-form-title">{initial ? 'Editar recompensa' : 'Nueva recompensa'}</h2>
        <p>Algo que te apetezca y que quieras ganarte</p>
      </div>

      <div className="rf-image">
        {f.image ? (
          <>
            <img src={f.image} alt="" />
            <button type="button" className="icon-btn rf-image-remove" onClick={() => set('image')(null)} aria-label="Quitar imagen">
              <TrashIcon width={16} height={16} />
            </button>
          </>
        ) : (
          <button type="button" className="rf-image-pick" onClick={() => fileRef.current?.click()} disabled={busy}>
            <ImageIcon />
            <span>{busy ? 'Procesando…' : 'Añadir imagen'}</span>
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </div>
      {f.image && (
        <button type="button" className="chip rf-change" onClick={() => fileRef.current?.click()} disabled={busy}>
          Cambiar imagen
        </button>
      )}

      <label className="habit-field">
        <span>Nombre</span>
        <input className="habit-input" value={f.name} maxLength={STORE_LIMITS.name} placeholder="Ej. Ver una película" autoFocus onChange={(e) => set('name')(e.target.value)} />
      </label>
      <label className="habit-field">
        <span>Descripción</span>
        <textarea className="habit-input cf-textarea" rows={2} value={f.description} maxLength={STORE_LIMITS.description} placeholder="Opcional" onChange={(e) => set('description')(e.target.value)} />
      </label>
      {/* Precio y categoría en filas propias: el selector numérico necesita todo el ancho */}
      <div className="habit-field">
        <span>Precio</span>
        <NumberStepper value={f.price} onChange={set('price')} min={1} max={STORE_LIMITS.price} step={10} unit="Coins" label="Precio en Coins" />
      </div>
      <div className="habit-field">
        <span>Categoría</span>
        <Combobox value={f.category} onChange={set('category')} options={categories} maxLength={STORE_LIMITS.category} placeholder="Ej. Ocio" label="Categoría" />
        {categories.length > 0 && <span className="habit-field-meta rf-hint">Escribe una nueva o elige una existente</span>}
      </div>
      <label className="rf-toggle">
        <span>
          <strong>Se puede canjear varias veces</strong>
          <small>Si está desactivado, la recompensa queda canjeada hasta que deshagas el canje.</small>
        </span>
        <input type="checkbox" checked={f.repeatable} onChange={(e) => set('repeatable')(e.target.checked)} />
        <i className="switch" aria-hidden="true" />
      </label>

      <p className={`cf-error ${error ? 'is-visible' : ''}`} role="alert">
        {error}
      </p>
      <div className="habit-form-actions">
        <button type="button" className="btn btn-glass" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-coin" disabled={!f.name.trim() || busy}>
          {initial ? 'Guardar' : 'Crear recompensa'}
        </button>
      </div>
    </form>
  )
}
