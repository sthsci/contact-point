# Data storage, protection and institutional clearance

This guide explains where the application stores information, which protections are implemented, and which arrangements the department and ICT must establish. It supports an institutional review; it is not a completed approval or security certification.

**Current status:** Imperial clearance for storing real student records is not recorded in this project. Use fictional information in the demonstration. The production storage location, retention schedule and recovery arrangements remain to be confirmed by the responsible institution.

## Data collected by the application

| Category | Stored information |
| --- | --- |
| Participant directory | Names, email addresses, student IDs, programme details, roles and supervisor assignments |
| Account membership | Stable authenticated identity linked to a participant and department |
| Supervisory record | Reporting month, meeting date and format, supervisors present, discussion notes, training and next meeting date |
| Absence requests | Requested dates, unknown-return indicator, calendar days or estimate, student name and CID, supervisor assignment, status, three signatures, notification confirmation, feedback and prior versions |
| Electronic signatures | Typed name or drawn stroke coordinates, authenticated identity, participant ID, declaration, signing time and record digest |
| Record history | Actions, times, responsible identities, correction feedback and earlier signed versions |
| Email dispatch history | Approved batch, administrator name and identity, time, recipients, subject, body, queue state and provider outcome; no meeting notes or signatures |

Drawn signatures are stored as coordinates within the record, rather than uploaded image files. The application does not perform biometric signature matching. It does not collect passwords, passport scans or visa-document uploads. Meeting notes should contain only information necessary for the departmental purpose; unrelated sensitive information should not be added.

## Where records and copies are stored

| Environment or copy | Actual or proposed location | Responsibility and current limit |
| --- | --- | --- |
| GitHub Pages simulator | Browser assets on GitHub; fictional record state in the current browser tab's memory | No record submission endpoint, shared database, localStorage or IndexedDB. Refresh, close or Reset demo clears the simulated state. Downloaded files and website access logs are separate copies. |
| Source repository | The private GitHub application repository | Application source and fictional examples. Local state, secrets and working rosters are excluded by the current ignore rules. Ignore rules are not encryption and can be overridden. |
| Local evaluation | `.wrangler/state/` in the project directory on the local computer | Persistent local database files. The device operator controls filesystem access and disk encryption. |
| Remote VM evaluation | `.wrangler/state/` in the checkout on the remote VM | The database remains on that VM. The user's browser holds displayed records and unsaved form values during use. |
| Hosted demonstration | Cloudflare D1 bound to the Worker as `DB` | The provider manages the database. This project has not established its precise storage jurisdiction, replication or recovery configuration. |
| Future production VM | A database or volume selected by ICT | Proposed only. Record the actual host, storage service, region and operational owner after the runtime, database and authentication integrations are implemented. |
| Email notices and mailbox copies | Application database, configured Microsoft 365 service, sender Sent Items and recipient mailboxes | The app retains approved notice text and outcomes. Mail-service locations, logs, access and retention require institutional review. |
| CSV export | The browser's download destination | An unencrypted file containing names, student IDs and reporting metadata. It excludes discussion notes, signature drawings and detailed history. |
| Printed records, saved PDFs and screenshots | The selected printer, device or file destination | These can include full meeting content and signatures. They remain accessible independently of the application. |
| Backups and snapshots | The provider or operator's configured backup storage | Location, encryption, retention and restore permissions must be verified separately. A VM snapshot or device backup can copy the database. |
| Logs and identity services | The relevant hosting, authentication and monitoring services | These may process identifiers and connection metadata. The operator must document their recipients, locations and retention. |

Generated report and absence PDFs are created in browser memory from saved data and blank templates. Filled PDFs are not uploaded or persisted as extra server files. Downloads, print spools and paper copies require separate protection. The public application assets contain only the supplied blank templates, logo and print font.

The application does not use browser local storage or IndexedDB as its record database. In a server-backed installation, unsaved edits remain in page memory and Save draft writes to the database. In the public simulator, even saved drafts remain only in tab memory and disappear on refresh or reset. Browser print, download and screen-capture functions can create separate copies. Signing out, resetting a demonstration or revoking an account does not remove copies already downloaded.

The application code does not invoke an AI model to analyse meeting records. Hosted requests still pass through the authentication gateway and application hosting infrastructure, so those providers remain part of the processing arrangement.

## Shared links and email storage

A shared record link identifies a record without granting access. The recipient must authenticate and pass the existing role and assignment checks. A link can remain in messages or browser history after access is revoked; it must never act as a bearer credential.

Administrators can issue notices through a configured Microsoft 365 mailbox. Message bodies contain the reporting deadline, participant name, instructions and sign-in link. Meeting notes, student IDs and signatures are excluded. The application database retains approved message bodies, recipients, initiating administrator and dispatch outcomes. Preview-only batches are also retained in their demo workspace.

Microsoft 365 processes outgoing messages, and this adapter requests copies in the sender's Sent Items. Recipient mailboxes and mail-service logs create further stores outside the application database. Record their location, access, retention and deletion arrangements in the institution's assessment. Revoking application access does not delete previously received messages. No institution-specific Microsoft 365 data location or retention setting has been verified here.

The Microsoft application credential is stored in the hosting platform's server-side secret configuration. It is not stored in the participant directory, message history or client bundle. The adapter obtains short-lived access tokens in server memory and omits credentials and provider response bodies from application error logs. ICT must manage mailbox permissions, credential expiry and rotation. See [email configuration and recovery](EMAIL_AND_SHARING.md).

## Location and encryption

### Hosted D1 database

The repository declares a `DB` binding but does not establish the existing database's jurisdiction. Obtain confirmation from the hosting operator for the primary database, any replicas, backups, logs and related service processing. No UK-only or EU-only storage claim is made for this demonstration.

Cloudflare distinguishes database jurisdiction restrictions from location hints, which do not guarantee placement. A database jurisdiction also does not determine where the Worker processes requests. The operator must assess the complete deployment, not infer residency from its URL. See [Cloudflare's D1 data-location documentation](https://developers.cloudflare.com/d1/configuration/data-location/).

Cloudflare states that D1 uses AES-256 encryption at rest with provider-managed keys and TLS for Worker-to-D1 traffic. These statements describe the provider's service; they are not an independent audit of this deployment. See [Cloudflare's D1 data-security documentation](https://developers.cloudflare.com/d1/reference/data-security/).

The application server must read the records to display and validate them. There is no application-level field encryption or end-to-end encryption. Authorised database and infrastructure operators may access record content. The signature's SHA-256 fingerprint is an integrity digest, not a confidentiality control.

### Local files and an Imperial VM

Local database files and downloaded CSV files are not encrypted by the application. For an approved departmental environment, ICT must configure encrypted disks or database storage, encrypted backups, operating-system permissions and managed keys. Keep the database outside any public web directory and limit service accounts to the required database operations.

Use HTTPS for the eventual production application. The documented SSH tunnel protects the network connection during remote evaluation; it does not encrypt data at rest. The loopback development server is a fictional-data demonstration, not a public service with institutional authentication.

## Access and implemented application controls

Department mode applies the following record visibility rules on the server:

| Role | Record access |
| --- | --- |
| Student | Their own meeting records and the details needed for their assigned supervisor |
| Supervisor | Records for students assigned to them |
| Administrator | The department's meeting records, including discussion content, signatures and history |
| Database or hosting operator | Privileged infrastructure access outside the application's role filters |

The implementation also provides:

- Authentication through the Sites gateway and explicit department membership. The demo role selector is a simulation, not institutional sign-in.
- Parameterised SQL, input limits and validation before saving.
- Same-origin JSON write requests and transactional version checks that reject conflicting updates.
- Signed snapshots with declarations, identities, times and matching content digests. Completed records cannot be edited through normal application actions.
- `Cache-Control: private, no-store` on record, identity and email API responses. This directs compliant caches not to store those responses; it does not prevent a user from making a copy.
- Error logging that omits meeting bodies and signatures in the application's API error handler. Provider logs require a separate configuration review.
- CSV formula neutralisation and exclusion of discussion notes and drawn signatures from the reporting export.

The record history is protected by application rules. It is not an external immutable audit log, and this version does not record every read or export. Institutional SSO, an independently verified access audit and automatic retention enforcement have not been implemented.

## Retention, backups and deletion

There is no default retention deadline or automatic deletion job. Records persist until an authorised operator removes them. The department must define the retention rule and legal or administrative holds, and ICT must implement the corresponding process. Retention decisions should cover drafts, completed meeting and absence records, signed history, notification confirmations, email dispatch history, mailbox copies, exports, logs, replicas and backup expiry.

The application does not schedule backups. Provider recovery features may be available, but their configuration and retention have not been verified for this demonstration. Record the backup frequency, recovery point and recovery time requirements, destination, encryption, access and restore-test result before operational use. Store recovery copies separately from the primary system according to the approved arrangement.

The CSV register cannot restore the database because it excludes notes, drawings and signed history. Test a full database restore in a restricted environment. After restoration, reapply any authorised deletions or access revocations that the restored copy predates. Revoking membership removes application access; it does not delete historical records.

## Institutional clearance record

Imperial provides the [Data Activity Risk-assessment Tool (DART)](https://www.imperial.ac.uk/admin-services/governance/policies-and-guidance/data-assessments/) for assessing processing activities. The department should complete the applicable registration and DPIA process with its information governance contacts before operational use. Use the institution's current procedure to determine the required approvals.

Complete the following record in approved internal storage. The entries below are deliberately unfilled; they are not evidence of approval. Do not publish staff contact lists, credentials, internal host details or completed assessments on GitHub Pages.

| Required record | Evidence to retain internally | Current project status |
| --- | --- | --- |
| Accountable service owner and operator | Named department owner, ICT operator and support arrangements | Not recorded |
| Purpose and permitted data | Agreed fields, access purpose, data classification and privacy information | To be confirmed |
| Institutional assessment | DART/DPIA reference, review outcome and authorised approval record | Not recorded |
| Primary and secondary storage | Provider, host or database, jurisdiction, replicas, backup destinations and log locations | Hosted D1 identified; jurisdiction and secondary locations unverified |
| Access controls | Role list, approved participants, privileged access, joiner/leaver procedure and MFA arrangements | Application roles implemented; production identities and operator arrangements pending |
| Encryption and key control | Storage and backup encryption configuration, transport protection, key owner and recovery arrangements | D1 provider controls documented; local and VM configuration unverified |
| Supplier and transfer arrangements | Relevant hosting and identity terms, processing responsibilities and any required transfer assessment | Institutional review required |
| Retention and deletion | Approved schedule, holds, export handling, deletion procedure and backup expiry | No schedule configured |
| Recovery and incident response | Backup policy, successful restore evidence and reporting contacts | No deployment-specific evidence recorded |
| Release decision | Approved scope, decision date, review date and reference to outstanding conditions | Real-data clearance not recorded |

A VM allocation and an approved domain do not complete this record. Keep the application in fictional-data evaluation until the institution has documented the required arrangements. Publish only a non-sensitive summary of the approved storage and retention information for students and staff.

## Administrator handling procedure

1. Confirm the approved application address, storage arrangement and support contact before inviting participants.
2. Ask the operator to provision and review accounts. Remove access promptly when it is no longer required.
3. Limit meeting notes to the agreed purpose. Avoid unnecessary sensitive information in free-text fields.
4. Export only when needed. Store the file in the approved departmental location with restricted access; follow the approved process for removing temporary downloads and printed copies.
5. Follow the retention and correction procedures. Refer access, correction or deletion requests to the responsible institutional contact rather than changing signed records informally.
6. Report suspected inappropriate access or disclosure through the institution's incident process. Do not place personal records, signatures or credentials in GitHub issues.

For deployment steps, see the [technical deployment guide](DEPLOYMENT.md). For the monthly reporting workflow, see the [administrator guide](ADMIN_GUIDE.md).
