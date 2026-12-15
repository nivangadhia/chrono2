# BCA Chrono

**BCA Chrono** is a fast, mobile-first Progressive Web App (PWA) for Bergen County Academies students — combining a live bell countdown, PowerSchool schedule importer, real-time faculty absences, bus & lunch tracker, planner, and customizable themes.

**Live App:** https://bca-chrono.web.app

---

## Features

- **Fluid Home Dashboard:** Automatically adapts by time of day — prioritizing morning absences & lunch, active class countdowns during school hours, bus tracking at dismissal (4:00–5:00 PM), next-day lunch on evenings/weekends, and a late-night wind-down screen (10:00 PM–4:00 AM).
- **Live Bell Clock & Week Timetable:** Real-time countdown with rolling odometer digits, full-day/half-day bell modes, subtle in-session class highlighting, and one-paste PowerSchool schedule import.
- **Live Faculty Absences:** Synced automatically to Firebase Firestore from the official BCA Class Cancellation Google Doc, with stale-date detection when the doc hasn't been updated for the current day.
- **Buses & Lunch:** Starred bus pinning, live bus status, and daily cafeteria menu.
- **Planner & Month Calendar:** Clean iOS-style month view, assignment/event tracking, and `.ics` calendar feed imports.
- **AI Studio (Desktop):** Optional Bring-Your-Own-Key Gemini study tools (tutor, math solver, planner AI, practice tests).
- **11 Themes + Light/Dark Mode:**
  - **Standard** (with custom accent colorways)
  - **Apple Liquid Glass** (physics-based Snell refraction, chromatic dispersion, draggable vertical/horizontal tab pills, grab-to-morph toggles & sliders)
  - **Google Pixel** (Material 3 Expressive)
  - **Seasonal & Easter Egg Themes:** Christmas, New Year's, Diwali, Halloween, Thanksgiving, Hacker, Code, and Minimalist — with optional monthly auto-activation and dynamic theme-aware PWA app icons.
- **Mobile-First PWA:** Auto-activates mobile layout on portrait/narrow screens, installable on iOS, Android, Windows, and macOS with offline service worker caching.

---

## Project Structure

```text
.
├── bca-chrono/                        # Web app (deployed to Firebase Hosting)
│   ├── index.html                     # App shell, views, and Settings modal
│   ├── manifest.webmanifest           # Base PWA manifest (dynamically themed at runtime)
│   ├── sw.js                          # Service worker for offline caching
│   ├── css/
│   │   ├── design.css                 # Core layout, components, and responsive rules
│   │   └── themes-special.css         # 10 Easter Egg & platform themes (Light + Dark)
│   ├── js/
│   │   ├── app.js                     # Core router, schedule, planner, settings, Firebase sync
│   │   ├── absences.js                # Live Firestore faculty absences listener
│   │   ├── parser.js                  # PowerSchool schedule parser
│   │   ├── mybca.js                   # Bus & lunch tracker
│   │   ├── weather.js                 # Hackensack local weather
│   │   ├── ics.js                     # External calendar (.ics / webcal) importer
│   │   ├── ai.js                      # Optional Gemini AI Studio integration
│   │   ├── notifications.js           # Bell warnings, calendar & bus alerts
│   │   ├── interactions.js            # Rolling digits, haptics, peek menus, confetti
│   │   ├── liquid-glass.js            # Snell's Law SVG refraction & spring physics engine
│   │   ├── themes-fx.js               # Theme orchestration, canvas FX, dynamic SVG/PNG icons
│   │   ├── pwa.js                     # Install prompt & service worker registration
│   │   ├── setup.js                   # Initial setup helpers
│   │   └── legal.js                   # Cookie & privacy dialogs
│   └── icons/                         # Static fallback PWA icons
├── sync/                              # Cloud faculty absence sync (Python + Playwright)
│   ├── chrono_absence_sync.py         # Scrapes BCA Google Doc -> pushes to Firestore
│   ├── chrono_auth_capture.py         # Captures @bergen.org session cookies & updates GitHub Secret
│   └── requirements.txt               # Python dependencies for sync
├── .github/workflows/
│   ├── chrono_sync_peak.yml           # Weekday morning peak continuous sync
│   └── chrono_sync_offpeak.yml        # School-hours periodic sync
├── firebase.json                      # Root Firestore config
├── firestore.rules                    # Firestore security rules
└── CLAUDE.md                          # Mandatory UI/UX design rules
```

---

## Deploying the Web App

```powershell
cd bca-chrono
firebase.cmd deploy --only hosting --project bcaschedule-904b3
```

---

## Cloud Absence Sync Setup

The absence sync runs automatically via GitHub Actions (`.github/workflows/chrono_sync_*.yml`) using two repository secrets:
- `FIREBASE_SERVICE_ACCOUNT_JSON` — Firebase Admin SDK service account JSON
- `CHROME_STATE_JSON` — Authenticated `@bergen.org` Google Workspace browser session

Whenever Google Workspace expires the session cookies, refresh them in one step:

```powershell
python sync/chrono_auth_capture.py
```

Sign in with your `@bergen.org` account until the absences document loads, press **Enter**, and press **Y** to automatically upload `CHROME_STATE_JSON` to GitHub Secrets and trigger a test sync.
