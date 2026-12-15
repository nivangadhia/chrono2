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
      const starSvg = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 1l1.9 4.6 5 .4-3.8 3.3 1.2 4.9L8 11.6 3.7 14.2l1.2-4.9L1.1 6l5-.4L8 1Z"/></svg>';
      const sparkSvg = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 1l1.6 5.4L15 8l-5.4 1.6L8 15l-1.6-5.4L1 8l5.4-1.6L8 1Z"/></svg>';
      return `
        <div class="nye-marquee-bar" aria-hidden="true">
          <span>${starSvg}</span>
          <span>TIMES SQUARE MIDNIGHT GALA</span>
          <span>${sparkSvg}</span>
          <span id="nye-live-countdown">${getNewYearCountdown()}</span>
          <span>${sparkSvg}</span>
          <span>TAP ANYWHERE FOR FIREWORKS</span>
          <span>${starSvg}</span>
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

    if (theme === 'valentines') {
      const hearts = Array.from({ length: 18 }, (_, i) => {
        const x = 40 + i * 80;
        const c = i % 2 === 0 ? '#ff4d88' : '#f472b6';
        return `
          <path d="M${x - 40},2 Q${x},20 ${x + 40},2" stroke="#fb7185" stroke-width="2" fill="none" opacity="0.7"/>
          <path d="M${x},25 C${x + 10},16 ${x + 5},8 ${x},14 C${x - 5},8 ${x - 10},16 ${x},25 Z" fill="${c}"/>
        `;
      }).join('');
      return `<svg class="holiday-top-svg" viewBox="0 0 1440 36" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${hearts}</svg>`;
    }

    if (theme === 'pi-day') {
      return `
        <div class="holiday-marquee-bar pi-marquee" aria-hidden="true">
          <span>π = 3.141592653589793238462643383279502884197169399375105820974944</span>
          <span>//</span>
          <span>C = 2πr</span>
          <span>//</span>
          <span>e^(iπ) + 1 = 0</span>
        </div>
      `;
    }

    if (theme === 'april-fools') {
      return `
        <div class="holiday-marquee-bar fools-marquee" aria-hidden="true">
          <span>SYSTEM ALERT: GRAVITY OPTIONAL</span>
          <span>//</span>
          <span>ALL PERIODS CONVERTED TO RECESS</span>
          <span>//</span>
          <span>TAP FOR CHAOS CONFETTI</span>
        </div>
      `;
    }

    if (theme === 'easter') {
      const eggs = Array.from({ length: 18 }, (_, i) => {
        const x = 40 + i * 80;
        const c = ['#f9a8d4', '#a7f3d0', '#c4b5fd', '#fde68a'][i % 4];
        return `
          <path d="M${x - 40},2 Q${x},18 ${x + 40},2" stroke="#86efac" stroke-width="2" fill="none"/>
          <ellipse cx="${x}" cy="20" rx="6.5" ry="9" fill="${c}" stroke="#ffffff" stroke-width="1.2"/>
        `;
      }).join('');
      return `<svg class="holiday-top-svg" viewBox="0 0 1440 36" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${eggs}</svg>`;
    }

    if (theme === 'cinco-de-mayo') {
      const flags = Array.from({ length: 24 }, (_, i) => {
        const x = i * 60;
        const c = ['#16a34a', '#ffffff', '#ef4444', '#f59e0b'][i % 4];
        return `<polygon points="${x},0 ${x + 60},0 ${x + 30},30" fill="${c}" opacity="0.9"/><circle cx="${x + 30}" cy="11" r="4" fill="#180d0b" opacity="0.35"/>`;
      }).join('');
      return `<svg class="holiday-top-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">${flags}</svg>`;
    }

    if (theme === 'juneteenth') {
      return `
        <div class="holiday-marquee-bar juneteenth-marquee" aria-hidden="true">
          <span>JUNE 19 · FREEDOM DAY</span>
          <span>//</span>
          <span>HONOR · CELEBRATE · RADIATE</span>
          <span>//</span>
          <span>TAP FOR LIBERATION SPARKS</span>
        </div>
      `;
    }

    if (theme === 'independence-day') {
      const bunting = Array.from({ length: 18 }, (_, i) => {
        const x = i * 80;
        const c = ['#ef4444', '#ffffff', '#2563eb'][i % 3];
        return `
          <path d="M${x},0 Q${x + 40},34 ${x + 80},0 Z" fill="${c}" opacity="0.9"/>
          <polygon points="${x + 40},10 ${x + 42},16 ${x + 48},16 ${x + 43},20 ${x + 45},26 ${x + 40},22 ${x + 35},26 ${x + 37},20 ${x + 32},16 ${x + 38},16" fill="#0b1836" opacity="0.65"/>
        `;
      }).join('');
      return `<svg class="holiday-top-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">${bunting}</svg>`;
    }

    if (theme === 'back-to-school') {
      const ticks = Array.from({ length: 72 }, (_, i) => {
        const x = i * 20;
        const h = i % 4 === 0 ? 18 : 9;
        return `<line x1="${x}" y1="36" x2="${x}" y2="${36 - h}" stroke="#1f2937" stroke-width="1.5"/>`;
      }).join('');
      return `<svg class="holiday-top-svg ruler-bar" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true"><rect width="1440" height="36" fill="#fbbf24"/>${ticks}</svg>`;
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

    if (theme === 'valentines') {
      const glow = isLight ? 'rgba(219,39,119,0.14)' : 'rgba(255,77,136,0.22)';
      return `
        <svg viewBox="0 0 180 180" style="position:fixed;top:48px;right:4%;width:150px;height:150px;pointer-events:none;opacity:0.85" aria-hidden="true">
          <circle cx="90" cy="90" r="78" fill="${glow}"/>
          <path d="M90 142s-48-30-58-58A33 33 0 0 1 90 54a33 33 0 0 1 58 30c-10 28-58 58-58 58Z" fill="#ff4d88" opacity="0.28" stroke="#fb7185" stroke-width="2"/>
        </svg>
        <svg class="theme-deco-bottom" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,150 Q360,80 720,150 T1440,120 L1440,190 L0,190 Z" fill="${glow}"/>
        </svg>
      `;
    }

    if (theme === 'pi-day') {
      const stroke = isLight ? 'rgba(2,132,199,0.22)' : 'rgba(56,189,248,0.22)';
      return `
        <svg viewBox="0 0 320 320" style="position:fixed;bottom:24px;right:24px;width:280px;height:280px;pointer-events:none;opacity:0.8" aria-hidden="true">
          <circle cx="160" cy="160" r="140" fill="none" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="8 6"/>
          <circle cx="160" cy="160" r="96" fill="none" stroke="${stroke}" stroke-width="1.5"/>
          <path d="M160 20v280M20 160h280" stroke="${stroke}" stroke-width="1"/>
          <path d="M108 112h104M140 112v96M184 112v74a18 18 0 0 0 28 14" fill="none" stroke="${stroke}" stroke-width="10" stroke-linecap="round"/>
        </svg>
      `;
    }

    if (theme === 'april-fools') {
      return `
        <svg class="theme-deco-bottom" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,130 L120,90 L240,145 L360,80 L480,140 L600,85 L720,145 L840,78 L960,140 L1080,88 L1200,142 L1320,84 L1440,130 L1440,180 L0,180 Z" fill="${isLight ? 'rgba(147,51,234,0.14)' : 'rgba(250,204,21,0.16)'}"/>
        </svg>
      `;
    }

    if (theme === 'easter') {
      const hill = isLight ? 'rgba(34,197,94,0.18)' : 'rgba(167,243,208,0.14)';
      return `
        <svg class="theme-deco-bottom" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,150 Q320,85 720,145 T1440,120 L1440,190 L0,190 Z" fill="${hill}"/>
          <g transform="translate(1220, 62)">
            <ellipse cx="36" cy="54" rx="28" ry="38" fill="#f9a8d4" opacity="0.55"/>
            <ellipse cx="96" cy="60" rx="26" ry="34" fill="#c4b5fd" opacity="0.55"/>
            <ellipse cx="152" cy="56" rx="24" ry="32" fill="#fde68a" opacity="0.55"/>
          </g>
        </svg>
      `;
    }

    if (theme === 'cinco-de-mayo') {
      return `
        <svg class="theme-deco-bottom" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
          <circle cx="1290" cy="115" r="72" fill="rgba(245,158,11,0.28)"/>
          <path d="M0,155 Q400,110 820,160 T1440,135 L1440,190 L0,190 Z" fill="rgba(22,163,74,0.20)"/>
        </svg>
      `;
    }

    if (theme === 'juneteenth') {
      return `
        <svg viewBox="0 0 360 360" style="position:fixed;bottom:-80px;right:-60px;width:360px;height:360px;pointer-events:none;opacity:0.45" aria-hidden="true">
          <g transform="translate(180,180)">
            ${Array.from({ length: 16 }, (_, i) => `<polygon points="0,0 -14,-180 14,-180" fill="${['#ef4444', '#eab308', '#22c55e'][i % 3]}" opacity="0.22" transform="rotate(${i * 22.5})"/>`).join('')}
            <path d="M0,-58 L15,-18 L57,-18 L23,7 L36,48 L0,23 L-36,48 L-23,7 L-57,-18 L-15,-18 Z" fill="#eab308" opacity="0.45"/>
          </g>
        </svg>
      `;
    }

    if (theme === 'independence-day') {
      return `
        <svg class="theme-deco-bottom" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,180 L0,135 Q240,115 480,145 T960,135 T1440,140 L1440,180 Z" fill="rgba(239,68,68,0.18)"/>
          <path d="M0,180 L0,152 Q360,130 720,158 T1440,148 L1440,180 Z" fill="rgba(59,130,246,0.22)"/>
        </svg>
      `;
    }

    if (theme === 'back-to-school') {
      return `
        <svg viewBox="0 0 160 160" style="position:fixed;bottom:24px;right:24px;width:140px;height:140px;pointer-events:none;opacity:0.4" aria-hidden="true">
          <polygon points="10,150 150,150 10,10" fill="none" stroke="#f59e0b" stroke-width="4"/>
          <polygon points="34,126 98,126 34,62" fill="none" stroke="#34d399" stroke-width="2.5"/>
        </svg>
      `;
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
      if (p.shape === 'snowflake') {
        fxCtx.strokeStyle = p.color;
        fxCtx.lineWidth = 1.6;
        fxCtx.lineCap = 'round';
        const r = p.size * 0.55;
        fxCtx.beginPath();
        for (let k = 0; k < 3; k += 1) {
          const ang = (Math.PI / 3) * k;
          fxCtx.moveTo(Math.cos(ang) * -r, Math.sin(ang) * -r);
          fxCtx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        fxCtx.stroke();
      } else if (p.shape === 'spark') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.6;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r); fxCtx.quadraticCurveTo(0, 0, r, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, r); fxCtx.quadraticCurveTo(0, 0, -r, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, -r);
        fxCtx.fill();
      } else if (p.shape === 'star') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.55;
        fxCtx.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const rad = k % 2 === 0 ? r : r * 0.44;
          const ang = (Math.PI / 5) * k - Math.PI / 2;
          if (k === 0) fxCtx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else fxCtx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        fxCtx.closePath();
        fxCtx.fill();
      } else if (p.shape === 'tree') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.55;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r); fxCtx.lineTo(r * 0.8, r * 0.7); fxCtx.lineTo(-r * 0.8, r * 0.7);
        fxCtx.closePath();
        fxCtx.fill();
      } else if (p.shape === 'flame') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.55;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r);
        fxCtx.bezierCurveTo(r * 0.8, -r * 0.1, r * 0.7, r * 0.9, 0, r);
        fxCtx.bezierCurveTo(-r * 0.7, r * 0.9, -r * 0.8, -r * 0.1, 0, -r);
        fxCtx.fill();
      } else if (p.shape === 'bat') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.65;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r * 0.15);
        fxCtx.quadraticCurveTo(-r * 0.5, -r * 0.7, -r, 0);
        fxCtx.quadraticCurveTo(-r * 0.4, r * 0.2, 0, r * 0.35);
        fxCtx.quadraticCurveTo(r * 0.4, r * 0.2, r, 0);
        fxCtx.quadraticCurveTo(r * 0.5, -r * 0.7, 0, -r * 0.15);
        fxCtx.fill();
      } else if (p.shape === 'leaf') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.55;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r);
        fxCtx.quadraticCurveTo(r * 0.8, -r * 0.2, 0, r);
        fxCtx.quadraticCurveTo(-r * 0.8, -r * 0.2, 0, -r);
        fxCtx.fill();
      } else if (p.shape === 'heart') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.48;
        fxCtx.beginPath();
        fxCtx.moveTo(0, r * 0.7);
        fxCtx.bezierCurveTo(r * 1.4, -r * 0.2, r * 0.7, -r * 1.1, 0, -r * 0.35);
        fxCtx.bezierCurveTo(-r * 0.7, -r * 1.1, -r * 1.4, -r * 0.2, 0, r * 0.7);
        fxCtx.fill();
      } else if (p.shape === 'egg') {
        fxCtx.fillStyle = p.color;
        const r = p.size * 0.45;
        fxCtx.beginPath();
        fxCtx.ellipse(0, 0, r * 0.72, r, 0, 0, Math.PI * 2);
        fxCtx.fill();
      } else if (p.glyph) {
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
    const animatedThemes = new Set([
      'christmas', 'new-year', 'diwali', 'halloween', 'thanksgiving', 'hacker',
      'valentines', 'pi-day', 'april-fools', 'easter', 'cinco-de-mayo', 'juneteenth', 'independence-day', 'back-to-school'
    ]);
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
      return;
    }

    if (theme === 'valentines') {
      const cols = isLight ? ['#e11d48', '#db2777', '#f43f5e', '#fb7185'] : ['#ff4d88', '#fb7185', '#f472b6', '#fda4af'];
      const hearts = Array.from({ length: 54 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        vy: -(0.8 + Math.random() * 1.8), s: 5 + Math.random() * 9,
        p: Math.random() * 6, sp: Math.random() * 0.06, c: cols[Math.floor(Math.random() * cols.length)]
      }));
      function drawHearts(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawHearts);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.globalAlpha = isLight ? 0.55 : 0.72;
        for (let i = 0; i < hearts.length; i += 1) {
          const h = hearts[i];
          h.p += 0.045; h.y += h.vy; h.x += Math.sin(h.p) * 0.9;
          if (h.y < -20) { h.y = bgCanvas.height + 20; h.x = Math.random() * bgCanvas.width; }
          ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.sin(h.p) * 0.18); ctx.fillStyle = h.c;
          ctx.beginPath();
          ctx.moveTo(0, h.s * 0.7);
          ctx.bezierCurveTo(h.s * 1.3, -h.s * 0.2, h.s * 0.7, -h.s * 1.1, 0, -h.s * 0.35);
          ctx.bezierCurveTo(-h.s * 0.7, -h.s * 1.1, -h.s * 1.3, -h.s * 0.2, 0, h.s * 0.7);
          ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawHearts);
      return;
    }

    if (theme === 'pi-day') {
      const tokens = ['π', '3.14159', '26535', '2πr', 'πr²', 'τ=2π', 'e^iπ=-1', '355/113'];
      const col = isLight ? 'rgba(2, 132, 199, 0.44)' : 'rgba(56, 189, 248, 0.44)';
      const items = Array.from({ length: 42 }, (_, idx) => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        vy: -(0.6 + Math.random() * 1.2), vx: (Math.random() - 0.5) * 0.6,
        t: tokens[idx % tokens.length], fs: 11 + Math.random() * 13
      }));
      function drawPi(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawPi);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.fillStyle = col;
        for (let i = 0; i < items.length; i += 1) {
          const it = items[i];
          it.y += it.vy; it.x += it.vx;
          if (it.y < -24) { it.y = bgCanvas.height + 24; it.x = Math.random() * bgCanvas.width; }
          ctx.font = `700 ${it.fs}px ui-monospace, monospace`;
          ctx.fillText(it.t, it.x, it.y);
        }
      }
      bgRaf = requestAnimationFrame(drawPi);
      return;
    }

    if (['april-fools', 'cinco-de-mayo', 'easter'].includes(theme)) {
      const palMap = {
        'april-fools': ['#facc15', '#a855f7', '#22c55e', '#f43f5e', '#38bdf8'],
        'cinco-de-mayo': ['#16a34a', '#ffffff', '#ef4444', '#f59e0b', '#ec4899'],
        easter: ['#f9a8d4', '#a7f3d0', '#c4b5fd', '#fde68a', '#93c5fd']
      };
      const pal = palMap[theme];
      const bits = Array.from({ length: 64 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        vy: 1.1 + Math.random() * 2.1, vx: (Math.random() - 0.5) * 1.4,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.12,
        w: 5 + Math.random() * 6, h: 4 + Math.random() * 5,
        c: pal[Math.floor(Math.random() * pal.length)]
      }));
      function drawFestiveBits(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawFestiveBits);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.globalAlpha = isLight ? 0.68 : 0.78;
        for (let i = 0; i < bits.length; i += 1) {
          const b = bits[i];
          b.y += b.vy; b.x += b.vx + Math.sin(b.r) * 0.7; b.r += b.vr;
          if (b.y > bgCanvas.height + 16) { b.y = -16; b.x = Math.random() * bgCanvas.width; }
          ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c;
          if (theme === 'easter') {
            ctx.beginPath(); ctx.ellipse(0, 0, b.w * 0.52, b.w * 0.75, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawFestiveBits);
      return;
    }

    if (theme === 'independence-day' || theme === 'juneteenth') {
      const pal = theme === 'independence-day'
        ? ['#ef4444', '#ffffff', '#3b82f6', '#fbbf24']
        : ['#ef4444', '#eab308', '#22c55e', '#ffffff'];
      const sparks = [];
      let nextBurst = 0;
      function spawnBurst() {
        const cx = (0.1 + Math.random() * 0.8) * bgCanvas.width;
        const cy = (0.1 + Math.random() * 0.55) * bgCanvas.height;
        const col = pal[Math.floor(Math.random() * pal.length)];
        for (let i = 0; i < 38; i += 1) {
          const a = (Math.PI * 2 * i) / 38 + Math.random() * 0.1;
          const sp = 1.6 + Math.random() * 3.8;
          sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, a: 1, c: col });
        }
      }
      function drawStarFireworks(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawStarFireworks);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        if (now > nextBurst) { spawnBurst(); nextBurst = now + 520 + Math.random() * 650; }
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.x += s.vx; s.y += s.vy; s.vy += 0.045; s.a -= 0.022;
          if (s.a <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.a * (isLight ? 0.72 : 0.92);
          ctx.fillStyle = s.c;
          ctx.beginPath(); ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawStarFireworks);
      return;
    }

    if (theme === 'back-to-school') {
      const cols = isLight ? ['#d97706', '#059669', '#2563eb'] : ['#fbbf24', '#34d399', '#60a5fa'];
      const items = Array.from({ length: 40 }, () => ({
        x: Math.random() * bgCanvas.width, y: Math.random() * bgCanvas.height,
        vy: -(0.5 + Math.random() * 1.1), vx: (Math.random() - 0.5) * 0.6,
        r: 3 + Math.random() * 4, rot: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)]
      }));
      function drawChalk(now) {
        if (!bgCanvas) return;
        bgRaf = requestAnimationFrame(drawChalk);
        if (document.hidden || now - lastBg < FRAME_MS) return;
        lastBg = now;
        ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        ctx.globalAlpha = isLight ? 0.45 : 0.55;
        for (let i = 0; i < items.length; i += 1) {
          const d = items[i];
          d.y += d.vy; d.x += d.vx; d.rot += 0.03;
          if (d.y < -14) { d.y = bgCanvas.height + 14; d.x = Math.random() * bgCanvas.width; }
          ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.fillStyle = d.c;
          ctx.fillRect(-d.r, -d.r, d.r * 2, d.r * 2);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      bgRaf = requestAnimationFrame(drawChalk);
    }
  }

  /* ------------------------------------------------------------------------
     6. v83 Liquid Glass Visuals (window.LiquidGlass DOM Engine, 0% idle CPU)
        + Universal Kept Features (Searchable Dropdowns, Chime Slider, Search Clear)
     ------------------------------------------------------------------------ */
  let openDropdownCleanup = null;
  function closeOpenDropdown() {
    if (openDropdownCleanup) { openDropdownCleanup(); openDropdownCleanup = null; }
  }

  function enhanceSearchableDropdowns() {
    document.querySelectorAll('select.planner-select, select.input').forEach((sel) => {
      if (sel.dataset.lgSelectEnhanced === '1') {
        if (sel._lgSyncLabel) sel._lgSyncLabel();
        return;
      }
      sel.dataset.lgSelectEnhanced = '1';
      sel.classList.add('lg-native-select-hidden');

      const wrap = document.createElement('div');
      wrap.className = 'lg-dropdown-wrap';
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'lg-dropdown-trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.innerHTML = `<span class="lg-dropdown-value"></span><svg class="lg-dropdown-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6l3-3 3 3M5 10l3 3 3-3"/></svg>`;
      wrap.appendChild(trigger);

      const syncLabel = () => {
        const opt = sel.options[sel.selectedIndex];
        const span = trigger.querySelector('.lg-dropdown-value');
        if (span) span.textContent = opt ? opt.textContent : '';
      };
      sel._lgSyncLabel = syncLabel;
      syncLabel();
      sel.addEventListener('change', syncLabel);

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isAlreadyOpen = trigger.getAttribute('aria-expanded') === 'true';
        closeOpenDropdown();
        if (isAlreadyOpen) return;

        const pop = document.createElement('div');
        pop.className = 'lg-dropdown-popover';
        pop.setAttribute('role', 'listbox');

        const opts = Array.from(sel.options).map((o, idx) => ({
          value: o.value,
          label: o.textContent.trim(),
          selected: idx === sel.selectedIndex
        }));

        pop.innerHTML = `
          <div class="lg-dropdown-search-wrap">
            <input type="search" class="lg-dropdown-search" placeholder="Type to filter..." autocomplete="off" aria-label="Filter options">
          </div>
          <div class="lg-dropdown-list"></div>
        `;
        document.body.appendChild(pop);

        const listEl = pop.querySelector('.lg-dropdown-list');
        const searchEl = pop.querySelector('.lg-dropdown-search');
        let highlightIdx = Math.max(0, opts.findIndex((o) => o.selected));

        const renderList = (query) => {
          const q = (query || '').trim().toLowerCase();
          const filtered = q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
          if (!filtered.length) {
            listEl.innerHTML = `<div class="lg-dropdown-empty">No matching options</div>`;
            return;
          }
          listEl.innerHTML = filtered.map((o) => `
            <button type="button" class="lg-dropdown-option${o.selected ? ' is-active' : ''}" role="option" aria-selected="${o.selected}" data-val="${o.value.replace(/"/g, '&quot;')}">
              <span class="lg-dropdown-opt-label">${o.label.replace(/</g, '&lt;')}</span>
              ${o.selected ? '<span class="lg-dropdown-check" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.4l3.1 3.2 6.5-7"/></svg></span>' : ''}
            </button>
          `).join('');
        };
        renderList('');

        const tr = trigger.getBoundingClientRect();
        const vw = window.innerWidth, vh = window.innerHeight;
        const popW = Math.min(vw - 24, Math.max(tr.width, 220));
        pop.style.width = `${Math.round(popW)}px`;
        pop.style.left = `${Math.round(Math.max(12, Math.min(tr.left, vw - popW - 12)))}px`;
        const estH = Math.min(320, opts.length * 40 + 62);
        const spaceBelow = vh - tr.bottom - 14;
        if (spaceBelow < estH && tr.top > spaceBelow) {
          pop.style.bottom = `${Math.round(vh - tr.top + 6)}px`;
          pop.style.maxHeight = `${Math.max(160, Math.round(tr.top - 18))}px`;
        } else {
          pop.style.top = `${Math.round(tr.bottom + 6)}px`;
          pop.style.maxHeight = `${Math.max(160, Math.round(spaceBelow))}px`;
        }

        trigger.setAttribute('aria-expanded', 'true');
        requestAnimationFrame(() => searchEl.focus({ preventScroll: true }));

        const pickValue = (val) => {
          sel.value = val;
          syncLabel();
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          closeOpenDropdown();
          trigger.focus({ preventScroll: true });
        };

        searchEl.addEventListener('input', () => renderList(searchEl.value));
        searchEl.addEventListener('keydown', (ev) => {
          const visible = Array.from(listEl.querySelectorAll('.lg-dropdown-option'));
          if (ev.key === 'Escape') { ev.preventDefault(); closeOpenDropdown(); trigger.focus(); }
          else if (ev.key === 'ArrowDown' && visible.length) {
            ev.preventDefault();
            highlightIdx = (highlightIdx + 1) % visible.length;
            visible.forEach((b, i) => b.classList.toggle('is-active', i === highlightIdx));
            visible[highlightIdx].scrollIntoView({ block: 'nearest' });
          } else if (ev.key === 'ArrowUp' && visible.length) {
            ev.preventDefault();
            highlightIdx = (highlightIdx - 1 + visible.length) % visible.length;
            visible.forEach((b, i) => b.classList.toggle('is-active', i === highlightIdx));
            visible[highlightIdx].scrollIntoView({ block: 'nearest' });
          } else if (ev.key === 'Enter' && visible.length) {
            ev.preventDefault();
            const chosen = visible[Math.min(highlightIdx, visible.length - 1)] || visible[0];
            if (chosen) pickValue(chosen.dataset.val);
          }
        });
        listEl.addEventListener('click', (ev) => {
          const optBtn = ev.target.closest('.lg-dropdown-option');
          if (optBtn) pickValue(optBtn.dataset.val);
        });
        const onOutside = (ev) => { if (!pop.contains(ev.target) && !trigger.contains(ev.target)) closeOpenDropdown(); };
        const onResize = () => closeOpenDropdown();
        setTimeout(() => {
          document.addEventListener('pointerdown', onOutside, true);
          window.addEventListener('resize', onResize);
        }, 0);
        openDropdownCleanup = () => {
          document.removeEventListener('pointerdown', onOutside, true);
          window.removeEventListener('resize', onResize);
          pop.remove();
          trigger.setAttribute('aria-expanded', 'false');
        };
      });
    });
  }

  function enhanceChimeSliders() {
    document.querySelectorAll('.liquid-slider').forEach((slider) => {
      const thumb = slider.querySelector('.liquid-slider-thumb');
      const fill = slider.querySelector('.liquid-slider-fill');
      const input = slider.querySelector('input[type="range"]');
      if (!thumb || !fill || !input) return;
      let lastX = null;
      let jellyTimer = null;
      const sync = () => {
        const min = parseFloat(input.min || '0');
        const max = parseFloat(input.max || '100');
        const val = parseFloat(input.value || '50');
        const pct = Math.max(0, Math.min(100, ((val - min) / Math.max(0.001, max - min)) * 100));
        fill.style.width = `${pct}%`;
        const w = slider.clientWidth || 190;
        const tw = thumb.offsetWidth || 44;
        const left = Math.round((pct / 100) * Math.max(0, w - tw));
        thumb.style.left = `${left}px`;
        if (lastX !== null && slider.classList.contains('is-dragging')) {
          const v = Math.min(0.16, Math.abs(left - lastX) / 36);
          const sx = (1.12 + v).toFixed(3);
          const sy = (1.04 / Math.sqrt(1 + v * 0.7)).toFixed(3);
          thumb.style.transform = `scale(${sx}, ${sy})`;
          clearTimeout(jellyTimer);
          jellyTimer = setTimeout(() => {
            if (slider.classList.contains('is-dragging')) thumb.style.transform = 'scale(1.12, 1.06)';
          }, 70);
        }
        lastX = left;
        slider.setAttribute('aria-valuenow', String(val));
      };
      if (!slider.dataset.lgSliderWired) {
        slider.dataset.lgSliderWired = '1';
        input.addEventListener('input', sync);
        window.addEventListener('resize', sync);
        input.addEventListener('pointerdown', () => {
          slider.classList.add('is-dragging');
          thumb.style.transform = 'scale(1.12, 1.06)';
          const onUp = () => {
            slider.classList.remove('is-dragging');
            thumb.style.transform = 'scale(1)';
          };
          window.addEventListener('pointerup', onUp, { once: true, passive: true });
          window.addEventListener('pointercancel', onUp, { once: true, passive: true });
        }, { passive: true });
      }
      sync();
    });
  }

  function enhanceTogglesBase() {
    document.querySelectorAll('label.switch').forEach((sw) => {
      let thumb = sw.querySelector('.lg-switch-thumb');
      if (!thumb) {
        thumb = document.createElement('span');
        thumb.className = 'lg-switch-thumb';
        thumb.setAttribute('aria-hidden', 'true');
        sw.appendChild(thumb);
      }
      if (!sw.dataset.lgSwitchPress) {
        sw.dataset.lgSwitchPress = '1';
        let suppressClick = false;
        sw.addEventListener('click', (ev) => {
          if (suppressClick) {
            ev.preventDefault();
            ev.stopPropagation();
            suppressClick = false;
          }
        }, true);

        sw.addEventListener('pointerdown', (e) => {
          if (e.button) return;
          const input = sw.querySelector('input[type="checkbox"]');
          if (!input || input.disabled) return;
          const maxTravel = 22; // 66px track - 38px thumb - 6px inset
          const wasChecked = input.checked;
          const baseX = wasChecked ? maxTravel : 0;
          const startX = e.clientX;
          let lastX = baseX;
          let curX = baseX;
          let dragging = false;

          try { sw.setPointerCapture(e.pointerId); } catch (_) {}
          sw.classList.add('is-pressed');

          const onMove = (ev) => {
            const dx = ev.clientX - startX;
            if (!dragging && Math.abs(dx) > 4) {
              dragging = true;
              sw.classList.add('is-dragging');
              thumb.style.transition = 'none';
            }
            if (!dragging) return;
            curX = Math.max(0, Math.min(maxTravel, baseX + dx));
            const vel = Math.min(0.14, Math.abs(curX - lastX) / 30);
            lastX = curX;
            const sx = (1.26 + vel).toFixed(3);
            const sy = (1.24 / Math.sqrt(1 + vel * 0.5)).toFixed(3);
            thumb.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0) scale(${sx}, ${sy})`;
            const previewOn = curX >= maxTravel * 0.5;
            sw.classList.toggle('is-drag-on', previewOn);
            sw.classList.toggle('is-drag-off', !previewOn);
          };

          const onUp = (ev) => {
            try { sw.releasePointerCapture(ev.pointerId); } catch (_) {}
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            sw.classList.remove('is-pressed', 'is-dragging', 'is-drag-on', 'is-drag-off');
            thumb.style.transition = '';
            thumb.style.transform = '';
            if (dragging) {
              suppressClick = true;
              setTimeout(() => { suppressClick = false; }, 60);
              const nextChecked = curX >= maxTravel * 0.5;
              if (nextChecked !== wasChecked) {
                input.checked = nextChecked;
                input.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }
          };

          window.addEventListener('pointermove', onMove, { passive: true });
          window.addEventListener('pointerup', onUp, { passive: true });
          window.addEventListener('pointercancel', onUp, { passive: true });
        }, { passive: true });
      }
    });
  }

  function enhanceSearchClear() {
    document.querySelectorAll('.search-field').forEach((field) => {
      const input = field.querySelector('input');
      if (!input) return;
      let clearBtn = field.querySelector('.lg-search-clear');
      if (!clearBtn) {
        clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'lg-search-clear';
        clearBtn.setAttribute('aria-label', 'Clear search');
        clearBtn.textContent = '×';
        field.appendChild(clearBtn);
        clearBtn.addEventListener('click', () => {
          input.value = '';
          field.classList.remove('has-value');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.focus();
        });
      }
      const syncVal = () => field.classList.toggle('has-value', input.value.length > 0);
      syncVal();
      if (!field.dataset.lgSearchWired) {
        field.dataset.lgSearchWired = '1';
        input.addEventListener('input', syncVal);
      }
    });
  }

  function destroyLiquidGlass() {
    cancelAnimationFrame(lgSyncTimer);
    closeOpenDropdown();
    lgTabController = null;
    if (lgEngine) {
      try { lgEngine.destroy(); } catch (_) {}
      lgEngine = null;
    }
    document.querySelectorAll('[data-lg-wired]').forEach((el) => {
      delete el.dataset.lgWired;
      delete el.dataset.lgAxis;
      delete el._lgCtrl;
    });
  }

  function syncUniversalEnhancements() {
    enhanceSearchableDropdowns();
    enhanceChimeSliders();
    enhanceTogglesBase();
    enhanceSearchClear();
  }

  function syncLiquidGlassElements() {
    syncUniversalEnhancements();
    if (activeTheme !== 'liquid-glass' || !window.LiquidGlass) return;
    const tone = activeMode === 'light' ? 'light' : 'dark';
    const isDark = tone === 'dark';

    if (!lgEngine) {
      try {
        lgEngine = window.LiquidGlass.create({
          engine: 'dom',
          params: {
            ior: 1.52,
            refr: 1.55,
            frost: isDark ? 1.0 : 0.8,
            disp: 0.24,
            dispN: 10,
            rimI: 0.72,
            glareI: 0.65,
            fresnel: 0.45,
            sat: 1.45,
            bright: isDark ? 1.06 : 1.03,
            contact: isDark ? 0.85 : 1.15,
            shadowA: isDark ? 0.38 : 0.18,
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
      const liveItems = (lgEngine._engine && lgEngine._engine.items) || [];
      if (liveItems.length) {
        const detached = liveItems.filter(it => !document.body.contains(it.el)).map(it => it.el);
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

      // Exact v83 TABBAR_GLASS recipe (locked 60fps + real Snell refraction & prism!)
      const TABBAR_GLASS = {
        surface: 'gradient',
        tone,
        bezel: 26,
        thickness: 44,
        refr: 1.55,
        frost: isDark ? 1.0 : 0.8,
        veil: isDark ? 0.08 : 0.12,
        disp: 0.24,
        dispN: 3,
        rimI: 0.72,
        glareI: 0.65,
        fresnel: 0.45,
        shadowA: isDark ? 0.38 : 0.18,
        shadowR: 24,
        shadowY: 8
      };

      // 1. Floating Overlay Bar: Topbar ONLY (Sidebar stays a crisp solid/translucent surface for 60fps scroll;
      //    its interactive vertical nav droplet & footer icon buttons still get full Liquid Glass!)
      addGlass(document.querySelector('.topbar'), Object.assign({
        role: 'navbar',
        interactive: false,
        disp: 0,
        dispN: 1
      }, TABBAR_GLASS, { disp: 0, dispN: 1 }));

      // Helper: wire the EXACT mobile-tab-bar jelly-droplet liquid controller onto ANY horizontal OR vertical tab bar!
      const wireLiquidTabbar = (barEl, itemSel, onPick, opts) => {
        if (!barEl || getComputedStyle(barEl).display === 'none') return;
        const items = Array.from(barEl.querySelectorAll(itemSel));
        if (items.length < 2) return;
        const curHash = window.location.hash || '#/today';
        const hashIdx = items.findIndex(t => t.getAttribute('href') === curHash);
        const domIdx = items.findIndex(t => t.classList.contains('is-active') || t.getAttribute('aria-pressed') === 'true');
        const activeIdx = Math.max(0, hashIdx >= 0 ? hashIdx : domIdx);
        const axis = (opts && opts.axis) || 'x';
        // Re-wire cleanly if layout axis changed (e.g. Settings nav switching between vertical desktop & horizontal mobile)
        if (barEl.dataset.lgWired && barEl.dataset.lgAxis !== axis) {
          delete barEl.dataset.lgWired;
          delete barEl._lgCtrl;
        }
        if (!barEl.dataset.lgWired) {
          barEl.dataset.lgWired = '1';
          barEl.dataset.lgAxis = axis;
          barEl._lgCtrl = lgEngine.tabbar(barEl, Object.assign({
            items: itemSel,
            selected: activeIdx,
            axis,
            jelly: 0.72,
            pillRadius: 999,
            glass: Object.assign({}, TABBAR_GLASS),
            onChange: (idx) => {
              const list = barEl.querySelectorAll(itemSel);
              const el = list[idx];
              if (el && onPick) onPick(el, idx);
            }
          }, opts || {}));
        } else if (barEl._lgCtrl && barEl._lgCtrl.pid === null) {
          barEl._lgCtrl.select(activeIdx, barEl._lgCtrl.sel !== activeIdx, true);
        }
      };

      // 2. ALL Horizontal Tab Bars & Segmented Controls get the exact fluid mobile-tab-bar liquid droplet!
      wireLiquidTabbar(document.getElementById('mobile-tab-bar'), '.mobile-tab', (el) => {
        const href = el.getAttribute('href');
        if (href) window.location.hash = href;
        else el.click();
      }, { axis: 'x', pillRadius: 999 });
      document.querySelectorAll('.topbar .segmented, #settings-dialog .segmented').forEach((seg) => {
        wireLiquidTabbar(seg, 'button', (el) => el.click(), { axis: 'x', pillRadius: 999 });
      });
      wireLiquidTabbar(document.querySelector('.bus-tabs'), '.bus-tab', (el) => el.click(), { axis: 'x', pillRadius: 999 });
      wireLiquidTabbar(document.querySelector('.ai-tabs'), '.ai-tab', (el) => el.click(), { axis: 'x', pillRadius: 999 });
      wireLiquidTabbar(document.querySelector('.week-mobile-tabs'), '.week-mobile-tab', (el) => el.click(), { axis: 'x', pillRadius: 999 });
      wireLiquidTabbar(document.querySelector('.week-nav'), 'button', (el) => el.click(), { axis: 'x', pillRadius: 999 });
      wireLiquidTabbar(document.querySelector('.month-nav'), 'button', (el) => el.click(), { axis: 'x', pillRadius: 999 });

      // 2b. VERTICAL Draggable Liquid Glass Tab Bars: Main Sidebar Menu & Settings Sidebar Menu!
      const primaryNav = document.querySelector('.primary-nav');
      if (primaryNav && getComputedStyle(primaryNav.closest('.sidebar') || primaryNav).display !== 'none') {
        wireLiquidTabbar(primaryNav, '.nav-link', (el) => {
          const href = el.getAttribute('href');
          if (href) window.location.hash = href;
          else el.click();
        }, { axis: 'y', noGlassBar: true, pillRadius: 12, jelly: 0.68 });
      }

      const settingsDialog = document.getElementById('settings-dialog');
      const settingsNav = settingsDialog && settingsDialog.open ? settingsDialog.querySelector('.settings-nav') : null;
      if (settingsNav) {
        const isMobileDrawer = window.matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)').matches;
        const navVisible = !isMobileDrawer || settingsDialog.classList.contains('is-nav-open');
        if (navVisible) {
          wireLiquidTabbar(settingsNav, '.settings-nav-link', (el) => {
            if (el && el.dataset && el.dataset.scrollTo && typeof window.BCA_SCROLL_SETTINGS === 'function') {
              window.BCA_SCROLL_SETTINGS(el.dataset.scrollTo, { delayClose: isMobileDrawer });
            } else if (el) {
              el.click();
            }
          }, {
            axis: 'y',
            noGlassBar: true,
            pillRadius: 12,
            jelly: 0.68
          });
        }
      }

      // 3. ALL Toggles: exact lip-bezel (profile: 2 — convex outer rim + concave center zoom-out) Liquid Glass!
      document.querySelectorAll('label.switch .lg-switch-thumb').forEach((thumb) => {
        addGlass(thumb, Object.assign({}, TABBAR_GLASS, {
          role: 'toggle',
          interactive: false,
          profile: 2,
          bezel: 15,
          thickness: 34,
          refr: 1.75,
          frost: 0,
          veil: 0.01,
          disp: 0.16,
          dispN: 9,
          rimI: 0.98,
          glareI: 0.85,
          fresnel: 0.65,
          shadowA: 0.24,
          shadowR: 14,
          shadowY: 4
        }));
      });

      // 4. ALL Sliders (crisp white at rest like toggles; crystal Snell refraction while actively dragged!)
      document.querySelectorAll('.liquid-slider .liquid-slider-thumb').forEach((thumb) => {
        addGlass(thumb, Object.assign({}, TABBAR_GLASS, {
          role: 'toggle',
          interactive: false,
          bezel: 14,
          thickness: 28,
          frost: 0,
          veil: 0.01,
          disp: 0.26,
          dispN: 10,
          refr: 1.6,
          shadowA: 0.24,
          shadowR: 14,
          shadowY: 4
        }));
      });

      // 5. EVERY Interactive Button across the site gets calm Liquid Jello physics (<= 8px max expansion!)
      const fastButtonGlass = Object.assign({}, TABBAR_GLASS, {
        role: 'button',
        interactive: true,
        jelly: 0.52,
        pressScale: 0.04,
        bezel: 14,
        thickness: 26,
        frost: 0.4,
        disp: 0,
        dispN: 1,
        shadowA: isDark ? 0.22 : 0.12,
        shadowR: 14,
        shadowY: 4
      });

      const buttonSelector = [
        'button.btn', 'a.btn', '.icon-btn', '.lg-dropdown-trigger', '.filter-chip',
        '.bus-star', '.planner-mini', '.mobile-sheet-item', '.more-item', '.ios-cal-today-btn',
        '.quick-action', '.action-btn', '.dialog-close', '.today-action', '.notice-btn', '.course-chip'
      ].join(', ');

      document.querySelectorAll(buttonSelector).forEach((el) => {
        // Don't double-wire buttons that are already items inside a liquid tabbar
        if (el.closest('[data-lg-wired="1"]')) return;
        const isPrimary = el.classList.contains('btn-primary');
        const isActive = el.classList.contains('is-active');
        addGlass(el, Object.assign({}, fastButtonGlass, {
          disp: isPrimary ? 0.22 : 0,
          dispN: isPrimary ? 9 : 1,
          tint: isPrimary ? '#0060df' : isActive ? '#0060df' : '#ffffff',
          tintA: isPrimary ? (isDark ? 0.72 : 0.88) : isActive ? 0.22 : 0
        }));
      });

      // 6. Floating Overlays (Settings dialog, More sheet, Searchable dropdown popovers) — single-pass Snell glass!
      document.querySelectorAll('dialog.dialog[open], .mobile-more-sheet:not([hidden]), .lg-dropdown-popover').forEach((el) => {
        addGlass(el, Object.assign({}, TABBAR_GLASS, {
          role: 'panel',
          interactive: false,
          frost: isDark ? 2.2 : 1.8,
          veil: isDark ? 0.24 : 0.30,
          disp: 0,
          dispN: 1
        }));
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

  function getClickFxMode() {
    try { return localStorage.getItem('bca_chrono_fx_clicks_v1') || 'full'; } catch (_) { return 'full'; }
  }

  function spawnClickBurst(x, y, theme) {
    const mode = getClickFxMode();
    if (mode === 'off' || REDUCED_MOTION_MQ.matches || !fxCanvas || !fxCtx) return;
    const configs = {
      christmas: { shapes: ['snowflake', 'spark', 'tree', 'star'], colors: ['#ffffff', '#ffd166', '#22c55e', '#e63946'], n: 12 },
      'new-year': { shapes: ['spark', 'star', null], colors: ['#f5d061', '#fde68a', '#e11d48', '#38bdf8', '#c084fc'], n: 24 },
      valentines: { shapes: ['heart', 'spark'], colors: ['#ff4d88', '#fb7185', '#f472b6', '#ffffff'], n: 14 },
      'pi-day': { glyphs: ['π', '3', '1', '4'], colors: ['#38bdf8', '#7dd3fc', '#facc15'], n: 12 },
      'april-fools': { shapes: ['star', 'spark', null], colors: ['#facc15', '#a855f7', '#22c55e', '#f43f5e'], n: 18 },
      easter: { shapes: ['egg', 'spark'], colors: ['#f9a8d4', '#a7f3d0', '#c4b5fd', '#fde68a'], n: 14 },
      'cinco-de-mayo': { shapes: ['star', 'spark'], colors: ['#16a34a', '#ffffff', '#ef4444', '#f59e0b'], n: 16 },
      juneteenth: { shapes: ['star', 'spark'], colors: ['#ef4444', '#eab308', '#22c55e'], n: 16 },
      'independence-day': { shapes: ['star', 'spark'], colors: ['#ef4444', '#ffffff', '#3b82f6'], n: 18 },
      'back-to-school': { shapes: ['star', 'spark'], colors: ['#f59e0b', '#fbbf24', '#34d399'], n: 12 },
      diwali: { shapes: ['spark', 'flame', 'star'], colors: ['#ffd166', '#ff9f1c', '#ec4899'], n: 16 },
      halloween: { shapes: ['bat', 'spark', 'star'], colors: ['#ff6b1a', '#a855f7', '#70e000'], n: 12 },
      thanksgiving: { shapes: ['leaf', 'spark'], colors: ['#ea580c', '#f59e0b', '#dc2626'], n: 12 },
      hacker: { glyphs: ['0', '1', '0xF', 'A', 'F'], colors: ['#00ff66', '#4dff88'], n: 12 }
    };
    const cfg = configs[theme];
    if (!cfg) return;
    const count = mode === 'subtle' ? Math.max(3, Math.round(cfg.n * 0.35)) : cfg.n;
    const speedScale = mode === 'subtle' ? 0.65 : 1;
    if (clickParticles.length > 48) clickParticles.splice(0, clickParticles.length - 48);
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const sp = (2 + Math.random() * 4.8) * speedScale;
      const shape = cfg.shapes ? cfg.shapes[Math.floor(Math.random() * cfg.shapes.length)] : null;
      const glyph = cfg.glyphs ? cfg.glyphs[Math.floor(Math.random() * cfg.glyphs.length)] : null;
      clickParticles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, g: 0.14, alpha: mode === 'subtle' ? 0.72 : 1,
        decay: 0.026 + Math.random() * 0.015, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 0.15,
        size: ((shape || glyph) ? (12 + Math.random() * 6) : (2.2 + Math.random() * 2.2)) * (mode === 'subtle' ? 0.8 : 1),
        color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
        shape,
        glyph
      });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(runClickFXLoop);
  }

  document.addEventListener('pointerdown', e => {
    const mode = getClickFxMode();
    if (mode !== 'off' && ['christmas', 'new-year', 'valentines', 'pi-day', 'april-fools', 'easter', 'cinco-de-mayo', 'juneteenth', 'independence-day', 'back-to-school', 'diwali', 'halloween', 'thanksgiving', 'hacker'].includes(activeTheme)) {
      spawnClickBurst(e.clientX, e.clientY, activeTheme);
    }
    if (mode !== 'off' && activeTheme === 'pixel' && !REDUCED_MOTION_MQ.matches) {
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
    const fxBtn = e.target.closest('[data-fx-click-mode]');
    if (fxBtn) {
      const mode = fxBtn.dataset.fxClickMode;
      try { localStorage.setItem('bca_chrono_fx_clicks_v1', mode); } catch (_) {}
      const group = fxBtn.closest('[data-fx-clicks-group]');
      if (group) {
        group.querySelectorAll('[data-fx-click-mode]').forEach((b) => {
          const on = b === fxBtn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
    }
    if (e.target.closest('#mobile-more-btn, .settings-nav-link, .nav-link, .bus-tab, .ai-tab, .week-mobile-tab')) {
      cancelAnimationFrame(lgSyncTimer);
      lgSyncTimer = requestAnimationFrame(syncLiquidGlassElements);
    }
  });

  document.addEventListener('input', e => {
    const vol = e.target.closest('[data-chime-volume]');
    if (vol) {
      const val = Math.max(0, Math.min(100, Number(vol.value) || 0));
      try { localStorage.setItem('bca_chrono_chime_vol_v1', String(val)); } catch (_) {}
      const readout = document.getElementById('chime-vol-readout');
      if (readout) readout.textContent = `${val}%`;
    }
  });

  window.addEventListener('chrono:settings-open', () => {
    cancelAnimationFrame(lgSyncTimer);
    lgSyncTimer = requestAnimationFrame(syncLiquidGlassElements);
  });

  window.addEventListener('hashchange', () => {
    if (activeTheme === 'code' && topChromeEl) {
      topChromeEl.innerHTML = buildTopChrome('code');
    }
    if (activeTheme === 'pixel') {
      syncWorkspaceBannerVisibility();
    }
    syncLiquidGlassElements();
    cancelAnimationFrame(lgSyncTimer);
    lgSyncTimer = requestAnimationFrame(syncLiquidGlassElements);
  });

  // Expose synchronous hook for app.js renderCurrentView() so new windows/views theme with 0ms lag!
  window.BCA_SYNC_THEME_UI = syncLiquidGlassElements;

  // Auto-enhance dynamically rendered dropdowns, sliders, toggles, searchboxes, swatches & navs when views re-render
  let lgObsBusy = false;
  const viewObs = new MutationObserver((mutations) => {
    if (lgObsBusy) return;
    const meaningful = mutations.some((m) =>
      Array.from(m.addedNodes).some((n) => n.nodeType === 1 && !n.classList.contains('lg-droplet') && !n.classList.contains('lg-wgpu-layer') && !n.classList.contains('lg-search-clear') && !n.classList.contains('lg-switch-thumb') && !n.classList.contains('lg-tab-pill') && !n.classList.contains('lg-tab-drop') && !n.classList.contains('chrono-digit-slot') && !n.classList.contains('chrono-digit-in') && !n.classList.contains('chrono-digit-out') && !n.classList.contains('chrono-digit-wrap'))
    );
    if (!meaningful) return;
    cancelAnimationFrame(lgSyncTimer);
    lgSyncTimer = requestAnimationFrame(() => {
      lgObsBusy = true;
      syncLiquidGlassElements();
      lgObsBusy = false;
    });
  });
  const startViewObs = () => {
    ['main-content', 'settings-body'].forEach((id) => {
      const node = document.getElementById(id);
      if (node) viewObs.observe(node, { childList: true, subtree: true });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startViewObs);
  else startViewObs();

  /* ------------------------------------------------------------------------
     7b. Custom Brand Logos & Live Dynamic Favicons for ALL 11 Themes
     ------------------------------------------------------------------------ */
  const THEME_LOGOS = {
    standard: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#2563eb"/><circle cx="18" cy="18" r="10.4" stroke="#ffffff" stroke-width="1.6"/><path d="M18 11.4V18l4.6 2.7" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 6.8v1.8M29.2 18h-1.8M18 29.2v-1.8M6.8 18h1.8" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    'liquid-glass': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><defs><linearGradient id="lgbg" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#1e293b"/><stop offset="48%" stop-color="#0b1120"/><stop offset="100%" stop-color="#050811"/></linearGradient><radialGradient id="lgglow" cx="72%" cy="76%" r="58%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.62"/><stop offset="52%" stop-color="#0a84ff" stop-opacity="0.22"/><stop offset="100%" stop-color="#0a84ff" stop-opacity="0"/></radialGradient><linearGradient id="lgdome" x1="18" y1="3" x2="18" y2="19" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.48"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient><linearGradient id="lgrim" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/><stop offset="42%" stop-color="#ffffff" stop-opacity="0.10"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.55"/></linearGradient></defs><rect x="1" y="1" width="34" height="34" rx="9.5" fill="url(#lgbg)"/><rect x="1" y="1" width="34" height="34" rx="9.5" fill="url(#lgglow)"/><rect x="1.5" y="1.5" width="33" height="33" rx="9" stroke="url(#lgrim)" stroke-width="1.15"/><path d="M5 10.5C5 6.8 7.5 4.2 11.2 4.2H24.8C28.5 4.2 31 6.8 31 10.5V12.5C25.5 16.2 10.5 16.2 5 12.5V10.5Z" fill="url(#lgdome)"/><circle cx="18" cy="18" r="10.2" fill="#ffffff" fill-opacity="0.06" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.1"/><path d="M18 9.6v1.6M26.4 18h-1.6M18 26.4v-1.6M9.6 18h1.6" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.35" stroke-linecap="round"/><path d="M18 12.2V18l4.5 2.6" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="18" r="1.8" fill="#38bdf8"/></svg>`,
    pixel: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="11" fill="#004a77"/><path d="M18 5c3.2 0 5.1 2.2 6.6 3.7C26.1 10.2 28.3 12 28.3 15.2c0 3.2-2.2 5.1-3.7 6.6-1.5 1.5-3.4 3.7-6.6 3.7s-5.1-2.2-6.6-3.7C9.9 20.3 7.7 18.4 7.7 15.2c0-3.2 2.2-5 3.7-6.5C12.9 7.2 14.8 5 18 5Z" transform="translate(0 2.8)" fill="#a8c7fa"/><circle cx="18" cy="18" r="5.5" fill="#041e49"/><path d="M18 14.8V18l2.6 1.5" stroke="#c2e7ff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    christmas: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#0f3d24"/><rect x="15" y="4.5" width="6" height="3.2" rx="1" fill="#ffd166"/><circle cx="18" cy="19.5" r="10.5" fill="#c1121f" stroke="#ffd166" stroke-width="1.6"/><path d="M18 13.2V19.5l4.2 2.2" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/><circle cx="18" cy="19.5" r="1.5" fill="#ffd166"/></svg>`,
    'new-year': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#0b1026"/><path d="M18 4.5l2.2 7.5 7.3-3-4.6 6.4 7.1 2.6-7.1 2.6 4.6 6.4-7.3-3L18 31.5l-2.2-7.5-7.3 3 4.6-6.4L6 18l7.1-2.6-4.6-6.4 7.3 3L18 4.5Z" fill="#f5d061" fill-opacity="0.22" stroke="#f5d061" stroke-width="1.3"/><circle cx="18" cy="18" r="6.2" fill="#0b1026" stroke="#fde68a" stroke-width="1.5"/><path d="M18 14.5V18l2.8 1.6" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    valentines: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#330b1f"/><path d="M18 28.5s-9.5-5.8-11.4-11.2A6.5 6.5 0 0 1 18 11.2a6.5 6.5 0 0 1 11.4 6.1C27.5 22.7 18 28.5 18 28.5Z" fill="#ff4d88" stroke="#fbcfe8" stroke-width="1.4"/></svg>`,
    'pi-day': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#0a1c2e"/><rect x="2" y="2" width="32" height="32" rx="7" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.2"/><path d="M9.5 12h17M14.5 12v13M21.5 12v10.2a2.8 2.8 0 0 0 4.5 2.2" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    'april-fools': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#23103a"/><circle cx="18" cy="18" r="10.5" fill="#facc15"/><circle cx="14.2" cy="15.2" r="1.6" fill="#23103a"/><circle cx="21.8" cy="15.2" r="1.6" fill="#23103a"/><path d="M12.8 20.5c1.5 3.2 8.9 3.2 10.4 0" stroke="#23103a" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    easter: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#13261d"/><path d="M18 6.5c5.2 0 8.5 7.8 8.5 14a8.5 8.5 0 1 1-17 0c0-6.2 3.3-14 8.5-14Z" fill="#f9a8d4" stroke="#a7f3d0" stroke-width="1.5"/><path d="M10.2 19.5l3.9-2.3 3.9 2.3 3.9-2.3 3.9 2.3" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    'cinco-de-mayo': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#1e0f0c"/><rect x="5" y="7" width="8.5" height="22" rx="2" fill="#16a34a"/><rect x="13.7" y="7" width="8.6" height="22" fill="#ffffff"/><rect x="22.5" y="7" width="8.5" height="22" rx="2" fill="#ef4444"/><circle cx="18" cy="18" r="3.4" fill="#f59e0b"/></svg>`,
    juneteenth: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#180b0b"/><path d="M0 9a9 9 0 0 1 9-9h18a9 9 0 0 1 9 9v9H0V9Z" fill="#dc2626"/><path d="M0 18h36v9a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9v-9Z" fill="#16a34a"/><path d="M18 7.5l2.8 6.9 7.4.6-5.6 4.8 1.8 7.2L18 23.1 11.6 27l1.8-7.2-5.6-4.8 7.4-.6L18 7.5Z" fill="#facc15"/></svg>`,
    'independence-day': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#0b1836"/><path d="M18 5.5l2.5 6.8 7.2.4-5.6 4.5 2 7-6.1-4.1-6.1 4.1 2-7-5.6-4.5 7.2-.4L18 5.5Z" fill="#ffffff" stroke="#ef4444" stroke-width="1.3"/><path d="M7 27.5h22" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    'back-to-school': `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#0f2419"/><rect x="8" y="7" width="20" height="22" rx="3" fill="#163626" stroke="#f59e0b" stroke-width="1.6"/><path d="M12.5 13h11M12.5 18h11M12.5 23h7" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    diwali: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#231042"/><path d="M18 6.5c3.4 4.2 4.6 7.4 4.6 9.8a4.6 4.6 0 0 1-9.2 0c0-2.4 1.2-5.6 4.6-9.8Z" fill="#ffd166"/><path d="M18 10.6c1.7 2.2 2.3 3.9 2.3 5.2a2.3 2.3 0 0 1-4.6 0c0-1.3.6-3 2.3-5.2Z" fill="#ff6b1a"/><path d="M7.5 21.5h21c-1.4 5.2-5.4 8-10.5 8s-9.1-2.8-10.5-8Z" fill="#f59e0b" stroke="#ffd166" stroke-width="1.3"/></svg>`,
    halloween: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#1c0b2e"/><path d="M18 6.5c0-1.5 1.8-2.5 3.2-1.8" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/><ellipse cx="18" cy="19.5" rx="11.5" ry="9.5" fill="#f97316"/><path d="M12.2 17l2.5-2.6 2.3 2.6h-4.8ZM19 17l2.3-2.6 2.5 2.6H19Z" fill="#1c0b2e"/><path d="M12 22.8l2 1.6 2-1.6 2 1.6 2-1.6 2 1.6 2-1.6" stroke="#1c0b2e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    thanksgiving: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="9" fill="#2c170b"/><path d="M18 6l2.5 6.2 5.8-2.2-2.4 5.5 5.6 1.5-4.6 4.2 1.8 4.8-6.7-1.6V30h-4v-5.6L9.3 26l1.8-4.8-4.6-4.2 5.6-1.5-2.4-5.5 5.8 2.2L18 6Z" fill="#ea580c" stroke="#fbbf24" stroke-width="1.2"/><circle cx="18" cy="18.5" r="3.6" fill="#2c170b" stroke="#fbbf24" stroke-width="1.2"/><path d="M18 16.5v2l1.6 1" stroke="#fbbf24" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    minimalist: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="0" fill="#000000"/><rect x="1" y="1" width="34" height="34" stroke="#ffffff" stroke-width="1.5"/><circle cx="18" cy="18" r="9.5" stroke="#ffffff" stroke-width="1.5"/><path d="M18 11.8V18l4.4 2.6" stroke="#ffffff" stroke-width="1.6" stroke-linecap="square"/></svg>`,
    hacker: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="5" fill="#021206"/><rect x="1.5" y="1.5" width="33" height="33" rx="4" stroke="#00ff66" stroke-width="1.5"/><path d="M9.5 13l5.5 5-5.5 5M17.5 23h9" stroke="#00ff66" stroke-width="2.2" stroke-linecap="square"/></svg>`,
    code: `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="36" height="36" rx="6" fill="#1e1e1e"/><rect x="1.2" y="1.2" width="33.6" height="33.6" rx="5" stroke="#3b82f6" stroke-width="1.4"/><path d="M13 12.5L7.5 18 13 23.5M23 12.5L28.5 18 23 23.5M19.8 11l-3.6 14" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };

  let dynamicManifestUrl = null;
  const themePngIconCache = new Map();

  function renderSvgToPngDataUrl(svgStr, size) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = size;
          c.height = size;
          const cx = c.getContext('2d');
          cx.drawImage(img, 0, 0, size, size);
          resolve(c.toDataURL('image/png'));
        } catch (_) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    });
  }

  function syncThemeLogoAndFavicon(theme) {
    const svg = THEME_LOGOS[theme] || THEME_LOGOS.standard;
    document.querySelectorAll('.brand-mark').forEach((el) => {
      el.innerHTML = svg;
    });
    const encoded = 'data:image/svg+xml,' + encodeURIComponent(svg);
    const favSvg = document.getElementById('favicon-svg');
    const favIco = document.getElementById('favicon-ico');
    if (favSvg) favSvg.setAttribute('href', encoded);
    if (favIco) favIco.setAttribute('href', encoded);

    // Dynamically update apple-touch-icon + PWA webmanifest so installed/downloaded app icon matches active theme!
    const applyPwaIcons = (pair) => {
      if (!pair || !pair.i192) return;
      const appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
      if (appleIcon) appleIcon.setAttribute('href', pair.i192);
      try {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0a0b0a';
        const manifest = {
          name: 'BCA Chrono',
          short_name: 'Chrono',
          description: 'Daily dashboard for Bergen County Academies: schedule, live bells, weather, faculty absences, buses, lunch, and AI study desk.',
          start_url: new URL('./', window.location.href).href,
          scope: new URL('./', window.location.href).href,
          display: 'standalone',
          orientation: 'any',
          background_color: bg,
          theme_color: bg,
          icons: [
            { src: pair.i192, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: pair.i512 || pair.i192, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
          ]
        };
        const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
        const nextUrl = URL.createObjectURL(blob);
        const link = document.querySelector('link[rel="manifest"]');
        if (link) {
          if (dynamicManifestUrl) { try { URL.revokeObjectURL(dynamicManifestUrl); } catch (_) {} }
          dynamicManifestUrl = nextUrl;
          link.setAttribute('href', nextUrl);
        }
      } catch (_) {}
    };

    if (themePngIconCache.has(theme)) {
      applyPwaIcons(themePngIconCache.get(theme));
    } else {
      Promise.all([renderSvgToPngDataUrl(svg, 192), renderSvgToPngDataUrl(svg, 512)]).then(([i192, i512]) => {
        if (!i192) return;
        const pair = { i192, i512 };
        themePngIconCache.set(theme, pair);
        if (activeTheme === theme) applyPwaIcons(pair);
      });
    }
  }

  /* ------------------------------------------------------------------------
     7c. Auto-Seasonal Holiday Theme Activation
     ------------------------------------------------------------------------ */
  function getSeasonalThemeForDate(d) {
    const m = d.getMonth(); // 0=Jan ... 11=Dec
    const day = d.getDate();
    if (m === 0) return 'new-year';
    if (m === 1) return 'valentines';
    if (m === 2) return 'pi-day';
    if (m === 3) return day <= 7 ? 'april-fools' : 'easter';
    if (m === 4) return 'cinco-de-mayo';
    if (m === 5) return 'juneteenth';
    if (m === 6) return 'independence-day';
    if (m === 7 || m === 8) return 'back-to-school';
    if (m === 9) return 'halloween';
    if (m === 10) return day <= 14 ? 'diwali' : 'thanksgiving';
    if (m === 11) return 'christmas';
    return null;
  }

  function applySeasonalThemeIfEnabled(forceNow) {
    let enabled = false;
    try { enabled = localStorage.getItem('bca_chrono_auto_holiday_v1') === '1'; } catch (_) {}
    if (!enabled) return;
    const seasonal = getSeasonalThemeForDate(new Date());
    if (!seasonal) return;
    if (forceNow || document.documentElement.dataset.specialTheme !== seasonal) {
      document.documentElement.dataset.specialTheme = seasonal;
      try {
        const raw = localStorage.getItem('bca_chrono_state_v1');
        if (raw) {
          const st = JSON.parse(raw);
          if (st && st.specialTheme !== seasonal) {
            st.specialTheme = seasonal;
            localStorage.setItem('bca_chrono_state_v1', JSON.stringify(st));
          }
        }
      } catch (_) {}
      // Also click matching picker if open so app.js state stays synced
      const btn = document.querySelector(`[data-special-theme-pick="${seasonal}"]`);
      if (btn && !btn.classList.contains('is-active')) btn.click();
    }
  }

  document.addEventListener('change', (e) => {
    const tog = e.target.closest('[data-auto-holiday-toggle]');
    if (!tog) return;
    try { localStorage.setItem('bca_chrono_auto_holiday_v1', tog.checked ? '1' : '0'); } catch (_) {}
    if (tog.checked) applySeasonalThemeIfEnabled(true);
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
    syncThemeLogoAndFavicon(theme);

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

    syncLiquidGlassElements();
    cancelAnimationFrame(lgSyncTimer);
    lgSyncTimer = requestAnimationFrame(syncLiquidGlassElements);
  }

  const rootObs = new MutationObserver(() => applyMasterTheme());
  rootObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-special-theme', 'data-theme'] });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      applySeasonalThemeIfEnabled(false);
      applyMasterTheme();
    });
  } else {
    applySeasonalThemeIfEnabled(false);
    applyMasterTheme();
  }
})();
