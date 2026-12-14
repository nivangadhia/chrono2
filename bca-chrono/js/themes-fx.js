/* ==========================================================================
   BCA Chrono — Master Immersive Theme FX Engine (v78)
   - Full Light & Dark Mode reactivity across all 10 special themes
   - Apple iOS 26 Liquid Glass: Dynamic Light/Dark Snell refraction + sliding
     magnifying droplet tabbar (floating functional chrome only!)
   - Google Pixel Android 16: Home-only At a Glance widget, concise Rail labels,
     Material 3 Ink Ripples
   - GPU-Optimized Holiday Extravaganzas (30fps scaled canvases, on-demand click
     bursts, Light/Dark adaptive palettes) + Hacker HUD + VS Code IDE Chrome
   ========================================================================== */
(function initMasterThemesFX() {
  'use strict';

  const REDUCED_MOTION_MQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeKey = null;
  let activeTheme = null;
  let activeMode = null;
  let bgRaf = null;
  let fxRaf = null;
  let bgCanvas = null;
  let fxCanvas = null;
  let fxCtx = null;
  let sceneEl = null;
  let topChromeEl = null;
  let workspaceBannerEl = null;
  let bottomChromeEl = null;
  let lgEngine = null;
  let lgTabController = null;
  let lgSyncTimer = null;
  let hudInterval = null;
  let resizeHandler = null;
  let clickParticles = [];

  function currentRoute() {
    return (location.hash || '#/today').replace(/^#\/?/, '').split(/[/?]/)[0] || 'today';
  }

  /* ------------------------------------------------------------------------
     1. Pixel Font Loader & Hacker SVG Pixelation Filter
     ------------------------------------------------------------------------ */
  function ensurePixelFonts() {
    if (document.getElementById('chrono-pixel-fonts')) return;
    const link = document.createElement('link');
    link.id = 'chrono-pixel-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
    document.head.appendChild(link);
  }

  function ensureHackerFilter() {
    if (document.getElementById('chrono-hacker-svg-defs')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'chrono-hacker-svg-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    svg.innerHTML = `
      <defs>
        <filter id="chrono-pixelate" x="-10%" y="-10%" width="120%" height="120%">
          <feFlood x="1" y="1" height="1" width="1"/>
          <feComposite width="3" height="3"/>
          <feTile result="a"/>
          <feComposite in="SourceGraphic" in2="a" operator="in"/>
          <feMorphology operator="dilate" radius="1"/>
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     2. Live Clock & Countdown Helpers
     ------------------------------------------------------------------------ */
  function formatClockShort() {
    const d = new Date();
    const h = d.getHours() % 12 || 12;
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  function getLiveBellSummary() {
    const cd = document.getElementById('sidebar-countdown');
    const ph = document.getElementById('sidebar-phase');
    const tt = document.getElementById('sidebar-title');
    const timeStr = cd && cd.textContent.trim() ? cd.textContent.trim() : formatClockShort();
    const phaseStr = ph && ph.textContent.trim() ? ph.textContent.trim() : 'Live Schedule';
    const titleStr = tt && tt.textContent.trim() ? tt.textContent.trim() : 'Bergen County Academies';
    return { timeStr, phaseStr, titleStr };
  }

  function getNewYearCountdown() {
    const now = new Date();
    const nextJan1 = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
    const diff = Math.max(0, Math.floor((nextJan1 - now) / 1000));
    const days = Math.floor(diff / 86400);
    const hrs = String(Math.floor((diff % 86400) / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return `${days}D ${hrs}:${mins}:${secs} TO ${now.getFullYear() + 1}`;
  }

  /* ------------------------------------------------------------------------
     3. Top, Workspace & Bottom Chrome Builders (NO Fake Phone Status Bars!)
     ------------------------------------------------------------------------ */
  function buildTopChrome(theme) {
    if (theme === 'christmas') {
      const colors = ['#ff3b30', '#ffd166', '#30d158', '#64d2ff'];
      const bulbs = Array.from({ length: 24 }, (_, i) => {
        const x = 30 + i * 60;
        const c = colors[i % colors.length];
        const cls = `b${(i % 4) + 1}`;
        return `
          <path d="M${x - 30},2 Q${x},18 ${x + 30},2" stroke="#1e5628" stroke-width="2.4" fill="none"/>
          <rect x="${x - 3}" y="8" width="6" height="5" rx="1" fill="#9ca3af"/>
          <ellipse cx="${x}" cy="20" rx="5.5" ry="8" fill="${c}" class="xmas-bulb ${cls}"/>
        `;
      }).join('');
      return `<svg class="xmas-lights-bar" viewBox="0 0 1440 36" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${bulbs}</svg>`;
    }

    if (theme === 'new-year') {
      return `
        <div class="nye-marquee-bar" aria-hidden="true">
          <span>★</span>
          <span>TIMES SQUARE MIDNIGHT GALA</span>
          <span>✦</span>
          <span id="nye-live-countdown">${getNewYearCountdown()}</span>
          <span>✦</span>
          <span>TAP ANYWHERE FOR FIREWORKS</span>
          <span>★</span>
        </div>
      `;
    }

    if (theme === 'diwali') {
      const loops = Array.from({ length: 18 }, (_, i) => {
        const x = i * 80;
        return `
          <path d="M${x},0 Q${x + 40},34 ${x + 80},0" fill="rgba(255,159,28,0.25)" stroke="#ffd166" stroke-width="2.2"/>
          <circle cx="${x + 40}" cy="22" r="6.5" fill="#ff9f1c"/>
          <circle cx="${x + 40}" cy="22" r="3" fill="#fff3b0"/>
          <polygon points="${x + 80},0 ${x + 74},17 ${x + 86},17" fill="#2ec4b6"/>
        `;
      }).join('');
      return `<svg class="diwali-toran-bar" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">${loops}</svg>`;
    }

    if (theme === 'halloween') {
      return `
        <div class="spooky-top-bar" aria-hidden="true">
          <svg viewBox="0 0 1440 34" preserveAspectRatio="none" style="width:100%;height:34px;display:block">
            <path d="M0,0 L1440,0 L1440,10 Q1410,32 1380,12 T1320,16 T1250,10 T1180,28 T1110,10 T1030,22 T950,10 T870,30 T790,10 T710,20 T630,10 T550,28 T470,10 T390,22 T310,10 T230,30 T150,10 T70,22 T0,12 Z" fill="#70e000" opacity="0.88"/>
          </svg>
          <svg viewBox="0 0 60 94" style="position:fixed;top:0;right:26px;width:54px;height:86px" class="spooky-spider">
            <line x1="30" y1="-25" x2="30" y2="48" stroke="rgba(160,160,180,0.65)" stroke-width="1.2"/>
            <circle cx="30" cy="52" r="8.5" fill="#140c1c" stroke="#ff6b1a" stroke-width="1.6"/>
            <circle cx="27" cy="50" r="2" fill="#ff6b1a"/><circle cx="33" cy="50" r="2" fill="#ff6b1a"/>
            <path d="M22,50 Q10,42 8,52 M22,54 Q8,54 6,62 M38,50 Q50,42 52,52 M38,54 Q52,54 54,62" stroke="#ff6b1a" stroke-width="1.6" fill="none"/>
          </svg>
        </div>
      `;
    }

    if (theme === 'thanksgiving') {
      const garland = Array.from({ length: 20 }, (_, i) => {
        const x = 36 + i * 72;
        const c = ['#d97706', '#c2410c', '#f59e0b', '#9a3412'][i % 4];
        return `
          <path d="M${x - 36},2 Q${x},22 ${x + 36},2" stroke="#78350f" stroke-width="2.2" fill="none"/>
          <circle cx="${x}" cy="16" r="7" fill="${c}"/>
          <circle cx="${x + 5}" cy="19" r="4" fill="#fef3c7" opacity="0.55"/>
        `;
      }).join('');
      return `<svg class="autumn-garland-bar" viewBox="0 0 1440 34" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${garland}</svg>`;
    }

    if (theme === 'hacker') {
      return `
        <div class="hacker-hud-bar" aria-hidden="true">
          <span>[ROOT@BCA-MAINFRAME:~]# UPLINK_ESTABLISHED // AES-256-GCM</span>
          <span id="hacker-hud-telemetry">PKT_STREAM: 0x9F4A2C // LATENCY: 1.4ms // FIREWALL: BYPASSED</span>
        </div>
      `;
    }

    if (theme === 'code') {
      const tabs = [
        { route: 'today', file: 'today.tsx', ext: 'TSX', cls: 'vscode-ext-ts' },
        { route: 'week', file: 'week.tsx', ext: 'TSX', cls: 'vscode-ext-ts' },
        { route: 'planner', file: 'planner.ts', ext: 'TS', cls: 'vscode-ext-ts' },
        { route: 'faculty', file: 'absences.py', ext: 'PY', cls: 'vscode-ext-py' },
        { route: 'bus', file: 'buses.json', ext: '{}', cls: 'vscode-ext-json' },
        { route: 'month', file: 'calendar.tsx', ext: 'TSX', cls: 'vscode-ext-ts' }
      ];
      const cur = currentRoute();
      return `
        <div class="vscode-tabbar" role="tablist" aria-label="Code editor tabs">
          ${tabs.map(t => `
            <button type="button" class="vscode-tab${cur === t.route ? ' is-active' : ''}" data-vscode-route="${t.route}">
              <span class="${t.cls}">${t.ext}</span>
              <span>${t.file}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    return '';
  }

  function buildWorkspaceBanner(theme) {
    if (theme !== 'pixel') return '';
    const d = new Date();
    const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const { timeStr, titleStr } = getLiveBellSummary();
    return `
      <div class="pixel-at-a-glance" aria-label="Pixel At a Glance">
        <div class="pixel-glance-left">
          <div class="pixel-glance-date">${dateStr}</div>
          <div class="pixel-glance-sub" id="pixel-glance-sub">${titleStr} · ${timeStr}</div>
        </div>
        <button class="pixel-g-pill" type="button" data-action="open-search" aria-label="Search Chrono">
          <span class="pixel-g-logo">G</span>
          <span>Search Chrono</span>
          <span class="pixel-g-icons" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4"/></svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="12" cy="12" r="3"/></svg>
          </span>
        </button>
      </div>
    `;
  }

  function syncWorkspaceBannerVisibility() {
    if (!workspaceBannerEl) return;
    // Pixel "At a Glance" only belongs on the Today (home) view, not Week/Planner/Faculty/Bus!
    workspaceBannerEl.hidden = currentRoute() !== 'today';
  }

  function buildBottomChrome(theme) {
    if (theme === 'code') {
      return `
        <div class="vscode-statusbar" aria-hidden="true">
          <span>⎇ main* · 0 errors, 0 warnings · Firestore: teacherabsence-1</span>
          <span>Ln 42, Col 16 · Spaces: 2 · UTF-8 · TypeScript JSX</span>
        </div>
      `;
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     4. Rich Illustrated Holiday & Cyber Backdrop Scenes
     ------------------------------------------------------------------------ */
  function buildSceneHTML(theme, mode) {
    const isLight = mode === 'light';
    if (theme === 'christmas') {
      const snow1 = isLight ? 'rgba(186,220,248,0.45)' : 'rgba(219,238,255,0.26)';
      const snow2 = isLight ? 'rgba(216,236,252,0.72)' : 'rgba(242,250,255,0.44)';
      return `
        <svg viewBox="0 0 120 120" style="position:fixed;top:44px;right:18px;width:96px;height:96px;opacity:0.92;pointer-events:none" aria-hidden="true">
          <circle cx="60" cy="60" r="34" stroke="#15803d" stroke-width="18" fill="none" stroke-dasharray="14 4"/>
          <circle cx="60" cy="60" r="34" stroke="#166534" stroke-width="10" fill="none"/>
          <circle cx="60" cy="26" r="4" fill="#ff3b30"/><circle cx="88" cy="48" r="4" fill="#ffd166"/>
          <circle cx="84" cy="80" r="4" fill="#ff3b30"/><circle cx="36" cy="80" r="4" fill="#ffd166"/>
          <circle cx="32" cy="48" r="4" fill="#ff3b30"/>
          <path d="M60,92 L44,82 L48,98 Z M60,92 L76,82 L72,98 Z" fill="#e63946"/>
          <path d="M56,92 L48,114 L56,110 Z M64,92 L72,114 L64,110 Z" fill="#c81e2b"/>
          <circle cx="60" cy="92" r="5" fill="#ffd166"/>
        </svg>
        <svg class="theme-deco-bottom" viewBox="0 0 1440 240" preserveAspectRatio="none" style="height:215px" aria-hidden="true">
          <path d="M0,175 Q260,112 540,170 T1060,152 T1440,148 L1440,240 L0,240 Z" fill="${snow1}"/>
          <path d="M0,194 Q360,142 720,190 T1440,176 L1440,240 L0,240 Z" fill="${snow2}"/>
          <g transform="translate(230, 34)">
            <rect x="48" y="138" width="18" height="26" fill="#5c3a21"/>
            <polygon points="57,18 10,140 104,140" fill="#14532d"/>
            <polygon points="57,6 18,104 96,104" fill="#166534"/>
            <polygon points="57,-4 28,68 86,68" fill="#15803d"/>
            <polygon points="57,-18 61,-7 73,-7 63,0 67,11 57,4 47,11 51,0 41,-7 53,-7" fill="#ffd166"/>
            <circle cx="46" cy="52" r="4.5" fill="#e63946"/><circle cx="68" cy="60" r="4.5" fill="#ffd166"/>
            <circle cx="36" cy="92" r="5" fill="#38bdf8"/><circle cx="75" cy="94" r="5" fill="#e63946"/>
            <circle cx="55" cy="122" r="5" fill="#ffd166"/><circle cx="84" cy="128" r="4.5" fill="#f472b6"/>
            <rect x="12" y="146" width="24" height="20" rx="2" fill="#e63946"/><rect x="22" y="146" width="4" height="20" fill="#ffd166"/>
            <rect x="82" y="148" width="22" height="18" rx="2" fill="#2563eb"/><rect x="91" y="148" width="4" height="18" fill="#f8fafc"/>
          </g>
          <g transform="translate(1245, 64)">
            <circle cx="52" cy="118" r="36" fill="#f0f7ff" stroke="rgba(148,184,216,0.45)" stroke-width="1.5"/>
            <circle cx="52" cy="72" r="25" fill="#f8fbff" stroke="rgba(148,184,216,0.45)" stroke-width="1.5"/>
            <circle cx="52" cy="36" r="17" fill="#ffffff" stroke="rgba(148,184,216,0.45)" stroke-width="1.5"/>
            <rect x="34" y="47" width="36" height="7" rx="3.5" fill="#e63946"/>
            <rect x="58" y="51" width="8" height="24" rx="3.5" fill="#e63946"/>
            <rect x="33" y="17" width="38" height="5" rx="2" fill="#18221e"/>
            <rect x="40" y="0" width="24" height="18" rx="2" fill="#18221e"/>
            <rect x="40" y="13" width="24" height="3.5" fill="#ffd166"/>
            <circle cx="46" cy="32" r="2.2" fill="#111"/><circle cx="58" cy="32" r="2.2" fill="#111"/>
            <polygon points="52,35 70,39 52,42" fill="#ff7b29"/>
            <circle cx="52" cy="67" r="2.5" fill="#111"/><circle cx="52" cy="80" r="2.5" fill="#111"/>
            <path d="M28,68 L2,48 M76,68 L104,46" stroke="#6b4423" stroke-width="3.5" stroke-linecap="round"/>
          </g>
        </svg>
      `;
    }

    if (theme === 'diwali') {
      return `
        <svg viewBox="0 0 90 150" style="position:fixed;top:40px;right:24px;width:76px;height:128px;opacity:0.9;pointer-events:none" class="kandil-lantern" aria-hidden="true">
          <line x1="45" y1="0" x2="45" y2="24" stroke="#f59e0b" stroke-width="2"/>
          <polygon points="45,22 76,52 45,88 14,52" fill="rgba(255,159,28,0.88)" stroke="#d97706" stroke-width="2.2"/>
          <polygon points="45,32 64,52 45,76 26,52" fill="#fff3b0" opacity="0.75"/>
          <line x1="33" y1="76" x2="30" y2="126" stroke="#ec4899" stroke-width="3"/>
          <line x1="45" y1="88" x2="45" y2="136" stroke="#f59e0b" stroke-width="3"/>
          <line x1="57" y1="76" x2="60" y2="126" stroke="#2ec4b6" stroke-width="3"/>
        </svg>
        <svg class="diwali-rangoli-bg" viewBox="0 0 300 300" fill="none" aria-hidden="true">
          <g transform="translate(150,150)" stroke="${isLight ? '#d97706' : '#ffd166'}" stroke-width="1.6">
            <circle r="138" stroke-dasharray="6 6"/><circle r="112"/><circle r="82"/><circle r="46"/>
            ${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30})"><path d="M0,-46 Q20,-82 0,-136 Q-20,-82 0,-46 Z" fill="rgba(255,159,28,0.22)"/></g>`).join('')}
            ${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><circle cx="0" cy="-96" r="8" fill="rgba(236,72,153,0.38)"/></g>`).join('')}
          </g>
        </svg>
        <svg class="theme-deco-bottom" viewBox="0 0 1440 165" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <defs>
            <radialGradient id="diyaAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffd166" stop-opacity="0.72"/>
              <stop offset="100%" stop-color="#ff9f1c" stop-opacity="0"/>
            </radialGradient>
          </defs>
          ${Array.from({ length: 9 }, (_, i) => 110 + i * 155).map(x => `
            <g transform="translate(${x}, 95)">
              <circle cx="0" cy="-10" r="54" fill="url(#diyaAura)"/>
              <path d="M0,-38 C13,-18 13,-2 0,7 C-13,-2 -13,-18 0,-38 Z" fill="#f59e0b" class="diya-flame"/>
              <path d="M0,-26 C6,-13 6,-2 0,3 C-6,-2 -6,-13 0,-26 Z" fill="#fffbeb"/>
              <path d="M-34,12 Q0,46 34,12 Q0,23 -34,12 Z" fill="#b45309" stroke="#f59e0b" stroke-width="2"/>
            </g>
          `).join('')}
        </svg>
      `;
    }

    if (theme === 'halloween') {
      const hill = isLight ? 'rgba(88,28,135,0.22)' : 'rgba(18,7,28,0.92)';
      return `
        <svg viewBox="0 0 220 220" style="position:fixed;top:48px;right:4%;width:170px;height:170px;pointer-events:none;opacity:${isLight ? 0.5 : 0.8}" aria-hidden="true">
          <circle cx="110" cy="110" r="96" fill="rgba(255,107,26,0.2)"/>
          <circle cx="110" cy="110" r="66" fill="rgba(255,158,68,0.52)"/>
        </svg>
        <svg class="theme-deco-bottom" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,152 Q360,118 720,148 T1440,138 L1440,190 L0,190 Z" fill="${hill}"/>
          ${Array.from({ length: 34 }, (_, i) => `<rect x="${i * 44}" y="120" width="4" height="52" fill="rgba(126,74,178,0.42)"/>`).join('')}
          <rect x="0" y="135" width="1440" height="3" fill="rgba(126,74,178,0.42)"/>
          ${[{ x: 245, s: 0.92 }, { x: 350, s: 0.7 }, { x: 1250, s: 1.05 }].map(p => `
            <g transform="translate(${p.x}, ${182 - 86 * p.s}) scale(${p.s})">
              <rect x="44" y="0" width="12" height="18" rx="3" fill="#2d6a4f"/>
              <ellipse cx="50" cy="48" rx="46" ry="35" fill="#ff6b1a"/>
              <polygon points="28,42 39,29 44,44" fill="#fff3b0"/>
              <polygon points="72,42 61,29 56,44" fill="#fff3b0"/>
              <polygon points="50,43 45,51 55,51" fill="#fff3b0"/>
              <path d="M24,57 Q50,78 76,57 L68,65 L60,57 L50,67 L40,57 L32,65 Z" fill="#fff3b0"/>
            </g>
          `).join('')}
        </svg>
      `;
    }

    if (theme === 'thanksgiving') {
      return `
        <svg class="theme-deco-bottom" viewBox="0 0 1440 180" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <path d="M0,148 Q380,115 760,146 T1440,136 L1440,180 L0,180 Z" fill="rgba(180,83,9,0.28)"/>
          <g transform="translate(240, 88)">
            <rect x="44" y="4" width="10" height="16" rx="3" fill="#451a03"/>
            <ellipse cx="49" cy="48" rx="45" ry="32" fill="#d97706"/>
            <ellipse cx="105" cy="55" rx="32" ry="24" fill="#c2410c"/>
            <ellipse cx="152" cy="60" rx="22" ry="18" fill="#f59e0b"/>
          </g>
          <g transform="translate(1240, 102)">
            <ellipse cx="55" cy="52" rx="48" ry="16" fill="#fde68a"/>
            <ellipse cx="55" cy="49" rx="40" ry="12" fill="#b45309"/>
            <circle cx="55" cy="47" r="8" fill="#fffbeb"/>
          </g>
        </svg>
      `;
    }

    if (theme === 'new-year') {
      return `
        <svg viewBox="0 0 120 130" style="position:fixed;top:36px;right:5%;width:94px;height:104px;pointer-events:none;opacity:0.9" aria-hidden="true">
          <line x1="60" y1="0" x2="60" y2="34" stroke="#d4a017" stroke-width="2"/>
          <circle cx="60" cy="72" r="38" fill="${isLight ? '#fef3c7' : '#1e293b'}" stroke="#d4a017" stroke-width="2"/>
          <ellipse cx="60" cy="72" rx="38" ry="14" stroke="rgba(212,160,23,0.6)" stroke-width="1.2" fill="none"/>
          <ellipse cx="60" cy="72" rx="16" ry="38" stroke="rgba(212,160,23,0.6)" stroke-width="1.2" fill="none"/>
        </svg>
        <svg class="theme-deco-bottom" viewBox="0 0 1440 165" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,165 L0,118 L48,118 L48,82 L98,82 L98,128 L152,128 L152,64 L212,64 L212,115 L292,115 L292,90 L355,90 L355,132 L465,132 L465,98 L525,98 L525,138 L915,138 L915,92 L985,92 L985,126 L1058,126 L1058,58 L1122,58 L1122,112 L1200,112 L1200,80 L1268,80 L1268,120 L1352,120 L1352,88 L1440,88 L1440,165 Z" fill="${isLight ? 'rgba(180,83,9,0.16)' : 'rgba(245,208,97,0.2)'}"/>
        </svg>
      `;
    }

    if (theme === 'hacker') {
      return `<div class="hacker-radar" aria-hidden="true"></div>`;
    }

    return '';
  }

  /* ------------------------------------------------------------------------
     5. Optimized 30fps Scaled Canvas Engine (Light + Dark Adaptive)
     ------------------------------------------------------------------------ */
  const BG_SCALE = 0.75;
  const FRAME_MS = 33;

  function stopCanvases() {
    if (bgRaf) { cancelAnimationFrame(bgRaf); bgRaf = null; }
    if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
    if (resizeHandler) { window.removeEventListener('resize', resizeHandler); resizeHandler = null; }
    if (bgCanvas) { bgCanvas.remove(); bgCanvas = null; }
    if (fxCanvas) { fxCanvas.remove(); fxCanvas = null; }
    fxCtx = null;
    clickParticles = [];
  }

  function runClickFXLoop() {
    if (!fxCanvas || !fxCtx) { fxRaf = null; return; }
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if (!clickParticles.length) { fxRaf = null; return; }
    for (let i = clickParticles.length - 1; i >= 0; i -= 1) {
      const p = clickParticles[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.alpha -= p.decay; p.rot += p.vrot;
      if (p.alpha <= 0) { clickParticles.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.alpha);
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      if (p.glyph) {
        fxCtx.font = `${p.size}px ui-monospace, sans-serif`;
        fxCtx.fillStyle = p.color;
        fxCtx.fillText(p.glyph, -p.size / 2, p.size / 2);
      } else {
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }
    if (clickParticles.length) {
      fxRaf = requestAnimationFrame(runClickFXLoop);
    } else {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      fxRaf = null;
    }
  }

  function startCanvases(theme, mode) {
    stopCanvases();
    const animatedThemes = new Set(['christmas', 'new-year', 'diwali', 'halloween', 'thanksgiving', 'hacker']);
    if (!animatedThemes.has(theme) || REDUCED_MOTION_MQ.matches) return;
    const isLight = mode === 'light';

    bgCanvas = document.createElement('canvas');
    bgCanvas.className = 'chrono-theme-canvas';
    document.body.appendChild(bgCanvas);
    const ctx = bgCanvas.getContext('2d');

    fxCanvas = document.createElement('canvas');
    fxCanvas.className = 'chrono-theme-fx-canvas';
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext('2d');

    resizeHandler = function resize() {
      const w = window.innerWidth, h = window.innerHeight;
      if (bgCanvas) {
        bgCanvas.width = Math.max(1, Math.round(w * BG_SCALE));
        bgCanvas.height = Math.max(1, Math.round(h * BG_SCALE));
      }
      if (fxCanvas) { fxCanvas.width = w; fxCanvas.height = h; }
    };
    resizeHandler();
    window.addEventListener('resize', resizeHandler);

    let lastBg = 0;

    if (theme === 'hacker') {
      const fs = 13;
      let cols = Math.floor(bgCanvas.width / fs);
      let drops = Array.from({ length: cols }, () => Math.random() * -35);
      const glyphs = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF';
      const fadeBg = isLight ? 'rgba(234, 245, 236, 0.22)' : 'rgba(1, 6, 2, 0.16)';
      const mainCol = isLight ? 'rgba(4, 120, 44, 0.48)' : '#00ff66';
      const headCol = isLight ? '#043312' : '#eafff0';
      function drawMatrix(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawMatrix);
        if (document.hidden || now - lastBg < 44) return;
        lastBg = now;
        const need = Math.floor(bgCanvas.width / fs);
        if (need !== cols) { cols = need; drops = Array.from({ length: cols }, () => Math.random() * -25); }
        ctx.fillStyle = fadeBg;
        ctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.font = `bold ${fs}px ui-monospace, Consolas, monospace`;
        for (let i = 0; i < drops.length; i += 1) {
          const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
          ctx.fillStyle = Math.random() > 0.86 ? headCol : mainCol;
          ctx.fillText(ch, i * fs, drops[i] * fs);
          if (drops[i] * fs > bgCanvas.height && Math.random() > 0.97) drops[i] = 0;
          drops[i] += 1;
        }
      }
      for (let w = 0; w < 18; w += 1) {
        drops = drops.map(d => d + 1.4);
        ctx.fillStyle = fadeBg;
        ctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.font = `bold ${fs}px ui-monospace, Consolas, monospace`;
        ctx.fillStyle = mainCol;
        for (let i = 0; i < drops.length; i += 1) ctx.fillText(glyphs[(i + w) % glyphs.length], i * fs, drops[i] * fs);
      }
      bgRaf = requestAnimationFrame(drawMatrix);
      return;
    }

    if (theme === 'christmas') {
      const flakes = Array.from({ length: 85 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        r: 1.4 + Math.random() * 3.4, vy: 1.1 + Math.random() * 2.4, vx: (Math.random() - 0.35) * 1.0, p: Math.random() * Math.PI * 2
      }));
      const flakeColor = isLight ? 'rgba(96, 165, 250, 0.55)' : 'rgba(235, 246, 255, 0.82)';
      function drawBlizzard(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawBlizzard);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.fillStyle = flakeColor;
        ctx.beginPath();
        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          f.p += 0.04; f.y += f.vy; f.x += f.vx + Math.sin(f.p) * 0.7;
          if (f.y > bgCanvas.height + 8) { f.y = -8; f.x = Math.random() * bgCanvas.width; }
          if (f.x > bgCanvas.width + 8) f.x = -8;
          if (f.x < -8) f.x = bgCanvas.width + 8;
          ctx.moveTo(f.x + f.r, f.y);
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      bgRaf = requestAnimationFrame(drawBlizzard);
      return;
    }

    if (theme === 'new-year') {
      const rockets = [];
      const sparks = [];
      const bubbles = Array.from({ length: 28 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height, r: 1.6 + Math.random() * 3.2, vy: -(0.7 + Math.random() * 1.3)
      }));
      const palette = isLight ? ['#b45309', '#d97706', '#e11d48', '#2563eb', '#9333ea'] : ['#f5d061', '#fde68a', '#ffffff', '#fb7185', '#38bdf8', '#c084fc'];
      let nextRocket = 0;
      function explode(x, y) {
        const col = palette[Math.floor(Math.random() * palette.length)];
        for (let i = 0; i < 36; i += 1) {
          const a = (Math.PI * 2 * i) / 36;
          const spd = (i % 2 === 0 ? 4.4 : 2.5) + Math.random() * 1.8;
          sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, alpha: 1, color: col, r: 1.8 + Math.random() * 1.4 });
        }
      }
      explode(bgCanvas.width * 0.28, bgCanvas.height * 0.24);
      explode(bgCanvas.width * 0.74, bgCanvas.height * 0.2);

      function drawNYE(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawNYE);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        if (isLight) {
          ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        } else {
          ctx.fillStyle = 'rgba(7, 9, 20, 0.28)';
          ctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        }
        ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.28)' : 'rgba(245, 208, 97, 0.36)';
        ctx.beginPath();
        for (let i = 0; i < bubbles.length; i += 1) {
          const b = bubbles[i];
          b.y += b.vy;
          if (b.y < -8) { b.y = bgCanvas.height + 8; b.x = Math.random() * bgCanvas.width; }
          ctx.moveTo(b.x + b.r, b.y);
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        }
        ctx.stroke();

        if (now > nextRocket && rockets.length < 3) {
          rockets.push({ x: bgCanvas.width * (0.14 + Math.random() * 0.74), y: bgCanvas.height, vy: -(10 + Math.random() * 4), targetY: bgCanvas.height * (0.12 + Math.random() * 0.34) });
          nextRocket = now + 800 + Math.random() * 900;
        }
        for (let i = rockets.length - 1; i >= 0; i -= 1) {
          const r = rockets[i]; r.y += r.vy;
          ctx.fillStyle = isLight ? '#b45309' : '#fde68a';
          ctx.fillRect(r.x - 1.5, r.y - 3, 3, 6);
          if (r.y <= r.targetY) { explode(r.x, r.y); rockets.splice(i, 1); }
        }
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.x += s.vx; s.y += s.vy; s.vy += 0.09; s.vx *= 0.975; s.alpha -= 0.024;
          if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.alpha; ctx.fillStyle = s.color;
          ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawNYE);
      return;
    }

    if (theme === 'diwali') {
      const sparks = [];
      const floaters = Array.from({ length: 42 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height, r: 1.5 + Math.random() * 3.2,
        vy: -(0.6 + Math.random() * 1.4), p: Math.random() * Math.PI * 2,
        c: Math.random() > 0.35 ? (isLight ? '#d97706' : '#ffd166') : '#ea580c'
      }));
      let nextPhuljhari = 0;
      function drawDiwali(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawDiwali);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        for (let i = 0; i < floaters.length; i += 1) {
          const e = floaters[i];
          e.p += 0.04; e.y += e.vy; e.x += Math.sin(e.p) * 0.6;
          if (e.y < -10) { e.y = bgCanvas.height + 10; e.x = Math.random() * bgCanvas.width; }
          ctx.globalAlpha = 0.5 + Math.sin(e.p * 2) * 0.25;
          ctx.fillStyle = e.c;
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
        }
        if (now > nextPhuljhari && sparks.length < 70) {
          const sx = bgCanvas.width * (0.18 + Math.random() * 0.68);
          const sy = bgCanvas.height * (0.16 + Math.random() * 0.45);
          for (let k = 0; k < 24; k += 1) {
            const a = Math.random() * Math.PI * 2;
            const sp = 2 + Math.random() * 4.6;
            sparks.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, alpha: 1 });
          }
          nextPhuljhari = now + 950 + Math.random() * 900;
        }
        ctx.strokeStyle = isLight ? '#d97706' : '#fff3b0';
        ctx.lineWidth = 1.6;
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.alpha -= 0.036;
          if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.alpha;
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawDiwali);
      return;
    }

    if (theme === 'halloween') {
      const bats = Array.from({ length: 12 }, () => ({
        x: Math.random() * bgCanvas.width, y: 30 + Math.random() * (bgCanvas.height * 0.6),
        vx: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.6), w: Math.random() * Math.PI * 2, s: 0.65 + Math.random() * 0.55
      }));
      const ghosts = Array.from({ length: 4 }, () => ({
        x: Math.random() * bgCanvas.width, y: 90 + Math.random() * (bgCanvas.height * 0.52),
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.55), p: Math.random() * Math.PI * 2
      }));
      function drawSpooky(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawSpooky);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        for (let i = 0; i < ghosts.length; i += 1) {
          const g = ghosts[i];
          g.p += 0.04; g.x += g.vx;
          const gy = g.y + Math.sin(g.p) * 12;
          if (g.x > bgCanvas.width + 40) g.x = -40;
          if (g.x < -40) g.x = bgCanvas.width + 40;
          ctx.save(); ctx.translate(g.x, gy);
          ctx.fillStyle = isLight ? 'rgba(107, 33, 168, 0.16)' : 'rgba(238, 228, 255, 0.18)';
          ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0);
          ctx.lineTo(15, 20); ctx.lineTo(7, 15); ctx.lineTo(0, 20); ctx.lineTo(-7, 15); ctx.lineTo(-15, 20);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(234, 88, 12, 0.72)';
          ctx.beginPath(); ctx.arc(-5, -2, 2.2, 0, 7); ctx.arc(5, -2, 2.2, 0, 7); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = isLight ? 'rgba(88, 28, 135, 0.34)' : 'rgba(255, 138, 71, 0.44)';
        for (let i = 0; i < bats.length; i += 1) {
          const b = bats[i];
          b.w += 0.24; b.x += b.vx; b.y += Math.sin(b.w * 0.5) * 0.8;
          if (b.x > bgCanvas.width + 32) b.x = -32;
          if (b.x < -32) b.x = bgCanvas.width + 32;
          const flap = Math.sin(b.w) * 6;
          ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.s, b.s);
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-10, -10 + flap, -19, flap);
          ctx.quadraticCurveTo(-8, 3, 0, 5);
          ctx.quadraticCurveTo(8, 3, 19, flap);
          ctx.quadraticCurveTo(10, -10 + flap, 0, 0);
          ctx.fill(); ctx.restore();
        }
      }
      bgRaf = requestAnimationFrame(drawSpooky);
      return;
    }

    if (theme === 'thanksgiving') {
      const palette = ['#ea580c', '#d97706', '#f59e0b', '#dc2626', '#b45309'];
      const leaves = Array.from({ length: 32 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        vy: 1.1 + Math.random() * 1.7, vx: -0.2 + Math.random() * 1.2,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.06,
        s: 7 + Math.random() * 7, c: palette[Math.floor(Math.random() * palette.length)]
      }));
      function drawMaple(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawMaple);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.globalAlpha = isLight ? 0.65 : 0.74;
        for (let i = 0; i < leaves.length; i += 1) {
          const l = leaves[i];
          l.y += l.vy; l.x += l.vx + Math.sin(l.rot) * 0.8; l.rot += l.vrot;
          if (l.y > bgCanvas.height + 18) { l.y = -18; l.x = Math.random() * bgCanvas.width; }
          if (l.x > bgCanvas.width + 18) l.x = -18;
          ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.rot); ctx.fillStyle = l.c;
          ctx.beginPath();
          ctx.moveTo(0, -l.s); ctx.lineTo(l.s * 0.35, -l.s * 0.3); ctx.lineTo(l.s, -l.s * 0.2);
          ctx.lineTo(l.s * 0.45, l.s * 0.25); ctx.lineTo(l.s * 0.6, l.s * 0.85); ctx.lineTo(0, l.s * 0.45);
          ctx.lineTo(-l.s * 0.6, l.s * 0.85); ctx.lineTo(-l.s * 0.45, l.s * 0.25); ctx.lineTo(-l.s, -l.s * 0.2);
          ctx.lineTo(-l.s * 0.35, -l.s * 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawMaple);
    }
  }

  /* ------------------------------------------------------------------------
     6. Real window.LiquidGlass Physics Integration (Light & Dark Adaptive!)
     ------------------------------------------------------------------------ */
  function destroyLiquidGlass() {
    clearTimeout(lgSyncTimer);
    lgTabController = null;
    if (lgEngine) {
      try { lgEngine.destroy(); } catch (_) {}
      lgEngine = null;
    }
    const tabbar = document.getElementById('mobile-tab-bar');
    if (tabbar) delete tabbar.dataset.lgWired;
  }

  function syncLiquidGlassElements() {
    if (activeTheme !== 'liquid-glass' || !window.LiquidGlass) return;
    const tone = activeMode === 'light' ? 'light' : 'dark';
    const isDark = tone === 'dark';

    if (!lgEngine) {
      try {
        lgEngine = window.LiquidGlass.create({
          engine: 'dom',
          params: {
            ior: 1.52,
            refr: 1.48,
            frost: isDark ? 1.0 : 0.8,
            disp: 0.22,
            dispN: 10,
            rimI: isDark ? 1.0 : 0.96,
            glareI: isDark ? 0.88 : 0.78,
            fresnel: 0.64,
            sat: 1.45,
            bright: isDark ? 1.06 : 1.03,
            contact: isDark ? 0.85 : 1.15,
            shadowA: isDark ? 0.34 : 0.16,
            shadowR: 24,
            shadowY: 8,
            veil: isDark ? 0.08 : 0.12
          }
        });
      } catch (err) {
        console.warn('[LiquidGlass] fallback to CSS glass:', err);
        return;
      }
    }

    try {
      // Prune detached DOM nodes from previous views to keep filters clean & fast
      if (lgEngine.items && lgEngine.items.length) {
        const detached = lgEngine.items.filter(it => !document.body.contains(it.el)).map(it => it.el);
        if (detached.length) lgEngine.remove(detached);
      }

      const addGlass = (el, opts) => {
        if (!el || el.classList.contains('lg-glass')) return;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 20) return;
        lgEngine.add(el, opts);
      };

      // 1. Floating Chrome: Topbar & Sidebar (deep curved Snell bezel + visible chromatic edge)
      addGlass(document.querySelector('.topbar'), {
        role: 'navbar',
        surface: 'gradient',
        interactive: false,
        tone,
        bezel: 26,
        thickness: 44,
        refr: 1.52,
        frost: isDark ? 1.1 : 0.9,
        veil: isDark ? 0.08 : 0.12,
        disp: 0.24,
        dispN: 10,
        shadowA: isDark ? 0.34 : 0.16
      });

      addGlass(document.querySelector('.sidebar'), {
        role: 'sidebar',
        surface: 'gradient',
        interactive: false,
        tone,
        bezel: 28,
        thickness: 46,
        refr: 1.42,
        frost: isDark ? 1.8 : 1.4,
        veil: isDark ? 0.10 : 0.14,
        disp: 0.18,
        dispN: 9,
        shadowA: isDark ? 0.32 : 0.14
      });

      // 2. Mobile Floating Capsule Tab Bar (with real optical sliding lens droplet!)
      const tabbar = document.getElementById('mobile-tab-bar');
      if (tabbar && getComputedStyle(tabbar).display !== 'none') {
        const tabs = Array.from(tabbar.querySelectorAll('.mobile-tab'));
        const activeIdx = Math.max(0, tabs.findIndex(t => t.classList.contains('is-active')));
        if (!tabbar.dataset.lgWired) {
          tabbar.dataset.lgWired = '1';
          lgTabController = lgEngine.tabbar(tabbar, {
            items: '.mobile-tab',
            selected: activeIdx,
            glass: {
              surface: 'gradient',
              tone,
              bezel: 26,
              thickness: 44,
              refr: 1.55,
              frost: isDark ? 1.0 : 0.8,
              veil: isDark ? 0.08 : 0.12,
              disp: 0.24,
              dispN: 10,
              shadowA: isDark ? 0.38 : 0.18
            },
            onChange: (idx) => {
              const items = tabbar.querySelectorAll('.mobile-tab');
              const el = items[idx];
              if (!el) return;
              const href = el.getAttribute('href');
              if (href) window.location.hash = href;
              else el.click();
            }
          });
        } else if (lgTabController && lgTabController.sel !== activeIdx) {
          lgTabController.select(activeIdx, true);
        }
      }

      // 3. ALL Cards & Glass Containers (true Snell optical bevel + clear translucent glass)
      const cardSelectors = [
        '.now-card', '.rail-card', '.stat-card', '.faculty-panel', '.timeline-panel',
        '.week-grid-wrap', '.week-due-card', '.bus-list-panel', '.bus-detail',
        '.bus-status', '.faculty-source', '.planner-progress-card', '.planner-group',
        '.week-mobile-card', '.bus-mobile-starred-card', '.ios-cal-agenda', '.sidebar-timer'
      ].join(', ');
      document.querySelectorAll(cardSelectors).forEach((el) => {
        addGlass(el, {
          role: 'card',
          surface: 'gradient',
          interactive: false,
          tone,
          bezel: 24,
          thickness: 42,
          refr: 1.42,
          frost: isDark ? 1.6 : 1.3,
          veil: isDark ? 0.10 : 0.14,
          disp: 0.18,
          dispN: 9,
          rimI: 0.95,
          glareI: 0.78,
          shadowA: isDark ? 0.30 : 0.14,
          shadowR: 22,
          shadowY: 8
        });
      });

      // 4. ALL Buttons, Pill Tabs, Filter Chips, Segmented Controls, Search Input & Icon Buttons
      const pillSelectors = [
        '.btn', '.filter-chip', '.segmented', '.bus-tabs', '.search-field .input',
        '.topbar .icon-btn', '.sidebar-tools .icon-btn'
      ].join(', ');
      document.querySelectorAll(pillSelectors).forEach((el) => {
        const isPrimary = el.classList.contains('btn-primary');
        const isActiveChip = el.classList.contains('filter-chip') && el.classList.contains('is-active');
        const isInput = el.tagName === 'INPUT';
        addGlass(el, {
          role: 'button',
          surface: 'gradient',
          interactive: !isInput && !el.classList.contains('segmented') && !el.classList.contains('bus-tabs'),
          pressScale: 0.04,
          tone,
          bezel: 16,
          thickness: 34,
          refr: 1.58,
          frost: isInput ? 1.2 : 0.5,
          veil: isDark ? 0.06 : 0.10,
          disp: 0.28,
          dispN: 10,
          rimI: 1.0,
          glareI: 0.90,
          fresnel: 0.68,
          tint: isPrimary ? '#0a84ff' : isActiveChip ? '#0a84ff' : '#ffffff',
          tintA: isPrimary ? 0.55 : isActiveChip ? 0.28 : 0,
          shadowA: isPrimary ? 0.32 : isDark ? 0.24 : 0.12,
          shadowR: 16,
          shadowY: 5
        });
      });
    } catch (err) {
      console.warn('[LiquidGlass] sync warning:', err);
    }
  }

  /* ------------------------------------------------------------------------
     7. Theme-Specific Nav Labels (Code filenames & Concise Pixel Rail labels)
     ------------------------------------------------------------------------ */
  const CODE_NAV_MAP = {
    today: 'today.tsx', week: 'week.tsx', planner: 'planner.ts',
    month: 'calendar.tsx', faculty: 'absences.py', bus: 'buses.json',
    ai: 'studio.ts', import: 'import.ts'
  };
  const PIXEL_NAV_MAP = {
    faculty: 'Absences', bus: 'Buses'
  };

  function syncNavLabels(theme) {
    document.querySelectorAll('.primary-nav .nav-link[data-route]').forEach(link => {
      const labelEl = link.querySelector('.nav-label');
      if (!labelEl) return;
      if (!labelEl.dataset.origLabel) labelEl.dataset.origLabel = labelEl.textContent;
      if (theme === 'code') {
        labelEl.textContent = CODE_NAV_MAP[link.dataset.route] || labelEl.dataset.origLabel;
      } else if (theme === 'pixel') {
        labelEl.textContent = PIXEL_NAV_MAP[link.dataset.route] || labelEl.dataset.origLabel;
      } else {
        labelEl.textContent = labelEl.dataset.origLabel;
      }
    });
  }

  function spawnClickBurst(x, y, theme) {
    if (REDUCED_MOTION_MQ.matches || !fxCanvas || !fxCtx) return;
    const configs = {
      christmas: { glyphs: ['❄️', '✨', '🎄', '⭐'], colors: ['#ffffff', '#ffd166', '#e63946'], n: 12 },
      'new-year': { glyphs: null, colors: ['#f5d061', '#fde68a', '#e11d48', '#38bdf8', '#c084fc'], n: 26 },
      diwali: { glyphs: ['✨', '🪔'], colors: ['#ffd166', '#ff9f1c', '#ec4899'], n: 16 },
      halloween: { glyphs: ['🦇', '🎃', '👻', '✨'], colors: ['#ff6b1a', '#a855f7', '#70e000'], n: 12 },
      thanksgiving: { glyphs: ['🍁', '🍂', '✨'], colors: ['#ea580c', '#f59e0b', '#dc2626'], n: 12 },
      hacker: { glyphs: ['0', '1', '0xF', 'ｱ', 'ｶ'], colors: ['#00ff66', '#04782c'], n: 12 }
    };
    const cfg = configs[theme];
    if (!cfg) return;
    if (clickParticles.length > 48) clickParticles.splice(0, clickParticles.length - 48);
    for (let i = 0; i < cfg.n; i += 1) {
      const a = (Math.PI * 2 * i) / cfg.n + (Math.random() - 0.5) * 0.3;
      const sp = 2 + Math.random() * 4.8;
      clickParticles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, g: 0.14, alpha: 1,
        decay: 0.026 + Math.random() * 0.015, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 0.15,
        size: cfg.glyphs ? (13 + Math.random() * 6) : (2.2 + Math.random() * 2.2),
        color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
        glyph: cfg.glyphs ? cfg.glyphs[Math.floor(Math.random() * cfg.glyphs.length)] : null
      });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(runClickFXLoop);
  }

  document.addEventListener('pointerdown', e => {
    if (['christmas', 'new-year', 'diwali', 'halloween', 'thanksgiving', 'hacker'].includes(activeTheme)) {
      spawnClickBurst(e.clientX, e.clientY, activeTheme);
    }
    if (activeTheme === 'pixel' && !REDUCED_MOTION_MQ.matches) {
      const host = e.target.closest('button, a.nav-link, a.mobile-tab, .now-card, .rail-card, .planner-row, .week-mobile-card');
      if (host) {
        host.classList.add('m3-ripple-host');
        const rect = host.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const rip = document.createElement('span');
        rip.className = 'm3-ripple';
        rip.style.width = rip.style.height = `${size}px`;
        rip.style.left = `${e.clientX - rect.left - size / 2}px`;
        rip.style.top = `${e.clientY - rect.top - size / 2}px`;
        host.appendChild(rip);
        setTimeout(() => rip.remove(), 520);
      }
    }
  }, { passive: true });

  document.addEventListener('click', e => {
    const vsTab = e.target.closest('[data-vscode-route]');
    if (vsTab) window.location.hash = `#/${vsTab.dataset.vscodeRoute}`;
  });

  window.addEventListener('hashchange', () => {
    if (activeTheme === 'code' && topChromeEl) {
      topChromeEl.innerHTML = buildTopChrome('code');
    }
    if (activeTheme === 'pixel') {
      syncWorkspaceBannerVisibility();
    }
    if (activeTheme === 'liquid-glass') {
      clearTimeout(lgSyncTimer);
      lgSyncTimer = setTimeout(syncLiquidGlassElements, 100);
    }
  });

  /* ------------------------------------------------------------------------
     8. Master Theme Lifecycle Switcher (Reacts to BOTH Special Theme & Light/Dark!)
     ------------------------------------------------------------------------ */
  function startHudTicker(theme) {
    clearInterval(hudInterval);
    hudInterval = null;
    if (!['pixel', 'hacker', 'new-year'].includes(theme)) return;
    hudInterval = setInterval(() => {
      if (document.hidden) return;
      if (theme === 'pixel') {
        const sEl = document.getElementById('pixel-glance-sub');
        if (sEl) {
          const { timeStr, titleStr } = getLiveBellSummary();
          sEl.textContent = `${titleStr} · ${timeStr}`;
        }
      } else if (theme === 'hacker') {
        const hEl = document.getElementById('hacker-hud-telemetry');
        if (hEl) {
          const hex = '0x' + Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');
          const ms = (0.8 + Math.random() * 1.9).toFixed(1);
          hEl.textContent = `PKT_STREAM: ${hex} // LATENCY: ${ms}ms // FIREWALL: BYPASSED`;
        }
      } else if (theme === 'new-year') {
        const cEl = document.getElementById('nye-live-countdown');
        if (cEl) cEl.textContent = getNewYearCountdown();
      }
    }, 1000);
  }

  function applyMasterTheme() {
    const theme = document.documentElement.dataset.specialTheme || 'standard';
    const mode = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const key = `${theme}:${mode}`;
    if (key === activeKey) return;
    activeKey = key;
    activeTheme = theme;
    activeMode = mode;

    destroyLiquidGlass();
    stopCanvases();
    if (sceneEl) { sceneEl.remove(); sceneEl = null; }
    if (topChromeEl) { topChromeEl.remove(); topChromeEl = null; }
    if (workspaceBannerEl) { workspaceBannerEl.remove(); workspaceBannerEl = null; }
    if (bottomChromeEl) { bottomChromeEl.remove(); bottomChromeEl = null; }

    if (theme === 'pixel') ensurePixelFonts();
    if (theme === 'hacker') ensureHackerFilter();
    syncNavLabels(theme);

    const topHtml = buildTopChrome(theme);
    if (topHtml) {
      topChromeEl = document.createElement('div');
      topChromeEl.className = 'chrono-theme-top-chrome';
      topChromeEl.innerHTML = topHtml;
      const shell = document.getElementById('app-shell');
      if (shell && shell.parentNode) shell.parentNode.insertBefore(topChromeEl, shell);
      else document.body.prepend(topChromeEl);
    }

    const bannerHtml = buildWorkspaceBanner(theme);
    if (bannerHtml) {
      workspaceBannerEl = document.createElement('div');
      workspaceBannerEl.className = 'chrono-theme-workspace-banner';
      workspaceBannerEl.innerHTML = bannerHtml;
      const workspace = document.querySelector('.workspace');
      const topbar = workspace && workspace.querySelector('.topbar');
      if (workspace && topbar) workspace.insertBefore(workspaceBannerEl, topbar.nextSibling);
      else if (workspace) workspace.prepend(workspaceBannerEl);
      syncWorkspaceBannerVisibility();
    }

    const bottomHtml = buildBottomChrome(theme);
    if (bottomHtml) {
      bottomChromeEl = document.createElement('div');
      bottomChromeEl.className = 'chrono-theme-bottom-chrome';
      bottomChromeEl.innerHTML = bottomHtml;
      document.body.appendChild(bottomChromeEl);
    }

    const sceneHtml = buildSceneHTML(theme, mode);
    if (sceneHtml) {
      sceneEl = document.createElement('div');
      sceneEl.className = `chrono-theme-scene is-${theme}`;
      sceneEl.setAttribute('aria-hidden', 'true');
      sceneEl.innerHTML = sceneHtml;
      document.body.appendChild(sceneEl);
    }

    startCanvases(theme, mode);
    startHudTicker(theme);

    if (theme === 'liquid-glass') {
      lgSyncTimer = setTimeout(syncLiquidGlassElements, 80);
    }
  }

  const rootObs = new MutationObserver(() => applyMasterTheme());
  rootObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-special-theme', 'data-theme'] });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyMasterTheme);
  } else {
    applyMasterTheme();
  }
})();
