import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router";
import ScrollToTop from "../components/ScrollToTop";

const DESKTOP_ADMIN_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

export default function AdminShell() {
  const [desktopAvailable, setDesktopAvailable] = useState(
    () => typeof window !== "undefined" && window.matchMedia(DESKTOP_ADMIN_QUERY).matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_ADMIN_QUERY);
    const updateAvailability = () => setDesktopAvailable(mediaQuery.matches);
    updateAvailability();
    mediaQuery.addEventListener("change", updateAvailability);
    document.body.classList.add("admin-shell");
    return () => {
      mediaQuery.removeEventListener("change", updateAvailability);
      document.body.classList.remove("admin-shell");
    };
  }, []);

  return (
    <div className="min-h-screen text-amber-50/95">
      <ScrollToTop />
      {desktopAvailable ? (
        <Outlet />
      ) : (
        <main className="flex min-h-screen items-center justify-center bg-stone-950 px-6 py-12 text-center">
          <div className="max-w-lg space-y-4">
            <h1 className="text-2xl font-semibold text-white">Admin requires a desktop or laptop</h1>
            <p className="text-sm leading-6 text-stone-300">
              For security and usability, the admin portal is available on desktop and laptop browsers with a screen
              at least 1024 pixels wide. Please switch to a desktop or laptop to sign in or manage the site.
            </p>
            <Link to="/" className="inline-flex text-sm font-medium text-orange-300 underline underline-offset-4 hover:text-orange-200">
              Return to the public website
            </Link>
          </div>
        </main>
      )}
    </div>
  );
}
