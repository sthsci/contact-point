# Record links and Microsoft 365 email notices

Students can share a saved record with their assigned supervisor or a department administrator. Administrators can issue a monthly notice or an outstanding-record reminder to students and their assigned supervisors. The application prepares individual messages and submits the approved batch through Microsoft 365.

## Share a record

1. Open the meeting record. Save any changes; the link always opens the latest saved version.
2. Select **Share record link**, then **Copy link**.
3. Send the link through the department's usual communication channel. The recipient signs in with their assigned account.

The link contains an opaque record identifier, without meeting notes, signatures or an access token. It does not grant permission: only the student, their assigned supervisor and authorised departmental administrators can open the record. Signing in preserves the requested record link. An unavailable record produces a generic access message.

Each demo account has a separate fictional workspace. A link copied from one demo account does not share its data with another account. Departmental sharing requires provisioned memberships in the same department and access to the application. GitHub repository access is separate.

## Administrator procedure

1. Check **People** for correct email addresses and supervisor assignments. The operator must correct inaccurate entries. Each participant needs a distinct address.
2. Open **Email participants** from the navigation or department overview. Select the reporting month.
3. Choose **All students and assigned supervisors** for a monthly notice, or **Students with unfinished records and their supervisors** for a reminder. A supervisor receives one message in the batch even if several of their students are included.
4. Select **Preview notice**. Review the recipient selector, deadline, subject and message. Students receive their record link when a record exists, or the reporting-month link otherwise. Supervisors receive the month link for their assigned records.
5. Select **Email N participants**. The app submits the individual messages automatically while this page remains open. Use **Pause after this message** if necessary. In **Dispatch history**, resume or cancel remaining queued messages. Closing the page stops further requests after any request already underway; reopening the email panel allows queued messages to be resumed.
6. Review the outcomes. **Accepted by Microsoft 365** confirms that the service accepted the request, not that the message reached the recipient or was read. Review failures and uncertain outcomes with ICT before preparing another notice. [Microsoft Graph sendMail documentation](https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0).

In the demonstration, the final action is **Save preview to history**. It records the fictional preview without contacting Microsoft 365. In a departmental environment with email disabled, preview remains available and the send action is disabled.

Opening a month or signing a record does not itself issue an email. There is no scheduled reminder job or unattended background dispatcher in this version. An administrator initiates each batch after reviewing it. The pilot supports up to 500 recipients per batch.

## ICT configuration

Use a separate approved departmental deployment. Microsoft 365 email configuration does not implement Imperial single sign-on: the application still needs its approved identity and membership arrangements.

1. Arrange an approved sender mailbox and Microsoft Entra application in the institution's tenant. ICT must authorise application-level sending and restrict the application to the designated mailbox. Review Exchange application RBAC and any existing Entra grants together; an additional unscoped grant can broaden access. [Exchange application RBAC documentation](https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac).
2. Configure the variables below in the **application server's runtime environment**, using the hosting platform's secret settings for the client secret. Do not use GitHub Pages settings, browser JavaScript, the public repository or `.openai/hosting.json` for credentials. In Sites, use its native runtime environment settings and redeploy the approved version.
3. Apply the database migrations, including `0002_rapid_whiplash.sql`, before starting the updated application. Sites applies the committed migrations during deployment. Local evaluation uses `npm run db:local` after building.
4. Keep `MAIL_MODE=disabled` until the sender, permitted recipients, application URL and storage arrangements have been reviewed. Test the approved deployment using test participant accounts and mailboxes. Confirm the expected sender, individual recipient, link access, Sent Items and message-trace results before operational use.
5. Set `MAIL_MODE=microsoft365` to enable dispatch. Reopen **Email participants** to check the displayed sender. Credential expiry, rotation, mailbox monitoring and service limits remain ICT responsibilities.

| Runtime variable | Purpose |
| --- | --- |
| `CONTACT_POINT_MODE` | Set to `department` for individually assigned accounts; demo mode always prevents live email |
| `MAIL_MODE` | `disabled` by default; `microsoft365` enables the configured transport in department mode |
| `MAIL_TENANT_ID` | Approved Microsoft Entra tenant UUID |
| `MAIL_CLIENT_ID` | Approved application UUID |
| `MAIL_CLIENT_SECRET` | Server-only application credential, stored in the platform secret manager |
| `MAIL_SENDER` | Approved sender mailbox address |
| `APP_BASE_URL` | Approved HTTPS application origin, such as `https://application.example.test`; no additional path, query or credentials |

The adapter obtains a short-lived access token with the OAuth client-credentials flow, then calls Microsoft Graph `sendMail`. This implementation uses a client secret; certificate or federated-credential support would require an adapter change. Keep credentials server-side and rotate them under ICT's process. [Microsoft identity-platform client-credentials documentation](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow).

The example origin is deliberately fictional. Use the actual approved **application** origin, not the GitHub Pages documentation address. Never send production email from the simulated local sign-in demonstration.

## Dispatch safeguards and recovery

Recipients and message text are generated on the server from the current departmental directory. Browser requests cannot supply arbitrary recipients or bodies. Every email action requires an authenticated administrator and a same-origin JSON request. The reviewed preview is checked again before a batch is created.

Each batch has a persistent request identifier. Repeating that request returns the existing batch; it does not resend accepted messages. An atomic database claim permits only one dispatcher to submit a queued message. A ten-minute interval between batches of the same type and month reduces accidental duplicate notices. A fresh batch after that interval can include previously contacted participants: review its preview and history before approval.

The app rechecks the recipient, assignment, deadline and reminder eligibility before submission. A changed message is cancelled rather than sent with unreviewed details. A network interruption after submission may leave the outcome uncertain. Failed, uncertain and interrupted messages are not automatically retried. Ask ICT to inspect the sender mailbox or message trace, then decide whether a new notice is necessary. Cancelling a queue cannot recall a message already submitted.

Dispatch history shows the ten latest batches and any older batch with queued messages. Older completed history remains in the database and is available to authorised operators. Processing outcomes that remain unresolved after two minutes are displayed as uncertain.

## Storage and recipient copies

The application database stores each approved batch, initiating administrator, identity, time, recipient, subject, message body and dispatch outcome. These records contain no meeting notes or signatures. Microsoft 365 processes the outgoing message; this adapter requests a copy in the sender's Sent Items, and recipient mailboxes hold their own copies. Hosting and mail services can also retain operational metadata.

Record the institution's Microsoft 365 tenant arrangements, mailbox locations, privileged access, retention, deletion and backup policies in the internal storage assessment. No UK-only storage or email-retention period is inferred by the code. A link in a mailbox remains subject to application access checks, but revoking application access does not delete the email itself. See [data storage and protection](DATA_STORAGE.md).

[Return to the administrator guide](ADMIN_GUIDE.md) · [Technical deployment](DEPLOYMENT.md)
