import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import fs from "fs";
import path from "path";

function safeExec(sqlite: Database.Database, sql: string) {
  try {
    sqlite.exec(sql);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes("duplicate column name")) {
      throw error;
    }
  }
}

const defaultDbPath = path.join(/* turbopackIgnore: true */ process.cwd(), "..", "data", "mission-control.db");
const dbPath = process.env.MISSION_CONTROL_DB_PATH || defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

// Create tables if they don't exist
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT DEFAULT '',
    repo_path TEXT NOT NULL DEFAULT '',
    repo_url TEXT DEFAULT '',
    default_branch TEXT DEFAULT 'main',
    current_focus TEXT DEFAULT '',
    next_action TEXT DEFAULT '',
    last_capture_at TEXT,
    color TEXT NOT NULL DEFAULT '#6E56CF',
    icon TEXT DEFAULT 'folder',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo',
    priority TEXT NOT NULL DEFAULT 'none',
    assignee TEXT NOT NULL DEFAULT 'user',
    label TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS captures (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    source_type TEXT NOT NULL DEFAULT 'note',
    title TEXT NOT NULL,
    raw_content TEXT NOT NULL DEFAULT '',
    summary TEXT DEFAULT '',
    suggested_next_action TEXT DEFAULT '',
    suggested_task_title TEXT DEFAULT '',
    suggested_task_description TEXT DEFAULT '',
    task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );
`);

// Migrate: add project columns if missing
const cols = sqlite.prepare("PRAGMA table_info(projects)").all() as { name: string }[];
const colNames = cols.map((c) => c.name);
if (!colNames.includes("repo_path")) {
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN repo_path TEXT NOT NULL DEFAULT ''`);
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN repo_url TEXT DEFAULT ''`);
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN default_branch TEXT DEFAULT 'main'`);
}
if (!colNames.includes("current_focus")) {
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN current_focus TEXT DEFAULT ''`);
}
if (!colNames.includes("next_action")) {
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN next_action TEXT DEFAULT ''`);
}
if (!colNames.includes("last_capture_at")) {
  safeExec(sqlite, `ALTER TABLE projects ADD COLUMN last_capture_at TEXT`);
}

const captureCols = sqlite.prepare("PRAGMA table_info(captures)").all() as { name: string }[];
const captureColNames = captureCols.map((c) => c.name);
if (!captureColNames.includes("task_id")) {
  safeExec(sqlite, `ALTER TABLE captures ADD COLUMN task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL`);
}

export const db = drizzle(sqlite, { schema });
