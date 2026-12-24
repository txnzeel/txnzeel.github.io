import { useEffect, useRef, useState } from "react";
import { startDots, tokenRgb } from "./gl.js";

// Messy data into a clear shape: scattered dots settle into a surface made of bell curves.
// All the work is per dot, not per pixel, so a frame costs next to nothing on a laptop's own graphics.
const VERTEX = `
attribute vec2 spot;
attribute vec3 chance;
uniform float time, form, aspect, dot, turn;
uniform vec3 poke;
uniform vec3 c1, c2, c3, c4, c5;
varying vec4 tint;

float bell(vec2 p, vec2 centre, float spread) {
  vec2 d = (p - centre) / spread;
  return exp(-0.5 * dot2(d));
}

void main() {
  float tall = smoothstep(1.2, 0.6, aspect);
  vec2 p = vec2(spot.x * 5.6, spot.y * 3.4 - 0.4);
  vec2 peak = vec2(mix(2.2, 0.35, tall), -0.5);
  float y = mix(2.1, 1.75, tall) * bell(p, peak, 0.66)
    + 0.5 * bell(p, vec2(-1.9 + 0.3 * sin(time * 0.17), -1.9), 0.75)
    + 0.62 * bell(p, vec2(4.2, -1.8 + 0.3 * sin(time * 0.13)), 0.7)
    + 0.34 * bell(p, vec2(-3.9, 0.3 + 0.4 * sin(time * 0.11)), 0.8)
    + 0.05 * sin(p.x * 1.9 + time * 0.5) * cos(p.y * 2.3 - time * 0.37)
    + poke.z * bell(p, poke.xy, 0.46);
  float level = clamp(y / mix(2.05, 1.7, tall), 0.0, 1.0);

  // Each dot sets off at its own moment.
  float go = clamp(form * 1.7 - chance.z * 0.7, 0.0, 1.0);
  go = 1.0 - pow(1.0 - go, 3.0);
  vec3 settled = vec3(p.x, y, p.y);
  vec3 loose = vec3((chance.x - 0.5) * 13.0, chance.y * 4.6 - 0.8, (chance.z - 0.5) * 7.0);
  vec3 q = mix(loose, settled, go);

  float s = sin(turn), c = cos(turn);
  q.xz = vec2(c * q.x - s * q.z, s * q.x + c * q.z);
  q -= vec3(0.0, 2.05, 5.6);
  float ps = sin(0.2), pc = cos(0.2);
  q.yz = vec2(pc * q.y - ps * q.z, ps * q.y + pc * q.z);
  float depth = max(-q.z, 0.1);
  float lens = mix(1.75, 1.35, tall);
  gl_Position = vec4(q.x * lens / aspect, (q.y - mix(0.62, 1.25, tall)) * lens, 0.0, depth);
  gl_PointSize = dot * (1.0 + 0.9 * level) * 5.6 / depth;

  vec3 hue = mix(c1, c2, smoothstep(0.0, 0.22, level));
  hue = mix(hue, c3, smoothstep(0.2, 0.45, level));
  hue = mix(hue, c4, smoothstep(0.42, 0.7, level));
  hue = mix(hue, c5, smoothstep(0.72, 1.0, level));
  float near = smoothstep(9.5, 5.0, depth);
  tint = vec4(hue, mix(0.35, mix(0.3, 0.95, max(near, level)), go));
}`.replace("float bell(", "float dot2(vec2 v) { return v.x * v.x + v.y * v.y; }\nfloat bell(");

const FRAGMENT = `
precision mediump float;
varying vec4 tint;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = tint.a * smoothstep(0.5, 0.36, length(d));
  gl_FragColor = vec4(tint.rgb * a, a);
}`;

function createRenderer(canvas) {
  const context = startDots(canvas, VERTEX, FRAGMENT);
  if (!context) return null;
  const { gl, program } = context;

  const [across, deep] = canvas.clientWidth < 700 ? [96, 60] : [170, 72];
  const dots = new Float32Array(across * deep * 5);
  for (let i = 0; i < across * deep; i++) {
    const column = i % across;
    dots.set([
      (column / (across - 1)) * 2 - 1, (Math.floor(i / across) / (deep - 1)) * 2 - 1,
      Math.random(), Math.random(), Math.random(),
    ], i * 5);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
  for (const [name, length, start] of [["spot", 2, 0], ["chance", 3, 8]]) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, length, gl.FLOAT, false, 20, start);
  }

  const at = (name) => gl.getUniformLocation(program, name);
  [1, 2, 3, 4, 5].forEach((step) => gl.uniform3fv(at(`c${step}`), tokenRgb(`--scale-${step}`)));
  const [time, form, aspect, dot, turn, poke] = ["time", "form", "aspect", "dot", "turn", "poke"].map(at);

  return {
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(aspect, w / Math.max(h, 1));
      gl.uniform1f(dot, ratio * Math.max(2, Math.min(h / 330, 3.2)));
    },
    draw(seconds, formed, angle, bump) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time, seconds);
      gl.uniform1f(form, formed);
      gl.uniform1f(turn, angle);
      gl.uniform3fv(poke, bump);
      gl.drawArrays(gl.POINTS, 0, across * deep);
    },
  };
}

const FORM_SECONDS = 2.8;
const SCATTER_SECONDS = 0.7;
const DRIFT_FRAME = 1000 / 32; // once settled, the slow drift needs no more than 30 frames a second
const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The spot on the dots' floor under the pointer: the camera in VERTEX, run backwards.
function floorUnder(x, y, aspect, turn) {
  const wide = Math.min(Math.max((1.2 - aspect) / 0.6, 0), 1);
  const tall = wide * wide * (3 - 2 * wide);
  const lens = 1.75 - 0.4 * tall;
  const up = y / lens;
  const [ps, pc] = [Math.sin(0.2), Math.cos(0.2)];
  const Y = -1.7;
  let z = up * pc < ps - 0.02 ? (0.62 + 0.63 * tall - Y * (pc + up * ps)) / (up * pc - ps) : -9;
  z = Math.min(Math.max(z, -9), -2.8);
  const across = (x * aspect * -(ps * Y + pc * z)) / lens;
  const deep = z + 5.6;
  return [Math.cos(turn) * across + Math.sin(turn) * deep, Math.cos(turn) * deep - Math.sin(turn) * across];
}

export default function HeroField() {
  const canvas = useRef(null);
  const clock = useRef(0);
  const shape = useRef({ form: 0, scattering: false });
  const [still] = useState(prefersStill);
  const [paused, setPaused] = useState(false);
  const scatter = () => { shape.current.scattering = true; };

  useEffect(() => {
    const renderer = createRenderer(canvas.current);
    if (!renderer) return undefined; // the section's own ground shows instead
    const hero = canvas.current.parentElement;
    const state = shape.current;
    const bump = [0, 0, 0];
    let frame = 0;
    let last = 0;
    let visible = true;
    let lean = 0;
    let aim = 0;
    let moved = -1e4;
    let target = null;
    const draw = () => {
      const t = clock.current;
      lean += (aim - lean) * 0.06;
      const angle = 0.07 * Math.sin(t * 0.12) + lean;
      if (target) {
        const [x, z] = floorUnder(...target, angle);
        if (bump[2] < 0.02) [bump[0], bump[1]] = [x, z];
        bump[0] += (x - bump[0]) * 0.14;
        bump[1] += (z - bump[1]) * 0.14;
      }
      bump[2] += ((target ? 1.05 : 0) - bump[2]) * 0.09;
      renderer.draw(t, still ? 1 : state.form, angle, bump);
    };
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const busy = state.form < 1 || state.scattering || now - moved < 900;
      if (last && !busy && now - last < DRIFT_FRAME) return;
      const passed = last ? Math.min((now - last) / 1000, 0.1) : 0;
      clock.current += passed;
      state.form += state.scattering ? -passed / SCATTER_SECONDS : passed / FORM_SECONDS;
      if (state.form <= 0) state.scattering = false;
      state.form = Math.min(Math.max(state.form, 0), 1);
      last = now;
      draw();
    };
    const follow = (event) => {
      if (event.pointerType !== "mouse") return;
      const box = canvas.current.getBoundingClientRect();
      aim = (event.clientX / box.width - 0.5) * 0.16;
      target = [(event.clientX / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2, box.width / box.height];
      moved = performance.now();
    };
    const leave = () => {
      target = null;
      moved = performance.now();
    };
    const burst = (event) => {
      if (!event.target.closest("a, button") && !String(window.getSelection())) state.scattering = true;
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !paused && !still) frame = requestAnimationFrame(tick);
    };
    const resizing = new ResizeObserver(() => {
      renderer.resize();
      draw();
    });
    const seeing = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resizing.observe(canvas.current);
    seeing.observe(canvas.current);
    hero.addEventListener("pointermove", follow, { passive: true });
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("click", burst);
    sync();
    return () => {
      hero.removeEventListener("pointermove", follow);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("click", burst);
      cancelAnimationFrame(frame);
      resizing.disconnect();
      seeing.disconnect();
    };
  }, [paused, still]);

  return (
    <>
      <canvas ref={canvas} className="hero-field" aria-hidden="true" />
      {!still && (
        <div className="hero-controls">
          {!paused && <button type="button" onClick={scatter}>Scatter the data</button>}
          <button type="button" onClick={() => setPaused(!paused)}>{paused ? "Play motion" : "Pause motion"}</button>
        </div>
      )}
    </>
  );
}
