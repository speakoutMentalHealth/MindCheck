# MindCheck Outreach

The static /outreach/ page is a fictional, in-memory preview. It makes no API calls and demo QR codes only open a sample event. No participant data belongs in this preview. Only the Node service marks its own HTML as connected. Host the connected version on a dedicated origin without the main app service worker. Serve only its five allowlisted assets and API through the proxy. Link the public partnership entry to that approved origin after acceptance.

## Deployment

Use Node 24 with a persistent encrypted volume outside any web root and a dedicated low-privilege service account. Supply OUTREACH_DB (absolute SQLite path), OUTREACH_KEY (32 random bytes in base64 from a managed secret store) and OUTREACH_ORIGIN (exact HTTPS origin, no trailing slash). Keep the database and separate recovery key backed up, verify restoration and restrict operator access. Never rotate the key without re-encrypting outstanding contacts.

Run node --test server/outreach/test.mjs before deployment. Run node server/outreach/service.mjs serve behind a TLS reverse proxy on the same host. Proxy /outreach/ to 127.0.0.1:8787. Enforce body size, request rates, bot and duplicate submission controls, no caching and no header/request body logs. Isolate staging from production. Do not mount the database under the public GitHub Pages directory.

Use the following in a private terminal only. Commands to grant access print a bearer credential once. Deliver it through a secure channel. Each individual needs a separate credential. Keep the SHA-256 digest in the access register for revocation.

    node server/outreach/service.mjs org "Example partner" Community
    node server/outreach/service.mjs grant ORG_ID manager
    node server/outreach/service.mjs grant ORG_ID analyst
    node server/outreach/service.mjs grant ORG_ID clinician
    node server/outreach/service.mjs revoke CREDENTIAL_DIGEST

Each grant expires after 30 days. Set up upstream staff identity verification and MFA before using real records. Confirm authentication, tenant isolation, consent wording, local support coverage, withdrawal, retention, backups, audit access, incident handling and referral handover with the responsible team. The clinical flag is per organisation and starts off. Only enable it through an approved administrative database change after these controls are verified. Clinical follow-up dates are task reminders inside the queue. They do not send notifications. Closed requests erase contact ciphertext. Expiry cleanup runs on startup and hourly. Retain only permitted aggregate reports. Visit markers for closed events expire 30 days after the scheduled event date. Download the report before cleanup. Check-ins count sessions, never screened patients.

The public MindCheck link retains the existing age and assessment gates. No automatic transfer of scores, Tally answers or health details is implemented. Outreach screening requires the separate clinical review and Tally safety sign-off. Offline field use is limited to printable invitations and a downloadable field guide. Edition labels do not enable billing or imply active subscriptions.
