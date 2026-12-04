import { Reveal } from "../Reveal";

const FEATURES = [
  {
    label: "Split fuel costs fairly",
    desc: "Drivers set a per-seat price. Passengers pay their share — no hidden multipliers.",
  },
  {
    label: "GPS-verified pickup & drop-off",
    desc: "Routes are pinned on the map so rides start and finish where both sides agreed.",
  },
  {
    label: "Phone-verified accounts",
    desc: "Every user signs in with an SMS code before booking or posting.",
  },
  {
    label: "Verified drivers",
    desc: "Drivers submit vehicle details for review before they can offer rides.",
  },
  {
    label: "Intercity routes people already take",
    desc: "Built around Kigali ↔ Musanze, Huye, Rubavu, and other corridors Rwandans use daily.",
  },
  {
    label: "Empty seats become savings",
    desc: "When a driver already has spare seats, filling them lowers cost for everyone.",
  },
] as const;

export function WhyWeShare() {
  return (
    <section id="why-weshare" className="ws-section ws-bg-ink text-white">
      <div className="ws-container">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Reveal>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="ws-headline ws-headline-lg text-white">
                Shared mobility that fits Rwanda.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/65 sm:text-lg">
                Not another ride-hailing clone — a way to fill seats on trips
                people are already making, with mobile money built in from day
                one.
              </p>
            </div>
          </Reveal>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {FEATURES.map((f, i) => (
              <Reveal key={f.label} delay={(i % 3) * 40}>
                <div className="py-7">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {f.label}
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/55">
                    {f.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default WhyWeShare;
