# Security scope

International students visa compliance is an independent pilot application. Do not use the fictional demo for real student records.

The [data storage and protection guide](docs/DATA_STORAGE.md) identifies the storage locations, access controls, encryption limits, retention gaps and institutional clearance record. No completed Imperial clearance for real student data is recorded in this repository.

Application controls include authenticated API access, explicit membership in department mode, student ownership and supervisor assignment checks, same-origin JSON writes, parameterised SQL, bounded request bodies, text and signature validation, atomic concurrent-write checks, locked signed records and CSV formula neutralisation.

The app trusts the Sites identity gateway. Deploying the Worker on an unprotected origin would make its identity headers forgeable. Department mode must be configured server-side; browser persona selection is intentionally available only in isolated demo workspaces. An operator must provision departmental memberships.

Electronic signatures preserve the signer identity, declaration, content digest and server timestamp. These are not externally certified signatures, and database administrators can alter data. No guarantee of UKVI, GDPR or institutional compliance is made.

The application does not encrypt local database files or exported CSV files. Storage encryption and protected backups must be supplied by the device operator, ICT or hosting provider. Provider-managed encryption is not end-to-end encryption. The hosted D1 jurisdiction and recovery settings have not been verified for this project. No automatic retention/deletion job, backup scheduler or full read/export access audit is implemented.

Shared record links carry no access token; role checks apply after sign-in. Email actions require an administrator and a same-origin request. Recipients and message bodies are generated from the departmental directory, checked against the reviewed preview and revalidated before dispatch. Durable request identifiers and atomic claims prevent automatic retries from resending accepted messages. Network uncertainty requires operator review. Microsoft 365 credentials are server-only, and ICT must scope sending to the approved mailbox. See [record links and email notices](docs/EMAIL_AND_SHARING.md).

For a suspected vulnerability, contact the repository owner privately through an agreed channel. Do not post student data, signatures, credentials or research notes in public issues. There is no public vulnerability-reporting email configured in this prototype.
