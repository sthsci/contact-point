import test from "node:test";
import assert from "node:assert/strict";
import { createSimulator } from "../lib/simulator.ts";
import { londonDate } from "../lib/domain.ts";

const origin = "https://example.test/contact-point";
const sign = (name: string) => ({ name, method: "typed", consent: true });
async function send(sim: Awaited<ReturnType<typeof createSimulator>>, path: string, body?: unknown) {
  const response = await sim.request(path, body ? { method: "POST", body: JSON.stringify(body) } : undefined);
  return { status: response.status, body: await response.json() as any };
}
test("simulator reuses meeting rules, scoped views and matching signatures without a network", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("Simulator attempted a network request"); };
  try {
    const sim = await createSimulator(origin);
    const initial = (await send(sim, "/api/workspace?persona=student")).body;
    assert.equal(initial.person.name, "Alex Morgan");
    assert.equal(initial.meetings.length, 0);
    const created = await send(sim, "/api/workspace?persona=student", { action: "create", cycleId: initial.cycles[0].id, version: initial.version });
    assert.equal(created.status, 200, JSON.stringify(created.body));
    let r = created.body;
    const id = r.meetingId;
    const nextMeeting = londonDate(new Date(Date.now() + 7 * 86400000));
    const fields = { meetingDate: londonDate(), format: "Face-to-face", supervisorsPresent: "Dr Maya Patel", discussion: "Fictional simulator meeting.", courses: "", nextMeeting };
    const submitted = await send(sim, "/api/workspace?persona=student", { action: "submit", id, revision: 1, version: r.version, fields, signature: sign("Alex Morgan") });
    assert.equal(submitted.status, 200, JSON.stringify(submitted.body));
    r = submitted.body;
    const supervisor = (await send(sim, "/api/workspace?persona=supervisor")).body;
    assert.ok(supervisor.meetings.every((m: any) => m.supervisorId === "supervisor"));
    assert.equal((await send(sim, "/api/workspace?persona=student", { action: "approve", id, revision: 2, version: r.version, signature: sign("Alex Morgan") })).status, 403);
    r = (await send(sim, "/api/workspace?persona=supervisor", { action: "approve", id, revision: 2, version: r.version, signature: sign("Dr Maya Patel") })).body;
    const complete = r.meetings.find((m: any) => m.id === id);
    assert.equal(complete.status, "complete");
    assert.equal(complete.studentSignature.digest, complete.supervisorSignature.digest);
    assert.equal((await send(sim, "/api/workspace?persona=student", { action: "save", id, revision: 2, version: initial.version, fields })).status, 409);
    assert.equal((await send(sim, "https://graph.microsoft.com/v1.0/users")).status, 403);
  } finally { globalThis.fetch = originalFetch; }
});

test("simulator absence can be signed by all three roles and amended with retained history", async () => {
  const sim = await createSimulator(origin);
  const id = crypto.randomUUID();
  const endpoint = (role: string) => `/api/absences?persona=${role}`;
  const create = { action: "create", requestId: id };
  assert.equal((await send(sim, endpoint("admin"), create)).status, 403);
  await send(sim, endpoint("student"), create);
  const replay = await send(sim, endpoint("student"), create);
  assert.equal(replay.body.requests.length, 1);
  let r = replay.body.requests[0];
  const mutate = async (role: string, action: string, extra = {}) => {
    const result = await send(sim, endpoint(role), { action, id, revision: r.revision, ...extra });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    r = result.body.requests.find((a: any) => a.id === id);
  };
  await mutate("student", "submit", { fields: { from: londonDate(), to: "", returnUnknown: true, daysRequested: 5 }, signature: sign("Alex Morgan") });
  await mutate("supervisor", "approve", { signature: sign("Dr Maya Patel") });
  assert.equal((await send(sim, endpoint("admin"), { action: "record", id, revision: r.revision, signature: sign("Jordan Ellis") })).status, 400);
  await mutate("admin", "record", { signature: sign("Jordan Ellis"), notification: { confirmed: true, date: londonDate(), reference: "Simulation only" } });
  assert.equal(r.status, "recorded");
  await mutate("student", "amend", { feedback: "Confirm the return date" });
  assert.equal(r.studentSignature, undefined);
  assert.ok(r.history.some((e: any) => e.snapshot?.adminSignature));
});

test("simulator email stays preview-only, preserves base paths and rejects stale previews", async () => {
  const sim = await createSimulator(origin);
  const data = (await send(sim, "/api/workspace")).body;
  const endpoint = "/api/notifications?persona=admin";
  assert.equal((await send(sim, "/api/notifications?persona=student")).status, 403);
  const request = { action: "preview", cycleId: data.cycles[0].id, kind: "opening" };
  const preview = (await send(sim, endpoint, request)).body;
  assert.ok(preview.messages.some((m: any) => m.role === "supervisor"));
  assert.ok(preview.messages.every((m: any) => m.body.includes(origin + "/?")));
  const create = { ...request, action: "create", digest: preview.digest, requestId: crypto.randomUUID() };
  assert.equal((await send(sim, endpoint, { ...create, digest: "stale" })).status, 409);
  const saved = await send(sim, endpoint, create);
  assert.equal(saved.status, 200);
  await send(sim, endpoint, create);
  const history = (await send(sim, endpoint)).body;
  assert.equal(history.mode, "preview");
  assert.equal(history.campaigns.length, 1);
  assert.ok(history.campaigns[0].deliveries.every((d: any) => d.status === "preview"));
  assert.equal((await send(sim, endpoint, { action: "process", campaignId: saved.body.campaignId })).status, 403);
  const fresh = await createSimulator(origin);
  assert.equal((await send(fresh, endpoint)).body.campaigns.length, 0);
});
