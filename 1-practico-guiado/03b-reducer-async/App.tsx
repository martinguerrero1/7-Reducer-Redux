// ETAPA 03b — El patrón async CON useReducer
// Antes de RTK, así se manejaban los fetches en Redux.
// Observá:
//   - El reducer es PURO: no fetchea, solo reacciona a acciones
//   - La función cargarTareas es la que orquesta el ciclo async
//   - El estado siempre es consistente: no podés tener loading:true Y error al mismo tiempo
// ─────────────────────────────────────────────────────────────────────────────
// PREGUNTA para el aula: ¿qué pasa si el componente se desmonta mientras el fetch está en vuelo?
// → Igual que con useEffect + fetch. Habría que cancelar con AbortController.
// ¿Y si usamos RTK? → createAsyncThunk tiene soporte nativo para cancelación.

import { useReducer, useEffect, useState } from "react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Task = {
  id: number;
  title: string;
  completed: boolean;
};

type Status = "idle" | "loading" | "success" | "error";

type TaskState = {
  tasks: Task[];
  status: Status;
  error: string | null;
};

// El patrón: 3 actions por cada operación async
// Esta nomenclatura (PENDING / FULFILLED / REJECTED) viene de las Promises
// y es la convención universal en Redux
type TaskAction =
  | { type: "FETCH_TASKS_PENDING" }
  | { type: "FETCH_TASKS_FULFILLED"; payload: Task[] }
  | { type: "FETCH_TASKS_REJECTED"; payload: string }
  | { type: "TOGGLE_TASK"; payload: number };

// ─── Reducer ──────────────────────────────────────────────────────────────────

const initialState: TaskState = {
  tasks: [],
  status: "idle",
  error: null,
};

function taskReducer(state: TaskState, action: TaskAction): TaskState {
  switch (action.type) {
    // Las 3 transiciones del ciclo async
    // El reducer garantiza que el estado siempre sea consistente:
    //   - Nunca podés tener status:'success' y error:'algo' al mismo tiempo
    //   - Nunca podés olvidar limpiar el error del request anterior

    case "FETCH_TASKS_PENDING":
      return {
        ...state,
        status: "loading",
        error: null, // ← limpiamos error del intento anterior
      };

    case "FETCH_TASKS_FULFILLED":
      return {
        tasks: action.payload, // TS sabe que payload es Task[]
        status: "success",
        error: null,
      };

    case "FETCH_TASKS_REJECTED":
      return {
        ...state,
        status: "error",
        error: action.payload, // TS sabe que payload es string
      };

    // Operación síncrona normal: no afecta al status ni al error
    case "TOGGLE_TASK":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload ? { ...t, completed: !t.completed } : t,
        ),
      };

    default:
      return state;
  }
}

// ─── Función que orquesta el ciclo async ─────────────────────────────────────
// El reducer es puro → el fetch ocurre FUERA de él
// Esta función recibe dispatch y maneja los 3 momentos

async function cargarTareas(
  dispatch: React.Dispatch<TaskAction>,
  signal: AbortSignal,
) {
  dispatch({ type: "FETCH_TASKS_PENDING" });

  try {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/todos?_limit=15",
      { signal },
    );
    if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
    const data: Task[] = await response.json();
    dispatch({ type: "FETCH_TASKS_FULFILLED", payload: data });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    dispatch({
      type: "FETCH_TASKS_REJECTED",
      payload: error instanceof Error ? error.message : "Error desconocido",
    });
  }
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function App() {
  const [state, dispatch] = useReducer(taskReducer, initialState);
  const [mostrarSolo, setMostrarSolo] = useState<
    "all" | "active" | "completed"
  >("all");

  useEffect(() => {
    const controller = new AbortController();
    void cargarTareas(dispatch, controller.signal);
    return () => controller.abort();
  }, []);

  const tareasFiltradas = state.tasks.filter((t) => {
    if (mostrarSolo === "active") return !t.completed;
    if (mostrarSolo === "completed") return t.completed;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-violet-400">Task Manager</h1>
        <p className="text-gray-400 text-sm">
          Etapa 03b: useReducer + async (pending/fulfilled/rejected)
        </p>

        {/* Estado del fetch — directamente del reducer */}
        {state.status === "loading" && (
          <div className="text-center py-8">
            <div className="inline-block w-6 h-6 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm mt-2">Cargando tareas...</p>
          </div>
        )}

        {state.status === "error" && (
          <div className="bg-red-950 border border-red-800 rounded px-4 py-3">
            <p className="text-red-300 text-sm">Error: {state.error}</p>
            {/* Podríamos despachar FETCH_TASKS_PENDING de nuevo para reintentar */}
            <button
              className="text-red-400 text-xs underline mt-1"
              onClick={() => {
                const controller = new AbortController();
                void cargarTareas(dispatch, controller.signal);
              }}
            >
              Reintentar
            </button>
          </div>
        )}

        {state.status === "success" && (
          <>
            {/* Filtros */}
            <div className="flex gap-2">
              {(["all", "active", "completed"] as const).map((f) => (
                <button
                  key={f}
                  className={`px-3 py-1 rounded text-sm ${
                    mostrarSolo === f
                      ? "bg-violet-600"
                      : "bg-gray-800 hover:bg-gray-700"
                  }`}
                  onClick={() => setMostrarSolo(f)}
                >
                  {f === "all"
                    ? "Todas"
                    : f === "active"
                      ? "Activas"
                      : "Completadas"}
                </button>
              ))}
              <span className="ml-auto text-xs text-gray-500 self-center">
                {state.tasks.filter((t) => !t.completed).length} pendientes
              </span>
            </div>

            {/* Lista */}
            <ul className="space-y-2">
              {tareasFiltradas.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center gap-3 bg-gray-800 rounded px-4 py-3 cursor-pointer hover:bg-gray-700"
                  onClick={() =>
                    dispatch({ type: "TOGGLE_TASK", payload: task.id })
                  }
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                      task.completed
                        ? "bg-violet-600 border-violet-600"
                        : "border-gray-500"
                    }`}
                  />
                  <span
                    className={`text-sm ${
                      task.completed ? "line-through text-gray-500" : ""
                    }`}
                  >
                    {task.title}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* ─ Badge del status actual (para el live coding) ─ */}
        <div className="fixed bottom-4 right-4 bg-gray-800 rounded px-3 py-1 text-xs font-mono">
          status:{" "}
          <span
            className={
              state.status === "loading"
                ? "text-yellow-400"
                : state.status === "success"
                  ? "text-green-400"
                  : state.status === "error"
                    ? "text-red-400"
                    : "text-gray-400"
            }
          >
            {state.status}
          </span>
        </div>
      </div>
    </div>
  );
}
