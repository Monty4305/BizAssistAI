import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { Bot, Menu, ShieldCheck, X } from "lucide-react";
import { useBusinessInfo } from "../context/BusinessContext";
import { ChatbotWidget } from "../components/ChatbotWidget";

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Courses", href: "#courses" },
  { label: "Benefits", href: "#benefits" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

export const PublicLayout: React.FC = () => {
  const { businessInfo } = useBusinessInfo();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const businessName = businessInfo?.settings.business_name || "BizAssist AI";

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* Top Demonstration Banner */}
      <div className="border-b border-blue-100 bg-blue-50 px-4 py-1.5 text-center text-xs text-blue-900">
        <span className="font-semibold">BizAssist AI Demo:</span>{" "}
        {businessInfo?.settings.demo_notice ||
          "Seeded business information is fictional demonstration data for evaluation."}
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Bot className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900">
                {businessName}
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Powered by BizAssist AI
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="#contact"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Request Callback
            </a>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ShieldCheck className="h-4 w-4 text-slate-500" />
              Admin
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-slate-700 hover:text-blue-600"
                >
                  {item.label}
                </a>
              ))}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white"
                >
                  Request Callback
                </a>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Admin Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 text-white">
                <Bot className="h-5 w-5 text-blue-400" />
                <span className="text-lg font-bold">{businessName}</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                {businessInfo?.settings.tagline ||
                  "Intelligent Business Assistant & Lead Automation Platform"}
              </p>
              <p className="mt-3 text-xs text-slate-400">
                {businessInfo?.settings.demo_notice}
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                Quick Links
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-white">
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link to="/admin" className="text-blue-400 hover:text-blue-300">
                    Admin Console
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                Contact Information
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>Email: {businessInfo?.settings.business_email}</li>
                <li>Phone: {businessInfo?.settings.business_phone}</li>
                <li>Hours: {businessInfo?.settings.operating_hours}</li>
                <li>Address: {businessInfo?.settings.address}</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} BizAssist AI — Intelligent Business Assistant &amp; Lead Automation Platform.
          </div>
        </div>
      </footer>

      <ChatbotWidget />
    </div>
  );
};
