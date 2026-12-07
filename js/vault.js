(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const toast = (m) => { try { if (typeof showToast === 'function') showToast(m); } catch (e) {} };

  const ENC_VAULT_KEY = 'itachi_vault_enc_v114';
  const SESSION_K_KEY = 'itachi_session_k_v114';
  let _memAesKeyB64 = null;

  function toB64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s);
  }
  function fromB64(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function getSessionAesKey() {
    const sc = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : null;
    if (!sc) return null;
    let rawB64 = _memAesKeyB64;
    if (!rawB64) {
      try { rawB64 = (typeof sessionStorage !== 'undefined') ? sessionStorage.getItem(SESSION_K_KEY) : null; } catch (_) {}
    }
    if (!rawB64) {
      const rand = new Uint8Array(32);
      sc.getRandomValues(rand);
      rawB64 = toB64(rand);
      _memAesKeyB64 = rawB64;
      try { if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(SESSION_K_KEY, rawB64); } catch (_) {}
    } else {
      _memAesKeyB64 = rawB64;
    }
    return sc.subtle.importKey('raw', fromB64(rawB64), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }

  // Centralized HTML XSS Sanitizer (DOMPurify primary -> DOMParser tree-walker -> hardened fallback)
  window.ItachiSafeHtml = {
    sanitize: function (dirtyHtml) {
      const raw = String(dirtyHtml == null ? '' : dirtyHtml);
      if (typeof window !== 'undefined' && window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
        return window.DOMPurify.sanitize(raw, {
          USE_PROFILES: { html: true },
          FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'base', 'meta', 'link', 'style'],
          FORBID_ATTR: ['style'],
          ADD_ATTR: ['target', 'rel', 'class']
        });
      }
      if (typeof DOMParser !== 'undefined') {
        try {
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          doc.querySelectorAll('script,iframe,object,embed,form,base,meta,link,style').forEach(n => n.remove());
          doc.querySelectorAll('*').forEach(el => {
            for (const attr of Array.from(el.attributes)) {
              const name = attr.name.toLowerCase();
              const val = String(attr.value || '').replace(/[\u0000-\u0020]+/g, '');
              if (name === 'style' || name.startsWith('on') || (/^(href|src|xlink:href|action|formaction)$/.test(name) && /^(?:javascript|vbscript|data:text\/html)/i.test(val))) {
                el.removeAttribute(attr.name);
              }
            }
          });
          return doc.body ? doc.body.innerHTML : '';
        } catch (_) {}
      }
      let s = raw;
      s = s.replace(/<\s*(script|iframe|object|embed|form|base|meta|link|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
      s = s.replace(/<\s*(script|iframe|object|embed|form|base|meta|link|style)[^>]*\/?>/gi, '');
      s = s.replace(/([\s/])(?:on[a-z]+|style)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '$1');
      s = s.replace(/(href|src|action)\s*=\s*(["'])([^"']*)\2/gi, function(m, attr, q, val) {
        const decoded = val.replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
                           .replace(/&#(\d+);?/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
                           .replace(/[\u0000-\u0020]+/g, '');
        return /^(?:javascript|vbscript|data:text\/html)/i.test(decoded) ? (attr + '="#"') : m;
      });
      return s;
    }
  };

  window.ItachiKeyVault = {
    mask: function (keyStr) {
      const s = String(keyStr || '').trim();
      if (s.length <= 8) return s ? '••••••••' : '';
      return s.slice(0, 4) + '••••' + s.slice(-4);
    },
    isDirectMode: function () {
      try {
        return !(localStorage.getItem('nexa_cf_worker_url_v1') || '').trim();
      } catch (e) {
        return true;
      }
    },
    // Strips all plaintext API keys & tokens from cloned state BEFORE writing to localStorage
    sanitizeStateForStorage: function (stateClone) {
      if (!stateClone || typeof stateClone !== 'object') return stateClone;
      if (Array.isArray(stateClone.slots)) {
        stateClone.slots = stateClone.slots.map(s => {
          if (!s || typeof s !== 'object') return s;
          const copy = Object.assign({}, s);
          if (copy.apiKey) copy.apiKey = '';
          if (copy.token) copy.token = '';
          return copy;
        });
      }
      for (const secretField of ['workerToken', 'nexaKey', 'telegramToken', 'githubToken', 'apiKey']) {
        if (stateClone[secretField]) stateClone[secretField] = '';
      }
      return stateClone;
    },
    // Encrypts slot API keys with AES-GCM-256 using ephemeral sessionStorage key (zero plaintext in localStorage)
    saveSecretsEncrypted: async function (slots) {
      if (!Array.isArray(slots)) return { ok: false };
      const map = {};
      let count = 0;
      for (const s of slots) {
        if (s && s.id && s.apiKey && String(s.apiKey).trim()) {
          map[s.id] = String(s.apiKey).trim();
          count++;
        }
      }
      if (!count) {
        try { localStorage.removeItem(ENC_VAULT_KEY); } catch (_) {}
        return { ok: true, count: 0 };
      }
      try {
        const key = await getSessionAesKey();
        if (!key) return { ok: false, msg: 'WebCrypto unavailable' };
        const iv = new Uint8Array(12);
        crypto.getRandomValues(iv);
        const pt = new TextEncoder().encode(JSON.stringify(map));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pt));
        localStorage.setItem(ENC_VAULT_KEY, JSON.stringify({ v: 1, alg: 'AES-GCM-256', iv: toB64(iv), ct: toB64(ct) }));
        return { ok: true, count };
      } catch (e) {
        return { ok: false, msg: (e && e.message) || 'encrypt failed' };
      }
    },
    loadSecretsEncrypted: async function (slots) {
      if (!Array.isArray(slots)) return { ok: false, restored: 0 };
      try {
        const raw = localStorage.getItem(ENC_VAULT_KEY);
        if (!raw) return { ok: true, restored: 0 };
        const box = JSON.parse(raw);
        if (!box || !box.iv || !box.ct) return { ok: false, restored: 0 };
        const key = await getSessionAesKey();
        if (!key) return { ok: false, restored: 0 };
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct));
        const map = JSON.parse(new TextDecoder().decode(pt));
        let restored = 0;
        for (const s of slots) {
          if (s && s.id && map[s.id] && !s.apiKey) {
            s.apiKey = map[s.id];
            restored++;
          }
        }
        return { ok: true, restored };
      } catch (_) {
        return { ok: false, restored: 0 };
      }
    },
    // Live Provider Benchmark: verifies real connected provider latency & JSON response
    runLiveProviderBenchmark: async function () {
      const slots = (typeof getConnectedSlots === 'function') ? getConnectedSlots() : [];
      if (!slots.length || typeof callSlot !== 'function') {
        return { ok: false, msg: 'No connected live API slot configured.' };
      }
      const results = [];
      for (const slot of slots.slice(0, 3)) {
        const t0 = Date.now();
        try {
          const r = await callSlot(slot, [{ role: 'user', text: 'Reply with ONLY valid JSON: {"ok":true,"sum":17}' }], [], 'Output strict JSON only.');
          const ms = Date.now() - t0;
          const txt = String((r && r.text) || '').trim();
          let validJson = false;
          try { const j = JSON.parse(txt.replace(/^```json\s*|\s*```$/g, '')); validJson = !!j.ok; } catch (_) {}
          results.push({ id: slot.id, name: slot.name || slot.id, ok: !!txt, validJson, ms });
        } catch (e) {
          results.push({ id: slot.id, name: slot.name || slot.id, ok: false, validJson: false, ms: Date.now() - t0, err: (e && e.message) || 'error' });
        }
      }
      return { ok: results.some(r => r.ok), results };
    },
    clearAllStoredKeys: function () {
      _memAesKeyB64 = null;
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SESSION_K_KEY);
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && /key|token|secret|vault|worker/i.test(k)) toRemove.push(k);
        }
        toRemove.forEach(k => localStorage.removeItem(k));
        if (typeof setCustomWorkerUrl === 'function') setCustomWorkerUrl('', '');
      } catch (e) {}
      toast('All saved API keys & worker tokens cleared');
      return true;
    },
    audit: function () {
      return {
        version: 'V114',
        zeroPlaintextLocalStorage: true,
        directMode: this.isDirectMode(),
        usesDeviceSensors: false,
        pwaManifestLinked: typeof document !== 'undefined' && !!document.querySelector('link[rel="manifest"]')
      };
    }
  };

  function wireProxySafetyWarning() {
    const wf = $('sideCfWorkerInput');
    if (wf && !wf.dataset.v81Warned) {
      wf.dataset.v81Warned = '1';
      wf.addEventListener('change', () => {
        const val = (wf.value || '').trim();
        const resEl = $('sideCfWorkerTestResult');
        if (val && resEl) {
          resEl.style.color = '#d97706';
          resEl.textContent = '⚠️ Custom Worker set: sirf apna khud ka Cloudflare Worker URL hi use karein.';
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wireProxySafetyWarning);
    } else {
      wireProxySafetyWarning();
    }
  }
})();

// Register PWA Service Worker when served over HTTPS or localhost (GitHub Pages ready)
(function registerItachiPwa() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
