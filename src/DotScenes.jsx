import { useEffect, useRef, useState } from "react";
import { scatter, scenes } from "./dotScenes.js";
import { startDots, tokenRgb } from "./gl.js";

const VERTEX = `
attribute vec4 from, to;
attribute float seed;
uniform vec2 size;
uniform float move, ratio;
varying float strength;
void main() {
  float t = clamp(move * 1.6 - seed * 0.6, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec2 p = mix(from.xy, to.xy, t);
  p += vec2(sin(seed * 91.0), cos(seed * 57.0)) * sin(t * 3.14159) * size.y * 0.07;
  strength = mix(from.w, to.w, t);
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(mix(from.z, to.z, t), 1.6) * ratio;
}`;
const FRAGMENT = `
precision mediump float;
uniform vec3 ink;
varying float strength;
void main() {
  float a = strength * smoothstep(0.5, 0.4, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(ink * a, a);
}`;

const clamp = (value, most) => Math.min(Math.max(value, 0), most);
const STIFF = 6.5; // about three quarters of a second from one shape to the next

// One canvas stays pinned over all the scenes while they scroll underneath. Nothing runs
// once the dots have landed.
function createStage(canvas) {
  const context = startDots(canvas, VERTEX, FRAGMENT);
  if (!context) return null;
  const { gl, program } = context;
  const at = (name) => gl.getUniformLocation(program, name);
  const uniforms = Object.fromEntries(["size", "move", "ratio"].map((name) => [name, at(name)]));
  const places = Object.fromEntries(["from", "to", "seed"].map((name) => [name, gl.getAttribLocation(program, name)]));
  Object.values(places).forEach((place) => gl.enableVertexAttribArray(place));
  gl.uniform3fv(at("ink"), tokenRgb("--color-accent-ink"));
  let buffers = [];
  let count = 0;
  const seeds = gl.createBuffer();
  const feed = (buffer, place, length) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(place, length, gl.FLOAT, false, 0, 0);
  };
  return {
    load(states, w, h) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.size, w, h);
      gl.uniform1f(uniforms.ratio, ratio);
      count = Math.max(...states.map((state) => state.length));
      buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      buffers = states.map((state) => {
        // A scene with fewer dots hides the spare ones behind the dots it does show.
        const packed = new Float32Array(count * 4);
        for (let k = 0; k < count; k++) packed.set(k < state.length ? state[k] : [...state[k % state.length].slice(0, 3), 0], k * 4);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);
        return buffer;
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
      gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count }, (_, k) => (k * 0.618034) % 1), gl.STATIC_DRAW);
    },
    draw(from, to, move) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      feed(buffers[from], places.from, 4);
      feed(buffers[to], places.to, 4);
      feed(seeds, places.seed, 1);
      gl.uniform1f(uniforms.move, move);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}

function Labels({ items, step }) {
  return (
    <div className="scene-labels" data-for={step}>
      {items.map((label, i) => (label.rule
        ? <i key={i} className="scene-rule" style={{ left: label.x, top: label.y, height: label.rule }} />
        : <p key={i} className={`scene-label is-${label.side}${label.small ? " is-small" : ""}`} style={{ left: label.x, top: label.y }}>{label.big && <strong>{label.big}</strong>}<span>{label.text}</span></p>))}
    </div>
  );
}

export function DotScenes({ items, tone, onFail, children }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const [labels, setLabels] = useState({});

  useEffect(() => {
    const stage = createStage(canvas.current);
    if (!stage) {
      onFail();
      return undefined;
    }
    const articles = [...root.current.querySelectorAll(".scene")];
    const plots = articles.map((article) => article.querySelector(".scene-plot"));
    let height = 0;
    let frame = 0;
    let last = 0;
    let at = null; // where the dots are: 0 scattered, then two shapes for each scene
    let speed = 0;
    let goal = 0;
    let end = 0;
    let scrolled = window.scrollY;
    let up = false;
    let stale = false; // a jump that still has to be drawn
    const stacked = window.matchMedia("(max-width: 60rem)");

    // Scrolling only picks the shape to head for. Marks are set when they change, not every frame.
    const aim = () => {
      const tops = articles.map((article) => article.getBoundingClientRect().top);
      const i = tops.findLastIndex((top) => top <= height * 0.75);
      const through = i < 0 ? 0 : -tops[i] / (articles[i].offsetHeight - height);
      if (window.scrollY !== scrolled) up = window.scrollY < scrolled;
      scrolled = window.scrollY;
      // On a phone a finished chart stays finished on the way back up. The dots only move going down.
      const still = stacked.matches;
      const held = still && goal >= Math.max(i, 0) * 2 + 2;
      const formed = through > 0.3 || held;
      const leaving = i < 0 && held && tops[0] < height; // the first chart, sliding off the bottom
      goal = i < 0 && !leaving ? 0 : Math.max(i, 0) * 2 + (formed ? 2 : 1);
      articles.forEach((article, n) => {
        const step = n < i || (n === i && formed) || (n === 0 && leaving) || (still && up && tops[n] < height && article.dataset.step === "1") ? "1" : "0";
        const on = String((n === 0 && leaving) || (n === i && tops[n] < height * 0.3 && !(tops[n + 1] < height * 0.98)));
        if (article.dataset.step !== step) article.dataset.step = step;
        if (article.dataset.on !== on) article.dataset.on = on;
      });
      const passing = !leaving && tops.some((top, n) => top > height * 0.12 && top < height * 0.9 && !(n === 0 && held));
      const between = passing && still && up ? "back" : String(passing);
      if (canvas.current.dataset.between !== between) canvas.current.dataset.between = between;
      const seen = tops[0] < height && tops.at(-1) + articles.at(-1).offsetHeight > 0;
      if (at === null || !seen) [at, speed] = [goal, 0];
      else if (still && goal < at && up) [at, speed, stale] = [goal, 0, true];
      return seen;
    };

    // A spring with no bounce carries the dots there in its own time, and can change its mind halfway.
    const tick = (now) => {
      frame = 0;
      stale = false;
      const passed = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      for (let k = 0; k < 4; k++) {
        speed += (STIFF * STIFF * (goal - at) - 2 * STIFF * speed) * (passed / 4);
        at += speed * (passed / 4);
      }
      if (Math.abs(goal - at) < 0.002 && Math.abs(speed) < 0.02) [at, speed] = [goal, 0];
      at = clamp(at, end);
      const start = Math.min(Math.floor(at), end - 1);
      stage.draw(start, start + 1, at - start);
      if (at !== goal) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const queue = () => {
      if (!height) return; // not measured yet
      if (aim() && !frame && (stale || at !== goal)) frame = requestAnimationFrame(tick);
    };

    const measure = () => {
      const { clientWidth: w, clientHeight: h } = canvas.current;
      if (!w || !h) return;
      height = h;
      const next = {};
      const states = [];
      plots.forEach((plot, i) => {
        const panel = plot.closest(".scene-panel").getBoundingClientRect();
        const box = plot.getBoundingClientRect();
        const [left, top] = [box.left - panel.left, box.top - panel.top];
        const scene = scenes[items[i].slug].layout(box.width, box.height);
        scene.states.forEach((state) => states.push(state.map(([x, y, size, strength]) => [x + left, y + top, size, strength])));
        next[items[i].slug] = scene.labels;
      });
      const most = Math.max(...states.map((state) => state.length));
      stage.load([scatter(most, w, h), ...states], w, h);
      end = states.length;
      setLabels(next);
      aim();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const resizing = new ResizeObserver(measure);
    resizing.observe(canvas.current);
    plots.forEach((plot) => resizing.observe(plot));
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resizing.disconnect();
      window.removeEventListener("scroll", queue);
    };
  }, [items, onFail]);

  return (
    <div ref={root} className="scenes">
      <div className="scene-canvas" aria-hidden="true"><canvas ref={canvas} /></div>
      {items.map((project, i) => {
        const scene = scenes[project.slug];
        return (
          <article key={project.slug} className="scene" data-step="0" style={tone(project.slug)}>
            <div className="scene-panel">
              <div className="container">
                {children(project, i)}
                <div className="scene-figure">
                  <p className="scene-step" aria-hidden="true">{scene.steps.map((text, step) => <span key={text} data-for={step}>{text}</span>)}</p>
                  <div className="scene-plot">{(labels[project.slug] || []).map((list, step) => <Labels key={step} items={list} step={step} />)}</div>
                  <p className="scene-key">{scene.key}</p>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
