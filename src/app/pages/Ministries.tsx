import { useEffect, useState } from "react";
import { Users, Baby, Music, Heart, Globe, BookOpen, Handshake, Hand, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { useSiteSettings } from "../site";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function Ministries() {
  const SITE = useSiteSettings();
  const fallbackMinistries: Array<{ id: number; slug: string; name: string; icon: typeof Users; description: string; details: string; imageUrl?: string; showJoinButton?: boolean; leaderName?: string; leaderPosition?: string; leaderImageUrl?: string }> = [
    {
      id: 1,
      slug: "youth",
      name: "Youth",
      icon: Sparkles,
      description: "Youth grow in faith, build friendships, and serve their community through Christian Youth Fellowship groups.",
      details: "Bible study, fellowship, and service through Christian Youth Fellowship groups.",
    },
    {
      id: 2,
      slug: "children",
      name: "Children",
      icon: Baby,
      description: "Children across the parish learn Scripture, prayer, and worship through Sunday School, with support from age-group teachers and families.",
      details: "Sunday School is coordinated by the Superintendent and age-group teachers; the children's choir supports worship.",
    },
    {
      id: 3,
      slug: "worship",
      name: "Worship",
      icon: Music,
      description: "Choirs and worship volunteers serve the parish through music, Scripture, prayer, and shared leadership.",
      details: "The minister and Session guide worship, supported by music coordination, parish choirs, readers, and volunteers.",
    },
    {
      id: 4,
      slug: "women",
      name: "Women",
      icon: Hand,
      description: "Chigwirizano cha Amayi brings women together across the parish for spiritual growth, mutual support, fellowship, and service.",
      details: "The Chairperson and committee coordinate the women's fellowship, service, and self-help work.",
    },
    {
      id: 5,
      slug: "men",
      name: "Men",
      icon: Handshake,
      description: "Men's Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.",
      details: "The Fellowship Chairperson and Prayer and Bible Study Coordinator help organize the group's work.",
    },
    {
      id: 6,
      slug: "outreach",
      name: "Outreach",
      icon: Globe,
      description: "The parish serves neighbours through its diaconate, practical care, and community service.",
      details: "Deacons coordinate practical outreach under Session oversight; ask about current local projects and partnerships.",
    },
  ];
  const [ministries, setMinistries] = useState<Array<Omit<(typeof fallbackMinistries)[number], "id"> & { id: string | number }>>(fallbackMinistries);
  useEffect(() => {
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("ministries"))))
      .then((data: { items: { id: string; slug: string; name: string; icon: string; imageUrl: string; description: string; details: string; activities: string; showJoinButton: boolean }[] }) => {
        const icons = { Users, Baby, Music, Heart, Globe, BookOpen, Handshake, Hand, Sparkles };
        if (data.items.length > 0) setMinistries(data.items.map((item) => {
          const local = fallbackMinistries.find((ministry) => ministry.slug === item.slug);
          const { activities: _activities, ...ministry } = item;
          return {
            ...ministry,
            name: local?.name ?? ministry.name.replace(/\s+Ministry$/i, ""),
            description: local?.description ?? ministry.description,
            details: local?.details ?? ministry.details,
            icon: icons[item.icon as keyof typeof icons] ?? local?.icon ?? Users,
          };
        }));
      })
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <PageHeader
        title="Ministries"
        subtitle="Find your place to serve and grow in the body of Christ"
        imageUrl={PAGE_HEADER_IMAGES.ministries}
        eyebrow={<span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-100">Community</span>}
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />

      {/* Ministries Grid */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {ministries.map((ministry) => {
              const ministryCopy = ({
                youth: { name: "Youth", Icon: Sparkles, eyebrow: "Faith" },
                children: { name: "Children", Icon: Baby, eyebrow: "Learning" },
                worship: { name: "Worship", Icon: Music, eyebrow: "Music" },
                women: { name: "Women", Icon: Hand, eyebrow: "Fellowship" },
                men: { name: "Men", Icon: Handshake, eyebrow: "Brotherhood" },
                outreach: { name: "Outreach", Icon: Globe, eyebrow: "Service" },
              } as Record<string, { name: string; Icon: typeof Users; eyebrow: string }>)[ministry.slug];
              const Icon = ministryCopy?.Icon ?? ministry.icon;
              const cardName = ministryCopy?.name ?? ministry.name.replace(/\s+Ministry$/i, "");
              const eyebrow = ministryCopy?.eyebrow ?? "Serve";
              return (
                <article key={ministry.id} className="flex flex-col overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex h-[110px] items-center justify-center bg-orange-100/70"><Icon className="size-12 text-orange-700" aria-hidden /></div>
                  <div className="flex flex-1 flex-col p-6 text-left">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">{eyebrow}</span>
                    <h3 className="mt-2 mb-3 text-2xl">{cardName}</h3>
                    <p className="text-slate-700 mb-4">{ministry.description}</p>
                    <div className="mt-auto border-t border-orange-100 pt-4">
                      <div className="flex flex-wrap items-center gap-4">
                        <Link to={`/ministries/${ministry.slug}`} className="text-orange-700 hover:text-orange-800">Learn more →</Link>
                        {ministry.showJoinButton ? <Link to={`/join-ministry?team=${encodeURIComponent(ministry.slug)}`} className="inline-flex min-h-10 items-center rounded-md bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700">Join {cardName.toLowerCase()}</Link> : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Small Groups */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Groups</span>
              <h2 className="mt-2 text-3xl mb-4">Small groups</h2>
              <p className="text-lg text-slate-700 mb-6">
                Find a small group to build relationships, study God's Word, and support one another through life's journey.
              </p>
              <ul className="grid gap-3 sm:grid-cols-2 mb-6">
                <li className="flex items-start gap-2">
                  <BookOpen className="w-5 h-5 text-orange-700 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Bible study groups for all ages</span>
                </li>
                <li className="flex items-start gap-2">
                  <Users className="w-5 h-5 text-orange-700 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Life stage groups (singles, young families, seniors)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Heart className="w-5 h-5 text-orange-700 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Support and recovery groups</span>
                </li>
                <li className="flex items-start gap-2">
                  <Globe className="w-5 h-5 text-orange-700 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Interest-based fellowship groups</span>
                </li>
              </ul>
              <div className="rounded-lg border border-orange-100 bg-orange-50 p-5">
                <p className="text-sm font-semibold text-slate-900">Meetings and locations</p>
                <p className="mt-1 text-slate-700">Groups meet at various times throughout the week at the church or in homes across the area, typically with 8–12 people.</p>
                <Link to="/contact" className="mt-4 inline-flex bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors">
                  Find a small group
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteer CTA */}
      <section className="bg-[#FFF7ED] py-16 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Participate</span>
          <h2 className="mt-2 mb-4 text-3xl font-light tracking-tight md:text-4xl">Ready to serve?</h2>
          <p className="mx-auto max-w-4xl text-base leading-relaxed text-slate-700 md:text-xl">
            Your gifts and talents can make a difference. Contact us to learn more about volunteer opportunities.
          </p>
          <Link to="/contact" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-orange-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-900">
            Contact the parish office
          </Link>
          <div className="mx-auto mt-6 max-w-3xl space-y-1 text-sm text-slate-700 md:text-base">
            <p><span className="font-semibold text-slate-900">Phone:</span> <a href={`tel:${SITE.phoneTel}`} className="underline decoration-orange-300 underline-offset-2 hover:text-orange-800">{SITE.phoneDisplay}</a></p>
            <p><span className="font-semibold text-slate-900">Office hours:</span> Monday–Friday, 8:00 AM–4:00 PM</p>
            <p><span className="font-semibold text-slate-900">Office:</span> {SITE.addressLines.join(", ")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
