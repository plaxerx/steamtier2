# Tier2 Games — Project Scope

## Product decision

Build the first release as a **single-page, client-side HTML application** in the
same spirit as the existing Tier2 Spotify build.

The brainstorm describes the long-term product. It should not be treated as the
first implementation checklist. Version 1 is an interactive, honest prototype
that proves the core recommendation experience with deterministic demo data.

## Product promise

**Find the games in your orbit that you are most likely to actually play.**

Tier2 Games turns a Steam-style library and playtime history into:

- a concise gaming taste profile;
- explainable game recommendations;
- "missing gems" that similar taste profiles over-index on;
- predicted engagement bands;
- deal context;
- controls that let the player correct the recommendation logic.

The app must distinguish between:

- **Similarity Index** — how closely a game matches demonstrated taste;
- **Play likelihood** — how likely the player is to reach a meaningful amount
  of playtime;
- **Confidence** — how much evidence supports the estimate.

## Version 1 format

- One `index.html` entry point.
- Plain CSS and JavaScript modules; no framework or build step required.
- Runs from a static web host.
- Desktop-first and responsive down to mobile.
- All demo data and scoring run in the browser.
- Preferences, hidden games, ratings, filters, and selected demo profile persist
  in `localStorage`.
- No secrets, API keys, or live third-party calls in the browser.

This keeps the deployment and maintenance model close to Tier2 Spotify. A
backend is deferred until real Steam imports are added because Steam API keys
must not be exposed client-side.

## Version 1 user flow

1. The user lands on a concise hero explaining the product.
2. The user selects one of five clearly labeled demo profiles.
3. A short analysis state shows the deterministic scoring stages.
4. The app opens the recommendation workspace.
5. The user filters, sorts, opens game details, and gives feedback.
6. Scores and rankings update locally after feedback.
7. The user's local state survives refresh and can be reset from Help/Settings.

## Single-page information architecture

Use tabs inside one page rather than separate routes.

### Discover

The default view and primary product experience.

- Profile summary: owned, played, total hours, strongest traits.
- "Most likely to play" recommendation list.
- Compact controls for tags, price, playtime, and sort order.
- Curated rows:
  - On sale and strong match
  - Potential forever games
  - Outside your comfort zone

### Missing Gems

- Games not owned by the selected profile.
- Ranked using taste match, synthetic neighbor adoption, popularity correction,
  and discovery value.
- Filters for price, length, age, single-player/co-op, and replayability.
- All neighbor statistics visibly labeled **Demo estimate**.

### Library

- Sortable table/list of owned games.
- Hours, evidence classification, tags, and learned preference.
- Manual feedback:
  - Loved it
  - Liked it
  - Neutral
  - Disliked it
  - Never really tried it
  - Played elsewhere

### Taste

- Dominant traits and tag affinities.
- Play-pattern summary.
- Editable/mutable traits.
- Explanation of which games produced each major inference.

### Deals

- Recommendations ranked by personal value, not discount alone.
- Current demo price, normal price, historical demo low, predicted hours per
  dollar, and price guidance.
- All pricing visibly labeled **Sample pricing** with an "as of" date.

### Game detail

Open as a large modal/drawer so the app remains a single page.

- Cover art, probability, similarity, playtime range, confidence.
- Why it matches.
- Possible mismatches.
- Comparable games from the user's library.
- Demo similar-player evidence.
- Sample community summary.
- Sample price history.
- Feedback actions.

## Recommendation card contract

Every recommendation card should show, in this order:

1. Game artwork and title.
2. **Chance of 10+ hours** as the primary metric.
3. Similarity Index.
4. Predicted playtime range.
5. Confidence label.
6. Current sample price and price guidance.
7. Two or three concise reasons.
8. One warning when relevant.
9. Tags.
10. Feedback/detail actions.

Additional probabilities for 50+ and 100+ hours belong in the expanded detail
view, not on every collapsed card.

## Scoring included in version 1

Use deterministic, inspectable rules. Do not describe them as trained AI.

### Playtime evidence

Use diminishing returns:

```js
Math.min(1, Math.log1p(hours) / Math.log1p(500))
```

Retain the behavior bands from the brainstorm, but treat zero hours as unknown
or untouched rather than disliked.

### Similarity Index

For the prototype:

- 45% tag/gameplay DNA overlap
- 30% similarity to deeply played games
- 10% developer/franchise affinity
- 10% session-length fit
- 5% platform/feature fit

Do not include live community sentiment or real collaborative filtering in the
version 1 score.

### Play likelihood

Calculate demo probabilities for 10+, 50+, and 100+ hours using:

- Similarity Index
- engagement with comparable owned games;
- session-length fit;
- recent behavior represented in the demo profile;
- backlog saturation penalty;
- manual feedback adjustments.

Clamp all probabilities to valid ranges and enforce:

```text
P(100+ hours) <= P(50+ hours) <= P(10+ hours)
```

Confidence is based on the amount and consistency of profile evidence.

### Missing Gem score

Use synthetic neighbor data only:

```text
neighbor adoption
× normalized neighbor playtime
× taste compatibility
× popularity correction
× discovery value
```

The UI must never imply the synthetic profiles are real Steam users.

## Demo data scope

Keep the prototype data rich enough to feel real without turning data creation
into the project.

- 40–60 curated games.
- Five demo profiles:
  - Strategy and management
  - Competitive shooter
  - Cozy and simulation
  - RPG and narrative
  - Broad variety
- 75–150 deterministic synthetic neighbor profiles.
- Steam-style tags and features.
- Sample prices and historical lows.
- Short structured community summaries written as demo editorial content.
- Local placeholder/fallback art for every game whose remote art fails.

All generated values must be stable between runs.

## Tier2 visual language to reuse

The live Tier2 build establishes the base system:

- Near-black page background (`#0a0a0c`).
- White primary text and muted gray secondary text.
- System UI font stack.
- Centered desktop content around 848 px wide; Tier2 Games may expand to roughly
  1120 px for artwork-heavy results.
- Compact top bar with wordmark, build/version pill, utility actions, and
  connection/profile state.
- Bold, oversized hero heading.
- Dark panels around `#141418` with subtle `#2a2a33` borders and 14 px radius.
- Dark controls around `#1c1c22`.
- Pill-shaped buttons and status chips.
- Strong green accent for the primary action.
- Minimal gradients and animation.
- Help content in a modal overlay.
- Small, candid privacy/data-source footer.

For the games version, retain that structure but use Steam-adjacent blue
(`#66c0f4`) as the primary accent. Green remains reserved for high-confidence
positive signals, discounts, and success states.

Avoid turning the interface into a conventional sidebar analytics dashboard.
The experience should read as a focused utility: hero/setup first, then dense
tabs and ranked result rows.

## Header and hero copy

Working wordmark: **Tier2 Games**

Working hero:

> **Skip the Hype**
>
> Find the games hiding just below the obvious picks—ranked by how likely you
> are to actually play them.

Primary calls to action:

- **Load Demo Profile**
- **Import Steam Library** — shown as "Coming after prototype" until the secure
  backend exists.

## Required interactions

- Switch among all five demo profiles.
- Sort recommendations by likelihood, similarity, predicted hours, deal value,
  and discovery value.
- Include and exclude tags.
- Filter by price and predicted playtime.
- Toggle ownership/library state where appropriate.
- Apply recommendation feedback and immediately re-rank affected results.
- Open and close game details.
- Edit/mute taste traits.
- Preserve state after refresh.
- Reset all local data.
- Show a useful empty state when filters remove all results.

## Explicitly out of scope for version 1

- Live Steam authentication or library import.
- User accounts or cloud persistence.
- A database, Redis, Prisma, Next.js, or a Python service.
- Real nearest-neighbor computation against Steam users.
- Trained collaborative filtering or probability calibration.
- Live Reddit collection or automated Reddit summaries.
- Live IsThereAnyDeal/store pricing.
- Price alerts, email, push notifications, or wishlisting to Steam.
- Real-time game search across the Steam catalog.
- Admin/model-evaluation dashboards.
- Multiplayer population or hardware compatibility detection.

These belong to later phases and must not be simulated without a clear demo
label.

## Build sequence

### Milestone 1 — Shell and visual system

- Static page shell, header, help modal, hero, demo profile selector.
- Shared colors, type, buttons, panels, chips, and responsive layout.

### Milestone 2 — Data and scoring

- Curated games and profiles.
- Deterministic scoring utilities.
- Unit tests for playtime weights, probability ordering, similarity, missing
  gems, and feedback overrides.

### Milestone 3 — Core workspace

- Discover, Missing Gems, Library, Taste, and Deals tabs.
- Recommendation rows/cards and game detail drawer.
- Sorting and filters.

### Milestone 4 — Feedback and persistence

- Manual ratings and recommendation actions.
- Local re-ranking.
- `localStorage` persistence and reset.

### Milestone 5 — Polish and verification

- Loading, empty, error, and fallback-art states.
- Keyboard and focus behavior.
- Responsive pass.
- Browser smoke tests of the main flow.
- README and clear demo-data disclosures.

## Version 1 acceptance criteria

The prototype is complete when:

- it opens as a static single-page app;
- the Tier2 visual lineage is immediately recognizable;
- a first-time user can load a demo profile without setup;
- all five main tabs work without navigation to disconnected pages;
- rankings change predictably when filters or feedback change;
- every score has an explanation and confidence label;
- synthetic neighbor, pricing, and community data are unmistakably labeled;
- state survives refresh and can be reset;
- the layout works at desktop and mobile widths;
- automated scoring tests and browser smoke tests pass;
- no API key or backend is required.

## Phase 2 boundary

The next phase begins only after the prototype experience is validated. It adds
a small secure backend for Steam profile resolution and owned-game import while
leaving the client-side scoring/provider interfaces intact.

Real pricing, real comparison cohorts, and community intelligence remain
separate later integrations so each can be added, audited, disabled, or
replaced independently.
