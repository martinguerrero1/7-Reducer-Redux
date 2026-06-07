import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Filter, Task } from "../../types/types";

type TasksState = {
  tasks: Task[];
  filter: Filter;
};

const initialState: TasksState = {
  tasks: [],
  filter: "all",
};

const taskSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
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

export const { addTask, toggleTask, deleteTask, setFilter, clearCompleted } =
  taskSlice.actions;

export default taskSlice.reducer;
