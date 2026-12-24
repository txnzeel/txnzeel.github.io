import data from "./graphics-data.json";
import { CHURN } from "./churnCounts.js";

// Where every dot sits in each project scene. One dot always stands for something real,
// and the counts come from the project's own published output files.
// A dot is [x, y, diameter, strength], in pixels inside the plot. Strength 0 hides it.

const SOFT = 0.3;
const sum = (list) => list.reduce((total, n) => total + n, 0);
const noise = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// The biggest square cell that lets every column of dots fit its slot.
function fit(counts, slot, height) {
  const tallest = Math.max(...counts);
  let best = { cell: 0, across: 1 };
  for (let across = 1; across <= 60; across++) {
    const cell = Math.min(slot / across, height / Math.ceil(tallest / across));
    if (cell > best.cell) best = { cell, across };
  }
  return best;
}

const spot = (k, { cell, across }, left, slot, height) => {
  const start = left + (slot - across * cell) / 2;
  return [start + ((k % across) + 0.5) * cell, height - (Math.floor(k / across) + 0.5) * cell];
};

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const petal = (k, step, cx, cy) => [cx + Math.cos(k * GOLDEN) * step * Math.sqrt(k + 0.5), cy + Math.sin(k * GOLDEN) * step * Math.sqrt(k + 0.5)];

// Monday's roster, all three queues together: 28 half-hours from 08:00.
function workforce(w, h) {
  const total = (which) => Array.from({ length: 28 }, (_, i) => Math.round(sum(data.workforce.monday.map((queue) => queue[which][i]))));
  const [before, after] = [total(1), total(2)];
  const floor = h - 32;
  const slot = w / 28;
  const grid = fit([...before, ...after], slot * 0.94, floor - 56);
  const states = [[], []];
  before.forEach((old, i) => {
    for (let k = 0; k < Math.max(old, after[i]); k++) {
      const [x, y] = spot(k, grid, i * slot, slot, floor);
      const gone = [x + (noise(k + i) - 0.5) * 160, h + 60 + noise(k) * 120, grid.cell * 0.8, 0];
      states[0].push(k < old ? [x, y, grid.cell * 0.84, 0.55] : gone);
      states[1].push(k < after[i] ? [x, y, grid.cell * 0.84, 1] : gone);
    }
  });
  const hours = [[0, "08:00"], [10, "13:00"], [18, "17:00"], [28, "22:00"]].map(([at, text]) => ({ x: at * slot, y: floor + 8, text, side: at === 0 ? "start" : at === 28 ? "end" : "middle" }));
  return { states, labels: [hours, hours] };
}

// 1,000 dots a group. The solid ones visited the shop within two weeks.
function abTest(w, h) {
  const top = 76;
  const slot = w / 3;
  const grid = fit([1000], slot * 0.86, h - top);
  const cloud = [];
  const sorted = [];
  data.ab.visits.forEach(([, rate], group) => {
    for (let k = 0; k < 1000; k++) {
      const n = group * 1000 + k;
      const [x, y] = petal(Math.floor(noise(n) * 3000), Math.min(w, h) / 112, w / 2, h / 2);
      cloud.push([x + (noise(n + 7) - 0.5) * 60, y + (noise(n + 13) - 0.5) * 60, grid.cell * 0.72, 0.55]);
      sorted.push([...spot(k, grid, group * slot, slot, h), grid.cell * 0.82, k < Math.round(rate * 10) ? 1 : SOFT]);
    }
  });
  const height = Math.ceil(1000 / grid.across) * grid.cell;
  const labels = data.ab.visits.map(([name, rate], group) => ({ x: (group + 0.5) * slot, y: h - height - 68, big: `${rate}%`, text: name, side: "middle" }));
  return { states: [cloud, sorted], labels: [[], labels] };
}

// One dot is ten shoppers. Each disc holds the people who stopped at that step.
function funnel(w, h) {
  const { lost } = data.ga4;
  const people = [...lost.map((row) => row[2]), Math.round(lost.at(-1)[2] / (1 - lost.at(-1)[3] / 100)) - lost.at(-1)[2]];
  const counts = people.map((n) => Math.round(n / 10));
  const all = sum(counts);
  const narrow = w < 560;
  const radii = counts.map(Math.sqrt);
  const small = radii.slice(1);
  const gap = narrow ? 14 : 26;
  const room = narrow ? 96 : 190;
  const step = Math.min((w - gap - room) / (2 * radii[0] + 2 * small[0]), (h - 64) / (2 * radii[0]), (h - 16 - gap * 3) / (2 * sum(small)));
  const one = Math.min(w, h) / 2 / Math.sqrt(all) * 0.98;
  const states = [[], []];
  for (let k = 0; k < all; k++) states[0].push([...petal(k, one, w / 2, h / 2), one * 1.5, 0.7]);
  const names = ["left after viewing a product", "left with items in the cart", "left at checkout", "left at payment", "bought"];
  const labels = [];
  let y = (h - 2 * step * sum(small) - gap * 3) / 2;
  counts.forEach((n, i) => {
    const r = radii[i] * step;
    const cx = i ? w - room - small[0] * step : r;
    const cy = i ? y + r : h / 2 + 28;
    if (i) y += 2 * r + gap;
    for (let k = 0; k < n; k++) states[1].push([...petal(k, step, cx, cy), step * 1.5, i === 0 || i === 4 ? 1 : 0.5]);
    const big = i === 4 ? "2,588" : people[i].toLocaleString("en-US");
    labels.push(i ? { x: w - room + 12, y: cy - 22, big, text: narrow ? ["", "in the cart", "at checkout", "at payment", "bought"][i] : names[i], side: "start", small: true } : { x: 0, y: Math.max(cy - r - 68, 0), big, text: names[0], side: "start" });
  });
  // Shuffle who goes where, so the crowd really does sort itself.
  const order = states[0].map((_, k) => [noise(k), k]).sort((a, b) => a[0] - b[0]).map((pair) => pair[1]);
  states[0] = order.map((k) => states[0][k]);
  return { states, labels: [[], labels] };
}

// The 1,761 test customers, sorted by predicted chance of leaving in steps of 0.05.
function churn(w, h) {
  const floor = h - 32;
  const slot = w / CHURN.length;
  const grid = fit(CHURN.map(sum), slot * 0.94, floor - 20);
  const all = sum(CHURN.map(sum));
  const one = Math.min(w, h) / 2 / Math.sqrt(all) * 0.98;
  const states = [[], []];
  CHURN.forEach(([stayed, left], bin) => {
    for (let k = 0; k < stayed + left; k++) {
      const n = states[1].length;
      states[0].push([...petal(Math.floor(noise(n) * all), one, w / 2, h / 2), one * 1.4, 0.6]);
      states[1].push([...spot(k, grid, bin * slot, slot, floor), grid.cell * 0.84, k < left ? 1 : SOFT]);
    }
  });
  const line = slot * 6;
  const axis = [
    { x: 0, y: floor + 8, text: w < 560 ? "Unlikely" : "Unlikely to leave", side: "start" },
    { x: w, y: floor + 8, text: "Likely", side: "end" },
    { x: line, y: floor + 8, text: "0.30", side: "middle" },
    { x: line + 16, y: 0, big: "832 flagged", text: "397 of them left (solid dots)", side: "start" },
    { x: line, y: 0, rule: floor },
  ];
  return { states, labels: [[], axis] };
}

export const scenes = {
  "workforce-planning": {
    layout: workforce,
    key: "One dot is one agent on shift for half an hour, on a typical Monday.",
    steps: ["The old roster: two fixed shifts", "The new roster follows the calls"],
  },
  "ab-test": {
    layout: abTest,
    key: "Each group is 1,000 dots, so one dot is about 21 customers.",
    steps: ["Who came back? Hard to say.", "Solid dots visited within two weeks"],
  },
  "ga4-funnel": {
    layout: funnel,
    key: "One dot is ten shoppers.",
    steps: ["40,909 people viewed a product", "Where each of them stopped"],
  },
  churn: {
    layout: churn,
    key: "One dot is one customer in the test set.",
    steps: ["1,761 customers. Whom do you call?", "Sorted by their chance of leaving"],
  },
};

// Dots thrown across the whole screen, before the first scene pulls them together.
export const scatter = (count, w, h) => Array.from({ length: count }, (_, k) => [noise(k) * w, noise(k + 0.5) * h, 3 + noise(k + 0.25) * 4, 0.5]);
