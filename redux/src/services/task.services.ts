import type { Task, TaskAction } from "../types/types";

// Fuera del componente: función que recibe dispatch y maneja el ciclo completo
export async function cargarTareas(dispatch: React.Dispatch<TaskAction>) {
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
