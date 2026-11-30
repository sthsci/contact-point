# International students visa compliance

**Academic engagement monitoring and supervisory meeting records.**

This application supports the documentation of postgraduate academic engagement through a shared supervisory meeting record. Students record the meeting and provide an electronic signature. Assigned supervisors review and countersign the same version. Departmental administrators monitor completion and export the monthly register.

This is an independent Life Sciences prototype, not an official Imperial College London service.

[Project documentation](https://sthsci.github.io/contact-point/) · [Administrator guide](docs/ADMIN_GUIDE.md) · [Student guide](docs/STUDENT_GUIDE.md) · [Supervisor guide](docs/SUPERVISOR_GUIDE.md) · [Data storage and protection](docs/DATA_STORAGE.md)

## Where the website and application run

**GitHub is the project home. GitHub Pages publishes the instructions; a separate server runs the shared application.** [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hosts static HTML, CSS and JavaScript. The current application also needs a server API, a database and authenticated accounts, so uploading it to Pages will not provide a working departmental service.

| Purpose | Where it runs | Current status |
| --- | --- | --- |
| Read and share installation instructions and role guides | GitHub Pages | Static documentation; no student records or sign-in forms |
| Evaluate the form and both signatures on one computer | Local machine | Supported with the commands below; fictional data and simulated sign-in |
| Evaluate the application on a remote machine or Imperial VM | Remote Linux host, accessed through an SSH tunnel | Supported for evaluation; the same simulated local workspace |
| Operate the supplied hosted application | Sites on Cloudflare Workers with D1 | Implemented; the existing demonstration is owner-private |
| Run a departmental service directly on a conventional VM | Imperial or other managed server | Requires runtime, database and authentication integration; not a ready-to-run production deployment in this version |

The application source repository is currently private. ICT staff need repository access from the owner before cloning it. The public documentation does not grant source access. Students and supervisors use the eventual application URL supplied by the department; they do not need GitHub accounts to use the application.

The existing [owner-private demonstration](https://contact-point-life-sciences.elephes.chatgpt.site) is optional. It uses ChatGPT sign-in and fictional records. It is not the departmental application address.

## Start with your role

| Role | What to do | Instructions |
| --- | --- | --- |
| Student | Choose the month, complete the meeting details, save and sign. | [Student guide](docs/STUDENT_GUIDE.md) |
| Supervisor | Open a record awaiting review, check it, then sign or request a correction. | [Supervisor guide](docs/SUPERVISOR_GUIDE.md) |
| Administrator | Check people, open a reporting month, follow up on unfinished records and export the register. | [Administrator guide](docs/ADMIN_GUIDE.md) |

The app includes the same numbered guides under **Admin guide** or **User guide**, with buttons that open each task. **Print guide** provides a copy for local training. Each record shows who needs to act next. Students can share a saved record link with their supervisor or administrator. Administrators can preview and issue individual notices through an ICT-configured Microsoft 365 mailbox. See [record links and email notices](docs/EMAIL_AND_SHARING.md).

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

## Local installation and evaluation

These steps are for an evaluator or system operator. Departmental users should follow the role guides once an application address and account have been provided.

### 1. Check the prerequisites

Install Git, Node.js 24 LTS or newer, and npm. Use macOS or Linux; on Windows, use a Linux environment such as WSL2. Confirm that the repository owner has granted access, then authenticate Git using your usual GitHub credentials. No cloud account is needed for the local demonstration.

```sh
node --version
npm --version
git --version
```

### 2. Install and initialise the application

```sh
git clone https://github.com/sthsci/contact-point.git
cd contact-point
npm ci
npm run build
npm run db:local
npm run dev -- --host 127.0.0.1 --strictPort
```

Run these commands in order. The build creates the database configuration used by `npm run db:local`. Keep the final command running while using the application.

### 3. Open and try the workflow

Open [the local application](http://127.0.0.1:5173) and select **Open your workspace** if prompted. The top of the page identifies the demonstration environment. Sign-in is simulated on loopback; the role buttons select fictional participants.

1. Select **Administrator**. Check **People**, choose an available reporting month, or select **Open a reporting month** to create one.
2. Select **Student**. Select **Record a meeting** or **Open my record**, complete the meeting details and save the draft. Select **Sign & submit**, type or draw a signature, confirm the declaration and select **Sign this record**.
3. Select **Supervisor**. Open the student's record from the review list. Select **Review & sign** to countersign, or **Request a change** to return it with feedback.
4. Return to **Administrator**. Check the status and select **Export register** for the selected month. A record is **Complete** when both signatures refer to the same version.

If a sample record is already complete, open a new reporting month as Administrator before trying the student workflow. The demonstration does not send email. Use fictional information throughout evaluation.

### 4. Stop, restart and retain the data

Press **Ctrl+C** in the terminal to stop the server. Restart it from the project directory with `npm run dev -- --host 127.0.0.1 --strictPort`. The database is stored in the ignored `.wrangler/state/` directory and survives restarts. Removing that directory removes the local records. The CSV export is a reporting extract, not a full backup.

After obtaining an updated source revision, run `npm ci`, `npm run build` and `npm run db:local` before restarting. The migration command applies only pending migrations. Retain a copy of the existing local state before an update if the evaluation records are needed.

## Remote machine or VM evaluation

This procedure runs the existing demonstration on a remote Linux machine. It is suitable for an ICT evaluation with fictional data. It does not create separate authenticated accounts for students and supervisors.

### 1. Prepare the remote host

Obtain SSH access, Node.js 24 LTS or newer, npm, Git and permission to clone this private repository. Connect using the hostname and username supplied by the system operator:

```sh
ssh your-username@your-vm-hostname
```

On the remote machine, run:

```sh
git clone https://github.com/sthsci/contact-point.git
cd contact-point
npm ci
npm run build
npm run db:local
npm run dev -- --host 127.0.0.1 --strictPort
```

Keep this terminal connected. The development server remains bound to the VM's loopback address. Do not open port 5173 to the network or place this development server behind a public reverse proxy.

### 2. Connect from your own computer

Open a second terminal on your own computer. Replace the example username and hostname with the VM details:

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:5173:127.0.0.1:5173 your-username@your-vm-hostname
```

Leave the tunnel running and open [the local tunnel address](http://127.0.0.1:5173) in your browser. Follow the evaluation steps above. The application and its database now run on the remote machine. If local port 5173 is occupied, change only the first `5173` in the forwarding argument to `5174`, then browse to `http://127.0.0.1:5174`.

Press **Ctrl+C** in the tunnel terminal to disconnect, and **Ctrl+C** in the remote application terminal to stop the server. No Imperial domain is needed for this evaluation route.

## Requesting an Imperial VM and domain

An Imperial virtual machine can be requested for hosting evaluation or for a future departmental deployment. The request link supplied for this project is:

[Imperial ICT virtual machine request form](https://servicemgt.imperial.ac.uk/ask?id=sc_cat_item&sys_id=6df053171b3afc10d96ceb91b24bcb2d)

The accompanying ICT guidance states that **cost estimates are provided at the bottom of the form**. Consult the form for the current estimate; this repository does not quote a price. Access may require Imperial credentials. Confirm with ICT that this remains the appropriate request form before submitting it.

The same guidance states that an appropriate **Imperial domain or subdomain can be requested once the hosting arrangements are confirmed**. A public-facing application address must follow the usual Imperial approval process. A VM allocation does not itself approve a domain or authorise production use of student records.

The department and ICT should agree the service owner, intended users, hosting location, authentication method, backup arrangements and support responsibilities. Provide ICT with this repository and the [technical deployment guide](docs/DEPLOYMENT.md) so that the hosting dependencies can be assessed before selecting a VM specification.

## Departmental production deployment

The supplied production build targets **Cloudflare Workers with D1 and the Sites authentication gateway**. It is not a standalone Node.js server or Docker image for a generic VM. `npm run dev` is an evaluation command; `npm start` runs the local Worker preview and does not install production authentication.

For the implemented hosting route, follow [technical deployment and departmental provisioning](docs/DEPLOYMENT.md). An operator creates the hosting environment and database, provisions each participant's identity and role, and sets department mode. Administrators then open reporting months in the interface.

For direct production deployment on an Imperial VM, ICT or a developer must first supply a supported server runtime, a persistent database adapter, and verified institutional authentication. They must also provide HTTPS, service supervision, backups and the operating procedures described in the deployment guide. These integrations are **not implemented by the SSH evaluation procedure**. There is no verified production VM installation command in this version.

### Departmental use after setup

1. **Administrator:** check the participant list and assigned supervisors, open the reporting month and communicate the deadline.
2. **Student:** sign in at the departmental application URL, complete the meeting record and sign it.
3. **Supervisor:** sign in with a separate assigned account, review the student-signed version and either countersign or request corrections.
4. **Administrator:** review unfinished records, contact the responsible participant, and export the register for the selected month.

The full [administrator](docs/ADMIN_GUIDE.md), [student](docs/STUDENT_GUIDE.md) and [supervisor](docs/SUPERVISOR_GUIDE.md) guides explain the available buttons, statuses and correction procedure. Account creation and supervisor reassignment currently require the system operator. Administrators can initiate an email batch for students and supervisors; the app submits it while the email page remains open. There is no scheduled reminder job.

## Absence requests and original-form printing

**Absence requests** follows the supplied PGR form: student signature, assigned supervisor approval, then administrator recording and confirmation of notification to the Visa Compliance Office. Known dates use an inclusive calendar-day count; unknown return dates accept an estimate. Corrections and amendments retain earlier signed versions. [Absence procedure](docs/ABSENCE_REQUESTS.md).

**Print record** generates a PDF using the supplied supervisory report's original A4 layout, logo, labels and signature boxes. **Print request** does the same for the absence form. Long entries use continuation pages instead of being truncated. Generated PDFs remain in the browser until downloaded or printed; no filled PDF is uploaded or stored on the server. [Printing instructions and template provenance](docs/PRINTING.md).

The app and documentation display the supplied Imperial wordmark with its dark and light blue palette. The printed forms retain their original artwork. This remains an independent prototype.

## Data storage, protection and institutional clearance

**This repository does not record Imperial clearance to store real student data. The current demonstration is for fictional records.** The department and ICT must document the chosen storage arrangement before a departmental service is used. The [data storage and protection guide](docs/DATA_STORAGE.md) provides the detailed controls and a clearance record to complete internally.

### Where the data is stored

| Environment or copy | Storage location | What is held there |
| --- | --- | --- |
| GitHub Pages | GitHub's static website hosting | Published instructions only; no application database or submitted meeting records |
| Local evaluation | `.wrangler/state/` inside the project directory on the evaluator's computer | Local database containing fictional participants, meetings, signatures and history |
| Remote VM evaluation | `.wrangler/state/` inside the project directory on the remote machine | The evaluation database; the SSH tunnel does not move its primary storage to the user's computer |
| Existing hosted demonstration | Cloudflare D1, through the application's `DB` binding | Hosted participant details, meeting records, signatures and history; geographical jurisdiction has not been confirmed in this project |
| Future departmental VM deployment | The database volume or managed database selected and recorded by ICT | Departmental records, once the required integrations and storage arrangements are approved; no production VM is configured by this repository |
| CSV exports and printed or saved copies | The user's download folder, chosen storage location or printer | Copies outside the application's access controls; exports require separate protection |
| Backups, snapshots and service logs | Locations selected by the operator or hosting provider | Separate copies and operational metadata; their locations, access and retention must also be recorded |

The app stores names, student IDs, email addresses, supervisor assignments, meeting details, typed names or drawn signature strokes, signing times and record history. No passport or visa-document upload is provided. Submitted records are stored in the application database; GitHub Pages does not receive them. Hosting services may retain connection logs, which must be considered separately from meeting records.

### Email notices and stored copies

Students can use **Share record link** after saving a record. Recipients must sign in and already have permission to read it. Administrators use **Email participants** to review a monthly notice or an outstanding-record reminder, then submit individual messages to students and assigned supervisors. Each supervisor receives one message per batch.

The demonstration saves previews and sends no email. Live dispatch requires department mode and an ICT-configured Microsoft 365 mailbox. Configure `MAIL_MODE`, `MAIL_TENANT_ID`, `MAIL_CLIENT_ID`, `MAIL_CLIENT_SECRET`, `MAIL_SENDER` and `APP_BASE_URL` in the application server's runtime environment. Keep credentials out of Git and GitHub Pages. The [email guide](docs/EMAIL_AND_SHARING.md) provides the administrator procedure, setup and recovery instructions.

The database retains approved email bodies, recipients, initiating administrator and outcomes. Microsoft 365 and recipient mailboxes hold additional copies; the adapter requests a Sent Items copy. Emails contain the deadline and sign-in link, without meeting notes or signatures. Include these stores and mail-service metadata in the institutional storage assessment and retention arrangements. Microsoft 365 acceptance is not delivery confirmation.

### Protections and their limits

- **Application access:** department mode requires authenticated, operator-provisioned memberships. Students see their own records; supervisors see assigned students; administrators can read their department's records, including notes and signatures.
- **Record integrity:** server-side validation, parameterised database queries and transactional version checks protect writes. Signed versions retain their declaration, identity, timestamp and content fingerprint. Completed records are read-only through the app; database operators retain privileged access.
- **Hosted storage:** Cloudflare documents encryption at rest for D1 and encrypted Worker-to-D1 connections. These are provider-managed controls, not end-to-end encryption or evidence of Imperial approval. See [Cloudflare's D1 data-security documentation](https://developers.cloudflare.com/d1/reference/data-security/).
- **Local and VM storage:** the application does not encrypt its local database files. ICT or the device operator must configure encrypted storage, restricted operating-system access and protected backups. An SSH tunnel protects the remote connection, not the stored database or downloaded CSV.
- **Retention and recovery:** this version has no automatic deletion schedule or backup scheduler. The department must set retention periods and an authorised deletion process; the operator must configure and test recovery. A CSV register is not a full backup.

The current hosted database's country, replication settings and backup arrangements have not been verified. A project name, Imperial domain or Cloudflare location hint does not establish UK-only storage. See the [location and encryption details](docs/DATA_STORAGE.md#location-and-encryption).

### Recording institutional clearance

Use Imperial's [Data Activity Risk-assessment Tool (DART) guidance](https://www.imperial.ac.uk/admin-services/governance/policies-and-guidance/data-assessments/) with the department's information governance contacts to complete the applicable assessment and DPIA process. Record the service owner, approved hosting locations, access permissions, encryption arrangements, retention, backups, privacy information and approval reference. Keep the completed record in approved internal storage, rather than this public documentation. A VM or domain request does not provide data-storage clearance.

## Publishing the instructions with GitHub Pages

The documentation website is built from this README and the selected guides. It contains no application database, authentication endpoints or signature form. This allows the instructions to be shared separately from access to the application and source repository.

See [GitHub Pages publication](docs/GITHUB_PAGES.md) for the build command, deployment workflow, access requirements and update procedure.

## Installation troubleshooting

| Symptom | Action |
| --- | --- |
| GitHub reports `Repository not found` | Ask the repository owner for access and authenticate Git. The public documentation does not make the source repository public. |
| Node version is below 24 | Install a supported Node version before running `npm ci`. |
| Database configuration is missing | Run `npm run build`, then `npm run db:local`, from the project directory. |
| The browser cannot connect | Check that the application command is still running. For remote evaluation, check the SSH tunnel and its printed errors. |
| Port 5173 is already in use | Stop the other local preview, or use local port 5174 for the SSH tunnel as described above. |
| No reporting month is available | In the demonstration, select Administrator and open a month. In department mode, contact the administrator. |
| Sign-in or records fail on a public VM URL | The evaluation server is intentionally loopback-only. Use the SSH tunnel; a production VM requires the integrations described above. |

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

Before real student use, the department needs to approve the form, acceptable electronic-signature method, sign-in, record retention, access arrangements, hosting and support. Scheduled reminders, institutional SSO, multiple countersigning supervisors, retention/deletion tooling and a formal completed-meeting amendment process are not included. Recorded absence requests can be amended with renewed approval. There is no billing integration. Microsoft 365 notices require an approved sender configured by ICT; the demo produces previews only.

Signatures are electronic acknowledgements with content fingerprints, not qualified or independently certified digital signatures. Database operators can modify stored data; the history is protected by application rules, not an external immutable ledger.

The original completed form and private email screenshot are **not** in this repository. All sample people, emails, notes and signatures are fictional.

## License

MIT for application code. The bundled Sites runtime files retain their own license notices. The supplied Imperial logo and blank form templates retain their original rights and are excluded from the code licence. No institutional endorsement is claimed. The bundled Noto Sans font uses the SIL Open Font License.
