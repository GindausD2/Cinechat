import { isIP } from "node:net";
const placeholder = value => !value || /replace.with|example\.(com|test|invalid)|\.example(?:[/:]|$)|\.invalid(?:[/:]|$)/i.test(value);
const parse = value => { try { return new URL(value); } catch { return null; } };
const remoteHost = host => host && host !== "localhost" && !host.endsWith(".localhost") && !/^(127\.|0\.|\[?::1\]?)/.test(host);
const publicHost = host => remoteHost(host) && !isIP(host) && host.includes(".") && !/(^|\.)(local|internal|test|invalid|example)$/.test(host);
/** Pure validation; errors name keys, never secret values. No network calls. */
export function productionConfigErrors(env) {
  const errors = [];
  for (const key of ["DATABASE_URL", "REDIS_URL", "AUTH_SECRET", "REALTIME_SECRET", "AUTH_URL", "APP_ORIGIN", "NEXT_PUBLIC_WS_URL", "SMTP_URL", "EMAIL_FROM", "REGION_DEFAULT", "MEDIA_ALLOWED_HOSTS"])
    if (!env[key]) errors.push(`${key} is required`);
  for (const key of ["AUTH_SECRET", "REALTIME_SECRET"]) if ((env[key] || "").length < 32 || placeholder(env[key]) || new Set(env[key]).size < 8) errors.push(`${key} must be a distinct random secret of at least 32 characters`);
  if (env.AUTH_SECRET && env.AUTH_SECRET === env.REALTIME_SECRET) errors.push("AUTH_SECRET and REALTIME_SECRET must differ");
  for (const key of ["AUTH_URL", "APP_ORIGIN", "NEXT_PUBLIC_WS_URL"]) {
    const url = parse(env[key]);
    if (!url || url.protocol !== "https:" || !publicHost(url.hostname) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) errors.push(`${key} must be a public HTTPS origin without credentials, path or query`);
  }
  if (env.AUTH_URL && env.APP_ORIGIN && parse(env.AUTH_URL)?.origin !== parse(env.APP_ORIGIN)?.origin) errors.push("AUTH_URL and APP_ORIGIN must have the same origin");
  const pg = parse(env.DATABASE_URL);
  if (!pg || !["postgresql:", "postgres:"].includes(pg.protocol) || !remoteHost(pg.hostname) || !pg.password || !["require", "verify-ca", "verify-full"].includes(pg.searchParams.get("sslmode"))) errors.push("DATABASE_URL requires PostgreSQL credentials and sslmode=require or stricter; localhost is development only");
  const redis = parse(env.REDIS_URL);
  if (!redis || redis.protocol !== "rediss:" || !remoteHost(redis.hostname) || !redis.password) errors.push("REDIS_URL requires authenticated TLS (rediss); localhost is development only");
  const smtp = parse(env.SMTP_URL);
  if (!smtp || !remoteHost(smtp.hostname) || !smtp.username || !smtp.password || !["smtp:", "smtps:"].includes(smtp.protocol) || (smtp.protocol === "smtp:" && smtp.searchParams.get("requireTLS") !== "true") || ["ignoreTLS", "tls.rejectUnauthorized", "rejectUnauthorized"].some(key => smtp.searchParams.get(key) === (key === "ignoreTLS" ? "true" : "false"))) errors.push("SMTP_URL requires authenticated SMTPS or mandatory STARTTLS without TLS bypasses");
  if (!env.EMAIL_FROM || placeholder(env.EMAIL_FROM) || !/^[^<>]*<?[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>?$/.test(env.EMAIL_FROM)) errors.push("EMAIL_FROM must be a verified sender address");
  for (const key of ["ALLOW_LOCAL_MEDIA", "EMAIL_DEV_OUTBOX", "CINECHAT_TEST_MEDIA"]) if (env[key] === "true") errors.push(`Disable ${key} for launch`);
  if (!(env.MEDIA_ALLOWED_HOSTS || "").split(",").every(host => publicHost(host.trim()) && !/[/:*]/.test(host))) errors.push("MEDIA_ALLOWED_HOSTS requires explicit public hostnames");
  for (const key of ["CINECHAT_OPERATOR_NAME", "CINECHAT_SUPPORT_EMAIL", "CINECHAT_PRIVACY_EMAIL", "CINECHAT_COPYRIGHT_EMAIL", "CINECHAT_LAUNCH_COUNTRIES"]) if (placeholder(env[key])) errors.push(`${key} must be supplied and verified by the founder`);
  for (const key of ["CINECHAT_SUPPORT_EMAIL", "CINECHAT_PRIVACY_EMAIL", "CINECHAT_COPYRIGHT_EMAIL"]) if (env[key] && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env[key]) || placeholder(env[key]))) errors.push(`${key} must be a monitored address, not a placeholder`);
  const countries = (env.CINECHAT_LAUNCH_COUNTRIES || "").split(",").map(value => value.trim());
  if (!countries.every(value => /^[A-Z]{2}$/.test(value)) || !countries.includes(env.REGION_DEFAULT)) errors.push("Launch countries must be uppercase country codes and include REGION_DEFAULT; jurisdiction review remains required");
  if ((env.AUTH_GOOGLE_ID || env.AUTH_GOOGLE_SECRET) && (!env.AUTH_GOOGLE_ID || !env.AUTH_GOOGLE_SECRET || placeholder(env.AUTH_GOOGLE_ID) || placeholder(env.AUTH_GOOGLE_SECRET))) errors.push("Configure both Google OAuth credentials or leave both unset");
  if (env.STRIPE_SECRET_KEY?.includes("_live_")) errors.push("Live payment credentials are rejected in free V1");
  return errors;
}
