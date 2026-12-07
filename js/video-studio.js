/* ============================================================================
 * js/video-studio.js — Dedicated Full-Page 3D WebGL + Kling/Colab Video Studio (V180)
 *   - 5 True WebGL 3D Worlds:
 *       0: 3D Neon Warp Tunnel
 *       1: 3D Raymarched Crystal Core + Orbiting Rings
 *       2: 3D Procedural Cyber Mountain Terrain Flyover
 *       3: 3D Cosmic Black Hole & Swirling Nebula
 *       4: 3D Hologram Matrix Grid + Data Beams
 *   - Smart Prompt Analyzer: auto-picks best 3D World, Theme & Multi-Scene Storyboard
 *   - Full-bleed cinematic typography + Karaoke Captions + Beat-reactive glow
 *   - Live Preview + Real 30fps .webm Export + Kling/Colab Photorealistic AI Bridge
 * ============================================================================ */
(function () {
  'use strict';

  const THEMES = {
    anime: { name: 'Itachi Crimson', c1: [0.95, 0.18, 0.22], c2: [0.98, 0.60, 0.10], bg: [0.05, 0.01, 0.02], accent: '#ef4444', accent2: '#f59e0b', text: '#ffffff' },
    cyber: { name: 'Cyber Neon',     c1: [0.12, 0.76, 0.85], c2: [0.52, 0.25, 0.95], bg: [0.02, 0.04, 0.09], accent: '#20b8cd', accent2: '#8b5cf6', text: '#ffffff' },
    gold:  { name: 'Cinematic Gold', c1: [0.96, 0.72, 0.18], c2: [0.88, 0.32, 0.16], bg: [0.05, 0.03, 0.02], accent: '#f59e0b', accent2: '#f97316', text: '#ffffff' },
    neon:  { name: 'Hyper Magenta',  c1: [0.94, 0.24, 0.62], c2: [0.06, 0.76, 0.88], bg: [0.04, 0.02, 0.08], accent: '#ec4899', accent2: '#06b6d4', text: '#ffffff' }
  };

  const RATIOS = {
    '9:16': { w: 540, h: 960 },
    '16:9': { w: 960, h: 540 },
    '1:1':  { w: 720, h: 720 }
  };

  const VS_3D = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';

  const FS_3D = `
precision mediump float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_mode; // 0=Tunnel, 1=Core, 2=Terrain, 3=BlackHole, 4=Matrix3D
uniform float u_beat;
uniform vec2 u_tilt;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_bg;

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// 0: 3D Neon Warp Tunnel
vec3 sceneTunnel(vec2 uv, float t) {
  vec3 ro = vec3(sin(t * 0.6) * 0.25, cos(t * 0.5) * 0.25, t * 3.6);
  vec3 rd = normalize(vec3(uv, 1.15));
  rd.xy *= rot(sin(t * 0.35) * 0.28);
  vec3 col = u_bg;
  float glow = 0.0, d = 0.0;
  for (int i = 0; i < 40; i++) {
    vec3 p = ro + rd * d;
    p.xy *= rot(p.z * 0.14);
    float rad = 1.35 + 0.18 * sin(p.z * 0.9 + t) + u_beat * 0.08;
    float cyl = rad - length(p.xy);
    glow += 0.018 / (0.06 + abs(cyl) * 2.2);
    if (d > 22.0) break;
    if (cyl < 0.03) {
      float ang = atan(p.y, p.x);
      float grid = smoothstep(0.06, 0.0, abs(fract(ang * 2.546) - 0.5))
                 + smoothstep(0.07, 0.0, abs(fract(p.z * 0.5) - 0.5));
      col += mix(u_c1, u_c2, 0.5 + 0.5 * sin(p.z * 0.4 + ang)) * (0.25 + grid * 1.5) * exp(-d * 0.11);
      break;
    }
    d += max(0.04, abs(cyl) * 0.55);
  }
  col += mix(u_c1, u_c2, 0.5 + 0.5 * sin(t)) * glow * 0.22 + u_c1 * (0.14 / (length(uv) + 0.18));
  return col;
}

// 1: 3D Raymarched Crystal Core + Orbiting Rings
float mapCore(vec3 p, float t) {
  vec3 q = p;
  q.xz *= rot(t * 0.55); q.xy *= rot(t * 0.35);
  float disp = sin(q.x * 4.2 + t * 2.2) * sin(q.y * 4.2 - t * 1.8) * sin(q.z * 4.2 + t * 1.5) * (0.14 + u_beat * 0.07);
  float sphere = length(q) - 0.92 + disp;
  vec3 r1 = p; r1.xy *= rot(t * 0.8); r1.yz *= rot(0.95);
  float t1 = length(vec2(length(r1.xz) - 1.48, r1.y)) - 0.045;
  vec3 r2 = p; r2.xz *= rot(-t * 0.65); r2.xy *= rot(1.25);
  float t2 = length(vec2(length(r2.xz) - 1.72, r2.y)) - 0.035;
  return min(sphere, min(t1, t2));
}
vec3 calcNormal(vec3 p, float t) {
  vec2 e = vec2(0.004, 0.0);
  return normalize(vec3(
    mapCore(p + e.xyy, t) - mapCore(p - e.xyy, t),
    mapCore(p + e.yxy, t) - mapCore(p - e.yxy, t),
    mapCore(p + e.yyx, t) - mapCore(p - e.yyx, t)
  ));
}
vec3 sceneCore(vec2 uv, float t) {
  vec3 ro = vec3(0.0, 0.0, -3.5 + sin(t * 0.5) * 0.25);
  vec3 rd = normalize(vec3(uv, 1.35));
  vec3 col = u_bg + mix(u_c1, u_c2, uv.y * 0.5 + 0.5) * (0.12 / (length(uv) + 0.35));
  float d = 0.0, rimGlow = 0.0;
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * d;
    float h = mapCore(p, t);
    rimGlow += 0.012 / (0.04 + abs(h) * 3.0);
    if (h < 0.004) {
      vec3 n = calcNormal(p, t);
      vec3 l1 = normalize(vec3(1.5, 2.0, -2.0));
      vec3 l2 = normalize(vec3(-2.0, -1.2, -1.0));
      float diff1 = max(dot(n, l1), 0.0), diff2 = max(dot(n, l2), 0.0);
      float spec = pow(max(dot(reflect(-l1, n), -rd), 0.0), 28.0);
      float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
      col = u_bg * 0.5 + u_c1 * diff1 * 0.95 + u_c2 * diff2 * 0.75 + vec3(1.0) * spec * 0.85 + mix(u_c1, u_c2, 0.5) * fres * 1.4;
      break;
    }
    if (d > 8.0) break;
    d += h * 0.85;
  }
  return col + mix(u_c1, u_c2, 0.5 + 0.5 * sin(t)) * rimGlow * 0.16;
}

// 2: 3D Cyber Terrain Flyover
float terrainH(vec2 p) {
  float n = noise2(p * 0.45) * 1.15 + noise2(p * 1.1) * 0.42;
  return n * (0.35 + smoothstep(0.3, 2.2, abs(p.x)) * 1.35) - 0.85;
}
vec3 sceneTerrain(vec2 uv, float t) {
  vec3 ro = vec3(sin(t * 0.35) * 0.45, 0.85, t * 2.8);
  vec3 rd = normalize(vec3(uv.x, uv.y - 0.08, 1.25));
  vec3 sky = mix(u_bg, u_c2 * 0.35, smoothstep(-0.2, 0.65, uv.y));
  float sunD = length(uv - vec2(0.0, 0.24));
  sky += mix(u_c1, u_c2, 0.4) * smoothstep(0.24, 0.19, sunD) * (0.65 + 0.35 * sin(uv.y * 85.0 - t * 3.0));
  sky += u_c1 * (0.09 / (sunD + 0.12));
  vec3 col = sky;
  float d = 0.5;
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * d;
    float h = p.y - terrainH(p.xz);
    if (h < 0.02) {
      float gx = smoothstep(0.07, 0.0, abs(fract(p.x * 1.2) - 0.5));
      float gz = smoothstep(0.07, 0.0, abs(fract(p.z * 1.2) - 0.5));
      vec3 ground = u_bg * 1.4 + mix(u_c1, u_c2, clamp((p.y + 0.8) * 0.8, 0.0, 1.0)) * (0.18 + max(gx, gz) * 1.35);
      col = mix(sky, ground, exp(-d * 0.095));
      break;
    }
    if (d > 22.0) break;
    d += max(0.08, h * 0.48);
  }
  return col;
}

// 3: 3D Cosmic Black Hole & Accretion Disk
vec3 sceneBlackHole(vec2 uv, float t) {
  vec2 p = uv * rot(t * 0.12);
  float r = length(p);
  float a = atan(p.y, p.x);
  // Gravitational lensing swirl
  float swirl = a + 2.4 / (r + 0.22) - t * 1.35;
  float disk = noise2(vec2(swirl * 2.5, r * 7.0 - t * 1.4));
  float ring = exp(-abs(r - 0.36) * 10.5) * (0.75 + 0.45 * disk + u_beat * 0.25);
  float halo = 0.09 / (abs(r - 0.28) + 0.06);
  // Starfield
  float stars = pow(hash21(floor(uv * 95.0 + vec2(floor(t * 0.4), 0.0))), 26.0) * 1.8;
  vec3 col = u_bg + vec3(stars) + mix(u_c1, u_c2, 0.5 + 0.5 * sin(swirl)) * (ring * 1.45 + halo * 0.35);
  // Event horizon pitch-black core
  col *= smoothstep(0.21, 0.27, r);
  return col;
}

// 4: 3D Hologram Matrix Grid + Vertical Data Beams
vec3 sceneMatrix3D(vec2 uv, float t) {
  vec3 col = u_bg;
  // Perspective ceiling & floor planes
  float py = abs(uv.y) + 0.04;
  float z = 0.85 / py;
  float x = uv.x * z;
  float gx = smoothstep(0.06, 0.0, abs(fract(x * 0.8) - 0.5));
  float gz = smoothstep(0.06, 0.0, abs(fract(z * 0.7 - t * 2.4) - 0.5));
  float fade = exp(-z * 0.14);
  col += u_c1 * max(gx, gz) * fade * 1.1;
  // Vertical hologram data streams
  float colId = floor((uv.x + 1.0) * 18.0);
  float speed = 1.4 + hash21(vec2(colId, 3.1)) * 2.4;
  float stream = fract(uv.y * 2.2 + t * speed + hash21(vec2(colId, 9.7)));
  float beam = smoothstep(0.18, 0.0, abs(fract((uv.x + 1.0) * 18.0) - 0.5)) * pow(1.0 - stream, 5.0);
  col += mix(u_c1, u_c2, hash21(vec2(colId, 1.2))) * beam * (0.8 + u_beat * 0.4);
  return col;
}

// 5: 3D Sharingan / Anime Energy Vortex
vec3 sceneSharingan(vec2 uv, float t) {
  vec2 p = uv * rot(t * 0.85);
  float r = length(p);
  float a = atan(p.y, p.x);
  float blades = pow(0.5 + 0.5 * cos(a * 3.0 + r * 6.0 - t * 3.2), 4.0);
  float ring1 = exp(-abs(r - 0.34) * 26.0);
  float ring2 = exp(-abs(r - 0.58) * 18.0);
  float pupil = smoothstep(0.11, 0.08, r);
  float aura = (0.14 + u_beat * 0.12) / (r + 0.15);
  vec3 col = u_bg + mix(u_c1, u_c2, blades) * (blades * 0.85 * exp(-r * 1.4) + ring1 * 1.6 + ring2 * 1.1 + aura * 0.45);
  col = mix(col, vec3(0.02), pupil);
  return col;
}

// 6: 3D Liquid Glass Ocean Waves
vec3 sceneOcean(vec2 uv, float t) {
  vec3 sky = mix(u_bg, u_c2 * 0.4, smoothstep(-0.15, 0.7, uv.y));
  float moon = smoothstep(0.18, 0.14, length(uv - vec2(0.0, 0.28)));
  sky += mix(vec3(1.0), u_c1, 0.35) * moon * 1.2;
  if (uv.y > 0.02) return sky;
  float z = 0.55 / (-uv.y + 0.03);
  float x = uv.x * z;
  float w1 = sin(x * 1.8 + t * 2.2) * cos(z * 1.1 - t * 2.8);
  float w2 = noise2(vec2(x * 0.9, z * 0.8 - t * 1.6));
  float spec = pow(max(0.0, w1 * 0.5 + w2 * 0.65), 3.0);
  float path = exp(-abs(uv.x) * 4.5);
  vec3 water = u_bg * 1.2 + mix(u_c1, u_c2, w2) * (0.25 + spec * 1.2) + vec3(1.0) * spec * path * 0.9;
  return mix(sky, water, exp(-z * 0.06));
}

// 7: 3D Volcanic Magma Core
vec3 sceneMagma(vec2 uv, float t) {
  vec2 p = uv * 2.4;
  float n1 = noise2(p + vec2(t * 0.35, -t * 0.55));
  float n2 = noise2(p * 2.3 - vec2(t * 0.45, t * 0.3) + n1 * 1.6);
  float cracks = smoothstep(0.42, 0.78, n2);
  float core = 0.18 / (length(uv) + 0.22);
  vec3 lava = mix(u_bg, u_c1 * 1.4, cracks) + u_c2 * pow(cracks, 3.0) * (1.2 + u_beat * 0.5);
  return lava + u_c1 * core * 0.4;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y) + u_tilt * 0.14;
  vec3 col;
  if (u_mode < 0.5) col = sceneTunnel(uv, u_t);
  else if (u_mode < 1.5) col = sceneCore(uv, u_t);
  else if (u_mode < 2.5) col = sceneTerrain(uv, u_t);
  else if (u_mode < 3.5) col = sceneBlackHole(uv, u_t);
  else if (u_mode < 4.5) col = sceneMatrix3D(uv, u_t);
  else if (u_mode < 5.5) col = sceneSharingan(uv, u_t);
  else if (u_mode < 6.5) col = sceneOcean(uv, u_t);
  else col = sceneMagma(uv, u_t);

  col *= clamp(1.0 - dot(uv, uv) * 0.30, 0.35, 1.0);
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.90));
  gl_FragColor = vec4(col, 1.0);
}
`;

  function createWebGL3D(w, h) {
    try {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const gl = c.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
      if (!gl) return null;
      const comp = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = comp(gl.VERTEX_SHADER, VS_3D), fs = comp(gl.FRAGMENT_SHADER, FS_3D);
      if (!vs || !fs) return null;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const U = {
        res: gl.getUniformLocation(prog, 'u_res'),
        t: gl.getUniformLocation(prog, 'u_t'),
        mode: gl.getUniformLocation(prog, 'u_mode'),
        beat: gl.getUniformLocation(prog, 'u_beat'),
        tilt: gl.getUniformLocation(prog, 'u_tilt'),
        c1: gl.getUniformLocation(prog, 'u_c1'),
        c2: gl.getUniformLocation(prog, 'u_c2'),
        bg: gl.getUniformLocation(prog, 'u_bg')
      };
      return {
        canvas: c,
        resize(nw, nh) { if (c.width !== nw || c.height !== nh) { c.width = nw; c.height = nh; } },
        render(tSec, modeIdx, theme, beat, tx, ty) {
          gl.viewport(0, 0, c.width, c.height);
          gl.uniform2f(U.res, c.width, c.height);
          gl.uniform1f(U.t, tSec);
          gl.uniform1f(U.mode, modeIdx);
          gl.uniform1f(U.beat, beat);
          if (U.tilt) gl.uniform2f(U.tilt, tx || 0, ty || 0);
          gl.uniform3fv(U.c1, theme.c1);
          gl.uniform3fv(U.c2, theme.c2);
          gl.uniform3fv(U.bg, theme.bg);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };
    } catch (_) { return null; }
  }

  // Smart Prompt Analyzer: detects genre from ANY prompt and picks world, theme & scenes
  function analyzePromptAndBuildScenes(promptText, customScenesText, worldChoice, themeChoice) {
    const raw = String(promptText || '').trim() || 'Itachi AI — Next-Gen 3D Video';
    const low = raw.toLowerCase();

    let autoWorld = 0;
    let autoTheme = 'cyber';
    let genre = 'general';

    if (/(itachi|anime|uchiha|naruto|chakra|warrior|fight|crimson|sharingan|demon|sword)/i.test(low)) {
      autoWorld = 5; autoTheme = 'anime'; genre = 'anime';
    } else if (/(space|galaxy|black hole|cosmos|planet|star|universe|astronaut)/i.test(low)) {
      autoWorld = 3; autoTheme = 'neon'; genre = 'space';
    } else if (/(cyberpunk|city|mountain|drive|night|car|future|synthwave|sunset)/i.test(low)) {
      autoWorld = 2; autoTheme = 'gold'; genre = 'cyberpunk';
    } else if (/(matrix|code|hacker|ai|tech|programming|python|cyber|system)/i.test(low)) {
      autoWorld = 4; autoTheme = 'cyber'; genre = 'tech';
    } else if (/(exam|study|hack|math|physics|chemistry|revision|tips|marks|school)/i.test(low)) {
      autoWorld = 0; autoTheme = 'cyber'; genre = 'study';
    }

    const finalWorld = worldChoice === 'auto' ? autoWorld : Number(worldChoice || 0);
    const finalThemeKey = themeChoice === 'auto' ? autoTheme : (THEMES[themeChoice] ? themeChoice : 'cyber');

    const manual = String(customScenesText || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (manual.length >= 2) {
      return {
        worldIdx: finalWorld,
        themeKey: finalThemeKey,
        scenes: manual.slice(0, 10).map((line, i) => ({
          badge: i === 0 ? '⚡ HOOK' : (i === manual.length - 1 ? '🔥 FINALE' : 'SCENE 0' + (i + 1)),
          headline: line.length > 34 ? line.slice(0, 34) + '…' : line,
          body: line,
          durationSec: 2.9
        }))
      };
    }

    const shortTitle = raw.length > 36 ? raw.slice(0, 36) + '…' : raw;
    let scenes;
    if (genre === 'anime') {
      scenes = [
        { badge: '🔥 AWAKENING', headline: shortTitle, body: 'Jab power limit cross karti hai, tab asli legend jaagta hai.', durationSec: 2.8 },
        { badge: '⚡ SHARINGAN', headline: 'BEYOND ILLUSION', body: 'Har frame mein energy, focus aur unstoppable aura.', durationSec: 2.8 },
        { badge: '⚔️ CLIMAX', headline: 'NO MERCY · FULL POWER', body: 'Andhere ke paar sirf wahi tikta hai jiska vision clear ho.', durationSec: 2.8 },
        { badge: '🎬 ITACHI AI', headline: '3D ANIME EDITION', body: 'Rendered 100% Offline in Real-Time WebGL 3D.', durationSec: 2.4 }
      ];
    } else if (genre === 'space') {
      scenes = [
        { badge: '🌌 DEEP SPACE', headline: shortTitle, body: 'Light bhi jahan se wapas nahi laut sakti — event horizon ke paar.', durationSec: 3.0 },
        { badge: '🪐 GRAVITY', headline: 'TIME SLOWS DOWN', body: 'Har second yahan cosmic scale par feel hota hai.', durationSec: 2.9 },
        { badge: '✨ INFINITY', headline: 'EXPLORE THE UNKNOWN', body: 'Rendered live on your phone with Itachi AI 3D Engine.', durationSec: 2.6 }
      ];
    } else if (genre === 'study') {
      scenes = [
        { badge: '📚 EXAM MODE', headline: shortTitle, body: 'Smart strategy se kam time mein zyada marks kaise laayein?', durationSec: 2.8 },
        { badge: '01 · FOCUS', headline: 'ACTIVE RECALL', body: 'Sirf padho mat — har topic ke baad khud se 3 sawal poochho.', durationSec: 3.0 },
        { badge: '02 · SPEED', headline: 'FORMULA SHEET', body: 'Important formulas aur diagrams ko roz 10 minute revise karo.', durationSec: 3.0 },
        { badge: '✅ TOPPER MOVE', headline: 'START TODAY', body: 'Save this reel & crush your next exam!', durationSec: 2.5 }
      ];
    } else {
      scenes = [
        { badge: '⚡ WATCH THIS', headline: shortTitle, body: 'Dekho kaise next-gen 3D visuals seedha phone par render hote hain.', durationSec: 2.8 },
        { badge: '01 · VISION', headline: 'CINEMATIC 3D DEPTH', body: 'Real-time WebGL shaders, dynamic lighting aur smooth motion.', durationSec: 2.9 },
        { badge: '02 · POWER', headline: 'BUILT FOR CREATORS', body: 'Offline 3D render karo ya apna Kling/Colab AI model connect karo.', durationSec: 2.9 },
        { badge: '🔥 ITACHI AI', headline: 'SAVE & SHARE', body: 'Itachi AI Video Studio V180 · Zero Limits.', durationSec: 2.4 }
      ];
    }

    return { worldIdx: finalWorld, themeKey: finalThemeKey, scenes };
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderComposite(ctx, gl3d, w, h, theme, worldIdx, scene, sProg, tProg, tSec, bgImg, watermark) {
    const beat = Math.pow(0.5 + 0.5 * Math.sin(tSec * 6.4), 2.0);
    if (gl3d) {
      gl3d.render(tSec, worldIdx, theme, beat, dragTiltX, dragTiltY);
      ctx.drawImage(gl3d.canvas, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);
    }

    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const scale = 1.05 + 0.08 * Math.sin(tSec * 0.35);
      const fit = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight) * scale;
      const dw = bgImg.naturalWidth * fit, dh = bgImg.naturalHeight * fit;
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
    }

    const scrim = ctx.createLinearGradient(0, h * 0.44, 0, h);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(0.62, 'rgba(0,0,0,0.46)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.84)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.44, w, h * 0.56);

    const transMode = (document.getElementById('vsTransition') && document.getElementById('vsTransition').value) || 'flash';
    const enter = Math.min(1, sProg / 0.16);
    const exit = sProg > 0.88 ? Math.max(0, (1 - sProg) / 0.12) : 1;
    const alpha = Math.min(enter, exit);
    const easeOut = 1 - Math.pow(1 - enter, 3);
    const punchScale = transMode === 'zoom' ? (0.76 + 0.24 * easeOut) : (0.92 + 0.08 * easeOut);
    if (transMode === 'flash' && sProg < 0.14) {
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = (1 - sProg / 0.14) * 0.36;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w / 2, h * 0.70);
    ctx.scale(punchScale, punchScale);

    const badgeFont = Math.max(13, Math.round(w * 0.027));
    ctx.font = '800 ' + badgeFont + 'px system-ui, -apple-system, sans-serif';
    const bw = ctx.measureText(scene.badge).width + 28;
    const bh = badgeFont + 14;
    drawRoundedRect(ctx, -bw / 2, -h * 0.11, bw, bh, 999);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = theme.accent;
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.badge, 0, -h * 0.11 + bh / 2);

    const headFont = Math.max(28, Math.round(w * 0.070));
    ctx.font = '900 ' + headFont + 'px system-ui, -apple-system, sans-serif';
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = theme.text;
    ctx.textBaseline = 'top';
    const headLines = wrapLines(ctx, scene.headline, w * 0.86).slice(0, 2);
    let ty = -h * 0.048;
    for (let i = 0; i < headLines.length; i++) {
      ctx.fillText(headLines[i], 0, ty);
      ty += headFont * 1.15;
    }
    ctx.shadowBlur = 0;

    const bodyFont = Math.max(17, Math.round(w * 0.038));
    ctx.font = '700 ' + bodyFont + 'px system-ui, -apple-system, sans-serif';
    const bodyLines = wrapLines(ctx, scene.body, w * 0.84).slice(0, 3);
    const allWords = bodyLines.join(' ').split(/\s+/).filter(Boolean);
    const activeWordIdx = Math.floor(sProg * allWords.length * 1.15);
    ty += 12;
    let wCount = 0;
    for (let i = 0; i < bodyLines.length; i++) {
      const words = bodyLines[i].split(/\s+/).filter(Boolean);
      const totalW = ctx.measureText(bodyLines[i]).width;
      let cx = -totalW / 2;
      ctx.textAlign = 'left';
      for (let j = 0; j < words.length; j++) {
        const str = words[j] + ' ';
        ctx.fillStyle = wCount === activeWordIdx ? theme.accent : (wCount < activeWordIdx ? '#ffffff' : 'rgba(255,255,255,0.62)');
        ctx.fillText(str, cx, ty);
        cx += ctx.measureText(str).width;
        wCount++;
      }
      ty += bodyFont * 1.36;
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(24, 18, w - 48, 4);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(24, 18, (w - 48) * Math.max(0, Math.min(1, tProg)), 4);

    if (watermark) {
      const wmFont = Math.max(12, Math.round(w * 0.024));
      ctx.font = '700 ' + wmFont + 'px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.textAlign = 'center';
      ctx.fillText(watermark, w / 2, h - 22);
      ctx.textAlign = 'left';
    }
  }

  function startMusicBed(musicMode, totalSec) {
    if (musicMode === 'mute') return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ac = new AC();
      const dest = ac.createMediaStreamDestination();
      const master = ac.createGain();
      master.gain.setValueAtTime(0.09, ac.currentTime);
      master.connect(dest);
      master.connect(ac.destination);
      const chords = musicMode === 'lofi'
        ? [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]
        : [[146.83, 220.0, 293.66], [130.81, 196.0, 261.63], [116.54, 174.61, 233.08], [130.81, 196.0, 261.63]];
      const oscs = [];
      for (let t = 0; t < totalSec; t += 2.0) {
        const ch = chords[Math.floor(t / 2.0) % chords.length];
        ch.forEach((f, idx) => {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = idx === 0 ? 'triangle' : 'sine';
          o.frequency.setValueAtTime(f, ac.currentTime + t);
          g.gain.setValueAtTime(0.001, ac.currentTime + t);
          g.gain.linearRampToValueAtTime(0.24 / ch.length, ac.currentTime + t + 0.14);
          g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + Math.min(totalSec, t + 2.0));
          o.connect(g); g.connect(master);
          o.start(ac.currentTime + t);
          o.stop(ac.currentTime + Math.min(totalSec + 0.2, t + 2.05));
          oscs.push(o);
        });
      }
      return {
        stream: dest.stream,
        stop: () => {
          try { oscs.forEach(o => { try { o.stop(); } catch (_) {} }); } catch (_) {}
          try { ac.close(); } catch (_) {}
        }
      };
    } catch (_) { return null; }
  }

  // ---- DOM Wiring ----
  const $ = (id) => document.getElementById(id);
  const statusEl = $('vsStatus');
  const emptyStage = $('vsEmptyStage');
  const canvas = $('vsCanvas');
  const video = $('vsVideo');
  const dlLink = $('vsDownload');
  const sceneListEl = $('vsSceneList');

  let activeCancel = null;
  let uploadedBgImg = null;
  let sharedGl3d = null;
  let dragTiltX = 0, dragTiltY = 0;
  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  canvas?.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dragTiltX = Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width - 0.5) * 2));
    dragTiltY = Math.max(-1, Math.min(1, (0.5 - (ev.clientY - r.top) / r.height) * 2));
  }, { passive: true });
  canvas?.addEventListener('pointerleave', () => { dragTiltX = 0; dragTiltY = 0; }, { passive: true });

  // Read ?topic= from URL if opened from chat
  try {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('topic');
    if (t && $('vsPrompt')) $('vsPrompt').value = t;
    const savedEp = localStorage.getItem('itachi_colab_vid_url') || '';
    const savedKey = localStorage.getItem('itachi_fal_kling_key') || '';
    if (savedEp && $('vsAiEndpoint')) $('vsAiEndpoint').value = savedEp;
    if (savedKey && $('vsAiKey')) $('vsAiKey').value = savedKey;
  } catch (_) {}

  // Tab switching
  const tab3d = $('vsTab3d'), tabAi = $('vsTabAi');
  const p3d = $('vsPanel3d'), pAi = $('vsPanelAi');
  tab3d?.addEventListener('click', () => {
    tab3d.classList.add('active'); tabAi.classList.remove('active');
    p3d.style.display = 'flex'; pAi.style.display = 'none';
  });
  tabAi?.addEventListener('click', () => {
    tabAi.classList.add('active'); tab3d.classList.remove('active');
    pAi.style.display = 'flex'; p3d.style.display = 'none';
  });

  $('vsAiProvider')?.addEventListener('change', (e) => {
    const isFal = e.target.value === 'fal_kling';
    $('vsAiEndpoint').style.display = isFal ? 'none' : 'block';
    $('vsAiKey').style.display = isFal ? 'block' : 'none';
  });

  // Quick prompt chips
  document.querySelectorAll('#vsQuickPrompts [data-p]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('vsPrompt').value = btn.getAttribute('data-p') || '';
      renderScenePlan();
    });
  });

  $('vsBgFile')?.addEventListener('change', (ev) => {
    const f = ev.target && ev.target.files && ev.target.files[0];
    if (!f) { uploadedBgImg = null; return; }
    const img = new Image();
    img.onload = () => {
      uploadedBgImg = img;
      statusEl.textContent = '🖼️ Custom BG Photo loaded: ' + f.name;
    };
    img.src = URL.createObjectURL(f);
  });

  function renderScenePlan() {
    const plan = analyzePromptAndBuildScenes(
      $('vsPrompt').value, $('vsCustomScenes').value, $('vsWorld').value, $('vsTheme').value
    );
    sceneListEl.innerHTML = plan.scenes.map((s, i) =>
      `<div class="vs-scene-item"><b>${escHtml(s.badge)}</b> (${s.durationSec}s) — ${escHtml(s.headline)}<div style="opacity:0.75;">${escHtml(s.body)}</div></div>`
    ).join('');
    statusEl.textContent = `🧠 Auto-Plan Ready: ${plan.scenes.length} scenes · World #${plan.worldIdx} · Theme: ${THEMES[plan.themeKey].name}`;
    return plan;
  }

  $('vsPlanBtn')?.addEventListener('click', renderScenePlan);
  $('vsStopBtn')?.addEventListener('click', () => { if (activeCancel) { activeCancel(); activeCancel = null; } });

  function run3D(recordWebm) {
    if (activeCancel) { activeCancel(); activeCancel = null; }
    const plan = renderScenePlan();
    const ratio = RATIOS[$('vsRatio').value] || RATIOS['9:16'];
    const theme = THEMES[plan.themeKey] || THEMES.cyber;
    const musicKey = $('vsMusic').value || 'cyber';
    const watermark = ($('vsWatermark').value || '').trim();
    const totalSec = plan.scenes.reduce((s, x) => s + x.durationSec, 0);

    if (recordWebm && (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined')) {
      statusEl.textContent = '⚠️ Is browser mein MediaRecorder supported nahi hai (Chrome use karein).';
      return;
    }

    canvas.width = ratio.w; canvas.height = ratio.h;
    emptyStage.style.display = 'none';
    video.style.display = 'none';
    dlLink.style.display = 'none';
    canvas.style.display = 'block';
    $('vsPreviewBtn').disabled = true;
    $('vsRenderBtn').disabled = true;
    $('vsStopBtn').style.display = 'inline-block';

    const ctx = canvas.getContext('2d');
    const safeScale = Math.min(0.85, 1.15 / Math.max(1, Math.min(window.devicePixelRatio || 1, 1.5)));
    const glW = Math.max(240, Math.round(ratio.w * safeScale));
    const glH = Math.max(240, Math.round(ratio.h * safeScale));
    if (!sharedGl3d) sharedGl3d = createWebGL3D(glW, glH);
    else sharedGl3d.resize(glW, glH);
    const gl3d = sharedGl3d;
    const synth = startMusicBed(musicKey, totalSec);

    let recorder = null;
    const chunks = [];
    if (recordWebm) {
      const vStream = canvas.captureStream(30);
      const tracks = vStream.getVideoTracks().concat(synth ? synth.stream.getAudioTracks() : []);
      const combined = new MediaStream(tracks);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : 'video/webm');
      recorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 3200000 });
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
    }

    let cancelled = false, rafId = 0, spokenIdx = -1;
    const finish = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (synth) synth.stop();
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
      if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (_) {} }
      $('vsPreviewBtn').disabled = false;
      $('vsRenderBtn').disabled = false;
      $('vsStopBtn').style.display = 'none';
      activeCancel = null;
      if (!recordWebm && !cancelled) statusEl.textContent = `✅ 3D Live Preview complete (${totalSec.toFixed(1)}s). Pasand aaye to 🚀 Render 3D .webm dabao!`;
    };
    activeCancel = () => { cancelled = true; finish(); statusEl.textContent = '⏹ Stopped.'; };

    if (recorder) {
      recorder.onstop = () => {
        if (cancelled || !chunks.length) return;
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        canvas.style.display = 'none';
        video.src = url; video.style.display = 'block';
        dlLink.href = url; dlLink.download = 'itachi-ai-3d-' + Date.now() + '.webm';
        dlLink.style.display = 'block';
        statusEl.textContent = `✅ 3D Video Exported! (${totalSec.toFixed(1)}s · ${Math.max(1, Math.round(blob.size / 1024))} KB .webm)`;
      };
      recorder.start(250);
    }

    const startTs = performance.now();
    const tick = (now) => {
      if (cancelled) return;
      const elapsed = (now - startTs) / 1000;
      if (elapsed >= totalSec) { finish(); return; }
      let acc = 0, sIdx = 0;
      for (let i = 0; i < plan.scenes.length; i++) {
        if (elapsed < acc + plan.scenes[i].durationSec) { sIdx = i; break; }
        acc += plan.scenes[i].durationSec;
      }
      const cur = plan.scenes[sIdx];
      if (sIdx !== spokenIdx && $('vsVoiceOver')?.checked && window.speechSynthesis) {
        spokenIdx = sIdx;
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(cur.headline + '. ' + cur.body);
          u.rate = 1.06;
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }
      renderComposite(ctx, gl3d, ratio.w, ratio.h, theme, plan.worldIdx, cur, Math.min(1, (elapsed - acc) / cur.durationSec), Math.min(1, elapsed / totalSec), elapsed, uploadedBgImg, watermark);
      statusEl.textContent = (recordWebm ? '🧊 Rendering 3D' : '▶ 3D Preview') + ` Scene ${sIdx + 1}/${plan.scenes.length} (${Math.round((elapsed / totalSec) * 100)}%)...`;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  $('vsPreviewBtn')?.addEventListener('click', () => run3D(false));
  $('vsRenderBtn')?.addEventListener('click', () => run3D(true));

  // Kling / Colab AI Video Generation
  $('vsAiGenBtn')?.addEventListener('click', async () => {
    const provider = $('vsAiProvider').value;
    const endpoint = ($('vsAiEndpoint').value || '').trim();
    const apiKey = ($('vsAiKey').value || '').trim();
    const prompt = ($('vsAiPrompt').value || '').trim();
    const btn = $('vsAiGenBtn');

    if (!prompt) { statusEl.textContent = '⚠️ Pehle ek cinematic prompt likho.'; return; }
    try {
      if (endpoint) localStorage.setItem('itachi_colab_vid_url', endpoint);
      if (apiKey) localStorage.setItem('itachi_fal_kling_key', apiKey);
    } catch (_) {}

    btn.disabled = true;
    emptyStage.style.display = 'none';
    canvas.style.display = 'none';
    video.style.display = 'none';
    dlLink.style.display = 'none';

    try {
      let videoUrl = '';
      if (provider === 'colab') {
        if (!endpoint) throw new Error('Colab Server URL daalo.');
        statusEl.textContent = '🚀 Colab GPU par AI video generate ho raha hai (30-90s)...';
        const r = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, num_frames: 49, num_inference_steps: 25 })
        });
        if (!r.ok) throw new Error('Colab server HTTP ' + r.status);
        const ct = r.headers.get('content-type') || '';
        if (ct.includes('video/')) videoUrl = URL.createObjectURL(await r.blob());
        else {
          const d = await r.json();
          videoUrl = d.video_url || (d.video && d.video.url) || '';
          if (!videoUrl) throw new Error(d.error || 'No video URL returned.');
        }
      } else {
        if (!apiKey) throw new Error('fal.ai API Key daalo.');
        statusEl.textContent = '🎬 fal.ai Kling AI model ko request bhej rahe hain...';
        const r = await fetch('https://fal.run/fal-ai/kling-video/v1.6/standard/text-to-video', {
          method: 'POST',
          headers: { 'Authorization': 'Key ' + apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, duration: '5', aspect_ratio: '9:16' })
        });
        const d = await r.json();
        if (!r.ok) throw new Error((d && (d.detail || d.message)) || ('fal.ai HTTP ' + r.status));
        videoUrl = (d.video && d.video.url) || d.video_url || '';
        if (!videoUrl) throw new Error('No video URL returned.');
      }
      video.src = videoUrl; video.style.display = 'block';
      dlLink.href = videoUrl; dlLink.download = 'itachi-kling-ai-video.mp4';
      dlLink.style.display = 'block';
      statusEl.textContent = '✅ Photorealistic AI Video Ready!';
    } catch (err) {
      statusEl.textContent = '⚠️ ' + String((err && err.message) || err);
    } finally {
      btn.disabled = false;
    }
  });
})();
