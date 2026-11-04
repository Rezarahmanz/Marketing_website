import SpecimenDish from "@/components/morphogen/SpecimenDish";
import HalftonePortrait from "@/components/morphogen/HalftonePortrait";
import CopyEmail from "@/components/morphogen/CopyEmail";

const EMAIL = "reza@theultra.ai";
const LINKEDIN = "https://www.linkedin.com/in/reza-rahmanzadeh-md-phd-02aa5b240";
const MILESTONES = [
  "Breakthrough Device Designation",
  "Q-Submissions",
  "TAP enrollment",
  "Premarket submission",
];

export default function Home() {
  return (
    <div className="page">
      <header className="wrap top">
        <div className="brand-block">
          <a className="brand" href="#top" aria-label="UltraAI home">
            <span className="logo" aria-hidden="true" />
          </a>
          <p className="tagline">Answering the challenge</p>
        </div>
        <a className="toplink" href="#contact">
          Contact
        </a>
      </header>

      <main id="top">
        <section className="wrap hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">AI physicians, grown from the laws of medicine.</h1>
            <p className="lede">
              UltraAI is building autonomous AI physicians. They learn from synthetic patients
              generated from the first principles of biology and physics, explain every step they
              take, and follow a regulatory path set with the FDA from day one.
            </p>
            <div className="actions">
              <a className="btn" href="#contact">
                Start a conversation
              </a>
              <span className="status">
                <span className="cell" aria-hidden="true" />
                In stealth
              </span>
            </div>
          </div>
          <SpecimenDish />
        </section>

        <section className="need" aria-labelledby="need-title">
          <div className="wrap need-grid">
            <h2 id="need-title">Demand for care has outgrown the people who provide it.</h2>
            <div className="figures">
              <div className="fig">
                <p className="num">11.1 million</p>
                <div>
                  <p className="what">health workers the world will be short by 2030</p>
                  <p className="src">World Health Organization projection</p>
                </div>
              </div>
              <div className="fig">
                <p className="num">4.6 billion</p>
                <div>
                  <p className="what">people without access to essential health services</p>
                  <p className="src">WHO and World Bank, December 2025</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="wrap approach" aria-label="How UltraAI builds">
          <article className="row">
            <h3>Synthetic patients, from first principles</h3>
            <p>
              Our engine generates patients from the laws of biology and physics, at a scale no
              archive of real cases can reach. Our models meet the rare and the unexpected before
              they ever meet a person. It is the path toward medical AI that does not miss.
            </p>
          </article>
          <article className="row">
            <h3>It thinks like a human physician</h3>
            <p>
              Our AI physicians work the way physicians do, one step at a time. Every conclusion
              shows what was observed, what was measured, what it was compared with and which
              published criterion applies.
            </p>
          </article>
          <article className="row">
            <h3>A regulatory path built to scale</h3>
            <p>
              We build with the FDA from day one, on a pathway designed for broad-coverage devices
              that grow across conditions.
            </p>
            <div className="rail-box">
              <span className="rail-fill" aria-hidden="true" />
              <span className="rail-spark" aria-hidden="true" />
              <ol className="rail" aria-label="FDA milestones, in order">
                {MILESTONES.map((m) => (
                  <li key={m}>
                    <span className="node" aria-hidden="true" />
                    <span className="label">{m}</span>
                  </li>
                ))}
              </ol>
            </div>
          </article>
          <div className="compute">
            <p className="label">Compute partners</p>
            <p className="partners">
              <span>NVIDIA</span>
              <span>AWS</span>
            </p>
          </div>
        </section>

        <section className="founder" id="contact" aria-labelledby="founder-name">
          <div className="wrap founder-grid">
            <HalftonePortrait src="/founder-reza.jpg" alt="Portrait of Reza Rahmanzadeh" />
            <div className="bio">
              <h2 id="founder-name">Reza Rahmanzadeh, MD, PhD</h2>
              <p className="role">Founder and CEO</p>
              <p className="text">
                Radiologist and AI scientist. Recipient of more than 25 academic prizes and grants,
                including the McDonald Fellowship of the MS International Federation and the Peter
                Huber Prize of the Swiss Society of Neuroradiology. Author of more than 100
                publications, in journals including The Lancet Neurology, Brain and JAMA Neurology.
              </p>
              <p className="stealth">
                UltraAI is in stealth. Investors and partners, write to Reza directly.
              </p>
              <div className="contact">
                <CopyEmail email={EMAIL} />
                <a className="li" href={LINKEDIN} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="wrap foot">
        <p>© 2026 UltraAI</p>
        <p>Investigational technology, not cleared or approved by the FDA.</p>
      </footer>
    </div>
  );
}
