/* ============================================================================
 * ITACHI AI STUDIO V114 — ETHICAL HACKING & CYBERSECURITY LAB (35 MODULES)
 * Purely educational & defensive study hub:
 *   - Tab 1: Foundations (16 topics: OS, Kali VM/Live, Binary, Memory, IP/CIDR/Subnetting/IPv6, MAC, TCP/UDP, DNS, VPN/Tor, OSINT & Wi-Fi Defense)
 *   - Tab 2: CEH 19-Module Core Syllabus (Footprinting -> Cryptography)
 *   - Tab 3: Interactive Practice Quiz + 1-Tap AI Tutor
 * ============================================================================ */
(function () {
  'use strict';

  const PROG_KEY = 'itachi_ceh_progress_v114';

  const FOUNDATIONS = [
    { id: 'f1', title: 'Basic OS (Operating Systems)', concept: 'OS (Linux, Windows, Android) hardware, processes, file permissions aur memory ko manage karta hai.', defense: 'OS ko hamesha updated rakhein aur daily use ke liye admin/root ki jagah standard user account chalayein.' },
    { id: 'f2', title: 'Kali Linux VM Installation', concept: 'VirtualBox ya VMware mein isolated Linux lab environment setup karna taaki host PC safe rahe.', defense: 'Practice sirf apne isolated local VM network par karein aur snapshots save rakhein.' },
    { id: 'f3', title: 'Kali Linux Live Boot', concept: 'USB drive se bina hard disk par install kiye temporary Linux OS boot karna.', defense: 'Official SHA-256 checksum verify karke hi ISO download karein aur BIOS/UEFI Secure Boot samjhein.' },
    { id: 'f4', title: 'Numeric to Binary', concept: 'Computers har number aur IP address ko 0 aur 1 (base-2) mein store aur process karte hain (e.g. 192 = 11000000).', defense: 'Binary samajhne se subnet masks, bitwise permissions (chmod 755) aur network rules clear ho jaate hain.' },
    { id: 'f5', title: 'Computer Memory Basics', concept: 'RAM, Stack, Heap, aur CPU registers kaise program data aur instructions store karte hain.', defense: 'ASLR, DEP/NX bit aur memory-safe languages buffer overflow risks ko rokte hain.' },
    { id: 'f6', title: 'IP Address (#1 & #2)', concept: 'IPv4 (32-bit, e.g. 192.168.1.1) public vs private IP ranges, loopback (127.0.0.1) aur routing basics.', defense: 'Internal private IPs ko NAT/firewall ke peeche rakhein aur SSRF guards se private ranges block karein.' },
    { id: 'f7', title: 'CIDR & Subnetting', concept: 'Classless Inter-Domain Routing (/24, /16) se bade networks ko chhote isolated subnets mein baantna.', defense: 'Network segmentation (IoT, Guest, Servers alag subnet) se ek device compromise hone par lateral movement rukta hai.' },
    { id: 'f8', title: 'IPv6 Fundamentals', concept: '128-bit hexadecimal addressing (e.g. 2001:db8::1) jo IPv4 exhaustion solve karta hai.', defense: 'Firewall rules sirf IPv4 par nahi, IPv6 traffic par bhi apply karein taaki dual-stack blind spots na rahein.' },
    { id: 'f9', title: 'MAC Address & Privacy Randomization', concept: '48-bit hardware network interface identifier (Layer 2) jo local LAN par devices ko pehchanta hai.', defense: 'Modern phones/OS public Wi-Fi par tracking rokne ke liye automatic MAC randomization use karte hain.' },
    { id: 'f10', title: 'Ports, TCP & UDP', concept: 'Ports (0–65535) services ko route karte hain (HTTP 80, HTTPS 443, SSH 22); TCP reliable handshake hai, UDP fast connectionless.', defense: 'Unused ports band rakhein aur sirf zaroori encrypted ports (443/22) par firewall allow rules lagayein.' },
    { id: 'f11', title: 'URL & DNS Server', concept: 'URL (scheme://host:port/path) web resource ka address hai; DNS domain names ko IP addresses mein translate karta hai.', defense: 'DNS-over-HTTPS (DoH) aur DNSSEC use karein taaki DNS spoofing aur phishing redirects se bachav ho.' },
    { id: 'f12', title: 'OSINT & Google Dorks (Awareness)', concept: 'Search operators (site:, filetype:) se public indexed pages aur accidental exposed files ka audit karna.', defense: 'robots.txt, proper server auth, aur private buckets use karein taaki sensitive files kabhi index na hon.' },
    { id: 'f13', title: 'TOR / Dark Web, VPN & Proxy', concept: 'Proxy traffic forward karta hai, VPN encrypted tunnel banata hai, aur Tor multi-layer onion routing se anonymity deta hai.', defense: 'Trusted no-logs VPN use karein, unknown .onion links se bachein, aur kabhi personal credentials leak na karein.' },
    { id: 'f14', title: 'Phone Number Privacy & Phishing Defense', concept: 'Public profiles aur data breaches se phone numbers/emails link ho sakte hain aur phishing calls/SMS mein use hote hain.', defense: 'SMS 2FA ki jagah Authenticator app/Passkeys use karein, aur unknown links ya OTP calls par kabhi bharosa na karein.' },
    { id: 'f15', title: 'Wi-Fi Security (WPA2/WPA3, WPS & Password Strength)', concept: 'Weak Wi-Fi passwords dictionary/wordlist checks mein toot sakte hain aur WPS PIN design historically weak raha hai.', defense: 'Router mein WPA3-SAE (ya WPA2-AES) on karein, WPS band karein, aur 16+ char random passphrase rakhein.' },
    { id: 'f16', title: 'Are You Hacked? (Incident Check)', concept: 'Unknown logins, battery drain, strange forwarded emails, ya unauthorized apps compromise ke signs ho sakte hain.', defense: 'Active sessions revoke karein, passwords + 2FA badlein, unknown apps uninstall karein, aur OS/antivirus scan chalayein.' }
  ];

  const MODULES = [
    { id: 1, title: 'Footprinting & Reconnaissance', concept: 'Target organization ke baare mein publicly available jaankari (DNS, WHOIS, subdomains, tech stack) collect karna.', defense: 'Public metadata minimize karein, WHOIS privacy on rakhein, aur staff ko oversharing se rokne ki training dein.' },
    { id: 2, title: 'Scanning Networks', concept: 'Active hosts, open TCP/UDP ports, aur running OS/services ka pata lagana (authorized network audits).', defense: 'Unused ports band rakhein, stateful firewall lagayein, aur IDS se port-scan alerts monitor karein.' },
    { id: 3, title: 'Enumeration', concept: 'Active connections ke zariye usernames, network shares, SNMP/LDAP details aur service banners check karna.', defense: 'Anonymous/null sessions disable karein, SNMPv3 use karein, aur server banners hide rakhein.' },
    { id: 4, title: 'Vulnerability Analysis', concept: 'Systems aur software mein known CVEs, misconfigurations aur unpatched security flaws identify karna.', defense: 'Regular patch management, automated vulnerability scans, aur CVSS priority-based fixing karein.' },
    { id: 5, title: 'System Hacking', concept: 'Authentication weaknesses, weak passwords, aur privilege escalation concepts ko samajhna.', defense: 'MFA (2FA), strong password policy, least-privilege access, aur disk encryption enforce karein.' },
    { id: 6, title: 'Malware Threats', concept: 'Virus, worms, trojans, ransomware, spyware aur rootkits ke kaam karne ka tareeka aur lifecycle.', defense: 'EDR/antivirus, offline 3-2-1 backups, application allow-listing, aur email attachment sandboxing.' },
    { id: 7, title: 'Sniffing', concept: 'Unencrypted network traffic packets ko capture karke analysis karna (MITM aur ARP spoofing risks).', defense: 'Har jagah HTTPS/TLS 1.3 aur SSH use karein, Dynamic ARP Inspection (DAI) aur VPN enable karein.' },
    { id: 8, title: 'Social Engineering', concept: 'Phishing, pretexting, baiting aur vishing ke zariye insaani bharose ka galat fayda uthana.', defense: 'Security awareness training, phishing simulations, DMARC/SPF/DKIM email auth, aur out-of-band verification.' },
    { id: 9, title: 'Denial of Service (DoS/DDoS)', concept: 'Server ya network bandwidth ko fake traffic se overload karke legitimate users ke liye band karna.', defense: 'CDN/DDoS mitigation (Cloudflare), rate limiting, SYN cookies, aur auto-scaling architecture.' },
    { id: 10, title: 'Session Hijacking', concept: 'Valid user ke session token ya cookie ko chura kar bina password ke account access karna.', defense: 'HttpOnly + Secure + SameSite cookies, HTTPS-only transport, aur login ke baad session ID regenerate karein.' },
    { id: 11, title: 'Evading IDS, Firewall & Honeypots', concept: 'Intrusion Detection Systems (IDS), Firewalls aur Honeypots (decoy traps) kaise attacks detect karte hain.', defense: 'Defense-in-depth, encrypted traffic inspection, SIEM log correlation, aur updated signature + anomaly rules.' },
    { id: 12, title: 'Hacking Web Servers', concept: 'Web server misconfigurations, default credentials, directory traversal aur unpatched server modules.', defense: 'Server hardening, directory listing off, minimal permissions, aur reverse proxy/WAF lagayein.' },
    { id: 13, title: 'Hacking Web Applications', concept: 'OWASP Top 10 risks — XSS, CSRF, broken access control, SSRF, aur insecure deserialization.', defense: 'Strict CSP, DOMPurify sanitization, CSRF tokens, server-side authorization checks, aur SSRF URL guards.' },
    { id: 14, title: 'SQL Injection', concept: 'Untrusted user input seedha database query mein judne se data leak ya unauthorized query execution.', defense: 'Hamesha Parameterized Queries / Prepared Statements, ORM, aur least-privilege DB accounts use karein.' },
    { id: 15, title: 'Hacking Wireless Networks', concept: 'Wi-Fi encryption protocols (WEP/WPA2/WPA3), rogue access points, aur evil-twin hotspots.', defense: 'WPA3-SAE use karein, WPS disable karein, strong passphrase rakhein, aur guest network alag rakhein.' },
    { id: 16, title: 'Hacking Mobile Platforms', concept: 'Android/iOS insecure local storage, weak API auth, excessive permissions, aur reverse engineering.', defense: 'Encrypted Keystore/Keychain storage, certificate pinning, code obfuscation, aur minimal permissions.' },
    { id: 17, title: 'IoT & OT Hacking', concept: 'Smart devices aur industrial (SCADA/ICS) systems mein default passwords aur unencrypted firmware.', defense: 'IoT devices ko alag VLAN mein rakhein, default passwords badlein, aur signed OTA firmware updates use karein.' },
    { id: 18, title: 'Cloud Computing', concept: 'Public storage buckets, overly permissive IAM roles, leaked cloud keys, aur container escapes.', defense: 'Least-privilege IAM, private buckets by default, secret managers, aur Cloud Security Posture Management (CSPM).' },
    { id: 19, title: 'Cryptography', concept: 'Symmetric (AES-GCM), Asymmetric (RSA/ECC), Hashing (SHA-256), PKI aur digital signatures.', defense: 'Modern authenticated encryption (AES-256-GCM), strong KDFs (PBKDF2/Argon2), aur kabhi custom crypto na banayein.' }
  ];

  const QUIZ = [
    { q: 'SQL Injection rokne ka sabse reliable tareeka kaunsa hai?', opts: ['Input length badhana', 'Parameterized Queries / Prepared Statements', 'HTTP use karna', 'Firewall band karna'], ans: 1 },
    { q: 'Session Hijacking se bachne ke liye cookie par kaunse flags zaroori hain?', opts: ['HttpOnly, Secure, SameSite', 'Public, Open, Cache', 'Plaintext, Raw', 'Koi flag nahi'], ans: 0 },
    { q: 'Network sniffing se data bachane ke liye sabse zaroori kya hai?', opts: ['Open Wi-Fi', 'TLS/HTTPS Encryption', 'Telnet use karna', 'Port 80 kholna'], ans: 1 },
    { q: 'Modern authenticated symmetric encryption ka example kaunsa hai?', opts: ['MD5', 'Base64', 'AES-256-GCM', 'ROT13'], ans: 2 },
    { q: 'Wi-Fi router ko secure karne ke liye kya band karna chahiye?', opts: ['WPA3', 'WPS (Wi-Fi Protected Setup)', 'Firewall', 'HTTPS'], ans: 1 },
    { q: 'HTTPS default kis TCP port par chalta hai?', opts: ['21', '80', '443', '53'], ans: 2 }
  ];

  function loadProgress() {
    try { const r = localStorage.getItem(PROG_KEY); return r ? JSON.parse(r) : {}; } catch { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch (_) {}
  }
  function escHtml(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function toggleModuleDone(id) {
    const p = loadProgress();
    p[id] = !p[id];
    saveProgress(p);
    return p;
  }

  function getStats() {
    const p = loadProgress();
    const all = FOUNDATIONS.concat(MODULES);
    const done = all.filter(m => !!p[m.id]).length;
    return { total: all.length, done, pct: Math.round((done / all.length) * 100) };
  }

  function askItachiTutor(mod) {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('itachiCehModal');
    if (modal) modal.style.display = 'none';
    const inp = document.getElementById('chatInput');
    if (inp) {
      inp.value = `Cybersecurity Topic "${mod.title}" ko simple Hindi mein samjhao — concept, real-world defensive example, aur exam ke 3 important points batao.`;
      inp.focus();
      if (typeof updateActionButton === 'function') updateActionButton();
    }
  }

  function openCehLab() {
    if (typeof document === 'undefined') return;
    let mb = document.getElementById('itachiCehModal');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'itachiCehModal';
      mb.className = 'ia-modal-backdrop';
      mb.style.display = 'none';
      mb.innerHTML = `
        <div class="ia-modal-card ia-board-card">
          <div class="ia-modal-head">
            <div>
              <strong>🛡️ Ethical Hacking &amp; Cybersecurity Lab (35 Modules)</strong>
              <div style="font-size:11px;opacity:0.7;">16 OS/Networking Foundations · 19 CEH Modules · Practice Quiz · AI Tutor</div>
            </div>
            <button type="button" class="ia-icon-x" id="iaCehCloseBtn">✕</button>
          </div>
          <div class="ia-modal-body" id="iaCehBody"></div>
        </div>`;
      document.body.appendChild(mb);
      mb.addEventListener('click', (e) => { if (e.target === mb) mb.style.display = 'none'; });
      mb.querySelector('#iaCehCloseBtn')?.addEventListener('click', () => { mb.style.display = 'none'; });
    }
    renderCehLab('foundations');
    mb.style.display = 'flex';
  }

  function renderCehLab(tab = 'foundations', filter = '') {
    const body = document.getElementById('iaCehBody');
    if (!body) return;
    const prog = loadProgress();
    const st = getStats();
    const q = String(filter || '').trim().toLowerCase();
    const src = tab === 'foundations' ? FOUNDATIONS : MODULES;
    const list = src.filter(m => !q || m.title.toLowerCase().includes(q) || m.concept.toLowerCase().includes(q));

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="padding:10px 12px;border-radius:12px;background:var(--ia-surface-2,#212325);border:1px solid var(--ia-border,#2e3033);display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
          <div>Overall Progress: <strong>${st.done}/${st.total} Topics (${st.pct}%)</strong></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="save-btn" id="iaCehTabFnd" style="margin:0;padding:6px 11px;font-size:11.5px;flex:1;">🧱 Foundations (16)</button>
            <button type="button" class="save-btn" id="iaCehTabMod" style="margin:0;padding:6px 11px;font-size:11.5px;flex:1;">📚 CEH Core (19)</button>
            <button type="button" class="save-btn" id="iaCehTabQuiz" style="margin:0;padding:6px 11px;font-size:11.5px;flex:1;">📝 Quiz</button>
          </div>
        </div>
        ${tab !== 'quiz' ? `
          <input id="iaCehSearch" class="field-input" placeholder="Search topic (IP, CIDR, Binary, Kali, DNS, SQL, Wi-Fi, Tor)..." value="${escHtml(filter)}">
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${list.map((m, idx) => `
              <div style="padding:11px 12px;border-radius:14px;background:var(--ia-surface-2,#212325);border:1px solid var(--ia-border,#2e3033);font-size:12.5px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong>${idx + 1}. ${escHtml(m.title)}</strong>
                  <button type="button" data-ceh-done="${escHtml(m.id)}" style="padding:4px 10px;border-radius:999px;border:1px solid var(--ia-border,#2e3033);background:${prog[m.id] ? '#1d3538' : 'transparent'};color:${prog[m.id] ? '#7fd4de' : 'inherit'};font-size:11px;cursor:pointer;">${prog[m.id] ? '✓ Done' : 'Mark Done'}</button>
                </div>
                <div style="margin-top:5px;opacity:0.86;line-height:1.45;"><b>Concept:</b> ${escHtml(m.concept)}</div>
                <div style="margin-top:4px;opacity:0.86;line-height:1.45;"><b>Defense:</b> ${escHtml(m.defense)}</div>
                <button type="button" data-ceh-ask="${escHtml(m.id)}" class="save-btn" style="margin-top:8px;padding:6px 12px;font-size:11.5px;width:auto;">🧠 Ask Itachi AI (Hindi Lesson)</button>
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:10px;" id="iaCehQuizBox">
            ${QUIZ.map((item, qi) => `
              <div style="padding:11px 12px;border-radius:14px;background:var(--ia-surface-2,#212325);border:1px solid var(--ia-border,#2e3033);font-size:12.5px;">
                <div style="font-weight:600;margin-bottom:8px;">Q${qi + 1}. ${escHtml(item.q)}</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${item.opts.map((opt, oi) => `<button type="button" data-qz="${qi}" data-qo="${oi}" class="save-btn" style="margin:0;text-align:left;padding:8px 10px;font-size:12px;">${escHtml(opt)}</button>`).join('')}
                </div>
                <div id="iaCehQzMsg_${qi}" style="margin-top:6px;font-size:11.5px;"></div>
              </div>
            `).join('')}
          </div>
        `}
      </div>`;

    document.getElementById('iaCehTabFnd')?.addEventListener('click', () => renderCehLab('foundations', filter));
    document.getElementById('iaCehTabMod')?.addEventListener('click', () => renderCehLab('modules', filter));
    document.getElementById('iaCehTabQuiz')?.addEventListener('click', () => renderCehLab('quiz', filter));
    const sInp = document.getElementById('iaCehSearch');
    if (sInp) sInp.addEventListener('input', () => renderCehLab(tab, sInp.value));
    body.querySelectorAll('[data-ceh-done]').forEach(btn => {
      btn.addEventListener('click', () => {
        toggleModuleDone(btn.dataset.cehDone);
        renderCehLab(tab, filter);
      });
    });
    body.querySelectorAll('[data-ceh-ask]').forEach(btn => {
      btn.addEventListener('click', () => {
        const all = FOUNDATIONS.concat(MODULES);
        const mod = all.find(m => String(m.id) === String(btn.dataset.cehAsk));
        if (mod) askItachiTutor(mod);
      });
    });
    body.querySelectorAll('[data-qz]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.qz), qo = Number(btn.dataset.qo);
        const msg = document.getElementById('iaCehQzMsg_' + qi);
        if (!msg) return;
        const ok = QUIZ[qi].ans === qo;
        msg.textContent = ok ? '✅ Sahi jawab!' : `❌ Galat — sahi jawab: ${QUIZ[qi].opts[QUIZ[qi].ans]}`;
        msg.style.color = ok ? '#7fd4de' : '#f48b94';
      });
    });
  }


  // ============================================================================
  // SAFE DEFENSIVE & NETWORKING TOOLS FOR ITACHI AI AGENT (NEXA_TOOLS)
  // Purely local, educational & defensive utilities (zero offensive actions)
  // ============================================================================
  function netBinaryConvert(value) {
    const raw = String(value || '').trim();
    if (!raw) return { ok: false, error: 'Provide a decimal number, binary string, or IPv4 address.' };
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(raw)) {
      const octets = raw.split('.').map(n => parseInt(n, 10));
      if (octets.some(n => n < 0 || n > 255)) return { ok: false, error: 'Invalid IPv4 octet (0-255).' };
      const bin = octets.map(n => n.toString(2).padStart(8, '0')).join('.');
      return { ok: true, input: raw, type: 'ipv4', binary: bin, hex: octets.map(n => n.toString(16).padStart(2, '0')).join(':') };
    }
    if (/^[01]{2,32}$/.test(raw)) {
      const dec = parseInt(raw, 2);
      return { ok: true, input: raw, type: 'binary', decimal: dec, hex: '0x' + dec.toString(16).toUpperCase() };
    }
    if (/^\d+$/.test(raw)) {
      const dec = parseInt(raw, 10);
      return { ok: true, input: raw, type: 'decimal', binary: dec.toString(2), hex: '0x' + dec.toString(16).toUpperCase() };
    }
    return { ok: false, error: 'Unsupported format. Use decimal (e.g. 192), binary (11000000), or IPv4 (192.168.1.1).' };
  }

  function netSubnetCalc(cidr) {
    const m = String(cidr || '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!m) return { ok: false, error: 'Use CIDR format like 192.168.1.0/24' };
    const oct = [1, 2, 3, 4].map(i => parseInt(m[i], 10));
    const prefix = parseInt(m[5], 10);
    if (oct.some(n => n > 255) || prefix < 0 || prefix > 32) return { ok: false, error: 'Invalid IPv4/CIDR range.' };
    const ipInt = (((oct[0] << 24) >>> 0) | (oct[1] << 16) | (oct[2] << 8) | oct[3]) >>> 0;
    const mask = prefix === 0 ? 0 : ((0xFFFFFFFF << (32 - prefix)) >>> 0);
    const net = (ipInt & mask) >>> 0;
    const bcast = (net | (~mask >>> 0)) >>> 0;
    const toIp = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const totalHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, (bcast - net) - 1);
    const isPrivate = oct[0] === 10 || (oct[0] === 172 && oct[1] >= 16 && oct[1] <= 31) || (oct[0] === 192 && oct[1] === 168) || oct[0] === 127;
    return {
      ok: true,
      cidr: `${toIp(net)}/${prefix}`,
      network: toIp(net),
      broadcast: toIp(bcast),
      subnetMask: toIp(mask),
      firstUsable: prefix >= 31 ? toIp(net) : toIp(net + 1),
      lastUsable: prefix >= 31 ? toIp(bcast) : toIp(bcast - 1),
      usableHosts: totalHosts,
      scope: isPrivate ? 'Private / Internal' : 'Public'
    };
  }

  const COMMON_PORTS = {
    21: { proto: 'TCP', service: 'FTP', defense: 'Plaintext protocol — disable or replace with SFTP (Port 22).' },
    22: { proto: 'TCP', service: 'SSH', defense: 'Use key-based auth, disable root login, and enable rate limiting.' },
    23: { proto: 'TCP', service: 'Telnet', defense: 'Unencrypted legacy service — keep closed.' },
    25: { proto: 'TCP', service: 'SMTP', defense: 'Enforce STARTTLS, SPF, DKIM, and DMARC.' },
    53: { proto: 'TCP/UDP', service: 'DNS', defense: 'Disable open recursion; prefer DNSSEC / DNS-over-HTTPS.' },
    80: { proto: 'TCP', service: 'HTTP', defense: 'Redirect all HTTP traffic permanently to HTTPS (443) with HSTS.' },
    443: { proto: 'TCP', service: 'HTTPS', defense: 'Use TLS 1.3, modern ciphers, and strict security headers.' },
    445: { proto: 'TCP', service: 'SMB', defense: 'Never expose to the public internet; restrict to internal VLAN.' },
    3306: { proto: 'TCP', service: 'MySQL', defense: 'Bind to localhost/private subnet only and enforce parameterized queries.' },
    3389: { proto: 'TCP', service: 'RDP', defense: 'Put behind VPN + MFA; never expose directly to internet.' },
    5432: { proto: 'TCP', service: 'PostgreSQL', defense: 'Restrict pg_hba.conf to internal hosts and enforce TLS.' },
    8080: { proto: 'TCP', service: 'HTTP-Alt / Proxy', defense: 'Require auth and put behind HTTPS reverse proxy.' }
  };

  function netPortLookup(port) {
    const p = parseInt(port, 10);
    if (isNaN(p) || p < 0 || p > 65535) return { ok: false, error: 'Port must be 0-65535.' };
    const info = COMMON_PORTS[p];
    if (info) return { ok: true, port: p, ...info };
    return { ok: true, port: p, proto: 'TCP/UDP', service: p < 1024 ? 'Well-Known System Port' : 'Registered / Ephemeral Port', defense: 'Keep closed on firewall unless explicitly required by a verified service.' };
  }

  function secPasswordAudit(pw) {
    const s = String(pw || '');
    if (!s) return { ok: false, error: 'Empty password' };
    let pool = 0;
    if (/[a-z]/.test(s)) pool += 26;
    if (/[A-Z]/.test(s)) pool += 26;
    if (/[0-9]/.test(s)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(s)) pool += 32;
    const entropyBits = Math.round(s.length * Math.log2(Math.max(1, pool)));
    const commonWeak = /^(123456|password|qwerty|admin|itachi|111111|letmein|welcome)/i.test(s);
    const grade = (commonWeak || entropyBits < 40) ? 'Weak (High Wordlist Risk)' : entropyBits < 65 ? 'Moderate' : 'Strong';
    return { ok: true, length: s.length, entropyBits, commonWeak, grade, advice: grade.startsWith('Strong') ? 'Good entropy — store in a password manager with MFA.' : 'Use 14+ chars mixing upper, lower, digits & symbols.' };
  }

  function secUrlInspect(urlStr) {
    try {
      const u = new URL(String(urlStr || '').trim());
      const flags = [];
      if (u.protocol !== 'https:') flags.push('Non-HTTPS (unencrypted transport)');
      if (u.username || u.password) flags.push('Embedded credentials in URL (phishing/SSRF risk)');
      if (u.hostname.includes('xn--')) flags.push('Punycode/IDN domain (check for lookalike phishing)');
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) flags.push('Raw IP host instead of domain');
      if (typeof isBlockedUrl === 'function' && isBlockedUrl(u.href)) flags.push('Blocked by SSRF private/local guard');
      return { ok: true, protocol: u.protocol, host: u.hostname, port: u.port || (u.protocol === 'https:' ? '443' : '80'), path: u.pathname, riskFlags: flags, safeTransport: flags.length === 0 };
    } catch {
      return { ok: false, error: 'Invalid URL format.' };
    }
  }

  function secCehAdvisor(topic) {
    const q = String(topic || '').trim().toLowerCase();
    const all = FOUNDATIONS.concat(MODULES);
    const hit = all.find(m => m.title.toLowerCase().includes(q) || m.concept.toLowerCase().includes(q));
    if (!hit) return { ok: false, error: 'No matching CEH topic found.' };
    return { ok: true, title: hit.title, concept: hit.concept, defense: hit.defense };
  }


  // Pure-JS FIPS 180-4 SHA-256 (sync, zero external deps, CSP-safe)
  function sha256Hex(str) {
    const utf8 = unescape(encodeURIComponent(String(str || '')));
    const bytes = [];
    for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 0xff);
    for (let i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 0xff);

    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    const w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3);
        const s1 = rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H = [
        (H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
        (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0
      ];
    }
    return H.map(v => v.toString(16).padStart(8, '0')).join('');
  }

  const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function safeBase64Encode(str) {
    const utf8 = unescape(encodeURIComponent(String(str || '')));
    let out = '';
    for (let i = 0; i < utf8.length; i += 3) {
      const b1 = utf8.charCodeAt(i);
      const b2 = i + 1 < utf8.length ? utf8.charCodeAt(i + 1) : NaN;
      const b3 = i + 2 < utf8.length ? utf8.charCodeAt(i + 2) : NaN;
      out += B64_CHARS[b1 >> 2];
      out += B64_CHARS[((b1 & 3) << 4) | (isNaN(b2) ? 0 : (b2 >> 4))];
      out += isNaN(b2) ? '=' : B64_CHARS[((b2 & 15) << 2) | (isNaN(b3) ? 0 : (b3 >> 6))];
      out += isNaN(b3) ? '=' : B64_CHARS[b3 & 63];
    }
    return out;
  }

  function safeBase64Decode(b64) {
    const clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
    let raw = '';
    for (let i = 0; i < clean.length; i += 4) {
      const e1 = B64_CHARS.indexOf(clean[i]);
      const e2 = B64_CHARS.indexOf(clean[i + 1]);
      const e3 = clean[i + 2] === '=' ? -1 : B64_CHARS.indexOf(clean[i + 2]);
      const e4 = clean[i + 3] === '=' ? -1 : B64_CHARS.indexOf(clean[i + 3]);
      if (e1 < 0 || e2 < 0) throw new Error('Invalid Base64');
      raw += String.fromCharCode((e1 << 2) | (e2 >> 4));
      if (e3 >= 0) raw += String.fromCharCode(((e2 & 15) << 4) | (e3 >> 2));
      if (e4 >= 0) raw += String.fromCharCode(((e3 & 3) << 6) | e4);
    }
    return decodeURIComponent(escape(raw));
  }

  function secCryptoHelper(op, text, shift) {
    const mode = String(op || 'sha256').toLowerCase().trim();
    const input = String(text ?? '');
    try {
      if (mode === 'sha256' || mode === 'hash') {
        return { ok: true, op: 'sha256', inputLength: input.length, output: sha256Hex(input), note: 'One-way cryptographic hash (use salted Argon2/PBKDF2 for passwords).' };
      }
      if (mode === 'base64_encode' || mode === 'b64_encode') {
        return { ok: true, op: 'base64_encode', output: safeBase64Encode(input), note: 'Base64 is encoding, NOT encryption.' };
      }
      if (mode === 'base64_decode' || mode === 'b64_decode') {
        return { ok: true, op: 'base64_decode', output: safeBase64Decode(input) };
      }
      if (mode === 'hex_encode') {
        const hex = Array.from(input).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
        return { ok: true, op: 'hex_encode', output: hex };
      }
      if (mode === 'hex_decode') {
        const clean = input.replace(/\s+/g, '');
        if (clean.length % 2 !== 0 || /[^0-9a-fA-F]/.test(clean)) return { ok: false, error: 'Invalid hex string.' };
        let out = '';
        for (let i = 0; i < clean.length; i += 2) out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
        return { ok: true, op: 'hex_decode', output: out };
      }
      if (mode === 'caesar') {
        const s = ((parseInt(shift, 10) || 3) % 26 + 26) % 26;
        const out = input.replace(/[a-zA-Z]/g, ch => {
          const base = ch <= 'Z' ? 65 : 97;
          return String.fromCharCode(((ch.charCodeAt(0) - base + s) % 26) + base);
        });
        return { ok: true, op: 'caesar', shift: s, output: out, note: 'Educational classical cipher only — use AES-GCM for real security.' };
      }
      return { ok: false, error: 'Unsupported op. Use sha256, base64_encode, base64_decode, hex_encode, hex_decode, or caesar.' };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Crypto helper failed.' };
    }
  }

  function netMacIpv6Inspect(value) {
    const raw = String(value || '').trim();
    if (!raw) return { ok: false, error: 'Provide a MAC address or IPv6 address.' };
    const macMatch = raw.match(/^([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}$/);
    if (macMatch) {
      const octets = raw.split(/[:-]/).map(x => x.toUpperCase());
      const firstByte = parseInt(octets[0], 16);
      const isMulticast = (firstByte & 1) === 1;
      const isLocallyAdministered = (firstByte & 2) === 2;
      return {
        ok: true,
        type: 'MAC',
        normalized: octets.join(':'),
        oui: octets.slice(0, 3).join(':'),
        transmission: isMulticast ? 'Multicast' : 'Unicast',
        administration: isLocallyAdministered ? 'Locally Administered (LAA — randomized/changed MAC)' : 'Globally Unique (UAA — factory burned-in OUI)',
        defenseNote: 'Modern OSes use LAA MAC randomization on Wi-Fi to protect user privacy.'
      };
    }
    if (raw.includes(':')) {
      const parts = raw.split('::');
      if (parts.length > 2) return { ok: false, error: 'Invalid IPv6: multiple :: compressions.' };
      const left = parts[0] ? parts[0].split(':') : [];
      const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
      const missing = 8 - (left.length + right.length);
      if (parts.length === 1 && left.length !== 8) return { ok: false, error: 'Invalid IPv6 group count.' };
      if (parts.length === 2 && missing < 0) return { ok: false, error: 'Invalid IPv6 length.' };
      const groups = parts.length === 2 ? left.concat(Array(missing).fill('0'), right) : left;
      if (!groups.every(g => /^[0-9a-fA-F]{1,4}$/.test(g))) return { ok: false, error: 'Invalid IPv6 hex group.' };
      const expanded = groups.map(g => g.toLowerCase().padStart(4, '0')).join(':');
      let scope = 'Global Unicast (2000::/3 or other)';
      if (expanded === '0000:0000:0000:0000:0000:0000:0000:0001') scope = 'Loopback (::1)';
      else if (expanded === '0000:0000:0000:0000:0000:0000:0000:0000') scope = 'Unspecified (::)';
      else if (/^fe[89ab]/.test(expanded)) scope = 'Link-Local (fe80::/10)';
      else if (/^f[cd]/.test(expanded)) scope = 'Unique Local Private (fc00::/7)';
      else if (/^ff/.test(expanded)) scope = 'Multicast (ff00::/8)';
      return { ok: true, type: 'IPv6', input: raw, expanded, scope, bits: 128 };
    }
    return { ok: false, error: 'Input is neither a valid MAC address nor an IPv6 address.' };
  }

  function secCodeAudit(code) {
    const src = String(code || '');
    if (!src.trim()) return { ok: false, error: 'Empty code snippet.' };
    const findings = [];
    if (/(SELECT|INSERT|UPDATE|DELETE)\b[\s\S]{0,120}(\+\s*[a-zA-Z_$]|\$\{)/i.test(src)) {
      findings.push({ risk: 'SQL Injection (SQLi)', severity: 'High', fix: 'Use parameterized queries / prepared statements instead of string concatenation.' });
    }
    if (/(\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\()/i.test(src)) {
      findings.push({ risk: 'Cross-Site Scripting (DOM XSS)', severity: 'High', fix: 'Use textContent or sanitize HTML with DOMPurify before inserting into DOM.' });
    }
    if (/(\beval\s*\(|new\s+Function\s*\()/i.test(src)) {
      findings.push({ risk: 'Arbitrary Code Execution / CSP Violation', severity: 'High', fix: 'Remove eval()/new Function() and use safe JSON.parse or explicit logic.' });
    }
    if (/(api[_-]?key|secret|password|passwd|access[_-]?token)\s*[:=]\s*['"][^'"]{6,}['"]/i.test(src)) {
      findings.push({ risk: 'Hardcoded Secret / Credential', severity: 'High', fix: 'Move secrets to encrypted vault or server-side environment variables.' });
    }
    if (/http:\/\/(?!localhost|127\.0\.0\.1)/i.test(src)) {
      findings.push({ risk: 'Insecure Plaintext HTTP Link', severity: 'Medium', fix: 'Upgrade external URLs to HTTPS.' });
    }
    return {
      ok: true,
      issueCount: findings.length,
      grade: findings.length === 0 ? 'Clean (No obvious static flags)' : 'Needs Remediation',
      findings
    };
  }

  // Register all 9 safe defensive tools on NEXA_TOOLS so Itachi AI can call them autonomously!
  if (typeof NEXA_TOOLS !== 'undefined' && NEXA_TOOLS) {
    NEXA_TOOLS.net_binary_convert = (args) => { const r = netBinaryConvert(args && args.value); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.net_subnet_calc = (args) => { const r = netSubnetCalc(args && args.cidr); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.net_port_lookup = (args) => { const r = netPortLookup(args && args.port); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.sec_password_audit = (args) => { const r = secPasswordAudit(args && args.password); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.sec_url_inspect = (args) => { const r = secUrlInspect(args && args.url); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.sec_ceh_advisor = (args) => { const r = secCehAdvisor(args && args.topic); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.sec_crypto_helper = (args) => { const r = secCryptoHelper(args && args.op, args && args.text, args && args.shift); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.net_mac_ipv6_inspect = (args) => { const r = netMacIpv6Inspect(args && args.value); return { ok: r.ok, data: JSON.stringify(r) }; };
    NEXA_TOOLS.sec_code_audit = (args) => { const r = secCodeAudit(args && args.code); return { ok: r.ok, data: JSON.stringify(r) }; };
  }

  window.ItachiCehLab = {
    netBinaryConvert,
    netSubnetCalc,
    netPortLookup,
    secPasswordAudit,
    secUrlInspect,
    secCehAdvisor,
    secCryptoHelper,
    netMacIpv6Inspect,
    secCodeAudit,
    version: 'V114',
    FOUNDATIONS,
    MODULES,
    QUIZ,
    toggleModuleDone,
    getStats,
    openCehLab
  };
})();
