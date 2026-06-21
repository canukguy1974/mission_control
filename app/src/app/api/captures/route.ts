import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { captures, projects } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { generateId } from "@/lib/utils";
import { generateCompletion } from "@/lib/ai";

type SourceType = "note" | "transcript" | "image";

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const candidates = [trimmed];

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    candidates.push(trimmed.slice(start, end + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as Record<string, unknown>;
    } catch {
      // keep trying
    }
  }

  return null;
}

function fallbackInsight(sourceType: SourceType, title: string, rawContent: string) {
  const cleaned = rawContent.replace(/\s+/g, " ").trim();
  const summaryBase = cleaned || (sourceType === "image" ? "Image reference captured for this project." : "Capture saved.");
  const summary = summaryBase.slice(0, 220);

  return {
    summary,
    nextAction:
      sourceType === "transcript"
        ? "Review the transcript and turn the main decision into a concrete next task."
        : sourceType === "image"
          ? "Review the image and write down the one project decision or next step it represents."
          : "Turn this note into one concrete next task.",
    suggestedTaskTitle: title ? `Follow up: ${title}` : "Follow up on latest capture",
    suggestedTaskDescription: cleaned.slice(0, 400),
  };
}

async function distillCapture(sourceType: SourceType, title: string, rawContent: string) {
  const prompt = `You are updating a project mission-control board.
Return ONLY valid JSON with this exact shape:
{
  "summary": "1-3 sentences summarizing the capture for future context",
  "nextAction": "one concrete next action, max 140 chars",
  "suggestedTaskTitle": "short task title, max 80 chars",
  "suggestedTaskDescription": "1-2 sentences expanding the task"
}

Capture type: ${sourceType}
Capture title: ${title || "Untitled"}
Capture content:
${rawContent}
`;

  try {
    const completion = await generateCompletion(prompt);
    const parsed = extractJsonObject(completion);
    if (!parsed) {
      return fallbackInsight(sourceType, title, rawContent);
    }

    return {
      summary: String(parsed.summary || "").trim() || fallbackInsight(sourceType, title, rawContent).summary,
      nextAction: String(parsed.nextAction || "").trim() || fallbackInsight(sourceType, title, rawContent).nextAction,
      suggestedTaskTitle:
        String(parsed.suggestedTaskTitle || "").trim() || fallbackInsight(sourceType, title, rawContent).suggestedTaskTitle,
      suggestedTaskDescription:
        String(parsed.suggestedTaskDescription || "").trim() || fallbackInsight(sourceType, title, rawContent).suggestedTaskDescription,
    };
  } catch {
    return fallbackInsight(sourceType, title, rawContent);
  }
}

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  const items = db
    .select()
    .from(captures)
    .where(eq(captures.projectId, projectId))
    .orderBy(desc(captures.createdAt))
    .all();

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const projectId = String(body.projectId || "").trim();
  const sourceType = (body.sourceType || "note") as SourceType;
  const title = String(body.title || "").trim();
  const rawContent = String(body.rawContent || "").trim();

  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  if (!title) {
    return NextResponse.json({ error: "title required" }, { status: 400 });
  }

  if (!rawContent) {
    return NextResponse.json({ error: "rawContent required" }, { status: 400 });
  }

  const project = db.select().from(projects).where(eq(projects.id, projectId)).get();
  if (!project) {
    return NextResponse.json({ error: "project not found" }, { status: 404 });
  }

  const insight = await distillCapture(sourceType, title, rawContent);
  const now = new Date().toISOString();

  const capture = db
    .insert(captures)
    .values({
      id: generateId(),
      projectId,
      sourceType,
      title,
      rawContent,
      summary: insight.summary,
      suggestedNextAction: insight.nextAction,
      suggestedTaskTitle: insight.suggestedTaskTitle,
      suggestedTaskDescription: insight.suggestedTaskDescription,
      createdAt: now,
    })
    .returning()
    .get();

  const nextAction = [insight.nextAction, project.nextAction].map((value) => value?.trim()).find(Boolean) || "";
  const currentFocus = insight.summary?.trim() || project.currentFocus || "";

  db.update(projects)
    .set({
      currentFocus,
      nextAction,
      lastCaptureAt: now,
      updatedAt: now,
    })
    .where(eq(projects.id, projectId))
    .run();

  return NextResponse.json({ capture, projectUpdate: { currentFocus, nextAction, lastCaptureAt: now } }, { status: 201 });
}
