import { Reveal } from "../Reveal";

export function OurStory() {
  return (
    <section id="our-story" className="ws-section ws-bg-page">
      <div className="ws-container">
        <Reveal>
          <h2 className="ws-headline ws-headline-lg max-w-3xl text-ink">
            Why we built WeShare.
          </h2>
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-10 max-w-3xl space-y-6 text-base leading-[1.8] text-ink/70 sm:text-[17px]">
            <p>
              Petrol prices in Rwanda have surged over 40% in recent years. For
              daily commuters and intercity travelers, transport costs now
              consume a disproportionate share of household income. Meanwhile,
              drivers making the same routes every day bear that fuel cost alone
              — even when their car has three empty seats.
            </p>
            <p>
              WeShare was born out of a simple frustration — too many empty seats
              on Rwanda&apos;s roads, and too many people struggling to find
              affordable, reliable transport between cities. We saw drivers
              making daily runs between Kigali and Musanze, Huye, Rubavu and
              beyond, with empty seats that passengers desperately needed.
            </p>
            <p>
              So we built the bridge. WeShare connects drivers and passengers
              through technology that&apos;s simple, safe, and built for how
              people actually travel in East Africa. We&apos;re starting in
              Rwanda, with a longer vision: shared mobility as the default way to
              move across the region.
            </p>
          </div>
        </Reveal>

        <Reveal delay={140}>
          <div className="mt-16 border-t border-ink/10 pt-12">
            <h3 className="ws-headline max-w-3xl text-[clamp(1.5rem,3vw,2.25rem)] text-ink">
              Make shared mobility the default way to travel across East Africa.
            </h3>
            <p className="mt-4 max-w-xl text-ink/55">
              Affordable for passengers. Fair for drivers. Better for everyone.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default OurStory;
