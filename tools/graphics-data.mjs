// Rebuilds src/graphics-data.json from the output files in each project's own repository.
// Run: node tools/graphics-data.mjs
// It stops if a figure no longer matches what the site says.
import { writeFileSync } from "node:fs";

const RAW = "https://raw.githubusercontent.com/txnzeel";
const text = async (path) => {
  const response = await fetch(`${RAW}/${path}`);
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return response.text();
};
const split = (line) => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]).slice(0, line.split(",").length);
const csv = async (path) => {
  const [head, ...lines] = (await text(path)).replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const names = split(head);
  return lines.map((line) => Object.fromEntries(split(line).map((value, i) => [names[i], value])));
};
const json = async (path) => JSON.parse((await text(path)).replace(/\bNaN\b/g, "null"));
const round = (value, places = 1) => Number((+value).toFixed(places));
const tally = (rows, key) => rows.reduce((sum, row) => { const k = key(row); sum[k] = (sum[k] || 0) + 1; return sum; }, {});
const check = (name, got, want) => {
  if (String(got) !== String(want)) throw new Error(`${name}: got ${got}, expected ${want}`);
  console.log("ok", name, got);
};
const out = {};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = Array.from({ length: 28 }, (_, i) => `${String(8 + (i >> 1)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

// ---- workforce-planning-engine
{
  const at = "workforce-planning-engine/HEAD";
  const history = await csv(`${at}/data/acd_history.csv`);
  const ordinary = history.filter((r) => r.is_holiday === "0" && +r.offered > 0);
  const missed = DAYS.map((day) => SLOTS.map((slot) => {
    const weeks = ordinary.filter((r) => r.queue === "Billing" && r.dow === day && r.interval === slot);
    return weeks.length ? Math.round((weeks.filter((r) => r.answered_within_20s / r.offered < 0.8).length / weeks.length) * 100) : 0;
  }));
  const worst = await csv(`${at}/outputs/sql/02_where_service_breaks.csv`);
  for (const row of worst.filter((r) => r.queue === "Billing").slice(0, 5)) {
    check(`Billing ${row.dow} ${row.interval} weeks missed`, missed[DAYS.indexOf(row.dow)][SLOTS.indexOf(row.interval)], Math.round(row.pct_weeks_missed));
  }
  const roster = await csv(`${at}/outputs/recommended_roster.csv`);
  check("recommended paid hours", roster.reduce((sum, r) => sum + r.agents * (r.contract.startsWith("Full") ? 45 : 22.5), 0), 5557.5);
  const monday = ["Billing", "Tech Support", "Sales"].map((queue) => [queue,
    SLOTS.map((slot) => {
      const past = ordinary.filter((r) => r.queue === queue && r.dow === "Mon" && r.interval === slot);
      return round(past.reduce((sum, r) => sum + +r.agents_scheduled, 0) / past.length);
    }),
    SLOTS.map((slot) => roster.filter((r) => r.queue === queue && !r.days_off.includes("Mon") && r.start <= slot && slot < r.end).reduce((sum, r) => sum + +r.agents, 0)),
  ]);
  const plans = await csv(`${at}/outputs/plan_comparison.csv`);
  const forecast = await csv(`${at}/outputs/forecast_backtest.csv`);
  out.workforce = {
    missed, monday,
    plans: plans.map((p) => [p.plan, +p.paid_hours_week, round(p.p_clean_week * 100)]),
    forecast: ["Billing", "Tech Support", "Sales"].map((queue) => [queue, ...["4-week median profile", "Gradient boosting", "Last week"].map((model) => round(forecast.find((r) => r.queue === queue && r.model === model).interval_wape * 100))]),
  };
}

// ---- hillstrom-ab-test
{
  const at = "hillstrom-ab-test/HEAD/outputs";
  const results = await json(`${at}/results.json`);
  const visit = (arm) => results.lift.find((r) => r.comparison.startsWith(arm) && r.outcome === "visit");
  const segments = (await csv(`${at}/segment_effects.csv`)).filter((r) => r.dimension === "bought");
  const curves = await csv(`${at}/uplift_curves.csv`);
  const power = Object.entries(results.next_test_plan.simulated_power).map(([n, p]) => [+n, round(p * 100)]);
  out.ab = {
    visits: [["No email", round(visit("Mens").control * 100)], ["Women’s email", round(visit("Womens").treat * 100)], ["Men’s email", round(visit("Mens").treat * 100)]],
    segments: ["Mens only", "Womens only", "Both"].map((level) => [level, ...["Mens", "Womens"].map((arm) => {
      const r = segments.find((x) => x.level === level && x.arm.startsWith(arm));
      return [r.visit_diff, r.visit_low, r.visit_high].map((v) => round(v * 100));
    })]),
    uplift: ["Model", "Simple rule", "Random order"].map((name) => curves.map((r) => [round(r.share_emailed * 100), round(r[`Mens E-Mail|${name}`] * 100, 2)])),
    profit: [0.5, 0.4, 0.3, 0.2].map((m) => [m, results.profit_grid.filter((r) => r.margin === m).map((r) => round(r.p_profit * 100))]),
    costs: results.profit_grid.filter((r) => r.margin === 0.2).map((r) => r.cost_per_email),
    power, formula: Math.round(results.next_test_plan.n_per_group_spend_formula),
  };
  check("formula size", out.ab.formula, 31619);
  check("women’s email, men’s-only buyers", out.ab.segments[0][2][0], 1.1);
}

// ---- ga4-funnel-analysis
{
  const at = "ga4-funnel-analysis/HEAD/outputs";
  const results = await json(`${at}/results.json`);
  const tracking = await csv(`${at}/marts/mart_tracking_health.csv`);
  check("view to cart", round(results.funnel.steps[1].rate * 100), 27.6);
  out.ga4 = {
    lost: results.funnel.steps.slice(1).map((step) => [step.from_step, step.step, step.lost, round(step.rate * 100)]),
    categories: results.category.rows.filter((r) => r.category !== "(not set)").map((r) => [r.category, ...[r.rate, r.low, r.high].map((v) => round(v * 100))]),
    lifts: results.opportunity.scenarios.map((r) => [r.relative_lift * 100, ...["low", "mid", "high"].map((k) => Math.round(r.extra_revenue_usd[k]))]),
    cohorts: Object.entries(results.cohorts.retention_matrix).map(([week, row]) => [week, Array.from({ length: 8 }, (_, i) => (row[i + 1] === undefined ? null : round(row[i + 1] * 100)))]).filter(([, row]) => row[0] !== null),
    test: results.next_test.rows.map((r) => [r.relative_lift * 100, r.n_per_arm, r.weeks_rounded_up]),
    tracking: tracking.map((r) => [r.event_date, +r.add_to_cart]),
    window: results.tracking.window,
  };
}

// ---- customer-churn-early-warning-system
{
  const at = "customer-churn-early-warning-system/HEAD";
  const all = await csv(`${at}/data/churn_data.csv`);
  const test = await csv(`${at}/outputs/churn_predictions.csv`);
  const left = (rows) => round((rows.filter((r) => r.Churn === "Yes" || r.Churn === "1").length / rows.length) * 100);
  const gone = test.filter((r) => r.Churn === "1");
  const flagged = (cut) => test.filter((r) => +r.churn_probability >= cut);
  check("customers", all.length, 7043);
  check("flagged at 0.30", flagged(0.3).length, 832);
  check("leavers flagged", flagged(0.3).filter((r) => r.Churn === "1").length, 397);
  out.churn = {
    contract: ["Month-to-month", "One year", "Two year"].map((name) => { const rows = all.filter((r) => r.Contract === name); return [name, left(rows), rows.length]; }),
    tenure: Array.from({ length: 12 }, (_, i) => { const rows = all.filter((r) => +r.tenure > i * 6 && +r.tenure <= i * 6 + 6); return [i * 6 + 1, left(rows)]; }),
    cuts: Array.from({ length: 19 }, (_, i) => { const cut = round((i + 1) * 0.05, 2); const picked = flagged(cut); return [cut, round((picked.length / test.length) * 100), round((picked.filter((r) => r.Churn === "1").length / gone.length) * 100)]; }),
    actions: Object.entries(tally(flagged(0.3), (r) => r.recommended_action)).sort((a, b) => b[1] - a[1]),
  };
}

// ---- fraud-risk-engine
{
  const at = "fraud-risk-engine/HEAD/reports";
  const sum = await json(`${at}/model_evaluation/evaluation_summary.json`);
  const scenarios = await csv(`${at}/model_evaluation/scenario_performance.csv`);
  const total = (key) => scenarios.reduce((n, r) => n + +r[key], 0);
  check("fraud cases", total("fraud_transactions"), sum.fraud_transactions);
  check("blocked fraud", total("blocked"), sum.true_positive_blocks);
  check("block precision", round(sum.block_precision * 100), 95.3);
  const bands = await csv(`${at}/model_evaluation/score_bands.csv`);
  const latency = (await json(`${at}/inference/replay_benchmark.json`)).latency_ms;
  check("p95 latency", round(latency.p95), 7.4);
  out.fraud = {
    value: ["blocked_fraud_value_inr", "review_fraud_value_inr", "allowed_fraud_value_inr"].map((k) => round(sum[k] / 1e5)),
    count: [sum.true_positive_blocks, sum.review_fraud_transactions, sum.fraud_transactions - sum.true_positive_blocks - sum.review_fraud_transactions],
    scenarios: scenarios.map((r) => [r.fraud_scenario, +r.blocked, +r.reviewed, +r.allowed]),
    bands: bands.map((r) => [r.score_band, round(r.observed_fraud_rate * 100), +r.transactions]),
    lookalikes: (await csv(`${at}/model_evaluation/hard_negative_performance.csv`)).map((r) => [r.hard_negative_type, +r.transactions, round(r.review_rate * 100), round(r.false_block_rate * 100, 2)]),
    drivers: (await csv(`${at}/shap_feature_importance.csv`)).slice(0, 8).map((r) => [r.feature, round(r.mean_abs_shap, 2)]),
    latency: [latency.p50, latency.p95, latency.p99].map((v) => round(v)),
  };
}

// ---- supply-chain-intelligence
{
  const at = "supply-chain-intelligence/HEAD/data/processed";
  const classes = await csv(`${at}/optimization_summary.csv`);
  const forecasts = await csv(`${at}/forecasts/forecast_summary.csv`);
  const errors = forecasts.map((r) => r.validation_wape * 100).sort((a, b) => a - b);
  check("products", errors.length, 2000);
  check("mean WAPE", round(errors.reduce((a, b) => a + b) / errors.length), 16.7);
  check("median WAPE", round((errors[999] + errors[1000]) / 2), 9.8);
  check("modelled saving, lakh", round(classes.reduce((n, r) => n + (r.total_baseline_cost - r.total_optimized_cost), 0) / 1e5, 2), 10.66);
  const scenarios = await csv(`${at}/scenario_summary.csv`);
  const order = ["Critical", "High", "Medium", "Low"];
  out.supply = {
    cost: order.map((name) => { const r = classes.find((x) => x.risk_class === name); return [name, +r.products, round(r.total_baseline_cost / 1e5, 2), round(r.total_optimized_cost / 1e5, 2)]; }),
    lost: order.map((name) => { const r = classes.find((x) => x.risk_class === name); return [name, +r.total_baseline_lost_sales, +r.total_optimized_lost_sales]; }),
    errors: Array.from({ length: 21 }, (_, i) => errors.filter((e) => (i === 20 ? e >= 100 : e >= i * 5 && e < i * 5 + 5)).length),
    stress: scenarios.filter((r) => r.scenario !== "Optimized Policy").map((r) => [r.scenario, +r.total_lost_sales_increase, round(r.avg_fill_rate * 100)]).sort((a, b) => b[1] - a[1]),
    robust: (await json(`${at}/modeling/monte_carlo_summary.json`)).policy_robustness,
    actions: (await csv(`${at}/executive_action_summary.csv`)).map((r) => [r.action_priority, +r.products]),
  };
}

writeFileSync(new URL("../src/graphics-data.json", import.meta.url), `${JSON.stringify(out)}\n`);
