/* Itachi AI V198 — Next-Gen 3D Optical Liquid-Crystal Voice Sphere (Raw WebGL, 60-120 FPS)
 *   - Pure crystal monochrome liquid glass aesthetic (matches 100% glass UI, zero neon clutter)
 *   - Dynamic 3D surface wave normal perturbation reactive to voice amplitude
 *   - True 3D raymarched tilted orbital crystal rings passing in front of & behind the sphere
 *   - Subtle diamond-prism edge dispersion + dual studio softbox specular reflections + caustic lens
 *   - 3D parallax micro-starlight particles suspended inside the glass core
 *   - Uncapped 60/120 FPS smooth rendering, retina DPR up to 2x, touch/pointer & gyro 3D tilt
 *   - Graceful high-DPI 2D 3D-shaded fallback if WebGL is unavailable */
(function () {
  'use strict';

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 res, tilt;
uniform float t, amp;
uniform vec3 cA, cB, cC;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float v = 0.0, a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec3(0.29, -0.24, 0.17);
    a *= 0.5;
  }
  return v;
}

mat2 rot2(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Smooth 3D liquid crystal silk field inside the sphere
float liquidField(vec3 dir, float flowT) {
  vec3 p = dir * 1.65;
  vec3 warp = vec3(
    fbm(p + vec3(flowT * 0.48, -flowT * 0.34, 0.0)),
    fbm(p + vec3(-flowT * 0.36, flowT * 0.42, 2.1)),
    fbm(p + vec3(0.18, flowT * 0.26, -flowT * 0.44))
  );
  float c1 = fbm(p + (warp - 0.5) * (1.35 + amp * 0.72) + vec3(0.0, flowT * 0.22, 0.0));
  float c2 = fbm(p * 1.80 - (warp - 0.5) * 0.98 + vec3(flowT * 0.30, 0.0, -flowT * 0.20));
  return c1 * 0.62 + c2 * 0.44;
}

// Suspended 3D parallax starlight micro-particles inside the glass core
float microParticles(vec3 n, float flowT) {
  float spark = 0.0;
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float ang = flowT * (0.26 + mod(fi, 4.0) * 0.08) + fi * 2.39996;
    float elev = sin(fi * 1.67 + flowT * 0.25) * 0.74;
    float rad = 0.38 + mod(fi * 0.31, 0.48);
    vec3 pt = normalize(vec3(cos(ang) * rad, elev, sin(ang) * rad + 0.56));
    float d = length(n - pt);
    float sz = 0.019 + amp * 0.012;
    spark += smoothstep(sz, 0.0, d) * (0.35 + 0.50 * sin(flowT * 2.4 + fi * 2.9));
  }
  return clamp(spark, 0.0, 1.0);
}

// 3D tilted orbital crystal ring intersection (returns vec2(intensity, zDepth))
vec2 ringHit(vec2 uv, float radius, float tiltX, float tiltY, float spin, float width) {
  // Ray from camera (0,0,2.5) through (uv, 0)
  vec3 ro = vec3(0.0, 0.0, 2.8);
  vec3 rd = normalize(vec3(uv, -2.8));

  // Rotate ray into ring local space
  mat2 rx = rot2(tiltX);
  mat2 ry = rot2(tiltY);
  vec3 lro = ro;
  vec3 lrd = rd;
  lro.yz = rx * lro.yz; lrd.yz = rx * lrd.yz;
  lro.xz = ry * lro.xz; lrd.xz = ry * lrd.xz;

  if (abs(lrd.y) < 0.0005) return vec2(0.0, 99.0);
  float dist = -lro.y / lrd.y;
  if (dist <= 0.0) return vec2(0.0, 99.0);

  vec3 hit = lro + lrd * dist;
  float hr = length(hit.xz);
  float dr = abs(hr - radius);
  float band = smoothstep(width, 0.0, dr);
  if (band <= 0.001) return vec2(0.0, 99.0);

  float ang = atan(hit.z, hit.x) + spin;
  float shimmer = 0.32 + 0.68 * pow(0.5 + 0.5 * sin(ang * 2.0), 2.2);
  float glint = pow(max(0.0, sin(ang * 1.0 + 1.2)), 14.0) * 0.95;

  // World Z depth of the hit point (positive = in front of sphere center)
  vec3 wh = ro + rd * dist;
  return vec2(band * (shimmer * 0.52 + glint), wh.z);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - res) / min(res.x, res.y);
  float flowT = t * (0.42 + amp * 0.45);

  // Subtle organic 3D surface wave silhouette that ripples when speaking/listening
  float angUV = atan(uv.y, uv.x);
  float waveR = (sin(angUV * 3.0 + flowT * 2.4) * 0.008 + cos(angUV * 5.0 - flowT * 1.9) * 0.005) * (0.25 + amp * 1.85);
  float breath = 0.61 + sin(t * 1.45) * 0.011 + amp * 0.048 + waveR;
  float r = length(uv);
  float dEdge = r - breath;

  // Evaluate two 3D orbital crystal glass rings around the orb
  vec2 r1 = ringHit(uv, breath * 1.24, 1.12 + tilt.y * 0.22 + sin(t * 0.42) * 0.10, 0.38 + tilt.x * 0.26 + t * 0.14, t * 0.95, 0.020 + amp * 0.010);
  vec2 r2 = ringHit(uv, breath * 1.38, -0.96 + tilt.y * 0.18 + cos(t * 0.36) * 0.10, -0.52 + tilt.x * 0.22 - t * 0.11, -t * 0.72, 0.016 + amp * 0.008);

  float edgeAA = smoothstep(0.011, -0.008, dEdge);
  float outerHalo = exp(-max(dEdge, 0.0) * 14.0) * (0.14 + amp * 0.20) * smoothstep(breath + 0.28, breath, r);

  // Back ring portions (behind sphere z < 0)
  float backRings = (r1.y < 0.0 ? r1.x : 0.0) * 0.55 + (r2.y < 0.0 ? r2.x : 0.0) * 0.45;
  float frontRings = (r1.y >= 0.0 ? r1.x : 0.0) * 0.92 + (r2.y >= 0.0 ? r2.x : 0.0) * 0.72;

  vec3 bgCol = mix(cB, vec3(1.0), 0.45) * (outerHalo + backRings * 0.85);
  float bgAlpha = clamp(outerHalo + backRings * 0.75, 0.0, 0.95);

  if (edgeAA <= 0.001) {
    vec3 ringFrontCol = mix(cC, vec3(1.0), 0.72) * frontRings;
    vec3 outCol = bgCol + ringFrontCol;
    float outAlpha = clamp(bgAlpha + frontRings * 0.85, 0.0, 1.0);
    gl_FragColor = vec4(outCol, outAlpha);
    return;
  }

  // Exact 3D curved crystal sphere normal with dynamic liquid relief perturbation
  vec2 sp = uv / max(breath, 0.001);
  float z2 = max(0.0, 1.0 - dot(sp, sp));
  float z = sqrt(z2);
  vec3 nBase = normalize(vec3(sp, z));

  // Rotate sphere gently in 3D space with tilt + time
  vec3 nRot = nBase;
  nRot.xz = rot2(t * 0.18 + tilt.x * 0.45) * nRot.xz;
  nRot.yz = rot2(tilt.y * 0.35) * nRot.yz;

  // Perturb normal slightly from liquid surface waves for true 3D tactile glass depth
  float fC = liquidField(nRot, flowT);
  float fX = liquidField(normalize(nRot + vec3(0.03, 0.0, 0.0)), flowT);
  float fY = liquidField(normalize(nRot + vec3(0.0, 0.03, 0.0)), flowT);
  vec3 bump = vec3(fX - fC, fY - fC, 0.0) * (1.2 + amp * 1.4);
  vec3 n = normalize(nBase + bump * 0.22);

  vec3 viewDir = normalize(vec3(tilt * 0.28, 1.0));
  float ndv = max(dot(n, viewDir), 0.0);
  float fresnel = pow(1.0 - ndv, 2.8);
  float rimSharp = pow(1.0 - ndv, 8.0);

  // Subtle crystal optical dispersion (diamond-clear edge refraction)
  float iorBase = 0.78;
  float disp = 0.024 + fresnel * 0.042;
  vec3 rRay = refract(-viewDir, n, iorBase - disp);
  vec3 gRay = refract(-viewDir, n, iorBase);
  vec3 bRay = refract(-viewDir, n, iorBase + disp);

  float fR = liquidField(normalize(nRot + rRay * 0.42), flowT);
  float fG = liquidField(normalize(nRot + gRay * 0.42), flowT);
  float fB = liquidField(normalize(nRot + bRay * 0.42), flowT);

  // Silky luminous contour ribbons inside the crystal core
  float ridge1 = smoothstep(0.055, 0.0, abs(fG - 0.56)) * (0.48 + amp * 0.30);
  float ridge2 = smoothstep(0.045, 0.0, abs(fG - 0.38)) * (0.28 + amp * 0.22);

  // Translucent dark-crystal depth core (clearer center, luminous glass shell)
  vec3 coreBase = mix(cA * 0.16, cA * 0.75, smoothstep(0.0, 0.78, z));
  vec3 colR = mix(coreBase, cB, smoothstep(0.22, 0.80, fR));
  vec3 colG = mix(coreBase, cB, smoothstep(0.22, 0.80, fG));
  vec3 colB = mix(coreBase, cB, smoothstep(0.22, 0.80, fB));
  vec3 fluid = vec3(colR.r, colG.g, colB.b);

  // Pearl silk crests + inner volumetric glow
  float crest = smoothstep(0.54, 0.88, fG);
  fluid = mix(fluid, cC, crest * (0.62 + amp * 0.32));
  fluid += vec3(1.0) * (ridge1 * 0.48 + ridge2 * 0.26);

  // Suspended 3D starlight micro-particles
  float pts = microParticles(nRot, flowT);
  fluid += mix(cC, vec3(1.0), 0.82) * pts * (0.60 + amp * 0.38);

  // Internal transmitted caustic lens glow (bottom-right optical glass focus)
  vec3 causticDir = normalize(vec3(0.34 - tilt.x * 0.28, -0.58 - tilt.y * 0.22, 0.72));
  float innerCaustic = pow(max(0.0, dot(n, causticDir)), 3.6);
  fluid += mix(cB, vec3(1.0), 0.65) * innerCaustic * (0.32 + amp * 0.20);

  // Dual Studio Softbox Specular Highlights (top-left crisp glass reflection + rim)
  vec3 l1 = normalize(vec3(-0.48 + tilt.x * 0.40, 0.70 + tilt.y * 0.32, 0.54));
  vec3 h1 = normalize(l1 + viewDir);
  float specBroad = pow(max(dot(n, h1), 0.0), 22.0) * 0.26;
  float specSharp = pow(max(dot(n, h1), 0.0), 130.0) * 1.05;

  vec3 l2 = normalize(vec3(0.60, -0.46, 0.56));
  vec3 h2 = normalize(l2 + viewDir);
  float specSub = pow(max(dot(n, h2), 0.0), 38.0) * 0.24;

  // Curved top liquid-glass bevel highlight + crystal Fresnel rim
  float topArc = smoothstep(0.76, 0.96, n.y * 0.74 + (1.0 - abs(n.x)) * 0.34) * fresnel * 0.88;
  vec3 glassRim = mix(cB, vec3(1.0), 0.72);

  vec3 sphereCol = fluid * (0.80 + 0.20 * ndv);
  sphereCol += glassRim * fresnel * (0.76 + amp * 0.28);
  sphereCol += vec3(1.0) * (specBroad + specSharp + topArc + rimSharp * 0.68) + cC * specSub;

  // Filmic silky tone-map
  sphereCol = sphereCol / (1.0 + sphereCol * 0.14);

  // Composite sphere over back rings, then front orbital rings cleanly in front of sphere!
  vec3 col = mix(bgCol, sphereCol, edgeAA);
  col += mix(cC, vec3(1.0), 0.78) * frontRings * 0.95;

  float finalAlpha = clamp(max(edgeAA, max(bgAlpha, frontRings * 0.88)), 0.0, 1.0);
  gl_FragColor = vec4(col, finalAlpha);
}
`;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // Pure Monochrome Crystal-Silver & Pearl Liquid Glass Palettes (zero garish neon!)
  const PAL = {
    idle:      ['#15171d', '#949aa8', '#f5f7fa'],
    listening: ['#141a24', '#bcc8dc', '#ffffff'],
    thinking:  ['#1b1b24', '#c6c9d8', '#ffffff'],
    speaking:  ['#181c22', '#dde3ee', '#ffffff']
  };
  const LEVEL = { idle: 0.10, listening: 0.30, thinking: 0.42, speaking: 0.62 };
  const still = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // High-DPI 2D 3D-shaded fallback if WebGL is unavailable on a device
  function make2DFallback(host, opts) {
    const cv = document.createElement('canvas');
    cv.className = 'ia-orb3d';
    cv.setAttribute('aria-hidden', 'true');
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    host.appendChild(cv);
    host.classList.add('has-orb3d');

    let raf = 0, clock = 0, last = 0, amp = 0.1, phase = 'idle';
    function draw(now) {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const size = Math.min(opts.maxPx || 600, Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 2)));
      if (!size) return;
      if (cv.width !== size) { cv.width = cv.height = size; }
      amp += ((LEVEL[phase] || 0.1) - amp) * Math.min(1, dt * 6);
      if (!still()) clock += dt * (0.9 + amp * 1.4);

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2, cy = size / 2;
      const rad = size * (0.31 + Math.sin(clock * 1.5) * 0.008 + amp * 0.025);

      // Orbit ring back
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(clock * 0.4) * 0.25 - 0.35);
      ctx.scale(1, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.32, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = size * 0.006;
      ctx.stroke();
      ctx.restore();

      // 3D glossy glass sphere
      const g = ctx.createRadialGradient(cx - rad * 0.32, cy - rad * 0.34, rad * 0.08, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.92)');
      g.addColorStop(0.28, 'rgba(215,222,235,0.34)');
      g.addColorStop(0.75, 'rgba(38,42,52,0.52)');
      g.addColorStop(1, 'rgba(255,255,255,0.42)');
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.5, size * 0.004);
      ctx.stroke();

      // Orbit ring front
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(clock * 0.4) * 0.25 - 0.35);
      ctx.scale(1, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.32, 0, Math.PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = size * 0.007;
      ctx.stroke();
      ctx.restore();
    }
    const api = {
      start() { if (!raf && !document.hidden) raf = requestAnimationFrame(draw); },
      stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
      phase(p) { phase = PAL[p] ? p : 'idle'; },
      pulse() {},
      sync() { opts.visible() ? api.start() : api.stop(); }
    };
    document.addEventListener('visibilitychange', () => api.sync());
    return api;
  }

  function make(host, opts) {
    const cv = document.createElement('canvas');
    cv.className = 'ia-orb3d';
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return make2DFallback(host, opts);

    let U = null;
    function setup() {
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn('orb shader', gl.getShaderInfoLog(s)), null);
      };
      const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
      if (!v || !f) return false;
      const pr = gl.createProgram();
      gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      U = {};
      ['res', 'tilt', 't', 'amp', 'cA', 'cB', 'cC'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
      return true;
    }
    if (!setup()) return make2DFallback(host, opts);

    host.appendChild(cv);
    host.classList.add('has-orb3d');

    let raf = 0, last = 0, clock = Math.random() * 20, amp = 0.10, kick = 0, phase = 'idle';
    let tiltX = 0, tiltY = 0, targetTiltX = 0, targetTiltY = 0;
    const col = PAL.idle.map(hex);

    const onPointer = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
      const cy = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
      targetTiltX = Math.max(-1, Math.min(1, (cx / rect.width) * 2 - 1));
      targetTiltY = Math.max(-1, Math.min(1, 1 - (cy / rect.height) * 2));
      kick = Math.min(0.40, kick + 0.05);
    };
    const onLeave = () => { targetTiltX = 0; targetTiltY = 0; };
    host.addEventListener('pointermove', onPointer, { passive: true });
    host.addEventListener('pointerdown', onPointer, { passive: true });
    host.addEventListener('pointerup', onLeave, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });

    function draw(now) {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const size = Math.min(opts.maxPx || 640, Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 2)));
      if (!size) return;
      if (cv.width !== size) { cv.width = cv.height = size; gl.viewport(0, 0, size, size); }

      const talk = phase === 'speaking'
        ? 0.24 * Math.abs(Math.sin(now / 125) * Math.sin(now / 320))
        : (phase === 'listening' ? 0.07 * Math.abs(Math.sin(now / 260)) : 0);
      kick *= Math.pow(0.04, dt);
      amp += ((LEVEL[phase] || 0.1) + talk + kick - amp) * Math.min(1, dt * 7.5);
      tiltX += (targetTiltX - tiltX) * Math.min(1, dt * 6);
      tiltY += (targetTiltY - tiltY) * Math.min(1, dt * 6);
      if (!still()) clock += dt * (phase === 'thinking' ? 1.65 : 0.78 + amp * 0.95);
      PAL[phase].map(hex).forEach((c, i) => c.forEach((x, j) => { col[i][j] += (x - col[i][j]) * Math.min(1, dt * 4.0); }));

      gl.uniform2f(U.res, size, size);
      gl.uniform2f(U.tilt, tiltX, tiltY);
      gl.uniform1f(U.t, clock);
      gl.uniform1f(U.amp, still() ? 0.10 : amp);
      gl.uniform3fv(U.cA, col[0]);
      gl.uniform3fv(U.cB, col[1]);
      gl.uniform3fv(U.cC, col[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.stop(); host.classList.remove('has-orb3d'); });
    cv.addEventListener('webglcontextrestored', () => { if (setup()) { host.classList.add('has-orb3d'); if (opts.visible()) api.start(); } });

    const api = {
      start() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); } },
      stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
      phase(p) { phase = PAL[p] ? p : 'idle'; },
      pulse(v) { kick = Math.min(0.45, kick + v); },
      sync() { opts.visible() ? api.start() : api.stop(); }
    };

    const onGyro = (ev) => {
      if (!raf || still()) return;
      const g = Number(ev.gamma), b = Number(ev.beta);
      if (!isFinite(g) || !isFinite(b)) return;
      targetTiltX = Math.max(-1, Math.min(1, g / 35));
      targetTiltY = Math.max(-1, Math.min(1, (b - 45) / 35));
    };
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      try { window.addEventListener('deviceorientation', onGyro, { passive: true }); } catch (_) {}
    }
    document.addEventListener('visibilitychange', () => api.sync());
    return api;
  }

  function wireVoice(ov) {
    const orb = ov.querySelector('#iaLiveCallOrb');
    if (!orb) return;
    const open = () => ov.classList.contains('open');
    const o = make(orb, { visible: open, maxPx: 640 });
    const update = () => {
      const p = ov.getAttribute('data-phase') || 'idle';
      if (o) { o.phase(p); o.sync(); }
    };
    new MutationObserver(update).observe(ov, { attributes: true, attributeFilter: ['class', 'data-phase'] });
    const txt = ov.querySelector('#iaLiveCallUserTxt');
    if (txt && o) new MutationObserver(() => o.pulse(0.24)).observe(txt, { childList: true, characterData: true, subtree: true });
    update();
  }

  function boot() {
    const seen = () => {
      const ov = document.getElementById('iaLiveCallOverlay');
      if (ov && !ov.dataset.orb3d) { ov.dataset.orb3d = '1'; wireVoice(ov); }
    };
    new MutationObserver(seen).observe(document.body, { childList: true });
    seen();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
  else setTimeout(boot, 0);
})();
