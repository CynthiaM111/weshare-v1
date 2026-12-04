import { Reveal } from "../Reveal";
import { APP_DEMOS } from "@/lib/site-media";

export function AppShowcase() {
  return (
    <section id="app" className="ws-section ws-bg-surface">
      <div className="ws-container">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <h2 className="ws-headline ws-headline-lg max-w-xl text-ink">
              Built in Kigali.
              <br />
              Ready for the road.
            </h2>
          </Reveal>
          <Reveal delay={60}>
            <p className="ws-lead max-w-md text-ink-muted lg:text-right">
              Search routes, book seats, pay with mobile money, and post rides —
              all from your phone.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 space-y-16 lg:mt-16 lg:space-y-24">
          {APP_DEMOS.map((demo, i) => {
            const reversed = i % 2 === 1;
            return (
              <Reveal key={demo.src} delay={60}>
                <figure
                  className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                    reversed ? "lg:[&>*:first-child]:order-2" : ""
                  }`}
                >
                  <div className="flex justify-center">
                    <div className="ws-phone-frame ws-phone-frame--video">
                      <video
                        className="h-full w-full object-cover object-top"
                        autoPlay
                        muted
                        loop
                        controls
                        playsInline
                        preload="auto"
                        poster={demo.poster}
                      >
                        <source src={demo.src} type="video/mp4" />
                      </video>
                    </div>
                  </div>
                  <figcaption className={reversed ? "lg:pr-4" : "lg:pl-4"}>
                    <h3 className="font-display text-2xl font-bold text-ink">
                      {demo.title}
                    </h3>
                    <p className="mt-3 max-w-sm text-base leading-relaxed text-ink/60">
                      {demo.desc}
                    </p>
                  </figcaption>
                </figure>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AppShowcase;
