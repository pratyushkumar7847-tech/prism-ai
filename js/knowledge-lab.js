/* ===== Knowledge Lab: RAG (BM25) + Evals + GitHub agent tool + MCP client ===== */
  (function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_TOTAL = 300000, MAX_DOC = 120000;
    const STOP = new Set('the a an and or of to in is are was were be for on at by with as it this that from you he she they we ka ki ke hai hain ko se me mein par aur ya ek yeh ye wo woh'.split(' '));

    function kb() {
      if (!state.kb || typeof state.kb !== 'object') state.kb = { docs: [], agent: true };
      if (!Array.isArray(state.kb.docs)) state.kb.docs = [];
      if (typeof state.kb.agent !== 'boolean') state.kb.agent = true;
      return state.kb;
    }

    // ---------- RAG pipeline: 1) Chunking -> 2) Embedding -> 3) Vector DB -> 4) Retrieval ----------
    // Embedding local hai (shabd + 3-akshar tukdon ka hashed vector): spelling/shabd milata hai, gehra matlab nahi.
    const DIM = 1024;
    const QSTOP = new Set('का की के है हैं था थे थी क्या कौन कौनसा कितना कितनी कितने कहाँ कब कैसे क्यों में से को ने पर और या यह वह ये वे इस उस एक भी तो ही नहीं बताओ बताइए बताएं लिए बारे मेरा मेरी मेरे करें करो kya kaun kitna kitni kitne kahan kab kaise kyun kyu hai tha thi batao bataiye bare liye mera meri mere karu karo kare is us how what who where when why which tell me about my do does can please'.split(' '));
    function norm(s) { return String(s || '').normalize('NFD').replace(/़/g, '').normalize('NFC').toLowerCase(); }
    function tok(s) {
      // \p{M} zaroori hai, warna Hindi matra par shabd toot jaate hain
      return (norm(s).match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter((w) => w.length > 1 && !STOP.has(w) && !QSTOP.has(w));
    }
    // 1. Chunking: vakya ki seema par todo, agle chunk mein thoda overlap
    function chunkText(text, size = 600, overlap = 100) {
      const parts = [];
      String(text || '').replace(/\r/g, '').split(/(?<=[.!?।])\s+|\n+/).forEach((p) => {
        p = p.replace(/\s+/g, ' ').trim();
        while (p.length > size) {
          let cut = p.lastIndexOf(' ', size); if (cut < size / 2) cut = size;
          parts.push(p.slice(0, cut).trim()); p = p.slice(Math.max(1, cut - overlap)).trim();
        }
        if (p) parts.push(p);
      });
      const out = []; let cur = [], len = 0;
      for (const p of parts) {
        if (len && len + p.length + 1 > size) {
          out.push(cur.join(' '));
          const last = cur[cur.length - 1];
          cur = last.length <= overlap && last.length + p.length < size ? [last] : []; len = cur.length ? last.length : 0;
        }
        cur.push(p); len += p.length + (len ? 1 : 0);
      }
      if (cur.length) out.push(cur.join(' '));
      return out;
    }
    // 2. Embedding
    function embed(text) {
      const v = new Float32Array(DIM);
      const add = (f, w) => { let h = 2166136261; for (let i = 0; i < f.length; i++) { h ^= f.charCodeAt(i); h = Math.imul(h, 16777619); } h >>>= 0; v[h % DIM] += (h & 0x80000000) ? -w : w; };
      for (const word of tok(text)) { add('w:' + word, 1); const t = ' ' + word + ' '; for (let i = 0; i + 3 <= t.length; i++) add(t.slice(i, i + 3), 0.35); }
      let n = 0; for (let i = 0; i < DIM; i++) n += v[i] * v[i];
      n = Math.sqrt(n) || 1; for (let i = 0; i < DIM; i++) v[i] /= n;
      return v;
    }
    // 3. Vector DB (IndexedDB mein vectors saved; band hone par bhi rehte hain)
    let _vdbP = null;
    function vdb() {
      return _vdbP || (_vdbP = new Promise((res, rej) => { const r = indexedDB.open('itachi_vdb_v1', 1); r.onupgradeneeded = () => r.result.createObjectStore('vec', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    }
    function vdbWrite(fn) { vdb().then((db) => fn(db.transaction('vec', 'readwrite').objectStore('vec'))).catch(() => {}); }
    const cache = new Map();
    const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) + ':' + s.length; };
    const cacheReady = vdb().then((db) => new Promise((res) => { const q = db.transaction('vec').objectStore('vec').getAll(); q.onsuccess = () => { (q.result || []).forEach((r) => { if (!cache.has(r.id)) cache.set(r.id, r); }); res(); }; q.onerror = () => res(); })).catch(() => {});
    function indexDoc(id, chunks) {
      const hash = hashStr(chunks.map((c) => c.text).join('\u0001'));
      let r = cache.get(id);
      if (!r || r.hash !== hash) { r = { id, hash, vecs: chunks.map((c) => embed(c.text)) }; cache.set(id, r); vdbWrite((s) => s.put(r)); }
      if (!r.words || r.words.length !== chunks.length) r.words = chunks.map((c) => new Set(tok(c.text)));
      return r;
    }
    function dropVectors(id) { cache.delete(id); vdbWrite((s) => s.delete(id)); }
    let _vault = [];
    async function refreshVault() {
      await cacheReady;
      try {
        const db = await openNexaIdb();
        const all = await new Promise((res, rej) => { const q = db.transaction('files').objectStore('files').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
        _vault = all.filter((d) => d.chunks && d.chunks.length).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
      } catch (__e) { __itachiSilent(__e); }
      return _vault;
    }
    const kbDocs = () => kb().docs.map((d) => ({ id: d.id, name: d.name, chunks: chunkText(d.text).map((text, i) => ({ part: i + 1, text })) }));
    // 4. Retrieval: vector cosine + sawal ke shabdon ki coverage (hybrid)
    function rank(q, docs, k, minCov) {
      const qt = [...new Set(tok(q))];
      if (!qt.length) return [];
      const all = [];
      docs.forEach((d) => { const r = indexDoc(d.id, d.chunks); d.chunks.forEach((c, i) => all.push({ doc: d.name, n: c.part || i + 1, text: c.text, vec: r.vecs[i], words: r.words[i] })); });
      if (!all.length) return [];
      const has = (words, w) => words.has(w) || (w.length >= 4 && [...words].some((x) => x.length >= 4 && (x.startsWith(w) || w.startsWith(x))));
      const hit = all.map((c) => qt.map((w) => has(c.words, w)));
      const idf = qt.map((_, j) => Math.log(1 + all.length / (1 + hit.reduce((s, h) => s + (h[j] ? 1 : 0), 0))));
      const total = idf.reduce((a, b) => a + b, 0), qv = embed(q), seen = new Set();
      return all.map((c, i) => {
        let dot = 0; for (let j = 0; j < DIM; j++) dot += qv[j] * c.vec[j];
        const cov = idf.reduce((s, x, j) => s + (hit[i][j] ? x : 0), 0) / total;
        return { doc: c.doc, n: c.n, text: c.text, cov, score: +(0.6 * cov + 0.4 * Math.max(0, dot)).toFixed(2) };
      }).filter((x) => x.cov >= minCov).sort((a, b) => b.score - a.score)
        .filter((x) => !seen.has(x.text) && seen.add(x.text)).slice(0, k);
    }
    function search(q, k = 4) { return rank(q, kbDocs(), k, 0.3); }
    async function query(q, k = 4, minCov = 0.34) {
      await refreshVault();
      return rank(q, _vault.map((d) => ({ id: d.id, name: d.name, chunks: d.chunks })).concat(kb().agent ? kbDocs() : []), k, minCov);
    }
    // Offline jawab: model likhta nahi, document se sabse milte vakya dikhata hai
    async function answer(q) {
      const hits = await query(q, 1, 0.6);
      if (!hits.length) return null;
      const h = hits[0], qt = tok(q);
      const sents = h.text.split(/(?<=[.!?।])\s+/);
      const scores = sents.map((s) => { const w = tok(s); return qt.filter((x) => w.some((y) => y === x || (x.length >= 4 && y.startsWith(x)))).length; });
      const best = scores.indexOf(Math.max(...scores));
      return '📄 **' + h.doc + ' · Part ' + h.n + '** se mila (offline mode document ka hissa dikhata hai, naya jawab nahi likhta):\n\n' + sents.slice(best, best + 2).join(' ').slice(0, 500);
    }
    async function removeVaultDoc(id) {
      try { const db = await openNexaIdb(); await new Promise((res) => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').delete(id); t.oncomplete = res; t.onerror = res; }); } catch (__e) { __itachiSilent(__e); }
      dropVectors(id); await refreshVault(); render();
    }
    window.itachiRag = { search, query, answer, chunkText, tok, embed, indexDoc, refreshVault };

    // ---------- documents UI ----------
    function addDoc(name, text) {
      text = String(text || '').trim();
      if (text.length < 20) { showToast('Text bahut chhota hai'); return false; }
      const K = kb();
      const used = K.docs.reduce((a, d) => a + d.text.length, 0);
      const cut = text.length > MAX_DOC;
      text = text.slice(0, MAX_DOC);
      if (used + text.length > MAX_TOTAL) { showToast('Knowledge limit full — kuch doc delete karo'); return false; }
      K.docs.unshift({ id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: String(name || 'Document').slice(0, 60), text, ts: Date.now() });
      saveState(); render();
      showToast(cut ? K.docs[0].name + ': sirf pehle ' + Math.round(MAX_DOC / 1000) + 'K akshar jude' : 'Document added');
      return true;
    }
    function render() {
      const K = kb();
      const total = K.docs.reduce((a, d) => a + d.text.length, 0);
      const stats = $('klStats'); if (stats) stats.textContent = `${K.docs.length} docs · ${Math.round(total / 1000)}K/300K`;
      const badge = $('drawerKlBadge'); if (badge) badge.textContent = String(K.docs.length);
      const tg = $('klAgentToggle'); if (tg) tg.checked = K.agent;
      const list = $('klDocList');
      if (list) list.innerHTML = K.docs.length ? K.docs.map((d) =>
        `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.08));">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(d.name)} <span style="color:var(--text-muted);font-size:11px;">(${chunkText(d.text).length} chunks)</span></span>
          <button type="button" class="art-btn" data-kl-del="${escapeHtml(d.id)}">Delete</button></div>`).join('')
        : (_vault.length ? '' : '<div style="color:var(--text-muted);">Abhi koi document nahi hai.</div>');
      if (list && _vault.length) list.innerHTML += _vault.map((d) =>
        `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.08));">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(d.name)} <span style="color:var(--text-muted);font-size:11px;">(chat se · ${d.chunks.length} chunks)</span></span>
          <button type="button" class="art-btn" data-kl-vdel="${escapeHtml(d.id)}">Delete</button></div>`).join('');
      const pipe = $('klPipe');
      if (pipe) {
        const n = kbDocs().concat(_vault).reduce((a, d) => { indexDoc(d.id, d.chunks); return a + d.chunks.length; }, 0);
        pipe.innerHTML = `1. <b>Chunking</b>: ${n} tukde<br>2. <b>Embedding</b>: har tukde ka ${DIM} numbers wala vector<br>3. <b>Vector DB</b>: isi device par saved<br>4. <b>Retrieval</b>: sawal se milte tukde hi model ko jaate hain`;
      }
    }

    // ---------- test search ----------
    async function showSearch() {
      const q = ($('klQuery').value || '').trim(); const out = $('klSearchOut');
      if (!q) return;
      const hits = await query(q, 3);
      const all = kbDocs().concat(_vault).reduce((a, d) => a + d.chunks.reduce((x, c) => x + c.text.length, 0), 0);
      const sent = hits.reduce((a, h) => a + h.text.length, 0);
      out.innerHTML = hits.length ? `<div style="color:var(--text-muted);">Andazan tokens: saare documents ~${Math.ceil(all / 4)}, is sawal par bheje jaate ~${Math.ceil(sent / 4)}</div>` + hits.map((h) =>
        `<div style="padding:6px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.08));"><b>${escapeHtml(h.doc)} #${h.n}</b> <span style="color:var(--text-muted);">score ${h.score}</span><br>${escapeHtml(h.text.slice(0, 260))}${h.text.length > 260 ? '…' : ''}</div>`).join('')
        : 'Koi match nahi mila.';
    }

    // ---------- Evals ----------
    function parseEvals(t) {
      return String(t || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
        const parts = l.split('||');
        return { q: parts[0].trim(), exp: (parts.slice(1).join('||') || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) };
      }).filter((x) => x.q && x.exp.length).slice(0, 50);
    }
    let _evalStop = false, _evalRunning = false, _lastEval = null;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    async function runEvals() {
      if (_evalRunning) return;
      const cases = parseEvals($('klEvalInput').value);
      if (!cases.length) return showToast('Format: sawaal || keyword1, keyword2');
      if (!kb().docs.length) return showToast('Pehle koi document add karo');
      const slots = getConnectedSlots();
      if (!slots.length) return showToast('Koi API slot connected nahi');
      _evalRunning = true; _evalStop = false;
      $('klEvalRun').style.display = 'none'; $('klEvalStop').style.display = ''; $('klEvalCopy').style.display = 'none';
      const out = $('klEvalOut');
      const rows = []; let right = 0, hitOk = 0, errs = 0;
      const sys = 'Answer ONLY from the CONTEXT. If the answer is not in the context, reply exactly: not found. Be brief.';
      for (let i = 0; i < cases.length && !_evalStop; i++) {
        const c = cases[i];
        out.textContent = `Running ${i + 1}/${cases.length}...`;
        const hits = search(c.q, 4);
        const hit = c.exp.every((k) => hits.some((h) => h.text.toLowerCase().includes(k)));
        const ctx = hits.map((h, j) => `[${j + 1}] ${h.text}`).join('\n\n') || '(no context found)';
        let ans = '', err = '';
        for (const slot of slots.slice(0, 2)) {
          try {
            const r = await callSlot(slot, [{ role: 'user', text: `CONTEXT:\n${ctx}\n\nQUESTION: ${c.q}` }], [], sys, false, true);
            ans = String((r && r.text) || ''); err = ''; if (ans.trim()) break;
          } catch (e) { err = String((e && e.message) || e).slice(0, 80); }
        }
        const ok = !err && c.exp.every((k) => ans.toLowerCase().includes(k));
        if (err || !ans.trim()) errs++; else if (ok) right++;
        if (hit) hitOk++;
        rows.push({ index: i + 1, q: c.q, expected: c.exp, retrieved: hit, correct: ok, error: err || undefined, answer: ans.slice(0, 220) });
        await sleep(350);
      }
      const answered = rows.length - errs;
      const totalCases = rows.length;
      const pct = totalCases ? Math.round(right * 100 / totalCases) : 0;
      const failedList = rows.filter((r) => !r.error && !r.correct);
      _lastEval = { total: totalCases, answered, correct: right, failed: failedList.length, accuracyPct: pct, retrievalHit: hitOk, errors: errs, rows };
      out.innerHTML = `<div style="font-size:14px;margin-bottom:6px;"><b>Score: ${right}/${totalCases} (${pct}%)</b> · Answered: ${answered}/${totalCases} · Retrieval hit: ${hitOk}/${totalCases}${errs ? ' · Errors: ' + errs : ''}${_evalStop ? ' · (stopped)' : ''}</div>` +
        rows.map((r) => `<div>${r.error ? '⚠' : r.correct ? '✓' : '✗'} #${r.index} ${escapeHtml(r.q)} <span style="color:var(--text-muted);">${r.retrieved ? '[found]' : '[not retrieved]'}</span>${(!r.error && !r.correct) ? ` <span style="color:var(--amber);">[miss: ${escapeHtml(r.expected.join(', '))}]</span>` : ''}</div>`).join('');
      _evalRunning = false;
      $('klEvalRun').style.display = ''; $('klEvalStop').style.display = 'none'; $('klEvalCopy').style.display = '';
    }

    function buildEvalBenchmarkSummary(res) {
      if (!res || !Array.isArray(res.rows)) return null;
      const failedItems = res.rows.filter((r) => !r.error && !r.correct).map((r) => ({
        index: r.index,
        q: r.q,
        missingKeywords: (r.expected || []).filter((k) => !String(r.answer || '').toLowerCase().includes(k)),
        retrieved: !!r.retrieved
      }));
      return {
        totalQuestions: res.total,
        correctCount: res.correct,
        failedCount: failedItems.length,
        errorCount: res.errors || 0,
        retrievalHitRatePct: res.total ? Math.round((res.retrievalHit || 0) * 100 / res.total) : 0,
        accuracyPct: res.accuracyPct || 0,
        failedItems
      };
    }
    window.itachiEvalStep2 = { parseEvals, runEvals, buildEvalBenchmarkSummary };

    // ---------- Agent tools: github_issue, rag_search, mcp_list, mcp_call ----------
    function trim(s, n) { s = String(s || '').replace(/\r/g, ''); return s.length > n ? s.slice(0, n) + '…' : s; }
    NEXA_TOOLS.rag_search = function (args) {
      if (!kb().docs.length) return { ok: false, msg: 'no documents in Knowledge Lab' };
      const hits = search(String((args && args.query) || ''), 4);
      if (!hits.length) return { ok: true, msg: 'no match', data: 'No matching passage found in the user documents.' };
      return { ok: true, msg: hits.length + ' passage(s)', data: trim(hits.map((h, i) => `[${i + 1}] (${h.doc} #${h.n}) ${h.text}`).join('\n\n'), 3000) };
    };
    NEXA_TOOLS.github_issue = async function (args) {
      args = args || {};
      let repo = String(args.repo || ''), num = parseInt(args.number, 10) || 0;
      const m = String(args.url || args.repo || '').match(/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:issues|pull)\/(\d+))?(?:[\/?#].*)?$/);
      if (m) { repo = m[1] + '/' + m[2]; if (!num && m[3]) num = parseInt(m[3], 10); }
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || repo.split('/').some((x) => /^\.+$/.test(x))) return { ok: false, msg: 'repo must look like owner/name' };
      const hdr = { headers: { Accept: 'application/vnd.github+json' } };
      const get = async (path) => {
        const r = await fetchWithTimeout('https://api.github.com/repos/' + repo + path, hdr, 12000);
        if (r.status === 404) throw new Error('not found (private repo or wrong name)');
        if (r.status === 403 || r.status === 429) throw new Error('GitHub rate limit reached, try later');
        if (!r.ok) throw new Error('GitHub HTTP ' + r.status);
        return r.json();
      };
      try {
        if (!num) {
          const list = await get('/issues?state=open&per_page=5');
          const t = list.map((i) => `#${i.number} ${i.title}`).join('\n') || 'No open issues.';
          return { ok: true, msg: 'open issues', data: t + '\n\nAsk the user which issue number to analyze.' };
        }
        const iss = await get('/issues/' + num);
        let comments = [];
        try { comments = await get('/issues/' + num + '/comments?per_page=5'); } catch (__e) { __itachiSilent(__e); }
        const labels = (iss.labels || []).map((l) => l.name).join(', ');
        const data = `ISSUE ${repo}#${num} [${iss.state}] ${iss.title}\nLabels: ${labels || 'none'}\n\n${trim(iss.body, 1800)}\n\n` +
          (comments.length ? 'COMMENTS:\n' + comments.map((c) => '- ' + trim(c.body, 350)).join('\n') + '\n\n' : '') +
          'TASK: explain the likely root cause and suggest a concrete fix (code if possible). You have NOT seen the repository code, so say what you would need to confirm.';
        return { ok: true, msg: 'issue read', data: trim(data, 3500) };
      } catch (e) { return { ok: false, msg: String((e && e.message) || e) }; }
    };
    async function mcpRpc(method, params) {
      const base = String(_customWorkerUrl || DEFAULT_WORKER_URL || '').trim().replace(/\/+$/, '');
      if (!base) throw new Error('Worker URL not configured');
      const headers = { 'Content-Type': 'application/json' };
      if (_customWorkerToken) headers['X-Nexa-Key'] = _customWorkerToken;
      const res = await fetchWithTimeout(base + '/mcp', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params: params || {} }) }, 20000);
      if (!res.ok) throw new Error('MCP server HTTP ' + res.status);
      const j = await res.json();
      if (j.error) throw new Error(j.error.message || 'MCP error');
      return j.result || {};
    }
    NEXA_TOOLS.mcp_list = async function () {
      try {
        const r = await mcpRpc('tools/list');
        const t = (r.tools || []).map((x) => `- ${x.name}: ${x.description || ''} args=${JSON.stringify((x.inputSchema && x.inputSchema.properties) || {})}`).join('\n');
        return { ok: true, msg: (r.tools || []).length + ' MCP tool(s)', data: t || 'No tools' };
      } catch (e) { return { ok: false, msg: 'MCP server not reachable: ' + ((e && e.message) || e) }; }
    };
    NEXA_TOOLS.mcp_call = async function (args) {
      const name = String((args && args.name) || '');
      if (!/^[\w.-]{1,60}$/.test(name)) return { ok: false, msg: 'bad MCP tool name' };
      try {
        const r = await mcpRpc('tools/call', { name, arguments: (args && (args.arguments || args.args)) || {} });
        const text = (r.content || []).map((c) => c.text || '').join('\n');
        return { ok: !r.isError, msg: 'mcp ' + name, data: trim(text || 'Done', 3000) };
      } catch (e) { return { ok: false, msg: 'MCP call failed: ' + ((e && e.message) || e) }; }
    };

    NEXA_TOOLS.transcribe_media = async function (args) {
      const url = String((args && args.url) || '').trim();
      if (isBlockedUrl(url)) return { ok: false, msg: 'URL not allowed (https public sites only)' };
      if (isRestrictedMediaDomain(url)) return { ok: false, msg: 'Protected/DRM streaming site - cannot be transcribed' };
      const base = String(_customWorkerUrl || DEFAULT_WORKER_URL || '').trim().replace(/\/+$/, '');
      if (!base) return { ok: false, msg: 'Worker URL not configured' };
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (_customWorkerToken) headers['X-Nexa-Key'] = _customWorkerToken;
        const res = await fetchWithTimeout(base + '/transcribe', { method: 'POST', headers, body: JSON.stringify({ url, language: String((args && args.language) || '').slice(0, 2) }) }, 60000);
        let d = {}; try { d = await res.json(); } catch (__e) { __itachiSilent(__e); }
        if (!res.ok) return { ok: false, msg: String(d.error || ('Worker HTTP ' + res.status)).slice(0, 200) };
        return { ok: true, msg: 'transcribed', data: trim(d.text || 'No text', 3500) };
      } catch (e) { return { ok: false, msg: 'Transcribe failed: ' + ((e && e.message) || e) }; }
    };

    // Reverse-engineering & reference app/game pattern analyzer
    NEXA_TOOLS.reverse_engineer = async function (args) {
      args = args || {};
      const refName = trim(args.reference || args.app || args.name || 'Public Reference App/Game', 120);
      const goal = trim(args.goal || 'Step-by-step reverse engineering & clean code build', 240);
      const stepNum = Math.max(1, parseInt(args.step, 10) || 1);
      let notes = trim(args.notes || '', 1200);
      const findings = [];
      const seenUrls = new Set();

      const shouldSearch = args.auto_search !== false && (!notes || notes.length < 40);
      if (shouldSearch && refName) {
        const queries = [
          `${refName} features UI layout how it works`,
          `${refName} game mechanics controls architecture`
        ];
        for (const q of queries) {
          try {
            if (typeof searchWebForSites === 'function') {
              const found = await searchWebForSites(q);
              if (Array.isArray(found)) {
                for (const s of found.slice(0, 3)) {
                  if (!s || !s.url || seenUrls.has(s.url)) continue;
                  seenUrls.add(s.url);
                  findings.push(`- ${s.title}: ${s.url}${s.snippet ? ' — ' + s.snippet : ''}`);
                }
              }
            }
          } catch (__e) { __itachiSilent(__e); }
          if (findings.length >= 5) break;
        }

        if (!notes && typeof fetchWebsiteContent === 'function') {
          try {
            const topQuery = `${refName} features UI gameplay overview`;
            const pageData = await fetchWebsiteContent(topQuery, false, null, false);
            if (pageData && pageData.content) {
              notes = trim(pageData.content.replace(/\s+/g, ' '), 900);
            }
          } catch (__e) { __itachiSilent(__e); }
        }
      }

      const stepFocus = stepNum === 1
        ? 'FOCUS FOR STEP 1: Screen layout, responsive orientation, top/bottom HUD, navigation/menus, and visual hierarchy.'
        : stepNum === 2
          ? 'FOCUS FOR STEP 2: Core mechanics, state transitions, user actions/gestures, data/loop logic, and edge cases.'
          : `FOCUS FOR STEP ${stepNum}: Polish, bug/bounds safety, smooth feedback, and modular refinement.`;

      const blueprint = [
        `REVERSE-ENGINEERING BLUEPRINT · ${refName} (STEP ${stepNum})`,
        `TARGET GOAL: ${goal}`,
        stepFocus,
        findings.length ? `WEB & FEATURE RESEARCH:
${findings.join('\n')}` : '',
        notes ? `EXTRACTED DETAILS:
${notes}` : 'EXTRACTED DETAILS: Public UI layout, interactive controls, state flow, and responsive behavior.',
        'EXECUTION RULES:',
        '- Work step-by-step without dumping everything unrequested at once.',
        '- State what is confirmed from public info/example vs. what assumption is made.',
        '- Keep code clean, self-contained, mobile-safe, and free of placeholder bugs.'
      ].filter(Boolean).join('\n');

      try {
        if (!Array.isArray(window._nexaTempNotes)) window._nexaTempNotes = [];
        const tag = `[RE:${refName.slice(0, 40)}] Step ${stepNum}: ${goal.slice(0, 120)}`;
        window._nexaTempNotes.unshift({ text: tag, savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
        if (window._nexaTempNotes.length > 20) window._nexaTempNotes.length = 20;
      } catch (__e) { __itachiSilent(__e); }

      return { ok: true, msg: `reverse-engineer step ${stepNum} ready`, data: blueprint };
    };

    // ===== V73 DEDICATED REVERSE-ENGINEERING LAB & STEP BUILDER =====
    window.openItachiReLab = function (prefillName, prefillGoal) {
      document.getElementById('itachiV73ReLabModal')?.remove();
      const savedName = prefillName || localStorage.getItem('itachi_v73_re_name') || '';
      const savedGoal = prefillGoal || localStorage.getItem('itachi_v73_re_goal') || '';
      const savedStep = localStorage.getItem('itachi_v73_re_step') || '1';
      const savedNotes = localStorage.getItem('itachi_v73_re_notes') || '';

      const modal = document.createElement('div');
      modal.id = 'itachiV73ReLabModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(9,9,11,0.52);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:12px;font-family:system-ui,-apple-system,sans-serif;';

      modal.innerHTML = `
        <div style="width:100%;max-width:620px;max-height:88vh;overflow-y:auto;background:#ffffff;color:#09090b;border:1px solid #e4e4e7;border-radius:22px;padding:14px 16px 18px;box-shadow:0 24px 60px rgba(9,9,11,0.28);">
          <div style="width:36px;height:4px;border-radius:999px;background:#e4e4e7;margin:0 auto 12px;"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
            <div>
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;">AGENTIC WORKBENCH • V114</div>
              <div style="font-size:16px;font-weight:800;color:#09090b;letter-spacing:-0.015em;">🔬 Reverse Engineering Lab</div>
            </div>
            <button type="button" id="v73ReCloseBtn" style="background:#f4f4f5;color:#18181b;border:1px solid #e4e4e7;border-radius:10px;padding:6px 11px;font-weight:700;font-size:12px;cursor:pointer;">✕</button>
          </div>
          <div style="font-size:12px;color:#52525b;margin-bottom:12px;line-height:1.45;">
            यहाँ अपनी <b>Reference App / Game / File</b> का नाम डालें, स्टेप चुनें और गोल लिखें—यह <code>reverse_engineer</code> टूल से रिसर्च + ब्लूप्रिंट बनाकर सीधे आपके चैट/एजेंट में भेज देगा।
          </div>

          <div style="margin-bottom:10px;">
            <label style="display:block;font-size:12px;font-weight:700;color:#18181b;margin-bottom:4px;">Target / Reference Name (नाम यहाँ डालें)</label>
            <input id="v73ReNameInput" type="text" value="${String(savedName).replace(/"/g, '&quot;')}" placeholder="जैसे: Temple Run UI, Free Fire landscape HUD, या अपनी फ़ाइल/ऐप का नाम..." style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid #d4d4d8;background:#fafafa;color:#09090b;font-size:13px;" />
          </div>

          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <div style="flex:0 0 110px;">
              <label style="display:block;font-size:12px;font-weight:700;color:#18181b;margin-bottom:4px;">Step</label>
              <select id="v73ReStepSelect" style="width:100%;box-sizing:border-box;padding:10px 8px;border-radius:12px;border:1px solid #d4d4d8;background:#fafafa;color:#09090b;font-size:13px;">
                <option value="1" ${savedStep === '1' ? 'selected' : ''}>Step 1: UI/HUD</option>
                <option value="2" ${savedStep === '2' ? 'selected' : ''}>Step 2: Logic</option>
                <option value="3" ${savedStep === '3' ? 'selected' : ''}>Step 3: Polish</option>
              </select>
            </div>
            <div style="flex:1;">
              <label style="display:block;font-size:12px;font-weight:700;color:#18181b;margin-bottom:4px;">Upgrade / Build Goal</label>
              <input id="v73ReGoalInput" type="text" value="${String(savedGoal).replace(/"/g, '&quot;')}" placeholder="जैसे: Clean layout + safe state + single-file code" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid #d4d4d8;background:#fafafa;color:#09090b;font-size:13px;" />
            </div>
          </div>

          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:12px;font-weight:700;color:#18181b;margin-bottom:4px;">Notes / Code Context (वैकल्पिक)</label>
            <textarea id="v73ReNotesInput" rows="2" placeholder="कोई खास लॉजिक, स्क्रीन या सुधार जो ध्यान रखना हो..." style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:12px;border:1px solid #d4d4d8;background:#fafafa;color:#09090b;font-size:12.5px;resize:vertical;">${String(savedNotes).replace(/</g, '&lt;')}</textarea>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <button type="button" id="v73ReRunBtn" style="flex:1.4;min-width:170px;background:#09090b;color:#ffffff;border:none;border-radius:12px;padding:11px 14px;font-weight:700;font-size:13px;cursor:pointer;">⚡ Blueprint + Send to Agent</button>
            <button type="button" id="v73ReFillPromptBtn" style="flex:1;min-width:140px;background:#f4f4f5;color:#09090b;border:1px solid #d4d4d8;border-radius:12px;padding:11px 12px;font-weight:700;font-size:12.5px;cursor:pointer;">✍ Chat Box में डालो</button>
          </div>
          <div id="v73ReStatus" style="font-size:12px;color:#52525b;min-height:16px;"></div>
        </div>
      `;

      document.body.appendChild(modal);
      modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.remove(); });
      document.getElementById('v73ReCloseBtn')?.addEventListener('click', () => modal.remove());

      const readFields = () => {
        const refName = (document.getElementById('v73ReNameInput')?.value || '').trim();
        const step = parseInt(document.getElementById('v73ReStepSelect')?.value || '1', 10) || 1;
        const goal = (document.getElementById('v73ReGoalInput')?.value || '').trim() || 'Step-by-step reverse engineering & clean code upgrade';
        const notes = (document.getElementById('v73ReNotesInput')?.value || '').trim();
        localStorage.setItem('itachi_v73_re_name', refName);
        localStorage.setItem('itachi_v73_re_step', String(step));
        localStorage.setItem('itachi_v73_re_goal', goal);
        localStorage.setItem('itachi_v73_re_notes', notes);
        return { refName, step, goal, notes };
      };

      document.getElementById('v73ReFillPromptBtn')?.addEventListener('click', () => {
        const { refName, step, goal, notes } = readFields();
        if (!refName) {
          const st = document.getElementById('v73ReStatus');
          if (st) st.textContent = '⚠️ पहले नाम डालें।';
          return;
        }
        const promptBox = document.getElementById('promptInput') || document.querySelector('textarea');
        const msg = `Reverse engineer "${refName}" (Step ${step}) — Goal: ${goal}${notes ? ' | Notes: ' + notes : ''}`;
        if (promptBox) {
          promptBox.value = msg;
          promptBox.dispatchEvent(new Event('input', { bubbles: true }));
          promptBox.focus();
        }
        modal.remove();
        if (typeof showToast === 'function') showToast('RE prompt chat box mein daal diya gaya');
      });

      document.getElementById('v73ReRunBtn')?.addEventListener('click', async () => {
        const { refName, step, goal, notes } = readFields();
        const st = document.getElementById('v73ReStatus');
        if (!refName) {
          if (st) st.textContent = '⚠️ कृपया नाम डालें।';
          return;
        }
        if (st) st.textContent = '🔍 रिसर्च और ब्लूप्रिंट तैयार हो रहा है...';
        let bpText = '';
        try {
          if (typeof NEXA_TOOLS !== 'undefined' && typeof NEXA_TOOLS.reverse_engineer === 'function') {
            const out = await NEXA_TOOLS.reverse_engineer({ reference: refName, step, goal, notes, auto_search: true });
            if (out && out.data) bpText = out.data;
          }
        } catch (__e) {}
        const promptBox = document.getElementById('promptInput') || document.querySelector('textarea');
        const fullPrompt = bpText
          ? `${bpText}\n\nIs blueprint ke basis par Step ${step} ka clean aur working code/upgrade taiyaar karo.`
          : `Reverse engineer "${refName}" (Step ${step}) — Goal: ${goal}${notes ? ' | Notes: ' + notes : ''}`;
        if (promptBox) {
          promptBox.value = fullPrompt;
          promptBox.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const sendBtn = document.getElementById('sendBtn') || document.querySelector('button[type="submit"]');
        modal.remove();
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
        } else if (promptBox) {
          promptBox.focus();
          if (typeof showToast === 'function') showToast('Blueprint ready — Send dabayein');
        }
      });
    };

    // ===== V75 GITHUB REPO/CODE INSPECTOR + REA (REVERSE ENGINEERING AGENT) ENGINE =====
    window.itachiFetchGitHubReference = async function (refInput) {
      const raw = String(refInput || '').trim();
      if (!raw) return { ok: false, summary: '', repos: [], files: [] };

      // Extract owner/repo or github.com/owner/repo if present
      let repoFull = '';
      const ghUrlMatch = raw.match(/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/i);
      const slugMatch = raw.match(/\b([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\b/);
      if (ghUrlMatch) {
        repoFull = ghUrlMatch[1].replace(/\.git$/i, '');
      } else if (slugMatch && !slugMatch[1].startsWith('http')) {
        repoFull = slugMatch[1].replace(/\.git$/i, '');
      }

      const headers = { 'Accept': 'application/vnd.github+json' };
      const repos = [];
      const files = [];
      const snippets = [];

      try {
        if (repoFull) {
          const rMeta = await fetch(`https://api.github.com/repos/${encodeURIComponent(repoFull.split('/')[0])}/${encodeURIComponent(repoFull.split('/')[1])}`, { headers });
          if (rMeta.ok) {
            const meta = await rMeta.json();
            repos.push({
              name: meta.full_name,
              desc: meta.description || '',
              lang: meta.language || 'Unknown',
              stars: meta.stargazers_count || 0,
              branch: meta.default_branch || 'main',
              url: meta.html_url
            });
            const rTree = await fetch(`https://api.github.com/repos/${meta.full_name}/git/trees/${encodeURIComponent(meta.default_branch || 'HEAD')}?recursive=1`, { headers });
            if (rTree.ok) {
              const treeData = await rTree.json();
              const blobs = (treeData.tree || [])
                .filter(it => it.type === 'blob' && /\.(js|ts|jsx|tsx|html|css|py|json|md)$/i.test(it.path))
                .slice(0, 12);
              for (const b of blobs) files.push(b.path);

              // Fetch up to 2 key code files for real same-to-same pattern inspection
              const keyFiles = blobs.filter(b => /(app|index|main|editor|agent|engine|ui|game|worker)/i.test(b.path)).slice(0, 2);
              for (const kf of keyFiles) {
                try {
                  const rRaw = await fetch(`https://raw.githubusercontent.com/${meta.full_name}/${encodeURIComponent(meta.default_branch || 'HEAD')}/${kf.path}`);
                  if (rRaw.ok) {
                    const txt = await rRaw.text();
                    snippets.push(`--- ${kf.path} ---\n${txt.slice(0, 1200)}`);
                  }
                } catch (__e) { __itachiSilent(__e); }
              }
            }
          }
        } else {
          // Search public GitHub repositories matching reference name
          const q = encodeURIComponent(`${raw} in:name,description`);
          const rSearch = await fetch(`https://api.github.com/search/repositories?q=${q}&per_page=4`, { headers });
          if (rSearch.ok) {
            const sData = await rSearch.json();
            for (const item of (sData.items || []).slice(0, 4)) {
              repos.push({
                name: item.full_name,
                desc: item.description || '',
                lang: item.language || 'Unknown',
                stars: item.stargazers_count || 0,
                branch: item.default_branch || 'main',
                url: item.html_url
              });
            }
          }
        }
      } catch (__e) {
        __itachiSilent(__e);
      }

      const lines = [];
      if (repos.length) {
        lines.push('GITHUB REPOSITORIES FOUND:');
        repos.forEach(r => {
          lines.push(`• ${r.name} (${r.lang}, ★${r.stars}) — ${r.desc || 'No description'} [${r.url}]`);
        });
      }
      if (files.length) {
        lines.push('REPO KEY FILES: ' + files.join(', '));
      }
      if (snippets.length) {
        lines.push('ACTUAL GITHUB CODE EXCERPTS:\n' + snippets.join('\n\n'));
      }
      return {
        ok: repos.length > 0 || files.length > 0,
        summary: lines.join('\n'),
        repos,
        files
      };
    };

    // Upgrade NEXA_TOOLS.reverse_engineer to check GitHub live & build same-to-same + alternative clean build strategy
    const _v74PrevReverseEngineer = NEXA_TOOLS.reverse_engineer;
    NEXA_TOOLS.reverse_engineer = async function (args) {
      const baseRes = typeof _v74PrevReverseEngineer === 'function'
        ? await _v74PrevReverseEngineer(args)
        : { ok: true, msg: 'ready', data: '' };

      args = args || {};
      const refName = trim(args.reference || args.app || args.name || 'Reference App', 140);
      const goal = trim(args.goal || 'Same-to-same reverse engineering & clean code build', 260);
      const stepNum = Math.max(1, parseInt(args.step, 10) || 1);

      let ghPack = { ok: false, summary: '' };
      try {
        ghPack = await window.itachiFetchGitHubReference(refName);
      } catch (__e) { __itachiSilent(__e); }

      const modeNote = ghPack.ok
        ? 'GITHUB LIVE CHECK: Reference repository/files found on GitHub. Mirror core structure, state flow, and controls cleanly without copying proprietary secrets or broken glue.'
        : 'GITHUB FALLBACK MODE: Direct exact match not found or network restricted. Use clean equivalent architecture (state machine + modular UI/engine + verifiable fallback) so behavior works same-to-same in single-file HTML/JS.';

      const combined = [
        baseRes && baseRes.data ? baseRes.data : '',
        modeNote,
        ghPack.summary ? ghPack.summary : '',
        `REA EXECUTION CONTRACT (STEP ${stepNum}): Goal="${goal}". Deliver exact working code or concrete next patch with zero placeholders.`
      ].filter(Boolean).join('\n\n');

      return {
        ok: true,
        msg: `REA step ${stepNum} (GitHub + Fallback) ready`,
        data: combined
      };
    };

    // Upgrade openItachiReLab modal to show GitHub Live Check + Same-to-Same / Alternative Fallback status
    const _v74PrevOpenReLab = window.openItachiReLab;
    window.openItachiReLab = function (prefillName, prefillGoal) {
      if (typeof _v74PrevOpenReLab === 'function') {
        _v74PrevOpenReLab(prefillName, prefillGoal);
      }
      const modal = document.getElementById('itachiV73ReLabModal');
      if (!modal) return;

      // Update badge to V75 REA
      const _v80B = modal.querySelector('div[style*="letter-spacing:0.08em"]'); if (_v80B) _v80B.textContent = 'DIRECT MODE + REVERSE-TWIN • V114';

      // Re-attach listeners cleanly after badge update
      modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.remove(); });
      document.getElementById('v73ReCloseBtn')?.addEventListener('click', () => modal.remove());

      const runBtn = document.getElementById('v73ReRunBtn');
      const fillBtn = document.getElementById('v73ReFillPromptBtn');
      if (!runBtn || !fillBtn) return;

      // Add a dedicated "🔍 Check GitHub" button before status
      const statusEl = document.getElementById('v73ReStatus');
      if (statusEl && !document.getElementById('v75GhCheckBtn')) {
        const ghBtn = document.createElement('button');
        ghBtn.type = 'button';
        ghBtn.id = 'v75GhCheckBtn';
        ghBtn.textContent = '🐙 GitHub Check';
        ghBtn.style.cssText = 'width:100%;margin-bottom:8px;background:#fafafa;color:#09090b;border:1px solid #d4d4d8;border-radius:12px;padding:9px 12px;font-weight:700;font-size:12.5px;cursor:pointer;';
        statusEl.parentNode.insertBefore(ghBtn, statusEl);

        ghBtn.addEventListener('click', async () => {
          const nameVal = (document.getElementById('v73ReNameInput')?.value || '').trim();
          if (!nameVal) {
            statusEl.textContent = '⚠️ पहले Repo / App / File का नाम या GitHub URL डालें।';
            return;
          }
          localStorage.setItem('itachi_v73_re_name', nameVal);
          statusEl.textContent = '🐙 GitHub पर चेक किया जा रहा है...';
          const res = await window.itachiFetchGitHubReference(nameVal);
          if (res.ok && res.repos.length) {
            const top = res.repos[0];
            statusEl.textContent = `✅ GitHub मिला: ${top.name} (${top.lang}, ★${top.stars}) — ${res.files.length} code files checked`;
          } else {
            statusEl.textContent = '⚡ GitHub पर exact repo नहीं मिला — Fallback same-to-same architecture ready है।';
          }
        });
      }

      const readFields = () => {
        const refName = (document.getElementById('v73ReNameInput')?.value || '').trim();
        const step = parseInt(document.getElementById('v73ReStepSelect')?.value || '1', 10) || 1;
        const goal = (document.getElementById('v73ReGoalInput')?.value || '').trim() || 'Same-to-same reverse engineering & clean code upgrade';
        const notes = (document.getElementById('v73ReNotesInput')?.value || '').trim();
        localStorage.setItem('itachi_v73_re_name', refName);
        localStorage.setItem('itachi_v73_re_step', String(step));
        localStorage.setItem('itachi_v73_re_goal', goal);
        localStorage.setItem('itachi_v73_re_notes', notes);
        return { refName, step, goal, notes };
      };

      fillBtn.addEventListener('click', () => {
        const { refName, step, goal, notes } = readFields();
        if (!refName) {
          if (statusEl) statusEl.textContent = '⚠️ पहले नाम डालें।';
          return;
        }
        const promptBox = document.getElementById('promptInput') || document.querySelector('textarea');
        const msg = `REA (Reverse Engineering Agent): Check GitHub & build same-to-same (or clean alternative fallback if direct match is unavailable) for "${refName}" (Step ${step}) — Goal: ${goal}${notes ? ' | Notes: ' + notes : ''}`;
        if (promptBox) {
          promptBox.value = msg;
          promptBox.dispatchEvent(new Event('input', { bubbles: true }));
          promptBox.focus();
        }
        modal.remove();
        if (typeof showToast === 'function') showToast('REA prompt chat box mein daal diya gaya');
      });

      runBtn.addEventListener('click', async () => {
        const { refName, step, goal, notes } = readFields();
        if (!refName) {
          if (statusEl) statusEl.textContent = '⚠️ कृपया नाम डालें।';
          return;
        }
        if (statusEl) statusEl.textContent = '🐙 GitHub + REA ब्लूप्रिंट तैयार हो रहा है...';
        let bpText = '';
        try {
          if (typeof NEXA_TOOLS !== 'undefined' && typeof NEXA_TOOLS.reverse_engineer === 'function') {
            const out = await NEXA_TOOLS.reverse_engineer({ reference: refName, step, goal, notes, auto_search: true });
            if (out && out.data) bpText = out.data;
          }
        } catch (__e) {}
        const promptBox = document.getElementById('promptInput') || document.querySelector('textarea');
        const fullPrompt = bpText
          ? `${bpText}\n\nIs GitHub/REA blueprint ke basis par Step ${step} ka same-to-same (ya clean fallback) working upgrade taiyaar karo.`
          : `REA: Check GitHub & build same-to-same for "${refName}" (Step ${step}) — Goal: ${goal}${notes ? ' | Notes: ' + notes : ''}`;
        if (promptBox) {
          promptBox.value = fullPrompt;
          promptBox.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const sendBtn = document.getElementById('sendBtn') || document.querySelector('button[type="submit"]');
        modal.remove();
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
        } else if (promptBox) {
          promptBox.focus();
          if (typeof showToast === 'function') showToast('REA blueprint ready — Send dabayein');
        }
      });
    };



    function build50QuestionEvalTemplate() {
      const lines = [];
      for (let i = 1; i <= 50; i++) {
        lines.push(`Q${i}: Document ka mukhya topic aur point #${i} kya hai? || topic, point, ${i}`);
      }
      return lines.join('\n');
    }

    // tell the model about the new tools
    const _origToolPrompt = nexaToolPrompt;
    nexaToolPrompt = function () {
      const extra = '[[tool:github_issue {"repo":"owner/name","number":12}]] (read a PUBLIC GitHub issue, then suggest a fix; omit number to list open issues)  ' +
        '[[tool:reverse_engineer {"reference":"App or Game name","goal":"what to build","notes":"optional details","auto_search":true}]] (searches public web/browser info for the app/game first if notes are missing, then builds step-by-step blueprint)  ' +
        '[[tool:transcribe_media {"url":"https://.../file.mp3"}]] (turn a DIRECT public audio/video file link into text; not for YouTube/Netflix pages)  ' +
        '[[tool:mcp_list {}]] / [[tool:mcp_call {"name":"tool_name","arguments":{}}]] (user\'s own MCP tool server)  ' +
        (kb().agent && kb().docs.length ? '[[tool:rag_search {"query":"..."}]] (search the user\'s uploaded documents; use for questions about them)  ' : '');
      return _origToolPrompt().replace('Max 2 tool lines.', extra + 'Max 2 tool lines.');
    };

    // ---------- wiring ----------
    window.openKnowledgeLab = function () {
      try { closeDrawer(); } catch (__e) { __itachiSilent(__e); }
      render(); refreshVault().then(render);
      $('klSheet').classList.add('open');
    };
    $('closeKlSheet').addEventListener('click', () => $('klSheet').classList.remove('open'));
    $('klSheet').addEventListener('click', (e) => { if (e.target.id === 'klSheet') e.target.classList.remove('open'); });
    $('klAddBtn').addEventListener('click', () => {
      if (addDoc($('klDocName').value || 'Pasted text', $('klDocText').value)) { $('klDocText').value = ''; $('klDocName').value = ''; }
    });
    $('klFileBtn').addEventListener('click', () => $('klFile').click());
    $('klFile').addEventListener('change', (e) => {
      Array.from(e.target.files || []).forEach((f) => {
        const isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
        if (f.size > (isPdf ? 15e6 : MAX_DOC * 3)) { showToast(f.name + ' bahut bada hai'); return; }
        const rd = new FileReader();
        rd.onload = async () => {
          if (!isPdf) { addDoc(f.name, rd.result); return; }
          const res = await extractRealPdfTextWithPdfJs(String(rd.result).split(',')[1]);
          if (!res) return showToast('PDF nahi padh paya (PDF reader ke liye internet chahiye)');
          if (res.text.replace(/\[Page \d+\]/g, '').trim().length < 25) return showToast('PDF mein text nahi mila (scanned PDF)');
          addDoc(f.name, res.text);
        };
        if (isPdf) rd.readAsDataURL(f); else rd.readAsText(f);
      });
      e.target.value = '';
    });
    $('klDocList').addEventListener('click', (e) => {
      const vid = e.target && e.target.getAttribute && e.target.getAttribute('data-kl-vdel');
      if (vid) { removeVaultDoc(vid); return; }
      const id = e.target && e.target.getAttribute && e.target.getAttribute('data-kl-del');
      if (!id) return;
      const K = kb(); K.docs = K.docs.filter((d) => d.id !== id);
      dropVectors(id); saveState(); render();
    });
    $('klAgentToggle').addEventListener('change', (e) => { kb().agent = !!e.target.checked; saveState(); });
    $('klSearchBtn').addEventListener('click', showSearch);
    $('klQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') showSearch(); });
    $('klEvalRun').addEventListener('click', runEvals);
    $('klEvalGen50')?.addEventListener('click', () => {
      $('klEvalInput').value = build50QuestionEvalTemplate();
      showToast('50 eval questions loaded');
    });
    $('klEvalStop').addEventListener('click', () => { _evalStop = true; });
    $('klEvalCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(JSON.stringify(_lastEval, null, 2)); showToast('Result copied'); } catch { showToast('Copy nahi hua'); }
    });
    render(); refreshVault().then(render);
  })();
