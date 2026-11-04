"use client";

import { useEffect, useRef } from "react";

/*
 * A live Gray-Scott reaction-diffusion system (Turing's model of biological
 * pattern formation) drawn inside a specimen dish. Runs on the GPU through
 * WebGL, with a small CPU fallback. Tapping the dish seeds new growth.
 */

type Vec3 = [number, number, number];
type Seed = Vec3 | null;
interface Engine {
  step: (n: number, seed?: Seed) => void;
  draw: () => void;
}

const INK: Vec3 = [0x25 / 255, 0x39 / 255, 0xc1 / 255];
const SOFT: Vec3 = [0x9a / 255, 0xa7 / 255, 0xea / 255];

const VS =
  "attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*0.5+0.5;gl_Position=vec4(a_pos,0.0,1.0);}";

const FS_INIT = `precision highp float;varying vec2 v_uv;uniform float u_rand;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+u_rand)*43758.5453);}
void main(){
  vec2 g=v_uv*11.0;vec2 c=floor(g);vec2 f=fract(g);
  vec2 ctr=vec2(h(c+1.7),h(c+3.1))*0.6+0.2;float r=mix(0.07,0.2,h(c+7.3));
  float on=step(0.42,h(c))*step(distance(f,ctr),r);
  gl_FragColor=vec4(1.0-0.5*on,0.25*on,0.0,1.0);
}`;

const FS_STEP = `precision highp float;varying vec2 v_uv;uniform sampler2D u_s;uniform vec2 u_px;uniform vec3 u_seed;uniform float u_t;
void main(){
  vec2 c=texture2D(u_s,v_uv).rg;
  vec2 l=-c+0.2*(texture2D(u_s,v_uv+vec2(u_px.x,0.0)).rg+texture2D(u_s,v_uv-vec2(u_px.x,0.0)).rg+texture2D(u_s,v_uv+vec2(0.0,u_px.y)).rg+texture2D(u_s,v_uv-vec2(0.0,u_px.y)).rg)
   +0.05*(texture2D(u_s,v_uv+u_px).rg+texture2D(u_s,v_uv-u_px).rg+texture2D(u_s,v_uv+vec2(u_px.x,-u_px.y)).rg+texture2D(u_s,v_uv+vec2(-u_px.x,u_px.y)).rg);
  float x=smoothstep(0.08,0.92,v_uv.x);
  float F=mix(0.0315,0.0565,x)+0.0018*sin(6.2831*v_uv.y+u_t*0.05);
  float k=mix(0.0642,0.0620,x);
  float u=c.r,v=c.g,uvv=u*v*v;
  u+=l.r-uvv+F*(1.0-u);
  v+=0.5*l.g+uvv-(F+k)*v;
  if(u_seed.z>0.0&&distance(v_uv,u_seed.xy)<u_seed.z){u=0.5;v=0.25;}
  gl_FragColor=vec4(clamp(u,0.0,1.0),clamp(v,0.0,1.0),0.0,1.0);
}`;

const FS_DRAW = `precision highp float;varying vec2 v_uv;uniform sampler2D u_s;uniform vec2 u_size;uniform vec3 u_ink;uniform vec3 u_soft;
float sv(vec2 uv){vec2 p=uv*u_size-0.5;vec2 i=floor(p);vec2 f=p-i;vec2 px=1.0/u_size;vec2 b=(i+0.5)*px;
  float a=texture2D(u_s,b).g;float c=texture2D(u_s,b+vec2(px.x,0.0)).g;float d=texture2D(u_s,b+vec2(0.0,px.y)).g;float e=texture2D(u_s,b+px).g;
  return mix(mix(a,c,f.x),mix(d,e,f.x),f.y);}
void main(){
  float v=sv(v_uv);
  float body=smoothstep(0.165,0.235,v);
  float halo=smoothstep(0.03,0.16,v)*0.2;
  float core=smoothstep(0.30,0.42,v);
  vec3 col=mix(u_soft,u_ink,body);col=mix(col,u_ink*0.72,core*0.5);
  float a=max(body,halo);
  gl_FragColor=vec4(col*a,a);
}`;

/** Checks on a throwaway canvas, so a failure never blocks the 2D fallback. */
function gpuSupported(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl2 = c.getContext("webgl2");
    if (gl2) return !!(gl2.getExtension("EXT_color_buffer_float") || gl2.getExtension("EXT_color_buffer_half_float"));
    const gl1 = c.getContext("webgl");
    return !!(gl1 && gl1.getExtension("OES_texture_half_float"));
  } catch {
    return false;
  }
}

function makeGPU(canvas: HTMLCanvasElement, SIM: number): Engine | null {
  const opts: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
  let gl: WebGLRenderingContext;
  let internal: number;
  let format: number;
  let type: number;
  const gl2 = canvas.getContext("webgl2", opts);
  if (gl2) {
    if (!(gl2.getExtension("EXT_color_buffer_float") || gl2.getExtension("EXT_color_buffer_half_float"))) return null;
    gl = gl2 as unknown as WebGLRenderingContext;
    internal = gl2.RGBA16F;
    format = gl2.RGBA;
    type = gl2.HALF_FLOAT;
  } else {
    const gl1 = canvas.getContext("webgl", opts);
    if (!gl1) return null;
    const hf = gl1.getExtension("OES_texture_half_float");
    if (!hf) return null;
    gl1.getExtension("EXT_color_buffer_half_float");
    gl = gl1;
    internal = gl1.RGBA;
    format = gl1.RGBA;
    type = hf.HALF_FLOAT_OES;
  }

  const shader = (kind: number, src: string) => {
    const s = gl.createShader(kind);
    if (!s) throw new Error("shader");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const program = (fs: string) => {
    const p = gl.createProgram();
    if (!p) throw new Error("program");
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "a_pos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    return p;
  };
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, SIM, SIM, 0, format, type, null);
    return t;
  };
  const framebuffer = (t: WebGLTexture | null) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };

  const tA = texture();
  const tB = texture();
  let src = { t: tA, f: framebuffer(tA) };
  let dst = { t: tB, f: framebuffer(tB) };
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const pInit = program(FS_INIT);
  const pStep = program(FS_STEP);
  const pDraw = program(FS_DRAW);
  const u = {
    rand: gl.getUniformLocation(pInit, "u_rand"),
    s: gl.getUniformLocation(pStep, "u_s"),
    px: gl.getUniformLocation(pStep, "u_px"),
    seed: gl.getUniformLocation(pStep, "u_seed"),
    t: gl.getUniformLocation(pStep, "u_t"),
    ds: gl.getUniformLocation(pDraw, "u_s"),
    size: gl.getUniformLocation(pDraw, "u_size"),
    ink: gl.getUniformLocation(pDraw, "u_ink"),
    soft: gl.getUniformLocation(pDraw, "u_soft"),
  };

  gl.disable(gl.BLEND);
  gl.useProgram(pInit);
  gl.uniform1f(u.rand, Math.random() * 97);
  gl.bindFramebuffer(gl.FRAMEBUFFER, src.f);
  gl.viewport(0, 0, SIM, SIM);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  let time = 0;
  return {
    step(n, seed) {
      gl.useProgram(pStep);
      gl.viewport(0, 0, SIM, SIM);
      gl.uniform2f(u.px, 1 / SIM, 1 / SIM);
      gl.uniform1i(u.s, 0);
      gl.activeTexture(gl.TEXTURE0);
      for (let i = 0; i < n; i++) {
        const s = i === 0 && seed ? seed : null;
        gl.uniform3f(u.seed, s ? s[0] : 0, s ? s[1] : 0, s ? s[2] : 0);
        gl.uniform1f(u.t, time++);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
        gl.bindTexture(gl.TEXTURE_2D, src.t);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const tmp = src;
        src = dst;
        dst = tmp;
      }
    },
    draw() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pDraw);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(u.ds, 0);
      gl.uniform2f(u.size, SIM, SIM);
      gl.uniform3f(u.ink, INK[0], INK[1], INK[2]);
      gl.uniform3f(u.soft, SOFT[0], SOFT[1], SOFT[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

function makeCPU(canvas: HTMLCanvasElement, SIM: number): Engine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const n = SIM * SIM;
  let U = new Float32Array(n).fill(1);
  let V = new Float32Array(n);
  let U2 = new Float32Array(n);
  let V2 = new Float32Array(n);
  const idx = (x: number, y: number) => {
    const cx = x < 0 ? 0 : x >= SIM ? SIM - 1 : x;
    const cy = y < 0 ? 0 : y >= SIM ? SIM - 1 : y;
    return cy * SIM + cx;
  };
  const plant = (sx: number, sy: number, r: number) => {
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (x * x + y * y <= r * r) {
          const j = idx(sx + x, sy + y);
          U[j] = 0.5;
          V[j] = 0.25;
        }
  };
  for (let s = 0; s < 60; s++) plant((Math.random() * SIM) | 0, (Math.random() * SIM) | 0, 2 + Math.random() * 3);
  const off = document.createElement("canvas");
  off.width = SIM;
  off.height = SIM;
  const octx = off.getContext("2d");
  if (!octx) return null;
  const img = octx.createImageData(SIM, SIM);
  return {
    step(steps, seed) {
      if (seed) plant((seed[0] * SIM) | 0, ((1 - seed[1]) * SIM) | 0, seed[2] * SIM);
      for (let k = 0; k < steps; k++) {
        for (let y = 0; y < SIM; y++) {
          for (let x = 0; x < SIM; x++) {
            const i = y * SIM + x;
            const u = U[i];
            const v = V[i];
            const lu = -u + 0.2 * (U[idx(x + 1, y)] + U[idx(x - 1, y)] + U[idx(x, y + 1)] + U[idx(x, y - 1)]) +
              0.05 * (U[idx(x + 1, y + 1)] + U[idx(x - 1, y - 1)] + U[idx(x + 1, y - 1)] + U[idx(x - 1, y + 1)]);
            const lv = -v + 0.2 * (V[idx(x + 1, y)] + V[idx(x - 1, y)] + V[idx(x, y + 1)] + V[idx(x, y - 1)]) +
              0.05 * (V[idx(x + 1, y + 1)] + V[idx(x - 1, y - 1)] + V[idx(x + 1, y - 1)] + V[idx(x - 1, y + 1)]);
            const fx = Math.min(1, Math.max(0, (x / SIM - 0.08) / 0.84));
            const F = 0.0315 + 0.025 * fx;
            const K = 0.0642 - 0.0022 * fx;
            const uvv = u * v * v;
            U2[i] = Math.min(1, Math.max(0, u + lu - uvv + F * (1 - u)));
            V2[i] = Math.min(1, Math.max(0, v + 0.5 * lv + uvv - (F + K) * v));
          }
        }
        [U, U2] = [U2, U];
        [V, V2] = [V2, V];
      }
    },
    draw() {
      const d = img.data;
      for (let i = 0; i < n; i++) {
        const v = V[i];
        const body = Math.min(1, Math.max(0, (v - 0.165) / 0.07));
        const a = Math.max(body, Math.min(1, Math.max(0, (v - 0.03) / 0.13)) * 0.2);
        d[i * 4] = (SOFT[0] + (INK[0] - SOFT[0]) * body) * 255;
        d[i * 4 + 1] = (SOFT[1] + (INK[1] - SOFT[1]) * body) * 255;
        d[i * 4 + 2] = (SOFT[2] + (INK[2] - SOFT[2]) * body) * 255;
        d[i * 4 + 3] = a * 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
    },
  };
}

function Reticle() {
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2;
    const major = i % 10 === 0;
    const r0 = major ? 94.2 : 97;
    const r1 = 99.4;
    return (
      <line
        key={i}
        className={major ? "tick major" : "tick"}
        x1={(100 + Math.cos(a) * r0).toFixed(2)}
        y1={(100 + Math.sin(a) * r0).toFixed(2)}
        x2={(100 + Math.cos(a) * r1).toFixed(2)}
        y2={(100 + Math.sin(a) * r1).toFixed(2)}
      />
    );
  });
  return (
    <svg className="reticle" viewBox="0 0 200 200" aria-hidden="true">
      <circle className="ring" cx="100" cy="100" r="99.4" />
      {ticks}
    </svg>
  );
}

export default function SpecimenDish() {
  const dishRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const dish = dishRef.current;
    const canvas = canvasRef.current;
    if (!dish || !canvas) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sizeCanvas = () => {
      const r = dish.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        return true;
      }
      return false;
    };
    sizeCanvas();

    let engine: Engine | null = null;
    let gpu = false;
    if (gpuSupported()) {
      try {
        engine = makeGPU(canvas, 320);
        gpu = !!engine;
      } catch {
        engine = null;
      }
    }
    if (!engine && !gpu) engine = makeCPU(canvas, 112);
    if (!engine) return;
    const eng = engine;

    const STEPS = gpu ? 10 : 2;
    eng.step(gpu ? 1700 : 180);
    eng.draw();

    let pendingSeed: Seed = null;
    let visible = true;
    let lastAuto = 0;
    let raf = 0;

    const seedAt = (ev: PointerEvent) => {
      const r = dish.getBoundingClientRect();
      pendingSeed = [(ev.clientX - r.left) / r.width, 1 - (ev.clientY - r.top) / r.height, 0.024];
      if (reduceMotion) {
        eng.step(gpu ? 260 : 60, pendingSeed);
        pendingSeed = null;
        eng.draw();
      }
    };
    const onDown = (ev: PointerEvent) => seedAt(ev);
    const onMove = (ev: PointerEvent) => {
      if (ev.buttons & 1 && ev.pointerType === "mouse") seedAt(ev);
    };

    const frame = (ts: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (ts - lastAuto > 2600) {
        lastAuto = ts;
        if (!pendingSeed) pendingSeed = [0.15 + Math.random() * 0.7, 0.15 + Math.random() * 0.7, 0.016];
      }
      eng.step(STEPS, pendingSeed);
      pendingSeed = null;
      eng.draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!reduceMotion && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const onResize = () => {
      if (sizeCanvas()) eng.draw();
    };

    dish.addEventListener("pointerdown", onDown);
    dish.addEventListener("pointermove", onMove);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", start);
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            visible = entries[0].isIntersecting;
            start();
          })
        : null;
    io?.observe(dish);
    start();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      dish.removeEventListener("pointerdown", onDown);
      dish.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return (
    <figure className="specimen">
      <div className="dish" ref={dishRef}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <Reticle />
      </div>
      <figcaption>
        A live Turing pattern: two simple chemical laws, endless biological form. Tap the dish to
        seed new growth.
      </figcaption>
    </figure>
  );
}
