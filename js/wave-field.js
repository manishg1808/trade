// Scroll Wave Field 2 — Originkit (adapted to vanilla WebGL for post-hero sections)
(function () {
  const wrapper = document.getElementById("postHeroWrapper");
  const canvas = document.getElementById("waveFieldCanvas");
  if (!wrapper || !canvas) return;

  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
  });
  if (!gl) return;

  const FIELD_W = 3600;
  const FIELD_D = 7000;
  const CAM_Z0 = 700;
  const FOV = 60;
  const DPR_CAP = 1.5;
  const TAU = Math.PI * 2;
  const MAX_COLORS = 8;

  const WAVE_DIRECTION = 0;
  const WAVE_DIR_X = Math.sin((WAVE_DIRECTION * Math.PI) / 180);
  const WAVE_DIR_Z = -Math.cos((WAVE_DIRECTION * Math.PI) / 180);

  const CAM_Y_FULL = 550;
  const CAM_REF_AREA = 1200 * 800;
  const CAM_SCALE_MIN = 0.5;
  const CAM_SCALE_MAX = 2.5;
  const CURSOR_FOLLOW = 7;

  const FLOW_PER_WAVE = 260 / 160;
  const GLOW_PER_LIFT = 100 / 45;

  const config = {
    colors: ["#5A4AE0", "#38bdf8", "#F2D98A"],
    density: 145,
    dotSize: 2,
    scatter: 108,
    cameraHeight: 50,
    waveHeight: 200,
    waveLength: 2070,
    waveSpeed: 75,
    spikeSharpness: 50,
    tiltStart: 12,
    rollStart: 0,
    cursorRadius: 25,
    cursorLift: 45,
  };
  config.flowSpeed = config.waveSpeed * FLOW_PER_WAVE;
  config.hoverGlow = Math.min(400, Math.abs(config.cursorLift) * GLOW_PER_LIFT);

  const VERT = `
precision highp float;

attribute vec2 aGrid;
attribute vec2 aSeed;

uniform vec2  uRes;
uniform float uFocal;
uniform float uTime;
uniform float uAmp;
uniform float uScatter;
uniform float uFreq;
uniform vec2  uDir;
uniform float uFlow;
uniform float uDepth;
uniform float uCamY;
uniform float uCamZ;
uniform float uPitch;
uniform float uRoll;
uniform float uDot;
uniform float uColorCount;
uniform vec2  uJit;
uniform vec3  uColors[8];
uniform vec3  uCursor;
uniform float uCurR;
uniform float uCurS;
uniform float uHover;
uniform float uSpikeSharpness;

varying vec3  vCol;
varying float vA;
varying float vHot;

vec3 pickColor(float sel) {
    float idx = floor(sel * uColorCount);
    vec3 c = uColors[0];
    for (int i = 1; i < 8; i++) {
        if (float(i) >= uColorCount) break;
        if (float(i) == idx) c = uColors[i];
    }
    return c;
}

float surf(vec2 q) {
    float s1 = sin(q.x);
    float s2 = sin(q.x * 0.55 + q.y * 1.15);
    float s3 = sin(q.y * 0.75);
    float sineVal = s1 * 0.55 + s2 * 0.30 + s3 * 0.22;

    float t1 = abs(fract(q.x / 6.2831853) - 0.5) * 4.0 - 1.0;
    float t2 = abs(fract((q.x * 0.55 + q.y * 1.15) / 6.2831853) - 0.5) * 4.0 - 1.0;
    float t3 = abs(fract((q.y * 0.75) / 6.2831853) - 0.5) * 4.0 - 1.0;
    float triVal = t1 * 0.55 + t2 * 0.30 + t3 * 0.22;

    float mixFactor = clamp(uSpikeSharpness / 100.0, 0.0, 1.0);
    return mix(sineVal, triVal, mixFactor);
}

void main() {
    vec2 w = aGrid + (aSeed - 0.5) * uJit;
    w.y = uCamZ + mod(w.y - uFlow - uCamZ, uDepth);

    float h3 = fract(sin(dot(aSeed, vec2(91.37, 47.13))) * 12345.678);
    float h = surf(w * uFreq - uDir * uTime) * uAmp + (h3 - 0.5) * uScatter;

    float cd = length(w - uCursor.xy);
    float g = exp(-(cd * cd) / (uCurR * uCurR)) * uCursor.z;
    h += g * uCurS;

    float g2 = g * g; g2 = g2 * g2; g2 = g2 * g2;

    vec3 p = vec3(w.x, h - uCamY, w.y - uCamZ);
    float c = cos(uPitch);
    float s = sin(uPitch);
    float ry = p.y * c + p.z * s;
    float rz = -p.y * s + p.z * c;

    if (rz < 40.0) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        gl_PointSize = 0.0;
        vCol = uColors[0];
        vA = 0.0;
        vHot = 0.0;
        return;
    }

    float cr = cos(uRoll);
    float sr = sin(uRoll);
    float rx = p.x * cr - ry * sr;
    float ryr = p.x * sr + ry * cr;

    float sx = rx * uFocal / rz;
    float sy = ryr * uFocal / rz;
    gl_Position = vec4(sx / (uRes.x * 0.5), sy / (uRes.y * 0.5), 0.0, 1.0);

    float rad = max(uDot * uFocal / rz, 0.55);
    gl_PointSize = clamp(rad * 2.0 * (1.0 + g2 * uHover * 0.20), 1.0, 220.0);

    float bri = 0.28 + h3 * 0.72;
    vec2 bq = w * vec2(0.0040, 0.0032) - uDir * uTime * 0.30;
    float band = sin(bq.x) + sin(bq.y);
    float sel = fract((band + 2.0) * 0.25 + (aSeed.y - 0.5) * 0.55);

    vCol = pickColor(sel);
    float lum = dot(vCol, vec3(0.299, 0.587, 0.114));
    vHot = (0.25 + 0.75 * lum) * bri * bri * 0.7 + g2 * uHover * 0.55;

    float fog = (1.0 - smoothstep(2800.0, 6400.0, rz))
              * smoothstep(70.0, 240.0, rz);

    vA = bri * fog * (1.0 + g2 * uHover * 0.55);
}
`;

  const FRAG = `
precision highp float;

varying vec3  vCol;
varying float vA;
varying float vHot;

void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;

    float a = (1.0 - smoothstep(0.90, 1.0, d)) * vA;
    vec3 col = vCol + vec3(1.0) * pow(1.0 - d, 10.0) * vHot * 0.9;
    gl_FragColor = vec4(col * a, a);
}
`;

  function parseColor(input) {
    if (!input) return [0, 0, 0];
    const s = input.trim();
    const fn = s.match(/rgba?\(([^)]+)\)/i);
    if (fn) {
      const p = fn[1].split(",").map((v) => parseFloat(v.trim()));
      return [(p[0] || 0) / 255, (p[1] || 0) / 255, (p[2] || 0) / 255];
    }
    let h = s.replace("#", "");
    if (h.length === 3 || h.length === 4) {
      h = h.split("").map((c) => c + c).join("");
    }
    h = h.padEnd(6, "0");
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("ScrollWaveField shader:", gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("ScrollWaveField link:", gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  const aGrid = gl.getAttribLocation(prog, "aGrid");
  const aSeed = gl.getAttribLocation(prog, "aSeed");
  const U = (n) => gl.getUniformLocation(prog, n);
  const u = {
    res: U("uRes"),
    focal: U("uFocal"),
    time: U("uTime"),
    amp: U("uAmp"),
    scatter: U("uScatter"),
    freq: U("uFreq"),
    dir: U("uDir"),
    flow: U("uFlow"),
    depth: U("uDepth"),
    camY: U("uCamY"),
    camZ: U("uCamZ"),
    pitch: U("uPitch"),
    roll: U("uRoll"),
    dot: U("uDot"),
    colorCount: U("uColorCount"),
    jit: U("uJit"),
    colors: U("uColors[0]"),
    cursor: U("uCursor"),
    curR: U("uCurR"),
    curS: U("uCurS"),
    hover: U("uHover"),
    spikeSharpness: U("uSpikeSharpness"),
  };

  const gridBuf = gl.createBuffer();
  const seedBuf = gl.createBuffer();
  const palBuf = new Float32Array(MAX_COLORS * 3);

  const cols = Math.max(8, Math.round(config.density));
  const rows = Math.max(8, Math.round(config.density * 2));
  const count = cols * rows;
  const spacingX = FIELD_W / (cols - 1);
  const spacingZ = FIELD_D / (rows - 1);

  const grid = new Float32Array(count * 2);
  const seed = new Float32Array(count * 2);
  const rnd = mulberry32(0x5eed);
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid[idx * 2] = -FIELD_W / 2 + (c + 0.5) * spacingX;
      grid[idx * 2 + 1] = r * spacingZ;
      seed[idx * 2] = rnd();
      seed[idx * 2 + 1] = rnd();
      idx++;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
  gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let areaScale = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    cssW = canvas.clientWidth || wrapper.clientWidth || 0;
    cssH = canvas.clientHeight || window.innerHeight || 0;
    areaScale =
      cssW > 0 && cssH > 0
        ? Math.min(
            CAM_SCALE_MAX,
            Math.max(CAM_SCALE_MIN, Math.sqrt((cssW * cssH) / CAM_REF_AREA))
          )
        : 1;
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const pointer = {
    x: 0,
    y: 0,
    sx: 0,
    sy: 0,
    active: 0,
    target: 0,
    press: 0,
    pressTarget: 0,
  };

  wrapper.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.target = 1;
  });
  wrapper.addEventListener("pointerleave", () => {
    pointer.target = 0;
    pointer.pressTarget = 0;
  });
  wrapper.addEventListener("pointerdown", () => {
    pointer.pressTarget = 1;
  });
  wrapper.addEventListener("pointercancel", () => {
    pointer.pressTarget = 0;
  });
  window.addEventListener("pointerup", () => {
    pointer.pressTarget = 0;
  });

  function groundHit(mx, my, wDev, hDev, focal, pitch, roll, camY, camZ) {
    const px = mx * dpr - wDev / 2;
    const py = -(my * dpr - hDev / 2);
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const sx = px * cr + py * sr;
    const sy = -px * sr + py * cr;
    const dx = sx / focal;
    const dy = sy / focal;
    const c = Math.cos(pitch);
    const s = Math.sin(pitch);
    const wy = dy * c - s;
    const wz = dy * s + c;
    if (wy > -1e-4) return null;
    const t = -camY / wy;
    return { x: dx * t, z: camZ + wz * t };
  }

  let last = performance.now();
  let phase = 0;
  let flow = 0;
  let hitX = 0;
  let hitZ = -1e6;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (cssW <= 0 || cssH <= 0) {
      resize();
      if (cssW <= 0 || cssH <= 0) return;
    }

    // Smoothly ease hover and press gates
    const gateK = 1 - Math.exp(-dt * 6);
    pointer.active += (pointer.target - pointer.active) * gateK;
    pointer.press += (pointer.pressTarget - pointer.press) * gateK;
    const speedMul = 1 + pointer.press;

    if (pointer.active < 0.002) {
      pointer.sx = pointer.x;
      pointer.sy = pointer.y;
    } else {
      const k = 1 - Math.exp(-dt * CURSOR_FOLLOW);
      pointer.sx += (pointer.x - pointer.sx) * k;
      pointer.sy += (pointer.y - pointer.sy) * k;
    }

    phase += dt * (config.waveSpeed / 100) * speedMul;
    flow = (flow + dt * config.flowSpeed * speedMul) % FIELD_D;

    const pitch = (config.tiltStart * Math.PI) / 180;
    const roll = (-config.rollStart * Math.PI) / 180;
    const camY = (config.cameraHeight / 100) * CAM_Y_FULL * areaScale;
    const camZ = CAM_Z0;

    const wDev = canvas.width;
    const hDev = canvas.height;
    const focal = hDev / (2 * Math.tan(((FOV / 2) * Math.PI) / 180));

    if (pointer.active <= 0.001) {
      hitX = 0;
      hitZ = -1e6;
    } else {
      const hit = groundHit(
        pointer.sx,
        pointer.sy,
        wDev,
        hDev,
        focal,
        pitch,
        roll,
        camY,
        camZ
      );
      if (hit) {
        hitX = hit.x;
        hitZ = hit.z;
      } else if (hitZ === -1e6) {
        hitX = 0;
        hitZ = FIELD_D;
      }
    }

    const pal = config.colors.slice(0, MAX_COLORS);
    for (let i = 0; i < pal.length; i++) {
      const [cr2, cg2, cb2] = parseColor(pal[i]);
      palBuf[i * 3] = cr2;
      palBuf[i * 3 + 1] = cg2;
      palBuf[i * 3 + 2] = cb2;
    }

    gl.uniform2f(u.res, wDev, hDev);
    gl.uniform1f(u.focal, focal);
    gl.uniform1f(u.time, phase);
    gl.uniform1f(u.amp, config.waveHeight);
    gl.uniform1f(u.scatter, config.scatter);
    gl.uniform1f(u.freq, TAU / Math.max(50, config.waveLength));
    gl.uniform2f(u.dir, WAVE_DIR_X, WAVE_DIR_Z);
    gl.uniform1f(u.flow, flow);
    gl.uniform1f(u.depth, FIELD_D);
    gl.uniform1f(u.camY, camY);
    gl.uniform1f(u.camZ, camZ);
    gl.uniform1f(u.pitch, pitch);
    gl.uniform1f(u.roll, roll);
    gl.uniform1f(u.dot, config.dotSize);
    gl.uniform1f(u.colorCount, pal.length);
    gl.uniform2f(u.jit, spacingX * 0.25, spacingZ * 0.7);
    gl.uniform3fv(u.colors, palBuf);
    gl.uniform3f(u.cursor, hitX, hitZ, pointer.active);
    gl.uniform1f(u.curR, Math.max(1, (config.cursorRadius / 100) * (FIELD_W / 2)));
    gl.uniform1f(u.curS, config.cursorLift);
    gl.uniform1f(u.hover, config.hoverGlow / 100);
    gl.uniform1f(u.spikeSharpness, config.spikeSharpness);

    gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
    gl.enableVertexAttribArray(aGrid);
    gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 2, gl.FLOAT, false, 0, 0);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  requestAnimationFrame(frame);
})();
