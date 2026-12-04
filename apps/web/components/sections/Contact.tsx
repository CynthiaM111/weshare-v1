import { Reveal } from "../Reveal";

const LINKEDIN_COMPANY = "https://www.linkedin.com/company/122544091/";

export function Contact() {
  return (
    <section id="contact" className="ws-section ws-bg-surface">
      <div className="ws-container">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="ws-headline ws-headline-lg text-ink">
              Get in touch.
            </h2>
            <p className="ws-lead text-ink-muted mt-5">
              Partnerships, press, or just curious about WeShare — we&apos;d love
              to hear from you.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="mailto:contact@weshare.rw"
                className="ws-btn-primary"
              >
                contact@weshare.rw
              </a>
              <a
                href={LINKEDIN_COMPANY}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-outline"
              >
                Follow on LinkedIn
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default Contact;
