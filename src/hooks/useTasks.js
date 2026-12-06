import { useLocalStorage } from './useLocalStorage'

// Toda la lógica de tareas en un solo sitio. Más adelante se puede
// sustituir localStorage por una API o base de datos sin tocar los componentes.
export function useTasks() {
  const [tasks, setTasks] = useLocalStorage('todo.tasks', [])

  const addTask = (data) => {
    const task = {
      id: crypto.randomUUID(),
      title: data.title.trim(),
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate || null,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    }
    setTasks((prev) => [task, ...prev])
  }

  const updateTask = (id, changes) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...changes } : t)))

  // completedAt guarda cuándo se completó (lo usa el sistema de rachas)
  const toggleTask = (id) =>
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: t.completed ? null : new Date().toISOString() }
          : t,
      ),
    )

  const deleteTask = (id) => setTasks((prev) => prev.filter((t) => t.id !== id))

  const clearCompleted = () => setTasks((prev) => prev.filter((t) => !t.completed))

  return { tasks, addTask, updateTask, toggleTask, deleteTask, clearCompleted }
}
