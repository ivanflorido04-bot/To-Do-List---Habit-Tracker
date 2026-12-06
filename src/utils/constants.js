export const CATEGORIES = ['Personal', 'Trabajo', 'Estudios', 'Compras', 'Otros']

export const PRIORITIES = [
  { value: 'high', label: 'Alta' },
  { value: 'medium', label: 'Media' },
  { value: 'low', label: 'Baja' },
]

export const FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'completed', label: 'Completadas' },
]

export const priorityLabel = (value) =>
  PRIORITIES.find((p) => p.value === value)?.label ?? value
