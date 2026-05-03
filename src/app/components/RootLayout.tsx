import { Link, Outlet, useLocation } from "react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { SITE } from "../site";

export default function RootLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/sermons", label: "Sermons" },
    { path: "/events", label: "Events" },
    { path: "/ministries", label: "Ministries" },
    { path: "/give", label: "Give" },
    { path: "/contact", label: "Contact" },
    { path: "/prayer", label: "Prayer" },
  ];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-xl font-serif">M</span>
              </div>
              <div className="sm:hidden font-bold text-slate-900">{SITE.shortName}</div>
              <div className="hidden sm:block">
                <div className="font-bold text-lg text-slate-900">{SITE.shortName}</div>
                <div className="text-xs text-slate-600 leading-tight max-w-[14rem]">
                  {SITE.legalName}
                </div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-md transition-colors ${
                    isActive(link.path)
                      ? "bg-blue-50 text-blue-600"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-md text-slate-700 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-2 rounded-md transition-colors ${
                    isActive(link.path)
                      ? "bg-blue-50 text-blue-600"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-4">{SITE.shortName}</h3>
              <p className="text-slate-400 text-sm">{SITE.tagline}</p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Service times</h3>
              <p className="text-slate-400 text-sm">
                Sunday: {SITE.sundayMorning}
              </p>
              <p className="text-slate-400 text-sm">{SITE.midweekStudy}</p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Contact</h3>
              {SITE.addressLines.map((line) => (
                <p key={line} className="text-slate-400 text-sm">
                  {line}
                </p>
              ))}
              <p className="text-slate-400 text-sm">Phone: {SITE.phoneDisplay}</p>
              <p className="text-slate-400 text-sm">Email: {SITE.email}</p>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-400 text-sm">
            <p>
              &copy; {new Date().getFullYear()} {SITE.shortName}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
