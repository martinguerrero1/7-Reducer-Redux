// ETAPA 03 — Task Manager con useReducer + Context
// Mismo reducer, pero el estado ahora es global.
// Observá: es exactamente lo mismo que hicieron con el carrito en Clase 05,
// pero ahora con dispatch en lugar de funciones individuales.
// ─────────────────────────────────────────────────────────────────────────────
// PREGUNTA para el aula: ¿qué pasa si queremos agregar DevTools?
// ¿Podemos ver el historial de acciones con esta solución?
// → No. Eso es lo que RTK resuelve en la Etapa 04.

import {
  createContext,
  useReducer,
  useContext,
  useMemo,
  useState,
  type ReactNode,
  type Dispatch,
} from "react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Priority = "low" | "medium" | "high";
type Filter = "all" | "active" | "completed";

type Task = {
  id: number;
  title: string;
  completed: boolean;
  priority: Priority;
};

type TaskState = {
  tasks: Task[];
  filter: Filter;
};

type TaskAction =
  | { type: "ADD_TASK"; payload: { title: string; priority: Priority } }
  | { type: "TOGGLE_TASK"; payload: number }
  | { type: "DELETE_TASK"; payload: number }
  | { type: "SET_FILTER"; payload: Filter }
  | { type: "CLEAR_COMPLETED" };

// ─── Reducer (idéntico a Etapa 02) ───────────────────────────────────────────

const initialState: TaskState = { tasks: [], filter: "all" };

function taskReducer(state: TaskState, action: TaskAction): TaskState {
  switch (action.type) {
    case "ADD_TASK":
      return {
        ...state,
        tasks: [
          ...state.tasks,
          { id: Date.now(), ...action.payload, completed: false },
        ],
      };
    case "TOGGLE_TASK":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload ? { ...t, completed: !t.completed } : t,
        ),
      };
    case "DELETE_TASK":
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.payload),
      };
    case "SET_FILTER":
      return { ...state, filter: action.payload };
    case "CLEAR_COMPLETED":
      return { ...state, tasks: state.tasks.filter((t) => !t.completed) };
    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

type TaskContextValue = {
  state: TaskState;
  dispatch: Dispatch<TaskAction>;
};

const TaskContext = createContext<TaskContextValue | undefined>(undefined);

export function TaskProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(taskReducer, initialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

function useTask() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error("useTask debe usarse dentro de TaskProvider");
  return ctx;
}

// ─── Componentes ──────────────────────────────────────────────────────────────

function AddTaskForm() {
  const { dispatch } = useTask();
  const [inputValue, setInputValue] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");

  const addTask = () => {
    if (!inputValue.trim()) return;
    dispatch({
      type: "ADD_TASK",
      payload: { title: inputValue.trim(), priority },
    });
    setInputValue("");
    setPriority("medium");
  };

  return (
    <div className="flex gap-2">
      <input
        className="flex-1 bg-gray-800 rounded px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-violet-500"
        placeholder="Nueva tarea..."
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && addTask()}
      />
      <select
        className="bg-gray-800 rounded px-2 py-2 text-sm"
        value={priority}
        onChange={(e) => setPriority(e.target.value as Priority)}
      >
        <option value="low">🟢 Baja</option>
        <option value="medium">🟡 Media</option>
        <option value="high">🔴 Alta</option>
      </select>
      <button
        className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded text-sm font-medium"
        onClick={addTask}
      >
        Agregar
      </button>
    </div>
  );
}

function FilterBar() {
  const { state, dispatch } = useTask();
  return (
    <div className="flex gap-2">
      {(["all", "active", "completed"] as Filter[]).map((f) => (
        <button
          key={f}
          className={`px-3 py-1 rounded text-sm ${
            state.filter === f
              ? "bg-violet-600"
              : "bg-gray-800 hover:bg-gray-700"
          }`}
          onClick={() => dispatch({ type: "SET_FILTER", payload: f })}
        >
          {f === "all" ? "Todas" : f === "active" ? "Activas" : "Completadas"}
        </button>
      ))}
      {state.tasks.some((t) => t.completed) && (
        <button
          className="ml-auto px-3 py-1 rounded text-sm bg-red-900 hover:bg-red-800 text-red-300"
          onClick={() => dispatch({ type: "CLEAR_COMPLETED" })}
        >
          Limpiar completadas
        </button>
      )}
    </div>
  );
}

function TaskList() {
  const { state, dispatch } = useTask();

  const filteredTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (state.filter === "active") return !t.completed;
      if (state.filter === "completed") return t.completed;
      return true;
    });
  }, [state.tasks, state.filter]);

  if (filteredTasks.length === 0)
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        No hay tareas que mostrar
      </p>
    );

  return (
    <ul className="space-y-2">
      {filteredTasks.map((task) => (
        <li
          key={task.id}
          className="flex items-center gap-3 bg-gray-800 rounded px-4 py-3"
        >
          <button
            className={`w-5 h-5 rounded border-2 flex-shrink-0 ${
              task.completed
                ? "bg-violet-600 border-violet-600"
                : "border-gray-500"
            }`}
            onClick={() => dispatch({ type: "TOGGLE_TASK", payload: task.id })}
          />
          <span
            className={`flex-1 text-sm ${task.completed ? "line-through text-gray-500" : ""}`}
          >
            {task.title}
          </span>
          <span className="text-xs">
            {task.priority === "high"
              ? "🔴"
              : task.priority === "medium"
                ? "🟡"
                : "🟢"}
          </span>
          <button
            className="text-gray-500 hover:text-red-400 text-sm"
            onClick={() => dispatch({ type: "DELETE_TASK", payload: task.id })}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

function TaskManager() {
  const { state } = useTask();
  const activeCount = useMemo(
    () => state.tasks.filter((t) => !t.completed).length,
    [state.tasks],
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-violet-400">Task Manager</h1>
        <p className="text-gray-400 text-sm">
          Etapa 03: useReducer + Context — {state.tasks.length} tareas,{" "}
          {activeCount} pendientes
        </p>
        <AddTaskForm />
        <FilterBar />
        <TaskList />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TaskProvider>
      <TaskManager />
    </TaskProvider>
  );
}
