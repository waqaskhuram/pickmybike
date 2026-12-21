"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";

const whatsappNumber = "923098384661";

const services = [
  {
    icon: "✦",
    title: "General Service",
    text: "Oil and filter change, chain adjustment, air filter cleaning, and a full safety check.",
  },
  {
    icon: "⚙",
    title: "Engine & Carburetor",
    text: "Tune-ups, carburetor cleaning and jetting, valve adjustment, and engine overhauls.",
  },
  {
    icon: "◉",
    title: "Brakes & Suspension",
    text: "Pad and shoe replacement, disc and drum service, fork oil, and shock checks.",
  },
  {
    icon: "ϟ",
    title: "Electrical & Starting",
    text: "Battery, charging, wiring faults, self-start, lights, indicators and horn.",
  },
  {
    icon: "⛓",
    title: "Chain & Drivetrain",
    text: "Chain, sprocket and clutch service, cleaning, lubrication and replacement kits.",
  },
  {
    icon: "◇",
    title: "Detailing & Ceramic",
    text: "Deep cleaning, paint correction and ceramic coating for lasting shine and protection.",
  },
];

const bikes = [
  ["150cc", "Honda CB150F", "Routine service, carburetor, electrical, brake and clutch care."],
  ["150cc", "Suzuki GS150", "Engine tune-ups, carburetor cleaning, chain and sprocket service."],
  ["125cc", "Yamaha YBR", "Full service, electrical faults, suspension and brake maintenance."],
];

const faqs = [
  [
    "Why do you take a 50% advance?",
    "The advance covers parts we order and secures your place in the schedule. The balance is paid after the bike is finished and you are happy with it.",
  ],
  [
    "How do I get a quote?",
    "Tap any Get a Quote button and tell us your bike model, year and what needs doing. We will reply with an estimate.",
  ],
  [
    "How long does a service take?",
    "A routine service is usually completed the same day. Larger repairs depend on parts availability, and we confirm the timeline in your quote.",
  ],
  [
    "Do you give a warranty on work?",
    "Yes. We stand behind our workmanship. Coverage details for each job are included in your quote.",
  ],
];

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [bikeModel, setBikeModel] = useState("");
  const [serviceNeeded, setServiceNeeded] = useState("");
  const [activeFaq, setActiveFaq] = useState(0);
  const [activeService, setActiveService] = useState("");

  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!quoteOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQuoteOpen(false);
    };
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [quoteOpen]);

  function openQuote(service = "", bike = "") {
    if (service) setServiceNeeded(service);
    if (bike) setBikeModel(bike);
    setMenuOpen(false);
    setQuoteOpen(true);
  }

  function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = `Hi, I'd like a quote for my ${bikeModel}. Service needed: ${serviceNeeded}`;
    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <>
      <nav className="site-nav">
        <div className="wrap nav-inner">
          <a className="brand" href="#top" aria-label="Pick My Bike home">
            <span className="brand-logo">
              <Image src="/logo.jpeg" alt="" width={52} height={52} priority />
            </span>
            <span>Pick My <b>Bike</b></span>
          </a>
          <button
            className="menu-btn"
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <div className={`nav-links ${menuOpen ? "open" : ""}`}>
            <a href="#services" onClick={() => setMenuOpen(false)}>Services</a>
            <a href="#bikes" onClick={() => setMenuOpen(false)}>Bikes</a>
            <a href="#process" onClick={() => setMenuOpen(false)}>Process</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
            <button className="btn nav-quote" type="button" onClick={() => openQuote()}>
              Get a Quote
            </button>
          </div>
        </div>
      </nav>

      <main>
        <header className="hero" id="top">
          <div className="hero-grid wrap">
            <div className="hero-copy" data-reveal>
              <span className="eyebrow">Trusted bike care in Lahore</span>
              <h1>Your bike, <em>serviced right.</em></h1>
              <p>
                Honest diagnosis, quality parts and a clear quote before any work begins.
                Built for the bikes that keep Lahore moving.
              </p>
              <div className="hero-actions">
                <button className="btn primary" type="button" onClick={() => openQuote()}>
                  Get a Quote <ArrowIcon />
                </button>
                <a className="btn secondary" href="#services">Explore services</a>
              </div>
              <div className="booking-note">
                <span>50%</span>
                <p><b>Advance booking</b><br />50% advance secures your slot. Balance on delivery.</p>
              </div>
            </div>
            <div className="hero-logo" data-reveal>
              <div className="logo-ring">
                <Image src="/logo.jpeg" alt="Pick My Bike — service, custom and workshop" width={640} height={350} priority />
              </div>
              <div className="floating-card">
                <span>Same-day</span>
                <b>Diagnosis & quote</b>
              </div>
            </div>
          </div>
        </header>

        <section className="trust-strip">
          <div className="wrap trust-grid">
            <div><b>150cc</b><span>Honda & Suzuki specialists</span></div>
            <div><b>Clear</b><span>Itemised quotes</span></div>
            <div><b>Local</b><span>Serving Lahore</span></div>
          </div>
        </section>

        <section id="services" className="section">
          <div className="wrap">
            <div className="section-heading" data-reveal>
              <span>What we do</span>
              <h2>Everything your bike needs.</h2>
              <p>From routine maintenance to complete overhauls, handled by people who know these machines inside out.</p>
            </div>
            <div className="service-grid">
              {services.map((service) => (
                <article
                  className={`service-card ${activeService === service.title ? "active" : ""}`}
                  key={service.title}
                  data-reveal
                >
                  <div className="service-icon">{service.icon}</div>
                  <h3>{service.title}</h3>
                  <p>{service.text}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveService(service.title);
                      openQuote(service.title);
                    }}
                  >
                    Ask about this <ArrowIcon />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="bikes" className="section bikes-section">
          <div className="wrap">
            <div className="section-heading light" data-reveal>
              <span>Built for Pakistani roads</span>
              <h2>Bikes we know best.</h2>
            </div>
            <div className="bike-grid">
              {bikes.map(([cc, name, text]) => (
                <article className="bike-card" key={name} data-reveal>
                  <span>{cc}</span>
                  <h3>{name}</h3>
                  <p>{text}</p>
                  <button type="button" onClick={() => openQuote("", name)}>Get a quote <ArrowIcon /></button>
                </article>
              ))}
              <article className="bike-card other" data-reveal>
                <span>ANY</span>
                <h3>Another bike?</h3>
                <p>Message us and tell us your model. We will let you know if we can help.</p>
                <button type="button" onClick={() => openQuote()}>Ask us <ArrowIcon /></button>
              </article>
            </div>
          </div>
        </section>

        <section id="process" className="section">
          <div className="wrap process-layout">
            <div className="section-heading align-left" data-reveal>
              <span>How it works</span>
              <h2>Simple. Clear.<br />No surprises.</h2>
              <p>Four steps from first message to a bike that runs better than before.</p>
            </div>
            <ol className="steps" data-reveal>
              <li><b>01</b><div><h3>Message us</h3><p>Tell us your model and the problem or service needed.</p></div></li>
              <li><b>02</b><div><h3>Get your quote</h3><p>Receive an honest, itemised quote before work starts.</p></div></li>
              <li><b>03</b><div><h3>Pay 50% to start</h3><p>Your advance secures the slot and parts.</p></div></li>
              <li><b>04</b><div><h3>Collect your bike</h3><p>We test it, show you the work, and you pay the balance.</p></div></li>
            </ol>
          </div>
        </section>

        <section id="faq" className="section faq-section">
          <div className="wrap faq-layout">
            <div className="section-heading align-left" data-reveal>
              <span>Good to know</span>
              <h2>Frequently asked questions.</h2>
              <p>Still unsure? Send us a message and we&apos;ll answer directly.</p>
              <button className="text-btn" type="button" onClick={() => openQuote()}>Ask a question <ArrowIcon /></button>
            </div>
            <div className="faq-list" data-reveal>
              {faqs.map(([question, answer], index) => (
                <div className={`faq-item ${activeFaq === index ? "open" : ""}`} key={question}>
                  <button
                    type="button"
                    aria-expanded={activeFaq === index}
                    aria-controls={`faq-answer-${index}`}
                    onClick={() => setActiveFaq(activeFaq === index ? -1 : index)}
                  >
                    <span>{question}</span>
                    <b aria-hidden="true">{activeFaq === index ? "−" : "+"}</b>
                  </button>
                  <div className="faq-answer" id={`faq-answer-${index}`} aria-hidden={activeFaq !== index}>
                    <p>{answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="wrap cta-inner" data-reveal>
            <div>
              <span>Ready when you are</span>
              <h2>Let&apos;s get your bike back on the road.</h2>
            </div>
            <button className="btn cream" type="button" onClick={() => openQuote()}>
              Start a WhatsApp chat <ArrowIcon />
            </button>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap footer-grid">
          <div className="footer-brand">
            <span className="footer-logo">
              <Image src="/logo.jpeg" alt="" width={72} height={72} />
            </span>
            <div><b>Pick My <span>Bike</span></b><p>Service • Custom • Workshop</p></div>
          </div>
          <div className="footer-links">
            <a href="#services">Services</a>
            <a href="#bikes">Bikes</a>
            <a href="#process">Process</a>
            <a href="#faq">FAQ</a>
          </div>
          <p>© 2026 Pick My Bike. Lahore, Pakistan.</p>
        </div>
      </footer>

      <button className="float-quote" type="button" onClick={() => openQuote()} aria-label="Get a quote">
        <span>?</span> Get a quote
      </button>

      {quoteOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setQuoteOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="quote-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" aria-label="Close quote form" onClick={() => setQuoteOpen(false)}>×</button>
            <span>Get an estimate</span>
            <h2 id="quote-title">Tell us about your bike.</h2>
            <p>We&apos;ll open WhatsApp with your details ready to send.</p>
            <form onSubmit={submitQuote}>
              <label>
                Bike model
                <input required value={bikeModel} onChange={(event) => setBikeModel(event.target.value)} placeholder="e.g. Honda CB150F" />
              </label>
              <label>
                What do you need?
                <textarea required value={serviceNeeded} onChange={(event) => setServiceNeeded(event.target.value)} placeholder="e.g. routine service and brake check" />
              </label>
              <button className="btn primary full" type="submit">Continue on WhatsApp <ArrowIcon /></button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
