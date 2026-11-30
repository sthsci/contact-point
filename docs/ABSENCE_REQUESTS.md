# Absence requests

The online procedure follows the supplied PGR Absence Request Form: the student requests an absence, the assigned supervisor approves it, and a PGR administrator records the request and confirms that the Visa Compliance Office has been notified. The request, signatures and history remain in the application database.

## Student procedure

1. Select **Absence requests**, then **Request an absence**. Check your name, CID and assigned supervisor. Ask the administrator to correct inaccurate profile details.
2. Enter **From** and **To**. The app calculates calendar days inclusively, including weekends. If the return date is unknown, select **Return date not yet known** and enter the estimated number of days.
3. Select **Save draft** to return later, or **Sign & request absence** when the details are ready. Read the declaration, type or draw your signature, and confirm it.
4. The request becomes **Awaiting supervisor**. Use **Share request link** to contact your supervisor if needed. They must sign in with their assigned account. Submission does not automatically send an email.
5. Check the status and any review note. If changes are requested, correct the details and sign again. A pending request can be withdrawn; its history is retained.
6. If dates change after the request is recorded, select **Amend request** and explain the change. This also allows an unknown return date to be confirmed. The earlier signed version remains in the history. The amended version requires fresh student and supervisor signatures and administrative recording.

The supplied form asks for submission at least two weeks before the absence and states that bookings should not be made before approval. The app shows a prompt for short-notice or past start dates, rather than preventing an urgent request from reaching the department. The department determines whether the absence is permitted under its current procedure.

## Supervisor procedure

1. Open **Absence requests** and find a request marked **Awaiting supervisor**. Only requests assigned to you are visible.
2. Review the student's identity, dates, number of days and signature. If the return date is unknown, assess the request under the department's procedure.
3. Select **Approve & sign** to approve this version. Alternatively, select **Request a change** or **Decline request** and provide a specific reason.
4. An approved request becomes **Awaiting administrator**. Supervisor approval is distinct from administrative recording and notification.

## Administrator procedure

1. Open **Absence requests** and select **Awaiting administrator** in the status filter.
2. Review the dates, student signature, supervisor approval and any earlier versions.
3. Notify the Visa Compliance Office through the approved departmental process. The app does not perform this notification.
4. Select **I have notified the Visa Compliance Office about this request**, enter the actual notification date and the reference or communication channel, then select **Record & sign**.
5. Confirm the original form's declaration and add your signature. The status becomes **Recorded and notification confirmed**. This status records your confirmation; it is not evidence from an external notification system or an immigration decision.

An administrator can return a request for correction or decline it while administrative review is pending. Returning it clears the active signatures and requires a fresh review of the revised details. Prior signatures remain in the request history.

## Printing and sharing

**Print request** generates a PDF using the supplied absence form's A4 layout. Save changes first, then use the PDF viewer's print control or **Download PDF**. Unsigned signature areas remain blank. The print template retains the supplied form's historical “Tier 4” wording and contact instruction; the application's online workflow uses the current assigned roles and does not send messages to an address extracted from the document.

A shared request link carries an identifier, not permission. Students see their own requests, supervisors see assigned requests, and administrators see their department's requests. Demo accounts have separate fictional workspaces.

## Storage and history

The `absence_requests` table stores dates, estimated or calculated days, participant names and CID, assigned supervisor, three electronic signatures, notification confirmation and revision history. It does not request a passport, medical evidence or a reason for travel. Review and amendment notes are retained with the request.

PDFs are generated in the browser from saved data and the blank template. Generated PDFs are not uploaded or retained as additional server files. Downloaded or printed copies require the same protection as other departmental records. See [data storage and protection](DATA_STORAGE.md) and [printing supplied forms](PRINTING.md).

[Return to the administrator guide](ADMIN_GUIDE.md) · [Project overview](../README.md)
