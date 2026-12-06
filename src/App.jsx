import { useMemo, useState } from 'react'
import { useTasks } from './hooks/useTasks'
import { useStreak } from './hooks/useStreak'
import { toISO, todayISO } from './utils/dates'
import Header, { TasksHero } from './components/Header'
import TaskForm from './components/TaskForm'
import FilterBar from './components/FilterBar'
import TaskList from './components/TaskList'
import StreakCard from './components/streak/StreakCard'
import ProductivityCard from './components/analytics/ProductivityCard'
import HabitsSection from './components/habits/HabitsSection'
import Segmented from './components/ui/Segmented'
import { useHabits } from './hooks/useHabits'
import { useSection } from './hooks/useSection'
import { habitRecordsForAnalytics } from './utils/habits'

const SECTIONS = [
  { value: 'todo', label: 'To-Do List' },
  { value: 'habits', label: 'Habit Tracker' },
]

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export default function App() {
  const { tasks, addTask, updateTask, toggleTask, deleteTask, clearCompleted } = useTasks()
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const streak = useStreak()
  const habitsApi = useHabits()
  const [section, setSection] = useSection()

  // Registros reales de hábitos para Productivity (Habits / Overall)
  const habitRecords = useMemo(
    () => habitRecordsForAnalytics(habitsApi.all, habitsApi.log, habitsApi.today),
    [habitsApi.all, habitsApi.log, habitsApi.today],
  )

  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks
      .filter((t) => (status === 'pending' ? !t.completed : status === 'completed' ? t.completed : true))
      .filter((t) => category === 'all' || t.category === category)
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(a.completed) - Number(b.completed) ||
          PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
          (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
      )
  }, [tasks, status, category, search])

  const pending = tasks.filter((t) => !t.completed).length
  const overdue = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < todayISO()).length

  // Aviso en la isla al completar una tarea
  const [activity, setActivity] = useState(null)
  const handleToggle = (id) => {
    const task = tasks.find((t) => t.id === id)
    if (!task) return
    if (!task.completed) {
      setActivity({ id: Date.now(), title: task.title })
      streak.recordCompletion()
    } else if (task.completedAt && toISO(new Date(task.completedAt)) === streak.today) {
      // Solo se descuenta si se completó hoy: los días pasados ya son historial
      streak.undoCompletion()
    }
    toggleTask(id)
  }

  return (
    <div className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
      </div>
      <Header total={tasks.length} pending={pending} overdue={overdue} activity={activity} />

      <nav className="section-switch" aria-label="Secciones">
        <Segmented label="Sección" options={SECTIONS} value={section} onChange={setSection} />
      </nav>

      {section === 'todo' ? (
        <div key="todo" className="section section-from-left">
          <TasksHero total={tasks.length} pending={pending} />
          <main className="container">
            <StreakCard streak={streak} />
            <ProductivityCard tasks={tasks} habits={habitRecords} />
            <TaskForm onSubmit={addTask} />
            <FilterBar
              status={status}
              onStatusChange={setStatus}
              category={category}
              onCategoryChange={setCategory}
              search={search}
              onSearchChange={setSearch}
            />
            <TaskList
              tasks={visibleTasks}
              onToggle={handleToggle}
              onUpdate={updateTask}
              onDelete={deleteTask}
            />
            {tasks.some((t) => t.completed) && (
              <button className="btn btn-glass glass clear-btn" onClick={clearCompleted}>
                Borrar completadas
              </button>
            )}
          </main>
        </div>
      ) : (
        <main key="habits" className="section section-from-right habits-container">
          <HabitsSection
            habitsApi={habitsApi}
            onCompleted={(h) => h && setActivity({ id: Date.now(), title: h.name })}
          />
        </main>
      )}
    </div>
  )
}
