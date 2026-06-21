"use client";

import { useEffect, useState } from "react";
import type { Capture, Project } from "@/db/schema";
import { Image as ImageIcon, MessageSquareText, Upload, Wand2 } from "lucide-react";

type ProjectBriefProps = {
  project: Project;
  onProjectUpdate: (updates: Partial<Project>) => void;
  onTaskCreated?: () => void;
};

type SourceType = Capture["sourceType"];

function formatTimestamp(value?: string | null) {
  if (!value) return "No capture yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function sourceLabel(sourceType: SourceType) {
  if (sourceType === "transcript") return "Transcript";
  if (sourceType === "image") return "Image";
  return "Note";
}

export function ProjectBrief({ project, onProjectUpdate, onTaskCreated }: ProjectBriefProps) {
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [loadingCaptures, setLoadingCaptures] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [creatingTaskCaptureId, setCreatingTaskCaptureId] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("transcript");
  const [title, setTitle] = useState("");
  const [rawContent, setRawContent] = useState("");

  const fetchCaptures = async () => {
    setLoadingCaptures(true);
    setError("");
    try {
      const res = await fetch(`/api/captures?projectId=${project.id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load captures");
      }
      setCaptures(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load captures");
    } finally {
      setLoadingCaptures(false);
    }
  };

  useEffect(() => {
    fetchCaptures();
  }, [project.id]);

  const createTaskFromCapture = async (captureId: string) => {
    setCreatingTaskCaptureId(captureId);
    setError("");

    try {
      const res = await fetch(`/api/captures/${captureId}/task`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create task");
      }

      setCaptures((prev) => prev.map((capture) => (
        capture.id === captureId ? { ...capture, taskId: data.task.id } : capture
      )));
      onTaskCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setCreatingTaskCaptureId("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !rawContent.trim()) return;
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sourceType,
          title,
          rawContent,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save capture");
      }

      setCaptures((prev) => [data.capture, ...prev]);
      onProjectUpdate(data.projectUpdate);
      setTitle("");
      setRawContent("");
      setSourceType("transcript");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save capture");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <section
        className="rounded-xl border p-4"
        style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Wand2 size={15} style={{ color: "var(--accent)" }} />
          <h2 className="text-sm font-semibold">Mission Brief</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 mb-4">
          <div className="rounded-lg border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
            <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text-tertiary)" }}>Current focus</div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {project.currentFocus?.trim() || "No project summary yet."}
            </p>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
            <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text-tertiary)" }}>Next action</div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {project.nextAction?.trim() || "No next action yet."}
            </p>
          </div>

          <div className="rounded-lg border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
            <div className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text-tertiary)" }}>Last capture</div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {formatTimestamp(project.lastCaptureAt)}
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <MessageSquareText size={14} style={{ color: "var(--text-tertiary)" }} />
            <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
              Recent captures
            </span>
          </div>

          {loadingCaptures ? (
            <p className="text-sm" style={{ color: "var(--text-tertiary)" }}>Loading captures...</p>
          ) : captures.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-tertiary)" }}>No captures yet. Paste a transcript, image path, or note to anchor the project.</p>
          ) : (
            <div className="space-y-2">
              {captures.slice(0, 4).map((capture) => (
                <div
                  key={capture.id}
                  className="rounded-lg border p-3"
                  style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full border" style={{ borderColor: "var(--border)", color: "var(--text-tertiary)" }}>
                        {sourceLabel(capture.sourceType)}
                      </span>
                      <span className="text-sm font-medium truncate">{capture.title}</span>
                    </div>
                    <span className="text-xs shrink-0" style={{ color: "var(--text-tertiary)" }}>
                      {formatTimestamp(capture.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed mb-2" style={{ color: "var(--text-secondary)" }}>
                    {capture.summary?.trim() || capture.rawContent.slice(0, 180)}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    {capture.suggestedNextAction?.trim() ? (
                      <p className="text-xs" style={{ color: "var(--accent)" }}>
                        Next: {capture.suggestedNextAction}
                      </p>
                    ) : <span />}

                    <button
                      type="button"
                      disabled={!!capture.taskId || creatingTaskCaptureId === capture.id}
                      onClick={() => createTaskFromCapture(capture.id)}
                      className="px-2.5 py-1 rounded-md text-xs font-medium border disabled:opacity-50"
                      style={{
                        borderColor: "var(--border)",
                        background: capture.taskId ? "var(--bg-hover)" : "var(--bg-secondary)",
                        color: capture.taskId ? "var(--text-tertiary)" : "var(--text-secondary)",
                      }}
                    >
                      {capture.taskId ? "Task created" : creatingTaskCaptureId === capture.id ? "Creating..." : "Create task"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        className="rounded-xl border p-4"
        style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Upload size={15} style={{ color: "var(--accent)" }} />
          <h2 className="text-sm font-semibold">Quick Capture</h2>
        </div>

        <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
          Drop in a transcript, meeting notes, or an image path/URL so this project always has a restart point.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>Type</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
                className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              >
                <option value="transcript">Transcript</option>
                <option value="image">Image</option>
                <option value="note">Note</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={sourceType === "image" ? "Homepage screenshot" : "Call with roofing lead"}
                className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
              {sourceType === "image" ? "Image path / URL + what it means" : "Paste content"}
            </label>
            <textarea
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              rows={8}
              placeholder={
                sourceType === "image"
                  ? "/mnt/c/Users/.../screenshot.png\nThis shows the current state of the landing page and the CTA placement I want to revisit."
                  : "Paste the transcript, rough notes, or project checkpoint here..."
              }
              className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)] resize-y"
              style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={saving || !title.trim() || !rawContent.trim()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-white disabled:opacity-50"
            style={{ background: "var(--accent)" }}
          >
            {sourceType === "image" ? <ImageIcon size={14} /> : <Upload size={14} />}
            {saving ? "Saving capture..." : "Save capture and update brief"}
          </button>
        </form>
      </section>
    </div>
  );
}
