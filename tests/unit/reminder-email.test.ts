import { afterEach, expect, it, vi } from "vitest";
import { sendDueReminderEmails } from "../../src/lib/reminders";
afterEach(() => vi.unstubAllEnvs());
it("does not touch a delivery queue when screening email is disabled, even with SMTP configured", async () => {
  vi.stubEnv("SCREENING_EMAILS_ENABLED", "false"); vi.stubEnv("SMTP_URL", "smtp://127.0.0.1:1");
  expect(await sendDueReminderEmails()).toBe(0);
});
it("does not send when the feature is enabled without a delivery service", async () => {
  vi.stubEnv("SCREENING_EMAILS_ENABLED", "true"); vi.stubEnv("SMTP_URL", ""); vi.stubEnv("EMAIL_DEV_OUTBOX", "false");
  expect(await sendDueReminderEmails()).toBe(0);
});
