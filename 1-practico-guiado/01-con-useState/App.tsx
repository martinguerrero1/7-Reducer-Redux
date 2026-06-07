// ETAPA 01 — Task Manager con useState
// El objetivo de esta etapa es SENTIR el dolor.
// Observá cuántos setters hay que coordinar en una sola acción.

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

// ─── Componente principal ─────────────────────────────────────────────────────

export default function App() {
  // ⚠️ 5 useState relacionados entre sí — difícil de razonar
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [inputValue, setInputValue] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [editingId, setEditingId] = useState<number | null>(null);

  // ⚠️ Cada acción toca múltiples setters — fácil olvidar uno
  const addTask = () => {
    if (!inputValue.trim()) return;
    setTasks((prev) => [
      ...prev,
      { id: Date.now(), title: inputValue.trim(), completed: false, priority },
    ]);
    setInputValue(""); // resetea input
    setPriority("medium"); // resetea prioridad
    setEditingId(null); // cancela edición si había una — ¿por qué? ¿se te iba a olvidar?
  };

  const toggleTask = (id: number) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  };

  const deleteTask = (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
    // ¿Deberíamos también resetear el filter? ¿Y el editingId?
    // Con useState es tu problema recordarlo.
  };

  // Filtrado en el render — mezclado con el JSX
  const filteredTasks = tasks.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-violet-400">Task Manager</h1>
        <p className="text-gray-400 text-sm">
          Etapa 01: useState — {tasks.length} tareas, {activeCount} pendientes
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
                filter === f ? "bg-violet-600" : "bg-gray-800 hover:bg-gray-700"
              }`}
              onClick={() => setFilter(f)}
            >
              {f === "all"
                ? "Todas"
                : f === "active"
                  ? "Activas"
                  : "Completadas"}
            </button>
          ))}
          {tasks.some((t) => t.completed) && (
            <button
              className="ml-auto px-3 py-1 rounded text-sm bg-red-900 hover:bg-red-800 text-red-300"
              onClick={clearCompleted}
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
                onClick={() => toggleTask(task.id)}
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
                onClick={() => deleteTask(task.id)}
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
