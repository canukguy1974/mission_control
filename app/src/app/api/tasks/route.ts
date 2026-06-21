import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateId } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  const allTasks = projectId
    ? db.select().from(tasks).where(eq(tasks.projectId, projectId)).all()
    : db.select().from(tasks).all();

  return NextResponse.json(allTasks);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const id = generateId();
  const now = new Date().toISOString();

  const task = db.insert(tasks).values({
    id,
    projectId: body.projectId,
    title: body.title,
    description: body.description || "",
    status: body.status || "todo",
    priority: body.priority || "none",
    assignee: body.assignee || "user",
    label: body.label || "",
    createdAt: now,
    updatedAt: now,
  }).returning().get();

  return NextResponse.json(task, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const now = new Date().toISOString();

  const task = db.update(tasks)
    .set({ ...body, updatedAt: now })
    .where(eq(tasks.id, body.id))
    .returning()
    .get();

  return NextResponse.json(task);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  db.delete(tasks).where(eq(tasks.id, id)).run();
  return NextResponse.json({ ok: true });
}
