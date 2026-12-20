# Tanzeel Aftab — Data Analyst Portfolio

A responsive React/Vite portfolio with seven case studies:

- Workforce Planning Engine
- Email A/B Test Decision
- E-commerce Funnel Analysis
- Customer Churn Early-Warning System
- Fraud Risk Engine
- Supply Chain Intelligence & Demand Optimization
- TR-InsightForge (team project)

Project copy and figures live in `src/projects.js`, home page charts in `src/charts.jsx`, and routing in `src/router.js`.

## Run locally

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run build
```

## Publish to GitHub Pages

```bash
npm run deploy
```

Project pages use hash routes (`#/project/...`), so they remain refresh-safe on GitHub Pages without an additional 404 fallback.
