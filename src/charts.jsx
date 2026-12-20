import { useWidth } from "./useWidth.js";

// workforce-planning-engine: outputs/risk_grid.csv and outputs/plan_comparison.csv
// [monthly cost in ₹ lakh, chance in % that every queue hits target every day]
const PLANS = [
  [29.95, 0], [31.36, 0.6], [32.92, 13.1], [34.63, 45.5],
  [31.98, 5.1], [33.54, 27.8], [35.1, 52.6], [36.5, 77.3],
];
const BEST_LINE = [[33.85, 28.5], [35.57, 66.7], [36.97, 86.7], [38.53, 95.5]];
const CURRENT = [48.42, 85.8];
const STAGGERED = [48.67, 97.7];

// Drawn at its real pixel width so the labels stay readable on a phone.
export function CostRiskChart() {
  const [ref, width] = useWidth();
  const narrow = width < 440;
  const height = narrow ? 330 : 400;
  const pad = { top: 22, right: 14, bottom: 48, left: 44 };
  const x = (cost) => pad.left + ((cost - 29) / 21) * (width - pad.left - pad.right);
  const y = (chance) => height - pad.bottom - (chance / 100) * (height - pad.top - pad.bottom);
  return (
    <div ref={ref}>
      <svg className="risk-chart" width={width} height={height} role="img" aria-label="Scatter chart of roster plans by monthly cost and chance of hitting target every day. The recommended plan costs ₹38.5 lakh with a 95.5% chance. The current roster costs ₹48.4 lakh with an 85.8% chance. Staggered full-time shifts cost ₹48.7 lakh with a 97.7% chance.">
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line className="grid" x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
            <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end">{tick}%</text>
          </g>
        ))}
        <line className="goal" x1={pad.left} x2={width - pad.right} y1={y(90)} y2={y(90)} />
        <text x={pad.left + 4} y={y(90) - 6}>Goal: 90%</text>
        {[30, 35, 40, 45, 50].map((tick) => (
          <text key={tick} x={x(tick)} y={height - 26} textAnchor={tick === 50 ? "end" : "middle"}>₹{tick}L</text>
        ))}
        <text x={pad.left} y={height - 5}>Agent cost per month</text>
        {PLANS.map(([cost, chance]) => <circle key={cost} className="plan" cx={x(cost)} cy={y(chance)} r="4" />)}
        <polyline className="best-line" pathLength="1" points={BEST_LINE.map(([c, p]) => `${x(c)},${y(p)}`).join(" ")} />
        {BEST_LINE.map(([cost, chance]) => <circle key={cost} className="best" cx={x(cost)} cy={y(chance)} r="4" />)}
        <circle className="best-ring" cx={x(38.53)} cy={y(95.5)} r="9" />
        <text className="strong lime" x={x(38.53) + 14} y={y(84)}>Recommended</text>
        <text className="lime" x={x(38.53) + 14} y={y(84) + 17}>95.5%, ₹38.5L</text>
        <circle className="now" cx={x(STAGGERED[0])} cy={y(STAGGERED[1])} r="4.5" />
        <text x={x(STAGGERED[0]) - 11} y={y(STAGGERED[1]) + 4} textAnchor="end">{narrow ? "Staggered" : "Staggered full-time"}</text>
        <circle className="now" cx={x(CURRENT[0])} cy={y(CURRENT[1])} r="4.5" />
        <text className="strong" x={x(CURRENT[0]) + 5} y={y(70)} textAnchor="end">Current roster</text>
        <text x={x(CURRENT[0]) + 5} y={y(70) + 17} textAnchor="end">85.8%, ₹48.4L</text>
      </svg>
    </div>
  );
}

function Bars({ rows, max, label }) {
  return (
    <dl className="bars" aria-label={label}>
      {rows.map(([name, value, text, highlight]) => (
        <div key={name} className={highlight ? "is-key" : undefined}>
          <dt>{name}</dt>
          <dd><i style={{ width: `${(value / max) * 100}%` }} /><b>{text}</b></dd>
        </div>
      ))}
    </dl>
  );
}

const path = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

// hillstrom-ab-test: outputs/results.json, spend per customer against no email
function EffectCurves() {
  const [ref, width] = useWidth();
  const height = 350;
  const floor = 222;
  const x = (dollars) => ((dollars + 0.2) / 1.6) * width;
  const rows = [["Women’s email", 0.42, 0.17, 0.68, "end"], ["Men’s email", 0.77, 0.49, 1.05, "start"]];
  return (
    <div ref={ref}>
      <svg className="chart" width={width} height={height} role="img" aria-label="Extra spend per customer against no email. Men’s email: $0.77, 95% interval $0.49 to $1.05. Women’s email: $0.42, 95% interval $0.17 to $0.68.">
        <line className="axis" x1="0" x2={width} y1={floor} y2={floor} />
        <line className="goal" x1={x(0)} x2={x(0)} y1="70" y2={floor} />
        <text x={x(0)} y={floor + 20} textAnchor="middle">No email</text>
        {rows.map(([name, mid, low, high, anchor], i) => {
          const sd = (high - low) / 3.92;
          const peak = (0.143 / sd) * 160;
          const curve = Array.from({ length: 81 }, (_, k) => {
            const z = (k - 40) / 12;
            return [x(mid + z * sd), floor - peak * Math.exp(-0.5 * z * z)];
          });
          const bar = floor + 44 + i * 44;
          const side = anchor === "end" ? -6 : 6;
          return (
            <g key={name} className={i ? "is-key" : "is-soft"}>
              <path className="hill" d={`${path(curve)}Z`} />
              <path className="hill-line" d={path(curve)} pathLength="1" />
              <text className="strong" x={x(mid) + side} y={18} textAnchor={anchor}>{name}</text>
              <text className="big" x={x(mid) + side} y={44} textAnchor={anchor}>+${mid.toFixed(2)}</text>
              <line className="range" x1={x(low)} x2={x(high)} y1={bar} y2={bar} />
              <circle className="mark" cx={x(mid)} cy={bar} r="7" />
              <text x={i ? x(low) - 12 : x(high) + 12} y={bar + 5} textAnchor={i ? "end" : "start"}>${low.toFixed(2)} to ${high.toFixed(2)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ga4-funnel-analysis: outputs/results.json, people who reached each step
function FunnelFlow() {
  const [ref, width] = useWidth();
  const steps = [["Viewed a product", 40909], ["Added to cart", 11286, "27.6%"], ["Started checkout", 4985], ["Purchased", 2588]];
  const narrow = width < 440;
  const [left, right] = narrow ? [126, 54] : [150, 84];
  const centre = left + (width - left - right) / 2;
  const half = (people) => (people / 40909) * (width - left - right) / 2;
  const block = 48;
  const gap = 44;
  const top = (i) => i * (block + gap);
  return (
    <div ref={ref}>
      <svg className="chart" width={width} height={top(3) + block} role="img" aria-label="People who reached each step: viewed a product 40,909; added to cart 11,286, or 27.6%; started checkout 4,985; purchased 2,588.">
        {steps.slice(1).map(([name, people], i) => {
          const a = half(steps[i][1]);
          const b = half(people);
          const y0 = top(i) + block;
          const y1 = top(i + 1);
          const m = (y0 + y1) / 2;
          return <path key={name} className="taper" d={`M${centre - a} ${y0}C${centre - a} ${m} ${centre - b} ${m} ${centre - b} ${y1}H${centre + b}C${centre + b} ${m} ${centre + a} ${m} ${centre + a} ${y0}Z`} />;
        })}
        {steps.map(([name, people, share], i) => (
          <g key={name}>
            <rect className="block" x={centre - half(people)} y={top(i)} width={half(people) * 2} height={block} />
            <text className="strong" x="0" y={top(i) + (share ? 20 : 29)}>{name}</text>
            {share && <text x="0" y={top(i) + 40}>{share} of viewers</text>}
            <text className="strong" x={width} y={top(i) + 29} textAnchor="end">{people.toLocaleString("en-US")}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// customer-churn-early-warning-system: outputs/churn_predictions.csv, 1,761 test customers
// counted by churn_probability in steps of 0.05: [stayed, left]
const CHURN = [
  [331, 5], [140, 8], [132, 21], [99, 12], [80, 11], [77, 13], [67, 22], [48, 26], [56, 27], [43, 18],
  [34, 24], [35, 30], [36, 36], [17, 31], [35, 40], [17, 27], [15, 24], [16, 34], [7, 29], [9, 29],
];

function ChurnSpread() {
  const [ref, width] = useWidth();
  const height = 340;
  const floor = height - 46;
  const step = width / CHURN.length;
  const tall = (people) => (people / 336) * (floor - 12);
  const line = step * 6;
  return (
    <div ref={ref}>
      <svg className="chart" width={width} height={height} role="img" aria-label="1,761 test customers counted by predicted chance of leaving. 832 sit above the 0.30 cut-off: 397 of them left and 435 stayed. Below it, 70 left and 859 stayed.">
        {CHURN.map(([stayed, left], i) => (
          <g key={i}>
            <rect className="stayed" x={i * step + 1.5} width={step - 3} y={floor - tall(left + stayed)} height={tall(stayed)} />
            <rect className="mark" x={i * step + 1.5} width={step - 3} y={floor - tall(left)} height={tall(left)} />
          </g>
        ))}
        <line className="axis" x1="0" x2={width} y1={floor} y2={floor} />
        <line className="goal" x1={line} x2={line} y1="0" y2={floor} />
        <text className="big" x={line + 14} y={34}>832 flagged</text>
        <rect className="mark" x={line + 14} y={52} width="14" height="14" /><text x={line + 36} y={64}>397 left</text>
        <rect className="stayed" x={line + 14} y={76} width="14" height="14" /><text x={line + 36} y={88}>435 stayed</text>
        <text x="0" y={floor + 20}>0</text>
        <text className="strong" x={line} y={floor + 20} textAnchor="middle">0.30</text>
        <text x={width} y={floor + 20} textAnchor="end">1</text>
        <text x="0" y={height - 4}>Predicted chance of leaving</text>
      </svg>
    </div>
  );
}

const evidence = {
  "roster-cost": {
    caption: "The cheapest roster that still hits target: chance that every queue hits target every day, for each roster I tested",
    chart: <CostRiskChart />,
  },
  "workforce-planning": {
    caption: "Paid agent-hours a week, and the chance every queue hits target every day",
    chart: <Bars label="Paid agent-hours a week by roster" max={7020} rows={[["Current, two fixed shifts", 6984, "6,984 h, 85.8%"], ["Staggered full-time", 7020, "7,020 h, 97.7%"], ["Recommended, with part-time", 5557.5, "5,558 h, 95.5%", true]]} />,
  },
  "ab-test": { caption: "Extra spend per customer against no email, with 95% intervals. Curves assume a normal spread.", chart: <EffectCurves /> },
  "ga4-funnel": {
    caption: "People who reached each step",
    chart: <FunnelFlow />,
  },
  churn: {
    caption: "Of the 467 test customers who left, the model flagged 397",
    chart: <ChurnSpread />,
  },
};

export function Evidence({ slug }) {
  const { caption, chart } = evidence[slug];
  return <figure className="evidence"><figcaption>{caption}</figcaption>{chart}</figure>;
}

// Rows of bell curves, one per colour of the scale. Drawn once, never animated.
const RANGE = [[0.2, 0.09, 80], [0.36, 0.12, 130], [0.55, 0.1, 190], [0.72, 0.08, 270], [0.88, 0.1, 150]];
const bellPath = ([centre, spread, peak], base) => path(Array.from({ length: 121 }, (_, k) => {
  const at = k / 120;
  return [at * 1440, base - peak * Math.exp(-0.5 * ((at - centre) / spread) ** 2)];
}));

export function BellRange() {
  return (
    <svg className="bell-range" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
      {RANGE.map((bell, i) => <path key={i} d={bellPath(bell, 316)} style={{ stroke: `var(--scale-${i + 1})` }} />)}
    </svg>
  );
}
