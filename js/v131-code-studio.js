/* ============================================================================
 * ITACHI AI V131 — UNIVERSAL MULTI-LANGUAGE CODE STUDIO, PC SHORTCUTS & KALI LAB
 *   - 11 Languages: Python 3, HTML/Web App, JavaScript, TypeScript, SQL,
 *     C, C++, Java, Bash/Kali, CSS, JSON, Markdown
 *   - Strict CSP Safe (zero dynamic code evaluation):
 *       * Python 3 -> existing Pyodide / Fast Python runner
 *       * HTML/CSS/JS -> sandboxed iframe Live Preview + Fullscreen + .html export
 *       * JS/TS -> sandboxed Blob Web Worker with live console capture
 *       * SQL -> built-in pure-JS relational SQL engine
 *       * C / C++ / Java -> built-in pure-JS offline runner + ready-to-compile export
 *       * Bash -> runs inside built-in Kali Linux shell
 *   - AI App Builder (online API + rich offline app blueprints) -> Build, Run & Export
 *   - PC Keyboard Shortcuts (Ctrl+Enter/F5, Ctrl+S, Ctrl+Shift+P, Ctrl+F, Ctrl+/,
 *     Ctrl+D, Ctrl+L, Ctrl+B, Ctrl+K, Tab/Shift+Tab, auto-brackets) + Mobile PC Keys Bar
 *   - Built-in Kali Linux Terminal (itachi@kali) with synced FS + defensive tools
 * ============================================================================ */
(function initItachiV131CodeStudio() {
  'use strict';

  const FILES_KEY = 'itachi_v131_studio_files';
  const ACTIVE_KEY = 'itachi_v131_active_file';

  const LANGS = {
    python:     { label: 'Python 3',       ext: 'py',   comment: '#',  mime: 'text/x-python' },
    html:       { label: 'HTML Web App',   ext: 'html', comment: '//', mime: 'text/html' },
    javascript: { label: 'JavaScript',     ext: 'js',   comment: '//', mime: 'application/javascript' },
    typescript: { label: 'TypeScript',     ext: 'ts',   comment: '//', mime: 'text/typescript' },
    sql:        { label: 'SQL',            ext: 'sql',  comment: '--', mime: 'application/sql' },
    c:          { label: 'C',              ext: 'c',    comment: '//', mime: 'text/x-c' },
    cpp:        { label: 'C++',            ext: 'cpp',  comment: '//', mime: 'text/x-c++' },
    java:       { label: 'Java',           ext: 'java', comment: '//', mime: 'text/x-java-source' },
    bash:       { label: 'Bash / Kali',    ext: 'sh',   comment: '#',  mime: 'application/x-sh' },
    css:        { label: 'CSS',            ext: 'css',  comment: '//', mime: 'text/css' },
    json:       { label: 'JSON',           ext: 'json', comment: '//', mime: 'application/json' },
    markdown:   { label: 'Markdown',       ext: 'md',   comment: '#',  mime: 'text/markdown' }
  };

  const TEMPLATES = {
    python: '# Python 3 inside Itachi Code Studio\nprimes = [n for n in range(2, 50) if all(n % d != 0 for d in range(2, int(n**0.5) + 1))]\nprint("Primes up to 50:", primes)\nprint("Total:", len(primes))',
    html: '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Itachi Mini App</title>\n<style>\n  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f0f10;color:#f3f3f4;font-family:system-ui,sans-serif}\n  .card{width:min(90vw,320px);padding:22px;border-radius:20px;background:#19191a;border:1px solid #2b2c30;text-align:center}\n  h2{margin:0 0 8px;font-size:20px}\n  .num{font-size:46px;font-weight:700;margin:14px 0;color:#20b8cd}\n  button{padding:11px 18px;border-radius:12px;border:0;background:#f3f3f4;color:#0f0f10;font-weight:700;cursor:pointer;margin:4px}\n</style>\n</head>\n<body>\n  <div class="card">\n    <h2>Interactive App</h2>\n    <div class="num" id="cnt">0</div>\n    <button id="add">+1 Tap</button>\n    <button id="rst">Reset</button>\n  </div>\n  <script>\n    let n = 0;\n    const el = document.getElementById("cnt");\n    document.getElementById("add").onclick = () => { n++; el.textContent = n; };\n    document.getElementById("rst").onclick = () => { n = 0; el.textContent = 0; };\n  </script>\n</body>\n</html>',
    javascript: '// JavaScript ES6+ Live Runner\nconst scores = [88, 94, 79, 97, 91];\nconst avg = scores.reduce((a, b) => a + b, 0) / scores.length;\nconsole.log("Scores:", scores.join(", "));\nconsole.log("Average:", avg.toFixed(2));\nconsole.log("Top Score:", Math.max(...scores));',
    typescript: '// TypeScript Live Runner\ninterface Mission { name: string; score: number; }\nconst tasks: Mission[] = [\n  { name: "Glass UI", score: 98 },\n  { name: "Kali Terminal", score: 96 }\n];\nfor (const t of tasks) {\n  console.log(t.name + " -> " + t.score + "/100");\n}',
    sql: '-- Built-in SQL Engine\nCREATE TABLE students (id, name, subject, marks);\nINSERT INTO students VALUES (1, "Aarav", "Chemistry", 94);\nINSERT INTO students VALUES (2, "Diya", "Physics", 97);\nINSERT INTO students VALUES (3, "Kabir", "Maths", 91);\nSELECT name, subject, marks FROM students WHERE marks >= 92 ORDER BY marks DESC;',
    c: '#include <stdio.h>\n\nint main() {\n    int sum = 0;\n    for (int i = 1; i <= 10; i++) {\n        sum = sum + i;\n    }\n    printf("Sum of 1..10 = %d\\n", sum);\n    printf("Ready to export as main.c!\\n");\n    return 0;\n}',
    cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n = 5;\n    int fact = 1;\n    for (int i = 1; i <= n; i++) {\n        fact = fact * i;\n    }\n    cout << "Factorial of " << n << " = " << fact << endl;\n    return 0;\n}',
    java: 'public class Main {\n    public static void main(String[] args) {\n        int total = 0;\n        for (int i = 1; i <= 5; i++) {\n            total = total + i * i;\n        }\n        System.out.println("Sum of squares (1..5) = " + total);\n    }\n}',
    bash: '#!/bin/bash\n# Runs directly in Itachi Kali Shell\nwhoami\nuname -a\nipcalc 192.168.1.10/24\nport 443\nsha256 itachi-ai',
    css: '/* Live CSS Playground */\n.glass-card {\n  padding: 24px;\n  border-radius: 20px;\n  background: rgba(255, 255, 255, 0.08);\n  border: 1px solid rgba(255, 255, 255, 0.16);\n  color: #f3f3f4;\n  text-align: center;\n}',
    json: '{\n  "app": "Itachi AI Studio",\n  "version": "V131",\n  "languages": ["Python", "HTML", "JS", "TS", "SQL", "C", "C++", "Java", "Bash"],\n  "kaliShell": true\n}',
    markdown: '# Itachi AI Code Studio\n\n- **Multi-Language:** Python, HTML, JS, TS, SQL, C, C++, Java, Bash\n- **PC Shortcuts:** `Ctrl+Enter` Run, `Ctrl+S` Save, `Ctrl+Shift+P` Command Palette\n- **Kali Terminal:** Built-in defensive security & Linux commands'
  };

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function toast(msg) {
    try {
      if (typeof showToast === 'function') { showToast(msg); return; }
    } catch (_) {}
    const t = document.createElement('div');
    t.className = 'pp-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2000);
  }

  let _v135ExplicitDownload = false;

  function downloadFile(filename, content, mime) {
    if (!_v135ExplicitDownload) return;
    _v135ExplicitDownload = false;
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Downloaded ' + filename + ' ✓');
  }

  function detectLangFromName(name) {
    const ext = (String(name || '').split('.').pop() || '').toLowerCase();
    for (const k of Object.keys(LANGS)) {
      if (LANGS[k].ext === ext) return k;
    }
    return 'python';
  }

  // Persistent multi-file workspace
  function loadFiles() {
    try {
      const raw = JSON.parse(localStorage.getItem(FILES_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch (_) {}
    return [
      { name: 'main.py', lang: 'python', code: TEMPLATES.python },
      { name: 'app.html', lang: 'html', code: TEMPLATES.html },
      { name: 'script.js', lang: 'javascript', code: TEMPLATES.javascript },
      { name: 'recon.sh', lang: 'bash', code: TEMPLATES.bash }
    ];
  }

  let _files = loadFiles();
  let _assets = {}; // Uploaded binary game assets (png/jpg/webp/gif/mp3/wav/ogg -> dataURL)

  const ARCADE_GAME_HTML = [
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Itachi Neon Dodger</title>',
    '<style>*{box-sizing:border-box;user-select:none;-webkit-user-select:none}body{margin:0;overflow:hidden;background:#0a0b0e;color:#f3f3f4;font-family:system-ui,sans-serif;touch-action:none}canvas{display:block;width:100vw;height:100vh}.hud{position:fixed;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;font-weight:700;font-size:14px}.pill{padding:6px 12px;border-radius:999px;background:rgba(20,22,26,.78);border:1px solid rgba(255,255,255,.14)}.over{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(8,9,12,.76)}.over.on{display:flex}.card{padding:22px 26px;border-radius:20px;background:#16171a;border:1px solid rgba(255,255,255,.14);text-align:center}button{margin-top:12px;padding:11px 22px;border-radius:12px;border:0;background:#f3f3f4;color:#0f0f10;font-weight:700;font-size:14px;cursor:pointer}</style>',
    '</head><body>',
    '<div class="hud"><span class="pill" id="sc">Score: 0</span><span class="pill" id="hi">Best: 0</span></div>',
    '<canvas id="c"></canvas>',
    '<div class="over" id="ov"><div class="card"><h2 style="margin:0 0 6px">Game Over</h2><div id="fsc" style="color:#20b8cd;font-size:20px;font-weight:700"></div><button id="rb">Play Again</button></div></div>',
    '<script>',
    'const c=document.getElementById("c"),x=c.getContext("2d"),scEl=document.getElementById("sc"),hiEl=document.getElementById("hi"),ov=document.getElementById("ov"),fsc=document.getElementById("fsc");',
    'let W=0,H=0,px=0,py=0,tx=0,score=0,best=0,alive=true,obs=[],stars=[],keys={};',
    'function fit(){W=c.width=innerWidth;H=c.height=innerHeight;if(!px){px=tx=W/2;}py=H-72;}addEventListener("resize",fit);fit();',
    'for(let i=0;i<36;i++)stars.push({x:Math.random()*W,y:Math.random()*H,s:1+Math.random()*2,v:.6+Math.random()*1.6});',
    'addEventListener("keydown",e=>keys[e.key]=true);addEventListener("keyup",e=>keys[e.key]=false);',
    'const mv=e=>{const pt=e.touches?e.touches[0]:e;tx=pt.clientX;};addEventListener("pointermove",mv);addEventListener("touchmove",mv,{passive:true});addEventListener("pointerdown",mv);',
    'function reset(){obs=[];score=0;alive=true;px=tx=W/2;ov.classList.remove("on");}',
    'document.getElementById("rb").onclick=reset;',
    'let spawnT=0;function loop(){requestAnimationFrame(loop);x.fillStyle="#0a0b0e";x.fillRect(0,0,W,H);',
    'stars.forEach(s=>{s.y+=s.v;if(s.y>H){s.y=0;s.x=Math.random()*W;}x.fillStyle="rgba(255,255,255,.35)";x.fillRect(s.x,s.y,s.s,s.s);});',
    'if(!alive)return;if(keys.ArrowLeft||keys.a||keys.A)tx-=7;if(keys.ArrowRight||keys.d||keys.D)tx+=7;tx=Math.max(20,Math.min(W-20,tx));px+=(tx-px)*0.22;',
    'score++;scEl.textContent="Score: "+Math.floor(score/6);if(Math.floor(score/6)>best){best=Math.floor(score/6);hiEl.textContent="Best: "+best;}',
    'spawnT++;if(spawnT>Math.max(14,34-Math.floor(score/250))){spawnT=0;obs.push({x:20+Math.random()*(W-40),y:-24,r:14+Math.random()*16,v:3.2+Math.min(5,score/600)});}',
    'x.fillStyle="#20b8cd";x.beginPath();x.arc(px,py,16,0,Math.PI*2);x.fill();x.strokeStyle="#fff";x.lineWidth=2;x.stroke();',
    'for(let i=obs.length-1;i>=0;i--){const o=obs[i];o.y+=o.v;x.fillStyle="#f43f5e";x.beginPath();x.arc(o.x,o.y,o.r,0,Math.PI*2);x.fill();',
    'if(Math.hypot(o.x-px,o.y-py)<o.r+14){alive=false;fsc.textContent="Score: "+Math.floor(score/6);ov.classList.add("on");}if(o.y>H+40)obs.splice(i,1);}}loop();',
    '</script></body></html>'
  ].join('\n');

  function findWorkspaceFileByRef(refPath) {
    const clean = String(refPath || '').trim().replace(/^\.\//, '').replace(/^\//, '');
    const base = clean.split('/').pop();
    return _files.find((f) => f.name === clean || f.name === base);
  }

  function bundleProjectHtml(entryFile, includeErrorBridge) {
    let html = String(entryFile && entryFile.code || '');
    const hasDoc = /<html|<body|<head|<!doctype/i.test(html);
    if (!hasDoc) {
      html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>';
    }
    const inlinedNames = new Set([entryFile.name]);

    // 1. Inline <link rel="stylesheet" href="local.css">
    html = html.replace(/<link\b[^>]*href=["']([^"']+\.css)["'][^>]*>/gi, (full, href) => {
      if (/^https?:\/\//i.test(href)) return full;
      const target = findWorkspaceFileByRef(href);
      if (!target) return full;
      inlinedNames.add(target.name);
      return '<style>\n' + target.code + '\n</style>';
    });

    // 2. Inline <script src="local.js"></script>
    html = html.replace(/<script\b[^>]*src=["']([^"']+\.(?:js|mjs|ts))["'][^>]*>\s*<\/script>/gi, (full, src) => {
      if (/^https?:\/\//i.test(src)) return full;
      const target = findWorkspaceFileByRef(src);
      if (!target) return full;
      inlinedNames.add(target.name);
      const jsBody = target.lang === 'typescript' ? stripTypeScript(target.code) : target.code;
      return '<script>\n' + jsBody + '\n</' + 'script>';
    });

    // 3. Auto-link sibling style.css / game.css when HTML has no inline <style> and user added CSS file
    const siblingCss = _files.filter((f) => f.lang === 'css' && !inlinedNames.has(f.name) && f.code.trim() && f.code.trim() !== TEMPLATES.css.trim());
    if (siblingCss.length) {
      const cssTag = '<style>\n' + siblingCss.map((f) => f.code).join('\n') + '\n</style>';
      html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, cssTag + '\n</head>') : (cssTag + html);
    }

    // 4. Auto-link sibling game.js / main.js / app.js when user edited/imported custom JS alongside bare HTML
    const siblingJs = _files.filter((f) => (f.lang === 'javascript' || f.lang === 'typescript') && !inlinedNames.has(f.name) && f.code.trim() && f.code.trim() !== TEMPLATES.javascript.trim() && f.code.trim() !== TEMPLATES.typescript.trim());
    if (siblingJs.length && !/<script\b/i.test(html)) {
      const jsTag = '<script>\n' + siblingJs.map((f) => (f.lang === 'typescript' ? stripTypeScript(f.code) : f.code)).join('\n') + '\n</' + 'script>';
      html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, jsTag + '\n</body>') : (html + jsTag);
    }

    // 5. Replace uploaded binary game assets (png/jpg/mp3/wav/svg) with their live data: URLs
    Object.keys(_assets).forEach((assetName) => {
      const dataUrl = _assets[assetName];
      const escapedName = assetName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp('(["\'(])(?:\\.\\/|\\/)?(?:assets\\/|images\\/|img\\/|audio\\/|sounds\\/)?' + escapedName + '(["\')])', 'g'), '$1' + dataUrl + '$2');
    });

    // 6. Optional live runtime error + console bridge back to Code Studio Console
    if (includeErrorBridge) {
      const bridge = '<script>(function(){const send=(t,m)=>{try{parent.postMessage({__v132FrameLog:true,type:t,msg:String(m)},"*");}catch(_){}};window.addEventListener("error",e=>send("err",(e.message||"Runtime error")+(e.lineno?" (line "+e.lineno+")":"")));window.addEventListener("unhandledrejection",e=>send("err","Promise error: "+(e.reason&&e.reason.message||e.reason)));const oe=console.error;console.error=function(...a){send("err",a.join(" "));return oe.apply(console,a);};})();</' + 'script>';
      html = /<head>/i.test(html) ? html.replace(/<head>/i, '<head>\n' + bridge) : (bridge + html);
    }
    return html;
  }

  let _v135PreviewBlobUrl = '';
  let _v136ScriptBlobUrls = [];

  function revokePreviewBlobs() {
    if (_v135PreviewBlobUrl) {
      try { URL.revokeObjectURL(_v135PreviewBlobUrl); } catch (_) {}
      _v135PreviewBlobUrl = '';
    }
    while (_v136ScriptBlobUrls.length) {
      const u = _v136ScriptBlobUrls.pop();
      try { URL.revokeObjectURL(u); } catch (_) {}
    }
  }

  function externalizeInlineScriptsToBlobs(htmlStr) {
    // Converts inline <script>...</script> into <script src="blob:..."></script>
    // so user apps & HTML5 games execute 100% cleanly under strict CSP (zero unsafe-inline)!
    return String(htmlStr || '').replace(/<script(\b[^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, body) => {
      if (/\bsrc\s*=/i.test(attrs || '')) return full;
      const trimmed = String(body || '').trim();
      if (!trimmed) return full;
      const typeM = String(attrs || '').match(/\btype\s*=\s*["']([^"']+)["']/i);
      if (typeM && !/javascript|module|ecmascript/i.test(typeM[1])) return full;
      try {
        const jsBlob = new Blob([trimmed], { type: 'application/javascript;charset=utf-8' });
        const jsUrl = URL.createObjectURL(jsBlob);
        _v136ScriptBlobUrls.push(jsUrl);
        return '<script' + (attrs || '') + ' src="' + jsUrl + '"></' + 'script>';
      } catch (_) {
        return full;
      }
    });
  }

  function loadHtmlIntoPreviewFrame(frameEl, htmlStr) {
    if (!frameEl) return;
    revokePreviewBlobs();
    try {
      const cspSafeHtml = externalizeInlineScriptsToBlobs(htmlStr);
      const blob = new Blob([cspSafeHtml], { type: 'text/html;charset=utf-8' });
      _v135PreviewBlobUrl = URL.createObjectURL(blob);
      frameEl.removeAttribute('srcdoc');
      frameEl.src = _v135PreviewBlobUrl;
    } catch (_) {
      frameEl.removeAttribute('src');
      frameEl.srcdoc = String(htmlStr || '');
    }
  }

  let _activeIdx = 0;
  try {
    const savedActive = localStorage.getItem(ACTIVE_KEY);
    const idx = _files.findIndex((f) => f.name === savedActive);
    if (idx >= 0) _activeIdx = idx;
  } catch (_) {}

  function saveFiles() {
    try {
      localStorage.setItem(FILES_KEY, JSON.stringify(_files));
      if (_files[_activeIdx]) localStorage.setItem(ACTIVE_KEY, _files[_activeIdx].name);
    } catch (_) {}
  }

  function currentFile() {
    if (!_files[_activeIdx]) _activeIdx = 0;
    return _files[_activeIdx];
  }

  // ============================================================================
  // STRICT-CSP SAFE EXECUTION ENGINES (zero dynamic code evaluation)
  // ============================================================================

  // 1. JS / TS Runner via Sandboxed Blob Web Worker
  function stripTypeScript(tsCode) {
    return String(tsCode || '')
      .replace(/^\s*interface\s+[A-Za-z0-9_]+\s*\{[^}]*\}\s*;?/gm, '')
      .replace(/^\s*type\s+[A-Za-z0-9_]+\s*=\s*[^;]+;/gm, '')
      .replace(/:\s*(?:string|number|boolean|any|void|unknown|never|object|Record<[^>]+>|Array<[^>]+>|[A-Z][A-Za-z0-9_]*)(?:\[\])?(?=\s*[,)=;{])/g, '')
      .replace(/\s+as\s+(?:string|number|boolean|any|const|[A-Z][A-Za-z0-9_]*)/g, '');
  }

  function runJsInWorker(code, isTs) {
    return new Promise((resolve) => {
      const cleaned = isTs ? stripTypeScript(code) : code;
      const workerSrc = [
        'const __logs = [];',
        'const __fmt = (v) => { if (typeof v === "string") return v; try { return JSON.stringify(v); } catch(_) { return String(v); } };',
        'console.log = (...a) => __logs.push(a.map(__fmt).join(" "));',
        'console.info = console.log;',
        'console.warn = (...a) => __logs.push("[warn] " + a.map(__fmt).join(" "));',
        'console.error = (...a) => __logs.push("[err] " + a.map(__fmt).join(" "));',
        'try {',
        cleaned,
        '  self.postMessage({ ok: true, out: __logs.join("\\n") || "(Finished with no console output)" });',
        '} catch (e) {',
        '  self.postMessage({ ok: false, out: (__logs.length ? __logs.join("\\n") + "\\n" : "") + "Error: " + (e && e.message ? e.message : String(e)) });',
        '}'
      ].join('\n');
      let worker = null;
      let url = '';
      let done = false;
      const finish = (res) => {
        if (done) return;
        done = true;
        try { if (worker) worker.terminate(); } catch (_) {}
        try { if (url) URL.revokeObjectURL(url); } catch (_) {}
        resolve(res);
      };
      try {
        const blob = new Blob([workerSrc], { type: 'application/javascript' });
        url = URL.createObjectURL(blob);
        worker = new Worker(url);
        const timer = setTimeout(() => finish({ ok: false, out: 'Timeout (4s): Infinite loop stopped.' }), 4000);
        worker.onmessage = (e) => { clearTimeout(timer); finish(e.data || { ok: true, out: '' }); };
        worker.onerror = (e) => { clearTimeout(timer); finish({ ok: false, out: 'Syntax/Runtime Error: ' + (e.message || 'Check code') }); };
      } catch (e) {
        finish({ ok: false, out: 'Worker blocked: ' + (e && e.message || e) });
      }
    });
  }

  // 2. Pure-JS Relational SQL Engine
  function runSqlEngine(sqlText) {
    const tables = {};
    const out = [];
    const stmts = String(sqlText || '')
      .replace(/--[^\n]*/g, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);

    const parseVal = (raw) => {
      const s = raw.trim();
      if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
      if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
      if (s.toUpperCase() === 'NULL') return null;
      return s;
    };

    const splitCsv = (str) => {
      const res = [];
      let cur = '', q = '';
      for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (q) { cur += c; if (c === q) q = ''; }
        else if (c === '"' || c === "'") { q = c; cur += c; }
        else if (c === ',') { res.push(cur.trim()); cur = ''; }
        else cur += c;
      }
      if (cur.trim()) res.push(cur.trim());
      return res;
    };

    for (const st of stmts) {
      let m;
      if ((m = st.match(/^CREATE\s+TABLE\s+([A-Za-z0-9_]+)\s*\(([\s\S]+)\)$/i))) {
        const name = m[1].toLowerCase();
        const cols = splitCsv(m[2]).map((c) => c.split(/\s+/)[0]);
        tables[name] = { cols, rows: [] };
        out.push('Table "' + name + '" created (' + cols.join(', ') + ').');
      } else if ((m = st.match(/^INSERT\s+INTO\s+([A-Za-z0-9_]+)(?:\s*\(([^)]+)\))?\s+VALUES\s*\(([\s\S]+)\)$/i))) {
        const name = m[1].toLowerCase();
        const t = tables[name];
        if (!t) { out.push('Error: Table "' + name + '" not found.'); continue; }
        const cols = m[2] ? splitCsv(m[2]) : t.cols;
        const vals = splitCsv(m[3]).map(parseVal);
        const row = {};
        cols.forEach((c, idx) => { row[c] = vals[idx]; });
        t.rows.push(row);
      } else if ((m = st.match(/^SELECT\s+([\s\S]+?)\s+FROM\s+([A-Za-z0-9_]+)(?:\s+WHERE\s+([\s\S]+?))?(?:\s+ORDER\s+BY\s+([A-Za-z0-9_]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i))) {
        const selColsRaw = m[1].trim();
        const name = m[2].toLowerCase();
        const whereRaw = m[3] ? m[3].trim() : '';
        const orderCol = m[4] || '';
        const orderDir = (m[5] || 'ASC').toUpperCase();
        const limitN = m[6] ? Number(m[6]) : 0;
        const t = tables[name];
        if (!t) { out.push('Error: Table "' + name + '" not found.'); continue; }
        let rows = t.rows.slice();
        if (whereRaw) {
          const wm = whereRaw.match(/^([A-Za-z0-9_]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
          if (wm) {
            const wc = wm[1], op = wm[2], wv = parseVal(wm[3]);
            rows = rows.filter((r) => {
              const v = r[wc];
              if (op === '=') return v == wv;
              if (op === '!=' || op === '<>') return v != wv;
              if (op === '>=') return v >= wv;
              if (op === '<=') return v <= wv;
              if (op === '>') return v > wv;
              if (op === '<') return v < wv;
              return true;
            });
          }
        }
        if (orderCol) {
          rows.sort((a, b) => {
            if (a[orderCol] === b[orderCol]) return 0;
            return (a[orderCol] > b[orderCol] ? 1 : -1) * (orderDir === 'DESC' ? -1 : 1);
          });
        }
        if (limitN > 0) rows = rows.slice(0, limitN);
        if (/^COUNT\(\*\)$/i.test(selColsRaw)) {
          out.push('COUNT(*): ' + rows.length);
          continue;
        }
        const cols = selColsRaw === '*' ? t.cols : splitCsv(selColsRaw);
        const widths = cols.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? '').length)));
        const pad = (s, w) => String(s ?? '').padEnd(w, ' ');
        const header = cols.map((c, i) => pad(c, widths[i])).join(' | ');
        const sep = widths.map((w) => '-'.repeat(w)).join('-+-');
        const body = rows.map((r) => cols.map((c, i) => pad(r[c], widths[i])).join(' | '));
        out.push([header, sep, ...body, '(' + rows.length + ' rows)'].join('\n'));
      } else if (/^SHOW\s+TABLES$/i.test(st)) {
        out.push('Tables: ' + (Object.keys(tables).join(', ') || '(none)'));
      } else if ((m = st.match(/^DELETE\s+FROM\s+([A-Za-z0-9_]+)(?:\s+WHERE\s+([A-Za-z0-9_]+)\s*=\s*(.+))?$/i))) {
        const t = tables[m[1].toLowerCase()];
        if (t) {
          const before = t.rows.length;
          t.rows = m[2] ? t.rows.filter((r) => r[m[2]] != parseVal(m[3])) : [];
          out.push('Deleted ' + (before - t.rows.length) + ' row(s).');
        }
      } else {
        out.push('Executed: ' + st.slice(0, 60));
      }
    }
    return out.join('\n\n') || '(No SQL statements executed)';
  }

  // 3. Pure-JS Safe Expression Evaluator (Arithmetic + Variables — zero dynamic evaluation)
  function evalMathExpr(expr, env) {
    let s = String(expr || '').trim();
    // Replace known variable names with numeric/string values
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) { i++; continue; }
      if (s[i] === '"' || s[i] === "'") {
        const q = s[i++];
        let str = '';
        while (i < s.length && s[i] !== q) {
          if (s[i] === '\\' && i + 1 < s.length) {
            const nxt = s[++i];
            str += nxt === 'n' ? '\n' : nxt === 't' ? '\t' : nxt;
            i++;
          } else str += s[i++];
        }
        i++;
        tokens.push({ t: 'str', v: str });
        continue;
      }
      if (/\d/.test(s[i])) {
        let num = '';
        while (i < s.length && /[\d.]/.test(s[i])) num += s[i++];
        tokens.push({ t: 'num', v: Number(num) });
        continue;
      }
      if (/[A-Za-z_]/.test(s[i])) {
        let id = '';
        while (i < s.length && /[A-Za-z0-9_]/.test(s[i])) id += s[i++];
        if (id in env) {
          const val = env[id];
          tokens.push({ t: typeof val === 'string' ? 'str' : 'num', v: val });
        } else {
          tokens.push({ t: 'num', v: 0 });
        }
        continue;
      }
      const two = s.slice(i, i + 2);
      if (['<=', '>=', '==', '!='].includes(two)) { tokens.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/%()<>'.includes(s[i])) { tokens.push({ t: 'op', v: s[i++] }); continue; }
      i++;
    }
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];
    function parseCmp() {
      let left = parseAdd();
      while (peek() && peek().t === 'op' && ['<', '>', '<=', '>=', '==', '!='].includes(peek().v)) {
        const op = next().v, right = parseAdd();
        if (op === '<') left = left < right ? 1 : 0;
        else if (op === '>') left = left > right ? 1 : 0;
        else if (op === '<=') left = left <= right ? 1 : 0;
        else if (op === '>=') left = left >= right ? 1 : 0;
        else if (op === '==') left = left == right ? 1 : 0;
        else if (op === '!=') left = left != right ? 1 : 0;
      }
      return left;
    }
    function parseAdd() {
      let left = parseMul();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = next().v, right = parseMul();
        if (op === '+') left = (typeof left === 'string' || typeof right === 'string') ? String(left) + String(right) : Number(left) + Number(right);
        else left = Number(left) - Number(right);
      }
      return left;
    }
    function parseMul() {
      let left = parsePrim();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const op = next().v, right = parsePrim();
        if (op === '*') left = Number(left) * Number(right);
        else if (op === '/') left = Number(right) === 0 ? 0 : Number(left) / Number(right);
        else left = Number(left) % Number(right);
      }
      return left;
    }
    function parsePrim() {
      const tk = peek();
      if (!tk) return 0;
      if (tk.t === 'op' && tk.v === '-') { next(); return -Number(parsePrim()); }
      if (tk.t === 'op' && tk.v === '(') { next(); const v = parseCmp(); if (peek() && peek().v === ')') next(); return v; }
      next();
      return tk.v;
    }
    return parseCmp();
  }

  // 4. Pure-JS Runner for C / C++ / Java (runs variables, for loops, printf / cout / System.out.println!)
  function runCompiledSim(code, lang) {
    const env = {};
    const out = [];
    const lines = String(code || '').split(/\r?\n/);

    function execSingleLine(raw) {
      const l = raw.trim().replace(/;$/, '').trim();
      if (!l || l.startsWith('#') || l.startsWith('//') || l.startsWith('using ') || l.startsWith('public class') || l.startsWith('public static') || l.startsWith('int main') || l === '{' || l === '}' || l.startsWith('return ')) return;

      let m;
      // Variable declaration / assignment: int x = 5; or x = x + 1;
      if ((m = l.match(/^(?:(?:int|long|float|double|var|String|char\s*\*|auto)\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/))) {
        env[m[1]] = evalMathExpr(m[2], env);
        return;
      }
      // Increment/decrement: i++ / i--
      if ((m = l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+\+|--)$/))) {
        env[m[1]] = Number(env[m[1]] || 0) + (m[2] === '++' ? 1 : -1);
        return;
      }
      // C printf("... %d ...", args)
      if ((m = l.match(/^printf\s*\(\s*"((?:[^"\\]|\\.)*)"\s*(?:,\s*(.+))?\)$/))) {
        let fmt = m[1].replace(/\\n/g, '\n').replace(/\\t/g, '\t');
        const args = m[2] ? m[2].split(',').map((a) => evalMathExpr(a, env)) : [];
        let ai = 0;
        fmt = fmt.replace(/%[dfis]/g, () => String(args[ai++] ?? ''));
        out.push(fmt);
        return;
      }
      // C++ cout << a << b << endl
      if (/^(?:std::)?cout\s*<</.test(l)) {
        const parts = l.replace(/^(?:std::)?cout\s*<</, '').split('<<').map((p) => p.trim());
        let txt = '';
        for (const p of parts) {
          if (p === 'endl' || p === 'std::endl') txt += '\n';
          else txt += String(evalMathExpr(p, env));
        }
        out.push(txt);
        return;
      }
      // Java System.out.println(...) / System.out.print(...)
      if ((m = l.match(/^System\.out\.print(ln)?\s*\(([\s\S]+)\)$/))) {
        const v = evalMathExpr(m[2], env);
        out.push(String(v) + (m[1] ? '\n' : ''));
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const l = lines[i].trim();
      const fm = l.match(/^for\s*\(\s*(?:int\s+)?([A-Za-z_]\w*)\s*=\s*([^;]+);\s*([^;]+);\s*([^)]+)\)\s*\{?/);
      if (fm) {
        const varName = fm[1];
        const initExpr = fm[2];
        const condExpr = fm[3];
        const stepExpr = fm[4].trim();
        const bodyLines = [];
        let j = i + 1;
        while (j < lines.length && !lines[j].trim().startsWith('}')) {
          bodyLines.push(lines[j]);
          j++;
        }
        env[varName] = evalMathExpr(initExpr, env);
        let guard = 0;
        while (evalMathExpr(condExpr, env) && guard++ < 500) {
          for (const bl of bodyLines) execSingleLine(bl);
          if (stepExpr.endsWith('++')) env[varName] = Number(env[varName]) + 1;
          else if (stepExpr.endsWith('--')) env[varName] = Number(env[varName]) - 1;
          else execSingleLine(stepExpr);
        }
        i = j;
        continue;
      }
      execSingleLine(l);
    }

    const joined = out.join('').trim();
    return joined
      ? joined + '\n\n[' + LANGS[lang].label + ' built-in runner · tap "⬇ File" to export .' + LANGS[lang].ext + ']'
      : '[' + LANGS[lang].label + ' parsed cleanly · no print output detected. Tap "⬇ File" to download .' + LANGS[lang].ext + ']';
  }

  // ============================================================================
  // BUILT-IN KALI LINUX TERMINAL ENGINE (SAFE & DEFENSIVE + SYNCED FS)
  // ============================================================================
  const TERMUX_URL_KEY = 'itachi_v133_termux_url';
  const TERMUX_TOK_KEY = 'itachi_v133_termux_tok';
  const TERMUX_ON_KEY  = 'itachi_v133_termux_on';
  let _termuxConnected = false;
  let _termuxTools = [];

  function getTermuxCfg() {
    try {
      return {
        url: (localStorage.getItem(TERMUX_URL_KEY) || 'http://127.0.0.1:8787').trim().replace(/\/+$/, ''),
        tok: (localStorage.getItem(TERMUX_TOK_KEY) || 'itachi-kali-133').trim(),
        on:  localStorage.getItem(TERMUX_ON_KEY) === '1'
      };
    } catch (_) {
      return { url: 'http://127.0.0.1:8787', tok: 'itachi-kali-133', on: false };
    }
  }

  function saveTermuxCfg(url, tok, on) {
    try {
      localStorage.setItem(TERMUX_URL_KEY, String(url || 'http://127.0.0.1:8787').trim().replace(/\/+$/, ''));
      localStorage.setItem(TERMUX_TOK_KEY, String(tok || 'itachi-kali-133').trim());
      localStorage.setItem(TERMUX_ON_KEY, on ? '1' : '0');
    } catch (_) {}
  }

  async function pingTermuxBridge() {
    const cfg = getTermuxCfg();
    try {
      const res = await fetch(cfg.url + '/health', { method: 'GET' });
      if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
      const data = await res.json();
      if (data && data.ok) {
        _termuxConnected = true;
        _termuxTools = Array.isArray(data.tools) ? data.tools : [];
        if (data.cwd) _kaliCwd = data.cwd;
        return { ok: true, data };
      }
      return { ok: false, error: 'Invalid response' };
    } catch (_) {
      _termuxConnected = false;
      return { ok: false, error: 'Bridge offline — Termux mein `python3 itachi-kali-bridge.py` chalayein.' };
    }
  }

  async function execOnTermux(cmd) {
    const cfg = getTermuxCfg();
    const res = await fetch(cfg.url + '/exec', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Itachi-Token': cfg.tok
      },
      body: JSON.stringify({ cmd, timeout: 30 })
    });
    const d = await res.json();
    if (d && d.cwd) _kaliCwd = d.cwd;
    if (res.status === 401) return 'Auth Error: Token mismatch — Connect panel mein X-Itachi-Token check karein.';
    const parts = [];
    if (d && d.stdout) parts.push(d.stdout.replace(/\n$/, ''));
    if (d && d.stderr) parts.push('[stderr]\n' + d.stderr.replace(/\n$/, ''));
    if (d && d.error) parts.push('[error] ' + d.error);
    return parts.join('\n') || '(exit ' + (d ? d.code : 0) + ')';
  }

  async function syncAndRunOnTermux(fileObj) {
    const cfg = getTermuxCfg();
    const wRes = await fetch(cfg.url + '/write', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Itachi-Token': cfg.tok
      },
      body: JSON.stringify({ name: fileObj.name, content: fileObj.code })
    });
    const wd = await wRes.json();
    if (!wd || !wd.ok) return 'Sync failed: ' + (wd && wd.error || 'Check Termux bridge');
    const p = wd.path;
    const runMap = {
      python: 'python3 "' + p + '"',
      javascript: 'node "' + p + '"',
      bash: 'bash "' + p + '"',
      c: 'gcc "' + p + '" -o /tmp/itachi_c_out && /tmp/itachi_c_out',
      cpp: 'g++ "' + p + '" -o /tmp/itachi_cpp_out && /tmp/itachi_cpp_out',
      java: 'javac "' + p + '" && java -cp "' + p.replace(/\/[^/]+$/, '') + '" ' + fileObj.name.replace(/\.java$/i, '')
    };
    const runCmd = runMap[fileObj.lang];
    if (!runCmd) return 'Synced to ' + p + ' ✓';
    const out = await execOnTermux(runCmd);
    return '[Real Termux · ' + fileObj.name + ']\n' + out;
  }

  const _kaliHistory = [];
  let _kaliHistPtr = -1;
  let _kaliDirs = ['~', '~/projects', '~/scripts', '~/tools'];
  let _kaliCwd = '~';

  async function runKaliCommand(rawCmd) {
    let cmdLine = String(rawCmd || '').trim();
    if (!cmdLine) return '';
    // Allow `sudo <cmd>` seamlessly
    if (/^sudo\s+/i.test(cmdLine)) cmdLine = cmdLine.replace(/^sudo\s+/i, '').trim();
    const parts = cmdLine.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map((a) => a.replace(/^["']|["']$/g, ''));

    if (cmd === 'help') {
      return [
        'Itachi Kali Shell (Defensive Lab & Dev Terminal):',
        '  Files   : ls, pwd, cd, mkdir, touch <f>, cat <f>, edit <f>, rm <f>, grep <q> <f>, tree',
        '  Runners : python3 <f>, node <f>, bash <f>, run <f>, sql <query>',
        '  Security: ipcalc <cidr>, port <num>, sha256 <text>, base64 -e|-d <txt>,',
        '            passcheck <pwd>, urlcheck <url>, mac <addr>, ipv6 <addr>,',
        '            bin <ip>, audit <file>, dns <domain>, nmap <host>',
        '  System  : whoami, uname -a, neofetch, date, history, clear'
      ].join('\n');
    }
    if (cmd === 'whoami') return 'itachi';
    if (cmd === 'pwd') return _kaliCwd.replace(/^~/, '/home/itachi');
    if (cmd === 'date') return new Date().toString();
    if (cmd === 'uname') return 'Linux itachi-kali 6.8.11-kali-arm64 #1 SMP PREEMPT aarch64 GNU/Linux';
    if (cmd === 'history') return _kaliHistory.map((h, i) => '  ' + (i + 1) + '  ' + h).join('\n') || '(empty)';
    if (cmd === 'echo') return args.join(' ');
    if (cmd === 'neofetch') {
      return [
        '   .-.      itachi@kali',
        '  (o o)     -----------',
        '  | O |     OS: Itachi Kali Mobile Shell V131',
        '  |   |     Kernel: WebSandbox 6.8 (Zero-Eval CSP)',
        '  \'~~~\'     Languages: Python3, HTML, JS, TS, SQL, C, C++, Java, Bash',
        '            Files: ' + _files.length + ' in workspace · Tools: NEXA Defensive Suite'
      ].join('\n');
    }
    if (cmd === 'ls' || cmd === 'll') {
      const dirs = _kaliDirs.filter((d) => d !== '~').map((d) => d.replace('~/', '') + '/');
      const fnames = _files.map((f) => cmd === 'll'
        ? '-rw-r--r--  1 itachi  ' + String(f.code.length).padStart(5, ' ') + '  ' + f.name
        : f.name);
      return (cmd === 'll' ? dirs.map((d) => 'drwxr-xr-x  2 itachi    4096  ' + d).concat(fnames).join('\n') : dirs.concat(fnames).join('   '));
    }
    if (cmd === 'tree') {
      return '.\n├── projects/\n├── scripts/\n├── tools/\n' + _files.map((f, i) => (i === _files.length - 1 ? '└── ' : '├── ') + f.name).join('\n');
    }
    if (cmd === 'cd') {
      const target = args[0] || '~';
      if (target === '~' || target === '..' || target === '/') { _kaliCwd = '~'; return ''; }
      const full = target.startsWith('~/') ? target : '~/' + target.replace(/\/$/, '');
      if (_kaliDirs.includes(full)) { _kaliCwd = full; return ''; }
      return 'cd: no such directory: ' + target;
    }
    if (cmd === 'mkdir') {
      if (!args[0]) return 'Usage: mkdir <dirname>';
      const d = '~/' + args[0].replace(/^\//, '').replace(/\/$/, '');
      if (!_kaliDirs.includes(d)) _kaliDirs.push(d);
      return 'Created directory ' + d;
    }
    if (cmd === 'touch') {
      if (!args[0]) return 'Usage: touch <filename>';
      const name = args[0];
      if (!_files.some((f) => f.name === name)) {
        const lang = detectLangFromName(name);
        _files.push({ name, lang, code: TEMPLATES[lang] || '' });
        saveFiles();
        if (window._v131RefreshTabs) window._v131RefreshTabs();
      }
      return 'File ready: ' + name;
    }
    if (cmd === 'cat') {
      const f = _files.find((x) => x.name === args[0]);
      return f ? f.code : 'cat: ' + (args[0] || '') + ': No such file (try `ls`)';
    }
    if (cmd === 'rm') {
      const idx = _files.findIndex((x) => x.name === args[0]);
      if (idx < 0) return 'rm: cannot remove: No such file';
      if (_files.length <= 1) return 'rm: keep at least 1 file in workspace';
      _files.splice(idx, 1);
      if (_activeIdx >= _files.length) _activeIdx = 0;
      saveFiles();
      if (window._v131RefreshTabs) window._v131RefreshTabs();
      return 'Removed ' + args[0];
    }
    if (cmd === 'grep') {
      if (args.length < 2) return 'Usage: grep <pattern> <filename>';
      const f = _files.find((x) => x.name === args[1]);
      if (!f) return 'grep: file not found: ' + args[1];
      const q = args[0].toLowerCase();
      const hits = f.code.split('\n').map((l, i) => (l.toLowerCase().includes(q) ? (i + 1) + ': ' + l : null)).filter(Boolean);
      return hits.length ? hits.join('\n') : '(no matches)';
    }
    if (cmd === 'edit') {
      const idx = _files.findIndex((x) => x.name === args[0]);
      if (idx < 0) return 'edit: file not found. Use `touch ' + (args[0] || 'test.py') + '` first.';
      _activeIdx = idx;
      saveFiles();
      if (window._v131SwitchToEditor) window._v131SwitchToEditor();
      return 'Opened ' + args[0] + ' in Code Studio.';
    }
    if (cmd === 'id') return 'uid=1000(itachi) gid=1000(itachi) groups=1000(itachi),27(sudo)';
    if (cmd === 'uptime') return 'up ' + Math.max(1, Math.floor(performance.now() / 60000)) + ' min,  1 user,  load average: 0.12, 0.08, 0.05';
    if (cmd === 'free') return '              total        used        free\nMem:          4096M       1120M       2976M\nSwap:         1024M          0M       1024M';
    if (cmd === 'df') return 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sandbox    512M   14M  498M   3% /home/itachi';
    if (cmd === 'ps') return '  PID TTY          TIME CMD\n    1 pts/0    00:00:00 itachi-shell\n   42 pts/0    00:00:00 kali-sandbox';
    if (cmd === 'env') return 'USER=itachi\nHOME=/home/itachi\nSHELL=/bin/bash\nTERM=xterm-256color\nPWD=' + _kaliCwd.replace(/^~/, '/home/itachi');
    if (cmd === 'ifconfig' || cmd === 'ip') return 'lo: flags=73<UP,LOOPBACK,RUNNING>  inet 127.0.0.1  netmask 255.0.0.0\nwlan0: sandboxed (use `ipcalc 192.168.1.10/24` or `dns example.com`)';
    if (cmd === 'cp' && args.length >= 2) {
      const src = _files.find((x) => x.name === args[0]);
      if (!src) return 'cp: cannot stat: ' + args[0];
      _files.push({ name: args[1], lang: detectLangFromName(args[1]), code: src.code });
      saveFiles();
      if (window._v131RefreshTabs) window._v131RefreshTabs();
      return 'Copied ' + args[0] + ' -> ' + args[1];
    }
    if (cmd === 'mv' && args.length >= 2) {
      const src = _files.find((x) => x.name === args[0]);
      if (!src) return 'mv: cannot stat: ' + args[0];
      src.name = args[1];
      src.lang = detectLangFromName(args[1]);
      saveFiles();
      if (window._v131RefreshTabs) window._v131RefreshTabs();
      return 'Renamed ' + args[0] + ' -> ' + args[1];
    }
    if (cmd === 'wc' || cmd === 'head' || cmd === 'tail') {
      const f = args[0] ? _files.find((x) => x.name === args[0]) : currentFile();
      if (!f) return cmd + ': file not found';
      const ls = f.code.split('\n');
      if (cmd === 'wc') return ls.length + ' lines  ' + f.code.trim().split(/\s+/).filter(Boolean).length + ' words  ' + f.code.length + ' bytes  ' + f.name;
      if (cmd === 'head') return ls.slice(0, 10).join('\n');
      return ls.slice(-10).join('\n');
    }
    if (cmd === 'curl') {
      const u = args.find((a) => /^https?:\/\//i.test(a));
      if (!u) return 'Usage: curl https://api.github.com/zen';
      try {
        const res = await fetch(u);
        const body = (await res.text()).slice(0, 1200);
        return 'HTTP ' + res.status + ' ' + res.statusText + '\n' + body;
      } catch (err) {
        return 'curl: request blocked by CORS or offline (' + (err && err.message || 'network error') + ')';
      }
    }
    if (cmd === 'sql') {
      const q = cmdLine.replace(/^sql\s*/i, '').trim();
      if (!q) return 'Usage: sql CREATE TABLE t (a); INSERT INTO t VALUES (1); SELECT * FROM t;';
      const f = _files.find((x) => x.name === q);
      return runSqlEngine(f ? f.code : q);
    }
    if (cmd === 'apt' || cmd === 'apt-get' || cmd === 'pkg') {
      return 'Sandbox shell mein `apt/pkg` install nahi hota.\nAsli Linux packages ke liye upar "⚡ Termux Bridge" connect karein aur "Real Termux / Kali Execution ON" chalu karein.';
    }
    if (cmd === 'run' || cmd === 'python3' || cmd === 'python' || cmd === 'node' || cmd === 'bash' || cmd === 'sh' || cmd === 'gcc' || cmd === 'g++' || cmd === 'java' || cmd === 'javac') {
      // Inline one-liners: `python3 -c "print(2+2)"` or `node -e "console.log(2+2)"`
      if ((cmd === 'python3' || cmd === 'python') && args[0] === '-c') {
        const pyCode = args.slice(1).join(' ');
        if (typeof window._v138RunPythonText === 'function') return await window._v138RunPythonText(pyCode);
        return 'Python runner unavailable';
      }
      if (cmd === 'node' && (args[0] === '-e' || args[0] === '-p')) {
        const jsCode = args.slice(1).join(' ');
        const res = await runJsInWorker(cmd === 'node' && args[0] === '-p' ? 'console.log(' + jsCode + ');' : jsCode, false);
        return res.out;
      }
      const f = args[0] ? _files.find((x) => x.name === args[0]) : currentFile();
      if (!f) return cmd + ': file not found: ' + (args[0] || '(none)') + ' (type `ls` to see files)';
      if (f.lang === 'html') {
        if (window._v138PreviewHtmlFromKali) {
          window._v138PreviewHtmlFromKali(f);
          return 'Launched ' + f.name + ' in Live App Preview ✓';
        }
        return 'HTML file ready: ' + f.name;
      }
      if (cmd === 'node' || f.lang === 'javascript' || f.lang === 'typescript') {
        const res = await runJsInWorker(f.code, f.lang === 'typescript');
        return res.out;
      }
      if (f.lang === 'sql') return runSqlEngine(f.code);
      if (cmd === 'gcc' || cmd === 'g++' || cmd === 'java' || cmd === 'javac' || f.lang === 'c' || f.lang === 'cpp' || f.lang === 'java') {
        return runCompiledSim(f.code, f.lang === 'c' || cmd === 'gcc' ? 'c' : (f.lang === 'cpp' || cmd === 'g++' ? 'cpp' : 'java'));
      }
      if (cmd === 'bash' || cmd === 'sh' || f.lang === 'bash') {
        const out = [];
        for (const bl of f.code.split('\n')) {
          const t = bl.trim();
          if (t && !t.startsWith('#')) out.push('$ ' + t + '\n' + (await runKaliCommand(t)));
        }
        return out.join('\n\n') || '(empty script)';
      }
      if (typeof window._v138RunPythonText === 'function') {
        return await window._v138RunPythonText(f.code);
      }
      return 'Python runner ready — switch to Code Studio to run ' + f.name;
    }

    // Defensive Cybersecurity & Networking Commands (real NEXA_TOOLS + Cloudflare DoH)
    if (cmd === 'ipcalc') {
      const cidr = args[0] || '192.168.1.0/24';
      try {
        if (window.NEXA_TOOLS?.net_subnet_calc) {
          const r = JSON.parse(window.NEXA_TOOLS.net_subnet_calc({ cidr }).data);
          if (r.ok) return 'CIDR: ' + cidr + '\nNetwork: ' + r.network + '\nBroadcast: ' + (r.broadcast || '-') + '\nMask: ' + (r.mask || '-') + '\nUsable Hosts: ' + r.usableHosts;
        }
      } catch (_) {}
      return 'Usage: ipcalc 192.168.1.10/24';
    }
    if (cmd === 'port') {
      const p = Number(args[0] || 443);
      try {
        if (window.NEXA_TOOLS?.net_port_lookup) {
          const r = JSON.parse(window.NEXA_TOOLS.net_port_lookup({ port: p }).data);
          return 'Port ' + p + ' -> ' + (r.service || 'Unknown') + (r.risk ? ' · ' + r.risk : '');
        }
      } catch (_) {}
      return 'Usage: port 443';
    }
    if (cmd === 'bin') {
      const ip = args[0] || '192.168.1.1';
      try {
        if (window.NEXA_TOOLS?.net_binary_convert) {
          const r = JSON.parse(window.NEXA_TOOLS.net_binary_convert({ value: ip }).data);
          return ip + ' -> ' + (r.binary || JSON.stringify(r));
        }
      } catch (_) {}
      return 'Usage: bin 192.168.1.1';
    }
    if (cmd === 'sha256' || cmd === 'sha256sum') {
      const text = args.join(' ');
      if (!text) return 'Usage: sha256 <text>';
      try {
        if (window.NEXA_TOOLS?.sec_crypto_helper) {
          const r = JSON.parse(window.NEXA_TOOLS.sec_crypto_helper({ op: 'sha256', text }).data);
          if (r.ok) return r.output + '  -';
        }
      } catch (_) {}
      return 'SHA-256 helper unavailable';
    }
    if (cmd === 'base64') {
      const flag = args[0];
      const text = args.slice(1).join(' ');
      if (!text) return 'Usage: base64 -e <text>  OR  base64 -d <encoded>';
      try {
        if (flag === '-d') return atob(text);
        return btoa(text);
      } catch (_) { return 'Invalid Base64 input'; }
    }
    if (cmd === 'passcheck') {
      const pwd = args.join(' ');
      if (!pwd) return 'Usage: passcheck <password>';
      try {
        if (window.NEXA_TOOLS?.sec_password_audit) {
          const r = JSON.parse(window.NEXA_TOOLS.sec_password_audit({ password: pwd }).data);
          return 'Strength: ' + (r.strength || r.score) + ' · Length: ' + pwd.length + (r.commonWeak ? ' · WARNING: Common weak password!' : '');
        }
      } catch (_) {}
      return 'Password length: ' + pwd.length;
    }
    if (cmd === 'urlcheck') {
      const u = args[0];
      if (!u) return 'Usage: urlcheck https://example.com';
      try {
        if (window.NEXA_TOOLS?.sec_url_inspect) {
          const r = JSON.parse(window.NEXA_TOOLS.sec_url_inspect({ url: u }).data);
          return 'URL: ' + u + '\nFlags: ' + ((r.riskFlags && r.riskFlags.length) ? r.riskFlags.join(', ') : 'Clean (HTTPS & Public)');
        }
      } catch (_) {}
      return 'Invalid URL';
    }
    if (cmd === 'mac' || cmd === 'ipv6') {
      const v = args[0];
      if (!v) return 'Usage: ' + cmd + ' <address>';
      try {
        if (window.NEXA_TOOLS?.net_mac_ipv6_inspect) {
          const r = JSON.parse(window.NEXA_TOOLS.net_mac_ipv6_inspect({ value: v }).data);
          return JSON.stringify(r, null, 2);
        }
      } catch (_) {}
      return 'Inspector unavailable';
    }
    if (cmd === 'audit') {
      const f = args[0] ? _files.find((x) => x.name === args[0]) : currentFile();
      if (!f) return 'audit: file not found';
      try {
        if (window.NEXA_TOOLS?.sec_code_audit) {
          const r = JSON.parse(window.NEXA_TOOLS.sec_code_audit({ code: f.code }).data);
          const list = (r.issues || []).map((x) => '  • ' + (typeof x === 'string' ? x : (x.type || x.rule || 'Issue') + ': ' + (x.detail || x.msg || '')));
          return 'Static Audit (' + f.name + '): ' + (list.length ? list.length + ' finding(s)\n' + list.join('\n') : 'Clean ✓ 0 issues');
        }
      } catch (_) {}
      return 'Audit completed on ' + f.name;
    }
    if (cmd === 'dns' || cmd === 'dig') {
      const domain = (args[0] || 'example.com').replace(/^https?:\/\//i, '').split('/')[0];
      try {
        const res = await fetch('https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(domain) + '&type=A', {
          headers: { 'Accept': 'application/dns-json' }
        });
        if (res.ok) {
          const d = await res.json();
          const ans = (d.Answer || []).map((a) => '  ' + a.name + '  TTL=' + a.TTL + '  IN A  ' + a.data);
          return '; Cloudflare DoH DNS Lookup (' + domain + ')\n' + (ans.length ? ans.join('\n') : 'No A records found.');
        }
      } catch (_) {}
      return 'DNS lookup offline — check internet connection.';
    }
    if (cmd === 'nmap') {
      const host = args[0] || '127.0.0.1';
      return [
        'Starting Itachi Defensive Lab Simulator for ' + host + ' (educational mode)',
        'PORT     STATE  SERVICE  DEFENSIVE NOTE',
        '22/tcp   lab    ssh      Use key-based auth + disable root password login',
        '80/tcp   lab    http     Redirect permanently to HTTPS (301)',
        '443/tcp  lab    https    Enforce TLS 1.3 + HSTS + strict CSP headers',
        'Note: Browser sandbox blocks raw TCP sockets; use `dns <domain>` or `urlcheck <url>` for live checks.'
      ].join('\n');
    }

    return 'bash: ' + cmd + ': command not found (type `help` for available commands)';
  }

  // ============================================================================
  // AI APP & CODE GENERATOR (Online Connected AI + Rich Offline Blueprints!)
  // ============================================================================
  function buildOfflineBlueprint(prompt, lang) {
    const p = String(prompt || '').toLowerCase();
    if (lang === 'html') {
      if (/calc|hisab|math/.test(p)) {
        return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Calculator</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f0f10;font-family:system-ui;color:#f3f3f4}.c{width:280px;padding:16px;border-radius:20px;background:#19191a;border:1px solid #2b2c30}#d{width:100%;box-sizing:border-box;padding:14px;font-size:26px;text-align:right;border-radius:12px;border:1px solid #2b2c30;background:#0f0f10;color:#20b8cd;margin-bottom:10px}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}button{padding:15px 0;border-radius:12px;border:0;background:#242528;color:#f3f3f4;font-size:17px;font-weight:600;cursor:pointer}.eq{background:#f3f3f4;color:#0f0f10;grid-column:span 2}</style></head><body><div class="c"><input id="d" readonly value="0"><div class="g" id="keys"></div></div><script>const d=document.getElementById("d");let a="",op="",b="";const ks=["C","←","/","*","7","8","9","-","4","5","6","+","1","2","3",".","0","="];ks.forEach(k=>{const btn=document.createElement("button");btn.textContent=k;if(k==="=")btn.className="eq";btn.onclick=()=>{if(k==="C"){a=op=b="";d.value="0";return;}if(k==="←"){if(op){b=b.slice(0,-1);d.value=b||"0";}else{a=a.slice(0,-1);d.value=a||"0";}return;}if(["+","-","*","/"].includes(k)){if(!a)a="0";op=k;return;}if(k==="="){const x=Number(a||0),y=Number(b||0);const r=op==="+"?x+y:op==="-"?x-y:op==="*"?x*y:op==="/"?(y?x/y:0):x;d.value=String(r);a=String(r);op=b="";return;}if(op){b+=k;d.value=b;}else{a+=k;d.value=a;}};document.getElementById("keys").appendChild(btn);});</script></body></html>';
      }
      if (/todo|task|list|note/.test(p)) {
        return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Todo App</title><style>body{margin:0;padding:18px;background:#0f0f10;color:#f3f3f4;font-family:system-ui}.box{max-width:420px;margin:0 auto;padding:18px;border-radius:20px;background:#19191a;border:1px solid #2b2c30}.row{display:flex;gap:8px;margin-bottom:12px}input{flex:1;padding:11px;border-radius:12px;border:1px solid #2b2c30;background:#0f0f10;color:#fff}button{padding:11px 16px;border-radius:12px;border:0;background:#f3f3f4;color:#0f0f10;font-weight:700;cursor:pointer}.item{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:#0f0f10;margin-bottom:8px}</style></head><body><div class="box"><h2 style="margin-top:0">My Tasks</h2><div class="row"><input id="inp" placeholder="Add new task..."><button id="add">Add</button></div><div id="list"></div></div><script>const arr=[];const render=()=>{const l=document.getElementById("list");l.innerHTML=arr.map((t,i)=>`<div class="item"><span>${t}</span><button data-i="${i}" style="padding:5px 10px">✕</button></div>`).join("")||"<div style=opacity:.6>No tasks yet</div>";l.querySelectorAll("[data-i]").forEach(b=>b.addEventListener("click",()=>{arr.splice(+b.dataset.i,1);render();}));};document.getElementById("add").onclick=()=>{const i=document.getElementById("inp");if(i.value.trim()){arr.unshift(i.value.trim());i.value="";render();}};render();</script></body></html>';
      }
      if (/timer|stopwatch|clock|watch/.test(p)) {
        return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stopwatch</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f0f10;color:#f3f3f4;font-family:system-ui}.c{padding:26px;border-radius:22px;background:#19191a;border:1px solid #2b2c30;text-align:center}.t{font-size:48px;font-variant-numeric:tabular-nums;color:#20b8cd;margin:12px 0}button{padding:11px 18px;border-radius:12px;border:0;background:#f3f3f4;color:#0f0f10;font-weight:700;margin:4px;cursor:pointer}</style></head><body><div class="c"><h2 style="margin:0">Stopwatch</h2><div class="t" id="tm">00:00.0</div><button id="go">Start</button><button id="st">Pause</button><button id="rs">Reset</button></div><script>let ms=0,id=0;const fmt=()=>`${String(Math.floor(ms/60000)).padStart(2,"0")}:${String(Math.floor((ms%60000)/1000)).padStart(2,"0")}.${Math.floor((ms%1000)/100)}`;document.getElementById("go").onclick=()=>{if(!id)id=setInterval(()=>{ms+=100;document.getElementById("tm").textContent=fmt();},100);};document.getElementById("st").onclick=()=>{clearInterval(id);id=0;};document.getElementById("rs").onclick=()=>{clearInterval(id);id=0;ms=0;document.getElementById("tm").textContent="00:00.0";};</script></body></html>';
      }
      return TEMPLATES.html.replace('Interactive App', esc(prompt.slice(0, 28) || 'Itachi Web App'));
    }
    return TEMPLATES[lang] || TEMPLATES.python;
  }

  async function aiGenerateCode(prompt, lang) {
    const slots = typeof getConnectedSlots === 'function' ? getConnectedSlots() : [];
    if (slots.length && typeof callSlot === 'function') {
      const sys = 'You are an expert software engineer. Return ONLY clean runnable ' + LANGS[lang].label + ' source code without markdown explanations. If HTML, return a complete single-file responsive dark-mode HTML5 app with CSS and JS inside.';
      for (const slot of slots) {
        try {
          const res = await callSlot(slot, [{ role: 'user', text: 'Build this in ' + LANGS[lang].label + ': ' + prompt }], [], sys);
          let raw = String((res && res.text) || '').trim();
          const m = raw.match(/```[a-zA-Z0-9+_-]*\n([\s\S]*?)```/);
          if (m && m[1]) raw = m[1].trim();
          if (raw.length > 15) return { code: raw, source: slot.name || 'AI' };
        } catch (_) {}
      }
    }
    return { code: buildOfflineBlueprint(prompt, lang), source: 'Offline Blueprint' };
  }

  // ============================================================================
  // MOUNT FULL UNIVERSAL CODE STUDIO & KALI TERMINAL INSIDE #gSubPython
  // ============================================================================
  function mountStudio() {
    const sec = document.getElementById('gSubPython');
    const editor = document.getElementById('gPyEditor');
    const runBtn = document.getElementById('gPyRunBtn');
    const outEl = document.getElementById('gPyConsole');
    const timeEl = document.getElementById('gPyTimeBadge');
    const badgeEl = document.getElementById('gPyEngineBadge');
    if (!sec || !editor || sec.dataset.v131Mounted) return;
    sec.dataset.v131Mounted = '1';

    const editorCard = editor.closest('.g-card-group');
    if (!editorCard) return;

    // 1. Insert Mode Switcher (Code Studio vs Kali Terminal) + Language Picker right above editorCard
    const topBar = document.createElement('div');
    topBar.className = 'v131-studio-bar';
    topBar.innerHTML = [
      '<div class="v131-mode-pills">',
      '  <button type="button" class="v131-mode-pill active" id="v131TabCode">💻 Code Studio</button>',
      '  <button type="button" class="v131-mode-pill" id="v131TabKali">🐉 Kali Terminal</button>',
      '</div>',
      '<div style="display:flex;gap:6px;align-items:center;">',
      '  <select id="v131LangSel" class="field-input" style="min-height:34px;padding:6px 10px;font-size:12.5px;border-radius:10px;">' +
           Object.keys(LANGS).map((k) => '<option value="' + k + '">' + LANGS[k].label + '</option>').join('') +
      '  </select>',
      '  <button type="button" class="v131-pkey accent" id="v131CmdPalBtn" title="Command Palette (Ctrl+Shift+P)">⌘P</button>',
      '</div>'
    ].join('\n');
    editorCard.parentNode.insertBefore(topBar, editorCard);

    // 2. Insert AI App & Code Generator Bar inside Code Studio view
    const aiBar = document.createElement('div');
    aiBar.id = 'v131AiBar';
    aiBar.className = 'v131-ai-bar';
    aiBar.innerHTML = [
      '<input type="text" id="v131AiPrompt" placeholder="Koi bhi app/program likho (e.g. Calculator app, Todo, Snake, SQL...)" />',
      '<button type="button" class="v127-btn-sm primary" id="v131AiBuildBtn">✨ Build &amp; Run</button>'
    ].join('\n');
    editorCard.parentNode.insertBefore(aiBar, editorCard);

    // 3. Insert File Tabs + PC Extra-Keys Bar + Find/Replace Bar right above #gPyEditor
    const fileTabsEl = document.createElement('div');
    fileTabsEl.id = 'v131FileTabs';
    fileTabsEl.className = 'v131-file-tabs';

    const pcKeysEl = document.createElement('div');
    pcKeysEl.id = 'v131PcKeys';
    pcKeysEl.className = 'v131-pc-keys';
    const PC_KEYS = [
      { label: 'Tab', act: 'tab' },
      { label: 'F5 Run', act: 'run', accent: true },
      { label: 'Ctrl+S', act: 'save', accent: true },
      { label: 'Ctrl+F', act: 'find' },
      { label: 'Ctrl+/', act: 'comment' },
      { label: 'Ctrl+D', act: 'dup' },
      { label: '{ }', ins: '{}' },
      { label: '( )', ins: '()' },
      { label: '[ ]', ins: '[]' },
      { label: '< >', ins: '<>' },
      { label: '=>', ins: ' => ' },
      { label: ';', ins: ';' },
      { label: '=', ins: ' = ' },
      { label: '" "', ins: '""' },
      { label: ':', ins: ':' }
    ];
    pcKeysEl.innerHTML = PC_KEYS.map((k, i) =>
      '<button type="button" class="v131-pkey ' + (k.accent ? 'accent' : '') + '" data-pk="' + i + '">' + esc(k.label) + '</button>'
    ).join('');

    const findBar = document.createElement('div');
    findBar.id = 'v131FindBar';
    findBar.className = 'v131-find-bar';
    findBar.innerHTML = [
      '<input type="text" id="v131FindInp" placeholder="Find..." />',
      '<input type="text" id="v131ReplInp" placeholder="Replace..." />',
      '<button type="button" class="v131-pkey" id="v131FindNext">Find</button>',
      '<button type="button" class="v131-pkey" id="v131ReplAll">Replace All</button>',
      '<button type="button" class="v131-pkey" id="v131FindClose">✕</button>'
    ].join('\n');

    const assetStripEl = document.createElement('div');
    assetStripEl.id = 'v132AssetStrip';
    assetStripEl.className = 'v132-asset-strip';
    editor.parentNode.insertBefore(fileTabsEl, editor);
    editor.parentNode.insertBefore(assetStripEl, editor);
    editor.parentNode.insertBefore(pcKeysEl, editor);
    editor.parentNode.insertBefore(findBar, editor);

    // 4. Add Download File & Export Standalone App buttons next to Run button
    const actionRow = runBtn ? runBtn.parentNode : null;
    if (actionRow) {
      const extraRow = document.createElement('div');
      extraRow.className = 'inline-row';
      extraRow.style.marginTop = '8px';
      extraRow.innerHTML = [
        '<input type="file" id="v132ImportFilesInput" multiple accept=".html,.htm,.css,.js,.mjs,.ts,.py,.json,.svg,.md,.sql,.c,.cpp,.h,.java,.sh,.txt,image/*,audio/*" hidden />',
        '<button type="button" class="secondary-btn" id="v132ImportFilesBtn" style="flex:1;height:38px;border-radius:12px;font-size:12px;">📂 Import Files</button>',
        '<button type="button" class="secondary-btn" id="v131DownloadFileBtn" style="flex:0.9;height:38px;border-radius:12px;font-size:12px;">⬇ File</button>',
        '<button type="button" class="secondary-btn" id="v131ExportAppBtn" style="flex:1.1;height:38px;border-radius:12px;font-size:12px;">📦 Playable .html</button>',
        '<button type="button" class="secondary-btn" id="v132GameStarterBtn" style="flex:0.85;height:38px;border-radius:12px;font-size:12px;">🎮 Game</button>'
      ].join('\n');
      actionRow.insertAdjacentElement('afterend', extraRow);
    }

    // 5. Add Live App Preview Frame (for HTML/CSS/Markdown) right after editorCard
    const previewWrap = document.createElement('div');
    previewWrap.id = 'v131PreviewWrap';
    previewWrap.className = 'v131-preview-wrap';
    previewWrap.innerHTML = [
      '<div class="v131-preview-head">',
      '  <span>⚡ Live App Preview</span>',
      '  <div style="display:flex;gap:6px;">',
      '    <button type="button" class="v131-pkey" id="v131PrevFsBtn">Fullscreen</button>',
      '    <button type="button" class="v131-pkey" id="v131PrevCloseBtn">✕</button>',
      '  </div>',
      '</div>',
      '<iframe id="v131PreviewFrame" class="v131-preview-frame" sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock allow-popups"></iframe>'
    ].join('\n');
    editorCard.insertAdjacentElement('afterend', previewWrap);

    // 6. Add Kali Linux Terminal Container
    const kaliWrap = document.createElement('div');
    kaliWrap.id = 'v131KaliWrap';
    kaliWrap.className = 'v131-kali-shell';
    kaliWrap.innerHTML = [
      '<div class="v133-bridge-bar">',
      '  <div style="display:flex;align-items:center;gap:8px;min-width:0;">',
      '    <span class="v133-dot" id="v133BridgeDot"></span>',
      '    <div style="min-width:0;">',
      '      <div id="v133BridgeTitle" style="font-size:12.5px;font-weight:600;color:var(--ql-ink);">Built-in Sandbox Shell</div>',
      '      <div id="v133BridgeSub" style="font-size:11px;color:var(--ql-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Real Linux/Kali ke liye Termux Bridge connect karein</div>',
      '    </div>',
      '  </div>',
      '  <button type="button" class="v127-btn-sm" id="v133BridgeTogglePanel">⚡ Termux Bridge</button>',
      '</div>',
      '<div class="v133-bridge-panel" id="v133BridgePanel">',
      '  <div style="font-size:12px;color:var(--ql-muted);line-height:1.45;margin-bottom:8px;">Phone par <b>Termux</b> kholein aur ZIP ke <code>termux/itachi-kali-bridge.py</code> ko run karein: <code>python3 itachi-kali-bridge.py</code></div>',
      '  <div class="v127-row-inline">',
      '    <input type="url" class="v125-input" id="v133BridgeUrl" placeholder="http://127.0.0.1:8787" />',
      '    <input type="password" class="v125-input" id="v133BridgeTok" placeholder="Token (itachi-kali-133)" style="max-width:140px;" />',
      '  </div>',
      '  <div class="v127-row-inline" style="margin-bottom:8px;">',
      '    <button type="button" class="v127-btn-sm primary" id="v133ConnectBtn" style="flex:1.3;">Test &amp; Connect</button>',
      '    <button type="button" class="v127-btn-sm" id="v133SyncFileBtn" style="flex:1;">⚡ Sync &amp; Run File</button>',
      '    <button type="button" class="v127-btn-sm" id="v133CopyCmdBtn">📋 Cmd</button>',
      '  </div>',
      '  <label class="v125-toggle-row" style="padding:4px 2px 0;">',
      '    <span>Real Termux / Kali Execution ON</span>',
      '    <input type="checkbox" class="v126-switch" id="v133RealModeChk" />',
      '  </label>',
      '</div>',
      '<div class="v131-pc-keys" id="v131KaliChips">' +
        ['help', 'ls', 'python3 main.py', 'node script.js', 'bash recon.sh', 'neofetch', 'ipcalc 192.168.1.0/24', 'port 443', 'sha256 itachi', 'audit', 'dns example.com', 'clear']
          .map((c) => '<button type="button" class="v131-pkey" data-kcmd="' + esc(c) + '">' + esc(c) + '</button>').join('') +
      '</div>',
      '<div id="v131KaliScreen" class="v131-kali-screen">┌──(itachi㉿kali)-[~]\n└─$ Welcome to Itachi Kali Terminal (V133).\nBuilt-in shell ready · Tap "⚡ Termux Bridge" to run real Linux/Kali.\n</div>',
      '<form id="v131KaliForm" class="v131-kali-prompt-row">',
      '  <span class="v131-kali-ps1" id="v131KaliPs1">itachi@kali:~$</span>',
      '  <input type="text" id="v131KaliInput" class="v131-kali-inp" enterkeyhint="go" placeholder="Type command (e.g. help, ls, python3 main.py)..." autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />',
      '  <button type="submit" class="v127-btn-sm primary" id="v131KaliEnterBtn">Run</button>',
      '</form>'
    ].join('\n');
    previewWrap.insertAdjacentElement('afterend', kaliWrap);

    // 7. Create VS Code Command Palette Overlay (Ctrl+Shift+P)
    let pal = document.getElementById('v131CmdPalette');
    if (!pal) {
      pal = document.createElement('div');
      pal.id = 'v131CmdPalette';
      pal.innerHTML = [
        '<div class="v131-cmd-box">',
        '  <input type="text" class="v131-cmd-inp" id="v131CmdSearch" placeholder="Type a command (Run, Save, Kali, New File, Find...)" />',
        '  <div class="v131-cmd-list" id="v131CmdList"></div>',
        '</div>'
      ].join('\n');
      document.body.appendChild(pal);
      pal.addEventListener('click', (e) => { if (e.target === pal) pal.classList.remove('open'); });
    }

    // ---- STATE SYNC & FILE TABS ----
    const langSel = document.getElementById('v131LangSel');
    const prevFrame = document.getElementById('v131PreviewFrame');

    function syncEditorFromCurrent() {
      const f = currentFile();
      editor.value = f.code;
      if (langSel) langSel.value = f.lang;
      if (runBtn) runBtn.textContent = '▶ Run ' + LANGS[f.lang].label;
      if (badgeEl) badgeEl.textContent = LANGS[f.lang].label;
      renderFileTabs();
    }

    function renderFileTabs() {
      fileTabsEl.innerHTML = _files.map((f, idx) => (
        '<button type="button" class="v131-ftab ' + (idx === _activeIdx ? 'active' : '') + '" data-fidx="' + idx + '">' +
          '<span>' + esc(f.name) + '</span>' +
          (_files.length > 1 ? '<span class="v131-ftab-x" data-fdel="' + idx + '">✕</span>' : '') +
        '</button>'
      )).join('') + '<button type="button" class="v131-ftab" id="v131AddFileBtn">＋ New File</button>';

      fileTabsEl.querySelectorAll('[data-fidx]').forEach((b) => {
        b.addEventListener('click', (e) => {
          const del = e.target.closest('[data-fdel]');
          if (del) {
            e.stopPropagation();
            const di = Number(del.getAttribute('data-fdel'));
            if (_files.length <= 1) return;
            _files.splice(di, 1);
            if (_activeIdx >= _files.length) _activeIdx = _files.length - 1;
            saveFiles();
            syncEditorFromCurrent();
            return;
          }
          currentFile().code = editor.value;
          _activeIdx = Number(b.getAttribute('data-fidx'));
          saveFiles();
          syncEditorFromCurrent();
        });
      });

      fileTabsEl.querySelector('#v131AddFileBtn')?.addEventListener('click', () => {
        const name = prompt('New file name (e.g. game.html, calc.py, app.js, main.cpp, Main.java, db.sql, script.sh):', 'app' + (_files.length + 1) + '.html');
        if (!name || !name.trim()) return;
        const clean = name.trim();
        const lang = detectLangFromName(clean);
        currentFile().code = editor.value;
        _files.push({ name: clean, lang, code: TEMPLATES[lang] || '' });
        _activeIdx = _files.length - 1;
        saveFiles();
        syncEditorFromCurrent();
        toast('Created ' + clean);
      });
    }
    window._v131RefreshTabs = renderFileTabs;

    editor.addEventListener('input', () => {
      currentFile().code = editor.value;
      saveFiles();
    });

    langSel?.addEventListener('change', () => {
      const f = currentFile();
      const newLang = langSel.value;
      f.lang = newLang;
      const base = f.name.replace(/\.[^.]+$/, '') || 'main';
      f.name = base + '.' + LANGS[newLang].ext;
      if (!editor.value.trim() || Object.values(TEMPLATES).includes(editor.value.trim())) {
        f.code = TEMPLATES[newLang] || '';
      }
      saveFiles();
      syncEditorFromCurrent();
    });

    // ---- UNIVERSAL MULTI-LANGUAGE RUNNER ----
    async function runActiveCode() {
      const f = currentFile();
      f.code = editor.value;
      saveFiles();
      const lang = f.lang;

      // Python 3 delegates to existing real Pyodide / Fast Python runner
      if (lang === 'python') {
        previewWrap.classList.remove('open');
        return 'DELEGATE_PYTHON';
      }

      const t0 = performance.now();
      if (outEl) { outEl.classList.remove('err'); outEl.textContent = 'Running ' + LANGS[lang].label + '...'; }

      if (lang === 'html') {
        const bundled = bundleProjectHtml(f, true);
        previewWrap.classList.add('open');
        loadHtmlIntoPreviewFrame(prevFrame, bundled);
        setTimeout(() => { try { prevFrame.focus(); } catch (_) {} }, 120);
        if (outEl) outEl.textContent = '1:1 Live Game / App running above ✓ (Linked CSS/JS/Assets auto-bundled · Tap Fullscreen to play!)';
      } else if (lang === 'css') {
        const htmlEntry = _files.find((x) => x.lang === 'html' && (x.name === 'index.html' || x.code.includes(f.name)));
        previewWrap.classList.add('open');
        if (htmlEntry) {
          loadHtmlIntoPreviewFrame(prevFrame, bundleProjectHtml(htmlEntry, true));
          if (outEl) outEl.textContent = 'Applied ' + f.name + ' to ' + htmlEntry.name + ' live ✓';
        } else {
          loadHtmlIntoPreviewFrame(prevFrame, '<!DOCTYPE html><html><head><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f0f10;font-family:system-ui}' + f.code + '</style></head><body><div class="glass-card"><h3>CSS Live Preview</h3><p>Edit CSS to see instant updates</p></div></body></html>');
          if (outEl) outEl.textContent = 'CSS live preview rendered ✓';
        }
      } else if (lang === 'markdown') {
        previewWrap.classList.add('open');
        const mdHtml = esc(f.code)
          .replace(/^### (.+)$/gm, '<h3>$1</h3>')
          .replace(/^## (.+)$/gm, '<h2>$1</h2>')
          .replace(/^# (.+)$/gm, '<h1>$1</h1>')
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/`([^`]+)`/g, '<code style="background:#232325;padding:2px 5px;border-radius:5px">$1</code>')
          .replace(/^- (.+)$/gm, '<li>$1</li>')
          .replace(/\n/g, '<br>');
        loadHtmlIntoPreviewFrame(prevFrame, '<!DOCTYPE html><html><body style="margin:0;padding:16px;background:#0f0f10;color:#f3f3f4;font-family:system-ui;line-height:1.6">' + mdHtml + '</body></html>');
        if (outEl) outEl.textContent = 'Markdown preview rendered ✓';
      } else if (lang === 'json') {
        previewWrap.classList.remove('open');
        try {
          const parsed = JSON.parse(f.code);
          const pretty = JSON.stringify(parsed, null, 2);
          f.code = pretty; editor.value = pretty; saveFiles();
          if (outEl) outEl.textContent = 'Valid JSON ✓ (' + Object.keys(parsed).length + ' top-level entries formatted)';
        } catch (err) {
          if (outEl) { outEl.classList.add('err'); outEl.textContent = 'Invalid JSON: ' + err.message; }
        }
      } else if (lang === 'javascript' || lang === 'typescript') {
        previewWrap.classList.remove('open');
        const res = await runJsInWorker(f.code, lang === 'typescript');
        if (outEl) {
          outEl.classList.toggle('err', !res.ok);
          outEl.textContent = res.out;
        }
      } else if (lang === 'sql') {
        previewWrap.classList.remove('open');
        if (outEl) outEl.textContent = runSqlEngine(f.code);
      } else if (lang === 'c' || lang === 'cpp' || lang === 'java') {
        previewWrap.classList.remove('open');
        if (outEl) outEl.textContent = runCompiledSim(f.code, lang);
      } else if (lang === 'bash') {
        previewWrap.classList.remove('open');
        const results = [];
        for (const bl of f.code.split('\n')) {
          const t = bl.trim();
          if (t && !t.startsWith('#')) results.push('$ ' + t + '\n' + (await runKaliCommand(t)));
        }
        if (outEl) outEl.textContent = results.join('\n\n') || '(No shell commands to run)';
      }

      if (timeEl) timeEl.textContent = Math.round(performance.now() - t0) + ' ms';
      return 'HANDLED';
    }

    // Intercept #gPyRunBtn in capture phase so non-Python languages run directly while Python uses existing Pyodide!
    runBtn?.addEventListener('click', (e) => {
      if (currentFile().lang !== 'python') {
        e.preventDefault();
        e.stopImmediatePropagation();
        runActiveCode();
      }
    }, true);

    // ---- DOWNLOAD & EXPORT STANDALONE APP ----
    function saveCurrentFile() {
      const f = currentFile();
      f.code = editor.value;
      saveFiles();
      _v135ExplicitDownload = true;
      downloadFile(f.name, f.code, LANGS[f.lang].mime);
    }

    function exportStandaloneApp() {
      const f = currentFile();
      f.code = editor.value;
      saveFiles();
      const htmlEntry = f.lang === 'html' ? f : _files.find((x) => x.lang === 'html');
      if (htmlEntry) {
        const playable = bundleProjectHtml(htmlEntry, false);
        _v135ExplicitDownload = true;
        downloadFile(htmlEntry.name.replace(/\.[^.]+$/, '') + '-playable.html', playable, 'text/html');
        return;
      }
      const bundle = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(f.name) + '</title><style>body{margin:0;padding:18px;background:#0f0f10;color:#f3f3f4;font-family:system-ui}pre{padding:14px;border-radius:14px;background:#19191a;border:1px solid #2b2c30;overflow:auto;font-family:monospace;font-size:13px}h2{margin:0 0 10px;color:#20b8cd}</style></head><body><h2>' + esc(f.name) + ' (' + esc(LANGS[f.lang].label) + ')</h2><pre>' + esc(f.code) + '</pre></body></html>';
      _v135ExplicitDownload = true;
      downloadFile(f.name.replace(/\.[^.]+$/, '') + '-app.html', bundle, 'text/html');
    }

    document.getElementById('v131DownloadFileBtn')?.addEventListener('click', saveCurrentFile);
    document.getElementById('v131ExportAppBtn')?.addEventListener('click', exportStandaloneApp);
    function renderAssetsStrip() {
      const names = Object.keys(_assets);
      assetStripEl.classList.toggle('has-assets', names.length > 0);
      if (!names.length) { assetStripEl.innerHTML = ''; return; }
      assetStripEl.innerHTML = '<span>Game Assets (' + names.length + '):</span>' + names.map((n) =>
        '<span class="v132-asset-chip"><span>' + esc(n) + '</span><button type="button" data-adel="' + esc(n) + '">✕</button></span>'
      ).join('');
      assetStripEl.querySelectorAll('[data-adel]').forEach((b) => {
        b.addEventListener('click', () => {
          delete _assets[b.getAttribute('data-adel')];
          renderAssetsStrip();
        });
      });
    }

    const importInp = document.getElementById('v132ImportFilesInput');
    document.getElementById('v132ImportFilesBtn')?.addEventListener('click', () => {
      if (importInp) { importInp.value = ''; importInp.click(); }
    });

    importInp?.addEventListener('change', async (e) => {
      const list = Array.from(e.target.files || []);
      if (!list.length) return;
      currentFile().code = editor.value;
      let loadedCodeCount = 0;
      let loadedAssetCount = 0;
      let htmlIdxToOpen = -1;

      for (const file of list) {
        const isBinary = /^(image|audio)\//.test(file.type) || /\.(png|jpg|jpeg|webp|gif|mp3|wav|ogg)$/i.test(file.name);
        if (isBinary) {
          const dataUrl = await new Promise((resolve) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result || ''));
            fr.onerror = () => resolve('');
            fr.readAsDataURL(file);
          });
          if (dataUrl) {
            _assets[file.name] = dataUrl;
            loadedAssetCount++;
          }
        } else {
          const txt = await file.text();
          const lang = detectLangFromName(file.name);
          const existing = _files.findIndex((x) => x.name === file.name);
          if (existing >= 0) {
            _files[existing].code = txt;
            _files[existing].lang = lang;
            if (lang === 'html') htmlIdxToOpen = existing;
            else if (htmlIdxToOpen < 0) _activeIdx = existing;
          } else {
            _files.push({ name: file.name, lang, code: txt });
            const newIdx = _files.length - 1;
            if (lang === 'html') htmlIdxToOpen = newIdx;
            else if (htmlIdxToOpen < 0) _activeIdx = newIdx;
          }
          loadedCodeCount++;
        }
      }

      if (htmlIdxToOpen >= 0) _activeIdx = htmlIdxToOpen;
      saveFiles();
      renderAssetsStrip();
      syncEditorFromCurrent();
      toast('Imported ' + loadedCodeCount + ' file(s)' + (loadedAssetCount ? ' + ' + loadedAssetCount + ' asset(s)' : '') + ' ✓');
      if (currentFile().lang === 'html') await runActiveCode();
    });

    document.getElementById('v132GameStarterBtn')?.addEventListener('click', async () => {
      currentFile().code = editor.value;
      const gIdx = _files.findIndex((x) => x.name === 'neon-game.html');
      if (gIdx >= 0) {
        _files[gIdx].code = ARCADE_GAME_HTML;
        _activeIdx = gIdx;
      } else {
        _files.push({ name: 'neon-game.html', lang: 'html', code: ARCADE_GAME_HTML });
        _activeIdx = _files.length - 1;
      }
      saveFiles();
      syncEditorFromCurrent();
      toast('60fps Arcade Game ready ✓');
      await runActiveCode();
    });

    // Listen for live runtime errors posted from the sandboxed Game / App preview iframe
    window.addEventListener('message', (e) => {
      if (!e.data || !e.data.__v132FrameLog) return;
      if (outEl) {
        outEl.classList.add('err');
        outEl.textContent = 'Game/App Console Error:\n' + String(e.data.msg || '');
      }
    });

    // Preview controls
    document.getElementById('v131PrevFsBtn')?.addEventListener('click', () => {
      previewWrap.classList.toggle('fullscreen'); setTimeout(() => { try { prevFrame.focus(); } catch (_) {} }, 80);
      const b = document.getElementById('v131PrevFsBtn');
      if (b) b.textContent = previewWrap.classList.contains('fullscreen') ? 'Exit Full' : 'Fullscreen';
    });
    document.getElementById('v131PrevCloseBtn')?.addEventListener('click', () => {
      previewWrap.classList.remove('open', 'fullscreen');
      if (prevFrame) { prevFrame.removeAttribute('src'); prevFrame.srcdoc = ''; }
      revokePreviewBlobs();
    });

    // ---- AI APP & CODE BUILDER ----
    document.getElementById('v131AiBuildBtn')?.addEventListener('click', async () => {
      const inp = document.getElementById('v131AiPrompt');
      const promptTxt = (inp?.value || '').trim();
      if (!promptTxt) return toast('Pehle likhein kya app ya code banana hai');
      const btn = document.getElementById('v131AiBuildBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Building…'; }
      try {
        const f = currentFile();
        const res = await aiGenerateCode(promptTxt, f.lang);
        f.code = res.code;
        editor.value = res.code;
        saveFiles();
        toast('Built with ' + res.source + ' ✓');
        if (f.lang === 'python') runBtn?.click();
        else await runActiveCode();
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '✨ Build & Run'; }
      }
    });

    // ---- PC KEYBOARD SHORTCUTS + MOBILE PC EXTRA KEYS ----
    function insertAtCursor(str) {
      const s = editor.selectionStart, e = editor.selectionEnd;
      const v = editor.value;
      editor.value = v.slice(0, s) + str + v.slice(e);
      const caret = (str === '{}' || str === '()' || str === '[]' || str === '<>' || str === '""') ? s + 1 : s + str.length;
      editor.selectionStart = editor.selectionEnd = caret;
      editor.focus();
      currentFile().code = editor.value;
      saveFiles();
    }

    function toggleCommentLine() {
      const cmt = LANGS[currentFile().lang].comment + ' ';
      const s = editor.selectionStart;
      const v = editor.value;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const lineEndIdx = v.indexOf('\n', s);
      const lineEnd = lineEndIdx === -1 ? v.length : lineEndIdx;
      const line = v.slice(lineStart, lineEnd);
      const nextLine = line.startsWith(cmt) ? line.slice(cmt.length) : cmt + line;
      editor.value = v.slice(0, lineStart) + nextLine + v.slice(lineEnd);
      editor.selectionStart = editor.selectionEnd = lineStart + nextLine.length;
      currentFile().code = editor.value;
      saveFiles();
    }

    function duplicateLine() {
      const s = editor.selectionStart;
      const v = editor.value;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const lineEndIdx = v.indexOf('\n', s);
      const lineEnd = lineEndIdx === -1 ? v.length : lineEndIdx;
      const line = v.slice(lineStart, lineEnd);
      editor.value = v.slice(0, lineEnd) + '\n' + line + v.slice(lineEnd);
      editor.selectionStart = editor.selectionEnd = lineEnd + 1 + line.length;
      currentFile().code = editor.value;
      saveFiles();
    }

    function openFindBar() {
      findBar.classList.toggle('open');
      if (findBar.classList.contains('open')) document.getElementById('v131FindInp')?.focus();
    }

    document.getElementById('v131FindClose')?.addEventListener('click', () => findBar.classList.remove('open'));
    document.getElementById('v131FindNext')?.addEventListener('click', () => {
      const q = document.getElementById('v131FindInp')?.value || '';
      if (!q) return;
      const idx = editor.value.indexOf(q, editor.selectionEnd);
      const pos = idx >= 0 ? idx : editor.value.indexOf(q);
      if (pos >= 0) {
        editor.focus();
        editor.setSelectionRange(pos, pos + q.length);
      } else toast('Not found');
    });
    document.getElementById('v131ReplAll')?.addEventListener('click', () => {
      const q = document.getElementById('v131FindInp')?.value || '';
      const r = document.getElementById('v131ReplInp')?.value || '';
      if (!q) return;
      editor.value = editor.value.split(q).join(r);
      currentFile().code = editor.value;
      saveFiles();
      toast('Replaced all occurrences ✓');
    });

    // Mode Switching (Code Studio <-> Kali Terminal)
    const tabCode = document.getElementById('v131TabCode');
    const tabKali = document.getElementById('v131TabKali');
    const loaderCard = document.getElementById('gPyLoaderCard');
    const consoleLbl = outEl ? outEl.previousElementSibling : null;

    function setStudioMode(mode) {
      const isKali = mode === 'kali';
      tabCode?.classList.toggle('active', !isKali);
      tabKali?.classList.toggle('active', isKali);
      aiBar.style.display = isKali ? 'none' : 'flex';
      editorCard.style.display = isKali ? 'none' : '';
      if (loaderCard && isKali) loaderCard.style.display = 'none';
      if (consoleLbl) consoleLbl.style.display = isKali ? 'none' : '';
      if (outEl) outEl.style.display = isKali ? 'none' : '';
      if (isKali) previewWrap.classList.remove('open');
      kaliWrap.classList.toggle('open', isKali);
      if (isKali) setTimeout(() => document.getElementById('v131KaliInput')?.focus(), 60);
    }
    window._v131SwitchToEditor = () => { syncEditorFromCurrent(); setStudioMode('code'); };
    window._v140ReloadStudioFiles = () => {
      _files = loadFiles();
      _activeIdx = 0;
      syncEditorFromCurrent();
    };
    window.openInCodeStudio = async function (btn, langHint) {
      const codeStr = btn?.closest('.code-block-wrap')?.querySelector('code')?.innerText || '';
      if (!codeStr.trim()) return toast('Code nahi mila');
      const rawLang = String(langHint || '').trim().toLowerCase();
      let lang = '';
      if (['html', 'htm'].includes(rawLang) || /<!DOCTYPE\s+html|<html[\s>]/i.test(codeStr)) lang = 'html';
      else if (['python', 'py', 'python3'].includes(rawLang)) lang = 'python';
      else if (['javascript', 'js', 'jsx', 'mjs'].includes(rawLang)) lang = 'javascript';
      else if (['typescript', 'ts', 'tsx'].includes(rawLang)) lang = 'typescript';
      else if (['css'].includes(rawLang)) lang = 'css';
      else if (['sql'].includes(rawLang)) lang = 'sql';
      else if (['c'].includes(rawLang)) lang = 'c';
      else if (['cpp', 'c++'].includes(rawLang)) lang = 'cpp';
      else if (['java'].includes(rawLang)) lang = 'java';
      else if (['bash', 'sh', 'shell', 'zsh'].includes(rawLang)) lang = 'bash';
      else if (['json'].includes(rawLang)) lang = 'json';
      else if (['md', 'markdown'].includes(rawLang)) lang = 'markdown';
      else if (/^\s*(def |import |from \w+ import |print\()/m.test(codeStr)) lang = 'python';
      else if (/^\s*#include\s*</m.test(codeStr)) lang = 'cpp';
      else if (/\bpublic\s+class\b/.test(codeStr)) lang = 'java';
      else if (/^\s*(SELECT|CREATE\s+TABLE|INSERT\s+INTO)\b/im.test(codeStr)) lang = 'sql';
      else lang = 'javascript';

      const fname = 'chat-' + (lang === 'html' ? 'app' : 'code') + '.' + LANGS[lang].ext;
      const existing = _files.findIndex((x) => x.name === fname);
      if (existing >= 0) {
        _files[existing].code = codeStr;
        _files[existing].lang = lang;
        _activeIdx = existing;
      } else {
        _files.push({ name: fname, lang, code: codeStr });
        _activeIdx = _files.length - 1;
      }
      saveFiles();
      if (typeof window.openGView === 'function') window.openGView('sub_python');
      setStudioMode('code');
      syncEditorFromCurrent();
      toast('Code Studio mein khul gaya: ' + fname);
      setTimeout(() => {
        if (lang === 'python') runBtn?.click();
        else runActiveCode();
      }, 220);
    };

    tabCode?.addEventListener('click', () => setStudioMode('code'));
    tabKali?.addEventListener('click', () => setStudioMode('kali'));

    // PC Extra-Keys Tap Handler
    pcKeysEl.querySelectorAll('[data-pk]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = PC_KEYS[Number(b.getAttribute('data-pk'))];
        if (!k) return;
        if (k.ins) insertAtCursor(k.ins);
        else if (k.act === 'tab') insertAtCursor('  ');
        else if (k.act === 'run') { if (currentFile().lang === 'python') runBtn?.click(); else runActiveCode(); }
        else if (k.act === 'save') saveCurrentFile();
        else if (k.act === 'find') openFindBar();
        else if (k.act === 'comment') toggleCommentLine();
        else if (k.act === 'dup') duplicateLine();
      });
    });

    // Command Palette (Ctrl+Shift+P / F1 / ⌘P)
    const COMMANDS = [
      { label: 'Run Current Code / Live Preview', kbd: 'Ctrl+Enter / F5', fn: () => { if (currentFile().lang === 'python') runBtn?.click(); else runActiveCode(); } },
      { label: 'Save & Download Current File', kbd: 'Ctrl+S', fn: saveCurrentFile },
      { label: 'Export Standalone App (.html)', kbd: 'Ctrl+B', fn: exportStandaloneApp },
      { label: 'Switch to Kali Linux Terminal', kbd: 'Ctrl+K', fn: () => setStudioMode('kali') },
      { label: 'Switch to Code Studio Editor', kbd: 'Alt+1', fn: () => setStudioMode('code') },
      { label: 'Find & Replace in Editor', kbd: 'Ctrl+F', fn: openFindBar },
      { label: 'Toggle Comment on Line', kbd: 'Ctrl+/', fn: toggleCommentLine },
      { label: 'Duplicate Current Line', kbd: 'Ctrl+D', fn: duplicateLine },
      { label: 'Clear Console Output', kbd: 'Ctrl+L', fn: () => { if (outEl) outEl.textContent = 'Cleared.'; } },
      { label: 'Create New File', kbd: 'Alt+N', fn: () => document.getElementById('v131AddFileBtn')?.click() },
      { label: 'Import Files / Game Assets from Device', kbd: 'Ctrl+O', fn: () => document.getElementById('v132ImportFilesBtn')?.click() },
      { label: 'Load 60fps HTML5 Arcade Game Starter', kbd: 'Alt+G', fn: () => document.getElementById('v132GameStarterBtn')?.click() }
    ];

    function openCommandPalette() {
      const inp = document.getElementById('v131CmdSearch');
      const list = document.getElementById('v131CmdList');
      const render = (q) => {
        const ql = (q || '').toLowerCase();
        const filtered = COMMANDS.filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.kbd.toLowerCase().includes(ql));
        list.innerHTML = filtered.map((c, idx) =>
          '<button type="button" class="v131-cmd-item" data-ci="' + idx + '"><span>' + esc(c.label) + '</span><span class="v131-kbd">' + esc(c.kbd) + '</span></button>'
        ).join('');
        list.querySelectorAll('[data-ci]').forEach((b) => {
          b.addEventListener('click', () => {
            const c = filtered[Number(b.getAttribute('data-ci'))];
            pal.classList.remove('open');
            c?.fn();
          });
        });
      };
      inp.value = '';
      render('');
      inp.oninput = () => render(inp.value);
      pal.classList.add('open');
      setTimeout(() => inp.focus(), 50);
    }

    document.getElementById('v131CmdPalBtn')?.addEventListener('click', openCommandPalette);

    // Real PC Keyboard Shortcuts inside Editor & Code Studio view
    editor.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Tab') {
        e.preventDefault();
        insertAtCursor('  ');
      } else if ((mod && e.key === 'Enter') || e.key === 'F5') {
        e.preventDefault();
        if (currentFile().lang === 'python') runBtn?.click(); else runActiveCode();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault(); saveCurrentFile();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault(); openCommandPalette();
      } else if (e.key === 'F1') {
        e.preventDefault(); openCommandPalette();
      } else if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault(); openFindBar();
      } else if (mod && e.key === '/') {
        e.preventDefault(); toggleCommentLine();
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault(); duplicateLine();
      } else if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault(); if (outEl) outEl.textContent = 'Cleared.';
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault(); exportStandaloneApp();
      } else if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setStudioMode('kali');
      } else if (mod && e.key.toLowerCase() === 'o') {
        e.preventDefault(); document.getElementById('v132ImportFilesBtn')?.click();
      } else if (!mod && ({ '(': ')', '{': '}', '[': ']', '"': '"' })[e.key]) {
        const pair = ({ '(': ')', '{': '}', '[': ']', '"': '"' })[e.key];
        if (editor.selectionStart === editor.selectionEnd) {
          e.preventDefault();
          insertAtCursor(e.key + pair);
        }
      }
    });

    // ---- KALI TERMINAL INTERACTION ----
    const kaliScreen = document.getElementById('v131KaliScreen');
    const kaliInp = document.getElementById('v131KaliInput');
    const kaliPs1 = document.getElementById('v131KaliPs1');

    const bDot = document.getElementById('v133BridgeDot');
    const bTitle = document.getElementById('v133BridgeTitle');
    const bSub = document.getElementById('v133BridgeSub');
    const bPanel = document.getElementById('v133BridgePanel');
    const bUrlInp = document.getElementById('v133BridgeUrl');
    const bTokInp = document.getElementById('v133BridgeTok');
    const bRealChk = document.getElementById('v133RealModeChk');

    function syncBridgeUI() {
      const cfg = getTermuxCfg();
      if (bUrlInp && !bUrlInp.value) bUrlInp.value = cfg.url;
      if (bTokInp && !bTokInp.value) bTokInp.value = cfg.tok;
      if (bRealChk) bRealChk.checked = cfg.on;
      const live = cfg.on && _termuxConnected;
      if (bDot) bDot.classList.toggle('live', live);
      if (bTitle) bTitle.textContent = live ? 'Real Termux / Kali Connected' : (cfg.on ? 'Termux Mode (Connecting...)' : 'Built-in Sandbox Shell');
      if (bSub) bSub.textContent = live ? ('Tools: ' + (_termuxTools.slice(0, 6).join(', ') || 'shell')) : 'Real Linux/Kali ke liye Termux Bridge connect karein';
    }

    document.getElementById('v133BridgeTogglePanel')?.addEventListener('click', () => {
      bPanel?.classList.toggle('open');
      syncBridgeUI();
    });

    document.getElementById('v133ConnectBtn')?.addEventListener('click', async () => {
      saveTermuxCfg(bUrlInp?.value, bTokInp?.value, true);
      if (bRealChk) bRealChk.checked = true;
      toast('Connecting to Termux Bridge...');
      const r = await pingTermuxBridge();
      syncBridgeUI();
      if (r.ok) {
        toast('Real Termux / Kali Connected ✓');
        kaliScreen.textContent += '\n[Bridge Connected ✓] ' + r.data.os + ' · Tools: ' + (r.data.tools || []).join(', ') + '\n';
        kaliScreen.scrollTop = kaliScreen.scrollHeight;
        bPanel?.classList.remove('open');
      } else {
        toast('Termux Bridge offline');
        kaliScreen.textContent += '\n[Bridge Offline] ' + r.error + '\n';
        kaliScreen.scrollTop = kaliScreen.scrollHeight;
      }
    });

    document.getElementById('v133SyncFileBtn')?.addEventListener('click', async () => {
      const f = currentFile();
      f.code = editor.value;
      saveFiles();
      const ping = await pingTermuxBridge();
      if (!ping.ok) return toast('Pehle Termux mein bridge start karein');
      kaliScreen.textContent += '\n┌──(itachi㉿termux)-[' + _kaliCwd + ']\n└─$ sync & run ' + f.name + '\n';
      const out = await syncAndRunOnTermux(f);
      kaliScreen.textContent += out + '\n';
      kaliScreen.scrollTop = kaliScreen.scrollHeight;
    });

    document.getElementById('v133CopyCmdBtn')?.addEventListener('click', () => {
      const cmd = 'pkg install -y python && python3 ~/itachi-kali-bridge.py';
      try { navigator.clipboard.writeText(cmd); toast('Termux command copied ✓'); }
      catch (_) { toast(cmd); }
    });

    bRealChk?.addEventListener('change', async (e) => {
      saveTermuxCfg(bUrlInp?.value, bTokInp?.value, e.target.checked);
      if (e.target.checked) await pingTermuxBridge();
      syncBridgeUI();
    });

    syncBridgeUI();

    async function submitKali(cmdText) {
      const cmd = String(cmdText || '').trim();
      if (!cmd) return;
      _kaliHistory.unshift(cmd);
      if (_kaliHistory.length > 40) _kaliHistory.pop();
      _kaliHistPtr = -1;
      if (cmd.toLowerCase() === 'clear') {
        kaliScreen.textContent = '';
        return;
      }
      const cfg = getTermuxCfg();
      const useReal = cfg.on;
      kaliScreen.textContent += '\n┌──(itachi㉿' + (useReal ? 'termux' : 'kali') + ')-[' + _kaliCwd + ']\n└─$ ' + cmd + '\n';
      let out = '';
      if (useReal) {
        try {
          out = await execOnTermux(cmd);
          _termuxConnected = true;
          syncBridgeUI();
        } catch (_) {
          _termuxConnected = false;
          syncBridgeUI();
          try {
            out = '[Termux Bridge offline — running in Built-in Shell]\n' + (await runKaliCommand(cmd));
          } catch (e2) {
            out = '[Shell Error] ' + (e2 && e2.message ? e2.message : String(e2));
          }
        }
      } else {
        try {
          out = await runKaliCommand(cmd);
        } catch (e1) {
          out = '[Shell Error] ' + (e1 && e1.message ? e1.message : String(e1));
        }
      }
      if (out) kaliScreen.textContent += out + '\n';
      if (kaliPs1) kaliPs1.textContent = 'itachi@' + (useReal && _termuxConnected ? 'termux' : 'kali') + ':' + _kaliCwd + '$';
      kaliScreen.scrollTop = kaliScreen.scrollHeight;
    }

    window._v138PreviewHtmlFromKali = (fileObj) => {
      if (!fileObj) return;
      const bundled = bundleProjectHtml(fileObj, true);
      previewWrap.classList.add('open');
      loadHtmlIntoPreviewFrame(prevFrame, bundled);
    };

    const runPromptInput = () => {
      if (!kaliInp) return;
      const v = kaliInp.value;
      kaliInp.value = '';
      submitKali(v);
    };

    document.getElementById('v131KaliForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      runPromptInput();
    });

    kaliInp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        runPromptInput();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (_kaliHistory.length) {
          _kaliHistPtr = Math.min(_kaliHistory.length - 1, _kaliHistPtr + 1);
          kaliInp.value = _kaliHistory[_kaliHistPtr];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        _kaliHistPtr = Math.max(-1, _kaliHistPtr - 1);
        kaliInp.value = _kaliHistPtr >= 0 ? _kaliHistory[_kaliHistPtr] : '';
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        kaliScreen.textContent = '';
      }
    });

    document.querySelectorAll('#v131KaliChips [data-kcmd]').forEach((b) => {
      b.addEventListener('click', () => submitKali(b.getAttribute('data-kcmd')));
    });

    syncEditorFromCurrent();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountStudio);
  else mountStudio();
})();
