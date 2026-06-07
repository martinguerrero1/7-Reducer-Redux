import { TASK_ACTION_TYPES } from "../constants/typsStore";
import type { TaskAction, TaskState } from "../types/types";

export const initialState: TaskState = {
  tasks: [],
  filter: "all",
};

export function taskReducer(state: TaskState, action: TaskAction) {
  switch (action.type) {
    case TASK_ACTION_TYPES.ADD_TASK:
      return {
        ...state,
        task: [
          ...state.tasks,
          {
            id: Date.now(),
            title: action.payload.title,
            priority: action.payload.priority,
            completed: false,
          },
        ],
      };

    case TASK_ACTION_TYPES.TOGGLE_TASK:
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.payload.id // TS sabe que payload tiene id
            ? { ...task, completed: !task.completed }
            : task,
        ),
      };

    case TASK_ACTION_TYPES.DELETE_TASK:
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== action.payload.id),
      };

    case TASK_ACTION_TYPES.SET_FILTER:
      return { ...state, filter: action.payload.filter };

    case TASK_ACTION_TYPES.CLEAR_COMPLETED:
      return { ...state, tasks: state.tasks.filter((task) => !task.completed) };

    default:
      return state;
  }
}
