"use client";
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { GlassButton } from "./glass";
type Preference = { enabled: boolean; sentAt: string | null; canRemind: boolean; emailRequested?: boolean; emailSentAt?: string | null; canEmail?: boolean };
export function ReminderButton({ roomId }: { roomId: string }) {
  const [preference, setPreference] = useState<Preference | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [retry, setRetry] = useState(0);
  const [email, setEmail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/reminders?roomId=${encodeURIComponent(roomId)}`, { signal: controller.signal }).then(async response => {
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      if (!controller.signal.aborted) { setPreference(data); setEmail(Boolean(data.emailRequested)); setError(""); }
    }).catch(error => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to load your reminder."); });
    return () => controller.abort();
  }, [roomId, retry]);
  async function save(enabled: boolean, emailRequested: boolean) {
    if (!preference || busy) return; setBusy(true); setError("");
    try {
      const response = await fetch("/api/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId, enabled, emailRequested }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error); setPreference(data);
    } catch (error) { if (preference.enabled) setEmail(Boolean(preference.emailRequested)); setError(error instanceof Error ? error.message : "Unable to update your reminder."); }
    finally { setBusy(false); }
  }
  return <div className="screening-reminder">
    {preference ? <GlassButton onClick={() => save(!preference.enabled, email)} disabled={busy || (!preference.enabled && !preference.canRemind)} aria-pressed={preference.enabled}>{preference.enabled ? <BellOff size={14} /> : <Bell size={14} />}{busy ? "Saving…" : preference.enabled ? "Cancel reminder" : preference.canRemind ? "Remind me" : "Reminder unavailable"}</GlassButton> : error ? <GlassButton onClick={() => { setError(""); setRetry(value => value + 1); }}>Retry reminder</GlassButton> : <span className="muted" role="status">Loading your reminder…</span>}
    {preference?.canRemind && <label className="checkbox"><input type="checkbox" aria-label="Also email me for this screening" checked={email} disabled={busy || (!preference.canEmail && !email)} onChange={event => { const selected = event.target.checked; setEmail(selected); if (preference.enabled) void save(true, selected); }} />Also email me for this screening</label>}
    {preference?.canRemind && !preference.canEmail && <small className="muted">Email reminders need verified email and configured delivery.</small>}
    {preference?.emailRequested && <small className="muted">{preference.emailSentAt ? "Requested email sent." : "Email requested for this screening only. You can cancel here or unsubscribe from the email."}</small>}
    {preference?.sentAt && <small className="muted">Reminder delivered to your notifications.</small>}
    {error && <p className="error-message" role="alert">{error}</p>}
  </div>;
}
