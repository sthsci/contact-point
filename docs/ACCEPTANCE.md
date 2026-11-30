# Pilot acceptance checks

## Completed during development

- TypeScript checking, workflow unit tests and production build.
- Local API checks for unauthenticated access, cross-origin writes and role boundaries.
- Concurrent cycle creation and record saves: one succeeds, one receives a conflict, and no history is lost.
- Browser: student creates and saves a meeting, signs with a typed name, supervisor draws a signature, record becomes complete and read-only.
- Desktop and narrow-screen layout, student search and persistent database records.
- Shared-link copying and sign-in return path; narrow-screen email previews, both recipient roles and saved preview history.
- Mocked Microsoft 365 acceptance, rejection and uncertain outcomes; SQL queue isolation, request replay, concurrent claims and demo-only transport prevention.

## Check the guides and interface

- Open Admin guide and follow the five tasks using the buttons provided. Check that the people list, month dialog, unfinished-record filter and export correspond to the instructions.
- Confirm that the student overview identifies the next step for a new, draft, returned, awaiting-supervisor and complete record.
- Check that Review next record opens a student-signed record assigned to the supervisor.
- Read each user guide on a narrow screen and check Print guide before distributing it.
- Confirm that staff understand administrators initiate email batches, the demo previews only, Microsoft 365 acceptance does not confirm delivery, and Complete refers to the record rather than an immigration decision.

## Repeat with separate pilot accounts

1. Sign in as student A. Only their records and assigned supervisor are visible. Student B's record cannot be fetched or changed.
2. Save a draft, sign out, then sign in on another device. The draft is still present.
3. Try an invalid next meeting date and a future meeting date. Signing must be blocked with a useful error.
4. Sign as student A. Fields are locked and the assigned supervisor sees the record. Student A cannot call the supervisor approval action.
5. Sign in as an unassigned supervisor. Student A's record must not be accessible.
6. Request a correction as the assigned supervisor. The prior signature and fields remain visible in history. The student can edit and must sign again.
7. Countersign the new version. Student and supervisor content digests must match; the final record is read-only in every role.
8. Open two tabs and try concurrent changes. One receives a conflict and cannot silently overwrite the other.
9. Check the departmental dashboard and exported monthly register. Ensure the roster, reporting period, dates and states match the approved process.
10. Check keyboard-only signing, touch drawing, focus order, assistive-technology labels and printing on the department's supported devices.
11. Revoke a participant's membership and Site access. Confirm they can no longer read records.
12. Restore a database backup into a separate restricted environment and verify both signatures and signed snapshots.

The demo's role switch demonstrates the workflow; it is not evidence that university identity integration has been tested. No institutional SSO or real student data was used during development.

## Storage and protection checks before operational use

- Complete the internal [storage clearance record](DATA_STORAGE.md#institutional-clearance-record) and record the authorised release decision.
- Verify the primary database, replica, backup and log locations against the approved arrangement. Do not infer jurisdiction from a hostname or location hint.
- Verify transport protection, storage and backup encryption, key responsibility and privileged account access on the actual deployment.
- Confirm that students, supervisors and administrators understand which roles can read meeting notes and signatures.
- Test record and identity API cache headers, account revocation, database restore and the agreed retention/deletion process. Record evidence of the result.
- Check that database files, credentials, real rosters, exports and signed records are absent from Git and the public documentation build.
- Store a test CSV in the approved location and confirm its access controls. Check the handling of downloaded, printed and backup copies separately from the application.

These are operator acceptance tasks; they are not represented as completed by the application's unit tests.

## Record links and email acceptance

- Copy a saved student's record link. Confirm that signing in preserves the target, the assigned supervisor can open it, and an unrelated account cannot. Check that unsaved changes are not represented as saved content.
- Preview notices for both audiences and outstanding-record reminders. Confirm the month, deadline, individual recipient and one message per supervisor. Verify that emails contain no discussion notes or signatures.
- Confirm that student and supervisor accounts cannot use any email API action, cross-origin requests fail, and supplied arbitrary recipients or message bodies are rejected.
- Run the unit tests for scoped SQL queues, request replay, atomic claims, preview fingerprints, interrupted outcomes and mocked Microsoft 365 responses. No real messages are sent by these tests.
- In an approved test deployment, configure a restricted sender with ICT. Issue a notice only to the approved test roster, confirm actual message receipt, inspect Sent Items and message trace, and verify mailbox scope. This live-mail acceptance has **not** been performed during development.
- Pause and resume a test batch, cancel queued messages and simulate service failure. Check accepted messages are not retried, uncertain messages require review, and changing participant details cancels the affected queued message.
- Include dispatch history, sender and recipient mailbox copies, credentials and mail-service metadata in the storage, access and retention review.

## Absence and print acceptance

- Check student, assigned supervisor and administrator transitions. Confirm that administrators cannot sign before supervisor approval or complete recording without an explicit notification confirmation. Test unrelated accounts and simultaneous writes.
- Test unknown return dates, inclusive day counts, corrections, declines, withdrawal and amendment of a recorded request. Earlier signed versions must remain accessible in the history.
- Compare a generated supervisory PDF against the supplied blank form at A4 size. Verify names, dates, both signature areas and every note. Check continuation pages for long entries and error handling for unsupported text.
- Compare the absence PDF's fields and signature dates with the saved request. Unsigned areas must remain blank. Confirm that the supplied historical wording does not trigger an automatic email or external notification.
- Check the supplied logo, blue palette, keyboard navigation and absence form on narrow and wide screens. Review the printed templates and the legacy absence wording with the department before operational use.
