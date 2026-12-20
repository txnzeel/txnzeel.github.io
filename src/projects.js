// Numbers come from each project’s own outputs; see the linked repositories.
// Keep the `data` label accurate: it is shown wherever results appear.
export const projects = [
  {
    slug: "workforce-planning",
    title: "Workforce Planning Engine",
    type: "Contact-centre workforce planning",
    data: "Synthetic data",
    featured: true,
    finding: "Adding part-time shifts cut paid hours by 20.4% against a two-shift roster, and made it more likely that every queue hits its target.",
    short: "Plans shifts for a simulated contact centre with three queues. It forecasts calls, works out how many agents are needed, builds the weekly roster and tests it against 1,000 possible weeks.",
    accent: "#ff8a3d",
    metric: "−20%",
    metricLabel: "paid agent-hours",
    github: "https://github.com/txnzeel/workforce-planning-engine",
    live: "https://txnzeel.github.io/demos/workforce-planner/",
    tags: ["SQL", "DuckDB", "Python", "Gradient boosting", "Erlang A", "Integer programming", "Monte Carlo", "Power BI model"],
    stats: [
      ["−20.4%", "paid agent-hours vs current method"],
      ["₹9.9L", "monthly saving at ₹160/agent-hour"],
      ["95.5%", "chance every queue hits target all week (was 85.8%)"],
      ["<0.5 pp", "Erlang A vs simulation gap"]
    ],
    disclaimer: "Portfolio simulation: call volumes and performance are synthetic, built to behave like a real ACD export. Costs assume ₹160 per paid agent-hour; the percentage results do not depend on it. The −20% is measured against a two-fixed-shift roster defined in the project; a staggered full-time roster alone reaches a 97.7% clean-week chance at about the same cost, so most of the saving comes from adding part-time shifts.",
    headings: {
      problem: "Too many agents most of the day, too few at 17:00",
      gallery: "Twelve rosters, scored on cost and risk",
      method: "From call history to a tested roster"
    },
    problem: "In this simulation, the centre spent ₹48L a month on agents and still missed its 80/20 service level at peak hours. Its roster used two fixed shifts sized by rule of thumb and Erlang C, which assumes no caller ever hangs up. SQL on the call history showed the contradiction: 81–86% of half-hours carried at least two idle agents, yet Billing missed target at 17:00 in up to two-thirds of weeks, exactly when the morning shift left during the evening peak.",
    solution: ["Diagnosed 300k calls of history with five DuckDB SQL queries: weekly KPIs, where service breaks, staffing gap against what actually arrived, and holiday and campaign impact.", "Backtested three forecasting models on four held-out weeks and chose the best per queue (13.9–21.3% half-hourly WAPE), then modelled forecast error at day and interval level.", "Converted forecasts into agents with Erlang A, a staffing formula that allows for callers who hang up, solved exactly and validated against a discrete-event simulation; Erlang C would have asked for 9.5% more.", "Built the weekly roster as an integer programme over shift starts, 9h and 4.5h shifts and consecutive days off, then stress-tested 12 plans across 1,000 simulated weeks of demand and absence to pick the cheapest with a 90%+ chance of meeting target every day."],
    capabilities: [
      ["Forecasting with known error", "Per-queue model selection from rolling backtests, with error split into day and interval components so plans carry an explicit risk level."],
      ["Staffing and rostering", "Erlang A requirements, shrinkage, and an optimised tour schedule that follows the demand curve instead of fixed shifts."],
      ["SQL and BI layer", "DuckDB diagnosis queries and a Power BI-ready star schema (fact_interval with date, queue and time dimensions)."]
    ],
    images: [
      ["projects/workforce/cost_vs_risk.png", "Cost vs risk", "Twelve roster plans scored over 1,000 simulated weeks: monthly cost against the chance every queue meets 80/20 every day."],
      ["projects/workforce/monday_roster.png", "Roster vs requirement", "Monday by queue: the current two-shift roster against the optimised roster and the heads actually needed."],
      ["projects/workforce/forecast_backtest.png", "Forecast backtest", "Half-hourly error of three models on four held-out weeks, used to choose a model per queue."],
      ["projects/workforce/erlang_c_vs_a.png", "Erlang C vs Erlang A", "Ignoring callers who hang up overstates the requirement through the day."]
    ]
  },
  {
    slug: "ab-test",
    title: "Email A/B Test Decision",
    type: "Experimentation & causal inference",
    data: "Public data",
    featured: true,
    finding: "Send the men’s email to everyone, and don’t build a targeting model yet.",
    short: "Reads out a randomised email test on 64,000 customers: whether to trust it, which email won, whether targeting is worth building, and how big the next test must be.",
    accent: "#ffd166",
    metric: "+$0.77",
    metricLabel: "spend per customer, men's email",
    github: "https://github.com/txnzeel/hillstrom-ab-test",
    live: "https://txnzeel.github.io/demos/ab-test-readout/dashboard/",
    tags: ["A/B testing", "Python", "SQL", "DuckDB", "statsmodels", "Uplift modelling", "Bootstrap", "Power analysis"],
    stats: [
      ["64,000", "customers randomised"],
      ["+$0.77", "spend per customer (95% CI $0.49–$1.05)"],
      ["0.90", "sample-ratio check p-value"],
      ["~50k", "per group needed by simulation (formula: 31.6k)"]
    ],
    disclaimer: "Public dataset: Kevin Hillstrom's MineThatData E-Mail Analytics Challenge (2008), 64,000 customers over two weeks, spend in US dollars. Margin and email cost are not in the data, so profit is shown across assumed ranges, not as one figure.",
    headings: {
      problem: "“Did it work?” is only the first question",
      gallery: "The readout, from trust checks to next test",
      method: "Check the test first, then read the result"
    },
    problem: "A retailer randomly sent customers a men's email, a women's email, or nothing. The real questions go past 'did it work?': which email to send, to whom, whether a targeting model is worth building, whether it pays for itself, and how big the next test must be. Most A/B write-ups stop at a p-value; this one ends in a decision a CRM manager can act on, and says plainly where the evidence is weak.",
    solution: ["Checked the test before reading any result: sample-ratio mismatch (p = 0.90), balance on pre-test variables (largest standardised difference 0.014) and 13 data rules.", "Measured each email's effect on visits, conversion and spend with Newcombe and Welch intervals, a bootstrap check for heavy-tailed spend and Holm correction, and reproduced every number in DuckDB SQL.", "Tested whether effects differ by segment with interaction tests and Benjamini-Hochberg correction: the women's email barely moves men's-only buyers (+1.1 pts of visits vs +7.4 for women's buyers).", "Trained a T-learner uplift model on one half and scored the other: at a 30% budget it did no better than a one-line rule (−0.17 pts, 95% CI −0.78 to +0.35), so the advice is to keep it simple.", "Turned the spend effect into a chance of profit across margins and email costs, and sized the next test by simulation on real spend: ~50,000 per group, not the formula's 31,600, so the follow-up uses visits as its primary metric."],
    capabilities: [
      ["Trustworthy experiment reads", "Randomisation checks, the right intervals for rates and heavy-tailed spend, and multiple-testing control before any claim is made."],
      ["Beyond the average effect", "Segment interactions, CUPED and regression adjustment, and an honestly evaluated uplift model, including where they did not help."],
      ["Decisions with money attached", "A break-even rule, the chance of profit, minimum detectable effects and a pre-registered plan for the next test."]
    ],
    images: [
      ["projects/ab-test/overview.png", "Experiment overview", "The decision, headline effects with 95% intervals, and every trust check."],
      ["projects/ab-test/segments.png", "Who reacts differently", "Visit lift by purchase history and corrected interaction tests."],
      ["projects/ab-test/targeting.png", "Is targeting worth it?", "Uplift model vs a simple rule vs random order, scored on held-out customers."],
      ["projects/ab-test/profit.png", "Will it make money?", "Chance of profit and expected profit per 1,000 emails across margins and costs."],
      ["projects/ab-test/power.png", "Sizing the next test", "What this test could detect, CUPED results, and formula vs simulated power."]
    ]
  },
  {
    slug: "ga4-funnel",
    title: "E-commerce Funnel Analysis",
    type: "Product funnel analytics in BigQuery",
    data: "Public data",
    featured: true,
    finding: "Fix the product page first: only 27.6% of people who view a product add it to their cart.",
    short: "Finds where an online store loses buyers, using three months of Google Analytics 4 events. It removes the days with broken tracking first, then sizes the test that would prove a fix.",
    accent: "#5aa9ff",
    metric: "27.6%",
    metricLabel: "of product viewers add to cart",
    github: "https://github.com/txnzeel/ga4-funnel-analysis",
    live: "https://txnzeel.github.io/demos/ga4-funnel/dashboard/",
    tags: ["SQL", "BigQuery", "GA4", "Funnel analysis", "Cohorts", "Python", "statsmodels", "Power analysis"],
    stats: [
      ["191,947", "users in the clean 61-day window"],
      ["27.6%", "product view → add to cart (95% CI 27.2–28.0%)"],
      ["77%", "of shoppers lost after a product view are lost at this step"],
      ["7,489", "viewers per group for a 4-week test"]
    ],
    disclaimer: "Public, obfuscated sample data: Google's GA4 export of the Google Merchandise Store in BigQuery (bigquery-public-data.ga4_obfuscated_sample_ecommerce), November 2020 to January 2021. Some values are hidden by Google and revenue is obfuscated, so dollar figures are illustrative.",
    headings: {
      problem: "The tracking was broken before the funnel was",
      gallery: "Where buyers leave, and what a fix is worth",
      method: "Clean the events, then count the people"
    },
    problem: "An online store wants to know where it loses buyers and what to fix first. The raw GA4 export is one row per event, and it is messy: add-to-cart was not recorded on 18 November days, most late-January purchases show $0 revenue, and the store logs shipping details before checkout. A naive funnel would blame the wrong step, so the work starts with the tracking, not the chart.",
    solution: ["Checked tracking day by day and limited the analysis to the 61 clean days (26 Nov – 25 Jan), so missing events could not fake a drop-off.", "Built read-only SQL models in layers (staging, intermediate, marts) and compiled them into one BigQuery query; results are saved with a SHA-256 computed inside BigQuery, and tests confirm the saved numbers are exactly what BigQuery returned.", "Replaced a strict per-session funnel that caught only 545 of 4,848 purchase sessions with a nested per-user funnel, counting checkout as begin-checkout or shipping details.", "Cut the funnel by device, by channel within new users only (returning users would confound it), by new vs returning, and by product category, with Wilson and Newcombe intervals.", "Valued a 5% lift in add-to-cart at $4.9k–$10.5k over 61 days (2–4% of revenue) and sized the test: 7,489 viewers per group, 4 weeks, with purchases as a guardrail."],
    capabilities: [
      ["SQL on real event data", "GA4's nested event schema, sessionisation, de-duplication, grouping sets and cohorts in BigQuery, with every query size checked first."],
      ["Funnels that survive messy tracking", "Tracking-health checks, a nested user funnel, and confounders handled before any channel or device claim."],
      ["From drop-off to a decision", "Opportunity ranges with honest discounts, test sizing with a guardrail, and a one-page decision memo."]
    ],
    images: [
      ["projects/ga4-funnel/overview.png", "Funnel overview", "The decision, headline numbers and the nested purchase funnel."],
      ["projects/ga4-funnel/dropoff.png", "Where and for whom", "Drop-off by device, by channel within new users, and by product category."],
      ["projects/ga4-funnel/opportunity.png", "What a fix is worth", "Users lost at each step and the revenue range for a lift in add-to-cart."],
      ["projects/ga4-funnel/cohorts.png", "Do people come back?", "Weekly cohorts: 3.7% of new users return the next week."],
      ["projects/ga4-funnel/test.png", "Sizing the next test", "Users per group and weeks needed for each lift, with purchases as a guardrail."],
      ["projects/ga4-funnel/quality.png", "Data quality", "Tracking gaps, duplicate purchases and the clean window."]
    ]
  },
  {
    slug: "churn",
    title: "Customer Churn Early-Warning System",
    type: "Predictive retention system",
    data: "Public data",
    featured: true,
    finding: "At a 0.30 cut-off, the model flags 832 of 1,761 test customers for follow-up.",
    short: "Flags telecom customers who are likely to leave, explains why, and weighs how many to contact against what the campaign would cost.",
    accent: "#7ae7ff",
    metric: "0.828",
    metricLabel: "ROC–AUC",
    github: "https://github.com/txnzeel/customer-churn-early-warning-system",
    tags: ["Scikit-learn", "Random Forest", "SHAP", "Plotly", "Streamlit"],
    stats: [
      ["7,043", "customers analyzed"],
      ["0.828", "test ROC–AUC"],
      ["0.826", "CV ROC–AUC"],
      ["832", "customers targeted at 0.30"]
    ],
    disclaimer: "Public dataset: IBM Telco Customer Churn (7,043 customers). Charges in this dataset are in US dollars. The 0.30 threshold was compared on the test set, so the reported test metrics are slightly optimistic.",
    headings: {
      problem: "A churn score alone doesn’t say whom to call",
      gallery: "The dashboard a retention team would use",
      method: "From customer records to a contact list"
    },
    problem: "A churn probability alone is not a retention strategy. Teams need to know whom to contact, why that customer is at risk, what intervention fits, and whether the campaign economics make sense.",
    solution: ["Built a reusable preprocessing and Random Forest pipeline with cross-validation and threshold analysis.", "Used SHAP to produce global feature importance and clear per-customer risk reasons.", "Connected model output to revenue-at-risk, intervention cost, ROI scenarios, and a retention action center."],
    capabilities: [
      ["Explainable predictions", "Global and customer-level SHAP explanations turn model output into understandable risk drivers."],
      ["Threshold strategy", "Precision, recall, campaign size, and missed-churn costs are compared before choosing whom to target."],
      ["Actionable dashboard", "Leaders see portfolio risk while retention teams can filter, inspect, and act on individual customers."]
    ],
    images: [
      ["projects/churn/Executive Overview.png", "Executive overview", "Risk distribution, revenue exposure, and model KPIs."],
      ["projects/churn/Retention Action Center.png", "Retention action center", "A prioritized working queue for retention teams."],
      ["projects/churn/Charts.png", "Risk analytics", "Segments and business drivers made visible."],
      ["projects/churn/High Risk Customers.png", "High-risk customers", "Focused inspection of the most urgent accounts."],
      ["projects/churn/Customer Search and Filter.png", "Customer risk lookup", "Search, filters, explanations, and recommended actions."],
      ["projects/churn/BI Dashboard.png", "Power BI dashboard", "A parallel executive reporting experience."]
    ]
  },
  {
    slug: "fraud-risk-engine",
    title: "Fraud Risk Engine",
    type: "Real-time fraud decision platform",
    data: "Synthetic data",
    featured: false,
    short: "Scores payment events as allow, review or block, and keeps the reasons and an audit trail for analysts.",
    accent: "#ff5a62",
    metric: "1M",
    metricLabel: "synthetic transactions",
    github: "https://github.com/txnzeel/fraud-risk-engine",
    tags: ["XGBoost", "Kafka", "Redis", "PostgreSQL", "FastAPI", "MLflow", "Streamlit", "Docker"],
    stats: [
      ["1M", "synthetic transactions"],
      ["0.8038", "test PR–AUC"],
      ["95.3%", "block precision"],
      ["7.4 ms", "p95 replay latency"]
    ],
    disclaimer: "Portfolio simulation: all customers, transactions, fraud outcomes, and financial figures are synthetic. Results demonstrate engineering and modeling behavior—not verified performance at a financial institution.",
    headings: {
      problem: "Catching fraud without blocking good customers",
      gallery: "The analyst’s command centre",
      method: "From payment event to a recorded decision"
    },
    problem: "Fraud detection is not just a ranking problem. A usable risk platform must score events quickly, avoid leakage, control false declines, preserve an audit trail, surface ambiguous cases for human review, and keep model and pipeline health visible after deployment.",
    solution: ["Generated a million-event financial ecosystem with six coherent attack scenarios and six legitimate hard negatives, then built chronological, point-in-time features that exclude future information.", "Calibrated an XGBoost risk model and separated probability from policy so evidence strength and decision economics govern ALLOW, REVIEW, or BLOCK actions without retraining the classifier.", "Connected FastAPI, Kafka, Redis, PostgreSQL, inbox/outbox processing, dead-letter handling, MLflow governance, delayed-label monitoring, and an analyst command center into one reproducible Docker stack."],
    capabilities: [
      ["Leakage-safe risk modeling", "Chronological splits, calibrated probabilities, PR-AUC evaluation, SHAP explanations, and automated offline/online feature-parity checks."],
      ["Operational decision policy", "Evidence-aware thresholds balance fraud loss, review capacity, false declines, and customer friction while routing uncertainty to analysts."],
      ["Streaming operations & governance", "Idempotent event processing, durable audit records, review cases, pipeline reconciliation, drift signals, and champion/challenger oversight."]
    ],
    images: [
      ["projects/fraud-risk-engine/dashboard-overview.png", "Fraud Risk Command Center", "Live decision traffic, review workload, pipeline integrity, merchant concentration, and model governance in one operating view."],
      ["projects/fraud-risk-engine/decision-traffic.png", "Decision traffic", "The live ALLOW and REVIEW mix, routed transaction value, and hourly decision throughput."],
      ["projects/fraud-risk-engine/review-queue.png", "Analyst review queue", "Investigation workload prioritized by risk, value, case age, and operational urgency."],
      ["projects/fraud-risk-engine/merchant-exposure.png", "Merchant exposure", "Concentrated transaction value, review volume, and average fraud probability across merchants."],
      ["projects/fraud-risk-engine/simulation-trends.png", "Simulation behavior", "One million synthetic events, the rolling fraud rate, and amount-distribution behavior over time."],
      ["projects/fraud-risk-engine/attack-scenarios.png", "Attack scenarios", "Scenario frequency and simulated financial exposure across six distinct fraud mechanisms."],
      ["projects/fraud-risk-engine/model-governance.png", "Model governance", "Legitimate fraud-lookalikes, champion/challenger status, and delayed-label monitoring evidence."]
    ]
  },
  {
    slug: "supply-chain",
    title: "Supply Chain Intelligence & Demand Optimization",
    type: "Decision intelligence platform",
    data: "Synthetic data",
    featured: false,
    short: "Turns 2.9M synthetic operational records into demand forecasts, stock levels and a ranked list of actions.",
    accent: "#b7ff5a",
    metric: "2.9M",
    metricLabel: "synthetic records",
    github: "https://github.com/txnzeel/supply-chain-intelligence",
    tags: ["Python", "DuckDB", "Forecasting", "Optimization", "Streamlit"],
    stats: [
      ["2,000", "products modeled"],
      ["1.46M", "daily demand rows"],
      ["₹11.98L", "modelled savings, synthetic costs"],
      ["16.7%", "mean forecast error (WAPE)"]
    ],
    disclaimer: "Portfolio simulation: all products, demand and costs are synthetic, and savings are modelled estimates. Forecast error is the mean daily validation WAPE across 2,000 products (median 9.8%).",
    headings: {
      problem: "Plenty of data, no clear path to a decision",
      gallery: "The control tower, from stock levels to actions",
      method: "From raw operations to ranked actions"
    },
    problem: "Supply-chain teams rarely lack data; they lack one dependable path from raw operations to a prioritized decision. This platform connects quality-controlled data, forecasts, inventory economics, scenario risk, and executive actions in a reproducible pipeline.",
    solution: ["Orchestrated data generation, quality validation, forecasting, anomaly detection, model monitoring, and warehouse builds.", "Converted forecasts into safety stock, reorder points, service-cost trade-offs, and SKU-level recommendations.", "Added Monte Carlo scenarios, economic reconciliation, contingency planning, and an executive control tower."],
    capabilities: [
      ["Reliable data foundation", "Automated quality gates, metadata logs, analytical models, and a query-ready DuckDB warehouse."],
      ["Prediction with monitoring", "Demand forecasts, anomaly flags, model registration, and drift-oriented operating views."],
      ["Decisions, not charts", "Inventory policies and management actions ranked by urgency, risk, and economic impact."]
    ],
    images: [
      ["projects/supply/control-tower-overview.png", "Control tower overview", "Network-wide KPIs, exceptions, and operating health in one view."],
      ["projects/supply/management-decisions.png", "Management decisions", "Prioritized actions with business context instead of raw alerts."],
      ["projects/supply/risk-scenario-intelligence.png", "Risk & scenario intelligence", "Scenario comparisons that expose service and cost trade-offs."],
      ["projects/supply/model-operations-center.png", "Model operations center", "Forecast quality and model lifecycle visibility."],
      ["projects/supply/performance-economics.png", "Performance economics", "Operational performance translated into financial impact."],
      ["projects/supply/executive-summary-actions.png", "Executive action summary", "A concise decision layer for leadership."]
    ]
  },
  {
    slug: "tr-insight-forge",
    title: "TR-InsightForge",
    type: "Full-stack BI platform for SMEs",
    data: "Team project · public data",
    featured: false,
    role: "I did the front-end design, the documentation and the screenshots. The repository is owned by Rizwan Bashir, who led the team of three.",
    short: "A workspace where small businesses upload sales files and get KPIs, forecasts and customer segments.",
    accent: "#c6a5ff",
    metric: "3",
    metricLabel: "contributors",
    github: "https://github.com/rizwanbashiir/TR-Insight-forge",
    tags: ["React 18", "FastAPI", "MongoDB Atlas", "ARIMA", "K-Means", "Pinecone", "Groq"],
    stats: [
      ["4", "file formats supported"],
      ["3", "contributors"],
      ["Front end", "my part: design, documentation and screenshots"]
    ],
    disclaimer: "Demo data is the public Superstore sample.",
    headings: {
      problem: "Business tools priced out of small businesses",
      gallery: "The workspace, screen by screen",
      method: "What the team built"
    },
    problem: "SMEs generate valuable sales, inventory, expense, and customer data, but commercial BI tools often demand expensive licences, specialist configuration, and trained analysts. TR-InsightForge was built to make advanced analytics usable through one guided workspace for non-technical business users.",
    solution: ["The team built drag-and-drop ingestion for CSV, XLSX, JSON, and TSV files with automatic validation, cleaning, KPI calculation, and background processing.", "Forecasting uses configurable ARIMA forecasting with 95% confidence intervals, AIC-based order selection, MAPE evaluation, and regression or flat-projection fallbacks for short histories.", "Customer segments combine RFM and K-Means with a rule-based fallback for small samples. AI answers use Groq Llama 3.3-70B with business context retrieved through Pinecone."],
    capabilities: [
      ["Upload-to-insight workflow", "The React workspace connects secure uploads, preprocessing, KPI dashboards, forecasts, segments, and saved analytical results."],
      ["Resilient predictive analytics", "ARIMA and K-Means power the primary workflows while fallbacks keep sparse or incomplete SME datasets usable."],
      ["Grounded intelligence hub", "Multi-dataset RAG retrieves relevant business context before generating plain-language recommendations and structured answers."]
    ],
    images: [
      ["projects/tr-insight-forge/landing-page.png", "Product landing experience", "A clear value proposition for turning business data into actionable intelligence."],
      ["projects/tr-insight-forge/data-upload.png", "Guided dataset ingestion", "Category-aware drag-and-drop ingestion for sales, expenses, purchases, income, and inventory."],
      ["projects/tr-insight-forge/dashboard.png", "Business KPI dashboard", "Revenue, transactions, customer activity, business health, trends, and segment distribution in one workspace."],
      ["projects/tr-insight-forge/forecasting.png", "Revenue forecasting workspace", "Configurable horizons, model accuracy, MAPE, confidence, historical values, and 95% confidence intervals."],
      ["projects/tr-insight-forge/ai-hub.png", "AI Intelligence Hub", "A multi-dataset RAG assistant that grounds responses in the organization's uploaded files."],
      ["projects/tr-insight-forge/swagger-api.png", "Documented FastAPI backend", "Versioned API surfaces for authentication, uploads, AI, forecasting, segmentation, organizations, and analytics."]
    ]
  }
];
