import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Accessibility, ArrowRight, BookOpen, Building, Calendar, Clock3, Mail, Phone, Users, Images, MapPin, Hospital, GraduationCap } from "lucide-react";
import { SITE, useSiteSettings } from "../site";
import { formatLeaderName, isModeratorRole, type LeadershipRole } from "../data/leadership";
import { getDailyVerse } from "../data/dailyVerses";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import ProgrammeSpotlights from "../components/ProgrammeSpotlights";
import MediaImage from "../components/MediaImage";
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
    title: "Welcome to Mulanje Mission CCAP",
    subtitle: SITE.tagline,
    image: {
      src: "/mulanje-rainbow-hero-768.jpg",
      webpSrcSet: "/mulanje-rainbow-hero-768.webp 768w, /mulanje-rainbow-hero-1254.webp 1254w",
      fallbackSrcSet: "/mulanje-rainbow-hero-768.jpg 768w, /mulanje-rainbow-hero-1254.jpg 1254w",
    },
  },
  {
    title: "Word, sacrament, and faithful witness",
    subtitle: `Gathering as part of the Church of Central Africa Presbyterian in ${SITE.city}.`,
    image: {
      src: "/hero-worship-768.jpg",
      webpSrcSet: "/hero-worship-768.webp 768w, /hero-worship-1037.webp 1037w",
      fallbackSrcSet: "/hero-worship-768.jpg 768w, /hero-worship-1037.jpg 1037w",
    },
  },
  {
    title: "A community rooted in Christ",
    subtitle: "Join us for Lord's Day worship, prayer, and service alongside neighbours and families.",
    image: {
      src: "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1600&h=900&q=70",
    },
  },
] as const;

const carouselArrowClass =
  "border-white/40 bg-black/25 text-white hover:bg-black/40 hover:text-white disabled:opacity-30 -translate-y-1/2 top-1/2";
const SECTION_EYEBROW_CLASS = "eyebrow";

type InlineNewsMedia = { url: string; mediaType: "image" | "video"; caption: string };
type NewsItem = { id: string; title: string; slug: string; authorName: string; excerpt: string; content: string; imageUrl: string; imageAlt: string; mediaType: "" | "image" | "video"; mediaUrl: string; inlineMedia: string; publishedAt: string };
type FeaturedLeader = LeadershipRole & { name: string };
function parseInlineNewsMedia(value: string): InlineNewsMedia[] {
  try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed as InlineNewsMedia[] : []; } catch { return []; }
}

export default function Home() {
  const SITE = useSiteSettings();
  const [api, setApi] = useState<CarouselApi>();
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsStatus, setNewsStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [featuredLeader, setFeaturedLeader] = useState<FeaturedLeader | null>(null);
  const [leadershipUnavailable, setLeadershipUnavailable] = useState(false);
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = window.setTimeout(
      () => setToday(new Date()),
      nextMidnight.getTime() - now.getTime(),
    );
    return () => window.clearTimeout(timer);
  }, [today]);

  const dailyVerse = getDailyVerse(today);
  const chronologicalNews = [...news].sort(
    (first, second) => new Date(second.publishedAt).getTime() - new Date(first.publishedAt).getTime(),
  );

  useEffect(() => {
    if (!api) return;
    const updateActiveSlide = () => setActiveHeroIndex(api.selectedScrollSnap());
    updateActiveSlide();
    api.on("select", updateActiveSlide);
    return () => {
      api.off("select", updateActiveSlide);
    };
  }, [api]);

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
      .then((data: { items: NewsItem[] }) => {
        setNews(data.items);
        setNewsStatus("ready");
      })
      .catch(() => setNewsStatus("unavailable"));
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
      .then((data: { items: FeaturedLeader[] }) => {
        if (!Array.isArray(data.items)) throw new Error("Invalid leadership response");
        const moderator = data.items.find((person) => isModeratorRole(person) && Boolean(person.imageUrl))
          ?? data.items.find(isModeratorRole);
        setFeaturedLeader(moderator ?? null);
      })
      .catch(() => setLeadershipUnavailable(true));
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
                  {(index === activeHeroIndex || index === (activeHeroIndex + 1) % HERO_SLIDES.length) && (
                    <picture className="absolute inset-0" aria-hidden="true">
                      {"webpSrcSet" in slide.image && (
                        <source type="image/webp" srcSet={slide.image.webpSrcSet} sizes="100vw" />
                      )}
                      <img
                        src={slide.image.src}
                        srcSet={"fallbackSrcSet" in slide.image ? slide.image.fallbackSrcSet : undefined}
                        sizes="100vw"
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover object-center scale-105 motion-safe:transition-transform duration-700"
                        loading={index === activeHeroIndex ? "eager" : "lazy"}
                        fetchPriority={index === activeHeroIndex ? "high" : "auto"}
                        decoding="async"
                      />
                    </picture>
                  )}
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
                        to="/prayer"
                        className="bg-orange-500/90 text-white px-8 py-3 rounded-lg hover:bg-orange-400 transition-colors inline-block font-medium border border-white/20 shadow-lg shadow-black/20"
                      >
                        Submit a prayer request
                      </Link>
                      <Link
                        to="/about"
                        className="bg-white text-orange-800 px-8 py-3 rounded-lg hover:bg-orange-50 transition-colors inline-block font-medium shadow-lg shadow-black/20"
                      >
                        Learn more about us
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

      {pageCopy?.content ? <section className="bg-[#FFF7ED] py-8"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-[#4b5563]">{pageCopy.content}</p></div></section> : null}

      {/* Church history */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className={`${SECTION_EYEBROW_CLASS} mb-2`}>Our story</p>
            <h2 className="text-3xl md:text-4xl text-slate-900">Over 130 years of witness</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="flex flex-col justify-center md:min-h-[320px] lg:min-h-[360px]">
              <p className="text-lg text-[#4b5563] leading-relaxed mb-4">
                Mulanje Mission CCAP traces its roots to <strong>1891</strong>, when missionary work led by
                Rev Robert Clement Scott took root at Linje. The original church building, the <strong>Cleland
                Memorial Chapel</strong>, opened in <strong>1899</strong>, and the mission relocated to its present
                site in <strong>1928</strong>.
              </p>
              <p className="text-lg text-[#4b5563] leading-relaxed">
                Rebuilt and renovated over generations, the church continues its Presbyterian witness through worship,
                discipleship, and care for the wider community.
              </p>
            </div>
            <div className="home-image-frame h-[280px] w-full overflow-hidden rounded-2xl border border-orange-100 bg-slate-100 shadow-lg shadow-orange-900/10 sm:h-[320px] lg:h-[360px]">
              <img
                src="/our-story-1280.jpg"
                alt="Community members standing together at sunset"
                className="home-image-zoom block h-full w-full object-cover object-[center_58%]"
                loading="lazy"
                decoding="async"
                width={1280}
                height={719}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Welcome Message */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className={`${SECTION_EYEBROW_CLASS} mb-3 text-center`}>A word of welcome</p>
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.4fr] gap-10 items-center">
            <div className="home-image-frame relative h-[280px] w-full overflow-hidden rounded-2xl shadow-lg shadow-orange-900/10 border border-orange-100 bg-slate-100 order-2 md:order-1 sm:h-[320px] lg:h-[360px]">
              {featuredLeader?.imageUrl
                ? <MediaImage src={featuredLeader.imageUrl} alt={featuredLeader.name || featuredLeader.title} sizes="(max-width: 768px) 100vw, 45vw" className="home-image-zoom absolute inset-0 h-full w-full object-cover object-center" />
                : <div className="absolute inset-0 flex items-center justify-center bg-orange-100 text-orange-800"><Users className="size-20" aria-hidden /></div>}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 text-white">
                <div className="rounded-lg bg-black/25 px-3 py-2 backdrop-blur-[1px]">
                  {featuredLeader ? <>
                    <p className="text-2xl font-bold leading-tight tracking-tight">{featuredLeader.name ? formatLeaderName(featuredLeader.name, featuredLeader.title, featuredLeader.position) : featuredLeader.title}</p>
                    <p className="mt-1 text-base font-medium text-orange-100">{featuredLeader.title}</p>
                  </> : <p role={leadershipUnavailable ? "alert" : "status"} className="text-sm">{leadershipUnavailable ? "Leadership information is temporarily unavailable." : "No moderator profile is available."}</p>}
                </div>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl md:text-4xl mb-6 text-slate-900">A place to call home</h2>
              <p className="text-lg text-[#4b5563] mb-4 leading-relaxed">
                Whether you have worshiped with us for years or are stepping into a Presbyterian congregation for the first
                time, you will find teaching grounded in Scripture, reverent worship, and a fellowship that strives to honour
                Christ together in {SITE.city}.
              </p>
              <p className="text-lg text-[#4b5563] mb-5 leading-relaxed">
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
      <section id="service-times" className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className={`${SECTION_EYEBROW_CLASS} mb-2`}>Service times</p>
            <h2 className="mb-2 text-3xl font-semibold text-slate-900">Join us for worship</h2>
            <p className="text-[#4b5563]">Everyone is welcome</p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
            <article className="relative flex h-full flex-col overflow-hidden rounded-[14px] border border-[#f1e4d3] bg-white p-8 shadow-[0_2px_8px_rgba(120,53,15,0.06)] transition-transform duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#c2410c] before:content-[''] hover:-translate-y-[3px] hover:shadow-[0_10px_24px_rgba(120,53,15,0.12)] sm:p-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-[#fff1e0] text-[#c2410c]"><Calendar className="size-5" aria-hidden /></span>
                <h3 className="text-xl font-semibold text-slate-900">Sunday worship</h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="font-medium text-[#4b5563]">English service</span>
                  <span className="text-right font-bold text-slate-900">6:00–8:00 AM</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
                  <span className="font-medium text-[#4b5563]">Chichewa service</span>
                  <span className="text-right font-bold text-slate-900">8:00–10:00 AM</span>
                </div>
              </div>
              <p className="mt-auto pt-5 text-[15px] leading-relaxed text-[#4b5563]">
                Join us at Mulanje Mission CCAP, {SITE.city}.
              </p>
            </article>
            <article className="relative flex h-full flex-col overflow-hidden rounded-[14px] border border-[#f1e4d3] bg-white p-8 shadow-[0_2px_8px_rgba(120,53,15,0.06)] transition-transform duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#c2410c] before:content-[''] hover:-translate-y-[3px] hover:shadow-[0_10px_24px_rgba(120,53,15,0.12)] sm:p-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-[#fff1e0] text-[#c2410c]"><BookOpen className="size-5" aria-hidden /></span>
                <h3 className="text-xl font-semibold text-slate-900">Midweek Bible study</h3>
              </div>
              <p className="text-lg font-medium text-[#4b5563]">{SITE.midweekStudy}</p>
              <Link to="/events" className="mt-5 inline-flex items-center gap-2 font-medium text-slate-700 hover:text-slate-950 hover:underline underline-offset-4">
                <Clock3 className="size-4" aria-hidden />
                View events schedule
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </article>
            <article className="relative flex h-full flex-col overflow-hidden rounded-[14px] border border-[#f1e4d3] bg-white p-8 shadow-[0_2px_8px_rgba(120,53,15,0.06)] transition-transform duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#c2410c] before:content-[''] hover:-translate-y-[3px] hover:shadow-[0_10px_24px_rgba(120,53,15,0.12)] sm:p-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-[#fff1e0] text-[#c2410c]"><BookOpen className="size-5" aria-hidden /></span>
                <h3 className="text-xl font-semibold text-slate-900">Daily Bible verse</h3>
              </div>
              <p className="mb-3 text-[15px] text-[#4b5563]">
                {today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
              </p>
              <blockquote className="text-[19px] italic leading-relaxed text-[#4b5563]">
                &ldquo;{dailyVerse.text}&rdquo;
              </blockquote>
              <p className="mt-auto pt-5 font-semibold text-[#c2410c]">{dailyVerse.reference}</p>
            </article>
          </div>
        </div>
      </section>

      {/* Latest news */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
            <div className="mb-8 text-center">
              <p className={`${SECTION_EYEBROW_CLASS} mb-2`}>News</p>
              <div className="flex items-center justify-center gap-3">
                <h2 className="text-3xl">Latest news</h2>
              </div>
            </div>
            {news.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-3">
                {chronologicalNews.map((item) => {
                  const coverUrl = item.mediaUrl || item.imageUrl;
                  const publishedDate = new Intl.DateTimeFormat("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(item.publishedAt));

                  return (
                    <article key={item.id} className="group relative z-0 aspect-[4/3] overflow-hidden border border-orange-100 bg-stone-900 shadow-sm transition duration-300 ease-out hover:z-10 hover:-translate-y-3 hover:scale-[1.15] hover:shadow-2xl hover:shadow-orange-950/35 motion-reduce:transition-none motion-reduce:hover:transform-none">
                      {coverUrl
                        ? item.mediaType === "video"
                          ? <video src={coverUrl} poster={item.imageUrl || undefined} controls preload="none" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[10] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                          : <MediaImage src={coverUrl} alt={item.imageAlt || item.title} sizes="(max-width: 640px) 100vw, 33vw" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[10] motion-reduce:transition-none motion-reduce:group-hover:scale-100" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        : <div className="absolute inset-0 bg-orange-950" />}
                      <div className="absolute inset-0 bg-black/55" />
                      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                        <span className="mb-2 inline-flex rounded bg-black/60 px-2 py-1 text-xs font-medium text-amber-100 ring-1 ring-white/25">
                          {publishedDate}
                        </span>
                        <h3 className="text-xl font-semibold leading-tight drop-shadow-sm">{item.title}</h3>
                        <p className="mt-2 text-sm text-white/90">By {item.authorName ? formatLeaderName(item.authorName) : "Parish team"}</p>
                        <Link to={`/news/${item.slug}`} className="mt-3 inline-flex items-center text-sm font-medium text-amber-200 hover:text-white">Read more &rarr;</Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : <p role={newsStatus === "unavailable" ? "alert" : "status"} className="text-center text-[#4b5563]">{newsStatus === "loading" ? "Loading news..." : newsStatus === "unavailable" ? "News is temporarily unavailable." : "There are no news records to display."}</p>}
          </div>
        </div>
      </section>

      {/* Plan your visit */}
      <section className="bg-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-10">
            <p className={`${SECTION_EYEBROW_CLASS} mb-2`}>Programme spotlight</p>
            <h2 className="text-3xl md:text-4xl text-slate-900">Changing lives, one step at a time</h2>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            <ProgrammeSpotlights />
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-orange-100 bg-orange-50 px-4 py-3">
                <div className="rounded-full bg-orange-100 p-2 text-orange-700">
                  <MapPin className="size-5" aria-hidden />
                </div>
                <p className={SECTION_EYEBROW_CLASS}>Find us</p>
              </div>
              <iframe
                title="Map of Mulanje Mission CCAP"
                src={MAP_EMBED}
                className="min-h-[200px] w-full flex-1 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="p-4">
                <p className="text-lg font-semibold text-slate-900">Visit Mulanje Mission CCAP</p>
                <p className="mt-2 text-[15px] text-[#4b5563]">{SITE.addressLines.join(", ")}</p>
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
      <section className="bg-[#FFF7ED] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className={`${SECTION_EYEBROW_CLASS} mb-3`}>Give</p>
            <h2 className="text-3xl md:text-4xl text-slate-900 mb-4">Support the mission and ministry of Mulanje Mission CCAP</h2>
            <p className="text-lg text-[#4b5563] max-w-3xl mx-auto">
              Your generosity helps sustain worship, discipleship, outreach, and care for the people and families we serve.
            </p>
          </div>
          <div className="rounded-2xl border border-orange-200 bg-white p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <Building className="mt-1 size-8 shrink-0 text-orange-700" aria-hidden />
              <div className="min-w-0">
                <h3 className="mb-2 text-lg font-semibold text-slate-900">Give during worship and beyond</h3>
                <p className="text-[15px] leading-relaxed text-[#4b5563]">Offerings are received during Sunday worship. For other ways to give, contact the parish office to speak with the treasurer and confirm current bank or mobile money details.</p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-6">
                  <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 break-all text-[15px] text-[#4b5563] underline decoration-orange-300 underline-offset-4 hover:text-slate-950"><Mail className="size-4 shrink-0" aria-hidden />{SITE.email}</a>
                  <a href={`tel:${SITE.phoneTel}`} className="flex items-center gap-2 text-[15px] text-[#4b5563] underline decoration-orange-300 underline-offset-4 hover:text-slate-950"><Phone className="size-4 shrink-0" aria-hidden />{SITE.phoneDisplay}</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className={`${SECTION_EYEBROW_CLASS} mb-2`}>Explore</p>
            <h2 className="text-3xl font-semibold text-slate-900">Explore more</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/events" className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <Calendar className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-xl mb-2">Upcoming events</h3>
              <p className="text-[15px] text-[#4b5563]">See what&apos;s happening at our church</p>
              <span className="mt-auto inline-flex pt-4 text-orange-700" aria-hidden><ArrowRight className="size-4" /></span>
            </Link>
            <Link to="/gallery" className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <Images className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-xl mb-2">Gallery</h3>
              <p className="text-[15px] text-[#4b5563]">Photos from sermons and parish activities</p>
              <span className="mt-auto inline-flex pt-4 text-orange-700" aria-hidden><ArrowRight className="size-4" /></span>
            </Link>
            <Link to="/institutions/mulanje-mission-hospital" className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <Hospital className="w-12 h-12 text-orange-700 mb-4" aria-hidden />
              <h3 className="text-xl mb-2">Health</h3>
              <p className="text-[15px] text-[#4b5563]">Learn about Mulanje Mission Hospital and its health services</p>
              <span className="mt-auto inline-flex pt-4 text-orange-700" aria-hidden><ArrowRight className="size-4" /></span>
            </Link>
            <Link to="/institutions" className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <GraduationCap className="w-12 h-12 text-orange-700 mb-4" aria-hidden />
              <h3 className="text-xl mb-2">Schools</h3>
              <p className="text-[15px] text-[#4b5563]">Explore Mulanje Mission&apos;s nursing college, secondary school, and primary school</p>
              <span className="mt-auto inline-flex pt-4 text-orange-700" aria-hidden><ArrowRight className="size-4" /></span>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
