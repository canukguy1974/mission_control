import { NextRequest, NextResponse } from "next/server";
import { execSync } from "child_process";
import { existsSync } from "fs";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { eq } from "drizzle-orm";

function git(cwd: string, cmd: string): string | null {
  try {
    const out = execSync(`git ${cmd}`, { cwd, encoding: "utf-8", timeout: 5000 });
    // Only trim trailing whitespace — git status --porcelain uses leading spaces
    return out.replace(/\s+$/, "");
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  const project = db.select().from(projects).where(eq(projects.id, projectId)).get();
  if (!project || !project.repoPath) {
    return NextResponse.json({ error: "Project not found or no repo path" }, { status: 404 });
  }

  const repoPath = project.repoPath;
  if (!existsSync(repoPath)) {
    return NextResponse.json({ error: "Repo path does not exist", repoPath }, { status: 400 });
  }

  const currentBranch = git(repoPath, "rev-parse --abbrev-ref HEAD");
  const statusRaw = git(repoPath, "status --porcelain");
  const logRaw = git(repoPath, "log --oneline -10");

  const changedFiles = statusRaw
    ? statusRaw.split("\n").filter(Boolean).map((line) => ({
        status: line.substring(0, 2).trim(),
        file: line.substring(3),
      }))
    : [];

  const recentCommits = logRaw
    ? logRaw.split("\n").filter(Boolean).map((line) => {
        const spaceIdx = line.indexOf(" ");
        return {
          hash: line.substring(0, spaceIdx),
          message: line.substring(spaceIdx + 1),
        };
      })
    : [];

  return NextResponse.json({
    currentBranch,
    changedFiles,
    recentCommits,
    isClean: changedFiles.length === 0,
    repoUrl: project.repoUrl,
    repoPath,
  });
}
