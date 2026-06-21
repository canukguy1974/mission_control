import { NextRequest, NextResponse } from "next/server";
import { execSync } from "child_process";
import { existsSync, statSync } from "fs";
import path from "path";

function git(cwd: string, cmd: string): string | null {
  try {
    return execSync(`git ${cmd}`, { cwd, encoding: "utf-8", timeout: 5000 }).trim();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const dirPath = req.nextUrl.searchParams.get("path");
  if (!dirPath) {
    return NextResponse.json({ error: "path required" }, { status: 400 });
  }

  const resolved = path.resolve(dirPath);

  if (!existsSync(resolved) || !statSync(resolved).isDirectory()) {
    return NextResponse.json({ error: "Not a valid directory", path: resolved }, { status: 400 });
  }

  const isGit = git(resolved, "rev-parse --is-inside-work-tree") === "true";

  if (!isGit) {
    return NextResponse.json({
      path: resolved,
      name: path.basename(resolved),
      isGit: false,
      repoUrl: null,
      defaultBranch: null,
      currentBranch: null,
      branches: [],
    });
  }

  const repoUrl = git(resolved, "remote get-url origin");
  const currentBranch = git(resolved, "rev-parse --abbrev-ref HEAD");
  const branchesRaw = git(resolved, "branch --format=%(refname:short)");
  const branches = branchesRaw ? branchesRaw.split("\n").filter(Boolean) : [];

  // Try to detect default branch
  const defaultBranch =
    git(resolved, "symbolic-ref refs/remotes/origin/HEAD --short")?.replace("origin/", "") ||
    (branches.includes("main") ? "main" : branches.includes("master") ? "master" : currentBranch);

  return NextResponse.json({
    path: resolved,
    name: path.basename(resolved),
    isGit: true,
    repoUrl,
    defaultBranch,
    currentBranch,
    branches,
  });
}
