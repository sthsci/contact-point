# Technical deployment and department pilot

This guide is for the system operator who installs and maintains the app. Department administrators should use the [administrator guide](ADMIN_GUIDE.md) for the monthly routine. Students and supervisors can follow their [student guide](STUDENT_GUIDE.md) and [supervisor guide](SUPERVISOR_GUIDE.md).

## Supported hosting

| Target | What is available in this repository |
| --- | --- |
| GitHub Pages | Public browser simulator and role guides; simulated records stay in tab memory |
| Local machine | Fictional-data demonstration with simulated sign-in and a persistent local database |
| Remote Linux machine or Imperial VM | The local demonstration accessed through an SSH tunnel; evaluation only |
| Sites / Cloudflare Workers and D1 | The supplied production runtime and identity gateway integration |
| Direct production installation on a conventional VM | Requires additional runtime, storage and authentication integrations |

For commands to install locally or evaluate on a remote machine, see the [local installation](../README.md#local-installation-and-evaluation) and [remote VM evaluation](../README.md#remote-machine-or-vm-evaluation) sections. A development preview behind a reverse proxy is not a production deployment.

## Imperial VM and domain requests

The [VM request form supplied for this project](https://servicemgt.imperial.ac.uk/ask?id=sc_cat_item&sys_id=6df053171b3afc10d96ceb91b24bcb2d) may require Imperial sign-in. The accompanying ICT guidance places cost estimates at the bottom of the form. Confirm the current form and estimate with ICT; no price is assumed here.

Once hosting arrangements are confirmed, an appropriate Imperial domain or subdomain can be requested through the usual Imperial approval process. Domain approval, VM allocation and permission to process student records are separate decisions. Do not request a public DNS record before agreeing the hosting arrangement.

Before choosing a VM specification, give ICT the application architecture below and agree the expected cohort, usage, retention, identity integration, backups and support owner. No capacity benchmark has been established for this prototype.

## Current hosted runtime

The supplied source targets Sites hosting on Cloudflare Workers with D1. `.openai/hosting.json` identifies this demo Site and declares the `DB` binding. Sites applies the committed Drizzle migrations and provides authentication at its gateway. `npm run build` produces `dist/server/index.js`, client assets and deployment metadata.

For the existing demo, update the source, run the checks, synchronise the exact commit to the Site's source repository, and deploy that saved version. GitHub is the user-owned source mirror; pushing to GitHub alone does not deploy the Site. GitHub Actions runs tests and a build.

For a separate installation, create a new Site and replace `project_id` using the Sites setup workflow. Do not reuse another owner's project ID. Keep the new Site private while configuring it. Hosting access, departmental membership and GitHub repository access are independent controls.

Do not expose this Worker directly on an unprotected origin. It trusts identity headers injected by the Sites gateway. A different host needs a verified authentication integration that strips caller-supplied identity headers before supplying trusted identity. A custom domain alone does not add Imperial SSO.

## Work required for production on an Imperial VM

The following is an implementation specification for ICT or a developer, not a claim that a VM deployment is already available:

1. **Server runtime:** replace or adapt the Cloudflare Worker entrypoint and `cloudflare:workers` bindings for a supported production runtime on the VM. The current `dist/server/index.js` is a Worker build, not a conventional Node HTTP server.
2. **Persistent storage:** implement the D1 database operations against the chosen managed database, preserving parameterised queries, transactional writes, version checks, unique monthly records and signature history. Apply the schema migrations and test recovery.
3. **Authentication:** integrate the approved Imperial identity provider. Verify authenticated identities at the server and map them to provisioned memberships. Do not accept identity headers supplied directly by a browser, or expose the demo role selector as an authorisation mechanism.
4. **Network and process management:** configure an approved HTTPS endpoint, restrict the application origin, and run the service under an operator-managed process supervisor. Provide secret management, health monitoring and a documented update procedure.
5. **Acceptance:** use separate student, supervisor and administrator accounts for the [acceptance checks](ACCEPTANCE.md), including attempts to access another student's records, concurrent edits, signed-version preservation and backup restoration.

Only after these components are implemented and reviewed should the department publish its application URL. The SSH demonstration uses a simulated identity and cannot establish production role isolation. Adding `--host 0.0.0.0`, forwarding port 5173 publicly, or running `npm start` does not complete these integrations.

## Demo mode

No environment variable is necessary: demo mode is the default. Each stable visitor identity owns a separate `demo:<id>` workspace. The Student, Supervisor and Administrator buttons only select fictional personas within that visitor's sandbox.

The demo offers email previews and dispatch-history simulation, without contacting Microsoft 365. It does not submit automated UKVI reports. Existing demo workspaces are not reset during deployments. Local data and hosted data are separate.

## Department mode

Use a **separate Site** for a pilot with real identities. This avoids mixing demonstrations and operational records.

1. Confirm the intended pilot, hosting and data-handling arrangements with the department. Restrict the Site to named participants using its access controls.
2. Have each participant sign in and obtain their Site-specific stable identity from `/api/identity`. An unprovisioned participant can access that endpoint but cannot access department records. Identity IDs from another Site do not work here.
3. Copy `docs/roster.example.json` into the ignored `work/` directory. Replace the example people, supervisor assignments and identity placeholders. Every participant has one role in this initial implementation.
4. Generate initial provisioning SQL locally:

   ```sh
   node scripts/provision.mjs work/roster.json work/provision.sql
   ```

   This only writes a local file, with restricted permissions. It validates people and supervisor assignments and refuses to overwrite an existing output. Never commit the real roster or generated SQL. Review it, then have the authorised database operator apply it to the pilot's D1 database. Inserts intentionally fail on an existing workspace or membership; this script is not an updater.
5. Set the production runtime variable `CONTACT_POINT_MODE=department` through the hosting environment settings and redeploy. Do not put roster data or secrets in `.openai/hosting.json`.
6. Sign in as each of the three roles and run the [acceptance checks](ACCEPTANCE.md). Department mode ignores the browser's `persona` parameter. An uninvited identity receives `403`.
7. The administrator opens a reporting month in the GUI. Students then create their records. Supervisors review them in their own accounts.

Membership and roster maintenance currently requires an operator. Remove the membership row to revoke application access, and revoke Site access too. Do not change the meaning of a stored person ID or reuse it for another person. Adding a second department or assigning several roles to one person needs an explicit extension of the membership model.

The provided sign-in is ChatGPT, not Imperial Microsoft Entra ID. Implement and review the university's approved sign-in path before institutional rollout. Do not simulate SSO with a name, email suffix or browser role selector.

## Absence requests and print assets

Apply the committed `0003_tiresome_sharon_carter.sql` migration before starting the updated application. The `absence_requests` table stores each request and its revision history, with optimistic concurrency checks on updates. Existing meeting records are preserved. Local evaluation applies migrations with `npm run db:local` after the build; Sites applies committed migrations during deployment.

Deploy `public/templates/`, `public/fonts/` and `public/branding/` with the application assets. PDF generation runs in the browser. No Word installation or document-conversion server is required at runtime. The original templates were converted during development. See [printing supplied forms](PRINTING.md).

## Microsoft 365 notices

See [record links and Microsoft 365 email notices](EMAIL_AND_SHARING.md) for the approved mailbox, runtime variables, server-only credentials, message preview, queue operation and recovery procedure. Apply the email schema migration before using the updated interface. Live sending is disabled by default and is always disabled in demo mode. Email configuration does not implement Imperial SSO.

## Operational decisions before real data

- Approve the meeting fields, the nominated countersigning supervisor and electronic-signature declaration. The current form has one student and one accountable supervisor signer; additional attendees are recorded as text.
- Agree what counts as a contact under the departmental monitoring plan. A completed record is not automatically an acceptable visa-monitoring contact.
- Set a record retention schedule, backup/restore process, subject-access process, staff access policy and support owner. This repository does not provide automatic retention enforcement or a GDPR compliance certificate.
- Decide the correction process for completed records. They are read-only in this version; do not alter signed records directly to conceal changes. A future amendment workflow should preserve the original and collect fresh signatures.
- Establish storage location and processing arrangements for student data. No passport scans, visa documents or biometric identification are required by this app.
- Conduct the department's security, accessibility and load review, including separate real accounts. This pilot has automated checks and browser testing, not an independent audit.

## Storage and recovery

Read [Data storage, protection and institutional clearance](DATA_STORAGE.md) before configuring a departmental environment. It records the storage locations, implemented controls and verification gaps, and provides an internal clearance template. No completed institutional clearance is included in this repository.

`workspaces` holds the people directory, reporting cycles and concurrency version. `memberships` binds a stable identity to a person in a workspace. `records` contains one row per student per reporting month, with the fields, signatures and history. `absence_requests` retains absence details, three signatures, notification confirmations and prior signed versions. `email_campaigns` and `email_deliveries` retain approved notices, recipient details, initiating administrator and dispatch results. A unique index prevents duplicate monthly meeting records. Signed snapshots preserve prior submitted content when corrections are requested.

All write operations use parameterised SQL. The version update and record write run in a transactionally committed D1 batch, with the record write gated on that transaction's unique token. See [Cloudflare's D1 batch API](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch).

Back up the database using the hosting provider's supported tools and test restoration before the pilot. The CSV register is a reporting convenience, **not a full backup**: it excludes discussion notes, drawn strokes and detailed history. Hosting-provider administrators retain database access. The application does not claim tamper-proof storage.

Record the primary database location, any replicas, backup destinations and log locations. The D1 binding alone does not establish a country or jurisdiction. The local database files under `.wrangler/state/` are not encrypted by the application. For an approved VM, configure encrypted storage and backups, restrict operating-system and database access, and retain recovery evidence under the agreed ICT process.

The application has no automatic retention or backup scheduler. Agree the retention, deletion and backup-expiry procedures before storing real records. Treat downloaded CSV files and printed or saved records as separate copies with their own access and retention requirements.

A record is limited to 1.5 MB of JSON to leave room within database limits. The API request body is bounded, text lengths are checked, and signature strokes are restricted. For large cohorts, add server-side pagination and term archival; avoid loading multiple years of signed history in every dashboard request.

## Local environment

`npm run dev` simulates sign-in only on loopback. It must not be exposed on a LAN or the internet. Production builds do not include this simulated identity. `.wrangler/`, `.sites-runtime/`, `.env*`, `.dev.vars*` and `work/` are ignored by Git.

Run `npm run build` before `npm run db:local` on a fresh checkout. The local migration command reads the generated Worker binding and uses Wrangler's migration ledger, so subsequent runs apply only pending migrations. Hosted migrations are handled separately by Sites.
