import { NextRequest, NextResponse } from "next/server";
import { execSync } from "child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import path from "path";
import { generateCompletion } from "@/lib/ai";

function readFileSafe(filePath: string, maxBytes = 3000): string | null {
  try {
    if (!existsSync(filePath)) return null;
    const buf = readFileSync(filePath);
    return buf.subarray(0, maxBytes).toString("utf-8");
  } catch {
    return null;
  }
}

function git(cwd: string, cmd: string): string | null {
  try {
    return execSync(`git ${cmd}`, { cwd, encoding: "utf-8", timeout: 5000 }).trim();
  } catch {
    return null;
  }
}

function getTreeStructure(dir: string, depth = 2, prefix = ""): string {
  if (depth < 0) return "";
  const lines: string[] = [];
  try {
    const entries = readdirSync(dir).filter(
      (e) => !e.startsWith(".") && e !== "node_modules" && e !== "__pycache__" && e !== "dist" && e !== "build" && e !== ".next"
    );
    for (const entry of entries.slice(0, 25)) {
      const full = path.join(dir, entry);
      const isDir = statSync(full).isDirectory();
      lines.push(`${prefix}${isDir ? "📁" : "📄"} ${entry}`);
      if (isDir && depth > 0) {
        lines.push(getTreeStructure(full, depth - 1, prefix + "  "));
      }
    }
  } catch { /* ignore */ }
  return lines.filter(Boolean).join("\n");
}

export async function POST(req: NextRequest) {
  const { repoPath } = await req.json();

  if (!repoPath || !existsSync(repoPath)) {
    return NextResponse.json({ error: "Invalid repo path" }, { status: 400 });
  }

  // Gather repo context
  const readme =
    readFileSafe(path.join(repoPath, "README.md")) ||
    readFileSafe(path.join(repoPath, "readme.md")) ||
    readFileSafe(path.join(repoPath, "README.rst")) ||
    null;

  const packageJson = readFileSafe(path.join(repoPath, "package.json"));
  const pyproject = readFileSafe(path.join(repoPath, "pyproject.toml"));
  const cargoToml = readFileSafe(path.join(repoPath, "Cargo.toml"));
  const goMod = readFileSafe(path.join(repoPath, "go.mod"));
  const gemfile = readFileSafe(path.join(repoPath, "Gemfile"));

  const recentLog = git(repoPath, "log --oneline -15");
  const tree = getTreeStructure(repoPath);
  const dirName = path.basename(repoPath);

  // Build context string
  const sections: string[] = [];
  sections.push(`Project directory: ${dirName}`);

  if (tree) sections.push(`File structure:\n${tree}`);
  if (readme) sections.push(`README:\n${readme}`);
  if (packageJson) {
    try {
      const pkg = JSON.parse(packageJson);
      sections.push(
        `package.json: name=${pkg.name || "?"}, description="${pkg.description || ""}"` +
        `\nDependencies: ${Object.keys(pkg.dependencies || {}).join(", ")}` +
        `\nDev deps: ${Object.keys(pkg.devDependencies || {}).join(", ")}` +
        (pkg.scripts ? `\nScripts: ${Object.keys(pkg.scripts).join(", ")}` : "")
      );
    } catch {
      sections.push(`package.json:\n${packageJson}`);
    }
  }
  if (pyproject) sections.push(`pyproject.toml:\n${pyproject}`);
  if (cargoToml) sections.push(`Cargo.toml:\n${cargoToml}`);
  if (goMod) sections.push(`go.mod:\n${goMod}`);
  if (gemfile) sections.push(`Gemfile:\n${gemfile}`);
  if (recentLog) sections.push(`Recent commits:\n${recentLog}`);

  const context = sections.join("\n\n---\n\n");

  const prompt = `You are analyzing a software project. Based on the following project information, write a concise description (2-4 sentences) explaining what this project is, what technologies it uses, and its purpose. Be specific and factual. Do not use filler phrases.

${context}

Project description:`;

  try {
    const description = await generateCompletion(prompt);
    return NextResponse.json({ description, context: sections.map((s) => s.split("\n")[0]) });
  } catch (err) {
    return NextResponse.json(
      { error: `AI generation failed: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
}
