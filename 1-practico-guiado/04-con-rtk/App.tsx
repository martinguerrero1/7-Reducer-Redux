import { createSlice, createAsyncThunk, configureStore, type PayloadAction } from '@reduxjs/toolkit'
import { Provider, useDispatch, useSelector } from 'react-redux'
import { useMemo, useState, useEffect } from 'react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Priority = 'low' | 'medium' | 'high'
type Filter = 'all' | 'active' | 'completed'

type Task = {
  id: number
  title: string
  completed: boolean
  priority: Priority
}

type TasksState = {
  tasks: Task[]
  filter: Filter
  status: 'idle' | 'loading' | 'success' | 'error'
  error: string | null
}

// ─── Async Thunk ──────────────────────────────────────────────────────────────
// createAsyncThunk reemplaza el patrón PENDING/FULFILLED/REJECTED manual
// Genera automáticamente las 3 actions: fetchTasks/pending, fulfilled, rejected

export const fetchTasks = createAsyncThunk(
  'tasks/fetchTasks',
  async (_, { rejectWithValue }) => {
    const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=15')
    if (!response.ok) return rejectWithValue(`HTTP error: ${response.status}`)
    const data = await response.json() as Omit<Task, 'priority'>[]
    // La API no tiene priority, la asignamos al normalizar
    return data.map(t => ({ ...t, priority: 'medium' as Priority }))
  }
)

// ─── Slice ────────────────────────────────────────────────────────────────────
// ANTES (useReducer manual) necesitábamos:
//   1. Tipos de actions (discriminated union)
//   2. Reducer con switch/case
//   3. Action creators exportados a mano
//   4. Una función que coordinara los 3 dispatches del ciclo async
//
// AHORA createSlice + createAsyncThunk hacen todo eso.

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: {
    tasks: [],
    filter: 'all',
    status: 'idle',
    error: null,
  } as TasksState,
  reducers: {
    // ✨ Immer: podemos "mutar" directamente, RTK lo convierte a inmutable
    addTask: (state, action: PayloadAction<{ title: string; priority: Priority }>) => {
      state.tasks.push({
        id: Date.now(),
        title: action.payload.title,
        priority: action.payload.priority,
        completed: false,
      })
    },

    toggleTask: (state, action: PayloadAction<number>) => {
      const task = state.tasks.find(t => t.id === action.payload)
      if (task) task.completed = !task.completed
    },

    deleteTask: (state, action: PayloadAction<number>) => {
      state.tasks = state.tasks.filter(t => t.id !== action.payload)
    },

    setFilter: (state, action: PayloadAction<Filter>) => {
      state.filter = action.payload
    },

    clearCompleted: (state) => {
      state.tasks = state.tasks.filter(t => !t.completed)
    },
  },

  // extraReducers: reacciona a acciones de AFUERA del slice
  // En este caso, las 3 actions que genera fetchTasks automáticamente
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.status = 'success'
        state.tasks = action.payload   // TS infiere el tipo del return del thunk
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = 'error'
        state.error = action.payload as string
      })
  },
})

// RTK genera las action creators automáticamente — los nombres vienen de las keys de reducers
export const { addTask, toggleTask, deleteTask, setFilter, clearCompleted } = tasksSlice.actions

// ─── Store ────────────────────────────────────────────────────────────────────

const store = configureStore({
  reducer: {
    tasks: tasksSlice.reducer,
    // acá irían más slices: auth: authSlice.reducer, etc.
  },
})

// Tipos inferidos del store (necesarios para useSelector tipado)
type RootState = ReturnType<typeof store.getState>
type AppDispatch = typeof store.dispatch

// ─── Hooks tipados ────────────────────────────────────────────────────────────
// Una vez acá, nunca más escribís el tipo en cada componente

const useAppDispatch = () => useDispatch<AppDispatch>()
const useAppSelector = <T>(selector: (state: RootState) => T) => useSelector(selector)

// ─── Componentes ──────────────────────────────────────────────────────────────

function AddTaskForm() {
  const dispatch = useAppDispatch()
  const [inputValue, setInputValue] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')

  const handleAdd = () => {
    if (!inputValue.trim()) return
    dispatch(addTask({ title: inputValue.trim(), priority }))  // ← action creator tipado
    setInputValue('')
    setPriority('medium')
  }

  return (
    <div className="flex gap-2">
      <input
        className="flex-1 bg-gray-800 rounded px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-violet-500"
        placeholder="Nueva tarea..."
        value={inputValue}
        onChange={e => setInputValue(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleAdd()}
      />
      <select
        className="bg-gray-800 rounded px-2 py-2 text-sm"
        value={priority}
        onChange={e => setPriority(e.target.value as Priority)}
      >
        <option value="low">🟢 Baja</option>
        <option value="medium">🟡 Media</option>
        <option value="high">🔴 Alta</option>
      </select>
      <button
        className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded text-sm font-medium"
        onClick={handleAdd}
      >
        Agregar
      </button>
    </div>
  )
}

function FilterBar() {
  const dispatch = useAppDispatch()
  const filter = useAppSelector(state => state.tasks.filter)       // ← solo lee el filter
  const hasCompleted = useAppSelector(state => state.tasks.tasks.some(t => t.completed))

  // Este componente re-renderiza SOLO si filter o hasCompleted cambian
  // No re-renderiza si cambia tasks (a diferencia de Context que re-renderiza todo)

  return (
    <div className="flex gap-2">
      {(['all', 'active', 'completed'] as Filter[]).map(f => (
        <button
          key={f}
          className={`px-3 py-1 rounded text-sm ${
            filter === f ? 'bg-violet-600' : 'bg-gray-800 hover:bg-gray-700'
          }`}
          onClick={() => dispatch(setFilter(f))}  // ← action creator limpio
        >
          {f === 'all' ? 'Todas' : f === 'active' ? 'Activas' : 'Completadas'}
        </button>
      ))}
      {hasCompleted && (
        <button
          className="ml-auto px-3 py-1 rounded text-sm bg-red-900 hover:bg-red-800 text-red-300"
          onClick={() => dispatch(clearCompleted())}
        >
          Limpiar completadas
        </button>
      )}
    </div>
  )
}

function TaskList() {
  const dispatch = useAppDispatch()
  const tasks = useAppSelector(state => state.tasks.tasks)
  const filter = useAppSelector(state => state.tasks.filter)
  const status = useAppSelector(state => state.tasks.status)
  const error = useAppSelector(state => state.tasks.error)

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (filter === 'active') return !t.completed
      if (filter === 'completed') return t.completed
      return true
    })
  }, [tasks, filter])

  // Estados del fetch — directamente del store
  if (status === 'loading')
    return (
      <div className="text-center py-8">
        <div className="inline-block w-6 h-6 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400 text-sm mt-2">Cargando tareas...</p>
      </div>
    )

  if (status === 'error')
    return (
      <div className="bg-red-950 border border-red-800 rounded px-4 py-3">
        <p className="text-red-300 text-sm">Error: {error}</p>
        <button
          className="text-red-400 text-xs underline mt-1"
          onClick={() => { void dispatch(fetchTasks()) }}
        >
          Reintentar
        </button>
      </div>
    )

  if (filteredTasks.length === 0)
    return <p className="text-gray-500 text-sm text-center py-8">No hay tareas que mostrar</p>

  return (
    <ul className="space-y-2">
      {filteredTasks.map(task => (
        <li key={task.id} className="flex items-center gap-3 bg-gray-800 rounded px-4 py-3">
          <button
            className={`w-5 h-5 rounded border-2 flex-shrink-0 ${
              task.completed ? 'bg-violet-600 border-violet-600' : 'border-gray-500'
            }`}
            onClick={() => dispatch(toggleTask(task.id))}
          />
          <span className={`flex-1 text-sm ${task.completed ? 'line-through text-gray-500' : ''}`}>
            {task.title}
          </span>
          <span className="text-xs">
            {task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢'}
          </span>
          <button
            className="text-gray-500 hover:text-red-400 text-sm"
            onClick={() => dispatch(deleteTask(task.id))}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  )
}

function TaskManager() {
  const dispatch = useAppDispatch()
  const taskCount = useAppSelector(state => state.tasks.tasks.length)
  const activeCount = useAppSelector(state => state.tasks.tasks.filter(t => !t.completed).length)
  const status = useAppSelector(state => state.tasks.status)

  // Cargamos las tareas al montar — el thunk despacha pending/fulfilled/rejected
  useEffect(() => {
    void dispatch(fetchTasks())
  }, [dispatch])

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-violet-400">Task Manager</h1>
        <p className="text-gray-400 text-sm">
          Etapa 04: Redux Toolkit + createAsyncThunk — {taskCount} tareas, {activeCount} pendientes
        </p>
        <p className="text-xs text-yellow-400 bg-yellow-950 px-3 py-2 rounded">
          💡 Abrí Redux DevTools → vas a ver tasks/fetchTasks/pending y tasks/fetchTasks/fulfilled
        </p>
        {status === 'success' && <AddTaskForm />}
        <FilterBar />
        <TaskList />
      </div>
    </div>
  )
}

// ─── App con Provider ─────────────────────────────────────────────────────────
// Igual que Context: el Provider envuelve la app
// En un proyecto real esto iría en main.tsx

export default function App() {
  return (
    <Provider store={store}>
      <TaskManager />
    </Provider>
  )
}
