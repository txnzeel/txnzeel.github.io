import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { BellRange, Evidence } from "./charts.jsx";
import { DotScenes } from "./DotScenes.jsx";
import { Graphic } from "./graphics.jsx";
import HeroField from "./HeroField.jsx";
import { projects } from "./projects.js";
import HourlyMerge from "./HourlyMerge.jsx";
import { WORK_CASE } from "./workCase.js";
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
  ["Hourly reporting covering ~1,800 agents", "It spanned 27 routing profiles and ~40K contacts a day, and tracked service level, handling time, shrinkage and occupancy."],
  ["Hourly file merging, automated in Python", "The script joins the files and removes duplicate agent-hour records. It replaced 5 to 10 minutes of manual work in every cycle, 9 to 10 cycles a shift.", WORK_CASE.slug],
  ["Broken performance callouts, traced and fixed", "The automated callouts had been down for almost a day. The cause was one column, with an extra icon the reporting bots could not parse."],
];

// The last item lists the projects that use the skill, or says where else it was used.
const skills = [
  ["Analysis and BI", [
    ["SQL", "CTEs, window functions, complex joins, validation", ["workforce-planning", "ab-test", "ga4-funnel"]],
    ["Power BI", "DAX, Power Query, KPI design", ["workforce-planning"]],
    ["Excel", "Macros, PivotTables, reporting automation", "Used at work"],
    ["Root-cause analysis", "Tracing a KPI to the interval, queue, team or agent", ["workforce-planning"]],
  ]],
  ["Experiments and statistics", [
    ["A/B testing", "Trust checks, confidence intervals, test sizing", ["ab-test", "ga4-funnel"]],
    ["Uplift and CUPED", "Who responds, and tighter estimates", ["ab-test"]],
    ["Funnels and cohorts", "Drop-off, new against returning users", ["ga4-funnel"]],
  ]],
  ["Forecasting and modelling", [
    ["Forecasting", "Backtested models with a known error", ["workforce-planning", "supply-chain"]],
    ["Classification", "Random Forest, calibrated XGBoost, threshold choice", ["churn", "fraud-risk-engine"]],
    ["Explaining models", "SHAP, precision-recall and ROC curves", ["churn", "fraud-risk-engine"]],
    ["Workforce planning", "Staffing formulas, rosters, risk simulation", ["workforce-planning"]],
  ]],
  ["Data engineering", [
    ["Python pipelines", "Pandas, ETL, data quality checks", ["workforce-planning", "ab-test", "ga4-funnel", "churn", "fraud-risk-engine", "supply-chain"]],
    ["DuckDB and PostgreSQL", "Analytical models and star schemas", ["workforce-planning", "ab-test", "fraud-risk-engine", "supply-chain"]],
    ["Streaming", "Kafka and Redis, in the fraud project", ["fraud-risk-engine"]],
  ]],
];
const solo = projects.filter((project) => !project.role);
const shortTitle = { "workforce-planning": "Staffing", "ab-test": "A/B test", "ga4-funnel": "Funnel", churn: "Churn", "fraud-risk-engine": "Fraud", "supply-chain": "Supply chain" };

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

// The dot scenes need motion, WebGL and room for a chart. Everyone else gets each chart beside its project.
const STILL = "(prefers-reduced-motion: reduce)";
const roomForScenes = () => !window.matchMedia(STILL).matches && window.innerHeight >= 624;
// A phone's address bar changes the height while scrolling, so only a new width counts as a new size.
function useScenes() {
  const [room, setRoom] = useState(roomForScenes);
  useEffect(() => {
    const query = window.matchMedia(STILL);
    let width = window.innerWidth;
    const update = () => setRoom(roomForScenes());
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      update();
    };
    query.addEventListener("change", update);
    window.addEventListener("resize", onResize);
    return () => {
      query.removeEventListener("change", update);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return room;
}

function Header({ onHome, within }) {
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
          <a key={id} href={`#/?section=${id}`} aria-current={active === id || id === within ? "true" : undefined} onClick={(event) => go(event, id)}>{label}</a>
        ))}
        <a className="nav-resume" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf" aria-label="Download résumé">Résumé</a>
      </nav>
    </header>
  );
}

// Every project owns one colour of the scale; the tokens say which.
const tone = (slug) => ({ "--tone": `var(--tone-${slug})` });
const stageChart = (slug) => (slug === "workforce-planning" ? "roster-cost" : slug);

function ProjectCopy({ project }) {
  return (
    <div className="project-copy">
      <h3 data-title={project.slug}><a href={`#/project/${project.slug}`}>{project.title}</a></h3>
      <p className="finding">{project.finding}</p>
      <p className="project-short">{project.short}</p>
      <dl className="project-facts">{project.stats.slice(0, 3).map(([figure, label]) => <div key={label}><dt>{label}</dt><dd>{figure}</dd></div>)}</dl>
      <div className="project-links">
        <a href={`#/project/${project.slug}`} aria-label={`Case study: ${project.title}`}>Case study</a>
        {project.live && <a href={project.live} target="_blank" rel="noreferrer" aria-label={`Live demo: ${project.title} (opens in a new tab)`}>Live demo</a>}
        <span className="data-label">{project.data}</span>
      </div>
    </div>
  );
}

const featured = projects.filter((project) => project.featured);
const more = projects.filter((project) => !project.featured);

function Work() {
  const roomy = useScenes();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (roomy && !failed) {
    return <DotScenes items={featured} tone={tone} onFail={fail}>{(project) => <ProjectCopy project={project} />}</DotScenes>;
  }
  return (
    <div className="container work">
      {featured.map((project) => (
        <article key={project.slug} className="project" style={tone(project.slug)}>
          <ProjectCopy project={project} />
          <Evidence slug={stageChart(project.slug)} />
        </article>
      ))}
    </div>
  );
}

function Skills() {
  return (
    <div className="matrix" role="table" aria-label="Skills and the projects that use them">
      <div className="matrix-row matrix-head" role="row">
        <span role="columnheader" className="visually-hidden">Skill</span>
        {solo.map((project) => <span key={project.slug} role="columnheader" style={tone(project.slug)}><a href={`#/project/${project.slug}`}>{shortTitle[project.slug]}</a></span>)}
      </div>
      {skills.map(([title, items]) => (
        <div key={title} role="rowgroup" className="matrix-group">
          <h3>{title}</h3>
          <div role="presentation">{items.map(([name, detail, used]) => (
            <div key={name} className="matrix-row" role="row">
              <span role="rowheader" className="matrix-skill"><strong>{name}</strong><span>{detail}</span></span>
              {typeof used === "string"
                ? <span role="cell" className="matrix-note">{used}</span>
                : solo.map((project) => {
                  const yes = used.includes(project.slug);
                  return <span key={project.slug} role="cell" style={tone(project.slug)} className={yes ? "matrix-dot is-used" : "matrix-dot"}><span className="visually-hidden">{yes ? "Used" : "Not used"}</span></span>;
                })}
            </div>
          ))}</div>
        </div>
      ))}
    </div>
  );
}

function Home() {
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
          <h2 data-reveal>Two years of live contact-centre reporting</h2>
          <p className="statement">I find out why a KPI moved, then build the forecast, experiment or retention analysis that decides what to do next.</p>
          <ol className="jobs">
            <li>
              <p className="job-when">January 2025 to December 2026</p>
              <div>
                <h3>Data Analyst, <span className="job-company">Everise (via Tibil Solutions)</span></h3>
                <p>I loaded agent activity data from AWS into the warehouse behind the reports, checked it before it reached leadership, and gave team leads the exceptions to act on.</p>
                <dl className="results">
                  {results.map(([title, text, slug]) => <div key={title}><dt>{title}</dt><dd>{text}{slug && <a className="text-link" href={`#/project/${slug}`}>Read the case study</a>}</dd></div>)}
                </dl>
              </div>
            </li>
            <li>
              <p className="job-when">2024</p>
              <div>
                <h3>Web and Analytics Manager, <span className="job-company">ONCABS</span></h3>
                <p>Site and campaign reporting in Google Analytics and Excel.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="section projects" id="projects">
        <div className="container">
          <div className="split-head">
            <h2 data-reveal>Each project ends in a decision</h2>
            <p className="lead">Six I built on my own, and one with a team. All use public or synthetic data, never an employer’s.</p>
          </div>
        </div>
        <Work />
        <div className="container">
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
          <Skills />
        </div>
      </section>

      <section className="section about" id="about">
        <div className="container about-grid">
          <div>
            <h2 data-reveal>From reporting the metric to building what’s behind it</h2>
            <p>I’m an operations-focused analyst. My projects go past the dashboard: checking whether the data can be trusted, testing what would change the result, and saying plainly where the evidence is weak.</p>
            <a className="text-link" href={asset("Resume.pdf")} download="Tanzeel_Aftab_Resume.pdf">Download résumé</a>
          </div>
          <dl className="education">
              <div><dt>MCA</dt><dd>Islamic University of Science and Technology, 2024 to 2026, alongside full-time work</dd></div>
              <div><dt>BCA</dt><dd>Islamia College of Science and Commerce, 2020 to 2023</dd></div>
              <div><dt>Certificates</dt><dd>Google Advanced Data Analytics, Microsoft Data Visualization with Power BI</dd></div>
          </dl>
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
          <div className="case-intro">
            <div>
              <a className="back-link" href="#/" onClick={goBackToProjects}>All projects</a>
              <h1 data-title={project.slug}>{project.title}</h1>
              {project.finding && <p className="case-finding">{project.finding}</p>}
              <p className="lead">{project.short}</p>
              {project.role && <p className="case-role"><strong>My part:</strong> {project.role}</p>}
              <div className="actions">
                {project.live && <a className="button primary" href={project.live} target="_blank" rel="noreferrer">{project.dashboards ? "Try the calculator" : "Open live demo"}</a>}
                {project.dashboards && <a className="button" href={project.dashboards} target="_blank" rel="noreferrer">Open dashboards</a>}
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
        <div>
          <h2>Hiring an analyst? Let’s talk.</h2>
          <p>I’m based in Bengaluru and available now for product, operations and CX analyst roles across India.</p>
        </div>
        <div>
          <a className="contact-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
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
  const work = !onHome && route.slug === WORK_CASE.slug;
  const project = onHome ? null : projects.find((item) => item.slug === route.slug);
  const title = onHome ? HOME_TITLE : `${(work ? WORK_CASE : project)?.title ?? "Project not found"} | Tanzeel Aftab`;

  useEffect(() => {
    document.title = title;
  }, [title]);

  let page = <NotFound />;
  if (onHome) page = <Home />;
  else if (work) page = <div style={tone(WORK_CASE.slug)}><HourlyMerge asset={asset} onBack={(event) => goHome(event, "experience")} /></div>;
  else if (project) page = <ProjectPage project={project} />;

  return (
    <>
      <Header onHome={onHome} within={onHome ? null : work ? "experience" : "projects"} />
      <main id="main" tabIndex={-1}>{page}</main>
      <Contact />
    </>
  );
}
