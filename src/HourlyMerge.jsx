import { useWidth } from "./useWidth.js";
import { WORK_CASE } from "./workCase.js";

// A case study from work, not a portfolio project. The facts come from Tanzeel; the script is a
// recreation and every row of data is made up. The download and the upload were never automated.
const FILES = "samples/hourly-reporting-merge/";
const files = [
  ["hourly_merge.py", "The recreated script"],
  ["test_hourly_merge.py", "Eight tests for it"],
  ["sample_hour1.csv", "The earlier file, 1,400 made-up rows"],
  ["sample_hour2.csv", "The later file, 1,600 made-up rows"],
];

// [who does it, the step in short lines]
const AS_IS = [
  ["By hand", ["Download the", "new file"]],
  ["By hand", ["Open the last file", "and the new one"]],
  ["By hand", ["Copy the new", "rows across"]],
  ["By hand", ["Look for duplicates", "and mismatches"]],
  ["By hand", ["Upload to", "the server"]],
  ["Result", ["The Power BI", "report updates"]],
];
const TO_BE = [
  ["By hand", ["Download the", "new file"]],
  ["Script", ["Combine the files,", "clean them and drop", "repeats in one run"]],
  ["By hand", ["Upload to", "the server"]],
  ["Result", ["The Power BI", "report updates"]],
];

// Steps run left to right, or top to bottom on a narrow screen, at their real pixel size.
function ProcessMap({ title, steps }) {
  const [ref, width] = useWidth();
  const stacked = width < 1060;
  const gap = stacked ? 28 : 30;
  const text = ([, lines]) => (stacked && width >= 480 ? [lines.join(" ")] : lines);
  const tall = (step) => (stacked ? 48 + text(step).length * 22 : 132);
  const down = (count) => steps.slice(0, count).reduce((total, step) => total + tall(step) + gap, 0);
  // The script stands in for three hand steps, so on a wide screen it takes their room.
  const span = ([who]) => (who === "Script" && !stacked ? 3 : 1);
  const slots = steps.reduce((total, step) => total + span(step), 0);
  const one = stacked ? width : (width - gap * (slots - 1)) / slots;
  const boxes = steps.map((step, i) => {
    if (stacked) return { x: 0, y: down(i), wide: width };
    const before = steps.slice(0, i).reduce((total, earlier) => total + span(earlier), 0);
    return { x: before * (one + gap), y: 0, wide: one * span(step) + gap * (span(step) - 1) };
  });
  const told = steps.map(([who, lines]) => `${lines.join(" ")} (${who.toLowerCase()})`).join(", then ");
  return (
    <figure className="flow">
      <figcaption>{title}</figcaption>
      <div ref={ref}>
        <svg width={width} height={stacked ? down(steps.length) - gap : 132} role="img" aria-label={`${title}: ${told}.`}>
          {steps.map((step, i) => {
            const [who, lines] = step;
            const { x, y, wide } = boxes[i];
            const start = stacked ? [wide / 2, y - gap + 4] : [x - gap + 4, 66];
            const tip = stacked ? [wide / 2, y - 5] : [x - 5, 66];
            const head = stacked ? `M${tip[0] - 5} ${tip[1] - 6}L${tip[0]} ${tip[1]}L${tip[0] + 5} ${tip[1] - 6}` : `M${tip[0] - 6} ${tip[1] - 5}L${tip[0]} ${tip[1]}L${tip[0] - 6} ${tip[1] + 5}`;
            return (
              <g key={lines[0]} className={`is-${who.toLowerCase().replace(" ", "-")}`}>
                {i > 0 && <path className="flow-line" d={`M${start}L${tip}${head}`} />}
                <rect x={x + 1} y={y + 1} width={Math.max(wide - 2, 0)} height={tall(step) - 2} />
                <text className="flow-who" x={x + 12} y={y + 27}>{who}</text>
                {text(step).map((line, n) => <text key={line} x={x + 12} y={y + 54 + n * 22}>{line}</text>)}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}

// One dot is ten rows of the sample run.
function RowDots() {
  const [ref, width] = useWidth();
  const across = 28;
  const cell = width / across;
  const group = (count, top, name) => Array.from({ length: count }, (_, k) => (
    <circle key={k} className={name} cx={((k % across) + 0.5) * cell} cy={top + (Math.floor(k / across) + 0.5) * cell} r={cell * 0.38} />
  ));
  const second = 30 + 5 * cell + 44;
  return (
    <figure className="evidence">
      <figcaption>3,000 rows went in. 1,400 were repeats.</figcaption>
      <div ref={ref}>
        <svg className="chart" width={width} height={second + 6 * cell} role="img" aria-label="Sample run on made-up data: of 3,000 rows, 1,400 repeats were removed and 1,600 were saved.">
          <text className="strong" x="0" y="16">1,400 repeats removed</text>
          {group(140, 30, "stayed")}
          <text className="strong" x="0" y={second - 14}>1,600 rows saved</text>
          {group(160, second, "mark")}
        </svg>
      </div>
      <p className="row-key">One dot is ten rows. The data is made up.</p>
    </figure>
  );
}

export default function HourlyMerge({ asset, onBack }) {
  return (
    <>
      <section className="case-hero">
        <div className="container">
          <div className="case-intro">
            <div>
              <a className="back-link" href="#/?section=experience" onClick={onBack}>Experience</a>
              <h1>{WORK_CASE.title}</h1>
              <p className="case-finding">A short Python script took over a slow, repeated task: joining hourly report files and removing the duplicate records.</p>
              <p className="lead">This is from my work on hourly agent-performance reporting in a contact centre. The original script is lost, so the code here is a recreation, and all the data is made up.</p>
              <div className="actions">
                <a className="button primary" href={asset(`${FILES}hourly_merge.py`)} download>Download the script</a>
              </div>
            </div>
            <RowDots />
          </div>
        </div>
      </section>
      <section className="case-evidence">
        <div className="container">
          <dl className="stat-strip">
            <div><dt>of manual work replaced in every cycle</dt><dd>5 to 10 min</dd></div>
            <div><dt>reporting cycles in a shift</dt><dd>9 to 10</dd></div>
          </dl>
          <p className="case-disclaimer"><strong>Recreated code, made-up data.</strong> The minutes and cycles are my own estimates from doing the job. The row counts come from running the recreated script on made-up files, not from real reports.</p>
        </div>
      </section>
      <section className="section">
        <div className="container case-story">
          <h2>The same merge, by hand, all shift long</h2>
          <div className="work-text">
            <p>AWS limited how much could be downloaded at once, so I pulled the agent reports every hour or two and combined them. Each time, I opened the previous file and the new one, copied the new rows across, and checked for duplicates and mismatches by hand.</p>
            <p>It was slow, it came round 9 to 10 times a shift, and copying by hand could itself create duplicate records.</p>
            <h3>Who relies on it</h3>
            <p>Stakeholders reading the Power BI report. Each upload feeds it, so a duplicate record could reach the numbers they see.</p>
          </div>
        </div>
      </section>
      <section className="section work-maps">
        <div className="container">
          <h2>Five steps by hand became two</h2>
          <ProcessMap title="As it was" steps={AS_IS} />
          <ProcessMap title="With the script" steps={TO_BE} />
        </div>
      </section>
      <section className="section">
        <div className="container solution">
          <div>
            <h2>What the script had to do</h2>
            <p className="work-note">I wrote these requirements down afterwards, for this case study.</p>
          </div>
          <ol>
            <li>Combine the previous file and the new one.</li>
            <li>Keep one row for each agent, queue and half hour. When a row appears twice, the latest version wins.</li>
            <li>Report how many rows came in and how many repeats were removed.</li>
          </ol>
        </div>
      </section>
      <section className="section capabilities">
        <div className="container case-story">
          <h2>What I built</h2>
          <div className="work-text">
            <p>A pandas script that stacks the files, does basic cleaning, and drops the repeats with one rule:</p>
            <pre tabIndex={0} role="region" aria-label="The rule that drops repeated rows"><code>{`KEY = ["Agent", "Routing Profile", "StartInterval"]

merged = distinct.drop_duplicates(subset=KEY, keep="last")`}</code></pre>
            <p>Keeping the last copy matters. In the sample, 25 of the repeated rows had changed by the second file, and the script keeps the newer figures.</p>
            <h3>What I added in the recreation</h3>
            <p>The original did the merge, the cleaning and the duplicate removal. For this version I added checks and tests. It stops with a clear message if a file is missing a column, if the columns change between files, or if a row has no agent, queue or start time. It also saves safely, so a failed run never leaves half a report.</p>
            <h3>The result</h3>
            <p>The script replaced 5 to 10 minutes of manual work in each cycle, and removed the duplicate agent-hour records that merging by hand created. Opening, copying and checking became a single step. I still did the download and the upload myself.</p>
            <h3>Try it</h3>
            <p>Put the files in one folder and run this. It needs Python and pandas.</p>
            <pre tabIndex={0} role="region" aria-label="The command and what it prints"><code>{`python hourly_merge.py sample_hour1.csv sample_hour2.csv

INFO  Read 1,400 rows from sample_hour1.csv
INFO  Read 1,600 rows from sample_hour2.csv
INFO  Rows in: 3,000
INFO  Repeats removed: 1,400 (25 had newer figures)
INFO  Saved 1,600 rows to 2026-01-05.csv`}</code></pre>
            <p>In this sample the later file repeats every interval in the earlier one.</p>
            <ul className="work-files">
              {files.map(([name, note]) => <li key={name}><a href={asset(FILES + name)} download>{name}</a><span>{note}</span></li>)}
            </ul>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container case-story">
          <h2>What I would improve next</h2>
          <div className="work-text">
            <p><strong>This is a proposal. I have not built it.</strong> The download and the upload are still done by hand. I would ask the data team whether a scheduled export or an API route is possible, so that both could run without someone starting them.</p>
          </div>
        </div>
      </section>
    </>
  );
}
