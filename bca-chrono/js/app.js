// --- BCA Chrono: Main Application ---
// State, routing, persistence, live bells, weather, absences, editing, print,
// and optional lazy-loaded Firebase sync.

const APP_DAYS = (window.BCA_DAYS || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']).slice();
const APP_PERIODS = (window.BCA_PERIOD_ORDER || ['1', 'HR', '2', '3', '4', '5', '6', '7', '8', '9']).slice();

const BELL_SCHEDULE = {
  full: {
    '1': [480, 530],
    'HR': [534, 538],
    '2': [542, 592],
    '3': [596, 646],
    '4': [650, 700],
    '5': [704, 754],
    '6': [758, 808],
    '7': [812, 862],
    '8': [866, 916],
    '9': [920, 970]
  },
  half: {
    '1': [480, 505],
    'HR': [509, 518],
    '2': [522, 547],
    '3': [551, 576],
    '4': [580, 605],
    '5': [609, 634],
    '6': [638, 663],
    '7': [667, 692],
    '8': [696, 721],
    '9': [725, 750]
  }
};

const COLOR_SWATCHES = [
  { id: 'slate', name: 'Slate', hex: '#8b91a1' },
  { id: 'blue', name: 'Cobalt', hex: '#5b8def' },
  { id: 'indigo', name: 'Indigo', hex: '#8b7cf6' },
  { id: 'magenta', name: 'Magenta', hex: '#d96ab3' },
  { id: 'rose', name: 'Rose', hex: '#e06c75' },
  { id: 'red', name: 'Signal red', hex: '#d94f4f' },
  { id: 'orange', name: 'Orange', hex: '#e08a4b' },
  { id: 'amber', name: 'Amber', hex: '#d6a93f' },
  { id: 'olive', name: 'Olive', hex: '#b7c95c' },
  { id: 'green', name: 'Green', hex: '#7fbf6a' },
  { id: 'teal', name: 'Teal', hex: '#4fb3a5' },
  { id: 'sky', name: 'Sky', hex: '#6aa9d8' },
  { id: 'umber', name: 'Umber', hex: '#a58a6b' },
  { id: 'stone', name: 'Stone', hex: '#9a9fb0' }
];

const SPECIAL_THEMES = [
  { id: 'standard', name: 'Standard', desc: 'Classic Chrono · supports accent colors', group: 'standard', preview: ['#141613', '#22251f', 'var(--accent)'] },
  { id: 'new-year', name: "New Year's", desc: 'Jan · Midnight obsidian & champagne gold', group: 'easter', preview: ['#0a0c18', '#15192e', '#f5d061'] },
  { id: 'valentines', name: "Valentine's Day", desc: 'Feb · Velvet rose & blush silk', group: 'easter', preview: ['#1a0812', '#331024', '#ff4d88'] },
  { id: 'pi-day', name: 'Pi Day', desc: 'Mar · Blueprint cyan & geometric pi', group: 'easter', preview: ['#07131d', '#0f2538', '#38bdf8'] },
  { id: 'april-fools', name: "April Fools'", desc: 'Apr · Jester violet & electric lime', group: 'easter', preview: ['#160b24', '#2a1545', '#facc15'] },
  { id: 'easter', name: 'Easter', desc: 'Spring · Pastel meadow & lavender', group: 'easter', preview: ['#101b16', '#1c2e25', '#f9a8d4'] },
  { id: 'cinco-de-mayo', name: 'Cinco de Mayo', desc: 'May · Fiesta marigold, emerald & red', group: 'easter', preview: ['#190d0b', '#2c1713', '#16a34a'] },
  { id: 'juneteenth', name: 'Juneteenth', desc: 'Jun · Freedom red, black, green & gold', group: 'easter', preview: ['#140b0b', '#221410', '#eab308'] },
  { id: 'independence-day', name: 'Independence Day', desc: 'Jul · Star-spangled navy & crimson', group: 'easter', preview: ['#091224', '#132447', '#ef4444'] },
  { id: 'back-to-school', name: 'Back to School', desc: 'Aug · Chalkboard pine & notebook gold', group: 'easter', preview: ['#0c1712', '#172b21', '#f59e0b'] },
  { id: 'halloween', name: 'Halloween', desc: 'Oct · Midnight violet & glowing pumpkin', group: 'easter', preview: ['#110a18', '#1e1329', '#ff6b1a'] },
  { id: 'diwali', name: 'Diwali', desc: 'Nov · Royal indigo, saffron & diya gold', group: 'easter', preview: ['#130b20', '#241438', '#ff9f1c'] },
  { id: 'thanksgiving', name: 'Thanksgiving', desc: 'Nov · Warm hearth espresso & harvest amber', group: 'easter', preview: ['#18100c', '#291a12', '#e08a2e'] },
  { id: 'christmas', name: 'Christmas', desc: 'Dec · Evergreen pine, holly red & snow', group: 'easter', preview: ['#0b1a13', '#132a1e', '#e63946'] },
  { id: 'liquid-glass', name: 'Apple Liquid Glass', desc: 'Frosted refraction & specular glass', group: 'easter', preview: ['#0e1526', '#2a3c61', '#7cc4ff'] },
  { id: 'pixel', name: 'Google Pixel', desc: 'Material You frosted pastel pills', group: 'easter', preview: ['#161822', '#262b3d', '#a8c7fa'] },
  { id: 'minimalist', name: 'Minimalist', desc: 'No colors, no fluff — straight text', group: 'easter', preview: ['#0a0a0a', '#171717', '#ffffff'] },
  { id: 'hacker', name: 'Hacker', desc: 'CRT terminal & phosphor matrix green', group: 'easter', preview: ['#020803', '#071c0a', '#00ff66'] },
  { id: 'code', name: 'Code Mode', desc: 'Live JSX/CSS code bringing UI to life', group: 'easter', preview: ['#0d1117', '#161b22', '#58a6ff'] }
];

const STORAGE_KEY = 'bca_chrono_state_v1';
const WEATHER_CACHE_KEY = 'bca_chrono_weather_v1';
const ABSENCES_CACHE_KEY = 'bca_chrono_absences_v2';
const CLOUD_EMAIL_KEY = 'bca_chrono_cloud_email';
const WEATHER_REFRESH_MS = 15 * 60 * 1000;
const ABSENCES_REFRESH_MS = 2 * 60 * 1000;
const ALERT_WINDOW_SECONDS = 120;

const PLANNER_KINDS = [
  { id: 'homework', label: 'Homework', short: 'HW', icon: 'edit' },
  { id: 'assignment', label: 'Assignment', short: 'AS', icon: 'check' },
  { id: 'exam', label: 'Exam', short: 'EX', icon: 'alert' },
  { id: 'event', label: 'Event', short: 'EV', icon: 'calendar' },
  { id: 'date', label: 'Important date', short: 'DT', icon: 'flag' }
];
const PLANNER_KIND_IDS = PLANNER_KINDS.map(kind => kind.id);
const PLANNER_IMPACTS = [
  { id: 'none', label: 'No impact' },
  { id: 'no-school', label: 'No School' },
  { id: 'half-day', label: 'Half Day' }
];

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyArm1z9r_z0kLPztqTajOJp-xEXXeZAPRs',
  authDomain: 'bcaschedule-904b3.firebaseapp.com',
  projectId: 'bcaschedule-904b3',
  storageBucket: 'bcaschedule-904b3.firebasestorage.app',
  messagingSenderId: '441701647885',
  appId: '1:441701647885:web:0d885be45a9e74aeb13744',
  measurementId: 'G-XEEVJTG1RE'
};
const FIREBASE_VERSION = '10.14.1';

const state = {
  schedule: createEmptySchedule(),
  colors: {},
  bellMode: 'full',
  theme: 'system',
  accent: 'green',
  accentChosen: false,
  specialTheme: 'standard',
  alerts: { sound: true, desktop: true },
  rawInput: '',
  lastImportAt: null,
  weather: null,
  weatherFetchedAt: null,
  weatherError: null,
  weatherLoading: false,
  absences: [],
  absencesFetchedAt: null,
  absencesDocDate: null,
  absencesSyncStatus: null,
  absencesError: null,
  absencesLoading: false,
  absencesSource: 'sheet',
  bus: {
    buses: [],
    fetchedAt: null,
    expiry: null,
    error: null,
    loading: false,
    query: '',
    filter: 'all',
    tab: 'buses',
    selected: '',
    detail: null,
    detailLoading: false,
    detailError: null,
    historyBus: '',
    history: [],
    historyLoading: false,
    historyError: null,
    lunch: null,
    lunchFetchedAt: null,
    lunchError: null,
    lunchLoading: false,
    lunchDate: '',
    lunchHistory: []
  },
  route: 'today',
  today: 'Monday',
  now: new Date(),
  timerModel: null,
  lastDateKey: '',
  alertedPeriods: new Set(),
  facultyFilter: { query: '', scope: 'all', type: 'all' },
  planner: [],
  calendars: [],
  calendarDraft: { name: '', url: '', text: '' },
  savedAt: 0,
  plannerFilter: { kind: 'all', showDone: false, course: '', search: '', month: '' },
  plannerDialog: null,
  plannerImportDraft: '',
  weekOffset: 0,
  monthOffset: 0,
  importDraft: '',
  importPreview: null,
  importDirty: false,
  importMode: 'replace',
  settingsSection: 'appearance',
  classDialog: null,
  ai: {
    key: '',
    provider: 'gemini',
    model: '',
    tab: 'tutor',
    chat: [],
    chatDraft: '',
    chatBusy: false,
    chatError: null,
    math: [],
    mathDraft: '',
    mathImage: null,
    mathBusy: false,
    mathError: null,
    plan: {
      time: 'Weekdays 4:00 PM-6:00 PM and 7:30 PM-9:00 PM. Weekends 10:00 AM-1:00 PM.',
      help: '',
      busy: false,
      result: null,
      error: null,
      added: 0
    },
    practice: {
      source: '',
      count: 8,
      difficulty: 'mixed',
      busy: false,
      quiz: null,
      answers: {},
      graded: false,
      error: null
    },
    schoology: {
      raw: '',
      busy: false,
      items: [],
      error: null,
      model: '',
      rawOutput: ''
    },
    aiImport: {
      source: '',
      images: [],
      busy: false,
      items: [],
      error: null,
      model: '',
      rawOutput: ''
    },
    flashcards: {
      source: '',
      count: 8,
      busy: false,
      deck: null,
      error: null
    },
    studyGuide: {
      source: '',
      busy: false,
      guide: null,
      error: null
    },
    writingCoach: {
      assignment: '',
      draft: '',
      busy: false,
      feedback: null,
      error: null
    },
    concepts: {
      topic: '',
      level: 'high school',
      busy: false,
      explanation: null,
      error: null
    },
    youtubePlaylist: {
      topic: '',
      busy: false,
      playlist: null,
      playlistUrl: '',
      error: null
    },
    essayOutliner: {
      assignment: '',
      draft: '',
      busy: false,
      outline: null,
      error: null
    },
    gradeCalc: {
      currentGrade: '',
      targetGrade: '',
      weightRemaining: '',
      busy: false,
      result: null,
      error: null
    },
    testBusy: false,
    status: null
  },
  cloud: {
    user: null,
    status: 'local',
    lastSync: null,
    error: null,
    loading: false,
    initialized: false,
    listenerAttached: false,
    firebasePromise: null,
    syncTimer: null,
    applying: false,
    calendarUser: null,
    calendarToken: null,
    calendarBusy: false,
    calendarError: null,
    youtubeToken: null,
    youtubeError: null
  },
  firebase: null,
  authMode: 'signin',
  syncChoice: null,
  confirmResolver: null,
  importTimer: null,
  calendarTimer: null
};

const dom = {
  topbarDate: document.getElementById('topbar-date'),
  themeColor: document.getElementById('theme-color-meta'),
  settingsDialog: document.getElementById('settings-dialog'),
  settingsBody: document.getElementById('settings-body'),
  classDialog: document.getElementById('class-dialog'),
  classForm: document.getElementById('class-form'),
  classBody: document.getElementById('class-dialog-body'),
  classTitle: document.getElementById('class-dialog-title'),
  classEyebrow: document.getElementById('class-dialog-eyebrow'),
  classDelete: document.getElementById('class-delete-btn'),
  classSave: document.getElementById('class-save-btn'),
  plannerDialog: document.getElementById('planner-dialog'),
  plannerForm: document.getElementById('planner-form'),
  plannerBody: document.getElementById('planner-dialog-body'),
  plannerTitle: document.getElementById('planner-dialog-title'),
  plannerEyebrow: document.getElementById('planner-dialog-eyebrow'),
  plannerDelete: document.getElementById('planner-delete-btn'),
  plannerSave: document.getElementById('planner-save-btn'),
  plannerImportDialog: document.getElementById('planner-import-dialog'),
  plannerImportText: document.getElementById('planner-import-text'),
  plannerImportPreview: document.getElementById('planner-import-preview'),
  plannerImportButton: document.getElementById('planner-import-btn'),
  authDialog: document.getElementById('auth-dialog'),
  authBody: document.getElementById('auth-body'),
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmTitle: document.getElementById('confirm-title'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmEyebrow: document.getElementById('confirm-eyebrow'),
  confirmOk: document.getElementById('confirm-ok'),
  syncChoiceDialog: document.getElementById('sync-choice-dialog'),
  syncChoiceMessage: document.getElementById('sync-choice-message'),
  schoologyDialog: document.getElementById('schoology-dialog'),
  schoologyText: document.getElementById('schoology-text'),
  schoologyPreview: document.getElementById('schoology-preview'),
  schoologyConvertButton: document.getElementById('schoology-convert-btn'),
  schoologyImportButton: document.getElementById('schoology-import-btn'),
  schoologyCourseList: document.getElementById('schoology-course-list'),
  toastRegion: document.getElementById('toast-region'),
  printRoot: document.getElementById('print-root'),
  sidebarPhase: document.getElementById('sidebar-phase'),
  sidebarCountdown: document.getElementById('sidebar-countdown'),
  sidebarTitle: document.getElementById('sidebar-title'),
  sidebarBellLabel: document.getElementById('sidebar-bell-label'),
  syncStatus: document.getElementById('sync-status'),
  syncDot: document.getElementById('sync-dot'),
  main: document.getElementById('main-content'),

  authGate: document.getElementById('auth-gate'),
  authGateBody: document.getElementById('auth-gate-body'),
  appShell: document.getElementById('app-shell'),
  footerYear: document.getElementById('footer-year'),
  authGateYear: document.getElementById('auth-gate-year'),

  legalDialog: document.getElementById('legal-dialog'),
  legalDocNav: document.getElementById('legal-doc-nav'),
  legalDocViewport: document.getElementById('legal-doc-viewport'),
  legalTitle: document.getElementById('legal-title'),
  legalMeta: document.getElementById('legal-meta'),

  contactDialog: document.getElementById('contact-dialog'),
  contactForm: document.getElementById('contact-form'),
  contactTopic: document.getElementById('contact-topic'),
  contactName: document.getElementById('contact-name'),
  contactEmail: document.getElementById('contact-email'),
  contactMessage: document.getElementById('contact-message'),

  searchDialog: document.getElementById('search-dialog'),
  searchInput: document.getElementById('search-input'),
  searchResults: document.getElementById('search-results'),

  notificationDialog: document.getElementById('notification-dialog'),
  notificationList: document.getElementById('notification-list'),
  notificationFilters: document.getElementById('notification-filters'),
  notificationUnread: document.getElementById('notification-unread'),
  topbarAvatarInitial: document.getElementById('topbar-avatar-initial'),
  topbarBellLabel: document.getElementById('topbar-bell-label'),
  moreDialog: document.getElementById('more-dialog'),
  installDialog: document.getElementById('install-dialog'),
  setupDialog: document.getElementById('setup-dialog')
};

let audioContext = null;
let busRefreshTimer = null;

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

function init() {
  loadState();
  state.ai.key = window.BCA_AI ? window.BCA_AI.getKey() : '';
  applyTheme();


  bindEvents();
  setupRouting();
  state.now = new Date();
  state.today = getWeekdayName(state.now);
  state.lastDateKey = getDateKey(state.now);
  state.timerModel = getTimerModel(state.now);
  renderAll();
  startTimer();
  loadWeather();
  loadAbsences();
  setInterval(() => loadWeather(), WEATHER_REFRESH_MS);
  setInterval(() => loadAbsences(), ABSENCES_REFRESH_MS);
  exposeDebugApi();

  if (dom.footerYear) dom.footerYear.textContent = new Date().getFullYear();
  if (dom.authGateYear) dom.authGateYear.textContent = new Date().getFullYear();

  startCalendarRefresh();
  initBusFood();
  scheduleStarredBusWatch();
  runAuthGate();
  openCookieBanner();
}

/* --------------------------------------------------------------------------
   Persistence and migration
   -------------------------------------------------------------------------- */

function safeParse(value) {
  if (!value) return null;
  try { return JSON.parse(value); } catch (error) { return null; }
}

function sanitizeColors(input) {
  const output = {};
  if (!input || typeof input !== 'object') return output;
  Object.keys(input).forEach(key => {
    const value = input[key];
    if (typeof value !== 'string') return;
    const match = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!match) return;
    const hex = match[1].length === 3
      ? '#' + match[1].split('').map(ch => ch + ch).join('')
      : '#' + match[1];
    output[String(key)] = hex.toLowerCase();
  });
  return output;
}

function sanitizeAlerts(input) {
  return {
    sound: !input || input.sound !== false,
    desktop: !input || input.desktop !== false
  };
}

function makeId(prefix) {
  return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizePlanner(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const result = input.reduce((items, raw) => {
    if (!raw || typeof raw !== 'object') return items;
    const title = String(raw.title == null ? '' : raw.title).trim().slice(0, 120);
    if (!title) return items;
    const date = normalizeDateKey(raw.date);
    if (!date) return items;
    const kind = PLANNER_KIND_IDS.includes(raw.kind) ? raw.kind : 'event';
    const impact = raw.impact === 'no-school' || raw.impact === 'half-day' ? raw.impact : 'none';
    const course = String(raw.course == null ? '' : raw.course).trim().slice(0, 80);
    const notes = String(raw.notes == null ? '' : raw.notes).trim().slice(0, 500);
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : makeId('planner');
    const key = `${date}::${title.toLowerCase()}::${kind}::${impact}::${course.toLowerCase()}`;
    if (seen.has(key)) return items;
    seen.add(key);
    items.push({
      id,
      kind,
      title,
      course,
      date,
      notes,
      impact,
      done: !!raw.done,
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now()
    });
    return items;
  }, []);

  const overrides = new Map();
  result.forEach(item => {
    if (item.impact === 'none') return;
    if (!overrides.has(item.date)) overrides.set(item.date, []);
    overrides.get(item.date).push(item);
  });
  overrides.forEach(list => {
    const keep = list.find(item => item.impact === 'no-school') || list[0];
    list.forEach(item => {
      if (item !== keep) item.impact = 'none';
    });
  });

  return result.sort((a, b) => a.date.localeCompare(b.date) || plannerKindRank(a.kind) - plannerKindRank(b.kind) || a.title.localeCompare(b.title));
}

/* --------------------------------------------------------------------------
   Calendar subscriptions (webcal:// and .ics links)
   -------------------------------------------------------------------------- */

function calendarNameFromUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return host || 'Calendar';
  } catch (error) {
    return 'Calendar';
  }
}

function sanitizeCalendarEvents(input) {
  if (!Array.isArray(input)) return [];
  return input.reduce((events, raw) => {
    if (!raw || typeof raw !== 'object') return events;
    const start = Number(raw.start);
    if (!Number.isFinite(start)) return events;
    const rawEnd = Number(raw.end);
    events.push({
      uid: String(raw.uid == null ? '' : raw.uid).slice(0, 200),
      summary: String(raw.summary == null ? '' : raw.summary).trim().slice(0, 200) || 'Untitled event',
      description: String(raw.description == null ? '' : raw.description).slice(0, 400),
      location: String(raw.location == null ? '' : raw.location).slice(0, 120),
      url: String(raw.url == null ? '' : raw.url).slice(0, 500),
      start,
      end: Number.isFinite(rawEnd) && rawEnd >= start ? rawEnd : start + 3600000,
      allDay: !!raw.allDay
    });
    return events;
  }, []).sort((a, b) => a.start - b.start).slice(0, 300);
}

function sanitizeCalendars(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  return input.reduce((list, raw) => {
    if (!raw || typeof raw !== 'object') return list;
    const isPaste = raw.source === 'paste';
    const url = isPaste ? '' : (window.BCA_ICS ? window.BCA_ICS.normalizeUrl(raw.url) : String(raw.url || '').trim());
    if (!isPaste && !url) return list;
    if (url && seen.has(url)) return list;
    if (url) seen.add(url);
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : makeId('cal');
    list.push({
      id,
      name: String(raw.name == null ? '' : raw.name).trim().slice(0, 80) || (isPaste ? 'Pasted calendar' : calendarNameFromUrl(url)),
      url,
      source: isPaste ? 'paste' : 'link',
      color: /^#[0-9a-f]{6}$/i.test(String(raw.color || '')) ? String(raw.color).toLowerCase() : '',
      enabled: raw.enabled !== false,
      lastSync: Number.isFinite(Number(raw.lastSync)) ? Number(raw.lastSync) : 0,
      error: '',
      events: sanitizeCalendarEvents(raw.events)
    });
    return list;
  }, []).slice(0, 8);
}

function calendarSubscriptionsForCloud() {
  return state.calendars.map(calendar => {
    const base = {
      id: calendar.id,
      name: calendar.name,
      url: calendar.url,
      source: calendar.source === 'paste' ? 'paste' : 'link',
      color: calendar.color,
      enabled: calendar.enabled !== false,
      lastSync: calendar.lastSync || 0
    };
    // Pasted calendars have no link to re-fetch, so carry a capped event copy.
    if (base.source === 'paste') base.events = (calendar.events || []).slice(0, 150);
    return base;
  });
}

function getCalendarEventsBetween(startKey, endKey) {
  const events = [];
  state.calendars.forEach(calendar => {
    if (calendar.enabled === false) return;
    (calendar.events || []).forEach(event => {
      const eventStartKey = getDateKey(new Date(event.start));
      const eventEndKey = getDateKey(new Date(Math.max(event.start, event.end - 1)));
      if (eventEndKey < startKey || eventStartKey > endKey) return;
      events.push({ ...event, calendarId: calendar.id, calendarName: calendar.name });
    });
  });
  return events.sort((a, b) => a.start - b.start || a.summary.localeCompare(b.summary));
}

function getCalendarEventsForDate(dateKey) {
  return getCalendarEventsBetween(dateKey, dateKey);
}

function calendarDayStart(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(part => !Number.isFinite(part))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]).getTime();
}

function formatCalendarEventTime(event) {
  if (event.allDay) return 'All day';
  const start = new Date(event.start);
  const end = new Date(event.end);
  const startLabel = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const endLabel = end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (start.toDateString() === end.toDateString()) {
    return `${startLabel} - ${endLabel}`;
  }
  return startLabel;
}

function formatCalendarEventDetail(event) {
  return [formatCalendarEventTime(event), event.location, event.calendarName].filter(Boolean).join(' / ');
}

function loadState() {
  let saved = safeParse(localStorage.getItem(STORAGE_KEY));
  let migrated = false;

  if (!saved) {
    const legacy = readLegacyState();
    if (legacy) {
      saved = legacy;
      migrated = true;
    }
  }

  if (saved && typeof saved === 'object') {
    state.schedule = normalizeSchedule(saved.schedule);
    state.colors = sanitizeColors(saved.colors);
    state.bellMode = saved.bellMode === 'half' ? 'half' : 'full';
    state.theme = ['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : 'system';
    state.accent = COLOR_SWATCHES.some(s => s.id === saved.accent) ? saved.accent : 'green';
    state.accentChosen = saved.accentChosen === true;
    state.specialTheme = SPECIAL_THEMES.some(t => t.id === saved.specialTheme) ? saved.specialTheme : 'standard';
    // One-time migration: fresh/unedited installs used the Slate grey as default.
    if (!state.accentChosen && state.accent === 'slate') {
      state.accent = 'green';
      migrated = true;
    }
    state.alerts = sanitizeAlerts(saved.alerts);
    state.rawInput = typeof saved.rawInput === 'string' ? saved.rawInput : '';
    state.importDraft = state.rawInput;
    state.lastImportAt = saved.lastImportAt || null;
    state.planner = sanitizePlanner(saved.planner);
    state.calendars = sanitizeCalendars(saved.calendars);
    state.weekOffset = Number.isFinite(Number(saved.weekOffset)) ? Math.max(-52, Math.min(52, Math.round(Number(saved.weekOffset)))) : 0;
    state.monthOffset = Number.isFinite(Number(saved.monthOffset)) ? Math.max(-24, Math.min(24, Math.round(Number(saved.monthOffset)))) : 0;
    state.savedAt = Number.isFinite(Number(saved.savedAt)) ? Number(saved.savedAt) : 0;
    state.ai = restoreAiFromCloud(saved.ai);
  } else {
    state.schedule = createEmptySchedule();
  }

  const weatherCache = readCache(WEATHER_CACHE_KEY);
  if (weatherCache && weatherCache.data) {
    state.weather = weatherCache.data;
    state.weatherFetchedAt = weatherCache.fetchedAt || null;
  }
  const absencesCache = readCache(ABSENCES_CACHE_KEY);
  if (absencesCache && absencesCache.data && Array.isArray(absencesCache.data.absences)) {
    state.absences = absencesCache.data.absences;
    state.absencesDocDate = absencesCache.data.date || null;
    state.absencesSyncStatus = absencesCache.data.syncStatus || null;
    state.absencesFetchedAt = absencesCache.fetchedAt || null;
  }

  if (migrated) persist();
}

function readLegacyState() {
  const get = key => { try { return localStorage.getItem(key); } catch (error) { return null; } };
  const scheduleRaw = safeParse(get('bca_sched_v12')) || safeParse(get('ps_schedule_data')) || safeParse(get('bca_schedule_v12'));
  const colorsRaw = safeParse(get('bca_colors_v12')) || safeParse(get('bca_course_colors'));
  const rawInput = get('bca_raw_input') || get('ps_raw_input') || '';
  const bellRaw = get('bca_bell_mode');
  const bellMode = bellRaw === 'half' ? 'half' : 'full';
  const themeRaw = get('bca_theme_v12');
  const theme = ['light', 'dark', 'system'].includes(themeRaw) ? themeRaw : 'system';
  const notificationsRaw = get('bca_notifications_enabled');
  let desktop = true;
  if (notificationsRaw === 'false' || notificationsRaw === '"false"') desktop = false;

  if (!scheduleRaw && !colorsRaw && !rawInput && !notificationsRaw && !bellRaw && !themeRaw) return null;
  return {
    schedule: scheduleRaw,
    colors: colorsRaw || {},
    bellMode,
    theme,
    alerts: { sound: true, desktop },
    rawInput
  };
}

function hasSavedCloudSession() {
  try { return !!localStorage.getItem(CLOUD_EMAIL_KEY); } catch (error) { return false; }
}

function persist() {
  if (!state.cloud.applying) state.savedAt = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 2,
      schedule: state.schedule,
      colors: state.colors,
      bellMode: state.bellMode,
      theme: state.theme,
      accent: state.accent,
      accentChosen: state.accentChosen,
      specialTheme: state.specialTheme || 'standard',
      alerts: state.alerts,
      rawInput: state.rawInput,
      lastImportAt: state.lastImportAt,
      planner: state.planner,
      calendars: sanitizeCalendars(state.calendars),
      ai: sanitizeAiForCloud(state.ai),
      weekOffset: state.weekOffset,
      monthOffset: state.monthOffset,
      savedAt: state.savedAt
    }));
  } catch (error) {
    console.warn('Could not save BCA Chrono state', error);
  }
  if (state.cloud.user && !state.cloud.applying) scheduleCloudSave();
}

function stripUndefined(value) {
  // Firestore rejects `undefined` anywhere in a document, so remove it recursively.
  if (Array.isArray(value)) {
    return value.map(stripUndefined).filter(item => item !== undefined);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    Object.keys(value).forEach(key => {
      const cleaned = stripUndefined(value[key]);
      if (cleaned !== undefined) out[key] = cleaned;
    });
    return out;
  }
  return value;
}

function friendlyCloudError(error) {
  const code = (error && error.code) || '';
  if (code === 'permission-denied') return 'The cloud rejected the save (permission denied). Sign out, sign back in, then sync again. Your local copy is safe.';
  if (code === 'unavailable') return 'The cloud is unreachable right now (offline or blocked network). Chrono keeps your local copy and will retry.';
  if (code === 'resource-exhausted') return 'The cloud save hit a size or quota limit. Your local copy is safe; trim old AI chat history to shrink the save.';
  if (code === 'failed-precondition') return 'Cloud Firestore is not ready for this project yet. Your local copy is safe; try again later.';
  return 'Cloud save failed' + (code ? ' (' + code + ')' : '') + '. Your local copy is safe.';
}

function sanitizeAiForCloud(ai) {
  // Never persist the Gemini API key in local state or cloud payloads.
  return {
    tab: ai.tab,
    provider: ai.provider,
    model: ai.model,
    chat: (ai.chat || []).map(message => ({
      role: message.role,
      text: message.text,
      at: message.at,
      model: message.model || ''
    })).slice(0, 200),
    math: (ai.math || []).map(message => ({
      role: message.role,
      text: message.text,
      at: message.at,
      model: message.model || ''
    })).slice(0, 200),
    plan: {
      time: ai.plan && ai.plan.time,
      help: ai.plan && ai.plan.help,
      result: ai.plan && ai.plan.result
    },
    practice: {
      source: ai.practice && ai.practice.source,
      count: ai.practice && ai.practice.count,
      difficulty: ai.practice && ai.practice.difficulty,
      quiz: ai.practice && ai.practice.quiz,
      answers: ai.practice && ai.practice.answers,
      graded: ai.practice && ai.practice.graded
    },
    schoology: {
      raw: ai.schoology && ai.schoology.raw,
      items: ai.schoology && ai.schoology.items,
      model: ai.schoology && ai.schoology.model
    },
    aiImport: {
      source: ai.aiImport && ai.aiImport.source,
      items: ai.aiImport && ai.aiImport.items,
      summary: ai.aiImport && ai.aiImport.summary,
      model: ai.aiImport && ai.aiImport.model
    },
    flashcards: {
      source: ai.flashcards && ai.flashcards.source,
      count: ai.flashcards && ai.flashcards.count,
      deck: ai.flashcards && ai.flashcards.deck
    },
    studyGuide: {
      source: ai.studyGuide && ai.studyGuide.source,
      guide: ai.studyGuide && ai.studyGuide.guide
    },
    writingCoach: {
      assignment: ai.writingCoach && ai.writingCoach.assignment,
      draft: ai.writingCoach && ai.writingCoach.draft,
      feedback: ai.writingCoach && ai.writingCoach.feedback
    },
    concepts: {
      topic: ai.concepts && ai.concepts.topic,
      level: ai.concepts && ai.concepts.level,
      explanation: ai.concepts && ai.concepts.explanation
    },
    youtubePlaylist: {
      topic: ai.youtubePlaylist && ai.youtubePlaylist.topic,
      playlist: ai.youtubePlaylist && ai.youtubePlaylist.playlist,
      playlistUrl: ai.youtubePlaylist && ai.youtubePlaylist.playlistUrl
    }
  };
}

function restoreAiFromCloud(input) {
  const source = input && typeof input === 'object' ? input : {};
  const providerId = source.provider && window.BCA_AI.PROVIDERS.some(p => p.id === source.provider) ? source.provider : 'gemini';
  const providerDef = window.BCA_AI.PROVIDERS.find(p => p.id === providerId) || window.BCA_AI.PROVIDERS[0];
  const modelList = Array.isArray(providerDef.models) ? providerDef.models : [];
  return {
    tab: source.tab && AI_TABS.some(t => t.id === source.tab) ? source.tab : 'tutor',
    provider: providerId,
    // A saved model can go stale (retired, or moved to another provider) - fall back to the default.
    model: source.model && modelList.includes(source.model) ? source.model : (providerDef.defaultModel || ''),
    chat: Array.isArray(source.chat) ? source.chat.map(message => ({
      role: message.role,
      text: message.text,
      at: message.at,
      model: message.model || ''
    })).filter(Boolean) : [],
    math: Array.isArray(source.math) ? source.math.map(message => ({
      role: message.role,
      text: message.text,
      at: message.at,
      model: message.model || ''
    })).filter(Boolean) : [],
    plan: {
      time: source.plan && source.plan.time,
      help: source.plan && source.plan.help,
      result: source.plan && source.plan.result
    },
    practice: {
      source: source.practice && source.practice.source,
      count: source.practice && source.practice.count,
      difficulty: source.practice && source.practice.difficulty,
      quiz: source.practice && source.practice.quiz,
      answers: source.practice && source.practice.answers,
      graded: !!source.practice && !!source.practice.graded
    },
    schoology: {
      raw: source.schoology && source.schoology.raw,
      items: source.schoology && source.schoology.items,
      model: source.schoology && source.schoology.model
    },
    aiImport: {
      source: source.aiImport && source.aiImport.source,
      images: Array.isArray(source.aiImport && source.aiImport.images) ? source.aiImport.images : [],
      items: Array.isArray(source.aiImport && source.aiImport.items) ? source.aiImport.items : [],
      error: source.aiImport && source.aiImport.error,
      model: source.aiImport && source.aiImport.model,
      summary: source.aiImport && source.aiImport.summary
    },
    flashcards: {
      source: source.flashcards && source.flashcards.source,
      count: source.flashcards && source.flashcards.count,
      deck: source.flashcards && source.flashcards.deck,
      error: source.flashcards && source.flashcards.error
    },
    studyGuide: {
      source: source.studyGuide && source.studyGuide.source,
      guide: source.studyGuide && source.studyGuide.guide,
      error: source.studyGuide && source.studyGuide.error
    },
    writingCoach: {
      assignment: source.writingCoach && source.writingCoach.assignment,
      draft: source.writingCoach && source.writingCoach.draft,
      feedback: source.writingCoach && source.writingCoach.feedback,
      error: source.writingCoach && source.writingCoach.error
    },
    concepts: {
      topic: source.concepts && source.concepts.topic,
      level: source.concepts && source.concepts.level || 'high school',
      explanation: source.concepts && source.concepts.explanation,
      error: source.concepts && source.concepts.error
    },
    essayOutliner: {
      assignment: source.essayOutliner && source.essayOutliner.assignment,
      draft: source.essayOutliner && source.essayOutliner.draft,
      outline: source.essayOutliner && source.essayOutliner.outline,
      error: source.essayOutliner && source.essayOutliner.error
    },
    gradeCalc: {
      currentGrade: source.gradeCalc && source.gradeCalc.currentGrade,
      targetGrade: source.gradeCalc && source.gradeCalc.targetGrade,
      weightRemaining: source.gradeCalc && source.gradeCalc.weightRemaining,
      result: source.gradeCalc && source.gradeCalc.result,
      error: source.gradeCalc && source.gradeCalc.error
    },
    youtubePlaylist: {
      topic: source.youtubePlaylist && source.youtubePlaylist.topic,
      busy: false,
      playlist: source.youtubePlaylist && source.youtubePlaylist.playlist,
      playlistUrl: source.youtubePlaylist && source.youtubePlaylist.playlistUrl,
      error: source.youtubePlaylist && source.youtubePlaylist.error
    },
    testBusy: false,
    status: null
  };
}

function readCache(key) {
  const parsed = safeParse(localStorage.getItem(key));
  return parsed && parsed.data ? parsed : null;
}

function writeCache(key, data, fetchedAt) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, fetchedAt }));
  } catch (error) {
    console.warn('Could not cache BCA Chrono data', error);
  }
}

/* --------------------------------------------------------------------------
   Theme
   -------------------------------------------------------------------------- */

function resolveTheme() {
  if (state.theme === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return state.theme;
}

function applyTheme() {
  const resolved = resolveTheme();
  const special = SPECIAL_THEMES.some(t => t.id === state.specialTheme) ? state.specialTheme : 'standard';
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.accent = state.accent;
  document.documentElement.dataset.specialTheme = special;
  if (dom.themeColor) dom.themeColor.setAttribute('content', resolved === 'dark' ? '#0c0d0c' : '#f4f1e7');
  syncThemeButtons();
  syncAccentSwatches();
  updateFavicon(state.accent);
}

function setSpecialTheme(themeId) {
  if (!SPECIAL_THEMES.some(t => t.id === themeId)) return;
  state.specialTheme = themeId;
  persist();
  applyTheme();
  if (dom.settingsDialog && dom.settingsDialog.open) {
    renderSettings();
    scrollSettingsTo(`settings-${state.settingsSection || 'appearance'}`);
  }
}

function setAccent(accentId) {
  if (!COLOR_SWATCHES.some(s => s.id === accentId)) return;
  state.accent = accentId;
  state.accentChosen = true;
  persist();
  applyTheme();
  syncAccentSwatches();
}

function updateFavicon(accentId) {
  const swatch = COLOR_SWATCHES.find(s => s.id === accentId);
  if (!swatch) return;
  const hex = swatch.hex.replace('#', '');
  // Build an SVG favicon with the clock design, colored with the accent
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><circle cx="18" cy="18" r="10.4" stroke="${swatch.hex}" stroke-width="1.5" fill="none"/><path d="M18 11.4V18l4.6 2.7" stroke="${swatch.hex}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M18 6.8v1.8M29.2 18h-1.8M18 29.2v-1.8M6.8 18h1.8" stroke="${swatch.hex}" stroke-width="1.3" stroke-linecap="round" fill="none"/></svg>`;
  const dataUrl = 'data:image/svg+xml;base64,' + btoa(svg);
  const link = document.querySelector('link#favicon-svg');
  if (link) link.href = dataUrl;
  const icoLink = document.querySelector('link#favicon-ico');
  if (icoLink) icoLink.href = 'favicon.ico';
  // Also update any SVG icon references that use currentColor for the accent
  document.querySelectorAll('.brand-mark svg, .auth-gate-brand .brand-mark svg').forEach(el => {
    el.style.stroke = swatch.hex;
    el.style.fill = 'none';
  });
}

function syncAccentSwatches() {
  document.querySelectorAll('.accent-swatch').forEach(swatch => {
    const active = swatch.dataset.accent === state.accent;
    swatch.classList.toggle('is-active', active);
    swatch.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setTheme(theme) {
  if (!['light', 'dark', 'system'].includes(theme)) return;
  state.theme = theme;
  persist();
  applyTheme();
  syncThemeButtons();
}

function toggleTheme() {
  setTheme(resolveTheme() === 'dark' ? 'light' : 'dark');
}

function syncThemeButtons() {
  document.querySelectorAll('[data-action="set-theme"]').forEach(button => {
    const active = button.dataset.theme === state.theme;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  const toggle = document.querySelector('[data-action="toggle-theme"]');
  if (toggle) {
    const resolved = resolveTheme();
    toggle.innerHTML = icon(resolved === 'dark' ? 'sun' : 'moon');
    toggle.setAttribute('aria-label', resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    toggle.setAttribute('title', resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
}

if (window.matchMedia) {
  const themeQuery = window.matchMedia('(prefers-color-scheme: light)');
  const onThemeChange = () => { if (state.theme === 'system') applyTheme(); };
  if (themeQuery.addEventListener) themeQuery.addEventListener('change', onThemeChange);
  else if (themeQuery.addListener) themeQuery.addListener(onThemeChange);
}

/* --------------------------------------------------------------------------
   Routing
   -------------------------------------------------------------------------- */

function setupRouting() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

function handleRoute() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').split('?')[0];
  const route = ['today', 'week', 'planner', 'month', 'faculty', 'bus', 'import', 'ai'].includes(raw) ? raw : 'today';
  state.route = route;
  document.querySelectorAll('.view').forEach(view => {
    const active = view.dataset.view === route;
    view.hidden = !active;
    view.setAttribute('aria-hidden', active ? 'false' : 'true');
  });
  document.querySelectorAll('[data-route]').forEach(link => {
    const active = link.dataset.route === route;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = routeTitle(route) + ' / BCA Chrono';
  renderCurrentView();
  if (route === 'bus') ensureBusFood();
  else stopBusRefresh();
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'auto' });
}

function routeTitle(route) {
  return {
    today: 'Today',
    week: 'Week',
    planner: 'Planner',
    month: 'Month',
    faculty: 'Faculty absences',
    bus: 'Bus and food',
    import: 'Import',
    ai: 'AI Studio'
  }[route] || 'Today';
}

function navigate(route) {
  const target = `#/${route}`;
  if (window.location.hash === target) handleRoute();
  else window.location.hash = target;
}

/* --------------------------------------------------------------------------
   Formatting helpers
   -------------------------------------------------------------------------- */

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function icon(name, className) {
  return `<svg class="${className || 'icon'}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function getWeekdayName(date) {
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()];
}

function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDateLong(date) {
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatMonthDay(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTime(minutes) {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

function formatClock(date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatMinutesAway(totalSeconds) {
  const minutes = Math.max(0, Math.ceil(totalSeconds / 60));
  if (minutes <= 0) return 'less than a minute';
  if (minutes === 1) return '1 minute';
  return `${minutes} minutes`;
}

function formatRelativeTime(timestamp) {
  if (!timestamp) return 'not yet';
  const diff = Date.now() - timestamp;
  if (diff < 45000) return 'just now';
  if (diff < 3600000) return `${Math.max(1, Math.round(diff / 60000))} min ago`;
  return new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function shortDay(day) {
  return { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri' }[day] || day;
}

function formatDayList(days) {
  if (!days || !days.length) return 'All week';
  if (days.length >= 5) return 'All week';
  return days.map(shortDay).join(', ');
}

function formatWeekRange(dates) {
  if (!dates || !dates.length) return '';
  const first = dates[0];
  const last = dates[dates.length - 1];
  return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function getWeekDates(baseDate) {
  const base = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = base.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + offset);
  return [0, 1, 2, 3, 4].map(index => {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + index);
    return date;
  });
}

function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + Number(days || 0));
  return next;
}

function normalizeDateKey(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return getDateKey(value);
  const text = String(value == null ? '' : value).trim();
  if (!text) return null;
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
    if (date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3])) return getDateKey(date);
    return null;
  }
  match = text.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (match) {
    const year = match[3] ? (match[3].length === 2 ? 2000 + Number(match[3]) : Number(match[3])) : new Date().getFullYear();
    const date = new Date(year, Number(match[1]) - 1, Number(match[2]), 12);
    if (date.getFullYear() === year && date.getMonth() === Number(match[1]) - 1 && date.getDate() === Number(match[2])) return getDateKey(date);
    return null;
  }
  const cleaned = text.replace(/^(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\.?,?\s+/i, '');
  const monthNames = {
    january: 0, jan: 0,
    february: 1, feb: 1,
    march: 2, mar: 2,
    april: 3, apr: 3,
    may: 4,
    june: 5, jun: 5,
    july: 6, jul: 6,
    august: 7, aug: 7,
    september: 8, sep: 8, sept: 8,
    october: 9, oct: 9,
    november: 10, nov: 10,
    december: 11, dec: 11
  };
  match = cleaned.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (match) {
    const month = monthNames[match[1].toLowerCase()];
    if (month !== undefined) {
      const year = match[3] ? Number(match[3]) : new Date().getFullYear();
      const date = new Date(year, month, Number(match[2]), 12);
      if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === Number(match[2])) return getDateKey(date);
      return null;
    }
  }
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) return getDateKey(parsed);
  return null;
}

function parseDateKey(key) {
  const normalized = normalizeDateKey(key);
  if (!normalized) return null;
  const parts = normalized.split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12);
}

function formatPlannerDate(key, options) {
  const date = parseDateKey(key);
  if (!date) return '';
  return date.toLocaleDateString('en-US', options || { weekday: 'short', month: 'short', day: 'numeric' });
}

function plannerKindRank(kind) {
  const index = PLANNER_KIND_IDS.indexOf(kind);
  return index === -1 ? PLANNER_KIND_IDS.length : index;
}

function getPlannerKind(kind) {
  return PLANNER_KINDS.find(item => item.id === kind) || PLANNER_KINDS[PLANNER_KINDS.length - 1];
}

function getPlannerImpactLabel(impact) {
  const found = PLANNER_IMPACTS.find(item => item.id === impact);
  return found ? found.label : 'No impact';
}

function getPlannerItemsForDate(dateKey) {
  const key = normalizeDateKey(dateKey);
  if (!key) return [];
  return state.planner
    .filter(item => item.date === key)
    .sort((a, b) => Number(a.done) - Number(b.done) || plannerKindRank(a.kind) - plannerKindRank(b.kind) || a.title.localeCompare(b.title));
}

function getDateImpact(dateKey) {
  const key = normalizeDateKey(dateKey);
  const items = key ? getPlannerItemsForDate(key) : [];
  const noSchool = items.find(item => item.impact === 'no-school') || null;
  const halfDay = items.find(item => item.impact === 'half-day') || null;
  return {
    dateKey: key,
    items,
    noSchool: !!noSchool,
    halfDay: !!halfDay,
    noSchoolItem: noSchool,
    halfDayItem: halfDay
  };
}

function getBellModeForDate(dateKey) {
  return getDateImpact(dateKey).halfDay ? 'half' : state.bellMode;
}

function getBellForDate(dateKey) {
  return BELL_SCHEDULE[getBellModeForDate(dateKey)];
}

function getBellLabelForDate(dateKey) {
  const impact = getDateImpact(dateKey);
  if (impact.noSchool) return 'No school';
  if (impact.halfDay) return 'Half day';
  return bellModeLabel();
}

function isNoSchoolDate(dateKey) {
  return getDateImpact(dateKey).noSchool;
}

function getDisplayedWeekDates() {
  return getWeekDates(addDays(state.now, state.weekOffset * 7));
}

function getDisplayedMonthAnchor() {
  return new Date(state.now.getFullYear(), state.now.getMonth() + state.monthOffset, 1, 12);
}

function getPlannerItemsBetween(startKey, endKey) {
  const start = normalizeDateKey(startKey);
  const end = normalizeDateKey(endKey);
  if (!start || !end) return [];
  return state.planner
    .filter(item => item.date >= start && item.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.done) - Number(b.done) || plannerKindRank(a.kind) - plannerKindRank(b.kind) || a.title.localeCompare(b.title));
}

function getOpenPlannerCount(dateKey) {
  return getPlannerItemsForDate(dateKey).filter(item => !item.done && item.impact === 'none').length;
}

function getWeekOffsetForDate(dateKey) {
  const target = parseDateKey(dateKey);
  if (!target) return 0;
  const currentWeek = getWeekDates(state.now)[0];
  const targetWeek = getWeekDates(target)[0];
  return Math.round((targetWeek - currentWeek) / (7 * 86400000));
}

function isoWeekNumber(date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
}

function periodLabel(period) {
  return period === 'HR' ? 'Homeroom' : `Period ${period}`;
}

function bellModeLabel() {
  return state.bellMode === 'half' ? 'Half day' : 'Full day';
}

function getDayClasses(day) {
  const map = {};
  APP_PERIODS.forEach(period => {
    map[period] = (state.schedule[period] && state.schedule[period][day]) || [];
  });
  return map;
}

function countClassesForDay(day) {
  return APP_PERIODS.reduce((total, period) => total + ((state.schedule[period] && state.schedule[period][day]) || []).length, 0);
}

function hasAnyClasses() {
  return APP_PERIODS.some(period => APP_DAYS.some(day => ((state.schedule[period] && state.schedule[period][day]) || []).length > 0));
}

function getNextSchoolDay(date) {
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  for (let i = 1; i <= 60; i += 1) {
    cursor.setDate(cursor.getDate() + 1);
    const weekday = getWeekdayName(cursor);
    const dateKey = getDateKey(cursor);
    if (APP_DAYS.includes(weekday) && !isNoSchoolDate(dateKey)) {
      return {
        date: new Date(cursor),
        weekday,
        dateKey,
        bellMode: getBellModeForDate(dateKey),
        bell: getBellForDate(dateKey),
        bellLabel: getBellLabelForDate(dateKey)
      };
    }
  }
  return null;
}

function nextPeriodAfter(seconds, bell) {
  for (const period of APP_PERIODS) {
    if (bell[period][0] * 60 > seconds) return period;
  }
  return null;
}

function previousPeriodEndBefore(seconds, bell) {
  let previous = null;
  for (const period of APP_PERIODS) {
    if (bell[period][1] * 60 <= seconds) previous = period;
    else break;
  }
  return previous;
}

/* --------------------------------------------------------------------------
   Live timer model
   -------------------------------------------------------------------------- */

function getTimerModel(now) {
  const current = now || new Date();
  const weekday = getWeekdayName(current);
  const dateKey = getDateKey(current);
  const impact = getDateImpact(dateKey);
  const noSchool = impact.noSchool;
  const bellMode = impact.halfDay ? 'half' : state.bellMode;
  const schoolDay = APP_DAYS.includes(weekday) && !noSchool;
  const bell = BELL_SCHEDULE[bellMode];
  const nowSeconds = current.getHours() * 3600 + current.getMinutes() * 60 + current.getSeconds();
  const firstStart = bell['1'][0] * 60;
  const lastEnd = bell['9'][1] * 60;
  const dayClasses = schoolDay ? getDayClasses(weekday) : {};
  const classesToday = schoolDay
    ? APP_PERIODS.reduce((total, period) => total + (dayClasses[period] || []).length, 0)
    : 0;

  let phase = noSchool ? 'no-school' : 'weekend';
  let period = null;
  let nextPeriod = null;
  let countdownSeconds = 0;
  let progress = 0;
  let progressStart = null;
  let progressEnd = null;
  let inSchoolHours = false;

  if (schoolDay) {
    if (nowSeconds < firstStart) {
      phase = 'before';
      nextPeriod = '1';
      countdownSeconds = firstStart - nowSeconds;
      progressStart = firstStart;
      progressEnd = bell['1'][1];
    } else if (nowSeconds >= lastEnd) {
      phase = 'after';
    } else {
      inSchoolHours = true;
      for (const candidate of APP_PERIODS) {
        if (nowSeconds >= bell[candidate][0] * 60 && nowSeconds < bell[candidate][1] * 60) {
          period = candidate;
          break;
        }
      }
      if (period) {
        phase = 'class';
        const start = bell[period][0];
        const end = bell[period][1];
        countdownSeconds = end * 60 - nowSeconds;
        progressStart = start;
        progressEnd = end;
        progress = ((nowSeconds - start * 60) / ((end - start) * 60)) * 100;
        nextPeriod = nextPeriodAfter(nowSeconds, bell);
      } else {
        phase = 'passing';
        nextPeriod = nextPeriodAfter(nowSeconds, bell);
        const previous = previousPeriodEndBefore(nowSeconds, bell);
        if (nextPeriod) {
          const nextStart = bell[nextPeriod][0];
          countdownSeconds = nextStart * 60 - nowSeconds;
          if (previous) {
            progressStart = bell[previous][1];
            progressEnd = nextStart;
            progress = ((nowSeconds - bell[previous][1] * 60) / ((nextStart - bell[previous][1]) * 60)) * 100;
          }
        } else {
          phase = 'after';
        }
      }
    }
  }

  progress = Math.max(0, Math.min(100, progress || 0));

  const currentClasses = period ? (dayClasses[period] || []) : [];
  const nextClasses = nextPeriod ? (dayClasses[nextPeriod] || []) : [];
  const nextSchoolDay = (phase === 'weekend' || phase === 'no-school' || phase === 'after') ? getNextSchoolDay(current) : null;

  let nextOccurrence = null;
  if (phase === 'class' && nextPeriod) {
    nextOccurrence = { day: weekday, period: nextPeriod, classes: nextClasses, start: bell[nextPeriod][0] };
  } else if (phase === 'passing' && nextPeriod) {
    nextOccurrence = { day: weekday, period: nextPeriod, classes: nextClasses, start: bell[nextPeriod][0] };
  } else if (phase === 'before') {
    nextOccurrence = { day: weekday, period: '1', classes: dayClasses['1'] || [], start: firstStart / 60 };
  } else if (nextSchoolDay) {
    const nextMap = getDayClasses(nextSchoolDay.weekday);
    const firstFilled = APP_PERIODS.find(candidate => (nextMap[candidate] || []).length > 0) || '1';
    nextOccurrence = {
      day: nextSchoolDay.weekday,
      period: firstFilled,
      classes: nextMap[firstFilled] || [],
      start: nextSchoolDay.bell[firstFilled][0]
    };
  }

  let countdownDisplay;
  if (phase === 'class' || phase === 'passing' || phase === 'before') countdownDisplay = formatDuration(countdownSeconds);
  else if (phase === 'after') countdownDisplay = 'Complete';
  else if (phase === 'no-school') countdownDisplay = 'No school';
  else countdownDisplay = 'Weekend';

  const phaseLabel = {
    class: 'In session',
    passing: 'Passing',
    before: 'Before first bell',
    after: 'Day complete',
    weekend: 'Weekend',
    'no-school': 'No school'
  }[phase];

  const countdownUnit = {
    class: 'left in this period',
    passing: 'until next period',
    before: 'until first bell',
    after: 'last bell was ' + formatTime(bell['9'][1]),
    weekend: 'no classes today',
    'no-school': 'no classes today'
  }[phase];

  let caption = '';
  if (phase === 'class') caption = `${formatMinutesAway(countdownSeconds)} left`;
  else if (phase === 'passing') caption = `${formatMinutesAway(countdownSeconds)} until ${periodLabel(nextPeriod)}`;
  else if (phase === 'before') caption = `${formatMinutesAway(countdownSeconds)} until first bell`;

  const timerKey = [
    dateKey,
    bellMode,
    noSchool ? 'off' : 'on',
    phase,
    period || '',
    nextPeriod || '',
    currentClasses.map(cls => `${cls.title}|${cls.room}|${cls.teacher}`).join('~'),
    nextClasses.map(cls => `${cls.title}|${cls.room}|${cls.teacher}`).join('~'),
    nextSchoolDay ? nextSchoolDay.weekday : ''
  ].join('::');

  return {
    now: current,
    dateKey,
    weekday,
    schoolDay,
    noSchool,
    bellMode,
    bellLabel: noSchool ? 'No school' : impact.halfDay ? 'Half day' : bellModeLabel(),
    impact,
    bell,
    phase,
    phaseLabel,
    period,
    nextPeriod,
    currentClasses,
    nextClasses,
    classesToday,
    dayClasses,
    countdownSeconds,
    countdownDisplay,
    countdownUnit,
    caption,
    progress,
    progressStart,
    progressEnd,
    inSchoolHours,
    nextSchoolDay,
    nextOccurrence,
    firstStart,
    lastEnd,
    isEnding: phase === 'class' && countdownSeconds <= ALERT_WINDOW_SECONDS,
    timerKey
  };
}

/* --------------------------------------------------------------------------
   Timer loop and alerts
   -------------------------------------------------------------------------- */

function startTimer() {
  tick();
  setInterval(tick, 500);
}

function tick() {
  const now = new Date();
  const previous = state.timerModel;
  const model = getTimerModel(now);
  const dateChanged = model.dateKey !== state.lastDateKey;

  state.now = now;
  state.timerModel = model;

  if (dateChanged) {
    state.lastDateKey = model.dateKey;
    state.today = model.weekday;
    state.alertedPeriods.clear();
    renderChrome();
    if (['today', 'week', 'planner', 'month'].includes(state.route)) renderCurrentView();
    loadAbsences();
  } else if (!previous || previous.timerKey !== model.timerKey) {
    renderChrome();
    if (state.route === 'today' || state.route === 'week') renderCurrentView();
    else updateLiveTimerUI(model);
  } else {
    updateLiveTimerUI(model);
  }

  checkClassEndingAlert(model, previous);
  scanNotifications();
}

function updateLiveTimerUI(model) {
  const countdown = document.querySelector('[data-live-countdown]');
  if (countdown) countdown.textContent = model.countdownDisplay;

  const progress = document.querySelector('[data-live-progress]');
  if (progress) progress.style.width = `${model.progress}%`;

  const caption = document.querySelector('[data-live-caption]');
  if (caption) caption.textContent = model.caption || '';

  const clock = document.querySelector('[data-live-clock]');
  if (clock) clock.textContent = formatClock(model.now);

  const nowCard = document.querySelector('.now-card');
  if (nowCard) nowCard.classList.toggle('is-ending', model.isEnding);

  const holidayEl = document.querySelector('[data-live-holiday-countdown]');
  if (holidayEl) {
    const targetMs = Number(holidayEl.dataset.targetMs || 0);
    if (targetMs > 0) holidayEl.textContent = formatHolidayCountdown(targetMs - model.now.getTime());
  }

  renderSidebarTimer(model);
}

function renderSidebarTimer(model) {
  if (!dom.sidebarPhase || !dom.sidebarCountdown || !dom.sidebarTitle) return;
  dom.sidebarPhase.textContent = model.phaseLabel;
  dom.sidebarBellLabel.textContent = model.bellLabel || bellModeLabel();

  if (model.phase === 'class' || model.phase === 'passing' || model.phase === 'before') {
    dom.sidebarCountdown.textContent = model.countdownDisplay;
  } else if (model.phase === 'after') {
    dom.sidebarCountdown.textContent = 'Done';
  } else if (model.phase === 'no-school') {
    dom.sidebarCountdown.textContent = 'Off';
  } else {
    dom.sidebarCountdown.textContent = model.nextSchoolDay ? shortDay(model.nextSchoolDay.weekday) : 'Off';
  }

  const primary = model.phase === 'class' || model.phase === 'before'
    ? model.currentClasses[0] || model.nextClasses[0]
    : model.nextClasses[0];

  if (model.phase === 'class') {
    dom.sidebarTitle.textContent = primary
      ? primary.title + (model.currentClasses.length > 1 ? ` +${model.currentClasses.length - 1} more` : '')
      : 'Free period';
  } else if (model.phase === 'passing') {
    dom.sidebarTitle.textContent = primary
      ? `Next: ${primary.title} at ${formatTime(model.bell[model.nextPeriod][0])}`
      : 'Passing period';
  } else if (model.phase === 'before') {
    dom.sidebarTitle.textContent = primary
      ? `${primary.title} at ${formatTime(model.firstStart / 60)}`
      : `First bell at ${formatTime(model.firstStart / 60)}`;
  } else if (model.phase === 'after') {
    dom.sidebarTitle.textContent = `Last bell at ${formatTime(model.lastEnd / 60)}`;
  } else if (model.phase === 'no-school') {
    dom.sidebarTitle.textContent = model.nextSchoolDay
      ? `No school. Back ${model.nextSchoolDay.weekday}`
      : 'No school today';
  } else {
    dom.sidebarTitle.textContent = model.nextSchoolDay
      ? `Next school day: ${model.nextSchoolDay.weekday}`
      : 'No classes today';
  }
}

function checkClassEndingAlert(model, previous) {
  if (!state.alerts.sound && !state.alerts.desktop) return;

  // Two-minute warning: fires once per period, while the class is still running.
  if (model.phase === 'class' && model.period && model.currentClasses.length &&
    model.countdownSeconds > 0 && model.countdownSeconds <= ALERT_WINDOW_SECONDS) {
    const key = `${model.dateKey}:${model.period}:soon`;
    if (!state.alertedPeriods.has(key)) {
      state.alertedPeriods.add(key);
      if (state.alerts.sound) playChime('warning');
      if (window.BCA_NOTIFY) {
        window.BCA_NOTIFY.push({
          id: `bell:${key}`,
          category: 'bell',
          title: `BCA Chrono / ${periodLabel(model.period)}`,
          body: `${periodLabel(model.period)} ends in about 2 minutes.`,
          route: 'today',
          at: Date.now()
        }, { desktop: !!state.alerts.desktop });
      } else if (state.alerts.desktop) {
        notifyDesktop(`BCA Chrono / ${periodLabel(model.period)}`, `${periodLabel(model.period)} ends in about 2 minutes.`);
      }
      showToast(`${periodLabel(model.period)} ends in 2 minutes.`, 'info');
    }
  }

  // End-of-period bell: fires once, the first tick after the period ends.
  const endedPeriod = periodThatJustEnded(model, previous);
  if (!endedPeriod) return;
  const endKey = `${model.dateKey}:${endedPeriod}:end`;
  if (state.alertedPeriods.has(endKey)) return;
  state.alertedPeriods.add(endKey);

  if (state.alerts.sound) playChime('end');
  if (window.BCA_NOTIFY) {
    window.BCA_NOTIFY.push({
      id: `bell:${endKey}`,
      category: 'bell',
      title: `BCA Chrono / ${periodLabel(endedPeriod)}`,
      body: `${periodLabel(endedPeriod)} has ended.`,
      route: 'today',
      at: Date.now()
    }, { desktop: !!state.alerts.desktop });
  } else if (state.alerts.desktop) {
    notifyDesktop(`BCA Chrono / ${periodLabel(endedPeriod)}`, `${periodLabel(endedPeriod)} has ended.`);
  }
  showToast(`${periodLabel(endedPeriod)} ended.`, 'info');
}

// Returns the period whose end we just crossed between two timer ticks.
function periodThatJustEnded(model, previous) {
  if (!previous || previous.dateKey !== model.dateKey) return null;
  if (previous.phase !== 'class' || !previous.period || !previous.currentClasses.length) return null;
  if (previous.period !== model.period || model.phase !== 'class') return previous.period;
  return null;
}

function ensureAudioContext() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioContext) audioContext = new AudioCtor();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => { });
  return audioContext;
}

function playChime(kind) {
  const context = ensureAudioContext();
  if (!context) return;
  const start = context.currentTime;
  // The warning rises; the end-of-period bell falls, so the two are easy to tell apart.
  const notes = kind === 'end'
    ? [
      { frequency: 1174.66, offset: 0, length: 0.4 },
      { frequency: 880, offset: 0.18, length: 0.45 },
      { frequency: 659.25, offset: 0.36, length: 0.55 }
    ]
    : [
      { frequency: 880, offset: 0, length: 0.42 },
      { frequency: 1174.66, offset: 0.16, length: 0.5 }
    ];
  notes.forEach(note => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(note.frequency, start + note.offset);
    let volScale = 0.7;
    try {
      const savedVol = Number(localStorage.getItem('bca_chrono_chime_vol_v1'));
      if (Number.isFinite(savedVol)) volScale = Math.max(0, Math.min(1, savedVol / 100));
    } catch (_) { }
    gain.gain.setValueAtTime(0.0001, start + note.offset);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.16 * volScale), start + note.offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.offset + note.length);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start + note.offset);
    oscillator.stop(start + note.offset + note.length + 0.02);
  });
}

function notifyDesktop(title, body) {
  if (!('Notification' in window)) return;
  const dedupeKey = `${title}::${body}`;
  const tag = `bca-chrono-${hashString(dedupeKey)}`;
  try {
    const now = Date.now();
    const raw = localStorage.getItem('bca_chrono_last_notif_v1');
    if (raw) {
      const prev = JSON.parse(raw);
      if (prev && prev.key === dedupeKey && (now - prev.at) < 20000) return;
    }
    localStorage.setItem('bca_chrono_last_notif_v1', JSON.stringify({ key: dedupeKey, at: now }));
  } catch (_) { }
  const opts = { body, tag, renotify: false, silent: false };
  if (Notification.permission === 'granted') {
    try { new Notification(title, opts); } catch (error) { console.warn(error); }
    return;
  }
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        try { new Notification(title, opts); } catch (error) { console.warn(error); }
      }
    }).catch(() => { });
  }
}

/* --------------------------------------------------------------------------
   Schedule and color helpers
   -------------------------------------------------------------------------- */

function hashString(value) {
  let hash = 0;
  const text = String(value || '');
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

function getCourseColor(title) {
  if (state.colors[title]) return state.colors[title];
  return COLOR_SWATCHES[hashString(title) % COLOR_SWATCHES.length].hex;
}

function getCourseColorName(hex) {
  const swatch = COLOR_SWATCHES.find(item => item.hex.toLowerCase() === String(hex).toLowerCase());
  return swatch ? swatch.name : 'Custom';
}

function setCourseColor(title, hex) {
  if (!title) return;
  const clean = sanitizeColors({ [title]: hex })[title];
  if (!clean) return;
  if (state.colors[title] === clean) {
    syncSwatchGroups(title, clean);
    syncColorDots();
    return;
  }
  state.colors[title] = clean;
  persist();
  if (state.route === 'today' || state.route === 'week') renderCurrentView();
  syncSwatchGroups(title, clean);
  syncColorDots();
  if (typeof window.BCA_SYNC_THEME_UI === 'function') window.BCA_SYNC_THEME_UI();
}

function updatePendingColor(hex) {
  if (!state.classDialog) return;
  const clean = sanitizeColors({ pending: hex }).pending;
  if (!clean) return;
  state.classDialog.pendingColor = clean;
  state.classDialog.colorTouched = true;
  const title = state.classDialog.title || '__new__';
  syncSwatchGroups(title, clean);
  syncSwatchGroups('__new__', clean);
  const preview = document.querySelector('[data-class-color-preview]');
  if (preview) preview.style.setProperty('--course-color', clean);
  const label = document.querySelector('[data-class-color-name]');
  if (label) label.textContent = getCourseColorName(clean);
}

function syncSwatchGroups(title, hex) {
  document.querySelectorAll('.swatches').forEach(group => {
    if (group.dataset.swatchCourse !== title) return;
    group.querySelectorAll('.swatch').forEach(swatch => {
      const active = swatch.dataset.hex === hex;
      swatch.classList.toggle('is-active', active);
      swatch.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  });
}

function syncColorDots() {
  document.querySelectorAll('[data-color-dot-course]').forEach(dot => {
    const title = dot.dataset.colorDotCourse;
    dot.style.setProperty('--course-color', getCourseColor(title));
  });
}

function getCourses() {
  const courses = new Map();
  APP_PERIODS.forEach(period => {
    APP_DAYS.forEach(day => {
      ((state.schedule[period] && state.schedule[period][day]) || []).forEach(cls => {
        if (!courses.has(cls.title)) courses.set(cls.title, { title: cls.title, count: 0 });
        courses.get(cls.title).count += 1;
      });
    });
  });
  return Array.from(courses.values()).sort((a, b) => a.title.localeCompare(b.title));
}

function mergeSchedules(base, incoming) {
  const merged = normalizeSchedule(base);
  const roomKey = value => String(value || '').replace(/^rm:\s*/i, '').trim().toLowerCase();
  const teacherKey = value => normalizeTeacherSurname(value).toLowerCase();
  APP_PERIODS.forEach(period => {
    APP_DAYS.forEach(day => {
      const existing = merged[period][day];
      ((incoming[period] && incoming[period][day]) || []).forEach(cls => {
        const duplicate = existing.some(item => item.title === cls.title
          && roomKey(item.room) === roomKey(cls.room)
          && teacherKey(item.teacher) === teacherKey(cls.teacher));
        if (!duplicate) existing.push(cls);
      });
    });
  });
  return merged;
}

/* --------------------------------------------------------------------------
   Chrome rendering
   -------------------------------------------------------------------------- */

function renderAll() {
  renderChrome();
  renderCurrentView();
}

function renderCurrentView() {
  const view = document.getElementById(`view-${state.route}`);
  if (!view) return;
  if (state.route === 'today') view.innerHTML = renderToday();
  else if (state.route === 'week') view.innerHTML = renderWeek();
  else if (state.route === 'planner') view.innerHTML = renderPlanner();
  else if (state.route === 'month') view.innerHTML = renderMonth();
  else if (state.route === 'faculty') view.innerHTML = renderFaculty();
  else if (state.route === 'bus') view.innerHTML = renderBus();
  else if (state.route === 'import') view.innerHTML = renderImport();
  else if (state.route === 'ai') view.innerHTML = renderAi();
  syncColorDots();
  if (typeof window.BCA_SYNC_THEME_UI === 'function') window.BCA_SYNC_THEME_UI();
}

function renderChrome() {
  if (dom.topbarDate) dom.topbarDate.textContent = formatDateLong(state.now);
  renderNotificationChrome();
  if (dom.sidebarBellLabel) dom.sidebarBellLabel.textContent = bellModeLabel();
  document.title = `${routeTitle(state.route)} / BCA Chrono`;
  syncBellUI();
  syncThemeButtons();
  renderSyncStatus();
  renderSidebarTimer(state.timerModel || getTimerModel(state.now));
  document.querySelectorAll('[data-route]').forEach(link => {
    const active = link.dataset.route === state.route;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function syncBellUI() {
  document.querySelectorAll('[data-action="set-bell"]').forEach(button => {
    const active = button.dataset.bell === state.bellMode;
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.classList.toggle('is-active', active);
  });
}

function setBellMode(mode) {
  if (mode !== 'full' && mode !== 'half') return;
  if (state.bellMode === mode) return;
  state.bellMode = mode;
  persist();
  state.timerModel = getTimerModel(new Date());
  syncBellUI();
  renderSidebarTimer(state.timerModel);
  if (state.route === 'today' || state.route === 'week') renderCurrentView();
  showToast(`${bellModeLabel()} bell schedule selected.`, 'info');
}

function renderSyncStatus() {
  if (!dom.syncStatus || !dom.syncDot) return;
  let label = 'Local only';
  let dotClass = '';
  if (state.cloud.loading) {
    label = 'Connecting';
    dotClass = 'is-syncing';
  } else if (state.cloud.user) {
    if (state.cloud.status === 'syncing') {
      label = 'Syncing';
      dotClass = 'is-syncing';
    } else if (state.cloud.status === 'error') {
      label = 'Sync error';
      dotClass = 'is-error';
    } else if (state.cloud.status === 'choice') {
      label = 'Choose copy';
      dotClass = 'is-syncing';
    } else if (state.cloud.status === 'paused') {
      label = 'Sync paused';
    } else {
      label = 'Cloud sync';
      dotClass = 'is-live';
    }
  } else if (state.cloud.status === 'error') {
    label = 'Sync error';
    dotClass = 'is-error';
  }
  dom.syncStatus.textContent = label;
  dom.syncDot.className = `status-dot ${dotClass}`.trim();
  const button = dom.syncStatus.closest('button');
  if (button) button.title = state.cloud.user ? `Signed in as ${state.cloud.user.email}` : 'Cloud sync is optional';
}

/* --------------------------------------------------------------------------
   Today view
   -------------------------------------------------------------------------- */

function getHomeTimeMode(now) {
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const isWeekend = day === 0 || day === 6;
  const mins = now.getHours() * 60 + now.getMinutes();

  // 10:00 PM - 4:00 AM: Please go to sleep
  if (mins >= 22 * 60 || mins < 4 * 60) return 'sleep';
  // Weekends, nighttime (5:00 PM - 10:00 PM), or early morning (5:00 AM - 6:30 AM): next day's lunch
  if (isWeekend) return 'next-day-lunch';
  if (mins >= 17 * 60 && mins < 22 * 60) return 'next-day-lunch';
  if (mins >= 5 * 60 && mins < 6 * 60 + 30) return 'next-day-lunch';
  // 4:00 PM - 5:00 PM (weekdays): Buses
  if (mins >= 16 * 60 && mins < 17 * 60) return 'buses';
  // 7:00 AM - 9:00 AM (7am-8am + IGS/Homeroom): Absent teachers & today's lunch
  if (mins >= 7 * 60 && mins < 9 * 60) return 'morning-rush';
  // Regular school day
  return 'school-day';
}

function getNextSchoolDayDateKey(now, includeTodayIfBeforeSchool) {
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const mins = now.getHours() * 60 + now.getMinutes();
  const isWeekday = cursor.getDay() >= 1 && cursor.getDay() <= 5;
  if (!(includeTodayIfBeforeSchool && isWeekday && mins < 14 * 60)) {
    cursor = addDays(cursor, 1);
  }
  for (let i = 0; i < 7; i += 1) {
    const dow = cursor.getDay();
    const key = getDateKey(cursor);
    if (dow >= 1 && dow <= 5 && !getDateImpact(key).noSchool) return key;
    cursor = addDays(cursor, 1);
  }
  return getDateKey(cursor);
}

function renderHomeSleepCard() {
  return `
    <section class="rail-card home-sleep-card" aria-label="Sleep reminder">
      <div class="home-sleep-head">
        <span class="home-sleep-icon">${icon('moon')}</span>
        <div>
          <h2 class="home-sleep-title">Please go to sleep.</h2>
          <p class="home-sleep-copy">It&rsquo;s late — close Chrono, rest up, and your classes will be waiting for you in the morning.</p>
        </div>
      </div>
    </section>
  `;
}

function renderHomeLunchCard(targetMode) {
  const bus = state.bus;
  if (!bus.lunchFetchedAt && !bus.lunchLoading && typeof loadLunch === 'function') {
    setTimeout(() => loadLunch(false), 0);
  }
  const now = state.now;
  const dateKey = targetMode === 'today'
    ? getDateKey(now)
    : getNextSchoolDayDateKey(now, now.getHours() < 7);
  const day = typeof findLunchDay === 'function' ? findLunchDay(dateKey) : null;
  const isToday = dateKey === getDateKey(now);
  const heading = isToday ? "Today's lunch menu" : `Next school day's lunch`;
  const dateLabel = formatPlannerDate(dateKey, { weekday: 'short', month: 'short', day: 'numeric' });

  let body = '';
  if (bus.lunchLoading && !day) {
    body = `<div class="empty-inline"><span class="boot-spinner" style="display:inline-block;margin-right:6px;vertical-align:-2px;"></span> Loading lunch menu...</div>`;
  } else if (!day || !day.items || !day.items.length) {
    body = `<div class="empty-inline">No lunch menu posted for ${escapeHtml(dateLabel)} yet.</div>`;
  } else {
    const previewItems = day.items.slice(0, 5);
    body = `
      <div class="home-lunch-list">
        ${previewItems.map(item => `
          <div class="home-lunch-item">
            <span class="home-lunch-name">${escapeHtml(item.name)}</span>
            ${item.station ? `<span class="home-lunch-station">${escapeHtml(item.station)}</span>` : ''}
          </div>
        `).join('')}
        ${day.items.length > previewItems.length ? `<div class="empty-inline" style="padding:4px 0 0;">+ ${day.items.length - previewItems.length} more items</div>` : ''}
      </div>
    `;
  }

  return `
    <section class="rail-card home-lunch-card" aria-label="${escapeAttr(heading)}">
      <div class="rail-head">
        <span class="rail-title">${icon('list')} ${escapeHtml(heading)}</span>
        <button class="rail-link" type="button" data-home-go-lunch>Full menu ${icon('arrow-right')}</button>
      </div>
      <div class="home-card-sub">${escapeHtml(dateLabel)}</div>
      ${body}
    </section>
  `;
}

function renderHomeBusesCard() {
  const bus = state.bus;
  if (!bus.fetchedAt && !bus.loading && typeof loadBusData === 'function') {
    setTimeout(() => loadBusData(false), 0);
  }
  const starredSet = new Set(window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : []);
  const starredBuses = bus.buses.filter(item => starredSet.has(item.name));
  const arrivedTotal = bus.buses.filter(item => item.position).length;

  let body = '';
  if (bus.loading && !bus.buses.length) {
    body = `<div class="empty-inline"><span class="boot-spinner" style="display:inline-block;margin-right:6px;vertical-align:-2px;"></span> Checking live bus positions...</div>`;
  } else if (starredBuses.length) {
    body = `
      <div class="home-bus-list">
        ${starredBuses.map(item => {
      const arrived = !!item.position;
      return `
            <div class="home-bus-row${arrived ? ' is-arrived' : ''}">
              <div>
                <div class="home-bus-name">${escapeHtml(item.name)}</div>
                <div class="home-bus-sub">${arrived ? 'Arrived at BCA' : 'Not at BCA yet'}</div>
              </div>
              <span class="home-bus-pos${arrived ? ' is-arrived' : ''}">${arrived ? escapeHtml(item.position) : '—'}</span>
            </div>
          `;
    }).join('')}
      </div>
    `;
  } else {
    body = `<div class="empty-inline">${arrivedTotal} of ${bus.buses.length || 47} buses currently at BCA. Star your bus in Bus &amp; Food to pin it here.</div>`;
  }

  return `
    <section class="rail-card home-buses-card" aria-label="Dismissal bus tracker">
      <div class="rail-head">
        <span class="rail-title">${icon('bus')} Dismissal buses</span>
        <button class="rail-link" type="button" data-home-go-bus>All buses ${icon('arrow-right')}</button>
      </div>
      ${body}
    </section>
  `;
}

function getGregorianEasterDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day, 0, 0, 0, 0);
}

function getThanksgivingDate(year) {
  const nov1 = new Date(year, 10, 1);
  const offset = (4 - nov1.getDay() + 7) % 7;
  return new Date(year, 10, 1 + offset + 21, 0, 0, 0, 0);
}

function getDiwaliDate(year) {
  const known = {
    2025: [9, 20],
    2026: [10, 8],
    2027: [9, 29],
    2028: [9, 17],
    2029: [10, 5],
    2030: [9, 26]
  };
  const [m, d] = known[year] || [10, 1];
  return new Date(year, m, d, 0, 0, 0, 0);
}

function getHolidaySvgIcon(id) {
  const icons = {
    'new-year': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.1 5.8 5.9-1.7-3.6 4.9 5.6 2-5.6 2 3.6 4.9-5.9-1.7L12 22l-2.1-5.8-5.9 1.7 3.6-4.9-5.6-2 5.6-2-3.6-4.9 5.9 1.7L12 2Z"/></svg>',
    valentines: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.7-9.2-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.2 4.9c-1.7 4.3-9.2 9-9.2 9Z"/></svg>',
    'pi-day': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7v11M15 7v8.5a2.5 2.5 0 0 0 4 2"/></svg>',
    'april-fools': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 2 6 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/></svg>',
    easter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c4 0 6.5 6 6.5 10.8a6.5 6.5 0 1 1-13 0C5.5 9 8 3 12 3Z"/><path d="M6.3 12.5l3-1.8 2.7 1.8 2.7-1.8 3 1.8"/></svg>',
    'cinco-de-mayo': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/></svg>',
    juneteenth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.5 6.4 6.8.5-5.2 4.4 1.7 6.7L12 16.9l-5.8 3.6 1.7-6.7-5.2-4.4 6.8-.5L12 2.5Z"/></svg>',
    'independence-day': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="2.2"/></svg>',
    'back-to-school': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V6.5A2.5 2.5 0 0 1 6.5 4H20v16H6.5a2.5 2.5 0 0 0-2.5 2.5Z"/><path d="M8 8.5h8M8 12.5h6"/></svg>',
    halloween: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5c0-1.5 1-2.5 2.5-2.5"/><ellipse cx="12" cy="13.5" rx="8.5" ry="6.5"/><path d="M8.5 12h2M13.5 12h2M8.5 15.8c2 1.2 5 1.2 7 0"/></svg>',
    diwali: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 2.5 2.8 4.4 2.8 5.8a2.8 2.8 0 0 1-5.6 0C9.2 7.4 10 5.5 12 3Z"/><path d="M4.5 14h15a7.5 7.5 0 0 1-15 0Z"/></svg>',
    thanksgiving: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2 4.5 4.5-1.5-1.6 4 4.1 1.4-3.2 3.2 1.2 3.4-5-1.2V21h-4v-4.7l-5 1.2 1.2-3.4-3.2-3.2 4.1-1.4-1.6-4L10 7l2-4.5Z"/></svg>',
    christmas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L6.5 10.5h3L5.5 16h13l-4-5.5h3L12 3Z"/><path d="M12 16v5"/></svg>'
  };
  return icons[id] || icons['new-year'];
}

function getHolidayCountdowns(now) {
  const ref = now || new Date();
  const y = ref.getFullYear();
  const todayStart = new Date(y, ref.getMonth(), ref.getDate(), 0, 0, 0, 0).getTime();

  const defs = [
    { id: 'new-year', name: "New Year's", getDate: yr => new Date(yr, 0, 1) },
    { id: 'valentines', name: "Valentine's Day", getDate: yr => new Date(yr, 1, 14) },
    { id: 'pi-day', name: 'Pi Day', getDate: yr => new Date(yr, 2, 14) },
    { id: 'april-fools', name: "April Fools'", getDate: yr => new Date(yr, 3, 1) },
    { id: 'easter', name: 'Easter', getDate: getGregorianEasterDate },
    { id: 'cinco-de-mayo', name: 'Cinco de Mayo', getDate: yr => new Date(yr, 4, 5) },
    { id: 'juneteenth', name: 'Juneteenth', getDate: yr => new Date(yr, 5, 19) },
    { id: 'independence-day', name: 'Independence Day', getDate: yr => new Date(yr, 6, 4) },
    { id: 'back-to-school', name: 'Back to School', getDate: yr => new Date(yr, 7, 15) },
    { id: 'halloween', name: 'Halloween', getDate: yr => new Date(yr, 9, 31) },
    { id: 'diwali', name: 'Diwali', getDate: getDiwaliDate },
    { id: 'thanksgiving', name: 'Thanksgiving', getDate: getThanksgivingDate },
    { id: 'christmas', name: 'Christmas', getDate: yr => new Date(yr, 11, 25) }
  ];

  return defs.map(def => {
    let dt = def.getDate(y);
    if (dt.getTime() < todayStart) dt = def.getDate(y + 1);
    const diffDays = Math.round((dt.getTime() - todayStart) / 86400000);
    return {
      id: def.id,
      name: def.name,
      date: dt,
      targetMs: dt.getTime(),
      diffDays,
      dateLabel: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    };
  }).sort((a, b) => a.targetMs - b.targetMs);
}

function formatHolidayCountdown(ms) {
  if (ms <= 0) return 'Today';
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function renderHomeHolidayCountdownsCard() {
  const list = getHolidayCountdowns(state.now);
  const next = list[0];
  const rest = list.slice(1);
  const liveText = next.diffDays === 0
    ? 'Today!'
    : formatHolidayCountdown(next.targetMs - state.now.getTime());
  const isNextActive = state.specialTheme === next.id;

  return `
    <section class="rail-card holiday-countdown-card" aria-label="Holiday theme countdowns">
      <div class="rail-head">
        <span class="rail-title">${icon('spark')} Holiday countdowns</span>
        <button class="rail-link" type="button" data-special-theme-pick="${escapeAttr(next.id)}">${isNextActive ? 'Active' : 'Preview'}</button>
      </div>
      <div class="holiday-next-hero">
        <div class="holiday-next-top">
          <span class="holiday-svg-badge" aria-hidden="true">${getHolidaySvgIcon(next.id)}</span>
          <div class="holiday-next-copy">
            <strong>${escapeHtml(next.name)}</strong>
            <span>${escapeHtml(next.dateLabel)}</span>
          </div>
        </div>
        <div class="holiday-next-timer" data-live-holiday-countdown data-target-ms="${next.diffDays === 0 ? 0 : next.targetMs}">${escapeHtml(liveText)}</div>
      </div>
      <div class="holiday-mini-list">
        ${rest.map(h => {
    const active = state.specialTheme === h.id;
    return `
          <button type="button" class="holiday-mini-row${active ? ' is-active' : ''}" data-special-theme-pick="${escapeAttr(h.id)}" title="Activate ${escapeAttr(h.name)} theme">
            <span class="holiday-mini-left">
              <span class="holiday-mini-svg" aria-hidden="true">${getHolidaySvgIcon(h.id)}</span>
              <span class="holiday-mini-name">${escapeHtml(h.name)}</span>
            </span>
            <span class="holiday-mini-right">
              <span class="holiday-mini-date">${escapeHtml(h.dateLabel)}</span>
              <span class="holiday-mini-days">${h.diffDays === 0 ? 'Today' : `${h.diffDays}d`}</span>
            </span>
          </button>`;
  }).join('')}
      </div>
    </section>
  `;
}

function renderFluidTodayRail(affecting, model) {
  const mode = getHomeTimeMode(state.now);
  const facultyCard = renderFacultyWatch(affecting, model);
  const weatherCard = renderWeatherCard();
  const plannerCard = renderTodayPlanner(model);
  const calendarCard = renderTodayCalendarCard();
  const holidayCard = renderHomeHolidayCountdownsCard();

  if (mode === 'sleep') {
    return [
      renderHomeSleepCard(),
      renderHomeLunchCard('next'),
      plannerCard,
      holidayCard,
      weatherCard
    ].join('');
  }

  if (mode === 'buses') {
    return [
      renderHomeBusesCard(),
      renderHomeLunchCard('next'),
      plannerCard,
      holidayCard,
      weatherCard
    ].join('');
  }

  if (mode === 'morning-rush') {
    return [
      facultyCard,
      renderHomeLunchCard('today'),
      plannerCard,
      holidayCard,
      weatherCard,
      calendarCard
    ].join('');
  }

  if (mode === 'next-day-lunch') {
    return [
      renderHomeLunchCard('next'),
      plannerCard,
      holidayCard,
      weatherCard,
      facultyCard,
      calendarCard
    ].join('');
  }

  function isAfterLunch(now) {
    const mins = now.getHours() * 60 + now.getMinutes();
    const dayName = APP_DAYS[now.getDay() - 1] || state.today;
    const bell = getBellForDate(getDateKey(now));
    let lunchEnd = bell && bell['5'] ? bell['5'][1] : 12 * 60 + 34;

    if (dayName && state.schedule) {
      let foundLunchEnd = 0;
      APP_PERIODS.forEach(period => {
        const classes = (state.schedule[period] && state.schedule[period][dayName]) || [];
        if (classes.some(cls => /\blunch\b/i.test(cls.title || '')) && bell && bell[period]) {
          foundLunchEnd = Math.max(foundLunchEnd, bell[period][1]);
        }
      });
      if (foundLunchEnd > 0) lunchEnd = foundLunchEnd;
    }
    return mins >= lunchEnd;
  }

  // Regular school day (8:58 AM - 4:00 PM)
  const showLunch = !isAfterLunch(state.now);
  return [
    facultyCard,
    showLunch ? renderHomeLunchCard('today') : '',
    plannerCard,
    holidayCard,
    weatherCard,
    calendarCard
  ].join('');
}

function renderToday() {
  const model = state.timerModel || getTimerModel(state.now);
  const isSchoolDay = model.schoolDay;
  const noSchool = model.noSchool;
  const affecting = isSchoolDay ? absencesAffectingSchedule(state.absences, state.schedule, state.today) : [];
  const preview = !isSchoolDay;
  const displayDay = noSchool ? null : isSchoolDay ? state.today : (model.nextSchoolDay ? model.nextSchoolDay.weekday : 'Monday');
  const noSchedule = !hasAnyClasses();
  const halfDay = !!model.impact && model.impact.halfDay;

  const headSide = `
    <span class="badge${noSchool ? ' badge-warning' : halfDay ? ' badge-accent' : ''}">${icon(noSchool ? 'calendar' : 'bell')} ${noSchool ? 'No school' : halfDay ? 'Half day / ends ' + formatTime(model.bell['9'][1]) : bellModeLabel() + ' / 10 periods'}</span>
    ${noSchedule
      ? `<button class="btn btn-outline btn-sm" type="button" data-action="go-import">${icon('import')} Import schedule</button>`
      : ''}
  `;

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(todayHeadline(model))}</h1>
      </div>
      <div class="page-head-side">${headSide}</div>
    </div>
    ${halfDay ? `
      <div class="faculty-banner is-accent">
        ${icon('bell')}
        <div>Half Day is on the planner for today. Every period uses the half-day bell schedule and the day ends at ${formatTime(model.bell['9'][1])}.
          <button class="rail-link" type="button" data-action="edit-planner" data-id="${escapeAttr(model.impact.halfDayItem ? model.impact.halfDayItem.id : '')}">Review the event ${icon('arrow-right')}</button>
        </div>
      </div>
    ` : ''}
    <div class="today-layout">
      <div class="today-main">
        ${renderNowCard(model, affecting)}
        ${noSchool ? renderNoSchoolPanel(model) : renderTimeline(model, displayDay, preview, affecting)}
      </div>
      <aside class="today-rail" aria-label="Today at a glance">
        ${renderFluidTodayRail(affecting, model)}
      </aside>
    </div>
  `;
}

function todayHeadline(model) {
  if (model.noSchool) return 'No school today.';
  if (!hasAnyClasses()) return 'Your day, ready to be built.';
  if (model.phase === 'weekend') return 'The weekend, unhurried.';
  if (model.phase === 'before') return 'The day is about to start.';
  if (model.phase === 'passing') return 'Between bells.';
  if (model.phase === 'after') return 'The day is in the books.';
  return `${model.weekday}, in motion.`;
}

function todayLede(model, affecting) {
  if (model.noSchool) {
    const next = model.nextSchoolDay;
    if (!next) return 'A No School event is on the planner. The schedule is hidden for today.';
    return `A No School event is on the planner, so the timetable is hidden today. The next school day is ${next.weekday}${next.bellLabel === 'Half day' ? ' on the half-day schedule' : ''}.`;
  }
  if (!hasAnyClasses()) {
    return 'Import your PowerSchool schedule to see every period, teacher, and room in one precise view. The live bell clock works either way.';
  }
  if (model.phase === 'weekend') {
    const next = model.nextSchoolDay;
    if (!next) return 'No classes today.';
    const nextMap = getDayClasses(next.weekday);
    const first = APP_PERIODS.find(period => (nextMap[period] || []).length > 0);
    return `No classes today. ${next.weekday} starts at 8:00 AM${first ? ` with ${nextMap[first][0].title}` : ''}.`;
  }
  const absenceLine = affecting.length
    ? ` ${affecting.length} faculty ${affecting.length === 1 ? 'absence touches' : 'absences touch'} your schedule today.`
    : '';
  if (model.phase === 'before') {
    return `${model.classesToday} classes on the docket. First bell at ${formatTime(model.firstStart / 60)}.${absenceLine}`;
  }
  if (model.phase === 'class') {
    const end = model.period ? formatTime(model.bell[model.period][1]) : '';
    return `${model.classesToday} classes today. ${periodLabel(model.period)} ends at ${end}.${absenceLine}`;
  }
  if (model.phase === 'passing') {
    return `The next bell is at ${formatTime(model.bell[model.nextPeriod][0])}. ${periodLabel(model.nextPeriod)} is next.${absenceLine}`;
  }
  return `${model.classesToday} classes completed. Last bell at ${formatTime(model.lastEnd / 60)}.${absenceLine}`;
}

function renderNowCard(model, affecting) {
  const primary = model.currentClasses.find(Boolean) || null;
  const isText = model.phase === 'after' || model.phase === 'weekend' || model.phase === 'no-school';
  const currentAbsence = model.period
    ? affecting.find(absence => absence.affectedPeriods.includes(model.period)
      && model.currentClasses.some(cls => absenceAffectsClass(absence, cls, model.period, model.weekday)))
    : null;
  const noSchedule = !hasAnyClasses();

  let title = '';
  let meta = '';
  let extra = '';
  let actions = '';

  if (model.noSchool) {
    title = 'No school today';
    const next = model.nextSchoolDay;
    meta = `<span>${icon('calendar')} ${next ? `Next school day: ${escapeHtml(next.weekday)} at ${formatTime(next.bell['1'][0])}` : 'The planner has this date marked as No School.'}</span>`;
    actions = `<div class="now-empty-actions">
      <button class="btn btn-primary btn-sm" type="button" data-action="go-planner">${icon('planner')} Open planner</button>
      ${model.impact.noSchoolItem ? `<button class="btn btn-ghost btn-sm now-ghost" type="button" data-action="edit-planner" data-id="${escapeAttr(model.impact.noSchoolItem.id)}">${icon('edit')} Edit event</button>` : ''}
    </div>`;
  } else if (noSchedule) {
    title = 'No timetable yet';
    meta = `<span>${icon('clock')} The bell clock is live. Add your schedule to fill the frame.</span>`;
    actions = `<div class="now-empty-actions">
      <button class="btn btn-primary btn-sm" type="button" data-action="go-import">${icon('import')} Import schedule</button>
      <button class="btn btn-ghost btn-sm now-ghost" type="button" data-action="add-class" data-day="${model.weekday}" data-period="${model.period || '1'}">${icon('plus')} Add one class</button>
    </div>`;
  } else if (model.phase === 'class') {
    if (primary) {
      title = primary.title;
      meta = `
        <span>${icon('map-pin')} ${escapeHtml(primary.room || 'Room not set')}</span>
        ${primary.teacher ? `<span>${icon('user')} ${escapeHtml(primary.teacher)}</span>` : ''}
      `;
      const alsoInSlot = model.currentClasses.filter(Boolean).slice(1);
      if (alsoInSlot.length) {
        extra = `<div class="now-extra">Also in this slot: ${alsoInSlot.map(cls => escapeHtml(cls.title)).join(', ')}</div>`;
      }
    } else {
      title = 'Free period';
      meta = `<span>${icon('clock')} No class is scheduled in this slot.</span>`;
      actions = `<div class="now-empty-actions">
        <button class="btn btn-ghost btn-sm now-ghost" type="button" data-action="add-class" data-day="${model.weekday}" data-period="${model.period}">${icon('plus')} Add a class here</button>
      </div>`;
    }
  } else if (model.phase === 'passing') {
    const nextPrimary = model.nextClasses[0];
    if (nextPrimary) {
      title = nextPrimary.title;
      meta = `<span>${icon('clock')} Next: ${periodLabel(model.nextPeriod)} at ${formatTime(model.bell[model.nextPeriod][0])}</span>
        ${nextPrimary.room ? `<span>${icon('map-pin')} ${escapeHtml(nextPrimary.room)}</span>` : ''}`;
    } else {
      title = 'Passing period';
      meta = `<span>${icon('clock')} The next slot is open.</span>`;
    }
  } else if (model.phase === 'before') {
    const first = model.nextClasses[0];
    title = first ? first.title : 'First bell is coming';
    meta = `<span>${icon('bell')} ${periodLabel('1')} begins at ${formatTime(model.firstStart / 60)}</span>
      ${first && first.room ? `<span>${icon('map-pin')} ${escapeHtml(first.room)}</span>` : ''}`;
  } else if (model.phase === 'after') {
    title = 'The day is complete';
    meta = `<span>${icon('check')} ${model.classesToday} classes, all clocked out.</span>`;
  } else {
    title = 'No classes today';
    meta = model.nextSchoolDay
      ? `<span>${icon('calendar')} Next school day: ${model.nextSchoolDay.weekday} at ${formatTime(model.firstStart / 60)}</span>`
      : `<span>${icon('calendar')} Enjoy the break.</span>`;
  }

  const periodText = model.noSchool
    ? 'No School / Schedule hidden'
    : model.phase === 'class' && model.period
      ? `${periodLabel(model.period)} / ${formatTime(model.bell[model.period][0])} - ${formatTime(model.bell[model.period][1])}`
      : model.phase === 'passing' && model.nextPeriod
        ? `${periodLabel(model.nextPeriod)} next / ${formatTime(model.bell[model.nextPeriod][0])}`
        : model.phase === 'before'
          ? `${model.bellLabel} / First bell ${formatTime(model.firstStart / 60)}`
          : model.phase === 'after'
            ? `${model.bellLabel} / Last bell ${formatTime(model.lastEnd / 60)}`
            : 'Weekend / No bells';

  let progressHtml = '';
  if (model.phase === 'class' || model.phase === 'passing') {
    progressHtml = `
      <div class="now-progress">
        <div class="now-progress-head">
          <span>${model.phase === 'class' ? 'Period progress' : 'Passing'}</span>
          <span>${Math.round(model.progress)}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" data-live-progress style="width:${model.progress}%"></div></div>
        <div class="progress-labels">
          <span>${formatTime(model.progressStart)}</span>
          <span>${formatTime(model.progressEnd)}</span>
        </div>
        <div class="progress-caption" data-live-caption>${escapeHtml(model.caption)}</div>
      </div>`;
  } else {
    progressHtml = `
      <div class="now-progress">
        <div class="now-progress-head"><span>Bell schedule</span><span>${escapeHtml(model.bellLabel)}</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${model.phase === 'after' ? 100 : 0}%"></div></div>
        <div class="progress-labels">
          <span>First ${formatTime(model.firstStart / 60)}</span>
          <span>Last ${formatTime(model.lastEnd / 60)}</span>
        </div>
        <div class="progress-caption">${model.noSchool ? 'No school. The schedule is hidden for this date.' : model.phase === 'before' ? 'The first bell has not rung yet.' : model.phase === 'after' ? 'All ten periods are complete.' : 'No bells today.'}</div>
      </div>`;
  }

  const next = model.nextOccurrence;
  const nextHtml = next
    ? `<div class="now-next">
        <div class="now-next-label">Next</div>
        <div class="now-next-title">${periodLabel(next.period)} / ${escapeHtml(next.classes[0] ? next.classes[0].title : 'Open period')}</div>
        <div class="now-next-time">${escapeHtml(next.day)} at ${formatTime(next.start)}</div>
      </div>`
    : `<div class="now-next">
        <div class="now-next-label">Next</div>
        <div class="now-next-title">No more classes today</div>
        <div class="now-next-time">See you at the next bell.</div>
      </div>`;

  const footLeft = model.noSchool
    ? `${icon('calendar')} ${model.nextSchoolDay ? `Next school day ${model.nextSchoolDay.weekday}` : 'No school today'}`
    : model.phase === 'class' && model.period
      ? `${icon('bell')} Bell at ${formatTime(model.bell[model.period][1])}`
      : model.phase === 'passing' && model.nextPeriod
        ? `${icon('bell')} Next bell at ${formatTime(model.bell[model.nextPeriod][0])}`
        : model.phase === 'before'
          ? `${icon('bell')} First bell at ${formatTime(model.firstStart / 60)}`
          : model.phase === 'after'
            ? `${icon('check')} Last bell at ${formatTime(model.lastEnd / 60)}`
            : `${icon('calendar')} ${model.nextSchoolDay ? `Next school day ${model.nextSchoolDay.weekday}` : 'No classes today'}`;

  const footRight = currentAbsence
    ? `<span class="now-absence">${icon('alert')} Faculty absence reported</span>`
    : `<span class="now-foot-left">${icon('info')} ${escapeHtml(model.phase === 'class' ? 'Live bell countdown' : 'BCA bell schedule')}</span>`;

  return `
    <section class="now-card phase-${model.phase}${model.isEnding ? ' is-ending' : ''}" aria-labelledby="now-heading">
      <div class="now-kicker">
        <span class="now-phase">${model.phase === 'class' || model.phase === 'passing' ? '<span class="live-dot"></span>' : ''}${escapeHtml(model.phaseLabel)}</span>
        <span class="now-period">${escapeHtml(periodText)}</span>
      </div>
      <div class="now-layout">
        <div class="now-main">
          <div class="now-count-row">
            <div class="now-countdown${isText ? ' is-text' : ''}" data-live-countdown>${escapeHtml(model.countdownDisplay)}</div>
            <div class="now-count-label">${escapeHtml(model.countdownUnit)}</div>
          </div>
          <h2 class="now-title" id="now-heading">${escapeHtml(title)}</h2>
          <div class="now-meta">${meta}</div>
          ${extra}
          ${actions}
        </div>
        <div class="now-side">
          <div>
            <div class="now-clock-label">Local time</div>
            <div class="now-clock" data-live-clock>${formatClock(model.now)}</div>
          </div>
          ${progressHtml}
          ${nextHtml}
        </div>
      </div>
      <div class="now-foot">
        <span class="now-foot-left">${footLeft}</span>
        ${footRight}
      </div>
    </section>
  `;
}

function renderTimeline(model, day, preview, affecting) {
  const bell = preview && model.nextSchoolDay ? model.nextSchoolDay.bell : model.bell;
  const classesTotal = countClassesForDay(day);
  const filledPeriods = APP_PERIODS.filter(period => ((state.schedule[period] && state.schedule[period][day]) || []).length > 0).length;

  if (!classesTotal) {
    return `
      <section class="timeline-panel" aria-label="${preview ? 'Next school day' : 'Today'}">
        <div class="timeline-panel-head">
          <div>
            <div class="section-title">${icon('clock')} ${preview ? 'Next school day' : "Today's line-up"}</div>
            <div class="section-sub">${preview ? `${day} preview` : `${filledPeriods} of 10 periods filled`}</div>
          </div>
        </div>
        <div class="empty-state" style="border:0;border-radius:0;background:transparent;">
          <span class="empty-icon">${icon('calendar', 'icon icon-lg')}</span>
          <div class="empty-title">${hasAnyClasses() ? 'No classes on this day' : 'The timetable is empty'}</div>
          <p class="empty-copy">${hasAnyClasses()
        ? `Add a class to ${day} or switch to the week view to build the full timetable.`
        : 'Paste a PowerSchool export and the importer will map every period, room, and teacher.'}</p>
          <div class="empty-actions">
            ${hasAnyClasses()
        ? `<button class="btn btn-primary btn-sm" type="button" data-action="add-class" data-day="${day}" data-period="1">${icon('plus')} Add a class</button>`
        : `<button class="btn btn-primary btn-sm" type="button" data-action="go-import">${icon('import')} Import schedule</button>`}
            <button class="btn btn-ghost btn-sm" type="button" data-action="go-week">${icon('grid')} Open week</button>
          </div>
        </div>
      </section>
    `;
  }

  const nowSeconds = model.now.getHours() * 3600 + model.now.getMinutes() * 60 + model.now.getSeconds();
  const rows = APP_PERIODS.map(period => {
    const [start, end] = bell[period];
    const classes = (state.schedule[period] && state.schedule[period][day]) || [];
    const isNow = !preview && model.phase === 'class' && model.period === period;
    const isPast = !preview && model.phase !== 'before' && model.phase !== 'weekend' && nowSeconds >= end * 60;
    const periodAbsences = (!preview && day === state.today)
      ? affecting.filter(absence => absence.affectedPeriods.includes(period))
      : [];

    const classHtml = classes.length
      ? classes.map((cls, index) => renderClassItem(cls, day, period, index, periodAbsences)).join('')
      : `<div class="empty-slot">${icon('plus')} Open / add a class</div>`;

    return `
      <div class="timeline-row${isNow ? ' is-now' : ''}${isPast ? ' is-past' : ''}">
        <div class="timeline-time">
          <span class="timeline-time-start">${formatTime(start)}</span>
          <span class="timeline-time-end">${formatTime(end)}</span>
        </div>
        <div class="timeline-rail"><span class="timeline-dot"></span></div>
        <div class="timeline-body">
          <div class="timeline-row-head">
            <span class="period-name">${periodLabel(period)}</span>
            <span class="period-time-inline">${formatTime(start)} - ${formatTime(end)}</span>
            ${isNow ? '<span class="now-tag">Now</span>' : ''}
            <button class="add-inline" type="button" data-action="add-class" data-day="${day}" data-period="${period}">
              ${icon('plus')} Add
            </button>
          </div>
          <div class="class-stack">${classHtml}</div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="timeline-panel" aria-label="${preview ? 'Next school day' : 'Today'}">
      <div class="timeline-panel-head">
        <div>
          <div class="section-title">${icon('clock')} ${preview ? 'Next school day' : "Today's line-up"}</div>
          <div class="section-sub">${preview ? `${day} preview / ${classesTotal} classes` : `${classesTotal} classes / ${filledPeriods} of 10 periods`}</div>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="go-week">${icon('grid')} Open week</button>
      </div>
      <div class="timeline">${rows}</div>
    </section>
  `;
}

function renderClassItem(cls, day, period, index, periodAbsences) {
  const color = getCourseColor(cls.title);
  const absent = periodAbsences.some(absence => absenceAffectsClass(absence, cls, period, day));
  return `
    <button class="class-item${absent ? ' is-absent' : ''}" type="button"
      style="--course-color:${escapeAttr(color)}"
      data-action="edit-class" data-day="${day}" data-period="${period}" data-index="${index}"
      aria-label="Edit ${escapeAttr(cls.title)}, ${escapeAttr(cls.room || 'room not set')}${absent ? ', faculty absence reported' : ''}">
      <span class="class-color" aria-hidden="true"></span>
      <span class="class-copy">
        <span class="class-title">${escapeHtml(cls.title)}</span>
        <span class="class-meta">
          ${cls.room ? `<span>${icon('map-pin')} ${escapeHtml(cls.room)}</span>` : ''}
          ${cls.teacher ? `<span>${icon('user')} ${escapeHtml(cls.teacher)}</span>` : ''}
        </span>
        ${absent ? `<span class="class-absent">${icon('alert')} Faculty absence reported</span>` : ''}
      </span>
    </button>
  `;
}

function renderNoSchoolPanel(model) {
  const next = model.nextSchoolDay;
  const eventItem = model.impact && model.impact.noSchoolItem;
  const nextText = next
    ? `Next school day: ${escapeHtml(next.weekday)}, ${escapeHtml(formatPlannerDate(next.dateKey))}${next.bellLabel === 'Half day' ? ' on the half-day schedule' : ''}.`
    : 'No later school day is on the calendar yet.';

  return `
    <section class="timeline-panel no-school-panel" aria-label="No school today">
      <div class="no-school-mark" aria-hidden="true">${icon('calendar', 'icon icon-lg')}</div>
      <div class="no-school-copy">
        <p class="eyebrow">${icon('planner')} Planner / No School</p>
        <h2 class="no-school-title">The schedule is off for today.</h2>
        <p class="no-school-text">A No School event is on the planner for ${escapeHtml(formatPlannerDate(model.dateKey, { weekday: 'long', month: 'long', day: 'numeric' }))}. The timetable is hidden, and the live clock skips to the next school day.</p>
        <div class="no-school-next">${icon('arrow-right')} ${nextText}</div>
        <div class="no-school-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="go-planner">${icon('planner')} Open planner</button>
          ${eventItem ? `<button class="btn btn-outline btn-sm" type="button" data-action="edit-planner" data-id="${escapeAttr(eventItem.id)}">${icon('edit')} Edit No School event</button>` : ''}
          <button class="btn btn-ghost btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(model.dateKey)}">${icon('plus')} Add a date</button>
        </div>
      </div>
    </section>
  `;
}

function renderPlannerCompactItem(item) {
  const kind = getPlannerKind(item.kind);
  const impact = item.impact === 'no-school' ? 'No School' : item.impact === 'half-day' ? 'Half Day' : '';
  const meta = [impact, item.course].filter(Boolean).join(' / ');
  return `
    <button class="planner-mini kind-${kind.id}${item.done ? ' is-done' : ''}" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
      <span class="planner-mini-kind">${escapeHtml(kind.short)}</span>
      <span class="planner-mini-copy">
        <span class="planner-mini-title">${escapeHtml(item.title)}</span>
        <span class="planner-mini-meta">${escapeHtml(meta || kind.label)}</span>
      </span>
    </button>
  `;
}

function renderTodayPlanner(model) {
  const items = getPlannerItemsForDate(model.dateKey);
  const open = items.filter(item => !item.done || item.impact !== 'none');
  const body = open.length
    ? open.slice(0, 4).map(renderPlannerCompactItem).join('')
    : `<div class="empty-inline">Nothing due today. The next homework, exam, or date can live here.</div>`;
  return `
    <section class="rail-card" aria-label="Planner items for today">
      <div class="rail-head">
        <span class="rail-title">${icon('planner')} Today's planner</span>
        <button class="rail-link" type="button" data-action="go-planner">Open ${icon('arrow-right')}</button>
      </div>
      ${body}
      ${open.length > 4 ? `<div class="empty-inline" style="padding-bottom:0;">And ${open.length - 4} more.</div>` : ''}
      <button class="btn btn-outline btn-sm planner-rail-add" type="button" data-action="add-planner" data-date="${escapeAttr(model.dateKey)}">${icon('plus')} Add item</button>
    </section>
  `;
}

function renderWeatherCard() {
  const weather = state.weather;
  const hasWeather = !!weather;

  if (!hasWeather) {
    if (state.weatherLoading) {
      return `
        <section class="rail-card" aria-label="Campus weather">
          <div class="rail-head">
            <span class="rail-title">${icon('cloud')} Campus weather</span>
          </div>
          <div class="empty-inline"><span class="boot-spinner" style="display:inline-block;margin-right:6px;vertical-align:-2px;"></span> Reading the sky over Hackensack...</div>
        </section>`;
    }
    return `
      <section class="rail-card" aria-label="Campus weather">
        <div class="rail-head">
          <span class="rail-title">${icon('cloud')} Campus weather</span>
          <button class="icon-btn" type="button" data-action="refresh-weather" aria-label="Retry weather" title="Retry weather">${icon('refresh')}</button>
        </div>
        <div class="empty-inline">${state.weatherError ? escapeHtml(state.weatherError) : 'Weather data is not available yet.'}</div>
        <button class="btn btn-outline btn-sm" type="button" data-action="refresh-weather">Try again</button>
      </section>`;
  }

  const stale = !!state.weatherError;
  const status = stale
    ? `Cached / ${formatRelativeTime(state.weatherFetchedAt)}`
    : state.weatherLoading
      ? `Refreshing / ${formatRelativeTime(state.weatherFetchedAt)}`
      : `Live / updated ${formatRelativeTime(state.weatherFetchedAt)}`;
  const highLow = weather.high !== null && weather.low !== null
    ? `High ${weather.high}° / Low ${weather.low}°`
    : 'Daily range unavailable';

  return `
    <section class="rail-card" aria-label="Campus weather in Hackensack, New Jersey">
      <div class="rail-head">
        <span class="rail-title">${icon('cloud')} Campus weather</span>
        <button class="icon-btn" type="button" data-action="refresh-weather" aria-label="Refresh weather" title="Refresh weather">${icon('refresh')}</button>
      </div>
      <div class="weather-main">
        <div>
          <div class="weather-temp">${weather.temperature}<sup>°</sup></div>
          <div class="weather-condition">${escapeHtml(weather.condition)}</div>
          <div class="weather-highlow">${escapeHtml(highLow)}</div>
        </div>
        ${weather.svg || ''}
      </div>
      <div class="weather-stats">
        <div class="weather-stat">
          <span class="weather-stat-label">${icon('thermometer')} Feels</span>
          <span class="weather-stat-value">${weather.feelsLike}°</span>
        </div>
        <div class="weather-stat">
          <span class="weather-stat-label">${icon('droplet')} Humidity</span>
          <span class="weather-stat-value">${weather.humidity}%</span>
        </div>
        <div class="weather-stat">
          <span class="weather-stat-label">${icon('wind')} Wind</span>
          <span class="weather-stat-value">${weather.windSpeed} mph</span>
        </div>
      </div>
      <div class="weather-status${stale ? ' is-stale' : ''}">
        <span class="status-dot${stale ? ' is-error' : ' is-live'}"></span>
        ${escapeHtml(status)}
      </div>
    </section>
  `;
}

function formatPeriodList(periods) {
  if (!periods || !periods.length) return '';
  const names = periods.map(periodLabel);
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function isAbsencesNotUpdatedForToday() {
  const hasFeed = state.absences.length > 0 || state.absencesFetchedAt;
  if (!hasFeed) return false;
  if (state.absencesSyncStatus === 'stale_date') return true;
  if (state.absencesDocDate && state.absencesDocDate !== getDateKey(state.now)) return true;
  return false;
}

function formatShortDocDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function renderFacultyWatch(affecting, model) {
  const hasFeed = state.absences.length > 0 || state.absencesFetchedAt;
  const notUpdated = isAbsencesNotUpdatedForToday();
  let body = '';

  if (!model.schoolDay) {
    body = `<div class="empty-inline">No classes today. The next faculty roster arrives on the next school day.</div>`;
  } else if (state.absencesLoading && !hasFeed) {
    body = `<div class="empty-inline"><span class="boot-spinner" style="display:inline-block;margin-right:6px;vertical-align:-2px;"></span> Checking the faculty sheet...</div>`;
  } else if (state.absencesError && !hasFeed) {
    body = `<div class="empty-inline">${escapeHtml(state.absencesError)}</div>
      <button class="btn btn-outline btn-sm" type="button" data-action="refresh-absences">Try again</button>`;
  } else if (notUpdated) {
    const docLabel = state.absencesDocDate ? ` (still showing ${escapeHtml(formatShortDocDate(state.absencesDocDate))})` : '';
    body = `<div class="empty-inline">${icon('alert', 'icon')} Absences have not yet been updated for today${docLabel}.</div>`;
  } else if (!affecting.length) {
    body = `<div class="empty-inline">${icon('check', 'icon')} All clear. No reported absences affect your classes today.</div>`;
  } else {
    body = affecting.slice(0, 3).map(absence => `
      <div class="absence-mini">
        <span class="absence-mini-mark" aria-hidden="true"></span>
        <div>
          <div class="absence-mini-name">${escapeHtml(absence.teacher)}</div>
          <div class="absence-mini-meta">${escapeHtml(absence.label)} / You have them in ${escapeHtml(formatPeriodList(absence.affectedPeriods))}</div>
          <span class="badge badge-danger">Affects you</span>
        </div>
      </div>
    `).join('');
    if (affecting.length > 3) {
      body += `<div class="empty-inline" style="padding-bottom:0;">And ${affecting.length - 3} more.</div>`;
    }
  }

  const stale = state.absencesError && hasFeed;
  return `
    <section class="rail-card" aria-label="Faculty absences affecting your schedule">
      <div class="rail-head">
        <span class="rail-title">${icon('users')} Faculty watch</span>
        <button class="rail-link" type="button" data-action="go-faculty">View all ${icon('arrow-right')}</button>
      </div>
      ${body}
      <div class="weather-status${stale ? ' is-stale' : ''}" style="margin-top:11px;">
        <span class="status-dot${stale ? ' is-error' : ' is-live'}"></span>
        ${stale ? 'Cached roster / ' : 'Roster / '}${escapeHtml(formatRelativeTime(state.absencesFetchedAt))}
      </div>
    </section>
  `;
}

function renderWeekGlance() {
  const dates = getWeekDates(state.now);
  const todayKey = getDateKey(state.now);
  const rows = APP_DAYS.map((day, index) => {
    const dateKey = getDateKey(dates[index]);
    const impact = getDateImpact(dateKey);
    const count = impact.noSchool ? 0 : countClassesForDay(day);
    const width = Math.max(count ? 4 : 0, Math.min(100, (count / 10) * 100));
    const isToday = dateKey === todayKey;
    const offLabel = impact.noSchool ? 'No school' : impact.halfDay ? 'Half day' : `${count} classes`;
    return `
      <button class="glance-row${isToday ? ' is-today' : ''}${impact.noSchool ? ' is-off' : ''}${impact.halfDay ? ' is-half' : ''}" type="button" data-action="go-week" aria-label="${day}, ${offLabel}${isToday ? ', today' : ''}">
        <span class="glance-day">${shortDay(day)}</span>
        <span class="glance-bar"><span class="glance-fill" style="width:${width}%"></span></span>
        <span class="glance-count">${impact.noSchool ? 'Off' : count}</span>
      </button>
    `;
  }).join('');

  return `
    <section class="rail-card" aria-label="Week at a glance">
      <div class="rail-head">
        <span class="rail-title">${icon('grid')} Week at a glance</span>
        <span class="section-sub">Week ${isoWeekNumber(state.now)}</span>
      </div>
      <div class="week-glance">${rows}</div>
    </section>
  `;
}

/* --------------------------------------------------------------------------
   Quick Links (moved out of AI Studio)
   -------------------------------------------------------------------------- */

function renderQuickLinks() {
  return `
    <section class="rail-card" aria-label="Quick links">
      <div class="rail-head">
        <span class="rail-title">${icon('grid')} Quick links</span>
        <span class="section-sub">${STUDENT_LINKS.length} links</span>
      </div>
      <div class="quick-links-list">
        ${STUDENT_LINKS.map(link => `
          <a class="quick-link-row" href="${escapeAttr(link.href)}" target="_blank" rel="noopener noreferrer">
            <span class="quick-link-icon">${icon(link.icon)}</span>
            <span class="quick-link-copy">
              <span class="quick-link-title">${escapeHtml(link.title)}</span>
              <span class="quick-link-desc">${escapeHtml(link.desc)}</span>
            </span>
            <span class="quick-link-arrow">${icon('arrow-up-right')}</span>
          </a>
        `).join('')}
      </div>
      <p class="rail-note">Use every link within the BCA academic integrity policy.</p>
    </section>
  `;
}

/* --------------------------------------------------------------------------
   Week view
   -------------------------------------------------------------------------- */

function renderWeek() {
  const dates = getDisplayedWeekDates();
  const dateKeys = dates.map(getDateKey);
  const todayKey = getDateKey(state.now);
  const summary = summarizeSchedule(state.schedule);
  const affecting = absencesAffectingSchedule(state.absences, state.schedule, state.today);
  const courses = getCourses();
  const defaultDay = dateKeys.includes(todayKey) ? state.today : 'Monday';
  const empty = summary.classes === 0;
  const weekNumber = isoWeekNumber(dates[0]);
  const weekPlanner = getPlannerItemsBetween(dateKeys[0], dateKeys[4]);
  const halfDays = dates.filter((date, index) => getDateImpact(dateKeys[index]).halfDay).length;
  const noSchoolDays = dates.filter((date, index) => getDateImpact(dateKeys[index]).noSchool).length;
  const weekBellLabel = noSchoolDays || halfDays
    ? [state.bellMode === 'half' ? 'Half day' : 'Full day', halfDays ? `${halfDays} half ${halfDays === 1 ? 'day' : 'days'}` : '', noSchoolDays ? `${noSchoolDays} no school` : ''].filter(Boolean).join(' / ')
    : bellModeLabel();
  const offsetLabel = state.weekOffset === 0 ? 'This week' : state.weekOffset > 0 ? `${state.weekOffset} ${state.weekOffset === 1 ? 'week' : 'weeks'} ahead` : `${Math.abs(state.weekOffset)} ${Math.abs(state.weekOffset) === 1 ? 'week' : 'weeks'} back`;

  const legend = courses.length
    ? `<div class="course-legend" role="group" aria-label="Course colors">
        ${courses.map(course => `
          <span class="legend-item">
            <span class="legend-dot" style="--course-color:${escapeAttr(getCourseColor(course.title))}" data-color-dot-course="${escapeAttr(course.title)}"></span>
            ${escapeHtml(course.title)}
          </span>
        `).join('')}
      </div>`
    : '';

  const dayHeads = APP_DAYS.map((day, index) => {
    const dateKey = dateKeys[index];
    const impact = getDateImpact(dateKey);
    const isToday = dateKey === todayKey;
    const bell = getBellForDate(dateKey);
    const dayBadge = impact.noSchool
      ? `<span class="week-day-badge is-off">${icon('calendar')} No school</span>`
      : impact.halfDay
        ? `<span class="week-day-badge is-half">${icon('bell')} Half day / ends ${formatTime(bell['9'][1])}</span>`
        : '';
    return `
      <div class="week-head-cell${isToday ? ' is-today' : ''}${impact.noSchool ? ' is-off' : ''}${impact.halfDay ? ' is-half' : ''}">
        <div class="week-head-day">${day}</div>
        <div class="week-head-date">${formatMonthDay(dates[index])}${isToday ? ' / Today' : ''}</div>
        ${dayBadge}
      </div>
    `;
  }).join('');

  const baseBell = BELL_SCHEDULE[state.bellMode];
  const nowMinutes = state.now.getHours() * 60 + state.now.getMinutes();
  const rows = APP_PERIODS.map(period => {
    const [start, end] = baseBell[period];
    const periodClasses = APP_DAYS.map((day, index) => {
      const dateKey = dateKeys[index];
      const impact = getDateImpact(dateKey);
      const isToday = dateKey === todayKey;

      if (impact.noSchool) {
        return `
          <div class="week-cell is-off${isToday ? ' is-today' : ''}" data-day="${day}">
            ${period === '1' ? `<div class="week-off-mark">${icon('calendar')} No school</div><div class="week-off-copy">Schedule hidden</div>` : ''}
          </div>
        `;
      }

      const classes = (state.schedule[period] && state.schedule[period][day]) || [];
      const cellAbsences = isToday ? affecting : [];
      const bell = getBellForDate(dateKey);
      const [cellStart, cellEnd] = bell[period];
      const inSession = isToday && nowMinutes >= cellStart && nowMinutes < cellEnd;
      const classHtml = classes.map((cls, classIndex) => {
        const absent = cellAbsences.some(absence => absenceAffectsClass(absence, cls, period, day));
        const meta = [cls.room, cls.teacher].filter(Boolean).join(' / ');
        return `
          <button class="week-class${absent ? ' is-absent' : ''}${inSession ? ' is-in-session' : ''}" type="button"
            style="--course-color:${escapeAttr(getCourseColor(cls.title))}"
            data-action="edit-class" data-day="${day}" data-period="${period}" data-index="${classIndex}"
            aria-label="Edit ${escapeAttr(cls.title)} on ${day}, ${periodLabel(period)}${inSession ? ', currently in session' : ''}${absent ? ', faculty absence reported' : ''}">
            <div class="week-class-title">${escapeHtml(cls.title)}${inSession ? '<span class="week-class-live">Now</span>' : ''}</div>
            <div class="week-class-meta">${escapeHtml(meta || 'Details not set')}${absent ? ' / Faculty out' : ''}</div>
          </button>
        `;
      }).join('');

      return `
        <div class="week-cell${isToday ? ' is-today' : ''}${inSession ? ' is-in-session' : ''}${classes.length ? '' : ' is-empty'}${impact.halfDay ? ' is-half' : ''}">
          ${impact.halfDay ? `<span class="week-cell-bell">${formatTime(cellStart)} - ${formatTime(cellEnd)}</span>` : ''}
          ${classes.length ? classHtml : '<span class="week-empty-mark">Open</span>'}
          <button class="week-add" type="button" data-action="add-class" data-day="${day}" data-period="${period}" aria-label="Add a class to ${day}, ${periodLabel(period)}">
            ${icon('plus')} Add
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="week-period">
        <div class="week-period-id">${period === 'HR' ? 'Homeroom' : `Period ${period}`}</div>
        <div class="week-period-time">${formatTime(start)}<br>${formatTime(end)}</div>
      </div>
      ${periodClasses}
    `;
  }).join('');

  const activeMobileDay = APP_DAYS.includes(state.mobileWeekDay) ? state.mobileWeekDay : defaultDay;
  const activeMobileIndex = Math.max(0, APP_DAYS.indexOf(activeMobileDay));
  const activeMobileDateKey = dateKeys[activeMobileIndex];
  const activeMobileImpact = getDateImpact(activeMobileDateKey);
  const activeMobileIsToday = activeMobileDateKey === todayKey;
  const activeMobileBell = getBellForDate(activeMobileDateKey);

  const mobileDayTabs = APP_DAYS.map((day, index) => {
    const isSelected = day === activeMobileDay;
    const isTodayTab = dateKeys[index] === todayKey;
    return `
      <button class="week-mobile-tab${isSelected ? ' is-active' : ''}${isTodayTab ? ' is-today' : ''}" type="button"
        data-mobile-week-day="${day}" aria-pressed="${isSelected}">
        <span class="week-mobile-tab-day">${day.slice(0, 3)}</span>
        <span class="week-mobile-tab-date">${dates[index].getDate()}</span>
      </button>
    `;
  }).join('');

  const mobileDayPeriods = activeMobileImpact.noSchool
    ? `<div class="empty-state"><div class="empty-title">No school</div><p class="empty-copy">Schedule hidden for ${activeMobileDay}.</p></div>`
    : APP_PERIODS.map(period => {
      const classes = (state.schedule[period] && state.schedule[period][activeMobileDay]) || [];
      const [pStart, pEnd] = activeMobileBell[period];
      const inSession = activeMobileIsToday && nowMinutes >= pStart && nowMinutes < pEnd;
      const cellAbsences = activeMobileIsToday ? affecting : [];
      const cards = classes.length
        ? classes.map((cls, classIndex) => {
          const absent = cellAbsences.some(absence => absenceAffectsClass(absence, cls, period, activeMobileDay));
          const meta = [cls.room, cls.teacher].filter(Boolean).join(' · ');
          return `
                <button class="week-mobile-card${absent ? ' is-absent' : ''}${inSession ? ' is-in-session' : ''}" type="button"
                  style="--course-color:${escapeAttr(getCourseColor(cls.title))}"
                  data-action="edit-class" data-day="${activeMobileDay}" data-period="${period}" data-index="${classIndex}">
                  <div class="week-mobile-card-top">
                    <span class="week-mobile-card-title">${escapeHtml(cls.title)}</span>
                    ${inSession ? '<span class="week-class-live">Now</span>' : ''}
                    ${absent ? '<span class="badge badge-danger">Out</span>' : ''}
                  </div>
                  <div class="week-mobile-card-meta">${escapeHtml(meta || 'Tap to edit')}</div>
                </button>
              `;
        }).join('')
        : `<button class="week-mobile-open" type="button" data-action="add-class" data-day="${activeMobileDay}" data-period="${period}">Open · Tap to add</button>`;

      return `
          <div class="week-mobile-row${inSession ? ' is-in-session' : ''}">
            <div class="week-mobile-time">
              <strong>${period === 'HR' ? 'HR' : `P${period}`}</strong>
              <span>${formatTime(pStart)}</span>
            </div>
            <div class="week-mobile-slot">${cards}</div>
          </div>
        `;
    }).join('');

  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('grid')} ${formatWeekRange(dates)} / Week ${weekNumber}</p>
        <h1 class="page-title">${empty ? 'Build the week, period by period.' : state.weekOffset === 0 ? 'This Week' : formatWeekRange(dates)}</h1>
      </div>
      <div class="page-head-side">
        <button class="btn btn-outline btn-sm" type="button" data-action="print">${icon('print')} Print</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(dateKeys[0])}">${icon('plus')} Add planner item</button>
      </div>
    </div>

    ${legend}

    <div class="week-mobile-view" aria-label="Mobile day schedule">
      <div class="week-mobile-tabs" role="tablist" aria-label="Choose weekday">${mobileDayTabs}</div>
      <div class="week-mobile-list">${mobileDayPeriods}</div>
    </div>

    <div class="week-toolbar">
      <div class="week-toolbar-left">
        <div class="week-nav" role="group" aria-label="Week navigation">
          <button class="icon-btn week-nav-btn" type="button" data-action="week-prev" aria-label="Previous week" title="Previous week">${icon('chevron-left')}</button>
          <button class="btn btn-ghost btn-sm week-today-btn" type="button" data-action="week-today">${state.weekOffset === 0 ? 'This week' : 'Back to this week'}</button>
          <button class="icon-btn week-nav-btn" type="button" data-action="week-next" aria-label="Next week" title="Next week">${icon('chevron-right')}</button>
        </div>
        <span class="badge">${icon('bell')} ${weekBellLabel}</span>
        <span class="section-sub">${offsetLabel} / ${formatWeekRange(dates)}</span>
      </div>
      <div class="week-toolbar-right">
        <button class="btn btn-ghost btn-sm" type="button" data-action="add-class" data-day="${defaultDay}" data-period="1">${icon('plus')} Add class</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="open-settings" data-settings-target="colors">${icon('palette')} Colors</button>
      </div>
    </div>

    ${renderWeekPlanner(dateKeys, weekPlanner)}

    ${renderWeekCalendar(dateKeys)}

    ${affecting.length && dateKeys.includes(todayKey) ? `
      <div class="faculty-banner">
        ${icon('alert')}
        <div>
          ${affecting.length} faculty ${affecting.length === 1 ? 'absence touches' : 'absences touch'} your classes today. Only the affected periods are tinted.
          <button class="rail-link" type="button" data-action="go-faculty">Review the roster ${icon('arrow-right')}</button>
        </div>
      </div>
    ` : ''}

    <div class="week-scroll">
      <div class="week-grid" role="group" aria-label="Weekly timetable, ten periods by five days">
        <div class="week-head-cell is-corner">
          <div class="week-head-day">Period</div>
          <div class="week-head-date">Bell times</div>
        </div>
        ${dayHeads}
        ${rows}
      </div>
    </div>
  `;
}

function renderWeekPlanner(dateKeys, items) {
  const list = items.length
    ? items.map(item => {
      const kind = getPlannerKind(item.kind);
      const impact = item.impact === 'no-school' ? 'No School' : item.impact === 'half-day' ? 'Half Day' : '';
      return `
        <button class="week-plan-chip kind-${kind.id}${item.done ? ' is-done' : ''}" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
          <span class="week-plan-kind">${escapeHtml(kind.short)}</span>
          <span class="week-plan-title">${escapeHtml(item.title)}</span>
          <span class="week-plan-meta">${escapeHtml(formatPlannerDate(item.date))}${impact ? ` / ${impact}` : item.course ? ` / ${escapeHtml(item.course)}` : ''}</span>
        </button>
      `;
    }).join('')
    : `<div class="week-plan-empty">No homework, assignments, or dates land in this week yet.</div>`;

  return `
    <section class="week-planner" aria-labelledby="week-planner-title">
      <div class="week-planner-head">
        <div>
          <h2 class="week-planner-title" id="week-planner-title">${icon('planner')} Due this week</h2>
          <p class="week-planner-sub">${items.length ? `${items.length} ${items.length === 1 ? 'item' : 'items'} across the week` : 'Planner items are separate from the timetable printout'}</p>
        </div>
        <button class="btn btn-outline btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(dateKeys[0])}">${icon('plus')} Add item</button>
      </div>
      <div class="week-plan-list">${list}</div>
    </section>
  `;
}

/* --------------------------------------------------------------------------
   Planner view
   -------------------------------------------------------------------------- */

function getFilteredPlannerItems() {
  const kind = state.plannerFilter.kind;
  const showDone = state.plannerFilter.showDone;
  const course = state.plannerFilter.course;
  const search = state.plannerFilter.search;
  const month = state.plannerFilter.month;
  return state.planner
    .filter(item => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!showDone && item.done && item.impact === 'none') return false;
      if (course && item.course !== course) return false;
      if (search) {
        const needle = search.toLowerCase();
        if (!item.title.toLowerCase().includes(needle) && !item.course.toLowerCase().includes(needle) && !item.notes.toLowerCase().includes(needle)) return false;
      }
      if (month) {
        const itemMonth = item.date.substring(0, 7); // YYYY-MM
        if (itemMonth !== month) return false;
      }
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || plannerKindRank(a.kind) - plannerKindRank(b.kind) || a.title.localeCompare(b.title));
}

function getMonthsWithItems() {
  const months = new Set();
  state.planner.forEach(item => {
    const month = item.date.substring(0, 7); // YYYY-MM
    months.add(month);
  });
  return Array.from(months).sort().reverse();
}

function plannerDateLabel(dateKey) {
  const target = parseDateKey(dateKey);
  const today = parseDateKey(getDateKey(state.now));
  if (!target || !today) return formatPlannerDate(dateKey, { weekday: 'long', month: 'long', day: 'numeric' });
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatPlannerDate(dateKey, { weekday: 'long', month: 'long', day: 'numeric' });
}

function renderPlannerRow(item) {
  const kind = getPlannerKind(item.kind);
  const impact = item.impact === 'no-school' ? 'No School' : item.impact === 'half-day' ? 'Half Day' : '';
  const done = item.done && item.impact === 'none';
  const meta = [item.course, item.notes].filter(Boolean).join(' / ');
  const check = item.impact === 'none'
    ? `<button class="planner-check${done ? ' is-checked' : ''}" type="button" data-action="toggle-planner-done" data-id="${escapeAttr(item.id)}" aria-pressed="${done}" aria-label="Mark ${escapeAttr(item.title)} ${done ? 'not done' : 'done'}"><span aria-hidden="true">${done ? icon('check') : ''}</span></button>`
    : `<span class="planner-check is-static" aria-hidden="true">${icon('calendar')}</span>`;

  return `
    <div class="planner-row kind-${kind.id}${done ? ' is-done' : ''}${item.impact !== 'none' ? ' is-impact' : ''}">
      ${check}
      <button class="planner-row-main" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
        <span class="planner-row-top">
          <span class="planner-kind kind-${kind.id}">${escapeHtml(kind.label)}</span>
          ${impact ? `<span class="planner-impact is-${item.impact}">${escapeHtml(impact)}</span>` : ''}
        </span>
        <span class="planner-row-title">${escapeHtml(item.title)}</span>
        <span class="planner-row-meta">${escapeHtml(meta || (item.impact !== 'none' ? 'Schedule override for this date' : 'No course or notes'))}</span>
      </button>
    </div>
  `;
}

function renderPlannerGroup(dateKey, items) {
  const impact = getDateImpact(dateKey);
  const badge = impact.noSchool
    ? `<span class="planner-impact is-no-school">${icon('calendar')} No School</span>`
    : impact.halfDay
      ? `<span class="planner-impact is-half-day">${icon('bell')} Half Day</span>`
      : '';
  return `
    <section class="planner-group" aria-labelledby="planner-group-${dateKey}">
      <div class="planner-group-head">
        <div>
          <h2 class="planner-group-date" id="planner-group-${dateKey}">${escapeHtml(plannerDateLabel(dateKey))}</h2>
          <p class="planner-group-sub">${escapeHtml(formatPlannerDate(dateKey, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))}${badge ? ` ${badge}` : ''}</p>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(dateKey)}">${icon('plus')} Add</button>
      </div>
      <div class="planner-group-list">${items.map(renderPlannerRow).join('')}</div>
    </section>
  `;
}

function renderPlannerRail() {
  const todayKey = getDateKey(state.now);
  const upcoming = state.planner
    .filter(item => !item.done && item.impact === 'none' && item.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date) || plannerKindRank(a.kind) - plannerKindRank(b.kind))
    .slice(0, 5);
  const overrides = state.planner
    .filter(item => item.impact !== 'none' && item.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  return `
    <aside class="planner-rail" aria-label="Planner details">
      <section class="rail-card" aria-label="Next planner items">
        <div class="rail-head">
          <span class="rail-title">${icon('planner')} Next up</span>
          <span class="section-sub">${upcoming.length}</span>
        </div>
        ${upcoming.length
      ? upcoming.map(item => `
            <button class="rail-planner-row" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
              <span class="rail-planner-date">${escapeHtml(formatPlannerDate(item.date))}</span>
              <span class="rail-planner-copy">
                <span class="rail-planner-title">${escapeHtml(item.title)}</span>
                <span class="rail-planner-meta">${escapeHtml(getPlannerKind(item.kind).label)}${item.course ? ` / ${escapeHtml(item.course)}` : ''}</span>
              </span>
            </button>
          `).join('')
      : `<div class="empty-inline">Nothing open ahead. Add homework, an assignment, or a date to get started.</div>`}
      </section>

      <section class="rail-card" aria-label="Upcoming schedule changes">
        <div class="rail-head">
          <span class="rail-title">${icon('calendar')} Schedule changes</span>
          <span class="section-sub">${overrides.length}</span>
        </div>
        ${overrides.length
      ? overrides.map(item => `
            <button class="rail-planner-row is-impact" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
              <span class="rail-planner-date">${escapeHtml(formatPlannerDate(item.date))}</span>
              <span class="rail-planner-copy">
                <span class="rail-planner-title">${escapeHtml(item.title)}</span>
                <span class="rail-planner-meta">${escapeHtml(getPlannerImpactLabel(item.impact))} / schedule override</span>
              </span>
            </button>
          `).join('')
      : `<div class="empty-inline">No schedule changes are ahead.</div>`}
      </section>
    </aside>
  `;
}

function renderPlanner() {
  const todayKey = getDateKey(state.now);
  const weekDates = getWeekDates(state.now);
  const weekStart = getDateKey(weekDates[0]);
  const weekEnd = getDateKey(weekDates[4]);
  const filtered = getFilteredPlannerItems();
  const open = state.planner.filter(item => !item.done && item.impact === 'none');
  const dueToday = open.filter(item => item.date === todayKey);
  const dueThisWeek = open.filter(item => item.date >= weekStart && item.date <= weekEnd);
  const exams = open.filter(item => item.kind === 'exam' && item.date >= todayKey);
  const groups = [];
  const groupMap = new Map();
  filtered.forEach(item => {
    if (!groupMap.has(item.date)) {
      groupMap.set(item.date, []);
      groups.push(item.date);
    }
    groupMap.get(item.date).push(item);
  });

  const kindFilters = [{ id: 'all', label: 'All items' }].concat(PLANNER_KINDS.map(kind => ({ id: kind.id, label: kind.label })));
  const body = groups.length
    ? groups.map(dateKey => renderPlannerGroup(dateKey, groupMap.get(dateKey))).join('')
    : `
      <div class="empty-state planner-empty">
        <span class="empty-icon">${icon('planner', 'icon icon-lg')}</span>
        <div class="empty-title">${state.planner.length ? 'No items match these filters.' : 'The planner is clear.'}</div>
        <p class="empty-copy">${state.planner.length
      ? 'Try another type or show completed items.'
      : 'Add homework, assignments, exams, events, or important dates. They will show in Week and Month, never on the printed timetable.'}</p>
        <div class="empty-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(todayKey)}">${icon('plus')} Add an item</button>
          <button class="btn btn-outline btn-sm" type="button" data-action="open-planner-import">${icon('import')} Import dates</button>
          <button class="btn btn-outline btn-sm" type="button" data-action="open-schoology">${icon('spark')} AI import</button>
        </div>
      </div>
    `;

  const allTasks = state.planner.filter(item => item.impact === 'none');
  const completedTasks = allTasks.filter(item => item.done);
  const pctDone = allTasks.length ? Math.round((completedTasks.length / allTasks.length) * 100) : 0;
  const progressBar = allTasks.length ? `
    <div class="planner-progress${pctDone === 100 ? ' is-complete' : ''}" role="progressbar" aria-valuenow="${pctDone}" aria-valuemin="0" aria-valuemax="100" aria-label="Planner completion progress">
      <div class="planner-progress-top">
        <span>${pctDone === 100 ? `${icon('check')} All tasks complete — nicely done!` : `${completedTasks.length} of ${allTasks.length} tasks done`}</span>
        <strong>${pctDone}%</strong>
      </div>
      <div class="planner-progress-track"><div class="planner-progress-fill" style="width:${pctDone}%"></div></div>
    </div>
  ` : '';

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Planner</h1>
      </div>
      <div class="page-head-side">
        <button class="btn btn-outline btn-sm" type="button" data-action="open-planner-import">${icon('import')} Import dates</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(todayKey)}">${icon('plus')} Add item</button>
      </div>
    </div>

    ${progressBar}

    <div class="planner-summary">
      <div class="stat-card">
        <div class="stat-label">Open</div>
        <div class="stat-value">${open.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Due today</div>
        <div class="stat-value">${dueToday.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">This week</div>
        <div class="stat-value">${dueThisWeek.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Exams ahead</div>
        <div class="stat-value">${exams.length}</div>
      </div>
    </div>

    <div class="planner-toolbar">
      <div class="planner-filters-bar" aria-label="Planner filters">
        <select class="input planner-select" data-mobile-planner-filter="kind" aria-label="Filter by type">
          ${kindFilters.map(kind => `<option value="${kind.id}"${state.plannerFilter.kind === kind.id ? ' selected' : ''}>${kind.label}</option>`).join('')}
        </select>
        <select class="input planner-select" data-mobile-planner-filter="course" aria-label="Filter by course">
          <option value=""${state.plannerFilter.course === '' ? ' selected' : ''}>All courses</option>
          ${getCourses().map(course => `<option value="${escapeAttr(course.title)}"${state.plannerFilter.course === course.title ? ' selected' : ''}>${escapeHtml(course.title)}</option>`).join('')}
        </select>
        <select class="input planner-select" data-mobile-planner-filter="month" aria-label="Filter by month">
          <option value=""${state.plannerFilter.month === '' ? ' selected' : ''}>All months</option>
          ${getMonthsWithItems().map(month => `<option value="${escapeAttr(month)}"${state.plannerFilter.month === month ? ' selected' : ''}>${escapeHtml(month)}</option>`).join('')}
        </select>
      </div>
      <div class="planner-search-row">
        <div class="search-field">
          <span class="sr-only">Search planner items</span>
          ${icon('search')}
          <input class="input input-search" type="search" placeholder="Search planner items..." value="${escapeAttr(state.plannerFilter.search)}" data-planner-search autocomplete="off">
        </div>
        <button class="btn btn-ghost btn-sm${state.plannerFilter.showDone ? ' is-active' : ''}" type="button" data-action="toggle-planner-done-filter" aria-pressed="${state.plannerFilter.showDone}">
          ${icon('check')} ${state.plannerFilter.showDone ? 'Hide done' : 'Show done'}
        </button>
      </div>
    </div>

    <div class="planner-layout">
      <section class="planner-panel" aria-label="Planner items">
        ${body}
      </section>
      ${renderPlannerRail()}
    </div>
  `;
}

/* --------------------------------------------------------------------------
   Month view
   -------------------------------------------------------------------------- */

function renderMonthChip(item) {
  const kind = getPlannerKind(item.kind);
  const impact = item.impact === 'no-school' ? 'No School' : item.impact === 'half-day' ? 'Half Day' : '';
  const title = `${item.title}${impact ? `, ${impact}` : ''}`;
  return `
    <button class="month-chip kind-${kind.id}${item.done ? ' is-done' : ''}" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}" title="${escapeAttr(title)}">
      <span class="month-chip-dot" aria-hidden="true"></span>
      <span class="month-chip-text">${escapeHtml(item.title)}</span>
    </button>
  `;
}

function renderMonthCalendarChip(event) {
  const title = `${event.summary} - ${formatCalendarEventDetail(event)}`;
  return `
    <span class="month-chip is-calendar" title="${escapeAttr(title)}">
      <span class="month-chip-dot" aria-hidden="true"></span>
      <span class="month-chip-text">${escapeHtml(event.summary)}</span>
    </span>
  `;
}

function renderMonth() {
  const anchor = getDisplayedMonthAnchor();
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
  const gridStart = getWeekDates(monthStart)[0];
  const dateKeys = Array.from({ length: 42 }, (unused, index) => getDateKey(addDays(gridStart, index)));
  const todayKey = getDateKey(state.now);
  const monthPrefix = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, '0')}`;
  const monthItems = state.planner.filter(item => item.date.startsWith(monthPrefix));
  const openMonth = monthItems.filter(item => !item.done && item.impact === 'none');
  const noSchoolDays = dateKeys.filter(key => key.startsWith(monthPrefix) && getDateImpact(key).noSchool).length;
  const halfDays = dateKeys.filter(key => key.startsWith(monthPrefix) && getDateImpact(key).halfDay).length;
  const monthLabel = anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const weeks = [];
  for (let week = 0; week < 6; week += 1) {
    const cells = [];
    for (let day = 0; day < 7; day += 1) {
      const index = week * 7 + day;
      const date = addDays(gridStart, index);
      const dateKey = getDateKey(date);
      const inMonth = date.getMonth() === anchor.getMonth() && date.getFullYear() === anchor.getFullYear();
      const impact = getDateImpact(dateKey);
      const items = inMonth ? getPlannerItemsForDate(dateKey) : [];
      const allCalendarItems = inMonth ? getCalendarEventsForDate(dateKey) : [];
      const calItems = allCalendarItems.slice(0, 2);
      const shown = items.slice(0, Math.max(0, 3 - calItems.length));
      const more = items.length - shown.length + Math.max(0, allCalendarItems.length - calItems.length);
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const isToday = dateKey === todayKey;
      const badges = !inMonth ? '' : impact.noSchool
        ? `<span class="month-badge is-off">${icon('calendar')} No school</span>`
        : impact.halfDay
          ? `<span class="month-badge is-half">${icon('bell')} Half day</span>`
          : '';
      const dayLabel = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      cells.push(`
        <div class="month-cell${inMonth ? '' : ' is-outside'}${isWeekend ? ' is-weekend' : ''}${isToday ? ' is-today' : ''}${inMonth && impact.noSchool ? ' is-off' : ''}${inMonth && impact.halfDay ? ' is-half' : ''}" role="gridcell" aria-label="${escapeAttr(dayLabel)}${inMonth && impact.noSchool ? ', no school' : inMonth && impact.halfDay ? ', half day' : ''}">
          <div class="month-cell-head">
            <span class="month-day-number">${date.getDate()}</span>
            ${inMonth ? `<button class="month-add" type="button" data-action="add-planner" data-date="${escapeAttr(dateKey)}" aria-label="Add planner item on ${escapeAttr(dayLabel)}">${icon('plus')}</button>` : ''}
          </div>
          ${badges ? `<div class="month-badges">${badges}</div>` : ''}
          ${inMonth ? `<div class="month-items">
            ${shown.map(renderMonthChip).join('')}
            ${calItems.map(renderMonthCalendarChip).join('')}
            ${more > 0 ? `<span class="month-more">+${more} more</span>` : ''}
          </div>` : ''}
        </div>
      `);
    }
    weeks.push(`<div class="month-week" role="row">${cells.join('')}</div>`);
  }

  const legend = `
    <div class="month-legend" role="group" aria-label="Planner item types">
      ${PLANNER_KINDS.map(kind => `<span class="legend-item"><span class="legend-dot kind-dot-${kind.id}"></span>${kind.label}</span>`).join('')}
      <span class="legend-item"><span class="legend-dot legend-dot-off"></span>No school</span>
      <span class="legend-item"><span class="legend-dot legend-dot-half"></span>Half day</span>
      ${state.calendars.length ? `<span class="legend-item"><span class="legend-dot legend-dot-calendar"></span>Calendar</span>` : ''}
    </div>
  `;

  const monthOnlyLabel = anchor.toLocaleDateString('en-US', { month: 'long' });
  const sundayOffset = monthStart.getDay();
  const mobileGridStart = addDays(monthStart, -sundayOffset);
  const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const mobileRowCount = Math.ceil((sundayOffset + daysInMonth) / 7);
  const selectedMobileDate = state.mobileMonthDate && state.mobileMonthDate.startsWith(monthPrefix)
    ? state.mobileMonthDate
    : (todayKey.startsWith(monthPrefix) ? todayKey : `${monthPrefix}-01`);

  const mobileWeeks = [];
  for (let w = 0; w < mobileRowCount; w += 1) {
    const mCells = [];
    for (let d = 0; d < 7; d += 1) {
      const mDate = addDays(mobileGridStart, w * 7 + d);
      const mKey = getDateKey(mDate);
      const inM = mDate.getMonth() === anchor.getMonth() && mDate.getFullYear() === anchor.getFullYear();
      const isT = mKey === todayKey;
      const isSel = mKey === selectedMobileDate;
      const mImpact = inM ? getDateImpact(mKey) : { noSchool: false, halfDay: false };
      const mItems = inM ? getPlannerItemsForDate(mKey) : [];
      const mCals = inM ? getCalendarEventsForDate(mKey) : [];
      const pills = [];
      if (mImpact.noSchool) pills.push({ text: 'No School', cls: 'is-off' });
      else if (mImpact.halfDay) pills.push({ text: 'Half Day', cls: 'is-half' });
      mItems.filter(item => item.impact === 'none').forEach(item => pills.push({ text: item.title, cls: `kind-${getPlannerKind(item.kind).id}` }));
      mCals.forEach(ev => pills.push({ text: ev.summary, cls: 'is-calendar' }));
      const visiblePills = pills.slice(0, 2);
      const overflowCount = Math.max(0, pills.length - visiblePills.length);

      mCells.push(`
        <button class="ios-cal-cell${inM ? '' : ' is-outside'}${isT ? ' is-today' : ''}${isSel ? ' is-selected' : ''}" type="button"
          ${inM ? `data-mobile-month-day="${escapeAttr(mKey)}"` : 'disabled'}>
          <span class="ios-cal-num">${inM ? mDate.getDate() : ''}</span>
          ${inM ? `<span class="ios-cal-pills">
            ${visiblePills.map(p => `<span class="ios-cal-pill ${p.cls}">${escapeHtml(p.text)}</span>`).join('')}
            ${overflowCount > 0 ? `<span class="ios-cal-more">+${overflowCount}</span>` : ''}
          </span>` : ''}
        </button>
      `);
    }
    mobileWeeks.push(`<div class="ios-cal-row">${mCells.join('')}</div>`);
  }

  const selItems = getPlannerItemsForDate(selectedMobileDate);
  const selCals = getCalendarEventsForDate(selectedMobileDate);
  const selImpact = getDateImpact(selectedMobileDate);

  return `
    <div class="month-mobile-view" aria-label="Phone month calendar">
      <div class="ios-cal-header">
        <h1 class="ios-cal-title">${escapeHtml(monthOnlyLabel)} <span>${anchor.getFullYear()}</span></h1>
        <div class="ios-cal-nav">
          <button class="icon-btn" type="button" data-action="month-prev" aria-label="Previous month">${icon('chevron-left')}</button>
          <button class="icon-btn" type="button" data-action="month-next" aria-label="Next month">${icon('chevron-right')}</button>
          <button class="icon-btn" type="button" data-action="add-planner" data-date="${escapeAttr(selectedMobileDate)}" aria-label="Add item">${icon('plus')}</button>
        </div>
      </div>
      <div class="ios-cal-weekdays" aria-hidden="true">
        <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
      </div>
      <div class="ios-cal-grid">${mobileWeeks.join('')}</div>

      <div class="ios-cal-agenda">
        <div class="ios-cal-agenda-head">
          <strong>${escapeHtml(formatPlannerDate(selectedMobileDate, { weekday: 'short', month: 'short', day: 'numeric' }))}</strong>
          <button class="ios-cal-today-btn" type="button" data-action="month-today">Today</button>
        </div>
        ${selImpact.noSchool ? `<div class="ios-cal-agenda-item is-off">No School</div>` : ''}
        ${selImpact.halfDay ? `<div class="ios-cal-agenda-item is-half">Half Day</div>` : ''}
        ${selItems.map(item => `
          <button class="ios-cal-agenda-item kind-${getPlannerKind(item.kind).id}" type="button" data-action="edit-planner" data-id="${escapeAttr(item.id)}">
            <span>${escapeHtml(item.title)}</span>
            <small>${escapeHtml(item.course || getPlannerKind(item.kind).label)}</small>
          </button>
        `).join('')}
        ${selCals.map(ev => `<div class="ios-cal-agenda-item is-calendar"><span>${escapeHtml(ev.summary)}</span><small>Calendar</small></div>`).join('')}
        ${!selItems.length && !selCals.length && !selImpact.noSchool && !selImpact.halfDay
      ? `<div class="ios-cal-agenda-empty">No events on this day.</div>` : ''}
      </div>
    </div>

    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(monthLabel)}</h1>
      </div>
      <div class="page-head-side">
        <button class="btn btn-outline btn-sm" type="button" data-action="open-planner-import">${icon('import')} Import dates</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="add-planner" data-date="${escapeAttr(todayKey)}">${icon('plus')} Add item</button>
      </div>
    </div>

    <div class="month-summary">
      <div class="stat-card">
        <div class="stat-label">Homework</div>
        <div class="stat-value">${openMonth.filter(item => item.kind === 'homework').length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Assignments</div>
        <div class="stat-value">${openMonth.filter(item => item.kind === 'assignment').length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Exams</div>
        <div class="stat-value">${openMonth.filter(item => item.kind === 'exam').length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Dates and events</div>
        <div class="stat-value">${openMonth.filter(item => item.kind === 'date' || item.kind === 'event').length}</div>
      </div>
      <div class="stat-card stat-card-wide">
        <div class="stat-label">Schedule changes</div>
        <div class="stat-value stat-value-sm">${noSchoolDays} no school / ${halfDays} half ${halfDays === 1 ? 'day' : 'days'}</div>
      </div>
    </div>

    <div class="month-toolbar">
      <div class="week-nav" role="group" aria-label="Month navigation">
        <button class="icon-btn week-nav-btn" type="button" data-action="month-prev" aria-label="Previous month" title="Previous month">${icon('chevron-left')}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="month-today">This month</button>
        <button class="icon-btn week-nav-btn" type="button" data-action="month-next" aria-label="Next month" title="Next month">${icon('chevron-right')}</button>
      </div>
      <span class="section-sub">${escapeHtml(monthLabel)} / ${monthItems.length} planner ${monthItems.length === 1 ? 'item' : 'items'}</span>
    </div>

    ${legend}

    <div class="month-scroll">
      <div class="month-calendar">
        <div class="month-weekdays" aria-hidden="true">
          ${weekdayNames.map(name => `<span>${name}</span>`).join('')}
        </div>
        <div class="month-grid" role="grid" aria-label="${escapeAttr(monthLabel)} calendar">
          ${weeks.join('')}
        </div>
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   Planner editor and import
   -------------------------------------------------------------------------- */

function openPlannerDialog(id, options) {
  let item = null;
  if (id) {
    item = state.planner.find(entry => entry.id === id) || null;
    if (!item) return;
  }
  const date = item ? item.date : normalizeDateKey(options && options.date) || getDateKey(state.now);
  state.plannerDialog = {
    mode: item ? 'edit' : 'add',
    id: item ? item.id : null,
    kind: item ? item.kind : (options && PLANNER_KIND_IDS.includes(options.kind) ? options.kind : 'homework'),
    title: item ? item.title : '',
    date,
    course: item ? item.course : '',
    notes: item ? item.notes : '',
    impact: item ? item.impact : 'none',
    done: item ? item.done : false
  };
  renderPlannerDialog();
  if (!dom.plannerDialog.open) dom.plannerDialog.showModal();
  requestAnimationFrame(() => {
    const titleInput = document.getElementById('planner-title');
    if (titleInput) titleInput.focus();
  });
}

function renderPlannerDialog() {
  const dialog = state.plannerDialog;
  if (!dialog || !dom.plannerBody) return;
  const courses = getCourses();
  if (dom.plannerTitle) dom.plannerTitle.textContent = dialog.mode === 'edit' ? 'Edit planner item' : 'Add planner item';
  if (dom.plannerEyebrow) dom.plannerEyebrow.textContent = dialog.mode === 'edit' ? 'Planner / edit' : 'Planner / new';
  if (dom.plannerDelete) dom.plannerDelete.hidden = dialog.mode !== 'edit';
  if (dom.plannerSave) dom.plannerSave.textContent = dialog.mode === 'edit' ? 'Save changes' : 'Add item';

  dom.plannerBody.innerHTML = `
    <div class="field-row">
      <div class="field">
        <label for="planner-kind">Type</label>
        <select class="input" id="planner-kind">
          ${PLANNER_KINDS.map(kind => `<option value="${kind.id}" ${dialog.kind === kind.id ? 'selected' : ''}>${kind.label}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="planner-date">Date</label>
        <input class="input" id="planner-date" type="date" value="${escapeAttr(dialog.date)}">
        <div class="field-error" id="planner-date-error" hidden></div>
      </div>
    </div>

    <div class="field">
      <label for="planner-title">Title</label>
      <input class="input" id="planner-title" data-planner-title maxlength="120" value="${escapeAttr(dialog.title)}" placeholder="e.g. Chapter 8 problems, or No School" autocomplete="off">
      <div class="field-error" id="planner-title-error" hidden></div>
    </div>

    <div class="field">
      <label for="planner-course">Course</label>
      <input class="input" id="planner-course" maxlength="80" value="${escapeAttr(dialog.course)}" placeholder="Optional course" autocomplete="off" list="planner-courses">
      <datalist id="planner-courses">
        ${courses.map(course => `<option value="${escapeAttr(course.title)}"></option>`).join('')}
      </datalist>
    </div>

    <div class="field">
      <label for="planner-notes">Notes</label>
      <textarea class="input" id="planner-notes" rows="3" maxlength="500" placeholder="Optional details, pages, or reminders">${escapeHtml(dialog.notes)}</textarea>
    </div>

    <div class="field">
      <label for="planner-impact">Schedule impact</label>
      <select class="input" id="planner-impact">
        ${PLANNER_IMPACTS.map(impact => `<option value="${impact.id}" ${dialog.impact === impact.id ? 'selected' : ''}>${impact.label}${impact.id === 'no-school' ? ': hide the schedule' : impact.id === 'half-day' ? ': use half-day bells' : ''}</option>`).join('')}
      </select>
      <div class="field-hint">A No School event hides that date in Today, Week, and the printout. A Half Day event uses the half-day bell schedule for that date only.</div>
      <div class="field-error" id="planner-impact-error" hidden></div>
    </div>

    <label class="check-row">
      <input type="checkbox" id="planner-done" ${dialog.done ? 'checked' : ''}>
      <span>Mark as done</span>
    </label>
  `;
}

function savePlannerItem() {
  const dialog = state.plannerDialog;
  if (!dialog) return;
  const titleInput = document.getElementById('planner-title');
  const dateInput = document.getElementById('planner-date');
  const title = titleInput ? titleInput.value.trim() : '';
  const date = normalizeDateKey(dateInput ? dateInput.value : '');
  const titleError = document.getElementById('planner-title-error');
  const dateError = document.getElementById('planner-date-error');
  const impactError = document.getElementById('planner-impact-error');

  [titleError, dateError, impactError].forEach(error => {
    if (error) error.hidden = true;
  });
  [titleInput, dateInput, document.getElementById('planner-impact')].forEach(field => {
    if (field) field.removeAttribute('aria-invalid');
  });

  if (!title) {
    if (titleError) {
      titleError.textContent = 'Enter a title.';
      titleError.hidden = false;
    }
    if (titleInput) {
      titleInput.setAttribute('aria-invalid', 'true');
      titleInput.focus();
    }
    return;
  }
  if (!date) {
    if (dateError) {
      dateError.textContent = 'Choose a valid date.';
      dateError.hidden = false;
    }
    if (dateInput) dateInput.focus();
    return;
  }

  const kindSelect = document.getElementById('planner-kind');
  const courseInput = document.getElementById('planner-course');
  const notesInput = document.getElementById('planner-notes');
  const impactSelect = document.getElementById('planner-impact');
  const doneInput = document.getElementById('planner-done');
  let kind = kindSelect && PLANNER_KIND_IDS.includes(kindSelect.value) ? kindSelect.value : dialog.kind;
  let impact = impactSelect && ['none', 'no-school', 'half-day'].includes(impactSelect.value) ? impactSelect.value : 'none';
  if (impact === 'none') impact = inferPlannerImpact(title) || 'none';
  if (impact !== 'none') kind = 'event';

  const noSchoolConflict = impact === 'half-day' && state.planner.some(item =>
    item.id !== dialog.id && item.date === date && item.impact === 'no-school');
  if (noSchoolConflict) {
    if (impactError) {
      impactError.textContent = 'This date already has a No School event. No School takes precedence; set the schedule impact to None or pick another date.';
      impactError.hidden = false;
    }
    if (impactSelect) {
      impactSelect.setAttribute('aria-invalid', 'true');
      impactSelect.focus();
    }
    return;
  }

  state.planner.forEach(item => {
    if (item.id !== dialog.id && item.date === date && item.impact !== 'none' && impact !== 'none') item.impact = 'none';
  });

  const payload = {
    kind,
    title,
    date,
    course: courseInput ? courseInput.value.trim().slice(0, 80) : '',
    notes: notesInput ? notesInput.value.trim().slice(0, 500) : '',
    impact,
    done: doneInput ? !!doneInput.checked : false
  };

  if (dialog.mode === 'edit') {
    const item = state.planner.find(entry => entry.id === dialog.id);
    if (item) Object.assign(item, payload);
  } else {
    state.planner.push({ id: makeId('planner'), ...payload, createdAt: Date.now() });
  }

  state.planner = sanitizePlanner(state.planner);
  persist();
  if (dom.plannerDialog.open) dom.plannerDialog.close();
  renderAll();
  showToast(`${title} ${dialog.mode === 'edit' ? 'updated' : 'added'} to the planner.`, 'success');
}

async function deletePlannerItem() {
  const dialog = state.plannerDialog;
  if (!dialog || dialog.mode !== 'edit') return;
  const item = state.planner.find(entry => entry.id === dialog.id);
  if (!item) return;
  const ok = await askConfirm({
    eyebrow: 'Planner',
    title: 'Delete this item?',
    message: `${item.title} will be removed from the planner. This cannot be undone.`,
    confirmLabel: 'Delete item',
    danger: true
  });
  if (!ok) return;
  state.planner = state.planner.filter(entry => entry.id !== item.id);
  persist();
  if (dom.plannerDialog.open) dom.plannerDialog.close();
  renderAll();
  showToast(`${item.title} removed.`, 'info');
}

function togglePlannerDone(id) {
  const item = state.planner.find(entry => entry.id === id);
  if (!item || item.impact !== 'none') return;
  item.done = !item.done;
  persist();
  renderCurrentView();
  showToast(`${item.title} ${item.done ? 'marked done' : 'reopened'}.`, 'info');
}

function filterPlanner(kind, value) {
  if (kind === 'kind') {
    if (value !== 'all' && !PLANNER_KIND_IDS.includes(value)) return;
    state.plannerFilter.kind = value;
  } else if (kind === 'course') {
    state.plannerFilter.course = value || '';
  } else if (kind === 'month') {
    state.plannerFilter.month = value || '';
  } else if (kind === 'search') {
    state.plannerFilter.search = value || '';
  }
  renderCurrentView();
}

function filterPlannerSearch(needle) {
  state.plannerFilter.search = needle || '';
  renderCurrentView();
}

function togglePlannerDoneFilter() {
  state.plannerFilter.showDone = !state.plannerFilter.showDone;
  renderCurrentView();
  const next = document.querySelector('[data-action="toggle-planner-done-filter"]');
  if (next) next.focus();
}

function inferPlannerImpact(title) {
  const text = String(title || '').trim();
  if (/no[\s_-]*school|school[\s_-]*closed|holiday/i.test(text)) return 'no-school';
  if (/half[\s_-]*day|early[\s_-]*dismissal/i.test(text)) return 'half-day';
  return '';
}

function inferPlannerKind(title) {
  const text = String(title || '').toLowerCase();
  if (/exam|midterm|final|\btest\b|\bquiz\b/i.test(text)) return 'exam';
  if (/homework|\bhw\b|problem set|reading/i.test(text)) return 'homework';
  if (/assignment|essay|project|lab report|paper\b/i.test(text)) return 'assignment';
  if (/no school|half day|holiday|event|assembly|meeting/i.test(text)) return 'event';
  if (/deadline|important date|reminder|date\b/i.test(text)) return 'date';
  return 'event';
}

function normalizePlannerKind(value) {
  const text = String(value || '').trim().toLowerCase();
  if (!text) return '';
  if (/homework|\bhw\b/.test(text)) return 'homework';
  if (/assignment|project|essay/.test(text)) return 'assignment';
  if (/exam|test|quiz/.test(text)) return 'exam';
  if (/event|activity|assembly/.test(text)) return 'event';
  if (/date|deadline|reminder/.test(text)) return 'date';
  return PLANNER_KIND_IDS.includes(text) ? text : '';
}

function splitPlannerImportRows(text) {
  const source = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!source) return [];
  if (source.includes('\t')) {
    return source.split(/\r?\n/).filter(line => line.trim()).map(line => line.split('\t'));
  }
  if (typeof window.parseRFC4180CSV === 'function') return window.parseRFC4180CSV(source);
  return source.split(/\r?\n/).filter(line => line.trim()).map(line => line.split(','));
}

function parsePlannerImport(text) {
  const rows = splitPlannerImportRows(text).filter(row => row.some(cell => String(cell || '').trim()));
  if (!rows.length) return [];
  const first = rows[0].map(cell => String(cell || '').trim().toLowerCase());
  const alias = {
    date: ['date', 'day', 'when'],
    title: ['title', 'event', 'name', 'assignment', 'homework', 'item'],
    kind: ['kind', 'type', 'category'],
    course: ['course', 'class', 'subject'],
    notes: ['notes', 'note', 'details', 'description'],
    impact: ['impact', 'schedule', 'schedule impact']
  };
  const indexOf = key => first.findIndex(cell => alias[key].some(name => cell === name || cell.includes(name)));
  const header = { date: indexOf('date'), title: indexOf('title'), kind: indexOf('kind'), course: indexOf('course'), notes: indexOf('notes'), impact: indexOf('impact') };
  const hasHeader = header.date !== -1 && header.title !== -1;
  const map = hasHeader
    ? header
    : { date: 0, title: 1, kind: 2, course: 3, notes: 4, impact: 5 };
  const tabDelimited = String(text || '').includes('\t');
  const output = [];
  const seen = new Set();

  rows.slice(hasHeader ? 1 : 0).forEach(row => {
    const cells = row.map(cell => String(cell == null ? '' : cell).trim());
    let dateText = '';
    let title = '';
    let kindText = '';
    let courseText = '';
    let notesText = '';
    let impactText = '';

    if (hasHeader) {
      dateText = map.date >= 0 ? cells[map.date] || '' : '';
      title = map.title >= 0 ? cells[map.title] || '' : '';
      kindText = map.kind >= 0 ? cells[map.kind] || '' : '';
      courseText = map.course >= 0 ? cells[map.course] || '' : '';
      notesText = map.notes >= 0 ? cells[map.notes] || '' : '';
      impactText = map.impact >= 0 ? cells[map.impact] || '' : '';
    } else {
      const trimmedCells = cells.slice();
      while (trimmedCells.length && !trimmedCells[trimmedCells.length - 1]) trimmedCells.pop();
      const line = trimmedCells.join(tabDelimited ? '\t' : ', ').trim();
      const match = line.match(/^([A-Za-z]{3,9}\.?\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?)\s*(?:[,:-]\s*)?(.+)$/);
      if (match && normalizeDateKey(match[1])) {
        dateText = match[1];
        const rest = match[2].split(tabDelimited ? /\t/ : /\s*,\s*/).map(part => part.trim());
        title = rest[0] || '';
        kindText = rest[1] || '';
        courseText = rest[2] || '';
        notesText = rest[3] || '';
        impactText = rest[4] || '';
      } else {
        dateText = cells[0] || '';
        title = cells[1] || '';
        kindText = cells[2] || '';
        courseText = cells[3] || '';
        notesText = cells[4] || '';
        impactText = cells[5] || '';
      }
    }

    const date = normalizeDateKey(dateText);
    if (!date || !title) return;

    let impact = 'none';
    if (/no[\s_-]*school|school[\s_-]*closed|holiday/i.test(impactText)) impact = 'no-school';
    else if (/half[\s_-]*day|early[\s_-]*dismissal/i.test(impactText)) impact = 'half-day';
    if (impact === 'none') impact = inferPlannerImpact(title) || 'none';

    let kind = normalizePlannerKind(kindText);
    if (!kind) kind = inferPlannerKind(title);
    if (impact !== 'none') kind = 'event';

    const item = {
      kind,
      title: title.slice(0, 120),
      date,
      course: courseText.slice(0, 80),
      notes: notesText.slice(0, 500),
      impact,
      done: false
    };
    const key = `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    output.push(item);
  });

  return output;
}

function renderPlannerImportPreview() {
  if (!dom.plannerImportPreview) return;
  const draft = state.plannerImportDraft || '';
  const items = parsePlannerImport(draft);
  const noSchool = items.filter(item => item.impact === 'no-school').length;
  const halfDay = items.filter(item => item.impact === 'half-day').length;
  if (!draft.trim()) {
    dom.plannerImportPreview.innerHTML = `<div class="import-preview-empty">${icon('import', 'icon icon-lg')} Nothing to preview yet. Paste dates and events above.</div>`;
    if (dom.plannerImportButton) dom.plannerImportButton.disabled = true;
    return;
  }
  if (!items.length) {
    dom.plannerImportPreview.innerHTML = `<div class="import-preview-empty">${icon('alert', 'icon icon-lg')} No dated items were found. Check the date format and try again.</div>`;
    if (dom.plannerImportButton) dom.plannerImportButton.disabled = true;
    return;
  }
  dom.plannerImportPreview.innerHTML = `
    <div class="planner-import-stats">
      <span class="badge">${items.length} ${items.length === 1 ? 'item' : 'items'}</span>
      ${noSchool ? `<span class="badge badge-warning">${noSchool} No School</span>` : ''}
      ${halfDay ? `<span class="badge badge-accent">${halfDay} Half Day</span>` : ''}
    </div>
    <div class="planner-import-list">
      ${items.slice(0, 8).map(item => `
        <div class="planner-import-row">
          <span class="planner-import-date">${escapeHtml(formatPlannerDate(item.date))}</span>
          <span class="planner-import-copy">
            <span class="planner-import-title">${escapeHtml(item.title)}</span>
            <span class="planner-import-meta">${escapeHtml(getPlannerKind(item.kind).label)}${item.impact !== 'none' ? ` / ${escapeHtml(getPlannerImpactLabel(item.impact))}` : ''}${item.course ? ` / ${escapeHtml(item.course)}` : ''}</span>
          </span>
        </div>
      `).join('')}
      ${items.length > 8 ? `<div class="preview-more">And ${items.length - 8} more.</div>` : ''}
    </div>
  `;
  if (dom.plannerImportButton) dom.plannerImportButton.disabled = false;
}

function openPlannerImport() {
  if (!dom.plannerImportDialog) return;
  if (dom.plannerImportText) dom.plannerImportText.value = state.plannerImportDraft || '';
  renderPlannerImportPreview();
  if (!dom.plannerImportDialog.open) dom.plannerImportDialog.showModal();
  requestAnimationFrame(() => {
    if (dom.plannerImportText) dom.plannerImportText.focus();
  });
}

function closePlannerImport() {
  if (dom.plannerImportDialog && dom.plannerImportDialog.open) dom.plannerImportDialog.close();
}

async function pastePlannerClipboard() {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    showToast('Clipboard access is not available here. Paste with Ctrl+V instead.', 'error');
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      showToast('The clipboard is empty.', 'error');
      return;
    }
    state.plannerImportDraft = text;
    if (dom.plannerImportText) dom.plannerImportText.value = text;
    renderPlannerImportPreview();
    showToast('Clipboard text pasted.', 'success');
  } catch (error) {
    console.warn(error);
    showToast('Clipboard access was blocked. Paste with Ctrl+V instead.', 'error');
  }
}

function importPlannerItems() {
  const items = parsePlannerImport(state.plannerImportDraft || '');
  if (!items.length) {
    showToast('No dated planner items were found.', 'error');
    return;
  }
  const existing = new Set(state.planner.map(item => `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`));
  const added = [];
  items.forEach(item => {
    const key = `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`;
    if (existing.has(key)) return;
    state.planner.push({ id: makeId('planner'), ...item, createdAt: Date.now() });
    existing.add(key);
    added.push(item);
  });
  if (!added.length) {
    showToast('Every item in that paste is already in the planner.', 'info');
    return;
  }
  state.planner = sanitizePlanner(state.planner);
  persist();
  closePlannerImport();
  renderAll();
  const impactCount = added.filter(item => item.impact !== 'none').length;
  showToast(`${added.length} ${added.length === 1 ? 'item' : 'items'} imported${impactCount ? `, including ${impactCount} schedule ${impactCount === 1 ? 'change' : 'changes'}` : ''}.`, 'success');
}

/* --------------------------------------------------------------------------
   AI Studio
   -------------------------------------------------------------------------- */

const AI_TABS = [
  { id: 'tutor', label: 'Tutor', icon: 'spark', note: 'Guided hints, never the answer' },
  { id: 'math', label: 'Math solver', icon: 'calc', note: 'Steps, checks, and a final answer' },
  { id: 'plan', label: 'Planner AI', icon: 'target', note: 'Priorities and study blocks' },
  { id: 'practice', label: 'Practice test', icon: 'list', note: 'A quiz built from your material' },
  { id: 'ai-import', label: 'AI Import', icon: 'import', note: 'Convert typed text or screenshots to planner items' },
  { id: 'flashcards', label: 'Flashcards', icon: 'book', note: 'Spaced-repetition cards from your material' },
  { id: 'study-guide', label: 'Study Guide', icon: 'target', note: 'Review guide and test questions from your notes' },
  { id: 'writing-coach', label: 'Writing Coach', icon: 'edit', note: 'Feedback on essays and drafts' },
  { id: 'essay-outliner', label: 'Essay Outliner', icon: 'book', note: 'Structure essays with thesis and outline' },
  { id: 'grade-calc', label: 'Grade Calculator', icon: 'chart', note: 'Calculate grades you need on remaining work' },
  { id: 'concepts', label: 'Concept Explainer', icon: 'spark', note: 'Plain-language explanations with examples' },
  { id: 'youtube-playlist', label: 'YouTube Playlist', icon: 'play', note: 'Curate a YouTube playlist to learn any topic' }
];

const STUDENT_LINKS = [
  { title: 'PowerSchool', desc: 'Grades and attendance', href: 'https://bcts.powerschool.com/public/', icon: 'chart' },
  { title: 'Schoology', desc: 'Courses and assignments', href: 'https://bca.schoology.com/', icon: 'book' },
  { title: 'Counselor booking', desc: 'Book a counselor meeting', href: 'https://outlook.office365.com/book/CounselorBookings@bergen.org/', icon: 'users' },
  { title: 'Find your bus', desc: 'Route and stop lookup', href: 'https://mybca.link/docs/findbus/', icon: 'map-pin' },
  { title: 'Bus list', desc: 'Live BCA bus board', href: 'https://app.mybca.link/buses/list', icon: 'bus' },
  { title: 'Gemini', desc: 'Open-ended research', href: 'https://gemini.google.com/app', icon: 'spark' },
  { title: 'NotebookLM', desc: 'Source-grounded notebooks', href: 'https://notebook.google.com/', icon: 'book' },
  { title: 'Outlook', desc: 'School email and calendar', href: 'https://outlook.office.com/mail/', icon: 'mail' },
  { title: 'Drive', desc: 'Documents and files', href: 'https://drive.google.com/', icon: 'folder' },
  { title: 'Humanize AI', desc: 'Refine your own writing', href: 'https://www.humanizeai.pro/', icon: 'edit' }
];

function aiHasKey() {
  return !!(state.ai.key || (window.BCA_AI && window.BCA_AI.getKey()));
}

function requireAiKey() {
  if (aiHasKey()) return true;
  showToast('Add a Gemini API key in Settings to use AI tools.', 'info');
  openSettings('ai');
  return false;
}

function aiCourseTitles() {
  return getCourses().map(course => course.title);
}

function aiTodayLabel() {
  return state.now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function aiPlannerSnapshot() {
  return state.planner
    .filter(item => !item.done && item.date >= getDateKey(state.now))
    .sort((a, b) => a.date.localeCompare(b.date) || plannerKindRank(a.kind) - plannerKindRank(b.kind))
    .slice(0, 80)
    .map(item => ({
      date: item.date,
      title: item.title,
      kind: getPlannerKind(item.kind).label,
      course: item.course,
      impact: getPlannerImpactLabel(item.impact)
    }));
}

function aiFriendlyError(error) {
  const message = String((error && error.message) || '').trim();
  const status = error && error.status;
  const code = error && error.code;
  if (code === 'missing-key') return 'Add a Gemini API key in Settings first.';
  if (code === 'network') return 'Could not reach Gemini. Check the connection and try again.';
  if (status === 400 && /api key not valid|api_key_invalid|invalid api key/i.test(message)) {
    return 'Gemini rejected that key. Check the key and try again.';
  }
  if (status === 401 || status === 403) return 'This key cannot use Gemini. Check the key and its permissions.';
  if (status === 404) return 'That Gemini model is not available for this key. Try another model in Settings.';
  if (status === 410) return 'That Gemini model has been retired. Pick another model in Settings.';
  if (status === 429) return 'The Gemini quota is used up for now. Wait a minute and try again.';
  if (status >= 500) return 'Gemini had a server error. Try again in a moment.';
  return message || 'The Gemini request failed. Try again.';
}

function renderAiMarkdown(text) {
  if (window.BCA_AI && window.BCA_AI.renderMarkdown) return window.BCA_AI.renderMarkdown(text);
  return `<p>${escapeHtml(text)}</p>`;
}

function renderAi() {
  const key = state.ai.key || (window.BCA_AI ? window.BCA_AI.getKey() : '');
  const connected = !!key;
  const aiStatus = state.ai.status;
  const aiRejected = !!(connected && aiStatus && aiStatus.ok === false && aiStatus.httpStatus === 400);
  const aiIssue = !!(connected && aiStatus && aiStatus.ok === false && !aiRejected);
  const activeModel = state.ai.model || (window.BCA_AI ? window.BCA_AI.getProvider('gemini').defaultModel : '') || '';
  const modelName = window.BCA_AI ? window.BCA_AI.modelLabel(activeModel) : activeModel;
  return `
    <div class="page-head ai-page-head">
      <div>
        <p class="eyebrow">${icon('spark')} Gemini studio / powered by Google Gemini</p>
        <h1 class="page-title">A study desk that thinks with you.</h1>
        <p class="page-lede">Gemini powers the Socratic tutor, the step-by-step math solver, the planner that ranks the work, and practice tests built from your own material. Your key stays in this browser, and every tool stays locked until it is connected.</p>
      </div>
      <div class="page-head-side">
        <button class="btn ${connected ? 'btn-outline' : 'btn-primary'} btn-sm" type="button" data-action="open-settings" data-settings-target="ai">
          ${icon('key')} ${connected ? 'Manage key' : 'Add Gemini key'}
        </button>
      </div>
    </div>

    <div class="ai-status-strip">
      <span class="ai-status-item">
        <span class="status-dot ${aiRejected ? 'is-error' : connected && !aiIssue ? 'is-live' : ''}"></span>
        ${aiRejected ? 'Key rejected' : aiIssue ? 'Connection issue' : connected ? 'Gemini ready' : 'Gemini locked'}
      </span>
      <span class="ai-status-item">${icon('shield')} ${connected ? 'Key stored only in this browser' : 'No key stored'}</span>
      <span class="ai-status-item">${icon('spark')} ${connected ? escapeHtml(`Gemini / ${modelName}`) : 'Add a Gemini key to unlock'}</span>
    </div>

    ${connected ? renderAiWorkspace() : renderAiLocked()}
  `;
}

function renderAiLocked() {
  return `
    <section class="ai-locked">
      <div class="ai-locked-main">
        <span class="ai-locked-icon">${icon('lock')}</span>
        <div>
          <p class="eyebrow">Gemini locked</p>
          <h2 class="ai-locked-title">Unlock the Gemini desk with an API key.</h2>
          <p class="ai-locked-copy">The tutor, math solver, planner AI, practice tests, and Schoology import stay off until a Gemini key from Google AI Studio is saved. The key never leaves this browser.</p>
          <div class="ai-locked-actions">
            <button class="btn btn-primary" type="button" data-action="open-settings" data-settings-target="ai">${icon('key')} Add Gemini key</button>
            <a class="btn btn-outline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">${icon('arrow-up-right')} Get a Gemini key</a>
          </div>
        </div>
      </div>
      <ol class="ai-steps">
        <li><span>01</span>Open Google AI Studio and create a Gemini API key.</li>
        <li><span>02</span>Paste the key in Settings under the Gemini card.</li>
        <li><span>03</span>Choose a Gemini model, then save and test the connection.</li>
        <li><span>04</span>Return here. Every Gemini tool unlocks at once.</li>
      </ol>
      <p class="ai-fineprint">${icon('shield')} The key is stored under a separate browser key. It is never added to the timetable, planner, or Firebase sync payload.</p>
    </section>

    <div class="ai-feature-grid">
      ${AI_TABS.map(tab => `
        <article class="ai-feature-card">
          <span class="ai-feature-icon">${icon(tab.icon)}</span>
          <h3>${escapeHtml(tab.label)}</h3>
          <p>${escapeHtml(tab.note)}</p>
        </article>
      `).join('')}
    </div>
  `;
}

function renderAiWorkspace() {
  const connected = aiHasKey();
  const tab = AI_TABS.some(item => item.id === state.ai.tab) ? state.ai.tab : 'tutor';
  state.ai.tab = tab;
  const panel = tab === 'math'
    ? renderAiMathPanel()
    : tab === 'plan'
      ? renderAiPlannerPanel()
      : tab === 'practice'
        ? renderAiPracticePanel()
        : tab === 'ai-import'
          ? renderAiImportPanel()
          : tab === 'flashcards'
            ? renderAiFlashcardsPanel()
            : tab === 'study-guide'
              ? renderAiStudyGuidePanel()
              : tab === 'writing-coach'
                ? renderAiWritingCoachPanel()
                : tab === 'essay-outliner'
                  ? renderAiEssayOutlinerPanel()
                  : tab === 'grade-calc'
                    ? renderAiGradeCalcPanel()
                    : tab === 'concepts'
                      ? renderAiConceptsPanel()
                      : tab === 'youtube-playlist'
                        ? renderAiYoutubePlaylistPanel()
                        : renderAiTutorPanel();

  const studyTabs = AI_TABS.filter(item => ['tutor', 'math', 'concepts', 'flashcards', 'study-guide', 'practice'].includes(item.id));
  const toolTabs = AI_TABS.filter(item => !['tutor', 'math', 'concepts', 'flashcards', 'study-guide', 'practice'].includes(item.id));
  const renderTabBtns = list => list.map(item => `
    <button class="ai-tab${tab === item.id ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tab === item.id}" data-action="ai-tab" data-tab="${item.id}" ${!connected ? 'disabled' : ''}>
      ${icon(item.icon)}
      <span>${item.label}</span>
    </button>
  `).join('');

  return `
    <section class="ai-workspace">
      <div class="ai-tabs" role="tablist" aria-label="AI tools">
        <div class="ai-tab-group" role="group" aria-label="Study and solving">
          ${renderTabBtns(studyTabs)}
        </div>
        <span class="ai-tabs-sep" aria-hidden="true"></span>
        <div class="ai-tab-group" role="group" aria-label="Writing and planning">
          ${renderTabBtns(toolTabs)}
        </div>
      </div>
      <div class="ai-panel" role="tabpanel" aria-label="${escapeAttr(AI_TABS.find(item => item.id === tab).label)}">
        ${panel}
      </div>
    </section>
  `;
}

function renderAiToolHead(eyebrow, title, copy, extra) {
  return `
    <div class="ai-tool-head">
      <div>
        <p class="eyebrow">${escapeHtml(eyebrow)}</p>
        <h2 class="ai-tool-title">${escapeHtml(title)}</h2>
        <p class="ai-tool-copy">${escapeHtml(copy)}</p>
      </div>
      ${extra || ''}
    </div>
  `;
}

function renderAiSuggestions(target, items) {
  return `<div class="ai-suggestions">${items.map(text => `
    <button class="ai-suggestion" type="button" data-action="ai-suggest" data-target="${target}" data-text="${escapeAttr(text)}">${escapeHtml(text)}</button>
  `).join('')}</div>`;
}

function renderAiTutorPanel() {
  const messages = state.ai.chat;
  return `
    ${renderAiToolHead(
    'Socratic mode',
    'Chrono Tutor',
    'Ask about a concept, a problem, an essay, or a study plan. The tutor answers with questions and hints, never the finished answer.',
    `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-tutor" ${messages.length ? '' : 'disabled'}>${icon('refresh')} Clear chat</button>`
  )}
    <div class="ai-chat-log" id="ai-chat-log" aria-live="polite">
      ${messages.length
      ? messages.map(renderAiMessage).join('')
      : `<div class="ai-chat-empty">
            <span class="ai-chat-empty-icon">${icon('spark')}</span>
            <h3>Ask for a hint, not the answer.</h3>
            <p>Start with what you know, where you are stuck, and what you have tried. The tutor will ask one question at a time and move you forward.</p>
            ${renderAiSuggestions('tutor', [
        'I am stuck on a geometry proof and do not know the first step.',
        'Help me study for a DBQ without writing it for me.',
        'Explain photosynthesis by asking me questions.'
      ])}
          </div>`}
      ${state.ai.chatBusy ? `<div class="ai-typing"><span></span><span></span><span></span><span class="ai-typing-label">Thinking of a guiding question</span></div>` : ''}
    </div>
    <div class="ai-composer">
      <textarea class="input ai-composer-input" data-ai-chat-draft data-ai-enter-send rows="3" placeholder="What are you working on? Include the subject and what you have tried.">${escapeHtml(state.ai.chatDraft)}</textarea>
      <div class="ai-composer-foot">
        <span class="ai-composer-hint">Enter to send / Shift+Enter for a new line</span>
        <button class="btn btn-primary btn-sm" type="button" data-action="send-tutor" ${state.ai.chatBusy ? 'disabled' : ''}>${icon('send')} Guide me</button>
      </div>
    </div>
  `;
}

function renderAiMathPanel() {
  const messages = state.ai.math;
  return `
    ${renderAiToolHead(
    'Step-by-step mode',
    'Chrono Math',
    'Type a problem or attach a screenshot. The solver transcribes the problem, shows every step, and checks the final answer.',
    `<button class="btn btn-ghost btn-sm" type="button" data-action="clear-math" ${messages.length || state.ai.mathImage ? '' : 'disabled'}>${icon('refresh')} Clear</button>`
  )}
    <div class="ai-chat-log" id="ai-math-log" aria-live="polite">
      ${messages.length
      ? messages.map(renderAiMessage).join('')
      : `<div class="ai-chat-empty">
            <span class="ai-chat-empty-icon">${icon('calc')}</span>
            <h3>Bring the problem, keep the steps.</h3>
            <p>Paste an equation, a word problem, or a screenshot from a worksheet. Attach an image when the problem is handwritten or has a diagram.</p>
            ${renderAiSuggestions('math', [
        'Solve step by step: 3x^2 - 12x + 9 = 0',
        'A block slides down a 30 degree incline with friction. Find its acceleration.',
        'Find the derivative of f(x) = x^3 ln(x).'
      ])}
          </div>`}
      ${state.ai.mathBusy ? `<div class="ai-typing"><span></span><span></span><span></span><span class="ai-typing-label">Working through the steps</span></div>` : ''}
    </div>
    ${renderAiMathAttachment()}
    <div class="ai-composer">
      <textarea class="input ai-composer-input" data-ai-math-draft data-ai-enter-send rows="3" placeholder="Type the problem, or attach a screenshot and press Solve.">${escapeHtml(state.ai.mathDraft)}</textarea>
      <div class="ai-composer-foot">
        <label class="btn btn-outline btn-sm ai-file-button">
          ${icon('camera')} Attach screenshot
          <input type="file" accept="image/*" data-ai-math-image hidden>
        </label>
        <span class="ai-composer-hint">Enter to solve / Shift+Enter for a new line</span>
        <button class="btn btn-primary btn-sm" type="button" data-action="send-math" ${state.ai.mathBusy ? 'disabled' : ''}>${icon('send')} Solve</button>
      </div>
    </div>
  `;
}

function renderAiMathAttachment() {
  const image = state.ai.mathImage;
  if (!image) return '';
  return `
    <div class="ai-attach-preview">
      <img src="${escapeAttr(image.dataUrl)}" alt="Attached math problem">
      <div class="ai-attach-copy">
        <span>${escapeHtml(image.name || 'Screenshot')}</span>
        <button class="btn btn-ghost btn-sm" type="button" data-action="remove-math-image">${icon('x')} Remove</button>
      </div>
    </div>
  `;
}

function renderAiPlannerPanel() {
  const plan = state.ai.plan;
  const openItems = state.planner.filter(item => !item.done).length;
  return `
    ${renderAiToolHead(
    'Priority mode',
    'Planner AI',
    'The planner reads your open work, ranks it by urgency and effort, then fits study blocks into the windows you give it.',
    `<span class="badge">${openItems} open ${openItems === 1 ? 'item' : 'items'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field">
        <label for="ai-plan-time">When are you free?</label>
        <textarea class="input" id="ai-plan-time" data-ai-plan-time rows="3">${escapeHtml(plan.time)}</textarea>
        <div class="field-hint">Include school nights, weekends, practices, and commute. The planner will fit blocks inside these windows.</div>
      </div>
      <div class="field">
        <label for="ai-plan-help">Where do you need the most help?</label>
        <textarea class="input" id="ai-plan-help" data-ai-plan-help rows="3" placeholder="e.g. Chemistry stoichiometry, DBQ outlines, Spanish speaking">${escapeHtml(plan.help)}</textarea>
        <div class="field-hint">Name the courses or skills that feel shaky. The planner will give them more time.</div>
      </div>
    </div>
    <div class="ai-actions">
      <button class="btn btn-primary" type="button" data-action="run-planner-ai" ${plan.busy ? 'disabled' : ''}>${icon('spark')} ${plan.busy ? 'Building plan...' : 'Build study plan'}</button>
      <button class="btn btn-ghost" type="button" data-action="clear-plan-ai" ${plan.busy ? 'disabled' : ''}>${icon('refresh')} Clear</button>
      <span class="ai-action-note">${aiCourseTitles().length} active ${aiCourseTitles().length === 1 ? 'course' : 'courses'}</span>
    </div>
    ${plan.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(plan.error)}</div>` : ''}
    ${plan.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Reading the planner and building study blocks...</div>` : ''}
    ${renderAiPlanResult()}
  `;
}

function renderAiPlanResult() {
  const plan = state.ai.plan;
  const result = plan.result;
  if (!result) return '';
  const priorities = Array.isArray(result.priorities) ? result.priorities : [];
  const sessions = Array.isArray(result.sessions) ? result.sessions : [];
  const notes = Array.isArray(result.notes) ? result.notes : [];
  const groups = [];
  const groupMap = new Map();
  sessions.forEach(session => {
    if (!groupMap.has(session.date)) {
      groupMap.set(session.date, []);
      groups.push(session.date);
    }
    groupMap.get(session.date).push(session);
  });

  return `
    <div class="ai-result">
      <div class="ai-result-head">
        <div>
          <p class="eyebrow">Study plan</p>
          <h3 class="ai-result-title">${escapeHtml(result.summary || 'Your next block')}</h3>
        </div>
        <button class="btn btn-primary btn-sm" type="button" data-action="add-plan-sessions" ${sessions.length && !plan.added ? '' : 'disabled'}>
          ${icon('plus')} ${plan.added ? `${plan.added} added` : `Add ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}
        </button>
      </div>

      ${priorities.length ? `
        <div class="ai-priority-list">
          ${priorities.map(priority => `
            <div class="ai-priority-row">
              <span class="ai-priority-urgency is-${escapeAttr(priority.urgency || 'medium')}">${escapeHtml(priority.urgency || 'medium')}</span>
              <span class="ai-priority-copy">
                <span class="ai-priority-title">${escapeHtml(priority.title)}</span>
                <span class="ai-priority-meta">${escapeHtml(priority.course || 'No course')}${priority.due ? ` / due ${escapeHtml(formatPlannerDate(priority.due))}` : ''}${priority.why ? ` / ${escapeHtml(priority.why)}` : ''}</span>
              </span>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${groups.length ? `
        <div class="ai-session-list">
          ${groups.map(date => `
            <div class="ai-session-day">
              <div class="ai-session-date">${escapeHtml(formatPlannerDate(date))}</div>
              <div class="ai-session-rows">
                ${groupMap.get(date).map(session => `
                  <div class="ai-session-row">
                    <span class="ai-session-time">${escapeHtml(aiFormatClock(session.start))} - ${escapeHtml(aiFormatClock(session.end))}</span>
                    <span class="ai-session-copy">
                      <span class="ai-session-focus">${escapeHtml(session.focus)}</span>
                      <span class="ai-session-meta">${escapeHtml(session.course || 'No course')}${session.method ? ` / ${escapeHtml(session.method)}` : ''}</span>
                    </span>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="ai-empty-inline">No study blocks were returned. Add more open work or a clearer time window and try again.</div>`}

      ${notes.length ? `<ul class="ai-note-list">${notes.map(note => `<li>${escapeHtml(note)}</li>`).join('')}</ul>` : ''}
    </div>
  `;
}

function renderAiPracticePanel() {
  const practice = state.ai.practice;
  return `
    ${renderAiToolHead(
    'Retrieval mode',
    'Practice test',
    'Paste notes, a study guide, or a chapter summary. The generator turns it into a multiple-choice test and explains every answer.',
    `<span class="badge">${practice.quiz ? `${practice.quiz.questions.length} questions` : 'No test yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-practice-source-field">
        <label for="ai-practice-source">Material to test</label>
        <textarea class="input" id="ai-practice-source" data-ai-practice-source rows="6" placeholder="Paste the notes, vocabulary, formulas, or reading summary you want to be tested on.">${escapeHtml(practice.source)}</textarea>
        <div class="field-hint">Only the pasted material is used. The test will not invent facts outside it.</div>
      </div>
      <div class="ai-practice-controls">
        <div class="field">
          <label for="ai-practice-count">Questions</label>
          <select class="input" id="ai-practice-count" data-ai-practice-count>
            ${[5, 8, 10, 15, 20].map(count => `<option value="${count}" ${Number(practice.count) === count ? 'selected' : ''}>${count}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="ai-practice-difficulty">Difficulty</label>
          <select class="input" id="ai-practice-difficulty" data-ai-practice-difficulty>
            ${[['easy', 'Easy'], ['mixed', 'Mixed'], ['hard', 'Hard'], ['exam', 'Exam level']].map(([value, label]) => `<option value="${value}" ${practice.difficulty === value ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" type="button" data-action="run-practice" ${practice.busy ? 'disabled' : ''}>${icon('spark')} ${practice.busy ? 'Writing test...' : 'Generate test'}</button>
      </div>
    </div>
    ${practice.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(practice.error)}</div>` : ''}
    ${practice.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Building questions from your material...</div>` : ''}
    ${renderAiQuiz()}
  `;
}

function renderAiQuiz() {
  const practice = state.ai.practice;
  const quiz = practice.quiz;
  if (!quiz) return '';
  const answers = practice.answers || {};
  const graded = practice.graded;
  const questions = quiz.questions;
  const correct = questions.filter(question => answers[question.id] === question.answerIndex).length;
  const answered = questions.filter(question => answers[question.id] !== undefined).length;
  const letters = 'ABCD';

  return `
    <div class="ai-quiz">
      <div class="ai-quiz-head">
        <div>
          <p class="eyebrow">Practice test</p>
          <h3 class="ai-result-title">${escapeHtml(quiz.title || 'Practice test')}</h3>
          <p class="ai-quiz-meta">${questions.length} questions / ${answered} answered</p>
        </div>
        ${graded ? `<span class="badge ${correct === questions.length ? 'badge-success' : 'badge-accent'}">${correct} / ${questions.length} correct</span>` : `<span class="badge">Ungraded</span>`}
      </div>
      ${questions.map((question, index) => {
    const selected = answers[question.id];
    const isCorrect = graded && selected === question.answerIndex;
    const isWrong = graded && selected !== undefined && selected !== question.answerIndex;
    return `
          <article class="ai-question${graded ? (isCorrect ? ' is-correct' : ' is-wrong') : ''}">
            <div class="ai-question-head">
              <span class="ai-question-index">${String(index + 1).padStart(2, '0')}</span>
              <h4>${escapeHtml(question.question)}</h4>
            </div>
            <div class="ai-options">
              ${question.options.map((option, optionIndex) => {
      const optionSelected = selected === optionIndex;
      const optionCorrect = graded && optionIndex === question.answerIndex;
      const optionWrong = graded && optionSelected && optionIndex !== question.answerIndex;
      return `
                  <label class="ai-option${optionSelected ? ' is-selected' : ''}${optionCorrect ? ' is-correct' : ''}${optionWrong ? ' is-wrong' : ''}">
                    <input type="radio" name="ai-quiz-${question.id}" value="${optionIndex}" data-quiz-option data-question-id="${question.id}" ${optionSelected ? 'checked' : ''} ${graded ? 'disabled' : ''}>
                    <span class="ai-option-letter">${letters[optionIndex] || optionIndex + 1}</span>
                    <span>${escapeHtml(option)}</span>
                  </label>
                `;
    }).join('')}
            </div>
            ${graded ? `<div class="ai-explanation"><strong>${isCorrect ? 'Correct' : `Answer: ${letters[question.answerIndex] || question.answerIndex + 1}`}</strong> ${escapeHtml(question.explanation || '')}</div>` : ''}
          </article>
        `;
  }).join('')}
      <div class="ai-quiz-actions">
        ${graded
      ? `<button class="btn btn-primary btn-sm" type="button" data-action="reset-practice">${icon('refresh')} Retake</button>
             <button class="btn btn-outline btn-sm" type="button" data-action="new-practice">${icon('spark')} New test</button>`
      : `<button class="btn btn-primary btn-sm" type="button" data-action="grade-practice">${icon('check')} Check answers</button>`}
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------  
   AI Import panel
   -------------------------------------------------------------------------- */

function renderAiImportPanel() {
  const imp = state.ai.aiImport;
  return `
    ${renderAiToolHead(
    'Universal import',
    'AI Import',
    'Paste any school text or attach screenshots. AI converts everything into dated planner items: homework, assignments, exams, events, holidays, and schedule changes. Nothing is imported until you review the preview.',
    `<span class="badge">${imp.items.length} item${imp.items.length === 1 ? '' : 's'} converted</span>`
  )}
    <div class="ai-form-grid ai-import-form">
      <div class="field ai-import-source-field">
        <label for="ai-import-source">Typed text</label>
        <textarea class="input" id="ai-import-source" data-ai-import-source rows="6" placeholder="Paste an assignment list, syllabus, calendar, email, or announcement. AI Import reads any school text.">${escapeHtml(imp.source)}</textarea>
        <div class="field-hint">Only the pasted text and attached screenshots are sent to Gemini. Nothing is imported until you confirm the preview.</div>
      </div>
      <div class="ai-import-images">
        <label class="btn btn-outline btn-sm ai-file-button" type="button">
          ${icon('camera')} Attach screenshots
          <input type="file" accept="image/*" multiple data-ai-import-images hidden>
        </label>
        ${imp.images.length ? `
          <div class="ai-import-image-list">
            ${imp.images.map((image, index) => `
              <div class="ai-import-image-item">
                <img src="${escapeAttr(image.dataUrl)}" alt="Attached screenshot ${index + 1}">
                <button class="btn btn-ghost btn-sm" type="button" data-action="remove-ai-import-image" data-index="${index}">${icon('x')} Remove</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
        <div class="field-hint">Screenshots are read with your text. Attach photos of worksheets, assignment boards, or printed calendars.</div>
      </div>
      <div class="ai-import-actions">
        <button class="btn btn-primary" type="button" data-action="run-ai-import" ${imp.busy ? 'disabled' : ''}>${icon('spark')} ${imp.busy ? 'Reading...' : 'Convert with AI'}</button>
        <button class="btn btn-ghost" type="button" data-action="clear-ai-import" ${imp.busy ? 'disabled' : ''}>${icon('refresh')} Clear</button>
      </div>
    </div>
    ${imp.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(imp.error)}</div>` : ''}
    ${imp.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Reading the text and screenshots...</div>` : ''}
    ${renderAiImportPreview()}
  `;
}

function renderAiImportPreview() {
  const imp = state.ai.aiImport;
  const items = imp.items;
  if (!items.length) return '';
  return `
    <div class="ai-result">
      <div class="ai-result-head">
        <div>
          <p class="eyebrow">Conversion preview</p>
          <h3 class="ai-result-title">${escapeHtml(imp.summary || 'Planner items')}</h3>
        </div>
        <button class="btn btn-primary btn-sm" type="button" data-action="import-ai-items" ${imp.busy ? 'disabled' : ''}>
          ${icon('plus')} ${imp.items.length === 1 ? 'Import item' : `Import ${imp.items.length} items`}
        </button>
      </div>
      <div class="planner-import-list">
        ${items.map(item => `
          <div class="planner-import-row">
            <span class="planner-import-date">${escapeHtml(formatPlannerDate(item.date))}</span>
            <span class="planner-import-copy">
              <span class="planner-import-title">${escapeHtml(item.title)}</span>
              <span class="planner-import-meta">${escapeHtml(getPlannerKind(item.kind).label)}${item.impact !== 'none' ? ` / ${escapeHtml(getPlannerImpactLabel(item.impact))}` : ''}${item.course ? ` / ${escapeHtml(item.course)}` : ''}${item.notes ? ` / ${escapeHtml(item.notes)}` : ''}</span>
            </span>
          </div>
        `).join('')}
      </div>
      ${imp.rawOutput ? `<details class="ai-raw"><summary>${icon('info')} AI output</summary><pre>${escapeHtml(imp.rawOutput)}</pre></details>` : ''}
    </div>
  `;
}

/* --------------------------------------------------------------------------  
   Flashcards panel
   -------------------------------------------------------------------------- */

function renderAiFlashcardsPanel() {
  const cards = state.ai.flashcards;
  return `
    ${renderAiToolHead(
    'Spaced repetition',
    'Flashcards',
    'Turn notes or readings into question-and-answer cards with hints. Review them yourself or print them for offline study.',
    `<span class="badge">${cards.deck ? `${cards.deck.cards.length} cards` : 'No deck yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-flashcards-source-field">
        <label for="ai-flashcards-source">Material</label>
        <textarea class="input" id="ai-flashcards-source" data-ai-flashcards-source rows="6" placeholder="Paste notes, a reading, or a chapter summary to build flashcards from.">${escapeHtml(cards.source)}</textarea>
        <div class="field-hint">One idea per card. The deck uses only your material.</div>
      </div>
      <div class="ai-flashcards-controls">
        <div class="field">
          <label for="ai-flashcards-count">Cards</label>
          <select class="input" id="ai-flashcards-count" data-ai-flashcards-count>
            ${[5, 8, 10, 15, 20].map(count => `<option value="${count}" ${Number(cards.count) === count ? 'selected' : ''}>${count}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" type="button" data-action="run-ai-flashcards" ${cards.busy ? 'disabled' : ''}>${icon('spark')} ${cards.busy ? 'Writing cards...' : 'Generate deck'}</button>
      </div>
    </div>
    ${cards.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(cards.error)}</div>` : ''}
    ${cards.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Building the deck...</div>` : ''}
    ${renderAiFlashcards()}
  `;
}

function renderAiFlashcards() {
  const deck = state.ai.flashcards.deck;
  if (!deck) return '';
  return `
    <div class="ai-quiz">
      <div class="ai-quiz-head">
        <div>
          <p class="eyebrow">Flashcard deck</p>
          <h3 class="ai-result-title">${escapeHtml(deck.title || 'Flashcards')}</h3>
          <p class="ai-quiz-meta">${deck.cards.length} cards</p>
        </div>
      </div>
      ${deck.cards.map((card, index) => `
        <article class="ai-question">
          <div class="ai-question-head">
            <span class="ai-question-index">${String(index + 1).padStart(2, '0')}</span>
            <h4>${escapeHtml(card.front)}</h4>
          </div>
          <div class="ai-flashcard-back" style="display:none;">
            <p>${escapeHtml(card.back)}</p>
            ${card.hint ? `<p class="ai-flashcard-hint">Hint: ${escapeHtml(card.hint)}</p>` : ''}
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-action="toggle-flashcard" data-index="${index}">${icon('chevron-right')} Show answer</button>
        </article>
      `).join('')}
    </div>
  `;
}

/* --------------------------------------------------------------------------  
   Study Guide panel
   -------------------------------------------------------------------------- */

function renderAiStudyGuidePanel() {
  const guide = state.ai.studyGuide;
  return `
    ${renderAiToolHead(
    'Review mode',
    'Study Guide',
    'Paste notes or attach screenshots. AI builds a structured review guide with key terms, formulas, likely test questions, and a timed 20-minute review.',
    `<span class="badge">${guide.guide ? 'Guide ready' : 'No guide yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-studyguide-source-field">
        <label for="ai-studyguide-source">Material</label>
        <textarea class="input" id="ai-studyguide-source" data-ai-studyguide-source rows="6" placeholder="Paste your notes, reading, or lecture summary.">${escapeHtml(guide.source)}</textarea>
        <div class="field-hint">Only your material is used to build the guide.</div>
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-study-guide" ${guide.busy ? 'disabled' : ''}>${icon('spark')} ${guide.busy ? 'Building guide...' : 'Generate study guide'}</button>
    </div>
    ${guide.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(guide.error)}</div>` : ''}
    ${guide.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Building the study guide...</div>` : ''}
    ${renderAiStudyGuide()}
  `;
}

function renderAiStudyGuide() {
  const guide = state.ai.studyGuide.guide;
  if (!guide) return '';
  return `<div class="ai-result">${renderAiMarkdown(guide)}</div>`;
}

/* --------------------------------------------------------------------------  
   Writing Coach panel
   -------------------------------------------------------------------------- */

function renderAiWritingCoachPanel() {
  const coach = state.ai.writingCoach;
  return `
    ${renderAiToolHead(
    'Feedback mode',
    'Writing Coach',
    'Paste an assignment and a draft. The coach gives feedback on thesis, organization, evidence, and style without rewriting your work.',
    `<span class="badge">${coach.feedback ? 'Feedback ready' : 'No feedback yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-writing-assignment-field">
        <label for="ai-writing-assignment">Assignment prompt (optional)</label>
        <textarea class="input" id="ai-writing-assignment" data-ai-writing-assignment rows="3" placeholder="Paste the essay or assignment prompt so feedback is judged against it.">${escapeHtml(coach.assignment)}</textarea>
      </div>
      <div class="field ai-writing-draft-field">
        <label for="ai-writing-draft">Your draft</label>
        <textarea class="input" id="ai-writing-draft" data-ai-writing-draft rows="8" placeholder="Paste your draft. The coach will not rewrite it.">${escapeHtml(coach.draft)}</textarea>
        <div class="field-hint">Quotes are limited to a few words at a time so your voice stays in the draft.</div>
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-writing-coach" ${coach.busy ? 'disabled' : ''}>${icon('spark')} ${coach.busy ? 'Reviewing draft...' : 'Get feedback'}</button>
    </div>
    ${coach.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(coach.error)}</div>` : ''}
    ${coach.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Reviewing your draft...</div>` : ''}
    ${renderAiWritingCoach()}
  `;
}

function renderAiWritingCoach() {
  const feedback = state.ai.writingCoach.feedback;
  if (!feedback) return '';
  return `<div class="ai-result">${renderAiMarkdown(feedback)}</div>`;
}

/* --------------------------------------------------------------------------  
   Concept Explainer panel
   -------------------------------------------------------------------------- */

function renderAiConceptsPanel() {
  const concepts = state.ai.concepts;
  return `
    ${renderAiToolHead(
    'Explanation mode',
    'Concept Explainer',
    'Ask about any school topic. Get a one-sentence version, a concrete example, where students get stuck, and check-yourself questions.',
    `<span class="badge">${concepts.explanation ? 'Explained' : 'No explanation yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-concepts-topic-field">
        <label for="ai-concepts-topic">Topic</label>
        <input class="input" id="ai-concepts-topic" data-ai-concepts-topic type="text" placeholder="e.g. Photosynthesis, the French Revolution, stoichiometry" value="${escapeHtml(concepts.topic)}">
      </div>
      <div class="field ai-concepts-level-field">
        <label for="ai-concepts-level">Level</label>
        <select class="input" id="ai-concepts-level" data-ai-concepts-level>
          <option value="high school" ${concepts.level === 'high school' ? 'selected' : ''}>High school</option>
          <option value="college" ${concepts.level === 'college' ? 'selected' : ''}>College</option>
          <option value="beginner" ${concepts.level === 'beginner' ? 'selected' : ''}>Beginner</option>
        </select>
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-concepts" ${concepts.busy ? 'disabled' : ''}>${icon('spark')} ${concepts.busy ? 'Explaining...' : 'Explain concept'}</button>
    </div>
    ${concepts.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(concepts.error)}</div>` : ''}
    ${concepts.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Building the explanation...</div>` : ''}
    ${renderAiConcepts()}
  `;
}

function renderAiConcepts() {
  const explanation = state.ai.concepts.explanation;
  if (!explanation) return '';
  return `<div class="ai-result">${renderAiMarkdown(explanation)}</div>`;
}

/* --------------------------------------------------------------------------  
   YouTube Playlist panel
   -------------------------------------------------------------------------- */

function renderAiYoutubePlaylistPanel() {
  const yt = state.ai.youtubePlaylist;
  return `
    ${renderAiToolHead(
    'YouTube curation',
    'YouTube Playlist',
    'Ask the AI to curate a YouTube playlist of educational videos on any topic. Open the playlist on YouTube or create it in your own YouTube account (requires linking Google account).',
    `<span class="badge">${yt.playlist ? `${yt.playlist.items.length} videos` : 'No playlist yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-youtube-topic-field">
        <label for="ai-youtube-topic">Topic to learn</label>
        <input class="input" id="ai-youtube-topic" data-ai-youtube-topic type="text" placeholder="e.g. Photosynthesis, Calculus, World War II, Spanish grammar" value="${escapeHtml(yt.topic)}">
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-youtube-playlist" ${yt.busy ? 'disabled' : ''}>${icon('spark')} ${yt.busy ? 'Curating...' : 'Curate playlist'}</button>
    </div>
    ${yt.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(yt.error)}</div>` : ''}
    ${yt.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Curating playlist...</div>` : ''}
    ${renderAiYoutubePlaylist()}
    ${yt.playlistUrl ? `<div class="ai-youtube-actions" style="margin-top:14px;">
      <a href="${escapeAttr(yt.playlistUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">${icon('play')} Open on YouTube</a>
      <button class="btn btn-outline btn-sm" type="button" data-action="create-youtube-playlist">${icon('play')} Create in my YouTube account</button>
    </div>` : ''}
  `;
}

function renderAiYoutubePlaylist() {
  const playlist = state.ai.youtubePlaylist.playlist;
  if (!playlist || !playlist.items || !playlist.items.length) return '';
  return `
    <div class="ai-result">
      <div class="ai-result-head">
        <div>
          <p class="eyebrow">Curated playlist</p>
          <h3 class="ai-result-title">${escapeHtml(playlist.title || 'Learning Playlist')}</h3>
          <p class="ai-quiz-meta">${playlist.items.length} videos</p>
        </div>
      </div>
      <div class="ai-playlist-list">
        ${playlist.items.map(video => `
          <a href="${escapeAttr(video.url || `https://www.youtube.com/watch?v=${video.videoId}`)}" target="_blank" rel="noopener noreferrer" class="ai-playlist-item">
            <span class="ai-playlist-title">${escapeHtml(video.title || 'Untitled')}</span>
            <span class="ai-playlist-arrow">${icon('arrow-up-right')}</span>
          </a>
        `).join('')}
      </div>
      ${playlist.notes ? `<p class="ai-playlist-note">${escapeHtml(playlist.notes)}</p>` : ''}
    </div>
  `;
}

/* --------------------------------------------------------------------------  
   Essay Outliner panel
   -------------------------------------------------------------------------- */

function renderAiEssayOutlinerPanel() {
  const eo = state.ai.essayOutliner;
  return `
    ${renderAiToolHead(
    'Essay structure',
    'Essay Outliner',
    'Paste your assignment and any draft or notes. The outliner builds a thesis statement, body paragraph structure, and conclusion without writing the essay for you.',
    `<span class="badge">${eo.outline ? 'Outline ready' : 'No outline yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-essay-assignment-field">
        <label for="ai-essay-assignment">Assignment prompt</label>
        <textarea class="input" id="ai-essay-assignment" data-ai-essay-assignment rows="3" placeholder="Paste the essay prompt or assignment description.">${escapeHtml(eo.assignment)}</textarea>
      </div>
      <div class="field ai-essay-draft-field">
        <label for="ai-essay-draft">Your draft or notes (optional)</label>
        <textarea class="input" id="ai-essay-draft" data-ai-essay-draft rows="6" placeholder="Paste any draft, notes, or ideas you already have.">${escapeHtml(eo.draft)}</textarea>
        <div class="field-hint">The outliner will build a structure around your ideas, not replace your voice.</div>
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-essay-outliner" ${eo.busy ? 'disabled' : ''}>${icon('spark')} ${eo.busy ? 'Outlining...' : 'Build outline'}</button>
    </div>
    ${eo.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(eo.error)}</div>` : ''}
    ${eo.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Building the outline...</div>` : ''}
    ${renderAiEssayOutliner()}
  `;
}

function renderAiEssayOutliner() {
  const outline = state.ai.essayOutliner.outline;
  if (!outline) return '';
  return `<div class="ai-result">${renderAiMarkdown(outline)}</div>`;
}

/* --------------------------------------------------------------------------  
   Grade Calculator panel
   -------------------------------------------------------------------------- */

function renderAiGradeCalcPanel() {
  const gc = state.ai.gradeCalc;
  return `
    ${renderAiToolHead(
    'Grade planning',
    'Grade Calculator',
    'Figure out what grade you need on remaining assignments, tests, or the final exam to reach your target course grade.',
    `<span class="badge">${gc.result ? 'Calculated' : 'No result yet'}</span>`
  )}
    <div class="ai-form-grid">
      <div class="field ai-grade-current-field">
        <label for="ai-grade-current">Current grade (%)</label>
        <input class="input" id="ai-grade-current" data-ai-grade-current type="number" min="0" max="100" step="0.1" placeholder="e.g. 87.5" value="${escapeHtml(gc.currentGrade)}">
      </div>
      <div class="field ai-grade-target-field">
        <label for="ai-grade-target">Target grade (%)</label>
        <input class="input" id="ai-grade-target" data-ai-grade-target type="number" min="0" max="100" step="0.1" placeholder="e.g. 90" value="${escapeHtml(gc.targetGrade)}">
      </div>
      <div class="field ai-grade-weight-field">
        <label for="ai-grade-weight">Weight of remaining work (%)</label>
        <input class="input" id="ai-grade-weight" data-ai-grade-weight type="number" min="0" max="100" step="0.1" placeholder="e.g. 20" value="${escapeHtml(gc.weightRemaining)}">
        <div class="field-hint">The percentage of the course grade that remaining assignments, tests, or the final are worth.</div>
      </div>
      <button class="btn btn-primary" type="button" data-action="run-ai-grade-calc" ${gc.busy ? 'disabled' : ''}>${icon('chart')} ${gc.busy ? 'Calculating...' : 'Calculate needed grade'}</button>
    </div>
    ${gc.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(gc.error)}</div>` : ''}
    ${gc.busy ? `<div class="ai-loading"><span class="ai-loading-dot"></span> Calculating...</div>` : ''}
    ${renderAiGradeCalc()}
  `;
}

function renderAiGradeCalc() {
  const result = state.ai.gradeCalc.result;
  if (!result) return '';
  return `
    <div class="ai-result">
      <div class="ai-result-head">
        <div>
          <p class="eyebrow">Result</p>
          <h3 class="ai-result-title">You need ${result.needed}% on remaining work</h3>
        </div>
      </div>
      <p class="ai-grade-explain">With a current grade of ${result.current}% and remaining work worth ${result.weight}% of the course, you need to average <strong>${result.needed}%</strong> on the remaining work to reach your target of ${result.target}%.</p>
      ${result.possible !== undefined ? `<p class="ai-grade-note">${result.possible}</p>` : ''}
    </div>
  `;
}

function renderAiMessage(message) {
  const isUser = message.role === 'user';
  const isError = message.role === 'error';
  return `
    <article class="ai-message${isUser ? ' is-user' : isError ? ' is-error' : ' is-model'}">
      <div class="ai-avatar">${isUser ? 'You' : isError ? icon('alert') : icon('spark')}</div>
      <div class="ai-message-body">
        <div class="ai-message-meta">${isUser ? 'You' : isError ? 'Gemini / error' : `Gemini${message.model ? ` / ${escapeHtml(window.BCA_AI ? window.BCA_AI.modelLabel(message.model) : message.model)}` : ''}`}</div>
        ${message.image ? `<img class="ai-message-image" src="${escapeAttr(message.image.dataUrl)}" alt="Attached problem">` : ''}
        <div class="ai-message-text">${isError ? `<p>${escapeHtml(message.text)}</p>` : renderAiMarkdown(message.text)}</div>
      </div>
    </article>
  `;
}

function aiFormatClock(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return String(value || '');
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour = hours % 12 || 12;
  return `${hour}:${minutes} ${suffix}`;
}

function aiNormalizeClock(value) {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return '';
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function aiMinutes(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

function sanitizePlannerAiResult(input) {
  const source = input && typeof input === 'object' ? input : {};
  const today = getDateKey(state.now);
  const priorities = (Array.isArray(source.priorities) ? source.priorities : []).map(item => {
    if (!item || typeof item !== 'object') return null;
    const title = String(item.title || '').trim().slice(0, 120);
    if (!title) return null;
    const urgency = ['high', 'medium', 'low'].includes(item.urgency) ? item.urgency : 'medium';
    return {
      title,
      course: window.BCA_AI ? window.BCA_AI.matchCourse(item.course, aiCourseTitles()) : '',
      due: window.BCA_AI ? window.BCA_AI.normalizeDate(item.due, state.now) : '',
      why: String(item.why || '').trim().slice(0, 180),
      urgency
    };
  }).filter(Boolean).slice(0, 6);

  const sessions = (Array.isArray(source.sessions) ? source.sessions : []).map(item => {
    if (!item || typeof item !== 'object') return null;
    const date = window.BCA_AI ? window.BCA_AI.normalizeDate(item.date, state.now) : '';
    if (!date || date < today) return null;
    const start = aiNormalizeClock(item.start);
    const end = aiNormalizeClock(item.end);
    if (!start || !end || aiMinutes(end) <= aiMinutes(start)) return null;
    const focus = String(item.focus || '').trim().slice(0, 120);
    if (!focus) return null;
    return {
      date,
      start,
      end,
      focus,
      course: window.BCA_AI ? window.BCA_AI.matchCourse(item.course, aiCourseTitles()) : '',
      method: String(item.method || '').trim().slice(0, 160)
    };
  }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)).slice(0, 12);

  const notes = (Array.isArray(source.notes) ? source.notes : [])
    .map(note => String(note || '').trim())
    .filter(Boolean)
    .slice(0, 5);

  return {
    summary: String(source.summary || 'Your study plan').trim().slice(0, 220),
    priorities,
    sessions,
    notes
  };
}

function sanitizePracticeQuiz(input) {
  const source = input && typeof input === 'object' ? input : {};
  const questions = (Array.isArray(source.questions) ? source.questions : []).map((question, index) => {
    if (!question || typeof question !== 'object') return null;
    const text = String(question.question || '').trim();
    const options = (Array.isArray(question.options) ? question.options : [])
      .map(option => String(option || '').trim())
      .filter(Boolean)
      .slice(0, 4);
    if (!text || options.length < 2) return null;
    const answerIndex = Number(question.answerIndex);
    return {
      id: index + 1,
      question: text.slice(0, 500),
      options,
      answerIndex: Number.isInteger(answerIndex) && answerIndex >= 0 && answerIndex < options.length ? answerIndex : 0,
      explanation: String(question.explanation || '').trim().slice(0, 500)
    };
  }).filter(Boolean).slice(0, 20);
  return {
    title: String(source.title || 'Practice test').trim().slice(0, 120),
    questions
  };
}

function scrollAiLog(id) {
  requestAnimationFrame(() => {
    const log = document.getElementById(id);
    if (log) log.scrollTop = log.scrollHeight;
  });
}

function setAiTab(tab) {
  if (!AI_TABS.some(item => item.id === tab)) return;
  state.ai.tab = tab;
  renderCurrentView();
}

function useAiSuggestion(target, text) {
  if (target === 'math') {
    state.ai.mathDraft = text;
    const field = document.querySelector('[data-ai-math-draft]');
    if (field) {
      field.value = text;
      field.focus();
    }
    return;
  }
  state.ai.chatDraft = text;
  const field = document.querySelector('[data-ai-chat-draft]');
  if (field) {
    field.value = text;
    field.focus();
  }
}

async function sendTutorMessage() {
  if (state.ai.chatBusy) return;
  const text = state.ai.chatDraft.trim();
  if (!text) {
    showToast('Type a question first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  state.ai.chat.push({ role: 'user', text, at: Date.now() });
  state.ai.chatDraft = '';
  state.ai.chatBusy = true;
  state.ai.chatError = null;
  renderCurrentView();
  scrollAiLog('ai-chat-log');

  try {
    const transcript = state.ai.chat
      .filter(message => message.role === 'user' || message.role === 'model')
      .slice(-16)
      .map(message => `${message.role === 'user' ? 'Student' : 'Tutor'}: ${message.text}`)
      .join('\n\n');
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.tutorSystem(aiCourseTitles()),
      prompt: `Here is the conversation so far:\n\n${transcript}\n\nReply to the student's latest message. Ask one guiding question and do not give the answer.`,
      temperature: 0.45,
      maxOutputTokens: 1600,
      thinkingBudget: 0
    });
    state.ai.chat.push({ role: 'model', text: result.text, at: Date.now(), model: result.model });
    persist();
  } catch (error) {
    const message = aiFriendlyError(error);
    state.ai.chatError = message;
    state.ai.chat.push({ role: 'error', text: message, at: Date.now() });
    persist();
  } finally {
    state.ai.chatBusy = false;
    if (state.route === 'ai') {
      renderCurrentView();
      scrollAiLog('ai-chat-log');
    }
  }
}

function clearTutorChat() {
  state.ai.chat = [];
  state.ai.chatError = null;
  renderCurrentView();
}

async function handleAiMathImage(file) {
  if (!file) return;
  if (!window.BCA_AI) {
    showToast('The AI engine did not load. Reload the page and try again.', 'error');
    return;
  }
  try {
    const image = await window.BCA_AI.prepareImage(file);
    state.ai.mathImage = image;
    renderCurrentView();
    showToast('Screenshot attached.', 'success');
  } catch (error) {
    showToast(error.message || 'The image could not be attached.', 'error');
  }
}

function removeAiMathImage() {
  state.ai.mathImage = null;
  renderCurrentView();
}

async function sendMathMessage() {
  if (state.ai.mathBusy) return;
  const text = state.ai.mathDraft.trim();
  const image = state.ai.mathImage;
  if (!text && !image) {
    showToast('Add a problem or a screenshot first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  const prompt = text || 'Solve the problem in this image.';
  state.ai.math.push({
    role: 'user',
    text: prompt,
    image: image ? { dataUrl: image.dataUrl, name: image.name } : null,
    at: Date.now()
  });
  state.ai.mathDraft = '';
  state.ai.mathImage = null;
  state.ai.mathBusy = true;
  state.ai.mathError = null;
  renderCurrentView();
  scrollAiLog('ai-math-log');

  try {
    const transcript = state.ai.math
      .filter(message => message.role === 'user' || message.role === 'model')
      .slice(-8)
      .map(message => `${message.role === 'user' ? 'Student' : 'Solver'}: ${message.text}`)
      .join('\n\n');
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.mathSystem(),
      prompt: `Here is the conversation so far:\n\n${transcript}\n\nSolve the latest problem completely. Show every step, state assumptions, and check the answer.`,
      image: image ? { data: image.data, mimeType: image.mimeType } : undefined,
      temperature: 0.2,
      maxOutputTokens: 4096,
      thinkingBudget: 1024
    });
    state.ai.math.push({ role: 'model', text: result.text, at: Date.now(), model: result.model });
  } catch (error) {
    const message = aiFriendlyError(error);
    state.ai.mathError = message;
    state.ai.math.push({ role: 'error', text: message, at: Date.now() });
  } finally {
    state.ai.mathBusy = false;
    if (state.route === 'ai') {
      renderCurrentView();
      scrollAiLog('ai-math-log');
    }
  }
}

function clearMathChat() {
  state.ai.math = [];
  state.ai.mathDraft = '';
  state.ai.mathImage = null;
  state.ai.mathError = null;
  renderCurrentView();
}

async function runPlannerAi() {
  if (state.ai.plan.busy) return;
  if (!requireAiKey()) return;

  state.ai.plan.busy = true;
  state.ai.plan.error = null;
  state.ai.plan.result = null;
  state.ai.plan.added = 0;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.plannerSystem(aiTodayLabel()),
      prompt: window.BCA_AI.plannerPrompt({
        today: aiTodayLabel(),
        items: aiPlannerSnapshot(),
        courses: aiCourseTitles(),
        time: state.ai.plan.time,
        help: state.ai.plan.help
      }),
      json: true,
      temperature: 0.3,
      maxOutputTokens: 4096,
      thinkingBudget: 1024
    });
    state.ai.plan.result = sanitizePlannerAiResult(window.BCA_AI.parseJSON(result.text));
  } catch (error) {
    state.ai.plan.error = aiFriendlyError(error);
  } finally {
    state.ai.plan.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

function addPlanSessionsToPlanner() {
  const result = state.ai.plan.result;
  const sessions = result && Array.isArray(result.sessions) ? result.sessions : [];
  if (!sessions.length) {
    showToast('There are no study sessions to add.', 'info');
    return;
  }
  const existing = new Set(state.planner.map(item => `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`));
  const added = [];
  sessions.forEach(session => {
    const title = `Study: ${session.focus}`.slice(0, 120);
    const notes = `${aiFormatClock(session.start)} - ${aiFormatClock(session.end)}${session.method ? ` / ${session.method}` : ''}`.slice(0, 500);
    const key = `${session.date}::${title.toLowerCase()}::event::none::${(session.course || '').toLowerCase()}`;
    if (existing.has(key)) return;
    state.planner.push({
      id: makeId('planner'),
      kind: 'event',
      title,
      course: session.course || '',
      date: session.date,
      notes,
      impact: 'none',
      done: false,
      createdAt: Date.now()
    });
    existing.add(key);
    added.push(session);
  });
  if (!added.length) {
    showToast('Those study blocks are already in the planner.', 'info');
    return;
  }
  state.planner = sanitizePlanner(state.planner);
  persist();
  state.ai.plan.added = added.length;
  renderAll();
  showToast(`${added.length} study ${added.length === 1 ? 'block' : 'blocks'} added to the planner.`, 'success');
}

function clearPlannerAi() {
  state.ai.plan.result = null;
  state.ai.plan.error = null;
  state.ai.plan.added = 0;
  renderCurrentView();
}

async function runPracticeAi() {
  if (state.ai.practice.busy) return;
  const source = state.ai.practice.source.trim();
  if (!source) {
    showToast('Paste the material first.', 'info');
    return;
  }
  if (source.length < 40) {
    showToast('Add a little more material so the questions have something to test.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  const count = Number(state.ai.practice.count) || 8;
  const difficulty = state.ai.practice.difficulty || 'mixed';
  state.ai.practice.busy = true;
  state.ai.practice.error = null;
  state.ai.practice.quiz = null;
  state.ai.practice.answers = {};
  state.ai.practice.graded = false;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.practiceSystem(count, difficulty),
      prompt: window.BCA_AI.practicePrompt({ source, count, difficulty }),
      json: true,
      temperature: 0.55,
      maxOutputTokens: 6144,
      thinkingBudget: 1024
    });
    const quiz = sanitizePracticeQuiz(window.BCA_AI.parseJSON(result.text));
    if (!quiz.questions.length) throw new Error('The AI did not return usable questions. Try again with more material.');
    state.ai.practice.quiz = quiz;
  } catch (error) {
    state.ai.practice.error = aiFriendlyError(error);
  } finally {
    state.ai.practice.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

async function runAiImport() {
  const imp = state.ai.aiImport;
  const source = imp.source.trim();
  if (!source && !imp.images.length) {
    showToast('Paste text or attach screenshots first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  imp.busy = true;
  imp.error = null;
  imp.items = [];
  imp.rawOutput = '';
  imp.summary = '';
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.aiImportSystem(aiCourseTitles(), aiTodayLabel()),
      prompt: window.BCA_AI.aiImportPrompt(source, aiTodayLabel(), imp.images.length),
      images: imp.images,
      json: true,
      temperature: 0.2,
      maxOutputTokens: 6144,
      thinkingBudget: 1024
    });
    imp.rawOutput = result.text;
    imp.model = result.model;
    const parsed = window.BCA_AI.parseJSON(result.text);
    imp.summary = String(parsed.summary || 'Planner items').trim().slice(0, 220);
    imp.items = sanitizeAiImportItems(parsed.items);
    if (!imp.items.length) {
      imp.error = 'No dated items were found. Try pasting more specific dates or clearer screenshots.';
    }
  } catch (error) {
    imp.error = aiFriendlyError(error);
  } finally {
    imp.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

function sanitizeAiImportItems(items) {
  const today = getDateKey(state.now);
  const seen = new Set();
  return (Array.isArray(items) ? items : []).map(item => {
    if (!item || typeof item !== 'object') return null;
    const date = normalizeDateKey(item.date);
    if (!date || date < today) return null;
    const title = String(item.title || '').trim().slice(0, 120);
    if (!title) return null;
    const kind = PLANNER_KIND_IDS.includes(item.kind) ? item.kind : 'event';
    const impact = item.impact === 'no-school' || item.impact === 'half-day' ? item.impact : 'none';
    const course = window.BCA_AI ? window.BCA_AI.matchCourse(item.course, aiCourseTitles()) : '';
    const notes = String(item.notes || '').trim().slice(0, 300);
    const key = `${date}::${title.toLowerCase()}::${kind}::${impact}::${course.toLowerCase()}`;
    if (seen.has(key)) return null;
    seen.add(key);
    return { date, title, kind, course, notes, impact };
  }).filter(Boolean).slice(0, 60);
}

async function attachAiImportImages(files) {
  if (!window.BCA_AI) {
    showToast('The AI engine did not load. Reload the page and try again.', 'error');
    return;
  }
  const imp = state.ai.aiImport;
  const added = [];
  for (const file of files) {
    try {
      const image = await window.BCA_AI.prepareImage(file);
      added.push(image);
    } catch (error) {
      showToast(error.message || 'An image could not be attached.', 'error');
    }
  }
  imp.images = [...imp.images, ...added];
  renderCurrentView();
  if (added.length) showToast(`${added.length} screenshot${added.length === 1 ? '' : 's'} attached.`, 'success');
}

function removeAiImportImage(index) {
  const imp = state.ai.aiImport;
  if (index >= 0 && index < imp.images.length) {
    imp.images.splice(index, 1);
    renderCurrentView();
  }
}

function clearAiImport() {
  state.ai.aiImport = {
    source: '',
    images: [],
    busy: false,
    items: [],
    error: null,
    model: '',
    summary: ''
  };
  renderCurrentView();
}

function importAiItems() {
  const imp = state.ai.aiImport;
  const items = imp.items;
  if (!items.length) {
    showToast('Convert text or screenshots first.', 'info');
    return;
  }
  const existing = new Set(state.planner.map(item => `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`));
  const added = [];
  items.forEach(item => {
    const key = `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`;
    if (existing.has(key)) return;
    state.planner.push({ id: makeId('planner'), ...item, createdAt: Date.now() });
    existing.add(key);
    added.push(item);
  });
  if (!added.length) {
    showToast('Every converted item is already in the planner.', 'info');
    return;
  }
  state.planner = sanitizePlanner(state.planner);
  persist();
  clearAiImport();
  renderAll();
  showToast(`${added.length} ${added.length === 1 ? 'item' : 'items'} imported from AI Import.`, 'success');
}

async function runAiFlashcards() {
  const cards = state.ai.flashcards;
  const source = cards.source.trim();
  if (!source) {
    showToast('Paste material first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  cards.busy = true;
  cards.error = null;
  cards.deck = null;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.flashcardsSystem(Number(cards.count) || 8),
      prompt: window.BCA_AI.flashcardsPrompt({ source, count: Number(cards.count) || 8 }),
      json: true,
      temperature: 0.5,
      maxOutputTokens: 6144,
      thinkingBudget: 1024
    });
    cards.deck = sanitizeFlashcards(window.BCA_AI.parseJSON(result.text), Number(cards.count) || 8);
  } catch (error) {
    cards.error = aiFriendlyError(error);
  } finally {
    cards.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

function sanitizeFlashcards(input, count) {
  const cards = (Array.isArray(input.cards) ? input.cards : []).map((card, index) => {
    if (!card || typeof card !== 'object') return null;
    const front = String(card.front || '').trim().slice(0, 180);
    const back = String(card.back || '').trim().slice(0, 400);
    if (!front || !back) return null;
    return {
      id: index + 1,
      front,
      back: back,
      hint: String(card.hint || '').trim().slice(0, 120)
    };
  }).filter(Boolean).slice(0, count);
  return {
    title: String(input.title || 'Flashcards').trim().slice(0, 120),
    cards
  };
}

function toggleFlashcard(index) {
  const deck = state.ai.flashcards.deck;
  if (!deck || index < 0 || index >= deck.cards.length) return;
  const card = deck.cards[index];
  const back = document.querySelector(`[data-action="toggle-flashcard"][data-index="${index}"]`).closest('.ai-question').querySelector('.ai-flashcard-back');
  const button = document.querySelector(`[data-action="toggle-flashcard"][data-index="${index}"]`);
  const showing = back.style.display !== 'none';
  back.style.display = showing ? 'none' : 'block';
  if (button) button.textContent = showing ? `${icon('chevron-right')} Show answer` : `${icon('chevron-right')} Hide answer`;
}

async function runAiStudyGuide() {
  const guide = state.ai.studyGuide;
  const source = guide.source.trim();
  if (!source) {
    showToast('Paste material first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  guide.busy = true;
  guide.error = null;
  guide.guide = null;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.studyGuideSystem(),
      prompt: window.BCA_AI.studyGuidePrompt({ source }),
      temperature: 0.5,
      maxOutputTokens: 8192,
      thinkingBudget: 1024
    });
    guide.guide = result.text;
  } catch (error) {
    guide.error = aiFriendlyError(error);
  } finally {
    guide.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

async function runAiWritingCoach() {
  const coach = state.ai.writingCoach;
  const draft = coach.draft.trim();
  if (!draft) {
    showToast('Paste a draft first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  coach.busy = true;
  coach.error = null;
  coach.feedback = null;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.writingCoachSystem(),
      prompt: window.BCA_AI.writingCoachPrompt({ assignment: coach.assignment, draft }),
      temperature: 0.5,
      maxOutputTokens: 8192,
      thinkingBudget: 1024
    });
    coach.feedback = result.text;
  } catch (error) {
    coach.error = aiFriendlyError(error);
  } finally {
    coach.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

async function runAiConcepts() {
  const concepts = state.ai.concepts;
  const topic = concepts.topic.trim();
  if (!topic) {
    showToast('Enter a topic first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  concepts.busy = true;
  concepts.error = null;
  concepts.explanation = null;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.conceptSystem(),
      prompt: window.BCA_AI.conceptPrompt({ topic, level: concepts.level || 'high school' }),
      temperature: 0.5,
      maxOutputTokens: 8192,
      thinkingBudget: 1024
    });
    concepts.explanation = result.text;
  } catch (error) {
    concepts.error = aiFriendlyError(error);
  } finally {
    concepts.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

async function runAiYoutubePlaylist() {
  const yt = state.ai.youtubePlaylist;
  const topic = yt.topic.trim();
  if (!topic) {
    showToast('Enter a topic first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  yt.busy = true;
  yt.error = null;
  yt.playlist = null;
  yt.playlistUrl = '';
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.youtubePlaylistSystem(),
      prompt: window.BCA_AI.youtubePlaylistPrompt({ topic }),
      temperature: 0.5,
      maxOutputTokens: 8192,
      thinkingBudget: 1024
    });
    yt.playlist = sanitizeYoutubePlaylist(result.text);
    // Build a YouTube search URL as fallback, and a playlist URL if we got video IDs
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' tutorial')}`;
    if (yt.playlist && yt.playlist.items && yt.playlist.items.length) {
      const videoIds = yt.playlist.items
        .map(v => v.videoId)
        .filter(Boolean)
        .join(',');
      yt.playlistUrl = videoIds
        ? `https://www.youtube.com/watch_videos?video_ids=${videoIds}`
        : searchUrl;
    } else {
      yt.playlistUrl = searchUrl;
    }
  } catch (error) {
    yt.error = aiFriendlyError(error);
  } finally {
    yt.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

async function createYoutubePlaylist() {
  const yt = state.ai.youtubePlaylist;
  if (!yt.playlist || !yt.playlist.items || !yt.playlist.items.length) {
    showToast('Curate a playlist first.', 'info');
    return;
  }
  const videoIds = yt.playlist.items.map(v => v.videoId).filter(Boolean);
  if (!videoIds.length) {
    showToast('No valid videos in playlist.', 'error');
    return;
  }

  try {
    const firebaseApi = await loadFirebase();
    const user = firebaseApi.auth.currentUser;
    if (!user) throw new Error('No signed-in user.');

    // Get YouTube access token via Google OAuth
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/youtube');
    provider.setCustomParameters({ prompt: 'consent' });
    const result = await window.firebase.auth().reauthenticateWithPopup(user, provider);
    const credential = window.firebase.auth.GoogleAuthProvider.credentialFromResult(result);
    if (!credential || !credential.accessToken) {
      throw new Error('Could not obtain YouTube access token.');
    }

    const token = credential.accessToken;

    // Create the playlist
    const createResp = await fetch('https://www.googleapis.com/youtube/v3/playlists?part=snippet,status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        snippet: {
          title: `BCA Chrono: ${yt.playlist.title || 'Learning Playlist'}`,
          description: `Curated by BCA Chrono AI for: ${yt.topic}`
        },
        status: { privacyStatus: 'private' }
      })
    });
    if (!createResp.ok) throw new Error('Failed to create YouTube playlist.');
    const playlistData = await createResp.json();
    const playlistId = playlistData.id;

    // Add videos to the playlist
    for (const videoId of videoIds.slice(0, 50)) {
      await fetch('https://www.googleapis.com/youtube/v3/playlistItems?part=snippet', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          snippet: {
            playlistId: playlistId,
            resourceId: { kind: 'youtube#video', videoId: videoId }
          }
        })
      });
    }

    yt.playlistUrl = `https://www.youtube.com/playlist?list=${playlistId}`;
    renderCurrentView();
    showToast('YouTube playlist created in your account!', 'success');
  } catch (error) {
    console.warn('Create YouTube playlist failed', error);
    showToast('Could not create YouTube playlist. Make sure you linked your Google account.', 'error');
  }
}

function sanitizeYoutubePlaylist(text) {
  try {
    const parsed = window.BCA_AI.parseJSON(text);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    const items = parsed.items.map((item, index) => ({
      index: index + 1,
      title: String(item.title || '').trim().slice(0, 100),
      videoId: String(item.videoId || '').trim().slice(0, 20),
      url: item.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : '',
      description: String(item.description || '').trim().slice(0, 200)
    })).filter(item => item.title);
    if (!items.length) return null;
    return {
      title: String(parsed.title || 'Learning Playlist').trim().slice(0, 100),
      items,
      notes: String(parsed.notes || '').trim().slice(0, 300)
    };
  } catch (error) {
    return null;
  }
}

async function runAiEssayOutliner() {
  const eo = state.ai.essayOutliner;
  const assignment = eo.assignment.trim();
  if (!assignment) {
    showToast('Paste the assignment prompt first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  eo.busy = true;
  eo.error = null;
  eo.outline = null;
  renderCurrentView();

  try {
    const result = await window.BCA_AI.generate({
      provider: state.ai.provider,
      system: window.BCA_AI.essayOutlinerSystem(),
      prompt: window.BCA_AI.essayOutlinerPrompt({ assignment: eo.assignment, draft: eo.draft }),
      temperature: 0.5,
      maxOutputTokens: 8192,
      thinkingBudget: 1024
    });
    eo.outline = result.text;
  } catch (error) {
    eo.error = aiFriendlyError(error);
  } finally {
    eo.busy = false;
    if (state.route === 'ai') renderCurrentView();
  }
}

function runAiGradeCalc() {
  const gc = state.ai.gradeCalc;
  const current = parseFloat(gc.currentGrade);
  const target = parseFloat(gc.targetGrade);
  const weight = parseFloat(gc.weightRemaining);

  if (isNaN(current) || isNaN(target) || isNaN(weight)) {
    gc.error = 'Fill in all three fields with numbers.';
    renderCurrentView();
    return;
  }
  if (current < 0 || current > 100 || target < 0 || target > 100 || weight < 0 || weight > 100) {
    gc.error = 'Percentages must be between 0 and 100.';
    renderCurrentView();
    return;
  }
  if (weight === 0) {
    gc.error = 'Remaining work weight must be greater than 0.';
    renderCurrentView();
    return;
  }

  const needed = ((target - current * (1 - weight / 100)) / (weight / 100));
  const possible = needed > 100
    ? `That target is not reachable — even 100% on all remaining work would only get you to ${(current * (1 - weight / 100) + weight).toFixed(1)}%.`
    : needed < 0
      ? `You have already exceeded your target. You can score as low as ${Math.max(0, needed).toFixed(1)}% on remaining work and still keep a ${target}%.`
      : null;

  gc.result = {
    current: current.toFixed(1),
    target: target.toFixed(1),
    weight: weight.toFixed(1),
    needed: Math.max(0, Math.min(100, needed)).toFixed(1),
    possible
  };
  gc.error = null;
  renderCurrentView();
}

function gradePractice() {
  const quiz = state.ai.practice.quiz;
  if (!quiz) return;
  const missing = quiz.questions.filter(question => state.ai.practice.answers[question.id] === undefined);
  if (missing.length) {
    showToast(`Answer all ${quiz.questions.length} questions first.`, 'info');
    return;
  }
  state.ai.practice.graded = true;
  renderCurrentView();
  requestAnimationFrame(() => {
    const quizElement = document.querySelector('.ai-quiz');
    if (quizElement) quizElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function resetPractice() {
  state.ai.practice.answers = {};
  state.ai.practice.graded = false;
  renderCurrentView();
}

function newPractice() {
  state.ai.practice.quiz = null;
  state.ai.practice.answers = {};
  state.ai.practice.graded = false;
  state.ai.practice.error = null;
  renderCurrentView();
}

function saveAiKeyFromSettings() {
  const input = document.querySelector('[data-ai-key-input]');
  const value = input ? input.value.trim() : '';
  const providerId = 'gemini';
  if (!value) {
    showToast('Paste a Gemini API key first.', 'error');
    return;
  }
  if (window.BCA_AI && !window.BCA_AI.looksLikeKey(value)) {
    showToast('That does not look like a Gemini API key. It should start with AIza or AQ.', 'error');
    return;
  }
  try {
    state.ai.key = window.BCA_AI.setKey(value);
    state.ai.provider = providerId;
    state.ai.model = document.querySelector('[data-ai-model]').value || window.BCA_AI.getProvider(providerId).defaultModel || '';
  } catch (error) {
    showToast(error.message, 'error');
    return;
  }
  state.ai.status = { ok: true, message: 'Gemini key saved in this browser. Testing the connection...', model: '' };
  if (dom.settingsDialog.open) renderSettings();
  if (state.route === 'ai') renderCurrentView();
  showToast('Gemini API key saved in this browser.', 'success');
  testAiConnection(true);
}

function toggleAiKeyVisibility() {
  const input = document.querySelector('[data-ai-key-input]');
  if (!input) return;
  const showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  const button = document.querySelector('[data-action="toggle-ai-key"]');
  if (button) button.textContent = showing ? 'Show' : 'Hide';
  input.focus();
}

async function testAiConnection(silent) {
  if (state.ai.testBusy) return;
  if (!aiHasKey()) {
    if (!silent) showToast('Add a Gemini API key in Settings first.', 'info');
    return;
  }
  state.ai.testBusy = true;
  if (!silent) state.ai.status = null;
  if (dom.settingsDialog.open) renderSettings();
  try {
    const result = await window.BCA_AI.testKey(state.ai.key, state.ai.provider);
    const modelName = window.BCA_AI.modelLabel ? window.BCA_AI.modelLabel(result.model) : result.model;
    state.ai.status = { ok: true, message: 'Connection verified.', model: result.model };
    if (!silent) showToast(`Connected via ${modelName}.`, 'success');
  } catch (error) {
    const message = aiFriendlyError(error);
    state.ai.status = { ok: false, message, model: '', httpStatus: error.status || 0 };
    if (!silent) showToast(message, 'error');
  } finally {
    state.ai.testBusy = false;
    if (dom.settingsDialog.open) renderSettings();
    if (state.route === 'ai') renderCurrentView();
  }
}

function removeAiKey() {
  if (window.BCA_AI) window.BCA_AI.clearKey();
  state.ai.key = '';
  state.ai.status = null;
  state.ai.testBusy = false;
  if (dom.settingsDialog.open) renderSettings();
  if (state.route === 'ai') renderCurrentView();
  showToast('API key removed. AI tools are locked.', 'info');
}

function openSchoologyImport() {
  if (!requireAiKey()) return;
  if (!dom.schoologyDialog) return;
  if (dom.plannerImportDialog && dom.plannerImportDialog.open) dom.plannerImportDialog.close();
  if (dom.schoologyText) dom.schoologyText.value = state.ai.schoology.raw || '';
  if (dom.schoologyCourseList) {
    const courses = aiCourseTitles();
    dom.schoologyCourseList.textContent = courses.length ? courses.join(', ') : 'none yet';
  }
  renderSchoologyPreview();
  if (!dom.schoologyDialog.open) dom.schoologyDialog.showModal();
  requestAnimationFrame(() => {
    if (dom.schoologyText) dom.schoologyText.focus();
  });
}

function closeSchoologyImport() {
  if (dom.schoologyText) state.ai.schoology.raw = dom.schoologyText.value;
  if (dom.schoologyDialog && dom.schoologyDialog.open) dom.schoologyDialog.close();
}

async function pasteSchoologyClipboard() {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    showToast('Clipboard access is not available here. Paste with Ctrl+V instead.', 'error');
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      showToast('The clipboard is empty.', 'error');
      return;
    }
    state.ai.schoology.raw = text;
    if (dom.schoologyText) dom.schoologyText.value = text;
    renderSchoologyPreview();
    showToast('Clipboard text pasted.', 'success');
  } catch (error) {
    console.warn(error);
    showToast('Clipboard access was blocked. Paste with Ctrl+V instead.', 'error');
  }
}

function renderSchoologyPreview() {
  if (!dom.schoologyPreview) return;
  const schoology = state.ai.schoology;
  const items = schoology.items;
  const busy = schoology.busy;

  if (busy) {
    dom.schoologyPreview.innerHTML = `<div class="ai-loading"><span class="ai-loading-dot"></span> Reading the Schoology text and matching your courses...</div>`;
  } else if (!items.length) {
    dom.schoologyPreview.innerHTML = schoology.error
      ? `<div class="ai-error">${icon('alert')} ${escapeHtml(schoology.error)}</div>${renderSchoologyRaw()}`
      : `<div class="import-preview-empty">${icon('spark', 'icon icon-lg')} Nothing converted yet. Paste Schoology text and choose Convert with AI.</div>`;
  } else {
    const noSchool = items.filter(item => item.impact === 'no-school').length;
    const halfDay = items.filter(item => item.impact === 'half-day').length;
    dom.schoologyPreview.innerHTML = `
      <div class="planner-import-stats">
        <span class="badge badge-accent">${icon('spark')} ${items.length} ${items.length === 1 ? 'item' : 'items'}</span>
        ${noSchool ? `<span class="badge badge-warning">${noSchool} No School</span>` : ''}
        ${halfDay ? `<span class="badge badge-accent">${halfDay} Half Day</span>` : ''}
        ${schoology.model ? `<span class="badge">${escapeHtml(schoology.model)}</span>` : ''}
      </div>
      <div class="planner-import-list">
        ${items.slice(0, 12).map(item => `
          <div class="planner-import-row">
            <span class="planner-import-date">${escapeHtml(formatPlannerDate(item.date))}</span>
            <span class="planner-import-copy">
              <span class="planner-import-title">${escapeHtml(item.title)}</span>
              <span class="planner-import-meta">${escapeHtml(getPlannerKind(item.kind).label)}${item.impact !== 'none' ? ` / ${escapeHtml(getPlannerImpactLabel(item.impact))}` : ''}${item.course ? ` / ${escapeHtml(item.course)}` : ''}${item.notes ? ` / ${escapeHtml(item.notes)}` : ''}</span>
            </span>
          </div>
        `).join('')}
        ${items.length > 12 ? `<div class="preview-more">And ${items.length - 12} more.</div>` : ''}
      </div>
      ${schoology.error ? `<div class="ai-error">${icon('alert')} ${escapeHtml(schoology.error)}</div>` : ''}
      ${renderSchoologyRaw()}
    `;
  }

  if (dom.schoologyConvertButton) {
    dom.schoologyConvertButton.disabled = busy;
    dom.schoologyConvertButton.classList.toggle('btn-outline', items.length > 0);
    dom.schoologyConvertButton.classList.toggle('btn-primary', items.length === 0);
    dom.schoologyConvertButton.innerHTML = `${icon('spark')} ${busy ? 'Reading...' : items.length ? 'Convert again' : 'Convert with AI'}`;
  }
  if (dom.schoologyImportButton) {
    dom.schoologyImportButton.hidden = !items.length;
    dom.schoologyImportButton.disabled = busy || !items.length;
  }
}

function renderSchoologyRaw() {
  const raw = state.ai.schoology.rawOutput;
  if (!raw) return '';
  return `
    <details class="ai-raw">
      <summary>${icon('info')} AI output</summary>
      <pre>${escapeHtml(raw)}</pre>
    </details>
  `;
}

async function convertSchoologyText() {
  if (state.ai.schoology.busy) return;
  const raw = (dom.schoologyText ? dom.schoologyText.value : state.ai.schoology.raw).trim();
  if (!raw) {
    showToast('Paste Schoology text first.', 'info');
    return;
  }
  if (!requireAiKey()) return;

  state.ai.schoology.raw = raw;
  state.ai.schoology.busy = true;
  state.ai.schoology.error = null;
  state.ai.schoology.items = [];
  state.ai.schoology.rawOutput = '';
  state.ai.schoology.model = '';
  renderSchoologyPreview();

  try {
    const result = await window.BCA_AI.generate({
      system: window.BCA_AI.schoologySystem(aiCourseTitles()),
      prompt: window.BCA_AI.schoologyPrompt(raw, aiTodayLabel()),
      temperature: 0,
      maxOutputTokens: 4096,
      thinkingBudget: 0
    });
    state.ai.schoology.rawOutput = result.text;
    state.ai.schoology.model = result.model;
    state.ai.schoology.items = window.BCA_AI.parseSchoologyOutput(result.text, aiCourseTitles(), state.now);
    if (!state.ai.schoology.items.length) {
      state.ai.schoology.error = 'No dated items were found. Check that the paste includes dates and try again.';
    }
  } catch (error) {
    state.ai.schoology.error = aiFriendlyError(error);
  } finally {
    state.ai.schoology.busy = false;
    renderSchoologyPreview();
  }
}

function importSchoologyItems() {
  const items = state.ai.schoology.items;
  if (!items.length) {
    showToast('Convert the Schoology text first.', 'info');
    return;
  }
  const existing = new Set(state.planner.map(item => `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`));
  const added = [];
  items.forEach(item => {
    const key = `${item.date}::${item.title.toLowerCase()}::${item.kind}::${item.impact}::${item.course.toLowerCase()}`;
    if (existing.has(key)) return;
    state.planner.push({ id: makeId('planner'), ...item, createdAt: Date.now() });
    existing.add(key);
    added.push(item);
  });
  if (!added.length) {
    showToast('Every converted item is already in the planner.', 'info');
    return;
  }
  state.planner = sanitizePlanner(state.planner);
  persist();
  closeSchoologyImport();
  state.ai.schoology = { raw: '', busy: false, items: [], error: null, model: '', rawOutput: '' };
  renderAll();
  const impactCount = added.filter(item => item.impact !== 'none').length;
  showToast(`${added.length} ${added.length === 1 ? 'item' : 'items'} imported from Schoology${impactCount ? `, including ${impactCount} schedule ${impactCount === 1 ? 'change' : 'changes'}` : ''}.`, 'success');
}

function shiftWeek(delta) {
  state.weekOffset = Math.max(-52, Math.min(52, state.weekOffset + Number(delta || 0)));
  persist();
  renderCurrentView();
}

function resetWeek() {
  state.weekOffset = 0;
  persist();
  renderCurrentView();
}

function shiftMonth(delta) {
  state.monthOffset = Math.max(-24, Math.min(24, state.monthOffset + Number(delta || 0)));
  persist();
  renderCurrentView();
}

function resetMonth() {
  state.monthOffset = 0;
  persist();
  renderCurrentView();
}

/* --------------------------------------------------------------------------
   Faculty view
   -------------------------------------------------------------------------- */

function renderFaculty() {
  const affecting = absencesAffectingSchedule(state.absences, state.schedule, state.today);
  const todayAbsences = absencesForToday(state.absences, state.today);
  const fullDay = state.absences.filter(absence => absence.type === 'full').length;
  const partialDay = state.absences.filter(absence => absence.type === 'partial').length;
  const hasFeed = state.absences.length > 0 || state.absencesFetchedAt;
  const stale = state.absencesError && hasFeed;
  const notUpdated = isAbsencesNotUpdatedForToday();
  const sourceLabel = 'Live faculty sheet';

  let banner = '';
  if (state.absencesLoading && !hasFeed) {
    banner = `<div class="faculty-banner"><span class="boot-spinner" style="display:inline-block;vertical-align:-2px;"></span><div>Reading the faculty sheet now.</div></div>`;
  } else if (state.absencesError && !hasFeed) {
    banner = `<div class="faculty-banner is-error">${icon('alert')}<div>${escapeHtml(state.absencesError)}</div></div>`;
  } else if (stale) {
    banner = `<div class="faculty-banner is-stale">${icon('alert')}<div>Live roster unavailable. Showing the last saved copy from ${escapeHtml(formatRelativeTime(state.absencesFetchedAt))}.</div></div>`;
  } else if (notUpdated) {
    const docLabel = state.absencesDocDate ? ` The Google Doc is still dated ${escapeHtml(formatShortDocDate(state.absencesDocDate))}.` : '';
    banner = `<div class="faculty-banner is-stale">${icon('alert')}<div>Absences have not yet been updated for today.${docLabel}</div></div>`;
  } else if (!hasFeed && !state.absencesLoading) {
    banner = `<div class="faculty-banner">${icon('info')}<div>The roster has not been read yet. Refresh to check the faculty sheet.</div></div>`;
  }

  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('users')} ${escapeHtml(sourceLabel)} / ${formatDateLong(state.now)}</p>
        <h1 class="page-title">Faculty Absences</h1>
      </div>
      <div class="page-head-side">
        <a class="btn btn-ghost btn-sm" href="${escapeAttr(window.ABSENCES_URL || '#')}" target="_blank" rel="noopener noreferrer">Source doc ${icon('arrow-up-right')}</a>
        <button class="btn btn-primary btn-sm" type="button" data-action="refresh-absences" ${state.absencesLoading ? 'disabled' : ''}>
          ${icon('refresh')} ${state.absencesLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </div>
    </div>

    <div class="faculty-summary">
      <div class="stat-card">
        <div class="stat-label">Reported</div>
        <div class="stat-value">${state.absences.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Today</div>
        <div class="stat-value">${todayAbsences.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Affects you</div>
        <div class="stat-value${affecting.length ? ' is-danger' : ''}">${affecting.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Full day</div>
        <div class="stat-value">${fullDay}</div>
      </div>
    </div>

    <div class="faculty-toolbar">
      <label class="search-field">
        <span class="sr-only">Search faculty absences</span>
        ${icon('search')}
        <input class="input input-search" type="search" placeholder="Search teacher, period, or day" value="${escapeAttr(state.facultyFilter.query)}" data-faculty-search autocomplete="off">
      </label>
      <div class="chip-row" role="group" aria-label="Absence scope">
        <button class="filter-chip${state.facultyFilter.scope === 'all' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-scope="all" aria-pressed="${state.facultyFilter.scope === 'all'}">All feed</button>
        <button class="filter-chip${state.facultyFilter.scope === 'today' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-scope="today" aria-pressed="${state.facultyFilter.scope === 'today'}">Today</button>
        <button class="filter-chip${state.facultyFilter.scope === 'mine' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-scope="mine" aria-pressed="${state.facultyFilter.scope === 'mine'}">Affects me</button>
      </div>
      <div class="chip-row" role="group" aria-label="Absence type">
        <button class="filter-chip${state.facultyFilter.type === 'all' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-type="all" aria-pressed="${state.facultyFilter.type === 'all'}">All types</button>
        <button class="filter-chip${state.facultyFilter.type === 'full' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-type="full" aria-pressed="${state.facultyFilter.type === 'full'}">Full day</button>
        <button class="filter-chip${state.facultyFilter.type === 'partial' ? ' is-active' : ''}" type="button" data-action="filter-faculty" data-type="partial" aria-pressed="${state.facultyFilter.type === 'partial'}">Partial day</button>
      </div>
    </div>

    ${banner}
    <div id="faculty-results">${renderFacultyList()}</div>
  `;
}

function getFilteredAbsences(affectingIds) {
  const { query, scope, type } = state.facultyFilter;
  let list = state.absences.slice();

  if (scope === 'today') list = absencesForToday(list, state.today);
  else if (scope === 'mine') list = list.filter(absence => affectingIds.has(absence.id));

  if (type === 'full') list = list.filter(absence => absence.type === 'full');
  else if (type === 'partial') list = list.filter(absence => absence.type === 'partial');

  const needle = query.trim().toLowerCase();
  if (needle) {
    list = list.filter(absence => {
      const haystack = [
        absence.teacher,
        absence.label,
        absence.days ? absence.days.join(' ') : '',
        absence.raw
      ].join(' ').toLowerCase();
      return haystack.includes(needle);
    });
  }

  return list.sort((a, b) => {
    const aAffects = affectingIds.has(a.id) ? 1 : 0;
    const bAffects = affectingIds.has(b.id) ? 1 : 0;
    if (aAffects !== bAffects) return bAffects - aAffects;
    return a.teacher.localeCompare(b.teacher);
  });
}

function renderFacultyList() {
  const affecting = absencesAffectingSchedule(state.absences, state.schedule, state.today);
  const affectingIds = new Set(affecting.map(absence => absence.id));
  const filtered = getFilteredAbsences(affectingIds);
  const hasFeed = state.absences.length > 0 || state.absencesFetchedAt;
  const notUpdated = isAbsencesNotUpdatedForToday();

  if (!state.absences.length) {
    const docLabel = state.absencesDocDate ? `The Google Doc is still dated ${escapeHtml(formatShortDocDate(state.absencesDocDate))}. ` : '';
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon('users', 'icon icon-lg')}</span>
        <div class="empty-title">${notUpdated ? 'Absences have not yet been updated.' : hasFeed ? 'The roster is clear.' : 'The roster has not loaded.'}</div>
        <p class="empty-copy">${notUpdated
        ? `${docLabel}Checking again every two minutes.`
        : hasFeed
          ? 'No faculty absences are posted right now. The page will check again in a few minutes.'
          : 'Check your connection, then refresh the faculty sheet.'}</p>
        <div class="empty-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="refresh-absences" ${state.absencesLoading ? 'disabled' : ''}>${icon('refresh')} Refresh roster</button>
        </div>
      </div>
    `;
  }

  if (!filtered.length) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon('search', 'icon icon-lg')}</span>
        <div class="empty-title">No absences match these filters.</div>
        <p class="empty-copy">Try a different search, scope, or absence type.</p>
        <div class="empty-actions">
          <button class="btn btn-outline btn-sm" type="button" data-action="reset-faculty-filters">${icon('refresh')} Clear filters</button>
        </div>
      </div>
    `;
  }

  const rows = filtered.map(absence => {
    const isAffecting = affectingIds.has(absence.id);
    const typeLabel = absence.type === 'full' ? 'All day' : 'Partial';
    const typeClass = absence.type === 'full' ? 'badge-warning' : 'badge';
    return `
      <div class="faculty-row" role="row">
        <div class="faculty-cell faculty-name-cell" role="cell">
          <div class="faculty-name"><span class="faculty-name-dot" aria-hidden="true"></span>${escapeHtml(absence.teacher)}</div>
        </div>
        <div class="faculty-cell" data-label="Type" role="cell"><span class="badge ${typeClass}">${typeLabel}</span></div>
        <div class="faculty-cell faculty-periods" data-label="Periods" role="cell">${escapeHtml(absence.label)}</div>
        <div class="faculty-cell faculty-days" data-label="Days" role="cell">${escapeHtml(formatDayList(absence.days))}</div>
        <div class="faculty-cell faculty-affects-cell" data-label="Affects you" role="cell">
          ${isAffecting ? `<span class="badge badge-danger">Affects you</span>` : `<span class="section-sub">No conflict</span>`}
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="section-sub" style="margin-bottom:8px;">Showing ${filtered.length} of ${state.absences.length} reported ${state.absences.length === 1 ? 'absence' : 'absences'}</div>
    <div class="faculty-panel" role="table" aria-label="Reported faculty absences">
      <div class="faculty-row faculty-head" role="row">
        <div role="columnheader">Teacher</div>
        <div role="columnheader">Type</div>
        <div role="columnheader">Periods</div>
        <div role="columnheader">Days</div>
        <div role="columnheader">Affects you</div>
      </div>
      ${rows}
    </div>
  `;
}

function renderFacultyResults() {
  const region = document.getElementById('faculty-results');
  if (region) region.innerHTML = renderFacultyList();
}

function filterFaculty(kind, value) {
  if (kind === 'scope') state.facultyFilter.scope = value;
  else if (kind === 'type') state.facultyFilter.type = value;
  renderCurrentView();
  const selector = kind === 'scope'
    ? `[data-action="filter-faculty"][data-scope="${value}"]`
    : `[data-action="filter-faculty"][data-type="${value}"]`;
  const next = document.querySelector(selector);
  if (next) next.focus();
}

function resetFacultyFilters() {
  state.facultyFilter = { query: '', scope: 'all', type: 'all' };
  renderCurrentView();
  const input = document.querySelector('[data-faculty-search]');
  if (input) input.focus();
}

/* --------------------------------------------------------------------------
   Bus and food view (myBCA mirror)
   -------------------------------------------------------------------------- */

function initBusFood() {
  if (window.BCA_MYBCA) state.bus.lunchHistory = window.BCA_MYBCA.getLunchHistory();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopBusRefresh();
      return;
    }
    if (state.route === 'bus') {
      loadBusData(false);
      if (!state.bus.lunch) loadLunch(false);
      scheduleBusRefresh();
    }
  });
}

function ensureBusFood() {
  if (!window.BCA_MYBCA) return;
  loadBusData(false);
  if (!state.bus.lunch && !state.bus.lunchLoading) loadLunch(false);
  if (!state.bus.lunchHistory.length) {
    state.bus.lunchHistory = window.BCA_MYBCA.getLunchHistory();
  }
  scheduleBusRefresh();
}

function stopBusRefresh() {
  if (busRefreshTimer) {
    clearTimeout(busRefreshTimer);
    busRefreshTimer = null;
  }
}

function scheduleBusRefresh() {
  stopBusRefresh();
  if (!window.BCA_MYBCA) return;
  if (state.route !== 'bus' || document.visibilityState === 'hidden') return;
  const delay = window.BCA_MYBCA.refreshDelay();
  busRefreshTimer = setTimeout(async () => {
    if (state.route !== 'bus' || document.visibilityState === 'hidden') return;
    await loadBusData(true);
    scheduleBusRefresh();
  }, delay);
}

async function loadBusData(force) {
  if (!window.BCA_MYBCA) return;
  const bus = state.bus;
  if (bus.loading) return;
  if (!force && bus.fetchedAt && Date.now() - bus.fetchedAt < 5000) return;
  bus.loading = true;
  bus.error = null;
  try {
    const result = await window.BCA_MYBCA.fetchBusList();
    bus.buses = result.buses;
    bus.expiry = result.expiry;
    bus.fetchedAt = result.fetchedAt;
    scanStarredBusNotifications(bus.buses);
    renderNotificationChrome();
  } catch (error) {
    console.warn('myBCA bus load failed', error);
    bus.error = bus.buses.length
      ? 'Live bus positions are unavailable. Showing the last positions loaded in this browser.'
      : 'Bus positions could not be loaded from myBCA. Check your connection and try again.';
  } finally {
    bus.loading = false;
    if (state.route === 'bus') {
      const select = document.querySelector('[data-bus-history-select]');
      if (bus.tab === 'history' && select && select.options.length <= 1 && bus.buses.length) renderCurrentView();
      else refreshBusSurface();
    } else if (state.route === 'today') {
      renderCurrentView();
    }
  }
}

async function loadBusDetail(name) {
  if (!name || !window.BCA_MYBCA) return;
  const bus = state.bus;
  bus.selected = name;
  bus.detailLoading = true;
  bus.detailError = null;
  bus.detail = null;
  if (state.route === 'bus') refreshBusSurface();
  try {
    const [info, history] = await Promise.all([
      window.BCA_MYBCA.fetchBusInfo(name),
      window.BCA_MYBCA.fetchBusHistory(name)
    ]);
    if (bus.selected !== name) return;
    bus.detail = { info, history };
  } catch (error) {
    if (bus.selected !== name) return;
    bus.detailError = 'Bus details could not be loaded from myBCA.';
  } finally {
    if (bus.selected === name) {
      bus.detailLoading = false;
      if (state.route === 'bus') refreshBusSurface();
    }
  }
}

async function loadBusHistory(name) {
  if (!name || !window.BCA_MYBCA) return;
  const bus = state.bus;
  bus.historyBus = name;
  bus.historyLoading = true;
  bus.historyError = null;
  bus.history = [];
  if (state.route === 'bus') renderCurrentView();
  try {
    const rows = await window.BCA_MYBCA.fetchBusHistory(name);
    if (bus.historyBus !== name) return;
    bus.history = rows;
    recordBusHistoryNotifications(name, rows);
  } catch (error) {
    if (bus.historyBus !== name) return;
    bus.historyError = 'Arrival history could not be loaded from myBCA.';
  } finally {
    if (bus.historyBus === name) {
      bus.historyLoading = false;
      if (state.route === 'bus') renderCurrentView();
    }
  }
}

async function loadLunch(force) {
  if (!window.BCA_MYBCA) return;
  const bus = state.bus;
  if (bus.lunchLoading) return;
  if (!force && bus.lunchFetchedAt && Date.now() - bus.lunchFetchedAt < 60000) return;
  bus.lunchLoading = true;
  bus.lunchError = null;
  if (state.route === 'bus' && bus.tab === 'lunch') renderCurrentView();
  try {
    const week = await window.BCA_MYBCA.fetchLunchWeek();
    bus.lunch = week;
    bus.lunchFetchedAt = week.fetchedAt;
    bus.lunchHistory = window.BCA_MYBCA.archiveLunchWeek(week);
    bus.lunchDate = pickDefaultLunchDate(week, bus.lunchDate);
  } catch (error) {
    console.warn('myBCA lunch load failed', error);
    bus.lunchError = bus.lunch
      ? 'The live menu is unavailable. Showing the last menu loaded in this browser.'
      : 'The lunch menu could not be loaded from myBCA. Check your connection and try again.';
  } finally {
    bus.lunchLoading = false;
    if (state.route === 'bus' && bus.tab !== 'buses') renderCurrentView();
    else if (state.route === 'today') renderCurrentView();
  }
}

function pickDefaultLunchDate(week, current) {
  const today = getDateKey(new Date());
  const days = week && Array.isArray(week.days) ? week.days : [];
  if (current && days.some(day => day.date === current)) return current;
  const todayDay = days.find(day => day.date === today);
  if (todayDay && todayDay.items.length) return today;
  const withItems = days.find(day => day.items.length);
  return withItems ? withItems.date : (todayDay ? today : (days[0] ? days[0].date : today));
}

function parseDateKeyLocal(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatBusTimestamp(timestamp) {
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  });
}

function formatLunchDateLong(dateKey) {
  const date = parseDateKeyLocal(dateKey);
  if (!date) return 'Choose a date';
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatLunchWeekStart(week) {
  const start = parseDateKeyLocal(week && week.startDate);
  return start ? start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
}

function renderBus() {
  const bus = state.bus;
  const tabs = [
    { id: 'buses', label: 'Buses', icon: 'bus' },
    { id: 'lunch', label: 'Lunch', icon: 'list' },
    { id: 'history', label: 'History', icon: 'clock' }
  ];
  const arrived = bus.buses.filter(item => item.position).length;
  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('bus')} myBCA mirror / ${formatDateLong(state.now)}</p>
        <h1 class="page-title">Buses &amp; Lunch</h1>
      </div>
      <div class="page-head-side">
        <a class="btn btn-ghost btn-sm" href="https://mybca.link" target="_blank" rel="noopener noreferrer">${icon('arrow-up-right')} myBCA</a>
        <button class="btn btn-primary btn-sm" id="bus-refresh-btn" type="button" data-action="refresh-bus" ${bus.loading ? 'disabled' : ''}>${icon('refresh')} ${bus.loading ? 'Refreshing' : 'Refresh'}</button>
      </div>
    </div>

    <div class="bus-tabs" role="tablist" aria-label="Bus and food sections">
      ${tabs.map(item => `
        <button class="bus-tab${bus.tab === item.id ? ' is-active' : ''}" type="button" role="tab" aria-selected="${bus.tab === item.id}" data-action="bus-tab" data-tab="${item.id}">
          ${icon(item.icon)} <span>${item.label}</span>
          ${item.id === 'buses' ? `<span class="bus-tab-count" id="bus-tab-count-buses">${arrived}</span>` : ''}
          ${item.id === 'lunch' ? `<span class="bus-tab-count" id="bus-tab-count-lunch">${bus.lunchHistory.length}</span>` : ''}
        </button>`).join('')}
    </div>

    ${bus.tab === 'lunch' ? renderLunchPanel() : bus.tab === 'history' ? renderBusHistoryTab() : renderBusPanel()}
  `;
}

function renderBusMobileView() {
  const bus = state.bus;
  const starredSet = new Set(window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : []);
  const needle = (bus.query || '').trim().toLowerCase();

  const starredBuses = bus.buses
    .filter(item => starredSet.has(item.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const otherBuses = bus.buses
    .filter(item => !starredSet.has(item.name) && (!needle || item.name.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name));

  const starredHtml = starredBuses.length
    ? starredBuses.map(item => {
      const arrived = !!item.position;
      return `
          <div class="bus-mobile-starred-card${arrived ? ' is-arrived' : ''}">
            <div class="bus-mobile-starred-left">
              <div class="bus-mobile-starred-name">${escapeHtml(item.name)}</div>
              <div class="bus-mobile-starred-sub">${arrived ? 'Arrived at BCA' : 'Not at BCA yet'}</div>
            </div>
            <div class="bus-mobile-starred-right">
              <span class="bus-mobile-pos${arrived ? ' is-arrived' : ''}">${arrived ? escapeHtml(item.position) : '—'}</span>
              <button class="bus-star is-starred" type="button" data-action="star-bus" data-bus="${escapeAttr(item.name)}" aria-label="Unstar ${escapeAttr(item.name)}">${icon('star')}</button>
            </div>
          </div>
        `;
    }).join('')
    : `<div class="bus-mobile-empty">No starred buses yet. Open <strong>All other buses</strong> below and tap a star to pin yours here.</div>`;

  const otherRows = otherBuses.length
    ? otherBuses.map(item => {
      const arrived = !!item.position;
      return `
          <div class="bus-mobile-other-row">
            <button class="bus-star" type="button" data-action="star-bus" data-bus="${escapeAttr(item.name)}" aria-label="Star ${escapeAttr(item.name)}">${icon('star')}</button>
            <div class="bus-mobile-other-info">
              <span class="bus-mobile-other-name">${escapeHtml(item.name)}</span>
              <span class="bus-mobile-other-sub">${arrived ? `At BCA · ${escapeHtml(item.position)}` : 'Not at BCA yet'}</span>
            </div>
          </div>
        `;
    }).join('')
    : `<div class="bus-empty">No matching buses.</div>`;

  return `
    <div class="bus-mobile-section-label">Your Starred Buses</div>
    <div class="bus-mobile-starred-list">${starredHtml}</div>

    <details class="bus-mobile-others"${needle || !starredBuses.length ? ' open' : ''}>
      <summary class="bus-mobile-others-summary">
        <span>All other buses (${bus.buses.length - starredBuses.length})</span>
        <span class="bus-mobile-others-hint">Tap to browse</span>
      </summary>
      <div class="bus-mobile-others-body">
        <label class="search-field" style="margin-bottom:10px;">
          <span class="sr-only">Search buses</span>
          ${icon('search')}
          <input class="input input-search" type="search" placeholder="Search a town or bus" value="${escapeAttr(bus.query)}" data-bus-search autocomplete="off">
        </label>
        <div class="bus-mobile-other-list">${otherRows}</div>
      </div>
    </details>
  `;
}

function renderBusPanel() {
  const bus = state.bus;
  const starred = window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : [];
  return `
    <div id="bus-live-strip">${renderBusStatus()}</div>
    <div class="bus-mobile-view" id="bus-mobile-view">${renderBusMobileView()}</div>
    <div class="bus-toolbar">
      <label class="search-field">
        <span class="sr-only">Search buses</span>
        ${icon('search')}
        <input class="input input-search" type="search" placeholder="Search a town or bus" value="${escapeAttr(bus.query)}" data-bus-search autocomplete="off">
      </label>
      <div class="chip-row" role="group" aria-label="Bus filters">
        ${[['all', 'All'], ['starred', 'Starred'], ['arrived', 'Arrived'], ['missing', 'Missing']].map(([id, label]) => `
          <button class="filter-chip${bus.filter === id ? ' is-active' : ''}" type="button" data-action="filter-bus" data-filter="${id}" aria-pressed="${bus.filter === id}">${label}${id === 'starred' ? ` <span id="bus-star-count">(${starred.length})</span>` : ''}</button>
        `).join('')}
      </div>
    </div>

    <div class="bus-layout">
      <div class="bus-list-panel">
        <div class="bus-list-head">
          <span id="bus-list-count">${bus.buses.length} buses</span>
          <span>Position</span>
        </div>
        <div class="bus-list" id="bus-list">${renderBusList()}</div>
      </div>
      <aside class="bus-detail" id="bus-detail">${renderBusDetail()}</aside>
    </div>

    <div class="faculty-source">
      <div class="faculty-source-left">${icon('globe')} Source: myBCA /api/bus/list · <span id="bus-source-updated">updated ${escapeHtml(bus.fetchedAt ? formatRelativeTime(bus.fetchedAt) : 'not yet')}</span></div>
      <a class="rail-link" href="https://mybca.link" target="_blank" rel="noopener noreferrer">Open myBCA ${icon('arrow-up-right')}</a>
    </div>
  `;
}

function renderBusStatus() {
  const bus = state.bus;
  const live = window.BCA_MYBCA ? window.BCA_MYBCA.isDismissalWindow() : { active: false };
  const arrived = bus.buses.filter(item => item.position).length;
  const total = bus.buses.length;
  const delay = window.BCA_MYBCA ? window.BCA_MYBCA.refreshDelay() : 60000;
  const delayLabel = delay <= 15000 ? '15 seconds' : delay <= 60000 ? '60 seconds' : '5 minutes';

  if (bus.error) {
    return `<div class="bus-status is-error">${icon('alert')}<div class="bus-status-copy"><strong>Live positions unavailable</strong><span>${escapeHtml(bus.error)}</span></div><span class="bus-status-meta">${bus.buses.length ? 'Cached' : 'No cache'}</span></div>`;
  }
  if (!total && bus.loading) {
    return `<div class="bus-status">${icon('sync')}<div class="bus-status-copy"><strong>Reading myBCA</strong><span>Loading the live bus spreadsheet...</span></div></div>`;
  }
  return `<div class="bus-status${live.active ? ' is-live' : ''}">
    <span class="bus-status-dot" aria-hidden="true"></span>
    <div class="bus-status-copy">
      <strong>${live.active ? 'Dismissal window' : 'myBCA mirror'}</strong>
      <span>${arrived} of ${total} buses at BCA · updated ${escapeHtml(bus.fetchedAt ? formatRelativeTime(bus.fetchedAt) : 'not yet')}</span>
    </div>
    <span class="bus-status-meta">${live.active ? 'Live / 15s' : `Every ${delayLabel}`}</span>
  </div>`;
}

function renderBusList() {
  const bus = state.bus;
  const starred = new Set(window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : []);
  const needle = bus.query.trim().toLowerCase();
  let list = bus.buses.slice();

  if (bus.filter === 'starred') list = list.filter(item => starred.has(item.name));
  else if (bus.filter === 'arrived') list = list.filter(item => item.position);
  else if (bus.filter === 'missing') list = list.filter(item => !item.position);
  if (needle) list = list.filter(item => item.name.toLowerCase().includes(needle));

  list.sort((a, b) => {
    const aStar = starred.has(a.name) ? 0 : 1;
    const bStar = starred.has(b.name) ? 0 : 1;
    if (aStar !== bStar) return aStar - bStar;
    return a.name.localeCompare(b.name);
  });

  if (!bus.buses.length) {
    return `<div class="bus-empty">${bus.loading ? 'Reading the live bus list...' : 'The bus list has not loaded yet.'}</div>`;
  }
  if (!list.length) {
    return `<div class="bus-empty">No buses match this filter.</div>`;
  }
  return list.map(item => renderBusRow(item, starred.has(item.name))).join('');
}

function renderBusRow(item, starred) {
  const selected = state.bus.selected === item.name;
  const arrived = !!item.position;
  return `<div class="bus-row${selected ? ' is-selected' : ''}">
    <button class="bus-star${starred ? ' is-starred' : ''}" type="button" data-action="star-bus" data-bus="${escapeAttr(item.name)}" aria-label="${starred ? 'Unstar' : 'Star'} ${escapeAttr(item.name)}" aria-pressed="${starred}">${icon('star')}</button>
    <button class="bus-row-main" type="button" data-action="select-bus" data-bus="${escapeAttr(item.name)}">
      <span class="bus-row-name">${escapeHtml(item.name)}</span>
      <span class="bus-row-sub">${arrived ? 'Arrived at BCA' : 'Not at BCA yet'}</span>
    </button>
    <span class="bus-pos${arrived ? ' is-arrived' : ''}">${arrived ? escapeHtml(item.position) : '—'}</span>
  </div>`;
}

function renderBusDetail() {
  const bus = state.bus;
  if (!bus.selected) {
    return `<div class="bus-detail-empty">
      <span class="empty-icon">${icon('bus', 'icon icon-lg')}</span>
      <div class="empty-title">Pick a bus</div>
      <p class="empty-copy">Choose a town to see its current position, company, average arrival, and recent history. Star the buses you take to keep them on top.</p>
    </div>`;
  }

  const current = bus.buses.find(item => item.name === bus.selected);
  const detail = bus.detail;
  const info = detail && detail.info;
  const history = detail && Array.isArray(detail.history) ? detail.history : [];
  const starred = window.BCA_MYBCA && window.BCA_MYBCA.isBusStarred(bus.selected);
  const average = info && window.BCA_MYBCA ? window.BCA_MYBCA.formatAverageArrival(info.averageArrivalTime) : '';

  return `
    <div class="bus-detail-head">
      <div>
        <p class="eyebrow">${icon('bus')} Bus detail</p>
        <h2 class="bus-detail-title">${escapeHtml(bus.selected)}</h2>
      </div>
      <button class="icon-btn" type="button" data-action="close-bus-detail" aria-label="Close bus detail">${icon('x')}</button>
    </div>
    ${bus.detailLoading ? `<div class="bus-detail-loading">${icon('sync')} Reading myBCA...</div>` : ''}
    ${bus.detailError ? `<div class="faculty-banner is-error">${icon('alert')}<div>${escapeHtml(bus.detailError)}</div></div>` : ''}
    <div class="bus-detail-stats">
      <div class="bus-stat"><span>Now</span><strong class="${current && current.position ? 'is-accent' : ''}">${current && current.position ? escapeHtml(current.position) : 'Not at BCA'}</strong></div>
      <div class="bus-stat"><span>Company</span><strong>${escapeHtml((info && info.company) || 'Unknown')}</strong></div>
      <div class="bus-stat"><span>Average arrival</span><strong>${escapeHtml(average || '—')}</strong></div>
    </div>
    <div class="bus-detail-section">
      <div class="section-head">
        <h3 class="section-title">${icon('clock')} Arrival history</h3>
        <span class="section-sub">${history.length} logged</span>
      </div>
      ${history.length
      ? `<div class="bus-history-list">${history.slice(0, 12).map(row => `
            <div class="bus-history-row">
              <span class="bus-history-pos">${escapeHtml(row.position)}</span>
              <span class="bus-history-time">${escapeHtml(formatBusTimestamp(row.at))}</span>
            </div>`).join('')}</div>`
      : `<div class="bus-empty">No arrivals logged yet.</div>`}
    </div>
    <div class="data-actions">
      <button class="btn btn-outline btn-sm" type="button" data-action="star-bus" data-bus="${escapeAttr(bus.selected)}">${icon('star')} ${starred ? 'Starred' : 'Star this bus'}</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="bus-history-open" data-bus="${escapeAttr(bus.selected)}">${icon('clock')} Full history</button>
    </div>
  `;
}

function renderLunchPanel() {
  const bus = state.bus;
  const currentDate = bus.lunchDate || getDateKey(new Date());
  const day = findLunchDay(currentDate);
  const hasWeek = !!(bus.lunch && Array.isArray(bus.lunch.days) && bus.lunch.days.length);

  return `
    <div class="lunch-toolbar">
      <div class="lunch-date-nav">
        <button class="icon-btn" type="button" data-action="lunch-prev" aria-label="Previous day">${icon('chevron-left')}</button>
        <label class="lunch-date-label">
          <span class="sr-only">Lunch date</span>
          <input class="input" type="date" value="${escapeAttr(currentDate)}" data-lunch-date>
        </label>
        <button class="icon-btn" type="button" data-action="lunch-next" aria-label="Next day">${icon('chevron-right')}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="lunch-today">Today</button>
      </div>
      <div class="lunch-toolbar-right">
        <span class="section-sub">${hasWeek ? `Week of ${escapeHtml(formatLunchWeekStart(bus.lunch))}` : 'Current week'}</span>
        <button class="btn btn-outline btn-sm" type="button" data-action="refresh-lunch" ${bus.lunchLoading ? 'disabled' : ''}>${icon('refresh')} ${bus.lunchLoading ? 'Loading' : 'Refresh'}</button>
      </div>
    </div>

    ${bus.lunchError ? `<div class="faculty-banner ${bus.lunch ? 'is-stale' : 'is-error'}">${icon('alert')}<div>${escapeHtml(bus.lunchError)}</div></div>` : ''}

    <div class="lunch-day-head">
      <div>
        <p class="eyebrow">${icon('list')} Lunch menu</p>
        <h2 class="lunch-day-title">${escapeHtml(formatLunchDateLong(currentDate))}</h2>
      </div>
      <span class="badge">${day && day.items.length ? `${day.items.length} items` : 'No menu'}</span>
    </div>

    ${renderLunchMenu(day, currentDate)}

    <div class="faculty-source">
      <div class="faculty-source-left">${icon('globe')} Source: myBCA /api/lunch/week · Nutrislice · ${bus.lunchFetchedAt ? `updated ${escapeHtml(formatRelativeTime(bus.lunchFetchedAt))}` : 'not loaded yet'}</div>
      <a class="rail-link" href="https://mybca.link" target="_blank" rel="noopener noreferrer">Open myBCA ${icon('arrow-up-right')}</a>
    </div>
  `;
}

function findLunchDay(dateKey) {
  const bus = state.bus;
  if (bus.lunch) {
    const found = bus.lunch.days.find(day => day.date === dateKey);
    if (found) return found;
  }

  const archived = (bus.lunchHistory || []).find(entry => entry.date === dateKey);
  if (archived) {
    const items = archived.items.map(item => ({
      id: item.name,
      name: item.name,
      description: item.description || '',
      category: item.category || '',
      stationId: item.stationId || 0,
      station: item.station || 'Menu',
      imageUrl: item.imageUrl || '',
      nutrition: item.nutrition || {}
    }));
    const stations = [];
    items.forEach(item => {
      let group = stations.find(entry => entry.id === item.stationId);
      if (!group) {
        group = { id: item.stationId, name: item.station, items: [] };
        stations.push(group);
      }
      group.items.push(item);
    });
    return { date: archived.date, items, stations };
  }

  return { date: dateKey, items: [], stations: [] };
}

function renderLunchMenu(day, dateKey) {
  if (!day || !day.items.length) {
    const isFuture = dateKey > getDateKey(new Date());
    return `<div class="empty-state">
      <span class="empty-icon">${icon('list', 'icon icon-lg')}</span>
      <div class="empty-title">${isFuture ? 'No menu posted yet.' : 'No lunch menu for this day.'}</div>
      <p class="empty-copy">${isFuture
        ? 'Nutrislice usually posts menus about a week ahead. Try another date or refresh.'
        : 'Weekends, holidays, and days outside the current week may not have a menu. Menus Chrono has seen are kept in History.'}</p>
      <div class="empty-actions"><button class="btn btn-outline btn-sm" type="button" data-action="lunch-today">${icon('calendar')} Back to today</button></div>
    </div>`;
  }

  return `<div class="lunch-stations">
    ${day.stations.map(station => `
      <section class="lunch-station">
        <div class="lunch-station-head">
          <h3 class="lunch-station-name">${escapeHtml(station.name)}</h3>
          <span class="section-sub">${station.items.length} ${station.items.length === 1 ? 'item' : 'items'}</span>
        </div>
        <div class="lunch-grid">
          ${station.items.map(item => renderLunchCard(item)).join('')}
        </div>
      </section>`).join('')}
  </div>`;
}

function renderLunchCard(item) {
  const nutrition = item.nutrition || {};
  const fields = window.BCA_MYBCA ? window.BCA_MYBCA.NUTRITION_FIELDS : [];
  const rows = fields.filter(([key]) => typeof nutrition[key] === 'number');
  return `<article class="lunch-card">
    ${item.imageUrl
      ? `<img class="lunch-card-img" src="${escapeAttr(item.imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
      : `<div class="lunch-card-img is-empty">${icon('list')}</div>`}
    <div class="lunch-card-body">
      <div class="lunch-card-top">
        <h4 class="lunch-card-name">${escapeHtml(item.name)}</h4>
        ${item.category ? `<span class="badge">${escapeHtml(item.category)}</span>` : ''}
      </div>
      ${item.description ? `<p class="lunch-card-desc">${escapeHtml(item.description)}</p>` : ''}
      ${rows.length ? `<details class="lunch-nutrition">
        <summary>${icon('info')} Nutrition</summary>
        <div class="lunch-nutrition-grid">
          ${rows.map(([key, label, unit]) => `<span><strong>${escapeHtml(label)}</strong>${escapeHtml(String(nutrition[key]))}${unit ? ` ${escapeHtml(unit)}` : ''}</span>`).join('')}
        </div>
      </details>` : ''}
    </div>
  </article>`;
}

function renderBusHistoryTab() {
  return `<div class="history-grid">
    <section class="history-panel">
      <div class="section-head">
        <h2 class="section-title">${icon('bus')} Bus arrival history</h2>
        ${state.bus.historyBus ? `<span class="section-sub">${escapeHtml(state.bus.historyBus)}</span>` : ''}
      </div>
      <label class="field history-select">
        <span>Bus</span>
        <select class="input" data-bus-history-select>
          <option value="">Choose a bus</option>
          ${state.bus.buses.map(item => `<option value="${escapeAttr(item.name)}"${state.bus.historyBus === item.name ? ' selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
        </select>
      </label>
      ${renderBusHistoryPanel()}
    </section>

    <section class="history-panel">
      <div class="section-head">
        <h2 class="section-title">${icon('list')} Lunch archive</h2>
        <span class="section-sub">${state.bus.lunchHistory.length} days saved</span>
      </div>
      <p class="history-copy">myBCA only serves the current week, so Chrono keeps a local copy of each menu it sees. This archive stays in this browser.</p>
      ${renderLunchArchive()}
    </section>
  </div>`;
}

function renderBusHistoryPanel() {
  const bus = state.bus;
  if (!bus.historyBus) {
    return `<div class="bus-empty">Choose a bus to see every arrival myBCA has logged.</div>`;
  }
  if (bus.historyLoading) {
    return `<div class="bus-empty">${icon('sync')} Reading arrival history...</div>`;
  }
  if (bus.historyError) {
    return `<div class="faculty-banner is-error">${icon('alert')}<div>${escapeHtml(bus.historyError)}</div></div>`;
  }
  if (!bus.history.length) {
    return `<div class="bus-empty">No arrivals have been logged for this bus yet.</div>`;
  }
  return `<div class="bus-history-list is-full">
    ${bus.history.map(row => `
      <div class="bus-history-row">
        <span class="bus-history-pos">${escapeHtml(row.position)}</span>
        <span class="bus-history-time">${escapeHtml(formatBusTimestamp(row.at))}</span>
      </div>`).join('')}
  </div>`;
}

function renderLunchArchive() {
  const history = state.bus.lunchHistory || [];
  if (!history.length) {
    return `<div class="bus-empty">No menus archived yet. Open the Lunch tab to capture this week.</div>`;
  }
  return `<div class="lunch-archive">
    ${history.slice(0, 30).map(entry => `
      <details class="lunch-archive-day">
        <summary>
          <span>${escapeHtml(formatLunchDateLong(entry.date))}</span>
          <span class="section-sub">${entry.items.length} items</span>
        </summary>
        <div class="lunch-archive-items">
          ${entry.items.map(item => `<span class="lunch-archive-item">${escapeHtml(item.name)}<em>${escapeHtml(item.station || '')}</em></span>`).join('')}
        </div>
      </details>`).join('')}
  </div>`;
}

function refreshBusSurface() {
  if (state.route !== 'bus') return;
  const strip = document.getElementById('bus-live-strip');
  if (strip) strip.innerHTML = renderBusStatus();

  const bus = state.bus;
  const count = document.getElementById('bus-list-count');
  if (count) count.textContent = `${bus.buses.length} buses`;

  const sourceUpdated = document.getElementById('bus-source-updated');
  if (sourceUpdated) sourceUpdated.textContent = `updated ${bus.fetchedAt ? formatRelativeTime(bus.fetchedAt) : 'not yet'}`;

  const refreshBtn = document.getElementById('bus-refresh-btn');
  if (refreshBtn) {
    refreshBtn.disabled = bus.loading;
    refreshBtn.innerHTML = `${icon('refresh')} ${bus.loading ? 'Refreshing' : 'Refresh'}`;
  }

  const arrivedCount = document.getElementById('bus-tab-count-buses');
  if (arrivedCount) arrivedCount.textContent = String(bus.buses.filter(item => item.position).length);
  const lunchCount = document.getElementById('bus-tab-count-lunch');
  if (lunchCount) lunchCount.textContent = String(bus.lunchHistory.length);
  const starCount = document.getElementById('bus-star-count');
  if (starCount && window.BCA_MYBCA) starCount.textContent = `(${window.BCA_MYBCA.getStarredBuses().length})`;

  const list = document.getElementById('bus-list');
  if (list) {
    const search = document.querySelector('[data-bus-search]');
    const focused = document.activeElement === search;
    const scrollTop = list.scrollTop;
    list.innerHTML = renderBusList();
    list.scrollTop = scrollTop;
    if (focused && search) search.focus();
  }

  const detail = document.getElementById('bus-detail');
  if (detail) detail.innerHTML = renderBusDetail();

  const mobileView = document.getElementById('bus-mobile-view');
  if (mobileView) {
    const activeSearch = mobileView.querySelector('[data-bus-search]');
    const wasFocused = document.activeElement === activeSearch;
    mobileView.innerHTML = renderBusMobileView();
    if (wasFocused) {
      const nextSearch = mobileView.querySelector('[data-bus-search]');
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(nextSearch.value.length, nextSearch.value.length);
      }
    }
  }
}

function setBusTab(tab) {
  if (['buses', 'lunch', 'history'].indexOf(tab) === -1) return;
  state.bus.tab = tab;

  if (tab === 'lunch' && !state.bus.lunch && !state.bus.lunchLoading) loadLunch(false);

  if (tab === 'history') {
    if (window.BCA_MYBCA) state.bus.lunchHistory = window.BCA_MYBCA.getLunchHistory();
    if (!state.bus.historyBus) {
      const starred = window.BCA_MYBCA ? window.BCA_MYBCA.getStarredBuses() : [];
      const pick = starred[0] || state.bus.selected || '';
      if (pick) {
        loadBusHistory(pick);
        return;
      }
    }
  }

  renderCurrentView();
}

function filterBus(filter) {
  if (['all', 'starred', 'arrived', 'missing'].indexOf(filter) === -1) return;
  state.bus.filter = filter;
  renderCurrentView();
}

function toggleBusStar(name) {
  if (!window.BCA_MYBCA || !name) return;
  const starred = window.BCA_MYBCA.isBusStarred(name);
  window.BCA_MYBCA.setBusStarred(name, !starred);
  if (!starred) {
    scanStarredBusNotifications(state.bus.buses);
    scheduleStarredBusWatch();
  }
  refreshBusSurface();
  showToast(starred ? `${name} removed from starred buses.` : `${name} starred. Position changes will appear in Notifications.`, 'info');
}

function shiftLunchDate(delta) {
  const base = parseDateKeyLocal(state.bus.lunchDate) || new Date();
  base.setDate(base.getDate() + delta);
  state.bus.lunchDate = getDateKey(base);
  renderCurrentView();
}

function refreshBusView() {
  loadBusData(true);
  if (state.bus.tab === 'lunch' || !state.bus.lunch) loadLunch(true);
}

/* --------------------------------------------------------------------------
   Import view
   -------------------------------------------------------------------------- */

function renderImport() {
  const draft = state.importDraft || '';
  const preview = state.importPreview;
  const summary = preview ? summarizeSchedule(preview) : null;
  const dirtyBanner = preview
    ? `<div class="faculty-banner" data-import-dirty ${state.importDirty ? '' : 'hidden'}>${icon('info')}<div>The text changed since this preview was built. Analyze it again before importing.</div></div>`
    : '';

  const importStep = preview ? 2 : (draft.trim() ? 1 : 1);
  const step1Done = !!preview;
  const step2Done = !!(state.lastImportAt && !preview);

  return `
    <div class="import-mobile-notice" role="region" aria-label="Laptop required for import">
      <div class="import-mobile-icon">${icon('monitor', 'icon icon-lg')}</div>
      <h2>Sign in from your laptop to import</h2>
      <p>PowerSchool schedule import isn&rsquo;t supported on phones. Sign in to <strong>BCA Chrono</strong> on your laptop or desktop, import your schedule there, and it will sync to your phone automatically.</p>
      <a class="btn btn-primary" href="#/today">Back to Today</a>
    </div>

    <div class="page-head">
      <div>
        <h1 class="page-title">Import Schedule</h1>
      </div>
    </div>

    <ol class="import-stepper" aria-label="Import progress">
      <li class="import-step${step1Done ? ' is-done' : ' is-active'}"><span>1</span> Paste schedule</li>
      <li class="import-step${importStep === 2 ? ' is-active' : step2Done ? ' is-done' : ''}"><span>2</span> Review preview</li>
      <li class="import-step${step2Done ? ' is-done' : ''}"><span>3</span> Save timetable</li>
    </ol>

    <div class="import-layout">
      <section class="import-panel" aria-labelledby="import-source-title">
        <div class="import-panel-head">
          <h2 class="import-panel-title" id="import-source-title">PowerSchool export</h2>
          <p class="import-panel-copy">Copy the full schedule table, not a single course row. The engine needs the period expression and the teacher line to place each class.</p>
        </div>
        <label class="sr-only" for="import-text">PowerSchool schedule text</label>
        <textarea class="import-textarea" id="import-text" data-import-text spellcheck="false" placeholder="Paste the PowerSchool schedule table here...">${escapeHtml(draft)}</textarea>
        <div class="import-actions">
          <button class="btn btn-primary" type="button" data-action="analyze-import">${icon('search')} Analyze text</button>
          <button class="btn btn-outline" type="button" data-action="paste-clipboard">${icon('import')} Paste from clipboard</button>
          <button class="btn btn-ghost" type="button" data-action="clear-import-text">${icon('trash')} Clear</button>
        </div>
        <div class="import-note">
          <span style="display:inline;vertical-align:-2px;margin-right:4px;">${icon('info', 'icon icon-sm')}</span>
          The text stays in this browser unless you turn on cloud sync. Nothing is sent to a server by the importer.
        </div>
        <ol class="import-steps">
          <li>Open PowerSchool and go to My Schedule.</li>
          <li>Select the full schedule table, then copy it.</li>
          <li>Paste it above and choose Analyze text.</li>
          <li>Review the preview, then replace or merge the timetable.</li>
        </ol>
        <div class="import-note">
          ${state.lastImportAt ? `${icon('check', 'icon icon-sm')} Last import ${escapeHtml(formatRelativeTime(state.lastImportAt))}.` : 'No schedule has been imported yet.'}
        </div>
      </section>

      <section class="import-panel" aria-labelledby="import-preview-title">
        <div class="import-panel-head">
          <h2 class="import-panel-title" id="import-preview-title">Preview</h2>
          <p class="import-panel-copy">${preview
      ? 'Check the mapped classes before committing. Replace clears the current timetable; merge keeps it and adds the incoming classes.'
      : 'Analyze the pasted text to see class counts and the mapped slots.'}</p>
        </div>
        ${dirtyBanner}
        ${preview && summary ? renderImportPreview(preview, summary) : `
          <div class="import-preview-empty">
            ${icon('import', 'icon icon-lg')}
            Nothing to preview yet. Paste a PowerSchool export and analyze it.
          </div>
        `}
      </section>
    </div>
  `;
}

function renderImportPreview(preview, summary) {
  const rows = [];
  APP_PERIODS.forEach(period => {
    APP_DAYS.forEach(day => {
      const classes = (preview[period] && preview[period][day]) || [];
      if (!classes.length) return;
      rows.push(`
        <div class="preview-row">
          <div class="preview-period">${period === 'HR' ? 'HR' : `P${period}`}<br>${shortDay(day)}</div>
          <div>
            <div class="preview-title">${classes.map(cls => escapeHtml(cls.title)).join(', ')}</div>
            <div class="preview-meta">${classes.map(cls => [cls.room, cls.teacher].filter(Boolean).map(escapeHtml).join(' / ')).filter(Boolean).join(' | ')}</div>
          </div>
        </div>
      `);
    });
  });

  const shown = rows.slice(0, 18);
  const more = rows.length - shown.length;

  return `
    <div class="import-stats">
      <div class="import-stat">
        <div class="import-stat-label">Classes</div>
        <div class="import-stat-value">${summary.classes}</div>
      </div>
      <div class="import-stat">
        <div class="import-stat-label">Courses</div>
        <div class="import-stat-value">${summary.courses}</div>
      </div>
      <div class="import-stat">
        <div class="import-stat-label">Teachers</div>
        <div class="import-stat-value">${summary.teachers}</div>
      </div>
      <div class="import-stat">
        <div class="import-stat-label">Filled slots</div>
        <div class="import-stat-value">${summary.filledSlots}</div>
      </div>
    </div>

    <div class="radio-row" role="radiogroup" aria-label="Import mode">
      <label><input type="radio" name="import-mode" value="replace" data-import-mode ${state.importMode === 'replace' ? 'checked' : ''}> Replace timetable</label>
      <label><input type="radio" name="import-mode" value="merge" data-import-mode ${state.importMode === 'merge' ? 'checked' : ''}> Merge into current</label>
    </div>

    <div class="preview-list">
      ${shown.join('')}
      ${more > 0 ? `<div class="preview-more">And ${more} more ${more === 1 ? 'slot' : 'slots'}. The full timetable appears in Week after import.</div>` : ''}
    </div>

    <div class="import-submit-row">
      <button class="btn btn-primary" type="button" data-action="apply-import" data-import-submit>${icon('download')} ${state.importMode === 'merge' ? 'Merge schedule' : 'Replace timetable'}</button>
      <button class="btn btn-ghost" type="button" data-action="clear-import-text">${icon('trash')} Clear</button>
    </div>
  `;
}

function markImportDirty() {
  if (!state.importPreview || state.importDirty) return;
  state.importDirty = true;
  const banner = document.querySelector('[data-import-dirty]');
  if (banner) banner.hidden = false;
}

function analyzeImport() {
  const text = (state.importDraft || '').trim();
  if (!text) {
    showToast('Paste a PowerSchool schedule first.', 'error');
    return;
  }

  let parsed;
  try {
    parsed = normalizeSchedule(parsePowerSchoolText(text));
  } catch (error) {
    console.warn(error);
    showToast('The schedule text could not be read.', 'error');
    return;
  }

  const summary = summarizeSchedule(parsed);
  if (!summary.classes) {
    state.importPreview = null;
    state.importDirty = false;
    renderCurrentView();
    showToast('No classes were found. Copy the full schedule table and try again.', 'error');
    return;
  }

  state.importPreview = parsed;
  state.importDirty = false;
  renderCurrentView();
  showToast(`Found ${summary.classes} ${summary.classes === 1 ? 'class' : 'classes'} across ${summary.courses} ${summary.courses === 1 ? 'course' : 'courses'}.`, 'success');
}

async function pasteImport() {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    showToast('Clipboard access is not available here. Paste with Ctrl+V instead.', 'error');
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      showToast('The clipboard is empty.', 'error');
      return;
    }
    state.importDraft = text;
    state.importPreview = null;
    state.importDirty = false;
    renderCurrentView();
    const textarea = document.getElementById('import-text');
    if (textarea) textarea.focus();
    showToast('Clipboard text pasted. Analyze it when ready.', 'success');
  } catch (error) {
    console.warn(error);
    showToast('Clipboard access was blocked. Paste with Ctrl+V instead.', 'error');
  }
}

function clearImportText() {
  state.importDraft = '';
  state.importPreview = null;
  state.importDirty = false;
  state.rawInput = '';
  persist();
  renderCurrentView();
  showToast('Import text cleared.', 'info');
}

async function applyImport() {
  if (!state.importPreview) return;
  if (state.importDirty) {
    showToast('Analyze the updated text before importing.', 'error');
    return;
  }
  const summary = summarizeSchedule(state.importPreview);

  if (state.importMode === 'replace' && hasAnyClasses()) {
    const ok = await askConfirm({
      eyebrow: 'Replace timetable',
      title: 'Replace the current week?',
      message: `The current timetable will be replaced with ${summary.classes} imported ${summary.classes === 1 ? 'class' : 'classes'}. This cannot be undone.`,
      confirmLabel: 'Replace timetable',
      danger: true
    });
    if (!ok) return;
  }

  state.schedule = state.importMode === 'merge'
    ? mergeSchedules(state.schedule, state.importPreview)
    : normalizeSchedule(state.importPreview);
  state.rawInput = state.importDraft;
  state.lastImportAt = Date.now();
  state.importPreview = null;
  state.importDirty = false;
  state.alertedPeriods.clear();
  state.timerModel = getTimerModel(new Date());
  persist();
  renderAll();
  showToast(`${summary.classes} ${summary.classes === 1 ? 'class' : 'classes'} imported.`, 'success');
  navigate('week');
}

/* --------------------------------------------------------------------------
   Class editor
   -------------------------------------------------------------------------- */

function openClassDialog(day, period, index) {
  const safeDay = APP_DAYS.includes(day) ? day : (APP_DAYS.includes(state.today) ? state.today : 'Monday');
  const safePeriod = APP_PERIODS.includes(period) ? period : '1';
  let mode = 'add';
  let original = null;
  let originalTitle = '';

  if (index !== null && index !== undefined) {
    original = (state.schedule[safePeriod] && state.schedule[safePeriod][safeDay]) ? state.schedule[safePeriod][safeDay][Number(index)] : null;
    if (!original) return;
    mode = 'edit';
    originalTitle = original.title;
  }

  const pendingColor = original ? getCourseColor(original.title) : getCourseColor('New class');
  state.classDialog = {
    mode,
    day: safeDay,
    period: safePeriod,
    index: mode === 'edit' ? Number(index) : null,
    title: original ? original.title : '',
    room: original ? original.room : '',
    teacher: original ? original.teacher : '',
    pendingColor,
    colorTouched: false,
    originalTitle
  };

  if (dom.classTitle) dom.classTitle.textContent = mode === 'edit' ? 'Edit class' : 'Add a class';
  if (dom.classEyebrow) dom.classEyebrow.textContent = `${safeDay} / ${periodLabel(safePeriod)}`;
  if (dom.classDelete) dom.classDelete.hidden = mode !== 'edit';
  if (dom.classSave) dom.classSave.textContent = mode === 'edit' ? 'Save changes' : 'Add class';
  if (dom.classBody) dom.classBody.innerHTML = renderClassDialog();

  if (!dom.classDialog.open) dom.classDialog.showModal();
  requestAnimationFrame(() => {
    const titleInput = document.getElementById('class-title');
    if (titleInput) titleInput.focus();
  });
}

function renderClassDialog() {
  const dialog = state.classDialog;
  if (!dialog) return '';
  const color = dialog.pendingColor;
  const colorName = getCourseColorName(color);
  const swatchCourse = dialog.title || '__new__';
  const teachers = Array.from(new Set(
    APP_PERIODS.flatMap(period => APP_DAYS.flatMap(day => ((state.schedule[period] && state.schedule[period][day]) || []).map(cls => cls.teacher)))
      .filter(Boolean)
  )).sort((a, b) => a.localeCompare(b));

  return `
    <div class="field-row">
      <div class="field">
        <label for="class-day">Day</label>
        <select class="input" id="class-day">
          ${APP_DAYS.map(day => `<option value="${day}" ${dialog.day === day ? 'selected' : ''}>${day}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="class-period">Period</label>
        <select class="input" id="class-period">
          ${APP_PERIODS.map(period => `<option value="${period}" ${dialog.period === period ? 'selected' : ''}>${periodLabel(period)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="field">
      <label for="class-title">Course title</label>
      <input class="input" id="class-title" data-class-title maxlength="80" value="${escapeAttr(dialog.title)}" placeholder="e.g. AP Biology" autocomplete="off">
      <div class="field-error" id="class-title-error" hidden></div>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="class-room">Room</label>
        <input class="input" id="class-room" maxlength="32" value="${escapeAttr(dialog.room)}" placeholder="e.g. 204" autocomplete="off">
      </div>
      <div class="field">
        <label for="class-teacher">Teacher surname</label>
        <input class="input" id="class-teacher" maxlength="48" value="${escapeAttr(dialog.teacher)}" placeholder="Surname" autocomplete="off" list="teacher-surnames">
      </div>
    </div>
    <datalist id="teacher-surnames">
      ${teachers.map(name => `<option value="${escapeAttr(name)}"></option>`).join('')}
    </datalist>

    <div class="class-color-field">
      <div class="class-color-head">
        <span class="class-color-label">Course color</span>
        <span class="class-color-preview" data-class-color-preview style="--course-color:${escapeAttr(color)}">
          <span aria-hidden="true"></span>
          <em data-class-color-name style="font-style:normal;">${escapeHtml(colorName)}</em>
        </span>
      </div>
      <div class="swatches" data-swatch-course="${escapeAttr(swatchCourse)}">
        ${renderSwatches(color, 'data-action="pick-class-color"')}
        <label class="swatch swatch-custom" title="Custom color">
          <input type="color" value="${escapeAttr(color)}" data-class-custom-color aria-label="Custom course color">
        </label>
      </div>
    </div>
  `;
}

function renderSwatches(color, attrs) {
  return COLOR_SWATCHES.map(swatch => {
    const active = swatch.hex.toLowerCase() === String(color).toLowerCase();
    return `<button class="swatch${active ? ' is-active' : ''}" type="button" style="--swatch:${swatch.hex}" ${attrs} data-hex="${swatch.hex}" aria-label="${escapeAttr(swatch.name)}" aria-pressed="${active}" title="${escapeAttr(swatch.name)}"></button>`;
  }).join('');
}

function saveClass() {
  const dialog = state.classDialog;
  if (!dialog) return;

  const day = document.getElementById('class-day') ? document.getElementById('class-day').value : dialog.day;
  const period = document.getElementById('class-period') ? document.getElementById('class-period').value : dialog.period;
  const titleInput = document.getElementById('class-title');
  const title = titleInput ? titleInput.value.trim() : '';
  const error = document.getElementById('class-title-error');

  if (!title) {
    if (error) {
      error.textContent = 'Enter a course title.';
      error.hidden = false;
    }
    if (titleInput) {
      titleInput.setAttribute('aria-invalid', 'true');
      titleInput.focus();
    }
    return;
  }

  const room = document.getElementById('class-room') ? document.getElementById('class-room').value.trim() : '';
  let teacher = document.getElementById('class-teacher') ? document.getElementById('class-teacher').value.trim() : '';
  if (teacher) {
    teacher = typeof window.normalizeTeacherSurname === 'function'
      ? window.normalizeTeacherSurname(teacher)
      : (typeof window.formatTeacherLastName === 'function' ? window.formatTeacherLastName(teacher) : teacher);
  }

  const cls = { title, room, teacher };
  const targetDay = APP_DAYS.includes(day) ? day : dialog.day;
  const targetPeriod = APP_PERIODS.includes(period) ? period : dialog.period;
  const oldList = state.schedule[dialog.period][dialog.day];

  if (dialog.mode === 'edit' && dialog.day === targetDay && dialog.period === targetPeriod) {
    oldList[dialog.index] = cls;
  } else {
    if (dialog.mode === 'edit' && oldList[dialog.index]) oldList.splice(dialog.index, 1);
    state.schedule[targetPeriod][targetDay].push(cls);
  }

  if (dialog.pendingColor && (dialog.colorTouched || !state.colors[title])) {
    state.colors[title] = dialog.pendingColor;
  }
  persist();
  if (dom.classDialog.open) dom.classDialog.close();
  renderAll();
  showToast(`${title} ${dialog.mode === 'edit' ? 'updated' : 'added'} on ${shortDay(targetDay)}.`, 'success');
}

async function deleteClass() {
  const dialog = state.classDialog;
  if (!dialog || dialog.mode !== 'edit') return;
  const cls = state.schedule[dialog.period][dialog.day][dialog.index];
  if (!cls) return;

  const ok = await askConfirm({
    eyebrow: 'Timetable',
    title: 'Delete this class?',
    message: `${cls.title} will be removed from ${dialog.day}, ${periodLabel(dialog.period)}. This cannot be undone.`,
    confirmLabel: 'Delete class',
    danger: true
  });
  if (!ok) return;

  state.schedule[dialog.period][dialog.day].splice(dialog.index, 1);
  persist();
  if (dom.classDialog.open) dom.classDialog.close();
  renderAll();
  showToast(`${cls.title} removed.`, 'info');
}

/* --------------------------------------------------------------------------
   Settings
   -------------------------------------------------------------------------- */

function setSettingsNavOpen(open) {
  if (!dom.settingsDialog) return;
  const isOpen = !!open;
  dom.settingsDialog.classList.toggle('is-nav-open', isOpen);
  const btn = document.getElementById('settings-menu-btn');
  if (btn) btn.setAttribute('aria-expanded', String(isOpen));
  if (isOpen && typeof window.BCA_SYNC_THEME_UI === 'function') {
    requestAnimationFrame(() => window.BCA_SYNC_THEME_UI());
    setTimeout(() => {
      if (dom.settingsDialog && dom.settingsDialog.classList.contains('is-nav-open')) {
        window.BCA_SYNC_THEME_UI();
      }
    }, 260);
  }
}

function toggleSettingsNav() {
  if (!dom.settingsDialog) return;
  setSettingsNavOpen(!dom.settingsDialog.classList.contains('is-nav-open'));
}

function openSettings(target) {
  if (target) state.settingsSection = target;
  setSettingsNavOpen(false);
  renderSettings();
  if (!dom.settingsDialog.open) dom.settingsDialog.showModal();
  requestAnimationFrame(() => {
    scrollSettingsTo(`settings-${state.settingsSection || 'appearance'}`);
    window.dispatchEvent(new CustomEvent('chrono:settings-open'));
  });
}

function renderSettings() {
  if (!dom.settingsBody) return;
  const permission = ('Notification' in window) ? Notification.permission : 'unsupported';
  const permissionLabel = permission === 'granted'
    ? 'Granted'
    : permission === 'denied'
      ? 'Blocked in the browser'
      : permission === 'unsupported'
        ? 'Not supported here'
        : 'Not requested yet';
  const permissionBadge = permission === 'granted'
    ? `<span class="badge badge-success">${icon('check')} Granted</span>`
    : `<button class="btn btn-outline btn-sm" type="button" data-action="request-notifications">${icon('bell')} Enable notifications</button>`;
  const notifyPrefs = window.BCA_NOTIFY ? window.BCA_NOTIFY.getPrefs() : {};
  const notifyCount = window.BCA_NOTIFY ? window.BCA_NOTIFY.list().length : 0;
  const installStandalone = window.BCA_PWA ? window.BCA_PWA.isStandalone() : false;
  const installReady = window.BCA_PWA ? window.BCA_PWA.canInstall() : false;
  const notifyToggle = (key, title, copy) => `
    <div class="setting-row">
      <div class="setting-row-copy">
        <div class="setting-row-title">${title}</div>
        <div class="setting-row-desc">${copy}</div>
      </div>
      <label class="switch">
        <input type="checkbox" data-notify-pref="${key}" ${notifyPrefs[key] !== false ? 'checked' : ''} aria-label="${title}">
        <span class="switch-track"></span>
      </label>
    </div>`;

  const themes = [
    { id: 'light', label: 'Light', icon: 'sun', colors: ['#fbf9f2', '#e8e3d4', 'var(--accent)'] },
    { id: 'dark', label: 'Dark', icon: 'moon', colors: ['#141613', '#22251f', 'var(--accent)'] },
    { id: 'system', label: 'System', icon: 'monitor', colors: ['#141613', '#f4f1e7', 'var(--accent)'] }
  ];

  const courses = getCourses();
  const cloudUser = state.cloud.user;
  const cloudInitial = cloudUser && cloudUser.email ? cloudUser.email.charAt(0).toUpperCase() : '?';
  const cloudStatus = state.cloud.loading
    ? 'Connecting to Firebase...'
    : state.cloud.status === 'syncing'
      ? 'Syncing changes...'
      : state.cloud.status === 'error'
        ? 'The last sync did not finish.'
        : state.cloud.status === 'choice'
          ? 'A cloud copy is waiting for your decision.'
          : state.cloud.status === 'paused'
            ? 'Sync is paused. Use Sync now when ready.'
            : state.cloud.lastSync
              ? `Last synced ${formatRelativeTime(state.cloud.lastSync)}.`
              : 'Signed in. Changes sync automatically.';
  const aiKey = state.ai.key || (window.BCA_AI ? window.BCA_AI.getKey() : '');
  const aiConnected = !!aiKey;
  const aiProvider = window.BCA_AI ? window.BCA_AI.getProvider(state.ai.provider) : null;
  const aiStatus = state.ai.status;
  const aiRejected = !!(aiConnected && aiStatus && aiStatus.ok === false && aiStatus.httpStatus === 400);
  const aiIssue = !!(aiConnected && aiStatus && aiStatus.ok === false && !aiRejected);
  const aiBadge = aiRejected
    ? `<span class="badge badge-danger">${icon('alert')} Key rejected</span>`
    : aiIssue
      ? `<span class="badge badge-warning">${icon('alert')} Connection issue</span>`
      : `<span class="badge ${aiConnected ? 'badge-success' : ''}">${icon(aiConnected ? 'check' : 'lock')} ${aiConnected ? 'Connected' : 'Locked'}</span>`;
  const courseColorList = courses.length
    ? `<div class="color-list">
        ${courses.map(course => {
      const color = getCourseColor(course.title);
      return `
            <div class="color-course">
              <div class="color-course-head">
                <span class="color-course-name">
                  <span class="color-course-dot" style="--course-color:${escapeAttr(color)}" data-color-dot-course="${escapeAttr(course.title)}"></span>
                  ${escapeHtml(course.title)}
                </span>
                <span class="color-course-count">${course.count} ${course.count === 1 ? 'slot' : 'slots'}</span>
              </div>
              <div class="swatches" data-swatch-course="${escapeAttr(course.title)}">
                ${renderSwatches(color, `data-action="set-course-color" data-course="${escapeAttr(course.title)}"`)}
                <label class="swatch swatch-custom" title="Custom color">
                  <input type="color" value="${escapeAttr(color)}" data-course-color-input data-course="${escapeAttr(course.title)}" aria-label="Custom color for ${escapeAttr(course.title)}">
                </label>
              </div>
            </div>
          `;
    }).join('')}
      </div>
      <div class="data-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="reset-colors">${icon('refresh')} Reset course colors</button>
      </div>`
    : `<div class="color-empty">Import a schedule or add a class to unlock course colors.</div>`;

  const isStandard = (state.specialTheme || 'standard') === 'standard';
  const easterThemes = SPECIAL_THEMES.filter(t => t.group === 'easter');

  dom.settingsBody.innerHTML = `
    <section class="settings-section" id="settings-appearance">
      <h3 class="settings-section-title">Appearance</h3>
      <p class="settings-section-copy">Choose Light, Dark, or System mode for any theme. Custom accent colorways apply to Standard.</p>

      <div class="special-theme-block">
        <div class="setting-row-title" style="margin-bottom:8px;">Theme Edition</div>
        <button class="special-theme-card is-standard-card${isStandard ? ' is-active' : ''}" type="button" data-special-theme-pick="standard" aria-pressed="${isStandard}">
          <span class="theme-preview">
            <span style="background:#141613"></span>
            <span style="background:#22251f"></span>
            <span style="background:var(--accent)"></span>
          </span>
          <span class="special-theme-info">
            <strong>Standard</strong>
            <small>Classic Chrono · compatible with all colorways</small>
          </span>
          ${isStandard ? '<span class="badge badge-accent">Active</span>' : ''}
        </button>

        <details class="easter-themes-drawer"${!isStandard ? ' open' : ''}>
          <summary class="easter-themes-summary">
            <span>${icon('spark')} Easter Egg Themes (${easterThemes.length})</span>
            <span class="easter-themes-hint">${!isStandard ? escapeHtml((SPECIAL_THEMES.find(t => t.id === state.specialTheme) || {}).name || '') : 'Tap to unlock'}</span>
          </summary>
          <div class="easter-themes-grid">
            ${easterThemes.map(t => {
    const active = state.specialTheme === t.id;
    return `
                <button class="special-theme-card${active ? ' is-active' : ''}" type="button" data-special-theme-pick="${t.id}" aria-pressed="${active}">
                  <span class="theme-preview">${t.preview.map(c => `<span style="background:${c}"></span>`).join('')}</span>
                  <span class="special-theme-info">
                    <strong>${escapeHtml(t.name)}</strong>
                    <small>${escapeHtml(t.desc)}</small>
                  </span>
                </button>
              `;
  }).join('')}
          </div>
          <div class="easter-drawer-row">
            <div class="setting-row-copy">
              <div class="setting-row-title">Click animations</div>
              <div class="setting-row-desc">Control particle bursts &amp; tap ripples on Easter Egg themes.</div>
            </div>
            <div class="segmented" role="group" aria-label="Click animation intensity" data-fx-clicks-group style="flex:none;">
              ${[['full', 'Full'], ['subtle', 'Subtle'], ['off', 'Off']].map(([id, label]) => {
    const cur = (localStorage.getItem('bca_chrono_fx_clicks_v1') || 'full');
    return `<button type="button" class="seg-btn${cur === id ? ' is-active' : ''}" data-fx-click-mode="${id}" aria-pressed="${cur === id}">${label}</button>`;
  }).join('')}
            </div>
          </div>
          <div class="easter-drawer-row">
            <div class="setting-row-copy">
              <div class="setting-row-title">Auto-activate holiday themes</div>
              <div class="setting-row-desc">Automatically switch during event months (every month Jan–Dec has its own holiday theme).</div>
            </div>
            <label class="switch" style="flex:none;">
              <input type="checkbox" data-auto-holiday-toggle ${(() => { try { return localStorage.getItem('bca_chrono_auto_holiday_v1') === '1' ? 'checked' : ''; } catch (_) { return ''; } })()} aria-label="Auto-activate holiday themes during event months">
              <span class="switch-track"></span>
            </label>
          </div>
        </details>
      </div>

      <div style="margin-top:18px;">
        <div class="setting-row-title" style="margin-bottom:8px;">Mode</div>
        <div class="theme-options">
          ${themes.map(theme => `
            <button class="theme-card${state.theme === theme.id ? ' is-active' : ''}" type="button" data-action="set-theme" data-theme="${theme.id}" aria-pressed="${state.theme === theme.id}">
              <span class="theme-preview">${theme.colors.map(color => `<span style="background:${color}"></span>`).join('')}</span>
              <span style="display:inline-flex;align-items:center;gap:5px;">${icon(theme.icon)} ${theme.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="standard-color-controls${isStandard ? '' : ' is-disabled'}" style="margin-top:18px;">
        ${!isStandard ? `<div class="faculty-banner" style="margin-bottom:12px;">${icon('info')}<div>Custom accent colorways apply only to <strong>Standard</strong>. Light, Dark, and System modes work with every theme.</div></div>` : ''}
        <div class="setting-row" style="margin-top:8px;">
          <div class="setting-row-copy">
            <div class="setting-row-title">Accent color</div>
            <div class="setting-row-desc">Changes the highlight color across Standard mode.</div>
          </div>
          <div class="accent-swatches" role="group" aria-label="Accent color">
            ${COLOR_SWATCHES.map(swatch => `
              <button class="accent-swatch${state.accent === swatch.id ? ' is-active' : ''}" type="button" data-action="set-accent" data-accent="${swatch.id}" style="--swatch:${swatch.hex}" aria-label="${swatch.name}" aria-pressed="${state.accent === swatch.id}" title="${swatch.name}" ${isStandard ? '' : 'disabled'}></button>
            `).join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="settings-section" id="settings-bells">
      <h3 class="settings-section-title">Bells and alerts</h3>
      <p class="settings-section-copy">The live clock follows the selected schedule. Each class rings twice: a warning two minutes before the bell, then a second bell right as the period ends.</p>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Bell schedule</div>
          <div class="setting-row-desc">Full day ends at ${formatTime(BELL_SCHEDULE.full['9'][1])}. Half day ends at ${formatTime(BELL_SCHEDULE.half['9'][1])}.</div>
        </div>
        <div class="segmented" role="group" aria-label="Bell schedule">
          <button class="seg-btn" type="button" data-action="set-bell" data-bell="full" aria-pressed="${state.bellMode === 'full'}">Full day</button>
          <button class="seg-btn" type="button" data-action="set-bell" data-bell="half" aria-pressed="${state.bellMode === 'half'}">Half day</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Two-minute chime</div>
          <div class="setting-row-desc">Play a soft two-note Web Audio chime before class ends.</div>
        </div>
        <label class="switch">
          <input type="checkbox" data-setting-alert="sound" ${state.alerts.sound ? 'checked' : ''} aria-label="Play a chime two minutes before and at the end of each class">
          <span class="switch-track"></span>
        </label>
      </div>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Chime volume</div>
          <div class="setting-row-desc">Adjust the Web Audio bell chime volume (<span id="chime-vol-readout">${(() => { try { return Number(localStorage.getItem('bca_chrono_chime_vol_v1') || 70); } catch (_) { return 70; } })()}%</span>).</div>
        </div>
        <div class="liquid-slider" role="group" aria-label="Chime volume">
          <div class="liquid-slider-track">
            <div class="liquid-slider-fill" style="width:${(() => { try { return Number(localStorage.getItem('bca_chrono_chime_vol_v1') || 70); } catch (_) { return 70; } })()}%"></div>
          </div>
          <div class="liquid-slider-thumb" aria-hidden="true"></div>
          <input type="range" min="0" max="100" step="5" value="${(() => { try { return Number(localStorage.getItem('bca_chrono_chime_vol_v1') || 70); } catch (_) { return 70; } })()}" data-chime-volume aria-label="Chime volume percentage">
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Desktop notification</div>
          <div class="setting-row-desc">Browser permission: ${permissionLabel}.</div>
        </div>
        <label class="switch">
          <input type="checkbox" data-setting-alert="desktop" ${state.alerts.desktop ? 'checked' : ''} aria-label="Show a desktop notification two minutes before and at the end of each class">
          <span class="switch-track"></span>
        </label>
      </div>
      <div class="data-actions">
        ${permissionBadge}
        <button class="btn btn-ghost btn-sm" type="button" data-action="test-chime">${icon('volume')} Test chime</button>
      </div>
    </section>

    <section class="settings-section" id="settings-notifications">
      <div class="settings-section-head">
        <div>
          <h3 class="settings-section-title">${icon('bell')} Notifications</h3>
          <p class="settings-section-copy">Calendar reminders, starred-bus position changes, faculty absences that touch your schedule, and bell warnings. Everything is generated on this device and kept in a local history.</p>
        </div>
        <span class="badge ${permission === 'granted' ? 'badge-success' : 'badge-warning'}">${icon(permission === 'granted' ? 'check' : 'alert')} ${permission === 'granted' ? 'Desktop on' : 'Desktop off'}</span>
      </div>
      <div class="notification-settings-card">
        <div class="notification-settings-head">
          <span class="notification-settings-icon">${icon('inbox')}</span>
          <div>
            <div class="setting-row-title">Notification center</div>
            <div class="setting-row-desc">${notifyCount ? `${notifyCount} ${notifyCount === 1 ? 'item' : 'items'} saved locally.` : 'No notifications yet.'} Browser permission: ${permissionLabel.toLowerCase()}.</div>
          </div>
          <button class="btn btn-outline btn-sm" type="button" data-action="open-notifications">Open</button>
        </div>
        ${notifyToggle('calendar', 'Calendar events', 'Remind me about events today and tomorrow.')}
        ${notifyToggle('bus', 'Starred buses', 'Alert when a starred bus changes position or records a new arrival.')}
        ${notifyToggle('bells', 'Bell warnings', 'Two-minute warning and end-of-period bell.')}
        ${notifyToggle('faculty', 'Faculty changes', 'When an absence starts affecting your schedule.')}
        ${notifyToggle('desktop', 'Desktop alerts', 'Also show a system notification outside Chrono.')}
      </div>
      <div class="data-actions">
        ${permission === 'granted'
      ? `<button class="btn btn-outline btn-sm" type="button" data-action="test-notification">${icon('bell')} Send test</button>`
      : `<button class="btn btn-primary btn-sm" type="button" data-action="request-notifications">${icon('bell')} Enable notifications</button>`}
        <button class="btn btn-ghost btn-sm" type="button" data-action="open-notifications">${icon('inbox')} Open center</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="clear-notifications">${icon('trash')} Clear history</button>
      </div>
      <p class="auth-note">Notifications are not sent through a server. Calendar and bus alerts appear when Chrono is open or installed; the browser may throttle background timers. Bell alerts respect the chime and desktop toggles above.</p>
    </section>

    <section class="settings-section" id="settings-install">
      <div class="settings-section-head">
        <div>
          <h3 class="settings-section-title">${icon('download')} Install app</h3>
          <p class="settings-section-copy">Add Chrono to your dock, home screen, or app list. The installed app opens in its own window, uses the same account, and keeps a cached shell for weak connections.</p>
        </div>
        <span class="badge ${installStandalone ? 'badge-success' : ''}">${icon(installStandalone ? 'check' : 'download')} ${installStandalone ? 'Installed' : installReady ? 'Ready' : 'Available'}</span>
      </div>
      <div class="install-state-card">
        <span class="install-state-icon">${icon('download')}</span>
        <div>
          <div class="setting-row-title">${installStandalone ? 'Chrono is installed' : 'Chrono can be installed'}</div>
          <div class="setting-row-desc" data-install-state>${installStandalone ? 'Installed. Chrono opens in its own window.' : installReady ? 'Ready to install on this device.' : 'Use your browser menu to add Chrono to your home screen.'}</div>
        </div>
        <button class="btn ${installStandalone ? 'btn-ghost' : 'btn-primary'} btn-sm" type="button" data-action="install-app" data-install-app ${installStandalone ? 'hidden' : ''}>
          <span data-install-label>${installReady ? 'Install app' : 'Add to home screen'}</span>
        </button>
      </div>
      <div class="data-actions">
        <button class="btn btn-outline btn-sm" type="button" data-action="open-setup">${icon('check')} Reopen setup checklist</button>
      </div>
      <p class="auth-note">Installing is optional. You can remove the app at any time without losing your account, schedule, or planner. The service worker caches only the app shell and never caches myBCA, Firebase, or Gemini responses.</p>
    </section>

    <section class="settings-section" id="settings-colors">
      <h3 class="settings-section-title">Course colors</h3>
      <p class="settings-section-copy">Click a swatch and the ring moves immediately. There is no save step. Colors apply to every class with the same title.</p>
      ${courseColorList}
    </section>

    <section class="settings-section" id="settings-cloud">
      <h3 class="settings-section-title">Cloud sync</h3>
      <p class="settings-section-copy">Optional. Chrono is fully local without an account. Signing in adds a second copy of the timetable, planner, colors, and bell mode through Firebase.</p>
      <div class="cloud-box">
        <div class="cloud-box-icon">${cloudUser ? `<span class="auth-avatar" style="width:32px;height:32px;font-size:12px;">${escapeHtml(cloudInitial)}</span>` : icon('sync')}</div>
        <div class="cloud-box-copy">
          <div class="cloud-box-title">${cloudUser ? escapeHtml(cloudUser.email || 'Signed in') : 'Local only'}</div>
          <div class="cloud-box-desc">${escapeHtml(cloudStatus)}${state.cloud.calendarUser ? ' / Calendar linked' : ''}</div>
        </div>
      </div>
      ${state.cloud.error ? `<div class="auth-error">${escapeHtml(state.cloud.error)}</div>` : ''}
      ${state.cloud.calendarError ? `<div class="auth-error">${icon('alert')} ${escapeHtml(state.cloud.calendarError)}</div>` : ''}
      ${state.cloud.youtubeError ? `<div class="auth-error">${icon('alert')} ${escapeHtml(state.cloud.youtubeError)}</div>` : ''}
      <div class="cloud-actions">
        ${cloudUser
      ? `<button class="btn btn-outline btn-sm" type="button" data-action="sync-now">${icon('sync')} Sync now</button>
             <button class="btn btn-outline btn-sm" type="button" data-action="link-calendar">${icon('calendar')} Link Calendar</button>
             <button class="btn btn-outline btn-sm" type="button" data-action="link-youtube">${icon('play')} Link YouTube</button>
             <button class="btn btn-ghost btn-sm" type="button" data-action="sign-out">${icon('log-out')} Sign out</button>`
      : `<button class="btn btn-primary btn-sm" type="button" data-action="open-auth">${icon('sync')} Sign in to sync</button>`}
      </div>
      <p class="auth-note">Firebase receives the timetable, planner, course colors, bell mode, and AI data. Weather and faculty data never leave this browser. Google Calendar refreshes every 30 seconds when linked. YouTube linking requires Google account permissions.</p>
    </section>

    <section class="settings-section" id="settings-calendars">
      <h3 class="settings-section-title">Calendars</h3>
      <p class="settings-section-copy">Import any iCalendar feed — a Google Calendar “secret address in iCal format”, an Apple or Outlook calendar, or a school events feed. Paste the <strong>webcal://</strong> or <strong>https://…/ical.ics</strong> link and Chrono pulls the events into Today, Week, and Month.</p>
      ${state.calendars.length
      ? `<div class="calendar-list">${state.calendars.map(renderCalendarSettingsRow).join('')}</div>`
      : `<div class="calendar-empty">${icon('calendar')} No calendars imported yet.</div>`}
      <div class="calendar-add">
        <div class="field">
          <label for="calendar-name">Name <span class="field-optional">optional</span></label>
          <input class="input" id="calendar-name" data-calendar-name value="${escapeAttr(state.calendarDraft.name)}" placeholder="e.g. School events" autocomplete="off">
        </div>
        <div class="field">
          <label for="calendar-url">Calendar link</label>
          <div class="calendar-url-row">
            <input class="input" id="calendar-url" data-calendar-url value="${escapeAttr(state.calendarDraft.url)}" placeholder="webcal://example.com/calendar.ics" autocomplete="off" spellcheck="false">
            <button class="btn btn-primary btn-sm" type="button" data-action="add-calendar">${icon('plus')} Add</button>
          </div>
          <div class="field-hint">In Google Calendar: Settings → your calendar → <strong>Secret address in iCal format</strong>. That link works like a password, so keep it private.</div>
        </div>
      </div>
      <details class="calendar-paste">
        <summary>${icon('import')} Paste .ics text instead</summary>
        <p class="field-hint">Use this for private feeds or when a link is blocked. The text is parsed in this browser and never uploaded.</p>
        <textarea class="input" data-calendar-text rows="5" spellcheck="false" placeholder="BEGIN:VCALENDAR ... END:VCALENDAR">${escapeHtml(state.calendarDraft.text)}</textarea>
        <div class="data-actions">
          <button class="btn btn-outline btn-sm" type="button" data-action="add-calendar-text">${icon('import')} Import pasted calendar</button>
        </div>
      </details>
      <p class="auth-note">Calendar servers usually block direct browser requests, so Chrono tries the link directly and then a third-party reader (r.jina.ai). Private feeds can be pasted instead so the calendar contents never leave this browser. Events refresh every 30 minutes, and only the subscription links — not their events — are included in cloud sync.</p>
    </section>

    <section class="settings-section" id="settings-ai">
      <div class="settings-section-head">
        <div>
          <h3 class="settings-section-title">${icon('spark')} Gemini API key</h3>
          <p class="settings-section-copy">Gemini powers the AI Studio: Socratic tutor, math solver, planner AI, practice tests, and Schoology import. Choose from Gemini 4 Hydrogen, Gemini 4 Carbon, Gemini 3.8 Flash, Gemini 3.1 Pro, Gemini 4 Argon, and Gemini 3.5 Flash Lite. The key stays in this browser and is never sent to Firebase.</p>
        </div>
        ${aiBadge}
      </div>
      <div class="ai-key-box">
        <div class="ai-key-head">
          <span class="ai-key-icon">${icon('key')}</span>
          <div class="ai-key-copy">
            <div class="ai-key-title">${aiConnected ? `Gemini key saved ${escapeHtml(window.BCA_AI ? window.BCA_AI.maskKey(aiKey) : '')}` : 'No Gemini key saved'}</div>
            <div class="ai-key-desc">${aiConnected ? (aiRejected ? 'Gemini rejected this key. Replace it to use the AI tools.' : aiIssue ? 'The key is saved, but the last connection test failed.' : 'Gemini tools are enabled in this browser.') : 'Gemini tools stay disabled until a valid key is saved.'}</div>
          </div>
          ${aiConnected ? `<span class="badge badge-success">${icon('shield')} Local only</span>` : `<span class="badge">${icon('lock')} Disabled</span>`}
        </div>
        <div class="field" style="margin-top:12px;">
          <label for="ai-model">Gemini model</label>
          <select class="input" id="ai-model" data-ai-model></select>
          <div class="field-hint">Pick the Gemini model used for AI requests. Flash Lite is the lightest on quota; Pro and the Gemini 4 models are stronger but use more.</div>
        </div>
        <div class="field" style="margin-top:12px;">
          <label for="ai-key-input">Gemini API key</label>
          <div class="ai-key-row">
            <input class="input" id="ai-key-input" data-ai-key-input type="password" autocomplete="off" spellcheck="false" placeholder="Gemini API key...">
            <button class="btn btn-outline btn-sm" type="button" data-action="toggle-ai-key" aria-label="Show or hide the API key">Show</button>
          </div>
          <div class="field-hint">Paste the full Gemini key (${escapeHtml(aiProvider ? aiProvider.keyHint : 'starts with AIza or AQ')}). It is stored under a separate browser key and is never included in the timetable, planner, or cloud sync payload.</div>
        </div>
        <div class="data-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="save-ai-key">${icon('check')} Save Gemini key</button>
          <button class="btn btn-outline btn-sm" type="button" data-action="test-ai-key" ${aiConnected ? '' : 'disabled'}>${icon('spark')} Test connection</button>
          ${aiConnected ? `<button class="btn btn-danger-ghost btn-sm" type="button" data-action="clear-ai-key">${icon('trash')} Remove key</button>` : ''}
        </div>
        ${aiStatus ? `<div class="ai-key-status ${aiStatus.ok ? 'is-ok' : 'is-error'}">${icon(aiStatus.ok ? 'check' : 'alert')} ${escapeHtml(aiStatus.message)}${aiStatus.model ? ` (${escapeHtml(window.BCA_AI ? window.BCA_AI.modelLabel(aiStatus.model) : aiStatus.model)})` : ''}</div>` : ''}
        ${state.ai.testBusy ? `<div class="ai-key-status">${icon('sync')} Testing the Gemini key...</div>` : ''}
      </div>
      <details class="ai-setup">
        <summary>${icon('info')} How to get a Gemini API key</summary>
        <ol class="ai-setup-steps">
          <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a> and sign in with a Google account.</li>
          <li>Choose <strong>Create API key</strong> (or <em>Create key</em>) and copy it.</li>
          <li>The key starts with <strong>AIza</strong> or <strong>AQ.</strong></li>
          <li>Paste it above, choose a Gemini model, then <strong>Save Gemini key</strong> and <strong>Test connection</strong>.</li>
        </ol>
        <p class="ai-setup-note">Gemini keys are yours: do not share yours, and remove it on a shared computer. Free tiers are enough for normal student use; larger models may ask for billing.</p>
      </details>
      <p class="auth-note">AI requests go directly from this browser to Google Gemini. Chrono does not proxy or store your prompts. Screenshots and pasted material are sent only for the request you start.</p>
    </section>

    <section class="settings-section" id="settings-data">
      <h3 class="settings-section-title">Data and print</h3>
      <p class="settings-section-copy">Print a single US Letter portrait page with ten periods by five days, pure black lines, and no background fills. Planner items are never included.</p>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Print the week</div>
          <div class="setting-row-desc">All classes stay visible in shared slots, separated by dashed dividers.</div>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-row-copy">
          <div class="setting-row-title">Clear timetable</div>
          <div class="setting-row-desc">Removes every class and the saved import text. Course colors stay.</div>
        </div>
        <button class="btn btn-danger-ghost btn-sm" type="button" data-action="clear-timetable">${icon('trash')} Clear</button>
      </div>
      <div class="data-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="go-import">${icon('import')} Open importer</button>
      </div>
      <div class="import-note">
        ${state.lastImportAt ? `Last import ${escapeHtml(formatRelativeTime(state.lastImportAt))}.` : 'No import yet.'} Data is stored in this browser.
      </div>
    </section>
  `;

  syncThemeButtons();
  syncBellUI();
  syncColorDots();
  renderAiModelSelector();
  const activePanelId = `settings-${state.settingsSection || 'appearance'}`;
  dom.settingsBody.querySelectorAll('.settings-section').forEach(sec => {
    sec.classList.toggle('is-active-panel', sec.id === activePanelId);
  });
  document.querySelectorAll('.settings-nav-link').forEach(link => {
    link.classList.toggle('is-active', link.dataset.scrollTo === activePanelId);
  });
  if (typeof window.BCA_SYNC_THEME_UI === 'function') window.BCA_SYNC_THEME_UI();
}

function renderAiModelSelector() {
  const select = document.getElementById('ai-model');
  if (!select) return;
  const provider = window.BCA_AI.getProvider(state.ai.provider);
  const list = Array.isArray(provider.models) ? provider.models : [];
  const current = list.includes(state.ai.model) ? state.ai.model : (provider.defaultModel || list[0] || '');
  if (state.ai.model !== current) {
    // The saved model is retired or unknown - reset to a supported one.
    state.ai.model = current;
    if (typeof persist === 'function') persist();
  }
  select.innerHTML = list.map(model => {
    const label = window.BCA_AI.modelLabel ? window.BCA_AI.modelLabel(model) : model;
    return `<option value="${escapeAttr(model)}"${model === current ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  }).join('');
  if (current) select.value = current;
}

let settingsNavCloseTimer = 0;

function scrollSettingsTo(id, opts) {
  const section = document.getElementById(id);
  if (!section || !dom.settingsBody) return;
  dom.settingsBody.querySelectorAll('.settings-section').forEach(sec => {
    sec.classList.toggle('is-active-panel', sec.id === id);
  });
  dom.settingsBody.scrollTop = 0;
  state.settingsSection = id.replace(/^settings-/, '');
  let activeLabel = '';
  document.querySelectorAll('.settings-nav-link').forEach(link => {
    const active = link.dataset.scrollTo === id;
    link.classList.toggle('is-active', active);
    if (active) {
      activeLabel = (link.textContent || '').trim();
    }
  });
  const eyebrow = document.getElementById('settings-eyebrow');
  if (eyebrow) eyebrow.textContent = activeLabel ? `Preferences · ${activeLabel}` : 'Preferences';
  clearTimeout(settingsNavCloseTimer);
  if (opts && opts.delayClose) {
    // Let the Liquid Glass pill land & settle before sliding the drawer closed
    settingsNavCloseTimer = setTimeout(() => setSettingsNavOpen(false), 240);
  } else if (!(opts && opts.keepOpen)) {
    setSettingsNavOpen(false);
  }
  if (typeof window.BCA_SYNC_THEME_UI === 'function') window.BCA_SYNC_THEME_UI();
}
window.BCA_SCROLL_SETTINGS = scrollSettingsTo;

function toggleAlert(key, enabled) {
  if (key !== 'sound' && key !== 'desktop') return;
  state.alerts[key] = !!enabled;
  persist();

  if (key === 'desktop' && enabled) {
    if (!('Notification' in window)) {
      state.alerts.desktop = false;
      persist();
      if (dom.settingsDialog.open) renderSettings();
      showToast('Desktop notifications are not supported in this browser.', 'error');
      return;
    }
    if (Notification.permission === 'denied') {
      state.alerts.desktop = false;
      persist();
      if (dom.settingsDialog.open) renderSettings();
      showToast('Notifications are blocked in the browser settings.', 'error');
      return;
    }
    if (Notification.permission === 'default') {
      requestNotificationPermission();
      return;
    }
  }

  if (dom.settingsDialog.open) renderSettings();
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    state.alerts.desktop = false;
    persist();
    if (dom.settingsDialog.open) renderSettings();
    showToast('Desktop notifications are not supported in this browser.', 'error');
    return;
  }

  try {
    const permission = window.BCA_NOTIFY ? await window.BCA_NOTIFY.requestPermission() : await Notification.requestPermission();
    state.alerts.desktop = permission === 'granted';
    persist();
    if (window.BCA_NOTIFY && permission === 'granted') {
      window.BCA_NOTIFY.setPrefs({ desktop: true, bells: true, calendar: true, bus: true, faculty: true });
    }
    if (dom.settingsDialog.open) renderSettings();
    if (permission === 'granted') {
      showToast('Notifications enabled. Calendar, bus, and bell alerts are on.', 'success');
      if (window.BCA_NOTIFY) {
        window.BCA_NOTIFY.push({
          id: `system:welcome:${getDateKey(new Date())}`,
          category: 'system',
          title: 'Notifications are on',
          body: 'Chrono will alert you about calendar events, starred buses, and the bell.',
          route: 'today'
        }, { desktop: false });
      }
    } else if (permission === 'denied') showToast('Notifications were blocked in the browser.', 'error');
    else showToast('Notification permission was not granted.', 'info');
    renderNotificationChrome();
  } catch (error) {
    console.warn(error);
    showToast('The browser could not request notification permission.', 'error');
  }
}

async function clearTimetable() {
  const ok = await askConfirm({
    eyebrow: 'Clear timetable',
    title: 'Remove every class?',
    message: 'The full week and saved import text will be cleared. Course colors, theme, and alert settings stay. This cannot be undone.',
    confirmLabel: 'Clear timetable',
    danger: true
  });
  if (!ok) return;

  state.schedule = createEmptySchedule();
  state.rawInput = '';
  state.importDraft = '';
  state.importPreview = null;
  state.importDirty = false;
  state.lastImportAt = null;
  state.alertedPeriods.clear();
  state.timerModel = getTimerModel(new Date());
  persist();
  renderAll();
  if (dom.settingsDialog.open) renderSettings();
  showToast('Timetable cleared.', 'info');
}

/* --------------------------------------------------------------------------
   Optional Firebase cloud sync
   -------------------------------------------------------------------------- */

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      if (existing.dataset.failed === 'true') {
        existing.remove();
        loadScriptOnce(src).then(resolve, reject);
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => {
      script.dataset.failed = 'true';
      reject(new Error(`Could not load ${src}`));
    }, { once: true });
    document.head.appendChild(script);
  });
}

async function loadFirebase() {
  if (state.firebase) return state.firebase;
  if (state.cloud.firebasePromise) return state.cloud.firebasePromise;

  state.cloud.loading = true;
  state.cloud.error = null;
  renderSyncStatus();
  if (dom.authDialog.open) renderAuthBody();
  if (dom.settingsDialog.open) renderSettings();

  state.cloud.firebasePromise = (async () => {
    try {
      if (!(window.firebase && window.firebase.auth && window.firebase.firestore)) {
        const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
        await loadScriptOnce(`${base}firebase-app-compat.js`);
        await loadScriptOnce(`${base}firebase-auth-compat.js`);
        await loadScriptOnce(`${base}firebase-firestore-compat.js`);
      }

      if (!window.firebase || !window.firebase.initializeApp) {
        throw new Error('Firebase did not initialize');
      }

      const app = (window.firebase.apps && window.firebase.apps.length)
        ? window.firebase.app()
        : window.firebase.initializeApp(FIREBASE_CONFIG);
      const auth = window.firebase.auth(app);
      const db = window.firebase.firestore(app);

      state.firebase = { app, auth, db };
      state.cloud.initialized = true;

      if (!state.cloud.listenerAttached) {
        auth.onAuthStateChanged(user => {
          handleAuthState(user).catch(error => console.warn('Auth state handling failed', error));
        });
        state.cloud.listenerAttached = true;
      }

      state.cloud.loading = false;
      if (dom.authDialog.open) renderAuthBody();
      if (dom.settingsDialog.open) renderSettings();
      return state.firebase;
    } catch (error) {
      console.warn('Firebase failed to load', error);
      state.cloud.loading = false;
      state.cloud.status = 'error';
      state.cloud.error = 'Cloud sync could not load. Check your connection and try again.';
      state.cloud.firebasePromise = null;
      renderSyncStatus();
      if (dom.authDialog.open) renderAuthBody();
      if (dom.settingsDialog.open) renderSettings();
      throw error;
    }
  })();

  return state.cloud.firebasePromise;
}

async function handleAuthState(user) {
  state.cloud.authResolved = true;
  state.cloud.user = user || null;

  if (!user) {
    state.cloud.status = 'local';
    state.cloud.lastSync = null;
    state.cloud.error = null;
    state.cloud.calendarUser = null;
    state.cloud.calendarToken = null;
    state.cloud.calendarError = null;
    state.cloud.youtubeToken = null;
    state.cloud.youtubeError = null;
    try {
      localStorage.removeItem(CLOUD_EMAIL_KEY);
      localStorage.removeItem('bca_chrono_auth_known_v1');
    } catch (error) { /* storage can be unavailable */ }
    delete document.documentElement.dataset.authHint;
    renderSyncStatus();
    renderGate();
    if (dom.authDialog.open) renderAuthBody();
    if (dom.settingsDialog.open) renderSettings();
    return;
  }

  try {
    localStorage.setItem(CLOUD_EMAIL_KEY, user.email || '');
    if (isDeviceVerified()) {
      localStorage.setItem('bca_chrono_auth_known_v1', '1');
      document.documentElement.dataset.authHint = 'in';
    }
  } catch (error) { /* storage can be unavailable */ }
  state.cloud.status = 'syncing';
  state.cloud.error = null;
  renderSyncStatus();
  renderGate();
  if (dom.authDialog.open) renderAuthBody();
  if (dom.settingsDialog.open) renderSettings();
  await loadCloudSchedule(user);
}

async function loadCloudSchedule(user) {
  if (!state.firebase) return;

  try {
    const ref = state.firebase.db.collection('schedules').doc(user.uid);
    const doc = await ref.get();
    const cloudData = doc.exists ? doc.data() : null;
    const cloudSchedule = cloudData ? normalizeSchedule(cloudData.schedule) : null;
    const cloudPlanner = cloudData ? sanitizePlanner(cloudData.planner) : [];
    const cloudHasSchedule = cloudSchedule ? summarizeSchedule(cloudSchedule).classes > 0 : false;
    const localHasSchedule = hasAnyClasses();

    if (cloudHasSchedule && localHasSchedule) {
      const same = JSON.stringify(cloudSchedule) === JSON.stringify(state.schedule)
        && (cloudData.bellMode === 'half' ? 'half' : 'full') === state.bellMode
        && JSON.stringify(cloudPlanner) === JSON.stringify(state.planner);
      if (!same) {
        const cloudUpdated = Number(cloudData.updatedAt) || 0;
        const localUpdated = Number(state.savedAt) || 0;
        if (localUpdated && cloudUpdated > localUpdated) {
          applyCloudData(cloudData, 'Cloud timetable loaded.');
          state.cloud.status = 'synced';
          state.cloud.lastSync = Date.now();
        } else {
          await saveToCloud(false);
        }
        renderSyncStatus();
        if (dom.settingsDialog.open) renderSettings();
        return;
      }
    }

    if (cloudHasSchedule && !localHasSchedule) {
      applyCloudData(cloudData, 'Cloud timetable loaded.');
      state.cloud.status = 'synced';
      state.cloud.lastSync = Date.now();
    } else if (!cloudHasSchedule) {
      await saveToCloud(false);
    } else {
      state.cloud.status = 'synced';
      state.cloud.lastSync = Date.now();
    }

    renderSyncStatus();
    if (dom.settingsDialog.open) renderSettings();
  } catch (error) {
    console.warn('Cloud schedule load failed', error);
    state.cloud.status = 'error';
    state.cloud.error = 'The cloud timetable could not be read. Your local copy is safe.';
    renderSyncStatus();
    if (dom.settingsDialog.open) renderSettings();
  }
}

function applyCloudData(data, message) {
  state.cloud.applying = true;
  state.schedule = normalizeSchedule(data.schedule);
  state.colors = sanitizeColors(data.colors);
  state.planner = sanitizePlanner(data.planner);
  const cloudCalendars = Array.isArray(data.calendars) ? sanitizeCalendars(data.calendars) : null;
  if (cloudCalendars) {
    const cached = new Map(state.calendars.map(calendar => [calendar.id, calendar]));
    state.calendars = cloudCalendars.map(calendar => {
      const local = cached.get(calendar.id);
      return local
        ? { ...calendar, events: local.events || [], lastSync: local.lastSync || 0 }
        : calendar;
    });
  }
  state.ai = restoreAiFromCloud(data.ai);
  state.bellMode = data.bellMode === 'half' ? 'half' : 'full';
  state.theme = ['light', 'dark', 'system'].includes(data.theme) ? data.theme : 'system';
  state.accent = COLOR_SWATCHES.some(s => s.id === data.accent) ? data.accent : 'green';
  state.accentChosen = data.accentChosen === true;
  if (SPECIAL_THEMES.some(t => t.id === data.specialTheme)) state.specialTheme = data.specialTheme;
  // Same one-time migration as local storage: old cloud copies default to Slate grey.
  if (!state.accentChosen && state.accent === 'slate') state.accent = 'green';
  state.cloud.youtubeToken = data.youtubeToken || null;
  state.timerModel = getTimerModel(new Date());
  state.savedAt = Number(data.updatedAt) || Date.now();
  persist();
  state.cloud.applying = false;
  renderAll();
  if (dom.settingsDialog.open) renderSettings();
  if (message) showToast(message, 'success');
}

async function saveToCloud(manual) {
  if (!state.cloud.user || !state.firebase) {
    if (manual) openAuthDialog();
    return;
  }

  if (state.cloud.syncTimer) {
    clearTimeout(state.cloud.syncTimer);
    state.cloud.syncTimer = null;
  }

  state.cloud.status = 'syncing';
  state.cloud.error = null;
  renderSyncStatus();
  if (dom.settingsDialog.open) renderSettings();

  try {
    const payload = stripUndefined({
      schedule: state.schedule,
      colors: state.colors,
      planner: state.planner,
      calendars: calendarSubscriptionsForCloud(),
      ai: sanitizeAiForCloud(state.ai),
      bellMode: state.bellMode,
      theme: state.theme,
      accent: state.accent,
      accentChosen: !!state.accentChosen,
      youtubeToken: state.cloud.youtubeToken,
      updatedAt: Date.now(),
      version: 2
    });
    await state.firebase.db.collection('schedules').doc(state.cloud.user.uid).set(payload);
    state.cloud.status = 'synced';
    state.cloud.lastSync = Date.now();
    if (manual) showToast('Timetable synced to the cloud.', 'success');
  } catch (error) {
    console.warn('Cloud save failed', error);
    state.cloud.status = 'error';
    state.cloud.error = friendlyCloudError(error);
    if (manual) showToast(friendlyCloudError(error), 'error');
  }

  renderSyncStatus();
  if (dom.settingsDialog.open) renderSettings();
}

function scheduleCloudSave() {
  if (!state.cloud.user || !state.firebase || state.cloud.applying) return;
  if (state.cloud.syncTimer) clearTimeout(state.cloud.syncTimer);
  state.cloud.syncTimer = setTimeout(() => {
    state.cloud.syncTimer = null;
    saveToCloud(false);
  }, 30000);
}

function flushCloudSave() {
  if (!state.cloud.syncTimer) return;
  clearTimeout(state.cloud.syncTimer);
  state.cloud.syncTimer = null;
  saveToCloud(false);
}

function openAuthDialog() {
  if (!dom.authDialog) return;
  if (!dom.authDialog.open) dom.authDialog.showModal();
  renderAuthBody();
  if (!state.firebase && !state.cloud.firebasePromise) {
    loadFirebase().catch(() => { });
  }
}

function renderAuthBody() {
  if (!dom.authBody) return;

  if (state.cloud.loading) {
    dom.authBody.innerHTML = `<div class="empty-inline"><span class="boot-spinner" style="display:inline-block;margin-right:6px;vertical-align:-2px;"></span> Connecting to Firebase...</div>`;
    return;
  }

  if (state.cloud.user) {
    const email = state.cloud.user.email || 'Signed in';
    const initial = email.charAt(0).toUpperCase();
    const status = state.cloud.status === 'syncing'
      ? 'Syncing changes...'
      : state.cloud.status === 'error'
        ? 'The last sync did not finish.'
        : state.cloud.lastSync
          ? `Last synced ${formatRelativeTime(state.cloud.lastSync)}.`
          : 'Signed in. Changes sync automatically.';
    dom.authBody.innerHTML = `
      <div class="auth-user">
        <span class="auth-avatar">${escapeHtml(initial)}</span>
        <div class="auth-user-copy">
          <div class="auth-user-email">${escapeHtml(email)}</div>
          <div class="auth-user-status">${escapeHtml(status)}</div>
        </div>
      </div>
      ${state.cloud.error ? `<div class="auth-error">${escapeHtml(state.cloud.error)}</div>` : ''}
      <div class="cloud-actions">
        <button class="btn btn-primary" type="button" data-action="sync-now">${icon('sync')} Sync now</button>
        <button class="btn btn-ghost" type="button" data-action="sign-out">${icon('log-out')} Sign out</button>
      </div>
      <p class="auth-note">Signing out never removes the timetable from this device. The cloud copy stays in Firebase until you replace it.</p>
    `;
    return;
  }

  const mode = state.authMode === 'signup' ? 'signup' : 'signin';
  let savedEmail = '';
  try { savedEmail = localStorage.getItem(CLOUD_EMAIL_KEY) || ''; } catch (error) { savedEmail = ''; }

  dom.authBody.innerHTML = `
    <div class="auth-tabs" role="tablist" aria-label="Cloud account">
      <button class="auth-tab${mode === 'signin' ? ' is-active' : ''}" type="button" data-action="auth-tab" data-auth-mode="signin" role="tab" aria-selected="${mode === 'signin'}">Sign in</button>
      <button class="auth-tab${mode === 'signup' ? ' is-active' : ''}" type="button" data-action="auth-tab" data-auth-mode="signup" role="tab" aria-selected="${mode === 'signup'}">Create account</button>
    </div>
    ${state.cloud.error ? `<div class="auth-error">${escapeHtml(state.cloud.error)}</div>` : ''}
    <form id="auth-form" novalidate>
      <div class="field">
        <label for="auth-email">Email</label>
        <input class="input" id="auth-email" name="email" type="email" autocomplete="email" value="${escapeAttr(savedEmail)}" placeholder="you@example.com">
      </div>
      <div class="field">
        <label for="auth-password">Password</label>
        <input class="input" id="auth-password" name="password" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" placeholder="At least 6 characters">
      </div>
      <button class="btn btn-primary" type="submit" style="width:100%;">${mode === 'signup' ? 'Create account' : 'Sign in'}</button>
    </form>
    <div class="auth-divider">or</div>
    <button class="btn btn-outline" type="button" data-action="auth-google" style="width:100%;">${icon('globe')} Continue with Google</button>
    <p class="auth-note">Cloud sync is optional. The account stores only the timetable, planner, course colors, and bell mode. Your local copy keeps working without it.</p>
  `;
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const form = event.target;
  if (!form || form.id !== 'auth-form') return;

  const emailInput = form.querySelector('#auth-email');
  const passwordInput = form.querySelector('#auth-password');
  const email = emailInput ? emailInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';

  if (!email || !password) {
    state.cloud.error = 'Enter both an email address and a password.';
    renderAuthBody();
    return;
  }

  try {
    const firebaseApi = await loadFirebase();
    state.cloud.loading = true;
    state.cloud.error = null;
    renderAuthBody();

    if (state.authMode === 'signup') {
      await firebaseApi.auth.createUserWithEmailAndPassword(email, password);
    } else {
      await firebaseApi.auth.signInWithEmailAndPassword(email, password);
    }
  } catch (error) {
    console.warn('Cloud sign-in failed', error);
    state.cloud.error = friendlyAuthError(error);
  } finally {
    state.cloud.loading = false;
    if (dom.authDialog.open) renderAuthBody();
  }
}

function friendlyAuthError(error) {
  const code = String(error && error.code ? error.code : '');
  if (code.includes('email-already-in-use')) return 'An account already exists for that email. Try signing in.';
  if (code.includes('invalid-email')) return 'That email address is not valid.';
  if (code.includes('weak-password')) return 'Use a password with at least 6 characters.';
  if (code.includes('user-not-found') || code.includes('wrong-password') || code.includes('invalid-credential')) return 'Email or password did not match.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a moment and try again.';
  if (code.includes('network-request-failed')) return 'The network request failed. Check your connection.';
  if (code.includes('popup-closed-by-user')) return 'The Google sign-in window was closed.';
  if (code.includes('operation-not-allowed')) return 'This sign-in method is not enabled in Firebase.';
  return 'Cloud sign-in failed. Try again.';
}

async function signInWithGoogle() {
  state.cloud.error = null;
  state.cloud.loading = true;
  renderAuthBody();

  try {
    const firebaseApi = await loadFirebase();
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
    provider.addScope('https://www.googleapis.com/auth/youtube');
    provider.addScope('https://www.googleapis.com/auth/youtube.force-ssl');
    provider.setCustomParameters({ prompt: 'consent' });
    await firebaseApi.auth.signInWithPopup(provider);
  } catch (error) {
    console.warn('Google sign-in failed', error);
    state.cloud.error = friendlyAuthError(error);
  } finally {
    state.cloud.loading = false;
    if (dom.authDialog.open) renderAuthBody();
  }
}

async function signOutCloud() {
  if (!state.firebase) return;
  try {
    await state.firebase.auth.signOut();
  } catch (error) {
    console.warn('Sign out failed', error);
    showToast('Could not sign out. Try again.', 'error');
    return;
  }
  state.cloud.user = null;
  state.cloud.status = 'local';
  state.cloud.lastSync = null;
  state.cloud.error = null;
  state.cloud.calendarUser = null;
  state.cloud.calendarToken = null;
  state.cloud.calendarError = null;
  state.cloud.youtubeToken = null;
  state.cloud.youtubeError = null;
  try { localStorage.removeItem(CLOUD_EMAIL_KEY); } catch (error) { /* storage can be unavailable */ }
  renderSyncStatus();
  renderGate();
  if (dom.authDialog.open) renderAuthBody();
  if (dom.settingsDialog.open) renderSettings();
  showToast('Signed out. The timetable stays on this device.', 'info');
}

function renderSyncChoice() {
  if (!dom.syncChoiceMessage) return;
  dom.syncChoiceMessage.textContent = 'This account already has a timetable. Choose which copy should stay. The copy you do not choose will be overwritten on the next sync.';
}

function useCloudCopy() {
  if (!state.syncChoice) return;
  const data = state.syncChoice.cloudData;
  state.syncChoice = null;
  if (dom.syncChoiceDialog.open) dom.syncChoiceDialog.close();
  applyCloudData(data, 'Cloud timetable loaded.');
  state.cloud.status = 'synced';
  state.cloud.lastSync = Date.now();
  renderSyncStatus();
  if (dom.settingsDialog.open) renderSettings();
}

function keepLocalCopy() {
  if (!state.syncChoice) return;
  state.syncChoice = null;
  if (dom.syncChoiceDialog.open) dom.syncChoiceDialog.close();
  state.cloud.status = 'syncing';
  renderSyncStatus();
  saveToCloud(true);
}

function closeSyncChoice() {
  state.syncChoice = null;
  if (dom.syncChoiceDialog.open) dom.syncChoiceDialog.close();
  state.cloud.status = 'paused';
  renderSyncStatus();
  if (dom.settingsDialog.open) renderSettings();
  showToast('Cloud sync paused. Choose Sync now when you are ready.', 'info');
}

/* --------------------------------------------------------------------------
   Confirmation dialog
   -------------------------------------------------------------------------- */

function askConfirm(options) {
  return new Promise(resolve => {
    state.confirmResolver = resolve;
    if (dom.confirmEyebrow) dom.confirmEyebrow.textContent = options.eyebrow || 'Please confirm';
    if (dom.confirmTitle) dom.confirmTitle.textContent = options.title || 'Confirm';
    if (dom.confirmMessage) dom.confirmMessage.textContent = options.message || '';
    if (dom.confirmOk) {
      dom.confirmOk.textContent = options.confirmLabel || 'Confirm';
      dom.confirmOk.className = options.danger ? 'btn btn-danger' : 'btn btn-primary';
    }
    if (!dom.confirmDialog.open) dom.confirmDialog.showModal();
    requestAnimationFrame(() => { if (dom.confirmOk) dom.confirmOk.focus(); });
  });
}

function resolveConfirm(value) {
  const resolve = state.confirmResolver;
  state.confirmResolver = null;
  if (dom.confirmDialog.open) dom.confirmDialog.close();
  if (resolve) resolve(value);
}

/* --------------------------------------------------------------------------
   Print
   -------------------------------------------------------------------------- */

function renderPrintSheet() {
  if (!dom.printRoot) return;
  const dates = getDisplayedWeekDates();
  const dateKeys = dates.map(getDateKey);
  const baseBell = BELL_SCHEDULE[state.bellMode];
  const summary = summarizeSchedule(state.schedule);
  const dense = summary.classes > 34;
  const halfDays = dates.filter((date, index) => getDateImpact(dateKeys[index]).halfDay).length;
  const noSchoolDays = dates.filter((date, index) => getDateImpact(dateKeys[index]).noSchool).length;
  const printedSummary = (() => {
    let classes = 0;
    const courses = new Set();
    APP_DAYS.forEach((day, index) => {
      if (getDateImpact(dateKeys[index]).noSchool) return;
      APP_PERIODS.forEach(period => {
        const list = (state.schedule[period] && state.schedule[period][day]) || [];
        classes += list.length;
        list.forEach(cls => {
          if (cls.title) courses.add(cls.title);
        });
      });
    });
    return { classes, courses: courses.size };
  })();
  const printBellLabel = noSchoolDays || halfDays
    ? [state.bellMode === 'half' ? 'Half day' : 'Full day', halfDays ? `${halfDays} half ${halfDays === 1 ? 'day' : 'days'}` : '', noSchoolDays ? `${noSchoolDays} no school` : ''].filter(Boolean).join(' / ')
    : bellModeLabel();

  const dayHeads = APP_DAYS.map((day, index) => {
    const dateKey = dateKeys[index];
    const impact = getDateImpact(dateKey);
    const note = impact.noSchool ? 'No school' : impact.halfDay ? 'Half day' : '';
    return `
      <th class="print-day${impact.noSchool ? ' print-day-off' : ''}${impact.halfDay ? ' print-day-half' : ''}">
        ${day}
        <br>
        <span style="font-weight:400;letter-spacing:0;text-transform:none;font-size:5.4pt;">${formatMonthDay(dates[index])}</span>
        ${note ? `<br><span class="print-day-note">${note}</span>` : ''}
      </th>
    `;
  }).join('');

  const rows = APP_PERIODS.map(period => {
    const [start, end] = baseBell[period];
    const cells = APP_DAYS.map((day, index) => {
      const dateKey = dateKeys[index];
      const impact = getDateImpact(dateKey);
      if (impact.noSchool) {
        return `<td class="print-off">${period === '1' ? '<div class="print-empty print-off-mark">No school</div>' : ''}</td>`;
      }
      const bell = getBellForDate(dateKey);
      const [cellStart, cellEnd] = bell[period];
      const classes = (state.schedule[period] && state.schedule[period][day]) || [];
      const content = classes.length
        ? classes.map(cls => `
            <div class="print-class">
              <div class="print-class-title">${escapeHtml(cls.title)}</div>
              ${(cls.room || cls.teacher) ? `<div class="print-class-meta">${[cls.room, cls.teacher].filter(Boolean).map(escapeHtml).join(' / ')}</div>` : ''}
            </div>
          `).join('')
        : '<div class="print-empty">Open</div>';
      return `<td class="${impact.halfDay ? 'print-half-day' : ''}">${impact.halfDay ? `<div class="print-cell-time">${formatTime(cellStart)} - ${formatTime(cellEnd)}</div>` : ''}${content}</td>`;
    }).join('');

    return `
      <tr>
        <td class="print-period">
          <div class="print-period-id">${period === 'HR' ? 'HR' : `P${period}`}</div>
          <div class="print-period-time">${formatTime(start)}<br>${formatTime(end)}</div>
        </td>
        ${cells}
      </tr>
    `;
  }).join('');

  dom.printRoot.innerHTML = `
    <div class="print-sheet${dense ? ' print-dense' : ''}">
      <div class="print-head">
        <div>
          <div class="print-title">BCA Chrono / Weekly timetable</div>
          <div class="print-sub">Bergen County Academies / Hackensack, NJ</div>
        </div>
        <div class="print-meta">
          <strong>${printBellLabel}</strong><br>
          ${formatWeekRange(dates)}<br>
          Printed ${formatMonthDay(state.now)}
        </div>
      </div>
      <table class="print-table">
        <thead>
          <tr>
            <th class="print-corner">Period</th>
            ${dayHeads}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-foot">
        <span>${printedSummary.classes}${printedSummary.classes !== summary.classes ? ` of ${summary.classes}` : ''} ${summary.classes === 1 ? 'class' : 'classes'} / ${printedSummary.courses} ${printedSummary.courses === 1 ? 'course' : 'courses'}</span>
        <span>BCA Chrono</span>
      </div>
    </div>
  `;
}

function printSchedule() {
  renderPrintSheet();
  setTimeout(() => window.print(), 30);
}

/* --------------------------------------------------------------------------
   Live data
   -------------------------------------------------------------------------- */

async function loadWeather() {
  if (state.weatherLoading) return;
  state.weatherLoading = true;
  state.weatherError = null;
  if (state.route === 'today') renderCurrentView();

  try {
    const result = await fetchWeather();
    state.weather = result.data;
    state.weatherFetchedAt = result.fetchedAt;
    state.weatherError = null;
    writeCache(WEATHER_CACHE_KEY, result.data, result.fetchedAt);
  } catch (error) {
    console.warn('Weather load failed', error);
    state.weatherError = state.weather
      ? 'Live weather is unavailable. Showing the last saved reading.'
      : 'Weather could not be loaded. Check your connection and try again.';
  } finally {
    state.weatherLoading = false;
    if (state.route === 'today') renderCurrentView();
  }
}

async function loadAbsences() {
  if (state.absencesLoading) return;
  const startedAt = Date.now();
  state.absencesLoading = true;
  state.absencesError = null;
  if (state.route === 'today' || state.route === 'week' || state.route === 'faculty') renderCurrentView();

  try {
    const result = await fetchAbsences();
    if (state.absencesFetchedAt && state.absencesFetchedAt > startedAt) {
      return;
    }
    state.absences = result.absences;
    state.absencesDocDate = result.date || null;
    state.absencesSyncStatus = result.syncStatus || null;
    state.absencesFetchedAt = result.fetchedAt;
    state.absencesError = null;
    state.absencesSource = 'sheet';
    writeCache(ABSENCES_CACHE_KEY, {
      absences: result.absences,
      date: result.date || null,
      syncStatus: result.syncStatus || null
    }, result.fetchedAt);
  } catch (error) {
    console.warn('Absences load failed', error);
    state.absencesError = state.absences.length || state.absencesFetchedAt
      ? 'The faculty feed could not be reached. Showing the last saved roster.'
      : 'The faculty feed could not be reached. Check your connection and try again.';
  } finally {
    state.absencesLoading = false;
    if (state.route === 'today' || state.route === 'week' || state.route === 'faculty') renderCurrentView();
  }
}

/* --------------------------------------------------------------------------
   Toasts
   -------------------------------------------------------------------------- */

function showToast(message, type) {
  if (!dom.toastRegion) return;
  while (dom.toastRegion.children.length >= 4) {
    dom.toastRegion.firstElementChild.remove();
  }
  const toast = document.createElement('div');
  toast.className = `toast${type === 'error' ? ' is-error' : type === 'success' ? ' is-success' : ''}`;
  toast.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'success' ? 'check' : 'info')}<span>${escapeHtml(message)}</span>`;
  dom.toastRegion.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 220);
  }, 4200);
}

/* --------------------------------------------------------------------------
   Notification center
   -------------------------------------------------------------------------- */

const BUS_POSITIONS_KEY = 'bca_chrono_bus_positions_v1';
const BUS_HISTORY_SEEN_KEY = 'bca_chrono_bus_history_seen_v1';
const FACULTY_NOTIFIED_KEY = 'bca_chrono_faculty_notified_v1';

let notificationFilter = 'all';
let notificationScanAt = 0;
let starredBusWatchTimer = null;

function notificationPrefs() {
  return window.BCA_NOTIFY ? window.BCA_NOTIFY.getPrefs() : {};
}

function renderNotificationChrome() {
  if (dom.topbarBellLabel) dom.topbarBellLabel.textContent = bellModeLabel();
  if (dom.topbarAvatarInitial) {
    const email = state.cloud.user && state.cloud.user.email ? state.cloud.user.email : '';
    dom.topbarAvatarInitial.textContent = email ? email.charAt(0).toUpperCase() : '?';
  }
  if (window.BCA_NOTIFY) {
    const unread = window.BCA_NOTIFY.unreadCount();
    if (dom.notificationUnread) {
      dom.notificationUnread.hidden = unread === 0;
      dom.notificationUnread.textContent = unread > 9 ? '9+' : String(unread);
    }
    const bell = document.querySelector('.topbar-bell');
    if (bell) bell.classList.toggle('has-unread', unread > 0);
  }
  if (window.BCA_PWA) window.BCA_PWA.syncButtons();
}

function openNotifications() {
  renderNotifications();
  if (dom.notificationDialog && !dom.notificationDialog.open) dom.notificationDialog.showModal();
  if (window.BCA_NOTIFY) {
    window.BCA_NOTIFY.markAllRead();
    renderNotificationChrome();
  }
}

function closeNotifications() {
  if (dom.notificationDialog && dom.notificationDialog.open) dom.notificationDialog.close();
}

function renderNotifications() {
  if (!dom.notificationList || !window.BCA_NOTIFY) return;
  const items = window.BCA_NOTIFY.list();
  const meta = window.BCA_NOTIFY.CATEGORY_META;
  const counts = { all: items.length };
  items.forEach(item => { counts[item.category] = (counts[item.category] || 0) + 1; });
  const filters = [
    ['all', 'All'],
    ['calendar', 'Calendar'],
    ['bus', 'Buses'],
    ['bell', 'Bells'],
    ['faculty', 'Faculty']
  ];
  if (dom.notificationFilters) {
    dom.notificationFilters.innerHTML = filters.map(([id, label]) => `
      <button class="filter-chip${notificationFilter === id ? ' is-active' : ''}" type="button" data-action="filter-notifications" data-filter="${id}" aria-pressed="${notificationFilter === id}">
        ${label}${counts[id] ? `<span class="filter-count">${counts[id]}</span>` : ''}
      </button>
    `).join('');
  }

  const visible = notificationFilter === 'all' ? items : items.filter(item => item.category === notificationFilter);
  if (!visible.length) {
    dom.notificationList.innerHTML = `
      <div class="empty-state notification-empty">
        <span class="empty-icon">${icon('bell', 'icon icon-lg')}</span>
        <div class="empty-title">${items.length ? 'Nothing in this filter.' : 'Quiet for now.'}</div>
        <p class="empty-copy">${items.length ? 'Choose All to see the rest of your activity.' : 'Calendar reminders, starred bus updates, and bell warnings will appear here. Enable notifications in Settings to also get desktop alerts.'}</p>
        <div class="empty-actions">
          <button class="btn btn-outline btn-sm" type="button" data-action="open-settings" data-settings-target="notifications">${icon('bell')} Notification settings</button>
        </div>
      </div>
    `;
    return;
  }

  dom.notificationList.innerHTML = `<div class="notification-list">${visible.map(item => {
    const category = meta[item.category] || meta.system;
    return `
      <button class="notification-row" type="button" data-action="open-notification" data-route="${escapeAttr(item.route || '')}" data-notification-id="${escapeAttr(item.id)}">
        <span class="notification-icon notification-icon-${escapeAttr(category.tone)}">${icon(category.icon)}</span>
        <span class="notification-copy">
          <span class="notification-meta"><span>${escapeHtml(category.label)}</span><span>${escapeHtml(window.BCA_NOTIFY.formatRelative(item.at))}</span></span>
          <strong>${escapeHtml(item.title)}</strong>
          ${item.body ? `<small>${escapeHtml(item.body)}</small>` : ''}
        </span>
        <svg class="icon notification-chevron" aria-hidden="true"><use href="#i-chevron-right"></use></svg>
      </button>
    `;
  }).join('')}</div>`;
}

function openNotification(route, id) {
  if (id && window.BCA_NOTIFY) window.BCA_NOTIFY.markReadAt(Date.now());
  closeNotifications();
  if (route) navigate(route);
}

function scanCalendarNotifications() {
  if (!window.BCA_NOTIFY || notificationPrefs().calendar === false) return;
  const now = Date.now();
  const todayKey = getDateKey(new Date(now));
  const tomorrow = new Date(now + 86400000);
  const tomorrowKey = getDateKey(tomorrow);
  const events = getCalendarEventsBetween(todayKey, tomorrowKey)
    .filter(event => event.end > now && event.start < now + 36 * 60 * 60 * 1000)
    .slice(0, 8);

  events.forEach(event => {
    const eventDay = getDateKey(new Date(event.start));
    const label = eventDay === todayKey ? 'Today' : eventDay === tomorrowKey ? 'Tomorrow' : '';
    if (!label) return;
    const time = formatCalendarEventTime(event);
    const id = `cal:${event.calendarId || 'calendar'}:${event.uid || event.summary}:${event.start}`;
    window.BCA_NOTIFY.push({
      id,
      category: 'calendar',
      title: event.summary,
      body: `${label} / ${time}${event.location ? ` / ${event.location}` : ''}`,
      route: eventDay === todayKey ? 'today' : 'month',
      at: Math.min(now, event.start - 1000)
    });
  });
}

function scanFacultyNotifications() {
  if (!window.BCA_NOTIFY || notificationPrefs().faculty === false) return;
  const todayKey = getDateKey(new Date());
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(FACULTY_NOTIFIED_KEY) || '{}') || {}; } catch (error) { saved = {}; }
  if (saved.date !== todayKey) saved = { date: todayKey, ids: [] };
  const seen = new Set(Array.isArray(saved.ids) ? saved.ids : []);
  const affecting = absencesAffectingSchedule(state.absences, state.schedule, state.today).slice(0, 4);
  let changed = false;

  affecting.forEach(absence => {
    if (seen.has(absence.id)) return;
    seen.add(absence.id);
    changed = true;
    const periods = Array.isArray(absence.periods) && absence.periods.length
      ? absence.periods.join(', ')
      : (absence.type === 'full' ? 'all day' : 'part of the day');
    window.BCA_NOTIFY.push({
      id: `faculty:${todayKey}:${absence.id}`,
      category: 'faculty',
      title: `${absence.teacher} is out`,
      body: `Affects your schedule / ${periods}`,
      route: 'faculty'
    });
  });

  if (changed) {
    try { localStorage.setItem(FACULTY_NOTIFIED_KEY, JSON.stringify({ date: todayKey, ids: Array.from(seen) })); } catch (error) { /* storage unavailable */ }
  }
}

function scanStarredBusNotifications(buses) {
  if (!window.BCA_NOTIFY || !window.BCA_MYBCA) return;
  const starred = window.BCA_MYBCA.getStarredBuses();
  if (!starred.length) return;
  let previous = {};
  try { previous = JSON.parse(localStorage.getItem(BUS_POSITIONS_KEY) || '{}') || {}; } catch (error) { previous = {}; }
  const next = {};
  const now = Date.now();

  starred.forEach(name => {
    const item = (buses || []).find(bus => bus.name === name);
    const position = item ? String(item.position || '').trim() : '';
    const before = Object.prototype.hasOwnProperty.call(previous, name) ? String(previous[name] || '') : null;
    if (position) next[name] = position;

    if (before === null) return; // First observation: remember without alerting.
    if (position && position !== before) {
      window.BCA_NOTIFY.push({
        id: `bus:${name}:${position}:${getDateKey(new Date(now))}`,
        category: 'bus',
        title: before ? `${name} moved to ${position}` : `${name} is at ${position}`,
        body: 'Starred bus / live position update',
        route: 'bus',
        at: now
      });
    } else if (!position && before) {
      window.BCA_NOTIFY.push({
        id: `bus:${name}:left:${getDateKey(new Date(now))}`,
        category: 'bus',
        title: `${name} left ${before}`,
        body: 'Starred bus / no longer at the stop',
        route: 'bus',
        at: now
      });
    }
  });

  try { localStorage.setItem(BUS_POSITIONS_KEY, JSON.stringify(next)); } catch (error) { /* storage unavailable */ }
}

function recordBusHistoryNotifications(name, rows) {
  if (!window.BCA_NOTIFY || !name || !Array.isArray(rows) || !rows.length) return;
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem(BUS_HISTORY_SEEN_KEY) || '{}') || {}; } catch (error) { seen = {}; }
  const latest = rows[0];
  const previous = Number(seen[name] || 0);
  if (latest && latest.at > previous) {
    if (previous) {
      window.BCA_NOTIFY.push({
        id: `bus-history:${name}:${latest.at}`,
        category: 'bus',
        title: `${name} recorded a new arrival`,
        body: `${latest.position} / ${formatBusTimestamp(latest.at)}`,
        route: 'bus',
        at: latest.at
      });
    }
    seen[name] = latest.at;
    try { localStorage.setItem(BUS_HISTORY_SEEN_KEY, JSON.stringify(seen)); } catch (error) { /* storage unavailable */ }
  }
}

function scanNotifications() {
  if (!window.BCA_NOTIFY) return;
  const now = Date.now();
  if (now - notificationScanAt < 45000) return;
  notificationScanAt = now;
  scanCalendarNotifications();
  scanFacultyNotifications();
  renderNotificationChrome();
}

function scheduleStarredBusWatch() {
  if (starredBusWatchTimer) clearTimeout(starredBusWatchTimer);
  starredBusWatchTimer = null;
  if (!window.BCA_MYBCA) return;
  const starred = window.BCA_MYBCA.getStarredBuses();
  if (!starred.length) return;
  const delay = Math.max(120000, Math.min(15 * 60 * 1000, window.BCA_MYBCA.refreshDelay() * 2));
  starredBusWatchTimer = setTimeout(async () => {
    if (document.visibilityState === 'visible' && window.BCA_MYBCA) {
      await loadBusData(true);
    }
    scheduleStarredBusWatch();
  }, delay);
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

function bindEvents() {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('input', handleDocumentInput);
  document.addEventListener('change', handleDocumentChange);
  document.addEventListener('keydown', handleDocumentKeydown);

  if (dom.classForm) {
    dom.classForm.addEventListener('submit', event => {
      event.preventDefault();
      saveClass();
    });
  }

  if (dom.plannerForm) {
    dom.plannerForm.addEventListener('submit', event => {
      event.preventDefault();
      savePlannerItem();
    });
  }

  if (dom.authBody) {
    dom.authBody.addEventListener('submit', handleAuthSubmit);
  }

  if (dom.contactForm) {
    dom.contactForm.addEventListener('submit', handleContactSubmit);
  }

  [dom.settingsDialog, dom.classDialog, dom.plannerDialog, dom.plannerImportDialog, dom.schoologyDialog, dom.authDialog, dom.syncChoiceDialog, dom.confirmDialog, dom.legalDialog, dom.contactDialog, dom.searchDialog].forEach(dialog => {
    if (!dialog) return;
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  });

  if (dom.settingsDialog) {
    dom.settingsDialog.addEventListener('cancel', event => {
      if (dom.settingsDialog.classList.contains('is-nav-open')) {
        event.preventDefault();
        setSettingsNavOpen(false);
      }
    });
    dom.settingsDialog.addEventListener('close', () => {
      setSettingsNavOpen(false);
    });
  }

  if (dom.classDialog) {
    dom.classDialog.addEventListener('close', () => { state.classDialog = null; });
  }

  if (dom.plannerDialog) {
    dom.plannerDialog.addEventListener('close', () => { state.plannerDialog = null; });
  }

  if (dom.plannerImportDialog) {
    dom.plannerImportDialog.addEventListener('close', () => {
      if (dom.plannerImportText) state.plannerImportDraft = dom.plannerImportText.value;
    });
  }

  if (dom.schoologyDialog) {
    dom.schoologyDialog.addEventListener('close', () => {
      if (dom.schoologyText) state.ai.schoology.raw = dom.schoologyText.value;
    });
  }

  if (dom.confirmDialog) {
    dom.confirmDialog.addEventListener('close', () => {
      const resolve = state.confirmResolver;
      state.confirmResolver = null;
      if (resolve) resolve(false);
    });
  }

  if (dom.syncChoiceDialog) {
    dom.syncChoiceDialog.addEventListener('close', () => {
      if (!state.syncChoice) return;
      state.syncChoice = null;
      if (state.cloud.user && state.cloud.status === 'choice') {
        state.cloud.status = 'paused';
        renderSyncStatus();
        if (dom.settingsDialog.open) renderSettings();
      }
    });
  }

  window.addEventListener('beforeprint', renderPrintSheet);
  window.addEventListener('online', () => {
    if (state.weatherError) loadWeather();
    if (state.absencesError) loadAbsences();
    flushCloudSave();
  });
  window.addEventListener('pagehide', flushCloudSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushCloudSave();
  });

  // Browsers only unlock audio after a gesture. Prime the context quietly so
  // the two-minute chime can fire while the tab is in the background.
  const primeAudio = () => {
    if (!state.alerts.sound) return;
    let context;
    try {
      context = ensureAudioContext();
    } catch (error) {
      console.warn(error);
      return;
    }
    if (context && context.state !== 'suspended') {
      document.removeEventListener('pointerdown', primeAudio, true);
      document.removeEventListener('keydown', primeAudio, true);
    }
  };
  document.addEventListener('pointerdown', primeAudio, true);
  document.addEventListener('keydown', primeAudio, true);
}

function handleDocumentClick(event) {
  const origin = event.target instanceof Element ? event.target : null;
  if (!origin) return;

  const settingsNav = origin.closest('[data-scroll-to]');
  if (settingsNav && dom.settingsDialog && dom.settingsDialog.open) {
    const navBar = settingsNav.closest('.settings-nav');
    if (navBar && navBar._lgCtrl && navBar._lgCtrl.pid !== null) return;
    event.preventDefault();
    scrollSettingsTo(settingsNav.dataset.scrollTo, { delayClose: dom.settingsDialog.classList.contains('is-nav-open') });
    return;
  }

  const target = origin.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  switch (action) {
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'set-theme':
      setTheme(target.dataset.theme);
      break;
    case 'set-accent':
      setAccent(target.dataset.accent);
      break;
    case 'open-settings':
      closeNotifications();
      if (dom.moreDialog && dom.moreDialog.open) dom.moreDialog.close();
      openSettings(target.dataset.settingsTarget);
      break;
    case 'close-settings':
      setSettingsNavOpen(false);
      if (dom.settingsDialog.open) dom.settingsDialog.close();
      break;
    case 'toggle-settings-nav':
      toggleSettingsNav();
      break;
    case 'close-settings-nav':
      setSettingsNavOpen(false);
      break;
    case 'open-notifications':
      if (dom.moreDialog && dom.moreDialog.open) dom.moreDialog.close();
      openNotifications();
      break;
    case 'close-notifications':
      closeNotifications();
      break;
    case 'mark-notifications-read':
      if (window.BCA_NOTIFY) window.BCA_NOTIFY.markAllRead();
      renderNotifications();
      renderNotificationChrome();
      break;
    case 'filter-notifications':
      notificationFilter = target.dataset.filter || 'all';
      renderNotifications();
      break;
    case 'open-notification':
      openNotification(target.dataset.route, target.dataset.notificationId);
      break;
    case 'clear-notifications':
      if (window.BCA_NOTIFY && window.confirm('Clear the local notification history? This does not affect your account or schedule.')) {
        window.BCA_NOTIFY.clearAll();
        renderNotifications();
        renderNotificationChrome();
        showToast('Notification history cleared.', 'info');
      }
      break;
    case 'install-app':
      if (window.BCA_PWA) window.BCA_PWA.openInstall();
      break;
    case 'close-install':
      if (dom.installDialog && dom.installDialog.open) dom.installDialog.close();
      break;
    case 'open-more':
      if (dom.moreDialog && !dom.moreDialog.open) dom.moreDialog.showModal();
      break;
    case 'close-more':
      if (dom.moreDialog && dom.moreDialog.open) dom.moreDialog.close();
      break;
    case 'open-setup':
      if (dom.moreDialog && dom.moreDialog.open) dom.moreDialog.close();
      if (window.BCA_SETUP) window.BCA_SETUP.open(state);
      break;
    case 'test-notification':
      if (window.BCA_NOTIFY) {
        window.BCA_NOTIFY.push({
          id: `system:test:${Date.now()}`,
          category: 'system',
          title: 'Chrono notification test',
          body: 'If you can read this, the notification center is working.',
          route: 'today'
        });
        renderNotificationChrome();
        showToast('Test notification added.', 'success');
      }
      break;
    case 'set-bell':
      setBellMode(target.dataset.bell);
      break;
    case 'print':
      printSchedule();
      break;
    case 'refresh-weather':
      loadWeather();
      break;
    case 'refresh-absences':
      loadAbsences();
      break;
    case 'go-import':
      navigate('import');
      break;
    case 'go-week':
      resetWeek();
      navigate('week');
      break;
    case 'go-planner':
      navigate('planner');
      break;
    case 'go-month':
      resetMonth();
      navigate('month');
      break;
    case 'go-faculty':
      navigate('faculty');
      break;
    case 'go-ai':
      navigate('ai');
      break;
    case 'go-today':
      navigate('today');
      break;
    case 'week-prev':
      shiftWeek(-1);
      break;
    case 'week-next':
      shiftWeek(1);
      break;
    case 'week-today':
      resetWeek();
      break;
    case 'month-prev':
      shiftMonth(-1);
      break;
    case 'month-next':
      shiftMonth(1);
      break;
    case 'month-today':
      resetMonth();
      break;
    case 'add-planner':
      openPlannerDialog(null, { date: target.dataset.date });
      break;
    case 'edit-planner':
      openPlannerDialog(target.dataset.id);
      break;
    case 'delete-planner':
      deletePlannerItem();
      break;
    case 'close-planner-dialog':
      if (dom.plannerDialog.open) dom.plannerDialog.close();
      break;
    case 'toggle-planner-done':
      togglePlannerDone(target.dataset.id);
      break;
    case 'filter-planner':
      filterPlanner('kind', target.dataset.kind);
      break;
    case 'filter-planner-course':
      filterPlanner('course', target.dataset.course);
      break;
    case 'filter-planner-month':
      filterPlanner('month', target.dataset.month);
      break;
    case 'toggle-planner-done-filter':
      togglePlannerDoneFilter();
      break;
    case 'open-planner-import':
      openPlannerImport();
      break;
    case 'close-planner-import':
      closePlannerImport();
      break;
    case 'import-planner':
      importPlannerItems();
      break;
    case 'paste-planner-clipboard':
      pastePlannerClipboard();
      break;
    case 'open-schoology':
      openSchoologyImport();
      break;
    case 'close-schoology':
      closeSchoologyImport();
      break;
    case 'convert-schoology':
      convertSchoologyText();
      break;
    case 'import-schoology':
      importSchoologyItems();
      break;
    case 'paste-schoology-clipboard':
      pasteSchoologyClipboard();
      break;
    case 'add-class':
      openClassDialog(target.dataset.day, target.dataset.period, null);
      break;
    case 'edit-class':
      openClassDialog(target.dataset.day, target.dataset.period, Number(target.dataset.index));
      break;
    case 'close-class-dialog':
      if (dom.classDialog.open) dom.classDialog.close();
      break;
    case 'delete-class':
      deleteClass();
      break;
    case 'pick-class-color':
      updatePendingColor(target.dataset.hex);
      break;
    case 'set-course-color':
      setCourseColor(target.dataset.course, target.dataset.hex);
      break;
    case 'reset-colors':
      state.colors = {};
      persist();
      renderCurrentView();
      if (dom.settingsDialog.open) renderSettings();
      showToast('Course colors reset.', 'info');
      break;
    case 'analyze-import':
      analyzeImport();
      break;
    case 'paste-clipboard':
      pasteImport();
      break;
    case 'clear-import-text':
      clearImportText();
      break;
    case 'apply-import':
      applyImport();
      break;
    case 'filter-faculty':
      if (target.dataset.scope) filterFaculty('scope', target.dataset.scope);
      else if (target.dataset.type) filterFaculty('type', target.dataset.type);
      break;
    case 'reset-faculty-filters':
      resetFacultyFilters();
      break;
    case 'clear-timetable':
      clearTimetable();
      break;
    case 'test-chime':
      if (!ensureAudioContext()) {
        showToast('Web Audio is not available in this browser.', 'error');
      } else {
        playChime();
        showToast('Chime test played. If you heard nothing, check your volume.', 'info');
      }
      break;
    case 'request-notifications':
      requestNotificationPermission();
      break;
    case 'save-ai-key':
      saveAiKeyFromSettings();
      break;
    case 'clear-ai-key':
      removeAiKey();
      break;
    case 'test-ai-key':
      testAiConnection(false);
      break;
    case 'toggle-ai-key':
      toggleAiKeyVisibility();
      break;
    case 'ai-tab':
      setAiTab(target.dataset.tab);
      break;
    case 'ai-suggest':
      useAiSuggestion(target.dataset.target, target.dataset.text || '');
      break;
    case 'send-tutor':
      sendTutorMessage();
      break;
    case 'clear-tutor':
      clearTutorChat();
      break;
    case 'send-math':
      sendMathMessage();
      break;
    case 'clear-math':
      clearMathChat();
      break;
    case 'remove-math-image':
      removeAiMathImage();
      break;
    case 'run-planner-ai':
      runPlannerAi();
      break;
    case 'add-plan-sessions':
      addPlanSessionsToPlanner();
      break;
    case 'clear-plan-ai':
      clearPlannerAi();
      break;
    case 'run-practice':
      runPracticeAi();
      break;
    case 'grade-practice':
      gradePractice();
      break;
    case 'reset-practice':
      resetPractice();
      break;
    case 'new-practice':
      newPractice();
      break;
    case 'run-ai-import':
      runAiImport();
      break;
    case 'clear-ai-import':
      clearAiImport();
      break;
    case 'remove-ai-import-image':
      removeAiImportImage(Number(target.dataset.index));
      break;
    case 'import-ai-items':
      importAiItems();
      break;
    case 'run-ai-flashcards':
      runAiFlashcards();
      break;
    case 'toggle-flashcard':
      toggleFlashcard(Number(target.dataset.index));
      break;
    case 'run-ai-study-guide':
      runAiStudyGuide();
      break;
    case 'run-ai-writing-coach':
      runAiWritingCoach();
      break;
    case 'run-ai-concepts':
      runAiConcepts();
      break;
    case 'run-ai-essay-outliner':
      runAiEssayOutliner();
      break;
    case 'run-ai-grade-calc':
      runAiGradeCalc();
      break;
    case 'run-ai-youtube-playlist':
      runAiYoutubePlaylist();
      break;
    case 'create-youtube-playlist':
      createYoutubePlaylist();
      break;
    case 'open-auth':
      openAuthDialog();
      break;
    case 'close-auth':
      if (dom.authDialog.open) dom.authDialog.close();
      break;
    case 'auth-tab':
      state.authMode = target.dataset.authMode === 'signup' ? 'signup' : 'signin';
      state.cloud.error = null;
      renderAuthBody();
      requestAnimationFrame(() => {
        const email = document.getElementById('auth-email');
        if (email) email.focus();
      });
      break;
    case 'auth-google':
      signInWithGoogle();
      break;
    case 'sign-out':
      signOutCloud();
      break;
    case 'sync-now':
      saveToCloud(true);
      break;
    case 'link-calendar':
      openCalendarLink();
      break;
    case 'link-youtube':
      openYoutubeLink();
      break;
    case 'add-calendar':
      addCalendarFromUrl();
      break;
    case 'add-calendar-text':
      addCalendarFromText();
      break;
    case 'sync-calendar':
      syncCalendarSubscription(target.dataset.id, true);
      break;
    case 'sync-calendars':
      refreshAllCalendars(true);
      break;
    case 'remove-calendar':
      removeCalendarSubscription(target.dataset.id);
      break;
    case 'close-sync-choice':
      closeSyncChoice();
      break;
    case 'sync-use-cloud':
      useCloudCopy();
      break;
    case 'sync-use-local':
      keepLocalCopy();
      break;
    case 'open-search':
      openSearch();
      break;
    case 'close-search':
      if (dom.searchDialog.open) dom.searchDialog.close();
      break;
    case 'search-result':
      handleSearchResult(target.dataset.entry);
      break;
    case 'open-legal':
      openLegal(target.dataset.legal || 'privacy');
      break;
    case 'close-legal':
      if (dom.legalDialog.open) dom.legalDialog.close();
      break;
    case 'open-contact':
      openContact(target.dataset.topic);
      break;
    case 'close-contact':
      if (dom.contactDialog.open) dom.contactDialog.close();
      break;
    case 'cookie-settings':
      openCookieBanner();
      break;
    case 'accept-cookies':
      acceptCookies();
      break;
    case 'gate-tab':
      state.authMode = target.dataset.gateMode === 'signup' ? 'signup' : 'signin';
      state.cloud.error = null;
      renderGate();
      break;
    case 'gate-google':
      signInWithGoogle();
      break;
    case 'gate-resend-code':
      sendGateVerificationEmail(true);
      break;
    case 'gate-check-verified':
      checkGateVerification(false);
      break;
    case 'gate-sign-out':
      handleGateSignOut();
      break;
    case 'confirm-ok':
      resolveConfirm(true);
      break;
    case 'confirm-cancel':
      resolveConfirm(false);
      break;
    case 'bus-tab':
      setBusTab(target.dataset.tab);
      break;
    case 'refresh-bus':
      refreshBusView();
      break;
    case 'filter-bus':
      filterBus(target.dataset.filter);
      break;
    case 'select-bus':
      loadBusDetail(target.dataset.bus);
      break;
    case 'close-bus-detail':
      state.bus.selected = '';
      state.bus.detail = null;
      state.bus.detailError = null;
      refreshBusSurface();
      break;
    case 'star-bus':
      toggleBusStar(target.dataset.bus);
      break;
    case 'bus-history-open':
      state.bus.tab = 'history';
      loadBusHistory(target.dataset.bus);
      break;
    case 'refresh-lunch':
      loadLunch(true);
      break;
    case 'lunch-prev':
      shiftLunchDate(-1);
      break;
    case 'lunch-next':
      shiftLunchDate(1);
      break;
    case 'lunch-today':
      state.bus.lunchDate = getDateKey(new Date());
      renderCurrentView();
      break;
    default:
      break;
  }
}

function handleDocumentInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;

  if (target.matches('[data-faculty-search]')) {
    state.facultyFilter.query = target.value;
    renderFacultyResults();
    return;
  }

  if (target.matches('[data-bus-search]')) {
    state.bus.query = target.value;
    const list = document.getElementById('bus-list');
    if (list) list.innerHTML = renderBusList();
    const mobileView = document.getElementById('bus-mobile-view');
    if (mobileView && target.closest('#bus-mobile-view')) {
      const otherList = mobileView.querySelector('.bus-mobile-other-list');
      if (otherList) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderBusMobileView();
        const freshList = tmp.querySelector('.bus-mobile-other-list');
        if (freshList) otherList.innerHTML = freshList.innerHTML;
      }
    }
    return;
  }

  if (target.matches('[data-planner-search]')) {
    state.plannerFilter.search = target.value;
    renderCurrentView();
    return;
  }

  if (target.matches('[data-search-input]')) {
    renderSearchResults(target.value);
    return;
  }

  if (target.matches('[data-calendar-name]')) {
    state.calendarDraft.name = target.value;
    return;
  }

  if (target.matches('[data-calendar-url]')) {
    state.calendarDraft.url = target.value;
    return;
  }

  if (target.matches('[data-calendar-text]')) {
    state.calendarDraft.text = target.value;
    return;
  }

  if (target.matches('[data-import-text]')) {
    state.importDraft = target.value;
    markImportDirty();
    return;
  }

  if (target.matches('[data-planner-import-text]')) {
    state.plannerImportDraft = target.value;
    renderPlannerImportPreview();
    return;
  }

  if (target.matches('[data-ai-chat-draft]')) {
    state.ai.chatDraft = target.value;
    return;
  }

  if (target.matches('[data-ai-math-draft]')) {
    state.ai.mathDraft = target.value;
    return;
  }

  if (target.matches('[data-ai-plan-time]')) {
    state.ai.plan.time = target.value;
    return;
  }

  if (target.matches('[data-ai-plan-help]')) {
    state.ai.plan.help = target.value;
    return;
  }

  if (target.matches('[data-ai-practice-source]')) {
    state.ai.practice.source = target.value;
    return;
  }

  if (target.matches('[data-schoology-text]')) {
    state.ai.schoology.raw = target.value;
    return;
  }

  if (target.matches('[data-ai-import-source]')) {
    state.ai.aiImport.source = target.value;
    return;
  }

  if (target.matches('[data-ai-flashcards-source]')) {
    state.ai.flashcards.source = target.value;
    return;
  }

  if (target.matches('[data-ai-studyguide-source]')) {
    state.ai.studyGuide.source = target.value;
    return;
  }

  if (target.matches('[data-ai-writing-assignment]')) {
    state.ai.writingCoach.assignment = target.value;
    return;
  }

  if (target.matches('[data-ai-writing-draft]')) {
    state.ai.writingCoach.draft = target.value;
    return;
  }

  if (target.matches('[data-ai-concepts-topic]')) {
    state.ai.concepts.topic = target.value;
    return;
  }

  if (target.matches('[data-ai-youtube-topic]')) {
    state.ai.youtubePlaylist.topic = target.value;
    return;
  }

  if (target.matches('[data-ai-essay-assignment]')) {
    state.ai.essayOutliner.assignment = target.value;
    return;
  }

  if (target.matches('[data-ai-essay-draft]')) {
    state.ai.essayOutliner.draft = target.value;
    return;
  }

  if (target.matches('[data-ai-grade-current]')) {
    state.ai.gradeCalc.currentGrade = target.value;
    return;
  }

  if (target.matches('[data-ai-grade-target]')) {
    state.ai.gradeCalc.targetGrade = target.value;
    return;
  }

  if (target.matches('[data-ai-grade-weight]')) {
    state.ai.gradeCalc.weightRemaining = target.value;
    return;
  }

  if (target.matches('[data-planner-title]')) {
    const error = document.getElementById('planner-title-error');
    if (error) error.hidden = true;
    target.removeAttribute('aria-invalid');
    return;
  }

  if (target.matches('#planner-date')) {
    const error = document.getElementById('planner-date-error');
    if (error) error.hidden = true;
    return;
  }

  if (target.matches('[data-class-title]')) {
    const error = document.getElementById('class-title-error');
    if (error) error.hidden = true;
    target.removeAttribute('aria-invalid');
    if (state.classDialog) {
      state.classDialog.title = target.value;
      const group = document.querySelector('.class-color-field .swatches');
      if (group) group.dataset.swatchCourse = target.value || '__new__';
      if (!state.classDialog.colorTouched) {
        const nextColor = getCourseColor(target.value.trim() || 'New class');
        state.classDialog.pendingColor = nextColor;
        const preview = document.querySelector('[data-class-color-preview]');
        if (preview) preview.style.setProperty('--course-color', nextColor);
        const label = document.querySelector('[data-class-color-name]');
        if (label) label.textContent = getCourseColorName(nextColor);
        const custom = document.querySelector('[data-class-custom-color]');
        if (custom) custom.value = nextColor;
        syncSwatchGroups(target.value || '__new__', nextColor);
      }
    }
    return;
  }

  if (target.matches('[data-class-custom-color]')) {
    updatePendingColor(target.value);
    return;
  }

  if (target.matches('[data-course-color-input]')) {
    setCourseColor(target.dataset.course, target.value);
  }
}

function handleDocumentChange(event) {
  const target = event.target;

  if (target.matches('[data-lunch-date]')) {
    state.bus.lunchDate = target.value || getDateKey(new Date());
    renderCurrentView();
    return;
  }

  if (target.matches('[data-bus-history-select]')) {
    const name = target.value;
    if (name) {
      loadBusHistory(name);
    } else {
      state.bus.historyBus = '';
      state.bus.history = [];
      state.bus.historyError = null;
      renderCurrentView();
    }
    return;
  }

  if (target.matches('[data-ai-model]')) {
    state.ai.model = target.value;
    persist();
    return;
  }

  if (target.matches('[data-setting-alert]')) {
    toggleAlert(target.dataset.settingAlert, target.checked);
    return;
  }

  if (target.matches('[data-import-mode]')) {
    state.importMode = target.value === 'merge' ? 'merge' : 'replace';
    const submit = document.querySelector('[data-import-submit]');
    if (submit) submit.innerHTML = `${icon('download')} ${state.importMode === 'merge' ? 'Merge schedule' : 'Replace timetable'}`;
    return;
  }

  if (target.matches('[data-course-color-input]')) {
    setCourseColor(target.dataset.course, target.value);
    return;
  }

  if (target.matches('[data-ai-math-image]')) {
    const file = target.files && target.files[0];
    target.value = '';
    handleAiMathImage(file);
    return;
  }

  if (target.matches('[data-ai-import-images]')) {
    const files = Array.from(target.files || []);
    target.value = '';
    if (files.length) attachAiImportImages(files);
    return;
  }

  if (target.matches('[data-ai-flashcards-count]')) {
    state.ai.flashcards.count = Number(target.value) || 8;
    return;
  }

  if (target.matches('[data-ai-practice-count]')) {
    state.ai.practice.count = Number(target.value) || 8;
    return;
  }

  if (target.matches('[data-ai-practice-difficulty]')) {
    state.ai.practice.difficulty = target.value || 'mixed';
    return;
  }

  if (target.matches('[data-ai-concepts-level]')) {
    state.ai.concepts.level = target.value;
    return;
  }

  if (target.matches('[data-quiz-option]')) {
    const questionId = Number(target.dataset.questionId);
    state.ai.practice.answers[questionId] = Number(target.value);
    const group = target.closest('.ai-options');
    if (group) {
      group.querySelectorAll('.ai-option').forEach(option => {
        const input = option.querySelector('input');
        option.classList.toggle('is-selected', !!(input && input.checked));
      });
    }
  }
}

function handleDocumentKeydown(event) {
  const target = event.target;
  // Ctrl+K / Cmd+K opens the feature search palette anywhere in the app.
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
    return;
  }
  if (!(target instanceof HTMLTextAreaElement)) return;
  if (!target.matches('[data-ai-enter-send]')) return;
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (target.matches('[data-ai-chat-draft]')) sendTutorMessage();
  else if (target.matches('[data-ai-math-draft]')) sendMathMessage();
}

/* --------------------------------------------------------------------------  
   Mandatory auth gate
   -------------------------------------------------------------------------- */

const VERIFIED_DEVICE_KEY = 'bca_chrono_verified_device_v1';
const VERIFY_CODE_KEY = 'bca_chrono_verify_code_v1';
const VERIFY_CODE_EXPIRY_KEY = 'bca_chrono_verify_code_expiry_v1';

function runAuthGate() {
  if (!dom.authGate || !dom.appShell) return;
  const hasHint = document.documentElement.dataset.authHint === 'in';
  if (hasHint) {
    // Known signed-in + verified device: keep app unlocked & gate hidden while Firebase restores session silently.
    dom.authGate.setAttribute('hidden', '');
    dom.appShell.removeAttribute('aria-hidden');
    dom.appShell.removeAttribute('inert');
  } else {
    dom.appShell.setAttribute('aria-hidden', 'true');
    dom.appShell.setAttribute('inert', '');
    dom.authGate.removeAttribute('hidden');
    dom.authGateBody.innerHTML = `
      <div class="auth-gate-loading"><span class="boot-spinner skeleton"></span><span>Checking your session...</span></div>
    `;
  }
  loadFirebase().then(() => {
    if (state.cloud.authResolved) renderGate();
  }).catch(() => {
    state.cloud.authResolved = true;
    delete document.documentElement.dataset.authHint;
    renderGate();
  });
}

function renderGate() {
  if (!dom.authGateBody) return;
  const user = state.cloud.user;
  const verified = isDeviceVerified();

  // Wait for Firebase auth resolution when a returning user has an active session hint so reload never flashes sign-in.
  if (!user && !state.cloud.authResolved && document.documentElement.dataset.authHint === 'in') {
    return;
  }

  if (!user) {
    // Always re-show the gate and lock the app when signed out.
    delete document.documentElement.dataset.authHint;
    dom.authGate.removeAttribute('hidden');
    dom.appShell.setAttribute('aria-hidden', 'true');
    dom.appShell.setAttribute('inert', '');
    dom.authGateBody.innerHTML = `
      <div class="gate-signin">
        <div class="gate-tabs" role="tablist" aria-label="Account">
          <button class="gate-tab${state.authMode !== 'signup' ? ' gate-tab-active' : ''}" type="button" data-action="gate-tab" data-gate-mode="signin" role="tab" aria-selected="${state.authMode !== 'signup'}">Sign in</button>
          <button class="gate-tab${state.authMode === 'signup' ? ' gate-tab-active' : ''}" type="button" data-action="gate-tab" data-gate-mode="signup" role="tab" aria-selected="${state.authMode === 'signup'}">Create account</button>
        </div>
        ${state.cloud.error ? `<div class="auth-error">${escapeHtml(state.cloud.error)}</div>` : ''}
        <form id="gate-form" novalidate>
          <div class="field">
            <label for="gate-email">Email address</label>
            <input class="input" id="gate-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="${escapeAttr(state.authEmailDraft || '')}">
          </div>
          <div class="field">
            <label for="gate-password">Password</label>
            <input class="input" id="gate-password" name="password" type="password" autocomplete="${state.authMode === 'signup' ? 'new-password' : 'current-password'}" placeholder="At least 6 characters" value="${escapeAttr(state.authPasswordDraft || '')}">
          </div>
          <button class="btn btn-primary" type="submit" style="width:100%;" ${state.cloud.loading ? 'disabled' : ''}>${state.cloud.loading ? `${icon('sync')} ${state.authMode === 'signup' ? 'Creating account…' : 'Signing in…'}` : (state.authMode === 'signup' ? 'Create account' : 'Sign in')}</button>
        </form>
        <div class="auth-divider">or</div>
        <button class="btn btn-outline" type="button" data-action="gate-google" style="width:100%;">${icon('globe')} Continue with Google</button>
        <p class="auth-note">Sign in is required to use Chrono. Your timetable, planner, AI chats, and settings stay tied to your account.</p>
      </div>
    `;
    const form = dom.authGateBody.querySelector('#gate-form');
    if (form) form.onsubmit = event => {
      event.preventDefault();
      handleGateSubmit(event);
    };
    return;
  }

  // Signed in -> unlock immediately (2-step email verification removed).
  try {
    localStorage.setItem('bca_chrono_auth_known_v1', '1');
    localStorage.setItem(VERIFIED_DEVICE_KEY, '1');
  } catch (e) { }
  document.documentElement.dataset.authHint = 'in';
  dom.authGate.setAttribute('hidden', '');
  dom.appShell.removeAttribute('aria-hidden');
  dom.appShell.removeAttribute('inert');
  stopVerifyPolling();
  renderCurrentView();
  renderChrome();
  // Offer the setup checklist once per account, after the app is actually usable.
  if (window.BCA_SETUP) {
    setTimeout(() => {
      if (state.cloud.user) window.BCA_SETUP.maybeShow(state, state.cloud.user.uid);
    }, 700);
  }
}

function isDeviceVerified() {
  return true;
}
function markDeviceVerified() {
  try { localStorage.setItem(VERIFIED_DEVICE_KEY, '1'); } catch (error) { /* storage can be unavailable */ }
  try { localStorage.removeItem(VERIFY_CODE_KEY); } catch (error) { /* storage can be unavailable */ }
  try { localStorage.removeItem(VERIFY_CODE_EXPIRY_KEY); } catch (error) { /* storage can be unavailable */ }
}

let gateVerifyPollTimer = null;

function startVerifyPolling() {
  if (gateVerifyPollTimer) return;
  gateVerifyPollTimer = setInterval(() => { checkGateVerification(true); }, 4000);
}

function stopVerifyPolling() {
  if (gateVerifyPollTimer) { clearInterval(gateVerifyPollTimer); gateVerifyPollTimer = null; }
}

async function sendGateVerificationEmail(manual) {
  const firebaseApi = state.firebase;
  const user = firebaseApi && firebaseApi.auth && firebaseApi.auth.currentUser;
  if (!user || user.emailVerified) return;
  state.cloud.verificationBusy = true;
  if (dom.authGateBody && !isDeviceVerified() && state.cloud.user) renderGate();
  try {
    try {
      // Ask Firebase to land back on this app after the verification page.
      await user.sendEmailVerification({ url: window.location.origin + window.location.pathname });
    } catch (sendError) {
      // Some origins (for example 127.0.0.1) are not authorized continue URLs. Use Firebase's default page.
      console.warn('Custom continue URL rejected, retrying with default', sendError);
      await user.sendEmailVerification();
    }
    state.cloud.verifyEmailSentFor = (user.uid || '') + ':' + (user.email || '');
    state.cloud.error = null;
    if (manual) showToast('Verification email sent. Check the inbox and tap Verify email.', 'success');
  } catch (error) {
    console.warn('Gate verification email failed', error);
    if (error && error.code === 'auth/too-many-requests') {
      state.cloud.error = 'Email limit hit for this account. Wait a minute, then use Resend email.';
    } else {
      state.cloud.error = 'Could not send the verification email. Use Resend email, or check your inbox for an earlier message.';
    }
  } finally {
    state.cloud.verificationBusy = false;
    if (dom.authGateBody && !isDeviceVerified() && state.cloud.user) renderGate();
  }
}

async function checkGateVerification(silent) {
  const firebaseApi = state.firebase;
  let user = firebaseApi && firebaseApi.auth && firebaseApi.auth.currentUser;
  if (!user) { stopVerifyPolling(); return; }
  try {
    await user.reload();
    user = firebaseApi.auth.currentUser;
  } catch (error) {
    console.warn('Gate verification check failed', error);
    if (!silent) {
      state.cloud.error = 'Could not check verification. Try again in a moment.';
      if (dom.authGateBody && !isDeviceVerified() && state.cloud.user) renderGate();
    }
    return;
  }
  if (user && user.emailVerified) {
    stopVerifyPolling();
    markDeviceVerified();
    state.cloud.error = null;
    renderGate();
    showToast('Email verified. Welcome to Chrono.', 'success');
  } else if (!silent) {
    state.cloud.error = 'The email is not verified yet. Use the Verify email button inside the message Firebase sent.';
    if (dom.authGateBody && !isDeviceVerified() && state.cloud.user) renderGate();
  }
}

async function handleGateSubmit(event) {
  if (state.cloud.loading) return;
  const form = event.target;
  const emailInput = form.querySelector('#gate-email');
  const passwordInput = form.querySelector('#gate-password');
  const email = emailInput ? emailInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';

  if (!email || !password) {
    state.cloud.error = 'Enter both an email address and a password.';
    renderGate();
    return;
  }

  // Keep what was typed so re-renders do not wipe the form mid-request.
  state.authEmailDraft = email;
  state.authPasswordDraft = password;

  try {
    const firebaseApi = await loadFirebase();
    state.cloud.loading = true;
    state.cloud.error = null;
    renderGate();

    if (state.authMode === 'signup') {
      await firebaseApi.auth.createUserWithEmailAndPassword(email, password);
    } else {
      await firebaseApi.auth.signInWithEmailAndPassword(email, password);
    }
  } catch (error) {
    console.warn('Gate sign-in failed', error);
    state.cloud.error = friendlyAuthError(error);
  } finally {
    state.cloud.loading = false;
    // Clear the drafts only when the sign-in worked, so a failed attempt keeps the typed values.
    const didSignIn = !state.cloud.error && state.firebase && state.firebase.auth && state.firebase.auth.currentUser;
    if (didSignIn) {
      state.authEmailDraft = '';
      state.authPasswordDraft = '';
    }
    if (dom.authGateBody) renderGate();
  }
}

async function handleGateSignOut() {
  await signOutCloud();
  state.authMode = 'signin';
  state.cloud.error = null;
  renderGate();
}

/* --------------------------------------------------------------------------  
   Search palette
   -------------------------------------------------------------------------- */

const SEARCH_ENTRIES = [
  { id: 'today', label: 'Today', section: 'Navigation', hint: 'Live clock, next period, and bell time', route: 'today', icon: 'clock' },
  { id: 'week', label: 'Week', section: 'Navigation', hint: 'Full week timetable', route: 'week', icon: 'grid' },
  { id: 'planner', label: 'Planner', section: 'Navigation', hint: 'Homework, assignments, and exams', route: 'planner', icon: 'planner' },
  { id: 'month', label: 'Month', section: 'Navigation', hint: 'Month-at-a-glance calendar', route: 'month', icon: 'calendar' },
  { id: 'faculty', label: 'Faculty absences', section: 'Navigation', hint: 'Who is out today', route: 'faculty', icon: 'users' },
  { id: 'bus', label: 'Bus and food', section: 'Navigation', hint: 'Live myBCA bus positions and lunch menus', route: 'bus', icon: 'bus' },
  { id: 'import', label: 'Import schedule', section: 'Navigation', hint: 'Paste Schoology or AI import text', route: 'import', icon: 'import' },
  { id: 'ai', label: 'AI Studio', section: 'Navigation', hint: 'Tutor, math, planner AI, practice tests', route: 'ai', icon: 'spark' },
  { id: 'settings-appearance', label: 'Appearance', section: 'Settings', hint: 'Light, dark, and system themes', icon: 'sun' },
  { id: 'settings-bells', label: 'Bells and alerts', section: 'Settings', hint: 'Full day, half day, chime, notifications', icon: 'bell' },
  { id: 'settings-colors', label: 'Course colors', section: 'Settings', hint: 'Color each subject', icon: 'palette' },
  { id: 'settings-cloud', label: 'Cloud sync', section: 'Settings', hint: 'Sign in and sync across devices', icon: 'cloud' },
  { id: 'settings-calendars', label: 'Calendars', section: 'Settings', hint: 'Import webcal or .ics calendar links', icon: 'calendar' },
  { id: 'settings-ai', label: 'Gemini key', section: 'Settings', hint: 'Connect your Google Gemini API key', icon: 'key' },
  { id: 'settings-notifications', label: 'Notifications', section: 'Settings', hint: 'Calendar, bus, and bell alerts', icon: 'bell' },
  { id: 'settings-install', label: 'Install app', section: 'Settings', hint: 'Add Chrono to your dock or home screen', icon: 'download' },
  { id: 'settings-data', label: 'Data and print', section: 'Settings', hint: 'Print the week or clear the timetable', icon: 'print' },
  { id: 'legal-privacy', label: 'Privacy Policy', section: 'Legal', hint: 'Data collection and your rights', icon: 'shield' },
  { id: 'legal-terms', label: 'Terms and Conditions', section: 'Legal', hint: 'Terms of use', icon: 'shield' },
  { id: 'legal-cookies', label: 'Cookie Policy', section: 'Legal', hint: 'Storage and consent', icon: 'shield' },
  { id: 'legal-privacy-choices', label: 'Do Not Sell or Share', section: 'Legal', hint: 'CCPA/CPRA privacy choices', icon: 'shield' },
  { id: 'legal-dmca', label: 'DMCA Notice', section: 'Legal', hint: 'Copyright takedown', icon: 'shield' },
  { id: 'legal-accessibility', label: 'Accessibility Statement', section: 'Legal', hint: 'WCAG 2.1 AA target', icon: 'shield' },
  { id: 'legal-disclaimer', label: 'Disclaimer', section: 'Legal', hint: 'Accuracy and affiliation', icon: 'shield' },
  { id: 'contact', label: 'Contact the developer', section: 'Support', hint: 'Send a message to the developer', icon: 'mail' },
  { id: 'github', label: 'GitHub repository', section: 'Support', hint: 'Open source code', icon: 'github' }
];

function openSearch() {
  if (!dom.searchDialog) return;
  dom.searchInput.value = '';
  dom.searchResults.innerHTML = '';
  renderSearchResults('');
  if (!dom.searchDialog.open) dom.searchDialog.showModal();
  dom.searchInput.focus();
}

function renderSearchResults(needle) {
  const n = String(needle || '').trim().toLowerCase();
  const results = SEARCH_ENTRIES.filter(entry => {
    if (!n) return true;
    return entry.label.toLowerCase().includes(n)
      || entry.hint.toLowerCase().includes(n)
      || entry.section.toLowerCase().includes(n);
  }).slice(0, 40);

  dom.searchResults.innerHTML = results.map(entry => {
    const match = n
      ? new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
      : null;
    const highlight = (text) => match ? String(text).replace(match, m => `<strong>${m}</strong>`) : escapeHtml(text);
    return `
      <button class="search-result" type="button" data-action="search-result" data-entry="${escapeAttr(entry.id)}" data-route="${escapeAttr(entry.route || '')}">
        <span class="search-result-icon">${icon(entry.icon)}</span>
        <div class="search-result-copy">
          <span class="search-result-title">${highlight(entry.label)}</span>
          <span class="search-result-meta">${entry.section}${n ? ' / ' + highlight(entry.hint) : ''}</span>
        </div>
        ${entry.route ? `<span class="search-result-arrow">${icon('chevron-right')}</span>` : ''}
      </button>
    `;
  }).join('') || `<div class="search-empty">No matches found.</div>`;
}

function handleSearchResult(entryId) {
  const entry = SEARCH_ENTRIES.find(item => item.id === entryId);
  if (!entry) return;
  if (dom.searchDialog.open) dom.searchDialog.close();
  if (entry.route) {
    navigate(entry.route);
  } else if (entry.id.startsWith('legal-')) {
    openLegal(entry.id.slice('legal-'.length));
  } else if (entry.id.startsWith('settings-')) {
    openSettings(entry.id.slice('settings-'.length));
  } else if (entry.id === 'contact') {
    openContact();
  } else if (entry.id === 'github') {
    window.open('https://github.com/nivangadhia/chrono2', '_blank', 'noopener noreferrer');
  }
}

/* --------------------------------------------------------------------------  
   Legal center
   -------------------------------------------------------------------------- */

function openLegal(id) {
  if (!dom.legalDialog) return;
  const doc = window.BCA_LEGAL.get(id);
  if (dom.legalTitle) dom.legalTitle.textContent = doc.title;
  if (dom.legalMeta) dom.legalMeta.textContent = `Version ${window.BCA_LEGAL.VERSION} / Effective ${window.BCA_LEGAL.VERSION}`;
  if (dom.legalDocNav) {
    dom.legalDocNav.innerHTML = window.BCA_LEGAL.list().map(d => `
      <button type="button" class="legal-nav-item${d.id === doc.id ? ' is-active' : ''}" data-action="open-legal" data-legal="${escapeAttr(d.id)}">${escapeHtml(d.title)}</button>
    `).join('');
  }
  if (dom.legalDocViewport) dom.legalDocViewport.innerHTML = window.BCA_LEGAL.render(doc.id);
  if (!dom.legalDialog.open) dom.legalDialog.showModal();
}

/* --------------------------------------------------------------------------  
   Contact form
   -------------------------------------------------------------------------- */

function openContact(topic) {
  if (!dom.contactDialog) return;
  if (topic && dom.contactTopic) {
    for (const option of dom.contactTopic.options) {
      if (option.value === topic) option.selected = true;
    }
  }
  if (dom.contactForm) dom.contactForm.reset();
  if (!dom.contactDialog.open) dom.contactDialog.showModal();
}

async function handleContactSubmit(event) {
  event.preventDefault();
  const topic = dom.contactTopic ? dom.contactTopic.value : 'Other';
  const name = dom.contactName ? dom.contactName.value.trim() : '';
  const email = dom.contactEmail ? dom.contactEmail.value.trim() : '';
  const message = dom.contactMessage ? dom.contactMessage.value.trim() : '';

  if (!message) {
    showToast('Please write a message before sending.', 'info');
    return;
  }

  const body = new URLSearchParams();
  body.set('subject', `[BCA Chrono] ${topic}`);
  body.set('message', `From: BCA Chrono contact form\nTopic: ${topic}\nName: ${name || '(not provided)'}\nEmail: ${email || '(not provided)'}\n\nMessage:\n${message}`);
  body.set('_replyto', email || 'noreply@bca-chrono.local');

  try {
    const response = await fetch('https://formsubmit.co/ajax/nivagadhian@gmail.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ subject: ` [BCA Chrono] ${topic}`, message: body.get('message'), email: email || 'noreply@bca-chrono.local' })
    });
    if (response.ok) {
      dom.contactForm.reset();
      if (dom.contactDialog.open) dom.contactDialog.close();
      showToast('Message sent to the developer.', 'success');
    } else {
      throw new Error('Form submission failed.');
    }
  } catch (error) {
    console.warn('Contact form failed', error);
    showToast('Could not send the message. Try emailing the developer directly.', 'error');
  }
}

/* --------------------------------------------------------------------------  
   Cookie banner
   -------------------------------------------------------------------------- */

const COOKIE_CONSENT_KEY = 'bca_chrono_cookie_consent_v1';

function openCookieBanner() {
  const consent = readCookieConsent();
  const banner = `
    <div class="cookie-banner">
      <div class="cookie-banner-copy">
        <strong>${window.BCA_LEGAL.PRODUCT} uses local storage.</strong>
        Your theme, timetable, planner, AI history, and device-verification marker are stored in this browser so the app works. We do not use advertising or analytics cookies. <button type="button" data-action="open-legal" data-legal="cookies" class="cookie-banner-link">Cookie Policy</button>
      </div>
      <div class="cookie-banner-actions">
        <button class="btn btn-outline btn-sm" type="button" data-action="accept-cookies">Essential only</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="accept-cookies">Accept and continue</button>
      </div>
    </div>
  `;
  const existing = document.getElementById('cookie-banner');
  if (existing) existing.remove();
  const container = document.createElement('div');
  container.id = 'cookie-banner';
  container.className = 'cookie-banner-wrap';
  container.innerHTML = banner;
  document.body.appendChild(container);
  if (!consent) container.style.display = 'block';
}

function readCookieConsent() {
  try { return localStorage.getItem(COOKIE_CONSENT_KEY) || null; } catch (error) { return null; }
}
function acceptCookies() {
  try { localStorage.setItem(COOKIE_CONSENT_KEY, 'essential'); } catch (error) { /* storage can be unavailable */ }
  const banner = document.getElementById('cookie-banner');
  if (banner) banner.remove();
}

/* --------------------------------------------------------------------------  
   Google Calendar integration (30-second refresh)
   -------------------------------------------------------------------------- */

/* --------------------------------------------------------------------------
   Imported calendar feeds (webcal:// and .ics)
   -------------------------------------------------------------------------- */

function renderCalendarEventRow(event, label) {
  return `
    <div class="calendar-event">
      ${label ? `<span class="calendar-event-date">${escapeHtml(label)}</span>` : ''}
      <span class="calendar-event-copy">
        <span class="calendar-event-title">${escapeHtml(event.summary)}</span>
        <span class="calendar-event-meta">${escapeHtml(formatCalendarEventDetail(event))}</span>
      </span>
    </div>
  `;
}

function renderTodayCalendarCard() {
  const todayKey = getDateKey(state.now);
  const weekEndKey = getDateKey(addDays(state.now, 7));
  const events = getCalendarEventsBetween(todayKey, weekEndKey);

  if (!state.calendars.length) {
    return `
      <section class="rail-card" aria-label="Calendars">
        <div class="rail-head">
          <span class="rail-title">${icon('calendar')} Calendar</span>
        </div>
        <div class="empty-inline">Import a webcal or .ics link to see events beside your day.</div>
        <button class="btn btn-outline btn-sm calendar-rail-add" type="button" data-action="open-settings" data-settings-target="calendars">${icon('plus')} Add calendar</button>
      </section>
    `;
  }

  return `
    <section class="rail-card" aria-label="Calendars">
      <div class="rail-head">
        <span class="rail-title">${icon('calendar')} Calendar</span>
        <button class="rail-link" type="button" data-action="open-settings" data-settings-target="calendars">Manage</button>
      </div>
      ${events.length
      ? events.slice(0, 6).map(event => {
        const dateKey = getDateKey(new Date(event.start));
        const label = dateKey === todayKey ? 'Today' : formatPlannerDate(dateKey, { weekday: 'short', month: 'short', day: 'numeric' });
        return renderCalendarEventRow(event, label);
      }).join('')
      : `<div class="empty-inline">Nothing on your calendars in the next 7 days.</div>`}
    </section>
  `;
}

function renderWeekCalendar(dateKeys) {
  if (!state.calendars.length) return '';
  const days = dateKeys
    .map((key, index) => ({ key, index, events: getCalendarEventsForDate(key) }))
    .filter(day => day.events.length);
  if (!days.length) return '';

  return `
    <section class="week-calendar" aria-label="Calendar events this week">
      <div class="week-calendar-head">
        <span class="rail-title">${icon('calendar')} From your calendars</span>
        <button class="rail-link" type="button" data-action="sync-calendars">${icon('refresh')} Refresh</button>
      </div>
      <div class="week-calendar-grid">
        ${days.map(day => `
          <div class="week-calendar-day">
            <div class="week-calendar-date">${formatPlannerDate(day.key, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
            ${day.events.map(event => renderCalendarEventRow(event, '')).join('')}
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function renderCalendarSettingsRow(calendar) {
  const count = (calendar.events || []).length;
  const status = calendar.syncing
    ? `<span class="calendar-row-status">Fetching events...</span>`
    : calendar.error
      ? `<span class="calendar-row-status is-error">${escapeHtml(calendar.error)}</span>`
      : calendar.lastSync
        ? `<span class="calendar-row-status">${count} ${count === 1 ? 'event' : 'events'} / refreshed ${escapeHtml(formatRelativeTime(calendar.lastSync))}</span>`
        : `<span class="calendar-row-status">${calendar.source === 'paste' ? 'Imported text' : 'Not fetched yet'}</span>`;

  return `
    <div class="calendar-row">
      <div class="calendar-row-main">
        <div class="calendar-row-title">${icon('calendar')} ${escapeHtml(calendar.name)}</div>
        <div class="calendar-row-url">${calendar.source === 'paste' ? 'Pasted .ics text' : escapeHtml(calendar.url)}</div>
        ${status}
      </div>
      <div class="calendar-row-actions">
        ${calendar.source === 'paste' ? '' : `<button class="icon-btn" type="button" data-action="sync-calendar" data-id="${escapeAttr(calendar.id)}" title="Refresh calendar" aria-label="Refresh ${escapeAttr(calendar.name)}">${icon('refresh')}</button>`}
        <button class="icon-btn" type="button" data-action="remove-calendar" data-id="${escapeAttr(calendar.id)}" title="Remove calendar" aria-label="Remove ${escapeAttr(calendar.name)}">${icon('trash')}</button>
      </div>
    </div>
  `;
}

async function addCalendarFromUrl() {
  const rawUrl = String(state.calendarDraft.url || '').trim();
  if (!rawUrl) {
    showToast('Paste a webcal:// or .ics link first.', 'error');
    return;
  }
  const url = window.BCA_ICS ? window.BCA_ICS.normalizeUrl(rawUrl) : rawUrl;
  if (!url) {
    showToast('That does not look like a calendar link.', 'error');
    return;
  }
  if (state.calendars.some(calendar => calendar.url === url)) {
    showToast('That calendar is already imported.', 'info');
    return;
  }
  if (state.calendars.length >= 8) {
    showToast('Up to 8 calendars can be imported.', 'error');
    return;
  }

  const calendar = {
    id: makeId('cal'),
    name: String(state.calendarDraft.name || '').trim().slice(0, 80) || calendarNameFromUrl(url),
    url,
    source: 'link',
    color: '',
    enabled: true,
    lastSync: 0,
    error: '',
    syncing: true,
    events: []
  };
  state.calendars.push(calendar);
  state.calendarDraft = { name: '', url: '', text: '' };
  persist();
  if (dom.settingsDialog.open) renderSettings();
  renderAll();

  await syncCalendarSubscription(calendar.id, true);
}

async function addCalendarFromText() {
  const text = String(state.calendarDraft.text || '').trim();
  if (!/BEGIN:VCALENDAR/i.test(text)) {
    showToast('Paste the full .ics file, starting with BEGIN:VCALENDAR.', 'error');
    return;
  }
  if (state.calendars.length >= 8) {
    showToast('Up to 8 calendars can be imported.', 'error');
    return;
  }

  let events = [];
  try {
    events = sanitizeCalendarEvents(window.BCA_ICS.parse(text));
  } catch (error) {
    showToast('That .ics text could not be read.', 'error');
    return;
  }
  if (!events.length) {
    showToast('No events were found in that calendar text.', 'info');
    return;
  }

  state.calendars.push({
    id: makeId('cal'),
    name: String(state.calendarDraft.name || '').trim().slice(0, 80) || 'Pasted calendar',
    url: '',
    source: 'paste',
    color: '',
    enabled: true,
    lastSync: Date.now(),
    error: '',
    events
  });
  state.calendarDraft = { name: '', url: '', text: '' };
  persist();
  renderAll();
  if (dom.settingsDialog.open) renderSettings();
  showToast(`Imported ${events.length} events from pasted text.`, 'success');
}

async function syncCalendarSubscription(id, manual, silent) {
  const calendar = state.calendars.find(item => item.id === id);
  if (!calendar || calendar.source === 'paste') return;
  calendar.syncing = true;
  calendar.error = '';
  if (!silent && dom.settingsDialog.open) renderSettings();

  try {
    const text = await window.BCA_ICS.fetchText(calendar.url);
    const now = Date.now();
    calendar.events = sanitizeCalendarEvents(window.BCA_ICS.parse(text, {
      from: now - 31 * 86400000,
      to: now + 400 * 86400000
    }));
    calendar.lastSync = Date.now();
    calendar.error = '';
    if (manual) showToast(`${calendar.name}: ${calendar.events.length} events loaded.`, 'success');
  } catch (error) {
    calendar.error = error.message || 'Calendar could not be read.';
    if (manual) showToast(calendar.error, 'error');
  } finally {
    calendar.syncing = false;
    persist();
    if (!silent) {
      renderAll();
      if (dom.settingsDialog.open) renderSettings();
    }
  }
}

async function refreshAllCalendars(manual, silent) {
  const list = state.calendars.filter(calendar => calendar.source !== 'paste' && calendar.enabled !== false);
  if (!list.length) {
    if (manual) showToast('No linked calendars to refresh.', 'info');
    return;
  }
  for (const calendar of list) {
    // Sequential requests keep the relays from throttling parallel fetches.
    await syncCalendarSubscription(calendar.id, false, true);
  }
  persist();
  renderAll();
  if (dom.settingsDialog.open) renderSettings();
  if (manual) showToast('Calendars refreshed.', 'success');
}

function removeCalendarSubscription(id) {
  const calendar = state.calendars.find(item => item.id === id);
  if (!calendar) return;
  state.calendars = state.calendars.filter(item => item.id !== id);
  persist();
  renderAll();
  if (dom.settingsDialog.open) renderSettings();
  showToast(`${calendar.name} removed.`, 'success');
}

function startCalendarRefresh() {
  if (state.calendarTimer) clearInterval(state.calendarTimer);
  state.calendarTimer = setInterval(() => {
    if (state.cloud.user && state.firebase) {
      refreshCalendar().catch(() => { });
    }
  }, 30 * 1000);

  // Imported .ics feeds are local-first, so they refresh whether or not a
  // Firebase account is connected.
  const stale = state.calendars.some(calendar =>
    calendar.source !== 'paste' && (!calendar.lastSync || Date.now() - calendar.lastSync > 30 * 60 * 1000));
  if (stale) {
    setTimeout(() => { refreshAllCalendars(false, true).catch(() => { }); }, 1500);
  }
  setInterval(() => {
    if (!document.hidden) refreshAllCalendars(false, true).catch(() => { });
  }, 30 * 60 * 1000);
}

async function refreshCalendar() {
  if (state.cloud.calendarBusy) return;
  state.cloud.calendarBusy = true;
  try {
    const token = await getCalendarAccessToken();
    const now = new Date().toISOString();
    const end = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(now)}&timeMax=${encodeURIComponent(end)}&singleEvents=true&orderBy=startTime&maxResults=50`;
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error(`Calendar returned ${response.status}`);
    const payload = await response.json();
    state.cloud.calendarUser = state.cloud.user.email || '';
    state.cloud.calendarError = null;
    renderCurrentView();
  } catch (error) {
    console.warn('Calendar refresh failed', error);
    state.cloud.calendarError = 'Calendar could not be refreshed. Re-link Google Calendar.';
  } finally {
    state.cloud.calendarBusy = false;
  }
}

async function getCalendarAccessToken() {
  const firebaseApi = state.firebase;
  if (!firebaseApi) throw new Error('Firebase not initialized.');

  const user = firebaseApi.auth.currentUser;
  if (!user) throw new Error('No signed-in user.');

  // Use a cached token if we have one.
  if (state.cloud.calendarToken) return state.cloud.calendarToken;

  const provider = new window.firebase.auth.GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
  provider.setCustomParameters({ prompt: 'consent' });
  const result = await window.firebase.auth().reauthenticateWithPopup(user, provider);
  const credential = window.firebase.auth.GoogleAuthProvider.credentialFromResult(result);
  if (!credential || !credential.accessToken) {
    throw new Error('Could not obtain Calendar access token. Please try signing in with Google again.');
  }
  state.cloud.calendarToken = credential.accessToken;
  return credential.accessToken;
}

async function openCalendarLink() {
  if (!state.cloud.user) {
    showToast('Sign in first to link Google Calendar.', 'info');
    return;
  }
  if (!state.firebase) {
    showToast('Firebase not initialized.', 'error');
    return;
  }
  try {
    const user = state.firebase.auth.currentUser;
    if (!user) throw new Error('No signed-in user.');
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
    provider.setCustomParameters({ prompt: 'consent' });
    const result = await user.linkWithPopup(provider);
    const credential = window.firebase.auth.GoogleAuthProvider.credentialFromResult(result);
    if (!credential || !credential.accessToken) {
      throw new Error('Could not obtain Calendar access token.');
    }
    state.cloud.calendarToken = credential.accessToken;
    state.cloud.calendarError = null;
    window.open('https://calendar.google.com', '_blank', 'noopener noreferrer');
    showToast('Google Calendar linked and opened.', 'success');
  } catch (error) {
    console.warn('Calendar link failed', error);
    if (error.code === 'auth/cancelled-popup-request') {
      state.cloud.calendarError = 'Popup was blocked or cancelled. Please allow popups for this site and try again.';
    } else {
      state.cloud.calendarError = error.message || 'Could not link Calendar.';
    }
    showToast(state.cloud.calendarError, 'error');
  }
}

async function openYoutubeLink() {
  if (!state.cloud.user) {
    showToast('Sign in first to link YouTube.', 'info');
    return;
  }
  if (!state.firebase) {
    showToast('Firebase not initialized.', 'error');
    return;
  }
  try {
    const user = state.firebase.auth.currentUser;
    if (!user) throw new Error('No signed-in user.');
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/youtube');
    provider.setCustomParameters({ prompt: 'consent' });
    const result = await user.linkWithPopup(provider);
    const credential = window.firebase.auth.GoogleAuthProvider.credentialFromResult(result);
    if (!credential || !credential.accessToken) {
      throw new Error('Could not obtain YouTube access token.');
    }
    state.cloud.youtubeToken = credential.accessToken;
    state.cloud.youtubeError = null;
    window.open('https://www.youtube.com', '_blank', 'noopener noreferrer');
    showToast('YouTube linked and opened.', 'success');
  } catch (error) {
    console.warn('YouTube link failed', error);
    if (error.code === 'auth/cancelled-popup-request') {
      state.cloud.youtubeError = 'Popup was blocked or cancelled. Please allow popups for this site and try again.';
    } else {
      state.cloud.youtubeError = error.message || 'Could not link YouTube.';
    }
    showToast(state.cloud.youtubeError, 'error');
  }
}

function exposeDebugApi() {
  window.BCAChrono = {
    state,
    getTimerModel,
    checkClassEndingAlert,
    periodThatJustEnded,
    renderAll,
    renderCurrentView,
    loadWeather,
    loadAbsences,
    loadBusData,
    loadBusDetail,
    loadLunch,
    setBusTab,
    renderBus,
    mybca: window.BCA_MYBCA || null,
    printSchedule,
    openClassDialog,
    openSettings,
    openPlannerDialog,
    openPlannerImport,
    openSchoologyImport,
    parsePlannerImport,
    renderAi,
    convertSchoologyText,
    parseSchoologyOutput: window.BCA_AI ? window.BCA_AI.parseSchoologyOutput : null,
    ai: window.BCA_AI || null,
    getDateImpact,
    getDisplayedWeekDates,
    getDisplayedMonthAnchor,
    getPlannerItemsForDate,
    getNextSchoolDay,
    shiftWeek,
    shiftMonth,
    resetWeek,
    resetMonth,
    getScheduleSummary: () => summarizeSchedule(state.schedule),
    parsePowerSchoolText: window.parsePowerSchoolText,
    extractAbsences: window.extractAbsences,
    absencesAffectingSchedule: window.absencesAffectingSchedule
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}




/* --------------------------------------------------------------------------
   Auto-Activating Mobile / Portrait Mode Controller
   Activates when viewport width <= 820px OR aspect ratio is taller than 1:1.
   -------------------------------------------------------------------------- */
(function initMobileMode() {
  const mq = window.matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)');

  function applyMobileFlag() {
    document.documentElement.dataset.mobile = mq.matches ? 'true' : 'false';
  }
  applyMobileFlag();
  if (mq.addEventListener) mq.addEventListener('change', applyMobileFlag);
  else if (mq.addListener) mq.addListener(applyMobileFlag);

  const moreBtn = document.getElementById('mobile-more-btn');
  const moreSheet = document.getElementById('mobile-more-sheet');
  const moreBackdrop = document.getElementById('mobile-more-backdrop');

  function setMoreOpen(open) {
    if (!moreBtn || !moreSheet || !moreBackdrop) return;
    moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    moreSheet.hidden = !open;
    moreBackdrop.hidden = !open;
  }

  function syncMobileActiveTab() {
    const hashRoute = (window.location.hash || '#/today').replace(/^#\/?/, '').split(/[/?]/)[0] || 'today';
    if (document.documentElement.dataset.mobile === 'true' && hashRoute === 'ai') {
      window.location.hash = '#/today';
      return;
    }
    const secondaryRoutes = new Set(['bus', 'month', 'import']);
    document.querySelectorAll('#mobile-tab-bar .mobile-tab[data-route], #mobile-more-sheet .mobile-sheet-item[data-route]').forEach(el => {
      el.classList.toggle('is-active', el.dataset.route === hashRoute);
    });
    if (moreBtn) {
      moreBtn.classList.toggle('is-active', secondaryRoutes.has(hashRoute));
    }
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      const isOpen = moreBtn.getAttribute('aria-expanded') === 'true';
      setMoreOpen(!isOpen);
    });
  }
  if (moreBackdrop) {
    moreBackdrop.addEventListener('click', () => setMoreOpen(false));
  }
  if (moreSheet) {
    moreSheet.addEventListener('click', e => {
      if (e.target.closest('.mobile-sheet-item')) setMoreOpen(false);
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMoreOpen(false);
  });
  window.addEventListener('hashchange', () => {
    setMoreOpen(false);
    syncMobileActiveTab();
  });

  document.addEventListener('click', e => {
    const dayBtn = e.target.closest('[data-mobile-week-day]');
    if (dayBtn) {
      state.mobileWeekDay = dayBtn.dataset.mobileWeekDay;
      if (typeof renderCurrentView === 'function') renderCurrentView();
      return;
    }
    const monthDayBtn = e.target.closest('[data-mobile-month-day]');
    if (monthDayBtn) {
      state.mobileMonthDate = monthDayBtn.dataset.mobileMonthDay;
      if (typeof renderCurrentView === 'function') renderCurrentView();
      return;
    }
    if (e.target.closest('[data-home-go-lunch]')) {
      state.bus.tab = 'lunch';
      window.location.hash = '#/bus';
      return;
    }
    if (e.target.closest('[data-home-go-bus]')) {
      state.bus.tab = 'buses';
      window.location.hash = '#/bus';
      return;
    }
    const specialBtn = e.target.closest('[data-special-theme-pick]');
    if (specialBtn) {
      setSpecialTheme(specialBtn.dataset.specialThemePick);
    }
  });

  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-mobile-planner-filter]');
    if (!sel) return;
    const key = sel.dataset.mobilePlannerFilter;
    if (key === 'kind') state.plannerFilter.kind = sel.value;
    else if (key === 'course') state.plannerFilter.course = sel.value;
    else if (key === 'month') state.plannerFilter.month = sel.value;
    if (typeof renderCurrentView === 'function') renderCurrentView();
  });

  syncMobileActiveTab();
})();
