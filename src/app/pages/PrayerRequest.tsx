import { Heart, Users, Lock, Send } from "lucide-react";
import { useState } from "react";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import PrayerTestimonies from "../components/PrayerTestimonies";
import { apiUrl } from "@/lib/apiBase";

export default function PrayerRequest() {
  const [isConfidential, setIsConfidential] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMsg(null);
    setSubmitErr(null);
    setSubmitting(true);
    try {
      const r = await fetch(apiUrl("/api/public/prayer"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          message: message.trim(),
          confidential: isConfidential,
        }),
      });
      const data = (await r.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!r.ok) {
        setSubmitErr(data.error ?? "Could not submit. Try again later.");
        return;
      }
      setSubmitMsg("Thank you — your request was received securely.");
      setMessage("");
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
        subtitle="We believe in the power of prayer — share your needs with the parish prayer team"
        imageUrl={PAGE_HEADER_IMAGES.prayer}
      />

      {/* Introduction */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Heart className="w-16 h-16 text-orange-700 mx-auto mb-4" />
          <h2 className="text-3xl mb-4">How Can We Pray for You?</h2>
          <p className="text-lg text-slate-700 mb-6">
            We consider it an honor to pray for you. Whether you're facing a challenge, celebrating a blessing, or simply need encouragement, our prayer team is here to lift you up in prayer.
          </p>
          <p className="text-slate-600">
            "The prayer of a righteous person is powerful and effective." - James 5:16
          </p>
        </div>
      </section>

      {/* Prayer Request Form */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 rounded-lg shadow-sm">
            <h2 className="text-3xl mb-6">Submit a Prayer Request</h2>
            <form className="space-y-6" onSubmit={handleSubmit}>
              {submitMsg ? <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{submitMsg}</p> : null}
              {submitErr ? <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{submitErr}</p> : null}
              <div>
                <label htmlFor="name" className="block text-sm mb-2 text-slate-700">
                  Your name (optional)
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm mb-2 text-slate-700">
                  Email (optional)
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="john@example.com"
                />
                <p className="text-xs text-slate-500 mt-1">If provided, office staff may reply privately.</p>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm mb-2 text-slate-700">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="+265 …"
                />
              </div>

              <div>
                <label htmlFor="category" className="block text-sm mb-2 text-slate-700">
                  Prayer Category
                </label>
                <select
                  id="category"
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
                  Prayer Request *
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
                        <span>Make this request confidential</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Confidential requests will only be shared with our pastoral prayer team. Otherwise, your request may be shared with our congregation for corporate prayer.
                      </p>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="updates"
                  className="mt-1"
                />
                <label htmlFor="updates" className="text-sm text-slate-700 cursor-pointer">
                  I would like to receive prayer updates and encouragement via email
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send size={20} />
                {submitting ? "Sending…" : "Submit prayer request"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Our Prayer Commitment */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">Our Prayer Commitment</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-orange-700" />
              </div>
              <h3 className="text-xl mb-2">Dedicated Prayer Team</h3>
              <p className="text-slate-600">
                Our trained prayer team commits to praying for every request we receive
              </p>
            </div>
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-orange-700" />
              </div>
              <h3 className="text-xl mb-2">Confidentiality</h3>
              <p className="text-slate-600">
                All prayer requests are handled with care and discretion
              </p>
            </div>
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-orange-700" />
              </div>
              <h3 className="text-xl mb-2">Follow-Up Care</h3>
              <p className="text-slate-600">
                We'll check in with you and continue praying until God answers
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Prayer Opportunities */}
      <section className="bg-orange-600 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">More Ways to Connect in Prayer</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-orange-800 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Prayer Chain</h3>
              <p className="text-amber-100 mb-4">
                Join our prayer chain to receive urgent prayer requests via text or email and lift them up immediately.
              </p>
            </div>
            <div className="bg-orange-800 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Wednesday Prayer Meeting</h3>
              <p className="text-amber-100 mb-4">
                Join us every Wednesday at 7:00 PM for corporate prayer in the church sanctuary.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PrayerTestimonies />
    </div>
  );
}
