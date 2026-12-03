import { Link, Outlet, useLocation } from "react-router";
import { ChevronDown, Menu, X, Facebook, Youtube, Megaphone, Phone, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { getAnnouncementKeyMessage } from "../lib/announcementSummary";
import { useSiteSettings } from "../site";
import EventAlertButton from "./EventAlertButton";
import ScrollToTop from "./ScrollToTop";

type Announcement = {
  id: string;
  title: string;
  shortMessage: string;
  message: string;
  eventDate?: string | null;
  expiresAt?: string | null;
};

export default function RootLayout() {
  const SITE = useSiteSettings();
  const logoSrc = SITE.logoUrl.startsWith("/") || /^https?:\/\//i.test(SITE.logoUrl)
    ? SITE.logoUrl
    : `${import.meta.env.BASE_URL}${SITE.logoUrl}`;
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementsUnavailable, setAnnouncementsUnavailable] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [institutionsOpen, setInstitutionsOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [ministriesOpen, setMinistriesOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [schoolsOpen, setSchoolsOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const today = new Date().toISOString().slice(0, 10);
  const currentAnnouncements = announcements.filter((announcement) =>
    announcement.title !== "Synod Historical Tour, 23 October" &&
    (!announcement.expiresAt || new Date(announcement.expiresAt).getTime() > Date.now()) &&
    (!announcement.eventDate || announcement.eventDate.slice(0, 10) >= today),
  );

  const closeMenus = () => {
    setMobileMenuOpen(false);
    setInstitutionsOpen(false);
    setUpdatesOpen(false);
    setMinistriesOpen(false);
    setHealthOpen(false);
    setSchoolsOpen(false);
  };

  useEffect(() => {
    window.localStorage.removeItem("ccap-language");
    document.documentElement.lang = "en";
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        closeMenus();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    closeMenus();
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setHeaderScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const loadAnnouncements = () => {
      fetch(apiUrl("/api/public/announcements"))
        .then((response) => response.ok ? response.json() : Promise.reject(new Error(`Announcements request failed (${response.status})`)))
        .then((data: { items: Announcement[] }) => {
          if (active) {
            setAnnouncements(data.items);
            setAnnouncementsUnavailable(false);
          }
        })
        .catch((error: unknown) => {
          console.error("Could not load parish announcements.", error);
          if (active) setAnnouncementsUnavailable(true);
        });
    };
    loadAnnouncements();
    const interval = window.setInterval(loadAnnouncements, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/sermons", label: "Sermons" },
    { path: "/updates", label: "News & Events" },
    { path: "/ministries", label: "Ministries" },
    { path: "/institutions", label: "Institutions" },
  ];

  const updatesLinks = [
    { path: "/events", label: "Events" },
    { path: "/news", label: "News" },
    { path: "/updates", label: "Announcements" },
    { path: "/gallery", label: "Gallery" },
  ] as const;

  const ministryLinks = [
    { path: "/ministries", label: "Ministries" },
    { path: "/programmes", label: "Programmes" },
    { path: "/prayer", label: "Prayer Request" },
  ] as const;

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/about" && location.pathname === "/leadership") return true;
    return location.pathname.startsWith(path);
  };

  const isUpdatesActive = () => updatesLinks.some((link) => isActive(link.path));

  const healthLinks = [
    ["/institutions/mulanje-mission-hospital", "Hospital"],
  ] as const;

  const schoolLinks = [
    ["/institutions/mulanje-mission-nursing-college", "College"],
    ["/institutions/mulanje-mission-secondary-school", "Secondary"],
    ["/institutions/mulanje-mission-primary-school", "Primary"],
  ] as const;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <ScrollToTop />
      <div className="bg-gradient-to-r from-stone-900 via-orange-950 to-stone-900 text-amber-50/95 text-xs sm:text-sm border-b border-orange-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-x-10">
          {SITE.social.facebook || SITE.social.youtube ? <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-white">Let&apos;s connect through social media</span>
            <span className="hidden sm:inline text-slate-500" aria-hidden>
              |
            </span>
            <div className="flex items-center gap-2">
              {SITE.social.facebook ? <a
                href={SITE.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-200 hover:text-white transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="size-4" />
              </a> : null}
              {SITE.social.youtube ? <a
                href={SITE.social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-200 hover:text-white transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="size-4" />
              </a> : null}
            </div>
          </div> : null}
          <div className="flex min-w-0 items-center border-y border-orange-200/15 py-2 lg:flex-[2] lg:border-y-0 lg:px-2">
            <Megaphone className="mr-4 size-5 shrink-0 text-amber-300 sm:mr-5 sm:size-6" aria-hidden />
            <div className="announcement-ticker min-w-0 flex-1 overflow-hidden" role="region" aria-label="Parish announcements">
              {currentAnnouncements.length > 0 ? (
                <div className="announcement-ticker-track flex w-max items-center">
                  {[0, 1].map((copy) => (
                    <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                      {currentAnnouncements.map((announcement) => {
                        const summary = announcement.shortMessage === "consider supporting its work if you are able."
                          ? "Please consider supporting Mulanje Mission Hospital's work."
                          : announcement.shortMessage || getAnnouncementKeyMessage(announcement.message, announcement.title);
                        return (
                          <Link
                            key={`${copy}-${announcement.id}`}
                            to={`/updates#announcement-${announcement.id}`}
                            tabIndex={copy === 1 ? -1 : undefined}
                            aria-label={`Read announcement: ${announcement.title}${summary ? `. ${summary}` : ""}`}
                            className="inline-flex items-center gap-6 px-14 py-2 text-base text-amber-50 hover:text-amber-200 sm:gap-8 sm:px-16 sm:text-lg"
                          >
                            <span className="font-bold tracking-wide [word-spacing:0.2em]">{announcement.title}</span>
                            {summary ? <span className="font-medium tracking-wider text-amber-100/90 [word-spacing:0.3em]">{summary}</span> : null}
                            <span className="shrink-0 text-sm font-semibold text-amber-200 underline underline-offset-2">Read more</span>
                            <span className="text-amber-300/70" aria-hidden>•</span>
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="truncate py-2 text-base font-medium tracking-wider text-amber-100/90 [word-spacing:0.3em] sm:text-lg" role={announcementsUnavailable ? "status" : undefined}>
                  {announcementsUnavailable ? "Announcements are temporarily unavailable." : "No announcements."}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
            <span className="text-slate-500 uppercase tracking-wide text-[10px] sm:text-xs">Contact</span>
            <a href={`mailto:${SITE.email}`} className="hover:text-white underline-offset-2 hover:underline">
              {SITE.email}
            </a>
            <a href={`tel:${SITE.phoneTel}`} className="hover:text-white whitespace-nowrap">
              {SITE.phoneDisplay}
            </a>
          </div>
        </div>
      </div>

      {/* Header */}
      <header ref={headerRef} className={`sticky top-0 z-50 border-b border-orange-100/80 bg-white/95 backdrop-blur-sm transition-shadow ${headerScrolled ? "shadow-md shadow-orange-900/10" : "shadow-sm shadow-orange-900/5"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-[64px] items-center justify-between py-2">
            {/* Logo */}
            <Link to="/" className="flex min-w-0 max-w-full items-center gap-3 sm:gap-4">
              <img
                src={logoSrc}
                alt="Church of Central Africa Presbyterian emblem"
                className="size-14 shrink-0 rounded-full object-contain sm:size-16 lg:size-[72px]"
                width={72}
                height={72}
              />
              <div className="min-w-0 flex max-w-[calc(100vw-7rem)] flex-col gap-1 sm:max-w-[18rem] sm:gap-1.5 lg:max-w-[22rem]">
                <span className="text-base font-bold leading-tight tracking-tight text-slate-800 sm:text-xl lg:text-2xl">
                  Mulanje Mission
                </span>
                <span className="text-[10px] font-medium leading-snug tracking-[0.06em] text-slate-500 sm:text-xs lg:text-[13px]">
                  Church of Central Africa Presbyterian
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              <nav aria-label="Main" className="flex items-center gap-0 text-base xl:gap-1 xl:text-lg">
                {navLinks.map((link) => (
                  link.path === "/updates" ? (
                    <div key={link.path} className="relative" onMouseEnter={() => setUpdatesOpen(true)} onMouseLeave={() => setUpdatesOpen(false)}>
                      <button type="button" aria-expanded={updatesOpen} onClick={() => setUpdatesOpen((value) => !value)} className={`relative inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 xl:px-3 ${isUpdatesActive() ? "border-orange-600 text-orange-700" : "border-transparent text-slate-700 hover:text-orange-700"}`}>
                        {link.label}<ChevronDown className="size-5" aria-hidden />
                      </button>
                      {updatesOpen ? <div className="absolute left-0 top-full z-50 w-56 rounded-md border border-orange-100 bg-white p-2 shadow-lg">
                        {updatesLinks.map(({ path, label }) => (
                          <Link key={path} to={path} onClick={() => setUpdatesOpen(false)} aria-current={isActive(path) ? "page" : undefined} className={`block rounded px-3 py-2 text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>
                            {label}
                          </Link>
                        ))}
                      </div> : null}
                    </div>
                  ) : link.path === "/ministries" ? (
                    <div key={link.path} className="relative" onMouseEnter={() => setMinistriesOpen(true)} onMouseLeave={() => setMinistriesOpen(false)}>
                      <button type="button" aria-expanded={ministriesOpen} onClick={() => setMinistriesOpen((value) => !value)} className={`relative inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 xl:px-3 ${isActive(link.path) || isActive("/programmes") || isActive("/prayer") ? "border-orange-600 text-orange-700" : "border-transparent text-slate-700 hover:text-orange-700"}`}>
                        {link.label}<ChevronDown className="size-5" aria-hidden />
                      </button>
                      {ministriesOpen ? <div className="absolute left-0 top-full z-50 w-48 rounded-md border border-orange-100 bg-white p-2 shadow-lg">
                        {ministryLinks.map(({ path, label }) => (
                          <Link key={path} to={path} onClick={() => setMinistriesOpen(false)} aria-current={isActive(path) ? "page" : undefined} className={`block rounded px-3 py-2 text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>
                            {label}
                          </Link>
                        ))}
                      </div> : null}
                    </div>
                  ) : link.path === "/institutions" ? (
                    <div key={link.path} className="relative" onMouseEnter={() => setInstitutionsOpen(true)} onMouseLeave={() => { setInstitutionsOpen(false); setHealthOpen(false); setSchoolsOpen(false); }}>
                      <button type="button" aria-expanded={institutionsOpen} onClick={() => setInstitutionsOpen((value) => !value)} className={`relative inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 xl:px-3 ${isActive(link.path) ? "border-orange-600 text-orange-700" : "border-transparent text-slate-700 hover:text-orange-700"}`}>
                        {link.label}<ChevronDown className="size-5" aria-hidden />
                      </button>
                      {institutionsOpen ? <div className="absolute left-0 top-full z-50 w-72 rounded-md border border-orange-100 bg-white p-2 shadow-lg">
                        <div className="relative" onMouseEnter={() => setHealthOpen(true)} onMouseLeave={() => setHealthOpen(false)}>
                          <button type="button" aria-expanded={healthOpen} onClick={() => setHealthOpen((value) => !value)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">Health<ChevronDown className="size-4" aria-hidden /></button>
                          {healthOpen ? <div className="absolute right-full top-0 w-72 rounded-md border border-orange-100 bg-white p-2 shadow-lg">{healthLinks.map(([path, label]) => <Link key={path} to={path} aria-current={isActive(path) ? "page" : undefined} className={`block rounded px-3 py-2 text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>)}</div> : null}
                        </div>
                        <div className="relative mt-2" onMouseEnter={() => setSchoolsOpen(true)} onMouseLeave={() => setSchoolsOpen(false)}>
                          <button type="button" aria-expanded={schoolsOpen} onClick={() => setSchoolsOpen((value) => !value)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">Schools<ChevronDown className="size-4" aria-hidden /></button>
                          {schoolsOpen ? <div className="absolute right-full top-0 w-72 rounded-md border border-orange-100 bg-white p-2 shadow-lg">{schoolLinks.map(([path, label]) => <Link key={path} to={path} aria-current={isActive(path) ? "page" : undefined} className={`block rounded px-3 py-2 text-slate-700 hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>)}</div> : null}
                        </div>
                      </div> : null}
                    </div>
                  ) : <Link key={link.path} to={link.path} aria-current={isActive(link.path) ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-2 py-2 text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 xl:px-3 xl:text-lg ${isActive(link.path) ? "border-orange-600 text-orange-700" : "border-transparent text-slate-700 hover:text-orange-700"}`}>{link.label}</Link>
                ))}
              </nav>
              <Link to="/contact" aria-current={isActive("/contact") ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-2 py-2 text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 xl:px-3 xl:text-lg ${isActive("/contact") ? "border-orange-600 text-orange-700" : "border-transparent text-slate-700 hover:text-orange-700"}`}>
                Contact
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              aria-label={mobileMenuOpen ? "Close main menu" : "Open main menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="main-mobile-navigation"
              className="lg:hidden rounded-md p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav id="main-mobile-navigation" aria-label="Main" className="lg:hidden border-t py-4">
              {navLinks.map((link) => (
                link.path === "/updates" ? (
                  <div key={link.path} className="px-4 py-2">
                    <button type="button" aria-expanded={updatesOpen} onClick={() => setUpdatesOpen((value) => !value)} className="flex w-full items-center justify-between rounded-md py-3 text-left text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
                      News & Events <ChevronDown className="size-6 shrink-0" aria-hidden />
                    </button>
                    {updatesOpen ? <div className="pl-4">
                      {updatesLinks.map(({ path, label }) => (
                        <Link key={path} to={path} onClick={closeMenus} aria-current={isActive(path) ? "page" : undefined} className={`block py-2 text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>
                      ))}
                    </div> : null}
                  </div>
                ) : link.path === "/ministries" ? (
                  <div key={link.path} className="px-4 py-2">
                    <button type="button" aria-expanded={ministriesOpen} onClick={() => setMinistriesOpen((value) => !value)} className="flex w-full items-center justify-between rounded-md py-3 text-left text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
                      Ministries <ChevronDown className="size-6 shrink-0" aria-hidden />
                    </button>
                    {ministriesOpen ? <div className="pl-4">
                      {ministryLinks.map(({ path, label }) => (
                        <Link key={path} to={path} onClick={closeMenus} aria-current={isActive(path) ? "page" : undefined} className={`block py-2 text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>
                      ))}
                    </div> : null}
                  </div>
                ) : link.path === "/institutions" ? (
                  <div key={link.path} className="px-4 py-2">
                    <button type="button" aria-expanded={institutionsOpen} onClick={() => setInstitutionsOpen((value) => !value)} className="flex w-full items-center justify-between rounded-md py-3 text-left text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">Institutions <ChevronDown className="size-6 shrink-0" aria-hidden /></button>
                    {institutionsOpen ? <div className="pl-4"><div className="relative"><button type="button" aria-expanded={healthOpen} onClick={() => setHealthOpen((value) => !value)} className="flex w-full items-center justify-between py-3 text-left text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">Health <ChevronDown className="size-6 shrink-0" aria-hidden /></button>{healthOpen ? <div className="pl-4">{healthLinks.map(([path, label]) => <Link key={path} to={path} onClick={closeMenus} aria-current={isActive(path) ? "page" : undefined} className={`block py-2 text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>)}</div> : null}</div><div className="relative mt-2"><button type="button" aria-expanded={schoolsOpen} onClick={() => setSchoolsOpen((value) => !value)} className="flex w-full items-center justify-between py-3 text-left text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">Schools <ChevronDown className="size-6 shrink-0" aria-hidden /></button>{schoolsOpen ? <div className="pl-4">{schoolLinks.map(([path, label]) => <Link key={path} to={path} onClick={closeMenus} aria-current={isActive(path) ? "page" : undefined} className={`block py-2 text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive(path) ? "font-medium text-orange-700" : ""}`}>{label}</Link>)}</div> : null}</div></div> : null}
                  </div>
                ) : (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={closeMenus}
                    aria-current={isActive(link.path) ? "page" : undefined}
                    className={`mx-4 block rounded-md px-3 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${
                      isActive(link.path)
                        ? "font-medium text-orange-700"
                        : "text-slate-700 hover:text-orange-700"
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              ))}
              <Link to="/contact" onClick={closeMenus} aria-current={isActive("/contact") ? "page" : undefined} className={`mx-4 mt-2 block rounded-md px-3 py-2 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 ${isActive("/contact") ? "text-orange-700" : "text-slate-700 hover:text-orange-700"}`}>
                Contact
              </Link>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-0 border-t border-orange-900/30 bg-[#451707] text-amber-50/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-4">{SITE.shortName}</h3>
              <p className="text-amber-200/75 text-sm">{SITE.tagline}</p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Service times</h3>
              <p className="text-amber-200/75 text-sm">
                Sunday: {SITE.sundayMorning}
              </p>
              <p className="text-amber-200/75 text-sm">{SITE.midweekStudy}</p>
              <Link to="/events" className="mt-2 inline-flex text-sm text-amber-300 hover:text-white hover:underline underline-offset-2">
                See this week's schedule
              </Link>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Contact</h3>
              {SITE.addressLines.some((line) => /\[[^\]]+\]/.test(line)) ? null : SITE.addressLines.map((line) => (
                <p key={line} className="text-amber-200/75 text-sm">
                  {line}
                </p>
              ))}
              <a href={`tel:${SITE.phoneTel}`} className="mt-2 block text-sm text-amber-200/75 hover:text-white">
                <Phone className="mr-2 inline size-4" aria-hidden />
                {SITE.phoneDisplay}
              </a>
              <a href={`mailto:${SITE.email}`} className="mt-1 block break-all text-sm text-amber-200/75 hover:text-white">
                <Mail className="mr-2 inline size-4" aria-hidden />
                {SITE.email}
              </a>
              <p className="mt-2 text-sm text-amber-200/75">Office hours: Monday–Friday, 8:00 AM–4:00 PM</p>
              <Link to="/contact" className="mt-1 inline-flex text-sm text-amber-300 hover:text-white hover:underline underline-offset-2">
                Contact the parish office
              </Link>
            </div>
          </div>
          <div className="border-t border-orange-900/40 mt-8 pt-8 text-center text-amber-200/70 text-sm space-y-2">
            <p>
              &copy; {new Date().getFullYear()} {SITE.shortName}. All rights reserved.
            </p>
            <p>
              Built by <span className="font-semibold text-amber-100">Jon-Dzi</span>
            </p>
          </div>
        </div>
      </footer>
      {location.pathname.replace(/\/+$/, "") !== "/events" ? <EventAlertButton /> : null}
    </div>
  );
}
