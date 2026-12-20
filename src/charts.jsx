import { useEffect, useRef, useState } from "react";

// workforce-planning-engine: outputs/risk_grid.csv and outputs/plan_comparison.csv
// [monthly cost in ₹ lakh, chance in % that every queue hits target every day]
const PLANS = [
  [29.95, 0], [31.36, 0.6], [32.92, 13.1], [34.63, 45.5],
  [31.98, 5.1], [33.54, 27.8], [35.1, 52.6], [36.5, 77.3],
];
const BEST_LINE = [[33.85, 28.5], [35.57, 66.7], [36.97, 86.7], [38.53, 95.5]];
const CURRENT = [48.42, 85.8];
const STAGGERED = [48.67, 97.7];

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(520);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

// Drawn at its real pixel width so the labels stay readable on a phone.
export function CostRiskChart() {
  const [ref, width] = useWidth();
  const height = 330;
  const pad = { top: 22, right: 14, bottom: 48, left: 44 };
  const x = (cost) => pad.left + ((cost - 29) / 21) * (width - pad.left - pad.right);
  const y = (chance) => height - pad.bottom - (chance / 100) * (height - pad.top - pad.bottom);
  const narrow = width < 440;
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

function Intervals() {
  // hillstrom-ab-test: outputs/results.json, spend per customer against no email
  const rows = [["Men’s email", 0.77, 0.49, 1.05], ["Women’s email", 0.42, 0.17, 0.68]];
  const at = (value) => `${(value / 1.2) * 100}%`;
  return (
    <dl className="intervals" aria-label="Extra spend per customer with 95% intervals">
      {rows.map(([name, mid, low, high], i) => (
        <div key={name} className={i === 0 ? "is-key" : undefined}>
          <dt>{name}</dt>
          <dd>
            <span className="track"><i style={{ left: at(low), width: at(high - low) }} /><em style={{ left: at(mid) }} /></span>
            <b>+${mid.toFixed(2)}</b>
            <small>${low.toFixed(2)} to ${high.toFixed(2)}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const evidence = {
  "workforce-planning": {
    caption: "Paid agent-hours a week, and the chance every queue hits target every day",
    chart: <Bars label="Paid agent-hours a week by roster" max={7020} rows={[["Current, two fixed shifts", 6984, "6,984 h · 85.8%"], ["Staggered full-time", 7020, "7,020 h · 97.7%"], ["Recommended, with part-time", 5557.5, "5,558 h · 95.5%", true]]} />,
  },
  "ab-test": { caption: "Extra spend per customer against no email, 95% interval", chart: <Intervals /> },
  "ga4-funnel": {
    caption: "People who reached each step",
    chart: <Bars label="People who reached each funnel step" max={40909} rows={[["Viewed a product", 40909, "40,909"], ["Added to cart", 11286, "11,286 · 27.6%", true], ["Started checkout", 4985, "4,985"], ["Purchased", 2588, "2,588"]]} />,
  },
  churn: {
    caption: "Share of 1,761 test customers",
    chart: <Bars label="Share of test customers" max={100} rows={[["Flagged by the model", 47.2, "47.2%", true], ["Actually left", 26.5, "26.5%"]]} />,
  },
};

export function Evidence({ slug }) {
  const { caption, chart } = evidence[slug];
  return <figure className="evidence"><figcaption>{caption}</figcaption>{chart}</figure>;
}
