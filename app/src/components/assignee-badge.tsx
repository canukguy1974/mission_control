"use client";

import { User, Bot } from "lucide-react";

export function AssigneeBadge({ assignee }: { assignee: string }) {
  if (assignee === "ai") {
    return (
      <div className="flex items-center gap-1.5">
        <Bot size={14} className="text-purple-400" />
        <span className="text-xs text-purple-400">AI</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <User size={14} style={{ color: "var(--text-secondary)" }} />
      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>Me</span>
    </div>
  );
}
