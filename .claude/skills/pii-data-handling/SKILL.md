---
name: pii-data-handling
description: "Use when code touches personal data: phone numbers, contact names, call history, call recordings, employee identities, device identifiers, or location. Covers collection minimisation, encryption at rest and in transit, masking in logs and UI, access control, retention and deletion, exports, and consent records."
---

# PII Data Handling

Call logs reveal who talks to whom and when. Treat every phone number and contact name as personal
data belonging to both the employee and the person they called.

## Collect less

- Read only what the feature needs (for example only the selected work SIM).
- Do not upload contact names unless the dashboard feature needs them; prefer matching numbers to
  CRM leads on the server.

## Protect

- TLS for all traffic; reject plain HTTP outside local development.
- Encrypt sensitive columns (phone numbers, names, recording keys) with keys from the cloud secret
  manager or KMS, in addition to disk-level encryption. Store a keyed hash (HMAC) of the normalised
  number for lookups and de-duplication.
- Normalise numbers to E.164 before hashing so the same number always matches.
- Keep recordings in private object storage with server-side encryption and short-lived signed URLs.

## Show and log less

- Logs, metrics, traces, and error reports never contain full phone numbers, names, or recordings.
  Use the hash or a masked form such as `+91******1234`.
- UI shows full numbers only to roles that need them; exports are permission-checked and audited.

## Retention and rights

- Define a retention period per data type in configuration and run a scheduled purge job with tests.
- Support deleting an employee's or a tenant's data on request, including backups on their normal
  rotation, and record the deletion.
- Store consent: who agreed, to which version of the disclosure, and when.
- Check the data-protection law of each country you operate in before launch.

## Review checklist

- New fields with personal data are listed in the data inventory and the privacy policy.
- No personal data in test fixtures; use synthetic numbers.
- Access to the new data is covered by `authentication-rbac` and `multi-tenant-isolation` tests.
