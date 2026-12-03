import { Heart, Users, Lock, Send } from "lucide-react";
import { useState } from "react";
import PageHeader from "../components/PageHeader";
import PrayerTestimonies from "../components/PrayerTestimonies";
import { apiUrl } from "@/lib/apiBase";
import { Link } from "react-router";

export default function PrayerRequest() {
  const [isConfidential, setIsConfidential] = useState(false);
  const [mayContact, setMayContact] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMsg(null);
    setSubmitErr(null);
    if (mayContact && !name.trim()) {
      setSubmitErr("Please enter your name so the pastoral team knows who may be contacted.");
      return;
    }
    if (mayContact && !email.trim() && !phone.trim()) {
      setSubmitErr("Please enter an email address or phone number for follow-up.");
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch(apiUrl("/api/public/prayer"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: mayContact ? name.trim() || undefined : undefined,
          email: mayContact ? email.trim() || undefined : undefined,
          phone: mayContact ? phone.trim() || undefined : undefined,
          category: category || undefined,
          message: message.trim(),
          confidential: isConfidential,
          mayContact,
          website,
        }),
      });
      const data = (await r.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!r.ok) {
        setSubmitErr(data.error ?? "Could not submit. Try again later.");
        return;
      }
      setSubmitMsg("Thank you for sharing. Your request has been received privately by the pastoral team.");
      setMessage("");
      setCategory("");
      setName("");
      setEmail("");
      setPhone("");
      setWebsite("");
      setMayContact(false);
      setIsConfidential(false);
    } catch {
      setSubmitErr("Network error — is the parish API running?");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Prayer requests"
        subtitle="Share a need, celebration or prayer for encouragement"
        imageUrl=""
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />

      {/* Introduction */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Pray with us</p>
          <h2 className="text-3xl mb-4">How can we pray for you?</h2>
          <p className="mx-auto mb-6 max-w-4xl text-lg text-slate-700">
            We consider it an honour to pray with you through challenges and celebrations, whether you need quiet encouragement or shared intercession.
          </p>
          <p className="text-slate-600">
            "The prayer of a righteous person is powerful and effective." — James 5:16
          </p>
        </div>
      </section>

      {/* Prayer Request Form */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl rounded-lg bg-white p-8 shadow-sm">
            <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Share</p>
            <h2 className="text-3xl mb-6 text-center">Submit a prayer request</h2>
            <form className="space-y-6" onSubmit={handleSubmit}>
              {submitMsg ? <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{submitMsg}</p> : null}
              {submitErr ? <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{submitErr}</p> : null}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[10000px] h-px w-px overflow-hidden"
              />

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="may-contact"
                    checked={mayContact}
                    onChange={(event) => {
                      setMayContact(event.target.checked);
                      if (!event.target.checked) {
                        setName("");
                        setEmail("");
                        setPhone("");
                      }
                    }}
                    className="mt-1"
                  />
                  <label htmlFor="may-contact" className="text-sm text-slate-700 cursor-pointer">
                    May we contact you?
                    <span className="mt-1 block text-xs text-slate-600">This is optional. Leave it unchecked to send your request anonymously.</span>
                  </label>
                </div>
              </div>

              {mayContact ? (
                <div className="space-y-4 rounded-lg border border-slate-200 p-4">
                  <p className="text-sm font-medium text-slate-800">How can we reach you?</p>
                  <div>
                    <label htmlFor="name" className="block text-sm mb-2 text-slate-700">Your name *</label>
                    <input
                      type="text"
                      id="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm mb-2 text-slate-700">Email</label>
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm mb-2 text-slate-700">Phone</label>
                    <input
                      type="tel"
                      id="phone"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="+265 …"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="category" className="block text-sm mb-2 text-slate-700">
                  Prayer category
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">Select a category (optional)</option>
                  <option>Health & Healing</option>
                  <option>Family & Relationships</option>
                  <option>Financial Needs</option>
                  <option>Spiritual Growth</option>
                  <option>Guidance & Direction</option>
                  <option>Salvation</option>
                  <option>Grief & Loss</option>
                  <option>Thanksgiving & Praise</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="request" className="block text-sm mb-2 text-slate-700">
                  Prayer request *
                </label>
                <textarea
                  id="request"
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                  placeholder="Share your prayer request here..."
                ></textarea>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="confidential"
                    checked={isConfidential}
                    onChange={(e) => setIsConfidential(e.target.checked)}
                    className="mt-1"
                  />
                  <div>
                    <label htmlFor="confidential" className="text-sm text-slate-700 cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <Lock size={16} />
                        <span>Keep this confidential</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Your confidential request is visible only to the pastor and selected pastoral team members.
                      </p>
                      {mayContact && isConfidential ? (
                        <p className="mt-2 text-xs font-medium text-slate-700">Only the pastor will contact you.</p>
                      ) : null}
                    </label>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-orange-700 px-5 py-3 font-medium text-white transition-colors hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={20} />
                {submitting ? "Sending…" : "Submit prayer request"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Our prayer commitment */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Care</p>
          <h2 className="text-3xl mb-8 text-center">Our prayer commitment</h2>
          <div className="mx-auto grid max-w-xl grid-cols-1 gap-8 md:grid-cols-2">
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-orange-700" />
              </div>
              <h3 className="text-xl mb-2">Dedicated prayer team</h3>
              <p className="text-slate-600">
                Our trained prayer team commits to praying for every request we receive
              </p>
            </div>
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-orange-700" />
              </div>
              <h3 className="text-xl mb-2">Follow-up care</h3>
              <p className="text-slate-600">
                We'll check in with you and continue praying until God answers
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Prayer Opportunities */}
      <section className="bg-[#FFF7ED] py-16 text-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Connect</p>
          <h2 className="text-3xl mb-8 text-center text-slate-900">More ways to connect in prayer</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-lg border border-orange-100 bg-white p-6 shadow-sm">
              <h3 className="text-xl mb-2 text-slate-900">Prayer chain</h3>
              <p className="mb-4 text-slate-600">
                Ask to join our prayer chain and receive urgent prayer requests by text or email.
              </p>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-orange-700 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-800"
              >
                Ask about joining
              </Link>
            </div>
            <div className="rounded-lg border border-orange-100 bg-white p-6 shadow-sm">
              <h3 className="text-xl mb-2 text-slate-900">Wednesday prayer meeting</h3>
              <p className="mb-4 text-slate-600">
                Wednesday corporate prayer is held at a time announced by the parish.
              </p>
              <Link
                to="/events"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-orange-700 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-800"
              >
                View parish events
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PrayerTestimonies />
    </div>
  );
}
