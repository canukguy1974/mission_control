"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { Task } from "@/db/schema";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  projectId: string;
  initial?: Task;
}

export function TaskModal({ open, onClose, onSaved, projectId, initial }: TaskModalProps) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [status, setStatus] = useState<Task["status"]>(initial?.status || "todo");
  const [priority, setPriority] = useState<Task["priority"]>(initial?.priority || "none");
  const [assignee, setAssignee] = useState<Task["assignee"]>(initial?.assignee || "user");
  const [label, setLabel] = useState(initial?.label || "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);

    const method = initial ? "PUT" : "POST";
    const body = initial
      ? { id: initial.id, title, description, status, priority, assignee, label }
      : { projectId, title, description, status, priority, assignee, label };

    await fetch("/api/tasks", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("none");
    setAssignee("user");
    setLabel("");
    setLoading(false);
    onSaved();
  };

  const selectClass = "w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)] appearance-none";
  const selectStyle = { background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg rounded-lg border p-6"
          style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-sm font-semibold">
              {initial ? "Edit Task" : "New Task"}
            </Dialog.Title>
            <Dialog.Close className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-tertiary)]">
              <X size={16} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                autoFocus
                className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                rows={3}
                className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)] resize-none"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Task["status"])}
                  className={selectClass}
                  style={selectStyle}
                >
                  <option value="backlog">Backlog</option>
                  <option value="todo">Todo</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Task["priority"])}
                  className={selectClass}
                  style={selectStyle}
                >
                  <option value="none">None</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Assignee
                </label>
                <select
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value as Task["assignee"])}
                  className={selectClass}
                  style={selectStyle}
                >
                  <option value="user">Me</option>
                  <option value="ai">AI Assistant</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Label
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. bug, feature, docs"
                className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-sm rounded-md hover:bg-[var(--bg-hover)]"
                style={{ color: "var(--text-secondary)" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !title.trim()}
                className="px-3 py-1.5 text-sm rounded-md font-medium text-white disabled:opacity-50"
                style={{ background: "var(--accent)" }}
              >
                {loading ? "Saving..." : initial ? "Save" : "Create"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
