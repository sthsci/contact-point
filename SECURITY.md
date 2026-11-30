# Security scope

Contact Point is an independent pilot application. Do not use the fictional demo for real student records.

Application controls include authenticated API access, explicit membership in department mode, student ownership and supervisor assignment checks, same-origin JSON writes, parameterised SQL, bounded request bodies, text and signature validation, atomic concurrent-write checks, locked signed records and CSV formula neutralisation.

The app trusts the Sites identity gateway. Deploying the Worker on an unprotected origin would make its identity headers forgeable. Department mode must be configured server-side; browser persona selection is intentionally available only in isolated demo workspaces. An operator must provision departmental memberships.

Electronic signatures preserve the signer identity, declaration, content digest and server timestamp. These are not externally certified signatures, and database administrators can alter data. No guarantee of UKVI, GDPR or institutional compliance is made.

For a suspected vulnerability, contact the repository owner privately through an agreed channel. Do not post student data, signatures, credentials or research notes in public issues. There is no public vulnerability-reporting email configured in this prototype.
