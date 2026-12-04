import { Reveal } from "../Reveal";

const STATS = [
  {
    value: "60%",
    label: "Average savings vs. hiring a private taxi on intercity routes",
  },
  {
    value: "3×",
    label: "More affordable than solo travel when seats are shared",
  },
  {
    value: "0 RWF",
    label: "Surge pricing. No hidden fees. Pay what was agreed.",
  },
] as const;

export function Affordability() {
  return (
    <section id="affordability" className="ws-section ws-bg-page">
      <div className="ws-container">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
          <Reveal>
            <h2 className="ws-headline ws-headline-lg text-ink">
              Fuel prices are rising.
              <br />
              Your transport costs don&apos;t have to.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="ws-lead text-ink-muted">
              Every day, drivers make the same journeys — Kigali to Musanze,
              Huye, Rubavu — with empty seats. WeShare fills those seats, splits
              the bill, and puts money back in everyone&apos;s pocket.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-8 border-t border-ink/10 pt-12 sm:grid-cols-3 sm:gap-10">
          {STATS.map((s, i) => (
            <Reveal key={s.value} delay={100 + i * 50}>
              <div>
                <div className="font-display text-[clamp(2.5rem,5vw,3.4rem)] font-bold leading-none tracking-[-0.04em] text-accent">
                  {s.value}
                </div>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink/60">
                  {s.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Affordability;
