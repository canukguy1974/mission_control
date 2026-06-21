import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateId, slugify } from "@/lib/utils";

export async function GET() {
  const allProjects = db.select().from(projects).all();
  return NextResponse.json(allProjects);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const id = generateId();
  const slug = slugify(body.name);
  const now = new Date().toISOString();

  const project = db.insert(projects).values({
    id,
    name: body.name,
    slug,
    description: body.description || "",
    repoPath: body.repoPath || "",
    repoUrl: body.repoUrl || "",
    defaultBranch: body.defaultBranch || "main",
    color: body.color || "#6E56CF",
    icon: body.icon || "folder",
    createdAt: now,
    updatedAt: now,
  }).returning().get();

  return NextResponse.json(project, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const now = new Date().toISOString();

  const project = db.update(projects)
    .set({
      ...body,
      slug: body.name ? slugify(body.name) : undefined,
      updatedAt: now,
    })
    .where(eq(projects.id, body.id))
    .returning()
    .get();

  return NextResponse.json(project);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  db.delete(projects).where(eq(projects.id, id)).run();
  return NextResponse.json({ ok: true });
}
