# Founder and operator launch checklist

Keep this list unapproved until evidence is supplied. No public deployment or merge is authorized by this checklist. Public theater remains emoji-only; private chat remains membership protected; V1 remains free.

## Configuration and provider checks

- [ ] Select launch countries and publish the actual operator/project identity. Supply monitored support/privacy/copyright addresses; add legal entity/address only if verified and applicable.
- [ ] Review privacy/terms/safety drafts for those countries: age and parental-consent requirements, messaging/reporting risks, legal bases, processing locations/subprocessors, retention and deletion/copyright procedures. Version/date changes require operator approval before public publication.
- [ ] Configure web HTTPS and separate realtime HTTPS/WSS, managed PostgreSQL TLS, authenticated Redis TLS, unique auth/realtime secrets, verified sender SMTP and approved media storage/CDN. Never paste secrets in issues/chat or commit them.
- [ ] Run `npm run check:production`, then `npm run release:smoke` and `npm run mail:verify` from the actual hosting environment. A successful configuration check alone is not a security assessment.
- [ ] Send real verification/reset messages to controlled accounts; verify sender-domain SPF/DKIM/DMARC and delivery. Enable `SCREENING_EMAILS_ENABLED` only after testing explicit opt-in, unsubscribe, revoked invitations and operational delivery limits.
- [ ] If Google login is wanted, configure both OAuth credentials and the actual `/api/auth/callback/google` URL; test registration, existing-account linking, sign-out, policy onboarding and deletion.
- [ ] Verify actual production migrations and curated seeds, with a backup first. Roll out web/realtime together. Do not reset data or downgrade migrations to remove new columns.

## Content and playback

- [ ] Clear each film, trailer, poster/photo and subtitle source: rights holder, license/evidence, validity dates, territories, age information and required attribution. Metadata is not a streaming license. Keep unavailable sources disabled and unknown languages labeled accurately.
- [ ] Run `npm run catalog:audit`; fill metadata/portrait gaps only from approved sources. Do not create fabricated biographies, film associations, translations or audience counts.
- [ ] From the real CDN, verify HLS/MP4 codecs, byte ranges, MIME types, CORS, caption tracks, mobile autoplay/error recovery and signed entitlements where required by the license. Confirm hosted sources are actual licensed films, not test fixtures. Disable `ALLOW_LOCAL_MEDIA`, `EMAIL_DEV_OUTBOX` and `CINECHAT_TEST_MEDIA` for launch.
- [ ] Validate the trusted country-header arrangement: the edge must overwrite it and direct origin access must be blocked. Test forged client headers, unsupported regions and both HTTP/WebSocket authorization.
- [ ] Run two accounts on different physical devices/networks: public join/rejoin, shared timeline, late joining, reconnect, reactions/rate limits and rejected public messages; private invitation/password/expiry/revocation, chat, host seek/pause and removal.

## Devices and accessibility

- [ ] Compact iPhone Safari, standard iPhone and iPad Safari: native fullscreen, audio activation, captions, portrait/landscape, OS keyboard, inline private chat and VoiceOver.
- [ ] Budget/standard Android Chrome and a tablet: decoding/buffering under slow networks, touch/keyboard controls, captions and TalkBack.
- [ ] A physical flip/foldable phone, folded and unfolded: video identity/timeline, chat draft/history, keyboard, split-screen and rotation. Confirm cover-screen browser availability rather than assuming it.
- [ ] Desktop Chrome, Edge, Firefox and Safari on their actual operating systems, browser/text zoom and keyboard focus. Automated Linux engines are useful evidence but are not substitutes for all these devices.
- [ ] Record device, OS, browser, build SHA, test date, media source, observed issues and actual pass/fail for each check. Never mark an emulated test as physical.

## Operations and approval

- [ ] Configure managed backups/PITR, encryption/access restrictions, retention and a real isolated restore drill. The local `db:backup:local` check does not configure production backup services.
- [ ] Monitor dependency health, email failures, playback errors, reconnect frequency, database/Redis saturation and moderation/report queues without logging invitation/query tokens, credentials, private chat or unnecessary device identifiers.
- [ ] Schedule `npm run privacy:cleanup` and review private-chat/report/backup retention for the operator's obligations. Confirm account deletion, incident handling, support and copyright complaints have a real owner.
- [ ] Load-test the intended video/CDN/region workload and graceful worker draining. The existing 100-socket/two-worker test is not a global video-capacity claim.
- [ ] Obtain founder approval for the release and public deployment only after the current CI and launch checks pass. Keep the draft unmerged until approved.
