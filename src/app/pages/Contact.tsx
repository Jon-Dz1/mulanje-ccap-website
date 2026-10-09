import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteSettings } from "../site";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

const MAP_SEARCH = "https://www.google.com/maps/search/?api=1&query=Mulanje+Mission+CCAP%2C+Malawi";
const MAP_EMBED = "https://www.google.com/maps?q=Mulanje+Mission+CCAP%2C+Malawi&z=16&output=embed";

export default function Contact() {
  const SITE = useSiteSettings();
  const [message, setMessage] = useState<string | null>(null);
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);
  useEffect(() => { fetch(apiUrl("/api/public/pages/contact")).then((response) => response.ok ? response.json() : Promise.reject(new Error("page"))).then(setPageCopy).catch(() => undefined); }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(apiUrl("/api/public/contact"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form.entries())) });
    setMessage(response.ok ? "Thank you. Your message has been sent." : "Could not send your message. Please try again.");
    if (response.ok) event.currentTarget.reset();
  }
  return (
    <div>
      <PageHeader
        title="Contact us"
        subtitle="We’d love to hear from you — visit, call, or write the parish office"
        imageUrl={PAGE_HEADER_IMAGES.contact}
      />
      {pageCopy?.content ? <section className="bg-amber-50 py-8"><div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-slate-700">{pageCopy.content}</p></div></section> : null}

      {/* Contact Info & Form */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Information */}
            <div>
              <h2 className="text-3xl mb-6">Get in Touch</h2>
              <p className="text-slate-700 mb-8">
                Whether you are planning a first visit, requesting prayer, or need information about baptism, marriage preparation,
                or hall use, {SITE.shortName} is glad to help. Use the details below or the form.
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <MapPin className="w-6 h-6 text-orange-700" />
                  </div>
                  <div>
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
                  <div>
                    <h3 className="text-lg mb-1">Phone</h3>
                    <p className="text-slate-600">{SITE.phoneDisplay}</p>
                    <p className="text-slate-500 text-sm">Office hours: Monday to Friday (confirm locally)</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <Mail className="w-6 h-6 text-orange-700" />
                  </div>
                  <div>
                    <h3 className="text-lg mb-1">Email</h3>
                    <p className="text-slate-600">{SITE.email}</p>
                    <p className="text-slate-500 text-sm">The parish clerk or secretary responds as soon as schedules allow.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <Clock className="w-6 h-6 text-orange-700" />
                  </div>
                  <div>
                    <h3 className="text-lg mb-1">Office Hours</h3>
                    <p className="text-slate-600">Monday - Friday: 9:00 AM - 5:00 PM</p>
                    <p className="text-slate-600">Saturday - Sunday: Closed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-slate-50 p-8 rounded-lg">
              <h2 className="text-3xl mb-6">Send Us a Message</h2>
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
                    placeholder="John Doe"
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
                    placeholder="john@example.com"
                    name="email"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm mb-2 text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="(555) 123-4567"
                    name="phone"
                  />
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
                    placeholder="How can we help?"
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
                    placeholder="How can we help you?"
                    name="message"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Send size={20} />
                  Send Message
                </button>
                {message ? <p className="text-sm text-slate-600" role="status">{message}</p> : null}
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <h2 className="text-3xl mb-3">Find Mulanje Mission CCAP</h2>
            <p className="text-slate-600">
              Use the focused map below to plan your visit to Mulanje Mission CCAP. Open directions from your current location for a live route.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.5fr)] gap-6 items-stretch">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-200 shadow-sm min-h-[320px] md:min-h-[480px]">
              <iframe
                title="Map of Mulanje Mission CCAP"
                src={MAP_EMBED}
                className="h-full min-h-[320px] w-full md:min-h-[480px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-6 flex flex-col">
              <MapPin className="size-10 text-orange-700 mb-4" aria-hidden />
              <h3 className="text-xl text-slate-900 mb-3">Traveller guide</h3>
              <div className="space-y-4 text-sm text-slate-700">
                <div>
                  <p className="font-medium text-slate-900">Destination</p>
                  <p>Mulanje Mission CCAP, Malawi</p>
                </div>
                <div>
                  <p className="font-medium text-slate-900">Before you travel</p>
                  <p>Confirm worship times and local road conditions with the parish office.</p>
                </div>
                <div>
                  <p className="font-medium text-slate-900">Arrival</p>
                  <p>Use the Mulanje Mission CCAP map pin as your destination and ask locally for the church entrance if needed.</p>
                </div>
              </div>
              <a
                href={MAP_SEARCH}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto pt-6 text-orange-700 hover:text-orange-800 font-medium"
              >
                Get directions to Mulanje Mission CCAP →
              </a>
            </div>
          </div>
          <div className="mt-5">
            <a
              href={MAP_SEARCH}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-slate-600 hover:text-orange-800"
            >
              Open the focused Mulanje Mission CCAP map in Google Maps →
            </a>
          </div>
        </div>
      </section>

      {/* Visit Us */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-6">Plan Your Visit</h2>
          <p className="text-lg text-slate-700 mb-8">
            First time visiting? We'd love to welcome you! Our services are casual and friendly. Come as you are, and expect to be greeted with warm hospitality. Free parking is available, and our children's ministry provides age-appropriate care during all services.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">What to Expect</h3>
              <p className="text-slate-600 text-sm">Casual dress, contemporary worship, relevant teaching</p>
            </div>
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Kids Welcome</h3>
              <p className="text-slate-600 text-sm">Nursery and children's programs for all ages</p>
            </div>
            <div className="bg-orange-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Free Parking</h3>
              <p className="text-slate-600 text-sm">Ample parking available on-site</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
