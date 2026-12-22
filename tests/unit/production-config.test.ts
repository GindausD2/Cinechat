import { describe, expect, it } from "vitest";
import { productionConfigErrors } from "../../scripts/production-config.mjs";
// Fictional configuration: no network connections or emails are made.
const valid = {
  DATABASE_URL: "postgresql://a:fixture-password@db.cinechat.org/db?sslmode=verify-full", REDIS_URL: "rediss://a:fixture-password@redis.cinechat.org:6380",
  AUTH_SECRET: "fixture-auth-secret-0123456789-abcdef", REALTIME_SECRET: "fixture-socket-secret-abcdefgh-012345",
  AUTH_URL: "https://app.cinechat.org", APP_ORIGIN: "https://app.cinechat.org", NEXT_PUBLIC_WS_URL: "https://realtime.cinechat.org",
  SMTP_URL: "smtps://a:fixture-password@mail.cinechat.org:465", EMAIL_FROM: "CineChat <mail@cinechat.org>", REGION_DEFAULT: "US", MEDIA_ALLOWED_HOSTS: "media.cinechat.org",
  CINECHAT_OPERATOR_NAME: "Test operator", CINECHAT_SUPPORT_EMAIL: "support@cinechat.org", CINECHAT_PRIVACY_EMAIL: "privacy@cinechat.org", CINECHAT_COPYRIGHT_EMAIL: "copyright@cinechat.org", CINECHAT_LAUNCH_COUNTRIES: "US,GB"
};
describe("redacted production preflight", () => {
  it("accepts complete TLS configuration", () => expect(productionConfigErrors(valid)).toEqual([]));
  it.each([
    ["AUTH_SECRET", valid.REALTIME_SECRET], ["APP_ORIGIN", "https://app.cinechat.org/path"], ["AUTH_URL", "https://other.cinechat.org"], ["NEXT_PUBLIC_WS_URL", "http://localhost:3001"],
    ["DATABASE_URL", "postgres://a:secret@db.cinechat.org/db?sslmode=disable"], ["REDIS_URL", "redis://a:secret@redis.cinechat.org"], ["SMTP_URL", "smtp://a:secret@mail.cinechat.org"],
    ["SMTP_URL", "smtps://a:secret@mail.cinechat.org?ignoreTLS=true"], ["MEDIA_ALLOWED_HOSTS", "*.cinechat.org"], ["ALLOW_LOCAL_MEDIA", "true"], ["EMAIL_DEV_OUTBOX", "true"],
    ["CINECHAT_TEST_MEDIA", "true"], ["CINECHAT_SUPPORT_EMAIL", "founder@example.test"], ["CINECHAT_LAUNCH_COUNTRIES", "GB"], ["AUTH_GOOGLE_ID", "partial-client"]
  ])("rejects unsafe %s without printing credentials", (key, value) => { const errors = productionConfigErrors({ ...valid, [key]: value }); expect(errors.length).toBeGreaterThan(0); expect(errors.join(" ")).not.toContain("fixture-password"); });
  it("accepts mandatory STARTTLS and secured private data hosts", () => expect(productionConfigErrors({ ...valid, SMTP_URL: "smtp://a:fixture-password@mail.cinechat.org:587?requireTLS=true", DATABASE_URL: "postgres://a:fixture-password@db.internal/db?sslmode=verify-full", REDIS_URL: "rediss://a:fixture-password@10.0.0.3:6380" })).toEqual([]));
});
