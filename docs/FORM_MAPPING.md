# Supervisory meeting form mapping

This implementation follows the structure of the supplied supervisory meeting report. The completed source PDF and its handwritten signatures are private source material and are deliberately not redistributed.

| Original form | Online record |
| --- | --- |
| Date of meeting | Required date; cannot be in the future |
| Format of meeting | Face-to-face, video call, phone or email |
| Candidate name | Taken from the authenticated participant's provisioned profile |
| Supervisors present | Required list of attendees |
| Items discussed | Required discussion notes, up to 12,000 characters |
| Graduate School courses attended | Optional training notes, up to 4,000 characters |
| Date of next meeting | Required date after the recorded meeting |
| Candidate's signature | Typed or drawn signature with explicit declaration |
| Supervisor signature(s) | One assigned supervisor's typed or drawn signature |

“Video call” generalises the original Skype option. Listing multiple supervisors as present does not collect multiple supervisor signatures. Extending the app to several required countersigners needs an agreed approval rule.

Additional workflow fields are the reporting month, record deadline, student ID, assigned signing supervisor, completion state, revision, signing time and content digest. Reporting months are configured by the department, not extracted from policy.

The original example contains a next-meeting date earlier than the meeting date. The app catches that class of entry error. It does not import or copy the source's personal details, research notes or signature images.

# Signature semantics

The student signs the current revision after final validation. That locks the fields. The supervisor either signs the same content digest or returns the record with a reason. Returning it archives the student-signed snapshot and clears the active signature; the student must sign the revised content again.

The SHA-256 digest includes record ID, student ID, supervisor ID, reporting month, revision and the ordered meeting fields. It excludes the signature itself so both signers can attest to the same content. Each signature separately records the authenticated identity, participant ID, name, method, time and declaration.

History is append-only through ordinary application operations, but a database operator can change it. These are electronic acknowledgements, not externally notarised or qualified digital signatures. Departmental acceptance must be established before operational use.

## Printed template and absence form

The additional blank supervisory Word form is retained as a sanitised PDF template. Print record fills its original fields and signature areas, preserving the first-page layout. The supplied absence form provides a separate request workflow with student, supervisor and PGR administrator signatures. See [printing supplied forms](PRINTING.md) and [absence requests](ABSENCE_REQUESTS.md).
