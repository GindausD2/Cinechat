import { db } from "./db";
import { AppError, ageAt, randomToken, hashToken } from "./security";
import { mailAvailable, sendMail } from "./mail";
import { validInvitationGrant } from "./invitation-access";
import { playableSource } from "./media";
import { requirePolicyAcceptance } from "./policy-acceptance";
import type { Profile, User } from "@prisma/client";

type Viewer = User & { profile: Profile | null };
const emailAvailable = () => process.env.SCREENING_EMAILS_ENABLED === "true" && mailAvailable();
async function reminderAccess(roomId: string, userId: string) {
  const room = await db.cinemaRoom.findUnique({ where: { id: roomId }, include: { host: { select: { suspended: true } }, movie: { include: { sources: true } }, memberships: { where: { userId }, include: { invitation: true } } } });
  if (!room || room.host.suspended || room.endedAt || !room.scheduledAt) throw new AppError(404, "Scheduled screening not found.");
  const member = room.memberships[0];
  if (room.visibility === "PRIVATE" && (member?.status !== "ACTIVE" || (room.hostId !== userId && (!validInvitationGrant(member.invitation) || member.invitation?.roomId !== roomId)))) throw new AppError(404, "Scheduled screening not found.");
  if (member?.status === "BANNED" || await db.block.findFirst({ where: { OR: [{ blockerId: room.hostId, blockedId: userId }, { blockerId: userId, blockedId: room.hostId }] }, select: { blockerId: true } })) throw new AppError(403, "This screening is unavailable.");
  return room;
}

export async function reminderPreference(roomId: string, user: Viewer, region: string) {
  const room = await reminderAccess(roomId, user.id);
  const row = await db.screeningReminder.findUnique({ where: { roomId_userId: { roomId, userId: user.id } } });
  let available = true;
  try { playableSource(room.movie, region, ageAt(user.profile?.birthDate || null)); } catch (error) { if (!(error instanceof AppError)) throw error; available = false; }
  return { enabled: Boolean(row), sentAt: row?.sentAt || null, emailRequested: row?.emailRequested || false, emailSentAt: row?.emailSentAt || null, canEmail: Boolean(user.emailVerified && emailAvailable()), canRemind: available && room.scheduledAt!.getTime() > Date.now() };
}

export async function setReminder(roomId: string, user: Viewer, enabled: boolean, region: string, emailRequested?: boolean) {
  if (!enabled) {
    // Withdraw an owned reminder even after access expires or the room ends.
    await db.$transaction([
      db.screeningReminder.deleteMany({ where: { roomId, userId: user.id } }),
      db.notification.deleteMany({ where: { userId: user.id, dedupeKey: `reminder:${roomId}:${user.id}`, readAt: null } })
    ]);
    return reminderPreference(roomId, user, region).catch(() => ({ enabled: false, sentAt: null, canRemind: false }));
  }
  // Withdrawing an existing email choice cannot require fresh terms, delivery
  // configuration or a renewed private invitation. It grants no new access.
  if (emailRequested === false) {
    const reduced = await db.screeningReminder.updateMany({ where: { roomId, userId: user.id, emailRequested: true }, data: { emailRequested: false } });
    if (reduced.count) return reminderPreference(roomId, user, region).catch(() => ({ enabled: true, emailRequested: false, sentAt: null, canRemind: false, canEmail: false }));
  }
  await requirePolicyAcceptance(user.id);
  if (emailRequested && (!user.emailVerified || !emailAvailable())) throw new AppError(503, "Email reminders require a verified email and enabled delivery service. In-app reminders are available.");
  const room = await reminderAccess(roomId, user.id);
  if (room.scheduledAt! <= new Date()) throw new AppError(409, "This screening has already started.");
  playableSource(room.movie, region, ageAt(user.profile?.birthDate || null));
  await db.screeningReminder.upsert({ where: { roomId_userId: { roomId, userId: user.id } }, create: { roomId, userId: user.id, region, emailRequested: emailRequested || false }, update: { region, ...(emailRequested === undefined ? {} : { emailRequested }) } });
  return reminderPreference(roomId, user, region);
}

/** Claim and deliver atomically; cancellation and other workers cannot duplicate delivery. */
export async function sendDueReminders(now = new Date()) {
  const window = { gte: now, lte: new Date(now.getTime() + 900000) };
  const rows = await db.screeningReminder.findMany({ where: { sentAt: null, room: { endedAt: null, scheduledAt: window } }, select: { roomId: true, userId: true }, orderBy: [{ roomId: "asc" }, { userId: "asc" }], take: 500 });
  let count = 0;
  for (const { roomId, userId } of rows) count += await db.$transaction(async tx => {
    const row = await tx.screeningReminder.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { sentAt: true, room: { select: { hostId: true, title: true, visibility: true } } } });
    if (!row || row.sentAt) return 0;
    // Recheck grants at the claim, even when membership still says ACTIVE.
    const membership = row.room.visibility === "PRIVATE"
      ? { some: { userId, status: "ACTIVE" as const, ...(row.room.hostId === userId ? {} : { invitation: { roomId, revoked: false, expiresAt: { gt: now } } }) } }
      : { none: { userId, status: "BANNED" as const } };
    const updated = await tx.screeningReminder.updateMany({ where: { roomId, userId, sentAt: null,
      user: { suspended: false, blocks: { none: { blockedId: row.room.hostId } }, blockedBy: { none: { blockerId: row.room.hostId } } },
      room: { endedAt: null, scheduledAt: window, memberships: membership, host: { suspended: false } }
    }, data: { sentAt: now } });
    if (!updated.count) { await tx.screeningReminder.deleteMany({ where: { roomId, userId, sentAt: null } }); return 0; }
    await tx.notification.upsert({ where: { dedupeKey: `reminder:${roomId}:${userId}` }, create: { userId, type: "screening", title: `Your screening “${row.room.title}” starts soon`, href: `/cinemas/${roomId}`, dedupeKey: `reminder:${roomId}:${userId}` }, update: {} });
    return 1;
  });
  return count;
}

/** Explicit per-screening opt-in; bounded leases coordinate multiple workers. SMTP
 * acceptance cannot be made atomic with PostgreSQL: a crash after send may retry. */
export async function sendDueReminderEmails(now = new Date()) {
  if (!emailAvailable()) return 0;
  const window = { gte: now, lte: new Date(now.getTime() + 900000) };
  const available = { emailRequested: true, emailSentAt: null, emailAttempts: { lt: 3 }, OR: [{ emailClaimedAt: null }, { emailClaimedAt: { lt: new Date(now.getTime() - 300000) } }] };
  const rows = await db.screeningReminder.findMany({ where: { ...available, room: { endedAt: null, scheduledAt: window } }, select: { roomId: true, userId: true }, take: 20, orderBy: [{ roomId: "asc" }, { userId: "asc" }] });
  let count = 0;
  for (const { roomId, userId } of rows) {
    const claim = await db.screeningReminder.updateMany({ where: { roomId, userId, ...available }, data: { emailClaimedAt: now, emailAttempts: { increment: 1 } } });
    if (!claim.count) continue;
    let tokenHash: string | undefined;
    try {
      const row = await db.screeningReminder.findUnique({ where: { roomId_userId: { roomId, userId } }, include: { user: { include: { profile: true } } } });
      if (!row?.emailRequested || !row.region || row.user.suspended || !row.user.emailVerified) throw new AppError(403, "Reminder unavailable.");
      const room = await reminderAccess(roomId, userId);
      if (!room.scheduledAt || room.scheduledAt < new Date()) throw new AppError(409, "Screening started.");
      await requirePolicyAcceptance(userId);
      playableSource(room.movie, row.region, ageAt(row.user.profile?.birthDate || null));
      const token = randomToken(); tokenHash = hashToken(token);
      await db.authToken.create({ data: { userId, kind: `screening-email:${roomId}`, tokenHash, expiresAt: new Date(Date.now() + 86400000) } });
      // Cancellation/revocation is checked again immediately before outbound mail.
      if (!await db.screeningReminder.count({ where: { roomId, userId, emailRequested: true } })) throw new AppError(409, "Reminder canceled.");
      await reminderAccess(roomId, userId);
      const origin = process.env.APP_ORIGIN!;
      await sendMail(row.user.email, "Your CineChat screening starts soon", `You requested this screening reminder. Start time: ${room.scheduledAt.toISOString()} (UTC). Open CineChat to see your local time: ${origin}/cinemas/${roomId}\n\nStop email reminders for this screening, without signing in: ${origin}/unsubscribe-reminder?token=${token}\n\nThis is a requested screening reminder, not marketing. Private room access is still checked when you open CineChat.`);
      await db.screeningReminder.updateMany({ where: { roomId, userId, emailClaimedAt: now }, data: { emailSentAt: new Date(), emailClaimedAt: null } }); count++;
    } catch (error) {
      if (tokenHash) await db.authToken.deleteMany({ where: { tokenHash } });
      const forbidden = error instanceof AppError && [403, 404, 409, 451].includes(error.status);
      await db.screeningReminder.updateMany({ where: { roomId, userId, emailClaimedAt: now }, data: { emailClaimedAt: null, ...(forbidden ? { emailRequested: false } : {}) } });
      if (!forbidden) console.error("Requested screening email delivery failed; bounded retry remains available.");
    }
  }
  return count;
}

export async function unsubscribeScreeningEmail(token: string) {
  return db.$transaction(async tx => {
    const grant = await tx.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!grant || grant.expiresAt <= new Date() || !grant.kind.startsWith("screening-email:")) throw new AppError(400, "This unsubscribe link is invalid or expired. You can change reminders in CineChat.");
    if (!(await tx.authToken.deleteMany({ where: { id: grant.id, expiresAt: { gt: new Date() } } })).count) throw new AppError(400, "This link has already been used.");
    await tx.screeningReminder.updateMany({ where: { userId: grant.userId, roomId: grant.kind.slice("screening-email:".length) }, data: { emailRequested: false } });
    await tx.authToken.deleteMany({ where: { userId: grant.userId, kind: grant.kind } });
    return { saved: true };
  });
}
