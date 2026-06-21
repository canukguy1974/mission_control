import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").default(""),
  repoPath: text("repo_path").notNull().default(""),
  repoUrl: text("repo_url").default(""),
  defaultBranch: text("default_branch").default("main"),
  currentFocus: text("current_focus").default(""),
  nextAction: text("next_action").default(""),
  lastCaptureAt: text("last_capture_at"),
  color: text("color").notNull().default("#6E56CF"),
  icon: text("icon").default("folder"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").default(""),
  status: text("status", { enum: ["backlog", "todo", "in_progress", "done", "cancelled"] }).notNull().default("todo"),
  priority: text("priority", { enum: ["urgent", "high", "medium", "low", "none"] }).notNull().default("none"),
  assignee: text("assignee", { enum: ["user", "ai"] }).notNull().default("user"),
  label: text("label").default(""),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

export const captures = sqliteTable("captures", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  sourceType: text("source_type", { enum: ["note", "transcript", "image"] }).notNull().default("note"),
  title: text("title").notNull(),
  rawContent: text("raw_content").notNull().default(""),
  summary: text("summary").default(""),
  suggestedNextAction: text("suggested_next_action").default(""),
  suggestedTaskTitle: text("suggested_task_title").default(""),
  suggestedTaskDescription: text("suggested_task_description").default(""),
  taskId: text("task_id").references(() => tasks.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type Capture = typeof captures.$inferSelect;
export type NewCapture = typeof captures.$inferInsert;
