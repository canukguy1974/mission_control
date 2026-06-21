import { db } from "@/db";
import { projects } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { TaskList } from "@/components/task-list";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const project = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (!project) notFound();

  return <TaskList project={project} />;
}
