import Link from "next/link";
import { Logo } from "../Logo";

const LINKEDIN_COMPANY = "https://www.linkedin.com/company/122544091/";

const LINKS: { label: string; href: string }[] = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Our story", href: "#our-story" },
  { label: "Download", href: "#download" },
  { label: "Contact", href: "#contact" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/8 bg-white pt-14 pb-8">
      <div className="ws-container">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.2fr_0.8fr_0.8fr] md:gap-10">
          <div>
            <Logo size={28} tone="dark" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink/55">
              Connecting Rwanda, one shared ride at a time.
            </p>
          </div>

          <nav aria-label="Footer">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/40">
              Explore
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="text-sm font-medium text-ink/70 transition-colors hover:text-ink"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/40">
              Get in touch
            </h4>
            <a
              href="mailto:contact@weshare.rw"
              className="mt-4 inline-block text-sm font-medium text-ink/75 transition-colors hover:text-accent"
            >
              contact@weshare.rw
            </a>
            <a
              href={LINKEDIN_COMPANY}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block text-sm font-medium text-ink/75 transition-colors hover:text-accent"
            >
              LinkedIn
            </a>
            <Link
              href="/admin/verify-drivers"
              className="mt-6 inline-block text-xs font-medium text-ink/35 transition-colors hover:text-ink/60"
            >
              Admin
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-ink/8 pt-6 text-xs text-ink/40 sm:flex-row sm:items-center">
          <p>© 2026 WeShare. All rights reserved.</p>
          <p>Rwanda</p>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
