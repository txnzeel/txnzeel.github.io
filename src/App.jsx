import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { BellRange, Evidence } from "./charts.jsx";
import { Graphic } from "./graphics.jsx";
import HeroField from "./HeroField.jsx";
import { projects } from "./projects.js";
import { goBackToProjects, goHome, useActiveSection, useRoute } from "./router.js";
import "./App.css";

const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
const EMAIL = "tanzeelq@gmail.com";
const HOME_TITLE = "Tanzeel Aftab | Data Analyst";

const sections = [
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["about", "About"],
  ["contact", "Contact"],
];
const sectionIds = sections.map(([id]) => id);

// Work history and figures match Resume.pdf. The agent and contact counts describe
// what the reporting covered, not people managed.
const results = [
  ["~1,800", "agents covered by the hourly reporting I produced, across 27 routing profiles and ~40K contacts a day. It tracked service level, handling time, shrinkage and occupancy."],
  ["5 to 10 min", "of manual work replaced in every reporting cycle, 9 to 10 cycles a shift, by automating the download, merge and checks in Python. It also removed duplicate agent-hour records."],
  ["1 column", "was behind a failure that had stopped automated performance callouts for almost a day: an extra icon the reporting bots could not parse. I traced it and fixed it."],
];

const skills = [
  ["Analysis and BI", [
    ["SQL", "CTEs, window functions, complex joins, validation"],
    ["Power BI", "DAX, Power Query, KPI design"],
    ["Excel", "Macros, PivotTables, reporting automation"],
    ["Root-cause analysis", "Tracing a KPI to the interval, queue, team or agent"],
  ]],
  ["Experiments and statistics", [
    ["A/B testing", "Trust checks, confidence intervals, test sizing"],
    ["Uplift and CUPED", "Who responds, and tighter estimates"],
    ["Funnels and cohorts", "Drop-off, new against returning users"],
  ]],
  ["Forecasting and modelling", [
    ["Forecasting", "Backtested models with a known error"],
    ["Classification", "Random Forest, calibrated XGBoost, threshold choice"],
    ["Explaining models", "SHAP, precision-recall and ROC curves"],
    ["Workforce planning", "Staffing formulas, rosters, risk simulation"],
  ]],
  ["Data engineering", [
    ["Python pipelines", "Pandas, ETL, data quality checks"],
    ["DuckDB and PostgreSQL", "Analytical models and star schemas"],
    ["Streaming", "Kafka and Redis, in the fraud project"],
  ]],
];

// Adds .is-in once an element scrolls into view. Without it, or with reduced motion, nothing is hidden.
function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    }), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    document.documentElement.classList.add("js");
    return () => observer.disconnect();
  }, []);
}

const WIDE = "(min-width: 60.01rem) and (min-height: 40rem)";
const watchWide = (notify) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const useWide = () => useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches);

function Header({ onHome }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const active = useActiveSection(sectionIds, onHome);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (event, id) => {
    setOpen(false);
    goHome(event, id);
  };
  const skip = (event) => {
    event.preventDefault();
    document.getElementById("main")?.focus();
  };

  return (
    <header className={onHome && !active && !open ? "site-header over-hero" : "site-header"}>
      <a className="skip-link" href="#main" onClick={skip}>Skip to content</a>
      <a className="brand" href="#/" onClick={(event) => go(event)}>
        <img src={asset("brand-mark.png")} alt="Tanzeel Aftab, home" width="150" height="54" />
      </a>
      <button ref={button} type="button" className="menu-button" aria-expanded={open} aria-controls="site-nav" aria-label="Menu" onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav id="site-nav" className={open ? "open" : ""} aria-label="Main">
        {sections.map(([id, label]) => (
          <a key={id} href={`#/?section=${id}`} aria-current={active === id || (!onHome && id === "projects") ? "true" : undefined} onClick={(event) => go(event, id)}>{label}</a>
        ))}
        <a className="nav-resume" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf" aria-label="Download résumé">Résumé</a>
      </nav>
    </header>
  );
}

// Every project owns one colour of the scale; the tokens say which.
const tone = (slug) => ({ "--tone": `var(--tone-${slug})` });
const stageChart = (slug) => (slug === "workforce-planning" ? "roster-cost" : slug);

// Wide screens pin one stage and swap its chart as the projects scroll past.
// Narrow screens show each chart under its own project.
function Work({ items }) {
  const wide = useWide();
  const list = useRef(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) setCurrent([...list.current.children].indexOf(entry.target));
    }), { rootMargin: "-50% 0px -50% 0px" });
    [...list.current.children].forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="work">
      <div ref={list} className="work-list">
        {items.map((project, i) => (
          <article key={project.slug} className={wide && i !== current ? "project is-past" : "project"} style={tone(project.slug)}>
            <h3 data-title={project.slug}><a href={`#/project/${project.slug}`}>{project.title}</a></h3>
            <p className="finding">{project.finding}</p>
            {i === 0 && <p className="project-short">{project.short}</p>}
            {!wide && <Evidence slug={stageChart(project.slug)} />}
            <div className="project-links">
              <a href={`#/project/${project.slug}`} aria-label={`Case study: ${project.title}`}>Case study</a>
              {project.live && <a href={project.live} target="_blank" rel="noreferrer" aria-label={`Live demo: ${project.title} (opens in a new tab)`}>Live demo</a>}
              <span className="data-label">{project.data}</span>
            </div>
          </article>
        ))}
      </div>
      {wide && (
        <div className="stage" style={tone(items[current].slug)}>
          <div key={current} className="stage-scene"><Evidence slug={stageChart(items[current].slug)} /></div>
        </div>
      )}
    </div>
  );
}

function Home() {
  const featured = projects.filter((project) => project.featured);
  const more = projects.filter((project) => !project.featured);
  useReveal();
  return (
    <>
      <section className="hero">
        <HeroField />
        <div className="container hero-copy">
          <h1>I turn messy data into clear decisions.</h1>
          <p className="lead">I’m Tanzeel Aftab, a data analyst with two years in contact-centre operations.</p>
          <div className="actions">
            <a className="button primary" href="#/?section=projects" onClick={(event) => goHome(event, "projects")}>See my projects</a>
            <a className="button" href={`mailto:${EMAIL}`}>Email me</a>
          </div>
        </div>
      </section>

      <section className="section experience" id="experience">
        <div className="container">
          <p className="statement" data-reveal>I find out why a KPI moved, then build the forecast, experiment or retention analysis that decides what to do next.</p>
          <div className="experience-head">
            <h2 data-reveal>Two years of live contact-centre reporting</h2>
            <div className="roles">
              <p><strong>Data Analyst, Everise</strong> (via Tibil Solutions)<br />January 2025 to December 2026</p>
              <p>I loaded agent activity data from AWS into the warehouse behind the reports, checked it before it reached leadership, and gave team leads the exceptions to act on.</p>
              <p><strong>Web and Analytics Manager, ONCABS</strong><br />2024. Site and campaign reporting in Google Analytics and Excel.</p>
            </div>
          </div>
          <dl className="results">
            {results.map(([figure, text]) => <div key={figure} data-reveal><dt>{figure}</dt><dd>{text}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="section projects" id="projects">
        <div className="container">
          <div className="split-head">
            <h2 data-reveal>Each project ends in a decision</h2>
            <p className="lead">Six I built on my own, and one with a team. All use public or synthetic data, never an employer’s.</p>
          </div>
          <Work items={featured} />
          <h3 className="more-heading">More projects</h3>
          <ul className="more-list">
            {more.map((project) => (
              <li key={project.slug} style={tone(project.slug)}>
                <a href={`#/project/${project.slug}`}>
                  <div className="more-graphic" aria-hidden="true"><Graphic name={project.lead[0]} title={project.lead[1]} /></div>
                  <span className="more-copy">
                    <strong data-title={project.slug}>{project.title}</strong>
                    <span>{project.short}{project.role && " My part was the front-end design, documentation and screenshots."}</span>
                    <span className="data-label">{project.data}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section skills" id="skills">
        <div className="container">
          <h2 data-reveal>Tools and methods</h2>
          <div className="skill-groups">
            {skills.map(([title, items]) => (
              <div key={title}>
                <h3>{title}</h3>
                <dl>{items.map(([name, detail]) => <div key={name}><dt>{name}</dt><dd>{detail}</dd></div>)}</dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section about" id="about">
        <div className="container about-grid">
          <img className="portrait" src={asset("pic.jpeg")} alt="Tanzeel Aftab" width="1113" height="1391" loading="lazy" />
          <div>
            <h2 data-reveal>From reporting the metric to building what’s behind it</h2>
            <p>I’m an operations-focused analyst. My projects go past the dashboard: checking whether the data can be trusted, testing what would change the result, and saying plainly where the evidence is weak.</p>
            <dl className="education">
              <div><dt>MCA</dt><dd>Islamic University of Science and Technology, 2024 to 2026, alongside full-time work</dd></div>
              <div><dt>BCA</dt><dd>Islamia College of Science and Commerce, 2020 to 2023</dd></div>
              <div><dt>Certificates</dt><dd>Google Advanced Data Analytics, Microsoft Data Visualization with Power BI</dd></div>
            </dl>
            <a className="text-link" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Download résumé</a>
          </div>
        </div>
      </section>
    </>
  );
}

function Gallery({ project }) {
  const [active, setActive] = useState(0);
  const total = project.images.length;
  const [src, title, description] = project.images[active];
  const step = (by) => setActive((active + by + total) % total);
  return (
    <div>
      <div className="gallery-stage" aria-live="polite">
        {src.startsWith("projects/")
          ? <figure key={src} className="evidence plate"><figcaption>{title}<small>{description}</small></figcaption><img src={asset(src)} alt={`${title} screen`} /></figure>
          : <Graphic key={src} name={src} title={title} caption={description} />}
      </div>
      <div className="gallery-bar">
        <div className="gallery-tabs">
          {project.images.map((image, i) => <button type="button" key={image[0]} aria-current={i === active ? "true" : undefined} onClick={() => setActive(i)}>{image[1]}</button>)}
        </div>
        <div className="gallery-controls">
          <span>{active + 1} of {total}</span>
          <button type="button" onClick={() => step(-1)} aria-label="Previous"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next"><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}

function ProjectPage({ project }) {
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  return (
    <>
      <section className="case-hero" style={tone(project.slug)}>
        <div className="container">
          <a className="back-link" href="#/" onClick={goBackToProjects}>All projects</a>
          <h1 data-title={project.slug}>{project.title}</h1>
          <div className="case-intro">
            <div>
              {project.finding && <p className="case-finding">{project.finding}</p>}
              <p className="lead">{project.short}</p>
              {project.role && <p className="case-role"><strong>My part:</strong> {project.role}</p>}
              <div className="actions">
                {project.live && <a className="button primary" href={project.live} target="_blank" rel="noreferrer">Open live demo</a>}
                <a className={project.live ? "button" : "button primary"} href={project.github} target="_blank" rel="noreferrer">View code on GitHub</a>
              </div>
            </div>
            {project.lead
              ? <Graphic name={project.lead[0]} title={project.lead[1]} caption={project.lead[2]} />
              : <Evidence slug={project.slug} />}
          </div>
        </div>
      </section>
      <section className="case-evidence">
        <div className="container">
          <dl className="stat-strip">{project.stats.map(([figure, label]) => <div key={label}><dt>{label}</dt><dd>{figure}</dd></div>)}</dl>
          <p className="case-disclaimer"><strong>{project.data}.</strong> {project.disclaimer}</p>
        </div>
      </section>
      <section className="section" style={tone(project.slug)}>
        <div className="container case-story">
          <h2>{project.headings.problem}</h2>
          <div>
            <p>{project.problem}</p>
            {project.slug === "workforce-planning" && <Evidence slug={project.slug} />}
          </div>
        </div>
      </section>
      <section className="section case-gallery" style={tone(project.slug)}>
        <div className="container">
          <h2>{project.headings.gallery}</h2>
          <Gallery key={project.slug} project={project} />
        </div>
      </section>
      <section className="section">
        <div className="container solution">
          <h2>{project.headings.method}</h2>
          <ol>{project.solution.map((text) => <li key={text}>{text}</li>)}</ol>
        </div>
      </section>
      <section className="section capabilities">
        <div className="container">
          <h2>{project.role ? "What the product does" : "What this project shows"}</h2>
          <dl>{project.capabilities.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
          <p className="case-tags"><strong>Built with</strong> {project.tags.join(", ")}</p>
        </div>
      </section>
      <a className="next-case" style={tone(next.slug)} href={`#/project/${next.slug}`}><span className="container">Next project: {next.title}</span></a>
    </>
  );
}

function NotFound() {
  return (
    <section className="case-hero not-found">
      <div className="container">
        <h1>That project isn’t here</h1>
        <p className="lead">The link may be out of date, or the address may have a typo. Every project is listed on the home page.</p>
        <div className="actions">
          <a className="button primary" href="#/?section=projects" onClick={(event) => goHome(event, "projects")}>See all projects</a>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <footer className="contact" id="contact">
      <div className="container">
        <h2>Hiring an analyst?<br />Let’s talk.</h2>
        <a className="contact-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <div className="contact-foot">
          <p>I’m based in Bengaluru and available now for product, operations and CX analyst roles across India.</p>
          <div className="socials">
            <a href="https://www.linkedin.com/in/txnzeel/" target="_blank" rel="noreferrer">LinkedIn</a>
            <a href="https://github.com/txnzeel" target="_blank" rel="noreferrer">GitHub</a>
            <a href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Résumé</a>
          </div>
        </div>
        <p className="footer-line">© 2026 Tanzeel Aftab</p>
      </div>
      <BellRange />
    </footer>
  );
}

export default function App() {
  const route = useRoute();
  const onHome = route.type === "home";
  const project = onHome ? null : projects.find((item) => item.slug === route.slug);
  const title = onHome ? HOME_TITLE : `${project ? project.title : "Project not found"} | Tanzeel Aftab`;

  useEffect(() => {
    document.title = title;
  }, [title]);

  let page = <NotFound />;
  if (onHome) page = <Home />;
  else if (project) page = <ProjectPage project={project} />;

  return (
    <>
      <Header onHome={onHome} />
      <main id="main" tabIndex={-1}>{page}</main>
      <Contact />
    </>
  );
}
