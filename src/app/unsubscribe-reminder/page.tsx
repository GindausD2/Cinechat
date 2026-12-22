import type { Metadata } from "next";
import Link from "next/link";
import { UnsubscribeReminderForm } from "@/components/unsubscribe-reminder-form";
export const metadata: Metadata = { title: "Screening email preferences · CineChat", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <section className="page-container max-w-lg"><div className="glass-card form-stack"><h1>Screening email preferences</h1><p>Stop requested emails for one screening without signing in. Opening this page makes no changes. In-app reminders stay available.</p>{token && /^[A-Za-z0-9_-]{40,100}$/.test(token) ? <UnsubscribeReminderForm token={token} /> : <p role="status">Open the link from your reminder email, or manage reminders on the screening.</p>}<Link href="/settings" className="subtle-link">Account settings</Link></div></section>;
}
