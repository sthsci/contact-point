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

// An approved message batch and its individual dispatch outcomes. No meeting notes.
export const emailCampaigns = sqliteTable(
  "email_campaigns",
  {
    id: text("id").primaryKey(),
    workspace: text("workspace").notNull(),
    cycleId: text("cycle_id").notNull(),
    kind: text("kind").notNull(),
    mode: text("mode").notNull(),
    digest: text("digest").notNull(),
    createdAt: text("created_at").notNull(),
    createdBy: text("created_by").notNull(),
    identity: text("identity").notNull(),
  },
  (table) => [
    index("email_campaign_workspace").on(table.workspace, table.createdAt),
  ],
);

export const emailDeliveries = sqliteTable(
  "email_deliveries",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => emailCampaigns.id),
    workspace: text("workspace").notNull(),
    document: text("document").notNull(),
    status: text("status").notNull(),
    claimedAt: text("claimed_at"),
    finishedAt: text("finished_at"),
    detail: text("detail"),
  },
  (table) => [
    index("email_delivery_queue").on(
      table.workspace,
      table.campaignId,
      table.status,
    ),
  ],
);

export const absenceRequests = sqliteTable(
  "absence_requests",
  {
    id: text("id").primaryKey(),
    workspace: text("workspace").notNull(),
    studentId: text("student_id").notNull(),
    supervisorId: text("supervisor_id").notNull(),
    revision: integer("revision").notNull(),
    document: text("document").notNull(),
  },
  (table) => [index("absence_workspace").on(table.workspace)],
);
