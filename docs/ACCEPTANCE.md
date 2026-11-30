# Pilot acceptance checks

## Completed during development

- TypeScript checking, workflow unit tests and production build.
- Local API checks for unauthenticated access, cross-origin writes and role boundaries.
- Concurrent cycle creation and record saves: one succeeds, one receives a conflict, and no history is lost.
- Browser: student creates and saves a meeting, signs with a typed name, supervisor draws a signature, record becomes complete and read-only.
- Desktop and narrow-screen layout, student search and persistent database records.

## Check the guides and interface

- Open Admin guide and follow the four tasks using the buttons provided. Check that the people list, month dialog, unfinished-record filter and export correspond to the instructions.
- Confirm that the student overview identifies the next step for a new, draft, returned, awaiting-supervisor and complete record.
- Check that Review next record opens a student-signed record assigned to the supervisor.
- Read each user guide on a narrow screen and check Print guide before distributing it.
- Confirm that staff understand reminders are manual and that Complete refers to the record, not an immigration decision.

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
