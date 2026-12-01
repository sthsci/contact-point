# International students visa compliance

**Department of Life Sciences (DoLS), Imperial College London: evaluation, adoption and operating guide.**

This application records postgraduate supervisory meetings and absence requests without requiring students to fill, scan and upload separate files. Students enter the details and sign online. Assigned supervisors review and countersign the same version. DoLS administrators monitor completion, record approved absences and prepare notices. Original-format PDFs and a monthly register are available when a copy is needed.

This README is the operating manual for a DoLS service owner, PGR administrator and ICT operator. The procedures below distinguish implemented software behaviour from arrangements that the department must establish. No local service owner, institutional approval or production account is assumed.

This is an independent Life Sciences prototype, not an official Imperial College London service.

[Open the interactive simulator](https://sthsci.github.io/contact-point/) · [Interactive installation guide](https://sthsci.github.io/contact-point/installation.html) · [Simulator walkthrough](docs/SIMULATOR.md) · [Administrator guide](docs/ADMIN_GUIDE.md) · [Student guide](docs/STUDENT_GUIDE.md) · [Supervisor guide](docs/SUPERVISOR_GUIDE.md) · [Data storage and protection](docs/DATA_STORAGE.md)

## Contents

- [Choose an installation route](#choose-an-installation-route) and [hosting details](#where-the-website-and-application-run)
- [DoLS responsibilities](#dols-service-responsibilities) and [adoption sequence](#a-practical-adoption-sequence-for-dols)
- [Administrator procedure](#administrator-operating-procedure), [student and supervisor procedure](#student-and-supervisor-procedure), and [absence administration](#absence-administration-from-request-to-recording)
- [Support and correction](#exceptions-support-and-correction), and [student rights](#international-students-rights-and-support)
- [Local installation](#local-installation-and-evaluation), [remote evaluation](#remote-machine-or-vm-evaluation), [Imperial VM request](#requesting-an-imperial-vm-and-domain), and [production deployment](#departmental-production-deployment)
- [Printing](#absence-requests-and-original-form-printing), [data protection and clearance](#data-storage-protection-and-institutional-clearance), and [service maintenance](#service-maintenance-and-handover)
- [GitHub Pages publication](#publishing-the-simulator-with-github-pages), [troubleshooting](#installation-troubleshooting), [checks](#check-the-application), and [architecture](#architecture)
- [Development time, tokens and estimated cost](#development-time-token-use-and-estimated-cost), and [laptop and phone application options](#laptop-and-phone-application-options)

## Choose an installation route

**Students and supervisors use a browser. The evaluator or ICT operator installs the application.** Start with the public simulator if the department wants to assess the workflow. Install locally when an evaluator needs records to survive refresh and restart. Use the VM route when ICT needs to evaluate the application on a remote host.

[**Open the interactive installation guide →**](https://sthsci.github.io/contact-point/installation.html#local)

The guide shows one step at a time, including who performs it, which computer to use, copyable commands, the expected result and help for common errors. Choose a route, select any numbered step and tick completed steps as you work. **Print this route** prints all steps in the selected route. Progress stays in the current tab and is not a technical check or an approval record.

| Your purpose | Start here | What you need | Result |
| --- | --- | --- | --- |
| See how students, supervisors and administrators use it | [Browser demonstration](https://sthsci.github.io/contact-point/installation.html#demo) | A current browser | Interactive fictional records; no installation |
| Install on one computer | [Local setup](#local-installation-and-evaluation) | Repository access, Node.js 24 LTS, npm and Git | Working local evaluation with a persistent database |
| Evaluate on a remote machine | [VM and SSH setup](#remote-machine-or-vm-evaluation) | The local prerequisites on the VM, plus approved SSH access | VM-hosted evaluation through a private tunnel |
| Operate with a real departmental cohort | [Departmental deployment](#departmental-production-deployment) | DoLS service owner and ICT implementation | A separate, approved installation after the documented integration and acceptance work |

```text
┌──────────────────────────────┐
│ Choose an installation route │
└──────────────┬───────────────┘
               │
               ├── TRY IT ──────> Public simulator
               │                 Browser + fictional records
               │
               ├── LOCAL ───────> Clone → setup:local → start
               │                 Records stay on this computer
               │
               ├── REMOTE ──────> Install on VM → start → SSH tunnel
               │                 Records stay on the VM
               │
               └── DEPARTMENT ──> ICT hosting + identity integration
                                 Separate accounts + acceptance checks
```

The README provides the full written procedure below. The diagrams use plain-text boxes and arrows in the style of [ASCIIFlow](https://asciiflow.com/#/), so they remain readable in a source checkout. The interactive controls are on the linked guide page.

For an operator who already has the prerequisites and repository access, the local installation is:

```sh
git clone https://github.com/sthsci/contact-point.git
cd contact-point
npm run setup:local
npm run dev -- --host 127.0.0.1 --strictPort
```

Then open **http://127.0.0.1:5173** and leave the terminal running. The [detailed local procedure](#local-installation-and-evaluation) explains each stage and how to check it.

## Where the website and application run

**GitHub Pages is an interactive simulator of this repository. Real departmental records require a separately hosted, authenticated application.** [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) serves the browser build, which reuses the application interface, meeting and absence workflow rules, fictional seed data, rights section and PDF templates. Its browser adapter replaces the server API with tab-local memory. It has no shared database, real sign-in, live email or connection to the private hosted demonstration.

The public simulator can be opened without a GitHub account. Changes last only while its tab remains open; refresh, close or **Reset demo** clears them. It uses neither localStorage nor IndexedDB for records. Simulator links do not carry a record to another browser. Downloaded CSVs and PDFs remain on the evaluator’s device until removed. Use fictional information and signatures. GitHub may retain ordinary website access logs.

The repository source remains private. Publishing a simulator necessarily makes its browser JavaScript and fictional examples public; server code, credentials and database contents are not included. DoLS and ICT must obtain repository access for the installation and operating material.

| Purpose | Where it runs | Current status |
| --- | --- | --- |
| Experience the interface, signing, absence workflow and email previews | GitHub Pages | Public interactive simulator; fictional data in the current browser tab only |
| Evaluate the form and both signatures on one computer | Local machine | Supported with the commands below; fictional data and simulated sign-in |
| Evaluate the application on a remote machine or Imperial VM | Remote Linux host, accessed through an SSH tunnel | Supported for evaluation; the same simulated local workspace |
| Operate the supplied hosted application | Sites on Cloudflare Workers with D1 | Implemented; the existing demonstration is owner-private |
| Run a departmental service directly on a conventional VM | Imperial or other managed server | Requires runtime, database and authentication integration; not a ready-to-run production deployment in this version |

The application source repository is currently private. ICT staff need repository access from the owner before cloning it. The public simulator does not grant repository access. Students and supervisors use the eventual application URL supplied by the department; they do not need GitHub accounts to use the application.

The existing [owner-private demonstration](https://contact-point-life-sciences.elephes.chatgpt.site) is optional. It uses ChatGPT sign-in and fictional records. Its latest source update has encountered a hosting publication failure, so use GitHub Pages or a local build to evaluate the current interface. Do not use that private demo address as a departmental service address.

## Start with your role

| Role | What to do | Instructions |
| --- | --- | --- |
| Student | Choose the month, complete the meeting details, save and sign. | [Student guide](docs/STUDENT_GUIDE.md) |
| Supervisor | Open a record awaiting review, check it, then sign or request a correction. | [Supervisor guide](docs/SUPERVISOR_GUIDE.md) |
| Administrator | Check people, open a reporting month, follow up on unfinished records and export the register. | [Administrator guide](docs/ADMIN_GUIDE.md) |

The app includes the same numbered guides under **Admin guide** or **User guide**, with buttons that open each task. **Print guide** provides a copy for local training. Each record shows who needs to act next. Students can share a saved record link with their supervisor or administrator. Administrators can preview and issue individual notices through an ICT-configured Microsoft 365 mailbox. See [record links and email notices](docs/EMAIL_AND_SHARING.md).

The administrator's monthly routine uses the interface. Initial account setup and changes to supervisor assignments still require a system operator. See [technical deployment](docs/DEPLOYMENT.md), [form mapping](docs/FORM_MAPPING.md) and [pilot acceptance checks](docs/ACCEPTANCE.md).

## DoLS service responsibilities

DoLS should name the responsible people and their deputies before a pilot. Keep names, internal mailboxes and approval references in an approved departmental service record, not in this public simulator. The following is a proposed division of responsibility, to be agreed locally.

| Responsibility | Suggested owner | Required activity |
| --- | --- | --- |
| Academic engagement procedure | DoLS PGR lead or nominated academic owner | Approve what is recorded, the reporting timetable, exceptions and escalation procedure. Decide what evidence is acceptable under the current departmental monitoring plan. |
| Monthly administration | PGR administrator and deputy | Maintain the operational timetable, check the directory, open months, issue notices, review unfinished records and retain the agreed register. |
| Meeting record | Student | Record accurate meeting details, review them, sign personally and respond to correction requests. |
| Academic review | Assigned supervisor | Verify the meeting and content, sign personally or request a specific correction. |
| Absence recording | Nominated PGR administrator | Check both signatures, complete the approved Visa Compliance Office notification procedure and record its actual date and reference. |
| Hosting and identity | ICT or named system operator | Provision access, maintain runtime and database, manage secrets, apply updates, operate backups and respond to incidents. |
| Privacy and retention | Service owner with the relevant information governance contacts | Agree lawful processing, privacy information, retention, subject-access and correction procedures, storage locations and authorised deletion. |
| Student support and legal content | Nominated departmental content owner | Maintain support routes, review the Student rights sources and refer individual immigration questions to qualified advisers. |

An administrator cannot apply a student's or supervisor's signature. The current role model gives each participant one role, one accountable signing supervisor per student and access to one department. These are implementation limits, not a prescription for all DoLS supervisory arrangements.

## A practical adoption sequence for DoLS

### Stage 1: evaluate the public simulator

Ask a student representative, a supervisor and a PGR administrator to try the [simulator walkthrough](docs/SIMULATOR.md). Complete a meeting and an absence request, return a record for correction, inspect the history, preview an email and print the supplied templates. Check keyboard use, mobile layout and the wording of each declaration. Record any difference between the app and the current DoLS procedure.

The simulator lets one visitor try all three roles. It does not test real identity verification, cross-user collaboration, concurrent access from different computers, mail delivery or database recovery. Those require the server-backed evaluation and separate accounts.

### Stage 2: agree the departmental specification

Before commissioning hosting, document:

- The cohort and authorised users, the academic contact definition, reporting month and deadline, and the process for late, absent or non-standard contacts. A reporting cycle is configurable; the software does not set a legal attendance frequency.
- The accepted form and signature method. The current supervisory form records multiple attendees as text but collects only one supervisor signature.
- Who can approve an absence, who notifies the Visa Compliance Office, how a return date is confirmed and how changes are reviewed. Approval in this app does not change immigration permission.
- The procedure for a disputed or inaccurate completed meeting record. There is no completed-meeting amendment button; a locked record must not obstruct a legitimate correction request.
- The data categories, access roles, primary storage location, replicas, logs, backups, retention, deletion and support arrangements.
- The approved account system and mail sender, service hours, outage procedure and the person authorised to decide on a rollout.

Use [form mapping](docs/FORM_MAPPING.md), [data storage](docs/DATA_STORAGE.md) and [acceptance checks](docs/ACCEPTANCE.md) as working references. The supplied legacy absence form is a template, not a statement that its historical terminology or named email contact remains current policy.

### Stage 3: have ICT evaluate and prepare hosting

Grant the ICT evaluator repository access. Follow the local or SSH/VM evaluation commands below using fictional records. Agree the production platform before requesting a domain. The current production build uses Sites, Cloudflare Workers and D1; a conventional Imperial VM needs the runtime, database and verified identity adaptations listed under [departmental production deployment](#departmental-production-deployment). An allocated VM alone does not complete that work.

For a separate departmental pilot, the operator should follow [provisioning and department mode](docs/DEPLOYMENT.md#department-mode). This creates an independent environment, maps verified identities to the agreed roster, disables demonstration role switching and restricts access. Imperial SSO remains an integration task. Do not populate the public simulator or the owner's private demo with a real cohort.

### Stage 4: accept the pilot and communicate the service

Use separate student, supervisor and administrator accounts. Verify role boundaries, correct assignments, both signing sequences, corrections, concurrent changes, exported records, mail outcomes, backup restoration and access revocation. Have the service owner retain the results and outstanding limitations. An automated test pass is not institutional acceptance.

Give participants the actual departmental application URL, account instructions, reporting timetable, privacy notice, support contact, accessibility route and the relevant role guide. Tell them what **Complete** and **Recorded and notification confirmed** mean. Identify the approved fallback when the application is unavailable. Set a pilot review date and a decision owner before extending the cohort.

## Administrator operating procedure

### Before each reporting month

1. Sign in to the departmental installation with your administrator account. The production service should not display the role-switching controls used in demonstrations.
2. Open **People**. Check names, CIDs and assigned supervisors against the authorised roster. Account creation, corrections and reassignment currently require the system operator; People is a review page.
3. Resolve access and assignment issues before asking students to sign. Changes to an assignment must preserve historical identities and signed content; an operator should assess any in-progress record affected by a change.
4. Select **Open a reporting month**, choose the month and due date, and choose **Open month**. Duplicate months are rejected. The interface has no close-month, archive-month or deadline-edit control, so check the dates before creating the cycle.
5. Open **Email participants**, choose the same month and preview the monthly notice. Check the recipient list, due date and sign-in link. Live sending is available only when ICT has configured the approved Microsoft 365 sender.

### During the month

Use **Overview** or **Meeting records** to select the month and inspect **View unfinished records**. A missing submission is a workflow state, not an immigration finding. Check context and use the agreed departmental contact and escalation procedure before drawing a conclusion about engagement.

| Meeting status | Meaning | Administrator action |
| --- | --- | --- |
| Not started | No record exists for that student and month. | Check access and circumstances, then contact the student under the agreed procedure. |
| Draft | Details are saved without the student's signature. | Ask the student to finish and sign, or explain any obstacle. |
| Changes requested | The supervisor returned a version with feedback. | Check that the student can see the feedback and respond; do not sign for them. |
| Awaiting supervisor | The student signed, but supervisor review is pending. | Follow up with the assigned supervisor. |
| Complete | Both signatures refer to the same version. | Include it in the monthly review; assess the contact under the approved monitoring plan. |

The outstanding-record email option includes students with unfinished records and their assigned supervisors. Each supervisor receives one message per batch. It does not select only the person responsible for the next action. Preview the recipients before issuing a notice.

### At the reporting deadline

Review the selected month, outstanding records and any agreed exceptions. Select **Export register**. This exports all students visible to your role for that month, regardless of the current search or status filter. It includes identifiers, completion metadata and signature timestamps, but omits meeting notes and drawn signatures. Store the CSV in the agreed departmental location and record the export date in the local reporting process.

The app does not submit the register to UKVI, determine immigration status or mark the month as formally closed. DoLS remains responsible for its reporting and review decisions. For an individual record, use **Print record** only when a PDF or paper copy is needed; routine completion does not require uploading a PDF elsewhere.

### Email dispatch and recovery

After previewing a live batch, select **Email N participants** and keep the page open while it submits the queue. The history distinguishes queued, processing, accepted, failed, uncertain, preview and cancelled outcomes. Microsoft 365 acceptance is not proof of delivery. If the page closes, review the existing batch before resuming queued messages. Do not create a duplicate notice just because a response was slow.

Ask ICT to inspect failed or uncertain submissions before retrying or preparing a new batch. The app deliberately does not reclaim an uncertain submission automatically. Cancelling remaining messages cannot recall messages already submitted. There is no scheduled reminder job; the administrator initiates each notice. [Full Microsoft 365 setup and recovery](docs/EMAIL_AND_SHARING.md).

## Student and supervisor procedure

### Student

Sign in, choose the reporting month, and select **Record a meeting** or **Open my record**. Check the assigned supervisor and enter the actual meeting date, format, participants, discussion and next meeting date. Courses are optional. Keep unrelated personal or health details out of research notes. **Save draft** preserves work without signing.

When the details are accurate, choose **Sign & submit**. Type your full account name, or draw a signature and enter that name, read the declaration and choose **Sign this record**. The record becomes **Awaiting supervisor**. Use **Share record link** to copy the saved record's address if needed. The link carries an identifier, not access permission; the recipient must already be authorised in the departmental installation. Signing alone does not send email.

If a record is returned, read the correction feedback, revise and sign again. Earlier signed versions remain in the history. If the record is complete but inaccurate, contact the administrator using the agreed correction route. The **Student rights** section includes official information about data correction and accessibility.

### Supervisor

Choose the month, open the review list and select the student's record. Verify the student, date, format, discussion, next steps and the student's signature. Choose **Review & sign** if the record is accurate. Type or draw your own signature and confirm the declaration. The status becomes **Complete**.

Use **Request a change** when an entry needs correction and provide specific feedback. You cannot edit the student's signed content or sign for another supervisor. Review the new student-signed version when it returns to the queue. If an assignment is wrong or a supervisor is unavailable, ask the administrator to arrange the approved alternative; do not share credentials.

## Absence administration from request to recording

1. **Student:** open **Absence requests → Request an absence**. Check the name, CID and supervisor. Enter From and To. Known dates are counted inclusively as calendar days. For an unknown return date, select that option and enter an estimate. Save or choose **Sign & request absence**, then sign personally.
2. **Supervisor:** open a request marked **Awaiting supervisor**. Review the dates and student signature. Choose **Approve & sign**, **Request a change** or **Decline request**. A change or decline requires a reason.
3. **Administrator:** filter for **Awaiting administrator**. Check both signatures and the dates. Complete the actual Visa Compliance Office notification through the agreed departmental channel. Then tick its confirmation, enter the actual notification date and reference or channel, choose **Record & sign**, and sign personally.
4. **Follow-up:** inspect the status and history. **Recorded and notification confirmed** records the administrator's declaration; the application has not verified an external delivery receipt. The absence action does not itself send that notification.
5. **Changes:** the student can withdraw a pending request. After recording, **Amend request** requires a reason, preserves the earlier signed snapshot, clears the active signatures and returns the request to draft. Updated dates, including a newly known return date, require fresh signatures and administrative recording.

The original form asks for at least two weeks' notice and advises against booking before approval. The app flags shorter notice but allows an urgent request to reach the responsible people. DoLS must confirm its current procedure and assess individual circumstances. The software does not calculate a legal absence allowance, approve an interruption of study or guarantee immigration consequences. [Detailed absence guide](docs/ABSENCE_REQUESTS.md).

## Exceptions, support and correction

| Situation | What the user or administrator should do | Operator or service-owner responsibility |
| --- | --- | --- |
| Wrong name, CID or supervisor | Report it before signing; do not substitute someone else's identity. | Correct the roster and assess existing signed records before altering assignments. |
| No month or no record visible | Check the selected month and account; contact the administrator. | Verify the reporting cycle, identity membership and role scope. |
| Another change was saved | Preserve unsaved notes locally only in an approved place, refresh, compare and re-enter the intended edit. | Investigate repeated conflicts; do not disable version checks. |
| Completed meeting is inaccurate | Request correction through the agreed route. | Preserve the original and handle rectification transparently. The current app has no completed-meeting amendment workflow. |
| Recorded absence dates change | Student selects Amend request and obtains fresh approval. | Check renewed notification requirements under the department's procedure. |
| User cannot draw or access a control | Try typed signing and report the barrier. | Agree a reasonable accessible alternative and record acceptance outside the app where needed. |
| PDF generation identifies an unsupported character | Keep the saved record and report the character and field through an appropriate support channel. | Provide suitable print-font coverage and verify the output; do not remove part of a person's name to force printing. |
| Email is failed or uncertain | Inspect the existing batch and involve ICT. | Check the mailbox/provider outcome before a duplicate dispatch. |
| Service outage or approaching deadline | Use the approved fallback and tell the administrator what could not be completed. | Restore service, reconcile fallback records with their actual dates and avoid duplicate or backdated signatures. |
| Suspected unauthorised access or data loss | Report promptly through the institutional incident route. | Restrict affected access, preserve appropriate evidence and follow the institution's incident assessment and notification process. |

DoLS should publish a primary support contact and deputy, an escalation route for academic decisions, an ICT route for technical faults, a privacy contact and an accessibility route in the production welcome material. This repository does not appoint those contacts or send a report on a user's behalf. Avoid placing case details in public GitHub issues or the public simulator.

## International students’ rights and support

**Student rights** is available to all roles. It links to official UK legislation and guidance on equality, disability adjustments, access to personal data and correction, consumer services, complaints and immigration conditions. The same reviewed content appears in [the rights guide](docs/STUDENT_RIGHTS.md). Its source file is `lib/student-rights.json`; the displayed review date records a source check, not continuing legal certification.

DoLS should nominate a content owner and review the wording before rollout and when relevant rules change. Keep legal rights separate from internal workflow instructions. A signed form does not waive a student's ability to raise a concern, and a workflow status is not an immigration decision. Refer individual immigration questions to [Imperial International Student Support](https://www.imperial.ac.uk/students/international-students/) or an appropriately regulated adviser using [GOV.UK's adviser guidance](https://www.gov.uk/find-an-immigration-adviser/search-for-an-adviser).

## The workflow

1. A student selects a reporting month, records the meeting and saves a draft.
2. They type or draw their signature and confirm the declaration.
3. Their assigned supervisor reviews the same record and either signs or requests a correction.
4. After both signatures, the record is locked. The department can inspect it and export the monthly register.

A correction preserves the old signed snapshot and requires a new student signature. Completed meeting records cannot be edited through the app. Recorded absence requests have a separate amendment workflow.

## What works

- Administrator dashboard with a five-step monthly routine and completed, awaiting-supervisor, in-progress and missing records.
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

**Who does this:** a DoLS evaluator or ICT operator. **Where:** one macOS or Linux computer, or a WSL2 Linux environment on Windows. **Outcome:** a working evaluation with fictional accounts, persistent local records and PDF generation. No cloud account, Word installation, Imperial SSO configuration or email credentials are needed for this route.

### 1. Prepare the computer and repository access

1. Obtain access to this private repository from its owner. Sign in to GitHub using your approved Git credential method. Never put an access token in the clone URL, README or a screenshot.
2. Install **Node.js 24 LTS with npm** using the [official Node.js download instructions](https://nodejs.org/en/download) or ICT's approved software channel. CI uses Node.js 24; the setup command accepts version 24 or newer. Use the 24 LTS release for the documented evaluation.
3. Install Git using the [official Git installation guidance](https://git-scm.com/downloads) or the approved institutional package source.
4. Open Terminal on macOS or a Linux terminal. On Windows, follow [Microsoft's WSL installation guide](https://learn.microsoft.com/en-us/windows/wsl/install), then install Node.js and Git **inside the Linux environment** and run the commands there. Native Windows installation is not the documented route. A managed device may require ICT to enable WSL or install software.
5. Check the tools from that terminal:

```sh
node --version
npm --version
git --version
```

**Expected result:** each command prints its version, and Node reports `v24.x.x` for the recommended route. If a command is missing, complete its installation and reopen the terminal before proceeding. Initial setup needs network access to GitHub and the package registry; ICT must configure any required proxy and certificates. Use a working directory you can write to without running npm as an administrator.

### 2. Download the source

Open a terminal in your chosen working folder and run:

```sh
git clone https://github.com/sthsci/contact-point.git
cd contact-point
```

**Expected result:** the folder contains `README.md`, `package.json`, `package-lock.json`, `app/`, `scripts/` and `drizzle/`. Keep using this project directory for subsequent commands. If GitHub reports `Repository not found`, check the authenticated account and repository access before retrying.

If the operator supplies an approved source ZIP instead, extract it, enter the extracted project folder containing `package.json`, and continue below. A ZIP installation can be evaluated, but does not have Git history for `git pull`; obtain a new reviewed source package when updating it.

### 3. Install, build and initialise the database

Run:

```sh
npm run setup:local
```

The setup command carries out three stages in order:

| Stage | Command run by setup | Expected result |
| --- | --- | --- |
| Install pinned packages | `npm run install:ci` | Dependencies from `package-lock.json` are installed, including build tools. This uses `npm ci` through the repository's installer. |
| Build the application | `npm run build` | `dist/server/index.js`, the browser assets and database configuration are generated. |
| Initialise or update the local database | `npm run db:local` | Pending migrations are applied to the database under `.wrangler/state/`. |

**Expected result:** the terminal prints **Local setup complete** and the start command. Setup does not start the server, deploy a cloud service, send email or erase an existing local database. On a fresh checkout it creates the local schema; subsequent runs apply only pending migrations. Stop any running local application before running setup again, and back up evaluation data you need before an update.

If a stage fails, setup stops and names it. Resolve the first error and then rerun setup, or run the three commands above individually in order. A failed package download is not a reason to delete the database. Do not disable TLS verification to bypass a proxy or certificate problem; ask ICT to configure the approved connection.

### 4. Start the app and confirm that it works

```sh
npm run dev -- --host 127.0.0.1 --strictPort
```

**Expected result:** the terminal prints a local URL and stays running. Leave that terminal open. In a browser on the same computer, open [http://127.0.0.1:5173](http://127.0.0.1:5173). Select **Open your workspace** if a welcome screen appears. The page shows the application title, supplied Imperial wordmark and role controls. Sign-in is simulated on loopback.

Complete this first-use check:

1. Select **Administrator**. Open **People** and confirm the fictional directory. Choose the current reporting month, or use **Open a reporting month** if another cycle is needed.
2. Select **Student**. Choose **Record a meeting** or **Open my record**. Enter a meeting date no later than today, a format, supervisors present, discussion and a later next meeting date. Courses are optional. **Save draft** preserves an unsigned entry.
3. Choose **Sign & submit**, enter **Alex Morgan**, confirm the declaration and choose **Sign this record**. The status becomes **Awaiting supervisor**.
4. Select **Supervisor**, open Alex's record and choose **Review & sign**. Enter **Dr Maya Patel** and confirm the declaration. The status becomes **Complete**.
5. Select **Administrator**, check the completed record and try **Export register**. Open the record and choose **Print record** to generate the original-format PDF.
6. Try **Absence requests** using the [absence procedure](docs/ABSENCE_REQUESTS.md). During evaluation, use a clearly fictional notification reference when demonstrating the administrative recording step. **Email participants** produces previews only.
7. Refresh the browser and confirm that the saved record remains. This checks the local installation's persistence; the public simulator deliberately resets on refresh.

If a sample record is already complete, open another reporting month before repeating the student workflow. Use fictional details and signatures throughout evaluation. Students and supervisors in an eventual departmental installation will use their own accounts and will not see demonstration role switching.

### 5. Stop, restart and update

To stop, press **Ctrl+C** in the server terminal. To reopen the installed application later, enter the same project folder and run only:

```sh
npm run dev -- --host 127.0.0.1 --strictPort
```

The local database is in `contact-point/.wrangler/state/` on this computer and survives restarts. Keep that directory to retain records. The build output in `dist/` can be regenerated; `.wrangler/state/` contains the data. CSV exports are reporting extracts, not database backups.

Before updating a Git clone, stop the application and use the approved backup method for the local state if its records are needed. Check for local changes:

```sh
git status --short
```

If this lists changes, have the operator review and preserve them before updating. For a clean clone:

```sh
git pull --ff-only
npm run setup:local
npm run dev -- --host 127.0.0.1 --strictPort
```

Check that a saved record and its signatures are still readable after the update. A failed source update should be resolved by the operator; do not use a destructive reset as an installation shortcut. The [maintenance procedure](#service-maintenance-and-handover) covers deployment changes and recovery beyond local evaluation.

### What the installation creates

| Location | Purpose | Operator action |
| --- | --- | --- |
| `node_modules/` | Installed dependency packages | Recreated by the pinned-package installer; keep out of Git. |
| `dist/` | Compiled application and Worker configuration | Rebuilt by `npm run build`; it is not a conventional VM production server. |
| `.wrangler/state/` | Persistent local evaluation database | Protect and back up if needed; removing it removes local records. |
| `.sites-runtime/` | Ignored local tooling configuration and logs | Keep out of Git and review logs before sharing them. |
| Downloaded PDFs and CSVs | Copies generated by the evaluator | Stored in the chosen browser download location and managed separately. |

## Remote machine or VM evaluation

This procedure runs the existing demonstration on a remote Linux machine. It is suitable for an ICT evaluation with fictional data. It does not create separate authenticated accounts for students and supervisors.

### 1. Prepare the remote host

Ask ICT for the VM hostname, username, approved SSH authentication method and any VPN requirement. Obtain Node.js 24 LTS, npm, Git and permission to clone this private repository on the VM. Connect using the hostname and username supplied by the system operator:

```sh
ssh your-username@your-vm-hostname
```

In **Terminal A, now connected to the remote machine**, run:

```sh
node --version
npm --version
git --version
git clone https://github.com/sthsci/contact-point.git
cd contact-point
npm run setup:local
npm run dev -- --host 127.0.0.1 --strictPort
```

Keep this terminal connected. The development server remains bound to the VM's loopback address. Do not open port 5173 to the network or place this development server behind a public reverse proxy.

### 2. Connect from your own computer

Open **Terminal B, a new terminal on your own computer**. Keep Terminal A running the app on the VM. Replace the example username and hostname with the VM details:

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:5173:127.0.0.1:5173 your-username@your-vm-hostname
```

**Expected result:** Terminal B stays open and may print nothing after authentication. This is normal for `ssh -N`. Leave the tunnel running and open [the local tunnel address](http://127.0.0.1:5173) in your browser. Follow the evaluation steps above. The application and its database now run on the remote machine. If local port 5173 is occupied, change only the first `5173` in the forwarding argument to `5174`, then browse to `http://127.0.0.1:5174`.

Press **Ctrl+C** in the tunnel terminal to disconnect, and **Ctrl+C** in the remote application terminal to stop the server. No Imperial domain is needed for this evaluation route.

```text
┌──────────────────────────┐                ┌──────────────────────────────┐
│ YOUR COMPUTER            │   SSH tunnel   │ REMOTE VM                    │
│ Browser on port 5173     ├────────────────> Terminal A: app on port 5173 │
└──────────────────────────┘   Terminal B   └──────────────┬───────────────┘
                                                           │
                                                           ▼
                                            ┌──────────────────────────────┐
                                            │ VM DATABASE                  │
                                            │ .wrangler/state              │
                                            └──────────────────────────────┘
```

**Where to check a problem:** a failed SSH login belongs to VM access; a failed `setup:local` belongs to installation on the VM; a tunnel bind error usually concerns the local port; a browser connection failure requires both terminals to remain open. Reconnect and restart the application if the SSH session hosting Terminal A ends. The next evaluation session needs the start command and tunnel again, not a fresh installation.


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
| GitHub Pages simulator | Static assets on GitHub; simulated record state in browser-tab memory | Fictional profiles, meetings, absence requests, signatures and email previews; no server database and no record submission to GitHub |
| Local evaluation | `.wrangler/state/` inside the project directory on the evaluator's computer | Local database containing fictional participants, meetings, signatures and history |
| Remote VM evaluation | `.wrangler/state/` inside the project directory on the remote machine | The evaluation database; the SSH tunnel does not move its primary storage to the user's computer |
| Existing hosted demonstration | Cloudflare D1, through the application's `DB` binding | Hosted participant details, meeting records, signatures and history; geographical jurisdiction has not been confirmed in this project |
| Future departmental VM deployment | The database volume or managed database selected and recorded by ICT | Departmental records, once the required integrations and storage arrangements are approved; no production VM is configured by this repository |
| CSV exports and printed or saved copies | The user's download folder, chosen storage location or printer | Copies outside the application's access controls; exports require separate protection |
| Backups, snapshots and service logs | Locations selected by the operator or hosting provider | Separate copies and operational metadata; their locations, access and retention must also be recorded |

The app stores names, student IDs, email addresses, supervisor assignments, meeting details, typed names or drawn signature strokes, signing times and record history. No passport or visa-document upload is provided. In a server-backed installation, submitted records are stored in the application database. In the GitHub Pages simulator, simulated records stay in tab memory and are not submitted to GitHub. Hosting services may retain connection logs, which must be considered separately from meeting records.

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

## Service maintenance and handover

The service owner and operator should agree a maintenance schedule appropriate to the pilot. The software does not assign these tasks automatically.

| Activity | Operating procedure |
| --- | --- |
| Access review | Reconcile active identities, roles and supervisor assignments with the authorised roster. Revoke access when it is no longer needed, while retaining records under the agreed retention policy. Record and review privileged operator access separately. |
| Backup and restoration | Back up the database using the chosen hosting platform's supported tools. Include memberships, settings, meetings, absence requests and notification tables. Protect backups, record their location and retention, and restore a copy into an isolated test environment to verify that records and signatures remain readable. |
| Application update | Record the deployed commit and migration state. Review the change, back up the database, install the pinned dependencies, run the checks below and test the new build with fictional records. Apply migrations through the supported hosting procedure, publish the tested build and check sign-in and a representative record. |
| Failed update | Retain the previous build and a documented recovery plan. Reverting application code does not reverse a database migration. The operator must check schema compatibility before rollback; restoring a backup may lose later changes and requires reconciliation. |
| Mail service | Monitor outcomes in the outbox and approved sender mailbox. Review permissions and credential expiry with ICT. Rotate credentials in the server's secret store and test with an authorised test recipient before a departmental notice. |
| Retention and deletion | Apply the agreed policy to records, history, mail copies, exports, logs and backups. There is no delete button or automated retention job. Authorised operator work must account for these separate copies and any applicable retention hold. |
| Content and forms | Review the supplied form wording, declarations, support routes and legal links with their departmental owners. Update `lib/student-rights.json` and its review date, then run `node scripts/write-rights-guide.mjs` to keep the published guide consistent. |
| Staff handover | Transfer the service record, repository and hosting access, deployment revision, configuration inventory, backup and restore procedure, support routes and known limitations. Transfer secrets through the approved credential system, not this README. |

Keep a private change and incident log. Identify which administrator covers reporting deadlines during leave and which operator can restore service. A deployment should have an accountable owner even when the underlying hosting is managed externally.

## Publishing the simulator with GitHub Pages

The public entry page is the working browser simulator, including signature forms, absence requests and the rights section. Selected guides remain available from its walkthrough. The full README stays in the repository rather than being rendered as the homepage. See [GitHub Pages publication](docs/GITHUB_PAGES.md) for build commands and deployment details. The workflow publishes only the browser build, approved guides, blank form templates, logo and print font. No Worker build, database state, mail credentials or participant roster is published.

## Installation troubleshooting

| Symptom | Action |
| --- | --- |
| GitHub reports `Repository not found` | Ask the repository owner for access and authenticate Git. The public simulator does not make the source repository public. |
| Node version is below 24 | Install Node.js 24 LTS in the terminal environment you are using, then rerun the version checks. |
| Setup stops at dependency installation | Read the first error; check registry access, proxy/certificate configuration and available disk space with ICT. Rerun setup after resolving it. |
| `package.json` cannot be found | Enter the `contact-point` folder containing that file before running npm commands. |
| Setup is being run in native Windows | Open WSL2 and install Node.js and Git inside that Linux environment. |
| Database configuration is missing | Run `npm run setup:local` from the project directory, or complete its build and migration stages in order. |
| The browser cannot connect | Check that the application command is still running. For remote evaluation, check the SSH tunnel and its printed errors. |
| Port 5173 is already in use | Stop the other local preview, or use local port 5174 for the SSH tunnel as described above. |
| No reporting month is available | In the demonstration, select Administrator and open a month. In department mode, contact the administrator. |
| Sign-in or records fail on a public VM URL | The evaluation server is intentionally loopback-only. Use the SSH tunnel; a production VM requires the integrations described above. |

## Development time, token use and estimated cost

**The initial prototype and installation guide took approximately 1 hour 57 minutes of elapsed development time. The recorded model workload has an estimated API-equivalent cost of US$83.33 at Standard rates, or US$166.67 at Fast rates.** These are model-usage estimates, not an invoice or the cost of operating a departmental service.

### Measurement window

This is a fixed baseline ending with the installation-guide release at commit [`526bec7`](https://github.com/sthsci/contact-point/commit/526bec7fe300009473e2bce4594bcfca8ab6cdea). It includes the initial implementation, subsequent requested features, documentation, local checks and publication work. It excludes this statistics section, the introductory email and later development. All times below are UTC, also London time on these dates.

| Measure | Recorded result | Interpretation |
| --- | --- | --- |
| First user request | 30 November 2026, 22:15:40 | Start of the observed development window |
| Final completion event | 1 December 2026, 00:12:20 | End of the installation-guide work |
| Elapsed time | **1 hour 56 minutes 40 seconds** | Wall-clock duration, including discussion, tools, builds and waiting; not a stopwatch measure of human labour |
| Source history | **9 commits** | From the first source commit at 22:34:16 to the installation-guide commit at 00:10:06 |
| Model | **GPT-6 Astra** | Recorded model identifier: `gpt-6-astra` |
| Recorded usage | **436 model-usage increments** | Derived from cumulative session counters; four repeated counter events were ignored |

```text
30 NOVEMBER 2026                                1 DECEMBER 2026

┌────────────────┐    ┌────────────────────┐    ┌──────────────────────────┐
│ 22:15:40       │    │ 22:34:16           │    │ 00:10:06                 │
│ First request  ├───>│ First source       ├───>│ Installation guide       │
└────────────────┘    │ commit: 3c414bb    │    │ commit: 526bec7          │
                      └────────────────────┘    └────────────┬─────────────┘
                                                             │
                                                ┌────────────▼─────────────┐
                                                │ 00:12:20                 │
                                                │ Development window ends  │
                                                └──────────────────────────┘


       <────────── 1 hour 56 minutes 40 seconds ──────────>
```

This measures a prototype built with an existing software framework and hosting tools. It does not measure the time to obtain institutional approval, integrate Imperial sign-in, validate a live cohort or establish an operated service. The optional private-host publication failure described above remains outside the successful GitHub Pages and local-evaluation outcome.

### Token accounting

The figures come from the development session's cumulative usage metadata. They include conversation context, instructions and tool results processed across successive requests. They are **not** a count of unique source-code tokens or words written. Reused context accounts for 98.52% of input tokens.

| Token category | Recorded tokens | Counting rule |
| --- | ---: | --- |
| Input, including cached input | 60,639,973 | Total input across the measured requests |
| Cached input | 59,743,744 | Included in input; priced separately below |
| Uncached input | 896,229 | Input minus cached input |
| Output | 292,543 | Includes 71,521 recorded reasoning tokens |
| **Input plus output** | **60,932,516** | Cached input and reasoning are not added again |
| Cache-write input | 0 | No separately recorded cache-write tokens |

The counters were monotonic. Each of the 436 distinct increments matched its corresponding per-request usage record. The largest input was 244,888 tokens, below the model's 272,000-token long-context pricing threshold. The [aggregate measurement record](docs/development-stats.json) contains the dates, counts, calculation inputs and source revision. Private conversation text, account credentials and local session paths are excluded.

### Estimated model cost

The calculation uses the published GPT-6 Astra API prices checked on **1 December 2026**: US$10 per million uncached input tokens, US$1 per million cached input tokens, and US$50 per million output tokens under Standard processing. Fast processing is twice the applicable rates. See the [official model pricing](https://developers.openai.com/api/docs/models/gpt-6-astra) and [API price schedule](https://developers.openai.com/api/docs/pricing).

| Component | Millions of tokens | Standard calculation | Estimated US$ |
| --- | ---: | --- | ---: |
| Uncached input | 0.896229 | 0.896229 × $10 | 8.96 |
| Cached input | 59.743744 | 59.743744 × $1 | 59.74 |
| Output, including reasoning | 0.292543 | 0.292543 × $50 | 14.63 |
| **Standard total** | | **Sum before rounding** | **83.33** |
| **Fast total** | | **Standard total × 2** | **166.67** |

```text
┌────────────────────────────┐
│ Recorded model usage       │
│ 60,932,516 total tokens    │
└─────────────┬──────────────┘
              │  Apply rates to each category, once
              ▼
┌────────────────────────────┐      ┌────────────────────────────┐
│ STANDARD API EQUIVALENT    ├─────>│ FAST API EQUIVALENT        │
│ US$83.33                   │  × 2 │ US$166.67                  │
└────────────────────────────┘      └────────────────────────────┘
```

GPT-6 Astra was used during development. The application does not call a language model to process student records, so this estimate is not a per-student operating charge.

No billing export was supplied, and the usage metadata does not identify the billed processing tier. Both scenarios are therefore shown. Codex subscription allowances, credits and contractual pricing can produce a different actual charge. These estimates exclude separately charged tools, subscriptions, taxes, hosting, storage, staff time and any unrecorded provider-side work. They do not imply that the project cost nothing to develop or deploy.

To recalculate future model usage, separate uncached input, cached input and output, multiply each by the applicable per-million-token rate, and sum before rounding. Apply any long-context or service-tier adjustment per request. A repeat of this measured workload would add approximately US$83.33 under Standard processing or US$166.67 under Fast processing at the cited rates; this is a comparison scenario, not a prediction of the next feature's token consumption.

## Laptop and phone application options

**The interface already runs in a browser on a laptop or phone.** Students and supervisors do not need to install the source code. The public simulator is available now; shared real records require the authenticated departmental installation described above.

An **installable progressive web app (PWA)** is the proposed next step if DoLS wants an app icon and a separate application window. It can reuse the present interface and server. Installation requires appropriate web-app metadata and secure hosting, and support varies by browser and device. A service worker is not required solely for installation. See [MDN's PWA installation guidance](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

This version has no PWA manifest, dedicated installation flow, native mobile package or desktop installer. Some browsers offer their own website shortcuts, but those do not constitute a tested application release.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ PRESENT INTERFACE: meetings, signatures, absences and administration     │
└─────────────────────────────────────┬────────────────────────────────────┘
                                      │ Reuse the interface
            ┌─────────────────────────┼─────────────────────────┐
            ▼                         ▼                         ▼
┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐
│ BROWSER              │  │ INSTALLABLE PWA      │  │ PACKAGED APPLICATION │
│ Laptop or phone      │  │ Icon + app window    │  │ Mobile + desktop     │
│ Available now        │  │ Proposed option      │  │ Separate release     │
└───────────┬──────────┘  └───────────┬──────────┘  └───────────┬──────────┘
            └─────────────────────────┼─────────────────────────┘
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ SHARED DEPARTMENTAL SERVICE                                              │
│ Imperial sign-in + approved hosting + protected central data             │
│ Required for real records whichever interface is selected                │
└──────────────────────────────────────────────────────────────────────────┘
```

### Additional work and planning allowance

The following are **preliminary engineering estimates, not measured delivery times or quotations**. One person-day means eight hours of implementation and verification by a developer familiar with this code. Costs use an explicitly chosen planning allowance of **£500 per person-day**, not an asserted Imperial or contractor rate. Replace that assumption with the department's actual staff or procurement cost. Approval and procurement waiting time is additional.

| Work package | Additional effort | Illustrative labour allowance | Scope and assumptions |
| --- | ---: | ---: | --- |
| Use the existing browser simulator on laptops and phones | No additional development | £0 additional development allowance | The demonstration already exists; this is not a production hosting allowance |
| Add PWA installation to the existing interface | **2–4 person-days** | **£1,000–£2,000** | Manifest, icons, install instructions, update behaviour, sign-in redirect checks, and touch/keyboard/signature/PDF checks on agreed iOS, Android, macOS and Windows devices |
| Prepare the shared departmental service using the existing Worker/D1 architecture, if approved | **10–20 person-days** | **£5,000–£10,000** | Imperial identity integration, membership provisioning, Microsoft 365 configuration, approved storage and backups, access and recovery checks, cohort acceptance and operator handover |
| Adapt the server to a conventional VM runtime/database | **A further 5–10 person-days** | **A further £2,500–£5,000** | Conditional on choosing a conventional VM instead of the current hosting architecture; runtime, database and deployment changes require scoping with ICT |
| Package the existing web interface for iOS, Android, macOS and Windows | **15–30 person-days** | **£7,500–£15,000** | Alternative to the PWA route; signing, build/release pipelines, app links, authentication, printing/sharing, platform testing and distribution. Assumes wrappers around the current interface, not four independent native rewrites |

The shared service is common work. **Choose PWA or packaged applications; do not add both allowances unless both are wanted.** Under these assumptions, an approved existing-hosting service with a PWA would total **12–24 person-days (£6,000–£12,000)**. Choosing a conventional VM adds the conditional adaptation allowance. Institutional decisions, external security review and major accessibility or security findings may change the scope.

AI usage, developer accounts, app-store charges, devices, hosting, backups, support and taxes are excluded from these labour figures. Future AI cost should be calculated from its recorded tokens using the method above; developer-days do not determine token consumption. The prototype's two-hour elapsed time is not a forecast for a tested institutional deployment.

For the PWA route, retain records and signatures in the approved central service. Do not cache authenticated records, signatures or API responses for offline use. If a service worker is added for static assets or updates, test its cache rules and sign-out behaviour. Offline recording and later synchronisation would be a separate feature with conflict, storage and consent requirements.

**Suggested acceptance sequence:** agree the devices and hosting route; complete the shared service; test separate student, supervisor and administrator accounts; check signatures, PDF output, absence decisions and email notices; then verify installation, updates and sign-out on each supported device. The department can continue with the browser service while considering whether installation adds enough value.

## Check the application

The setup command was verified from a clean source copy on macOS on 1 December 2026, including dependency installation, the build, all local migrations and the database-backed integration checks. The SSH instructions describe remote evaluation; no Imperial VM has been provisioned or tested by this repository.

```sh
npm run typecheck
npm test
npm run build
```

The tests cover signature consent and identity, matching content hashes, role isolation, corrections, immutable completed meeting records, absence approval and amendment, invalid dates, duplicate records, stale revisions, CSV formula injection, email queuing and PDF templates. Simulator tests exercise the shared rules without network transport and verify that email remains a preview.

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
| Guided local setup | `scripts/setup-local.mjs` |
| Interactive installation walkthrough | `website/setup/` |
| Initial department provisioning | `scripts/provision.mjs` |
| Shared guide wording | `lib/guidance.ts`, `app/role-guide.tsx` |
| Generate the repository user guides | `scripts/write-guides.mjs` |
| Absence rules and interface | `lib/absence.ts`, `app/absence-panel.tsx` |
| Original-form PDF generation | `lib/print-forms.ts`, `app/print-form.tsx` |
| Public browser simulator | `website/simulator/`, `lib/simulator.ts`, `app/client-runtime.tsx` |
| Shared student rights content | `lib/student-rights.json`, `app/student-rights.tsx` |
| Public simulator and guide build | `website/build.mjs`, `.github/workflows/pages.yml` |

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
