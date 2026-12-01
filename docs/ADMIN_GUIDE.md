# International students visa compliance

**Administrator guide**

Academic engagement monitoring and supervisory meeting records.

Apply this procedure for each reporting month. Students submit supervisory meeting records, supervisors review and countersign them, and administrators monitor completion.

Open the application address supplied by the department or follow the installation steps in the project overview. Local evaluation uses simulated sign-in; the optional hosted demonstration uses ChatGPT sign-in. In the demonstration, select a user role at the top of the application page. In a departmental pilot, each participant uses an individually assigned account. The public GitHub Pages simulator uses the same interface without sign-in; its changes last only in the current tab. See the [simulator walkthrough](SIMULATOR.md).


## Initial departmental setup

Ask the system operator to create the participant accounts, assign supervisors and check access. Confirm the department's reporting dates, signature process and record retention arrangements before entering real student data. The People page lets you check the existing list. Adding accounts and changing assignments currently require the system operator.

Once this setup is complete, the monthly routine below uses the app. Technical setup instructions are in the [deployment guide](DEPLOYMENT.md).

## 1. Review participant details

Open People. Check each student's name, student ID and assigned supervisor. Ask the system operator to correct missing people or assignments before the month begins.

**Expected outcome:** Each student has the correct supervisor. Changes to accounts and assignments currently require the system operator.

## 2. Open a reporting month

Select Open a reporting month. Choose the month and the date by which records are due, then select Open month. Use Email participants to prepare the monthly notice.

**Expected outcome:** The new month appears in the month selector. Each student can create one record for that month. Email notices are reviewed and issued in the next step.

## 3. Email students and supervisors

Open Email participants, select the month and choose all participants or those with unfinished records. Select Preview notice and review the recipients, deadline and message. Select Email N participants to begin dispatch, and keep the page open. The demonstration instead offers Save preview to history and sends no email.

**Expected outcome:** The app submits individual messages through the configured Microsoft 365 mailbox. Dispatch history records the outcomes and lets you resume or cancel queued messages. Acceptance by Microsoft 365 does not confirm delivery. Ask ICT to review failed or uncertain outcomes before a new notice.

## 4. Review outstanding records

Select the month on Overview, then select View unfinished records. Check the status and the Next action label. Contact the student for Not started, Draft or Changes requested. Contact the assigned supervisor for Awaiting supervisor. Email participants can prepare a reminder for students with unfinished records and their supervisors.

**Expected outcome:** Each outstanding record identifies the responsible participant and next action. Consult the record for feedback and revision history.

## 5. Review and export the register

Check the selected month and review any outstanding records. Select Export register to download the CSV. Keep it in the department's approved location and follow the department's reporting procedure.

**Expected outcome:** The export includes every student visible to your role for that month, including unfinished records. It excludes discussion notes and does not submit anything to UKVI.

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
