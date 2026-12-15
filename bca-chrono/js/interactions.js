/* ==========================================================================
   BCA Chrono — Tactile Micro-Interactions Engine (v70)
   1. Rolling Numeric Digits (< 500ms, respects prefers-reduced-motion)
   2. Isolated Icon Bounce & Brief Done-State Swap (zero layout shift)
   3. Press-and-Hold Peek Context Menu (normal tap untouched)
   4. Intentional Haptics (refresh / switches / completion / peek ONLY)
   5. Rare First-Moment Confetti Celebrations (stored once per milestone)
   ========================================================================== */
(function initChronoInteractions() {
  'use strict';

  const REDUCED_MOTION_MQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const MILESTONE_KEY = 'bca_chrono_milestones_v1';

  function reducedMotion() {
    return REDUCED_MOTION_MQ.matches;
  }

  /* ------------------------------------------------------------------------
     1. Intentional Haptics (no haptics on ordinary taps, scrolling, typing)
     ------------------------------------------------------------------------ */
  const haptics = {
    vibrate(pattern) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(pattern); } catch (_) {}
      }
    },
    light() { this.vibrate(10); },
    selection() { this.vibrate(6); },
    peek() { this.vibrate(14); },
    success() { this.vibrate([12, 42, 22]); }
  };

  /* ------------------------------------------------------------------------
     2. Rolling Numeric Digits (< 500ms, tabular-nums, skipped on Reduce Motion)
     ------------------------------------------------------------------------ */
  const trackedNumeric = new WeakMap();

  function renderRollingDigits(el, prevText, nextText) {
    if (reducedMotion()) return;
    if (!prevText || !nextText || prevText === nextText) return;
    if (!/\d/.test(nextText) || nextText.length > 24) return;
    // Skip if element already contains complex children other than our roll spans
    if (el.children.length > 0 && !el.querySelector('.chrono-digit-slot, .chrono-digit-wrap')) return;

    const prevChars = Array.from(prevText);
    const nextChars = Array.from(nextText);
    const offset = prevChars.length - nextChars.length;

    // Direction: roll up if numeric value increased, down if decreased
    const prevNum = parseFloat(prevText.replace(/[^0-9.-]/g, ''));
    const nextNum = parseFloat(nextText.replace(/[^0-9.-]/g, ''));
    const dirClass = (!Number.isNaN(prevNum) && !Number.isNaN(nextNum) && nextNum < prevNum)
      ? 'is-down'
      : 'is-up';

    const frag = document.createDocumentFragment();
    let changedAny = false;

    nextChars.forEach((ch, idx) => {
      const prevCh = prevChars[idx + offset];
      if (/\d/.test(ch) && ch !== prevCh) {
        changedAny = true;
        const slot = document.createElement('span');
        slot.className = `chrono-digit-slot ${dirClass}`;
        if (prevCh && /\d/.test(prevCh)) {
          const outSpan = document.createElement('span');
          outSpan.className = 'chrono-digit-out';
          outSpan.setAttribute('aria-hidden', 'true');
          outSpan.textContent = prevCh;
          slot.appendChild(outSpan);
        }
        const inSpan = document.createElement('span');
        inSpan.className = 'chrono-digit-in';
        inSpan.textContent = ch;
        slot.appendChild(inSpan);
        frag.appendChild(slot);
      } else {
        frag.appendChild(document.createTextNode(ch));
      }
    });

    if (changedAny) {
      el.dataset.chronoRolling = '1';
      el.innerHTML = '';
      el.appendChild(frag);
      clearTimeout(el._chronoRollTimer);
      el._chronoRollTimer = setTimeout(() => {
        if (el.dataset.chronoRolling === '1') {
          el.textContent = nextText;
          delete el.dataset.chronoRolling;
        }
      }, 300);
    }
  }

  const NUMERIC_SELECTOR = '.stat-value, #sidebar-countdown, .now-countdown, .now-timer, .now-clock, #bus-tab-count-buses, #bus-tab-count-lunch, #bus-star-count';

  function scanNumericChanges() {
    if (reducedMotion()) return;
    document.querySelectorAll(NUMERIC_SELECTOR).forEach(el => {
      if (el.dataset.chronoRolling === '1') return;
      const current = (el.textContent || '').trim();
      const previous = trackedNumeric.get(el);
      if (previous !== undefined && previous !== current) {
        renderRollingDigits(el, previous, current);
      }
      trackedNumeric.set(el, current);
    });
  }

  const numericObserver = new MutationObserver(() => {
    scanNumericChanges();
  });

  function startNumericObserver() {
    scanNumericChanges();
    const root = document.getElementById('app-shell') || document.body;
    if (root) {
      numericObserver.observe(root, { childList: true, subtree: true, characterData: true });
    }
  }

  /* ------------------------------------------------------------------------
     3. Tactile Icon Bounce & Brief Done-State Morph (nothing else moves)
     ------------------------------------------------------------------------ */
  function bounceIcon(el) {
    if (reducedMotion() || !el) return;
    const svg = el.matches('svg') ? el : el.querySelector('svg.icon, svg');
    if (!svg) return;
    svg.classList.remove('chrono-icon-bounce');
    void svg.getBoundingClientRect();
    svg.classList.add('chrono-icon-bounce');
    setTimeout(() => svg.classList.remove('chrono-icon-bounce'), 380);
  }

  function flashDoneCheck(btn) {
    if (!btn) return;
    const useEl = btn.querySelector('svg use');
    if (!useEl) return;
    const origHref = useEl.getAttribute('href') || useEl.getAttribute('xlink:href');
    if (!origHref || origHref === '#i-check') return;
    useEl.setAttribute('href', '#i-check');
    btn.classList.add('is-icon-confirmed');
    bounceIcon(btn);
    setTimeout(() => {
      useEl.setAttribute('href', origHref);
      btn.classList.remove('is-icon-confirmed');
    }, 950);
  }

  /* ------------------------------------------------------------------------
     4. Rare First-Moment Confetti Celebrations
     ------------------------------------------------------------------------ */
  function getMilestones() {
    try {
      return JSON.parse(localStorage.getItem(MILESTONE_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function launchConfetti(intensity) {
    if (reducedMotion()) return;
    const count = intensity === 'big' ? 95 : 55;
    const canvas = document.createElement('canvas');
    canvas.className = 'chrono-confetti-canvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#d7ff63';
    const colors = [accent, '#ffffff', '#ffd166', '#7cc4ff', '#ff7676', '#a8c7fa'];
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.38;

    const pieces = Array.from({ length: count }, () => {
      const angle = (Math.random() * Math.PI * 1.4) - Math.PI * 1.2;
      const speed = 5 + Math.random() * 11;
      return {
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
        vy: Math.sin(angle) * speed - 3,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        alpha: 1
      };
    });

    const start = performance.now();
    const duration = intensity === 'big' ? 1700 : 1250;

    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fade = elapsed > duration * 0.65 ? Math.max(0, 1 - (elapsed - duration * 0.65) / (duration * 0.35)) : 1;

      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.vx *= 0.985;
        p.rot += p.vrot;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      });

      if (elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(frame);
  }

  function celebrateFirstMoment(key, message, intensity) {
    const seen = getMilestones();
    if (seen[key]) return false;
    seen[key] = Date.now();
    try { localStorage.setItem(MILESTONE_KEY, JSON.stringify(seen)); } catch (_) {}
    haptics.success();
    launchConfetti(intensity || 'normal');
    if (message && typeof window.showToast === 'function') {
      window.showToast(message, 'success');
    }
    return true;
  }

  /* ------------------------------------------------------------------------
     5. Press-and-Hold Peek Context Menu (normal tap untouched)
     ------------------------------------------------------------------------ */
  let peekOverlay = null;
  let pressTimer = null;
  let pressStartX = 0;
  let pressStartY = 0;
  let suppressNextClick = false;

  function closePeek() {
    if (!peekOverlay) return;
    peekOverlay.classList.remove('is-open');
    const target = peekOverlay;
    peekOverlay = null;
    setTimeout(() => target.remove(), 180);
  }

  function buildPeekModel(el) {
    // 1. Schedule class card
    const clsEl = el.closest('.week-class, .week-mobile-card, .timeline-class');
    if (clsEl) {
      const title = (clsEl.querySelector('.week-class-title, .week-mobile-card-title, .timeline-class-title') || {}).textContent || 'Class';
      const meta = (clsEl.querySelector('.week-class-meta, .week-mobile-card-meta, .timeline-class-meta') || {}).textContent || '';
      const day = clsEl.dataset.day || '';
      const period = clsEl.dataset.period || '';
      const absent = clsEl.classList.contains('is-absent');
      return {
        eyebrow: [day, period ? (period === 'HR' ? 'Homeroom' : `Period ${period}`) : ''].filter(Boolean).join(' · ') || 'Schedule',
        title: title.replace(/\bNow\b/g, '').trim(),
        body: [meta, absent ? 'Faculty absence reported today' : ''].filter(Boolean).join(' · ') || 'Tap to edit details',
        actions: [
          { label: 'Edit class', icon: '#i-edit', run: () => clsEl.click() },
          { label: 'Add to planner', icon: '#i-plus', run: () => {
            const btn = document.querySelector('[data-action="add-planner"]');
            if (btn) btn.click();
            else window.location.hash = '#/planner';
          }}
        ]
      };
    }

    // 2. Bus card / row
    const busEl = el.closest('.bus-mobile-starred-card, .bus-mobile-other-row, .bus-row');
    if (busEl) {
      const starBtn = busEl.querySelector('[data-action="star-bus"]');
      const busName = (starBtn && starBtn.dataset.bus) || (busEl.querySelector('.bus-mobile-starred-name, .bus-mobile-other-name, .bus-row-name') || {}).textContent || 'Bus';
      const sub = (busEl.querySelector('.bus-mobile-starred-sub, .bus-mobile-other-sub, .bus-row-sub') || {}).textContent || '';
      const pos = (busEl.querySelector('.bus-mobile-pos, .bus-pos') || {}).textContent || '';
      const isStarred = !!(starBtn && starBtn.classList.contains('is-starred'));
      return {
        eyebrow: 'BCA Bus',
        title: busName.trim(),
        body: [sub.trim(), pos && pos.trim() !== '—' && pos.trim() !== '-' ? `Position ${pos.trim()}` : ''].filter(Boolean).join(' · '),
        actions: [
          ...(starBtn ? [{ label: isStarred ? 'Unstar bus' : 'Star bus', icon: '#i-star', run: () => starBtn.click() }] : []),
          { label: 'Refresh buses', icon: '#i-refresh', run: () => {
            const ref = document.getElementById('bus-refresh-btn');
            if (ref) ref.click();
          }}
        ]
      };
    }

    // 3. Planner item
    const plannerEl = el.closest('.planner-row, .ios-cal-agenda-item');
    if (plannerEl) {
      const editBtn = plannerEl.matches('[data-action="edit-planner"]') ? plannerEl : plannerEl.querySelector('[data-action="edit-planner"]');
      const checkBtn = plannerEl.querySelector('[data-action="toggle-planner-done"]');
      const title = (plannerEl.querySelector('.planner-row-title, span') || {}).textContent || 'Planner item';
      const meta = (plannerEl.querySelector('.planner-row-meta, small') || {}).textContent || '';
      const isDone = plannerEl.classList.contains('is-done');
      return {
        eyebrow: 'Planner',
        title: title.trim(),
        body: meta.trim() || 'Tap to edit item',
        actions: [
          ...(checkBtn ? [{ label: isDone ? 'Mark not done' : 'Mark complete', icon: '#i-check', run: () => checkBtn.click() }] : []),
          ...(editBtn ? [{ label: 'Edit item', icon: '#i-edit', run: () => editBtn.click() }] : [])
        ]
      };
    }

    // 4. Calendar day cell
    const calEl = el.closest('.ios-cal-cell:not(.is-outside), .month-cell:not(.is-outside)');
    if (calEl) {
      const dateKey = calEl.dataset.mobileMonthDay || (calEl.querySelector('[data-date]') && calEl.querySelector('[data-date]').dataset.date) || '';
      const pills = Array.from(calEl.querySelectorAll('.ios-cal-pill, .month-chip-text')).map(n => n.textContent.trim()).filter(Boolean);
      return {
        eyebrow: 'Calendar Day',
        title: dateKey || 'Selected day',
        body: pills.length ? pills.join(' · ') : 'No events scheduled on this day.',
        actions: [
          { label: 'Add planner item', icon: '#i-plus', run: () => {
            if (window.BCA_CHRONO && typeof window.BCA_CHRONO.openPlannerDialog === 'function') {
              window.BCA_CHRONO.openPlannerDialog(null, { date: dateKey });
            } else {
              const addBtn = calEl.querySelector('[data-action="add-planner"]') || document.querySelector('[data-action="add-planner"]');
              if (addBtn) addBtn.click();
            }
          }}
        ]
      };
    }

    return null;
  }

  function openPeek(model) {
    closePeek();
    haptics.peek();
    const wrap = document.createElement('div');
    wrap.className = 'chrono-peek-overlay';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = `
      <div class="chrono-peek-backdrop"></div>
      <div class="chrono-peek-sheet">
        <div class="chrono-peek-preview">
          <div class="chrono-peek-eyebrow">${escapeSafe(model.eyebrow)}</div>
          <div class="chrono-peek-title">${escapeSafe(model.title)}</div>
          ${model.body ? `<div class="chrono-peek-body">${escapeSafe(model.body)}</div>` : ''}
        </div>
        <div class="chrono-peek-menu">
          ${model.actions.map((act, i) => `
            <button class="chrono-peek-action" type="button" data-peek-idx="${i}">
              <svg class="icon" aria-hidden="true"><use href="${act.icon}"></use></svg>
              <span>${escapeSafe(act.label)}</span>
            </button>
          `).join('')}
          <button class="chrono-peek-action is-cancel" type="button" data-peek-close>
            <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
            <span>Dismiss</span>
          </button>
        </div>
      </div>
    `;

    wrap.addEventListener('click', e => {
      if (e.target.closest('.chrono-peek-backdrop') || e.target.closest('[data-peek-close]')) {
        closePeek();
        return;
      }
      const actBtn = e.target.closest('[data-peek-idx]');
      if (actBtn) {
        const idx = Number(actBtn.dataset.peekIdx);
        const action = model.actions[idx];
        closePeek();
        if (action && typeof action.run === 'function') {
          setTimeout(() => action.run(), 40);
        }
      }
    });

    document.body.appendChild(wrap);
    peekOverlay = wrap;
    requestAnimationFrame(() => wrap.classList.add('is-open'));
  }

  function escapeSafe(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Long-press detection (touch/pointer) — normal tap still opens immediately!
  document.addEventListener('pointerdown', e => {
    if (e.button && e.button !== 0) return;
    const model = buildPeekModel(e.target);
    if (!model) return;
    pressStartX = e.clientX;
    pressStartY = e.clientY;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      suppressNextClick = true;
      openPeek(model);
    }, 430);
  }, { passive: true });

  document.addEventListener('pointermove', e => {
    if (!pressTimer) return;
    if (Math.hypot(e.clientX - pressStartX, e.clientY - pressStartY) > 10) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }, { passive: true });

  ['pointerup', 'pointercancel', 'scroll'].forEach(ev => {
    document.addEventListener(ev, () => {
      clearTimeout(pressTimer);
      pressTimer = null;
    }, { passive: true });
  });

  // Also support right-click peek on desktop for peekable items
  document.addEventListener('contextmenu', e => {
    const model = buildPeekModel(e.target);
    if (!model) return;
    e.preventDefault();
    openPeek(model);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && peekOverlay) closePeek();
  });

  /* ------------------------------------------------------------------------
     6. Global Tactile Click Wiring (Bounce, Done-state, Haptics, First Moments)
     ------------------------------------------------------------------------ */
  const REFRESH_ACTIONS = new Set(['refresh-absences', 'refresh-bus', 'refresh-lunch', 'sync-now', 'sync-calendars', 'sync-calendar']);
  const SWITCH_ACTIONS = new Set(['set-bell', 'set-theme', 'set-accent', 'bus-tab', 'filter-faculty', 'filter-planner', 'filter-planner-course', 'filter-planner-month', 'filter-bus', 'toggle-planner-done-filter']);
  const CONFIRM_ACTIONS = new Set(['refresh-absences', 'refresh-bus', 'refresh-lunch', 'sync-now', 'paste-clipboard']);

  document.addEventListener('click', e => {
    if (suppressNextClick) {
      suppressNextClick = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const btn = e.target.closest('button, a.nav-link, a.mobile-tab, a.mobile-sheet-item, .accent-swatch');
    if (!btn) return;

    // Tactile icon bounce on every interactable icon button/link
    bounceIcon(btn);

    const action = btn.dataset.action || '';

    // Refresh start -> light haptic + brief check confirmation
    if (REFRESH_ACTIONS.has(action)) {
      haptics.light();
    }
    if (CONFIRM_ACTIONS.has(action)) {
      flashDoneCheck(btn);
    }

    // Switches / tabs / toggles -> selection tick
    if (
      SWITCH_ACTIONS.has(action) ||
      btn.hasAttribute('data-special-theme-pick') ||
      btn.hasAttribute('data-mobile-week-day') ||
      btn.hasAttribute('data-mobile-month-day') ||
      btn.classList.contains('settings-nav-link')
    ) {
      haptics.selection();
    }

    // Star bus -> selection tick + RARE first-star celebration
    if (action === 'star-bus') {
      const willStar = !btn.classList.contains('is-starred');
      haptics.selection();
      if (willStar) {
        celebrateFirstMoment('first_star_bus', 'First bus starred! It is now pinned at the top.', 'normal');
      }
    }

    // Complete planner task -> success buzz
    if (action === 'toggle-planner-done') {
      if (!btn.classList.contains('is-checked')) {
        haptics.success();
      } else {
        haptics.selection();
      }
    }

    // First Easter-Egg theme unlocked -> celebratory burst!
    if (btn.hasAttribute('data-special-theme-pick') && btn.dataset.specialThemePick !== 'standard') {
      celebrateFirstMoment('first_easter_theme', 'Easter-egg theme unlocked!', 'normal');
    }

    // First schedule import (commit replace / merge) -> BIG confetti celebration!
    if (action === 'commit-import-replace' || action === 'commit-import-merge') {
      celebrateFirstMoment('first_import', 'First schedule imported! Welcome to BCA Chrono.', 'big');
    }

    // First Gemini API key saved -> celebratory burst!
    if (action === 'save-ai-key') {
      const input = document.querySelector('[data-ai-key-input], #ai-key-input, input[name="aiKey"]');
      if (!input || (input.value && input.value.trim().length > 8)) {
        celebrateFirstMoment('first_gemini_key', 'Gemini API key connected!', 'normal');
      }
    }
  }, true);

  // Detect first-ever sign-in when auth-gate hides
  const authGate = document.getElementById('auth-gate');
  if (authGate) {
    let wasVisible = !authGate.hidden && getComputedStyle(authGate).display !== 'none';
    const authObserver = new MutationObserver(() => {
      const isNowHidden = authGate.hidden || authGate.classList.contains('is-hidden') || authGate.getAttribute('aria-hidden') === 'true';
      if (wasVisible && isNowHidden) {
        wasVisible = false;
        celebrateFirstMoment('first_sign_in', 'Welcome to BCA Chrono!', 'big');
      }
    });
    authObserver.observe(authGate, { attributes: true, attributeFilter: ['hidden', 'class', 'aria-hidden', 'style'] });
  }

  // Expose API for any direct calls
  window.BCA_INTERACTIONS = {
    haptics,
    bounceIcon,
    flashDoneCheck,
    launchConfetti,
    celebrateFirstMoment
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startNumericObserver);
  } else {
    startNumericObserver();
  }
})();


/* ------------------------------------------------------------------------
   7. Global Async Progress Bar (> 350ms fetch shows immediate feedback)
   ------------------------------------------------------------------------ */
(function initGlobalProgressBar() {
  if (typeof window.fetch !== 'function') return;
  const origFetch = window.fetch.bind(window);
  let active = 0;
  let showTimer = null;

  function setBar(visible) {
    const bar = document.getElementById('chrono-loading-bar');
    if (bar) bar.classList.toggle('is-active', visible);
  }

  window.fetch = function wrappedFetch() {
    active += 1;
    if (active === 1) {
      clearTimeout(showTimer);
      showTimer = setTimeout(() => {
        if (active > 0) setBar(true);
      }, 350);
    }
    return origFetch.apply(window, arguments).finally(() => {
      active = Math.max(0, active - 1);
      if (active === 0) {
        clearTimeout(showTimer);
        setBar(false);
      }
    });
  };
})();
