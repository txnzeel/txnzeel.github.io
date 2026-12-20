import { CostRiskChart } from "./charts.jsx";
import data from "./graphics-data.json";
import { useWidth } from "./useWidth.js";

// Every number comes from graphics-data.json, which tools/graphics-data.mjs rebuilds
// from the output files in each project's repository.
const { workforce, ab, ga4, churn, fraud, supply } = data;
const count = (value) => value.toLocaleString("en-US");

function Key({ items }) {
  return <ul className="g-key">{items.map(([kind, name]) => <li key={name}><i className={`is-${kind}`} />{name}</li>)}</ul>;
}

// rows: [name, segments [[value, kind]], label, strong]
function Bars({ rows, max, legend }) {
  return (
    <div className="g-bars">
      {legend && <Key items={legend} />}
      <dl>
        {rows.map(([name, segments, label, strong]) => (
          <div key={name} className={strong ? "is-strong" : undefined}>
            <dt>{name}</dt>
            <dd>
              <span className="g-track">{segments.map(([value, kind]) => <i key={kind} className={`is-${kind}`} style={{ width: `${(value / max) * 100}%` }} />)}</span>
              <b>{label}</b>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Two bars a row, before above after. Each row has its own scale.
function BeforeAfter({ rows, legend }) {
  return (
    <div className="g-bars">
      <Key items={legend} />
      <dl>
        {rows.map(([name, note, before, after, label]) => (
          <div key={name}>
            <dt>{name}<small>{note}</small></dt>
            <dd>
              <span className="g-pair">
                <i className="is-soft" style={{ width: "100%" }} />
                <i className="is-solid" style={{ width: `${(after / before) * 100}%` }} />
              </span>
              <b>{label}</b>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// rows: [name, marks [{ mid, low, high, kind }], label]
function Ranges({ rows, from = 0, to, ticks, unit, legend, dense }) {
  const at = (value) => `${((value - from) / (to - from)) * 100}%`;
  return (
    <div className={dense ? "g-ranges is-dense" : "g-ranges"}>
      {legend && <Key items={legend} />}
      <dl>
        {rows.map(([name, marks, label]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <span className="g-lane">
                {marks.map(({ mid, low, high, kind }) => (
                  <span key={kind} className={`g-mark is-${kind}`}>
                    {low !== undefined && <i style={{ left: at(low), width: `${((high - low) / (to - from)) * 100}%` }} />}
                    <em style={{ left: at(mid) }} />
                  </span>
                ))}
              </span>
              {label && <b>{label}</b>}
            </dd>
          </div>
        ))}
      </dl>
      <p className={rows[0][2] ? "g-ticks has-labels" : "g-ticks"} aria-hidden="true"><span>{ticks.map((tick) => <i key={tick} style={{ left: at(tick) }}>{unit(tick)}</i>)}</span></p>
    </div>
  );
}

// rows: [name, values or null], shaded against max. Printed cells step up in shade
// where the text turns light, so every number keeps its contrast.
function Heat({ rows, columns, max, print, across, down }) {
  return (
    <div className="g-heat" style={{ "--columns": columns.length }}>
      {down && <p className="g-axis">{down}</p>}
      <div className="g-grid">
        {rows.flatMap(([name, values]) => [
          <span key={name} className="g-row">{name}</span>,
          ...values.map((value, i) => (value === null ? <span key={`${name}${i}`} /> : (
            <span key={`${name}${i}`} className={value / max > 0.42 ? "g-cell is-dark" : "g-cell"} style={{ "--fill": `${Math.min(value / max, 1) * (print && value / max <= 0.42 ? 66 : 92) + 5}%` }}>{print?.(value)}</span>
          ))),
        ])}
        <span />
        {columns.map((column, i) => <span key={i} className="g-column">{column}</span>)}
      </div>
      {across && <p className="g-axis is-across">{across}</p>}
    </div>
  );
}

// columns: [label, value, text, kind]
function Columns({ columns, max, across }) {
  return (
    <div className="g-columns">
      <div className="g-plot">
        {columns.map(([label, value, text, kind], i) => (
          <span key={i} className="g-col">
            {text && <b>{text}</b>}
            <i className={`is-${kind}`} style={{ height: `${(value / max) * 84}%` }} />
            {label && <span>{label}</span>}
          </span>
        ))}
      </div>
      {across && <p className="g-axis is-across">{across}</p>}
    </div>
  );
}

// series: [points, kind]
function Lines({ series, xs, ys, x, y, across, markAt, marks = [] }) {
  const [ref, width] = useWidth();
  const height = 360;
  const pad = { top: 16, right: 12, bottom: 48, left: 46 };
  const px = (value) => pad.left + ((value - xs[0]) / (xs.at(-1) - xs[0])) * (width - pad.left - pad.right);
  const py = (value) => height - pad.bottom - ((value - ys[0]) / (ys.at(-1) - ys[0])) * (height - pad.top - pad.bottom);
  const anchor = (i) => (i === 0 ? "start" : i === xs.length - 1 ? "end" : "middle");
  return (
    <div ref={ref}>
      <svg className="chart g-lines" width={width} height={height} aria-hidden="true">
        {ys.map((tick) => (
          <g key={tick}>
            <line className="grid" x1={pad.left} x2={width - pad.right} y1={py(tick)} y2={py(tick)} />
            <text x={pad.left - 10} y={py(tick) + 5} textAnchor="end">{y(tick)}</text>
          </g>
        ))}
        {xs.map((tick, i) => <text key={tick} x={px(tick)} y={height - 24} textAnchor={anchor(i)}>{x(tick)}</text>)}
        {markAt && <line className="goal" x1={px(markAt)} x2={px(markAt)} y1={pad.top} y2={height - pad.bottom} />}
        {series.map(([points, kind]) => <path key={kind} className={`line-${kind}`} d={points.map(([a, b], i) => `${i ? "L" : "M"}${px(a)} ${py(b)}`).join("")} />)}
        {marks.map((value) => <circle key={value} className="mark" cx={px(markAt)} cy={py(value)} r="6" />)}
      </svg>
      <p className="g-axis">{across}</p>
    </div>
  );
}

const SLOTS = Array.from({ length: 28 }, (_, i) => 8 + i / 2);
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Monday() {
  return (
    <div className="g-stack">
      <Key items={[["soft", "Average past Monday"], ["solid", "Recommended roster"]]} />
      {workforce.monday.map(([queue, past, plan]) => {
        const top = Math.max(...past, ...plan);
        const steps = (values) => `M0 60${values.map((value, i) => `L${i * 10} ${60 - (value / top) * 56}H${i * 10 + 10}`).join("")}V60`;
        return (
          <div key={queue}>
            <p><strong>{queue}</strong><span>peak {Math.round(Math.max(...past))} before, {Math.max(...plan)} now</span></p>
            <svg viewBox="0 0 280 60" preserveAspectRatio="none" aria-hidden="true"><path className="area" d={steps(past)} /><path className="edge" d={steps(plan)} /></svg>
          </div>
        );
      })}
      <p className="g-hours" aria-hidden="true"><span>08:00</span><span>15:00</span><span>22:00</span></p>
    </div>
  );
}

const SCENARIO = {
  impossible_travel: "Impossible travel", velocity_attack: "Velocity attack", card_testing: "Card testing",
  high_risk_merchant: "High-risk merchant", account_takeover: "Account takeover", fraud_ring: "Fraud ring",
};
const LOOKALIKE = {
  rapid_velocity: "Several payments in a row", impossible_travel_lookalike: "Fast travel", new_device: "New device",
  large_vs_customer_baseline: "Unusually large payment", far_from_home: "Far from home", late_night: "Late at night",
  high_risk_merchant: "Risky merchant type",
};
const DRIVER = {
  numeric__customer_device_prior_uses: "Times this customer used the device", numeric__distance_from_home_km: "Distance from home",
  numeric__amount_to_typical_ratio: "Amount against their usual", numeric__travel_speed_kmh: "Travel speed since last payment",
  numeric__merchant_risk_score: "Merchant risk score", numeric__amount_inr: "Amount",
  numeric__amount_to_income_ratio: "Amount against income", numeric__device_global_prior_uses: "Times anyone used the device",
};
const BOUGHT = { "Mens only": "Bought men’s only", "Womens only": "Bought women’s only", Both: "Bought both" };
const OFFER = {
  "Offer annual contract incentive": "Annual contract incentive", "Launch onboarding support and early retention offer": "Onboarding support and early offer",
  "Offer complimentary technical support": "Free technical support", "Offer online security upgrade": "Online security upgrade",
  "Offer personalized pricing or service bundle": "Personal price or bundle", "Offer automatic payment enrollment incentive": "Automatic payment incentive",
};

// Three bands whose heights are the rupees.
function FraudValue() {
  const names = [["Blocked", "solid"], ["Sent to review", "mid"], ["Let through", "soft"]];
  return (
    <div className="g-value">
      {fraud.value.map((value, i) => (
        <div key={names[i][0]} className={`is-${names[i][1]}`} style={{ flexGrow: value }}>
          <strong>₹{value.toFixed(1)}L</strong>
          <span>{names[i][0]}<small>{count(fraud.count[i])} payments</small></span>
        </div>
      ))}
    </div>
  );
}

function Workflow() {
  const steps = [
    ["Upload", "CSV, XLSX, JSON or TSV"], ["Clean", "Automatic validation"], ["KPIs", "Worked out for you"],
    ["Forecast", "ARIMA, 95% intervals"], ["Segments", "RFM and K-Means"], ["Ask", "AI answers from your files"],
  ];
  return <ol className="g-flow">{steps.map(([name, note]) => <li key={name}><strong>{name}</strong><span>{note}</span></li>)}</ol>;
}

const MONTH = { "01": "Jan", 11: "Nov", 12: "Dec" };
const day = (date) => `${Number(date.slice(8))} ${MONTH[date.slice(5, 7)]}`;

function TrackingDays() {
  const { tracking, window: used } = ga4;
  const most = Math.max(...tracking.map((row) => row[1]));
  const first = tracking.findIndex(([date]) => date === used.start);
  return (
    <div>
      <Key items={[["solid", "61 clean days, used"], ["soft", "Left out"]]} />
      <div className="g-days" aria-hidden="true">
        {tracking.map(([date, events]) => <i key={date} className={date >= used.start && date <= used.end ? "is-solid" : "is-soft"} style={{ height: `${Math.max((events / most) * 100, 0.6)}%` }} />)}
      </div>
      <p className="g-hours is-placed" aria-hidden="true"><span>{day(tracking[0][0])}</span><span style={{ left: `${(first / tracking.length) * 100}%` }}>{day(used.start)}</span><span>{day(tracking.at(-1)[0])}</span></p>
    </div>
  );
}

const shade = (strong) => (strong ? "solid" : "soft");
const share = (parts) => { const all = parts.reduce((sum, n) => sum + n, 0); return parts.map((n) => (n / all) * 100); };
const thousands = (dollars) => `$${(dollars / 1000).toFixed(1)}k`;

const graphics = {
  "workforce/missed": () => <Heat max={70} rows={DAYS.map((name, i) => [name, workforce.missed[i]])} columns={SLOTS.map((hour) => ([8, 12, 17, 21].includes(hour) ? `${String(hour).padStart(2, "0")}:00` : ""))} across="Darker means the target was missed in more weeks. Worst: Wednesday 17:00, 67%." />,
  "workforce/risk": () => <CostRiskChart />,
  "workforce/monday": () => <Monday />,
  "workforce/plans": () => {
    const names = ["Current, two fixed shifts", "Staggered full-time", "With part-time, Erlang C", "With part-time, Erlang A", "Recommended"];
    return <Bars max={7020} rows={workforce.plans.map(([, hours, chance], i) => [names[i], [[hours, shade(i === 4)]], `${count(hours)} h, ${chance}%`, i === 4])} />;
  },
  "workforce/forecast": () => <Ranges from={10} to={30} ticks={[10, 15, 20, 25, 30]} unit={(tick) => `${tick}%`} legend={[["solid", "4-week median"], ["mid", "Gradient boosting"], ["open", "Last week repeated"]]} rows={workforce.forecast.map(([queue, median, boost, last]) => [queue, [{ mid: last, kind: "open" }, { mid: median, kind: "solid" }, { mid: boost, kind: "mid" }]])} />,

  "ab/visits": () => <Columns max={18.3} columns={ab.visits.map(([name, rate], i) => [name, rate, `${rate}%`, shade(i === 2)])} />,
  "ab/segments": () => <Ranges to={16} ticks={[0, 4, 8, 12, 16]} unit={(tick) => `+${tick}`} legend={[["solid", "Men’s email"], ["open", "Women’s email"]]} rows={ab.segments.map(([name, mens, womens]) => [BOUGHT[name], [[mens, "solid is-up"], [womens, "open is-down"]].map(([[mid, low, high], kind]) => ({ mid, low, high, kind }))])} />,
  "ab/uplift": () => (
    <div>
      <Key items={[["solid", "Simple rule"], ["mid", "Uplift model"], ["dash", "Random order"]]} />
      <Lines xs={[0, 30, 60, 100]} ys={[0, 2, 4, 6, 8]} x={(tick) => `${tick}%`} y={(tick) => tick} across="Extra visits per 100 customers, by share of customers emailed, best first" series={[[ab.uplift[2], "dash"], [ab.uplift[0], "mid"], [ab.uplift[1], "solid"]]} />
    </div>
  ),
  "ab/profit": () => <Heat max={100} rows={ab.profit.map(([margin, row]) => [`${margin * 100}%`, row])} columns={ab.costs.map((cost) => `$${cost.toFixed(2)}`)} print={(value) => (value > 99 ? ">99%" : value < 1 ? "<1%" : `${Math.round(value)}%`)} down="Profit margin" across="Cost of one email" />,
  "ab/power": () => <Lines xs={[20000, 50000, 75000, 100000]} ys={[0, 20, 40, 60, 80, 100]} x={(tick) => `${tick / 1000}k`} y={(tick) => `${tick}%`} across={`Customers per group. The dashed line is the formula’s answer, ${count(ab.formula)}.`} series={[[ab.power, "solid"]]} markAt={ab.formula} />,

  "ga4/lost": () => <Bars max={ga4.lost[0][2]} rows={ga4.lost.map(([from, , lost, kept], i) => [from, [[lost, shade(i === 0)]], `${count(lost)} lost, ${kept}% go on`, i === 0])} />,
  "ga4/categories": () => <Ranges dense to={70} ticks={[0, 20, 40, 60]} unit={(tick) => `${tick}%`} rows={ga4.categories.filter(([name], i, all) => i < 5 || name === "Apparel" || i >= all.length - 3).map(([name, mid, low, high]) => [name, [{ mid, low, high, kind: "solid" }], `${mid}%`])} />,
  "ga4/lifts": () => <Ranges to={21500} ticks={[0, 5000, 10000, 15000, 20000]} unit={(tick) => `$${tick / 1000}k`} rows={ga4.lifts.map(([lift, low, mid, high]) => [`+${lift}% add to cart`, [{ mid, low, high, kind: "solid" }], `${thousands(low)} to ${thousands(high)}`])} />,
  "ga4/cohorts": () => <Heat max={5.6} rows={ga4.cohorts.map(([week, row]) => [day(week), row])} columns={[1, 2, 3, 4, 5, 6, 7, 8]} print={(value) => value.toFixed(1)} down="First visit in the week of" across="Weeks later. Each cell is the percentage who came back." />,
  "ga4/test": () => <Columns max={20} columns={ga4.test.map(([lift, , weeks]) => [`+${lift}%`, weeks, `${weeks} weeks`, shade(lift === 7.5)])} across={`Smallest lift the test could detect. +7.5% needs ${count(ga4.test[2][1])} viewers a group.`} />,
  "ga4/tracking": () => <TrackingDays />,

  "churn/contract": () => <Columns max={43} columns={churn.contract.map(([name, rate], i) => [name, rate, `${rate}%`, shade(i === 0)])} />,
  "churn/tenure": () => <Columns max={54} columns={churn.tenure.map(([start, rate], i) => [i % 3 === 0 ? String(start) : "", rate, i === 0 || i === 11 ? `${Math.round(rate)}%` : "", shade(i === 0)])} across="Months as a customer, in six-month steps" />,
  "churn/cuts": () => (
    <div>
      <Key items={[["solid", "Leavers caught"], ["mid", "Customers contacted"]]} />
      <Lines xs={[0.05, 0.3, 0.6, 0.95]} ys={[0, 25, 50, 75, 100]} x={(tick) => tick.toFixed(2)} y={(tick) => `${tick}%`} across="Cut-off on the predicted chance of leaving" series={[[churn.cuts.map(([cut, picked]) => [cut, picked]), "mid"], [churn.cuts.map(([cut, , caught]) => [cut, caught]), "solid"]]} markAt={0.3} marks={[85, 47.2]} />
    </div>
  ),
  "churn/actions": () => <Bars max={churn.actions[0][1]} rows={churn.actions.map(([name, people], i) => [OFFER[name], [[people, shade(i < 2)]], `${people} customers`])} />,

  "fraud/value": () => <FraudValue />,
  "fraud/scenarios": () => <Bars max={100} legend={[["solid", "Blocked"], ["mid", "Sent to review"], ["soft", "Let through"]]} rows={fraud.scenarios.map(([name, ...parts]) => [name, share(parts), parts.reduce((sum, n) => sum + n, 0)]).sort((a, b) => b[1][0] - a[1][0]).map(([name, parts, all]) => [SCENARIO[name], [[parts[0], "solid"], [parts[1], "mid"], [parts[2], "soft"]], `${all} cases`])} />,
  "fraud/bands": () => <Columns max={100} columns={fraud.bands.map(([band, rate], i) => [String(Number(band.slice(1).split(",")[0])), rate, `${rate < 1 ? rate : Math.round(rate)}%`, shade(i > 2)])} across="Model score, from. The first band holds 108,544 payments; the last holds 490." />,
  "fraud/lookalikes": () => <Bars max={40} rows={[...fraud.lookalikes].sort((a, b) => b[2] - a[2]).map(([name, , reviewed, blocked]) => [LOOKALIKE[name], [[reviewed, "solid"]], `${reviewed}% held, ${blocked}% blocked`])} />,
  "fraud/drivers": () => <Bars max={1.4} rows={fraud.drivers.map(([name, weight], i) => [DRIVER[name], [[weight, shade(i < 2)]], weight.toFixed(2)])} />,
  "fraud/latency": () => <Bars max={8} rows={fraud.latency.map((time, i) => [["Half of requests within", "95% within", "99% within"][i], [[time, shade(i === 1)]], `${time} ms`, i === 1])} />,

  "supply/cost": () => <BeforeAfter legend={[["soft", "Cost before"], ["solid", "Cost after"]]} rows={supply.cost.map(([name, products, before, after]) => [`${name} risk`, `${count(products)} products`, before, after, `₹${before.toFixed(1)}L to ₹${after.toFixed(1)}L`])} />,
  "supply/lost": () => <BeforeAfter legend={[["soft", "Lost sales before"], ["solid", "Lost sales after"]]} rows={supply.lost.map(([name, before, after]) => [`${name} risk`, `${Math.round((1 - after / before) * 100)}% fewer`, before, after, `${count(before)} to ${count(after)}`])} />,
  "supply/errors": () => <Columns max={Math.max(...supply.errors)} columns={supply.errors.map((products, i) => [i === 20 ? "100%+" : i % 5 === 0 ? `${i * 5}%` : "", products, i === 1 || i === 20 ? count(products) : "", shade(i < 2)])} across="Forecast error (WAPE), in steps of 5 points" />,
  "supply/stress": () => <Bars max={supply.stress[0][1]} rows={supply.stress.map(([name, units, filled], i) => [{ "Combined Stress": "Combined stress", "Demand Surge": "Demand surge", "Supplier Disruption": "Supplier disruption" }[name], [[units, shade(i === 0)]], `${count(units)} units, ${filled}% filled`])} />,
  "supply/robust": () => <Bars max={supply.robust.Fragile} rows={["Fragile", "Watch", "Acceptable", "Robust"].map((name, i) => [name, [[supply.robust[name], shade(i === 0)]], `${count(supply.robust[name])} products`])} />,
  "supply/actions": () => <Bars max={1747} rows={supply.actions.map(([, products], i) => [["Act now", "High priority", "Planned"][i], [[products, shade(i < 2)]], `${count(products)} products`])} />,

  "tr/flow": () => <Workflow />,
};

export function Graphic({ name, title, caption }) {
  return (
    <figure className="evidence plate">
      <figcaption>{title}{caption && <small>{caption}</small>}</figcaption>
      {graphics[name]()}
    </figure>
  );
}
