import { Outlet } from "react-router";
import ScrollToTop from "../components/ScrollToTop";

export default function AdminShell() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-950 via-stone-900 to-orange-950 text-amber-50/95">
      <ScrollToTop />
      <Outlet />
    </div>
  );
}
