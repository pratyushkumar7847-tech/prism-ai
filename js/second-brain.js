/* ============================================================================
 * js/second-brain.js — Private Offline-First Second Brain (V156)
 * Features:
 *   1. PWA Share-Target Receiver (?title=&text=&url= from WhatsApp/Chrome)
 *   2. Local Keyword/TF-IDF RAG Search over saved notes & shared items
 *   3. Reminders & Daily Brief generator
 *   4. Automatic prompt-context injection for Itachi AI & Sora
 * ============================================================================ */
(function () {
  'use strict';

  const NOTES_KEY = 'itachi_brain_notes_v1';
  const REMINDERS_KEY = 'itachi_brain_reminders_v1';

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (_) {}
    try {
      if (window.ItachiStateIDB && typeof window.ItachiStateIDB.scheduleSave === 'function') {
        window.ItachiStateIDB.scheduleSave(key, arr);
      }
    } catch (_) {}
  }

  function getNotes() {
    return loadJson(NOTES_KEY, []);
  }

  function addNote(item) {
    const title = String((item && item.title) || '').trim() || 'Saved Note';
    const text = String((item && item.text) || '').trim();
    const url = String((item && item.url) || '').trim();
    const source = String((item && item.source) || 'manual').trim();
    if (!text && !url && title === 'Saved Note') return null;

    const notes = getNotes();
    const entry = {
      id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title,
      text,
      url,
      source,
      createdAt: new Date().toISOString()
    };
    notes.unshift(entry);
    if (notes.length > 500) notes.length = 500;
    saveJson(NOTES_KEY, notes);
    return entry;
  }

  function deleteNote(id) {
    const notes = getNotes().filter(n => n.id !== id);
    saveJson(NOTES_KEY, notes);
    return notes;
  }

  function tokenize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2);
  }

  function searchNotes(query, limit = 5) {
    const qTokens = tokenize(query);
    if (!qTokens.length) return getNotes().slice(0, limit);
    const notes = getNotes();
    const scored = [];
    for (const n of notes) {
      const hay = (n.title + ' ' + n.text + ' ' + n.url).toLowerCase();
      let score = 0;
      for (const tok of qTokens) {
        if (hay.includes(tok)) {
          score += (n.title.toLowerCase().includes(tok) ? 3 : 1);
        }
      }
      if (score > 0) scored.push({ note: n, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.note);
  }

  function getReminders() {
    return loadJson(REMINDERS_KEY, []);
  }

  function addReminder(text, dueDate = '') {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const list = getReminders();
    const item = {
      id: 'rem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      text: clean,
      dueDate: String(dueDate || '').trim(),
      done: false,
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    if (list.length > 200) list.length = 200;
    saveJson(REMINDERS_KEY, list);
    return item;
  }

  function toggleReminder(id) {
    const list = getReminders().map(r => (r.id === id ? { ...r, done: !r.done } : r));
    saveJson(REMINDERS_KEY, list);
    return list;
  }

  function getDailyBrief() {
    const pending = getReminders().filter(r => !r.done).slice(0, 8);
    const recentNotes = getNotes().slice(0, 5);
    return {
      date: new Date().toISOString().slice(0, 10),
      pendingCount: pending.length,
      pendingReminders: pending,
      recentNotes
    };
  }

  function getPromptContext(query) {
    const parts = [];
    const hits = searchNotes(query, 4);
    if (hits.length) {
      parts.push(
        'PRIVATE SECOND BRAIN NOTES (Answer using these when relevant and cite the note title):\n' +
        hits.map((n, i) => `${i + 1}. [${n.title} | ${String(n.createdAt || '').slice(0, 10)}] ${n.text}${n.url ? ' (' + n.url + ')' : ''}`).join('\n')
      );
    }
    const pending = getReminders().filter(r => !r.done).slice(0, 5);
    if (pending.length) {
      parts.push(
        'PENDING REMINDERS:\n' +
        pending.map((r, i) => `${i + 1}. ${r.text}${r.dueDate ? ' (Due: ' + r.dueDate + ')' : ''}`).join('\n')
      );
    }
    return parts.length ? '\n\n' + parts.join('\n\n') : '';
  }

  function captureShareTargetFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const title = (params.get('title') || '').trim();
      const text = (params.get('text') || '').trim();
      const url = (params.get('url') || '').trim();
      if (!title && !text && !url) return null;

      const saved = addNote({
        title: title || (url ? 'Shared Link' : 'Shared Note'),
        text,
        url,
        source: 'share_target'
      });

      if (window.history && typeof window.history.replaceState === 'function') {
        const cleanUrl = window.location.pathname + (window.location.hash || '');
        window.history.replaceState({}, document.title, cleanUrl);
      }

      if (saved && typeof window.showToast === 'function') {
        window.showToast('Second Brain mein save ho gaya: ' + saved.title);
      }
      return saved;
    } catch (_) {
      return null;
    }
  }

  window.ItachiBrain = {
    getNotes,
    addNote,
    deleteNote,
    searchNotes,
    getReminders,
    addReminder,
    toggleReminder,
    getDailyBrief,
    getPromptContext,
    captureShareTargetFromUrl
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', captureShareTargetFromUrl, { once: true });
    } else {
      captureShareTargetFromUrl();
    }
  }
})();
