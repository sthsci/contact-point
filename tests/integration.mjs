import assert from "node:assert/strict";

const base = process.env.CONTACT_POINT_TEST_URL || "http://127.0.0.1:5173";
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname))
  throw new Error("Integration tests only write to a local demo.");
const auth = await fetch(`${base}/signin-with-chatgpt?return_to=/`, {
  redirect: "manual",
});
const cookie = auth.headers.get("set-cookie")?.split(";")[0];
assert.ok(cookie, "Start npm run dev for local simulated sign-in");
const get = async (role) => {
  const r = await fetch(`${base}/api/workspace?persona=${role}`, {
    headers: { Cookie: cookie },
  });
  assert.equal(r.status, 200);
  return r.json();
};
const post = async (role, body, origin = base) => {
  const r = await fetch(`${base}/api/workspace?persona=${role}`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    result = { error: text };
  }
  return { status: r.status, body: result };
};
assert.equal((await fetch(`${base}/api/workspace`)).status, 401);
assert.equal(
  (await post("admin", {}, "https://unrelated.example")).status,
  403,
);
let admin = await get("admin");
assert.equal(admin.demo, true);
const available = Array.from(
  { length: 120 },
  (_, i) =>
    `${2030 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`,
).filter((id) => !admin.cycles.some((c) => c.id === id));
const cycles = available
  .slice(0, 2)
  .map((id) => ({ id, label: "ignored", due: `${id}-28` }));
assert.equal(cycles.length, 2);
const race = await Promise.all(
  cycles.map((cycle) =>
    post("admin", { action: "cycle", cycle, version: admin.version }),
  ),
);
assert.deepEqual(
  race.map((r) => r.status).sort(),
  [200, 409],
  "A stale write must not overwrite a concurrent write",
);
admin = await get("admin");
const winner = cycles.find((c) => admin.cycles.some((x) => x.id === c.id));
assert.equal(
  cycles.filter((c) => admin.cycles.some((x) => x.id === c.id)).length,
  1,
);
const student = await get("student");
assert.equal(student.people.filter((p) => p.role === "student").length, 1);
const created = await post("student", {
  action: "create",
  cycleId: winner.id,
  version: student.version,
});
assert.equal(created.status, 200);
const m = created.body.meetings.find((m) => m.id === created.body.meetingId);
const forged = await post("admin", {
  action: "submit",
  id: m.id,
  revision: 1,
  version: created.body.version,
});
assert.equal(forged.status, 403);
const today = new Date().toISOString().slice(0, 10);
const next = new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
const fields = {
  meetingDate: today,
  format: "Face-to-face",
  supervisorsPresent: "Dr Maya Patel",
  discussion: "Local integration test: concurrent draft write.",
  courses: "",
  nextMeeting: next,
};
const saves = await Promise.all(
  ["A", "B"].map((suffix) =>
    post("student", {
      action: "save",
      id: m.id,
      revision: 1,
      fields: { ...fields, discussion: fields.discussion + suffix },
      version: created.body.version,
    }),
  ),
);
assert.deepEqual(saves.map((r) => r.status).sort(), [200, 409]);
const saved = await get("student");
const updated = saved.meetings.find((r) => r.id === m.id);
assert.equal(updated.revision, 2);
assert.equal(updated.history.length, 2);
const signed = await post("student", {
  action: "submit",
  id: m.id,
  revision: 2,
  version: saved.version,
  fields: updated.fields,
  signature: { name: saved.person.name, method: "typed", consent: true },
});
assert.equal(signed.status, 200);
const supervisor = await get("supervisor");
const approved = await post("supervisor", {
  action: "approve",
  id: m.id,
  revision: 3,
  version: supervisor.version,
  signature: { name: supervisor.person.name, method: "typed", consent: true },
});
assert.equal(approved.status, 200);
const final = (await get("admin")).meetings.find((r) => r.id === m.id);
assert.equal(final.status, "complete");
assert.equal(final.studentSignature.digest, final.supervisorSignature.digest);
console.log(
  "PASS: anonymous access, CSRF, role isolation, concurrent cycle and record writes, persistence, and both signatures.",
);
