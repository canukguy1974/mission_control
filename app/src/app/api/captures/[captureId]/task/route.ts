import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { captures, tasks } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { generateId } from "@/lib/utils";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ captureId: string }> }
) {
  const { captureId } = await params;

  const capture = db.select().from(captures).where(eq(captures.id, captureId)).get();
  if (!capture) {
    return NextResponse.json({ error: "capture not found" }, { status: 404 });
  }

  if (capture.taskId) {
    const existingTask = db.select().from(tasks).where(eq(tasks.id, capture.taskId)).get();
    if (existingTask) {
      return NextResponse.json({ task: existingTask, reused: true });
    }
  }

  const now = new Date().toISOString();
  const task = db
    .insert(tasks)
    .values({
      id: generateId(),
      projectId: capture.projectId,
      title: capture.suggestedTaskTitle?.trim() || `Follow up: ${capture.title}`,
      description:
        capture.suggestedTaskDescription?.trim() || capture.summary?.trim() || capture.rawContent.slice(0, 500),
      status: "todo",
      priority: "medium",
      assignee: "user",
      label: capture.sourceType,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  db.update(captures)
    .set({ taskId: task.id })
    .where(and(eq(captures.id, captureId), eq(captures.projectId, capture.projectId)))
    .run();

  return NextResponse.json({ task, reused: false }, { status: 201 });
}
