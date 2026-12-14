// --- BCA Chrono: installable app (PWA) ---
// Keeps the browser install prompt, registers the service worker, and renders
// per-platform instructions when the browser does not expose a prompt.
(function () {
  'use strict';

  const INSTALLED_KEY = 'bca_chrono_installed_v1';
  let deferredPrompt = null;
  let installedThisSession = false;

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: window-controls-overlay)').matches
      || window.navigator.standalone === true;
  }

  function isIos() {
    const ua = window.navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && 'ontouchend' in document);
  }

  function isFirefox() {
    return /Firefox|FxiOS/i.test(window.navigator.userAgent || '');
  }

  function isSafari() {
    const ua = window.navigator.userAgent || '';
    return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|EdgiOS|Firefox|FxiOS/i.test(ua);
  }

  function platformLabel() {
    if (isIos()) return 'iPhone or iPad';
    if (isSafari()) return 'Safari';
    if (isFirefox()) return 'Firefox';
    return 'this browser';
  }

  function canInstall() {
    return !!deferredPrompt && !isStandalone();
  }

  function syncButtons() {
    const standalone = isStandalone();
    document.querySelectorAll('[data-install-app]').forEach(button => {
      button.hidden = standalone;
      button.setAttribute('aria-hidden', standalone ? 'true' : 'false');
      const label = button.querySelector('[data-install-label]');
      if (label) label.textContent = canInstall() ? 'Install app' : 'Add to home screen';
    });
    document.querySelectorAll('[data-install-state]').forEach(node => {
      node.textContent = standalone
        ? 'Installed. Chrono opens in its own window.'
        : canInstall()
          ? 'Ready to install on this device.'
          : `Use the ${platformLabel()} menu to add Chrono to your home screen.`;
    });
  }

  function renderInstallDialog() {
    const dialog = document.getElementById('install-dialog');
    const body = document.getElementById('install-dialog-body');
    if (!dialog || !body) return;

    const standalone = isStandalone();
    const steps = [];
    if (standalone) {
      steps.push('Chrono is already installed on this device. Open it from your dock, home screen, or app list.');
    } else if (isIos()) {
      steps.push('Open Chrono in Safari.');
      steps.push('Tap the Share button in the toolbar.');
      steps.push('Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.');
    } else if (isFirefox()) {
      steps.push('Open the Firefox menu (three lines).');
      steps.push('Choose <strong>Install</strong> or <strong>Add to Home Screen</strong>.');
    } else if (isSafari()) {
      steps.push('Open the Share menu in Safari.');
      steps.push('Choose <strong>Add to Dock</strong> (macOS) or <strong>Add to Home Screen</strong> (iOS).');
    } else {
      steps.push('Open the browser menu (three dots).');
      steps.push('Choose <strong>Install app</strong> or <strong>Install BCA Chrono</strong>.');
      steps.push('Confirm. Chrono opens in its own window and appears in your app list.');
    }

    body.innerHTML = `
      <div class="install-sheet">
        <div class="install-sheet-art" aria-hidden="true">
          <img src="icons/icon-192.png" alt="" width="72" height="72">
        </div>
        <div class="install-sheet-copy">
          <h3>Chrono, one tap away.</h3>
          <p>Install the app for a full-screen window, a home-screen icon, and a shell that opens instantly even on a weak connection. Your data stays exactly where it is.</p>
        </div>
        <ol class="install-steps">
          ${steps.map(step => `<li>${step}</li>`).join('')}
        </ol>
        <div class="install-actions">
          ${canInstall() ? `<button class="btn btn-primary" type="button" data-action="install-prompt">${'Install now'}</button>` : ''}
          <button class="btn btn-ghost" type="button" data-action="close-install">Done</button>
        </div>
        <p class="install-note">${standalone ? 'Installed on this device.' : 'Chrono stays a website too. You can remove the installed app at any time without losing your account.'}</p>
      </div>
    `;
    if (!dialog.open) dialog.showModal();
  }

  async function promptInstall() {
    if (!canInstall()) {
      renderInstallDialog();
      return false;
    }
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        installedThisSession = true;
        try { localStorage.setItem(INSTALLED_KEY, '1'); } catch (error) { /* storage unavailable */ }
        document.dispatchEvent(new CustomEvent('bca:toast', { detail: { message: 'Chrono is installing. Open it from your app list.', type: 'success' } }));
      }
      syncButtons();
      return choice && choice.outcome === 'accepted';
    } catch (error) {
      console.warn('Install prompt failed', error);
      renderInstallDialog();
      return false;
    }
  }

  function openInstall() {
    if (canInstall()) promptInstall();
    else renderInstallDialog();
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    syncButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedThisSession = true;
    try { localStorage.setItem(INSTALLED_KEY, '1'); } catch (error) { /* storage unavailable */ }
    syncButtons();
    document.dispatchEvent(new CustomEvent('bca:toast', { detail: { message: 'Chrono installed. Find it in your app list.', type: 'success' } }));
  });

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-action="install-prompt"]');
    if (!target) return;
    event.preventDefault();
    promptInstall();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then(registration => {
        registration.update().catch(() => {});
      }).catch(error => console.warn('Chrono service worker registration failed', error));
    });
  }

  window.BCA_PWA = {
    canInstall,
    promptInstall,
    openInstall,
    renderInstallDialog,
    isStandalone,
    platformLabel,
    syncButtons,
    get deferredPrompt() { return deferredPrompt; },
    get installedThisSession() { return installedThisSession; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncButtons);
  else syncButtons();
})();
