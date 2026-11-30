# International students visa compliance

**Academic engagement monitoring and supervisory meeting records.**

This application supports the documentation of postgraduate academic engagement through a shared supervisory meeting record. Students record the meeting and provide an electronic signature. Assigned supervisors review and countersign the same version. Departmental administrators monitor completion and export the monthly register.

This is an independent Life Sciences prototype, not an official Imperial College London service.

[Open the private demo](https://contact-point-life-sciences.elephes.chatgpt.site) · [Administrator guide](docs/ADMIN_GUIDE.md) · [Student guide](docs/STUDENT_GUIDE.md) · [Supervisor guide](docs/SUPERVISOR_GUIDE.md)

The hosted demo is owner-private. Its three perspectives use fictional people in the owner's isolated sandbox. Other people cannot use that link until the owner explicitly shares the Site with them. The source repository is also private; sharing the Site and sharing this repository are separate actions.

## Start with your role

| Role | What to do | Instructions |
| --- | --- | --- |
| Student | Choose the month, complete the meeting details, save and sign. | [Student guide](docs/STUDENT_GUIDE.md) |
| Supervisor | Open a record awaiting review, check it, then sign or request a correction. | [Supervisor guide](docs/SUPERVISOR_GUIDE.md) |
| Administrator | Check people, open a reporting month, follow up on unfinished records and export the register. | [Administrator guide](docs/ADMIN_GUIDE.md) |

The app includes the same numbered guides under **Admin guide** or **User guide**, with buttons that open each task. **Print guide** provides a copy for local training. Each record shows who needs to act next. The app does not send email reminders; follow-up uses the department's usual communication channel.

The administrator's monthly routine uses the interface. Initial account setup and changes to supervisor assignments still require a system operator. See [technical deployment](docs/DEPLOYMENT.md), [form mapping](docs/FORM_MAPPING.md) and [pilot acceptance checks](docs/ACCEPTANCE.md).

## The workflow

1. A student selects a reporting month, records the meeting and saves a draft.
2. They type or draw their signature and confirm the declaration.
3. Their assigned supervisor reviews the same record and either signs or requests a correction.
4. After both signatures, the record is locked. The department can inspect it and export the monthly register.

A correction preserves the old signed snapshot and requires a new student signature. Complete records cannot be edited through the app.

## What works

- Administrator dashboard with a four-step monthly routine and completed, awaiting-supervisor, in-progress and missing records.
- Student and supervisor views with a clear next action and server-enforced access restrictions.
- Meeting date, format, supervisors present, discussion, courses and next meeting date.
- Typed and drawn electronic signatures, explicit declarations, server timestamps and content fingerprints.
- Persistent drafts, signed snapshots and a readable record history.
- Monthly reporting cycles, search, filters and CSV register export.
- CSV formula neutralisation; research notes are excluded from register exports.
- Responsive layout, keyboard signing, focus states and print styles.
- A separate department mode with operator-provisioned identities and roles.
- No PDF, passport or visa-document uploads. No third-party analytics or external fonts.

## Run locally

Use Node.js 24 LTS (or newer) and npm. No cloud account is needed for the local demo.

```sh
git clone https://github.com/sthsci/contact-point.git
cd contact-point
npm ci
npm run build
npm run db:local
npm run dev
```

Open the Local URL printed by the server, normally `http://localhost:5173`, and select **Open your workspace**. Development sign-in is simulated on loopback only. The database lives in the ignored `.wrangler/state/` directory and survives restarts. `npm run db:local` is safe to rerun; it applies only pending migrations.

Try **Student → Record a meeting → Save draft → Sign & submit**, then **Supervisor → open the student's record → Review & sign**. Switch back to **Administrator** to see the completed record. The demo never sends email.

## Check the application

```sh
npm run typecheck
npm test
npm run build
```

The domain tests cover signature consent and identity, matching content hashes, role isolation, corrections, immutable completed records, invalid dates, duplicate records, stale revisions and CSV formula injection.

With a local development server running on `127.0.0.1:5173`:

```sh
node tests/integration.mjs
```

Integration tests use fictional records and create additional local reporting months. They check unauthenticated requests, cross-origin rejection, role restrictions, persistence, concurrent writes and the complete signing flow. They refuse non-loopback targets.

## Architecture

React 19 and TypeScript, using the Next.js App Router API through Cloudflare Vinext. Cloudflare D1 stores workspace settings, memberships and individual meeting records. Drizzle generates versioned schema migrations. The Sites gateway supplies authenticated visitor identity.

| Area | Location |
| --- | --- |
| Dashboard, forms and views | `app/workspace.tsx` |
| Signature capture and accessible dialog | `app/signature.tsx` |
| Workflow, validation and authorisation rules | `lib/domain.ts` |
| Fictional starter records | `lib/seed.ts` |
| Authenticated read/write API | `app/api/workspace/route.ts` |
| Database schema and migrations | `db/schema.ts`, `drizzle/` |
| Initial department provisioning | `scripts/provision.mjs` |
| Shared guide wording | `lib/guidance.ts`, `app/role-guide.tsx` |
| Generate the repository user guides | `scripts/write-guides.mjs` |

Writes use a workspace version check and a transaction-specific token. D1 commits the workspace version and record update in one batch. A stale concurrent request receives `409` and cannot overwrite the winning change. Each record stores its own history; records do not share one large database cell. The UI loads the records visible to the current role, so pagination and term archiving are appropriate before large cohorts or multi-year operation.

## Demo versus departmental use

`CONTACT_POINT_MODE=demo` is the default. Each authenticated visitor gets a separate fictional workspace; switching perspectives is intentional simulation. **Do not enter real student records into the demo.**

`CONTACT_POINT_MODE=department` disables persona switching on the server. A stable authenticated identity must be explicitly bound to a person in the `memberships` table. Students see their own records, supervisors see only assigned students, and administrators see their department. Unknown configuration values fail closed.

The supplied hosting uses Sign in with ChatGPT. Imperial Microsoft Entra ID/SSO is **not implemented**. University deployment requires an approved identity integration and operating arrangements. See [the deployment guide](docs/DEPLOYMENT.md).

## Scope and institutional adoption

This is a working pilot implementation, not a declaration of UKVI compliance. It records supervision and signature history; it does not decide immigration status or submit reports to UKVI. [Imperial's engagement-monitoring guidance](https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/) assigns monitoring responsibility to departments. The reporting month and deadline are workflow settings, not a hard-coded interpretation of visa rules.

Before real student use, the department needs to approve the form, acceptable electronic-signature method, sign-in, record retention, access arrangements, hosting and support. Notifications, scheduled reminders, institutional SSO, multiple countersigning supervisors, retention/deletion tooling and a formal completed-record amendment process are not included. There is no billing integration or automatic communication.

Signatures are electronic acknowledgements with content fingerprints, not qualified or independently certified digital signatures. Database operators can modify stored data; the history is protected by application rules, not an external immutable ledger.

The original completed form and private email screenshot are **not** in this repository. All sample people, emails, notes and signatures are fictional.

## License

MIT for application code. The bundled Sites runtime files retain their own license notices. Imperial names are used descriptively; no official logos or endorsement are claimed.
