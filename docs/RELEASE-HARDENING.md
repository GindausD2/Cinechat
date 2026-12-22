# Release reliability, requested emails and operational checks

Work continues in **GindausD2/Cinechat**, from `cdf638f`, without replacing the application, resetting existing data, adding public chat or payments, merging, or deploying. This restored computer started without a checkout or database; the exact draft branch was cloned and its migrations applied to new isolated local containers. No production database was contacted.

## Findings and changes

The previous GitHub run passed 33 browser cases and failed the community notification assertion. The test waited for a username already visible in discovery, then read notifications while acceptance could still be in flight. The test now holds the request behind a deterministic gate, waits for its actual response and refreshed requests section, checks the recipient/actor/type, and rejects a repeated acceptance without a duplicate notification. The database now commits acceptance and its notification in one transaction.

CI keeps its failure status but runs mobile/responsive suites independently after a successful build even when an earlier browser suite fails. Audit runs after successful installation. Older runs on the same branch are canceled; there is no `continue-on-error` or blanket retry hiding a failure.

The first updated GitHub run remained in encoder package installation during repeated status checks. CI now reuses an installed FFmpeg and bounds encoder setup to five minutes and browser/dependency setup to ten minutes. Missing tools still fail the run; setup delays do not silently bypass tests.

A fresh dependency audit on 22 December 2026 found **18 advisories (including two critical)**, although the October snapshot was clean. Compatible updates clear all 18 at this check. Notable installed versions are Next.js 16.5.3, Socket.IO 4.8.4, ws 8.23.4, cross-spawn 7.1.2 and Vite 8.4.5. Prisma remains 6.19.3; its transitive Effect dependency is pinned to compatible patched 3.22.1 rather than forcing the audit tool's suggested Prisma downgrade or replacing the database. Build, migration and application verification remain required after updating. An advisory snapshot is not a security guarantee.

## Requested screening emails

Email reminders are optional, per screening, and off by default. They require a verified account email, working SMTP and `SCREENING_EMAILS_ENABLED=true`. The new unchecked “Also email me for this screening” control is separate from the existing in-app reminder. Disabling this environment flag stops screening emails without breaking account verification/password-reset mail.

The additive migration `20261222000100_optional_screening_email` stores the requested preference, region, delivery time, lease and attempt count. Existing reminders remain in-app only. No existing tables or records are dropped. Account exports include the preference/delivery metadata; account/room deletion cascades to reminders. Tokens store only hashes and expire after 24 hours; existing expired-token cleanup handles them.

Each worker considers at most 20 emails per pass. A five-minute lease coordinates workers, with at most three attempts and bounded SMTP connection/socket timeouts. Immediately before delivery it rechecks the user, current invitation/membership, blocks, host suspension, policy acceptance, age, region and configured media rights. Private email text contains the requested start time and an authenticated room link, without exposing chat or a bearer invitation. The SMTP provider receives the account email as already disclosed for transactional mail.

Unsubscribe links permit only stopping that screening's email preference, without sign-in. GET renders a generic confirmation and changes nothing; POST consumes the single-purpose token with same-origin checks and rate limiting. In-app reminders remain unchanged. Withdrawing an existing email choice also stays available without a new policy acknowledgement, renewed invitation or configured delivery service; this only reduces a saved preference and grants no access. Invalid, expired and reused tokens are rejected. Sent or in-flight mail cannot be recalled. SMTP and PostgreSQL cannot be committed atomically: a worker crash after provider acceptance but before its delivery record can cause a retry. This is bounded best-effort delivery, not an exactly-once promise. Real provider delivery, SPF/DKIM/DMARC and sender ownership remain unverified without credentials.

The draft privacy text and policy version are updated to **2026-12-22**. Existing acknowledgement records are retained; existing accounts review the updated version before new theater participation, through the existing onboarding flow. Account management/export/deletion and email unsubscribe remain accessible. No marketing program is added. Founder/legal review is still required before publishing these drafts.

## Metadata and media boundaries

People summaries now describe all their verified CineChat film/role associations, grouping multiple roles per film. The seed upgrades only an exact previously generated sentence; operator-written biographies are preserved. It invents no life history or outside credits. There are still six curated films, 36 people and only one approved portrait; additional movies, photographs, languages and complete biographies require properly sourced permissions/evidence.

`npm run catalog:audit` reports missing audio metadata, credit and portrait counts, and configured rights availability in `REGION_DEFAULT`. It is read-only, does not expose source URLs, does not contact streaming sites and does not enable streams or grant distribution rights.

The official Blender sample download returned **HTTP 403 through this computer's configured proxy**. This does not establish an outage at Blender. No DRM, paywall or network block is bypassed. Actual licensed film delivery must be verified from the intended hosting environment/CDN.

Automated playback checks can now use an explicit, moving **synthetic test pattern**, visibly marked “NOT the movie,” with generated test audio and clearly labeled test caption cues. It lives in `.data/test-media`, separate from `.data/media`; the catalog and normal film assets are not overwritten. `CINECHAT_TEST_MEDIA=true` requires explicitly enabled local media and a loopback application origin. Production preflight rejects this flag. CI uses this deterministic fixture so third-party download availability does not mask authorization/synchronization regressions. A test-pattern playback pass establishes decoding, timelines and controls, not successful commercial/Blender film delivery. The previously published October screenshots retain their historical real licensed film frames; they are not relabeled as new captures.

```sh
CINECHAT_TEST_MEDIA=true npm run media:test-fixture
CINECHAT_TEST_MEDIA=true npm run media:hls-fixture
CINECHAT_TEST_MEDIA=true SCREENING_EMAILS_ENABLED=true E2E_PRODUCTION=true npm run test:e2e
CINECHAT_TEST_MEDIA=true SCREENING_EMAILS_ENABLED=true E2E_PRODUCTION=true npm run test:mobile
CINECHAT_TEST_MEDIA=true SCREENING_EMAILS_ENABLED=true E2E_PRODUCTION=true npm run test:responsive
```

The normal `npm run media:setup` still downloads the authorized film. No generated test fixture is presented as an enabled production movie. Browser tests use a loopback-only SMTP receiver that never forwards mail; `.invalid` recipients exercise real delivery rejection.

## Release and operations tooling

- `npm run check:production`: redacted validation of HTTPS origins and matching auth origin, distinct secrets, authenticated PostgreSQL/Redis TLS, authenticated SMTPS/mandatory STARTTLS, sender/contact placeholders, explicit CDN hosts, launch-country configuration, optional OAuth pairs and disabled development switches. Private secured data-tier hosts remain supported. It checks configuration shape, not ownership, legal compliance or connectivity.
- `npm run release:smoke`: bounded, nonredirecting web/realtime health checks after production preflight. `-- --local` is explicitly restricted to loopback for automated tests. Healthy responses check PostgreSQL/Redis connectivity through the actual services, not just an HTTP 200.
- `npm run mail:verify`: verifies the configured SMTP connection without sending mail, after preflight. `-- --local` permits only loopback test SMTP. Provider error bodies/credentials are not printed.
- `npm run db:backup:local`: local Compose only. Writes a private custom-format archive under `.data/backups`, restores it into a new randomly named temporary database, compares migration/core table counts, then drops only that temporary database. It never restores over the application database. The archive is personal data, mode 0600 in a mode-0700 directory, ignored by Git. This development check does not provision managed production backups, encryption, offsite storage or PITR.

Both web and realtime services already have dependency-aware health endpoints. Production monitoring, alerts, scheduled privacy cleanup, backup retention, restore drills and human moderation/copyright response procedures must be configured with the actual operator/providers. See [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md).

## Verification record

The restored baseline passed lint, TypeScript, its 53 unit tests and production build before changes. The focused new check passed friendship acceptance and both real-SMTP email scenarios, including worker deduplication, sign-in-free unsubscribe, unauthorized/revoked access, repeated-token rejection and a three-attempt failure bound. Local backup/isolated restore, health smoke and no-send SMTP verification passed. The full updated unit/build and browser/CI results are recorded in [draft PR #1](https://github.com/GindausD2/Cinechat/pull/1); this document does not replace actual run results.

The responsive matrix adds the unsubscribe page and enlarged-text coverage. The same-session video/chat/draft checks and public emoji-only backend tests are preserved. Browser emulation and native Chromium hinge simulation are not physical iPhone/Android/foldable testing. No future hardware specification, global capacity or universal browser compatibility is claimed.

No infrastructure credentials, verified founder contacts, additional content rights or physical devices were available at this checkpoint. Those are remaining external tasks, not fabricated integrations. This is technical preparation, not a guarantee of legal compliance or production readiness.

Exact changed paths: [RELEASE-FILES.md](RELEASE-FILES.md). The final gates include the new email-disable/SMTP-unconfigured unit checks, no-send SMTP and health smoke tests, opt-in/export and both-theme compact unsubscribe accessibility checks, and preserved browser/auth/theater regressions.

CI follow-up: the moving `ubuntu-latest` image resolved to Ubuntu 26.04 (resolute); Playwright system-library installation timed out before the build/tests. The runner is now pinned to Ubuntu 24.04, supported by the locked browser package, while preserving bounded setup and failure reporting. Application code is unchanged by these CI follow-ups.
