import { db } from "@/db";
import { captures, projects, tasks } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { CommandCenterDashboard } from "@/components/command-center-dashboard";

export const dynamic = "force-dynamic";

function priorityWeight(priority: string) {
  if (priority === "urgent") return 0;
  if (priority === "high") return 1;
  if (priority === "medium") return 2;
  if (priority === "low") return 3;
  return 4;
}

export default function HomePage() {
  const allProjects = db
    .select()
    .from(projects)
    .orderBy(desc(projects.lastCaptureAt), desc(projects.updatedAt))
    .all();

  const allTasks = db
    .select({
      id: tasks.id,
      projectId: tasks.projectId,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      priority: tasks.priority,
      assignee: tasks.assignee,
      label: tasks.label,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
      projectName: projects.name,
      projectColor: projects.color,
      projectSlug: projects.slug,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .all();

  const recentCaptures = db
    .select({
      id: captures.id,
      title: captures.title,
      summary: captures.summary,
      sourceType: captures.sourceType,
      createdAt: captures.createdAt,
      projectName: projects.name,
      projectSlug: projects.slug,
      projectColor: projects.color,
    })
    .from(captures)
    .leftJoin(projects, eq(captures.projectId, projects.id))
    .orderBy(desc(captures.createdAt))
    .limit(5)
    .all();

  const activeTasks = allTasks.filter((task) => task.status !== "done" && task.status !== "cancelled");
  const aiTasks = activeTasks.filter((task) => task.assignee === "ai");
  const completedTasks = allTasks.filter((task) => task.status === "done");
  const inProgressTasks = allTasks.filter((task) => task.status === "in_progress");

  const focusProjects = allProjects
    .filter((project) => project.currentFocus?.trim() || project.nextAction?.trim())
    .slice(0, 4);

  const priorityQueue = [...activeTasks]
    .sort((a, b) => {
      const byPriority = priorityWeight(a.priority) - priorityWeight(b.priority);
      if (byPriority !== 0) return byPriority;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    })
    .slice(0, 6);

  const latestFocus = focusProjects[0];

  const buildGalleryItems = [
    ...recentCaptures.slice(0, 2).map((capture, index) => ({
      id: `capture-${capture.id}`,
      href: capture.projectSlug ? `/projects/${capture.projectSlug}` : "/",
      title: capture.title,
      subtitle: capture.projectName || "Mission capture",
      status: capture.sourceType,
      accent: [capture.projectColor || "#6E56CF", "#22D3EE", "#F5A623"][index % 3],
    })),
    ...priorityQueue.slice(0, 2).map((task, index) => ({
      id: `task-${task.id}`,
      href: task.projectSlug ? `/projects/${task.projectSlug}` : "/",
      title: task.title,
      subtitle: task.projectName || "Task queue",
      status: task.status.replaceAll("_", " "),
      accent: [task.projectColor || "#22D3EE", "#8B5CF6", "#F87171"][index % 3],
    })),
  ].slice(0, 4);

  const todayLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <CommandCenterDashboard
      todayLabel={todayLabel}
      focusSummary={
        latestFocus?.currentFocus?.trim() ||
        "Your command center is ready. Capture screenshots, notes, and transcripts so each project always opens with context instead of guesswork."
      }
      counts={{
        projects: allProjects.length,
        openTasks: activeTasks.length,
        aiQueue: aiTasks.length,
        inProgress: inProgressTasks.length,
        completed: completedTasks.length,
        withFreshContext: allProjects.filter((project) => !!project.lastCaptureAt).length,
      }}
      focusProjects={focusProjects}
      priorityQueue={priorityQueue}
      recentCaptures={recentCaptures}
      buildGalleryItems={buildGalleryItems}
      launchpadItems={[
        {
          href: "/tools/terminal",
          title: "Terminal",
          description: "Open your shell workspace and run repo commands fast.",
        },
        {
          href: "/tools/code-generator",
          title: "Code Generator",
          description: "Scaffold ideas, boilerplate, and quick experiments.",
        },
        {
          href: latestFocus ? `/projects/${latestFocus.slug}` : "/",
          title: "Latest mission",
          description: latestFocus
            ? `Jump back into ${latestFocus.name} with its latest brief.`
            : "Open a project and start creating mission briefs.",
        },
      ]}
    />
  );
}
