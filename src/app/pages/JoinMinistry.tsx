import { useEffect, useState } from "react";
import { Send, Users } from "lucide-react";
import { useSearchParams } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { formatMalawiPhone, isValidMalawiPhone } from "../lib/malawiPhone";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

type MinistryContact = { slug: string; name: string; description: string; teamLeadName?: string; teamContactConfigured: boolean; showJoinButton: boolean };

export default function JoinMinistry() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [ministries, setMinistries] = useState<MinistryContact[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const selectedSlug = searchParams.get("team") ?? "";
  const selected = ministries.find((ministry) => ministry.slug === selectedSlug);

  useEffect(() => {
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("ministries")))
      .then((data: { items: MinistryContact[] }) => setMinistries(data.items.filter((ministry) => ministry.showJoinButton)))
      .catch(() => setMinistries([]))
      .finally(() => setLoaded(true));
  }, []);

  async function submitApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const phoneValue = String(values.get("phone") ?? "").trim();
    if (!isValidMalawiPhone(phoneValue)) {
      setPhoneError("Enter a valid Malawi phone number with 10 digits.");
      return;
    }
    const reason = String(values.get("reason") ?? "").trim();
    const availability = String(values.get("availability") ?? "").trim();
    const message = [
      `Ministry: ${selected.name}`,
      `Applicant: ${name}`,
      `Applicant email: ${email}`,
      `WhatsApp / phone: ${phoneValue}`,
      `Why they would like to join / relevant skills or experience: ${reason || "Not provided"}`,
      `Availability: ${availability || "Not provided"}`,
    ].join("\n\n");

    setSubmitting(true);
    setApplicationMessage(null);
    try {
      const response = await fetch(apiUrl("/api/public/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone: phoneValue, subject: `Ministry Team Application: ${selected.name}`.slice(0, 200), message, teamSlug: selected.slug }),
      });
      if (!response.ok) throw new Error("application");
      const result = await response.json() as { emailSent?: boolean };
      form.reset();
      setPhone("");
      setPhoneError("");
      setApplicationMessage(result.emailSent
        ? "Your application has been emailed to the team leader. They can reply directly to your email address."
        : "Your application has been saved, but email routing is not configured yet. The parish team will need to forward it to the ministry leader.");
    } catch {
      setApplicationMessage("Your application could not be sent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Join a Ministry Team" subtitle="Select a ministry, meet the team leader, and tell us how you’d like to serve." imageUrl={PAGE_HEADER_IMAGES.ministries} />
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <section aria-labelledby="step-select-ministry">
            <p id="step-select-ministry" className="mb-2 text-xs font-semibold uppercase text-orange-700">Step 1 — Select Ministry</p>
            <label htmlFor="ministry-team" className="mb-2 block text-lg font-semibold text-slate-900">Which team would you like to join?</label>
            <select
              id="ministry-team"
              value={selectedSlug}
              onChange={(event) => { setApplicationMessage(null); setSearchParams(event.target.value ? { team: event.target.value } : {}); }}
              disabled={!loaded || ministries.length === 0}
              className="h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            >
              <option value="">{loaded ? "Select a ministry team" : "Loading ministry teams..."}</option>
              {ministries.map((ministry) => <option key={ministry.slug} value={ministry.slug}>{ministry.name}</option>)}
            </select>
            {loaded && ministries.length === 0 ? <p className="mt-3 text-sm text-slate-600">There are no ministries currently accepting applications.</p> : null}
          </section>

          <section className="mt-10" aria-labelledby="step-leader-contact">
            <p className="mb-2 text-xs font-semibold uppercase text-orange-700">Step 2 — Leader Contact</p>
            <div className="rounded-lg border border-orange-100 bg-orange-50 p-5 sm:p-6" aria-live="polite">
              {selected ? <>
                <h2 id="step-leader-contact" className="text-xl font-semibold text-slate-900">{selected.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{selected.description}</p>
                {selected.teamLeadName ? <p className="mt-4 font-medium text-slate-900">{selected.teamLeadName}</p> : null}
                {selected.teamContactConfigured ? <p className="mt-4 border-t border-orange-200 pt-4 text-sm text-slate-700">Leader contact details are kept private. Submit the application below to reach the team directly.</p> : <div className="mt-5 border-t border-orange-200 pt-4"><p className="text-sm font-medium text-slate-900">The responsible leader’s email has not been added yet.</p><p className="mt-1 text-sm text-slate-700">The ministry administrator needs to add the team leader’s real email before direct contact is available.</p></div>}
              </> : <>
                <h2 id="step-leader-contact" className="text-xl font-semibold text-slate-900">Your selected team leader will appear here</h2>
                <p className="mt-2 text-sm text-slate-700">Choose a ministry above to see its leader and available contact options.</p>
              </>}
            </div>
          </section>

          <section className="mt-10" aria-labelledby="step-application-form">
            <p className="mb-2 text-xs font-semibold uppercase text-orange-700">Step 3 — Application Form</p>
            <h2 id="step-application-form" className="mb-5 text-2xl font-semibold text-slate-900">Tell the team how you’d like to serve</h2>
            <form onSubmit={submitApplication} className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="applicant-name" className="mb-2 block text-sm font-medium text-slate-700">Full Name *</label>
                  <input id="applicant-name" name="name" required maxLength={200} autoComplete="name" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
                </div>
                <div>
                  <label htmlFor="applicant-email" className="mb-2 block text-sm font-medium text-slate-700">Email *</label>
                  <input id="applicant-email" name="email" type="email" required maxLength={320} autoComplete="email" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="applicant-phone" className="mb-2 block text-sm font-medium text-slate-700">WhatsApp / Phone Number *</label>
                  <input
                    id="applicant-phone"
                    name="phone"
                    type="tel"
                    required
                    maxLength={40}
                    autoComplete="tel"
                    placeholder="0997 219 958"
                    value={phone}
                    aria-describedby={phoneError ? "applicant-phone-error" : "applicant-phone-hint"}
                    aria-invalid={Boolean(phoneError)}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (phoneError) setPhoneError(event.target.value.trim() && !isValidMalawiPhone(event.target.value)
                        ? "Enter a valid Malawi phone number with 10 digits."
                        : "");
                    }}
                    onBlur={() => {
                      const valid = isValidMalawiPhone(phone);
                      setPhoneError(valid ? "" : "Enter a valid Malawi phone number with 10 digits.");
                      if (valid) setPhone(formatMalawiPhone(phone));
                    }}
                    className={`h-11 w-full rounded-md border px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 ${phoneError ? "border-red-500" : "border-slate-300"}`}
                  />
                  {phoneError
                    ? <p id="applicant-phone-error" className="mt-1 text-sm text-red-600" role="alert">{phoneError}</p>
                    : <p id="applicant-phone-hint" className="mt-1 text-xs text-slate-500">Enter all 10 digits, for example 0997 219 958.</p>}
                </div>
                <div>
                  <label htmlFor="application-ministry" className="mb-2 block text-sm font-medium text-slate-700">Ministry</label>
                  <input id="application-ministry" readOnly required value={selected?.name ?? ""} placeholder="Select a ministry above" className="h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-slate-700" />
                </div>
              </div>
              <div>
                <label htmlFor="application-reason" className="mb-2 block text-sm font-medium text-slate-700">Why would you like to join? Share relevant skills or experience.</label>
                <textarea id="application-reason" name="reason" rows={4} maxLength={3000} className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </div>
              <div>
                <label htmlFor="application-availability" className="mb-2 block text-sm font-medium text-slate-700">Availability <span className="font-normal text-slate-500">(optional)</span></label>
                <input id="application-availability" name="availability" maxLength={300} placeholder="For example, Sundays only or weekday evenings" className="h-11 w-full rounded-md border border-slate-300 px-3 text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </div>
              <button type="submit" disabled={!selected || submitting} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"><Send className="size-4" aria-hidden />{submitting ? "Submitting..." : "Submit Application"}</button>
              {!selected ? <p className="text-sm text-slate-600">Select a ministry above to enable your application.</p> : null}
              {applicationMessage ? <p role="status" className="text-sm text-slate-700">{applicationMessage}</p> : null}
            </form>
          </section>
        </div>
      </section>
    </div>
  );
}