import Image from "next/image";
import { Reveal } from "../Reveal";

const STEPS = [
  {
    id: "search",
    n: "01",
    title: "Search your route",
    desc: "Open Find Ride, type your From and To, and pick from Rwanda place suggestions on the map.",
    image: "/media/screenshots/search-places.png",
    alt: "Searching for Kigali destinations in WeShare",
  },
  {
    id: "book",
    n: "02",
    title: "Post or pick a seat",
    desc: "Drivers post departure time, seats, and price. Passengers browse listings and book in a few taps.",
    image: "/media/screenshots/ride-detail.png",
    alt: "Ride listing with driver details and price per seat",
  },
  {
    id: "pay",
    n: "03",
    title: "Pay and ride together",
    desc: "Checkout with MTN or Airtel mobile money. Driver contact and plate unlock after booking.",
    image: "/media/screenshots/pay-mobile-money.png",
    alt: "Mobile money payment screen in WeShare",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="ws-section ws-bg-page">
      <div className="ws-container">
        <Reveal>
          <h2 className="ws-headline ws-headline-lg max-w-2xl text-ink">
            From search to shared seat.
          </h2>
          <p className="ws-lead mt-4 max-w-xl text-ink-muted">
            The flow mirrors how people already travel between Kigali, Musanze,
            Huye, and the rest of the country.
          </p>
        </Reveal>

        <ol className="mt-14 space-y-16 lg:mt-16 lg:space-y-24">
          {STEPS.map((step, i) => {
            const reversed = i % 2 === 1;
            return (
              <Reveal key={step.id} delay={50} as="li">
                <div
                  className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                    reversed ? "lg:[&>*:first-child]:order-2" : ""
                  }`}
                >
                  <div className={reversed ? "lg:pl-4" : "lg:pr-4"}>
                    <span className="font-display text-sm font-bold tracking-[0.14em] text-accent">
                      {step.n}
                    </span>
                    <h3 className="mt-3 font-display text-2xl font-bold text-ink md:text-3xl">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-md text-base leading-relaxed text-ink/60">
                      {step.desc}
                    </p>
                  </div>

                  <div className="flex justify-center lg:justify-center">
                    <figure className="ws-phone-frame">
                      <Image
                        src={step.image}
                        alt={step.alt}
                        width={390}
                        height={844}
                        sizes="220px"
                        className="h-full w-full object-cover object-top"
                      />
                    </figure>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks;
