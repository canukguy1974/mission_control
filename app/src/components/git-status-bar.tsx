"use client";

import { useEffect, useState } from "react";
import { GitBranch, Globe, FileEdit, CheckCircle2, RefreshCw } from "lucide-react";

interface GitStatus {
  currentBranch: string | null;
  changedFiles: { status: string; file: string }[];
  recentCommits: { hash: string; message: string }[];
  isClean: boolean;
  repoUrl: string | null;
  repoPath: string;
}

export function GitStatusBar({ projectId }: { projectId: string }) {
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFiles, setShowFiles] = useState(false);

  const fetch_ = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/status?projectId=${projectId}`);
      if (res.ok) setStatus(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch_(); }, [projectId]);

  if (loading || !status) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 flex-wrap text-xs" style={{ color: "var(--text-tertiary)" }}>
        {/* Repo path */}
        <span className="font-mono" style={{ color: "var(--text-secondary)" }}>{status.repoPath}</span>

        {/* Branch */}
        {status.currentBranch && (
          <span className="flex items-center gap-1">
            <GitBranch size={12} />
            {status.currentBranch}
          </span>
        )}

        {/* Remote */}
        {status.repoUrl && (
          <span className="flex items-center gap-1 truncate max-w-[300px]">
            <Globe size={12} />
            {status.repoUrl}
          </span>
        )}

        {/* Clean/dirty */}
        {status.isClean ? (
          <span className="flex items-center gap-1 text-green-400">
            <CheckCircle2 size={12} /> Clean
          </span>
        ) : (
          <button
            onClick={() => setShowFiles(!showFiles)}
            className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300"
          >
            <FileEdit size={12} /> {status.changedFiles.length} changed
          </button>
        )}

        {/* Refresh */}
        <button onClick={fetch_} className="hover:text-[var(--text-primary)] p-0.5">
          <RefreshCw size={12} />
        </button>
      </div>

      {/* Changed files list */}
      {showFiles && status.changedFiles.length > 0 && (
        <div
          className="rounded-md border px-3 py-2 max-h-[150px] overflow-auto"
          style={{ background: "var(--bg-tertiary)", borderColor: "var(--border-subtle)" }}
        >
          {status.changedFiles.map((f, i) => (
            <div key={i} className="flex items-center gap-2 py-0.5 text-xs font-mono">
              <span className={
                f.status === "M" ? "text-yellow-400" :
                f.status === "A" ? "text-green-400" :
                f.status === "D" ? "text-red-400" :
                f.status === "?" || f.status === "??" ? "text-gray-400" :
                "text-blue-400"
              }>
                {f.status.padEnd(2)}
              </span>
              <span style={{ color: "var(--text-secondary)" }}>{f.file}</span>
            </div>
          ))}
        </div>
      )}

      {/* Recent commits */}
      {status.recentCommits.length > 0 && (
        <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
          Latest: <span className="font-mono text-[var(--text-secondary)]">{status.recentCommits[0].hash}</span>{" "}
          {status.recentCommits[0].message}
        </div>
      )}
    </div>
  );
}
