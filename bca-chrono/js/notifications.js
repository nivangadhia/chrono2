// --- BCA Chrono: notification center ---
// Local-only notification history for calendar events, starred buses, faculty
// changes, and bell times. Nothing here is uploaded; desktop notifications use
// the browser permission the student grants.
(function () {
  'use strict';

  const LIST_KEY = 'bca_chrono_notifications_v1';
  const READ_KEY = 'bca_chrono_notifications_read_v1';
  const PREFS_KEY = 'bca_chrono_notification_prefs_v1';
  const MAX_ITEMS = 80;

  const DEFAULT_PREFS = {
    bells: true,
    calendar: true,
    bus: true,
    faculty: true,
    desktop: true
  };

  const CATEGORY_META = {
    bell: { label: 'Bells', icon: 'bell', tone: 'accent' },
    calendar: { label: 'Calendar', icon: 'calendar', tone: 'accent' },
    bus: { label: 'Starred buses', icon: 'bus', tone: 'accent' },
    faculty: { label: 'Faculty', icon: 'users', tone: 'warning' },
    system: { label: 'Chrono', icon: 'info', tone: 'muted' }
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const value = JSON.parse(raw);
      return value == null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn('Could not save notification data', error);
    }
  }

  function getPrefs() {
    const saved = readJson(PREFS_KEY, {});
    return Object.assign({}, DEFAULT_PREFS, saved && typeof saved === 'object' ? saved : {});
  }

  function setPrefs(patch) {
    const next = Object.assign({}, getPrefs(), patch || {});
    writeJson(PREFS_KEY, next);
    document.dispatchEvent(new CustomEvent('bca:notification-prefs', { detail: next }));
    return next;
  }

  function list() {
    const saved = readJson(LIST_KEY, []);
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(item => item && item.id && item.title)
      .sort((a, b) => Number(b.at || 0) - Number(a.at || 0))
      .slice(0, MAX_ITEMS);
  }

  function lastReadAt() {
    return Number(readJson(READ_KEY, 0)) || 0;
  }

  function unreadCount() {
    const read = lastReadAt();
    return list().filter(item => Number(item.at || 0) > read).length;
  }

  function markAllRead() {
    writeJson(READ_KEY, Date.now());
    document.dispatchEvent(new CustomEvent('bca:notifications-changed', { detail: { unread: 0 } }));
  }

  function markReadAt(timestamp) {
    const value = Number(timestamp) || 0;
    if (value > lastReadAt()) {
      writeJson(READ_KEY, value);
      document.dispatchEvent(new CustomEvent('bca:notifications-changed', { detail: { unread: unreadCount() } }));
    }
  }

  function clearAll() {
    writeJson(LIST_KEY, []);
    writeJson(READ_KEY, 0);
    document.dispatchEvent(new CustomEvent('bca:notifications-changed', { detail: { unread: 0 } }));
  }

  function remove(id) {
    const next = list().filter(item => item.id !== id);
    writeJson(LIST_KEY, next);
    document.dispatchEvent(new CustomEvent('bca:notifications-changed', { detail: { unread: unreadCount() } }));
  }

  function permission() {
    return ('Notification' in window) ? Notification.permission : 'unsupported';
  }

  async function requestPermission() {
    if (!('Notification' in window)) return 'unsupported';
    try {
      return await Notification.requestPermission();
    } catch (error) {
      console.warn('Notification permission request failed', error);
      return permission();
    }
  }

  function push(item, options) {
    const opts = options || {};
    if (!item || !item.title) return null;
    const category = item.category || 'system';
    const prefs = getPrefs();
    if (prefs[category] === false) return null;

    const id = String(item.id || `${category}:${Date.now()}`);
    const at = Number(item.at || Date.now());
    const existing = list();
    const duplicate = existing.find(entry => entry.id === id);
    if (duplicate) return duplicate;

    const entry = {
      id,
      category,
      title: String(item.title),
      body: String(item.body || ''),
      at,
      route: item.route || '',
      meta: item.meta && typeof item.meta === 'object' ? item.meta : null
    };

    const next = [entry].concat(existing).slice(0, MAX_ITEMS);
    writeJson(LIST_KEY, next);
    document.dispatchEvent(new CustomEvent('bca:notifications-changed', { detail: { unread: unreadCount() } }));

    if (opts.desktop !== false && prefs.desktop && permission() === 'granted') {
      try {
        const sentKey = 'bca_chrono_desktop_sent_v1';
        const nowTs = Date.now();
        let skipDup = false;
        try {
          const prev = JSON.parse(localStorage.getItem(sentKey) || 'null');
          if (prev && prev.id === entry.id && (nowTs - prev.at) < 30000) skipDup = true;
          else localStorage.setItem(sentKey, JSON.stringify({ id: entry.id, at: nowTs }));
        } catch (_) {}
        if (!skipDup) {
          const note = new Notification(entry.title, {
            body: entry.body,
            tag: entry.id,
            renotify: false,
            icon: 'icons/icon-192.png',
            badge: 'icons/icon-192.png',
            silent: category === 'bus' || category === 'calendar',
            data: { route: entry.route }
          });
          note.onclick = () => {
            window.focus();
            if (entry.route && window.location.hash !== `#/${entry.route}`) window.location.hash = `#/${entry.route}`;
            note.close();
          };
        }
      } catch (error) {
        console.warn('Desktop notification failed', error);
      }
    }

    return entry;
  }

  function categoryMeta(category) {
    return CATEGORY_META[category] || CATEGORY_META.system;
  }

  function formatRelative(timestamp) {
    const delta = Math.max(0, Date.now() - Number(timestamp || 0));
    if (delta < 45 * 1000) return 'Just now';
    if (delta < 60 * 60 * 1000) return `${Math.round(delta / 60000)} min ago`;
    if (delta < 24 * 60 * 60 * 1000) return `${Math.round(delta / 3600000)} hr ago`;
    const date = new Date(Number(timestamp));
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  window.BCA_NOTIFY = {
    DEFAULT_PREFS,
    CATEGORY_META,
    list,
    unreadCount,
    lastReadAt,
    markAllRead,
    markReadAt,
    clearAll,
    remove,
    push,
    getPrefs,
    setPrefs,
    permission,
    requestPermission,
    categoryMeta,
    formatRelative
  };
})();
