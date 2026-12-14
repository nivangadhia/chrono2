// --- BCA Chrono: myBCA mirror (buses + lunch) ---
// Live data comes from the same public service the myBCA app uses:
//   https://main-service-prod-oc1.mybca.link
// Bus positions are scraped by myBCA from the BCA bus spreadsheet and cached
// briefly; lunch menus come from Nutrislice and are filtered to the stations
// myBCA shows. Everything here is read-only and stays in this browser.

(function () {
  'use strict';

  const API_BASE = 'https://main-service-prod-oc1.mybca.link';
  const LUNCH_HISTORY_KEY = 'bca_chrono_lunch_history_v1';
  const BUS_STARS_KEY = 'bca_chrono_bus_stars_v1';
  const EXCLUDED_STATIONS = [3676, 3088, 3090]; // Milk & Condiments, So Deli, Extra Extra
  const MAX_ARCHIVE_DAYS = 90;
  const ET_ZONE = 'America/New_York';
  const ET_SCHOOL_DAYS = { Mon: true, Tue: true, Wed: true, Thu: true, Fri: true };

  const NUTRITION_FIELDS = [
    ['calories', 'Calories', 'kcal'],
    ['protein', 'Protein', 'g'],
    ['carbs', 'Carbs', 'g'],
    ['fat', 'Fat', 'g'],
    ['saturatedFat', 'Saturated fat', 'g'],
    ['transFat', 'Trans fat', 'g'],
    ['cholesterol', 'Cholesterol', 'mg'],
    ['sodium', 'Sodium', 'mg'],
    ['fiber', 'Fiber', 'g'],
    ['sugar', 'Sugar', 'g'],
    ['addedSugar', 'Added sugar', 'g'],
    ['potassium', 'Potassium', 'mg'],
    ['calcium', 'Calcium', 'mg'],
    ['iron', 'Iron', 'mg'],
    ['vitaminC', 'Vitamin C', 'mg'],
    ['vitaminA', 'Vitamin A', 'IU'],
    ['vitaminD', 'Vitamin D', 'mcg']
  ];

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn('Could not save myBCA cache', error);
    }
  }

  async function fetchJson(path, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 15000);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error(`myBCA responded with ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ------------------------------------------------------------------------
     Buses
     ------------------------------------------------------------------------ */

  async function fetchBusList() {
    const payload = await fetchJson('/api/bus/list', 12000);
    const data = payload && payload.data && typeof payload.data === 'object' ? payload.data : {};
    const buses = Object.keys(data)
      .map(name => ({ name, position: String(data[name] == null ? '' : data[name]).trim() }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      buses,
      count: buses.length,
      expiry: payload && payload.expiry ? payload.expiry : null,
      fetchedAt: Date.now()
    };
  }

  async function fetchBusInfo(name) {
    const payload = await fetchJson(`/api/bus/info?bus=${encodeURIComponent(name)}`, 12000);
    if (!payload) return { name, company: '', averageArrivalTime: '' };
    return {
      name: payload.name || name,
      company: (payload.company && payload.company.name) || '',
      averageArrivalTime: payload.averageArrivalTime || ''
    };
  }

  function parseUtcTimestamp(value) {
    const text = String(value || '').trim();
    if (!text) return 0;
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
    const stamp = Date.parse(hasZone ? text : `${text}Z`);
    return Number.isFinite(stamp) ? stamp : 0;
  }

  async function fetchBusHistory(name) {
    const payload = await fetchJson(`/api/bus/history?bus=${encodeURIComponent(name)}`, 15000);
    const rows = Array.isArray(payload) ? payload : [];
    return rows
      .map(row => ({
        busName: row.busName || name,
        position: String(row.busPosition || '').trim(),
        at: parseUtcTimestamp(row.arrivalTime)
      }))
      .filter(row => row.position && row.at);
  }

  function getStarredBuses() {
    const saved = readJson(BUS_STARS_KEY, []);
    return Array.isArray(saved) ? saved.filter(name => typeof name === 'string') : [];
  }

  function isBusStarred(name) {
    return getStarredBuses().indexOf(name) !== -1;
  }

  function setBusStarred(name, starred) {
    const current = getStarredBuses();
    const has = current.indexOf(name) !== -1;
    let next = current;
    if (starred && !has) next = current.concat(name);
    else if (!starred && has) next = current.filter(item => item !== name);
    if (next !== current) writeJson(BUS_STARS_KEY, next);
    return next;
  }

  /* ------------------------------------------------------------------------
     Lunch (Nutrislice, filtered like myBCA)
     ------------------------------------------------------------------------ */

  function sanitizeNutrition(info) {
    const output = {};
    if (!info || typeof info !== 'object') return output;
    NUTRITION_FIELDS.forEach(([key]) => {
      const value = info[key];
      if (typeof value === 'number' && Number.isFinite(value)) output[key] = value;
    });
    return output;
  }

  function normalizeLunchDay(rawDay) {
    const source = rawDay && typeof rawDay === 'object' ? rawDay : {};
    const items = Array.isArray(source.menuItems) ? source.menuItems : [];
    const stationNames = {};

    items.forEach(item => {
      if (!item || item.stationID == null) return;
      if (item.isSectionTitle || item.isStationHeader) {
        const label = String(item.text || '').trim();
        if (label) stationNames[item.stationID] = label;
      }
    });

    const clean = [];
    items.forEach(item => {
      if (!item || item.isSectionTitle || item.isStationHeader) return;
      const food = item.food;
      if (!food || !food.name) return;
      if (EXCLUDED_STATIONS.indexOf(Number(item.stationID)) !== -1) return;
      clean.push({
        id: food.id != null ? food.id : item.position,
        name: String(food.name),
        description: String(food.description || ''),
        category: String(item.category || ''),
        stationId: Number(item.stationID) || 0,
        station: stationNames[item.stationID] || String(item.category || 'Menu'),
        imageUrl: food.imageUrl || item.image || '',
        nutrition: sanitizeNutrition(food.nutritionInfo)
      });
    });

    const stations = [];
    clean.forEach(item => {
      let group = stations.find(entry => entry.id === item.stationId);
      if (!group) {
        group = { id: item.stationId, name: item.station, items: [] };
        stations.push(group);
      }
      group.items.push(item);
    });

    return { date: String(source.date || ''), items: clean, stations };
  }

  async function fetchLunchWeek() {
    const payload = await fetchJson('/api/lunch/week', 20000);
    const week = payload && payload.data ? payload.data : {};
    const days = (Array.isArray(week.days) ? week.days : []).map(normalizeLunchDay);
    return {
      startDate: String(week.startDate || ''),
      displayName: week.displayName || '',
      days,
      expiry: payload && payload.expiry ? payload.expiry : null,
      fetchedAt: Date.now()
    };
  }

  function readLunchHistory() {
    const saved = readJson(LUNCH_HISTORY_KEY, {});
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  }

  function getLunchHistory() {
    const history = readLunchHistory();
    return Object.keys(history)
      .map(date => history[date])
      .filter(entry => entry && entry.date && Array.isArray(entry.items))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  // Keep a local archive because the myBCA endpoint only serves the current
  // week. Days with no items are skipped so holidays do not overwrite menus.
  function archiveLunchWeek(week) {
    const history = readLunchHistory();
    let changed = false;

    (week && Array.isArray(week.days) ? week.days : []).forEach(day => {
      if (!day || !day.date || !day.items.length) return;
      const signature = day.items.map(item => item.name).join('|');
      const existing = history[day.date];
      if (existing && existing.signature === signature) return;

      history[day.date] = {
        date: day.date,
        signature,
        savedAt: Date.now(),
        items: day.items.map(item => ({
          name: item.name,
          description: item.description,
          category: item.category,
          station: item.station,
          stationId: item.stationId,
          imageUrl: item.imageUrl,
          nutrition: item.nutrition
        })),
        stations: day.stations.map(group => ({ id: group.id, name: group.name, count: group.items.length }))
      };
      changed = true;
    });

    const dates = Object.keys(history).sort().reverse();
    dates.slice(MAX_ARCHIVE_DAYS).forEach(date => {
      delete history[date];
      changed = true;
    });

    if (changed) writeJson(LUNCH_HISTORY_KEY, history);
    return getLunchHistory();
  }

  /* ------------------------------------------------------------------------
     Time helpers (myBCA caches faster during BCA dismissal windows)
     ------------------------------------------------------------------------ */

  function etParts(date) {
    const value = date || new Date();
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: ET_ZONE,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const parts = {};
      formatter.formatToParts(value).forEach(part => {
        if (part.type !== 'literal') parts[part.type] = part.value;
      });
      let hour = Number(parts.hour);
      if (hour === 24) hour = 0;
      return {
        weekday: parts.weekday || '',
        minutes: hour * 60 + Number(parts.minute || 0)
      };
    } catch (error) {
      return { weekday: '', minutes: value.getHours() * 60 + value.getMinutes() };
    }
  }

  function isDismissalWindow(date) {
    const parts = etParts(date);
    const schoolDay = !!ET_SCHOOL_DAYS[parts.weekday];
    const morning = parts.minutes >= 12 * 60 + 25 && parts.minutes <= 12 * 60 + 50;
    const afternoon = parts.minutes >= 16 * 60 && parts.minutes <= 16 * 60 + 30;
    return {
      active: schoolDay && (morning || afternoon),
      schoolDay,
      weekday: parts.weekday,
      minutes: parts.minutes
    };
  }

  function refreshDelay(date) {
    const parts = etParts(date);
    if (isDismissalWindow(date).active) return 15000;
    if (ET_SCHOOL_DAYS[parts.weekday] && parts.minutes >= 7 * 60 && parts.minutes <= 16 * 60 + 45) {
      return 60000;
    }
    return 5 * 60 * 1000;
  }

  function formatAverageArrival(value) {
    const match = String(value || '').match(/^(\d{1,2}):(\d{2})/);
    if (!match) return '';
    let hour = Number(match[1]);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour}:${match[2]} ${suffix}`;
  }

  window.BCA_MYBCA = {
    API_BASE,
    EXCLUDED_STATIONS,
    NUTRITION_FIELDS,
    fetchBusList,
    fetchBusInfo,
    fetchBusHistory,
    fetchLunchWeek,
    archiveLunchWeek,
    getLunchHistory,
    getStarredBuses,
    isBusStarred,
    setBusStarred,
    isDismissalWindow,
    refreshDelay,
    formatAverageArrival
  };
})();
