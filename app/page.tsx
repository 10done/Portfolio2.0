import "@/components/studio.css";
import PortfolioIntro from "@/components/portfolio-intro";
import PortfolioDetails from "@/components/portfolio-details";
import GitHubSection from "@/components/sections/github-section";
import ContactSection from "@/components/sections/contact-section";
import FloatingNav from "@/components/floating-nav";
import Image from "next/image";
import { PortfolioFigure } from "@/components/portfolio-figures";

export default function Home() {
  return (
    <div className="studio-page">
      <PortfolioIntro />
      <div id="directory" className="studio-directory">
        <div className="directory-intro">
          <h2>
            Selected work
            <br />
            <em>&amp; practice.</em>
          </h2>
          <p>
            <a href="#experience">Experience</a> ·{" "}
            <a href="#education">Education</a> ·{" "}
            <a href="#projects">Projects</a> ·{" "}
            <a href="#open-source">Open source</a>
          </p>
        </div>
        <div className="field-guide">
          <section
            id="featured-work"
            className="field-project field-grid"
            aria-labelledby="plate8-heading"
          >
            <div>
              <p className="field-kicker">Current work</p>
              <h2 id="plate8-heading">Plate8</h2>
              <p className="field-subtitle">
                An autopilot for your restaurant back office.
              </p>
              <p className="field-copy">
                Staff can ask Walter to count stock or draft prep lists and
                orders. Walter asks before it acts.
              </p>
              <div className="field-facts">
                <p>
                  <strong>3</strong> pilot restaurants
                </p>
                <p>
                  <strong>30%</strong> less food waste at pilots
                </p>
              </div>
              <a
                className="field-text-link"
                href="https://www.plate8.io/"
                target="_blank"
                rel="noreferrer"
              >
                Visit Plate8 ↗
              </a>
            </div>
            <PortfolioFigure name="voice" playing={false} />
          </section>
          <section
            id="oblivus-cloud"
            className="field-project field-grid"
            aria-labelledby="oblivus-cloud-heading"
          >
            <div>
              <p className="field-kicker">Previous work</p>
              <h2 id="oblivus-cloud-heading">Oblivus Cloud</h2>
              <p className="field-subtitle">Infrastructure for GPU rentals.</p>
              <p className="field-copy">
                I tuned database queries and automated deployments at Oblivus
                Cloud, a GPU cloud platform that GPUX later acquired.
              </p>
              <div className="field-facts">
                <p>
                  <strong>~25%</strong> lower API latency
                </p>
                <p>
                  <strong>&lt;15 min</strong> per deploy, down from hours
                </p>
              </div>
              <a className="field-text-link" href="#experience">
                More experience ↗
              </a>
            </div>
            <div className="field-figure">
              <PortfolioFigure name="rack" playing={false} />
            </div>
          </section>
          <section
            id="about"
            className="field-about"
            aria-labelledby="about-heading"
          >
            <div>
              <Image
                className="studio-portrait"
                src="/photos/anubhav-outdoors.webp"
                width={112}
                height={144}
                alt="Anubhav Tandon"
              />
              <h2 id="about-heading">
                Engineer.
                <br />
                <em>Founder.</em>
              </h2>
              <p className="field-copy">
                I&apos;m Anubhav, a computer science graduate from{" "}
                <strong>IIT Jodhpur</strong>. I build AI systems and software
                that people can use in their day-to-day work.
              </p>
              <a className="field-text-link" href="#education">
                Education &amp; achievements ↗
              </a>
            </div>
            <dl className="field-about-practice" aria-label="Engineering focus">
              <div>
                <dt>Voice interfaces</dt>
                <dd>Multilingual voice workflows for restaurant inventory.</dd>
              </div>
              <div>
                <dt>Agent evaluation</dt>
                <dd>Repeatable tests for tool use and agent responses.</dd>
              </div>
              <div>
                <dt>Cloud infrastructure</dt>
                <dd>Faster database queries and automated deployments.</dd>
              </div>
            </dl>
          </section>
        </div>
        <PortfolioDetails />
        <GitHubSection />
        <ContactSection />
      </div>
      <FloatingNav />
    </div>
  );
}
