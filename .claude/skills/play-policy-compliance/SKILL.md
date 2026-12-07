---
name: play-policy-compliance
description: "Use when adding or changing Android permissions, sensitive data access (call log, SMS, contacts, phone state, location, recordings), consent or permission screens, privacy policy text, Play Console declarations, the Data safety form, or the app's distribution channel. Checks the change against Google Play's restricted-permission and user-data policies before release, so the call-tracking app is not rejected or removed."
---

# Play Policy Compliance

Call log access is a restricted permission on Google Play. A change that is technically correct can
still get the app removed. Review policy impact before writing code, and again before release.

## Distribution decision

Record the chosen channel in the app README and revisit it when the audience changes:

- **Public Play Store**: `READ_CALL_LOG` needs an approved Permissions Declaration Form in Play
  Console, and the use must match a permitted core-functionality case. Expect review delays.
- **Private distribution** (managed Google Play private app or MDM for company-owned devices): fewer
  listing constraints, but the user-data, consent, and privacy rules below still apply.

## Checklist for any sensitive-permission change

- The permission is needed for core functionality; there is no narrower API or system picker.
- A clear in-app explanation is shown before the system prompt, in context, naming what is read and
  why.
- Denial is honoured: no nagging loops, no blocking unrelated features, and a manual alternative
  where possible. "Don't ask again" leads to an Open settings action, not a re-prompt.
- Only the data needed is read (for example only the selected SIM), and it is used only for the
  disclosed purpose.
- The privacy policy, the in-app disclosure, and the Play Console Data safety form describe the same
  data types, purposes, sharing, retention, and deletion.
- Data in transit uses TLS; data at rest is encrypted (see `pii-data-handling`).
- No call-audio recording through Accessibility APIs or other policy-prohibited techniques.

## Before release

- Re-read the current Play policy pages for SMS and Call Log permissions and for sensitive
  permissions; they change several times a year. Note the date checked in the release notes.
- Diff `AndroidManifest.xml` permissions against the previous release, including permissions merged
  from dependencies (`./gradlew :app:processReleaseManifest`, then inspect the merged manifest).
- Update the declaration form and Data safety form in the same release as the code change.
