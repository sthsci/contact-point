import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

// Generates SQL for review; never connects to or mutates a live service.
const [input, output] = process.argv.slice(2);
if (!input || !output)
  throw new Error(
    "Usage: node scripts/provision.mjs work/roster.json work/provision.sql",
  );
const roster = JSON.parse(await readFile(input, "utf8"));
const { workspace, people, memberships, cycles = [] } = roster;
if (typeof workspace !== "string" || !/^[a-z][a-z0-9-]{2,80}$/.test(workspace))
  throw new Error(
    "Use a department workspace slug (3–81 lowercase letters, digits or hyphens).",
  );
if (
  !Array.isArray(people) ||
  !people.length ||
  !Array.isArray(memberships) ||
  !memberships.length ||
  !Array.isArray(cycles)
)
  throw new Error("Provide people, memberships and cycles arrays.");
const peopleIds = new Set();
const identityIds = new Set();
const assigned = new Set();
for (const p of people) {
  if (!p || typeof p.id !== "string" || !p.id || peopleIds.has(p.id))
    throw new Error("Each person needs a unique id.");
  if (
    typeof p.name !== "string" ||
    !p.name.trim() ||
    p.name.length > 160 ||
    typeof p.email !== "string" ||
    !p.email.includes("@") ||
    !["admin", "student", "supervisor"].includes(p.role)
  )
    throw new Error("Each person needs a full name, email and valid role.");
  peopleIds.add(p.id);
}
if (!people.some((p) => p.role === "admin"))
  throw new Error("Provide at least one administrator.");
for (const p of people.filter((p) => p.role === "student"))
  if (!people.some((s) => s.id === p.supervisorId && s.role === "supervisor"))
    throw new Error("Every student needs an assigned supervisor.");
for (const m of memberships) {
  if (
    typeof m.identity !== "string" ||
    !m.identity ||
    m.identity.includes("REPLACE") ||
    m.identity.includes("@") ||
    identityIds.has(m.identity) ||
    !peopleIds.has(m.personId) ||
    assigned.has(m.personId)
  )
    throw new Error(
      "Bind each person to one unique stable identity from /api/identity. Replace all placeholders.",
    );
  identityIds.add(m.identity);
  assigned.add(m.personId);
}
if (assigned.size !== peopleIds.size)
  throw new Error("Each person needs an identity binding.");
const seenCycles = new Set();
for (const c of cycles) {
  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(c.id) ||
    seenCycles.has(c.id) ||
    typeof c.label !== "string" ||
    !c.label.trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(c.due) ||
    !Number.isFinite(Date.parse(c.due)) ||
    new Date(c.due).toISOString().slice(0, 10) !== c.due ||
    c.due < `${c.id}-01`
  )
    throw new Error(
      "Cycles need unique YYYY-MM ids, labels and valid deadlines.",
    );
  seenCycles.add(c.id);
}
const literal = (value) => "'" + String(value).replaceAll("'", "''") + "'";
const lines = [
  "-- Operator-reviewed initial provisioning. Fails on existing workspace or membership.",
  `INSERT INTO workspaces (id, document, version, write_token) VALUES (${literal(workspace)}, ${literal(JSON.stringify({ people, cycles, meetings: [] }))}, 0, '');`,
  ...memberships.map(
    (m) =>
      `INSERT INTO memberships (identity, workspace, person_id) VALUES (${literal(m.identity)}, ${literal(workspace)}, ${literal(m.personId)});`,
  ),
];
await mkdir(dirname(output), { recursive: true });
await writeFile(output, lines.join("\n") + "\n", { flag: "wx", mode: 0o600 });
console.log(
  `Created ${output}. Review and apply with the database operator. No live data was changed.`,
);
