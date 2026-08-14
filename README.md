# Panelist Rewards Portal — working prototype

Built for the Upwork job in `upwork/10_PROPOSALS/26_panelist-rewards-portal.md`.
Not a set of mockups — one shared state engine behind every screen, so the business
rules actually run.

## How to open

Open `index.html` in any browser. No server, no install, no internet needed
(fonts load from Google if online, fall back cleanly if not).

The numbered sidebar on the left is demo navigation only — it would not exist in the
real site. Follow it **01 → 11**, or use the next/back buttons at the bottom right.
"Reset demo data" restores everything.

## The walkthrough (the sidebar numbers match this)

**01 Sign in** — pick Dana, or any panelist; each has a different balance

**02 Dashboard** — live ledger, progress to $20, survey list, history

**03 Take a survey** — complete it, then notice the balance does **not** move.
Surveys live in the survey platform; the CSV is the only bridge. Press
"Send this file to the import screen".

**04 Profile** — details, address, password

**05 Weekly CSV import** — the centrepiece:
- pick the generated file → **Check this file** → see the per-person delta before anything is written
- **Confirm and import** → balance moves
- press **"Try importing this same file again"** → refused by fingerprint
- try the *unknown email* sample → skipped and reported, no ghost panelist
- flip to "New this week" mode and watch every number recalculate

**06 Panelists** — balances, and the live integrity check across everyone

**07 Redemption queue** — go back to 02, redeem, then find the request here and mark it fulfilled

**08 Emails** — the templates that actually fired during your session

**09 Architecture** · **10 Data flow** — the engineering behind it

**11 Roadmap** — the 3-day proof offer and the full build plan

## Files

| File | What it is |
|---|---|
| `index.html` | Login (system entry point) |
| `forgot-password.html` | Reset request, 30-min expiry, resend, support fallback |
| `dashboard.html` | Panelist dashboard + the three redemption modals |
| `survey-demo.html` | The survey side — where the weekly CSV comes from |
| `profile.html` | Profile + address + password |
| `admin-import.html` | Weekly CSV import with both safety layers |
| `admin-panelists.html` | Panelist list + live ledger integrity check |
| `admin-redemptions.html` | Redemption queue with fulfilment toggle |
| `emails.html` | All five email templates, populated from live state |
| `architecture.html` | System layers, ERD, field map (inline SVG) |
| `dataflow.html` | Import + redemption sequences, state machines, weekly cycle (inline SVG) |
| `roadmap.html` | Phase 0/1/2, cut list, open questions |
| `assets/store.js` | The engine — ledger, rules, CSV import, dedupe |
| `assets/app.css` | Design system built from the client's own palette |
| `assets/nav.js` | Demo bar + shared headers |

## Rules enforced in the engine (not just displayed)

- $5.00 per survey, $20.00 minimum, all-or-nothing redemption
- Balance resets to $0.00; lifetime totals never decrease
- **Invariant:** `cash + charity + balance = lifetime earned` — checked before every write
- **Dedupe layer 1:** file fingerprint, identical upload refused
- **Dedupe layer 2:** delta against `lastImportedTotal`, so even an edited re-upload credits zero
- Unknown emails skipped and reported unless the owner explicitly opts in

## Design source

Colours and fonts lifted from the client's own prototype so this reads as a
continuation of their design: green `#0F6B57`, ink `#12242E`, cream `#F7F5F0`,
brown `#9A5B2E`, Newsreader + Public Sans. Their four charities and single Visa
option are used verbatim.

Their seed numbers already satisfy the invariant — 13 surveys x $5 = $65, and
$25 cash + $20 charity + $20 balance = $65. The admin integrity panel proves it live.

## Verified

`node` test run covering 26 checks: seed integrity, survey→export→import loop,
duplicate rejection (both layers), weekly-vs-running modes, unknown-email handling,
redemption, threshold guard, admin queue, and the invariant after every mutation.
All passing.
