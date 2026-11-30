import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

// Atomic compare-and-swap keeps transitions, signatures and audit events together.
export const workspaces = sqliteTable("workspaces", {
  id: text("id").primaryKey(),
  document: text("document").notNull(),
  version: integer("version").notNull().default(0),
  writeToken: text("write_token").notNull().default(""),
});

// Each record has its own row so a department is not limited to one JSON cell.
// Its signed versions and history remain atomic within that row.
export const records = sqliteTable(
  "records",
  {
    id: text("id").primaryKey(),
    workspace: text("workspace").notNull(),
    studentId: text("student_id").notNull(),
    supervisorId: text("supervisor_id").notNull(),
    cycleId: text("cycle_id").notNull(),
    document: text("document").notNull(),
  },
  (table) => [
    uniqueIndex("record_per_student_month").on(
      table.workspace,
      table.studentId,
      table.cycleId,
    ),
    index("record_workspace").on(table.workspace),
  ],
);

// Operator-provisioned membership. Browser-supplied roles are never trusted.
export const memberships = sqliteTable("memberships", {
  identity: text("identity").primaryKey(),
  workspace: text("workspace").notNull(),
  personId: text("person_id").notNull(),
});
