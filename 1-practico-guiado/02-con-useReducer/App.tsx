// ETAPA 02 — Task Manager con useReducer
// Mismo proyecto que la Etapa 01, pero refactorizado.
// El componente ya no sabe CÓMO cambia el estado, solo QUÉ quiere hacer.

import { useReducer, useMemo } from "react";
import { useState } from "react";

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

// Discriminated union — TypeScript conoce el payload de cada action
type TaskAction =
  | { type: "ADD_TASK"; payload: { title: string; priority: Priority } }
  | { type: "TOGGLE_TASK"; payload: number }
  | { type: "DELETE_TASK"; payload: number }
  | { type: "SET_FILTER"; payload: Filter }
  | { type: "CLEAR_COMPLETED" };

// ─── Reducer ──────────────────────────────────────────────────────────────────
// PURA: no tiene side effects, solo transforma estado
// PREDECIBLE: mismas entradas → mismo resultado
// TESTEABLE: es solo una función, no necesita React

const initialState: TaskState = {
  tasks: [],
  filter: "all",
};

function taskReducer(state: TaskState, action: TaskAction): TaskState {
  switch (action.type) {
    case "ADD_TASK":
      return {
        ...state,
        tasks: [
          ...state.tasks,
          {
            id: Date.now(),
            title: action.payload.title, // TS sabe que payload tiene title y priority
            priority: action.payload.priority,
            completed: false,
          },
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

// ─── Componente principal ─────────────────────────────────────────────────────

export default function App() {
  const [state, dispatch] = useReducer(taskReducer, initialState);

  // Estado de UI local — NO va al reducer porque solo le importa a este componente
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
    // Ya no necesitamos resetear editingId o recordar otros setters:
    // el reducer centraliza toda la lógica de transición
  };

  // useMemo para no recalcular en cada render
  const filteredTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (state.filter === "active") return !t.completed;
      if (state.filter === "completed") return t.completed;
      return true;
    });
  }, [state.tasks, state.filter]);

  const activeCount = useMemo(
    () => state.tasks.filter((t) => !t.completed).length,
    [state.tasks],
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-violet-400">Task Manager</h1>
        <p className="text-gray-400 text-sm">
          Etapa 02: useReducer — {state.tasks.length} tareas, {activeCount}{" "}
          pendientes
        </p>

        {/* Formulario */}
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

        {/* Filtros */}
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
              {f === "all"
                ? "Todas"
                : f === "active"
                  ? "Activas"
                  : "Completadas"}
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

        {/* Lista */}
        <ul className="space-y-2">
          {filteredTasks.length === 0 && (
            <p className="text-gray-500 text-sm text-center py-8">
              No hay tareas que mostrar
            </p>
          )}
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
                onClick={() =>
                  dispatch({ type: "TOGGLE_TASK", payload: task.id })
                }
              />
              <span
                className={`flex-1 text-sm ${
                  task.completed ? "line-through text-gray-500" : ""
                }`}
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
                onClick={() =>
                  dispatch({ type: "DELETE_TASK", payload: task.id })
                }
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
