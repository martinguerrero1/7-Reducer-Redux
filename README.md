# 🔁 Semana 4 — useReducer · Redux Toolkit

> **Módulo 2 · Full Stack Developer** — React · TypeScript · TailwindCSS  
> Duración: 1 día intensivo · **Teoría integrada con live coding.**

---

## 🎯 Objetivo de la clase

Entender el patrón reducer, aplicarlo con `useReducer`, y ver cómo Redux Toolkit lo lleva a escala.

Al terminar, tenés que poder:

1. Explicar qué es un **reducer** y por qué es mejor que múltiples `useState` relacionados.
2. Tipar actions en TypeScript con **discriminated unions**.
3. Combinar `useReducer` + Context para construir estado global **sin librerías**.
4. Migrar ese mismo estado a **Redux Toolkit** y entender qué problema resuelve.
5. Usar **Redux DevTools** para inspeccionar y depurar el estado en tiempo real.

> ⚠️ **Regla de hoy:** todo lo que hagamos con `useReducer` + Context va a parecer trabajo extra. Eso es intencional. Semana siguiente usamos Zustand y van a entender exactamente por qué existe.

---

# 📚 PARTE TEÓRICA

---

## 1. useReducer — cuando useState se queda corto

### El problema

Cuando el estado de un componente tiene múltiples variables **relacionadas entre sí**, `useState` empieza a doler. El problema no es la cantidad de variables, es que las transiciones de estado se dispersan por el componente sin un contrato claro.

```tsx
// ❌ Antes: 5 useState para una sola "cosa" conceptual
function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const addTask = (title: string) => {
    setTasks((prev) => [...prev, { id: Date.now(), title, completed: false }]);
    setEditingId(null); // ← side effect: resetea otra variable
    setError(null); // ← side effect: resetea otra variable
    // Cada acción toca múltiples setters → es difícil seguir qué cambia qué
  };
}
```

Tres señales de que `useState` ya no alcanza:

1. **Una acción toca más de un setter** — `setLoading(false)` y `setError(null)` y `setData(result)` siempre van juntos.
2. **El estado nuevo depende del anterior en formas complejas** — `setTasks(prev => prev.map(t => t.id === id ? {...t, completed: !t.completed} : t))`.
3. **Querés testear las transiciones de estado sin montar el componente.**

---

### La función reducer

Un reducer es una **función pura** que recibe el estado actual y una acción, y devuelve el estado nuevo.

```
(estado, acción) → nuevo estado
```

- **Pura**: sin side effects. No fetchea, no llama a APIs, no muta el estado directamente.
- **Predecible**: mismas entradas → siempre el mismo resultado.
- **Testeable**: es solo una función. No necesitás React para testearla.

```ts
// El reducer más simple
function contador(
  state: number,
  action: { type: "incrementar" | "decrementar" },
): number {
  switch (action.type) {
    case "incrementar":
      return state + 1;
    case "decrementar":
      return state - 1;
    default:
      return state; // ← siempre un default
  }
}
```

---

### La API de useReducer

```ts
const [state, dispatch] = useReducer(reducer, initialState);
```

- `state` → el valor actual del estado
- `dispatch` → función para enviar acciones al reducer
- `reducer` → la función pura `(state, action) => newState`
- `initialState` → el valor inicial

```tsx
import { useReducer } from "react";

function Contador() {
  const [count, dispatch] = useReducer(
    (state: number, action: { type: "inc" | "dec" }) => {
      switch (action.type) {
        case "inc":
          return state + 1;
        case "dec":
          return state - 1;
        default:
          return state;
      }
    },
    0, // valor inicial
  );

  return (
    <div>
      <p>{count}</p>
      <button onClick={() => dispatch({ type: "inc" })}>+</button>
      <button onClick={() => dispatch({ type: "dec" })}>-</button>
    </div>
  );
}
```

---

### Tipar actions con discriminated union

Esto es lo que hace que TypeScript brille con reducers. Cada `type` de acción habilita un `payload` diferente.

```ts
// types.ts

export type Task = {
  id: number;
  title: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
};

export type Filter = "all" | "active" | "completed";

export type TaskState = {
  tasks: Task[];
  filter: Filter;
};

// Discriminated union: cada case tiene su propio shape
export type TaskAction =
  | { type: "ADD_TASK"; payload: { title: string; priority: Task["priority"] } }
  | { type: "TOGGLE_TASK"; payload: { id: number } }
  | { type: "DELETE_TASK"; payload: { id: number } }
  | { type: "SET_FILTER"; payload: { filter: Filter } }
  | { type: "CLEAR_COMPLETED" };
```

```ts
// taskReducer.ts
import type { TaskState, TaskAction } from "./types";

export const initialState: TaskState = {
  tasks: [],
  filter: "all",
};

export function taskReducer(state: TaskState, action: TaskAction): TaskState {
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
        tasks: state.tasks.map((task) =>
          task.id === action.payload.id // TS sabe que payload tiene id
            ? { ...task, completed: !task.completed }
            : task,
        ),
      };

    case "DELETE_TASK":
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== action.payload.id),
      };

    case "SET_FILTER":
      return { ...state, filter: action.payload.filter };

    case "CLEAR_COMPLETED":
      return { ...state, tasks: state.tasks.filter((task) => !task.completed) };

    default:
      return state;
    // Si agregás un 6° action type y no lo cubrís acá, TS marca error
  }
}
```

> 💡 **La ventaja del discriminated union:** cuando estás en el `case 'ADD_TASK'`, TypeScript sabe exactamente qué tiene `action.payload`. No necesitás castear nada. Si intentás acceder a `action.payload.filter` dentro de ese case, TS te frena. Eso elimina una clase entera de bugs.

---

### useReducer vs useState — cuándo usar cuál

| Situación                                                  | Recomendación |
| ---------------------------------------------------------- | ------------- |
| 1-2 valores de UI simples (booleano, string)               | `useState`    |
| Un objeto con 2-3 propiedades independientes               | `useState`    |
| Estado con varias propiedades que se actualizan juntas     | `useReducer`  |
| Lógica de transición compleja (condicional, varios campos) | `useReducer`  |
| Querés testear las transiciones sin montar el componente   | `useReducer`  |
| El estado va a ser global (combinado con Context o Redux)  | `useReducer`  |

> ⚠️ **Trampa:** no uses `useReducer` solo porque parece más "profesional". Si tenés un toggle, `useState(false)` es perfectamente correcto.

---

## 2. El patrón async en reducers — pending · fulfilled · rejected

### El problema de coordinar 3 useState con un fetch

Esto ya lo vieron en la clase de custom hooks, pero lo resolvieron extrayendo la lógica a un hook. Acá vamos a verlo desde la perspectiva del reducer: ¿cómo se modela una operación asíncrona como una secuencia de acciones?

```tsx
// ❌ Con useState: los 3 setters siempre van juntos, pero nada lo garantiza
const [tasks, setTasks] = useState([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

// Si alguien llama setLoading(false) sin llamar setError(null), el estado queda inconsistente
// No hay contrato que lo impida
```

### El patrón: 3 actions para 1 operación async

Cada operación asíncrona tiene exactamente tres momentos. Cada momento es una action:

```
FETCH_TASKS_PENDING    → empieza el fetch   → loading: true, error: null
FETCH_TASKS_FULFILLED  → el fetch tuvo éxito → loading: false, data: resultado
FETCH_TASKS_REJECTED   → el fetch falló      → loading: false, error: mensaje
```

Esta nomenclatura (pending / fulfilled / rejected) viene de las Promises de JavaScript y la adoptó Redux como convención. La van a ver en **todos** los proyectos con Redux.

### Estado y actions tipados

```ts
type Task = {
  id: number;
  title: string;
  completed: boolean;
};

type TaskState = {
  tasks: Task[];
  status: "idle" | "loading" | "success" | "error"; // discriminated union del estado async
  error: string | null;
};

type TaskAction =
  | { type: "FETCH_TASKS_PENDING" }
  | { type: "FETCH_TASKS_FULFILLED"; payload: Task[] }
  | { type: "FETCH_TASKS_REJECTED"; payload: string }
  | { type: "ADD_TASK"; payload: { title: string } }
  | { type: "TOGGLE_TASK"; payload: number }
  | { type: "DELETE_TASK"; payload: number };
```

### El reducer con los 3 estados

```ts
const initialState: TaskState = {
  tasks: [],
  status: "idle",
  error: null,
};

function taskReducer(state: TaskState, action: TaskAction): TaskState {
  switch (action.type) {
    // ── Operación async ──────────────────────────────────────────────────────
    case "FETCH_TASKS_PENDING":
      return {
        ...state,
        status: "loading",
        error: null, // limpiamos cualquier error anterior
      };

    case "FETCH_TASKS_FULFILLED":
      return {
        ...state,
        status: "success",
        tasks: action.payload,
        error: null,
      };

    case "FETCH_TASKS_REJECTED":
      return {
        ...state,
        status: "error",
        error: action.payload, // TS sabe que payload es string acá
      };

    // ── Operaciones síncronas ────────────────────────────────────────────────
    case "ADD_TASK":
      return {
        ...state,
        tasks: [
          ...state.tasks,
          { id: Date.now(), title: action.payload.title, completed: false },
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

    default:
      return state;
  }
}
```

### ¿Cómo se disparan las 3 actions?

El reducer es síncrono — no puede hacer fetches. El fetch ocurre **fuera** del reducer, en un efecto o en una función, y cada momento del ciclo async despacha la action correspondiente.

```ts
// Fuera del componente: función que recibe dispatch y maneja el ciclo completo
async function cargarTareas(dispatch: React.Dispatch<TaskAction>) {
  dispatch({ type: "FETCH_TASKS_PENDING" });

  try {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/todos?_limit=10",
    );
    if (!response.ok) throw new Error("No se pudieron cargar las tareas");
    const data: Task[] = await response.json();
    dispatch({ type: "FETCH_TASKS_FULFILLED", payload: data });
  } catch (error) {
    dispatch({
      type: "FETCH_TASKS_REJECTED",
      payload: error instanceof Error ? error.message : "Error desconocido",
    });
  }
}

// En el componente:
const [state, dispatch] = useReducer(taskReducer, initialState);

useEffect(() => {
  void cargarTareas(dispatch);
}, []);
```

### Consumir los estados en el componente

```tsx
function TasksPage() {
  const [state, dispatch] = useReducer(taskReducer, initialState);

  useEffect(() => {
    void cargarTareas(dispatch);
  }, []);

  // Los 4 estados son explícitos y exhaustivos
  if (state.status === "idle") return null;
  if (state.status === "loading") return <p>Cargando tareas...</p>;
  if (state.status === "error") return <p>Error: {state.error}</p>;

  // TS sabe que acá status === 'success' y que state.tasks existe y es Task[]
  return (
    <ul>
      {state.tasks.map((task) => (
        <li key={task.id}>
          <span
            style={{ textDecoration: task.completed ? "line-through" : "none" }}
          >
            {task.title}
          </span>
          <button
            onClick={() => dispatch({ type: "TOGGLE_TASK", payload: task.id })}
          >
            ✓
          </button>
        </li>
      ))}
    </ul>
  );
}
```

### Lo que vas a ver en Redux DevTools

Cuando hagamos esto con RTK, cada uno de estos dispatches aparece en DevTools como una acción separada, con su timestamp y el diff del estado:

```
[tasks/fetchTasks/pending]    → status: 'idle' → 'loading'
[tasks/fetchTasks/fulfilled]  → status: 'loading' → 'success', tasks: [] → [10 items]
```

Si hay un bug en producción y alguien te manda la sesión exportada de DevTools, podés ver exactamente qué acción disparó el problema. Eso es imposible con `useState`.

> 💡 **La conexión con lo que ya saben:** en la clase de custom hooks construyeron `useProductos` con un discriminated union `EstadoAsync<T>` (`idle | loading | success | error`). Ese patrón ES exactamente esto, solo que encapsulado en un hook en vez de expuesto como reducer + dispatch. Misma idea, distinta herramienta.

---

## 3. useReducer + Context — Redux manual

### Combinando lo que ya saben

`useReducer` te da el estado y `dispatch`. `Context` lo distribuye por el árbol. Juntos forman lo que conceptualmente es Redux.

```tsx
// TaskContext.tsx
import {
  createContext,
  useReducer,
  useMemo,
  useContext,
  type ReactNode,
} from "react";
import { taskReducer, initialState } from "./taskReducer";
import type { TaskState, TaskAction } from "./types";

type TaskContextValue = {
  state: TaskState;
  dispatch: React.Dispatch<TaskAction>;
};

const TaskContext = createContext<TaskContextValue | undefined>(undefined);

export function TaskProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(taskReducer, initialState);

  // Memoizamos para no re-renderizar todo el árbol en cada dispatch
  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTask() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error("useTask debe usarse dentro de TaskProvider");
  return ctx;
}
```

```tsx
// Uso en componente: limpio y sin lógica de estado
function AddTaskForm() {
  const { dispatch } = useTask();
  const [title, setTitle] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    dispatch({ type: "ADD_TASK", payload: { title, priority: "medium" } });
    setTitle("");
  };

  return (
    <form onSubmit={handleSubmit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} />
      <button type="submit">Agregar</button>
    </form>
  );
}

function TaskList() {
  const { state, dispatch } = useTask();

  return (
    <ul>
      {state.tasks.map((task) => (
        <li key={task.id}>
          <span
            style={{ textDecoration: task.completed ? "line-through" : "none" }}
          >
            {task.title}
          </span>
          <button
            onClick={() =>
              dispatch({ type: "TOGGLE_TASK", payload: { id: task.id } })
            }
          >
            ✓
          </button>
          <button
            onClick={() =>
              dispatch({ type: "DELETE_TASK", payload: { id: task.id } })
            }
          >
            🗑
          </button>
        </li>
      ))}
    </ul>
  );
}
```

---

### El problema que esto no resuelve

Esto funciona. Pero tiene dos limitaciones que se hacen evidentes en proyectos grandes:

**1. No hay DevTools.**  
Con `useState` y `useReducer` + Context, si algo se rompe en el estado, no podés ver el historial de acciones. Tenés que agregar `console.log` en el reducer y rezar.

**2. Performance con contextos múltiples.**  
Si tenés `AuthContext`, `TaskContext`, `UIContext`... cada vez que cualquiera de ellos actualiza, todos los consumidores re-renderizan aunque sus datos no cambiaron. Gestionar eso a mano (con `useMemo` en cada provider) es tedioso y propenso a errores.

**3. El boilerplate escala mal.**  
Más features = más archivos de tipos, más reducers, más contextos, más providers anidados en `main.tsx`.

Eso es exactamente lo que Redux Toolkit resuelve.

---

## 3. Redux Toolkit

### Qué es Redux

Redux es un **contenedor de estado global predecible**. El estado de toda la app vive en un único objeto llamado **store**. Los componentes no mutan el estado directamente: despachan acciones, y un reducer transforma el estado.

No es magia: es exactamente el patrón `useReducer` + Context que acabamos de ver, pero con una arquitectura más robusta, DevTools integrado, y mucho menos boilerplate.

```
Vista (componente)  →  dispatch(action)  →  reducer  →  nuevo estado  →  Vista se actualiza
```

### Por qué no se usa Redux "vanilla"

Redux puro obliga a:

- Escribir action type constants a mano
- Escribir action creators a mano
- Escribir reducers sin mutación directa (siempre `{...state, ...}`)
- Configurar el store manualmente
- Lidiar con el middleware para async

Son 5 archivos para hacer lo que en `useReducer` son 2. **Redux Toolkit (RTK)** es la forma oficial y moderna de usar Redux que elimina todo ese boilerplate.

```bash
npm install @reduxjs/toolkit react-redux
```

---

### createSlice — el corazón de RTK

Un "slice" es un pedazo del estado global con sus propios reducers y actions agrupados.

```ts
// features/tasks/tasksSlice.ts
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Task, Filter } from "../../types";

type TasksState = {
  tasks: Task[];
  filter: Filter;
};

const initialState: TasksState = {
  tasks: [],
  filter: "all",
};

const tasksSlice = createSlice({
  name: "tasks", // prefijo para las actions: 'tasks/addTask'
  initialState,
  reducers: {
    // ✨ RTK usa Immer internamente: podés "mutar" el estado directamente
    // (Immer convierte la mutación en una operación inmutable por abajo)
    addTask: (
      state,
      action: PayloadAction<{ title: string; priority: Task["priority"] }>,
    ) => {
      state.tasks.push({
        id: Date.now(),
        title: action.payload.title,
        priority: action.payload.priority,
        completed: false,
      });
    },

    toggleTask: (state, action: PayloadAction<number>) => {
      const task = state.tasks.find((t) => t.id === action.payload);
      if (task) task.completed = !task.completed; // ← mutación directa gracias a Immer
    },

    deleteTask: (state, action: PayloadAction<number>) => {
      state.tasks = state.tasks.filter((t) => t.id !== action.payload);
    },

    setFilter: (state, action: PayloadAction<Filter>) => {
      state.filter = action.payload;
    },

    clearCompleted: (state) => {
      state.tasks = state.tasks.filter((t) => !t.completed);
    },
  },
});

// RTK genera las action creators automáticamente
export const { addTask, toggleTask, deleteTask, setFilter, clearCompleted } =
  tasksSlice.actions;

// El reducer se exporta para el store
export default tasksSlice.reducer;
```

> 💡 **¿Qué es Immer?** RTK incluye [Immer](https://immerjs.github.io/immer/) internamente. Te deja escribir código que "parece" que muta el estado (`task.completed = true`) pero en realidad produce un objeto nuevo. Menos `{...spread}`, mismo resultado inmutable.

---

### configureStore — el store global

```ts
// store/index.ts
import { configureStore } from "@reduxjs/toolkit";
import tasksReducer from "../features/tasks/tasksSlice";
import authReducer from "../features/auth/authSlice"; // podés combinar múltiples slices

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,
    auth: authReducer,
  },
  // Redux DevTools se activa automáticamente en desarrollo
});

// Tipos inferidos del store — necesarios para useSelector y useDispatch tipados
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

---

### react-redux — conectar el store a React

**En `main.tsx`:** el `Provider` de react-redux envuelve la app, igual que los Context providers.

```tsx
// main.tsx
import { Provider } from "react-redux";
import { store } from "./store";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
);
```

**`useSelector`** — leer del store:

```ts
import { useSelector } from "react-redux";
import type { RootState } from "../../store";

// Dentro del componente:
const tasks = useSelector((state: RootState) => state.tasks.tasks);
const filter = useSelector((state: RootState) => state.tasks.filter);
```

**`useDispatch`** — despachar acciones:

```ts
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../../store";
import { addTask, toggleTask, deleteTask } from "./tasksSlice";

// Dentro del componente:
const dispatch = useDispatch<AppDispatch>();

// Despachar acciones (las action creators las generó RTK automáticamente)
dispatch(addTask({ title: "Nueva tarea", priority: "high" }));
dispatch(toggleTask(42));
dispatch(deleteTask(42));
```

---

### Hooks tipados — evitar repetir el tipo en cada componente

En vez de tipar `useSelector` y `useDispatch` en cada componente, se crean hooks tipados una vez:

```ts
// store/hooks.ts
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from ".";

// Hooks tipados: usarlos en lugar de los genéricos
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector = <T>(selector: (state: RootState) => T) =>
  useSelector(selector);
```

```tsx
// Componente: sin importar tipos del store
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { toggleTask } from "./tasksSlice";

function TaskList() {
  const tasks = useAppSelector((state) => state.tasks.tasks);
  const dispatch = useAppDispatch();

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id} onClick={() => dispatch(toggleTask(task.id))}>
          {task.title}
        </li>
      ))}
    </ul>
  );
}
```

---

## 4. Comparación cara a cara — los 3 enfoques

Ver el mismo feature implementado de las dos formas:

### Agregar una tarea

```ts
// Con useReducer + Context
dispatch({
  type: "ADD_TASK",
  payload: { title: "Comprar leche", priority: "low" },
});

// Con RTK
dispatch(addTask({ title: "Comprar leche", priority: "low" }));
// addTask es una función generada por RTK, no una string manual
```

### Leer estado

```ts
// Con useReducer + Context
const { state } = useTask();
const tasks = state.tasks;

// Con RTK
const tasks = useAppSelector((state) => state.tasks.tasks);
// Ventaja: podés seleccionar exactamente lo que necesitás.
// El componente solo re-renderiza si ESA parte del estado cambia.
```

### Manejo de operaciones async

```ts
// useState: 3 setters sueltos, sin contrato
setLoading(true);
setError(null);
// ... fetch ...
setData(result);
setLoading(false);

// useReducer: 3 actions explícitas, el reducer garantiza consistencia
dispatch({ type: "FETCH_TASKS_PENDING" });
// ... fetch ...
dispatch({ type: "FETCH_TASKS_FULFILLED", payload: result });
// o si falla:
dispatch({ type: "FETCH_TASKS_REJECTED", payload: "mensaje de error" });

// RTK con createAsyncThunk: despacha las 3 actions automáticamente
dispatch(fetchTasks());
// → genera tasks/fetchTasks/pending, tasks/fetchTasks/fulfilled, tasks/fetchTasks/rejected
```

### Diferencias clave

|                                    | useState          | useReducer + Context          | Redux Toolkit                        |
| ---------------------------------- | ----------------- | ----------------------------- | ------------------------------------ |
| Setup inicial                      | Nulo              | Bajo                          | Medio                                |
| Boilerplate por feature            | Bajo              | Medio                         | Bajo (createSlice genera todo)       |
| DevTools                           | ❌                | ❌                            | ✅ Redux DevTools                    |
| Async (pending/fulfilled/rejected) | 3 setters sueltos | 3 actions tipadas, reducer    | `createAsyncThunk` automático        |
| Consistencia del estado async      | ❌ Manual         | ✅ El reducer lo garantiza    | ✅ extraReducers lo garantiza        |
| Performance granular               | N/A               | Manual (useMemo en providers) | Automática (useSelector es granular) |
| Mutación en reducers               | N/A               | ❌ Hay que hacer spread       | ✅ Immer permite mutación directa    |
| Escala a proyectos grandes         | ❌                | Difícil                       | Bien                                 |
| Proyectos que lo usan              | Todos             | Apps chicas/medianas          | Empresas, proyectos grandes, legacy  |

---

## 5. `createAsyncThunk` — el patrón async en RTK

### El mismo patrón, sin el boilerplate

En `useReducer` escribimos las 3 actions a mano (`PENDING`, `FULFILLED`, `REJECTED`) y una función que las despachaba en el orden correcto. RTK automatiza eso con `createAsyncThunk`.

```ts
// features/tasks/tasksSlice.ts
import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { Task } from "../../types";

// 1. Definís el thunk fuera del slice
//    Primer argumento: nombre de la action (va a generar fetchTasks/pending, etc.)
//    Segundo argumento: la función async que hace el trabajo
export const fetchTasks = createAsyncThunk(
  "tasks/fetchTasks",
  async (_, { rejectWithValue }) => {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/todos?_limit=10",
    );
    if (!response.ok) {
      // rejectWithValue envía el payload a la action 'rejected'
      return rejectWithValue("No se pudieron cargar las tareas");
    }
    const data: Task[] = await response.json();
    return data; // esto llega como action.payload en 'fulfilled'
  },
);

type TasksState = {
  tasks: Task[];
  status: "idle" | "loading" | "success" | "error";
  error: string | null;
};

const tasksSlice = createSlice({
  name: "tasks",
  initialState: { tasks: [], status: "idle", error: null } as TasksState,
  reducers: {
    // acciones síncronas igual que antes
    toggleTask: (state, action: PayloadAction<number>) => {
      const task = state.tasks.find((t) => t.id === action.payload);
      if (task) task.completed = !task.completed;
    },
  },
  // 2. extraReducers maneja las 3 actions que genera createAsyncThunk automáticamente
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.status = "success";
        state.tasks = action.payload; // TS infiere el tipo de payload del return del thunk
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = "error";
        state.error = action.payload as string; // viene del rejectWithValue
      });
  },
});

export const { toggleTask } = tasksSlice.actions;
export default tasksSlice.reducer;
```

### Usar el thunk en el componente

```tsx
function TasksPage() {
  const dispatch = useAppDispatch();
  const { tasks, status, error } = useAppSelector((state) => state.tasks);

  useEffect(() => {
    // dispatch acepta thunks gracias a redux-thunk (incluido en RTK por defecto)
    void dispatch(fetchTasks());
  }, [dispatch]);

  if (status === "idle" || status === "loading") return <p>Cargando...</p>;
  if (status === "error") return <p>Error: {error}</p>;

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id} onClick={() => dispatch(toggleTask(task.id))}>
          {task.title}
        </li>
      ))}
    </ul>
  );
}
```

### Lo que se ve en DevTools ahora

```
[tasks/fetchTasks/pending]    payload: undefined
[tasks/fetchTasks/fulfilled]  payload: [10 tasks]
```

> 💡 **`extraReducers` vs `reducers`:** `reducers` es para acciones que el slice genera él mismo. `extraReducers` es para reaccionar a acciones que vienen de afuera — como las que genera `createAsyncThunk`, o acciones de otro slice.

---

## 6. Redux DevTools

Instalá la extensión en el browser: [Redux DevTools Extension](https://chromewebstore.google.com/detail/redux-devtools/lmhkpmbekcpmknklioeibfkpmmfibljd)

Qué te da:

- **Historial de acciones**: ves cada `dispatch` con su tipo y payload
- **State diff**: qué cambió en el estado con cada acción
- **Time travel**: podés "volver atrás" en el historial de acciones y ver cómo estaba el estado en cada momento
- **Import/Export**: exportar el estado actual para reproducir un bug exacto

```
[tasks/addTask] → state.tasks.length: 0 → 1
[tasks/toggleTask] → state.tasks[0].completed: false → true
[tasks/setFilter] → state.filter: 'all' → 'active'
```

> 💡 Esto es lo que hace imposible volver a `console.log` en el reducer una vez que lo usás.

---

## 7. Estructura de carpetas con RTK

RTK favorece la arquitectura **feature-based**. Cada feature tiene su propio slice.

```
src/
├── store/
│   ├── index.ts          ← configureStore + tipos RootState / AppDispatch
│   └── hooks.ts          ← useAppDispatch, useAppSelector
├── features/
│   ├── tasks/
│   │   ├── tasksSlice.ts      ← createSlice: state, reducers, actions
│   │   ├── TaskList.tsx
│   │   ├── AddTaskForm.tsx
│   │   └── FilterBar.tsx
│   └── auth/
│       ├── authSlice.ts
│       └── LoginForm.tsx
└── types/
    └── index.ts
```

> ✅ Esta estructura te la va a pedir cualquier empresa que use RTK. Si llegás a una entrevista técnica con esto armado, ya sabés más que muchos seniors que "saben usar Redux" pero no saben dónde poner los archivos.

---

## 📋 Checklist de salida

- [ ] Puedo explicar qué es un reducer con mis palabras, sin código.
- [ ] Sé tipar un union de actions con `PayloadAction<T>` y discriminated unions.
- [ ] Entiendo por qué una operación async genera **3 actions** (pending/fulfilled/rejected) y no 1.
- [ ] Puedo escribir el patrón async a mano con `useReducer` antes de usar `createAsyncThunk`.
- [ ] Entiendo por qué `createSlice` genera las action creators automáticamente.
- [ ] Sé la diferencia entre `useSelector` (leer) y `useDispatch` (escribir).
- [ ] Sé la diferencia entre `reducers` y `extraReducers` en un slice.
- [ ] Tengo los hooks tipados (`useAppSelector`, `useAppDispatch`) y sé por qué existen.
- [ ] Redux DevTools está instalado y puedo ver el historial de acciones con `tasks/fetchTasks/pending` y `fulfilled`.
- [ ] Puedo explicar cuándo usaría `useReducer` + Context vs RTK.
