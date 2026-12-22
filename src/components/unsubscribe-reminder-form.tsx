"use client";
import { useState } from "react";
import { GlassButton } from "./glass";
export function UnsubscribeReminderForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false), [done, setDone] = useState(false), [error, setError] = useState("");
  async function stop() {
    setBusy(true); setError("");
    try { const response = await fetch("/api/reminders/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setDone(true); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to update reminders."); }
    finally { setBusy(false); }
  }
  return done ? <p role="status">Email reminders for this screening are stopped. Your in-app reminder is unchanged.</p> : <><GlassButton variant="primary" disabled={busy} onClick={stop}>{busy ? "Saving…" : "Stop screening emails"}</GlassButton>{error && <p role="alert" className="error-message">{error}</p>}</>;
}
