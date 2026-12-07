(function () {
  'use strict';
const RE = (function () {
  const ANS = 'उत्तर:', NOK = 'मुझे नहीं पता';
  // ---------- weights layout (app के makeModel जैसा क्रम) ----------
  function names(L) { const n = ['wte', 'wpe']; for (let l = 0; l < L; l++) for (const k of 'ln1g ln1b wqkv bqkv wo bo ln2g ln2b w1 b1 w2 b2'.split(' ')) n.push('l' + l + '.' + k); return n.concat(['lnfg', 'lnfb', 'wlm']); }
  function sizes(c) { const { V, T, C, L } = c, s = { wte: V * C, wpe: T * C, lnfg: C, lnfb: C, wlm: C * V }; for (let l = 0; l < L; l++) { const p = 'l' + l + '.'; Object.assign(s, { [p + 'ln1g']: C, [p + 'ln1b']: C, [p + 'wqkv']: 3 * C * C, [p + 'bqkv']: 3 * C, [p + 'wo']: C * C, [p + 'bo']: C, [p + 'ln2g']: C, [p + 'ln2b']: C, [p + 'w1']: 4 * C * C, [p + 'b1']: 4 * C, [p + 'w2']: 4 * C * C, [p + 'b2']: C }); } return s; }
  function build(cfg, flat) { const sz = sizes(cfg), P = {}; let o = 0; for (const k of names(cfg.L)) { P[k] = { w: flat.subarray(o, o + sz[k]) }; o += sz[k]; } if (o !== flat.length) throw new Error('weights size mismatch ' + o + ' vs ' + flat.length); return { cfg, P, nParams: o }; }
  // ---------- KV-cache inference (हर नए token पर सिर्फ़ एक token की गणना) ----------
  function vm(a, w, b, K, M) { const o = new Float32Array(M); if (b) o.set(b); for (let k = 0; k < K; k++) { const x = a[k]; if (x === 0) continue; const r = k * M; for (let m = 0; m < M; m++) o[m] += x * w[r + m]; } return o; }
  function ln(x, g, b) { const C = x.length; let mu = 0; for (let i = 0; i < C; i++) mu += x[i]; mu /= C; let v = 0; for (let i = 0; i < C; i++) { const d = x[i] - mu; v += d * d; } v /= C; const r = 1 / Math.sqrt(v + 1e-5), o = new Float32Array(C); for (let i = 0; i < C; i++) o[i] = (x[i] - mu) * r * g[i] + b[i]; return o; }
  const GK = Math.sqrt(2 / Math.PI); const gl = (v) => 0.5 * v * (1 + Math.tanh(GK * (v + 0.044715 * v * v * v)));
  function newCache(m) { const { C, L, T } = m.cfg; return { n: 0, K: Array.from({ length: L }, () => new Float32Array(T * C)), V: Array.from({ length: L }, () => new Float32Array(T * C)) }; }
  function step(m, cache, tok, wantLogits) {
    const { V, C, H, L, T } = m.cfg, P = m.P, hs = C / H, sc = 1 / Math.sqrt(hs), t = cache.n;
    if (t >= T) throw new Error('context full');
    const x = new Float32Array(C); for (let c = 0; c < C; c++) x[c] = P.wte.w[tok * C + c] + P.wpe.w[t * C + c];
    for (let l = 0; l < L; l++) {
      const w = (k) => P['l' + l + '.' + k].w;
      const q = vm(ln(x, w('ln1g'), w('ln1b')), w('wqkv'), w('bqkv'), C, 3 * C), Kc = cache.K[l], Vc = cache.V[l];
      Kc.set(q.subarray(C, 2 * C), t * C); Vc.set(q.subarray(2 * C, 3 * C), t * C);
      const ao = new Float32Array(C), att = new Float32Array(t + 1);
      for (let h = 0; h < H; h++) {
        let mx = -1e30;
        for (let s = 0; s <= t; s++) { let d = 0; for (let i = 0; i < hs; i++) d += q[h * hs + i] * Kc[s * C + h * hs + i]; d *= sc; att[s] = d; if (d > mx) mx = d; }
        let sum = 0; for (let s = 0; s <= t; s++) { att[s] = Math.exp(att[s] - mx); sum += att[s]; }
        for (let s = 0; s <= t; s++) { const a = att[s] / sum; for (let i = 0; i < hs; i++) ao[h * hs + i] += a * Vc[s * C + h * hs + i]; }
      }
      const pr = vm(ao, w('wo'), w('bo'), C, C); for (let i = 0; i < C; i++) x[i] += pr[i];
      const f = vm(ln(x, w('ln2g'), w('ln2b')), w('w1'), w('b1'), C, 4 * C); for (let i = 0; i < f.length; i++) f[i] = gl(f[i]);
      const mo = vm(f, w('w2'), w('b2'), 4 * C, C); for (let i = 0; i < C; i++) x[i] += mo[i];
    }
    cache.n++;
    return wantLogits ? vm(ln(x, P.lnfg.w, P.lnfb.w), P.wlm.w, null, C, V) : null;
  }
  function gen(m, tok, prompt, o) {
    o = o || {}; const T = m.cfg.T, reqNew = o.maxNew || 160;
    let ids = tok.encode(prompt); if (!ids.length) ids = [0];
    const minGen = Math.min(48, Math.max(16, Math.floor(T / 4)));
    if (ids.length > T - minGen) ids = ids.slice(-(T - minGen));
    const maxNew = Math.min(reqNew, Math.max(1, T - ids.length));
    const c = newCache(m); let lg; for (let i = 0; i < ids.length; i++) lg = step(m, c, ids[i], i === ids.length - 1);
    const out = [], probs = []; let text = '';
    for (let i = 0; i < maxNew; i++) {
      let bi = 0, mx = -1e30; for (let v = 0; v < lg.length; v++) if (lg[v] > mx) { mx = lg[v]; bi = v; }
      let s = 0; for (let v = 0; v < lg.length; v++) s += Math.exp(lg[v] - mx);
      probs.push(1 / s); out.push(bi); text = tok.decode(out);
      const k = text.indexOf(ANS); if ((k >= 0 && text.indexOf('\n', k) >= 0) || text.indexOf('\n\n') >= 0) break;
      if (c.n >= T) break; lg = step(m, c, bi, true);
    }
    // भरोसा = उत्तर वाले tokens की औसत संभावना
    let a0 = out.length; for (let i = 0; i < out.length; i++) if (tok.decode(out.slice(0, i + 1)).includes(ANS)) { a0 = i + 1; break; }
    const ap = probs.slice(a0).filter((_, j) => tok.decode([out[a0 + j]]) !== '\n'); const conf = ap.length ? ap.reduce((x, y) => x + y, 0) / ap.length : 0;
    return { text: text.split('\n\n')[0], conf, nTok: out.length };
  }
  // ---------- parse / score ----------
  function parse(text) { const i = text.indexOf(ANS); const mt = text.match(/सोच:\s*([^\n]*)/); return { think: mt ? mt[1].trim() : '', ans: i >= 0 ? text.slice(i + ANS.length).split('\n')[0].trim() : '' }; }
  const norm = (t) => t.replace(/।/g, '').split(/\s+/).filter(Boolean).join(' ').trim();
  function score(pred, gold) { const i = pred.lastIndexOf(ANS); return i >= 0 && norm(pred.slice(i + ANS.length)) === norm(gold); }
  // ---------- Step 4: Independent Calculator & Rule Verifier (prompt से सीधे गणना) ----------
  function safeEvalExpr(expr) {
    const clean = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '').trim();
    if (!clean || clean.length > 80 || !/^[0-9+\-*/().\s]+$/.test(clean) || !/[+\-*/]/.test(clean)) return null;
    try {
      const s = clean.replace(/\s+/g, '');
      let pos = 0;
      const parseE = () => {
        let v = parseT();
        while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
          const op = s[pos++]; const r = parseT(); v = op === '+' ? v + r : v - r;
        }
        return v;
      };
      const parseT = () => {
        let v = parseU();
        while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
          const op = s[pos++]; const r = parseU();
          if (op === '/' && r === 0) throw new Error('div0');
          v = op === '*' ? v * r : v / r;
        }
        return v;
      };
      const parseU = () => {
        if (s[pos] === '+') { pos++; return parseU(); }
        if (s[pos] === '-') { pos++; return -parseU(); }
        if (s[pos] === '(') {
          pos++; const v = parseE();
          if (s[pos] !== ')') throw new Error('paren');
          pos++; return v;
        }
        const st = pos; let dot = false;
        while (pos < s.length && ((s[pos] >= '0' && s[pos] <= '9') || (s[pos] === '.' && !dot))) {
          if (s[pos] === '.') dot = true;
          pos++;
        }
        if (pos === st) throw new Error('num');
        return parseFloat(s.slice(st, pos));
      };
      const v = parseE();
      if (pos !== s.length || typeof v !== 'number' || !isFinite(v)) return null;
      return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(4)));
    } catch (e) { return null; }
  }
  function solveMath(prompt) {
    const p = String(prompt || '').trim();
    // 1. Self-reflection: सवाल: a+b-c। किसी ने हल किया: उत्तर shown।
    let m = p.match(/सवाल:\s*([0-9+\-×*÷/()\s]+)[।.]\s*किसी ने हल किया:\s*उत्तर\s*(-?\d+)/);
    if (m) {
      const val = safeEvalExpr(m[1]);
      if (val !== null) return { ans: val === m[2] ? 'सही' : val, think: m[1].trim() + ' = ' + val + ' (दावा: ' + m[2] + ')', kind: 'reflect' };
    }
    // 2. Deep 4-step word problem
    m = p.match(/के पास\s+(\d+)\s+\S+\s+हैं।\s*उसे\s+(\d+)\s+और मिले।\s*फिर\s+(\d+)\s+(घटाए|और जोड़े)।\s*अंत में संख्या\s+(\d+)\s+गुना/);
    if (m) {
      const a = +m[1], b = +m[2], c = +m[3], d = +m[5], x = a + b, y = m[4] === 'घटाए' ? x - c : x + c, z = y * d;
      return { ans: String(z), think: a + '+' + b + '=' + x + '; ' + x + (m[4] === 'घटाए' ? '-' : '+') + c + '=' + y + '; ' + y + '×' + d + '=' + z, kind: 'deep' };
    }
    // 3. Multi-step shopping
    m = p.match(/ने\s+(\d+)\s+\S+\s+खरीदे।\s*हर एक की कीमत\s+(\d+)\s+रुपये थी।\s*उसने\s+(\d+)\s+रुपये दिए/);
    if (m) {
      const q = +m[1], pr = +m[2], given = +m[3], cost = q * pr, ret = given - cost;
      return { ans: String(ret), think: q + '×' + pr + '=' + cost + '; ' + given + '-' + cost + '=' + ret, kind: 'multi' };
    }
    // 4. Sequential ops (solve)
    m = p.match(/संख्या\s+(\d+)\s+है।\s*([^।]+)।\s*अंत में क्या मिला/);
    if (m) {
      let cur = +m[1]; const steps = [];
      for (const part of m[2].split(/,\s*फिर\s*/)) {
        const t = part.trim(); let mm2;
        if ((mm2 = t.match(/(\d+)\s*जोड़ो/))) cur += +mm2[1];
        else if ((mm2 = t.match(/(\d+)\s*घटाओ/))) cur -= +mm2[1];
        else if (t.includes('दोगुना')) cur *= 2;
        else if (t.includes('तिगुना')) cur *= 3;
        else if (t.includes('आधा')) cur = Math.floor(cur / 2);
        else return null;
        steps.push(String(cur));
      }
      if (steps.length) return { ans: String(cur), think: steps.join(' → '), kind: 'solve' };
    }
    // 5. Context age comparison
    m = p.match(/(\S+)\s+की उम्र\s+(\d+)\s+साल है और\s+(\S+)\s+की\s+(\d+)\s+साल[।.]\s*.*बड़ा कौन/);
    if (m) {
      const a = m[1], x = +m[2], b = m[3], y = +m[4];
      return { ans: x > y ? a : b, think: x + ' बनाम ' + y, kind: 'context' };
    }
    // 6. Critic evidence check
    m = p.match(/कुल\s+(\d+)\s+मामलों में से\s+(\d+)\s+जाँचे गए.*क्या सबूत पर्याप्त है/);
    if (m) {
      const tot = +m[1], k = +m[2];
      return { ans: k === tot ? 'हाँ' : 'नहीं', think: 'जाँचे ' + k + ', कुल ' + tot, kind: 'critic' };
    }
    // 7. Planning topological sort
    m = p.match(/काम:\s*([^।]+)।\s*नियम:\s*([\s\S]+?)\s*सही क्रम बताओ/);
    if (m) {
      const nodes = m[1].split(/,\s*/).map((s) => s.trim()).filter(Boolean);
      const edges = new Map(nodes.map((x) => [x, []])), indeg = new Map(nodes.map((x) => [x, 0]));
      let r1; const re1 = /'([^']+)'\s*पहले,\s*फिर\s*'([^']+)'/g, re2 = /'([^']+)'\s*से पहले\s*'([^']+)'\s*ज़रूरी/g;
      while ((r1 = re1.exec(m[2]))) if (edges.has(r1[1]) && indeg.has(r1[2])) { edges.get(r1[1]).push(r1[2]); indeg.set(r1[2], indeg.get(r1[2]) + 1); }
      while ((r1 = re2.exec(m[2]))) if (edges.has(r1[2]) && indeg.has(r1[1])) { edges.get(r1[2]).push(r1[1]); indeg.set(r1[1], indeg.get(r1[1]) + 1); }
      const q = nodes.filter((x) => indeg.get(x) === 0), ord = [];
      while (q.length) { const u = q.shift(); ord.push(u); for (const v of edges.get(u) || []) { indeg.set(v, indeg.get(v) - 1); if (indeg.get(v) === 0) q.push(v); } }
      if (ord.length === nodes.length) return { ans: ord.join(' → '), think: 'निर्भरता क्रम: ' + ord.join(' < '), kind: 'plan' };
    }
    // 8. Natural Hindi arithmetic or direct expression (e.g. "12 और 15 कितने होते हैं?", "45 * 8")
    if ((m = p.match(/(-?\d+(?:\.\d+)?)\s*(?:और|जमा|प्लस|aur|plus|jama)\s*(-?\d+(?:\.\d+)?)\s*(?:कितने|क्या|जोड़|kitn[ae]|hote|jod)/i))) {
      const v = safeEvalExpr(m[1] + '+' + m[2]); if (v !== null) return { ans: v, think: m[1] + '+' + m[2] + '=' + v, kind: 'calc' };
    }
    if ((m = p.match(/(-?\d+(?:\.\d+)?)\s*(?:में से|से|mein se|me se|se)\s*(-?\d+(?:\.\d+)?)\s*(?:घटाओ|घटाने|कम|ghata|kam\b)/i))) {
      const v = safeEvalExpr(m[1] + '-' + m[2]); if (v !== null) return { ans: v, think: m[1] + '-' + m[2] + '=' + v, kind: 'calc' };
    }
    if ((m = p.match(/(-?\d+(?:\.\d+)?)\s*(?:गुना|गुणा|×|guna\b)\s*(-?\d+(?:\.\d+)?)/i))) {
      const v = safeEvalExpr(m[1] + '*' + m[2]); if (v !== null) return { ans: v, think: m[1] + '×' + m[2] + '=' + v, kind: 'calc' };
    }
    if ((m = p.match(/(-?\d+(?:\.\d+)?)\s*(?:भाग|÷)\s*(-?\d+(?:\.\d+)?)/))) {
      const v = safeEvalExpr(m[1] + '/' + m[2]); if (v !== null) return { ans: v, think: m[1] + '÷' + m[2] + '=' + v, kind: 'calc' };
    }
    const stripped = p.replace(/^प्रश्न:\s*/, '').replace(/\nसोच:[\s\S]*$/, '').replace(/[?=।]/g, '').trim();
    if (/^[0-9+\-×*÷/().\s]+$/.test(stripped) && /[+\-×*÷/]/.test(stripped)) {
      const v = safeEvalExpr(stripped);
      if (v !== null) return { ans: v, think: stripped + ' = ' + v, kind: 'calc' };
    }
    return null;
  }
  // ---------- verifier: स्वतंत्र कैलकुलेटर + model के चरणों की जाँच + memory से मिलान ----------
  function verify(prompt, r, opts) {
    let { think, ans } = r; const notes = [];
    const indep = solveMath(prompt);
    if (indep) {
      if (norm(ans) !== norm(indep.ans)) {
        notes.push('स्वतंत्र कैलकुलेटर (' + indep.kind + ') से जाँच व सुधार → ' + indep.ans);
        ans = indep.ans;
      } else {
        notes.push('स्वतंत्र कैलकुलेटर (' + indep.kind + ') से पुष्टि ✓');
      }
      return { ans, notes, changed: ans !== r.ans, calcThink: indep.think };
    }
    const re = /(\d+)\s*([+\-×])\s*(\d+)\s*=\s*(\d+)/g; let m, steps = []; while ((m = re.exec(think))) steps.push([+m[1], m[2], +m[3], +m[4]]);
    if (steps.length) {
      const fix = new Map(); let last = null, bad = false;
      for (const [a, op, b, res] of steps) {
        const x = fix.has(a) ? fix.get(a) : a, y = fix.has(b) ? fix.get(b) : b, val = op === '+' ? x + y : op === '-' ? x - y : x * y;
        if (val !== res) { bad = true; fix.set(res, val); } last = val;
      }
      if (bad) notes.push('चरणों में गणित की गलती मिली; सुधारकर दोबारा जोड़ा');
      const claimed = (prompt.match(/किसी ने हल किया: उत्तर (-?\d+)/) || [])[1];
      if (claimed !== undefined) { const f = String(last) === claimed ? 'सही' : String(last); if (f !== ans) { notes.push('दावा किए गए उत्तर की चरणों से जाँच → ' + f); ans = f; } }
      else if (/^-?\d+$/.test(ans) && String(last) !== ans) { notes.push('उत्तर चरणों से मेल नहीं खाता → ' + last); ans = String(last); }
    }
    const mm = prompt.match(/मेमोरी:\s*([\s\S]*?)।\s*सवाल:\s*([\s\S]*)$/);
    const strictMem = opts && typeof opts.strictMemory === 'boolean' ? opts.strictMemory : (mm ? isFactLookup(mm[2]) : false);
    if (mm && strictMem && ans !== NOK) {
      const mem = mm[1], who = (mm[2].match(/^\s*(\S+)\s+(?:का|की|के)\s/) || [])[1];
      const segs = who ? mem.split(/;\s*/).filter((x) => x.includes(who + ' का') || x.includes(who + ' की') || x.includes(who + ' के')) : [];
      if (!mem.includes(ans)) { notes.push('उत्तर मेमोरी में नहीं मिला → अनिश्चित'); ans = NOK; }
      else if (who && !segs.length) { notes.push('"' + who + '" के बारे में मेमोरी में कुछ नहीं → अनिश्चित'); ans = NOK; }
      else if (who && !segs.some((x) => x.includes(ans))) { notes.push('उत्तर किसी और की मेमोरी से लिया गया → अनिश्चित'); ans = NOK; }
    }
    return { ans, notes, changed: ans !== r.ans };
  }
  // ---------- Step 3: Hybrid Memory Retrieval (char-gram TF-IDF + word TF-IDF + entity/self match + recency) ----------
  const STOP = new Set('का की के है हैं क्या कौन सा सी कितना कितने कितनी कहाँ कब कैसे क्यों में से को ने पर और था थे थी यह वह ये वे एक भी तो ही नहीं बताओ बताइए कृपया बारे लिए पास करना चाहिए होगा होगी is am are the a an of in on to for what where who'.split(' '));
  const SELF_RE = /^(?:मैं|मुझे|मेरा|मेरी|मेरे|मुझको|हमारा|हमारी|हमारे|my|me|i)$/i;
  const ALIAS = { रहता: 'शहर', रहती: 'शहर', रहते: 'शहर', निवास: 'शहर', घर: 'शहर', पसंद: 'पसंदीदा', गिफ्ट: 'पसंदीदा', चलाता: 'मोबाइल', चलाती: 'मोबाइल', फ़ोन: 'मोबाइल', फोन: 'मोबाइल', काम: 'पेशा', नौकरी: 'पेशा' };
  function tokens(s) {
    return String(s || '').toLowerCase().replace(/[।,.?!:;'"()\-]/g, ' ').split(/\s+/)
      .filter((x) => x && !STOP.has(x))
      .map((x) => (SELF_RE.test(x) ? '__self__' : (ALIAS[x] || x)));
  }
  function wordBag(s) { const o = new Map(); for (const w of tokens(s)) o.set(w, (o.get(w) || 0) + 1); return o; }
  function grams(s) { const w = tokens(s).filter((x) => x !== '__self__'); const t = ' ' + w.join(' ') + ' ', o = new Map(); for (const n of [2, 3]) for (let i = 0; i + n <= t.length; i++) { const g = t.substr(i, n); o.set(g, (o.get(g) || 0) + 1); } return o; }
  function tfidfCos(docs, qBag) {
    if (!qBag.size || !docs.length) return docs.map(() => 0);
    const df = new Map(); for (const d of docs) for (const g of d.keys()) df.set(g, (df.get(g) || 0) + 1);
    const idf = (g) => Math.log((docs.length + 1) / ((df.get(g) || 0) + 1)) + 1;
    const vec = (d) => { const v = new Map(); let n = 0; for (const [g, c] of d) { const x = (1 + Math.log(c)) * idf(g); v.set(g, x); n += x * x; } return { v, n: Math.sqrt(n) || 1 }; };
    const qv = vec(qBag);
    return docs.map((d) => { const dv = vec(d); let dot = 0; for (const [g, x] of qv.v) if (dv.v.has(g)) dot += x * dv.v.get(g); return dot / (qv.n * dv.n); });
  }
  function isFactLookup(q) {
    const t = String(q || '').trim();
    return /(?:का|की|के)\s+.+\s+(?:क्या|कौन(?:\s*सा|\s*सी)?|कहाँ|कितना|कितनी|कितने)\s+(?:है|हैं)\s*[?？]?\s*$/.test(t) ||
      /(?:कहाँ\s+रहता|कहाँ\s+रहती|कहाँ\s+रहते|क्या\s+पसंद|उम्र\s+क्या|नाम\s+क्या)\s*(?:है|हैं|हूँ)?\s*[?？]?\s*$/.test(t);
  }
  function retrieve(query, mems, k, minScore) {
    k = k || 4; minScore = minScore == null ? 0.20 : minScore;
    const cleanMems = (mems || []).map((m) => String(m || '').trim()).filter(Boolean);
    if (!cleanMems.length) return [];
    const qToks = tokens(query); if (!qToks.length) return [];
    const cScores = tfidfCos(cleanMems.map(grams), grams(query));
    const wScores = tfidfCos(cleanMems.map(wordBag), wordBag(query));
    const qSet = [...new Set(qToks)];
    return cleanMems.map((text, i) => {
      const mToks = tokens(text), mLow = text.toLowerCase();
      let hits = 0;
      for (const qt of qSet) {
        if (mToks.includes(qt) || (qt !== '__self__' && qt.length >= 2 && mLow.includes(qt))) hits++;
      }
      const ent = hits / qSet.length;
      const subj = mToks[0] || '';
      const subjHit = subj && subj !== '__self__' && qSet.includes(subj) ? 0.22 : (subj === '__self__' && qSet.includes('__self__') && hits >= 2 ? 0.18 : 0);
      const recency = 0.02 * (1 - i / Math.max(1, cleanMems.length));
      const score = hits === 0 && cScores[i] < 0.15 ? 0 : Math.min(1, 0.40 * cScores[i] + 0.30 * wScores[i] + 0.20 * ent + subjHit + recency);
      return { text, score };
    }).filter((x) => x.score >= minScore).sort((a, b) => b.score - a.score).slice(0, k);
  }
  // ---------- सुधार से सीखना: नई बात memory में, उसी विषय की पुरानी बात हटती है ----------
  function parseCorrection(text) { const m = text.trim().match(/^(?:नहीं|नही|गलत|ग़लत|nahi|nahin)\s*[,।:!-]*\s*(.{6,})$/i); if (!m) return null; const fact = m[1].replace(/[।.\s]+$/, ''); const k = fact.match(/^(\S+\s+(?:का|की|के)\s+\S+|मेरा\s+\S+|मेरी\s+\S+|मेरे\s+\S+)/); if (!k || !/(है|हैं)$/.test(fact)) return null; return { fact, key: k[1] }; }
  function applyCorrection(mems, c) { const out = c.key ? mems.filter((x) => !x.startsWith(c.key)) : mems.slice(); out.unshift(c.fact); return out.slice(0, 25); }
  const GREET_RE = /^\s*(hello|hi|hey|hlo|namaste|namaskar|नमस्ते|नमस्कार|हेलो|हैलो|हाय)[\s!.?।]*$/i;
  const GREETS = ['नमस्ते! कैसे हैं आप? बताइए, क्या करना है?', 'नमस्ते! आज क्या सोच रहे हैं?', 'हेलो! मैं सुन रहा हूँ, कहिए।', 'नमस्कार! कोई सवाल, हिसाब या योजना हो तो बताइए।'];
  return { ANS, NOK, names, sizes, build, newCache, step, gen, parse, score, norm, solveMath, verify, retrieve, isFactLookup, parseCorrection, applyCorrection, GREET_RE, GREETS };
})();


const getEvalData = () => window.__itachiLoadAsset('assets/re-eval.js', '__ITACHI_RE_EVAL');
const getPyData = () => window.__itachiLoadAsset('assets/re-py.js', '__ITACHI_RE_PY');
const $ = (id) => document.getElementById(id), tick = () => new Promise((r) => setTimeout(r, 0));
const toast = (m) => { try { showToast(m); } catch (e) { alert(m); } };
const dec = (b) => new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const S = { model: null, tok: null, meta: null, stop: false, busy: false };
const MGx = window.itachiMiniGpt && window.itachiMiniGpt.MG;
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('itachi_re_v1', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function idbPut(v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').put(v, 'model'); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbGet() { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction('m').objectStore('m').get('model'); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); }
function setModel(meta, buf) { S.model = RE.build(meta.cfg, new Float32Array(buf)); S.tok = MGx.makeTok(meta.vocab, meta.base, meta.merges); S.meta = meta; info(); }
function info() {
  const el = $('reInfo'); if (!el) return;
  el.innerHTML = S.model ? `Model taiyaar: <b>${S.model.nParams.toLocaleString()}</b> parameters · vocab ${S.meta.cfg.V} · layers ${S.meta.cfg.L} · heads ${S.meta.cfg.H} · context ${S.meta.cfg.T} · trained ${S.meta.steps} steps. ${(S.meta.steps || 0) >= 500 ? 'Main chat mein (jab API na ho) yahi model + memory + verifier chalega.' : 'Training 500 steps se kam hai, isliye main chat ise use nahi karega.'}`
    : 'Abhi koi trained model load nahi hai. Neeche step 1 se Colab par train karo, phir step 2 mein import karo. Tab tak chat mein purana Mini-GPT chalega (greeting ke liye natural jawab ke saath).';
}
async function ask(q) {
  const t0 = performance.now(), mems = ensureMemories(), tr = {};
  const corr = RE.parseCorrection(q);
  if (corr) { const nm = RE.applyCorrection(mems, corr); mems.length = 0; nm.forEach((x) => mems.push(x)); try { saveState(); renderMemoryListUI(); } catch (__e) { __itachiSilent(__e); } return { text: 'ठीक है, सुधार लिया: ' + corr.fact + '। आगे से यही मानूँगा।', tr: { correction: corr, memMode: 'correction' } }; }
  const isGreet = RE.GREET_RE.test(q);
  const lookup = !isGreet && RE.isFactLookup(q);
  const hits = isGreet ? [] : RE.retrieve(q, mems, lookup ? 4 : 3, lookup ? 0.18 : 0.22);
  tr.hits = hits;
  let prompt;
  if (lookup) {
    tr.memMode = 'fact-lookup';
    if (!hits.length) { tr.note = 'मेमोरी में कुछ मिला नहीं → model बुलाए बिना अनिश्चित'; return { text: 'उत्तर: ' + RE.NOK, tr }; }
    prompt = 'प्रश्न: मेमोरी: ' + hits.map((h) => h.text.replace(/[।\s]+$/, '')).join('; ') + '। सवाल: ' + q.replace(/\s*[?？]?\s*$/, '?') + '\nसोच:';
  } else if (hits.length) {
    tr.memMode = 'general-chat';
    prompt = 'प्रश्न: मेमोरी: ' + hits.map((h) => h.text.replace(/[।\s]+$/, '')).join('; ') + '। सवाल: ' + q + '\nसोच:';
  } else {
    tr.memMode = 'none';
    prompt = 'प्रश्न: ' + q + '\n';
  }
  await tick(); const g = RE.gen(S.model, S.tok, prompt, { maxNew: 160 });
  const p = RE.parse((prompt.endsWith('सोच:') ? 'सोच:' : '') + g.text), v = RE.verify(prompt, p, { strictMemory: lookup });
  if (!v.ans) { v.ans = RE.NOK; v.notes.push('model ने साफ़ उत्तर नहीं लिखा → अनिश्चित'); }
  const unsure = g.conf < 0.5 && v.ans !== RE.NOK;
  Object.assign(tr, { prompt, raw: g.text, notes: v.notes, conf: g.conf, ms: Math.round(performance.now() - t0) });
  return { text: (p.think ? 'सोच: ' + p.think + '\n' : '') + 'उत्तर: ' + (unsure ? '(पक्का नहीं हूँ) ' : '') + v.ans, tr };
}
const prevChat = window.itachiMiniGpt && window.itachiMiniGpt.chatReply;
const MG_TOPIC_RE = /\b(?:gpt|tokens?|tokenizer|backprop(?:agation)?|attention|mlp|softmax|top-?k|transformer|ai)\b|\b(?:loss|weights?|layers?|model|training|temperature|parameters?)\s+(?:kya|क्या)|बैकप्रॉप|टोकन|अटेंशन|एआई|(?:लॉस|वेट|लेयर|मॉडल|ट्रेनिंग|पैरामीटर)\s+क्या/i;
const NAME_Q_RE = /(?:मेरा\s+नाम\s+(?:क्या|बताओ)|mera\s+na+m\s+(?:kya|batao)|what(?:'s|\s+is)\s+my\s+name)/i;
const PARAM_Q_RE = /(?=.*(?:param|पैरामीटर))(?=.*(?:kitn|कितन|how\s+many|million|मिलियन|\d\s?m\b))/i;
const OTHER_AI_RE = /gpt|gemini|llama|claude|mistral|deepseek/i;
const WHO_Q_RE = /^\s*(?:(?:tum|aap)\s+kaun\s+(?:ho|hain)|(?:tumhara|aapka)\s+na+m\s+kya\s+hai|(?:तुम|आप)\s+कौन\s+(?:हो|हैं)|(?:तुम्हारा|आपका)\s+नाम\s+क्या\s+है|who\s+are\s+you|what(?:'s|\s+is)\s+your\s+name)[\s?!.।]*$/i;
const HOWRU_RE = /^\s*(?:(?:aap\s+)?kaise\s+(?:ho|hain)|(?:आप\s+)?कैसे\s+(?:हो|हैं)|how\s+are\s+you)[\s?!.।]*$/i;
function engineStatus() {
  if (!S.model) return 'अभी कोई trained local model लोड नहीं है। नया Colab code लगभग **10M parameters** (vocab 4096 पर 10,101,760) का model train करता है। Train करके **10M Reasoning Engine** में import करें।';
  return 'लोड किया हुआ local model: **' + S.model.nParams.toLocaleString() + ' parameters**, ' + (S.meta.steps || 0) + ' training steps।' + ((S.meta.steps || 0) >= 500 ? '' : ' Training बहुत कम है, इसलिए chat इसे use नहीं करता।');
}
if (window.itachiMiniGpt) window.itachiMiniGpt.chatReply = async function (q) {
  q = String(q || '').trim();
  // 0. App ke apne baare mein sawal: model ke andaze par nahi, asli haalat se
  const say = (text) => ({ ok: true, text, builtin: false });
  if (PARAM_Q_RE.test(q) && !OTHER_AI_RE.test(q)) return say(engineStatus());
  if (WHO_Q_RE.test(q)) return say('मैं Itachi हूँ, इस app का assistant।');
  if (HOWRU_RE.test(q)) return say('मैं ठीक हूँ, शुक्रिया! आप बताइए, क्या करना है?');
  if (NAME_Q_RE.test(q)) return say('आपका नाम **' + ((typeof state !== 'undefined' && state.userName) || 'Pratyush') + '** है। (आप इसे Settings में बदल सकते हैं।)');
  // RAG: documents mein pakka match ho to wahi dikhao (greeting, hisaab, memory wale sawal chhodkar)
  if (window.itachiRag && !RE.GREET_RE.test(q) && !RE.parseCorrection(q) && !RE.solveMath(q) && !(RE.isFactLookup(q) && RE.retrieve(q, ensureMemories(), 1, 0.25).length)) {
    try { const d = await window.itachiRag.answer(q); if (d) return say(d); } catch (__e) { __itachiSilent(__e); }
  }
  // 1. If a trained Reasoning Engine is loaded, use it
  if (S.model && S.meta && (S.meta.steps || 0) >= 500) { try { const r = await ask(q.slice(0, 600)); return { ok: true, text: r.text, builtin: false }; } catch (__e) { __itachiSilent(__e); } }  // 5 step wala placeholder model chat ko ghere nahi
  // 2. Correction learning even in 0-API mode
  const corr = RE.parseCorrection(q);
  if (corr) {
    const mems = ensureMemories(), nm = RE.applyCorrection(mems, corr);
    mems.length = 0; nm.forEach((x) => mems.push(x));
    try { saveState(); renderMemoryListUI(); } catch (__e) { __itachiSilent(__e); }
    return { ok: true, text: 'ठीक है, सुधार लिया: ' + corr.fact + '। आगे से यही मानूँगा।', builtin: false };
  }
  // 4. Independent calculator (Step 4) works even with 0 API & 0 weights!
  const calc = RE.solveMath(q);
  if (calc) {
    return { ok: true, text: 'सोच: ' + calc.think + '\nउत्तर: ' + calc.ans, builtin: false };
  }
  // 5. Saved memory lookup (Step 3) works even with 0 API!
  const mems = ensureMemories();
  const hits = RE.GREET_RE.test(q) ? [] : RE.retrieve(q, mems, 3, 0.25);
  if (hits.length) {
    return { ok: true, text: 'मेमोरी से मिला: ' + hits.map((h) => h.text).join('; '), builtin: false };
  }
  // 6. Greeting
  if (RE.GREET_RE.test(q)) return { ok: true, text: RE.GREETS[Math.floor(Math.random() * RE.GREETS.length)], builtin: false };
  // 7. Tiny built-in Mini-GPT only knows its own GPT/ML sample text; avoid hallucinating backprop for unrelated topics
  if (prevChat && MG_TOPIC_RE.test(q)) return prevChat(q);
  return {
    ok: true,
    text: 'इस सवाल का सही जवाब अभी ऑफ़लाइन नहीं दे सकता: "' + q.slice(0, 60) + '"\n\n**क्या करें:**\n- **API Slots** में कोई 1 Key जोड़ें (जैसे Groq या Gemini), या\n- **10M Reasoning Engine** में trained model import करें (हिसाब, योजना और memory वाले सवालों के लिए)।',
    builtin: false
  };
};
// Model na ho to bhi kaam: sudhaar, calculator, memory aur documents (andaza nahi lagata)
async function askNoModel(q) {
  if (RE.parseCorrection(q)) return ask(q);
  const out = (text, note, hits) => ({ text, tr: { note: 'Model ke bina: ' + note, hits: hits || [], memMode: hits ? 'saved memory' : 'none' } });
  if (NAME_Q_RE.test(q)) return out('आपका नाम ' + ((typeof state !== 'undefined' && state.userName) || 'Pratyush') + ' है।', 'Settings se');
  const calc = RE.solveMath(q);
  if (calc) return out('सोच: ' + calc.think + '\nउत्तर: ' + calc.ans, 'calculator/rules se');
  if (RE.GREET_RE.test(q)) return out(RE.GREETS[0], 'tay jawab');
  let hits = RE.retrieve(q, ensureMemories(), 3, 0.25);
  const who = (q.match(/^\s*(\S+)\s+(?:का|की|के)\s/) || [])[1];
  if (who && RE.isFactLookup(q)) hits = hits.filter((h) => [' का', ' की', ' के'].some((x) => h.text.includes(who + x)));
  if (hits.length) return out('मेमोरी से मिला: ' + hits.map((h) => h.text).join('; '), 'saved memory se', hits);
  const doc = window.itachiRag && await window.itachiRag.answer(q);
  if (doc) return out(doc, 'aapke documents se');
  return out('उत्तर: ' + RE.NOK, 'calculator, memory, documents mein nahi mila. Iske liye trained model chahiye.');
}
window.itachiRE = { RE, S, ask, get EVAL() { return window.__ITACHI_RE_EVAL || null; }, loadEval: getEvalData };
function copyText(t) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast('Copy ho gaya'), () => fb(t)); else fb(t); }
function fb(t) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('Copy ho gaya'); } catch (e) { toast('Copy nahi hua'); } a.remove(); }
$('reCopy1').onclick = async () => { try { const PY = await getPyData(); copyText('%%writefile hindi_reasoning_suite.py\n' + dec(PY.suite)); } catch (e) { toast('Script load fail: ' + e.message); } };
$('reCopy2').onclick = async () => { try { const PY = await getPyData(); copyText('%%writefile train_colab.py\n' + dec(PY.train)); } catch (e) { toast('Script load fail: ' + e.message); } };
$('reCopy3').onclick = () => copyText('!pip -q install datasets\n# English text (Hindi+English dono ke liye). Net/dataset na mile to Hindi-only chalega\ntry:\n    from datasets import load_dataset\n    ds = load_dataset("roneneldan/TinyStories", split="train", streaming=True)\n    with open("extra_en.txt", "w", encoding="utf-8") as f:\n        for i, r in enumerate(ds):\n            if i >= 2500: break\n            f.write(r["text"].strip().replace("\\n", " ") + "\\n\\n")\nexcept Exception as e:\n    print("English text nahi mila:", e)\n    open("extra_en.txt", "w").close()\n!python hindi_reasoning_suite.py\n!python train_colab.py --steps 8000 --extra_text extra_en.txt');
$('openReBtn').onclick = () => { $('mgSheet').classList.remove('open'); $('reSheet').classList.add('open'); info(); };
$('closeReSheet').onclick = () => $('reSheet').classList.remove('open');
$('reSheet').addEventListener('click', (e) => { if (e.target.id === 'reSheet') e.target.classList.remove('open'); });
$('reImport').onclick = async () => {
  const fs = [...$('reFiles').files], jf = fs.find((f) => /\.json$/i.test(f.name)), bf = fs.find((f) => /\.bin$/i.test(f.name));
  if (!jf || !bf) return toast('itachi_5m.bin aur itachi_5m.json dono chuno');
  try { const meta = JSON.parse(await jf.text()), buf = await bf.arrayBuffer(); if (buf.byteLength !== meta.nParams * 4) throw new Error('bin ka size json se match nahi karta'); setModel(meta, buf); await idbPut({ meta, buf }); toast('Model load ho gaya'); }
  catch (e) { toast('Import fail: ' + e.message); }
};
$('reAsk').onclick = async () => {
  const q = $('reQ').value.trim(); if (!q) return; if (S.busy) return; S.busy = true; $('reOut').textContent = 'soch raha hoon…';
  try {
    const r = await (S.model ? ask(q) : askNoModel(q)), t = r.tr || {};
    $('reOut').innerHTML = `<div style="font-size:14px;line-height:1.55;white-space:pre-wrap;">${esc(r.text)}</div>` +
      `<div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;line-height:1.6;"><b>Memory (${esc(t.memMode || 'none')}):</b> ${t.hits && t.hits.length ? t.hits.map((h) => esc(h.text) + ' (' + h.score.toFixed(2) + ')').join(' | ') : 'kuch relevant nahi mila'}<br>` +
      (t.prompt ? `<b>Reasoning ko gaya prompt:</b> ${esc(t.prompt)}<br><b>Model ka kaccha output:</b> ${esc(t.raw)}<br><b>Verifier:</b> ${t.notes && t.notes.length ? esc(t.notes.join(' · ')) : 'koi badlav nahi'}<br><b>Bharosa:</b> ${Math.round(t.conf * 100)}% · ${t.ms} ms` : esc(t.note || (t.correction ? 'Sudhaar memory mein jod diya, purani baat hata di.' : ''))) + '</div>';
  } catch (e) { $('reOut').textContent = 'Error: ' + e.message; }
  S.busy = false;
};
function bar(f) { $('reBar').style.width = Math.round(f * 100) + '%'; }
function render(res, final) { try{window.__upgBoard&&window.__upgBoard(res,final)}catch (__e) { __itachiSilent(__e); }
  const totK = res.reduce((s, r) => s + r.k, 0), totRaw = res.reduce((s, r) => s + r.raw, 0), totVer = res.reduce((s, r) => s + r.ver, 0);
  const tr = res.map((r) => {
    const mp = Math.round(100 * r.raw / r.k), vp = Math.round(100 * r.ver / r.k), g = vp - mp;
    return `<tr><td>${r.c}</td><td>${r.k}</td><td>${r.noModel ? '—' : `<b>${mp}%</b> (${r.raw})`}</td><td><b>${vp}%</b> (${r.ver})</td><td>${r.noModel ? '—' : g > 0 ? '+' + g + '%' : g + '%'}</td></tr>`;
  }).join('');
  const omp = totK ? Math.round(100 * totRaw / totK) : 0, ovp = totK ? Math.round(100 * totVer / totK) : 0, og = ovp - omp;
  $('reTable').innerHTML = `<table style="width:100%;font-size:12px;border-collapse:collapse;"><tr><th align="left">Category</th><th align="left">N</th><th align="left">Model Acc</th><th align="left">+Verifier Acc</th><th align="left">Gain</th></tr>${tr}<tr style="border-top:1px solid var(--border);font-weight:700;"><td>Overall</td><td>${totK}</td><td>${res.some((r) => r.noModel) ? '—' : `${omp}% (${totRaw})`}</td><td>${ovp}% (${totVer})</td><td>${res.some((r) => r.noModel) ? '—' : og > 0 ? '+' + og + '%' : og + '%'}</td></tr></table><div style="font-size:11px;color:var(--text-muted);margin-top:6px;">Held-out test pool: 200/category (2,400 total). Model और Verifier की accuracy अलग-अलग दिखाई गई है।${final ? '' : ' (चल रहा है…)'}</div>`;
}
$('reEval').onclick = async () => {
  if (S.busy) return; S.busy = true; S.stop = false; $('reStop').style.display = '';
  let evalData = null;
  try { evalData = await getEvalData(); } catch (e) { toast('Eval data load fail: ' + e.message); S.busy = false; $('reStop').style.display = 'none'; return; }
  const n = Math.max(1, Math.min(200, parseInt($('reN').value, 10) || 20)), by = {}; for (const r of (evalData.rows || [])) (by[r.c] = by[r.c] || []).push(r);
  const noModel = !S.model; // run ke beech model aaye to bhi ek hi tareeka
  const cats = Object.keys(by), total = cats.reduce((s, c) => s + Math.min(n, by[c].length), 0), res = []; let done = 0;
  try {
    for (const c of cats) {
      let raw = 0, ver = 0, k = 0;
      for (const r of by[c].slice(0, n)) {
        if (S.stop) break; const prompt = 'प्रश्न: ' + r.p + '\nसोच:', full = noModel ? '' : 'सोच:' + RE.gen(S.model, S.tok, prompt, { maxNew: 160 }).text;
        if (RE.score(full, r.a)) raw++; const v = RE.verify(prompt, RE.parse(full)); if (RE.score('उत्तर: ' + v.ans, r.a)) ver++;
        k++; done++; bar(done / total); if (done % 2 === 0) await tick();
      }
      if (k) { res.push({ c, k, raw, ver, noModel }); render(res, false); } if (S.stop) break;
    }
  } catch (e) { toast('Eval error: ' + e.message); }
  render(res, true); S.busy = false; $('reStop').style.display = 'none';
};
$('reStop').onclick = () => { S.stop = true; };
idbGet().then((d) => {
  if (d && d.meta && d.buf) setModel(d.meta, d.buf);
  info();
}).catch(() => { info(); });
  })();
  

    // ---- Video Editor (Trim, Speed, Mute, Filter + Export) ----
    let _veCancelFlag = false;
    let _veObjectUrl = '';
    function openVideoEditorModal() {
      closeDrawer();
      document.getElementById('videoEditorSheet')?.classList.add('open');
    }
    document.getElementById('openVideoEditorBtn')?.addEventListener('click', openVideoEditorModal);
    document.getElementById('closeVideoEditorSheet')?.addEventListener('click', () => {
      _veCancelFlag = true;
      document.getElementById('videoEditorSheet')?.classList.remove('open');
    });
    document.getElementById('videoEditorSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'videoEditorSheet') {
        _veCancelFlag = true;
        e.target.classList.remove('open');
      }
    });
    document.getElementById('vePickVideoBtn')?.addEventListener('click', () => {
      document.getElementById('veFileInput')?.click();
    });
    function applyVeFilterPreview() {
      const vid = document.getElementById('vePreviewVideo');
      const flt = document.getElementById('veFilterSelect')?.value || 'none';
      const spd = parseFloat(document.getElementById('veSpeedSelect')?.value || '1') || 1;
      const muted = !!document.getElementById('veMuteToggle')?.checked;
      if (vid) {
        vid.style.filter = flt === 'none' ? '' : flt;
        vid.playbackRate = spd;
        vid.muted = muted;
      }
    }
    ['veFilterSelect', 'veSpeedSelect', 'veMuteToggle'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', applyVeFilterPreview);
    });
    document.getElementById('veFileInput')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (_veObjectUrl) { try { URL.revokeObjectURL(_veObjectUrl); } catch (__e) { __itachiSilent(__e); } }
      _veObjectUrl = URL.createObjectURL(f);
      const vid = document.getElementById('vePreviewVideo');
      const lbl = document.getElementById('veFileName');
      if (lbl) lbl.textContent = `Selected: ${f.name}`;
      if (vid) {
        vid.src = _veObjectUrl;
        vid.style.display = 'block';
        vid.onloadedmetadata = () => {
          const endInp = document.getElementById('veEndSec');
          if (endInp && (!parseFloat(endInp.value) || parseFloat(endInp.value) > vid.duration)) {
            endInp.value = Math.min(20, Number((vid.duration || 10).toFixed(1)));
          }
          applyVeFilterPreview();
        };
      }
    });
    function applyVideoCommandString(cmdRaw) {
      const c = String(cmdRaw || '').toLowerCase();
      if (!c) return;
      if (/mute|awaaz band|silent|chup/i.test(c)) {
        const m = document.getElementById('veMuteToggle');
        if (m) m.checked = true;
      } else if (/unmute|sound|awaaz/i.test(c)) {
        const m = document.getElementById('veMuteToggle');
        if (m) m.checked = false;
      }
      const spMatch = c.match(/(\d+(?:\.\d+)?)\s*x/i);
      if (spMatch) {
        const sel = document.getElementById('veSpeedSelect');
        const targetSp = String(parseFloat(spMatch[1]));
        if (sel && Array.from(sel.options).some(o => o.value === targetSp)) sel.value = targetSp;
      }
      const rangeMatch = c.match(/(\d+(?:\.\d+)?)\s*(?:to|-|se)\s*(\d+(?:\.\d+)?)/i);
      if (rangeMatch) {
        const sInp = document.getElementById('veStartSec');
        const eInp = document.getElementById('veEndSec');
        if (sInp) sInp.value = rangeMatch[1];
        if (eInp) eInp.value = rangeMatch[2];
      }
      const fltSel = document.getElementById('veFilterSelect');
      if (fltSel) {
        if (/vivid|color|bright/i.test(c)) fltSel.value = 'contrast(1.22) saturate(1.25)';
        else if (/b&w|black.*white|gray|grey/i.test(c)) fltSel.value = 'grayscale(1)';
        else if (/vintage|warm|sepia/i.test(c)) fltSel.value = 'sepia(0.65) contrast(1.08)';
      }
      applyVeFilterPreview();
      showToast('Edit settings applied');
    }
    document.getElementById('veApplyCmdBtn')?.addEventListener('click', () => {
      applyVideoCommandString(document.getElementById('veCmdInput')?.value || '');
    });
    document.getElementById('veStopBtn')?.addEventListener('click', () => {
      _veCancelFlag = true;
      showToast('Video render stop requested');
    });
    document.getElementById('veExportBtn')?.addEventListener('click', async () => {
      const srcVid = document.getElementById('vePreviewVideo');
      const statusEl = document.getElementById('veStatusText');
      if (!srcVid || !srcVid.src) {
        showToast('Pehle ek video file chunein');
        return;
      }
      if (!window.MediaRecorder) {
        showToast('Is browser/WebView mein video export supported nahi hai');
        return;
      }
      _veCancelFlag = false;
      const startSec = Math.max(0, parseFloat(document.getElementById('veStartSec')?.value || '0') || 0);
      const rawEnd = parseFloat(document.getElementById('veEndSec')?.value || '0') || 0;
      const durTotal = srcVid.duration && isFinite(srcVid.duration) ? srcVid.duration : (startSec + 10);
      const endSec = rawEnd > startSec ? Math.min(durTotal, rawEnd) : Math.min(durTotal, startSec + 15);
      const speed = parseFloat(document.getElementById('veSpeedSelect')?.value || '1') || 1;
      const flt = document.getElementById('veFilterSelect')?.value || 'none';
      const muted = !!document.getElementById('veMuteToggle')?.checked;

      const workVid = document.createElement('video');
      workVid.src = srcVid.src;
      workVid.muted = true;
      workVid.playsInline = true;
      await new Promise((res, rej) => {
        workVid.onloadedmetadata = () => res();
        workVid.onerror = () => rej(new Error('Video load failed'));
      });

      const ratioVal = document.getElementById('veAspectSelect')?.value || 'auto';
      const srcW = workVid.videoWidth || 640;
      const srcH = workVid.videoHeight || 360;
      const qv = document.getElementById('veQualitySelect')?.value || 'hd';
      const longSide = qv === 'fhd' ? 1920 : qv === 'hd' ? 1280 : 720;
      const ev = n => Math.max(2, Math.round(n / 2) * 2);
      const k0 = Math.min(1, longSide / Math.max(srcW, srcH));
      let w = ev(srcW * k0);
      let h = ev(srcH * k0);
      if (ratioVal === '9:16') { h = ev(longSide); w = ev(longSide * 9 / 16); }
      else if (ratioVal === '16:9') { w = ev(longSide); h = ev(longSide * 9 / 16); }
      else if (ratioVal === '1:1') { w = h = ev(Math.min(longSide, 1080)); }

      const zoomMode = document.getElementById('veZoomSelect')?.value || 'none';
      const fxMode = document.getElementById('veFxSelect')?.value || 'none';
      const scriptCues = typeof window.__veParseScriptCues === 'function'
        ? window.__veParseScriptCues(document.getElementById('veScriptTimelineInput')?.value || '', startSec, endSec)
        : [];

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const stream = canvas.captureStream(30);

      if (!muted && typeof workVid.captureStream === 'function') {
        try {
          const vStream = workVid.captureStream();
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        } catch (__e) { __itachiSilent(__e); }
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
      const vbps = Math.round(Math.min(16e6, Math.max(3e6, w * h * 30 * 0.14)));
      let recorder;
      try { recorder = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: vbps, audioBitsPerSecond: 128000 }) : new MediaRecorder(stream, { videoBitsPerSecond: vbps }); }
      catch (__e) { recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
      const chunks = [];
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

      const donePromise = new Promise((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime || 'video/webm' }));
      });

      workVid.currentTime = startSec;
      workVid.playbackRate = speed;
      await new Promise(r => { workVid.onseeked = r; });

      if (statusEl) statusEl.textContent = 'Rendering edited video + FX...';
      recorder.start();
      await workVid.play().catch(() => {});

      const segDur = Math.max(0.5, endSec - startSec);
      const baseCapTxt = (document.getElementById('veCaptionInput')?.value || '').trim();
      const cineOn = !!document.getElementById('veCineToggle')?.checked;
      const titleTxt = (document.getElementById('veTitleInput')?.value || '').trim();

      await new Promise((resolve) => {
        let frameIdx = 0;
        const tick = () => {
          if (_veCancelFlag || workVid.ended || workVid.paused || workVid.currentTime >= endSec) {
            resolve();
            return;
          }
          frameIdx++;
          const relT = Math.max(0, workVid.currentTime - startSec);
          const prog = Math.min(1, relT / segDur);
          const activeCue = scriptCues.find(c => workVid.currentTime >= c.start && workVid.currentTime <= c.end);
          const effZoom = (activeCue && activeCue.zoom !== 'none') ? activeCue.zoom : zoomMode;
          const effFx = (activeCue && activeCue.fx !== 'none') ? activeCue.fx : fxMode;
          const effFilter = (activeCue && activeCue.filter) ? activeCue.filter : flt;

          let scale = 1;
          if (effZoom === 'zoom-in') scale = 1 + 0.18 * prog;
          else if (effZoom === 'zoom-out') scale = 1.18 - 0.18 * prog;
          else if (effZoom === 'pulse') scale = 1 + 0.06 * Math.abs(Math.sin(relT * Math.PI * 3));

          let dx = 0, dy = 0;
          if (effFx === 'shake') {
            const amp = Math.max(3, Math.round(w * 0.015));
            dx = Math.round(Math.sin(frameIdx * 1.9) * amp);
            dy = Math.round(Math.cos(frameIdx * 2.3) * amp);
          }

          ctx.save();
          ctx.fillStyle = '#09090b';
          ctx.fillRect(0, 0, w, h);
          ctx.translate(w / 2 + dx, h / 2 + dy);
          ctx.scale(scale, scale);

          // Cover-fit video into target canvas dimensions
          const vidRatio = srcW / srcH;
          const canRatio = w / h;
          let drawW = w, drawH = h;
          if (vidRatio > canRatio) {
            drawH = h;
            drawW = h * vidRatio;
          } else {
            drawW = w;
            drawH = w / vidRatio;
          }

          ctx.filter = effFilter === 'none' ? 'none' : effFilter;
          ctx.drawImage(workVid, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();

          if (effFx === 'glitch') {
            ctx.save();
            ctx.globalAlpha = 0.22;
            ctx.fillStyle = '#ef4444';
            const sliceY = Math.round(((frameIdx * 37) % Math.max(20, h - 24)));
            ctx.fillRect(0, sliceY, w, 8);
            ctx.fillStyle = '#06b6d4';
            ctx.fillRect(0, (sliceY + 12) % Math.max(20, h - 12), w, 6);
            ctx.restore();
          } else if (effFx === 'flash' && (frameIdx % 26 < 3)) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
          } else if (effFx === 'vignette') {
            ctx.save();
            const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
            grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
          } else if (effFx === 'grain') {
            ctx.save();
            ctx.fillStyle = (frameIdx % 2 === 0) ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
            for (let g = 0; g < 18; g++) {
              const gx = ((frameIdx * 73 + g * 137) % w);
              const gy = ((frameIdx * 97 + g * 193) % h);
              ctx.fillRect(gx, gy, 3, 2);
            }
            ctx.restore();
          }

          if (cineOn) {
            ctx.save();
            if (effFx !== 'vignette') {
              const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
              vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
              ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
            }
            ctx.fillStyle = (frameIdx % 2 === 0) ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
            const gs = Math.max(2, Math.round(w / 420));
            for (let g = 0; g < 40; g++) ctx.fillRect((frameIdx * 73 + g * 137) % w, (frameIdx * 97 + g * 193) % h, gs, gs);
            ctx.restore();
          }
          let barH = 0;
          if (cineOn) {
            barH = Math.max(0, Math.round((h - w / 2.39) / 2));
            if (barH > 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, barH); ctx.fillRect(0, h - barH, w, barH); }
          }
          if (titleTxt && relT < 3.2) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, relT / 0.6, (3.2 - relT) / 0.6));
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `italic 700 ${Math.round(w * 0.07)}px Georgia, 'Times New Roman', serif`;
            ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = Math.round(w * 0.02);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(titleTxt, w / 2, h * 0.45, w * 0.88);
            ctx.restore();
          }
          const capTxt = (activeCue && activeCue.caption) ? activeCue.caption : baseCapTxt;
          if (capTxt) {
            ctx.save();
            const ca = activeCue ? Math.max(0, Math.min(1, (workVid.currentTime - activeCue.start) / 0.3, (activeCue.end - workVid.currentTime) / 0.3)) : 1;
            ctx.globalAlpha = ca;
            const fontSize = Math.max(16, Math.round(w * 0.042));
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            if (cineOn) {
              ctx.font = `italic 600 ${fontSize}px Georgia, 'Times New Roman', serif`;
              const words = capTxt.split(/\s+/); const lines = []; let cur = '';
              words.forEach(wd => {
                const t2 = cur ? cur + ' ' + wd : wd;
                if (ctx.measureText(t2).width > w * 0.84 && cur) { lines.push(cur); cur = wd; } else cur = t2;
              });
              if (cur) lines.push(cur);
              ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = Math.round(fontSize * 0.5);
              ctx.fillStyle = '#ffffff';
              const shown = lines.slice(0, 2);
              shown.forEach((ln, i) => ctx.fillText(ln, w / 2, h - barH - fontSize * 0.7 - (shown.length - 1 - i) * fontSize * 1.25, w * 0.9));
            } else {
              ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
              const padX = 14, padY = 8;
              const tw = Math.min(w - 28, ctx.measureText(capTxt).width);
              const boxW = tw + padX * 2;
              const boxH = fontSize + padY * 2;
              const bx = (w - boxW) / 2;
              const by = h - boxH - 22;
              ctx.fillStyle = 'rgba(9, 9, 11, 0.80)';
              ctx.fillRect(bx, by, boxW, boxH);
              ctx.fillStyle = '#ffffff';
              ctx.fillText(capTxt, w / 2, by + boxH - padY + 2, w - 36);
            }
            ctx.restore();
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      try { workVid.pause(); } catch (__e) { __itachiSilent(__e); }
      if (recorder.state !== 'inactive') recorder.stop();
      const outBlob = await donePromise;
      if (statusEl) statusEl.textContent = `Done (${Math.max(1, Math.round(outBlob.size / 1024))} KB)`;

      if (outBlob && outBlob.size > 500) {
        const dlUrl = URL.createObjectURL(outBlob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = `itachi-edited-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 2500);
        showToast('Edited video downloaded!');
      } else {
        showToast('Export incomplete — try shorter trim range');
      }
    });

    // ---- Idle Autopilot (Max 10 per 24h when user is idle) ----
    const IDLE_AUTOPILOT_KEY = 'itachi_idle_autopilot_v1';
    const IDLE_MAX_PER_24H = 10;
    function loadIdleConfig() {
      try {
        const raw = localStorage.getItem(IDLE_AUTOPILOT_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') return p;
        }
      } catch (__e) { __itachiSilent(__e); }
      return { enabled: false, waitSec: 60, goal: '', runs: [] };
    }
    let _idleCfg = loadIdleConfig();
    let _lastUserActivityAt = Date.now();
    let _idleTickRunning = false;

    function saveIdleConfig() {
      try { localStorage.setItem(IDLE_AUTOPILOT_KEY, JSON.stringify(_idleCfg)); } catch (__e) { __itachiSilent(__e); }
    }
    function getIdleRunsLast24h() {
      const cut = Date.now() - 24 * 3600 * 1000;
      const list = Array.isArray(_idleCfg.runs) ? _idleCfg.runs.filter(ts => Number(ts) > cut) : [];
      _idleCfg.runs = list;
      return list;
    }
    function syncIdleAutopilotUI() {
      const en = document.getElementById('idleAutoEnabledToggle');
      const ws = document.getElementById('idleWaitSecInput');
      const gl = document.getElementById('idleFocusTaskInput');
      const cntBadge = document.getElementById('idleTodayCountBadge');
      const stBox = document.getElementById('idleAutopilotStatusBox');
      if (en) en.checked = !!_idleCfg.enabled;
      if (ws) ws.value = _idleCfg.waitSec || 60;
      if (gl) gl.value = _idleCfg.goal || '';
      const used24 = getIdleRunsLast24h().length;
      if (cntBadge) {
        cntBadge.textContent = `${used24} / ${IDLE_MAX_PER_24H} (24h)`;
        cntBadge.style.color = used24 >= IDLE_MAX_PER_24H ? 'var(--amber)' : 'var(--green)';
      }
      if (stBox) {
        stBox.textContent = _idleCfg.enabled
          ? `Active · Waits ${_idleCfg.waitSec || 60}s idle · ${used24}/${IDLE_MAX_PER_24H} used in 24h`
          : `Standby (OFF) · ${used24}/${IDLE_MAX_PER_24H} used in 24h`;
      }
    }
    ['pointerdown', 'keydown', 'touchstart', 'input'].forEach(ev => {
      document.addEventListener(ev, () => { _lastUserActivityAt = Date.now(); }, { passive: true });
    });

    async function runIdleAutopilotCheck(manualTrigger = false) {
      if (_idleTickRunning || isGenerating) return;
      const runs24 = getIdleRunsLast24h();
      if (runs24.length >= IDLE_MAX_PER_24H) {
        const stBox = document.getElementById('idleAutopilotStatusBox');
        if (stBox) stBox.textContent = `24h limit reached (${IDLE_MAX_PER_24H}/${IDLE_MAX_PER_24H}). Resets automatically.`;
        if (manualTrigger) showToast('24h mein max 10 baar ki limit poori ho chuki hai');
        return;
      }
      _idleTickRunning = true;
      try {
        const pendingTasks = (typeof ensureWorkspaceQueue === 'function')
          ? ensureWorkspaceQueue().filter(t => t.status !== 'done')
          : [];
        const notesCount = Array.isArray(window._nexaTempNotes) ? window._nexaTempNotes.length : 0;
        const memCount = Array.isArray(state.memories) ? state.memories.length : 0;

        let summaryMsg = '';
        const _v83Cfg = (window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.loadCfg === 'function')
          ? window.ItachiAutonomousAgent.loadCfg() : null;
        const _autoGoal = pendingTasks.length ? pendingTasks[0].text : ((_idleCfg.goal || '').trim());
        if (_v83Cfg && _v83Cfg.autoExecuteIdle && _autoGoal && window.ItachiAutonomousAgent && typeof window.ItachiAutonomousAgent.startNewMission === 'function') {
          let chat = getCurrentChat();
          if (!chat) {
            chat = { id: 'chat_' + Date.now(), title: 'Itachi AI Autopilot', messages: [] };
            state.chats.unshift(chat);
            state.currentChatId = chat.id;
          }
          _idleCfg.runs.push(Date.now());
          saveIdleConfig();
          syncIdleAutopilotUI();
          await window.ItachiAutonomousAgent.startNewMission(_autoGoal, { chat });
          if (manualTrigger) showToast('Autonomous Idle Mission completed');
          return;
        }
        if (pendingTasks.length) {
          const topTask = pendingTasks[0];
          summaryMsg = `🤖 **Idle Autopilot (${runs24.length + 1}/${IDLE_MAX_PER_24H}):** Aapka pending task **"${escapeHtml(topTask.text)}"** queue mein hai. Kya main ise abhi complete karoon?`;
        } else if (_idleCfg.goal && _idleCfg.goal.trim()) {
          summaryMsg = `🤖 **Idle Autopilot (${runs24.length + 1}/${IDLE_MAX_PER_24H}):** Idle time mein goal **"${escapeHtml(_idleCfg.goal.trim())}"** ready hai — aap bolein toh main is par aage kaam shuru kar sakta hoon.`;
        } else {
          summaryMsg = `🤖 **Idle Autopilot (${runs24.length + 1}/${IDLE_MAX_PER_24H}):** Sab ok hai — **${memCount}** saved memories aur **${notesCount}** session notes active hain. Koi kaam dena ho toh batayein.`;
        }

        let chat = getCurrentChat();
        if (!chat) {
          chat = { id: 'chat_' + Date.now(), title: 'Itachi AI Autopilot', messages: [] };
          state.chats.unshift(chat);
          state.currentChatId = chat.id;
        }
        chat.messages.push({
          role: 'ai',
          text: summaryMsg,
          modelName: `Idle Autopilot (${runs24.length + 1}/${IDLE_MAX_PER_24H})`,
          status: 'live'
        });
        _idleCfg.runs.push(Date.now());
        saveIdleConfig();
        saveState();
        if (_activeAppTab === 'chat') renderCurrentChat();
        renderRecents();
        syncIdleAutopilotUI();
        if (manualTrigger) showToast('Idle check message sent to chat');
      } finally {
        _idleTickRunning = false;
      }
    }

    setInterval(() => {
      if (!_idleCfg.enabled || isGenerating || _idleTickRunning) return;
      const waitMs = Math.max(20, Number(_idleCfg.waitSec) || 60) * 1000;
      const idleFor = Date.now() - _lastUserActivityAt;
      if (idleFor >= waitMs && getIdleRunsLast24h().length < IDLE_MAX_PER_24H) {
        _lastUserActivityAt = Date.now();
        runIdleAutopilotCheck(false);
      }
    }, 5000);

    document.getElementById('openIdleAutopilotBtn')?.addEventListener('click', () => {
      closeDrawer();
      syncIdleAutopilotUI();
      document.getElementById('idleAutopilotSheet')?.classList.add('open');
    });
    document.getElementById('closeIdleAutopilotSheet')?.addEventListener('click', () => {
      document.getElementById('idleAutopilotSheet')?.classList.remove('open');
    });
    document.getElementById('idleAutopilotSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'idleAutopilotSheet') e.target.classList.remove('open');
    });
    document.getElementById('idleSaveBtn')?.addEventListener('click', () => {
      _idleCfg.enabled = !!document.getElementById('idleAutoEnabledToggle')?.checked;
      _idleCfg.waitSec = Math.max(20, Math.min(3600, parseInt(document.getElementById('idleWaitSecInput')?.value || '60', 10) || 60));
      _idleCfg.goal = (document.getElementById('idleFocusTaskInput')?.value || '').trim().slice(0, 140);
      saveIdleConfig();
      syncIdleAutopilotUI();
      document.getElementById('idleAutopilotSheet')?.classList.remove('open');
      showToast(_idleCfg.enabled ? 'Idle Autopilot ON (Max 10/24h)' : 'Idle Autopilot OFF');
    });
    document.getElementById('idleRunNowBtn')?.addEventListener('click', () => {
      _idleCfg.enabled = !!document.getElementById('idleAutoEnabledToggle')?.checked;
      _idleCfg.waitSec = Math.max(20, Math.min(3600, parseInt(document.getElementById('idleWaitSecInput')?.value || '60', 10) || 60));
      _idleCfg.goal = (document.getElementById('idleFocusTaskInput')?.value || '').trim().slice(0, 140);
      saveIdleConfig();
      runIdleAutopilotCheck(true);
    });

    // Natural video-edit command shortcut in chat
    const _origHandleSendForVe = handleSend;
    handleSend = async function() {
      const rawTxt = (chatInput.value || '').trim();
      if (!isGenerating && /(video.*edit|edit.*video|video.*trim|trim.*video|video.*mute|mute.*video|video.*speed|speed.*video)/i.test(rawTxt)) {
        openVideoEditorModal();
        const cmdBox = document.getElementById('veCmdInput');
        if (cmdBox) {
          cmdBox.value = rawTxt;
          applyVideoCommandString(rawTxt);
        }
        chatInput.value = '';
        chatInput.style.height = '38px';
        updateActionButton();
        return;
      }
      return await _origHandleSendForVe();
    };
    syncIdleAutopilotUI();

  

    // ---- Series Writer (Gemini Brain + Multi-AI Advice + Max 15 AI Msgs + Daily Episodes + File Export) ----
    
    // ---- Anime Crossover Series Writer + Daily Canon Episode Fetcher + Cloudflare Cron Worker ----
    const SERIES_STORAGE_KEY = 'itachi_series_writer_v1';
    const SERIES_MAX_AI_MSGS = 15;

    const CF_WORKER_CRON_CODE = `export default {
  async scheduled(event, env, ctx) {
    // Runs daily on Cloudflare Cron (e.g. "30 2 * * *" = 08:00 IST)
    const targetUrl = env.SERIES_WEBHOOK_URL || "";
    ctx.waitUntil((async () => {
      try {
        if (env.SERIES_KV) {
          const rawCfg = await env.SERIES_KV.get("series_config");
          if (rawCfg) {
            const cfg = JSON.parse(rawCfg);
            if (cfg && cfg.workerEnabled) {
              await runDailySeriesTick(cfg, env);
            }
          }
        }
        if (targetUrl) {
          await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cron: event.cron,
              scheduledTime: event.scheduledTime,
              source: "itachi-ai-cf-cron"
            })
          });
        }
      } catch (err) {
        console.error("Cron tick error:", err);
      }
    })());
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Nexa-Key"
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (env.NEXA_KEY) {
      const reqKey = request.headers.get("X-Nexa-Key") || url.searchParams.get("key") || "";
      if (reqKey !== env.NEXA_KEY) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401, headers: corsHeaders });
      }
    }
    if (url.pathname === "/config" && request.method === "POST") {
      const body = await request.json();
      if (env.SERIES_KV) {
        await env.SERIES_KV.put("series_config", JSON.stringify(body));
      }
      return new Response(JSON.stringify({ ok: true, saved: true }), { headers: corsHeaders });
    }
    if (url.pathname === "/episodes" && request.method === "GET") {
      let episodes = [];
      if (env.SERIES_KV) {
        const rawEps = await env.SERIES_KV.get("series_episodes");
        if (rawEps) episodes = JSON.parse(rawEps);
      }
      return new Response(JSON.stringify({ ok: true, episodes }), { headers: corsHeaders });
    }
    if (url.pathname === "/run-now") {
      const rawCfg = env.SERIES_KV ? await env.SERIES_KV.get("series_config") : null;
      const cfg = rawCfg ? JSON.parse(rawCfg) : {};
      const ep = await runDailySeriesTick(cfg, env);
      return new Response(JSON.stringify({ ok: true, episode: ep }), { headers: corsHeaders });
    }
    if (url.pathname === "/cron-status") {
      return new Response(JSON.stringify({ ok: true, worker: "itachi-cron-ready" }), { headers: corsHeaders });
    }
    const target = url.searchParams.get("url");
    if (!target) return new Response("OK — Itachi Series Worker", { status: 200, headers: corsHeaders });
    const res = await fetch(target);
    return new Response(res.body, { status: res.status, headers: res.headers });
  }
};

async function runDailySeriesTick(cfg, env) {
  const title = cfg.title || "Crossover Chronicles";
  const premise = cfg.premise || "";
  const setting = cfg.setting || "";
  const wordTarget = Number(cfg.wordTarget) || 1500;
  const worlds = Array.isArray(cfg.worlds) ? cfg.worlds : [];
  const characters = Array.isArray(cfg.characters) ? cfg.characters : [];
  const ledger = Array.isArray(cfg.ledger) ? cfg.ledger : [];

  let episodes = [];
  if (env.SERIES_KV) {
    const prevRaw = await env.SERIES_KV.get("series_episodes");
    if (prevRaw) episodes = JSON.parse(prevRaw);
  }
  const epNum = episodes.length + 1;
  const activeWorld = worlds.length ? worlds[(epNum - 1) % worlds.length] : null;
  const animeName = activeWorld ? activeWorld.anime : "";
  const overallEpNum = activeWorld ? (Number(activeWorld.nextEpisode) || epNum) : epNum;

  let canonPlot = "";
  if (animeName) {
    try {
      const q = encodeURIComponent(\`\${animeName} episode \${overallEpNum} plot summary synopsis\`);
      const r = await fetch("https://s.jina.ai/" + q);
      if (r.ok) canonPlot = (await r.text()).slice(0, 1400);
    } catch (__e) { __itachiSilent(__e); }
  }

  const prevMem = episodes.slice(-3).map(e => "--- Ep #" + e.number + " ---\\n" + String(e.content || "").slice(-1100)).join("\\n\\n");
  const direction = cfg.promptDirection || "";
  const prompt = [
    "You are an elite Hindi anime light-novel writer. Write Episode #" + epNum + " of series \\"" + title + "\\" completely in natural, cinematic Hindi (Devanagari).",
    "INTERNAL WRITING RULES (NEVER MENTION THESE RULES IN THE STORY):\\n1. Show, don't tell: Reveal personality, intelligence, and strength purely through scenes, body language, and dialogue. NEVER narrate rules like 'वह कम बोलता है', 'वह क्रूर नहीं है', or 'उसकी आँखें लाल नहीं होतीं'.\\n2. Zero premature spoilers: NEVER tease or mention any future character who is not entering in THIS episode.\\n3. Clean Hindi: Natural spoken Hindi dialogue, crisp action choreography, NO English words in brackets.\\n4. Structure (~" + wordTarget + " words): 6-8 vivid scenes, at least 40% natural dialogue, strong opening hook, mid-episode turn, and a gripping cliffhanger.\\n5. End with exactly 3 short bullet lines titled 'Continuity Notes:' summarizing only what happened in THIS episode.",
    animeName ? "Anime World: " + animeName + " | Target Overall Episode #" + overallEpNum + " (across all seasons)." : "",
    canonPlot ? "Fetched Anime Episode #" + overallEpNum + " Synopsis:\\n" + canonPlot : "",
    premise ? "Premise/Rules:\\n" + premise : "",
    setting ? "Time/Place/Weather: " + setting : "",
    characters.length ? "Cast:\\n" + characters.map(c => "- " + (c.name || "Unnamed") + " [" + (c.kind || c.role || "char") + (c.anime ? " from " + c.anime : "") + "]: " + (c.profile || c.note || "")).join("\\n") : "",
    ledger.length ? "Established Divergences from Canon (must persist):\\n" + ledger.map(x => "- " + x).join("\\n") : "",
    prevMem ? "Previous Episodes Continuity:\\n" + prevMem : "",
    direction ? "Episode Direction:\\n" + direction : ""
  ].filter(Boolean).join("\\n\\n");

  let text = "";
  if (env.GEMINI_API_KEY) {
    const gUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
    const gRes = await fetch(gUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
    });
    if (gRes.ok) {
      const gData = await gRes.json();
      text = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }
  }
  if (!text) text = "Episode #" + epNum + " (" + (animeName || title) + ") — generated via Worker.";

  const epObj = {
    number: epNum,
    date: new Date().toISOString().slice(0, 10),
    anime: animeName,
    overallEpisode: overallEpNum,
    content: text
  };
  episodes.push(epObj);
  if (activeWorld) activeWorld.nextEpisode = overallEpNum + 1;
  if (env.SERIES_KV) {
    await env.SERIES_KV.put("series_episodes", JSON.stringify(episodes));
    await env.SERIES_KV.put("series_config", JSON.stringify({ ...cfg, worlds }));
  }
  return epObj;
}`;

    function getTodayISTKey() {
      try {
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).formatToParts(new Date());
        const y = parts.find(p => p.type === 'year')?.value || '2026';
        const m = parts.find(p => p.type === 'month')?.value || '01';
        const d = parts.find(p => p.type === 'day')?.value || '01';
        return `${y}-${m}-${d}`;
      } catch {
        return getTodayDateStr();
      }
    }

    function loadSeriesStore() {
      try {
        const raw = localStorage.getItem(SERIES_STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            return {
              title: typeof p.title === 'string' ? p.title : '',
              premise: typeof p.premise === 'string' ? p.premise : '',
              setting: typeof p.setting === 'string' ? p.setting : '',
              wordTarget: Number(p.wordTarget) || 1500,
              worlds: Array.isArray(p.worlds) ? p.worlds : [],
              characters: Array.isArray(p.characters) ? p.characters : [],
              ledger: Array.isArray(p.ledger) ? p.ledger : [],
              promptDirection: typeof p.promptDirection === 'string' ? p.promptDirection : '',
              workerEnabled: !!p.workerEnabled,
              workerUrl: typeof p.workerUrl === 'string' ? p.workerUrl : (_customWorkerUrl || DEFAULT_WORKER_URL),
              selectedCollabIds: Array.isArray(p.selectedCollabIds) ? p.selectedCollabIds : [],
              includeColab: p.includeColab !== false,
              dailyAuto: !!p.dailyAuto,
              lastAutoDate: p.lastAutoDate || '',
              episodes: Array.isArray(p.episodes) ? p.episodes : []
            };
          }
        }
      } catch (__e) { __itachiSilent(__e); }
      return {
        title: '',
        premise: '',
        setting: '',
        wordTarget: 1500,
        worlds: [],
        characters: [],
        ledger: [],
        promptDirection: '',
        workerEnabled: false,
        workerUrl: _customWorkerUrl || DEFAULT_WORKER_URL,
        selectedCollabIds: [],
        includeColab: true,
        dailyAuto: false,
        lastAutoDate: '',
        episodes: []
      };
    }

    let _seriesStore = loadSeriesStore(); window._seriesStore = _seriesStore;
    let _swRunning = false;

    function saveSeriesStore() {
      try {
        localStorage.setItem(SERIES_STORAGE_KEY, JSON.stringify(_seriesStore));
      } catch (__e) { __itachiSilent(__e); }
    }

    function appendSwLog(msg) {
      const box = document.getElementById('swLiveLogBox');
      if (!box) return;
      const line = document.createElement('div');
      line.textContent = `[${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}] ${msg}`;
      if (box.textContent === 'Ready.') box.textContent = '';
      box.appendChild(line);
      box.scrollTop = box.scrollHeight;
    }

    // getColabSlot unified in main script

    function ensureSeriesCollections() {
      if (!Array.isArray(_seriesStore.worlds)) _seriesStore.worlds = [];
      if (!Array.isArray(_seriesStore.characters)) _seriesStore.characters = [];
      if (!Array.isArray(_seriesStore.ledger)) _seriesStore.ledger = [];
    }

    function syncSeriesFormFieldsFromStore() {
      ensureSeriesCollections();
      const titleInp = document.getElementById('swSeriesTitle');
      const premiseInp = document.getElementById('swPremiseInput');
      const settingInp = document.getElementById('swSettingInput');
      const lenSel = document.getElementById('swLengthSelect');
      const ledgerTa = document.getElementById('swLedgerInput');
      const promptInp = document.getElementById('swPromptInput');
      const workerToggle = document.getElementById('swWorkerToggle');
      const workerUrlInp = document.getElementById('swWorkerUrlInput');
      const workerStatus = document.getElementById('swWorkerStatus');
      const incColab = document.getElementById('swIncludeColabToggle');
      const dailyAuto = document.getElementById('swDailyAutoToggle');

      if (titleInp && document.activeElement !== titleInp) titleInp.value = _seriesStore.title ?? '';
      if (premiseInp && document.activeElement !== premiseInp) premiseInp.value = _seriesStore.premise ?? '';
      if (settingInp && document.activeElement !== settingInp) settingInp.value = _seriesStore.setting ?? '';
      if (lenSel && document.activeElement !== lenSel) lenSel.value = String(_seriesStore.wordTarget || 1500);
      if (ledgerTa && document.activeElement !== ledgerTa) ledgerTa.value = (_seriesStore.ledger || []).join('\n');
      if (promptInp && document.activeElement !== promptInp) promptInp.value = _seriesStore.promptDirection ?? '';
      if (workerToggle) workerToggle.checked = !!_seriesStore.workerEnabled;
      if (workerUrlInp && document.activeElement !== workerUrlInp) {
        workerUrlInp.value = _seriesStore.workerUrl ?? '';
      }
      if (workerStatus) {
        workerStatus.textContent = _seriesStore.workerEnabled ? 'ON' : 'OFF';
        workerStatus.style.color = _seriesStore.workerEnabled ? 'var(--green)' : 'var(--text-muted)';
      }
      if (incColab) incColab.checked = _seriesStore.includeColab !== false;
      if (dailyAuto) dailyAuto.checked = !!_seriesStore.dailyAuto;
    }

    function captureSeriesFormFieldsToStore() {
      ensureSeriesCollections();
      const titleInp = document.getElementById('swSeriesTitle');
      const premiseInp = document.getElementById('swPremiseInput');
      const settingInp = document.getElementById('swSettingInput');
      const lenSel = document.getElementById('swLengthSelect');
      const ledgerTa = document.getElementById('swLedgerInput');
      const promptInp = document.getElementById('swPromptInput');
      const workerToggle = document.getElementById('swWorkerToggle');
      const workerUrlInp = document.getElementById('swWorkerUrlInput');
      const incColab = document.getElementById('swIncludeColabToggle');
      const dailyAuto = document.getElementById('swDailyAutoToggle');

      if (titleInp) _seriesStore.title = titleInp.value;
      if (premiseInp) _seriesStore.premise = premiseInp.value;
      if (settingInp) _seriesStore.setting = settingInp.value;
      if (lenSel) _seriesStore.wordTarget = Number(lenSel.value) || 1500;
      if (ledgerTa) {
        _seriesStore.ledger = ledgerTa.value
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean)
          .slice(0, 60);
      }
      if (promptInp) _seriesStore.promptDirection = promptInp.value;
      if (workerToggle) _seriesStore.workerEnabled = !!workerToggle.checked;
      if (workerUrlInp) {
        _seriesStore.workerUrl = workerUrlInp.value.trim().replace(/\/+$/, '');
      }
      if (incColab) _seriesStore.includeColab = !!incColab.checked;
      if (dailyAuto) _seriesStore.dailyAuto = !!dailyAuto.checked;
    }

    function renderSeriesWorldsUI() {
      ensureSeriesCollections();
      const box = document.getElementById('swWorldsBox');
      const cnt = document.getElementById('swWorldCount');
      if (cnt) cnt.textContent = `${_seriesStore.worlds.length}`;
      if (!box) return;
      if (!_seriesStore.worlds.length) {
        box.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);">Koi anime world set nahi hai — "+ Anime world" dabayein (e.g. Boruto, episode #1).</div>`;
        return;
      }
      box.innerHTML = _seriesStore.worlds.map((w, idx) => `
        <div style="display:flex;align-items:center;gap:6px;padding:7px 8px;border-radius:11px;background:rgba(255,255,255,0.03);border:1px solid var(--border);">
          <input class="field-input" style="flex:2;padding:7px 9px;font-size:12.5px;" type="text" placeholder="Anime naam (e.g. Boruto)" value="${escapeHtml(w.anime || '')}" data-sw-kind="world" data-sw-idx="${idx}" data-sw-field="anime" />
          <input class="field-input" style="width:76px;flex:0 0 76px;padding:7px 8px;font-size:12.5px;" type="number" min="1" placeholder="Ep #" value="${escapeHtml(w.nextEpisode || 1)}" data-sw-kind="world" data-sw-idx="${idx}" data-sw-field="nextEpisode" />
          <button type="button" class="delete-chat-btn" data-act="removeSeriesWorld" data-arg="${idx}" title="Remove">✕</button>
        </div>
      `).join('');
    }

    window.updateSeriesWorld = function(idx, field, val) {
      ensureSeriesCollections();
      if (!_seriesStore.worlds[idx]) return;
      if (field === 'nextEpisode') {
        _seriesStore.worlds[idx].nextEpisode = Math.max(1, parseInt(val, 10) || 1);
      } else {
        _seriesStore.worlds[idx][field] = val;
      }
      saveSeriesStore();
    };

    window.removeSeriesWorld = function(idx) {
      ensureSeriesCollections();
      _seriesStore.worlds.splice(idx, 1);
      saveSeriesStore();
      renderSeriesWorldsUI();
    };

    function renderSeriesCharactersUI() {
      ensureSeriesCollections();
      const box = document.getElementById('swCharactersBox');
      const cnt = document.getElementById('swCharCount');
      if (cnt) cnt.textContent = `${_seriesStore.characters.length}`;
      if (!box) return;
      if (!_seriesStore.characters.length) {
        box.innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);">"+ Main (khud)", "+ Dost", ya "+ Anime character" se characters jodein.</div>`;
        return;
      }
      box.innerHTML = _seriesStore.characters.map((ch, idx) => {
        const kind = ch.kind || 'anime';
        const badgeTxt = kind === 'self' ? 'Main (Khud)' : kind === 'friend' ? 'Dost' : 'Anime Char';
        return `
          <div style="padding:8px 9px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid var(--border);display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span class="route-pill" style="padding:2px 8px;font-size:10.5px;">${escapeHtml(badgeTxt)}${ch.cachedAt ? ' · Cached ✓' : ''}</span>
              <div style="display:flex;gap:4px;">
                ${kind === 'anime' ? `<button type="button" class="extracted-btn" data-act="lookupAndCacheSeriesCharacter" data-arg="${idx}">🔍 Lookup & Save</button>` : ''}
                <button type="button" class="delete-chat-btn" data-act="removeSeriesCharacter" data-arg="${idx}" title="Remove">✕</button>
              </div>
            </div>
            <div style="display:flex;gap:6px;">
              <input class="field-input" style="flex:1;padding:7px 9px;font-size:12.5px;" type="text" placeholder="Naam" value="${escapeHtml(ch.name || '')}" data-sw-kind="char" data-sw-idx="${idx}" data-sw-field="name" />
              ${kind === 'anime' ? `<input class="field-input" style="flex:1;padding:7px 9px;font-size:12.5px;" type="text" placeholder="Anime ka naam" value="${escapeHtml(ch.anime || '')}" data-sw-kind="char" data-sw-idx="${idx}" data-sw-field="anime" />` : ''}
            </div>
            <input class="field-input" style="padding:7px 9px;font-size:12px;" type="text" placeholder="${kind === 'self' ? 'Aapka role / power / entry (e.g. Sarada ka judwa bhai, Ice Emperor saath)' : 'Role / note / personality'}" value="${escapeHtml(ch.profile || '')}" data-sw-kind="char" data-sw-idx="${idx}" data-sw-field="profile" />
          </div>
        `;
      }).join('');
    }

    window.updateSeriesCharacter = function(idx, field, val) {
      ensureSeriesCollections();
      if (!_seriesStore.characters[idx]) return;
      _seriesStore.characters[idx][field] = val;
      saveSeriesStore();
    };

    window.removeSeriesCharacter = function(idx) {
      ensureSeriesCollections();
      _seriesStore.characters.splice(idx, 1);
      saveSeriesStore();
      renderSeriesCharactersUI();
    };

    window.lookupAndCacheSeriesCharacter = async function(idx) {
      ensureSeriesCollections();
      const ch = _seriesStore.characters[idx];
      if (!ch) return;
      const name = (ch.name || '').trim();
      const anime = (ch.anime || '').trim();
      if (!name) return showToast('Pehle character ka naam likhein');

      if (ch.cachedAt && ch.profile && ch.profile.trim().length > 15) {
        showToast(`${name} pehle se saved hai (re-search skip)`);
        return;
      }

      appendSwLog(`Searching "${name}"${anime ? ` (${anime})` : ''} once for cache...`);
      try {
        let info = '';
        try {
          const queryTerm = anime ? `${name} ${anime}` : name;
          const wRes = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(queryTerm)}`, {}, 6500);
          if (wRes.ok) {
            const wJson = await wRes.json();
            if (wJson?.extract) info = wJson.extract.slice(0, 340);
          }
        } catch (__e) { __itachiSilent(__e); }

        if (!info) {
          const aiSlot = state.slots.find(s => isSlotReady(s));
          if (aiSlot) {
            const r = await callSlot(
              aiSlot,
              [{ role: 'user', text: `Give a concise 2-line character profile (role, powers/traits, bond) for "${name}"${anime ? ` from anime "${anime}"` : ''}.` }],
              [],
              'Reply concisely in 2 lines.',
              false,
              true
            );
            info = (r?.text || '').trim().slice(0, 340);
          }
        }

        if (!info) info = `Saved anime character ${name}${anime ? ` (${anime})` : ''}.`;
        ch.profile = sanitizeSensitiveIdsText(info);
        ch.cachedAt = getTodayISTKey();
        saveSeriesStore();
        renderSeriesCharactersUI();
        appendSwLog(`Character "${name}" cached & saved ✓`);
        showToast(`Saved: ${name}`);
      } catch (err) {
        showToast(err?.message || 'Character lookup failed');
      }
    };

    async function fetchAnimeCanonEpisodeSynopsis(animeName, overallEpNum) {
      const cleanAnime = String(animeName || '').trim();
      const epNo = Math.max(1, parseInt(overallEpNum, 10) || 1);
      if (!cleanAnime) return '';
      appendSwLog(`Searching ${cleanAnime} overall episode #${epNo} synopsis...`);
      try {
        const res = await fetchWithTimeout(
          `https://s.jina.ai/${encodeURIComponent(`${cleanAnime} episode ${epNo} plot summary synopsis`)}`,
          { headers: { 'Accept': 'text/plain' } },
          9000
        );
        if (res.ok) {
          const txt = await res.text();
          if (txt && txt.trim().length > 40) {
            appendSwLog(`Fetched ${cleanAnime} Ep #${epNo} reference ✓`);
            return txt.trim().slice(0, 1500);
          }
        }
      } catch (__e) { __itachiSilent(__e); }
      return `Anime: ${cleanAnime} · Overall Episode #${epNo} (across all seasons).`;
    }

    function buildSeriesContextBlock(epNum) {
      ensureSeriesCollections();
      const parts = [];
      if (_seriesStore.setting) {
        parts.push(`[TIME / PLACE / WEATHER]: ${_seriesStore.setting}`);
      }
      if (_seriesStore.worlds.length) {
        parts.push(
          '[ANIME WORLDS — OVERALL EPISODE ACROSS ALL SEASONS]:\n' +
          _seriesStore.worlds.map(w => `- ${w.anime || 'Anime'} (Overall Episode #${w.nextEpisode || 1})`).join('\n')
        );
      }
      if (_seriesStore.characters.length) {
        parts.push(
          '[CAST — SELF CHARACTER, FRIENDS & ANIME CHARACTERS]:\n' +
          _seriesStore.characters.map(c => {
            const tag = c.kind === 'self' ? 'USER SELF CHARACTER' : c.kind === 'friend' ? 'FRIEND' : 'ANIME CHARACTER';
            return `- [${tag}] ${c.name || 'Unnamed'}${c.anime ? ` (${c.anime})` : ''}: ${c.profile || 'Active in story'}`;
          }).join('\n')
        );
      }
      if (_seriesStore.ledger.length) {
        parts.push(
          '[HAMARE BADLAV — DIVERGENCES FROM CANON THAT CARRY FORWARD]:\n' +
          _seriesStore.ledger.map((item, i) => `${i + 1}. ${item}`).join('\n')
        );
      }
      const prevEps = (_seriesStore.episodes || []).slice(-4);
      if (prevEps.length) {
        parts.push(
          '[PREVIOUS EPISODES MEMORY]:\n' +
          prevEps.map(ep => `--- Episode #${ep.number} (${ep.date || ''}) ---\n${String(ep.content || '').slice(0, 1200)}`).join('\n\n')
        );
      }
      return parts.join('\n\n');
    }

    function downloadSeriesEpisodeFile(epObj) {
      const titleSlug = (_seriesStore.title || 'itachi-series').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'series';
      const fname = `${titleSlug}-episode-${epObj.number}.txt`;
      const body = [
        `Series: ${_seriesStore.title || 'Untitled Series'}`,
        `Episode: #${epObj.number}`,
        `Date: ${epObj.date || getTodayISTKey()}`,
        epObj.anime ? `Anime World: ${epObj.anime} (Overall Ep #${epObj.overallEpisode || epObj.number})` : '',
        epObj.advisors?.length ? `Advisors: ${epObj.advisors.join(', ')}` : '',
        '========================================',
        '',
        epObj.content || ''
      ].filter(x => x !== undefined).join('\n');
      const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(`Downloaded ${fname}`);
    }

    function downloadAllSeriesEpisodesFile() {
      const eps = _seriesStore.episodes || [];
      if (!eps.length) return showToast('Pehle koi episode banayein');
      const titleSlug = (_seriesStore.title || 'itachi-series').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'series';
      const fname = `${titleSlug}-all-episodes.txt`;
      const body = eps.map(ep => [
        `========================================`,
        `EPISODE #${ep.number} (${ep.date || ''})`,
        `========================================`,
        ep.content || ''
      ].join('\n')).join('\n\n');
      const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(`Downloaded ${fname}`);
    }

    window.viewSavedSeriesEpisode = function(idx) {
      const ep = (_seriesStore.episodes || [])[idx];
      if (!ep) return;
      currentPreviewHtml = '';
      currentViewerUrl = '';
      previewTitle.textContent = `${_seriesStore.title || 'Series'} · Ep #${ep.number}`;
      previewDownloadBtn.style.display = 'none';
      previewFallbackBar.classList.remove('visible');
      document.getElementById('sandboxDebugBar')?.classList.remove('visible');
      previewFrame.removeAttribute('src');
      previewFrame.srcdoc = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,-apple-system,sans-serif;background:#0b0b0f;color:#f4f4f6;padding:20px;line-height:1.7;font-size:15px;white-space:pre-wrap;word-break:break-word;}h2{margin-bottom:12px;font-size:18px;}</style></head><body><h2>Episode #${escapeHtml(String(ep.number))}</h2>${escapeHtml(ep.content || '')}</body></html>`;
      previewModal.classList.add('open');
    };

    window.deleteSavedSeriesEpisode = function(idx) {
      if (!Array.isArray(_seriesStore.episodes)) return;
      _seriesStore.episodes.splice(idx, 1);
      saveSeriesStore();
      renderSeriesWriterUI();
      showToast('Episode removed');
    };

    function renderSeriesWriterUI() {
      syncSeriesFormFieldsFromStore();
      renderSeriesWorldsUI();
      renderSeriesCharactersUI();

      const eps = _seriesStore.episodes || [];
      const nextEp = eps.length + 1;
      const epBadge = document.getElementById('swEpisodeBadge');
      const cntBadge = document.getElementById('swSavedCountBadge');
      const roundsInfo = document.getElementById('swRoundsInfo');
      if (epBadge) epBadge.textContent = `Episode #${nextEp}`;
      if (cntBadge) cntBadge.textContent = `${eps.length} episode${eps.length === 1 ? '' : 's'}`;

      const colabSlot = getColabSlot();
      const nonGemini = state.slots.filter(s => s.type !== 'gemini');
      const activeAdvisors = nonGemini.filter(s => {
        if (!isSlotReady(s)) return false;
        if (colabSlot && s.id === colabSlot.id && !_seriesStore.includeColab) return false;
        return true;
      });
      if (roundsInfo) {
        roundsInfo.textContent = `${Math.min(activeAdvisors.length + 1, SERIES_MAX_AI_MSGS)}/${SERIES_MAX_AI_MSGS} AI msgs max`;
      }

      const collabBox = document.getElementById('swCollaboratorsBox');
      if (collabBox) {
        if (!nonGemini.length) {
          collabBox.innerHTML = `<span style="font-size:11.5px;color:var(--text-muted);">No extra AIs configured</span>`;
        } else {
          collabBox.innerHTML = nonGemini.map(s => {
            const ready = isSlotReady(s);
            const selected = !_seriesStore.selectedCollabIds?.length || _seriesStore.selectedCollabIds.includes(s.id);
            return `
              <button type="button" class="collab-tab-btn ${selected && ready ? 'active' : ''}" style="opacity:${ready ? '1' : '0.5'};" data-act="toggleSeriesCollab" data-arg="${s.id}">
                ${ready ? '✓' : '○'} ${escapeHtml(s.name)}
              </button>
            `;
          }).join('');
        }
      }

      const listEl = document.getElementById('swEpisodeList');
      if (listEl) {
        if (!eps.length) {
          listEl.innerHTML = `<div style="font-size:12px;color:var(--text-muted);">Abhi koi episode save nahi hai. Upar se Episode #1 generate karein.</div>`;
        } else {
          listEl.innerHTML = eps.map((ep, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,0.03);border:1px solid var(--border);font-size:12px;">
              <div style="min-width:0;flex:1;">
                <div style="font-weight:600;color:var(--text);">Episode #${ep.number} ${ep.anime ? `· ${escapeHtml(ep.anime)} Ep #${escapeHtml(String(ep.overallEpisode || ''))}` : ''}</div>
                <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(ep.date || '')} · ${(ep.content || '').length} chars</div>
              </div>
              <button type="button" class="extracted-btn" data-act="viewSavedSeriesEpisode" data-arg="${idx}">Read</button>
              <button type="button" class="extracted-btn" data-act="downloadSeriesEpisodeFile" data-arg="${idx}">⬇</button>
              <button type="button" class="delete-chat-btn" data-act="deleteSavedSeriesEpisode" data-arg="${idx}" title="Delete">✕</button>
            </div>
          `).join('');
        }
      }
    }

    window.toggleSeriesCollab = function(slotId) {
      const readyIds = state.slots.filter(s => s.type !== 'gemini' && isSlotReady(s)).map(s => s.id);
      let cur = Array.isArray(_seriesStore.selectedCollabIds) && _seriesStore.selectedCollabIds.length
        ? [..._seriesStore.selectedCollabIds]
        : [...readyIds];
      if (cur.includes(slotId)) {
        cur = cur.filter(id => id !== slotId);
      } else {
        cur.push(slotId);
      }
      _seriesStore.selectedCollabIds = cur;
      saveSeriesStore();
      renderSeriesWriterUI();
    };

    async function generateNextSeriesEpisode(isAutoDaily = false) {
      if (_swRunning) return showToast('Episode already generating...');
      captureSeriesFormFieldsToStore();

      const geminiSlot = state.slots.find(s => s.type === 'gemini' && isSlotReady(s));
      if (!geminiSlot) {
        return showToast('Pehle Slot 1 (Gemini) mein API Key jodein');
      }

      _swRunning = true;
      const genBtn = document.getElementById('swGenerateEpisodeBtn');
      if (genBtn) { genBtn.disabled = true; genBtn.textContent = '⏳ Writing...'; }

      try {
        if (!_seriesStore.title) _seriesStore.title = 'Crossover Chronicles';
        const userNote = (document.getElementById('swPromptInput')?.value || '').trim();
        if (userNote && !_seriesStore.ledger.includes(userNote)) {
          _seriesStore.ledger.push(userNote);
          if (_seriesStore.ledger.length > 60) _seriesStore.ledger.shift();
        }

        const epNum = (_seriesStore.episodes?.length || 0) + 1;
        let activeAnime = '';
        let activeOverallEp = epNum;
        let canonSynopsis = '';

        if (_seriesStore.worlds.length) {
          const wIdx = (epNum - 1) % _seriesStore.worlds.length;
          const worldObj = _seriesStore.worlds[wIdx];
          activeAnime = (worldObj.anime || '').trim();
          activeOverallEp = Math.max(1, parseInt(worldObj.nextEpisode, 10) || epNum);
          if (activeAnime) {
            canonSynopsis = await fetchAnimeCanonEpisodeSynopsis(activeAnime, activeOverallEp);
            worldObj.nextEpisode = activeOverallEp + 1;
          }
        }

        const continuity = buildSeriesContextBlock(epNum);
        let aiCallsUsed = 0;
        const advisorNotes = [];
        const advisorNames = [];

        const colabSlot = getColabSlot();
        const candidateAdvisors = getConnectedSlots().filter(s => {
          if (s.type === 'gemini') return false;
          if (colabSlot && s.id === colabSlot.id && !_seriesStore.includeColab) return false;
          if (_seriesStore.selectedCollabIds?.length && !_seriesStore.selectedCollabIds.includes(s.id)) return false;
          return true;
        });

        appendSwLog(`Episode #${epNum} started · Main Brain: ${geminiSlot.name}`);

        for (const adv of candidateAdvisors) {
          if (aiCallsUsed >= SERIES_MAX_AI_MSGS - 2) break;
          aiCallsUsed += 1;
          appendSwLog(`Asking ${adv.name} for episode ideas (${aiCallsUsed}/${SERIES_MAX_AI_MSGS})...`);
          try {
            const advPrompt = [
              `Series: "${_seriesStore.title}"`,
              _seriesStore.premise ? `Premise/Rules:\n${_seriesStore.premise}` : '',
              activeAnime ? `Anime World: ${activeAnime} · Overall Episode #${activeOverallEp}` : '',
              canonSynopsis ? `Anime Episode Synopsis:\n${canonSynopsis}` : '',
              `Target: Episode #${epNum} (~${_seriesStore.wordTarget || 1500} words)`,
              userNote ? `Writer Direction:\n${userNote}` : '',
              continuity,
              'Give 3 sharp, grounded scene beats and 1 clever tactical turning point for THIS episode only. Do NOT introduce or tease any future characters who are not in this episode. Show personality through action and dialogue only.'
            ].filter(Boolean).join('\n\n');

            const r = await callSlot(
              adv,
              [{ role: 'user', text: advPrompt }],
              [],
              'You are an elite anime story editor. Give concise, grounded scene beats that respect character restraint, pacing, and zero premature spoilers.',
              false,
              true
            );
            if (r?.text?.trim()) {
              advisorNotes.push(`[Advice from ${adv.name}]:\n${r.text.trim().slice(0, 700)}`);
              advisorNames.push(adv.name);
              appendSwLog(`${adv.name} replied ✓`);
            }
          } catch (e) {
            appendSwLog(`${adv.name} skipped (${(e?.message || 'error').slice(0, 32)})`);
          }
        }

        aiCallsUsed += 1;
        appendSwLog(`Gemini writing Episode #${epNum} (${aiCallsUsed}/${SERIES_MAX_AI_MSGS})...`);
        const geminiPrompt = [
          `You are the MASTER LIGHT-NOVEL & ANIME WRITER crafting Episode #${epNum} of "${_seriesStore.title}" completely in natural, cinematic Hindi (Devanagari).`,
          `CRITICAL CRAFT RULES (INTERNAL ONLY — NEVER MENTION THESE RULES IN THE STORY):\n1. SHOW, DON'T TELL: Reveal personality, calmness, intelligence, and strength purely through scenes, micro-expressions, body language, and sharp dialogue. NEVER write meta-narration like "वह कम बोलता है", "वह क्रूर नहीं है", "उसकी आँखें लाल नहीं होतीं", or "उसका आईक्यू बहुत ज़्यादा है".\n2. ZERO PREMATURE SPOILERS OR CAMEOS: Never tease, hint at, or name any future character who is not scheduled to enter in THIS episode.\n3. CLEAN NATURAL HINDI: Write fluid, vivid Devanagari Hindi with crisp spoken dialogue. NEVER put English translations in brackets like "(Onlookers)" or "(Instant spatial relocation)".\n4. EPISODE STRUCTURE (~${_seriesStore.wordTarget || 1500} words):\n   - 6 to 8 cinematic scenes with at least 40% natural dialogue\n   - Strong opening hook, clear mid-episode turning point, and a gripping cliffhanger grounded ONLY in the current arc\n   - Strict continuity with previous episodes and all canon divergences\n5. End with exactly 3 short bullet lines titled "Continuity Notes:" summarizing only what actually happened in THIS episode.`,
          _seriesStore.premise ? `Series Premise & Rules:\n${_seriesStore.premise}` : '',
          activeAnime ? `Anime World & Canon Reference: ${activeAnime} · Overall Episode #${activeOverallEp} (across all seasons)` : '',
          canonSynopsis ? `Fetched Anime Episode Synopsis:\n${canonSynopsis}` : '',
          continuity,
          advisorNotes.length ? `Co-AI Scene Ideas (use only what fits the rules above):\n${advisorNotes.join('\n\n')}` : '',
          userNote ? `Writer Direction for Episode #${epNum}:\n${userNote}` : '',
          `Now write Episode #${epNum} directly from Scene 1 with zero meta-commentary.`
        ].filter(Boolean).join('\n\n');

        const finalRes = await callSlot(
          geminiSlot,
          [{ role: 'user', text: geminiPrompt }],
          [],
          'You are an acclaimed Hindi anime light-novel author. Write immersive, natural, cinematic episodes strictly using show-dont-tell with zero meta-narration and zero English words in brackets.',
          false,
          false
        );

        const epText = sanitizeSensitiveIdsText((finalRes?.text || '').trim());
        if (!epText) throw new Error('Gemini returned empty episode text');

        const epObj = {
          number: epNum,
          date: getTodayISTKey(),
          anime: activeAnime,
          overallEpisode: activeOverallEp,
          advisors: advisorNames,
          aiCallsUsed,
          content: epText
        };
        _seriesStore.episodes.push(epObj);
        if (isAutoDaily) _seriesStore.lastAutoDate = getTodayISTKey();
        saveSeriesStore();
        renderSeriesWriterUI();
        appendSwLog(`Episode #${epNum} saved! (${aiCallsUsed}/${SERIES_MAX_AI_MSGS} AI msgs used)`);
        downloadSeriesEpisodeFile(epObj);
      } catch (err) {
        appendSwLog(`Error: ${err?.message || 'Failed to generate episode'}`);
        showToast(err?.message || 'Series generation failed');
      } finally {
        _swRunning = false;
        if (genBtn) { genBtn.disabled = false; genBtn.textContent = '▶ Generate Next Episode'; }
      }
    }

    async function pushSeriesConfigToWorker() {
      captureSeriesFormFieldsToStore();
      saveSeriesStore();
      const wUrl = (_seriesStore.workerUrl || _customWorkerUrl || '').trim().replace(/\/+$/, '');
      if (!wUrl) return showToast('Pehle Worker URL likhein');
      appendSwLog(`Pushing series config to ${wUrl}/config ...`);
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (_customWorkerToken) headers['X-Nexa-Key'] = _customWorkerToken;
        const res = await fetchWithTimeout(`${wUrl}/config`, {
          method: 'POST',
          headers,
          body: JSON.stringify(_seriesStore)
        }, 12000);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        appendSwLog('Worker config synced ✓');
        showToast('Config sent to Worker');
      } catch (e) {
        appendSwLog(`Config push failed: ${e?.message || 'error'}`);
        showToast(`Worker error: ${e?.message || 'failed'}`);
      }
    }

    async function pullSeriesEpisodesFromWorker() {
      captureSeriesFormFieldsToStore();
      const wUrl = (_seriesStore.workerUrl || _customWorkerUrl || '').trim().replace(/\/+$/, '');
      if (!wUrl) return showToast('Pehle Worker URL likhein');
      appendSwLog(`Pulling episodes from ${wUrl}/episodes ...`);
      try {
        const headers = {};
        if (_customWorkerToken) headers['X-Nexa-Key'] = _customWorkerToken;
        const res = await fetchWithTimeout(`${wUrl}/episodes`, { headers }, 12000);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data?.episodes) && data.episodes.length) {
          _seriesStore.episodes = data.episodes;
          saveSeriesStore();
          renderSeriesWriterUI();
          appendSwLog(`Pulled ${data.episodes.length} episode(s) from Worker ✓`);
          showToast(`Pulled ${data.episodes.length} episodes`);
        } else {
          appendSwLog('Worker has 0 saved episodes yet.');
          showToast('No remote episodes yet');
        }
      } catch (e) {
        appendSwLog(`Pull failed: ${e?.message || 'error'}`);
        showToast(`Pull error: ${e?.message || 'failed'}`);
      }
    }

    async function runSeriesWorkerNow() {
      captureSeriesFormFieldsToStore();
      saveSeriesStore();
      const wUrl = (_seriesStore.workerUrl || _customWorkerUrl || '').trim().replace(/\/+$/, '');
      if (!wUrl) return showToast('Pehle Worker URL likhein');
      appendSwLog(`Triggering ${wUrl}/run-now ...`);
      try {
        const headers = {};
        if (_customWorkerToken) headers['X-Nexa-Key'] = _customWorkerToken;
        await fetchWithTimeout(`${wUrl}/config`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(_seriesStore)
        }, 10000).catch(() => {});
        const res = await fetchWithTimeout(`${wUrl}/run-now`, { headers }, 25000);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data?.episode) {
          const exists = (_seriesStore.episodes || []).some(x => x.number === data.episode.number);
          if (!exists) _seriesStore.episodes.push(data.episode);
          saveSeriesStore();
          renderSeriesWriterUI();
          appendSwLog(`Worker generated Episode #${data.episode.number} ✓`);
          showToast(`Worker Ep #${data.episode.number} ready`);
        }
      } catch (e) {
        appendSwLog(`Worker test failed: ${e?.message || 'error'}`);
        showToast(`Worker test error: ${e?.message || 'failed'}`);
      }
    }

    function openSeriesWorkerCodeModal() {
      currentPreviewHtml = '';
      currentViewerUrl = '';
      previewTitle.textContent = 'Cloudflare Series Worker Code';
      previewDownloadBtn.style.display = 'none';
      previewFallbackBar.classList.remove('visible');
      document.getElementById('sandboxDebugBar')?.classList.remove('visible');
      previewFrame.removeAttribute('src');
      previewFrame.srcdoc = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#09090d;color:#e4e4e7;padding:16px;font-size:12.5px;line-height:1.5;}pre{white-space:pre-wrap;word-break:break-word;background:#111118;padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,0.12);}button{padding:8px 14px;border-radius:9px;border:none;background:#fff;color:#09090d;font-weight:700;cursor:pointer;margin-bottom:10px;}</style></head><body><button id="copyBtn">Copy Worker Code</button><pre id="c">${escapeHtml(CF_WORKER_CRON_CODE)}</pre><script>document.getElementById('copyBtn').addEventListener('click',function(){navigator.clipboard?.writeText(document.getElementById('c').innerText);this.textContent='Copied ✓';});<\/script></body></html>`;
      previewModal.classList.add('open');
    }

    setInterval(() => {
      if (!_seriesStore.dailyAuto || _swRunning || isGenerating) return;
      const todayKey = getTodayISTKey();
      if (_seriesStore.lastAutoDate !== todayKey && state.slots.some(s => s.type === 'gemini' && isSlotReady(s))) {
        generateNextSeriesEpisode(true);
      }
    }, 60000);

    document.getElementById('openSeriesWriterBtn')?.addEventListener('click', () => {
      closeDrawer();
      renderSeriesWriterUI();
      document.getElementById('seriesWriterSheet')?.classList.add('open');
    });
    document.getElementById('closeSeriesWriterSheet')?.addEventListener('click', () => {
      captureSeriesFormFieldsToStore();
      saveSeriesStore();
      document.getElementById('seriesWriterSheet')?.classList.remove('open');
    });
    document.getElementById('seriesWriterSheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'seriesWriterSheet') {
        captureSeriesFormFieldsToStore();
        saveSeriesStore();
        e.target.classList.remove('open');
      }
    });

    document.getElementById('swAddWorldBtn')?.addEventListener('click', () => {
      ensureSeriesCollections();
      _seriesStore.worlds.push({ anime: '', nextEpisode: (_seriesStore.episodes?.length || 0) + 1 });
      saveSeriesStore();
      renderSeriesWorldsUI();
    });

    document.getElementById('swAddSelfBtn')?.addEventListener('click', () => {
      ensureSeriesCollections();
      _seriesStore.characters.push({ kind: 'self', name: state.userName || 'Main', anime: '', profile: '' });
      saveSeriesStore();
      renderSeriesCharactersUI();
    });

    document.getElementById('swAddFriendBtn')?.addEventListener('click', () => {
      ensureSeriesCollections();
      _seriesStore.characters.push({ kind: 'friend', name: '', anime: '', profile: '' });
      saveSeriesStore();
      renderSeriesCharactersUI();
    });

    document.getElementById('swAddAnimeBtn')?.addEventListener('click', () => {
      ensureSeriesCollections();
      _seriesStore.characters.push({ kind: 'anime', name: '', anime: '', profile: '' });
      saveSeriesStore();
      renderSeriesCharactersUI();
    });

    document.getElementById('swWorkerToggle')?.addEventListener('change', (e) => {
      captureSeriesFormFieldsToStore();
      _seriesStore.workerEnabled = !!e.target.checked;
      saveSeriesStore();
      renderSeriesWriterUI();
      showToast(_seriesStore.workerEnabled ? 'Worker Cron ON' : 'Worker Cron OFF');
    });

    document.getElementById('swWorkerPushBtn')?.addEventListener('click', pushSeriesConfigToWorker);
    document.getElementById('swWorkerPullBtn')?.addEventListener('click', pullSeriesEpisodesFromWorker);
    document.getElementById('swWorkerRunBtn')?.addEventListener('click', runSeriesWorkerNow);
    document.getElementById('swWorkerCodeBtn')?.addEventListener('click', openSeriesWorkerCodeModal);

    document.getElementById('swDailyAutoToggle')?.addEventListener('change', (e) => {
      _seriesStore.dailyAuto = !!e.target.checked;
      saveSeriesStore();
      showToast(_seriesStore.dailyAuto ? 'Daily 1-Episode Auto ON' : 'Daily Auto OFF');
    });
    document.getElementById('swIncludeColabToggle')?.addEventListener('change', (e) => {
      _seriesStore.includeColab = !!e.target.checked;
      saveSeriesStore();
    });
    document.getElementById('swGenerateEpisodeBtn')?.addEventListener('click', () => generateNextSeriesEpisode(false));
    document.getElementById('swDownloadLatestBtn')?.addEventListener('click', () => {
      const eps = _seriesStore.episodes || [];
      if (!eps.length) return showToast('Pehle koi episode banayein');
      downloadSeriesEpisodeFile(eps[eps.length - 1]);
    });
    document.getElementById('swExportAllBtn')?.addEventListener('click', downloadAllSeriesEpisodesFile);

    // Real-time auto-save for every Series Writer field (fixes back/reopen & delete-then-retype bugs)
    (function bindSeriesWriterAutoSave() {
      const swAutoIds = [
        'swSeriesTitle',
        'swPremiseInput',
        'swSettingInput',
        'swLengthSelect',
        'swLedgerInput',
        'swPromptInput',
        'swWorkerUrlInput'
      ];
      let _swSaveTimer = null;
      function saveSwImmediately() {
        clearTimeout(_swSaveTimer);
        captureSeriesFormFieldsToStore();
        saveSeriesStore();
      }
      swAutoIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => {
          captureSeriesFormFieldsToStore();
          clearTimeout(_swSaveTimer);
          _swSaveTimer = setTimeout(saveSeriesStore, 150);
        });
        el.addEventListener('change', saveSwImmediately);
        el.addEventListener('blur', saveSwImmediately);
      });
      window.addEventListener('pagehide', saveSwImmediately);
      window.addEventListener('beforeunload', saveSwImmediately);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') saveSwImmediately();
      });
    })();
