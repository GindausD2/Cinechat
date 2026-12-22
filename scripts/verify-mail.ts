import "dotenv/config";
import nodemailer from "cinechat-mailer";
import { productionConfigErrors } from "./production-config.mjs";
const local = process.argv.includes("--local");
if (!local && productionConfigErrors(process.env).length) throw new Error("Complete production configuration before verifying SMTP.");
if (!process.env.SMTP_URL) throw new Error("SMTP_URL is required. No email was sent.");
const url = new URL(process.env.SMTP_URL);
if (local && !["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Local verification is restricted to loopback SMTP.");
url.searchParams.set("connectionTimeout", "10000"); url.searchParams.set("greetingTimeout", "10000"); url.searchParams.set("socketTimeout", "15000");
const transport = nodemailer.createTransport(url.toString());
try { await transport.verify(); console.log("SMTP connection verified. No email was sent; sender ownership and real delivery still require provider checks."); }
catch { console.error("SMTP connection verification failed. Credentials and server response omitted."); process.exitCode = 1; }
finally { transport.close(); }
