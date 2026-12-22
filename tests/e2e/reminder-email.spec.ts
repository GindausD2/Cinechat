import "dotenv/config";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { readdir, readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import AxeBuilder from "@axe-core/playwright";
import { accountViaApi } from "./helpers";
import { sendDueReminderEmails, sendDueReminders } from "../../src/lib/reminders";
const db = new PrismaClient(), headers = { origin: "http://localhost:3000" }, exec = promisify(execFile);
const smtp = "smtp://127.0.0.1:2525/?ignoreTLS=true";
test.afterAll(async () => db.$disconnect());
async function mailFor(email: string) {
  const result: { text: string; subject: string }[] = [];
  for (const file of await readdir(".data/outbox")) { const row = JSON.parse(await readFile(`.data/outbox/${file}`, "utf8")); if (row.to === email && row.subject === "Your CineChat screening starts soon") result.push(row); }
  return result;
}
test("screening email is explicit, deduplicated across workers and can be stopped without signing in", async ({ browser }) => {
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]); const [host, guest] = await Promise.all(contexts.map(context => context.newPage()));
  const ids: string[] = [], suffix = Date.now().toString(36), username = `emailg_${suffix}`; const previous = process.env.SMTP_URL; process.env.SMTP_URL = smtp;
  try {
    ids.push(await accountViaApi(host, `emailh_${suffix}`), await accountViaApi(guest, username));
    const created = await host.request.post("/api/rooms", { headers, data: { title: "Opt-in email screening", movieId: "big-buck-bunny", visibility: "PRIVATE", scheduledAt: new Date(Date.now() + 600000).toISOString() } }); expect(created.ok()).toBe(true); const roomId = (await created.json()).id;
    const invitation = await (await host.request.post(`/api/rooms/${roomId}`, { headers, data: { action: "invite" } })).json();
    expect((await guest.request.post(`/api/rooms/${roomId}`, { headers, data: { action: "join", token: new URL(invitation.url).pathname.split("/").pop() } })).ok()).toBe(true);
    await guest.goto(`/cinemas/${roomId}`); const email = guest.getByLabel("Also email me for this screening", { exact: true }); await expect(email).not.toBeChecked();
    await email.check(); await guest.getByRole("button", { name: "Remind me", exact: true }).click(); await expect(guest.getByRole("button", { name: "Cancel reminder", exact: true })).toBeVisible();
    await guest.setViewportSize({ width: 390, height: 844 });
    expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect((await new AxeBuilder({ page: guest }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
    await guest.screenshot({ path: "test-results/release/email-opt-in-mobile.png" });
    const exported = await (await guest.request.get("/api/account/data")).json(); expect(exported.reminders.some((reminder: { roomId: string; emailRequested: boolean }) => reminder.roomId === roomId && reminder.emailRequested)).toBe(true);
    const row = await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[1] } } }); expect(row.emailRequested).toBe(true); expect(row.region).toBe("US");
    const counts = await Promise.all([sendDueReminderEmails(), sendDueReminderEmails()]); expect(counts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(1);
    await expect.poll(async () => (await mailFor(`${username}@example.com`)).length).toBe(1); expect(await sendDueReminderEmails()).toBe(0);
    const messages = await mailFor(`${username}@example.com`); const link = messages[0].text.match(/http[^\s]+\/unsubscribe-reminder\?token=[A-Za-z0-9_-]+/)?.[0]; expect(link).toBeTruthy();
    const anonymous = await browser.newContext(); try {
      const page = await anonymous.newPage(); await page.goto(link!); expect((await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[1] } } })).emailRequested).toBe(true);
      await page.setViewportSize({ width: 320, height: 844 });
      for (const theme of ["dark", "light"]) {
        await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
        await page.screenshot({ path: `test-results/release/unsubscribe-mobile-${theme}.png` });
      }
      await page.getByRole("button", { name: "Stop screening emails", exact: true }).click(); await expect(page.getByRole("status")).toContainText("in-app reminder is unchanged");
      const token = new URL(link!).searchParams.get("token"); expect((await page.request.post("/api/reminders/unsubscribe", { headers, data: { token } })).status()).toBe(400);
    } finally { await anonymous.close(); }
    expect((await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[1] } } })).emailRequested).toBe(false);
    await sendDueReminders(); expect(await db.notification.count({ where: { userId: ids[1], dedupeKey: `reminder:${roomId}:${ids[1]}` } })).toBe(1);
    const smoke = await exec(process.execPath, ["scripts/release-smoke.mjs", "--local"]); expect(smoke.stdout).toContain("realtime: healthy");
    const verification = await exec("npx", ["tsx", "scripts/verify-mail.ts", "--local"], { env: { ...process.env, SMTP_URL: smtp } }); expect(verification.stdout).toContain("No email was sent"); expect((await mailFor(`${username}@example.com`)).length).toBe(1);
  } finally { if (previous === undefined) delete process.env.SMTP_URL; else process.env.SMTP_URL = previous; await Promise.allSettled(contexts.map(context => context.close())); await db.user.deleteMany({ where: { id: { in: ids } } }); }
});
test("revoked invitations and strangers cannot trigger private screening emails", async ({ browser }) => {
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]); const [host, guest] = await Promise.all(contexts.map(context => context.newPage())); const ids: string[] = [], suffix = Date.now().toString(36); const previous = process.env.SMTP_URL; process.env.SMTP_URL = smtp;
  try {
    ids.push(await accountViaApi(host, `revh_${suffix}`), await accountViaApi(guest, `revg_${suffix}`));
    const response = await host.request.post("/api/rooms", { headers, data: { title: "Revoked email screening", movieId: "big-buck-bunny", visibility: "PRIVATE", scheduledAt: new Date(Date.now() + 600000).toISOString() } }); expect(response.ok()).toBe(true); const roomId = (await response.json()).id;
    expect((await guest.request.post("/api/reminders", { headers, data: { roomId, enabled: true, emailRequested: true } })).status()).toBe(404);
    const invitation = await (await host.request.post(`/api/rooms/${roomId}`, { headers, data: { action: "invite" } })).json(); expect((await guest.request.post(`/api/rooms/${roomId}`, { headers, data: { action: "join", token: new URL(invitation.url).pathname.split("/").pop() } })).ok()).toBe(true);
    expect((await guest.request.post("/api/reminders", { headers, data: { roomId, enabled: true, emailRequested: true } })).ok()).toBe(true);
    expect((await host.request.post(`/api/rooms/${roomId}`, { headers, data: { action: "revoke-invite", invitationId: invitation.id } })).ok()).toBe(true);
    await sendDueReminderEmails(); expect((await mailFor(`revg_${suffix}@example.com`)).length).toBe(0);
    expect((await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[1] } } })).emailRequested).toBe(false);
    expect((await guest.request.post("/api/reminders/unsubscribe", { headers, data: { token: "a".repeat(64) } })).status()).toBe(400);
    // The loopback receiver rejects .invalid recipients: exercise actual SMTP
    // failure without sending to anyone or relying on Internet connectivity.
    await db.user.update({ where: { id: ids[0] }, data: { email: `delivery-failure-${suffix}@example.invalid` } });
    expect((await host.request.post("/api/reminders", { headers, data: { roomId, enabled: true, emailRequested: true } })).ok()).toBe(true);
    for (let attempt = 0; attempt < 4; attempt++) await sendDueReminderEmails();
    const failed = await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[0] } } }); expect(failed.emailAttempts).toBe(3); expect(failed.emailSentAt).toBeNull(); expect(failed.emailClaimedAt).toBeNull();
    expect(await db.authToken.count({ where: { userId: ids[0], kind: `screening-email:${roomId}` } })).toBe(0);
    await db.policyAcceptance.deleteMany({ where: { userId: ids[0] } });
    expect((await host.request.post("/api/reminders", { headers, data: { roomId, enabled: true, emailRequested: false } })).ok()).toBe(true);
    const withdrawn = await db.screeningReminder.findUniqueOrThrow({ where: { roomId_userId: { roomId, userId: ids[0] } } }); expect(withdrawn.emailRequested).toBe(false);
  } finally { if (previous === undefined) delete process.env.SMTP_URL; else process.env.SMTP_URL = previous; await Promise.allSettled(contexts.map(context => context.close())); await db.user.deleteMany({ where: { id: { in: ids } } }); }
});
