import type { ReactNode } from "react";
import QRCode from "qrcode";
import { AppleIcon, GooglePlayIcon } from "../icons/StoreIcons";
import { Reveal } from "../Reveal";

const PLAY_URL = "https://play.google.com/store";
const APPLE_URL = "https://apps.apple.com";

const PERKS = [
  "Free to download",
  "Pay per ride — no subscription",
  "MTN & Airtel mobile money built in",
] as const;

async function makeQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 128,
    color: { dark: "#0B1220", light: "#FFFFFF" },
  });
}

export async function Download() {
  const [playSvg, appleSvg] = await Promise.all([
    makeQrSvg(PLAY_URL),
    makeQrSvg(APPLE_URL),
  ]);

  return (
    <section id="download" className="ws-section relative overflow-hidden ws-bg-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 20% 20%, rgba(255,107,53,0.18), transparent 55%), radial-gradient(ellipse 70% 50% at 90% 80%, rgba(0,201,177,0.12), transparent 50%)",
        }}
      />

      <div className="ws-container relative">
        <Reveal>
          <h2 className="ws-headline ws-headline-xl max-w-3xl text-white">
            Install <span className="text-accent">WeShare</span>
            <br className="hidden sm:block" /> and share the road.
          </h2>
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] lg:mt-12">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="border-b border-white/10 p-6 sm:p-8 lg:border-b-0 lg:border-r lg:border-white/10">
                <p className="max-w-md text-base leading-relaxed text-white/65 sm:text-lg">
                  Android is live today. iOS is on the way. Search routes, book a
                  seat, and pay with mobile money — all from your phone.
                </p>

                <ul className="mt-6 space-y-2.5">
                  {PERKS.map((perk) => (
                    <li
                      key={perk}
                      className="flex items-center gap-2.5 text-sm font-medium text-white/80"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-sm bg-teal" aria-hidden="true" />
                      {perk}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 space-y-3">
                  <StoreLink
                    href={PLAY_URL}
                    label="Get it on"
                    store="Google Play"
                    icon={<GooglePlayIcon className="h-7 w-7 shrink-0" />}
                    active
                  />
                  <StoreLink
                    label="Coming soon"
                    store="App Store"
                    icon={<AppleIcon className="h-7 w-7 shrink-0" />}
                    disabled
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-white/10 bg-black/30 lg:grid-cols-1 lg:divide-x-0 lg:divide-y lg:divide-white/10">
                <QrCell label="Android" sublabel="Scan to install" svgMarkup={playSvg} />
                <QrCell label="iOS" sublabel="Coming soon" svgMarkup={appleSvg} muted />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function StoreLink({
  href,
  label,
  store,
  icon,
  active = false,
  disabled = false,
}: {
  href?: string;
  label: string;
  store: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
}) {
  const className = `group flex items-center gap-3 rounded-xl border px-4 py-3.5 transition-colors ${
    active
      ? "border-accent/50 bg-accent text-white hover:bg-accent2"
      : "border-white/15 bg-white/[0.03] text-white/70"
  } ${disabled ? "cursor-default opacity-70" : ""}`;

  const inner = (
    <>
      {icon}
      <span className="flex flex-col leading-tight">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] opacity-80">
          {label}
        </span>
        <span className="font-display text-lg font-bold text-white">{store}</span>
      </span>
      {active && (
        <span
          aria-hidden="true"
          className="ml-auto text-lg text-white/80 transition-transform duration-200 group-hover:translate-x-0.5"
        >
          →
        </span>
      )}
    </>
  );

  if (disabled || !href) {
    return (
      <span aria-label={`${store} — ${label}`} className={className} tabIndex={-1}>
        {inner}
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} ${store}`}
      className={className}
    >
      {inner}
    </a>
  );
}

function QrCell({
  label,
  sublabel,
  svgMarkup,
  muted = false,
}: {
  label: string;
  sublabel: string;
  svgMarkup: string;
  muted?: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
        {sublabel}
      </p>
      <div
        className={`mt-3 rounded-lg border border-white/10 bg-white p-2.5 ${
          muted ? "opacity-50" : ""
        }`}
      >
        <div
          aria-label={`QR code for ${label}`}
          role="img"
          className="block"
          style={{ width: 128, height: 128 }}
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      </div>
      <p className="mt-3 font-display text-sm font-semibold text-white/70">{label}</p>
    </div>
  );
}

export default Download;
