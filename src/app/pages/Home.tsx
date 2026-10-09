import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Accessibility, ArrowRight, BookOpen, Building, Calendar, Clock3, Mail, Phone, Users, Images, Megaphone, MapPin, Hospital, GraduationCap, Newspaper } from "lucide-react";
import { SITE, useSiteSettings } from "../site";
import { isModeratorRole, LEADERSHIP_ROLES } from "../data/leadership";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { apiUrl } from "@/lib/apiBase";
import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../components/ui/carousel";

const MAP_SEARCH = "https://www.google.com/maps/search/?api=1&query=Mulanje+Mission+CCAP%2C+Malawi";
const MAP_EMBED = "https://www.google.com/maps?q=Mulanje+Mission+CCAP%2C+Malawi&z=17&output=embed";

const HERO_SLIDES = [
  {
    title: "Welcome to Mulanje CCAP",
    subtitle: SITE.tagline,
    image: "/mulanje-rainbow-hero.png",
  },
  {
    title: "Word, sacrament, and faithful witness",
    subtitle: `Gathering as part of the Church of Central Africa Presbyterian in ${SITE.city}.`,
    image: "/hero-worship.png",
  },
  {
    title: "A community rooted in Christ",
    subtitle: "Join us for Lord's Day worship, prayer, and service alongside neighbours and families.",
    image:
      "https://images.unsplash.com/photo-1507692049790-de58290a4334?w=1920&h=1080&fit=crop&q=80",
  },
] as const;

const carouselArrowClass =
  "border-white/40 bg-black/25 text-white hover:bg-black/40 hover:text-white disabled:opacity-30 -translate-y-1/2 top-1/2";

type InlineNewsMedia = { url: string; mediaType: "image" | "video"; caption: string };
type NewsItem = { id: string; title: string; slug: string; authorName: string; publishedBy: string; excerpt: string; content: string; imageUrl: string; mediaType: "" | "image" | "video"; mediaUrl: string; inlineMedia: string; publishedAt: string };
type ProgrammeAnnouncement = { title: string };
type ProgrammeNewsAlert = { title: string; slug: string };

function parseInlineNewsMedia(value: string): InlineNewsMedia[] {
  try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed as InlineNewsMedia[] : []; } catch { return []; }
}

export default function Home() {
  const SITE = useSiteSettings();
  const [api, setApi] = useState<CarouselApi>();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [latestProgrammeAnnouncement, setLatestProgrammeAnnouncement] = useState<ProgrammeAnnouncement | null>(null);
  const [latestProgrammeNews, setLatestProgrammeNews] = useState<ProgrammeNewsAlert | null>(null);
  const [featuredLeader, setFeaturedLeader] = useState(LEADERSHIP_ROLES[0]);
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);

  useEffect(() => {
    if (!api) return;
    const interval = window.setInterval(() => {
      api.scrollNext();
    }, 6500);
    return () => window.clearInterval(interval);
  }, [api]);

  useEffect(() => {
    fetch(apiUrl("/api/public/news"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("news")))
      .then((data: { items: NewsItem[] }) => setNews(data.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch(apiUrl("/api/public/announcements/latest/disability-empowerment"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programme announcement")))
      .then((data: { item: ProgrammeAnnouncement | null }) => setLatestProgrammeAnnouncement(data.item))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch(apiUrl("/api/public/programme-news/latest/disability-empowerment"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programme news")))
      .then((data: { item: ProgrammeNewsAlert | null }) => setLatestProgrammeNews(data.item))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch(apiUrl("/api/public/pages/home"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("page")))
      .then(setPageCopy)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("leadership")))
      .then((data: { items: typeof LEADERSHIP_ROLES }) => {
        const moderator = data.items.find(isModeratorRole);
        if (moderator) setFeaturedLeader(moderator);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div>
      {/* Hero — sliding church imagery with readable overlay */}
      <section className="relative bg-slate-900">
        <Carousel
          setApi={setApi}
          opts={{ loop: true, align: "start" }}
          className="w-full"
        >
          <CarouselContent className="-ml-0">
            {HERO_SLIDES.map((slide, index) => (
              <CarouselItem key={index} className="pl-0 basis-full">
                <div className="relative min-h-[min(78vh,36rem)] flex items-center justify-center overflow-hidden">
                  <div
                    className="absolute inset-0 bg-cover bg-center scale-105 motion-safe:transition-transform duration-700"
                    style={{ backgroundImage: `url(${slide.image})` }}
                    role="img"
                    aria-hidden
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-orange-950/88 via-slate-900/55 to-amber-900/25"
                    aria-hidden
                  />
                  <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-white">
                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5 drop-shadow-sm">
                      {slide.title}
                    </h1>
                    <p className="text-lg md:text-xl text-amber-100/95 mb-10 max-w-2xl mx-auto leading-relaxed">
                      {slide.subtitle}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <Link
                        to="/about"
                        className="bg-white text-orange-800 px-8 py-3 rounded-lg hover:bg-orange-50 transition-colors inline-block font-medium shadow-lg shadow-black/20"
                      >
                        Learn more about us
                      </Link>
                      <Link
                        to="/prayer"
                        className="bg-orange-500/90 text-white px-8 py-3 rounded-lg hover:bg-orange-400 transition-colors inline-block font-medium border border-white/20"
                      >
                        Submit a prayer request
                      </Link>
                    </div>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className={`left-3 md:left-6 ${carouselArrowClass}`} />
          <CarouselNext className={`right-3 md:right-6 ${carouselArrowClass}`} />
        </Carousel>
      </section>

      {pageCopy?.content ? <section className="bg-amber-50 py-8"><div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-slate-700">{pageCopy.content}</p></div></section> : null}

      {/* Church history */}
      <section className="bg-stone-50 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="text-sm font-medium uppercase tracking-wide text-orange-700 mb-2">Our story</p>
            <h2 className="text-3xl md:text-4xl text-slate-900">Mulanje Mission CCAP Church</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-lg text-slate-700 leading-relaxed mb-4">
                Mulanje Mission CCAP Church traces its roots to <strong>1891</strong>, when missionary work led by
                Rev. Robert Clement Scott took root at Linje. The original church building, the <strong>Cleland
                Memorial Chapel</strong>, opened in <strong>1899</strong>, and the mission relocated to its present
                site in <strong>1928</strong>. The congregation&apos;s building has since been rebuilt and renovated
                across the generations, continuing to serve the community on the same historic mission site. Rooted in
                the Presbyterian tradition, the church grew through the faithful witness of missionaries, elders, and
                families who made disciples and cared for the wider community.
              </p>
              <p className="text-lg text-slate-700 leading-relaxed">
                Today, the mission continues to proclaim the gospel, strengthen faith, and welcome people from every
                background into a life of prayer, fellowship, and Christ-centred service.
              </p>
            </div>
            <div className="home-image-frame h-[280px] w-full overflow-hidden rounded-2xl border border-orange-100 bg-slate-100 shadow-lg shadow-orange-900/10 sm:h-[320px] lg:h-[360px]">
              <img
                src="/our-story.png"
                alt="Community members standing together at sunset"
                className="home-image-zoom block h-full w-full object-cover object-[center_58%]"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Welcome Message */}
      <section className="bg-white py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="mb-3 text-center text-sm font-medium uppercase tracking-wide text-orange-700">A word of welcome</p>
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.4fr] gap-10 items-center">
            <div className="home-image-frame relative h-[280px] w-full overflow-hidden rounded-2xl shadow-lg shadow-orange-900/10 border border-orange-100 bg-slate-100 order-2 md:order-1 sm:h-[320px] lg:h-[360px]">
              <img
                src={featuredLeader.imageUrl}
                alt={featuredLeader.name || featuredLeader.title}
                className="home-image-zoom absolute inset-0 h-full w-full object-cover object-center"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 text-white">
                <p className="text-2xl font-bold leading-tight tracking-tight">{featuredLeader.name || featuredLeader.title}</p>
                <p className="mt-1 text-base font-medium text-orange-100">{featuredLeader.title}</p>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl md:text-4xl mb-6 text-slate-900">A place to call home</h2>
              <p className="text-lg text-slate-700 mb-4 leading-relaxed">
                Whether you have worshiped with us for years or are stepping into a Presbyterian congregation for the first
                time, you will find teaching grounded in Scripture, reverent worship, and a fellowship that strives to honour
                Christ together in {SITE.city}.
              </p>
              <p className="text-lg text-slate-700 mb-5 leading-relaxed">
                Come as you are, and experience the transforming power of God&apos;s love.
              </p>
              <Link to="/leadership" className="text-orange-700 font-medium hover:text-orange-900 hover:underline underline-offset-2">
                Meet the parish leadership &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Service Times */}
      <section id="service-times" className="bg-orange-50 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="mb-2 text-sm font-medium uppercase tracking-wide text-orange-700">Service times</p>
            <h2 className="mb-2 text-3xl font-semibold text-slate-900">Join us for worship</h2>
            <p className="text-slate-600">Everyone is welcome</p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <article className="flex h-full flex-col rounded-2xl border border-orange-100 bg-white p-8 shadow-sm transition-shadow hover:shadow-md sm:p-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-700"><Calendar className="size-5" aria-hidden /></span>
                <h3 className="text-xl font-semibold text-slate-900">Sunday worship</h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="font-medium text-slate-700">English service</span>
                  <span className="text-right text-slate-700">6:00–8:00 AM</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="font-medium text-slate-700">Chichewa service</span>
                  <span className="text-right text-slate-700">8:00–10:00 AM</span>
                </div>
              </div>
              <p className="mt-auto pt-5 text-sm leading-relaxed text-slate-600">
                Join us at Mulanje Mission CCAP Church, {SITE.city}. Everyone is welcome.
              </p>
            </article>
            <article className="flex h-full flex-col rounded-2xl border border-orange-100 bg-white p-8 shadow-sm transition-shadow hover:shadow-md sm:p-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-700"><BookOpen className="size-5" aria-hidden /></span>
                <h3 className="text-xl font-semibold text-slate-900">Midweek Bible study and prayer</h3>
              </div>
              <p className="text-lg font-medium text-slate-700">{SITE.midweekStudy}</p>
              <p className="mt-2 leading-relaxed text-slate-600">Please check the parish announcements for the next gathering time.</p>
              <Link to="/events" className="mt-auto inline-flex items-center gap-2 pt-6 font-medium text-slate-700 hover:text-slate-950 hover:underline underline-offset-4">
                <Clock3 className="size-4" aria-hidden />
                View the events schedule
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Latest news */}
      <section className="bg-amber-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center justify-center gap-3 mb-8">
              <Megaphone className="size-7 text-orange-700" aria-hidden />
              <h2 className="text-3xl">Latest news</h2>
            </div>
            {news.length > 0 ? <div className="grid gap-6 md:grid-cols-3">{news.map((item) => { const coverUrl = item.mediaUrl || item.imageUrl; return <article key={item.id} className="group relative z-0 aspect-[4/3] overflow-hidden bg-stone-900 shadow-sm border border-orange-100 transition duration-300 ease-out hover:z-10 hover:-translate-y-3 hover:scale-[1.15] hover:shadow-2xl hover:shadow-orange-950/35 motion-reduce:transition-none motion-reduce:hover:transform-none">{coverUrl ? item.mediaType === "video" ? <video src={coverUrl} controls className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[10] motion-reduce:transition-none motion-reduce:group-hover:scale-100" /> : <img src={coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[10] motion-reduce:transition-none motion-reduce:group-hover:scale-100" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <div className="absolute inset-0 bg-orange-950" />}<div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent transition duration-300 group-hover:from-black/80" /><div className="absolute inset-x-0 bottom-0 p-5 text-white"><p className="text-xs uppercase tracking-wide text-amber-200 mb-2">{new Date(item.publishedAt).toLocaleDateString()}</p><h3 className="text-xl font-semibold leading-tight">{item.title}</h3><p className="mt-1 text-xs text-white/75">By {item.authorName || "Parish team"}{item.publishedBy ? ` · Published by ${item.publishedBy}` : ""}</p><Link to={`/news/${item.slug}`} className="mt-3 inline-flex items-center text-sm font-medium text-amber-200 hover:text-white">Read more &rarr;</Link></div></article>; })}</div> : <p className="text-center text-slate-600">Church news will appear here.</p>}
          </div>
        </div>
      </section>

      {/* Plan your visit */}
      <section className="bg-orange-50 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-10">
            <p className="text-sm font-medium uppercase tracking-wide text-orange-700 mb-2">Programme spotlight</p>
            <h2 className="text-3xl md:text-4xl text-slate-900">Changing Lives, One Step at a Time</h2>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
              <div className="relative flex min-h-28 items-end bg-slate-900 bg-cover bg-center px-4 py-3" style={{ backgroundImage: `url(${PAGE_HEADER_IMAGES.ministries})` }}>
                <div className="absolute inset-0 bg-slate-950/55" aria-hidden />
                <div className="relative flex items-center gap-3">
                  <div className="rounded-full bg-orange-100 p-2 text-orange-700">
                    <Users className="size-5" aria-hidden />
                  </div>
                  <p className="text-sm font-semibold uppercase text-white">Disability Empowerment Programme</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5 text-slate-700 sm:p-6">
                <div className="space-y-2">
                  <p>More than a Sunday class — this programme is helping Deaf and visually impaired members in our community build real skills, start small businesses, and gain independence through faith and practical training.</p>
                  <p>From sign-language Bible teaching to savings groups and small business support, members are growing stronger together — spiritually and economically.</p>
                </div>
                {latestProgrammeNews ? <Link to={`/programmes/disability-inclusive-livelihoods/news/${latestProgrammeNews.slug}`} className="mt-4 flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-slate-800 transition-colors hover:bg-orange-100" aria-label={`Read the latest programme news: ${latestProgrammeNews.title}`}><Newspaper className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden /><span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-orange-700">Latest programme news</span><span className="mt-1 block font-semibold">{latestProgrammeNews.title}</span><span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-slate-700">Read the full story <ArrowRight className="size-4" aria-hidden /></span></span></Link> : null}
                {latestProgrammeAnnouncement ? <Link to="/programmes/disability-inclusive-livelihoods#programme-updates" className="mt-4 flex items-start gap-2 border-y border-orange-100 bg-orange-50 px-3 py-2 text-sm text-orange-800 transition-colors hover:bg-orange-100"><Megaphone className="mt-0.5 size-4 shrink-0" aria-hidden /><span><span className="mr-1 font-semibold">Latest announcement</span>{latestProgrammeAnnouncement.title}<ArrowRight className="ml-1 inline size-4" aria-hidden /></span></Link> : null}
                <Link to="/programmes/disability-inclusive-livelihoods" className="mt-auto inline-flex items-center gap-1 border-t border-orange-100 pt-4 text-orange-700 hover:text-orange-900">
                  Meet the Programme <ArrowRight className="size-4" aria-hidden />
                </Link>

              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-orange-100 bg-orange-50 px-4 py-3">
                <div className="rounded-full bg-orange-100 p-2 text-orange-700">
                  <MapPin className="size-5" aria-hidden />
                </div>
                <p className="text-sm font-medium uppercase tracking-wide text-orange-700">Find us</p>
              </div>
              <iframe
                title="Map of Mulanje Mission CCAP Church"
                src={MAP_EMBED}
                className="min-h-[180px] w-full flex-1 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="p-4">
                <p className="text-lg font-semibold text-slate-900">Visit Mulanje Mission CCAP</p>
                <p className="mt-2 text-sm text-slate-600">{SITE.addressLines.join(", ")}</p>
                <a
                  href={MAP_SEARCH}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-sm font-medium text-orange-700 hover:text-orange-900 hover:underline underline-offset-2"
                >
                  Open focused map →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Giving CTA */}
      <section className="bg-white py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-sm font-medium uppercase tracking-wide text-orange-700 mb-3">Give</p>
            <h2 className="text-3xl md:text-4xl text-slate-900 mb-4">Support the mission and ministry of Mulanje CCAP</h2>
            <p className="text-lg text-slate-700 max-w-3xl mx-auto">
              Your generosity helps sustain worship, discipleship, outreach, and care for the people and families we serve.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <article className="rounded-2xl border border-orange-100 bg-orange-50/60 p-6">
              <Building className="mb-4 size-8 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-lg font-semibold text-slate-900">Give during worship</h3>
              <p className="text-sm leading-relaxed text-slate-700">Offerings are received during Sunday worship services.</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{SITE.sundayMorning}</p>
            </article>
            <article className="rounded-2xl border border-orange-100 bg-orange-50/60 p-6">
              <Mail className="mb-4 size-8 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-lg font-semibold text-slate-900">Contact the parish office</h3>
              <p className="mb-4 text-sm leading-relaxed text-slate-700">Contact the office to speak with the treasurer and confirm current giving options.</p>
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 break-all text-sm text-slate-700 underline decoration-orange-300 underline-offset-4 hover:text-slate-950"><Mail className="size-4 shrink-0" aria-hidden />{SITE.email}</a>
              <a href={`tel:${SITE.phoneTel}`} className="mt-3 flex items-center gap-2 text-sm text-slate-700 underline decoration-orange-300 underline-offset-4 hover:text-slate-950"><Phone className="size-4 shrink-0" aria-hidden />{SITE.phoneDisplay}</a>
            </article>
            <article className="rounded-2xl border border-orange-100 bg-orange-50/60 p-6">
              <MapPin className="mb-4 size-8 text-orange-700" aria-hidden />
              <h3 className="mb-2 text-lg font-semibold text-slate-900">Location</h3>
              <address className="not-italic text-sm leading-relaxed text-slate-700">{SITE.addressLines.map((line) => <span key={line} className="block">{line}</span>)}</address>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">Please contact the office to arrange in-person giving outside Sunday services.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/events" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Calendar className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-xl mb-2">Upcoming events</h3>
              <p className="text-slate-600 text-sm">See what&apos;s happening at our church</p>
            </Link>
            <Link to="/gallery" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Images className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-xl mb-2">Gallery</h3>
              <p className="text-slate-600 text-sm">Photos from sermons and parish activities</p>
            </Link>
            <Link to="/institutions/mulanje-mission-hospital" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Hospital className="w-12 h-12 text-orange-700 mb-4" aria-hidden />
              <h3 className="text-xl mb-2">Health</h3>
              <p className="text-slate-600 text-sm">Learn about Mulanje Mission Hospital and its health services</p>
            </Link>
            <Link to="/institutions" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <GraduationCap className="w-12 h-12 text-orange-700 mb-4" aria-hidden />
              <h3 className="text-xl mb-2">Schools</h3>
              <p className="text-slate-600 text-sm">Explore Mulanje Mission&apos;s nursing college, secondary school, and primary school</p>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
