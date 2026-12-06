import { CATEGORIES, FILTERS } from '../utils/constants'
import { SearchIcon } from './Icons'
import Select from './ui/Select'

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Todas las categorías' },
  ...CATEGORIES.map((c) => ({ value: c, label: c })),
]

export default function FilterBar({ status, onStatusChange, category, onCategoryChange, search, onSearchChange }) {
  const index = FILTERS.findIndex((f) => f.value === status)

  return (
    <div className="filter-bar">
      <div
        className="segmented glass"
        role="tablist"
        style={{ '--count': FILTERS.length, '--index': index }}
      >
        <span className="segmented-thumb" aria-hidden="true" />
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={status === f.value}
            className={`segment ${status === f.value ? 'active' : ''}`}
            onClick={() => onStatusChange(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="filter-controls">
        <label className="search glass">
          <SearchIcon />
          <input
            type="search"
            placeholder="Buscar"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Buscar tareas"
          />
        </label>
        <Select
          label="Filtrar por categoría"
          value={category}
          onChange={onCategoryChange}
          options={CATEGORY_OPTIONS}
          align="end"
          className="glass filter-select"
        />
      </div>
    </div>
  )
}
