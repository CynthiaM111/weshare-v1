import { HeroBackground, HERO_POSTER } from "./HeroBackground";
import { HeroSearch } from "./HeroSearch";

export function Hero() {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-screen items-end overflow-hidden md:items-center"
    >
      <div className="pointer-events-none absolute inset-0 z-0">
        <noscript>
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${HERO_POSTER})` }}
            aria-hidden="true"
          />
        </noscript>
        <HeroBackground />
        <div className="hero-bg-overlay" aria-hidden="true" />
      </div>

      <div className="ws-container relative z-[2] w-full pb-16 pt-28 md:py-28">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h1 className="font-display text-[clamp(2.15rem,5vw,3.5rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.35)]">
            Split the cost.{" "}
            <span className="text-accent">Share the ride</span> across Rwanda.
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">
            Search a route, find a seat, and pay with{" "}
            <span className="font-semibold text-teal">mobile money</span> —
            built for the corridors people already travel.
          </p>

          <div className="mt-9 w-full max-w-2xl">
            <HeroSearch />
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-32 bg-gradient-to-t from-[#F7F8FA] to-transparent"
      />
    </section>
  );
}

export default Hero;
