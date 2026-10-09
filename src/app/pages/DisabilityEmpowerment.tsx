import { useEffect, useState } from "react";
import { Accessibility, ArrowRight, BookOpen, Briefcase, Clock3, Handshake, Heart, Image as ImageIcon, MapPin, Megaphone, TrendingUp, Users, Wallet } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { useSiteSettings } from "../site";

type ProgrammeUpdate = {
  id: string;
  type: "news" | "announcement";
  title: string;
  text: string;
  publishedAt: string;
  mediaType: "" | "image" | "video";
  mediaUrl: string;
  imageUrl: string;
  linkUrl: string;
};

function programmeMediaUrl(url: string) {
  return url.startsWith("/media/") ? apiUrl(url) : url;
}

const IMPACT_ITEMS = [
  { icon: Briefcase, title: "Sustainable livelihoods & employment access", detail: "More ways to build a reliable livelihood and take part in working life." },
  { icon: TrendingUp, title: "New and strengthened small businesses", detail: "Practical support for members starting and growing small businesses." },
  { icon: Wallet, title: "Financial literacy & savings skills", detail: "Shared learning that helps members plan, save, and make informed choices." },
  { icon: Accessibility, title: "Assistive devices & accessible learning materials", detail: "Tools and resources that make learning and participation more accessible." },
  { icon: Users, title: "Confidence, independence & community participation", detail: "Growing confidence to make decisions and shape community life." },
  { icon: Megaphone, title: "Greater community awareness of disability rights", detail: "Building understanding of access, inclusion, and equal participation." },
];

export default function DisabilityEmpowerment() {
  const SITE = useSiteSettings();
  const [updates, setUpdates] = useState<ProgrammeUpdate[]>([]);
  const [updatesLoaded, setUpdatesLoaded] = useState(false);

  useEffect(() => {
    fetch(apiUrl("/api/public/ministry-updates/disability-empowerment"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programme updates")))
      .then((data: { items: ProgrammeUpdate[] }) => setUpdates(data.items))
      .catch(() => setUpdates([]))
      .finally(() => setUpdatesLoaded(true));
  }, []);

  return (
    <div>
      <PageHeader
        title="Mulanje Mission CCAP Disability-Inclusive Livelihoods Programme"
        subtitle="Faith, practical skills, and community support for greater independence."
        imageUrl={PAGE_HEADER_IMAGES.ministries}
        eyebrow={<Link to="/programmes" className="text-sm text-amber-100 transition-colors hover:text-white">All Programmes</Link>}
      />

      <section className="bg-white py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="mb-3 text-sm font-semibold uppercase text-orange-700">The story</p>
          <h2 className="mb-5 text-3xl font-semibold text-slate-900">Building a more independent future, together</h2>
          <div className="max-w-4xl space-y-4 text-lg leading-relaxed text-slate-700">
            <p>This programme walks alongside Deaf and visually impaired adults in the community, women and men ages 22 to 42. Through accessible Bible teaching, practical training, and support rooted in faith, participants are building skills they can use in everyday life.</p>
            <p>Members have started small businesses, formed savings groups, and grown in confidence. The change is about more than income: it is about independence, belonging, and having a stronger voice in church and community life.</p>
          </div>
        </div>
      </section>

      <section className="border-y border-orange-100 bg-orange-50 py-16" aria-labelledby="programme-impact-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase text-orange-700">Our impact</p>
            <h2 id="programme-impact-heading" className="text-3xl font-semibold text-slate-900">Change that reaches into everyday life</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border border-orange-100 bg-orange-100 sm:grid-cols-2 lg:grid-cols-3">
            {IMPACT_ITEMS.map(({ icon: Icon, title, detail }) => (
              <article key={title} className="bg-white p-5 sm:p-6">
                <Icon className="mb-4 size-7 text-orange-700" aria-hidden />
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16" aria-labelledby="programme-classes-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase text-orange-700">Join us on Sunday</p>
            <h2 id="programme-classes-heading" className="text-3xl font-semibold text-slate-900">Sunday classes</h2>
            <p className="mt-3 text-slate-600">Both classes meet from 8:00 AM to 10:00 AM at Mulanje Mission CCAP Church.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="border-l-4 border-orange-500 bg-orange-50 p-6">
              <h3 className="text-xl font-semibold text-slate-900">Deaf classes</h3>
              <p className="mt-3 leading-relaxed text-slate-700">Practical sign-language learning, Bible teaching, worship participation, and inclusive fellowship for Deaf members and their families.</p>
            </article>
            <article className="border-l-4 border-teal-600 bg-teal-50 p-6">
              <h3 className="text-xl font-semibold text-slate-900">Visually impaired classes</h3>
              <p className="mt-3 leading-relaxed text-slate-700">Accessible Bible teaching, prayer, Christian fellowship, and support as visually impaired members grow in faith and service.</p>
            </article>
          </div>
          <div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
            <p className="flex items-start gap-3 text-sm text-slate-700"><MapPin className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Location:</strong> Mulanje Mission CCAP Church. Ask the parish team to confirm the room.</span></p>
            <p className="flex items-start gap-3 text-sm text-slate-700"><Clock3 className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Coordinator/interpreter:</strong> Name and current arrangements to be confirmed with the parish.</span></p>
          </div>
        </div>
      </section>

      <section id="programme-updates" className="bg-slate-50 py-16" aria-labelledby="programme-updates-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-start gap-3">
            <Megaphone className="mt-1 size-6 shrink-0 text-orange-700" aria-hidden />
            <div>
              <p className="mb-2 text-sm font-semibold uppercase text-orange-700">News & announcements</p>
              <h2 id="programme-updates-heading" className="text-3xl font-semibold text-slate-900">Latest updates</h2>
            </div>
          </div>
          {!updatesLoaded ? <p className="text-slate-600">Loading programme updates…</p> : updates.length === 0 ? <p className="border-t border-slate-200 py-5 text-slate-600">Programme news and announcements will appear here when they are tagged for this programme.</p> : (
            <div className="grid gap-6 sm:grid-cols-2">
              {updates.map((update) => (
                <article key={update.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="relative aspect-[16/9] overflow-hidden bg-orange-50">
                    {update.mediaType === "video" && update.mediaUrl
                      ? <video src={programmeMediaUrl(update.mediaUrl)} controls className="h-full w-full object-cover" preload="metadata" />
                      : update.imageUrl
                        ? <><ImageIcon className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 text-orange-300" aria-hidden /><img src={programmeMediaUrl(update.imageUrl)} alt="" className="relative h-full w-full object-cover" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /></>
                        : <div className="flex h-full items-center justify-center"><Megaphone className="size-12 text-orange-300" aria-hidden /></div>}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium uppercase text-orange-700">{update.type} · {new Date(update.publishedAt).toLocaleDateString()}</p>
                    <h3 className="mt-2 text-xl font-semibold leading-snug text-slate-900">
                      {update.linkUrl ? <a href={update.linkUrl} className="hover:text-orange-700">{update.title}</a> : update.title}
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">{update.text}</p>
                    {update.linkUrl ? <a href={update.linkUrl} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-orange-700 hover:text-orange-900">Read update <ArrowRight className="size-4" aria-hidden /></a> : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-orange-600 py-16 text-white" aria-labelledby="programme-support-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase text-orange-200">Get involved</p>
            <h2 id="programme-support-heading" className="text-3xl font-semibold">Help make participation possible</h2>
            <p className="mt-3 leading-relaxed text-orange-100">Your time, referrals, and practical support can help members take part and build independence.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <article className="border-t border-orange-700 py-5">
              <Heart className="mb-4 size-6 text-orange-200" aria-hidden />
              <h3 className="text-lg font-semibold">Refer someone</h3>
              <p className="mt-2 text-sm leading-relaxed text-orange-100">Help a Deaf or visually impaired adult or family connect with the programme.</p>
              <div className="mt-4 space-y-2 text-sm text-orange-100">
                <p><span className="font-semibold text-white">Phone:</span> <a href={`tel:${SITE.phoneTel}`} className="underline decoration-orange-200/80 underline-offset-2 hover:text-amber-100">{SITE.phoneDisplay}</a></p>
                <p><span className="font-semibold text-white">Open:</span> Monday–Friday, 8:00 AM–4:00 PM</p>
                <p><span className="font-semibold text-white">Office:</span> {SITE.addressLines.join(", ")}</p>
              </div>
            </article>
            <article className="border-t border-orange-700 py-5">
              <Handshake className="mb-4 size-6 text-orange-200" aria-hidden />
              <h3 className="text-lg font-semibold">Volunteer as an interpreter</h3>
              <p className="mt-2 text-sm leading-relaxed text-orange-100">Offer sign-language skills to support accessible teaching and participation.</p>
              <div className="mt-4 space-y-2 text-sm text-orange-100">
                <p><span className="font-semibold text-white">Phone:</span> <a href={`tel:${SITE.phoneTel}`} className="underline decoration-orange-200/80 underline-offset-2 hover:text-amber-100">{SITE.phoneDisplay}</a></p>
                <p><span className="font-semibold text-white">Open:</span> Monday–Friday, 8:00 AM–4:00 PM</p>
                <p><span className="font-semibold text-white">Office:</span> {SITE.addressLines.join(", ")}</p>
              </div>
            </article>
            <article className="border-t border-orange-700 py-5">
              <BookOpen className="mb-4 size-6 text-orange-200" aria-hidden />
              <h3 className="text-lg font-semibold">Support assistive devices</h3>
              <p className="mt-2 text-sm leading-relaxed text-orange-100">Contribute toward accessible learning materials and assistive equipment.</p>
              <div className="mt-4 space-y-2 text-sm text-orange-100">
                <p><span className="font-semibold text-white">Phone:</span> <a href={`tel:${SITE.phoneTel}`} className="underline decoration-orange-200/80 underline-offset-2 hover:text-amber-100">{SITE.phoneDisplay}</a></p>
                <p><span className="font-semibold text-white">Open:</span> Monday–Friday, 8:00 AM–4:00 PM</p>
                <p><span className="font-semibold text-white">Office:</span> {SITE.addressLines.join(", ")}</p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}