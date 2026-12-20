import { useEffect, useRef, useState } from "react";

// Messy data into a clear shape: scattered dots settle into a surface made of bell curves.
// All the work is per dot, not per pixel, so a frame costs next to nothing on a laptop's own graphics.
const VERTEX = `
attribute vec2 spot;
attribute vec3 chance;
uniform float time, form, aspect, dot, turn;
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
    + 0.05 * sin(p.x * 1.9 + time * 0.5) * cos(p.y * 2.3 - time * 0.37);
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

function tokenRgb(name) {
  const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name);
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => value / 255);
}

function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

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
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const at = (name) => gl.getUniformLocation(program, name);
  [1, 2, 3, 4, 5].forEach((step) => gl.uniform3fv(at(`c${step}`), tokenRgb(`--scale-${step}`)));
  const [time, form, aspect, dot, turn] = ["time", "form", "aspect", "dot", "turn"].map(at);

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
    draw(seconds, formed, angle) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time, seconds);
      gl.uniform1f(form, formed);
      gl.uniform1f(turn, angle);
      gl.drawArrays(gl.POINTS, 0, across * deep);
    },
  };
}

const FORM_SECONDS = 2.8;
const DRIFT_FRAME = 1000 / 32; // once settled, the slow drift needs no more than 30 frames a second
const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function HeroField() {
  const canvas = useRef(null);
  const clock = useRef(0);
  const [still] = useState(prefersStill);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const renderer = createRenderer(canvas.current);
    if (!renderer) return undefined; // the section's own ground shows instead
    let frame = 0;
    let last = 0;
    let visible = true;
    let aim = 0;
    let lean = 0;
    const draw = () => {
      const t = clock.current;
      lean += (aim - lean) * 0.06;
      renderer.draw(t, still ? 1 : Math.min(t / FORM_SECONDS, 1), 0.07 * Math.sin(t * 0.12) + lean);
    };
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (last && clock.current > FORM_SECONDS && now - last < DRIFT_FRAME) return;
      clock.current += last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      draw();
    };
    const follow = (event) => { if (event.pointerType === "mouse") aim = (event.clientX / window.innerWidth - 0.5) * 0.16; };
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
    window.addEventListener("pointermove", follow, { passive: true });
    sync();
    return () => {
      window.removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
      resizing.disconnect();
      seeing.disconnect();
    };
  }, [paused, still]);

  return (
    <>
      <canvas ref={canvas} className="hero-field" aria-hidden="true" />
      {!still && <button type="button" className="hero-pause" onClick={() => setPaused(!paused)}>{paused ? "Play motion" : "Pause motion"}</button>}
    </>
  );
}
