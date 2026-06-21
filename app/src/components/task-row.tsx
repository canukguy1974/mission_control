"use client";

import type { Task } from "@/db/schema";
import { StatusSelect } from "./status-badge";
import { PrioritySelect } from "./priority-icon";
import { AssigneeBadge } from "./assignee-badge";

interface TaskRowProps {
  task: Task;
  onUpdate: (task: Task) => void;
  onClick: () => void;
}

export function TaskRow({ task, onUpdate, onClick }: TaskRowProps) {
  const updateField = async (field: string, value: string) => {
    const res = await fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, [field]: value }),
    });
    const updated = await res.json();
    onUpdate(updated);
  };

  return (
    <div
      className="group flex items-center gap-3 px-4 py-2 border-b text-sm cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
      style={{ borderColor: "var(--border-subtle)" }}
      onClick={onClick}
    >
      <div className="w-[120px] shrink-0" onClick={(e) => e.stopPropagation()}>
        <StatusSelect value={task.status} onChange={(v) => updateField("status", v)} />
      </div>
      <div className="w-[40px] shrink-0" onClick={(e) => e.stopPropagation()}>
        <PrioritySelect value={task.priority} onChange={(v) => updateField("priority", v)} />
      </div>
      <div className="flex-1 min-w-0">
        <span className="truncate block" style={{ color: "var(--text-primary)" }}>
          {task.title}
        </span>
      </div>
      <div className="w-[70px] shrink-0">
        <AssigneeBadge assignee={task.assignee} />
      </div>
      <div className="w-[80px] shrink-0 text-xs" style={{ color: "var(--text-tertiary)" }}>
        {new Date(task.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </div>
    </div>
  );
}
