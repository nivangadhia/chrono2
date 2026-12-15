#!/usr/bin/env python3
"""
BCAway Teacher Absence Synchronization Engine
Monitors the BCA Class Cancellation Google Doc via headless Playwright,
parses the attendance schedule per BCAway standards, detects changes via
content fingerprinting, and synchronizes live state with Supabase.

Designed for GitHub Actions execution:
- Peak Window (11:00 UTC - 13:30 UTC): Continuous internal 60s polling loop.
- Off-Peak Window: Periodic single-shot execution every 10 minutes.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from typing import Any, Dict, List, Optional, Tuple

try:
    from zoneinfo import ZoneInfo
    EASTERN_TZ = ZoneInfo("America/New_York")
except Exception:
    import pytz  # type: ignore
    EASTERN_TZ = pytz.timezone("America/New_York")

import requests
from bs4 import BeautifulSoup

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# ---------------------------------------------------------------------------
# Configuration & Defaults
# ---------------------------------------------------------------------------

DEFAULT_DOC_URL = (
    "https://docs.google.com/document/d/e/2PACX-1vRkhySmwAiTtY88tcshckpV4F0vRrULccaGrYl_Sf2ubWpyyXA4l8c-KAOuMzSwFe-qyAQhLqXzVsbA/pub"
)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
CHROME_STATE_PATH = os.path.join(ROOT_DIR, "chrome_state.json")
DEBUG_DIR = os.path.join(ROOT_DIR, ".debug")

MONTH_NAME_TO_INT = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}

ALL_PERIODS = ["igs", "1", "2", "3", "4", "5", "6", "7", "8", "9"]


# ---------------------------------------------------------------------------
# Logging Utilities
# ---------------------------------------------------------------------------

def log(msg: str, level: str = "INFO") -> None:
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    now_et = datetime.now(EASTERN_TZ).strftime("%H:%M:%S ET")
    print(f"[{now_utc} | {now_et}] [{level.upper()}] {msg}", flush=True)


# ---------------------------------------------------------------------------
# Period & Attendance Normalization (BCAway Standard)
# ---------------------------------------------------------------------------

def normalize_periods(raw_value: Optional[str]) -> str:
    """
    Normalizes period descriptions into the BCAway canonical format:
    - 'all' / 'all day' / 'full day' -> 'igs, 1, 2, 3, 4, 5, 6, 7, 8, 9'
    - Ranges ('1-3') -> expanded to '1, 2, 3'
    - Standalone numbers ('5') -> '5'
    - 'igs' -> 'igs'
    - Ordered: 'igs' first (if present), followed by numerical periods 1-9.
    """
    if not raw_value:
        return ""

    text = (
        str(raw_value)
        .replace("\u2013", "-")
        .replace("\u2014", "-")
        .replace("\u00a0", " ")
        .strip()
    )

    if not text:
        return ""

    # Rule 1: 'All' / 'All day' / 'Full'
    if re.search(r"\ball\b", text, flags=re.IGNORECASE):
        return ", ".join(ALL_PERIODS)
    if re.search(r"\bfull\b", text, flags=re.IGNORECASE):
        return ", ".join(ALL_PERIODS)

    # Pre-normalize common connectors and words
    text = re.sub(r"\b(?:through|thru|to)\b", "-", text, flags=re.IGNORECASE)
    text = re.sub(r"&|\band\b|\+|\/|;", ",", text, flags=re.IGNORECASE)
    text = re.sub(r"\b(?:periods?|mods?|p\.?)\b", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*-\s*", "-", text)

    tokens = [t.strip().lower() for t in text.split(",") if t.strip()]
    periods: set[str] = set()

    for token in tokens:
        if token == "igs":
            periods.add("igs")
            continue

        # Numerical ranges: e.g. 1-4, 7-9
        range_match = re.match(r"^([1-9])-([1-9])$", token)
        if range_match:
            start, end = int(range_match.group(1)), int(range_match.group(2))
            if start <= end:
                for p in range(start, end + 1):
                    periods.add(str(p))
            continue

        # Single digit: 1-9
        if re.match(r"^[1-9]$", token):
            periods.add(token)
            continue

        # Standalone digits fallback inside token
        digits = re.findall(r"\b[1-9]\b", token)
        for d in digits:
            periods.add(d)

    if not periods:
        return ""

    # Sort: 'igs' first, then numerical periods 1 through 9
    sorted_periods: List[str] = []
    if "igs" in periods:
        sorted_periods.append("igs")

    for p in range(1, 10):
        if str(p) in periods:
            sorted_periods.append(str(p))

    return ", ".join(sorted_periods)


# ---------------------------------------------------------------------------
# Date Parsing
# ---------------------------------------------------------------------------

def parse_header_date(text: str) -> Optional[str]:
    """
    Extracts the absence date from document header text:
    Supports:
    - 'BCA Class Cancellation List ... October 6, 2026'
    - 'October 5, 2026'
    - 'Tuesday, October 6, 2026'
    - '10/6/2026'
    - Handles split digits like 'October 5, 2 026'
    Returns ISO date format 'YYYY-MM-DD' or None if not found.
    """
    clean_text = (
        text.replace("\u2013", "-")
        .replace("\u2014", "-")
        .replace("\u00a0", " ")
    )
    # Collapse accidental spaces between digits, e.g. '2 026' -> '2026'
    clean_text = re.sub(r"(?<=\d)\s+(?=\d)", "", clean_text)

    # 1. Month Day, Year (e.g. October 6, 2026 or Oct 6, 2026)
    pattern_month_day = re.compile(
        r"(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)[a-z]*,?\s+)?"
        r"([a-zA-Z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})",
        re.IGNORECASE,
    )
    m = pattern_month_day.search(clean_text)
    if m:
        month_raw = m.group(1).lower()
        month_int = MONTH_NAME_TO_INT.get(month_raw)
        if month_int:
            try:
                day_int = int(m.group(2))
                year_int = int(m.group(3))
                if 1 <= day_int <= 31 and 2020 <= year_int <= 2100:
                    return f"{year_int:04d}-{month_int:02d}-{day_int:02d}"
            except ValueError:
                pass

    # 2. Numeric M/D/YYYY or MM/DD/YYYY
    pattern_slash = re.compile(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b")
    m_slash = pattern_slash.search(clean_text)
    if m_slash:
        try:
            month_int = int(m_slash.group(1))
            day_int = int(m_slash.group(2))
            year_int = int(m_slash.group(3))
            if 1 <= month_int <= 12 and 1 <= day_int <= 31 and 2020 <= year_int <= 2100:
                return f"{year_int:04d}-{month_int:02d}-{day_int:02d}"
        except ValueError:
            pass

    return None


def get_today_in_new_york() -> str:
    """Returns today's date in America/New_York formatted as YYYY-MM-DD."""
    return datetime.now(EASTERN_TZ).strftime("%Y-%m-%d")


# ---------------------------------------------------------------------------
# HTML Parsing & Table Extraction
# ---------------------------------------------------------------------------

def parse_absences_from_html(html: str) -> Tuple[str, List[Dict[str, str]], Optional[str]]:
    """
    Parses cancellation date, teacher absences table, and raw header text from document HTML.
    Returns (date_str, absences_list, raw_header_text).
    """
    soup = BeautifulSoup(html, "html.parser")

    # 1. Parse date by inspecting header paragraphs first (avoids span-boundary space splits)
    date_str = None
    raw_header = None
    for elem in soup.find_all(["p", "h1", "h2", "h3", "div"]):
        elem_text = elem.get_text().strip()
        if elem_text:
            parsed = parse_header_date(elem_text)
            if parsed:
                date_str = parsed
                raw_header = elem_text
                log(f"Found document date from <{elem.name}>: {date_str} ('{elem_text}')", "INFO")
                break

    # Fallback to inspecting full text if not found in individual tags
    if not date_str:
        full_text = soup.get_text()
        date_str = parse_header_date(full_text)
        if date_str:
            raw_header = "Header matched from body text"

    if not date_str:
        today = get_today_in_new_york()
        log(f"Header date not found in document text; defaulting to today ET ({today})", "WARN")
        date_str = today
        raw_header = f"Fallback to {today}"

    # 2. Locate tables
    tables = soup.find_all("table")
    if not tables:
        log("No <table> elements discovered in document HTML.", "WARN")
        return date_str, [], raw_header

    # Choose candidate table (either table with Teacher/Period header or the first non-empty table)
    target_table = None
    for tbl in tables:
        tbl_text = tbl.get_text().lower()
        if "teacher" in tbl_text or "period" in tbl_text or "absence" in tbl_text:
            target_table = tbl
            break

    if target_table is None:
        target_table = tables[0]

    rows = target_table.find_all("tr")
    raw_absences: List[Dict[str, str]] = []

    for row in rows:
        cells = row.find_all(["td", "th"])
        if len(cells) < 2:
            continue

        col1_text = cells[0].get_text().strip()
        col2_text = cells[1].get_text().strip()

        # Skip table headers
        col1_lower = col1_text.lower()
        if not col1_text or col1_lower in ("teacher", "faculty", "name", "staff"):
            continue

        periods_impacted = normalize_periods(col2_text)
        if not periods_impacted:
            continue

        raw_absences.append({
            "teacher": col1_text,
            "periods_impacted": periods_impacted,
        })

    # Sort alphabetically by teacher for deterministic JSON snapshot hashing
    raw_absences.sort(key=lambda a: a["teacher"].lower())
    return date_str, raw_absences, raw_header


# ---------------------------------------------------------------------------
# Hashing & State Check
# ---------------------------------------------------------------------------

def compute_snapshot_hash(date_str: str, absences: List[Dict[str, str]]) -> str:
    """Generates a deterministic SHA256 hex digest for the date + absences dataset."""
    canonical_payload = {
        "date": date_str,
        "absences": [
            {
                "teacher": a["teacher"].strip(),
                "periods_impacted": a["periods_impacted"].strip(),
            }
            for a in absences
        ],
    }
    encoded = json.dumps(canonical_payload, sort_keys=True).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


# ---------------------------------------------------------------------------
# Web Scraping via Playwright
# ---------------------------------------------------------------------------

def save_debug_artifacts(html: Optional[str], metadata: Dict[str, Any]) -> None:
    """Saves HTML snapshot and metadata JSON for GitHub Actions artifact inspection."""
    try:
        os.makedirs(DEBUG_DIR, exist_ok=True)
        if html:
            html_path = os.path.join(DEBUG_DIR, "debug_last_page.html")
            with open(html_path, "w", encoding="utf-8") as f:
                f.write(html)
        meta_path = os.path.join(DEBUG_DIR, "debug_last_response.json")
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        log(f"Debug artifacts saved to {DEBUG_DIR}", "DEBUG")
    except Exception as e:
        log(f"Failed to write debug artifacts: {e}", "WARN")


def is_auth_wall(html: str) -> bool:
    """Detects if the response is Google's OAuth / ServiceLogin wall instead of the document."""
    lowered = html.lower()
    if "<table" in lowered and "cancellation" in lowered:
        return False
    indicators = [
        "accounts.google.com/servicelogin",
        "accounts.google.com/v3/signin",
        "servicelogin?service=wise",
        "action=\"/signin/v2/challenge\"",
    ]
    return any(indicator in lowered for indicator in indicators)


def scrape_document_html(doc_url: str, chrome_state_file: str) -> Optional[str]:
    """
    Fetches the published Google Doc using headless Playwright with session cookies.
    Returns page HTML string or None on failure.
    """
    from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

    user_data_dir = os.environ.get("CHROME_USER_DATA_DIR", "").strip()

    if not user_data_dir and not os.path.exists(chrome_state_file):
        # Check if environment variable contains the JSON
        env_state = os.environ.get("CHROME_STATE_JSON")
        if env_state and env_state.strip():
            log(f"Writing CHROME_STATE_JSON from environment into {chrome_state_file}...", "INFO")
            with open(chrome_state_file, "w", encoding="utf-8") as f:
                f.write(env_state.strip())
        else:
            log(f"Session state file '{chrome_state_file}' not found and CHROME_STATE_JSON secret not set.", "ERROR")
            log("Run sync/chrono_auth_capture.py locally to generate cookies and set the secret.", "ERROR")
            return None

    ua = (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    )
    launch_args = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"]

    with sync_playwright() as p:
        browser = None
        if user_data_dir:
            os.makedirs(user_data_dir, exist_ok=True)
            context = p.chromium.launch_persistent_context(
                user_data_dir,
                headless=True,
                args=launch_args,
                user_agent=ua,
            )
            # Seed cookies from chrome_state.json on first boot if provided
            if os.path.exists(chrome_state_file) and not os.path.exists(os.path.join(user_data_dir, ".seeded")):
                try:
                    with open(chrome_state_file, "r", encoding="utf-8-sig") as f:
                        st = json.load(f)
                    if st.get("cookies"):
                        context.add_cookies(st["cookies"])
                    with open(os.path.join(user_data_dir, ".seeded"), "w") as sf:
                        sf.write("1")
                    log(f"Seeded persistent profile with {len(st.get('cookies', []))} cookies.", "INFO")
                except Exception as se:
                    log(f"Could not seed persistent profile: {se}", "WARN")
        else:
            browser = p.chromium.launch(headless=True, args=launch_args)
            context = browser.new_context(storage_state=chrome_state_file, user_agent=ua)

        try:
            page = context.pages[0] if (user_data_dir and context.pages) else context.new_page()

            log(f"Navigating to document: {doc_url}")
            try:
                page.goto(doc_url, timeout=20000, wait_until="domcontentloaded")
            except PlaywrightTimeoutError as te:
                log(f"Navigation timed out: {te}", "ERROR")
                save_debug_artifacts(None, {"error": "navigation_timeout", "details": str(te)})
                return None

            # Small wait for dynamic rendering (or silent Microsoft SSO redirect!)
            try:
                page.wait_for_selector("table", timeout=6000)
            except PlaywrightTimeoutError:
                pass

            html = page.content()

            if is_auth_wall(html):
                log("=" * 70, "ERROR")
                log("Authentication wall detected! Google Workspace session has expired.", "ERROR")
                log("Please re-run 'sync/chrono_auth_capture.py' and update session.", "ERROR")
                log("=" * 70, "ERROR")
                save_debug_artifacts(html, {"error": "auth_wall_detected", "url": doc_url})
                return None

            return html

        finally:
            context.close()
            if browser is not None:
                browser.close()


# ---------------------------------------------------------------------------
# Firebase Firestore Synchronization
# ---------------------------------------------------------------------------

_firestore_client = None


def init_firestore(
    service_account_path: Optional[str] = None,
    service_account_json: Optional[str] = None,
):
    """Initializes and caches the Firebase Admin Firestore client."""
    global _firestore_client
    if _firestore_client is not None:
        return _firestore_client

    import firebase_admin
    from firebase_admin import credentials, firestore

    if not firebase_admin._apps:
        if service_account_json and service_account_json.strip():
            cred_dict = json.loads(service_account_json.strip())
            cred = credentials.Certificate(cred_dict)
        elif service_account_path and os.path.exists(service_account_path):
            cred = credentials.Certificate(service_account_path)
        else:
            raise FileNotFoundError(
                "Firebase credentials not found. Set FIREBASE_SERVICE_ACCOUNT_JSON "
                f"or place your service account JSON at '{service_account_path}'."
            )
        firebase_admin.initialize_app(cred)

    _firestore_client = firestore.client()
    return _firestore_client


def push_to_firestore(
    date_str: str,
    absences: List[Dict[str, str]],
    raw_header: Optional[str] = None,
    service_account_path: Optional[str] = None,
    service_account_json: Optional[str] = None,
) -> Tuple[bool, Dict[str, Any]]:
    """
    Writes normalized absences and sync metadata directly to Cloud Firestore:
      - absences/live: current day's live absence list (empty if doc date != today ET)
      - sync_metadata/status: sync status and timestamps
    """
    try:
        db = init_firestore(service_account_path, service_account_json)
    except Exception as e:
        log(f"Firebase initialization failed: {e}", "ERROR")
        return False, {"error": str(e)}

    today = get_today_in_new_york()
    synced_at = datetime.now(timezone.utc).isoformat()
    is_today = date_str == today

    live_absences = absences if is_today else []
    sync_status = "updated" if is_today else "stale_date"

    live_doc = {
        "date": today if is_today else date_str,
        "absences": live_absences,
        "absence_count": len(live_absences),
        "is_updated_for_today": is_today,
        "sync_status": sync_status,
        "raw_header": raw_header,
        "synced_at": synced_at,
    }

    metadata_doc = {
        "doc_date": date_str,
        "today_date": today,
        "is_updated_for_today": is_today,
        "last_synced_at": synced_at,
        "absence_count": len(live_absences),
        "raw_header_text": raw_header,
        "sync_status": sync_status,
    }

    log(f"Writing {len(live_absences)} record(s) for {date_str} to Firestore (status: {sync_status})...")

    try:
        batch = db.batch()
        batch.set(db.collection("absences").document("live"), live_doc)
        batch.set(db.collection("sync_metadata").document("status"), metadata_doc)
        batch.commit()
        log(f"Firestore sync accepted ({len(live_absences)} absences, status={sync_status}).", "INFO")
        return True, {"status": sync_status, "count": len(live_absences), "synced_at": synced_at}
    except Exception as e:
        log(f"Firestore write failed: {e}", "ERROR")
        return False, {"error": str(e)}


# ---------------------------------------------------------------------------
# Scrape & Sync Orchestrator
# ---------------------------------------------------------------------------

class SyncOrchestrator:
    def __init__(
        self,
        doc_url: str,
        chrome_state_file: str,
        firebase_service_account_path: Optional[str] = None,
        firebase_service_account_json: Optional[str] = None,
        dry_run: bool = False,
    ):
        self.doc_url = doc_url
        self.chrome_state_file = chrome_state_file
        self.firebase_service_account_path = firebase_service_account_path
        self.firebase_service_account_json = firebase_service_account_json
        self.dry_run = dry_run
        self.last_synced_hash: Optional[str] = None

    def execute_cycle(self, force: bool = False) -> bool:
        """
        Executes one full scrape-diff-sync cycle.
        Returns True if successful, False on error.
        """
        html = scrape_document_html(self.doc_url, self.chrome_state_file)
        if not html:
            return False

        date_str, absences, raw_header = parse_absences_from_html(html)
        current_hash = compute_snapshot_hash(date_str, absences)

        log(f"Parsed {len(absences)} absence(s) for {date_str} (Hash: {current_hash[:12]}...)")

        if self.dry_run:
            log("Dry-run mode enabled. Skipping Firestore write. Parsed payload:", "INFO")
            print(json.dumps({"date": date_str, "raw_header": raw_header, "absences": absences}, indent=2), flush=True)
            return True

        if not force and self.last_synced_hash == current_hash:
            log("No changes detected in absences snapshot since last cycle. Skipping push.", "INFO")
            return True

        if self.last_synced_hash is None:
            log("Initial cycle or hash update. Pushing to Firestore...")
        else:
            log(f"Absence changes detected! (Old: {self.last_synced_hash[:10]}..., New: {current_hash[:10]}...)")

        success, _ = push_to_firestore(
            date_str=date_str,
            absences=absences,
            raw_header=raw_header,
            service_account_path=self.firebase_service_account_path,
            service_account_json=self.firebase_service_account_json,
        )

        if success:
            self.last_synced_hash = current_hash
            return True
        return False


# ---------------------------------------------------------------------------
# Window Determination & Main Execution
# ---------------------------------------------------------------------------

def is_within_peak_window(utc_dt: datetime) -> bool:
    """
    Peak window is defined as 11:00 AM UTC to 2:30 PM UTC (14:30 UTC),
    covering morning absence updates in both EST (6:00-9:30 AM) and EDT (7:00-10:30 AM) on weekdays.
    """
    # 0 = Monday, 4 = Friday
    if utc_dt.weekday() > 4:
        return False

    current_minutes = utc_dt.hour * 60 + utc_dt.minute
    start_minutes = 11 * 60       # 11:00 UTC
    end_minutes = 14 * 60 + 30    # 14:30 UTC

    return start_minutes <= current_minutes < end_minutes


def run_continuous_monitor(
    orchestrator: SyncOrchestrator,
    interval_seconds: int = 60,
    stop_at_utc_hour: Optional[int] = 14,
    stop_at_utc_minute: Optional[int] = 30,
    max_minutes: Optional[int] = None,
    force_first: bool = False,
) -> bool:
    """
    Continuous polling loop. Runs every interval_seconds.
    Always executes at least one sync cycle so manual triggers never exit silently without syncing.
    Returns True if at least one cycle succeeded.
    """
    started_at = time.time()
    deadline = started_at + (max_minutes * 60) if max_minutes and max_minutes > 0 else None
    end_label = (
        f"{max_minutes}m max"
        if max_minutes and max_minutes > 0
        else (
            f"{stop_at_utc_hour:02d}:{stop_at_utc_minute:02d} UTC"
            if stop_at_utc_hour is not None and stop_at_utc_minute is not None
            else "indefinite"
        )
    )
    log("=" * 80)
    log(f"STARTING CONTINUOUS MONITOR (Interval: {interval_seconds}s, End: {end_label})")
    log("=" * 80)

    cycle_num = 0
    any_success = False

    while True:
        cycle_num += 1
        cycle_start = time.time()
        try:
            ok = orchestrator.execute_cycle(force=(force_first and cycle_num == 1))
            if ok:
                any_success = True
        except Exception as e:
            log(f"Cycle encountered an unhandled exception: {e}", "ERROR")

        now_ts = time.time()
        if deadline is not None and now_ts >= deadline:
            log(f"Reached max duration ({max_minutes} minutes). Exiting cleanly.")
            break

        if deadline is None and stop_at_utc_hour is not None and stop_at_utc_minute is not None:
            now_utc = datetime.now(timezone.utc)
            current_minutes = now_utc.hour * 60 + now_utc.minute
            target_minutes = stop_at_utc_hour * 60 + stop_at_utc_minute
            if current_minutes >= target_minutes:
                log(f"Current UTC time ({now_utc.strftime('%H:%M')}) has reached peak window end ({stop_at_utc_hour:02d}:{stop_at_utc_minute:02d}).")
                log("Peak monitor completed cleanly. Exiting.")
                break

        elapsed = now_ts - cycle_start
        sleep_duration = max(1.0, float(interval_seconds) - elapsed)

        if deadline is not None:
            remaining = deadline - time.time()
            if remaining <= 0:
                break
            sleep_duration = min(sleep_duration, max(1.0, remaining))
        elif stop_at_utc_hour is not None and stop_at_utc_minute is not None:
            target_minutes = stop_at_utc_hour * 60 + stop_at_utc_minute
            seconds_until_end = (target_minutes - (datetime.now(timezone.utc).hour * 60 + datetime.now(timezone.utc).minute)) * 60
            if seconds_until_end <= 0:
                break
            sleep_duration = min(sleep_duration, max(1.0, float(seconds_until_end)))

        time.sleep(sleep_duration)

    return any_success


def main():
    parser = argparse.ArgumentParser(description="BCAway Absence Sync Monitor (Firebase Firestore)")
    parser.add_argument("--once", action="store_true", help="Run a single scrape and sync cycle then exit.")
    parser.add_argument("--continuous", action="store_true", help="Force continuous monitoring loop.")
    parser.add_argument("--interval", type=int, default=60, help="Loop interval in seconds (default: 60).")
    parser.add_argument("--max-minutes", type=int, default=0, help="Optional maximum runtime in minutes for continuous mode.")
    parser.add_argument("--force", action="store_true", help="Bypass hash check and force push to Firestore.")
    parser.add_argument("--dry-run", action="store_true", help="Scrape and print parsed absences without writing to Firestore.")
    parser.add_argument("--no-stop", action="store_true", help="In continuous mode, run indefinitely instead of stopping at peak end.")
    args = parser.parse_args()

    # Load and validate settings
    raw_doc_url = os.environ.get("GOOGLE_DOC_URL")
    doc_url = raw_doc_url.strip() if raw_doc_url and raw_doc_url.strip() else DEFAULT_DOC_URL
    chrome_state = os.environ.get("CHROME_STATE_PATH", CHROME_STATE_PATH)
    fb_sa_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    fb_sa_path = os.environ.get(
        "FIREBASE_SERVICE_ACCOUNT_PATH",
        os.path.join(ROOT_DIR, "firebase-service-account.json"),
    ).strip()

    if not args.dry_run and not fb_sa_json and not os.path.exists(fb_sa_path):
        log(
            f"Missing Firebase credentials: set FIREBASE_SERVICE_ACCOUNT_JSON or place your service account JSON at '{fb_sa_path}'.",
            "ERROR",
        )
        sys.exit(1)

    orchestrator = SyncOrchestrator(
        doc_url=doc_url,
        chrome_state_file=chrome_state,
        firebase_service_account_path=fb_sa_path,
        firebase_service_account_json=fb_sa_json,
        dry_run=args.dry_run,
    )

    now_utc = datetime.now(timezone.utc)
    in_peak = is_within_peak_window(now_utc)

    # Determine execution mode
    if args.once:
        log("Running in explicit single-shot mode (--once)...")
        success = orchestrator.execute_cycle(force=args.force)
        sys.exit(0 if success else 1)

    if args.continuous:
        log("Running in explicit continuous mode (--continuous)...")
        ok = run_continuous_monitor(
            orchestrator,
            interval_seconds=args.interval,
            stop_at_utc_hour=None if args.no_stop else 14,
            stop_at_utc_minute=None if args.no_stop else 30,
            max_minutes=args.max_minutes if args.max_minutes > 0 else None,
            force_first=args.force,
        )
        sys.exit(0 if ok else 1)

    # Auto-detection mode:
    # If currently in peak window -> run continuous loop until 14:30 UTC
    # Otherwise -> run single-shot cycle
    if in_peak:
        log(f"Auto-mode: Current time ({now_utc.strftime('%H:%M')} UTC) is inside peak window (11:00-14:30 UTC).")
        ok = run_continuous_monitor(
            orchestrator,
            interval_seconds=args.interval,
            max_minutes=args.max_minutes if args.max_minutes > 0 else None,
            force_first=args.force,
        )
        sys.exit(0 if ok else 1)
    else:
        log(f"Auto-mode: Current time ({now_utc.strftime('%H:%M')} UTC) is outside peak window. Executing single cycle.")
        success = orchestrator.execute_cycle(force=args.force)
        sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
