import "dotenv/config";
import { sendDueReminders, sendDueReminderEmails } from "../src/lib/reminders";
import { db } from "../src/lib/db";
try { console.log(`Delivered ${await sendDueReminders()} in-app screening reminders and ${await sendDueReminderEmails()} requested emails.`); } finally { await db.$disconnect(); }
