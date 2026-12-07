/* ============================================================================
 * ITACHI AI STUDIO V114 — STRICT CSP EVENT BINDINGS (ZERO INLINE JS HANDLERS)
 * Replaces all inline onclick/onerror attributes in index.html so script-src
 * enforces strict CSP without 'unsafe-inline'.
 * ============================================================================ */
(function () {
  'use strict';

  function bindStrictCspHandlers() {
    if (typeof document === 'undefined') return;
    document.addEventListener('click', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[data-csp-act]') : null;
      if (!el) return;
      const act = el.dataset.cspAct;
      if (act === 'open_agent_os') {
        if (typeof window.openGView === 'function') window.openGView('agent_os');
      } else if (act === 'open_scheduled') {
        if (typeof window.openGView === 'function') window.openGView('scheduled');
      } else if (act === 'click_workflows') {
        document.getElementById('gSchedWorkflows')?.click();
      } else if (act === 'click_drawer_settings') {
        document.getElementById('gDrawerSettingsBtn')?.click();
      } else if (act === 'open_missions') {
        document.getElementById('plusMenuBackdrop')?.click();
        window.ItachiAutonomousAgent?.openMissionBoard('missions');
      } else if (act === 'open_dubbing') {
        document.getElementById('plusMenuBackdrop')?.click();
        window.ItachiV91Dub?.openDubbingStudio();
      }
    });


    document.addEventListener('input', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[data-sw-kind]') : null;
      if (!el) return;
      const idx = parseInt(el.dataset.swIdx, 10);
      const field = el.dataset.swField;
      if (isNaN(idx) || !field) return;
      if (el.dataset.swKind === 'world' && typeof window.updateSeriesWorld === 'function') {
        window.updateSeriesWorld(idx, field, el.value);
      } else if (el.dataset.swKind === 'char' && typeof window.updateSeriesCharacter === 'function') {
        window.updateSeriesCharacter(idx, field, el.value);
      }
    });

    const pdfScript = document.getElementById('itachiPdfJsCdn');
    if (pdfScript) {
      pdfScript.addEventListener('error', () => { window.__pdfFail = 1; });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindStrictCspHandlers);
    } else {
      bindStrictCspHandlers();
    }
  }

  window.ItachiStrictCspBindings = { version: 'V114', active: true };
})();
