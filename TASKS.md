# 📋 Tasks — useReducer · Redux Toolkit

> Practicá los conceptos de la clase con estos ejercicios progresivos.  
> Cada tarea indica qué herramienta usar. No uses `useReducer` donde dice RTK, ni RTK donde dice `useReducer`.

---

## KATA 01 — `useReducer`: Formulario de registro

**Concepto:** useReducer para estado de formulario · discriminated union de actions

### Qué construir

Un formulario de registro con los campos: `nombre`, `email`, `password`, `confirmPassword`.

El estado tiene que vivir en **un solo `useReducer`**, no en 4 `useState`.

### Actions que necesitás

```ts
type FormAction =
  | { type: "SET_FIELD"; payload: { field: keyof FormState; value: string } }
  | { type: "SET_ERROR"; payload: { field: keyof FormState; error: string } }
  | { type: "CLEAR_ERRORS" }
  | { type: "RESET" };
```

### Validaciones al hacer submit

- `nombre`: mínimo 2 caracteres
- `email`: tiene que tener `@` y `.`
- `password`: mínimo 6 caracteres
- `confirmPassword`: tiene que ser igual a `password`

Si hay errores → `dispatch({ type: 'SET_ERROR', payload: { field: 'email', error: 'Email inválido' } })`  
Si el submit es válido → mostrar un alert con los datos (o un mensaje en pantalla)

### Criterios de aceptación

- [ ] Un solo `useReducer` para todo el estado del formulario
- [ ] Los errores se muestran debajo de cada campo
- [ ] "Resetear" limpia todos los campos y errores
- [ ] Cero `useState` para los campos del formulario

---

---

## KATA 02 — `useReducer`: Carrito de compras (el clásico, ahora bien)

**Concepto:** Reducer con lógica de negocio · derivados con useMemo

### Qué construir

Reutilizá los productos del `useMemo` de la clase anterior (o hardcodeá 5-6 productos). Construí un carrito **solo con `useReducer`** — sin Context por ahora, todo en un componente.

### State shape

```ts
type CartState = {
  items: { id: number; name: string; price: number; quantity: number }[];
};
```

### Actions

```ts
type CartAction =
  | { type: "ADD_ITEM"; payload: { id: number; name: string; price: number } }
  | { type: "REMOVE_ITEM"; payload: number } // id
  | { type: "INCREMENT"; payload: number } // id
  | { type: "DECREMENT"; payload: number } // id — si quantity llega a 0, elimina el item
  | { type: "CLEAR_CART" };
```

### Valores derivados con `useMemo`

```ts
const totalItems = useMemo(...)   // suma de quantities
const totalPrice = useMemo(...)   // suma de price * quantity
```

### Criterios de aceptación

- [ ] Agregar el mismo producto dos veces incrementa la cantidad, no duplica
- [ ] Decrementar a 0 elimina el item del carrito
- [ ] `totalItems` y `totalPrice` están en `useMemo`, no en el estado
- [ ] El reducer es una función pura exportada y testeable por separado

---

---

## KATA 03 — RTK: Contador con historial

**Concepto:** createSlice · useSelector granular · Redux DevTools

### Qué construir

Un contador con operaciones y la posibilidad de ver el **historial de los últimos 5 valores**.

### Slice

```ts
type CounterState = {
  value: number;
  history: number[]; // los últimos 5 valores antes del actual
  step: number; // cuánto suma/resta cada operación
};
```

### Reducers del slice

- `increment` — suma `step` al valor
- `decrement` — resta `step` al valor
- `reset` — vuelve a 0, limpia el historial
- `setStep(payload: number)` — cambia el step
- `undo` — vuelve al último valor del historial (y lo saca del array)

### Criterios de aceptación

- [ ] El slice está en `features/counter/counterSlice.ts`
- [ ] El `Provider` con el store está en `main.tsx` (o envolviendo `App`)
- [ ] `useSelector` se usa de forma **granular**: el componente que muestra el `step` no re-renderiza cuando cambia el `value`
- [ ] Redux DevTools muestra el historial de acciones (`counter/increment`, `counter/undo`, etc.)
- [ ] `undo` está deshabilitado cuando el historial está vacío

---

---

## PROYECTO — RTK: Gestor de notas con categorías

**Concepto:** RTK con múltiples slices · useSelector compuesto · filtros

### Qué construir

Una mini-app de notas estilo Notion-lite. Tiene notas y categorías.

### Dos slices

**`notesSlice`:**

```ts
type Note = {
  id: number;
  title: string;
  content: string;
  categoryId: number | null;
  pinned: boolean;
  createdAt: number;
};
```

Reducers: `addNote`, `updateNote`, `deleteNote`, `togglePin`, `setCategory`

**`categoriesSlice`:**

```ts
type Category = {
  id: number;
  name: string;
  color: string; // color hex o nombre de clase Tailwind
};
```

Reducers: `addCategory`, `deleteCategory`

### UI

- **Panel izquierdo:** lista de categorías + botón para crear categoría + opción "Todas"
- **Panel principal:** lista de notas filtradas por la categoría seleccionada
  - Las notas pinneadas aparecen primero (`useMemo` para ordenar)
  - Botón de crear nota
- **Al hacer click en una nota:** formulario de edición inline

### `useSelector` con lógica derivada

```ts
// En el componente de la lista de notas:
const notasFiltradas = useAppSelector((state) => {
  const notas = state.notes.notes;
  const categoriaActiva = state.notes.categoriaActiva; // podés guardarlo en el slice o en estado local
  const filtradas = categoriaActiva
    ? notas.filter((n) => n.categoryId === categoriaActiva)
    : notas;
  return [...filtradas].sort((a, b) => Number(b.pinned) - Number(a.pinned));
});
```

### Criterios de aceptación

- [ ] Dos slices independientes en `features/notes/` y `features/categories/`
- [ ] `configureStore` combina ambos reducers
- [ ] Crear, editar y eliminar notas funciona
- [ ] Filtrar por categoría funciona
- [ ] Las notas pinneadas siempre aparecen primero
- [ ] Eliminar una categoría → las notas de esa categoría quedan con `categoryId: null`
- [ ] Redux DevTools muestra las acciones de ambos slices con sus prefijos (`notes/addNote`, `categories/deleteCategory`)

---

## 📋 Checklist de entrega

- [ ] Cero `any`
- [ ] Cero lógica de estado en el JSX (todo en slices o reducers)
- [ ] Redux DevTools instalado y verificado con una captura
- [ ] `npm run build` sin errores
- [ ] Commits convencionales (`feat:`, `refactor:`)
