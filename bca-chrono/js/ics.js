/* --------------------------------------------------------------------------
   BCA Chrono - dependency-free iCalendar (.ics) reader
   Handles webcal:// feeds, Google/Apple/Outlook exports, recurring events,
   all-day events, time zones, and EXDATE/RECURRENCE-ID overrides.
   Exposed as window.BCA_ICS.
   -------------------------------------------------------------------------- */
(function () {
  'use strict';

  var MAX_OCCURRENCES = 400;
  var MAX_LOOP = 4000;
  var MAX_EVENTS = 1200;

  var WINDOWS_TZ = {
    'EASTERN STANDARD TIME': 'America/New_York',
    'CENTRAL STANDARD TIME': 'America/Chicago',
    'MOUNTAIN STANDARD TIME': 'America/Denver',
    'PACIFIC STANDARD TIME': 'America/Los_Angeles',
    'GMT STANDARD TIME': 'Europe/London',
    'GMT STANDARD TIME 2': 'Europe/London',
    'UTC': 'UTC'
  };

  /* ------------------------------ text helpers ------------------------------ */

  function unfold(text) {
    // RFC 5545 line folding: a CRLF followed by a space or tab continues a line.
    return String(text || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n[ \t]/g, '');
  }

  function unescapeText(value) {
    return String(value == null ? '' : value)
      .replace(/\\[nN]/g, '\n')
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .replace(/\\\\/g, '\\');
  }

  function clampText(value, max) {
    var text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    if (text.length > max) text = text.slice(0, max - 1) + '\u2026';
    return text;
  }

  function parseProperty(line) {
    var idx = line.indexOf(':');
    if (idx < 0) return null;
    var head = line.slice(0, idx);
    var value = line.slice(idx + 1);
    var parts = head.split(';');
    var name = String(parts.shift() || '').toUpperCase();
    var params = {};
    parts.forEach(function (part) {
      var eq = part.indexOf('=');
      if (eq < 0) {
        if (part) params[part.toUpperCase()] = true;
        return;
      }
      var key = part.slice(0, eq).toUpperCase();
      var raw = part.slice(eq + 1).replace(/^"|"$/g, '');
      params[key] = raw;
    });
    return { name: name, params: params, value: value };
  }

  /* -------------------------------- time zones ------------------------------ */

  function canonicalTimeZone(tzid) {
    if (!tzid) return '';
    var clean = String(tzid).replace(/^\/+/, '').replace(/^"(.*)"$/, '$1').trim();
    if (!clean) return '';
    var upper = clean.toUpperCase();
    if (WINDOWS_TZ[upper]) return WINDOWS_TZ[upper];
    return clean;
  }

  function zoneOffsetMs(timestamp, timeZone) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone,
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      var parts = dtf.formatToParts(new Date(timestamp));
      var map = {};
      parts.forEach(function (part) {
        if (part.type !== 'literal') map[part.type] = part.value;
      });
      var hour = Number(map.hour);
      if (hour === 24) hour = 0;
      var asUTC = Date.UTC(
        Number(map.year),
        Number(map.month) - 1,
        Number(map.day),
        hour,
        Number(map.minute),
        Number(map.second)
      );
      return asUTC - timestamp;
    } catch (error) {
      return 0;
    }
  }

  function zonedToUtc(year, month, day, hour, minute, second, timeZone) {
    var wall = Date.UTC(year, month - 1, day, hour, minute, second);
    if (!timeZone || timeZone === 'UTC' || timeZone === 'Z') return wall;
    var guess = wall;
    for (var i = 0; i < 3; i += 1) {
      var offset = zoneOffsetMs(guess, timeZone);
      var next = wall - offset;
      if (next === guess) break;
      guess = next;
    }
    return guess;
  }

  /* --------------------------------- dates ---------------------------------- */

  function parseIcsDate(value, params) {
    var text = String(value || '').trim();
    if (!text) return null;

    var isDate = params && String(params.VALUE || '').toUpperCase() === 'DATE';

    // Date only: 20261103
    var dateMatch = text.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (dateMatch || isDate) {
      var dm = text.match(/^(\d{4})(\d{2})(\d{2})/);
      if (!dm) return null;
      return {
        timestamp: new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3])).getTime(),
        allDay: true
      };
    }

    // Date-time: 20261103T083000[Z]
    var dtMatch = text.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/i);
    if (!dtMatch) {
      // Some feeds use "2026-11-03T08:30:00"
      var iso = Date.parse(text);
      if (!isNaN(iso)) return { timestamp: iso, allDay: false };
      return null;
    }

    var year = Number(dtMatch[1]);
    var month = Number(dtMatch[2]);
    var day = Number(dtMatch[3]);
    var hour = Number(dtMatch[4]);
    var minute = Number(dtMatch[5]);
    var second = Number(dtMatch[6]);

    if (dtMatch[7]) {
      return { timestamp: Date.UTC(year, month - 1, day, hour, minute, second), allDay: false };
    }

    var tzid = canonicalTimeZone(params && (params.TZID || params.tzid));
    if (tzid) {
      return { timestamp: zonedToUtc(year, month, day, hour, minute, second, tzid), allDay: false };
    }

    // Floating time: interpret in the device's local zone.
    return { timestamp: new Date(year, month - 1, day, hour, minute, second).getTime(), allDay: false };
  }

  function parseDuration(value) {
    var text = String(value || '').trim().toUpperCase();
    if (!text) return 0;
    var match = text.match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
    if (!match) return 0;
    var ms = 0;
    if (match[2]) ms += Number(match[2]) * 7 * 86400000;
    if (match[3]) ms += Number(match[3]) * 86400000;
    if (match[4]) ms += Number(match[4]) * 3600000;
    if (match[5]) ms += Number(match[5]) * 60000;
    if (match[6]) ms += Number(match[6]) * 1000;
    if (match[1] === '-') ms = -ms;
    return ms;
  }

  function dateKeyOf(timestamp) {
    var date = new Date(timestamp);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  /* ------------------------------- recurrence ------------------------------- */

  var DAY_CODES = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

  function parseRRule(value) {
    var out = {};
    String(value || '').split(';').forEach(function (part) {
      var eq = part.indexOf('=');
      if (eq < 0) return;
      out[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
    });
    return out;
  }

  function parseExDates(values, params) {
    var out = [];
    values.forEach(function (raw) {
      parseListValue(raw).forEach(function (item) {
        var parsed = parseIcsDate(item, params);
        if (parsed) out.push(parsed.timestamp);
      });
    });
    return out;
  }

  function parseListValue(value) {
    // Split on commas that are not escaped.
    var parts = [];
    var current = '';
    var escaped = false;
    String(value || '').split('').forEach(function (ch) {
      if (escaped) {
        current += ch;
        escaped = false;
        return;
      }
      if (ch === '\\') {
        escaped = true;
        current += ch;
        return;
      }
      if (ch === ',') {
        parts.push(current);
        current = '';
        return;
      }
      current += ch;
    });
    parts.push(current);
    return parts.map(function (part) { return part.trim(); }).filter(Boolean);
  }

  function wallParts(timestamp, tzid) {
    if (tzid && tzid !== 'UTC') {
      try {
        var dtf = new Intl.DateTimeFormat('en-US', {
          timeZone: tzid,
          hour12: false,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        var parts = dtf.formatToParts(new Date(timestamp));
        var map = {};
        parts.forEach(function (part) {
          if (part.type !== 'literal') map[part.type] = part.value;
        });
        var hour = Number(map.hour);
        if (hour === 24) hour = 0;
        return {
          y: Number(map.year),
          m: Number(map.month),
          d: Number(map.day),
          h: hour,
          mi: Number(map.minute),
          s: Number(map.second)
        };
      } catch (error) {
        // Fall through to local time when the zone name is unknown.
      }
    }
    if (tzid === 'UTC') {
      var utc = new Date(timestamp);
      return {
        y: utc.getUTCFullYear(),
        m: utc.getUTCMonth() + 1,
        d: utc.getUTCDate(),
        h: utc.getUTCHours(),
        mi: utc.getUTCMinutes(),
        s: utc.getUTCSeconds()
      };
    }
    var local = new Date(timestamp);
    return {
      y: local.getFullYear(),
      m: local.getMonth() + 1,
      d: local.getDate(),
      h: local.getHours(),
      mi: local.getMinutes(),
      s: local.getSeconds()
    };
  }

  function fromWallParts(parts, tzid) {
    if (tzid && tzid !== 'UTC') {
      return zonedToUtc(parts.y, parts.m, parts.d, parts.h, parts.mi, parts.s, tzid);
    }
    if (tzid === 'UTC') {
      return Date.UTC(parts.y, parts.m - 1, parts.d, parts.h, parts.mi, parts.s);
    }
    return new Date(parts.y, parts.m - 1, parts.d, parts.h, parts.mi, parts.s).getTime();
  }

  function addWallDays(base, days, tzid) {
    var wall = wallParts(base, tzid);
    var shifted = new Date(Date.UTC(wall.y, wall.m - 1, wall.d + days));
    return fromWallParts({
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      h: wall.h,
      mi: wall.mi,
      s: wall.s
    }, tzid);
  }

  function addWallMonths(base, months, dayOverride, tzid) {
    var wall = wallParts(base, tzid);
    var day = dayOverride || wall.d;
    var shifted = new Date(Date.UTC(wall.y, wall.m - 1 + months, day));
    if (shifted.getUTCDate() !== day) return null;
    return fromWallParts({
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      h: wall.h,
      mi: wall.mi,
      s: wall.s
    }, tzid);
  }

  function addWallYears(base, years, tzid) {
    var wall = wallParts(base, tzid);
    var shifted = new Date(Date.UTC(wall.y + years, wall.m - 1, wall.d));
    if (shifted.getUTCMonth() !== wall.m - 1) return null;
    return fromWallParts({
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      h: wall.h,
      mi: wall.mi,
      s: wall.s
    }, tzid);
  }

  function occurrenceStarts(master, rrule, from, to) {
    var starts = [];
    var start = master.start;
    var tzid = master.tzid || '';
    var duration = Math.max(0, master.end - master.start);
    var interval = Math.max(1, parseInt(rrule.INTERVAL, 10) || 1);
    var count = Math.max(0, parseInt(rrule.COUNT, 10) || 0);
    var untilParsed = rrule.UNTIL ? parseIcsDate(rrule.UNTIL, {}) : null;
    var until = untilParsed ? untilParsed.timestamp : Infinity;
    var freq = String(rrule.FREQ || '').toUpperCase();
    var byDay = String(rrule.BYDAY || '').split(',').map(function (code) {
      return DAY_CODES[code.trim().slice(-2).toUpperCase()];
    }).filter(function (day) { return day !== undefined; });
    var byMonthDay = String(rrule.BYMONTHDAY || '').split(',').map(function (n) {
      return parseInt(n, 10);
    }).filter(function (n) { return !isNaN(n); });

    if (!freq) return [start];

    var generated = 0;

    function consider(timestamp) {
      if (count && generated >= count) return false;
      if (timestamp > until) return false;
      generated += 1;
      if (timestamp + duration < from) return true;
      if (timestamp > to) return false;
      starts.push(timestamp);
      return starts.length < MAX_OCCURRENCES;
    }

    var loop = 0;

    if (freq === 'WEEKLY' && byDay.length) {
      var wall = wallParts(start, tzid);
      var baseDayIndex = new Date(Date.UTC(wall.y, wall.m - 1, wall.d)).getUTCDay(); // 0 = Sunday
      var sortedDays = byDay.slice().sort(function (a, b) { return a - b; });
      while (loop < MAX_LOOP && starts.length < MAX_OCCURRENCES) {
        for (var d = 0; d < sortedDays.length; d += 1) {
          var relativeDays = (sortedDays[d] - baseDayIndex) + loop * 7 * interval;
          if (relativeDays < 0) continue;
          var occurrence = addWallDays(start, relativeDays, tzid);
          if (!consider(occurrence)) return starts;
        }
        loop += 1;
        if (loop * 7 * interval > 5000) break;
      }
      return starts;
    }

    while (loop < MAX_LOOP && starts.length < MAX_OCCURRENCES) {
      var cursor = null;
      if (freq === 'DAILY') {
        cursor = addWallDays(start, loop * interval, tzid);
      } else if (freq === 'WEEKLY') {
        cursor = addWallDays(start, loop * interval * 7, tzid);
      } else if (freq === 'MONTHLY') {
        cursor = addWallMonths(start, loop * interval, byMonthDay.length ? byMonthDay[0] : null, tzid);
      } else if (freq === 'YEARLY') {
        cursor = addWallYears(start, loop * interval, tzid);
      } else {
        break;
      }

      if (cursor == null) {
        loop += 1;
        continue;
      }
      if (cursor > to) break;
      if (!consider(cursor)) break;
      loop += 1;
    }
    return starts;
  }

  /* --------------------------------- parsing -------------------------------- */

  function createEvent(index) {
    return {
      index: index,
      uid: '',
      summary: '',
      description: '',
      location: '',
      url: '',
      start: null,
      end: null,
      allDay: false,
      tzid: '',
      rrule: null,
      exdates: [],
      recurrenceId: null
    };
  }

  function finalizeEvent(raw) {
    var summary = clampText(unescapeText(raw.summary) || 'Untitled event', 200);
    var start = raw.start;
    var end = raw.end;
    if (end == null) {
      end = start + (raw.allDay ? 86400000 : 3600000);
    }
    if (end < start) end = start + (raw.allDay ? 86400000 : 3600000);
    return {
      uid: clampText(raw.uid || '', 200),
      summary: summary,
      description: clampText(unescapeText(raw.description), 400),
      location: clampText(unescapeText(raw.location), 120),
      url: String(raw.url || '').trim().slice(0, 500),
      start: start,
      end: end,
      allDay: !!raw.allDay,
      tzid: raw.tzid || '',
      rrule: raw.rrule,
      exdates: raw.exdates,
      recurrenceId: raw.recurrenceId
    };
  }

  function parse(text, options) {
    var opts = options || {};
    var from = Number(opts.from) || (Date.now() - 31 * 86400000);
    var to = Number(opts.to) || (Date.now() + 400 * 86400000);
    var lines = unfold(text).split('\n');
    var rawEvents = [];
    var current = null;
    var inEvent = false;
    var eventIndex = 0;

    lines.forEach(function (line) {
      if (!line) return;
      var prop = parseProperty(line);
      if (!prop) return;

      if (prop.name === 'BEGIN' && String(prop.value).trim().toUpperCase() === 'VEVENT') {
        inEvent = true;
        current = createEvent(eventIndex);
        eventIndex += 1;
        return;
      }
      if (prop.name === 'END' && String(prop.value).trim().toUpperCase() === 'VEVENT') {
        if (current && current.start != null) rawEvents.push(current);
        inEvent = false;
        current = null;
        return;
      }
      if (!inEvent || !current) return;

      switch (prop.name) {
        case 'UID':
          current.uid = prop.value;
          break;
        case 'SUMMARY':
          current.summary = prop.value;
          break;
        case 'DESCRIPTION':
          current.description = prop.value;
          break;
        case 'LOCATION':
          current.location = prop.value;
          break;
        case 'URL':
          current.url = prop.value;
          break;
        case 'DTSTART': {
          var start = parseIcsDate(prop.value, prop.params);
          if (start) {
            current.start = start.timestamp;
            current.allDay = start.allDay;
            var startText = String(prop.value).trim();
            current.tzid = prop.params && prop.params.TZID
              ? canonicalTimeZone(prop.params.TZID)
              : (/Z$/i.test(startText) ? 'UTC' : '');
          }
          break;
        }
        case 'DTEND': {
          var end = parseIcsDate(prop.value, prop.params);
          if (end) current.end = end.timestamp;
          break;
        }
        case 'DURATION':
          if (current.start != null) current.end = current.start + parseDuration(prop.value);
          break;
        case 'RRULE':
          current.rrule = parseRRule(prop.value);
          break;
        case 'EXDATE':
          current.exdates = current.exdates.concat(parseExDates(parseListValue(prop.value), prop.params));
          break;
        case 'RECURRENCE-ID': {
          var rid = parseIcsDate(prop.value, prop.params);
          if (rid) current.recurrenceId = rid.timestamp;
          break;
        }
        default:
          break;
      }
    });

    var masters = [];
    var overrides = [];
    rawEvents.forEach(function (raw) {
      var event = finalizeEvent(raw);
      if (event.recurrenceId != null) overrides.push(event);
      else masters.push(event);
    });

    var overrideKeys = {};
    overrides.forEach(function (event) {
      overrideKeys[event.uid + '::' + event.start] = true;
      overrideKeys[event.uid + '::' + event.recurrenceId] = true;
      if (event.rrule) {
        // An override with its own rule should still expand, but it replaces
        // the parent occurrence starting at recurrenceId.
        masters.push(event);
      }
    });

    var output = [];

    masters.forEach(function (master) {
      var exdates = {};
      master.exdates.forEach(function (ts) { exdates[ts] = true; });

      if (!master.rrule) {
        if (master.end >= from && master.start <= to) output.push(master);
        return;
      }

      occurrenceStarts(master, master.rrule, from, to).forEach(function (start) {
        if (exdates[start]) return;
        if (overrideKeys[master.uid + '::' + start]) return;
        var shifted = Object.assign({}, master, {
          start: start,
          end: start + (master.end - master.start)
        });
        output.push(shifted);
      });
    });

    overrides.forEach(function (event) {
      if (event.end >= from && event.start <= to) output.push(event);
    });

    output.sort(function (a, b) { return a.start - b.start || a.summary.localeCompare(b.summary); });

    // Deduplicate identical events that some exports include twice.
    var seen = {};
    return output.filter(function (event) {
      var key = event.uid + '::' + event.start + '::' + event.summary;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    }).slice(0, MAX_EVENTS);
  }

  /* -------------------------------- fetching -------------------------------- */

  // Public readers, tried in order. Jina first because it is the most reliable
  // from browsers; the classic CORS proxies are kept as backups.
  var PROXIES = [
    function (url) { return 'https://r.jina.ai/' + encodeURI(url); },
    function (url) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url); },
    function (url) { return 'https://corsproxy.io/?url=' + encodeURIComponent(url); },
    function (url) { return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(url); }
  ];

  // Returns only the VCALENDAR block so relay wrappers (titles, markdown,
  // error pages) never reach the parser.
  function extractIcs(text) {
    var raw = String(text || '');
    var start = raw.search(/BEGIN:VCALENDAR/i);
    if (start < 0) return '';
    var body = raw.slice(start);
    var end = body.search(/END:VCALENDAR/i);
    if (end >= 0) body = body.slice(0, end + 'END:VCALENDAR'.length);
    return body;
  }

  async function request(url, ms) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, ms);
    try {
      return await fetch(url, { cache: 'no-store', signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  function normalizeUrl(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    if (/^webcal:\/\//i.test(text)) text = 'https://' + text.replace(/^webcal:\/\//i, '');
    if (/^webcals:\/\//i.test(text)) text = 'https://' + text.replace(/^webcals:\/\//i, '');
    // Many old feeds use http:// - upgrade to avoid mixed-content blocks.
    if (/^http:\/\//i.test(text)) text = 'https://' + text.replace(/^http:\/\//i, '');
    try {
      var parsed = new URL(text);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
      return parsed.toString();
    } catch (error) {
      return '';
    }
  }

  async function readResponse(response) {
    var text = await response.text();
    var ics = extractIcs(text);
    if (!ics) {
      throw new Error('That link did not return an iCalendar (.ics) file.');
    }
    return ics;
  }

  // Calendar hosts that never allow browser (CORS) access. Skipping the direct
  // attempt keeps the console clean and saves a few seconds per refresh.
  var DIRECT_BLOCKED_HOST = /(^|\.)calendar\.google\.com$|(^|\.)icloud\.com$|(^|\.)outlook\.(com|office365\.com)$/i;

  async function fetchText(rawUrl) {
    var url = normalizeUrl(rawUrl);
    if (!url) throw new Error('Enter a valid webcal:// or https:// .ics link.');

    var host = '';
    try { host = new URL(url).hostname; } catch (error) { host = ''; }

    // 1. Direct request. Works for feeds that allow browser access.
    if (!DIRECT_BLOCKED_HOST.test(host)) {
      try {
        var direct = await request(url, 8000);
        if (direct.ok) return await readResponse(direct);
      } catch (error) {
        // Almost always a CORS block - fall through to relays.
      }
    }

    // 2. Public readers. Calendar servers rarely send Access-Control-Allow-Origin.
    var lastError = null;
    for (var i = 0; i < PROXIES.length; i += 1) {
      try {
        var relayed = await request(PROXIES[i](url), i === 0 ? 12000 : 8000);
        if (!relayed.ok) {
          lastError = new Error('Calendar relay returned ' + relayed.status + '.');
          continue;
        }
        return await readResponse(relayed);
      } catch (error) {
        lastError = error;
      }
    }

    throw new Error('Could not read that calendar. It may be private or offline, or your browser blocked the request. You can paste the .ics text instead.');
  }

  window.BCA_ICS = {
    parse: parse,
    fetchText: fetchText,
    normalizeUrl: normalizeUrl,
    dateKeyOf: dateKeyOf,
    parseIcsDate: parseIcsDate
  };
})();
