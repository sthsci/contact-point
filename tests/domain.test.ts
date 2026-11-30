import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyCommand,
  cleanFields,
  csvCell,
  digestRecord,
  scopeWorkspace,
} from "../lib/domain.ts";
import type { Session, WorkspaceData, Fields } from "../lib/domain.ts";
import { makeDemo } from "../lib/seed.ts";

const now = new Date("2026-11-30T12:00:00Z");
const fields: Fields = {
  meetingDate: "2026-11-20",
  format: "Face-to-face",
  supervisorsPresent: "Dr Maya Patel",
  discussion: "Discussed research progress and agreed the next experiments.",
  courses: "",
  nextMeeting: "2026-12-15",
};
async function fixture() {
  const data = await makeDemo(now);
  const s = (id: string): Session => ({
    person: data.people.find((p) => p.id === id)!,
    demo: true,
    identity: `account-${id}`,
  });
  const { data: draft, meetingId: id } = await applyCommand(
    data,
    s("student"),
    { action: "create", cycleId: "2026-11" },
    now,
  );
  return {
    draft,
    id: id!,
    student: s("student"),
    supervisor: s("supervisor"),
    other: s("supervisor-2"),
    admin: s("admin"),
  };
}
async function submitted() {
  const f = await fixture();
  const { data } = await applyCommand(
    f.draft,
    f.student,
    {
      action: "submit",
      id: f.id,
      revision: 1,
      fields,
      signature: {
        name: f.student.person.name,
        method: "typed",
        consent: true,
      },
    },
    now,
  );
  return { ...f, data };
}
test("student and supervisor sign exactly the same content; complete records are locked", async () => {
  const f = await submitted();
  const m = f.data.meetings.find((m) => m.id === f.id)!;
  assert.equal(m.status, "awaiting");
  assert.equal(m.studentSignature!.digest, await digestRecord(m));
  const { data } = await applyCommand(
    f.data,
    f.supervisor,
    {
      action: "approve",
      id: f.id,
      revision: 2,
      signature: {
        name: f.supervisor.person.name,
        method: "typed",
        consent: true,
      },
    },
    now,
  );
  const completed = data.meetings.find((m) => m.id === f.id)!;
  assert.equal(completed.status, "complete");
  assert.equal(
    completed.studentSignature!.digest,
    completed.supervisorSignature!.digest,
  );
  assert.equal(completed.supervisorSignature!.identity, f.supervisor.identity);
  await assert.rejects(
    applyCommand(
      data,
      f.student,
      { action: "save", id: f.id, revision: 2, fields },
      now,
    ),
    /locked/,
  );
  await assert.rejects(
    applyCommand(
      data,
      f.supervisor,
      { action: "return", id: f.id, revision: 2, feedback: "Edit" },
      now,
    ),
    /not awaiting/,
  );
});
test("students cannot sign for supervisors, and administrators cannot impersonate either signer", async () => {
  const f = await submitted();
  for (const session of [f.student, f.admin])
    await assert.rejects(
      applyCommand(
        f.data,
        session,
        { action: "approve", id: f.id, revision: 2 },
        now,
      ),
      /assigned supervisor/,
    );
  await assert.rejects(
    applyCommand(
      f.draft,
      f.admin,
      { action: "submit", id: f.id, revision: 1, fields },
      now,
    ),
    /Only the student/,
  );
});
test("unassigned supervisors cannot see or mutate another supervisor's record", async () => {
  const f = await submitted();
  assert.ok(
    !scopeWorkspace(f.data, f.other).meetings.some((m) => m.id === f.id),
  );
  await assert.rejects(
    applyCommand(
      f.data,
      f.other,
      { action: "approve", id: f.id, revision: 2 },
      now,
    ),
    /not found/,
  );
  assert.ok(
    scopeWorkspace(f.data, f.student).people.every((p) =>
      ["student", "supervisor"].includes(p.id),
    ),
  );
});
test("changes retain signed snapshots and require a new signature on the new content", async () => {
  const f = await submitted();
  const old = f.data.meetings.find((m) => m.id === f.id)!;
  const returned = await applyCommand(
    f.data,
    f.supervisor,
    {
      action: "return",
      id: f.id,
      revision: 2,
      feedback: "Add the agreed experiment.",
    },
    now,
  );
  const m = returned.data.meetings.find((m) => m.id === f.id)!;
  assert.equal(m.status, "returned");
  assert.equal(m.studentSignature, undefined);
  assert.equal(
    m.history.at(-1)!.snapshot!.studentSignature!.digest,
    old.studentSignature!.digest,
  );
  const revised = await applyCommand(
    returned.data,
    f.student,
    {
      action: "submit",
      id: f.id,
      revision: m.revision,
      fields: { ...fields, discussion: "Agreed experiment added." },
      signature: {
        name: f.student.person.name,
        method: "typed",
        consent: true,
      },
    },
    now,
  );
  assert.notEqual(
    revised.data.meetings.find((m) => m.id === f.id)!.studentSignature!.digest,
    old.studentSignature!.digest,
  );
  assert.equal(
    f.data.meetings.find((m) => m.id === f.id)!.status,
    "awaiting",
    "Original input must not mutate",
  );
});
test("signature requires consent and matching account name", async () => {
  const f = await fixture();
  for (const signature of [
    { name: "Someone Else", method: "typed", consent: true },
    { name: f.student.person.name, method: "typed", consent: false },
  ])
    await assert.rejects(
      applyCommand(
        f.draft,
        f.student,
        { action: "submit", id: f.id, revision: 1, fields, signature },
        now,
      ),
    );
});
test("drawn signatures persist normalised pen strokes and reject malformed or blank drawings", async () => {
  const f = await fixture();
  const signature = {
    name: f.student.person.name,
    method: "drawn",
    consent: true,
    strokes: [
      [
        [0.1, 0.2],
        [0.3, 0.5],
        [0.6, 0.3],
      ],
    ],
  };
  const result = await applyCommand(
    f.draft,
    f.student,
    { action: "submit", id: f.id, revision: 1, fields, signature },
    now,
  );
  assert.deepEqual(
    result.data.meetings.find((m) => m.id === f.id)!.studentSignature!.strokes,
    signature.strokes,
  );
  for (const strokes of [
    [],
    [
      [
        [0.1, 0.1],
        [0.1, 0.1],
      ],
    ],
    [
      [
        [0, 0],
        [8, 1],
      ],
    ],
    [
      [
        [0, 0],
        [NaN, 1],
      ],
    ],
  ])
    await assert.rejects(
      applyCommand(
        f.draft,
        f.student,
        {
          action: "submit",
          id: f.id,
          revision: 1,
          fields,
          signature: { ...signature, strokes },
        },
        now,
      ),
    );
});
test("invalid, future and reversed meeting dates are rejected, including supplied-form date issue", () => {
  for (const invalid of [
    { meetingDate: "2026-02-30" },
    { meetingDate: "2026-12-01" },
    { nextMeeting: "2026-11-20" },
    { nextMeeting: "2026-09-15" },
  ])
    assert.throws(() => cleanFields({ ...fields, ...invalid }, true, now));
  assert.doesNotThrow(() => cleanFields(fields, true, now));
  assert.throws(() => cleanFields({ ...fields, discussion: "   " }, true, now));
  assert.throws(() =>
    cleanFields({ ...fields, discussion: "x".repeat(12001) }, true, now),
  );
});
test("stale revisions, duplicate monthly records, and re-signing locked records fail", async () => {
  const f = await submitted();
  await assert.rejects(
    applyCommand(
      f.data,
      f.student,
      { action: "save", id: f.id, revision: 1, fields },
      now,
    ),
    /changed/,
  );
  await assert.rejects(
    applyCommand(
      f.data,
      f.student,
      { action: "create", cycleId: "2026-11" },
      now,
    ),
    /already have/,
  );
  await assert.rejects(
    applyCommand(
      f.data,
      f.student,
      { action: "submit", id: f.id, revision: 2, fields },
      now,
    ),
    /locked/,
  );
});
test("tampered signed fields cannot be countersigned", async () => {
  const f = await submitted();
  f.data.meetings.find((m) => m.id === f.id)!.fields.discussion = "Tampered";
  await assert.rejects(
    applyCommand(
      f.data,
      f.supervisor,
      { action: "approve", id: f.id, revision: 2 },
      now,
    ),
    /no longer matches/,
  );
});
test("only an administrator can open valid, unique reporting cycles", async () => {
  const f = await fixture();
  const cycle = { id: "2026-12", label: "ignored", due: "2026-12-31" };
  await assert.rejects(
    applyCommand(f.draft, f.student, { action: "cycle", cycle }, now),
    /Only the department/,
  );
  const r = await applyCommand(
    f.draft,
    f.admin,
    { action: "cycle", cycle },
    now,
  );
  assert.equal(r.data.cycles.at(-1)!.label, "December 2026");
  await assert.rejects(
    applyCommand(r.data, f.admin, { action: "cycle", cycle }, now),
    /already open/,
  );
});
test("CSV export neutralises formulas and escapes quotes", () => {
  for (const value of ["=1+1", " +SUM(A1)", "\t@cmd", "-2", "\n=1"])
    assert.ok(csvCell(value).startsWith("\"'"));
  assert.equal(csvCell('Name "Quoted"'), '"Name ""Quoted"""');
});
