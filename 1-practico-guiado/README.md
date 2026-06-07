# Live Coding — Clase 06

Acá construimos el **Task Manager** en 5 etapas progresivas.
Cada etapa está en su propia carpeta. Empezamos desde `01` y terminamos en `04`.

```
01-con-useState/        ← punto de partida, el dolor
02-con-useReducer/      ← mismo proyecto, refactor a reducer
03-reducer-context/     ← lo hacemos global con Context
03b-reducer-async/      ← el patrón pending/fulfilled/rejected con useReducer
04-con-rtk/             ← migración a Redux Toolkit + createAsyncThunk
```

**Comandos para arrancar cualquiera de las carpetas:**

```bash
cd 04-con-rtk   # (o la que corresponda)
npm install
npm run dev
```

**Lo que vas a ver evolucionar en cada etapa:**

| Etapa | Qué cambia                                                      |
| ----- | --------------------------------------------------------------- |
| 01    | 5 `useState` desacoplados, setters que hay que coordinar a mano |
| 02    | Un solo `useReducer`, acciones con nombre, estado predecible    |
| 03    | El estado es global: `useReducer` + Context + puerta única      |
| 03b   | Fetch real: `PENDING → FULFILLED → REJECTED` en el reducer      |
| 04    | RTK: `createSlice` + `createAsyncThunk`, DevTools, Immer        |
