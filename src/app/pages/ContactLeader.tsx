import { useEffect, useState } from "react";
import { Send, UserRound } from "lucide-react";
import { useSearchParams } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { isModeratorRole } from "../data/leadership";

type PublicLeader = { id: string; name: string; title: string; position: string; category: string; contactConfigured: boolean };

export default function ContactLeader() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [leaders, setLeaders] = useState<PublicLeader[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const leaderId = searchParams.get("leaderId") ?? "";
  const leader = leaders.find((person) => person.id === leaderId);

  useEffect(() => {
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("leadership")))
      .then((data: { items: PublicLeader[] }) => setLeaders(data.items.filter((person) => !isModeratorRole(person))))
      .catch(() => setLeaders([]))
      .finally(() => setLoaded(true));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!leader) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const phone = String(values.get("phone") ?? "").trim();
    const message = String(values.get("message") ?? "").trim();
    setSubmitting(true);
    setStatus(null);
    try {
      const response = await fetch(apiUrl("/api/public/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message, leaderId: leader.id, subject: `Private message for ${leader.name || leader.title}`.slice(0, 200) }),
      });
      if (!response.ok) throw new Error("leader message");
      const result = await response.json() as { emailSent?: boolean };
      form.reset();
      setStatus(result.emailSent
        ? `Your message was emailed privately to ${leader.name || leader.title}. They can reply to the email address you provided.`
        : `Your message is saved for ${leader.name || leader.title}, but private email routing is not configured yet.`);
    } catch {
      setStatus("Your message could not be sent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Contact a Leader" subtitle="Send a private message to a parish leader without publishing their personal contact details." imageUrl={PAGE_HEADER_IMAGES.leadership} />
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-start gap-4">
            <UserRound className="mt-1 size-8 shrink-0 text-orange-700" aria-hidden />
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Choose who you would like to contact</h2>
              <p className="mt-2 leading-relaxed text-slate-600">Your contact details will be included so the leader can reply. Their personal email and phone remain private.</p>
            </div>
          </div>

          <label htmlFor="leader-select" className="mb-2 block text-sm font-medium text-slate-700">Parish leader</label>
          <select id="leader-select" value={leaderId} onChange={(event) => { setStatus(null); setSearchParams(event.target.value ? { leaderId: event.target.value } : {}); }} disabled={!loaded || leaders.length === 0} className="h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">{loaded ? "Select a leader" : "Loading leaders..."}</option>
            {leaders.map((person) => <option key={person.id} value={person.id}>{person.name || person.title} · {person.title}</option>)}
          </select>

          {leader ? <div className="mt-4 border-l-4 border-orange-500 bg-orange-50 p-4" aria-live="polite"><p className="font-semibold text-slate-900">{leader.name || leader.title}</p><p className="mt-1 text-sm text-slate-700">{leader.title}{leader.position ? ` · ${leader.position}` : ""}</p><p className="mt-2 text-xs text-slate-600">{leader.contactConfigured ? "Your message will be routed privately to this leader." : "The leader’s private email has not been configured; the message will be held in the parish inbox for forwarding."}</p></div> : null}

          <form onSubmit={submit} className="mt-8 space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label htmlFor="leader-message-name" className="mb-2 block text-sm font-medium text-slate-700">Full Name *</label><input id="leader-message-name" name="name" required maxLength={200} autoComplete="name" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" /></div>
              <div><label htmlFor="leader-message-email" className="mb-2 block text-sm font-medium text-slate-700">Your Email *</label><input id="leader-message-email" name="email" type="email" required maxLength={320} autoComplete="email" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" /></div>
            </div>
            <div><label htmlFor="leader-message-phone" className="mb-2 block text-sm font-medium text-slate-700">Your Phone <span className="font-normal text-slate-500">(optional)</span></label><input id="leader-message-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" /></div>
            <div><label htmlFor="leader-message-body" className="mb-2 block text-sm font-medium text-slate-700">Message *</label><textarea id="leader-message-body" name="message" required maxLength={5000} rows={5} className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" /></div>
            <button type="submit" disabled={!leader || submitting} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"><Send className="size-4" aria-hidden />{submitting ? "Sending..." : "Send Private Message"}</button>
            {!leader ? <p className="text-sm text-slate-600">Select a leader to enable the form.</p> : null}
            {status ? <p role="status" className="text-sm text-slate-700">{status}</p> : null}
          </form>
        </div>
      </section>
    </div>
  );
}