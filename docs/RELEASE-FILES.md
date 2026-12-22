# Release hardening: exact changed files

Repository: **GindausD2/Cinechat**, relative to `cdf638f`. No environment secrets, database archives, browser binaries, mail files, raw traces or unrelated projects are committed.

**45 paths**. Results and launch requirements: [RELEASE-HARDENING.md](RELEASE-HARDENING.md) and [draft PR #1](https://github.com/GindausD2/Cinechat/pull/1).

| Exact path | Change |
| --- | --- |
| [`.env.example`](../.env.example) | Document optional screening-email enablement and the separate test-media flag, both off by default. |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | Run later browser suites after a successful build despite earlier failures; use explicit offline test media, audit and bounded run concurrency. |
| [`README.md`](../README.md) | Link current release hardening and founder/operator launch requirements. |
| [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md) | Document optional email delivery and current release/operations tooling. |
| [`docs/LAUNCH-CHECKLIST.md`](../docs/LAUNCH-CHECKLIST.md) | Actual provider, content-rights, device, legal and operational evidence required before launch. |
| [`docs/RELEASE-FILES.md`](../docs/RELEASE-FILES.md) | This exact changed-file inventory relative to cdf638f. |
| [`docs/RELEASE-HARDENING.md`](../docs/RELEASE-HARDENING.md) | Baseline findings, dependency fixes, email consent/security, fixture boundaries, checks and remaining blockers. |
| [`package-lock.json`](../package-lock.json) | Compatible advisory fixes for Next.js, Socket.IO, ws, development tools and Prisma configuration dependency. |
| [`package.json`](../package.json) | Optional operational/test commands and compatible patched Effect override. |
| [`prisma/migrations/20261222000100_optional_screening_email/migration.sql`](../prisma/migrations/20261222000100_optional_screening_email/migration.sql) | Additive optional-email columns/index; existing reminders stay in-app only. |
| [`prisma/schema.prisma`](../prisma/schema.prisma) | Per-screening email preference, availability region, delivery/lease/attempt metadata and queue index. |
| [`prisma/seed.ts`](../prisma/seed.ts) | Richer verified film/role summaries; replace only the exact old generated biography, preserving operator edits. |
| [`realtime/server.ts`](../realtime/server.ts) | Run bounded requested-email processing alongside existing in-app reminders. |
| [`scripts/catalog-audit.ts`](../scripts/catalog-audit.ts) | Read-only source/metadata/portrait audit without fetching or enabling streams or exposing media URLs. |
| [`scripts/check-production.mjs`](../scripts/check-production.mjs) | Redacted CLI using pure production configuration validation. |
| [`scripts/local-backup-check.mjs`](../scripts/local-backup-check.mjs) | Guarded local-only backup, new temporary restore, count verification and safe cleanup with private archive permissions. |
| [`scripts/media-server.ts`](../scripts/media-server.ts) | Serve explicit local automated fixtures from a separate directory; normal media remains separate. |
| [`scripts/production-config.mjs`](../scripts/production-config.mjs) | Validate HTTPS origins, secrets, data-tier TLS/auth, SMTP TLS, contacts/countries and development/OAuth flags. |
| [`scripts/release-smoke.mjs`](../scripts/release-smoke.mjs) | Bounded web/realtime health probes with explicit local mode and redacted failures. |
| [`scripts/reminders.ts`](../scripts/reminders.ts) | Process existing in-app reminders plus explicitly requested, enabled email reminders. |
| [`scripts/setup-hls-fixture.sh`](../scripts/setup-hls-fixture.sh) | Separate test/film fixture directories and truthful generated test caption labels. |
| [`scripts/setup-test-media.sh`](../scripts/setup-test-media.sh) | Generate a moving, visibly labeled synthetic test pattern and audio; never present it as the film. |
| [`scripts/verify-mail.ts`](../scripts/verify-mail.ts) | No-send SMTP connection verification with bounded timeouts and explicit local mode. |
| [`src/app/api/account/data/route.ts`](../src/app/api/account/data/route.ts) | Export an account’s own requested email/delivery preference metadata. |
| [`src/app/api/community/route.ts`](../src/app/api/community/route.ts) | Atomically persist friend acceptance and its notification. |
| [`src/app/api/reminders/route.ts`](../src/app/api/reminders/route.ts) | Validate explicit optional per-screening email preferences through existing authenticated API. |
| [`src/app/api/reminders/unsubscribe/route.ts`](../src/app/api/reminders/unsubscribe/route.ts) | Same-origin, rate-limited, purpose-bound unsubscribe without login. |
| [`src/app/legal/privacy/page.tsx`](../src/app/legal/privacy/page.tsx) | Disclose explicitly requested email processing, delivery metadata, unsubscribe and in-flight limitations. |
| [`src/app/unsubscribe-reminder/page.tsx`](../src/app/unsubscribe-reminder/page.tsx) | Generic no-index/no-referrer confirmation; GET makes no preference change or room disclosure. |
| [`src/components/policy-page.tsx`](../src/components/policy-page.tsx) | Display updated draft date and pending founder/legal review. |
| [`src/components/reminder-button.tsx`](../src/components/reminder-button.tsx) | Unchecked per-screening email choice with clear availability/status and failure recovery. |
| [`src/components/settings-form.tsx`](../src/components/settings-form.tsx) | Accurate account/requested-email controls and unsubscribe disclosure. |
| [`src/components/unsubscribe-reminder-form.tsx`](../src/components/unsubscribe-reminder-form.tsx) | Confirm email opt-out and preserve in-app reminders; accessible success/error states. |
| [`src/lib/credit-biography.ts`](../src/lib/credit-biography.ts) | Summarize verified catalog roles without invented life history or external credits. |
| [`src/lib/mail.ts`](../src/lib/mail.ts) | Bound SMTP connection/greeting/socket timeouts and close transports. |
| [`src/lib/privacy.ts`](../src/lib/privacy.ts) | Version the updated draft acknowledgement; retain prior records. |
| [`src/lib/reminders.ts`](../src/lib/reminders.ts) | Bounded email leases/retries, fresh grants/rights/age/region/policy checks and single-purpose hashed unsubscribe tokens. |
| [`tests/e2e/community.spec.ts`](../tests/e2e/community.spec.ts) | Deterministic pending-request gate, awaited acceptance response, scoped notification assertions and duplicate rejection. |
| [`tests/e2e/privacy.spec.ts`](../tests/e2e/privacy.spec.ts) | Assert the actual current policy version instead of a stale literal. |
| [`tests/e2e/reminder-email.spec.ts`](../tests/e2e/reminder-email.spec.ts) | Real loopback SMTP opt-in, worker deduplication, unsubscribe, access revocation, bounded failure, export, smoke and accessibility checks. |
| [`tests/e2e/scaling.spec.ts`](../tests/e2e/scaling.spec.ts) | Use current policy version for explicit synthetic viewer consent fixtures. |
| [`tests/responsive/layouts.spec.ts`](../tests/responsive/layouts.spec.ts) | Add unsubscribe to page-family and enlarged-text matrices. |
| [`tests/unit/credit-biography.test.ts`](../tests/unit/credit-biography.test.ts) | Verify grouped factual roles and limited catalog-only summaries. |
| [`tests/unit/production-config.test.ts`](../tests/unit/production-config.test.ts) | Meaningful TLS, origin, secret, credential-redaction, contact and configuration failures. |
| [`tests/unit/reminder-email.test.ts`](../tests/unit/reminder-email.test.ts) | Ensure disabled or unconfigured screening email cannot process delivery. |
