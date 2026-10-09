import { useEffect, useState } from "react";
import { Users, Baby, Music, Heart, Globe, BookOpen, Handshake } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { useSiteSettings } from "../site";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function Ministries() {
  const SITE = useSiteSettings();
  const fallbackMinistries: Array<{ id: number; slug: string; name: string; icon: typeof Users; description: string; details: string; leaderName?: string; leaderPosition?: string; leaderImageUrl?: string }> = [
    {
      id: 1,
      slug: "youth",
      name: "Youth Ministry",
      icon: Users,
      description: "Youth from across Mulanje Mission's prayer houses come together for Bible study, fellowship, and service — organized through our Christian Youth Fellowship (CYF) groups.",
      details: "Bible study, fellowship, and service through Christian Youth Fellowship groups.",
    },
    {
      id: 2,
      slug: "children",
      name: "Children's Ministry",
      icon: Baby,
      description: "Children across the parish learn Scripture, prayer, and worship through Sunday School, with support from age-group teachers and families.",
      details: "Sunday School is coordinated by the Superintendent and age-group teachers; the children's choir supports worship.",
    },
    {
      id: 3,
      slug: "worship",
      name: "Worship Ministry",
      icon: Music,
      description: "Choirs and worship volunteers serve the parish through music, Scripture, prayer, and shared leadership.",
      details: "The minister and Session guide worship, supported by music coordination, parish choirs, readers, and volunteers.",
    },
    {
      id: 4,
      slug: "women",
      name: "Women's Ministry",
      icon: Heart,
      description: "Chigwirizano cha Amayi brings women together across the parish for spiritual growth, mutual support, fellowship, and service.",
      details: "The Chairperson and committee coordinate the women's fellowship, service, and self-help work.",
    },
    {
      id: 5,
      slug: "men",
      name: "Men's Ministry",
      icon: Users,
      description: "Men's Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.",
      details: "The Fellowship Chairperson and Prayer and Bible Study Coordinator help organize the group's work.",
    },
    {
      id: 6,
      slug: "outreach",
      name: "Outreach Ministry",
      icon: Globe,
      description: "The parish serves neighbours through its diaconate, practical care, and community service.",
      details: "Deacons coordinate practical outreach under Session oversight; ask about current local projects and partnerships.",
    },
  ];
  const [ministries, setMinistries] = useState<Array<Omit<(typeof fallbackMinistries)[number], "id"> & { id: string | number }>>(fallbackMinistries);
  useEffect(() => {
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("ministries"))))
      .then((data: { items: { id: string; slug: string; name: string; icon: string; description: string; details: string; activities: string }[] }) => {
        const icons = { Users, Baby, Music, Heart, Globe, BookOpen };
        if (data.items.length > 0) setMinistries(data.items.map((item) => {
          const local = fallbackMinistries.find((ministry) => ministry.slug === item.slug);
          const { activities, ...ministry } = item;
          const localCopy = local && !activities.trim() ? local : undefined;
          return {
            ...ministry,
            description: localCopy?.description ?? ministry.description,
            details: localCopy?.details ?? ministry.details,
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
      />

      {/* Introduction */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-4">Get Involved</h2>
          <p className="text-lg text-slate-700">
            At {SITE.shortName}, we believe the Spirit distributes gifts among the congregation. Whether your strength is Scripture, music,
            teaching children, visiting the sick, or supporting regional mission, speak with your elder or parish minister about serving.
          </p>
        </div>
      </section>

      {/* Ministries Grid */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {ministries.map((ministry) => {
              const Icon = ministry.icon;
              return (
                <div key={ministry.id} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  <Icon className="w-12 h-12 text-orange-700 mb-4" />
                  <h3 className="text-2xl mb-3">{ministry.name}</h3>
                  <p className="text-slate-700 mb-4">{ministry.description}</p>
                  <div className="border-t pt-4">
                    <p className="text-sm text-slate-600 mb-4">{ministry.details}</p>
                    <Link to={`/ministries/${ministry.slug}`} className="text-orange-700 hover:text-orange-800">
                      Learn More →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Small Groups */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl mb-4">Small Groups</h2>
              <p className="text-lg text-slate-700 mb-6">
                Small groups are the heart of our church community. These gatherings provide a place to build meaningful relationships, study God's Word together, and support one another through life's journey.
              </p>
              <ul className="space-y-3 mb-6">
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
              <button className="bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors">
                Find a Small Group
              </button>
            </div>
            <div className="bg-orange-50 p-8 rounded-lg">
              <h3 className="text-2xl mb-4">Join a Group Today</h3>
              <p className="text-slate-700 mb-6">
                Whether you're new to church or have been attending for years, small groups offer a place to belong, grow, and serve together.
              </p>
              <div className="space-y-4">
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Meeting Times</p>
                  <p className="text-slate-900">Various days and times throughout the week</p>
                </div>
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Locations</p>
                  <p className="text-slate-900">Church building and homes across the area</p>
                </div>
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Group Size</p>
                  <p className="text-slate-900">8-12 people per group</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteer CTA */}
      <section className="bg-orange-600 text-white py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="mb-4 text-3xl font-light tracking-tight md:text-4xl">Ready to Serve?</h2>
          <p className="mx-auto max-w-4xl text-base leading-relaxed text-orange-50 md:text-xl">
            Your gifts and talents can make a difference. Contact us to learn more about volunteer opportunities.
          </p>
          <div className="mx-auto mt-6 max-w-3xl space-y-1 text-sm text-orange-50 md:text-base">
            <p><span className="font-semibold text-white">Phone:</span> <a href={`tel:${SITE.phoneTel}`} className="underline decoration-orange-200/80 underline-offset-2 hover:text-amber-100">{SITE.phoneDisplay}</a></p>
            <p><span className="font-semibold text-white">Office hours:</span> Monday–Friday, 8:00 AM–4:00 PM</p>
            <p><span className="font-semibold text-white">Office:</span> {SITE.addressLines.join(", ")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
