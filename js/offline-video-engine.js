/* ============================================================================
 * js/offline-video-engine.js — Itachi AI V168 3D WebGL + Kling/Colab Video Studio
 *   Mode A (100% Offline): True WebGL 3D Raymarched / Shader Worlds
 *     - 3D Neon Warp Tunnel (camera fly-through)
 *     - 3D Raymarched Liquid Crystal Core (3D lighting + orbiting camera)
 *     - 3D Cyber Terrain Flyover (procedural 3D landscape + glowing horizon)
 *     - Full-bleed cinematic typography (no empty box) + karaoke captions + .webm export
 *   Mode B (AI Video Model — Kling-Level):
 *     - Direct bridge to Custom Colab GPU (Wan2.1 / LTX-Video) or fal.ai (Kling) API
 *     - Text-to-Video prompt, ratio, duration, live preview & .mp4 download
 *   Strict CSP-safe (zero eval, zero inline handlers)
 * ============================================================================ */
(function () {
  'use strict';

  const THEMES = {
    anime: { name: 'Itachi Crimson', c1: [0.95, 0.18, 0.22], c2: [0.98, 0.60, 0.10], bg: [0.05, 0.01, 0.02], accent: '#ef4444', accent2: '#f59e0b', text: '#ffffff', sub: '#fde2e2' },
    cyber: { name: 'Cyber Neon',     c1: [0.12, 0.76, 0.85], c2: [0.52, 0.25, 0.95], bg: [0.02, 0.04, 0.09], accent: '#20b8cd', accent2: '#8b5cf6', text: '#ffffff', sub: '#dbeafe' },
    gold:  { name: 'Cinematic Gold', c1: [0.96, 0.72, 0.18], c2: [0.88, 0.32, 0.16], bg: [0.05, 0.03, 0.02], accent: '#f59e0b', accent2: '#f97316', text: '#ffffff', sub: '#fef3c7' },
    neon:  { name: 'Hyper Magenta',  c1: [0.94, 0.24, 0.62], c2: [0.06, 0.76, 0.88], bg: [0.04, 0.02, 0.08], accent: '#ec4899', accent2: '#06b6d4', text: '#ffffff', sub: '#f3e8ff' }
  };

  const RATIOS = {
    '9:16': { w: 540, h: 960, label: '9:16 Shorts / Reels' },
    '16:9': { w: 960, h: 540, label: '16:9 YouTube' },
    '1:1':  { w: 720, h: 720, label: '1:1 Square' }
  };

  const VS_3D = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';

  const FS_3D = `
precision mediump float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_mode; // 0 = 3D Tunnel, 1 = 3D Raymarched Core, 2 = 3D Terrain Flyover
uniform float u_beat;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_bg;

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Mode 0: True 3D Raymarched Neon Warp Tunnel
vec3 sceneTunnel(vec2 uv, float t) {
  vec3 ro = vec3(sin(t * 0.6) * 0.25, cos(t * 0.5) * 0.25, t * 3.4);
  vec3 rd = normalize(vec3(uv, 1.15));
  rd.xy *= rot(sin(t * 0.35) * 0.28);

  vec3 col = u_bg;
  float glow = 0.0;
  float d = 0.0;
  for (int i = 0; i < 40; i++) {
    vec3 p = ro + rd * d;
    p.xy *= rot(p.z * 0.14);
    float rad = 1.35 + 0.18 * sin(p.z * 0.9 + t) + u_beat * 0.08;
    float cyl = rad - length(p.xy);
    float ribs = abs(fract(p.z * 0.45) - 0.5) - 0.04;
    float dist = max(cyl, -ribs * 0.5);
    float stepD = max(0.04, abs(cyl) * 0.55);
    glow += 0.018 / (0.06 + abs(cyl) * 2.2);
    if (d > 22.0) break;
    if (cyl < 0.03) {
      float ang = atan(p.y, p.x);
      float grid = smoothstep(0.06, 0.0, abs(fract(ang * 2.546) - 0.5))
                 + smoothstep(0.07, 0.0, abs(fract(p.z * 0.5) - 0.5));
      vec3 surf = mix(u_c1, u_c2, 0.5 + 0.5 * sin(p.z * 0.4 + ang));
      col += surf * (0.25 + grid * 1.45) * exp(-d * 0.11);
      break;
    }
    d += stepD;
  }
  col += mix(u_c1, u_c2, 0.5 + 0.5 * sin(t)) * glow * 0.22;
  // Distant core light
  col += u_c1 * (0.14 / (length(uv) + 0.18));
  return col;
}

// Mode 1: True 3D Raymarched Morphing Crystal Core + Orbiting Rings
float mapCore(vec3 p, float t) {
  vec3 q = p;
  q.xz *= rot(t * 0.55);
  q.xy *= rot(t * 0.35);
  float disp = sin(q.x * 4.2 + t * 2.2) * sin(q.y * 4.2 - t * 1.8) * sin(q.z * 4.2 + t * 1.5) * (0.14 + u_beat * 0.06);
  float sphere = length(q) - 0.92 + disp;
  vec3 r1 = p;
  r1.xy *= rot(t * 0.8);
  r1.yz *= rot(0.95);
  float torus1 = length(vec2(length(r1.xz) - 1.48, r1.y)) - 0.045;
  vec3 r2 = p;
  r2.xz *= rot(-t * 0.65);
  r2.xy *= rot(1.25);
  float torus2 = length(vec2(length(r2.xz) - 1.72, r2.y)) - 0.035;
  return min(sphere, min(torus1, torus2));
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
  float d = 0.0;
  float rimGlow = 0.0;
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * d;
    float h = mapCore(p, t);
    rimGlow += 0.012 / (0.04 + abs(h) * 3.0);
    if (h < 0.004) {
      vec3 n = calcNormal(p, t);
      vec3 l1 = normalize(vec3(1.5, 2.0, -2.0));
      vec3 l2 = normalize(vec3(-2.0, -1.2, -1.0));
      float diff1 = max(dot(n, l1), 0.0);
      float diff2 = max(dot(n, l2), 0.0);
      float spec = pow(max(dot(reflect(-l1, n), -rd), 0.0), 28.0);
      float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
      col = u_bg * 0.5 + u_c1 * diff1 * 0.95 + u_c2 * diff2 * 0.75 + vec3(1.0) * spec * 0.85 + mix(u_c1, u_c2, 0.5) * fres * 1.4;
      break;
    }
    if (d > 8.0) break;
    d += h * 0.85;
  }
  col += mix(u_c1, u_c2, 0.5 + 0.5 * sin(t)) * rimGlow * 0.16;
  return col;
}

// Mode 2: True 3D Procedural Cyber Mountain Terrain Flyover
float terrainH(vec2 p) {
  float n = noise2(p * 0.45) * 1.15 + noise2(p * 1.1) * 0.42;
  float valley = smoothstep(0.3, 2.2, abs(p.x));
  return n * (0.35 + valley * 1.35) - 0.85;
}

vec3 sceneTerrain(vec2 uv, float t) {
  vec3 ro = vec3(sin(t * 0.35) * 0.45, 0.85, t * 2.8);
  vec3 rd = normalize(vec3(uv.x, uv.y - 0.08, 1.25));
  // Sky + glowing retro-futuristic 3D sun
  vec3 sky = mix(u_bg, u_c2 * 0.35, smoothstep(-0.2, 0.65, uv.y));
  vec2 sunPos = vec2(0.0, 0.24);
  float sunD = length(uv - sunPos);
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
      float grid = max(gx, gz);
      vec3 ground = u_bg * 1.4 + mix(u_c1, u_c2, clamp((p.y + 0.8) * 0.8, 0.0, 1.0)) * (0.18 + grid * 1.35);
      float fog = exp(-d * 0.095);
      col = mix(sky, ground, fog);
      break;
    }
    if (d > 22.0) break;
    d += max(0.08, h * 0.48);
  }
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec3 col;
  if (u_mode < 0.5) col = sceneTunnel(uv, u_t);
  else if (u_mode < 1.5) col = sceneCore(uv, u_t);
  else col = sceneTerrain(uv, u_t);

  // Subtle vignette + ACES-like tone curve
  float vig = 1.0 - dot(uv, uv) * 0.32;
  col *= clamp(vig, 0.35, 1.0);
  col = col / (col + vec3(0.85));
  col = pow(max(col, vec3(0.0)), vec3(0.92));
  gl_FragColor = vec4(col, 1.0);
}
`;

  function createWebGL3DRenderer(w, h) {
    try {
      const glCanvas = document.createElement('canvas');
      glCanvas.width = w;
      glCanvas.height = h;
      const gl = glCanvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
      if (!gl) return null;

      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      };
      const vs = compile(gl.VERTEX_SHADER, VS_3D);
      const fs = compile(gl.FRAGMENT_SHADER, FS_3D);
      if (!vs || !fs) return null;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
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
        c1: gl.getUniformLocation(prog, 'u_c1'),
        c2: gl.getUniformLocation(prog, 'u_c2'),
        bg: gl.getUniformLocation(prog, 'u_bg')
      };

      return {
        canvas: glCanvas,
        render(tSec, modeIdx, theme, beatVal) {
          gl.viewport(0, 0, glCanvas.width, glCanvas.height);
          gl.uniform2f(U.res, glCanvas.width, glCanvas.height);
          gl.uniform1f(U.t, tSec);
          gl.uniform1f(U.mode, modeIdx);
          gl.uniform1f(U.beat, beatVal);
          gl.uniform3fv(U.c1, theme.c1);
          gl.uniform3fv(U.c2, theme.c2);
          gl.uniform3fv(U.bg, theme.bg);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };
    } catch (_) {
      return null;
    }
  }

  function buildStoryboard(topic, customLines, style) {
    const cleanTopic = String(topic || '').trim() || 'Itachi AI — 3D Future Engine';
    const manual = String(customLines || '').split('\n').map(s => s.trim()).filter(Boolean);
    const dur = style === 'viral' ? 2.6 : (style === 'cinematic' ? 3.6 : 3.1);

    if (manual.length >= 2) {
      return manual.slice(0, 10).map((line, i) => ({
        badge: i === 0 ? '⚡ HOOK' : (i === manual.length - 1 ? '🔥 OUTRO' : 'SCENE 0' + (i + 1)),
        headline: line.length > 36 ? line.slice(0, 36) + '…' : line,
        body: line,
        durationSec: dur
      }));
    }

    if (style === 'cinematic') {
      return [
        { badge: 'CHAPTER 01', headline: cleanTopic, body: 'Har bade change ki shuruat ek bold vision se hoti hai.', durationSec: dur },
        { badge: 'CHAPTER 02', headline: 'NEXT DIMENSION', body: 'Purane limits todkar naya 3D future khud build karo.', durationSec: dur },
        { badge: 'FINALE', headline: 'ITACHI AI V168', body: 'Real-Time WebGL 3D · Rendered on Phone', durationSec: 2.8 }
      ];
    }

    return [
      { badge: '⚡ STOP SCROLLING', headline: cleanTopic, body: 'Dekho kaise 3D future ab seedha phone par chal raha hai.', durationSec: dur },
      { badge: '01 · POWER', headline: 'REAL 3D ENGINE', body: 'Raymarched 3D worlds, dynamic lighting aur cinematic motion.', durationSec: dur },
      { badge: '02 · SPEED', headline: 'ZERO LIMITS', body: 'Offline 3D render karo ya apna Kling / Colab AI model jodo.', durationSec: dur },
      { badge: '🔥 SAVE THIS', headline: 'ITACHI AI V168', body: 'Follow & Share for more next-gen AI builds.', durationSec: 2.5 }
    ];
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else cur = test;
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

  // Full-bleed cinematic overlay — NO giant empty box!
  function renderCompositeFrame(ctx, gl3d, w, h, theme, modeIdx, scene, sceneProgress, totalProgress, tSec, bgImage, watermark) {
    const beat = Math.pow(0.5 + 0.5 * Math.sin(tSec * 6.2), 2.0);
    if (gl3d) {
      gl3d.render(tSec, modeIdx, theme, beat);
      ctx.drawImage(gl3d.canvas, 0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#070b14');
      grad.addColorStop(1, '#1a0c1e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Optional blended photo with Ken Burns zoom
    if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
      const scale = 1.05 + 0.08 * Math.sin(tSec * 0.35);
      const fit = Math.max(w / bgImage.naturalWidth, h / bgImage.naturalHeight) * scale;
      const dw = bgImage.naturalWidth * fit, dh = bgImage.naturalHeight * fit;
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.drawImage(bgImage, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
    }

    // Subtle bottom cinematic gradient scrim for crisp text legibility
    const scrim = ctx.createLinearGradient(0, h * 0.45, 0, h);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(0.65, 'rgba(0,0,0,0.48)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.82)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.45, w, h * 0.55);

    // Scene entrance punch + exit fade
    const enter = Math.min(1, sceneProgress / 0.16);
    const exit = sceneProgress > 0.88 ? Math.max(0, (1 - sceneProgress) / 0.12) : 1;
    const alpha = Math.min(enter, exit);
    const easeOut = 1 - Math.pow(1 - enter, 3);
    const punchScale = 0.90 + 0.10 * easeOut;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w / 2, h * 0.70);
    ctx.scale(punchScale, punchScale);

    // 1. Sleek Glowing Badge above headline
    const badgeFont = Math.max(13, Math.round(w * 0.027));
    ctx.font = '800 ' + badgeFont + 'px system-ui, -apple-system, sans-serif';
    const badgeTxt = scene.badge || 'SCENE';
    const bw = ctx.measureText(badgeTxt).width + 28;
    const bh = badgeFont + 14;
    drawRoundedRect(ctx, -bw / 2, -h * 0.11, bw, bh, 999);
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = theme.accent;
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, 0, -h * 0.11 + bh / 2);

    // 2. Bold Full-Bleed Cinematic Headline with soft neon glow
    const headFont = Math.max(28, Math.round(w * 0.072));
    ctx.font = '900 ' + headFont + 'px system-ui, -apple-system, sans-serif';
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = theme.text;
    ctx.textBaseline = 'top';
    const headLines = wrapLines(ctx, scene.headline, w * 0.86).slice(0, 2);
    let ty = -h * 0.05;
    for (let i = 0; i < headLines.length; i++) {
      ctx.fillText(headLines[i], 0, ty);
      ty += headFont * 1.15;
    }
    ctx.shadowBlur = 0;

    // 3. Lower-Third Karaoke Captions (centered, bold, Reels-style)
    const bodyFont = Math.max(17, Math.round(w * 0.038));
    ctx.font = '700 ' + bodyFont + 'px system-ui, -apple-system, sans-serif';
    const bodyLines = wrapLines(ctx, scene.body, w * 0.84).slice(0, 3);
    const allWords = bodyLines.join(' ').split(/\s+/).filter(Boolean);
    const activeWordIdx = Math.floor(sceneProgress * allWords.length * 1.15);
    ty += 12;
    let wCount = 0;
    for (let i = 0; i < bodyLines.length; i++) {
      const words = bodyLines[i].split(/\s+/).filter(Boolean);
      const totalW = ctx.measureText(bodyLines[i]).width;
      let cx = -totalW / 2;
      ctx.textAlign = 'left';
      for (let j = 0; j < words.length; j++) {
        const str = words[j] + ' ';
        const isCurrent = wCount === activeWordIdx;
        ctx.fillStyle = isCurrent ? theme.accent : (wCount < activeWordIdx ? '#ffffff' : 'rgba(255,255,255,0.62)');
        ctx.fillText(str, cx, ty);
        cx += ctx.measureText(str).width;
        wCount++;
      }
      ty += bodyFont * 1.36;
    }
    ctx.restore();

    // 4. Minimal Cinematic Progress Bar at very top + Watermark at bottom
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(24, 18, w - 48, 4);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(24, 18, (w - 48) * Math.max(0, Math.min(1, totalProgress)), 4);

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
          o.connect(g);
          g.connect(master);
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

  let activeRenderCancel = null;
  let uploadedBgImg = null;

  function openVideoCreatorModal(presetTopic) {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('itachiOfflineVideoModal');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'itachiOfflineVideoModal';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card" style="max-width:560px;width:94vw;">
          <div class="ia-modal-head">
            <div>
              <strong>🎬 Itachi AI Video Studio (V168 · 3D WebGL + Kling/Colab)</strong>
              <div style="font-size:11px;opacity:0.74;">True 3D Raymarched Offline Engine + Kling/Colab Photorealistic AI Bridge</div>
            </div>
            <button type="button" class="ia-icon-x" id="iaVidCloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;gap:6px;">
              <button type="button" id="iaVidTab3d" class="save-btn" style="flex:1;margin-top:0;padding:8px;">🧊 3D WebGL (Offline)</button>
              <button type="button" id="iaVidTabAi" style="flex:1;padding:8px;border-radius:12px;border:1px solid var(--ia-border);background:transparent;color:inherit;font-weight:600;cursor:pointer;">🎥 Kling / Colab AI Video</button>
            </div>

            <!-- TAB 1: REAL WEBGL 3D OFFLINE ENGINE -->
            <div id="iaVidPanel3d" style="display:flex;flex-direction:column;gap:9px;">
              <input type="text" id="iaVidTopic" class="field-input" placeholder="Video topic likho (e.g. Itachi AI 3D Power)..." />
              <textarea id="iaVidScript" class="field-input" rows="2" placeholder="Optional: Khud ke scenes likho (har line = 1 scene)."></textarea>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <select id="iaVid3dWorld" class="field-input">
                  <option value="0">🌀 3D Neon Warp Tunnel</option>
                  <option value="1">🔮 3D Raymarched Crystal Core</option>
                  <option value="2">🏔️ 3D Cyber Terrain Flyover</option>
                </select>
                <select id="iaVidTheme" class="field-input">
                  <option value="anime">🔥 Itachi Crimson</option>
                  <option value="cyber">💎 Cyber Neon</option>
                  <option value="gold">✨ Cinematic Gold</option>
                  <option value="neon">🌌 Hyper Magenta</option>
                </select>
                <select id="iaVidRatio" class="field-input">
                  <option value="9:16">📱 9:16 Shorts / Reels</option>
                  <option value="16:9">🖥️ 16:9 YouTube</option>
                  <option value="1:1">🟦 1:1 Square</option>
                </select>
                <select id="iaVidMusic" class="field-input">
                  <option value="cyber">🎵 Cinematic Synth</option>
                  <option value="lofi">🎧 Lo-Fi Chords</option>
                  <option value="mute">🔇 Mute Music</option>
                </select>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <input type="text" id="iaVidWatermark" class="field-input" value="@ItachiAI" style="flex:1;" placeholder="Watermark" />
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid var(--ia-border);font-size:12px;white-space:nowrap;">
                  <span>🖼️ BG Photo</span>
                  <input type="file" id="iaVidBgFile" accept="image/*" style="display:none;" />
                </label>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" id="iaVidPreviewBtn" style="flex:1;padding:10px 12px;border-radius:12px;border:1px solid var(--ia-border);background:var(--ia-surface-2,transparent);color:inherit;font-weight:600;cursor:pointer;">▶ 3D Live Preview</button>
                <button type="button" class="save-btn" id="iaVidRenderBtn" style="flex:1.4;margin-top:0;">🚀 Render 3D .webm</button>
                <button type="button" id="iaVidStopBtn" style="display:none;padding:10px 12px;border-radius:12px;border:1px solid var(--ia-border);background:transparent;color:inherit;cursor:pointer;">⏹</button>
              </div>
              <div id="iaVidStatus" style="font-size:12px;opacity:0.84;">Ready — 3D World chuno aur Live Preview ya Render .webm dabao.</div>
              <canvas id="iaVidCanvas" style="width:100%;max-height:330px;object-fit:contain;border-radius:14px;background:#05070d;display:none;"></canvas>
              <video id="iaVidPreview" controls playsinline style="width:100%;max-height:330px;border-radius:14px;background:#000;display:none;"></video>
              <a id="iaVidDownload" download="itachi-ai-3d-video.webm" class="save-btn" style="display:none;text-align:center;text-decoration:none;margin-top:0;">⬇️ Download 3D .webm Video</a>
            </div>

            <!-- TAB 2: KLING AI / COLAB GPU PHOTOREALISTIC VIDEO BRIDGE -->
            <div id="iaVidPanelAi" style="display:none;flex-direction:column;gap:9px;">
              <div style="font-size:11.5px;opacity:0.82;line-height:1.45;padding:9px 11px;border-radius:12px;background:var(--ia-surface-2);border:1px solid var(--ia-border);">
                <strong>Kling AI जैसा असली फोटोरियलिस्टिक वीडियो:</strong> अपना फ्री <b>Google Colab GPU</b> सर्वर (<code>training/itachi-video-model-colab.ipynb</code> — Wan2.1 / LTX-Video) या <b>fal.ai (Kling)</b> API Key जोड़ें।
              </div>
              <select id="iaAiVidProvider" class="field-input">
                <option value="colab">🚀 My Free Colab GPU Server (Wan2.1 / LTX-Video)</option>
                <option value="fal_kling">🎬 fal.ai — Kling AI Video Model</option>
              </select>
              <input type="url" id="iaAiVidEndpoint" class="field-input" placeholder="Colab Server URL (e.g. https://xxxx.trycloudflare.com/generate)" />
              <input type="password" id="iaAiVidKey" class="field-input" placeholder="fal.ai API Key (sirf fal.ai ke liye zaroori)" style="display:none;" />
              <textarea id="iaAiVidPrompt" class="field-input" rows="3" placeholder="Cinematic prompt likho (e.g. An anime warrior standing on a neon Tokyo rooftop in heavy rain, cinematic 3D camera orbit, 4k)..."></textarea>
              <button type="button" class="save-btn" id="iaAiVidGenBtn" style="margin-top:0;">🎥 Generate Photorealistic AI Video</button>
              <div id="iaAiVidStatus" style="font-size:12px;opacity:0.85;">Colab URL ya fal.ai key daalkar Generate dabao.</div>
              <video id="iaAiVidPlayer" controls playsinline style="width:100%;max-height:330px;border-radius:14px;background:#000;display:none;"></video>
              <a id="iaAiVidDl" download="itachi-kling-ai-video.mp4" class="save-btn" style="display:none;text-align:center;text-decoration:none;margin-top:0;">⬇️ Download AI Video (.mp4)</a>
            </div>
          </div>
        </div>`;
      document.body.appendChild(mb);

      // Restore saved endpoint/key
      try {
        const savedEp = localStorage.getItem('itachi_colab_vid_url') || '';
        const savedKey = localStorage.getItem('itachi_fal_kling_key') || '';
        if (savedEp) document.getElementById('iaAiVidEndpoint').value = savedEp;
        if (savedKey) document.getElementById('iaAiVidKey').value = savedKey;
      } catch (_) {}

      const closeModal = () => {
        if (activeRenderCancel) { activeRenderCancel(); activeRenderCancel = null; }
        mb.style.display = 'none';
      };
      mb.addEventListener('click', (e) => { if (e.target === mb) closeModal(); });
      mb.querySelector('#iaVidCloseBtn')?.addEventListener('click', closeModal);
      mb.querySelector('#iaVidStopBtn')?.addEventListener('click', () => {
        if (activeRenderCancel) { activeRenderCancel(); activeRenderCancel = null; }
      });

      // Tab switcher
      const tab3d = mb.querySelector('#iaVidTab3d');
      const tabAi = mb.querySelector('#iaVidTabAi');
      const p3d = mb.querySelector('#iaVidPanel3d');
      const pAi = mb.querySelector('#iaVidPanelAi');
      const setTab = (isAi) => {
        p3d.style.display = isAi ? 'none' : 'flex';
        pAi.style.display = isAi ? 'flex' : 'none';
        tab3d.className = isAi ? '' : 'save-btn';
        tabAi.className = isAi ? 'save-btn' : '';
      };
      tab3d?.addEventListener('click', () => setTab(false));
      tabAi?.addEventListener('click', () => setTab(true));

      const provSel = mb.querySelector('#iaAiVidProvider');
      provSel?.addEventListener('change', () => {
        const isFal = provSel.value === 'fal_kling';
        document.getElementById('iaAiVidEndpoint').style.display = isFal ? 'none' : 'block';
        document.getElementById('iaAiVidKey').style.display = isFal ? 'block' : 'none';
      });

      mb.querySelector('#iaVidBgFile')?.addEventListener('change', (ev) => {
        const f = ev.target && ev.target.files && ev.target.files[0];
        if (!f) { uploadedBgImg = null; return; }
        const img = new Image();
        img.onload = () => {
          uploadedBgImg = img;
          document.getElementById('iaVidStatus').textContent = '🖼️ BG Photo loaded: ' + f.name;
        };
        img.src = URL.createObjectURL(f);
      });

      const run3DEngine = (recordWebm) => {
        if (activeRenderCancel) { activeRenderCancel(); activeRenderCancel = null; }
        const topic = (document.getElementById('iaVidTopic')?.value || '').trim();
        const customScript = (document.getElementById('iaVidScript')?.value || '').trim();
        const modeIdx = Number(document.getElementById('iaVid3dWorld')?.value || 0);
        const ratioKey = document.getElementById('iaVidRatio')?.value || '9:16';
        const themeKey = document.getElementById('iaVidTheme')?.value || 'anime';
        const musicKey = document.getElementById('iaVidMusic')?.value || 'cyber';
        const watermark = (document.getElementById('iaVidWatermark')?.value || '').trim();

        const statusEl = document.getElementById('iaVidStatus');
        const canvas = document.getElementById('iaVidCanvas');
        const preview = document.getElementById('iaVidPreview');
        const dlLink = document.getElementById('iaVidDownload');
        const renderBtn = document.getElementById('iaVidRenderBtn');
        const prevBtn = document.getElementById('iaVidPreviewBtn');
        const stopBtn = document.getElementById('iaVidStopBtn');

        if (recordWebm && (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined')) {
          if (statusEl) statusEl.textContent = '⚠️ Is browser mein MediaRecorder supported nahi hai.';
          return;
        }

        const ratio = RATIOS[ratioKey] || RATIOS['9:16'];
        const theme = THEMES[themeKey] || THEMES.anime;
        const scenes = buildStoryboard(topic, customScript, 'viral');
        const totalSec = scenes.reduce((s, x) => s + x.durationSec, 0);

        canvas.width = ratio.w;
        canvas.height = ratio.h;
        canvas.style.display = 'block';
        if (preview) preview.style.display = 'none';
        if (dlLink) dlLink.style.display = 'none';
        if (renderBtn) renderBtn.disabled = true;
        if (prevBtn) prevBtn.disabled = true;
        if (stopBtn) stopBtn.style.display = 'inline-block';

        const ctx = canvas.getContext('2d');
        const gl3d = createWebGL3DRenderer(Math.round(ratio.w * 0.75), Math.round(ratio.h * 0.75));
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

        let cancelled = false;
        let rafId = 0;

        const finishRun = () => {
          if (rafId) cancelAnimationFrame(rafId);
          if (synth) synth.stop();
          if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (_) {} }
          if (renderBtn) renderBtn.disabled = false;
          if (prevBtn) prevBtn.disabled = false;
          if (stopBtn) stopBtn.style.display = 'none';
          activeRenderCancel = null;
          if (!recordWebm && !cancelled && statusEl) {
            statusEl.textContent = `✅ 3D Live Preview complete (${totalSec.toFixed(1)}s). Pasand aaye to Render 3D .webm dabao!`;
          }
        };

        activeRenderCancel = () => {
          cancelled = true;
          finishRun();
          if (statusEl) statusEl.textContent = '⏹ Stopped.';
        };

        if (recorder) {
          recorder.onstop = () => {
            if (cancelled || !chunks.length) return;
            const blob = new Blob(chunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            canvas.style.display = 'none';
            if (preview) { preview.src = url; preview.style.display = 'block'; }
            if (dlLink) {
              dlLink.href = url;
              dlLink.download = 'itachi-ai-3d-' + Date.now() + '.webm';
              dlLink.style.display = 'block';
            }
            const kb = Math.max(1, Math.round(blob.size / 1024));
            if (statusEl) statusEl.textContent = `✅ 3D WebGL Video Ready! (${totalSec.toFixed(1)}s · ${kb} KB .webm)`;
          };
          recorder.start(250);
        }

        const startTs = performance.now();
        const tick = (now) => {
          if (cancelled) return;
          const elapsed = (now - startTs) / 1000;
          if (elapsed >= totalSec) { finishRun(); return; }
          let acc = 0, sIdx = 0;
          for (let i = 0; i < scenes.length; i++) {
            if (elapsed < acc + scenes[i].durationSec) { sIdx = i; break; }
            acc += scenes[i].durationSec;
          }
          const curScene = scenes[sIdx];
          const sProg = Math.min(1, (elapsed - acc) / curScene.durationSec);
          const tProg = Math.min(1, elapsed / totalSec);
          renderCompositeFrame(ctx, gl3d, ratio.w, ratio.h, theme, modeIdx, curScene, sProg, tProg, elapsed, uploadedBgImg, watermark);
          if (statusEl) {
            statusEl.textContent = (recordWebm ? '🧊 Rendering 3D' : '▶ 3D Preview') + ` Scene ${sIdx + 1}/${scenes.length} (${Math.round(tProg * 100)}%)...`;
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      };

      mb.querySelector('#iaVidPreviewBtn')?.addEventListener('click', () => run3DEngine(false));
      mb.querySelector('#iaVidRenderBtn')?.addEventListener('click', () => run3DEngine(true));

      // TAB 2: Kling / Colab Photorealistic AI Video Generator
      mb.querySelector('#iaAiVidGenBtn')?.addEventListener('click', async () => {
        const provider = document.getElementById('iaAiVidProvider')?.value || 'colab';
        const endpoint = (document.getElementById('iaAiVidEndpoint')?.value || '').trim();
        const apiKey = (document.getElementById('iaAiVidKey')?.value || '').trim();
        const prompt = (document.getElementById('iaAiVidPrompt')?.value || '').trim();
        const statusEl = document.getElementById('iaAiVidStatus');
        const player = document.getElementById('iaAiVidPlayer');
        const dl = document.getElementById('iaAiVidDl');
        const btn = document.getElementById('iaAiVidGenBtn');

        if (!prompt) { statusEl.textContent = '⚠️ Pehle ek cinematic video prompt likho.'; return; }
        try {
          if (endpoint) localStorage.setItem('itachi_colab_vid_url', endpoint);
          if (apiKey) localStorage.setItem('itachi_fal_kling_key', apiKey);
        } catch (_) {}

        btn.disabled = true;
        player.style.display = 'none';
        dl.style.display = 'none';

        try {
          if (provider === 'colab') {
            if (!endpoint) throw new Error('Apna Colab Server URL (https://...trycloudflare.com/generate) daalo.');
            statusEl.textContent = '🚀 Colab GPU par AI video generate ho raha hai (30-90 sec lag sakte hain)...';
            const r = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ prompt, num_frames: 49, num_inference_steps: 25 })
            });
            if (!r.ok) throw new Error('Colab server error: HTTP ' + r.status);
            const ct = r.headers.get('content-type') || '';
            let videoUrl = '';
            if (ct.includes('video/')) {
              const blob = await r.blob();
              videoUrl = URL.createObjectURL(blob);
            } else {
              const d = await r.json();
              videoUrl = d.video_url || (d.video && d.video.url) || '';
              if (!videoUrl) throw new Error(d.error || 'No video_url returned from Colab server.');
            }
            player.src = videoUrl;
            player.style.display = 'block';
            dl.href = videoUrl;
            dl.style.display = 'block';
            statusEl.textContent = '✅ Photorealistic AI Video Ready!';
          } else {
            if (!apiKey) throw new Error('fal.ai API Key daalo (fal.ai par Kling video model chalane ke liye).');
            statusEl.textContent = '🎬 fal.ai Kling AI model ko request bhej rahe hain...';
            const r = await fetch('https://fal.run/fal-ai/kling-video/v1.6/standard/text-to-video', {
              method: 'POST',
              headers: { 'Authorization': 'Key ' + apiKey, 'Content-Type': 'application/json' },
              body: JSON.stringify({ prompt, duration: '5', aspect_ratio: '9:16' })
            });
            const d = await r.json();
            if (!r.ok) throw new Error((d && (d.detail || d.message)) || ('fal.ai HTTP ' + r.status));
            const videoUrl = (d.video && d.video.url) || d.video_url || '';
            if (!videoUrl) throw new Error('fal.ai response mein video URL nahi mila.');
            player.src = videoUrl;
            player.style.display = 'block';
            dl.href = videoUrl;
            dl.style.display = 'block';
            statusEl.textContent = '✅ Kling AI Video Generated!';
          }
        } catch (err) {
          statusEl.textContent = '⚠️ ' + String((err && err.message) || err);
        } finally {
          btn.disabled = false;
        }
      });
    }

    const topicInp = document.getElementById('iaVidTopic');
    if (topicInp && presetTopic) topicInp.value = String(presetTopic);
    mb.style.display = 'flex';
  }

  window.ItachiOfflineVideoEngine = {
    version: 'V168',
    THEMES,
    RATIOS,
    buildStoryboard,
    openVideoCreatorModal
  };
})();
