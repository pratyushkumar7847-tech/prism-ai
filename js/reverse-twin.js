(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const toast = (m) => { try { if (typeof showToast === 'function') showToast(m); } catch (e) {} };

  // A. Keep Worker/Proxy status transparent (Direct Browser API vs User's Own Worker)
  function syncWorkerTransparencyBadge() {
    const badge = $('sideCfWorkerStatusBadge');
    const inp = $('sideCfWorkerInput');
    const cur = (inp && inp.value ? inp.value.trim() : '') ||
      (() => { try { return (localStorage.getItem('nexa_cf_worker_url_v1') || '').trim(); } catch (_) { return ''; } })();
    if (badge) {
      if (cur) {
        badge.textContent = 'Custom Worker Active';
        badge.style.color = '#2563eb';
      } else {
        badge.textContent = 'Direct Mode (No Proxy)';
        badge.style.color = '#10b981';
      }
    }
  }

  // Add "Disable Proxy (Direct Mode)" button next to Test button in Settings if not present
  function wireDirectModeButton() {
    const testBtn = $('testCfWorkerBtn');
    const inp = $('sideCfWorkerInput');
    if (testBtn && inp && !$('v79ClearWorkerBtn')) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.id = 'v79ClearWorkerBtn';
      clearBtn.className = 'secondary-btn';
      clearBtn.textContent = 'Direct';
      clearBtn.title = 'Proxy off karein — keys seedhe official AI API par jayengi';
      testBtn.parentNode.insertBefore(clearBtn, testBtn.nextSibling);

      clearBtn.addEventListener('click', () => {
        inp.value = '';
        const tokInp = $('sideCfWorkerTokenInput');
        if (tokInp) tokInp.value = '';
        try {
          localStorage.removeItem('nexa_cf_worker_url_v1');
          localStorage.removeItem('nexa_cf_worker_token_v1');
        } catch (__e) {}
        if (typeof setCustomWorkerUrl === 'function') setCustomWorkerUrl('', '');
        const resEl = $('sideCfWorkerTestResult');
        if (resEl) {
          resEl.style.color = '#10b981';
          resEl.textContent = '✅ Proxy disabled — Direct Mode active (API keys seedhe provider par jayengi).';
        }
        syncWorkerTransparencyBadge();
        toast('Direct Mode ON — Proxy OFF');
      });
    }
    syncWorkerTransparencyBadge();
  }

  // B. Visual-to-Code & Timeline Reverse-Twin Generator (Unique Dual-Output Engine)
  // Generates BOTH: (1) Modular Single-File UI/State Code Scaffold + (2) Synced Video Timeline Cues
  window.itachiBuildReverseTwin = async function (conceptInput, durationSec) {
    const concept = String(conceptInput || '').trim() || 'Interactive Mobile App & Reel Showcase';
    const dur = Math.max(6, Math.min(90, Number(durationSec) || 15));

    if (typeof window.itachiLiveStep === 'function') {
      var sId = window.itachiLiveStep(`Reverse-Twin: "${concept.slice(0, 32)}" ka Code + Video Timeline ban raha hai...`, 'running');
    }

    let ghRefs = [];
    try {
      if (typeof window.itachiFetchGitHubReference === 'function') {
        const gh = await window.itachiFetchGitHubReference(concept);
        if (gh && Array.isArray(gh.repos)) {
          ghRefs = gh.repos.slice(0, 3).map(r => `${r.name} (${r.lang}, ★${r.stars})`);
        }
      }
    } catch (__e) {}

    const seg = Number((dur / 3).toFixed(1));
    const cues = [
      `0-${seg}s zoom-in "${concept.slice(0, 34)}"`,
      `${seg}-${Number((seg * 2).toFixed(1))}s pulse "Clean UI + Live State Flow"`,
      `${Number((seg * 2).toFixed(1))}-${dur}s shake "Instant Working Build"`
    ];

    const safeTitle = concept.replace(/[<>&"]/g, '');
    const starterHtml = [
      '<!doctype html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="utf-8" />',
      '  <meta name="viewport" content="width=device-width,initial-scale=1" />',
      `  <title>${safeTitle} — Reverse-Twin Prototype</title>`,
      '  <style>',
      '    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#ffffff;color:#09090b;padding:16px;}',
      '    .card{max-width:560px;margin:0 auto;border:1px solid #e4e4e7;border-radius:16px;padding:16px;background:#fafafa;}',
      '    .btn{background:#09090b;color:#fff;border:none;border-radius:10px;padding:10px 14px;font-weight:700;cursor:pointer;}',
      '    pre{background:#fff;border:1px solid #e4e4e7;border-radius:10px;padding:10px;font-size:12px;overflow:auto;}',
      '  </style>',
      '</head>',
      '<body>',
      '  <div class="card">',
      `    <h2>${safeTitle}</h2>`,
      '    <p id="statusText">Ready — State Machine Initialized</p>',
      '    <button class="btn" id="runBtn">Run Action</button>',
      '    <pre id="logOut">Step 1: UI Mounted</pre>',
      '  </div>',
      '  <script>',
      '    const state = { step: 1, items: [] };',
      '    document.getElementById("runBtn").onclick = () => {',
      '      state.step++;',
      '      state.items.push("Step " + state.step + " executed at " + new Date().toLocaleTimeString());',
      '      document.getElementById("statusText").textContent = "Completed " + state.items.length + " steps";',
      '      document.getElementById("logOut").textContent = state.items.join("\\n");',
      '    };',
      '  <\/script>',
      '</body>',
      '</html>'
    ].join('\n');

    if (typeof window.itachiCompleteStep === 'function' && sId) {
      window.itachiCompleteStep(sId, `Reverse-Twin complete: Code Scaffold + ${cues.length} Video Cues ready`, 'done');
    }

    return {
      ok: true,
      concept,
      cues,
      ghRefs,
      starterHtml
    };
  };

  // Exportable Reverse-Twin Bundle (HTML Prototype + Timeline Cues JSON)
  window.itachiDownloadReverseTwinBundle = async function (conceptInput) {
    const pack = await window.itachiBuildReverseTwin(conceptInput, 15);
    const slug = pack.concept.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'reverse-twin';
    const blob = new Blob([pack.starterHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-prototype.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);

    if ($('veScriptTimelineInput')) {
      $('veScriptTimelineInput').value = pack.cues.join('\n');
      $('veScriptTimelineInput').dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (typeof window.syncLiveVideoPreview === 'function') window.syncLiveVideoPreview();
    toast('Reverse-Twin HTML prototype downloaded + Video cues synced!');
    return pack;
  };

  // Hook Reverse-Twin button inside RE Lab modal when opened
  const _prevReLab = window.openItachiReLab;
  if (typeof _prevReLab === 'function') {
    window.openItachiReLab = function (prefillName, prefillGoal) {
      _prevReLab(prefillName, prefillGoal);
      const modal = $('itachiV73ReLabModal');
      if (!modal) return;
      const _v80B = modal.querySelector('div[style*="letter-spacing:0.08em"]'); if (_v80B) _v80B.textContent = 'DIRECT MODE + REVERSE-TWIN • V114';
      modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.remove(); });
      $('v73ReCloseBtn')?.addEventListener('click', () => modal.remove());

      const statusEl = $('v73ReStatus');
      if (statusEl && !$('v79ReverseTwinBtn')) {
        const twinBtn = document.createElement('button');
        twinBtn.type = 'button';
        twinBtn.id = 'v79ReverseTwinBtn';
        twinBtn.textContent = '🧬 Reverse-Twin: Download HTML + Sync Video Cues';
        twinBtn.style.cssText = 'width:100%;margin-bottom:8px;background:#18181b;color:#ffffff;border:none;border-radius:12px;padding:10px 12px;font-weight:700;font-size:12.5px;cursor:pointer;';
        statusEl.parentNode.insertBefore(twinBtn, statusEl);
        twinBtn.addEventListener('click', async () => {
          const nameVal = ($('v73ReNameInput')?.value || '').trim() || ($('v73ReGoalInput')?.value || '').trim() || 'Itachi Prototype';
          statusEl.textContent = '🧬 Code prototype + Video timeline cues ban rahe hain...';
          await window.itachiDownloadReverseTwinBundle(nameVal);
          statusEl.textContent = '✅ HTML prototype download ho gaya aur Video Editor timeline sync ho gayi!';
        });
      }
    };
  }

  // Update status helper to V79
  window.itachiUpgradeStatusV79 = function () {
    return {
      version: 'V114',
      directNoProxyDefault: !((localStorage.getItem('nexa_cf_worker_url_v1') || '').trim()),
      reverseTwinReady: typeof window.itachiDownloadReverseTwinBundle === 'function',
      liveVideoPreviewReady: typeof window.syncLiveVideoPreview === 'function',
      agentWorkflowLogReady: typeof window.itachiLiveStep === 'function'
    };
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireDirectModeButton);
  } else {
    wireDirectModeButton();
  }
})();
