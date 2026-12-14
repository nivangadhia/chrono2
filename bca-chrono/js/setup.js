// --- BCA Chrono: post-sign-in setup checklist ---
// A skippable sheet that appears once per account when the three things that
// make Chrono useful are missing: a schedule, a starred bus, notifications.
(function () {
  'use strict';

  const SKIP_KEY = 'bca_chrono_setup_skipped_v1';
  const COMPLETE_KEY = 'bca_chrono_setup_complete_v1';

  function keyFor(base, uid) {
    return `${base}:${uid || 'device'}`;
  }

  function readFlag(base, uid) {
    try { return localStorage.getItem(keyFor(base, uid)) === '1'; } catch (error) { return false; }
  }

  function writeFlag(base, uid, value) {
    try {
      if (value) localStorage.setItem(keyFor(base, uid), '1');
      else localStorage.removeItem(keyFor(base, uid));
    } catch (error) { /* storage unavailable */ }
  }

  function stateSnapshot(appState) {
    const schedule = appState && appState.schedule ? appState.schedule : {};
    let classCount = 0;
    Object.keys(schedule).forEach(period => {
      Object.keys(schedule[period] || {}).forEach(day => {
        classCount += (schedule[period][day] || []).length;
      });
    });
    const starred = window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : [];
    const prefs = window.BCA_NOTIFY ? window.BCA_NOTIFY.getPrefs() : {};
    const permission = window.BCA_NOTIFY ? window.BCA_NOTIFY.permission() : 'unsupported';
    const notificationsOn = permission === 'granted' && prefs.bells !== false;
    const installed = window.BCA_PWA ? window.BCA_PWA.isStandalone() : false;
    return {
      classCount,
      hasSchedule: classCount > 0,
      starred,
      hasStarredBus: starred.length > 0,
      notificationsOn,
      permission,
      installed,
      done: classCount > 0 && starred.length > 0 && notificationsOn
    };
  }

  function taskRow(done, icon, title, copy, action, label) {
    return `
      <li class="setup-task${done ? ' is-done' : ''}">
        <span class="setup-task-icon" aria-hidden="true">
          <svg class="icon"><use href="#i-${done ? 'check' : icon}"></use></svg>
        </span>
        <span class="setup-task-copy">
          <strong>${title}</strong>
          <small>${copy}</small>
        </span>
        ${done
          ? '<span class="setup-task-state">Done</span>'
          : `<button class="btn btn-outline btn-sm" type="button" data-setup-action="${action}">${label}</button>`}
      </li>
    `;
  }

  function render(uid, appState) {
    const dialog = document.getElementById('setup-dialog');
    const body = document.getElementById('setup-dialog-body');
    if (!dialog || !body) return;
    const snap = stateSnapshot(appState);
    const total = 3;
    const doneCount = [snap.hasSchedule, snap.hasStarredBus, snap.notificationsOn].filter(Boolean).length;
    const percent = Math.round((doneCount / total) * 100);

    body.innerHTML = `
      <div class="setup-sheet">
        <div class="setup-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="Setup progress">
          <span style="width:${percent}%"></span>
        </div>
        <p class="setup-lede">${doneCount === total
          ? 'Everything is ready. Chrono will keep the day in order from here.'
          : `Three small things make Chrono genuinely useful. ${doneCount} of ${total} done.`}</p>
        <ul class="setup-tasks">
          ${taskRow(snap.hasSchedule, 'import', 'Add your timetable', snap.hasSchedule ? `${snap.classCount} class ${snap.classCount === 1 ? 'slot' : 'slots'} on file.` : 'Import PowerSchool or paste your schedule once.', 'import', 'Import')}
          ${taskRow(snap.hasStarredBus, 'star', 'Star your bus', snap.hasStarredBus ? snap.starred.slice(0, 3).join(', ') : 'Get a notification when its position changes.', 'bus', 'Pick a bus')}
          ${taskRow(snap.notificationsOn, 'bell', 'Turn on notifications', snap.permission === 'denied' ? 'Blocked in the browser. Enable it in site settings.' : 'Calendar reminders, bus updates, and bell warnings.', 'notify', 'Enable')}
        </ul>
        ${snap.installed ? '' : `
          <button class="setup-install" type="button" data-setup-action="install">
            <span class="setup-install-icon" aria-hidden="true"><svg class="icon"><use href="#i-download"></use></svg></span>
            <span><strong>Install Chrono as an app</strong><small>Full-screen window, home-screen icon, instant open.</small></span>
            <svg class="icon setup-install-arrow" aria-hidden="true"><use href="#i-chevron-right"></use></svg>
          </button>
        `}
        <div class="setup-foot">
          <button class="btn btn-ghost" type="button" data-setup-action="skip">Skip for now</button>
          <button class="btn btn-primary" type="button" data-setup-action="close">${doneCount === total ? 'Start using Chrono' : 'I’ll finish later'}</button>
        </div>
        <p class="setup-note">You can reopen this checklist any time from Settings.</p>
      </div>
    `;
    if (!dialog.open) dialog.showModal();
  }

  function maybeShow(appState, uid, options) {
    const opts = options || {};
    const snap = stateSnapshot(appState);
    if (snap.done) {
      writeFlag(COMPLETE_KEY, uid, true);
      return false;
    }
    if (!opts.force && (readFlag(SKIP_KEY, uid) || readFlag(COMPLETE_KEY, uid))) return false;
    render(uid, appState);
    return true;
  }

  function close(uid) {
    const dialog = document.getElementById('setup-dialog');
    if (dialog && dialog.open) dialog.close();
  }

  function skip(uid) {
    writeFlag(SKIP_KEY, uid, true);
    close(uid);
    document.dispatchEvent(new CustomEvent('bca:toast', { detail: { message: 'Setup skipped. You can reopen it from Settings.', type: 'info' } }));
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-setup-action]');
    if (!target) return;
    const action = target.dataset.setupAction;
    const appState = window.BCA_CHRONO ? window.BCA_CHRONO.state : null;
    const uid = appState && appState.cloud && appState.cloud.user ? appState.cloud.user.uid : 'device';

    if (action === 'skip') { skip(uid); return; }
    if (action === 'close') {
      if (window.BCA_SETUP) {
        const snap = stateSnapshot(appState);
        if (snap.done) writeFlag(COMPLETE_KEY, uid, true);
      }
      close(uid);
      return;
    }
    if (action === 'import') {
      close(uid);
      window.location.hash = '#/import';
      return;
    }
    if (action === 'bus') {
      close(uid);
      window.location.hash = '#/bus';
      return;
    }
    if (action === 'notify') {
      if (!window.BCA_NOTIFY) return;
      window.BCA_NOTIFY.requestPermission().then(result => {
        if (result === 'granted') {
          window.BCA_NOTIFY.setPrefs({ bells: true, calendar: true, bus: true, faculty: true, desktop: true });
          document.dispatchEvent(new CustomEvent('bca:toast', { detail: { message: 'Notifications on. Chrono will alert you here.', type: 'success' } }));
        } else if (result === 'denied') {
          document.dispatchEvent(new CustomEvent('bca:toast', { detail: { message: 'Notifications are blocked. Enable them in your browser site settings.', type: 'error' } }));
        }
        render(uid, appState);
        if (window.BCA_CHRONO && window.BCA_CHRONO.renderSettings) window.BCA_CHRONO.renderSettings();
      });
      return;
    }
    if (action === 'install') {
      if (window.BCA_PWA) window.BCA_PWA.openInstall();
    }
  });

  window.BCA_SETUP = {
    maybeShow,
    open: appState => maybeShow(appState, appState && appState.cloud && appState.cloud.user ? appState.cloud.user.uid : 'device', { force: true }),
    close,
    skip,
    snapshot: stateSnapshot
  };
})();
