import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteSettings } from "../site";
import { apiUrl } from "@/lib/apiBase";
import { formatMalawiPhone, isValidMalawiPhone } from "../lib/malawiPhone";
import { getMinistryApplicationName } from "../lib/contactMessageType";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

const MAP_SEARCH = "https://www.google.com/maps/search/?api=1&query=Mulanje+Mission+CCAP%2C+Malawi";
const MAP_EMBED = "https://www.google.com/maps?q=Mulanje+Mission+CCAP%2C+Malawi&z=16&output=embed";

export default function Contact() {
  const SITE = useSiteSettings();
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" | "notice" } | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);
  useEffect(() => { fetch(apiUrl("/api/public/pages/contact")).then((response) => response.ok ? response.json() : Promise.reject(new Error("page"))).then(setPageCopy).catch(() => undefined); }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (phone.trim() && !isValidMalawiPhone(phone)) {
      setPhoneError("Enter a valid Malawi phone number with 10 digits.");
      setMessage({ text: "Please correct the phone number before sending.", type: "error" });
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const values = Object.fromEntries(form.entries());
    try {
      const response = await fetch(apiUrl("/api/public/contact"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      if (!response.ok) {
        setMessage({ text: "Could not send your message. Please try again.", type: "error" });
        return;
      }
      const result = await response.json() as { emailSent?: boolean };
      const isMinistryInquiry = getMinistryApplicationName({
        subject: String(values.subject ?? ""),
        message: String(values.message ?? ""),
        teamSlug: "",
      }) !== null;
      setMessage(result.emailSent
        ? { text: "Thank you. Your message has been emailed to the parish.", type: "success" }
        : {
          text: isMinistryInquiry
            ? "Your message was saved, but we couldn't email the ministry. The parish team will need to forward it."
            : "Your message was saved, but email delivery is not configured or available. The parish team will need to forward it.",
          type: "notice",
        });
      formElement.reset();
      setPhone("");
      setPhoneError("");
    } catch (error) {
      console.error("Could not submit the parish contact form.", error);
      setMessage({ text: "We couldn't send your message. Check your connection and try again.", type: "error" });
    }
  }
  return (
    <div>
      <PageHeader
        title="Contact us"
        subtitle="Need help or want to report an issue? Contact the parish office."
        imageUrl={PAGE_HEADER_IMAGES.contact}
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />
      {pageCopy?.content ? <section className="bg-amber-50 py-8"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-slate-700">{pageCopy.content}</p></div></section> : null}

      {/* Contact Info & Form */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Information */}
            <div className="text-center">
              <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Parish contact</p>
              <h2 className="mb-6 text-3xl font-semibold text-slate-900">Get in touch</h2>
              <p className="mx-auto mb-8 max-w-xl text-slate-700">
                If you need assistance or have an issue to report, contact {SITE.shortName} by phone, email, or the form.
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <MapPin className="w-6 h-6 text-orange-700" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg mb-1">Location</h3>
                    {SITE.addressLines.map((line) => (
                      <p key={line} className="text-slate-600">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <Phone className="w-6 h-6 text-orange-700" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg mb-1">Phone</h3>
                    <p className="text-slate-600">{SITE.phoneDisplay}</p>
                    <p className="text-slate-500 text-sm">Office hours: Monday–Friday, 8:00 AM–4:00 PM</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <Mail className="w-6 h-6 text-orange-700" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg mb-1">Email</h3>
                    <p className="text-slate-600">{SITE.email}</p>
                    <p className="text-slate-500 text-sm">We reply within two working days.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <Clock className="w-6 h-6 text-orange-700" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg mb-1">Office Hours</h3>
                    <p className="text-slate-600">Monday - Friday: 8:00 AM - 4:00 PM</p>
                    <p className="text-slate-600">Parish office closed. Sunday worship: English 6:00-8:00 AM, Chichewa 8:00-10:00 AM.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="rounded-lg border border-orange-100 bg-white p-8">
              <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Write to us</p>
              <h2 className="mb-6 text-center text-3xl font-semibold text-slate-900">Send us a message</h2>
              <form className="space-y-4" onSubmit={submit}>
                <div>
                  <label htmlFor="name" className="block text-sm mb-2 text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    required
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Your full name"
                    name="name"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm mb-2 text-slate-700">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    required
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Your email address"
                    name="email"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm mb-2 text-slate-700">
                    Phone Number (optional)
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    value={phone}
                    aria-invalid={Boolean(phoneError)}
                    aria-describedby={phoneError ? "phone-error" : undefined}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (phoneError) setPhoneError(event.target.value.trim() && !isValidMalawiPhone(event.target.value)
                        ? "Enter a valid Malawi phone number with 10 digits."
                        : "");
                    }}
                    onBlur={() => {
                      const valid = !phone.trim() || isValidMalawiPhone(phone);
                      setPhoneError(valid ? "" : "Enter a valid Malawi phone number with 10 digits.");
                      if (phone.trim() && valid) setPhone(formatMalawiPhone(phone));
                    }}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent ${phoneError ? "border-red-500" : "border-slate-300"}`}
                    placeholder="e.g. 0997 219 958"
                    name="phone"
                  />
                  {phoneError ? <p id="phone-error" className="mt-1 text-sm text-red-600" role="alert">{phoneError}</p> : null}
                </div>

                <div>
                  <label htmlFor="subject" className="block text-sm mb-2 text-slate-700">
                    Subject *
                  </label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    required
                    placeholder="e.g. Help with a parish service"
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm mb-2 text-slate-700">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                    placeholder="Describe the help you need or the issue"
                    name="message"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-800 py-3 text-white transition-colors hover:bg-orange-900"
                >
                  <Send size={20} />
                  Send message
                </button>
                {message ? (
                  <p
                    className={`rounded-md px-4 py-3 text-sm ${message.type === "success" ? "bg-green-50 text-green-800" : message.type === "error" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-900"}`}
                    role={message.type === "error" ? "alert" : "status"}
                  >
                    {message.text}
                  </p>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Location</p>
            <h2 className="text-3xl font-semibold text-slate-900">Find Mulanje Mission CCAP</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.5fr)] gap-6 items-stretch">
            <div className="overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm min-h-[320px] md:min-h-[480px]">
              <iframe
                title="Map of Mulanje Mission CCAP"
                src={MAP_EMBED}
                className="h-full min-h-[320px] w-full md:min-h-[480px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="flex min-h-[320px] flex-col justify-center rounded-lg border border-orange-100 bg-white p-6 md:min-h-[480px]">
              <div className="space-y-3 text-slate-700">
                <p className="text-base leading-relaxed">Mulanje Mission CCAP is near Mulanje Mission Hospital.</p>
                <p className="text-sm leading-relaxed text-slate-600">Park near the hospital and ask locally for the church entrance.</p>
                <p className="text-sm leading-relaxed text-slate-600">Parish office hours: Monday–Friday, 8:00 AM–4:00 PM.</p>
              </div>
              <a
                href={MAP_SEARCH}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-800"
              >
                Get directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Visit Us */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Welcoming all</p>
          <h2 className="mb-6 text-3xl font-semibold text-slate-900">Plan your visit</h2>
          <p className="text-lg text-slate-700 mb-8">
            Join us for Sunday worship near Mulanje Mission Hospital. Visitors are welcome to attend either the English or Chichewa service.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Sunday Worship</h3>
              <p className="text-slate-600 text-sm">English: 6:00–8:00 AM<br />Chichewa: 8:00–10:00 AM</p>
            </div>
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Languages</h3>
              <p className="text-slate-600 text-sm">Worship is offered in English and Chichewa.</p>
            </div>
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Where to Park</h3>
              <p className="text-slate-600 text-sm">Park near Mulanje Mission Hospital and ask locally for the church entrance.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
