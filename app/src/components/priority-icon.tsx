"use client";

import { AlertTriangle, ArrowUp, ArrowRight, ArrowDown, Minus } from "lucide-react";

const priorityConfig = {
  urgent: { icon: AlertTriangle, color: "#EF4444", label: "Urgent" },
  high: { icon: ArrowUp, color: "#F97316", label: "High" },
  medium: { icon: ArrowRight, color: "#F5A623", label: "Medium" },
  low: { icon: ArrowDown, color: "#3B82F6", label: "Low" },
  none: { icon: Minus, color: "#5C5C66", label: "No priority" },
};

export function PriorityIcon({ priority }: { priority: string }) {
  const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.none;
  const Icon = config.icon;
  return <Icon size={14} style={{ color: config.color }} />;
}

export function PrioritySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-transparent border-none text-xs cursor-pointer focus:outline-none"
      style={{ color: priorityConfig[value as keyof typeof priorityConfig]?.color || "var(--text-secondary)" }}
    >
      {Object.entries(priorityConfig).map(([key, cfg]) => (
        <option key={key} value={key} style={{ background: "var(--bg-tertiary)" }}>
          {cfg.label}
        </option>
      ))}
    </select>
  );
}
