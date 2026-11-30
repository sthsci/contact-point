import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { makeDemo } from "../lib/seed.ts";
import { scopeWorkspace } from "../lib/domain.ts";
import type { Session } from "../lib/domain.ts";
import { prepareNotice } from "../lib/notifications.ts";
import { recordPath, signInPath } from "../lib/links.ts";
import {
  dispatchMail,
  mailConfiguration,
} from "../lib/server/microsoft-mail.ts";
import {
  queueCampaign,
  claimDelivery,
  finishDelivery,
  campaignHistory,
  cancelQueued,
  getCampaign,
} from "../lib/server/outbox.ts";

const now = new Date("2026-11-30T12:00:00Z");
const env = {
  MAIL_MODE: "microsoft365",
  MAIL_TENANT_ID: "11111111-1111-1111-1111-111111111111",
  MAIL_CLIENT_ID: "22222222-2222-2222-2222-222222222222",
  MAIL_CLIENT_SECRET: "fictional-test-secret",
  MAIL_SENDER: "department@example.test",
  APP_BASE_URL: "https://application.example.test",
};
async function fixture() {
  const data = await makeDemo(now);
  const session: Session = {
    person: data.people.find((p) => p.role === "admin")!,
    identity: "fictional-admin",
    demo: false,
  };
  return {
    data,
    session,
    preview: await prepareNotice(data, "2026-11", "opening", env.APP_BASE_URL),
  };
}
function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(
      new URL("../drizzle/0002_rapid_whiplash.sql", import.meta.url),
      "utf8",
    ),
  );
  // Execute the production outbox SQL against SQLite, including its transaction
  // and compare-and-swap semantics; no provider or real mailbox is involved.
  class Statement {
    query: string;
    values: (string | number | null)[] = [];
    constructor(query: string) {
      this.query = query;
    }
    bind(...values: (string | number | null)[]) {
      this.values = values;
      return this;
    }
    async first() {
      return sql.prepare(this.query).get(...this.values) || null;
    }
    async all() {
      return { results: sql.prepare(this.query).all(...this.values) };
    }
    execute() {
      const r = sql.prepare(this.query).run(...this.values);
      return { meta: { changes: Number(r.changes) } };
    }
    async run() {
      return this.execute();
    }
  }
  const db = {
    prepare: (query: string) => new Statement(query),
    batch: async (statements: Statement[]) => {
      sql.exec("BEGIN");
      try {
        const rows = statements.map((s) => s.execute());
        sql.exec("COMMIT");
        return rows;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  } as unknown as D1Database;
  return { db, sql };
}
test("record links contain only an identifier, survive sign-in and grant no extra access", async () => {
  const { data } = await fixture();
  const record = data.meetings.find((m) => m.supervisorId === "supervisor")!;
  const path = recordPath(record.id);
  assert.deepEqual(
    [...new URL(path, env.APP_BASE_URL).searchParams.keys()],
    ["record"],
  );
  assert.equal(
    new URL(
      signInPath("/", `?record=${record.id}`),
      env.APP_BASE_URL,
    ).searchParams.get("return_to"),
    path,
  );
  const unrelated = data.people.find(
    (p) => p.role === "supervisor" && p.id !== record.supervisorId,
  )!;
  assert.ok(
    !scopeWorkspace(data, {
      person: unrelated,
      identity: "other",
      demo: false,
    }).meetings.some((m) => m.id === record.id),
  );
});
test("notices include both roles, deduplicate supervisors, omit meeting content and exclude completed records from reminders", async () => {
  const { data, preview } = await fixture();
  const students = data.people.filter((p) => p.role === "student");
  assert.equal(
    preview.messages.length,
    students.length + new Set(students.map((p) => p.supervisorId)).size,
  );
  assert.equal(
    new Set(preview.messages.map((m) => m.recipient)).size,
    preview.messages.length,
  );
  for (const message of preview.messages) {
    assert.ok(message.body.includes("Sign in with your assigned account"));
    assert.ok(!message.body.includes("passport"));
    for (const record of data.meetings)
      if (record.fields.discussion)
        assert.ok(!message.body.includes(record.fields.discussion));
  }
  const reminder = await prepareNotice(
    data,
    "2026-11",
    "reminder",
    env.APP_BASE_URL,
  );
  for (const m of data.meetings.filter(
    (m) => m.cycleId === "2026-11" && m.status === "complete",
  ))
    assert.ok(!reminder.messages.some((p) => p.personId === m.studentId));
  data.people.find((p) => p.role === "student")!.email = "invalid\naddress";
  await assert.rejects(
    prepareNotice(data, "2026-11", "opening", env.APP_BASE_URL),
    /valid, distinct/,
  );
});
test("preview fingerprints change with addresses, deadlines and reminder eligibility", async () => {
  const { data, preview } = await fixture();
  data.cycles.find((c) => c.id === "2026-11")!.due = "2026-12-01";
  assert.notEqual(
    (await prepareNotice(data, "2026-11", "opening", env.APP_BASE_URL)).digest,
    preview.digest,
  );
  const p = await prepareNotice(data, "2026-11", "opening", env.APP_BASE_URL);
  data.people.find((p) => p.role === "student")!.email = "changed@example.test";
  assert.notEqual(
    (await prepareNotice(data, "2026-11", "opening", env.APP_BASE_URL)).digest,
    p.digest,
  );
});
test("mail defaults to disabled, demo always previews, and configuration rejects unsafe links or endpoints", async () => {
  assert.equal(
    mailConfiguration({}, false, "http://localhost").mode,
    "disabled",
  );
  assert.equal(
    mailConfiguration(env, true, "http://localhost").mode,
    "preview",
  );
  for (const overrides of [
    { APP_BASE_URL: "http://example.test" },
    { APP_BASE_URL: "https://user:password@example.test" },
    { APP_BASE_URL: "https://example.test/?token=secret" },
    { MAIL_TENANT_ID: "../common" },
    { MAIL_CLIENT_SECRET: "" },
  ])
    assert.equal(
      mailConfiguration({ ...env, ...overrides }, false, "").mode,
      "disabled",
    );
  const { preview } = await fixture();
  let called = false;
  await dispatchMail({}, preview.messages[0], (async () => {
    called = true;
    throw new Error();
  }) as typeof fetch);
  assert.equal(called, false);
});
test("Microsoft 365 sends one plain-text message per recipient and records acceptance without claiming delivery", async () => {
  const { preview } = await fixture();
  const calls: { url: string; init?: RequestInit }[] = [];
  const transport = (async (
    url: string | URL | Request,
    init?: RequestInit,
  ) => {
    calls.push({ url: String(url), init });
    return calls.length === 1
      ? Response.json({ access_token: "test-only-token" })
      : new Response(null, { status: 202 });
  }) as typeof fetch;
  const result = await dispatchMail(env, preview.messages[0], transport);
  assert.equal(result.status, "accepted");
  assert.match(result.detail, /not been verified/);
  assert.match(calls[0].url, /^https:\/\/login.microsoftonline.com\//);
  assert.match(
    calls[1].url,
    /^https:\/\/graph.microsoft.com\/v1.0\/users\/department%40example.test\/sendMail$/,
  );
  const body = JSON.parse(calls[1].init!.body as string);
  assert.equal(body.message.toRecipients.length, 1);
  assert.equal(body.message.body.contentType, "Text");
  assert.equal(body.message.ccRecipients, undefined);
  assert.equal(body.message.attachments, undefined);
  assert.equal(body.saveToSentItems, true);
});
test("transport failure distinguishes a rejected request from uncertain submission, without retrying", async () => {
  const { preview } = await fixture();
  for (const response of [403, 429, 500, "timeout"]) {
    let calls = 0;
    const result = await dispatchMail(env, preview.messages[0], (async () => {
      calls++;
      if (calls === 1) return Response.json({ access_token: "test" });
      if (response === "timeout") throw new Error("test network failure");
      return new Response(null, { status: response as number });
    }) as typeof fetch);
    assert.equal(calls, 2);
    assert.equal(
      result.status,
      response === 403 || response === 429 ? "failed" : "uncertain",
    );
  }
});
test("outbox is scoped, idempotent and prevents double claims or repeat notices during its cooldown", async () => {
  const { preview, session } = await fixture();
  const { db, sql } = database();
  try {
    const id = crypto.randomUUID();
    await Promise.all([
      queueCampaign(db, "one", preview, session, "microsoft365", id, now),
      queueCampaign(db, "one", preview, session, "microsoft365", id, now),
    ]);
    assert.equal(
      (await campaignHistory(db, "one"))[0].deliveries.length,
      preview.messages.length,
    );
    assert.equal(await getCampaign(db, "two", id), null);
    assert.equal((await campaignHistory(db, "two")).length, 0);
    await assert.rejects(
      queueCampaign(
        db,
        "one",
        preview,
        session,
        "microsoft365",
        crypto.randomUUID(),
        now,
      ),
      /ten minutes/,
    );
    const claims = await Promise.all([
      claimDelivery(db, "one", id, now),
      claimDelivery(db, "one", id, now),
    ]);
    assert.equal(claims.filter(Boolean).length, 1);
    const claimed = claims.find(Boolean)!;
    await finishDelivery(db, "one", claimed.id, {
      status: "accepted",
      detail: "Accepted in test.",
    });
    await queueCampaign(db, "one", preview, session, "microsoft365", id, now);
    assert.equal(
      (await campaignHistory(db, "one"))[0].deliveries.filter(
        (d) => d.status === "accepted",
      ).length,
      1,
    );
    await cancelQueued(db, "two", id);
    assert.equal(
      (await campaignHistory(db, "one"))[0].deliveries.filter(
        (d) => d.status === "queued",
      ).length,
      preview.messages.length - 1,
    );
    await cancelQueued(db, "one", id);
    assert.equal(await claimDelivery(db, "one", id), null);
    assert.equal(
      (await campaignHistory(db, "one"))[0].deliveries.filter(
        (d) => d.status === "accepted",
      ).length,
      1,
    );
  } finally {
    sql.close();
  }
});
test("preview campaigns cannot create live queued messages; interrupted claims stay uncertain and are not reclaimed", async () => {
  const { preview, session, data } = await fixture();
  const { db, sql } = database();
  try {
    const id = crypto.randomUUID();
    await queueCampaign(db, "preview", preview, session, "preview", id, now);
    assert.equal(await claimDelivery(db, "preview", id), null);
    assert.ok(
      (await campaignHistory(db, "preview"))[0].deliveries.every(
        (d) => d.status === "preview",
      ),
    );
    await assert.rejects(
      queueCampaign(
        db,
        "disabled",
        preview,
        session,
        "disabled",
        crypto.randomUUID(),
        now,
      ),
      /disabled/,
    );
    await assert.rejects(
      queueCampaign(
        db,
        "forged",
        preview,
        { ...session, person: data.people.find((p) => p.role === "student")! },
        "microsoft365",
        crypto.randomUUID(),
        now,
      ),
      /administrator/,
    );
    const live = crypto.randomUUID();
    await queueCampaign(
      db,
      "live",
      preview,
      session,
      "microsoft365",
      live,
      now,
    );
    const claimed = await claimDelivery(db, "live", live, new Date(0));
    assert.equal(
      (await campaignHistory(db, "live"))[0].deliveries.find(
        (d) => d.id === claimed?.id,
      )!.status,
      "uncertain",
    );
    assert.notEqual((await claimDelivery(db, "live", live))?.id, claimed?.id);
  } finally {
    sql.close();
  }
});
