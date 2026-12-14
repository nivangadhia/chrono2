# BCA Chrono — UI & UX Rules (Mandatory on Every Screen)

Follow these ten rules on every screen, component, dialog, and view built or modified:

1. **44px minimum tap targets:** Every interactive control (buttons, links, icon buttons, switches, checkboxes, chips, tabs, swatches) must have at least a `44px × 44px` tap target.
2. **16px minimum body & inputs:** Body copy and all text fields (`input`, `textarea`, `select`) must be at least `16px`.
3. **Proximity & spacing hierarchy:** A label sits close over its own field (`4px–6px`), sibling fields have more space between them (`16px–18px`), and distinct groups have even more (`24px–32px`).
4. **Progress after 400ms:** Any action or network request taking longer than `400ms` must immediately show a visible progress indicator.
5. **Group lists over ~7 items:** No menu, navigation list, or option list may exceed ~7 items without clear section grouping or a collapsible container.
6. **WCAG AA contrast (≥ 4.5:1):** All readable text must maintain at least a `4.5:1` contrast ratio against its background in every theme.
7. **Group related settings:** Related settings must sit together inside a single clearly bounded container.
8. **Serial position:** Place the most important items first or last in navigation bars, rails, and action groups.
9. **Smart defaults, zero busywork:** Handle complexity automatically (smart defaults, auto-sync, auto-date detection, auto-mobile mode) so users never do repetitive manual work.
10. **Step progress in multi-step flows:** Every multi-step flow (e.g., schedule import, onboarding) must show a clear progress indicator of how close the user is to completion.

## Seven Core UX Laws to Verify
- **Jakob's Law:** Standard conventions (bottom nav on mobile, tabbed settings, iOS-style calendar, long-press peek).
- **Hick's Law:** One clear primary action per screen, never a wall of competing choices.
- **60-30-10 Color Rule:** ~60% primary surface/background, ~30% secondary elevated surface, ~10% accent color.
- **Von Restorff Effect:** The single primary action (`.btn-primary`) stands out in the accent color while secondary actions stay neutral.
- **Aesthetic-Usability Effect:** Aligned, evenly spaced, consistent radii, typography, and motion.
- **Peak-End Rule:** Completing meaningful tasks feels genuinely rewarding (subtle completion state, success haptics, rare first-moment confetti).
- **Zeigarnik Effect:** Show clear completion progress (task progress bar, step indicator) so users want to finish.
