import { TASK_ACTION_TYPES } from "../constants/typsStore";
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
  | {
      type: typeof TASK_ACTION_TYPES.ADD_TASK;
      payload: { title: string; priority: Task["priority"] };
    }
  | { type: typeof TASK_ACTION_TYPES.TOGGLE_TASK; payload: { id: number } }
  | { type: typeof TASK_ACTION_TYPES.DELETE_TASK; payload: { id: number } }
  | { type: typeof TASK_ACTION_TYPES.SET_FILTER; payload: { filter: Filter } }
  | { type: typeof TASK_ACTION_TYPES.CLEAR_COMPLETED };
