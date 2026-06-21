"use client";

import { useEffect, useState } from "react";
import { Plus, Settings2 } from "lucide-react";
import type { Task, Project } from "@/db/schema";
import { TaskRow } from "./task-row";
import { TaskModal } from "./task-modal";
import { ProjectModal } from "./project-modal";
import { GitStatusBar } from "./git-status-bar";
import { ProjectBrief } from "./project-brief";
import { useRouter } from "next/navigation";

interface TaskListProps {
  project: Project;
}

export function TaskList({ project }: TaskListProps) {
  const router = useRouter();
  const [projectState, setProjectState] = useState(project);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();

  useEffect(() => {
    setProjectState(project);
  }, [project]);

  const fetchTasks = async () => {
    const res = await fetch(`/api/tasks?projectId=${project.id}`);
    const data = await res.json();
    setTasks(data);
  };

  useEffect(() => {
    fetchTasks();
  }, [project.id]);

  const handleUpdate = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/tasks?id=${id}`, { method: "DELETE" });
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // Group by status
  const groups = [
    { key: "in_progress", label: "In Progress" },
    { key: "todo", label: "Todo" },
    { key: "backlog", label: "Backlog" },
    { key: "done", label: "Done" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div>
      {/* Header */}
      <div className="px-6 py-4 border-b space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-sm" style={{ background: projectState.color }} />
            <h1 className="text-base font-semibold">{projectState.name}</h1>
            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--bg-tertiary)", color: "var(--text-tertiary)" }}>
              {tasks.length}
            </span>
            <button
              onClick={() => setShowEditProjectModal(true)}
              className="p-1 rounded text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)] transition-colors"
              title="Edit Project"
            >
              <Settings2 size={14} />
            </button>
          </div>
          <button
            onClick={() => {
              setEditingTask(undefined);
              setShowModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md font-medium text-white"
            style={{ background: "var(--accent)" }}
          >
            <Plus size={14} />
            New Task
          </button>
        </div>
        
        {projectState.description && (
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)", maxWidth: "800px" }}>
            {projectState.description}
          </p>
        )}

        <GitStatusBar projectId={projectState.id} />
      </div>

      <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <ProjectBrief
          project={projectState}
          onProjectUpdate={(updates) => setProjectState((prev) => ({ ...prev, ...updates }))}
          onTaskCreated={fetchTasks}
        />
      </div>

      {/* Column headers */}
      <div
        className="flex items-center gap-3 px-4 py-2 text-xs font-medium border-b"
        style={{ color: "var(--text-tertiary)", borderColor: "var(--border-subtle)" }}
      >
        <div className="w-[120px] shrink-0">Status</div>
        <div className="w-[40px] shrink-0">Pri</div>
        <div className="flex-1">Title</div>
        <div className="w-[70px] shrink-0">Assignee</div>
        <div className="w-[80px] shrink-0">Created</div>
      </div>

      {/* Task rows grouped by status */}
      {groups.map((group) => {
        const groupTasks = tasks.filter((t) => t.status === group.key);
        if (groupTasks.length === 0) return null;
        return (
          <div key={group.key}>
            {groupTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onUpdate={handleUpdate}
                onClick={() => {
                  setEditingTask(task);
                  setShowModal(true);
                }}
              />
            ))}
          </div>
        );
      })}

      {tasks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16" style={{ color: "var(--text-tertiary)" }}>
          <p className="text-sm">No tasks yet</p>
          <button
            onClick={() => {
              setEditingTask(undefined);
              setShowModal(true);
            }}
            className="mt-2 text-sm hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Create your first task
          </button>
        </div>
      )}

      <TaskModal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingTask(undefined);
        }}
        onSaved={() => {
          setShowModal(false);
          setEditingTask(undefined);
          fetchTasks();
        }}
        projectId={projectState.id}
        initial={editingTask}
      />

      <ProjectModal
        open={showEditProjectModal}
        onClose={() => setShowEditProjectModal(false)}
        onCreated={(updatedProject) => {
          setShowEditProjectModal(false);
          if (updatedProject) {
            setProjectState(updatedProject);
          }
          if (updatedProject && updatedProject.slug !== project.slug) {
            router.push(`/projects/${updatedProject.slug}`);
          } else {
            router.refresh(); // Refresh the page to reflect project updates
          }
        }}
        initial={{
          id: project.id,
          name: projectState.name,
          description: projectState.description || "",
          color: projectState.color,
          repoPath: projectState.repoPath,
          repoUrl: projectState.repoUrl || "",
          defaultBranch: projectState.defaultBranch || "main",
        }}
      />
    </div>
  );
}
