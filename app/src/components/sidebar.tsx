"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckCircle2,
  Plus,
  ChevronDown,
  ChevronRight,
  Terminal,
  FileCode2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProjectModal } from "@/components/project-modal";
import type { Project } from "@/db/schema";

export function Sidebar() {
  const pathname = usePathname();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(true);
  const [showProjectModal, setShowProjectModal] = useState(false);

  const fetchProjects = async () => {
    const res = await fetch("/api/projects");
    const data = await res.json();
    setProjects(data);
  };

  useEffect(() => {
    let cancelled = false;

    const loadProjects = async () => {
      const res = await fetch("/api/projects");
      const data = await res.json();

      if (!cancelled) {
        setProjects(data);
      }
    };

    void loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  const navItems = [
    { href: "/", label: "Command Center", icon: CheckCircle2 },
  ];

  return (
    <>
      <aside className="w-[240px] h-full flex flex-col border-r shrink-0"
        style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
        {/* Workspace */}
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
              <LayoutDashboard size={12} className="text-white" />
            </div>
            <span className="font-semibold text-sm">Mission Control</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-auto py-2 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors",
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
                style={active ? { background: "var(--bg-hover)" } : undefined}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}

          {/* Tools section */}
          <div className="mt-4">
            <div className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-medium uppercase tracking-wider"
              style={{ color: "var(--text-tertiary)" }}
            >
              <button
                onClick={() => setToolsOpen(!toolsOpen)}
                className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
              >
                {toolsOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                Tools
              </button>
            </div>

            {toolsOpen && (
              <div className="mt-1 space-y-0.5">
                {[
                  { id: 'terminal', name: 'Terminal', icon: Terminal, slug: 'terminal' },
                  { id: 'code-generator', name: 'Code Generator', icon: FileCode2, slug: 'code-generator' },
                ].map((tool) => {
                  const active = pathname === `/tools/${tool.slug}`;
                  const Icon = tool.icon;
                  return (
                    <Link
                      key={tool.id}
                      href={`/tools/${tool.slug}`}
                      className={cn(
                        "flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors",
                        active
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      )}
                      style={active ? { background: "var(--bg-hover)" } : undefined}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span className="truncate">{tool.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Projects section */}
          <div className="mt-4">
            <div className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-medium uppercase tracking-wider"
              style={{ color: "var(--text-tertiary)" }}
            >
              <button
                onClick={() => setProjectsOpen(!projectsOpen)}
                className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
              >
                {projectsOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                Projects
              </button>
              <button
                onClick={() => setShowProjectModal(true)}
                className="hover:text-[var(--text-primary)] p-0.5 rounded hover:bg-[var(--bg-hover)]"
              >
                <Plus size={12} />
              </button>
            </div>

            {projectsOpen && (
              <div className="mt-1 space-y-0.5">
                {projects.map((project) => {
                  const active = pathname === `/projects/${project.slug}`;
                  return (
                    <Link
                      key={project.id}
                      href={`/projects/${project.slug}`}
                      className={cn(
                        "flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors",
                        active
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      )}
                      style={active ? { background: "var(--bg-hover)" } : undefined}
                    >
                      <div
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ background: project.color }}
                      />
                      <span className="truncate">{project.name}</span>
                    </Link>
                  );
                })}
                {projects.length === 0 && (
                  <p className="px-2 py-1 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    No projects yet
                  </p>
                )}
              </div>
            )}
          </div>
        </nav>
      </aside>

      <ProjectModal
        open={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        onCreated={() => {
          fetchProjects();
          setShowProjectModal(false);
        }}
      />
    </>
  );
}
