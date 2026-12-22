import "dotenv/config";
import { productionConfigErrors } from "./production-config.mjs";
const local = process.argv.includes("--local");
if (!local) { const errors = productionConfigErrors(process.env); if (errors.length) { errors.forEach(error => console.error(error)); process.exit(1); } }
const targets = [["web", process.env.APP_ORIGIN, "/api/health", "cinechat"], ["realtime", process.env.NEXT_PUBLIC_WS_URL, "/health", null]];
for (const [name, origin, path, service] of targets) {
  try {
    const url = new URL(origin); if (local && (!["localhost", "127.0.0.1"].includes(url.hostname) || !["http:", "https:"].includes(url.protocol))) throw new Error("Local smoke tests require loopback origins");
    const response = await fetch(new URL(path, url), { redirect: "error", signal: AbortSignal.timeout(8000) });
    const json = await response.json(); if (!response.ok || json.status !== "ok" || (service && json.service !== service)) throw new Error("Unhealthy dependency response");
    console.log(`${name}: healthy`);
  } catch { console.error(`${name}: health check failed (URLs and response bodies omitted)`); process.exitCode = 1; }
}
