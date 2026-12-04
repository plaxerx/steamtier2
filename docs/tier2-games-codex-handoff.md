# Tier2 Games — Codex Product Handoff

## Working Title

**Tier2 Games**

A video-game discovery and probability engine that analyzes a player's Steam library, playtime, game tags, similar users, community sentiment, pricing, and current deals.

The product should feel like:

- Netflix recommendations, but with transparent probabilities
- Spotify Tier2-style taste analysis, but for games
- Steam discovery enhanced by real player behavior
- Reddit consensus summarized into useful strengths, weaknesses, and warnings
- A price tracker that explains where and when to buy

The main question is not simply:

> Is this game similar to something I own?

It is:

> Based on your behavior and the behavior of players most similar to you, how likely are you to actually play and enjoy this game?

---

# Initial Product Outcome

Build a functional web application where a user connects or imports a public Steam profile and receives:

1. A gaming taste profile
2. A library similarity index
3. Recommended games ranked by likelihood of play
4. Predicted playtime ranges
5. Missing gems already strongly represented in similar users' libraries
6. Price guidance and current cheapest legitimate store
7. Steam-style tag filters
8. Reddit-derived community feedback
9. Explanations for every recommendation
10. Controls to correct bad assumptions and improve the model

The first release should prioritize a working recommendation experience rather than attempting to model every Steam user immediately.

---

# Core User Flow

## Step 1 — Import Steam Library

The user enters one of the following:

- Steam profile URL
- SteamID64
- Steam vanity name
- Uploaded Steam library export
- Demo dataset for users who do not want to connect an account

Explain that Steam library visibility must permit access to owned games and playtime.

After import, show:

- Number of owned games
- Number of played games
- Total recorded hours
- Median playtime per played game
- Number of untouched games
- Number of deeply played games
- Most-played genres and tags
- Last refresh time

Use Steam's official `IPlayerService/GetOwnedGames` endpoint where permitted. It can return a visible user's owned games and playtime data. Do not expose API keys in the browser. All Steam API requests must run through the backend.

---

# Main Navigation

Use these top-level pages:

1. Dashboard
2. Recommendations
3. Missing Gems
4. Similar Players
5. My Library
6. Deals
7. Taste Profile
8. Settings

---

# Dashboard Mockup

## Header

Display:

- Tier2 Games logo
- Search games
- Refresh Steam library
- User avatar
- Settings

## Hero Summary

Example:

```text
Your Gaming Profile

1,284 games owned
417 games played
8,642 total hours
72% strategy affinity
61% RPG affinity
54% management affinity

Your library has enough data for high-confidence recommendations.
```

## Primary Recommendation Row

Title:

**Games You Are Most Likely to Actually Play**

Each card should show:

```text
GAME COVER

Against the Storm
91% likelihood you'll play
82% likelihood you'll reach 20 hours
Predicted playtime: 35–110 hours
Similarity Index: 88
Confidence: High

Best current price: $14.99
Historical low: $11.99
Cheapest at: Store Name

Why:
• Strong RimWorld overlap
• Strong Slay the Spire overlap
• Similar players average 47 hours
• High match for management and replayability
```

## Secondary Dashboard Sections

- Missing Gems
- On Sale and Strong Match
- Games You Already Own but Should Revisit
- Low-Risk Weekend Games
- Potential Forever Games
- Outside Your Comfort Zone
- Popular Among Your Closest Taste Neighbors

---

# Similarity Index

Create a visible **Similarity Index** from 0 to 100.

This score should describe how closely a candidate game matches the user's demonstrated gaming behavior.

It is not the same as likelihood to play.

Example:

```text
Similarity Index: 87/100
Likelihood You'll Play: 74%
```

A game may have a high similarity score but a lower play probability because:

- It is too expensive
- It is too long
- The user already owns many unfinished games in the same niche
- It requires multiplayer participation
- It has poor recent reviews
- Similar users frequently abandon it
- The user has repeatedly ignored comparable games

## Proposed Similarity Components

```text
35% Tag and gameplay DNA overlap
20% Similarity to deeply played games
15% Similar-player library overlap
10% Developer and franchise affinity
10% Session-pattern compatibility
5% Hardware/platform compatibility
5% Community sentiment compatibility
```

Store the component scores separately so the result is explainable.

Example:

```json
{
  "overall": 87,
  "tagOverlap": 92,
  "favoriteGameSimilarity": 89,
  "neighborAffinity": 84,
  "developerAffinity": 65,
  "sessionFit": 91,
  "platformFit": 100,
  "communityFit": 78
}
```

---

# Likelihood You'll Play

The primary recommendation metric should be a calibrated probability:

```text
Likelihood You'll Play: 82%
```

Define “play” clearly for the initial model.

Recommended initial definitions:

- Start probability: probability of reaching at least 2 hours
- Meaningful play probability: probability of reaching at least 10 hours
- Deep play probability: probability of reaching at least 50 hours
- Long-term probability: probability of reaching at least 100 hours

The default card should emphasize meaningful play probability.

Example:

```text
82% chance of 10+ hours
64% chance of 50+ hours
31% chance of 100+ hours
Predicted range: 28–86 hours
```

Do not present these as certainty. Always show model confidence.

---

# Playtime Weighting

Hours should use diminishing returns rather than linear weighting.

Suggested transformation:

```ts
function playtimeWeight(hours: number): number {
  return Math.min(1, Math.log1p(hours) / Math.log1p(500));
}
```

Also classify library behavior:

```text
0 hours       = owned but untouched
0–2 hours     = sampled or abandoned
2–10 hours    = lightly played
10–40 hours   = meaningfully played
40–150 hours  = strongly liked
150–500 hours = core favorite
500+ hours    = identity-level game
```

These boundaries should be configurable and later personalized.

Do not automatically interpret every unplayed game as disliked. Distinguish:

- Recently purchased
- Old untouched backlog
- Free promotional acquisition
- Bundled game
- Family-shared game
- Hardware-incompatible game
- Delisted or broken game

---

# Similar Players Engine

The system should compare users based on both ownership and playtime behavior.

A similar user is not simply someone who owns many of the same games.

Prioritize users who:

- Deeply play many of the same games
- Ignore or abandon many of the same games
- Share similar tag distributions
- Share similar session and playtime patterns
- Have comparable library sizes
- Have comparable account ages

## Neighbor Similarity Formula

Initial implementation:

```text
40% weighted playtime cosine similarity
20% overlap among top-played games
15% Steam-tag profile similarity
10% abandonment-pattern similarity
10% library-size normalization
5% recency-pattern similarity
```

Show the user a privacy-safe summary rather than exposing unrelated users' full profiles.

Example:

```text
Your closest taste cluster contains 2,184 players.

Players in this cluster:
• Heavily favor management and strategy games
• Average 112 hours in colony simulators
• Commonly abandon cinematic open-world games
• Strongly over-index on mod-friendly titles
```

## Collaborative Filtering

Use implicit-feedback collaborative filtering.

Candidate approaches:

- Alternating Least Squares for implicit data
- Bayesian Personalized Ranking
- LightFM hybrid model
- Approximate nearest-neighbor search over user embeddings

For the first vertical slice, implement a deterministic weighted-neighbor recommender that can later be replaced by a trained model.

Never fake a large community dataset. Include a seeded demo dataset and clearly label it as demo data until real user data exists.

---

# Missing Gems

“Missing Gems” should identify games the user does not own that are unusually common among highly similar players.

A candidate should rank highly when:

- Many close neighbors own it
- Close neighbors play it substantially
- The user does not own it
- It has strong tag compatibility
- It has favorable community sentiment
- It is not merely globally popular

Use a popularity correction so the page does not become a list of the same best-selling games everyone already knows.

Suggested score:

```text
Missing Gem Score =
Neighbor adoption
× Neighbor normalized playtime
× User taste compatibility
× Community quality
× Discovery rarity multiplier
× Price attractiveness
```

Example card:

```text
Songs of Syx
Missing Gem Score: 94

43% of your closest players own it
Their median playtime: 86 hours
Only 4% of Steam users in the broad comparison set own it

Why it is missing from your library:
Strong overlap with RimWorld, city builders, and management games.
```

Add filters:

- Deep cuts
- Under $10
- Under $20
- Highly replayable
- Short games
- Multiplayer
- Single-player
- Recently released
- Older than five years
- Steam Deck compatible

---

# Recommendation Explanations

Every recommendation must explain itself.

Include:

- Most influential games in the user's library
- Matching tags
- Conflicting tags
- Similar-player behavior
- Reddit strengths and complaints
- Price context
- Confidence limitations

Example:

```text
Why this matches you

+ Players who share your RimWorld and Factorio behavior average 74 hours
+ Strong match for automation, logistics, and base building
+ High replayability and mod support
+ Current price is 38% below its normal price

Possible mismatch

– More real-time combat than your usual management games
– Reddit players frequently mention a difficult early learning curve
– You have abandoned three similar early-access survival games
```

---

# Steam Tag Filters

Use Steam's familiar tag vocabulary and filtering patterns.

Include filters for:

- Genre
- User-defined tags
- Single-player
- Co-op
- Online multiplayer
- Local multiplayer
- Controller support
- Steam Deck compatibility
- VR
- Early Access
- Workshop support
- Achievements
- Trading cards
- Language
- Release year
- Review score
- Price
- Historical discount
- Predicted playtime
- Likelihood score
- Similarity index

Allow users to:

- Include tags
- Exclude tags
- Require all selected tags
- Match any selected tag
- Adjust tag importance

Example:

```text
Include strongly:
Management, Base Building, Turn-Based

Exclude:
Anime, Souls-like

Optional:
Space, Trading, Procedural Generation
```

---

# Reddit Feedback Layer

Use Reddit as a qualitative signal, not as unquestioned truth.

The application should summarize recurring feedback from relevant game communities and recommendation discussions.

For each game, derive structured signals such as:

- Common praise
- Common complaints
- Technical problems
- Learning curve
- Endgame quality
- Replayability
- Multiplayer health
- Mod support
- Developer responsiveness
- Monetization complaints
- Whether players recommend waiting for a sale

Example:

```text
Reddit Consensus

Common praise
• Deep build variety
• Strong replayability
• Excellent mod ecosystem

Common complaints
• Weak onboarding
• Mid-game pacing slowdown
• Performance degrades on large saves

Community verdict
Excellent for systems-focused players; poor fit for users wanting a guided story.
```

Requirements:

- Retain source links internally
- Record subreddit, post date, score, and sample size
- Avoid summarizing a single viral post as consensus
- Weight recent feedback more heavily for live-service and Early Access games
- Separate technical complaints by version and date
- Comply with Reddit's current developer and data-use terms
- Build the Reddit connector behind an interface so it can be disabled or replaced

Do not scrape Reddit blindly in the browser.

---

# Pricing and Store Comparison

Every candidate game should display:

- Current Steam price
- Current lowest authorized-store price
- Store name
- Discount percentage
- Historical low
- Historical-low date
- Typical sale price
- Price recommendation
- Region and currency
- Subscription availability where known

Possible recommendation labels:

```text
Buy Now
Strong Price
Fair Price
Wait for Sale
Near Historical Low
Included in Subscription
```

Use an authorized price-data provider such as IsThereAnyDeal where its API and terms permit. Its documented API includes current best prices and historical-low information. Keep the provider behind a reusable adapter.

Never mix gray-market key sellers into the default results.

Allow the user to opt into additional marketplaces only if they are clearly labeled.

## Price Range Filter

Add a dual-range control:

```text
Price: $0 — $30
```

Also support:

- Free only
- Under $5
- Under $10
- Under $20
- Under $30
- Any price
- At historical low
- At least 50% off

---

# Game Detail Page

Each game detail page should include:

## Summary Header

```text
GAME COVER AND HERO

Game Name
Likelihood You'll Play: 87%
Similarity Index: 91
Predicted playtime: 45–130 hours
Confidence: High

Current lowest price: $17.49
Historical low: $12.99
```

## Tabs

- Why It Matches
- Similar Players
- Reddit Feedback
- Price History
- Tags
- Your Comparable Games
- System Requirements

## Comparable Games

Show the games in the user's own library that most influenced the prediction.

```text
RimWorld          91% behavioral overlap
Factorio          86% behavioral overlap
Oxygen Not Included 81% behavioral overlap
```

## Similar-Player Evidence

```text
Among your closest 5,000 comparison players:

68% own this game
49% played at least 10 hours
31% played at least 50 hours
Median playtime among engaged players: 73 hours
```

---

# My Library Page

Create a sortable table and card view.

Columns:

- Game
- Hours played
- Last played
- User rating input
- Learned preference value
- Tags
- Model classification
- Revisit score

Model classifications:

- Core favorite
- Strongly liked
- Meaningfully played
- Sampled
- Likely abandoned
- Untouched backlog
- Insufficient evidence

Allow manual correction:

```text
Loved it
Liked it
Neutral
Disliked it
Never really tried it
Played elsewhere
Bought for someone else
```

Manual feedback should override weak behavioral assumptions.

---

# Taste Profile Page

Show a visual but useful profile.

Sections:

- Dominant gameplay traits
- Favorite genres
- Favorite Steam tags
- Avoided tags
- Preferred difficulty
- Preferred session length
- Solo versus multiplayer preference
- Replayability preference
- Story versus systems preference
- Competitive versus relaxed preference
- Indie versus AAA preference
- Early Access tolerance
- Price sensitivity

Example:

```text
Your strongest gaming traits

Management            94
Long-term progression  91
Replayability          89
Base building          86
Optimization           84
Turn-based systems     78
Story-heavy            42
Competitive multiplayer 37
High mechanical difficulty 31
```

Allow the user to edit or mute inferred traits.

---

# Deals Page

Rank deals by personal value rather than discount percentage alone.

Suggested **Personal Deal Score**:

```text
Likelihood to play
× Similarity index
× Price attractiveness
× Community confidence
× Predicted hours per dollar
```

Show categories:

- Best Deals for You
- Under $10
- Near Historical Low
- High Hours per Dollar
- Short Games Worth Buying
- Strong Matches Leaving Sale Soon

Example:

```text
Personal Deal Score: 96

Current price: $8.99
Normal price: $29.99
Historical low: $7.49
Predicted playtime: 55–140 hours
Predicted value: $0.06–$0.16 per hour
```

---

# Recommendation Feedback

Every game card should include:

- More like this
- Less like this
- Not interested
- Already played elsewhere
- Hide this game
- Wishlist
- Notify me under a target price

Use this feedback to update the local recommendation profile immediately.

Do not claim the machine-learning model retrained instantly unless it actually did. A local preference adjustment layer is sufficient for the first version.

---

# Data Architecture

## Core Entities

```ts
interface SteamUserProfile {
  steamId: string;
  displayName: string;
  avatarUrl?: string;
  libraryVisibility: "public" | "private" | "unknown";
  accountCreatedAt?: string;
  lastSyncedAt: string;
}

interface UserGameBehavior {
  userId: string;
  appId: number;
  playtimeMinutes: number;
  recentPlaytimeMinutes?: number;
  lastPlayedAt?: string;
  ownedSince?: string;
  manualRating?: "love" | "like" | "neutral" | "dislike";
  evidenceState:
    | "core_favorite"
    | "strong_like"
    | "meaningful_play"
    | "sampled"
    | "likely_abandoned"
    | "untouched"
    | "unknown";
}

interface GameMetadata {
  appId: number;
  name: string;
  description?: string;
  releaseDate?: string;
  developerIds: string[];
  publisherIds: string[];
  tags: GameTagWeight[];
  genres: string[];
  features: string[];
  platforms: string[];
  reviewScore?: number;
  reviewCount?: number;
  headerImageUrl?: string;
}

interface RecommendationScore {
  userId: string;
  appId: number;
  similarityIndex: number;
  probability2Hours: number;
  probability10Hours: number;
  probability50Hours: number;
  probability100Hours: number;
  predictedHoursLow: number;
  predictedHoursMedian: number;
  predictedHoursHigh: number;
  confidence: "low" | "medium" | "high";
  componentScores: Record<string, number>;
  reasons: RecommendationReason[];
  warnings: RecommendationWarning[];
}
```

## Price Model

```ts
interface GamePriceSnapshot {
  appId: number;
  region: string;
  currency: string;
  storeId: string;
  storeName: string;
  price: number;
  regularPrice: number;
  discountPercent: number;
  url: string;
  capturedAt: string;
  authorizedRetailer: boolean;
}

interface GamePriceSummary {
  currentBest?: GamePriceSnapshot;
  steamPrice?: GamePriceSnapshot;
  historicalLow?: GamePriceSnapshot;
  typicalSalePrice?: number;
  recommendation:
    | "buy_now"
    | "strong_price"
    | "fair_price"
    | "wait_for_sale"
    | "unknown";
}
```

## Reddit Signal Model

```ts
interface CommunitySignal {
  appId: number;
  category:
    | "praise"
    | "complaint"
    | "performance"
    | "replayability"
    | "learning_curve"
    | "endgame"
    | "multiplayer"
    | "mods"
    | "monetization";
  summary: string;
  sentiment: number;
  confidence: number;
  sampleSize: number;
  sourceRefs: string[];
  observedFrom: string;
  observedTo: string;
}
```

---

# Recommendation Pipeline

Implement the recommendation system as a pipeline with replaceable stages.

```text
Steam import
→ library normalization
→ playtime weighting
→ user taste vector
→ candidate generation
→ content similarity
→ neighbor similarity
→ price adjustment
→ Reddit/community adjustment
→ probability calibration
→ explanation generation
→ ranking
```

## Candidate Generation

Candidates may come from:

- Games owned by nearest neighbors but not the user
- Tag-nearest games
- Developer and franchise affinity
- Similar-to-favorite-game relationships
- Trending games within the user's taste cluster
- Strongly discounted matches
- Underexposed games with high neighbor engagement

## Ranking

Keep separate scores for:

- Taste match
- Likelihood to start
- Likelihood of meaningful play
- Predicted playtime
- Deal value
- Discovery value
- Confidence

Do not collapse every use case into one universal score.

---

# Cold Start Strategy

For a user with little Steam playtime:

1. Ask them to select favorite games.
2. Ask them to mark disliked games.
3. Ask them to choose preferred tags.
4. Use broad Steam and community priors.
5. Label recommendations as low confidence.

For the demo experience, include prebuilt profiles:

- Strategy and management player
- Competitive shooter player
- Cozy and simulation player
- RPG and narrative player
- Broad variety player

---

# Privacy Requirements

- Only import public Steam data with user authorization or explicit profile input.
- Do not expose one user's complete library to another user.
- Similar-player evidence should be aggregated.
- Allow users to delete imported data.
- Allow users to disconnect Steam.
- Do not sell or export user-library data.
- Keep provider API keys server-side.
- Document which external providers receive requests.

---

# Recommended Technical Stack

Use:

- Next.js App Router
- TypeScript
- React
- Tailwind CSS
- shadcn/ui
- PostgreSQL
- Prisma
- Redis for caching and jobs
- Zod
- Recharts for profile and probability charts
- TanStack Table
- TanStack Query
- NextAuth or Auth.js later, but do not block the demo on authentication
- Vitest
- Playwright

For modeling and offline experimentation, allow a separate Python service or notebook using:

- pandas
- NumPy
- scikit-learn
- implicit
- LightFM

The first application should run without requiring a deployed Python service. Use TypeScript scoring logic and a seeded demo dataset for the initial vertical slice.

---

# Provider Interfaces

Build external data providers behind interfaces.

```ts
interface LibraryProvider {
  fetchUserProfile(identifier: string): Promise<SteamUserProfile>;
  fetchOwnedGames(userId: string): Promise<UserGameBehavior[]>;
}

interface GameMetadataProvider {
  fetchGame(appId: number): Promise<GameMetadata>;
  searchGames(query: string): Promise<GameMetadata[]>;
}

interface PriceProvider {
  fetchPrices(appIds: number[], region: string): Promise<GamePriceSummary[]>;
}

interface CommunityProvider {
  fetchSignals(appId: number): Promise<CommunitySignal[]>;
}
```

Create mock providers for local development.

Do not make the UI depend directly on one vendor's response format.

---

# Initial Pages to Build

## 1. Landing Page

Include:

- Enter Steam profile
- Load demo profile
- Product explanation
- Example recommendations
- Privacy summary

## 2. Import Progress Page

Show meaningful stages:

```text
Loading 1,284 owned games
Analyzing 8,642 hours of playtime
Building tag profile
Finding similar players
Ranking missing gems
Checking current prices
```

## 3. Dashboard

Implement the dashboard described above.

## 4. Recommendations

Grid and list modes with advanced filters.

## 5. Missing Gems

Popularity-corrected recommendations.

## 6. Similar Players

Aggregated taste clusters and neighbor evidence.

## 7. My Library

Sortable library with manual corrections.

## 8. Game Detail

Full recommendation explanation and pricing.

## 9. Deals

Personalized deal ranking.

## 10. Taste Profile

Editable inferred profile.

---

# Visual Direction

The interface should feel like a premium media-discovery product rather than a generic analytics dashboard.

Use:

- Dark default theme
- Large game artwork
- Dense but readable recommendation cards
- Clear probability bars
- Strong numerical hierarchy
- Compact tag chips
- Subtle charts
- Minimal gradients
- Minimal animation
- Desktop-first responsive layout

Avoid:

- Crypto-style dashboards
- Excessive glass effects
- Giant marketing text
- Fake AI chat as the main interface
- Opaque scores with no explanation

---

# Representative Card Component

```tsx
<GameRecommendationCard
  title="Against the Storm"
  probability10Hours={0.91}
  probability50Hours={0.68}
  similarityIndex={88}
  predictedHours={{ low: 35, median: 67, high: 110 }}
  confidence="high"
  currentPrice={14.99}
  historicalLow={11.99}
  cheapestStore="Authorized Store"
  tags={["Roguelite", "City Builder", "Management"]}
  reasons={[
    "Strong behavioral overlap with RimWorld",
    "Similar players average 47 hours",
    "High match for replayability and management"
  ]}
  warnings={[
    "More real-time pressure than your usual city builders"
  ]}
/>
```

---

# Seeded Demo Data

Create a realistic local dataset containing:

- At least 100 games
- At least 500 anonymized synthetic users
- Ownership and playtime values
- Steam-style tags
- Current and historical sample prices
- Reddit-style structured feedback summaries
- At least five taste clusters

Clearly mark all synthetic community statistics as demo data in the application.

Use deterministic generation so tests remain stable.

---

# Tests

Add unit tests for:

- Playtime weighting
- Evidence classification
- Tag-vector generation
- Similarity calculations
- Nearest-neighbor ranking
- Popularity correction
- Missing-gem scoring
- Probability range validation
- Price scoring
- Recommendation explanation selection
- Filter combinations
- Manual-feedback overrides

Add Playwright tests for:

1. Loading a demo Steam profile
2. Viewing dashboard recommendations
3. Filtering by Steam tags and price
4. Opening a game detail page
5. Viewing similarity explanations
6. Marking a recommendation as not interested
7. Viewing Missing Gems
8. Sorting Deals by personal value
9. Editing the taste profile
10. Refreshing while preserving local feedback

---

# Initial Vertical Slice

The first working deliverable must include:

- Landing page
- Demo profile import
- Dashboard
- Recommendations page
- Missing Gems page
- Similar Players summary
- My Library page
- Game detail page
- Deals page
- Taste Profile page
- Similarity Index
- Probability of 10+, 50+, and 100+ hours
- Predicted playtime range
- Steam-tag filters
- Price range filters
- Mock current and historical price data
- Mock Reddit consensus summaries
- Recommendation explanations
- Manual user feedback
- Local persistence
- Unit tests
- Playwright smoke tests
- README

Do not stop after building static cards. Filters, feedback, scoring, navigation, and seeded recommendations must work.

---

# Development Phases

## Phase 1 — Interactive Mockup

- Build all principal screens
- Use seeded demo data
- Implement deterministic scoring
- Implement working filters
- Implement manual feedback
- Implement local persistence

## Phase 2 — Steam Integration

- Add secure backend Steam API adapter
- Resolve profile URLs and Steam IDs
- Import visible owned games and playtime
- Cache game and user data
- Handle private profiles cleanly

## Phase 3 — Real Recommendation Data

- Add anonymized user embeddings
- Add nearest-neighbor indexing
- Add collaborative filtering
- Add score calibration
- Add model evaluation dashboards for administrators

## Phase 4 — Pricing

- Add authorized-store pricing provider
- Add historical lows
- Add regional pricing
- Add price alerts

## Phase 5 — Community Intelligence

- Add compliant Reddit/community connector
- Add source-backed summaries
- Add version-sensitive technical complaints
- Add spam and brigading resistance

---

# Important Implementation Rules

- Do not treat ownership as proof of enjoyment.
- Do not treat zero hours as automatic dislike.
- Do not allow one 5,000-hour game to dominate the entire profile.
- Do not recommend only globally popular titles.
- Do not fabricate similar-player statistics.
- Do not fabricate Reddit consensus.
- Do not expose Steam or provider API keys client-side.
- Do not use unauthorized key sellers by default.
- Do not hide why a recommendation was made.
- Do not generate percentages without a confidence label.
- Do not call the score “AI” unless a real trained model is being used.
- Do not stop with a visual prototype; build working interactions.

---

# Codex Execution Instructions

1. Create a Next.js TypeScript project.
2. Build the seeded data model and provider interfaces.
3. Implement deterministic playtime weighting and similarity scoring.
4. Generate a synthetic comparison-user dataset.
5. Build all vertical-slice pages.
6. Implement working filters and sorting.
7. Implement recommendation feedback and local persistence.
8. Add game-detail explanations, mock prices, and community summaries.
9. Add tests.
10. Run lint, type checking, unit tests, and Playwright tests.
11. Fix all errors before stopping.
12. Document how real Steam, pricing, and Reddit providers replace the mocks.

The app should run with:

```bash
npm install
npm run dev
```

Tests should run with:

```bash
npm test
npm run test:e2e
```

The final result should be a usable interactive recommendation prototype, not a collection of disconnected static pages.
