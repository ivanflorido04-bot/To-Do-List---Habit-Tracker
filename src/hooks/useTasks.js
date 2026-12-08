import { useCallback } from 'react'
import { useLocalStorage } from './useLocalStorage'

// Toda la lógica de tareas en un solo sitio. Más adelante se puede
// sustituir localStorage por una API o base de datos sin tocar los componentes.
export function useTasks() {
  const [tasks, setTasks] = useLocalStorage('todo.tasks', [])

  const addTask = useCallback((data) => {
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
  }, [setTasks])

  const updateTask = useCallback(
    (id, changes) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...changes } : t))),
    [setTasks],
  )

  // completedAt guarda cuándo se completó (lo usa el sistema de rachas)
  const toggleTask = useCallback((id) =>
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: t.completed ? null : new Date().toISOString() }
          : t,
      ),
    ), [setTasks])

  const deleteTask = useCallback((id) => setTasks((prev) => prev.filter((t) => t.id !== id)), [setTasks])

  const clearCompleted = useCallback(() => setTasks((prev) => prev.filter((t) => !t.completed)), [setTasks])

  return { tasks, addTask, updateTask, toggleTask, deleteTask, clearCompleted }
}
