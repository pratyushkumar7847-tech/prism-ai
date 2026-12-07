/* ===== Mini-GPT: from-scratch transformer (tokenizer, attention, backprop, Adam, sampling) ===== */
  (function () {
    'use strict';
    const MG = (function () {
      // ---------- random ----------
      function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
      let rng = mulberry32(1337);
      function seed(s) { rng = mulberry32(s); }
      function randn() { let u = 0; while (!u) u = rng(); const v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

      // ---------- tokenizer: characters (+ optional BPE merges) ----------
      function applyMerge(ids, a, b, nid) {
        const out = []; let i = 0;
        while (i < ids.length) { if (i < ids.length - 1 && ids[i] === a && ids[i + 1] === b) { out.push(nid); i += 2; } else { out.push(ids[i]); i++; } }
        return out;
      }
      function makeTok(vocab, base, merges) {
        const map = new Map(); for (let i = 0; i < base - 1; i++) map.set(vocab[i], i);
        const unk = base - 1;
        return {
          vocab, base, merges, unk,
          encode(text) { let ids = Array.from(text, (ch) => (map.has(ch) ? map.get(ch) : unk)); for (const [a, b, n] of merges) ids = applyMerge(ids, a, b, n); return ids; },
          decode(ids) { let s = ''; for (const i of ids) s += vocab[i] || ''; return s; }
        };
      }
      function buildTokenizer(text, nMerges) {
        const freq = new Map(); for (const ch of text) freq.set(ch, (freq.get(ch) || 0) + 1);
        const chars = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 110).map((e) => e[0]).sort();
        const vocab = chars.slice(); vocab.push('\uFFFD');
        const base = vocab.length; const merges = [];
        if (nMerges > 0) {
          const t0 = makeTok(vocab.slice(), base, []);
          let ids = t0.encode(text);
          for (let m = 0; m < nMerges; m++) {
            const cnt = new Map();
            for (let i = 0; i < ids.length - 1; i++) { const k = ids[i] * 65536 + ids[i + 1]; cnt.set(k, (cnt.get(k) || 0) + 1); }
            let bk = -1, bc = 2; for (const [k, c] of cnt) if (c > bc) { bc = c; bk = k; }
            if (bk < 0) break;
            const a = Math.floor(bk / 65536), b = bk % 65536, nid = vocab.length;
            vocab.push(vocab[a] + vocab[b]); merges.push([a, b, nid]); ids = applyMerge(ids, a, b, nid);
          }
        }
        return makeTok(vocab, base, merges);
      }

      // ---------- tensor ops (row-major Float32Array) ----------
      function linear(a, w, b, N, K, M) {
        const out = new Float32Array(N * M);
        for (let n = 0; n < N; n++) {
          const o = n * M; if (b) for (let m = 0; m < M; m++) out[o + m] = b[m];
          for (let k = 0; k < K; k++) { const x = a[n * K + k]; if (x === 0) continue; const wk = k * M; for (let m = 0; m < M; m++) out[o + m] += x * w[wk + m]; }
        }
        return out;
      }
      function linearBack(dout, a, w, dw, db, N, K, M) {
        const da = new Float32Array(N * K);
        for (let n = 0; n < N; n++) {
          const o = n * M;
          for (let m = 0; m < M; m++) db[m] += dout[o + m];
          for (let k = 0; k < K; k++) {
            const x = a[n * K + k], wk = k * M; let s = 0;
            for (let m = 0; m < M; m++) { const g = dout[o + m]; s += g * w[wk + m]; dw[wk + m] += x * g; }
            da[n * K + k] = s;
          }
        }
        return da;
      }
      function layerNorm(x, g, b, N, C) {
        const out = new Float32Array(N * C), xhat = new Float32Array(N * C), rstd = new Float32Array(N);
        for (let n = 0; n < N; n++) {
          let mu = 0; for (let c = 0; c < C; c++) mu += x[n * C + c]; mu /= C;
          let v = 0; for (let c = 0; c < C; c++) { const d = x[n * C + c] - mu; v += d * d; } v /= C;
          const r = 1 / Math.sqrt(v + 1e-5); rstd[n] = r;
          for (let c = 0; c < C; c++) { const h = (x[n * C + c] - mu) * r; xhat[n * C + c] = h; out[n * C + c] = h * g[c] + b[c]; }
        }
        return { out, xhat, rstd };
      }
      function layerNormBack(dout, ln, g, dg, db, N, C) {
        const dx = new Float32Array(N * C);
        for (let n = 0; n < N; n++) {
          let m1 = 0, m2 = 0;
          for (let c = 0; c < C; c++) { const i = n * C + c, dh = dout[i] * g[c]; dg[c] += dout[i] * ln.xhat[i]; db[c] += dout[i]; m1 += dh; m2 += dh * ln.xhat[i]; }
          m1 /= C; m2 /= C;
          for (let c = 0; c < C; c++) { const i = n * C + c, dh = dout[i] * g[c]; dx[i] = ln.rstd[n] * (dh - m1 - ln.xhat[i] * m2); }
        }
        return dx;
      }
      const GK = Math.sqrt(2 / Math.PI);
      function gelu(x) { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i]; o[i] = 0.5 * v * (1 + Math.tanh(GK * (v + 0.044715 * v * v * v))); } return o; }
      function geluBack(d, x) {
        const o = new Float32Array(x.length);
        for (let i = 0; i < x.length; i++) { const v = x[i], t = Math.tanh(GK * (v + 0.044715 * v * v * v)); o[i] = d[i] * (0.5 * (1 + t) + 0.5 * v * (1 - t * t) * GK * (1 + 3 * 0.044715 * v * v)); }
        return o;
      }

      // ---------- model ----------
      function makeModel(cfg) {
        const { V, T, C, H, L } = cfg; const P = {};
        function add(name, n, std, fill) {
          const w = new Float32Array(n);
          if (fill !== undefined) w.fill(fill); else for (let i = 0; i < n; i++) w[i] = randn() * std;
          P[name] = { w, g: new Float32Array(n), m: new Float32Array(n), v: new Float32Array(n), decay: fill === undefined };
        }
        const rs = 1 / Math.sqrt(2 * L);
        add('wte', V * C, 0.1); add('wpe', T * C, 0.05);
        for (let l = 0; l < L; l++) {
          add(`l${l}.ln1g`, C, 0, 1); add(`l${l}.ln1b`, C, 0, 0);
          add(`l${l}.wqkv`, C * 3 * C, 0.5 / Math.sqrt(C)); add(`l${l}.bqkv`, 3 * C, 0, 0);
          add(`l${l}.wo`, C * C, 0.5 / Math.sqrt(C) * rs); add(`l${l}.bo`, C, 0, 0);
          add(`l${l}.ln2g`, C, 0, 1); add(`l${l}.ln2b`, C, 0, 0);
          add(`l${l}.w1`, C * 4 * C, 0.5 / Math.sqrt(C)); add(`l${l}.b1`, 4 * C, 0, 0);
          add(`l${l}.w2`, 4 * C * C, 0.5 / Math.sqrt(4 * C) * rs); add(`l${l}.b2`, C, 0, 0);
        }
        add('lnfg', C, 0, 1); add('lnfb', C, 0, 0); add('wlm', C * V, 0.5 / Math.sqrt(C));
        let np = 0; for (const k in P) np += P[k].w.length;
        return { cfg, P, nParams: np, step: 0 };
      }

      function forward(model, idx, B, Tn, targets) {
        const { V, C, H, L } = model.cfg, P = model.P, hs = C / H, N = B * Tn, sc = 1 / Math.sqrt(hs);
        const layers = [];
        let x = new Float32Array(N * C);
        for (let n = 0; n < N; n++) { const t = n % Tn, tok = idx[n]; for (let c = 0; c < C; c++) x[n * C + c] = P.wte.w[tok * C + c] + P.wpe.w[t * C + c]; }
        for (let l = 0; l < L; l++) {
          const p = (k) => P[`l${l}.${k}`].w, c = {};
          c.ln1 = layerNorm(x, p('ln1g'), p('ln1b'), N, C);
          c.qkv = linear(c.ln1.out, p('wqkv'), p('bqkv'), N, C, 3 * C);
          c.att = new Float32Array(B * H * Tn * Tn); c.ao = new Float32Array(N * C);
          const q3 = 3 * C;
          for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let t = 0; t < Tn; t++) {
            const qo = (b * Tn + t) * q3 + h * hs, ab = ((b * H + h) * Tn + t) * Tn;
            let mx = -1e30;
            for (let s = 0; s <= t; s++) { const ko = (b * Tn + s) * q3 + C + h * hs; let d = 0; for (let i = 0; i < hs; i++) d += c.qkv[qo + i] * c.qkv[ko + i]; d *= sc; c.att[ab + s] = d; if (d > mx) mx = d; }
            let sum = 0; for (let s = 0; s <= t; s++) { const e = Math.exp(c.att[ab + s] - mx); c.att[ab + s] = e; sum += e; }
            const oo = (b * Tn + t) * C + h * hs;
            for (let s = 0; s <= t; s++) { const a = c.att[ab + s] / sum; c.att[ab + s] = a; const vo = (b * Tn + s) * q3 + 2 * C + h * hs; for (let i = 0; i < hs; i++) c.ao[oo + i] += a * c.qkv[vo + i]; }
          }
          const proj = linear(c.ao, p('wo'), p('bo'), N, C, C);
          const x2 = new Float32Array(N * C); for (let i = 0; i < x2.length; i++) x2[i] = x[i] + proj[i];
          c.ln2 = layerNorm(x2, p('ln2g'), p('ln2b'), N, C);
          c.fc = linear(c.ln2.out, p('w1'), p('b1'), N, C, 4 * C); c.act = gelu(c.fc);
          const mlp = linear(c.act, p('w2'), p('b2'), N, 4 * C, C);
          const x3 = new Float32Array(N * C); for (let i = 0; i < x3.length; i++) x3[i] = x2[i] + mlp[i];
          layers.push(c); x = x3;
        }
        const lnf = layerNorm(x, P.lnfg.w, P.lnfb.w, N, C);
        const logits = linear(lnf.out, P.wlm.w, null, N, C, V);
        const cache = { B, Tn, N, idx, layers, lnf, logits, probs: null, loss: null };
        if (targets) {
          const probs = new Float32Array(N * V); let loss = 0;
          for (let n = 0; n < N; n++) {
            let mx = -1e30; for (let v = 0; v < V; v++) if (logits[n * V + v] > mx) mx = logits[n * V + v];
            let s = 0; for (let v = 0; v < V; v++) { const e = Math.exp(logits[n * V + v] - mx); probs[n * V + v] = e; s += e; }
            for (let v = 0; v < V; v++) probs[n * V + v] /= s;
            loss -= Math.log(Math.max(probs[n * V + targets[n]], 1e-12));
          }
          cache.probs = probs; cache.loss = loss / N; cache.targets = targets;
        }
        return cache;
      }

      function backward(model, cache) {
        const { V, C, H, L } = model.cfg, P = model.P, hs = C / H, sc = 1 / Math.sqrt(hs), { B, Tn, N } = cache, q3 = 3 * C;
        for (const k in P) P[k].g.fill(0);
        const dl = new Float32Array(cache.probs); for (let n = 0; n < N; n++) dl[n * V + cache.targets[n]] -= 1; for (let i = 0; i < dl.length; i++) dl[i] /= N;
        const dummy = new Float32Array(V);
        let dx = linearBack(dl, cache.lnf.out, P.wlm.w, P.wlm.g, dummy, N, C, V);
        dx = layerNormBack(dx, cache.lnf, P.lnfg.w, P.lnfg.g, P.lnfb.g, N, C);
        for (let l = L - 1; l >= 0; l--) {
          const p = (k) => P[`l${l}.${k}`], c = cache.layers[l];
          const dact = linearBack(dx, c.act, p('w2').w, p('w2').g, p('b2').g, N, 4 * C, C);
          const dfc = geluBack(dact, c.fc);
          const dln2 = linearBack(dfc, c.ln2.out, p('w1').w, p('w1').g, p('b1').g, N, C, 4 * C);
          const dx2 = layerNormBack(dln2, c.ln2, p('ln2g').w, p('ln2g').g, p('ln2b').g, N, C);
          for (let i = 0; i < dx2.length; i++) dx2[i] += dx[i];
          const dao = linearBack(dx2, c.ao, p('wo').w, p('wo').g, p('bo').g, N, C, C);
          const dqkv = new Float32Array(N * q3), datt = new Float32Array(Tn);
          for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let t = 0; t < Tn; t++) {
            const qo = (b * Tn + t) * q3 + h * hs, ab = ((b * H + h) * Tn + t) * Tn, oo = (b * Tn + t) * C + h * hs;
            let sum = 0;
            for (let s = 0; s <= t; s++) {
              const vo = (b * Tn + s) * q3 + 2 * C + h * hs; let d = 0;
              for (let i = 0; i < hs; i++) { d += dao[oo + i] * c.qkv[vo + i]; dqkv[vo + i] += c.att[ab + s] * dao[oo + i]; }
              datt[s] = d; sum += c.att[ab + s] * d;
            }
            for (let s = 0; s <= t; s++) {
              const ds = c.att[ab + s] * (datt[s] - sum) * sc, ko = (b * Tn + s) * q3 + C + h * hs;
              for (let i = 0; i < hs; i++) { dqkv[qo + i] += ds * c.qkv[ko + i]; dqkv[ko + i] += ds * c.qkv[qo + i]; }
            }
          }
          const dln1 = linearBack(dqkv, c.ln1.out, p('wqkv').w, p('wqkv').g, p('bqkv').g, N, C, q3);
          const dxin = layerNormBack(dln1, c.ln1, p('ln1g').w, p('ln1g').g, p('ln1b').g, N, C);
          for (let i = 0; i < dxin.length; i++) dxin[i] += dx2[i];
          dx = dxin;
        }
        for (let n = 0; n < N; n++) { const t = n % Tn, tok = cache.idx[n]; for (let c = 0; c < C; c++) { P.wte.g[tok * C + c] += dx[n * C + c]; P.wpe.g[t * C + c] += dx[n * C + c]; } }
      }

      function adamStep(model, lr, wd) {
        const P = model.P; let gn = 0;
        for (const k in P) { const g = P[k].g; for (let i = 0; i < g.length; i++) gn += g[i] * g[i]; }
        gn = Math.sqrt(gn); const clip = gn > 1 ? 1 / gn : 1; model.step++;
        const b1 = 0.9, b2 = 0.99, bc1 = 1 - Math.pow(b1, model.step), bc2 = 1 - Math.pow(b2, model.step);
        for (const k in P) {
          const { w, g, m, v, decay } = P[k];
          for (let i = 0; i < w.length; i++) {
            const gi = g[i] * clip; m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi;
            w[i] -= lr * ((m[i] / bc1) / (Math.sqrt(v[i] / bc2) + 1e-8) + (decay ? wd * w[i] : 0));
          }
        }
        return gn;
      }
      function lrAt(step, total, base) { const wu = Math.min(30, Math.max(1, total / 10)); if (step < wu) return base * (step + 1) / wu; const p = Math.min(1, (step - wu) / Math.max(1, total - wu)); return base * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * p))); }

      function getBatch(data, B, T) {
        const x = new Int32Array(B * T), y = new Int32Array(B * T);
        for (let b = 0; b < B; b++) { const s = Math.floor(rng() * (data.length - T - 1)); for (let t = 0; t < T; t++) { x[b * T + t] = data[s + t]; y[b * T + t] = data[s + t + 1]; } }
        return { x, y };
      }
      function trainStep(model, data, B, lr) {
        const { x, y } = getBatch(data, B, model.cfg.T);
        const c = forward(model, x, B, model.cfg.T, y); backward(model, c); adamStep(model, lr, 0.01); return c.loss;
      }
      function evalLoss(model, data, B, nb) {
        let s = 0; for (let i = 0; i < nb; i++) { const { x, y } = getBatch(data, B, model.cfg.T); s += forward(model, x, B, model.cfg.T, y).loss; } return s / nb;
      }

      // ---------- generation (what happens when you send a prompt) ----------
      function generate(model, tok, prompt, o) {
        o = o || {}; const T = model.cfg.T, V = model.cfg.V, temp = Math.max(0.05, o.temperature || 0.8), topk = o.topK || 0, max = o.maxNew || 120;
        let ids = tok.encode(prompt); if (!ids.length) ids = [0];
        const promptIds = ids.slice(), steps = []; let attn = null, outIds = [];
        for (let i = 0; i < max; i++) {
          const ctx = ids.slice(-T), n = ctx.length;
          const c = forward(model, Int32Array.from(ctx), 1, n);
          const lg = c.logits.subarray((n - 1) * V, n * V);
          if (i === 0 && o.wantAttn) {
            const last = c.layers[c.layers.length - 1], H = model.cfg.H; attn = new Array(n).fill(0);
            for (let h = 0; h < H; h++) for (let s = 0; s < n; s++) attn[s] += last.att[(h * n + (n - 1)) * n + s] / H;
          }
          const order = Array.from({ length: V }, (_, k) => k).sort((a, b) => lg[b] - lg[a]);
          const cand = topk > 0 ? order.slice(0, Math.min(topk, V)) : order;
          let mx = lg[cand[0]], ps = cand.map((k) => Math.exp((lg[k] - mx) / temp)), sum = ps.reduce((a, b) => a + b, 0); ps = ps.map((p) => p / sum);
          let r = rng(), pick = cand.length - 1; for (let k = 0; k < cand.length; k++) { r -= ps[k]; if (r <= 0) { pick = k; break; } }
          const next = cand[pick];
          if (steps.length < 40) steps.push({ tok: tok.vocab[next], p: ps[pick], top: cand.slice(0, 5).map((k, j) => ({ tok: tok.vocab[k], p: ps[j] })) });
          ids.push(next); outIds.push(next);
          const txt = tok.decode(outIds);
          if (o.stop && o.stop.some((s) => txt.includes(s))) break;
        }
        let text = tok.decode(outIds);
        if (o.stop) for (const s of o.stop) { const k = text.indexOf(s); if (k >= 0) text = text.slice(0, k); }
        return { text, steps, attn, promptTokens: promptIds.slice(-T).map((i) => tok.vocab[i]) };
      }

      return { seed, buildTokenizer, makeTok, makeModel, forward, backward, trainStep, evalLoss, lrAt, generate };
    })();

      /* ===== Mini-GPT: UI + storage ===== */
      /* V159.3: trainer UI HTML ab index.html mein nahi hai, par code abhi bhi mg* elements dhoondta hai.
         Missing element par crash ki jagah ek alag (detached) dummy element do, taaki baaki app/feature na ruke. */
      const __mgDummy = {};
      const $ = (id) => document.getElementById(id) || (__mgDummy[id] || (__mgDummy[id] = document.createElement(/Chart$/.test(id) ? 'canvas' : 'input')));
      const PRESETS = {
        tiny:   { C: 24, H: 2, L: 1, T: 32, B: 8, label: 'Tiny (~10k params, fast)' },
        small:  { C: 40, H: 4, L: 2, T: 64, B: 6, label: 'Small (~46k params)' },
        medium: { C: 48, H: 4, L: 2, T: 64, B: 6, label: 'Medium (~90k params, slow)' },
        large:  { C: 80, H: 4, L: 3, T: 64, B: 6, label: 'Large (~250k params, bahut slow)' }
      };
      const MAX_CORPUS = 200000;
      let cur = null;            // { model, tok, meta }
      let training = false, stopReq = false, lossHist = [], valLoss = null;

      function idbOpen() {
        return new Promise((res, rej) => {
          const r = indexedDB.open('itachi_minigpt_v1', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('m');
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        });
      }
      async function idbPut(v) { const db = await idbOpen(); return new Promise((res, rej) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').put(v, 'model'); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
      async function idbGet() { const db = await idbOpen(); return new Promise((res, rej) => { const q = db.transaction('m').objectStore('m').get('model'); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); }
      async function idbDel() { const db = await idbOpen(); return new Promise((res) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').delete('model'); t.oncomplete = res; }); }

      async function saveModel() {
        if (!cur) return;
        const weights = {}; for (const k in cur.model.P) weights[k] = cur.model.P[k].w;
        await idbPut({ cfg: cur.model.cfg, vocab: cur.tok.vocab, base: cur.tok.base, merges: cur.tok.merges, weights, steps: cur.model.step, lossHist: lossHist.slice(-200), valLoss, preset: cur.meta.preset, nMerges: cur.meta.nMerges, chars: cur.meta.chars, corpus: cur.meta.corpus || '', chatFmt: !!cur.meta.chatFmt });
      }
      async function loadModel() {
        try {
          const s = await idbGet(); if (!s) return false;
          const model = MG.makeModel(s.cfg);
          for (const k in model.P) { if (!s.weights[k] || s.weights[k].length !== model.P[k].w.length) return false; model.P[k].w.set(s.weights[k]); }
          model.step = s.steps || 0;
          cur = { model, tok: MG.makeTok(s.vocab, s.base, s.merges), meta: { preset: s.preset, nMerges: s.nMerges || 0, chars: s.chars || 0, corpus: s.corpus || '', chatFmt: !!s.chatFmt } };
          lossHist = s.lossHist || []; valLoss = s.valLoss == null ? null : s.valLoss;
          return true;
        } catch (e) { return false; }
      }

      const SAMPLE = "User: Parameters kya hain?\nBot: Parameters model ke seekhe hue numbers hote hain, jaise weights. Model ka gyaan inhi mein hota hai.\n\nUser: Top k sampling kya hai?\nBot: Top k mein sirf sabse achhe k tokens mein se agla token chuna jata hai.\n\nUser: Hello\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Residual connection kya hai?\nBot: Residual connection input ko aage jod deta hai, isse gehra model aasani se train hota hai.\n\nUser: RAG kya hota hai?\nBot: RAG mein pehle documents mein se zaruri hissa dhundha jata hai, phir wahi jawab banane ke liye model ko diya jata hai.\n\nUser: Embedding kyun use hoti hai?\nBot: Embedding har token ko numbers ki ek list bana deta hai, taaki model uska matlab number mein samajh sake.\n\nUser: Attention kya karta hai?\nBot: Attention har token ko pichhle tokens mein se zaruri tokens dekhne deta hai, taaki context samajh aaye.\n\nUser: Hi\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Backprop kya hai?\nBot: Backprop har weight ke liye nikalta hai ki loss badhane ya ghatane mein uska kitna haath hai, phir weights usi hisaab se badalte hain.\n\nUser: Temperature kya hai?\nBot: Temperature kam ho to model pakka aur safe token chunta hai. Zyada ho to jawab alag aur random ho sakte hain.\n\nUser: Attention ka kaam kya hai?\nBot: Attention har token ko pichhle tokens mein se zaruri tokens dekhne deta hai, taaki context samajh aaye.\n\nUser: Parameters kya hote hain?\nBot: Parameters model ke seekhe hue numbers hote hain, jaise weights. Model ka gyaan inhi mein hota hai.\n\nUser: Model kaise seekhta hai?\nBot: Model ko text dikhaya jata hai aur agla token guess karwaya jata hai. Galti se loss nikalta hai, phir backprop se weights thode badalte hain.\n\nUser: Temperature kam zyada karne se kya hota hai?\nBot: Temperature kam ho to model pakka aur safe token chunta hai. Zyada ho to jawab alag aur random ho sakte hain.\n\nUser: ChatGPT aur mini GPT mein fark kya hai?\nBot: Mini GPT mein bahut kam parameters aur chhota data hota hai. ChatGPT jaise models mein arabon parameters, bahut bada data aur baad mein instruction training hoti hai.\n\nUser: Aap kaun ho?\nBot: Main bahut chhota GPT hoon jo is app ke andar hi train hua hai.\n\nUser: Residual kyun chahiye?\nBot: Residual connection input ko aage jod deta hai, isse gehra model aasani se train hota hai.\n\nUser: Model train kaise hota hai?\nBot: Model ko text dikhaya jata hai aur agla token guess karwaya jata hai. Galti se loss nikalta hai, phir backprop se weights thode badalte hain.\n\nUser: Namaste\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Causal mask kya hota hai?\nBot: Causal ka matlab hai ki token sirf apne se pehle wale tokens dekh sakta hai, aage wale nahi.\n\nUser: Loss kya hota hai?\nBot: Loss batata hai ki model ka guess sahi token se kitna door tha. Loss kam hona matlab model seekh raha hai.\n\nUser: Training kaise hoti hai?\nBot: Model ko text dikhaya jata hai aur agla token guess karwaya jata hai. Galti se loss nikalta hai, phir backprop se weights thode badalte hain.\n\nUser: Token kya hai?\nBot: Token text ka chhota tukda hota hai, jaise ek akshar ya shabd ka hissa. Model text ko pehle tokens mein todta hai.\n\nUser: GPT ke baare mein batao\nBot: GPT ek language model hai jo pichhle tokens ko dekh kar agla token predict karta hai.\n\nUser: Softmax kya hai?\nBot: Softmax har token ke score ko probability mein badal deta hai, jinka jod ek hota hai.\n\nUser: Mini GPT aur ChatGPT mein kya fark hai?\nBot: Mini GPT mein bahut kam parameters aur chhota data hota hai. ChatGPT jaise models mein arabon parameters, bahut bada data aur baad mein instruction training hoti hai.\n\nUser: Causal ka matlab kya hai?\nBot: Causal ka matlab hai ki token sirf apne se pehle wale tokens dekh sakta hai, aage wale nahi.\n\nUser: Tumhara naam kya hai?\nBot: Main bahut chhota GPT hoon jo is app ke andar hi train hua hai.\n\nUser: Softmax kya karta hai?\nBot: Softmax har token ke score ko probability mein badal deta hai, jinka jod ek hota hai.\n\nUser: RAG kya hai?\nBot: RAG mein pehle documents mein se zaruri hissa dhundha jata hai, phir wahi jawab banane ke liye model ko diya jata hai.\n\nUser: Tokens ka matlab kya hai?\nBot: Token text ka chhota tukda hota hai, jaise ek akshar ya shabd ka hissa. Model text ko pehle tokens mein todta hai.\n\nUser: Transformer block kya hai?\nBot: Ek block mein attention, MLP, LayerNorm aur residual connection hote hain. Aise kai blocks upar upar lagte hain.\n\nUser: Backprop kaise kaam karta hai?\nBot: Backprop har weight ke liye nikalta hai ki loss badhane ya ghatane mein uska kitna haath hai, phir weights usi hisaab se badalte hain.\n\nUser: Causal attention kya hai?\nBot: Causal ka matlab hai ki token sirf apne se pehle wale tokens dekh sakta hai, aage wale nahi.\n\nUser: GPT kya hai?\nBot: GPT ek language model hai jo pichhle tokens ko dekh kar agla token predict karta hai.\n\nUser: LayerNorm kya hai?\nBot: LayerNorm numbers ko ek range mein rakhta hai taaki training stable rahe.\n\nUser: Residual connection kyun lagta hai?\nBot: Residual connection input ko aage jod deta hai, isse gehra model aasani se train hota hai.\n\nUser: Embedding kya hai?\nBot: Embedding har token ko numbers ki ek list bana deta hai, taaki model uska matlab number mein samajh sake.\n\nUser: Top-k kya hota hai?\nBot: Top k mein sirf sabse achhe k tokens mein se agla token chuna jata hai.\n\nUser: Backpropagation kya hai?\nBot: Backprop har weight ke liye nikalta hai ki loss badhane ya ghatane mein uska kitna haath hai, phir weights usi hisaab se badalte hain.\n\nUser: Agent kya hai?\nBot: Agent model ke saath tools jodta hai. Model tool chunta hai, tool chalta hai, aur nateeja wapas model ko milta hai.\n\nUser: Temperature kya karta hai?\nBot: Temperature kam ho to model pakka aur safe token chunta hai. Zyada ho to jawab alag aur random ho sakte hain.\n\nUser: Loss ka matlab kya hai?\nBot: Loss batata hai ki model ka guess sahi token se kitna door tha. Loss kam hona matlab model seekh raha hai.\n\nUser: Embedding kya hota hai?\nBot: Embedding har token ko numbers ki ek list bana deta hai, taaki model uska matlab number mein samajh sake.\n\nUser: Attention kya hai?\nBot: Attention har token ko pichhle tokens mein se zaruri tokens dekhne deta hai, taaki context samajh aaye.\n\nUser: Token kya hota hai?\nBot: Token text ka chhota tukda hota hai, jaise ek akshar ya shabd ka hissa. Model text ko pehle tokens mein todta hai.\n\nUser: Agent kya hota hai?\nBot: Agent model ke saath tools jodta hai. Model tool chunta hai, tool chalta hai, aur nateeja wapas model ko milta hai.\n\nUser: Transformer block mein kya hota hai?\nBot: Ek block mein attention, MLP, LayerNorm aur residual connection hote hain. Aise kai blocks upar upar lagte hain.\n\nUser: Softmax ka kaam kya hai?\nBot: Softmax har token ke score ko probability mein badal deta hai, jinka jod ek hota hai.\n\nUser: GPT kya hota hai?\nBot: GPT ek language model hai jo pichhle tokens ko dekh kar agla token predict karta hai.\n\nUser: Top k kya hai?\nBot: Top k mein sirf sabse achhe k tokens mein se agla token chuna jata hai.\n\nUser: LayerNorm kya karta hai?\nBot: LayerNorm numbers ko ek range mein rakhta hai taaki training stable rahe.\n\nUser: Tum kaun ho?\nBot: Main bahut chhota GPT hoon jo is app ke andar hi train hua hai.\n\nUser: AI agent kaise kaam karta hai?\nBot: Agent model ke saath tools jodta hai. Model tool chunta hai, tool chalta hai, aur nateeja wapas model ko milta hai.\n\nUser: Parameter ka matlab kya hai?\nBot: Parameters model ke seekhe hue numbers hote hain, jaise weights. Model ka gyaan inhi mein hota hai.\n\nUser: RAG kaise kaam karta hai?\nBot: RAG mein pehle documents mein se zaruri hissa dhundha jata hai, phir wahi jawab banane ke liye model ko diya jata hai.\n\nUser: Loss kya hai?\nBot: Loss batata hai ki model ka guess sahi token se kitna door tha. Loss kam hona matlab model seekh raha hai.\n\nUser: Mini GPT kitna bada hai?\nBot: Mini GPT mein bahut kam parameters aur chhota data hota hai. ChatGPT jaise models mein arabon parameters, bahut bada data aur baad mein instruction training hoti hai.\n\nUser: Transformer kya hai?\nBot: Ek block mein attention, MLP, LayerNorm aur residual connection hote hain. Aise kai blocks upar upar lagte hain.\n\nUser: LayerNorm kyun lagta hai?\nBot: LayerNorm numbers ko ek range mein rakhta hai taaki training stable rahe.\n\nUser: Hello\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Hi\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Namaste\nBot: Namaste! Main Mini GPT hoon. Aap kya jaanna chahte ho?\n\nUser: Hey\nBot: Hello! Main Mini GPT hoon. Mujhse poochho ki GPT kaise kaam karta hai.\n\nUser: Aap kaun ho?\nBot: Main Mini GPT hoon, ek chhota sa model jo seedha is page ke andar train hua hai. Mujhe internet ya API key nahi chahiye.\n\nUser: Tum kaun ho?\nBot: Main Mini GPT hoon, ek chhota sa model jo seedha is page ke andar train hua hai. Mujhe internet ya API key nahi chahiye.\n\nUser: Tumhara naam kya hai?\nBot: Mera naam Mini GPT hai. Main Itachi app ke andar chalta hoon.\n\nUser: Kaise ho?\nBot: Main theek hoon! Aap batao, kya seekhna hai?\n\nUser: Thank you\nBot: Koi baat nahi! Aur kuch poochna ho to poochho.\n\nUser: Shukriya\nBot: Koi baat nahi! Aur kuch poochna ho to poochho.\n\nUser: Bye\nBot: Bye! Phir milte hain.\n\nUser: Tum kya kar sakte ho?\nBot: Main AI ke basic concepts samjha sakta hoon, jaise attention, embedding, backprop aur sampling. Main chhota model hoon, isliye gehre sawal mushkil hain.\n\nUser: Help\nBot: Mujhse AI ya GPT ke baare mein poochho, jaise Attention kya hai ya Temperature kya hai.\n\nUser: GPT kya hai?\nBot: GPT ek aisa model hai jo pichhle tokens dekh kar agla token predict karta hai. Isi tarah woh pura jawab likhta hai.\n\nUser: Mini GPT kya hai?\nBot: Mini GPT ek chhota transformer model hai jo browser mein hi train hota hai. Isse samajh aata hai ki bade GPT andar se kaise kaam karte hain.\n\nUser: Token kya hota hai?\nBot: Token text ka ek tukda hota hai, jaise ek akshar ya ek shabd ka hissa. Model text ko tokens mein todkar padhta hai.\n\nUser: Tokenizer kya karta hai?\nBot: Tokenizer text ko tokens mein badalta hai aur tokens ko numbers deta hai, taaki model unhe samajh sake.\n\nUser: Vocabulary kya hai?\nBot: Vocabulary un sabhi tokens ki list hai jo model jaanta hai.\n\nUser: Context window kya hai?\nBot: Context window woh limit hai ki model ek baar mein kitne pichhle tokens dekh sakta hai.\n\nUser: Loss kya hai?\nBot: Loss ek number hai jo batata hai ki model ka andaza sahi jawab se kitna door hai. Loss kam hona matlab model seekh raha hai.\n\nUser: Training kya hai?\nBot: Training mein model ko bahut saara text dikhaya jata hai aur har baar weights thode badle jate hain, taaki loss kam ho.\n\nUser: Weights kya hote hain?\nBot: Weights model ke andar ke numbers hain jo training mein seekhe jate hain. Model ka gyaan inhi mein hota hai.\n\nUser: Overfitting kya hai?\nBot: Overfitting tab hoti hai jab model training text ko ratta maar leta hai aur naye sawalon par achha jawab nahi deta.\n\nUser: Learning rate kya hai?\nBot: Learning rate batata hai ki har step mein weights kitne badle jayein. Zyada ho to training bigad sakti hai, kam ho to dheemi hoti hai.\n\nUser: Epoch kya hota hai?\nBot: Epoch ka matlab hai ki model ne pura training text ek baar dekh liya.\n\nUser: Batch kya hota hai?\nBot: Batch text ke kuch tukdon ka group hai jo model ek saath dekhta hai, taaki training tez aur sthir ho.\n\nUser: Transformer kya hai?\nBot: Transformer ek model design hai jisme attention ki madad se har token baaki tokens ko dekhta hai. GPT isi par bana hai.\n\nUser: Self attention kya hai?\nBot: Self attention mein har token baaki tokens se puchta hai ki kaun zaruri hai, aur unhi se jaankari leta hai.\n\nUser: Multi head attention kya hai?\nBot: Isme kai attention heads saath chalte hain, aur har head text ka alag pehlu dekhta hai.\n\nUser: Layer normalization kya hai?\nBot: Layer normalization numbers ko ek jaise scale par rakhta hai, isse training sthir rehti hai.\n\nUser: Softmax kya karta hai?\nBot: Softmax numbers ko probabilities mein badalta hai, jinka jod ek hota hai. Model isse agla token chunta hai.\n\nUser: Greedy decoding kya hai?\nBot: Greedy decoding mein har baar sabse zyada probability wala token chuna jata hai. Jawab pakka rehta hai par repeat ho sakta hai.\n\nUser: Hallucination kya hai?\nBot: Hallucination tab hoti hai jab model aatmavishwas se galat baat bol deta hai, kyunki woh sirf agla token andaza lagata hai.\n\nUser: Fine tuning kya hai?\nBot: Fine tuning mein ek pehle se train model ko chhote khaas text par thoda aur train kiya jata hai.\n\nUser: Pretraining kya hai?\nBot: Pretraining mein model bahut bade text par bhasha ka basic dhang seekhta hai.\n\nUser: Parameter count ka kya matlab hai?\nBot: Parameter count model ke weights ki sankhya hai. Jitne zyada parameters, utna zyada model seekh sakta hai.\n\nUser: Mini GPT mein kitne parameters hain?\nBot: Mujhme lagbhag pachaas hazaar parameters hain. Bade GPT mein arabon hote hain.\n\nUser: Tum ChatGPT jaise ho?\nBot: Nahi, main bahut chhota hoon. Main sirf seekhe hue text jaisa jawab de sakta hoon, gehri reasoning nahi.\n\nUser: Tum internet se jawab dete ho?\nBot: Nahi, main bina internet ke seedha is page mein chalta hoon.\n\nUser: Tum kaise seekhte ho?\nBot: Main text padhkar agla akshar predict karna seekhta hoon. Har galti par weights thode badalte hain.\n\nUser: Isse aur behtar kaise banayein?\nBot: Aur zyada saaf text do, steps badhao, aur model ka size badhao. Phir Train dabao.\n\nUser: Kya main tumhe train kar sakta hoon?\nBot: Haan! Mini-GPT panel mein apna text ya sawal jawab daalo aur Train dabao.\n\nUser: Itachi kya hai?\nBot: Itachi is app ka naam hai. Yeh ek AI chat app hai jisme main chhota local model hoon.\n\nUser: Kya tum Hindi bolte ho?\nBot: Haan, main Hindi, Hinglish aur thodi English mein jawab deta hoon.\n\nUser: Do plus do kitna hota hai?\nBot: Do plus do chaar hota hai.\n\nUser: Python kya hai?\nBot: Python ek aasan programming language hai jo AI aur data ke kaam mein bahut use hoti hai.\n\nUser: Machine learning kya hai?\nBot: Machine learning mein computer data se khud seekhta hai, bina har baat ke liye alag code likhe.\n\nUser: Neural network kya hai?\nBot: Neural network numbers ki kai parton wali ek banavat hai jo data se pattern seekhti hai.\n\nUser: Gradient kya hai?\nBot: Gradient batata hai ki weight badalne par loss kis taraf aur kitna badlega.\n\nUser: Adam optimizer kya hai?\nBot: Adam ek tareeka hai jo har weight ke liye samajhdaari se learning rate chunkar training tez karta hai.\n\nUser: Dropout kya hai?\nBot: Dropout training mein kuch numbers ko bandh kar deta hai, taaki model ratta na maare.\n\nUser: Top p sampling kya hai?\nBot: Top p mein sirf wahi tokens chune jate hain jinki milkar probability p tak pahunche.\n\nUser: Beam search kya hai?\nBot: Beam search mein kai possible jawab saath mein chalte hain aur sabse achha wala chuna jata hai.\n\nUser: Positional embedding kya hai?\nBot: Positional embedding model ko batata hai ki har token jawab mein kis jagah par hai.\n\nUser: Embedding kya hai?\nBot: Embedding har token ko numbers ki ek list bana deta hai, taaki model uska matlab number mein samajh sake.\n\nUser: नमस्ते\nBot: नमस्ते! मैं मिनी जीपीटी हूँ। आप मुझसे एआई के बारे में कुछ भी पूछ सकते हैं।\n\nUser: हेलो\nBot: हेलो! मैं मिनी जीपीटी हूँ। बताइए, आज क्या सीखना है?\n\nUser: आप कौन हो?\nBot: मैं मिनी जीपीटी हूँ, एक छोटा सा मॉडल जो सीधे इस ऐप के अंदर चलता है। मुझे इंटरनेट या एपीआई की जरूरत नहीं है।\n\nUser: तुम कौन हो?\nBot: मैं मिनी जीपीटी हूँ, एक छोटा सा मॉडल जो सीधे इस ऐप के अंदर चलता है। मुझे इंटरनेट या एपीआई की जरूरत नहीं है।\n\nUser: तुम्हारा नाम क्या है?\nBot: मेरा नाम मिनी जीपीटी है। मैं इटाची ऐप में रहता हूँ।\n\nUser: कैसे हो?\nBot: मैं बिल्कुल ठीक हूँ! आप बताइए, क्या जानना है?\n\nUser: धन्यवाद\nBot: कोई बात नहीं! और कुछ पूछना हो तो पूछिए।\n\nUser: शुक्रिया\nBot: कोई बात नहीं! और कुछ पूछना हो तो पूछिए।\n\nUser: अलविदा\nBot: अलविदा! फिर मिलते हैं।\n\nUser: तुम क्या कर सकते हो?\nBot: मैं एआई की बुनियादी बातें समझा सकता हूँ, जैसे अटेंशन, एम्बेडिंग और टोकन। मैं छोटा मॉडल हूँ, इसलिए गहरे सवाल मुश्किल हैं।\n\nUser: जीपीटी क्या है?\nBot: जीपीटी एक ऐसा मॉडल है जो पिछले टोकन देखकर अगला टोकन अनुमान लगाता है। इसी तरह वह पूरा जवाब लिखता है।\n\nUser: मिनी जीपीटी क्या है?\nBot: मिनी जीपीटी एक छोटा ट्रांसफॉर्मर मॉडल है जो ब्राउज़र में ही ट्रेन होता है। इससे समझ आता है कि बड़े जीपीटी अंदर से कैसे काम करते हैं।\n\nUser: टोकन क्या होता है?\nBot: टोकन टेक्स्ट का एक टुकड़ा होता है, जैसे एक अक्षर या शब्द का हिस्सा। मॉडल टेक्स्ट को टोकन में तोड़कर पढ़ता है।\n\nUser: अटेंशन क्या करता है?\nBot: अटेंशन हर टोकन को पिछले टोकन में से जरूरी टोकन देखने देता है, ताकि संदर्भ समझ आए।\n\nUser: एम्बेडिंग क्या है?\nBot: एम्बेडिंग हर टोकन को संख्याओं की एक सूची बना देती है, ताकि मॉडल उसका मतलब संख्या में समझ सके।\n\nUser: लॉस क्या है?\nBot: लॉस एक संख्या है जो बताती है कि मॉडल का अनुमान सही जवाब से कितना दूर है। लॉस कम होना यानी मॉडल सीख रहा है।\n\nUser: ट्रेनिंग क्या है?\nBot: ट्रेनिंग में मॉडल को बहुत सारा टेक्स्ट दिखाया जाता है और हर बार वेट थोड़े बदले जाते हैं, ताकि लॉस कम हो।\n\nUser: वेट क्या होते हैं?\nBot: वेट मॉडल के अंदर की संख्याएँ हैं जो ट्रेनिंग में सीखी जाती हैं। मॉडल का ज्ञान इन्हीं में होता है।\n\nUser: ओवरफिटिंग क्या है?\nBot: ओवरफिटिंग तब होती है जब मॉडल ट्रेनिंग टेक्स्ट को रट लेता है और नए सवालों पर अच्छा जवाब नहीं देता।\n\nUser: लर्निंग रेट क्या है?\nBot: लर्निंग रेट बताता है कि हर कदम में वेट कितने बदलें। ज्यादा हो तो ट्रेनिंग बिगड़ सकती है, कम हो तो धीमी होती है।\n\nUser: ट्रांसफॉर्मर क्या है?\nBot: ट्रांसफॉर्मर एक मॉडल डिज़ाइन है जिसमें अटेंशन की मदद से हर टोकन बाकी टोकन को देखता है। जीपीटी इसी पर बना है।\n\nUser: सॉफ्टमैक्स क्या करता है?\nBot: सॉफ्टमैक्स संख्याओं को प्रोबेबिलिटी में बदलता है, जिनका जोड़ एक होता है। मॉडल इससे अगला टोकन चुनता है।\n\nUser: टेम्परेचर क्या है?\nBot: टेम्परेचर कम हो तो मॉडल पक्का और सुरक्षित टोकन चुनता है। ज्यादा हो तो जवाब अलग और रैंडम हो सकते हैं।\n\nUser: हैलुसिनेशन क्या है?\nBot: हैलुसिनेशन तब होता है जब मॉडल आत्मविश्वास से गलत बात बोल देता है, क्योंकि वह सिर्फ अगला टोकन अनुमान लगाता है।\n\nUser: फाइन ट्यूनिंग क्या है?\nBot: फाइन ट्यूनिंग में पहले से ट्रेन मॉडल को छोटे खास टेक्स्ट पर थोड़ा और ट्रेन किया जाता है।\n\nUser: मशीन लर्निंग क्या है?\nBot: मशीन लर्निंग में कंप्यूटर डेटा से खुद सीखता है, बिना हर बात के लिए अलग कोड लिखे।\n\nUser: न्यूरल नेटवर्क क्या है?\nBot: न्यूरल नेटवर्क संख्याओं की कई परतों वाली एक बनावट है जो डेटा से पैटर्न सीखती है।\n\nUser: पैरामीटर क्या हैं?\nBot: पैरामीटर मॉडल के वेट की संख्या हैं। जितने ज्यादा पैरामीटर, उतना ज्यादा मॉडल सीख सकता है।\n\nUser: तुम चैटजीपीटी जैसे हो?\nBot: नहीं, मैं बहुत छोटा हूँ। मैं सिर्फ सीखे हुए टेक्स्ट जैसा जवाब दे सकता हूँ, गहरी सोच नहीं।\n\nUser: क्या तुम इंटरनेट से जवाब देते हो?\nBot: नहीं, मैं बिना इंटरनेट के सीधे इस पेज में चलता हूँ।\n\nUser: तुम कैसे सीखते हो?\nBot: मैं टेक्स्ट पढ़कर अगला अक्षर अनुमान लगाना सीखता हूँ। हर गलती पर वेट थोड़े बदलते हैं।\n\nUser: क्या मैं तुम्हें ट्रेन कर सकता हूँ?\nBot: हाँ! मिनी जीपीटी पैनल में अपना टेक्स्ट या सवाल जवाब डालिए और ट्रेन दबाइए।\n\nUser: क्या तुम हिंदी बोलते हो?\nBot: हाँ, मैं हिंदी, हिंग्लिश और थोड़ी अंग्रेज़ी में जवाब देता हूँ।\n\nUser: इटाची क्या है?\nBot: इटाची इस ऐप का नाम है। यह एक एआई चैट ऐप है जिसमें मैं छोटा लोकल मॉडल हूँ।\n\nUser: पाइथन क्या है?\nBot: पाइथन एक आसान प्रोग्रामिंग भाषा है जो एआई और डेटा के काम में बहुत इस्तेमाल होती है।\n\nUser: बैकप्रॉप क्या है?\nBot: बैकप्रॉप हर वेट के लिए निकालता है कि लॉस बढ़ाने या घटाने में उसका कितना हाथ है, फिर वेट उसी हिसाब से बदलते हैं।\n\nUser: कॉन्टेक्स्ट विंडो क्या है?\nBot: कॉन्टेक्स्ट विंडो वह सीमा है कि मॉडल एक बार में कितने पिछले टोकन देख सकता है।\n\nUser: आरएजी क्या होता है?\nBot: आरएजी में पहले दस्तावेजों में से जरूरी हिस्सा ढूँढा जाता है, फिर वही जवाब बनाने के लिए मॉडल को दिया जाता है।\n\nUser: मॉडल को बेहतर कैसे बनाएँ?\nBot: ज्यादा साफ टेक्स्ट दीजिए, स्टेप्स बढ़ाइए और मॉडल का साइज़ बढ़ाइए। फिर ट्रेन दबाइए।\n\nUser: दो और दो कितने होते हैं?\nBot: दो और दो चार होते हैं।\n\nUser: भारत की राजधानी क्या है?\nBot: भारत की राजधानी नई दिल्ली है।\n\nUser: Namaste kaise ho\nBot: Main theek hoon! Aap batao, kya seekhna hai?\n\nUser: Hindi mein batao attention kya hai\nBot: अटेंशन हर टोकन को पिछले टोकन में से जरूरी टोकन देखने देता है। Attention ka matlab hai dhyan dena.\n\nUser: नमस्ते\nBot: नमस्ते! मैं मिनी जीपीटी हूँ। आप मुझसे एआई के बारे में कुछ भी पूछ सकते हैं।\n\nUser: हेलो\nBot: हेलो! मैं मिनी जीपीटी हूँ। बताइए, आज क्या सीखना है?\n\nUser: आप कौन हो?\nBot: मैं मिनी जीपीटी हूँ, एक छोटा सा मॉडल जो सीधे इस ऐप के अंदर चलता है। मुझे इंटरनेट या एपीआई की जरूरत नहीं है।\n\nUser: तुम कौन हो?\nBot: मैं मिनी जीपीटी हूँ, एक छोटा सा मॉडल जो सीधे इस ऐप के अंदर चलता है। मुझे इंटरनेट या एपीआई की जरूरत नहीं है।\n\nUser: तुम्हारा नाम क्या है?\nBot: मेरा नाम मिनी जीपीटी है। मैं इटाची ऐप में रहता हूँ।\n\nUser: कैसे हो?\nBot: मैं बिल्कुल ठीक हूँ! आप बताइए, क्या जानना है?\n\nUser: धन्यवाद\nBot: कोई बात नहीं! और कुछ पूछना हो तो पूछिए।\n\nUser: शुक्रिया\nBot: कोई बात नहीं! और कुछ पूछना हो तो पूछिए।\n\nUser: अलविदा\nBot: अलविदा! फिर मिलते हैं।\n\nUser: तुम क्या कर सकते हो?\nBot: मैं एआई की बुनियादी बातें समझा सकता हूँ, जैसे अटेंशन, एम्बेडिंग और टोकन। मैं छोटा मॉडल हूँ, इसलिए गहरे सवाल मुश्किल हैं।\n\nUser: जीपीटी क्या है?\nBot: जीपीटी एक ऐसा मॉडल है जो पिछले टोकन देखकर अगला टोकन अनुमान लगाता है। इसी तरह वह पूरा जवाब लिखता है।\n\nUser: मिनी जीपीटी क्या है?\nBot: मिनी जीपीटी एक छोटा ट्रांसफॉर्मर मॉडल है जो ब्राउज़र में ही ट्रेन होता है। इससे समझ आता है कि बड़े जीपीटी अंदर से कैसे काम करते हैं।\n\nUser: टोकन क्या होता है?\nBot: टोकन टेक्स्ट का एक टुकड़ा होता है, जैसे एक अक्षर या शब्द का हिस्सा। मॉडल टेक्स्ट को टोकन में तोड़कर पढ़ता है।\n\nUser: अटेंशन क्या करता है?\nBot: अटेंशन हर टोकन को पिछले टोकन में से जरूरी टोकन देखने देता है, ताकि संदर्भ समझ आए।\n\nUser: एम्बेडिंग क्या है?\nBot: एम्बेडिंग हर टोकन को संख्याओं की एक सूची बना देती है, ताकि मॉडल उसका मतलब संख्या में समझ सके।\n\nUser: लॉस क्या है?\nBot: लॉस एक संख्या है जो बताती है कि मॉडल का अनुमान सही जवाब से कितना दूर है। लॉस कम होना यानी मॉडल सीख रहा है।\n\nUser: ट्रेनिंग क्या है?\nBot: ट्रेनिंग में मॉडल को बहुत सारा टेक्स्ट दिखाया जाता है और हर बार वेट थोड़े बदले जाते हैं, ताकि लॉस कम हो।\n\nUser: वेट क्या होते हैं?\nBot: वेट मॉडल के अंदर की संख्याएँ हैं जो ट्रेनिंग में सीखी जाती हैं। मॉडल का ज्ञान इन्हीं में होता है।\n\nUser: ओवरफिटिंग क्या है?\nBot: ओवरफिटिंग तब होती है जब मॉडल ट्रेनिंग टेक्स्ट को रट लेता है और नए सवालों पर अच्छा जवाब नहीं देता।\n\nUser: लर्निंग रेट क्या है?\nBot: लर्निंग रेट बताता है कि हर कदम में वेट कितने बदलें। ज्यादा हो तो ट्रेनिंग बिगड़ सकती है, कम हो तो धीमी होती है।\n\nUser: ट्रांसफॉर्मर क्या है?\nBot: ट्रांसफॉर्मर एक मॉडल डिज़ाइन है जिसमें अटेंशन की मदद से हर टोकन बाकी टोकन को देखता है। जीपीटी इसी पर बना है।\n\nUser: सॉफ्टमैक्स क्या करता है?\nBot: सॉफ्टमैक्स संख्याओं को प्रोबेबिलिटी में बदलता है, जिनका जोड़ एक होता है। मॉडल इससे अगला टोकन चुनता है।\n\nUser: टेम्परेचर क्या है?\nBot: टेम्परेचर कम हो तो मॉडल पक्का और सुरक्षित टोकन चुनता है। ज्यादा हो तो जवाब अलग और रैंडम हो सकते हैं।\n\nUser: हैलुसिनेशन क्या है?\nBot: हैलुसिनेशन तब होता है जब मॉडल आत्मविश्वास से गलत बात बोल देता है, क्योंकि वह सिर्फ अगला टोकन अनुमान लगाता है।\n\nUser: फाइन ट्यूनिंग क्या है?\nBot: फाइन ट्यूनिंग में पहले से ट्रेन मॉडल को छोटे खास टेक्स्ट पर थोड़ा और ट्रेन किया जाता है।\n\nUser: मशीन लर्निंग क्या है?\nBot: मशीन लर्निंग में कंप्यूटर डेटा से खुद सीखता है, बिना हर बात के लिए अलग कोड लिखे।\n\nUser: न्यूरल नेटवर्क क्या है?\nBot: न्यूरल नेटवर्क संख्याओं की कई परतों वाली एक बनावट है जो डेटा से पैटर्न सीखती है।\n\nUser: पैरामीटर क्या हैं?\nBot: पैरामीटर मॉडल के वेट की संख्या हैं। जितने ज्यादा पैरामीटर, उतना ज्यादा मॉडल सीख सकता है।\n\nUser: तुम चैटजीपीटी जैसे हो?\nBot: नहीं, मैं बहुत छोटा हूँ। मैं सिर्फ सीखे हुए टेक्स्ट जैसा जवाब दे सकता हूँ, गहरी सोच नहीं।\n\nUser: क्या तुम इंटरनेट से जवाब देते हो?\nBot: नहीं, मैं बिना इंटरनेट के सीधे इस पेज में चलता हूँ।\n\nUser: तुम कैसे सीखते हो?\nBot: मैं टेक्स्ट पढ़कर अगला अक्षर अनुमान लगाना सीखता हूँ। हर गलती पर वेट थोड़े बदलते हैं।\n\nUser: क्या मैं तुम्हें ट्रेन कर सकता हूँ?\nBot: हाँ! मिनी जीपीटी पैनल में अपना टेक्स्ट या सवाल जवाब डालिए और ट्रेन दबाइए।\n\nUser: क्या तुम हिंदी बोलते हो?\nBot: हाँ, मैं हिंदी, हिंग्लिश और थोड़ी अंग्रेज़ी में जवाब देता हूँ।\n\nUser: इटाची क्या है?\nBot: इटाची इस ऐप का नाम है। यह एक एआई चैट ऐप है जिसमें मैं छोटा लोकल मॉडल हूँ।\n\nUser: पाइथन क्या है?\nBot: पाइथन एक आसान प्रोग्रामिंग भाषा है जो एआई और डेटा के काम में बहुत इस्तेमाल होती है।\n\nUser: बैकप्रॉप क्या है?\nBot: बैकप्रॉप हर वेट के लिए निकालता है कि लॉस बढ़ाने या घटाने में उसका कितना हाथ है, फिर वेट उसी हिसाब से बदलते हैं।\n\nUser: कॉन्टेक्स्ट विंडो क्या है?\nBot: कॉन्टेक्स्ट विंडो वह सीमा है कि मॉडल एक बार में कितने पिछले टोकन देख सकता है।\n\nUser: आरएजी क्या होता है?\nBot: आरएजी में पहले दस्तावेजों में से जरूरी हिस्सा ढूँढा जाता है, फिर वही जवाब बनाने के लिए मॉडल को दिया जाता है।\n\nUser: मॉडल को बेहतर कैसे बनाएँ?\nBot: ज्यादा साफ टेक्स्ट दीजिए, स्टेप्स बढ़ाइए और मॉडल का साइज़ बढ़ाइए। फिर ट्रेन दबाइए।\n\nUser: दो और दो कितने होते हैं?\nBot: दो और दो चार होते हैं।\n\nUser: भारत की राजधानी क्या है?\nBot: भारत की राजधानी नई दिल्ली है।\n\nUser: Namaste kaise ho\nBot: Main theek hoon! Aap batao, kya seekhna hai?\n\nUser: Hindi mein batao attention kya hai\nBot: अटेंशन हर टोकन को पिछले टोकन में से जरूरी टोकन देखने देता है। Attention ka matlab hai dhyan dena.\n\n";

      function setStatus(html) { $('mgStatus').innerHTML = html; }
      function updateBadge() { const b = $('drawerMgBadge'); if (b) b.textContent = cur ? (cur.model.step + ' steps') : 'New'; }
      function drawLoss() {
        const cv = $('mgChart'); if (!cv) return; const ctx = cv.getContext('2d'); const w = cv.width = Math.max(200, cv.clientWidth * 2), h = cv.height = 120; ctx.clearRect(0, 0, w, h);
        if (lossHist.length < 2) return;
        const mx = Math.max(...lossHist.map((p) => p[1])), mn = Math.min(...lossHist.map((p) => p[1])), x0 = lossHist[0][0], x1 = lossHist[lossHist.length - 1][0] || 1;
        ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--text') || '#fff'; ctx.lineWidth = 3; ctx.beginPath();
        lossHist.forEach((p, i) => { const x = (p[0] - x0) / Math.max(1, x1 - x0) * (w - 8) + 4, y = h - 8 - (p[1] - mn) / Math.max(1e-6, mx - mn) * (h - 16); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
      }
      function renderInfo() {
        const el = $('mgInfo'); if (!el) return;
        el.innerHTML = cur
          ? `Model: <b>${cur.model.nParams.toLocaleString()}</b> parameters · vocab <b>${cur.tok.vocab.length}</b> · layers ${cur.model.cfg.L} · heads ${cur.model.cfg.H} · context ${cur.model.cfg.T} tokens · trained <b>${cur.model.step}</b> steps${valLoss != null ? ' · val loss ' + valLoss.toFixed(2) : ''}${lossHist.length ? ' · train loss ' + lossHist[lossHist.length - 1][1].toFixed(2) : ''}`
          : 'Abhi koi model nahi hai. Neeche text do aur Train dabao.';
        updateBadge(); drawLoss();
      }

      async function startTrain() {
        if (training) return;
        let text = ($('mgCorpus').value || '').replace(/\r/g, '');
        if (text.length < 300) return showToast('Kam se kam 300 akshar ka text chahiye (ya Sample dabao)');
        if (text.length > MAX_CORPUS) { text = text.slice(0, MAX_CORPUS); showToast('Text ' + MAX_CORPUS + ' akshar tak kaata gaya'); }
        const preset = $('mgPreset').value, pr = PRESETS[preset], nMerges = parseInt($('mgMerges').value, 10) || 0, steps = Math.max(50, Math.min(20000, parseInt($('mgSteps').value, 10) || 1500));
        const tok = MG.buildTokenizer(text, nMerges), all = tok.encode(text);
        if (all.length < pr.T + 20) return showToast('Text tokens ke hisaab se bahut chhota hai');
        const nVal = all.length > 8000 ? Math.floor(all.length * 0.1) : 0;
        const trainData = all.slice(0, all.length - nVal), valData = nVal ? all.slice(all.length - nVal) : null;
        const cont = cur && cur.model.cfg.C === pr.C && cur.model.cfg.L === pr.L && cur.model.cfg.T === pr.T && cur.model.cfg.V === tok.vocab.length && JSON.stringify(cur.tok.vocab) === JSON.stringify(tok.vocab) && $('mgContinue').checked;
        if (!cont) { MG.seed(Date.now() & 0xffff); cur = { model: MG.makeModel({ V: tok.vocab.length, T: pr.T, C: pr.C, H: pr.H, L: pr.L }), tok, meta: { preset, nMerges, chars: text.length } }; lossHist = []; valLoss = null; }
        cur.meta.corpus = text; cur.meta.chatFmt = /(^|\n)User:[^\n]*\nBot:/.test(text);
        const model = cur.model, startStep = model.step; training = true; stopReq = false;
        $('mgTrain').style.display = 'none'; $('mgStop').style.display = '';
        renderInfo();
        let s = 0, acc = 0, accN = 0, lastUi = 0; const t0 = performance.now();
        await new Promise((resolve) => {
          function slice() {
            const ts = performance.now();
            while (s < steps && !stopReq && performance.now() - ts < 150) {
              const l = MG.trainStep(model, trainData, pr.B, MG.lrAt(s, steps, 3e-3)); s++; acc += l; accN++;
              if (s % 10 === 0 || s === steps) { lossHist.push([model.step, acc / accN]); acc = 0; accN = 0; }
              if (valData && s % 100 === 0) { try { valLoss = MG.evalLoss(model, valData, 4, 3); } catch (__e) { __itachiSilent(__e); } }
            }
            const nowT = performance.now();
            if (s < steps && !stopReq && nowT - lastUi < 400) { setTimeout(slice, 0); return; }
            lastUi = nowT;
            const el = (performance.now() - t0) / 1000, eta = s ? el / s * (steps - s) : 0;
            setStatus(`Training: <b>${s}/${steps}</b> steps · loss <b>${lossHist.length ? lossHist[lossHist.length - 1][1].toFixed(2) : '...'}</b> · ~${Math.ceil(eta)}s baaki`);
            $('mgBar').style.width = (s / steps * 100) + '%'; drawLoss();
            if (s >= steps || stopReq) resolve(); else setTimeout(slice, 0);
          }
          slice();
        });
        if (valData) { try { valLoss = MG.evalLoss(model, valData, 4, 6); } catch (__e) { __itachiSilent(__e); } }
        training = false; $('mgTrain').style.display = ''; $('mgStop').style.display = 'none';
        try { await saveModel(); } catch (e) { showToast('Model save nahi hua (storage)'); }
        renderInfo();
        setStatus(`${stopReq ? 'Roka gaya' : 'Training poori'} · ${model.step - startStep} steps. Model save ho gaya. Ab neeche Generate karo.`);
        if (valLoss != null && lossHist.length && valLoss - lossHist[lossHist.length - 1][1] > 0.8) setStatus($('mgStatus').innerHTML + '<br><span style="color:var(--text-muted);">Dhyan: val loss train se bahut zyada hai — model text ratta maar raha hai. Zyada text do.</span>');
      }

      async function runGenerate() {
        const raw = ($('mgPrompt').value || '').trim(); if (!raw) return showToast('Prompt likho');
        const useApiFb = !!($('mgApiFallback') && $('mgApiFallback').checked);
        const connectedSlots = (typeof getConnectedSlots === 'function') ? getConnectedSlots() : [];

        if (!cur) {
          if (useApiFb && connectedSlots.length && typeof callSlot === 'function') {
            $('mgOut').innerHTML = '<div style="font-size:13px;color:var(--text-sec);">Mini-GPT trained nahi hai — API fallback se jawab la rahe hain...</div>';
            try {
              const res = await callSlot(connectedSlots[0], [{ role: 'user', text: raw }], [], 'Reply clearly and concisely in Hindi/Hinglish/English matching the user.', false, true);
              $('mgOut').innerHTML = `<div style="font-size:14px;line-height:1.55;white-space:pre-wrap;word-break:break-word;">${escapeHtml(res.text || '')}</div><div style="font-size:11px;color:var(--green);margin-top:4px;">API Fallback (${escapeHtml(res.slotName || 'API')}) · Mini-GPT untrained tha</div>`;
              return;
            } catch (e) {
              return showToast('Pehle model train karo (API fallback failed)');
            }
          }
          return showToast('Pehle model train karo');
        }
        if (training) return showToast('Training chal rahi hai');
        const chat = $('mgChat').checked, prompt = chat ? 'User: ' + raw + '\nBot:' : raw;
        const t0 = performance.now();
        const r = MG.generate(cur.model, cur.tok, prompt, { temperature: parseFloat($('mgTemp').value) || 0.45, topK: parseInt($('mgTopK').value, 10) || 6, maxNew: parseInt($('mgLen').value, 10) || 160, stop: chat ? ['\nUser:', '\n\n'] : null, wantAttn: true });
        const ms = Math.round(performance.now() - t0);
        const out = (chat ? r.text.replace(/^\s+/, '') : r.text).replace(/(.{12,}?)\1{2,}/g, '$1').trim();
        $('mgOut').innerHTML = `<div style="font-size:14px;line-height:1.55;white-space:pre-wrap;word-break:break-word;">${escapeHtml(out) || '<i>(khaali)</i>'}</div><div style="font-size:11px;color:var(--text-muted);margin-top:4px;">${ms} ms · Mini-GPT Offline (akshar-akshar local)</div>`;
        if (useApiFb && connectedSlots.length && typeof callSlot === 'function') {
          const fbDiv = document.createElement('div');
          fbDiv.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(138,180,248,0.08);border:1px solid rgba(138,180,248,0.25);font-size:13.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;';
          fbDiv.innerHTML = '<span style="color:var(--text-sec);font-size:12px;">✨ Smart API Fallback jawab la raha hai...</span>';
          $('mgOut').appendChild(fbDiv);
          callSlot(connectedSlots[0], [{ role: 'user', text: raw }], [], 'Reply naturally, accurately, and concisely in the user language (Hindi/Hinglish/English).', false, true)
            .then((res) => {
              fbDiv.innerHTML = `<div style="font-size:11px;font-weight:600;color:#8ab4f8;margin-bottom:4px;">✨ Smart API Fallback (${escapeHtml(res.slotName || 'API')})</div>${escapeHtml(res.text || '')}`;
            })
            .catch(() => {
              fbDiv.remove();
            });
        }
        const mx = r.attn ? Math.max(...r.attn) : 1;
        const chips = r.promptTokens.map((t, i) => `<span style="display:inline-block;padding:1px 4px;margin:1px;border-radius:5px;font-family:var(--font-mono,monospace);font-size:11.5px;background:rgba(120,160,255,${r.attn ? (0.08 + 0.6 * r.attn[i] / mx).toFixed(2) : 0.1});">${escapeHtml(t === '\n' ? '⏎' : t === ' ' ? '␣' : t)}</span>`).join('');
        const rows = r.steps.slice(0, 15).map((s, i) => `<div style="font-family:var(--font-mono,monospace);font-size:11px;margin-top:2px;">${i + 1}. <b>${escapeHtml(s.tok === '\n' ? '⏎' : s.tok === ' ' ? '␣' : s.tok)}</b> (${Math.round(s.p * 100)}%) ← ${s.top.map((t) => escapeHtml((t.tok === '\n' ? '⏎' : t.tok === ' ' ? '␣' : t.tok)) + ' ' + Math.round(t.p * 100) + '%').join(' · ')}</div>`).join('');
        $('mgInside').innerHTML = `<div style="font-size:12px;margin-bottom:4px;"><b>1. Tokens</b> (jitna gehra rang, utna zyada attention — akhri layer, pehla agla token):</div>${chips}<div style="font-size:12px;margin:8px 0 2px;"><b>2. Har step par model ke top-5 guess</b> (chuna hua bold; probability % mein):</div>${rows}`;
      }

      window.openMiniGpt = async function () {
        try { closeDrawer(); } catch (__e) { __itachiSilent(__e); }
        $('mgSheet').classList.add('open');
        if (!cur && !training) await ensureModel();
        if (cur && !training && !$('mgCorpus').value.trim() && cur.meta.corpus) $('mgCorpus').value = cur.meta.corpus;
        renderInfo();
        if (cur && !training && !$('mgStatus').textContent) setStatus(cur.meta.builtin ? 'Built-in model taiyaar hai (pehle se train). Seedha Generate kar sakte ho, ya apna text dekar train karo.' : 'Saved model load ho gaya.');
      };
      $('closeMgSheet').addEventListener('click', () => $('mgSheet').classList.remove('open'));
      $('mgSheet').addEventListener('click', (e) => { if (e.target.id === 'mgSheet') e.target.classList.remove('open'); });
      if ($('mgPreset')) $('mgPreset').innerHTML = Object.keys(PRESETS).map((k) => `<option value="${k}"${k === 'small' ? ' selected' : ''}>${PRESETS[k].label}</option>`).join('');
      $('mgSample').addEventListener('click', () => { $('mgCorpus').value = SAMPLE; $('mgSteps').value = 3000; $('mgChat').checked = true; showToast('Sample text laga diya'); });
      const RICH_SAMPLE = [
        "User: Hello\nBot: Namaste! Main Itachi Mini-GPT hoon. Kaise madad karoon?",
        "User: Hi\nBot: Hi! Bolo kya puchna hai?",
        "User: Tum kaun ho?\nBot: Main Itachi AI ka chhota offline Mini-GPT model hoon jo isi browser mein train hota hai.",
        "User: Kaise ho?\nBot: Main bilkul theek hoon! Aap kaise hain?",
        "User: GPT kaise kaam karta hai?\nBot: GPT text ko tokens mein todta hai, self-attention se context samajhta hai aur agla sabse sahi token guess karta hai.",
        "User: Loss kya hota hai?\nBot: Loss batata hai ki model ke guess mein kitni galti hai. Training ke saath loss kam hota hai.",
        "User: Attention kya hai?\nBot: Self-attention model ko pichhle zaroori shabdon par dhyan dene mein madad karta hai.",
        "User: BPE kya hota hai?\nBot: Byte Pair Encoding baar-baar aane wale aksharon ko jodkar naye tokens banata hai.",
        "User: Temperature kya karta hai?\nBot: Kam temperature par jawab seedha aur safe hota hai, zyada par creative hota hai.",
        "User: Chemistry mein modern periodic law kya hai?\nBot: Henry Moseley ke anusar tatvon ke gun unke parmanu kramank (atomic number) ke aavarti phalan hote hain.",
        "User: Valency kya hoti hai?\nBot: Kisi tatva ki sanyojakta uske bahari kosh ke electrons par nirbhar karti hai jo bond banate hain.",
        "User: Atomic radius trend kya hai?\nBot: Period mein left se right jaane par atomic radius ghatti hai aur group mein upar se neeche badhti hai.",
        "User: Python kya hai?\nBot: Python ek simple aur powerful programming language hai jo AI, web aur automation mein use hoti hai.",
        "User: HTML kya hai?\nBot: HTML web pages ka structure banane ki language hai.",
        "User: Thanks\nBot: Welcome! Kuch aur puchna ho to bolo.",
        "User: Bye\nBot: Bye! Milte hain phir."
      ].join("\n\n") + "\n\n" + SAMPLE;
      $('mgRichSampleBtn')?.addEventListener('click', () => {
        $('mgCorpus').value = RICH_SAMPLE;
        $('mgSteps').value = 3500;
        $('mgChat').checked = true;
        showToast('Rich Chat + Study data bhara (3500 steps) — ab Train dabao!');
      });
      $('mgFromKl').addEventListener('click', () => {
        const docs = (state.kb && state.kb.docs) || []; if (!docs.length) return showToast('Knowledge Lab mein koi document nahi hai');
        $('mgCorpus').value = docs.map((d) => d.text).join('\n\n').slice(0, MAX_CORPUS); $('mgChat').checked = false; showToast(docs.length + ' document liye');
      });
      $('mgTrain').addEventListener('click', startTrain);
      $('mgStop').addEventListener('click', () => { stopReq = true; });
      $('mgGen').addEventListener('click', runGenerate);
      $('mgReset').addEventListener('click', async () => { if (training) return showToast('Pehle Stop karo'); cur = null; lossHist = []; valLoss = null; try { await idbDel(); } catch (__e) { __itachiSilent(__e); } await loadBuiltin(); renderInfo(); setStatus('Apna model hata diya — built-in model wapas aa gaya.'); $('mgOut').innerHTML = ''; $('mgInside').innerHTML = ''; });
      window.itachiMiniGpt = {
        MG,
        get current() { return cur; },
        startTrain,
        runGenerate,
        chatReply: async function(promptText) {
          const t = String(promptText || '').trim();
          if (/\b(crack|brute|vault|password|pin|100000|1000000|hack|audit|sandbox)\b/i.test(t)) {
            if (window.__itachiV43Pending && typeof window.runCustomSandboxCode === 'function') {
              return 'Mini GPT V114 Security Mode: Main local HTML vault ke liye Turbo Numeric (0-1,000,000) + Direct WebCrypto + Maze Solver chala sakta hoon. Chat mein HTML file bhej kar "haan, andar ja" dabao — ab bina external API key ke bhi Mini GPT V114 khud password crack karega!';
            }
            return 'Mini GPT V114 Security Mode ready hai! Apni HTML vault file chat mein attach karo — main Turbo Numeric Brute-Force (0 se 1,000,000), Direct SHA-256/AES-GCM crack, aur Hash Maze solver chala kar password nikaal dunga.';
          }
          return await chatReply(promptText);
        },
        ensureModel,
        version: 'V114-Security-Turbo'
      };

      // ---------- built-in pre-trained model (works with zero training) ----------
      // Lazy-loaded from assets/minigpt-weights.js only when Mini-GPT is opened/used
      async function loadBuiltin() {
        try {
          const BUILTIN = await window.__itachiLoadAsset('assets/minigpt-weights.js', '__ITACHI_MG_BUILTIN');
          if (!BUILTIN || !BUILTIN.w) return false;
          const raw = atob(BUILTIN.w), buf = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
          const f = new Float32Array(buf.buffer), model = MG.makeModel(BUILTIN.cfg); let o = 0;
          for (const k of Object.keys(model.P)) { const w = model.P[k].w; w.set(f.subarray(o, o + w.length)); o += w.length; }
          model.step = BUILTIN.steps || 0;
          cur = { model, tok: MG.makeTok(BUILTIN.vocab, BUILTIN.base, BUILTIN.merges), meta: { preset: 'small', nMerges: 0, chars: SAMPLE.length, corpus: SAMPLE, chatFmt: true, builtin: true } };
          lossHist = []; valLoss = null; return true;
        } catch (e) { __itachiSilent(e); return false; }
      }
      async function ensureModel() { if (cur) return true; if (await loadModel()) return true; return await loadBuiltin(); }

      // Used by the main chat when no API is connected
      async function chatReply(userText) {
        if (!(await ensureModel())) return { ok: false, msg: 'Mini-GPT load nahi hua' };
        if (training) return { ok: false, msg: 'Mini-GPT abhi train ho raha hai' };
        const q = String(userText || '').trim().replace(/\s+/g, ' ').slice(0, 200);
        if (!q) return { ok: false, msg: 'khaali sawal' };
        const chat = !!cur.meta.chatFmt, prompt = chat ? 'User: ' + q + '\nBot:' : q;
        const r = MG.generate(cur.model, cur.tok, prompt, { temperature: 0.25, topK: 3, maxNew: 260, stop: chat ? ['\nUser:', '\n\n'] : null });
        const text = r.text.replace(/^\s+/, '').trim();
        return { ok: !!text, text, builtin: !!cur.meta.builtin, steps: cur.model.step };
      }

      $('mgMore').addEventListener('click', () => { if (!cur || !cur.meta.corpus) return showToast('Pehle ek baar Train karo'); if (!$('mgCorpus').value.trim()) $('mgCorpus').value = cur.meta.corpus; $('mgSteps').value = 500; $('mgContinue').checked = true; startTrain(); });
      $('mgAddQA').addEventListener('click', () => {
        const q = $('mgQ').value.trim(), a = $('mgA').value.trim(); if (!q || !a) return showToast('Sawal aur jawab dono likho');
        const ta = $('mgCorpus'); if (!ta.value.trim() && cur && cur.meta.corpus) ta.value = cur.meta.corpus;
        ta.value = ta.value.replace(/\s*$/, '') + '\n\nUser: ' + q.replace(/\n/g, ' ') + '\nBot: ' + a.replace(/\n/g, ' ') + '\n\n'; $('mgQ').value = ''; $('mgA').value = ''; $('mgChat').checked = true;
        showToast('Jod diya — ab Train dabao (naya text aane se model shuru se train hoga)');
      });

      loadModel().then(() => { updateBadge(); }).catch(() => { updateBadge(); });

  })();
