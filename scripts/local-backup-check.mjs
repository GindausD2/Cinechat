import "dotenv/config";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
const database = new URL(process.env.DATABASE_URL || "invalid:");
if (!process.argv.includes("--local") || !["localhost", "127.0.0.1"].includes(database.hostname) || database.pathname !== "/cinechat" || !["localhost", "127.0.0.1"].includes(new URL(process.env.APP_ORIGIN || "invalid:").hostname)) throw new Error("This utility supports the local CineChat Compose database only; pass --local. Use managed backups/PITR for production.");
const dockerEnv = { ...process.env }; for (const key of ["DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH"]) delete dockerEnv[key];
const prefix = ["--host=unix:///var/run/docker.sock", "compose", "exec", "-T", "postgres"];
const run = (args, input) => {
  const result = spawnSync("docker", [...prefix, ...args], { env: dockerEnv, input, maxBuffer: 256 * 1024 * 1024 });
  if (result.status !== 0) throw new Error("Local database operation failed; no production database was contacted.");
  return result.stdout;
};
const counts = name => run(["psql", "-U", "cinechat", "-d", name, "-At", "-v", "ON_ERROR_STOP=1", "-c", 'SELECT (SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NOT NULL), (SELECT count(*) FROM "User"), (SELECT count(*) FROM "CinemaRoom"), (SELECT count(*) FROM "ChatMessage"), (SELECT count(*) FROM "Person"), (SELECT count(*) FROM "MovieCredit")']).toString().trim();
const name = `cinechat_restore_check_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
let created = false;
try {
  const expected = counts("cinechat"), dump = run(["pg_dump", "-U", "cinechat", "-d", "cinechat", "--format=custom"]);
  const directory = resolve(".data/backups"); mkdirSync(directory, { recursive: true, mode: 0o700 });
  const archive = resolve(directory, `${Date.now()}-${randomUUID()}.dump`); writeFileSync(archive, dump, { mode: 0o600 });
  run(["createdb", "-U", "cinechat", name]); created = true;
  run(["pg_restore", "-U", "cinechat", "-d", name, "--no-owner", "--no-privileges", "--exit-on-error"], dump);
  if (counts(name) !== expected) throw new Error("Restored snapshot counts differ; run with the local application idle.");
  console.log(`Local backup and isolated restore verified. Private archive: ${archive}. It contains personal data; protect and delete it according to your policy.`);
} catch (error) { console.error(error instanceof Error ? error.message : "Local restore verification failed."); process.exitCode = 1; }
finally { if (created && /^cinechat_restore_check_[a-f0-9]{16}$/.test(name)) { try { run(["dropdb", "-U", "cinechat", name]); } catch { console.error("Temporary restore database cleanup failed; inspect local Compose PostgreSQL."); process.exitCode = 1; } } }
