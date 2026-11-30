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

const mail = async (role, body, origin = base) => {
  const response = await fetch(`${base}/api/notifications?persona=${role}`, {
    method: body ? "POST" : "GET",
    headers: { Cookie: cookie, ...(body ? { Origin: origin, "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let result;
  try { result = JSON.parse(text); } catch { result = { error: text }; }
  return { status: response.status, body: result };
};
assert.equal((await fetch(`${base}/api/notifications`)).status, 401);
for (const role of ["student", "supervisor"]) {
  assert.equal((await mail(role)).status, 403);
  assert.equal((await mail(role, { action: "preview", cycleId: winner.id, kind: "opening" })).status, 403);
}
assert.equal((await mail("admin", { action: "preview" }, "https://unrelated.example")).status, 403);
assert.equal((await mail("admin", { action: "preview", cycleId: winner.id, kind: "opening", recipient: "forged@example.test" })).status, 400);
const overview = await mail("admin");
assert.equal(overview.body.mode, "preview");
const preview = await mail("admin", { action: "preview", cycleId: winner.id, kind: "opening" });
assert.equal(preview.status, 200);
assert.ok(preview.body.messages.some(m => m.role === "student"));
assert.ok(preview.body.messages.some(m => m.role === "supervisor"));
const notice = { action: "create", cycleId: winner.id, kind: "opening", digest: preview.body.digest, requestId: crypto.randomUUID() };
assert.equal((await mail("admin", { ...notice, digest: "stale-preview" })).status, 409);
const campaign = await mail("admin", notice);
assert.equal(campaign.status, 200);
assert.deepEqual((await mail("admin", notice)).body, campaign.body);
assert.equal((await mail("admin", { ...notice, requestId: crypto.randomUUID() })).status, 409);
assert.equal((await mail("admin", { action: "process", campaignId: campaign.body.campaignId })).status, 403);
const history = await mail("admin");
const savedCampaign = history.body.campaigns.find(c => c.id === campaign.body.campaignId);
assert.equal(savedCampaign.deliveries.length, preview.body.messages.length);
assert.ok(savedCampaign.deliveries.every(d => d.status === "preview"));
console.log("PASS: email authentication, administrator-only access, CSRF, fixed recipients, preview validation, request replay, cooldown and demo delivery prevention.");

const absence = async (role, body, origin = base) => {
  const response = await fetch(`${base}/api/absences?persona=${role}`, { method: body ? "POST" : "GET", headers: { Cookie: cookie, ...(body ? { Origin: origin, "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const raw = await response.text(); let parsed;
  try { parsed = JSON.parse(raw); } catch { parsed = { error: raw }; }
  return { status: response.status, body: parsed };
};
assert.equal((await fetch(`${base}/api/absences`)).status, 401);
assert.equal((await absence("student", { action: "create", requestId: crypto.randomUUID() }, "https://unrelated.example")).status, 403);
assert.equal((await absence("admin", { action: "create", requestId: crypto.randomUUID() })).status, 403);
const requestId=crypto.randomUUID();
const newAbsence=await absence("student",{action:"create",requestId});assert.equal(newAbsence.status,200);
assert.equal((await absence("student",{action:"create",requestId})).body.requestId,requestId);
let a=newAbsence.body.requests.find(r=>r.id===requestId);
const absenceFields={from:"2030-06-02",to:"2030-06-10",returnUnknown:false,daysRequested:1};
const concurrent=await Promise.all([absence("student",{action:"save",id:a.id,revision:a.revision,fields:absenceFields}),absence("student",{action:"save",id:a.id,revision:a.revision,fields:absenceFields})]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
a=(await absence("student")).body.requests.find(r=>r.id===requestId);
const as=await absence("student",{action:"submit",id:a.id,revision:a.revision,fields:absenceFields,signature:{name:student.person.name,method:"typed",consent:true}});assert.equal(as.status,200);a=as.body.requests.find(r=>r.id===requestId);assert.equal(a.fields.daysRequested,9);
assert.equal((await absence("admin",{action:"approve",id:a.id,revision:a.revision,signature:{name:admin.person.name,method:"typed",consent:true}})).status,403);
const ar=await absence("supervisor",{action:"approve",id:a.id,revision:a.revision,signature:{name:supervisor.person.name,method:"typed",consent:true}});assert.equal(ar.status,200);a=ar.body.requests.find(r=>r.id===requestId);
assert.equal((await absence("admin",{action:"record",id:a.id,revision:a.revision,signature:{name:admin.person.name,method:"typed",consent:true}})).status,400);
const completeAbsence=await absence("admin",{action:"record",id:a.id,revision:a.revision,signature:{name:admin.person.name,method:"typed",consent:true},notification:{confirmed:true,date:today,reference:"Fictional integration test only"}});assert.equal(completeAbsence.status,200);a=completeAbsence.body.requests.find(r=>r.id===requestId);assert.equal(a.status,"recorded");assert.equal(a.adminSignature.digest,a.studentSignature.digest);
console.log("PASS: absence authentication, CSRF, role checks, idempotent creation, concurrent updates, inclusive days, all three signatures and explicit notification confirmation.");
