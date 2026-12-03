import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { useSiteSettings } from "../site";
import { getDailyVerse } from "../data/dailyVerses";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function AdminLogin() {
  const SITE = useSiteSettings();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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

  const verse = getDailyVerse(today);

  useEffect(() => {
    const previousTitle = document.title;
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const previousFaviconHref = favicon?.getAttribute("href") ?? null;
    const previousFaviconType = favicon?.getAttribute("type") ?? null;
    const robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previousRobotsContent = robotsMeta?.getAttribute("content") ?? null;
    const pageFavicon = favicon ?? document.createElement("link");
    const pageRobotsMeta = robotsMeta ?? document.createElement("meta");

    document.title = "Admin Sign-in | Mulanje Mission";
    pageFavicon.rel = "icon";
    pageFavicon.href = `${import.meta.env.BASE_URL}mulanje-mission-hospital-logo.jpg`;
    pageFavicon.type = "image/jpeg";
    if (!favicon) document.head.appendChild(pageFavicon);
    pageRobotsMeta.name = "robots";
    pageRobotsMeta.content = "noindex, nofollow";
    if (!robotsMeta) document.head.appendChild(pageRobotsMeta);

    return () => {
      document.title = previousTitle;
      if (favicon) {
        if (previousFaviconHref === null) favicon.removeAttribute("href");
        else favicon.setAttribute("href", previousFaviconHref);
        if (previousFaviconType === null) favicon.removeAttribute("type");
        else favicon.setAttribute("type", previousFaviconType);
      } else {
        pageFavicon.remove();
      }
      if (robotsMeta) {
        if (previousRobotsContent === null) robotsMeta.removeAttribute("content");
        else robotsMeta.setAttribute("content", previousRobotsContent);
      } else {
        pageRobotsMeta.remove();
      }
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const r = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) {
        setError(
          r.status === 401
            ? "Incorrect email or password."
            : data.error ?? "Sign-in failed. Please try again.",
        );
        return;
      }
      navigate("/admin", { replace: true });
    } catch {
      setError("Network error — is the API running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-5xl">
        <div className="grid overflow-hidden rounded-3xl border border-orange-700/50 bg-stone-950 shadow-2xl shadow-black/40 md:grid-cols-[0.95fr_1.05fr]">
          <section className="flex flex-col justify-between gap-8 border-b border-orange-800/50 bg-gradient-to-br from-stone-900 via-stone-900 to-orange-950 p-6 sm:p-8 lg:p-10 md:border-b-0 md:border-r">
            <div className="flex items-center gap-4">
              <img
                src={`${import.meta.env.BASE_URL}mulanje-mission-hospital-logo.jpg`}
                alt="Church of Central Africa Presbyterian emblem"
                className="size-14 shrink-0 rounded-full object-contain sm:size-16"
                width={64}
                height={64}
              />
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight tracking-tight text-white sm:text-xl">
                  Mulanje Mission
                </p>
                <p className="mt-1 text-xs leading-snug text-amber-100/70 sm:text-sm">
                  {SITE.legalName}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">
                A word for today
              </p>
              <blockquote className="text-xl font-medium leading-relaxed text-amber-50 sm:text-2xl">
                “{verse.text}”
              </blockquote>
              <p className="mt-4 text-sm font-semibold text-orange-300">{verse.reference}</p>
            </div>
          </section>
          <section className="flex flex-col justify-center p-6 sm:p-8 lg:p-12">
            <div className="mb-8">
              <h1 className="mb-2 text-3xl font-semibold text-white">Admin sign-in</h1>
              <p className="text-sm text-amber-100">Sign in to manage the website.</p>
            </div>
            <form onSubmit={onSubmit} className="space-y-5">
              {error ? (
                <p role="alert" className="rounded-md border border-red-500/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                  {error}
                </p>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-amber-100/90">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="border-stone-600 bg-stone-900/80 text-white focus:border-orange-400 focus:ring-orange-400/50 focus:ring-[3px] focus:shadow-[0_0_14px_rgba(251,146,60,0.35)]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-amber-100/90">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={passwordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                    onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                    onBlur={() => setCapsLockOn(false)}
                    required
                    minLength={8}
                    className="border-stone-600 bg-stone-900/80 pr-10 text-white focus:border-orange-400 focus:ring-orange-400/50 focus:ring-[3px] focus:shadow-[0_0_14px_rgba(251,146,60,0.35)]"
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    aria-label={passwordVisible ? "Hide password" : "Show password"}
                    aria-pressed={passwordVisible}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-amber-200/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  >
                    {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
                {capsLockOn ? (
                  <p role="status" className="text-sm text-amber-300">
                    Caps Lock is on.
                  </p>
                ) : null}
              </div>
              <Button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="w-full bg-orange-600 text-white hover:bg-orange-700 active:bg-orange-800"
              >
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </section>
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 text-sm text-amber-200/75">
          <Link
            to="/"
            className="underline-offset-4 hover:text-white hover:underline"
          >
            Back to website
          </Link>
          <p>© {new Date().getFullYear()} Mulanje Mission</p>
        </div>
      </div>
    </div>
  );
}
