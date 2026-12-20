import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Download, Info, Menu, X } from "lucide-react";
import { CostRiskChart, Evidence } from "./charts.jsx";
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
  ["5–10 min", "of manual work replaced in every reporting cycle, 9–10 cycles a shift, by automating the download, merge and checks in Python. It also removed duplicate agent-hour records."],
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
    <header className="site-header">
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
        <a className="nav-resume" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Résumé <Download aria-hidden="true" /></a>
      </nav>
    </header>
  );
}

function FeaturedProject({ project, lead }) {
  return (
    <article className={lead ? "project lead" : "project"}>
      <div className="project-copy">
        <h3><a href={`#/project/${project.slug}`}>{project.title}</a></h3>
        <p className="finding">{project.finding}</p>
        {lead && <p>{project.short}</p>}
      </div>
      <Evidence slug={project.slug} />
      <div className="project-foot">
        <span className="data-label">{project.data}</span>
        <div className="project-links">
          <a href={`#/project/${project.slug}`} aria-label={`Case study: ${project.title}`}>Case study <ArrowRight aria-hidden="true" /></a>
          {project.live && <a href={project.live} target="_blank" rel="noreferrer" aria-label={`Live demo: ${project.title} (opens in a new tab)`}>Live demo <ArrowUpRight aria-hidden="true" /></a>}
        </div>
      </div>
    </article>
  );
}

function Home() {
  const featured = projects.filter((project) => project.featured);
  const more = projects.filter((project) => !project.featured);
  return (
    <>
      <section className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1>I turn messy data into <em>clear decisions.</em></h1>
            <p>I’m Tanzeel Aftab, a data analyst with two years in contact-centre operations. I find out why a KPI moved, then build the forecast, experiment or retention analysis that decides what to do next.</p>
            <div className="hero-actions">
              <a className="button primary" href="#/?section=projects" onClick={(event) => goHome(event, "projects")}>See my projects <ArrowRight aria-hidden="true" /></a>
              <a className="button ghost" href={`mailto:${EMAIL}`}>Email me</a>
            </div>
            <p className="hero-status">Available now for product, operations and CX analyst roles. Based in Bengaluru, open to roles across India.</p>
          </div>
          <figure className="hero-figure">
            <figcaption>
              <strong>The cheapest roster that still hits target</strong>
              <span>Chance that every queue hits target every day, for each roster I tested</span>
            </figcaption>
            <CostRiskChart />
            <p><span className="data-label">Synthetic data</span> <a href="#/project/workforce-planning">How I chose this roster <ArrowRight aria-hidden="true" /></a></p>
          </figure>
        </div>
      </section>

      <section className="section experience" id="experience">
        <div className="experience-role">
          <h2>Two years of live contact-centre reporting</h2>
          <p><strong>Data Analyst, Everise</strong> (via Tibil Solutions)<br />Jan 2025 – Dec 2026</p>
          <p>I loaded agent activity data from AWS into the warehouse behind the reports, checked it before it reached leadership, and gave team leads the exceptions to act on.</p>
          <p className="earlier"><strong>Web and Analytics Manager, ONCABS</strong><br />2024. Site and campaign reporting in Google Analytics and Excel.</p>
        </div>
        <dl className="results">
          {results.map(([figure, text]) => <div key={figure}><dt>{figure}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <section className="section projects" id="projects">
        <div className="section-heading">
          <h2>Each project ends in a decision</h2>
          <p>Six I built on my own, and one with a team. All use public or synthetic data, never an employer’s.</p>
        </div>
        <div className="project-grid">
          {featured.map((project, i) => <FeaturedProject key={project.slug} project={project} lead={i === 0} />)}
        </div>
        <h3 className="more-heading">More projects</h3>
        <ul className="more-list">
          {more.map((project) => (
            <li key={project.slug}>
              <a href={`#/project/${project.slug}`}>
                <strong>{project.title}</strong>
                <span>{project.short}{project.role && " My part was the front-end design, documentation and screenshots."}</span>
                <span className="data-label">{project.data}</span>
                <ArrowRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="section skills" id="skills">
        <h2>Tools and methods</h2>
        <div className="skill-groups">
          {skills.map(([title, items]) => (
            <div key={title}>
              <h3>{title}</h3>
              <dl>{items.map(([name, detail]) => <div key={name}><dt>{name}</dt><dd>{detail}</dd></div>)}</dl>
            </div>
          ))}
        </div>
      </section>

      <section className="section about" id="about">
        <img src={asset("pic.jpeg")} alt="Tanzeel Aftab" width="1113" height="1391" loading="lazy" />
        <div>
          <h2>From reporting the metric to building what’s behind it</h2>
          <p>I’m an operations-focused analyst. My projects go past the dashboard: checking whether the data can be trusted, testing what would change the result, and saying plainly where the evidence is weak.</p>
          <dl className="education">
            <div><dt>MCA</dt><dd>Islamic University of Science and Technology, 2024 – 2026, alongside full-time work</dd></div>
            <div><dt>BCA</dt><dd>Islamia College of Science and Commerce, 2020 – 2023</dd></div>
            <div><dt>Certificates</dt><dd>Google Advanced Data Analytics, Microsoft Data Visualization with Power BI</dd></div>
          </dl>
          <a className="text-link" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Download résumé <Download aria-hidden="true" /></a>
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
      <div className="gallery-stage"><img src={asset(src)} alt={`${title}. ${description}`} /></div>
      <div className="gallery-bar">
        <div aria-live="polite">
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <div className="gallery-controls">
          <span>{active + 1} of {total}</span>
          <button type="button" onClick={() => step(-1)} aria-label="Previous image"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next image"><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      <div className="gallery-thumbs">
        {project.images.map((image, i) => (
          <button type="button" key={image[0]} aria-current={i === active ? "true" : undefined} onClick={() => setActive(i)}>
            <img src={asset(image[0])} alt="" loading="lazy" />
            <span>{image[1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ProjectPage({ project }) {
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  return (
    <div style={{ "--case-accent": project.accent }}>
      <section className="case-hero">
        <a className="back-link" href="#/" onClick={goBackToProjects}><ArrowLeft aria-hidden="true" /> All projects</a>
        <h1>{project.title}</h1>
        {project.finding && <p className="case-finding">{project.finding}</p>}
        <p>{project.short}</p>
        {project.role && <p className="case-role"><strong>My part:</strong> {project.role}</p>}
        <div className="hero-actions">
          {project.live && <a className="button primary" href={project.live} target="_blank" rel="noreferrer">Open live demo <ArrowUpRight aria-hidden="true" /></a>}
          <a className={project.live ? "button ghost" : "button primary"} href={project.github} target="_blank" rel="noreferrer">View code on GitHub <ArrowUpRight aria-hidden="true" /></a>
        </div>
      </section>
      <dl className="stat-strip">{project.stats.map(([figure, label]) => <div key={label}><dt>{label}</dt><dd>{figure}</dd></div>)}</dl>
      <div className="case-disclaimer"><Info aria-hidden="true" /><p><strong>{project.data}.</strong> {project.disclaimer}</p></div>
      <section className="section case-story">
        <h2>{project.headings.problem}</h2>
        <p>{project.problem}</p>
      </section>
      <section className="section case-gallery">
        <h2>{project.headings.gallery}</h2>
        <Gallery key={project.slug} project={project} />
      </section>
      <section className="section solution">
        <h2>{project.headings.method}</h2>
        <ol>{project.solution.map((text) => <li key={text}>{text}</li>)}</ol>
      </section>
      <section className="section capabilities">
        <h2>{project.role ? "What the product does" : "What this project shows"}</h2>
        <dl>{project.capabilities.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <p className="case-tags"><strong>Built with</strong> {project.tags.join(", ")}</p>
      </section>
      <a className="next-case" href={`#/project/${next.slug}`}><span>Next project</span><strong>{next.title}</strong><ArrowRight aria-hidden="true" /></a>
    </div>
  );
}

function NotFound() {
  return (
    <section className="case-hero not-found">
      <h1>That project isn’t here</h1>
      <p>The link may be out of date, or the address may have a typo. Every project is listed on the home page.</p>
      <div className="hero-actions">
        <a className="button primary" href="#/?section=projects" onClick={(event) => goHome(event, "projects")}>See all projects <ArrowRight aria-hidden="true" /></a>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <footer className="section contact" id="contact">
      <h2>Hiring an analyst? Let’s talk.</h2>
      <div>
        <p>I’m available now for product, operations and CX analyst roles across India.</p>
        <a className="contact-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <div className="socials">
          <a href="https://www.linkedin.com/in/txnzeel/" target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight aria-hidden="true" /></a>
          <a href="https://github.com/txnzeel" target="_blank" rel="noreferrer">GitHub <ArrowUpRight aria-hidden="true" /></a>
          <a href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Résumé <Download aria-hidden="true" /></a>
        </div>
      </div>
      <p className="footer-line">© 2026 Tanzeel Aftab</p>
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
