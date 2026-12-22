import { z } from "zod";
import { api, jsonBody } from "@/lib/api";
import { rateLimit } from "@/lib/redis";
import { unsubscribeScreeningEmail } from "@/lib/reminders";
export const POST = api(async request => {
  await rateLimit("unsubscribe-reminders:global", 120, 60);
  const { token } = z.object({ token: z.string().min(40).max(100) }).parse(await jsonBody(request));
  return unsubscribeScreeningEmail(token);
});
