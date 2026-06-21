"use client";

import { CheckCircle2, Timer, Circle, CircleDot } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { PriorityIcon } from "./priority-icon";
import { AssigneeBadge } from "./assignee-badge";

interface TaskWithProject {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assignee: string;
  label: string | null;
  createdAt: string;
  updatedAt: string;
  projectName: string | null;
  projectColor: string | null;
  projectSlug: string | null;
}

export function AllTasksView({ tasks }: { tasks: TaskWithProject[] }) {
  const activeTasks = tasks.filter((t) => t.status !== "done" && t.status !== "cancelled");
  const doneTasks = tasks.filter((t) => t.status === "done");

  const stats = {
    total: tasks.length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    todo: tasks.filter((t) => t.status === "todo").length,
    done: doneTasks.length,
  };

  return (
    <div className="p-6">
      <h1 className="text-lg font-semibold mb-6">My Tasks</h1>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total", value: stats.total, icon: CircleDot, color: "var(--text-secondary)" },
          { label: "In Progress", value: stats.inProgress, icon: Timer, color: "#F5A623" },
          { label: "Todo", value: stats.todo, icon: Circle, color: "#8B8B93" },
          { label: "Done", value: stats.done, icon: CheckCircle2, color: "#0DA163" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border p-4"
            style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-2 mb-1">
              <stat.icon size={14} style={{ color: stat.color }} />
              <span className="text-xs" style={{ color: "var(--text-tertiary)" }}>{stat.label}</span>
            </div>
            <span className="text-2xl font-semibold">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Active tasks */}
      {activeTasks.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-medium mb-3" style={{ color: "var(--text-secondary)" }}>Active</h2>
          <div className="rounded-lg border overflow-hidden" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
            {activeTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 px-4 py-2.5 border-b last:border-b-0"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <StatusBadge status={task.status} />
                <PriorityIcon priority={task.priority} />
                <span className="flex-1 text-sm truncate">{task.title}</span>
                {task.projectName && (
                  <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    <span className="w-2 h-2 rounded-sm" style={{ background: task.projectColor || "var(--accent)" }} />
                    {task.projectName}
                  </span>
                )}
                <AssigneeBadge assignee={task.assignee} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <div className="text-center py-16" style={{ color: "var(--text-tertiary)" }}>
          <p className="text-sm">No tasks yet. Create a project to get started.</p>
        </div>
      )}
    </div>
  );
}
