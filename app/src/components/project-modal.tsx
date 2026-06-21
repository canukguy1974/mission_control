"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, FolderGit2, GitBranch, Globe, Loader2, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import type { Project } from "@/db/schema";

const COLORS = [
  "#6E56CF", "#3B82F6", "#0DA163", "#F5A623", "#EF4444",
  "#EC4899", "#8B5CF6", "#06B6D4", "#84CC16", "#F97316",
];

interface ScanResult {
  path: string;
  name: string;
  isGit: boolean;
  repoUrl: string | null;
  defaultBranch: string | null;
  currentBranch: string | null;
  branches: string[];
}

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project?: Project) => void;
  initial?: { id: string; name: string; description: string; color: string; repoPath: string; repoUrl: string; defaultBranch: string };
}

export function ProjectModal({ open, onClose, onCreated, initial }: ProjectModalProps) {
  const [repoPath, setRepoPath] = useState(initial?.repoPath || "");
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [color, setColor] = useState(initial?.color || COLORS[0]);
  const [repoUrl, setRepoUrl] = useState(initial?.repoUrl || "");
  const [defaultBranch, setDefaultBranch] = useState(initial?.defaultBranch || "main");
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const generateDescription = async () => {
    if (!repoPath.trim()) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoPath }),
      });
      const data = await res.json();
      if (res.ok && data.description) {
        setDescription(data.description);
      }
    } finally {
      setGenerating(false);
    }
  };

  const scanPath = async (path: string) => {
    if (!path.trim()) return;
    setScanning(true);
    setScanError("");
    setScanResult(null);

    try {
      const res = await fetch(`/api/projects/scan?path=${encodeURIComponent(path)}`);
      const data = await res.json();

      if (!res.ok) {
        setScanError(data.error || "Invalid path");
        return;
      }

      setScanResult(data);
      if (!name.trim()) setName(data.name);
      if (data.repoUrl) setRepoUrl(data.repoUrl);
      if (data.defaultBranch) setDefaultBranch(data.defaultBranch);
    } catch {
      setScanError("Failed to scan path");
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !repoPath.trim()) return;
    setLoading(true);

    const method = initial ? "PUT" : "POST";
    const body = initial
      ? { id: initial.id, name, description, color, repoPath, repoUrl, defaultBranch }
      : { name, description, color, repoPath, repoUrl, defaultBranch };

    const res = await fetch("/api/projects", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    
    const savedProject = await res.json();

    setRepoPath("");
    setName("");
    setDescription("");
    setColor(COLORS[0]);
    setRepoUrl("");
    setDefaultBranch("main");
    setScanResult(null);
    setLoading(false);
    onCreated(savedProject);
  };

  const inputClass = "w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--accent)]";
  const inputStyle = { background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" };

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
              {initial ? "Edit Project" : "New Project"}
            </Dialog.Title>
            <Dialog.Close className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-tertiary)]">
              <X size={16} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Repo Path — primary field */}
            <div>
              <label className="text-xs font-medium flex items-center gap-1.5 mb-1.5" style={{ color: "var(--text-secondary)" }}>
                <FolderGit2 size={12} />
                Repository Path
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={repoPath}
                  onChange={(e) => setRepoPath(e.target.value)}
                  onBlur={() => scanPath(repoPath)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), scanPath(repoPath))}
                  placeholder="/home/user/projects/my-repo"
                  autoFocus
                  className={inputClass + " flex-1"}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => scanPath(repoPath)}
                  disabled={scanning || !repoPath.trim()}
                  className="px-3 py-2 rounded-md text-xs font-medium border disabled:opacity-40"
                  style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-secondary)" }}
                >
                  {scanning ? <Loader2 size={14} className="animate-spin" /> : "Scan"}
                </button>
              </div>
              {scanError && (
                <p className="mt-1.5 text-xs flex items-center gap-1 text-red-400">
                  <AlertCircle size={12} /> {scanError}
                </p>
              )}
            </div>

            {/* Scan result feedback */}
            {scanResult && (
              <div
                className="rounded-md border px-3 py-2.5 space-y-1.5"
                style={{ background: "var(--bg-tertiary)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center gap-1.5 text-xs">
                  {scanResult.isGit ? (
                    <CheckCircle2 size={12} className="text-green-400" />
                  ) : (
                    <AlertCircle size={12} className="text-yellow-400" />
                  )}
                  <span style={{ color: scanResult.isGit ? "#0DA163" : "#F5A623" }}>
                    {scanResult.isGit ? "Git repository detected" : "Not a git repository"}
                  </span>
                </div>
                {scanResult.repoUrl && (
                  <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    <Globe size={12} />
                    <span className="truncate">{scanResult.repoUrl}</span>
                  </div>
                )}
                {scanResult.currentBranch && (
                  <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    <GitBranch size={12} />
                    <span>{scanResult.currentBranch}</span>
                    {scanResult.branches.length > 1 && (
                      <span className="px-1 py-0.5 rounded text-[10px]" style={{ background: "var(--bg-hover)" }}>
                        +{scanResult.branches.length - 1} branches
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Name */}
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Project Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Auto-detected from path"
                className={inputClass}
                style={inputStyle}
              />
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  Description
                </label>
                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={generating || !repoPath.trim()}
                  className="flex items-center gap-1 px-2 py-0.5 text-[11px] rounded font-medium disabled:opacity-40 transition-colors"
                  style={{ background: "var(--bg-tertiary)", color: "var(--accent)" }}
                >
                  {generating ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                  {generating ? "Generating..." : "AI Generate"}
                </button>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={generating ? "Scanning repo and generating description..." : "Optional description — or click AI Generate"}
                rows={3}
                className={inputClass + " resize-none"}
                style={inputStyle}
              />
            </div>

            {/* Color */}
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Color
              </label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="w-6 h-6 rounded-full border-2 transition-transform"
                    style={{
                      background: c,
                      borderColor: color === c ? "white" : "transparent",
                      transform: color === c ? "scale(1.15)" : undefined,
                    }}
                  />
                ))}
              </div>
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
                disabled={loading || !name.trim() || !repoPath.trim()}
                className="px-3 py-1.5 text-sm rounded-md font-medium text-white disabled:opacity-50"
                style={{ background: "var(--accent)" }}
              >
                {loading ? "Saving..." : initial ? "Save" : "Create Project"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
