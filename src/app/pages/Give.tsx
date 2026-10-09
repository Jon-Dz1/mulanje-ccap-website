import { Heart, Building, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteSettings } from "../site";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function Give() {
  const SITE = useSiteSettings();
  const hasConfirmedPostalAddress = SITE.addressLines.length > 0 && SITE.addressLines.every((line) => !/\[[^\]]+\]/.test(line));
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);
  useEffect(() => { fetch(apiUrl("/api/public/pages/give")).then((response) => response.ok ? response.json() : Promise.reject(new Error("page"))).then(setPageCopy).catch(() => undefined); }, []);

  return (
    <div>
      <PageHeader
        title="Give"
        subtitle="Supporting God&apos;s work through generous giving"
        imageUrl={PAGE_HEADER_IMAGES.give}
      />
      {pageCopy?.content ? <section className="bg-amber-50 py-8"><div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-slate-700">{pageCopy.content}</p></div></section> : null}

      {/* Why Give */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Heart className="w-16 h-16 text-orange-700 mx-auto mb-4" />
            <h2 className="text-3xl mb-4">Why We Give</h2>
            <p className="text-lg text-slate-700">
              Giving is an act of worship and gratitude for what God has done in our lives. Your generosity helps us fulfill our mission to reach our community and the world with the gospel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🏛️</span>
              </div>
              <h3 className="text-xl mb-2">Local Ministry</h3>
              <p className="text-slate-600 text-sm">Supporting worship services, programs, and church operations</p>
            </div>
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🌍</span>
              </div>
              <h3 className="text-xl mb-2">Global Missions</h3>
              <p className="text-slate-600 text-sm">Reaching people around the world with the gospel message</p>
            </div>
            <div className="text-center">
              <div className="bg-orange-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🤝</span>
              </div>
              <h3 className="text-xl mb-2">Community Outreach</h3>
              <p className="text-slate-600 text-sm">Serving those in need through compassion and practical help</p>
            </div>
          </div>
        </div>
      </section>

      {/* Ways to Give */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-center text-3xl">How to Give</h2>
          <p className="mx-auto mb-10 max-w-3xl text-center leading-relaxed text-slate-600">To arrange a contribution by transfer or mobile money, contact the parish office for current verified payment details.</p>
          <div className="grid grid-cols-1 gap-8 border-y border-slate-200 py-8 md:grid-cols-3">
            <div>
              <Building className="mb-4 size-9 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-xl text-slate-900">During services</h3>
              <p className="leading-relaxed text-slate-600">Offerings can be given during Sunday worship services.</p>
              <p className="mt-3 text-sm text-slate-600"><span className="font-medium text-slate-800">Service times:</span> {SITE.sundayMorning}</p>
            </div>
            <div>
              <Mail className="mb-4 size-9 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-xl text-slate-900">Contact the parish office</h3>
              <p className="mb-4 leading-relaxed text-slate-600">Ask the church treasurer about giving options and confirm current transfer details.</p>
              <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 text-orange-800 underline decoration-orange-300 underline-offset-4 hover:text-orange-950">{SITE.email}</a>
              <a href={`tel:${SITE.phoneTel}`} className="mt-2 flex items-center gap-2 text-orange-800 underline decoration-orange-300 underline-offset-4 hover:text-orange-950"><Phone className="size-4" aria-hidden />{SITE.phoneDisplay}</a>
            </div>
            <div>
              <MapPin className="mb-4 size-9 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-xl text-slate-900">In-person giving</h3>
              <p className="leading-relaxed text-slate-600">You can give during Sunday worship. Contact the parish office to arrange an in-person contribution at another time.</p>
              {hasConfirmedPostalAddress ? <address className="mt-3 not-italic leading-relaxed text-slate-800">{SITE.addressLines.map((line) => <span key={line} className="block">{line}</span>)}</address> : null}
            </div>
          </div>
          <p className="mt-6 text-center text-sm leading-relaxed text-slate-500">For your security, confirm bank or mobile-money details directly with the parish office before sending a contribution.</p>
        </div>
      </section>

      {/* Impact Statement */}
      <section className="bg-gradient-to-br from-orange-600 via-orange-700 to-amber-900 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-4">Your Impact</h2>
          <p className="text-xl text-amber-100 mb-8">
            Offerings fuel Word and sacrament each Sunday, pastoral care throughout the week, training for elders and lay leaders,
            Christian education, building upkeep, mercy work in {SITE.city}, and commitments made through wider CCAP structures.
          </p>
          <p className="text-amber-100">
            Thank you for supporting Christ&apos;s work through {SITE.shortName}.
          </p>
        </div>
      </section>

      {/* Records */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-xl mb-3">Statements and receipts</h3>
            <p className="text-slate-700 text-sm">
              Tithes and freewill gifts are stewarded through the treasurer and audited according to parish and synod guidelines.
              If you require an annual summary for personal records or auditing, inform the treasurer or church clerk—the session can
              provide written acknowledgement consistent with Malawi law and CCAP protocols.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
