import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { SITE } from "../site";

const MAP_SEARCH = "https://www.google.com/maps/search/?api=1&query=Mulanje%2C+Malawi";

export default function Contact() {
  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">Contact Us</h1>
          <p className="text-xl text-blue-100">We'd love to hear from you</p>
        </div>
      </section>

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
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <MapPin className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg mb-1">Address</h3>
                    {SITE.addressLines.map((line) => (
                      <p key={line} className="text-slate-600">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <Phone className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg mb-1">Phone</h3>
                    <p className="text-slate-600">{SITE.phoneDisplay}</p>
                    <p className="text-slate-500 text-sm">Office hours: Monday to Friday (confirm locally)</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <Mail className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg mb-1">Email</h3>
                    <p className="text-slate-600">{SITE.email}</p>
                    <p className="text-slate-500 text-sm">The parish clerk or secretary responds as soon as schedules allow.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <Clock className="w-6 h-6 text-blue-600" />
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
              <form className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm mb-2 text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    required
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="John Doe"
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
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm mb-2 text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div>
                  <label htmlFor="subject" className="block text-sm mb-2 text-slate-700">
                    Subject *
                  </label>
                  <select
                    id="subject"
                    required
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select a subject</option>
                    <option>General Inquiry</option>
                    <option>Visiting for the First Time</option>
                    <option>Prayer Request</option>
                    <option>Ministry Question</option>
                    <option>Event Information</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm mb-2 text-slate-700">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    placeholder="How can we help you?"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Send size={20} />
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">Find Us</h2>
          <div className="bg-slate-200 rounded-lg overflow-hidden min-h-[280px] md:min-h-[400px]">
            <div className="size-full min-h-[inherit] flex items-center justify-center text-slate-500 p-8">
              <div className="text-center max-w-md">
                <MapPin className="w-16 h-16 mx-auto mb-4 text-slate-400" />
                <p className="text-lg mb-2">Map</p>
                <p className="text-sm">
                  When you are ready, embed a map (for example Google Maps iframe) for your chapel or parish office in{" "}
                  {SITE.city}.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-6 text-center">
            <a
              href={MAP_SEARCH}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-2"
            >
              Open {SITE.city} in Google Maps →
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
            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">What to Expect</h3>
              <p className="text-slate-600 text-sm">Casual dress, contemporary worship, relevant teaching</p>
            </div>
            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Kids Welcome</h3>
              <p className="text-slate-600 text-sm">Nursery and children's programs for all ages</p>
            </div>
            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl mb-2">Free Parking</h3>
              <p className="text-slate-600 text-sm">Ample parking available on-site</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
