"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const NAV_LINKS: { label: string; href: string }[] = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Our story", href: "#our-story" },
  { label: "Contact", href: "#contact" },
  { label: "Download", href: "#download" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    // Hash links land mid-page; force solid nav so light sections stay readable.
    if (window.location.hash) setScrolled(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || open
          ? "border-ink/8 bg-white/90 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <nav className="ws-container flex h-16 items-center justify-between">
        <Logo size={32} tone={scrolled || open ? "dark" : "light"} />

        <div className="hidden items-center gap-8 md:flex">
          <ul className="flex items-center gap-7">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className={`text-sm font-medium transition-colors ${
                    scrolled || open
                      ? "text-ink/75 hover:text-ink"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a href="#download" className="ws-btn-primary !px-4 !py-2.5 !text-[13px]">
            Download
          </a>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <a href="#download" className="ws-btn-primary !px-3.5 !py-2 !text-xs">
            Download
          </a>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className={`inline-flex h-9 w-9 items-center justify-center border transition-colors ${
              scrolled || open
                ? "border-ink/15 text-ink hover:border-ink/30"
                : "border-white/20 text-white hover:border-white/40"
            }`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              {open ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="6" y1="18" x2="18" y2="6" />
                </>
              ) : (
                <>
                  <line x1="4" y1="8" x2="20" y2="8" />
                  <line x1="4" y1="16" x2="20" y2="16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </nav>

      <div
        id="mobile-menu"
        className={`overflow-hidden border-t bg-white transition-[max-height,opacity] duration-300 md:hidden ${
          open
            ? "max-h-[360px] border-ink/8 opacity-100"
            : "max-h-0 border-transparent opacity-0"
        }`}
      >
        <div className="ws-container flex flex-col py-3">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-ink/6 px-1 py-3.5 font-medium text-ink/75 transition-colors hover:text-ink"
            >
              {l.label}
            </a>
          ))}
          <Link
            href="/admin/verify-drivers"
            onClick={() => setOpen(false)}
            className="px-1 py-3.5 text-sm font-medium text-ink/40 hover:text-ink/70"
          >
            Admin
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
