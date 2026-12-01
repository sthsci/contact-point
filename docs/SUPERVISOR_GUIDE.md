# International students visa compliance

**Supervisor guide**

Academic engagement monitoring and supervisory meeting records.

Review supervisory meeting records submitted by your assigned students. Countersign the student-signed version or return it with a specific correction request.

Open the application address supplied by the department or follow the installation steps in the project overview. Local evaluation uses simulated sign-in; the optional hosted demonstration uses ChatGPT sign-in. In the demonstration, select a user role at the top of the application page. In a departmental pilot, each participant uses an individually assigned account. The public GitHub Pages simulator uses the same interface without sign-in; its changes last only in the current tab. See the [simulator walkthrough](SIMULATOR.md).


## 1. Open the review list

Choose the reporting month on Overview. Select Review next record or the Awaiting supervisor card. Open a student's record to read it.

**Expected outcome:** The list contains student-signed records for your assigned students. A student may share a record link, and the administrator may issue an email notice. Sign in with your assigned account to open either link; check the review list regularly.

## 2. Review the meeting record

Check the student, meeting date, format, discussion notes, training and next meeting date. Read the student's signature and any earlier feedback in Record history.

**Expected outcome:** You are reviewing the exact version signed by the student. You cannot edit their signed details.

## 3. Sign or request a correction

If the record is accurate, select Review & sign, add your signature and confirm the declaration. If it needs correction, select Request a change, explain what to update, then select Return to student.

**Expected outcome:** Signing marks the record Complete. Returning it marks Changes requested and allows the student to revise and sign again.

## 4. Confirm the final status

After you sign, check that the status is Complete. If you returned a record, review it again when it reappears under Awaiting supervisor.

**Expected outcome:** Both signatures refer to the same version. A completed record remains read-only.

## Record status and responsibilities

| Status | Meaning | Next action |
| --- | --- | --- |
| Not started | The student has not created a record for the selected month. | Ask the student to start their record. |
| Draft | The student has saved details but has not signed them. | Ask the student to complete and sign the record. |
| Changes requested | The supervisor has asked the student to correct the record. | Ask the student to read the feedback, update the record and sign again. |
| Awaiting supervisor | The student has signed. The assigned supervisor has not yet signed. | Ask the assigned supervisor to review the record. |
| Complete | Both signatures are retained on the same record version. | No further signature is needed. Include the record in the monthly review. |

## Data storage and access

Meeting records are saved in the application database. In local or remote evaluation, that database is on the computer or VM running the application. The GitHub Pages simulator keeps fictional records only in tab memory; refresh or reset clears them. The assigned supervisor and authorised departmental administrators can read the student's meeting content and signatures. See [data storage and protection](DATA_STORAGE.md) for locations, access controls, retention and the institutional clearance record. Exported or printed copies require separate protection in the department's approved storage.

## Absence requests and printed forms

Use Absence requests to create, review and record an absence. Students sign the request, the assigned supervisor approves it, and the administrator records it after confirming notification of the Visa Compliance Office. See the [absence procedure](ABSENCE_REQUESTS.md). Print record and Print request generate PDFs using the supplied forms; see [printing instructions](PRINTING.md).

## International students’ rights

Open Student rights in the application for official UK legislation and guidance on fair treatment, accessibility, personal information, complaints and visa conditions. See the [rights guide](STUDENT_RIGHTS.md).

## Procedural questions

**How are reminders issued?** Administrators use Email participants to preview and issue notices through the configured Microsoft 365 mailbox. Students can use Share record link to contact their supervisor. The demonstration previews emails only. There is no scheduled reminder job. See [record links and Microsoft 365 email notices](EMAIL_AND_SHARING.md) for the procedure and ICT configuration.

**How are completed records corrected?** Completed meeting records are read-only. Contact the department administrator and follow the agreed correction process. Recorded absence requests have a separate Amend request action that preserves the prior signed version.

**What does Export register include?** It includes every student visible to your role for the selected month, regardless of search and status filters. The CSV contains names, student IDs, supervisors, meeting dates and formats, record status, next meeting dates, signing times and a content fingerprint. It excludes discussion notes, signature drawings and detailed history. It is a reporting extract, not a full backup.

**How should a record version conflict be resolved?** Another window or user may have saved a change. Copy any unsaved notes before selecting Refresh record. Refreshing discards unsaved edits in the current window. Review the latest version before continuing.

**Does Complete mean visa compliance has been confirmed?** Complete means that both signatures are saved on the same meeting record. The department assesses engagement under its approved monitoring plan. The app does not determine immigration status or submit reports to UKVI.

[Imperial's engagement monitoring guidance](https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/) · [Return to the project overview](../README.md)
