"use client";

import { Circle, CircleDot, Timer, CheckCircle2, XCircle } from "lucide-react";

const statusConfig = {
  backlog: { icon: CircleDot, color: "#5C5C66", label: "Backlog" },
  todo: { icon: Circle, color: "#8B8B93", label: "Todo" },
  in_progress: { icon: Timer, color: "#F5A623", label: "In Progress" },
  done: { icon: CheckCircle2, color: "#0DA163", label: "Done" },
  cancelled: { icon: XCircle, color: "#5C5C66", label: "Cancelled" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.todo;
  const Icon = config.icon;
  return (
    <div className="flex items-center gap-1.5">
      <Icon size={14} style={{ color: config.color }} />
      <span className="text-xs" style={{ color: config.color }}>{config.label}</span>
    </div>
  );
}

export function StatusSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-transparent border-none text-xs cursor-pointer focus:outline-none"
      style={{ color: statusConfig[value as keyof typeof statusConfig]?.color || "var(--text-secondary)" }}
    >
      {Object.entries(statusConfig).map(([key, cfg]) => (
        <option key={key} value={key} style={{ background: "var(--bg-tertiary)" }}>
          {cfg.label}
        </option>
      ))}
    </select>
  );
}
