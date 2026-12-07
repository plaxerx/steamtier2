# What we can know about a game

Every characteristic Tier2 Games can read about a game or about your relationship to it, by source. Checked against the live services on 2026-12-07 using One Step From Eden (app 960690) as the sample. "Used" means the app reads it today.

Cost matters as much as availability: some sources answer for 100 games in one call, others need one call per game.

## 1. Steam store items: `IStoreBrowseService/GetItems`

No key. Up to 100 games per call, about half a second. This is the app's main source and the cheapest by far.

| Characteristic | Field | Used |
|---|---|---|
| Name, app type (game, DLC, demo, software) | `name`, `type` | yes |
| Review count and % positive, all languages | `reviews.summary_filtered` | yes |
| Review count and % positive, English only | `reviews.summary_language_specific` | no |
| Review label (Very Positive, Mixed…) and 1–9 score | `review_score_label`, `review_score` | label only |
| Developers, publishers | `basic_info.developers`, `.publishers` | yes |
| Short description | `basic_info.short_description` | stored, not shown |
| Full description | `full_description_bbcode` | no |
| User tags, each with a weight (how strongly the tag applies) | `tags[].tagid`, `.weight` | yes, top 20 |
| Original release date, Steam release date | `release.original_release_date`, `.steam_release_date` | yes (year) |
| Early Access, coming soon | `release.is_early_access`, `.is_coming_soon` | yes |
| Free to play | `is_free` | yes |
| Current price, discount %, bundle prices | `best_purchase_option`, `purchase_options` | price and discount |
| Adult content flags | `content_descriptorids` | yes |
| Player modes: single-player, multiplayer, PvP, co-op, split screen, online co-op | `categories.supported_player_categoryids` | no |
| Features: achievements, trading cards, Workshop, Steam Cloud, Remote Play, Family Sharing | `categories.feature_categoryids` | no |
| Controller support: full, partial, DualShock/DualSense | `categories.controller_categoryids` | no |
| Platforms: Windows, Mac, Linux | `platforms` | no |
| Steam Deck rating (Verified, Playable, Unsupported, Unknown) | `platforms.steam_deck_compat_category` | no |
| VR support | `platforms.vr_support` | no |
| Languages, each with interface / full audio / subtitles | `supported_languages` | no |
| DLC, bundles and packages it belongs to | `included_items` | no |
| Art: capsules, header, library cover, hero image | `assets` | small capsule |
| Screenshots, trailers | `screenshots`, `trailers` | no |
| Links: website, Discord, social | `links` | no |

Everything in this table is free to add: it comes back on the call the app already makes, by switching on more `data_request` flags.

## 2. Steam store listing: `IStoreQueryService/Query`

No key. Up to 1,000 games per call. Lists every game matching a filter rather than describing one game.

- Filter by tags (all of them must match), by type, released only.
- Sort by popularity, trending, or oldest-on-Steam first.
- Returns the same item fields as section 1 for each match.

Used for the Genre tab. Other filters this service may accept (price range, categories, Deck rating) are untested.

## 3. Steam store pages (parsed by the proxy)

No key. One call per page; these are web pages, not documented APIs, so Steam can change them.

| Characteristic | Source | Used |
|---|---|---|
| "More like this": Steam's own similar-games list | `/recommended/morelike/app/<id>/` | yes |
| A developer's or publisher's catalog | store search by developer / publisher | yes |
| Name search | `api/storesearch` | yes |

## 4. Steam store details: `api/appdetails`

No key, but **one game per call** and limited to roughly 200 calls per 5 minutes. Only worth it for a short list.

| Characteristic | Field |
|---|---|
| Metacritic score and link | `metacritic` |
| Valve's official genres (Action, Indie, Strategy), separate from user tags | `genres` |
| Number of achievements | `achievements.total` |
| DLC list | `dlc` |
| Age rating by board (ESRB, PEGI, USK…) | `ratings`, `required_age` |
| System requirements | `pc_requirements`, `mac_requirements`, `linux_requirements` |
| Controller support as one word | `controller_support` |
| Website, support contact | `website`, `support_info` |
| Player modes and features as text | `categories` |

None of this is used today. Player modes, features and controller support duplicate section 1.

## 5. Steam Web API, no key, one game per call

| Characteristic | Method | Used |
|---|---|---|
| Players in the game right now | `ISteamUserStats/GetNumberOfCurrentPlayers` | no |
| Each achievement's global unlock rate | `ISteamUserStats/GetGlobalAchievementPercentagesForApp` | no |
| News and patch notes | `ISteamNews/GetNewsForApp` | no |
| Today's 100 most-played games with today's peak | `ISteamChartsService/GetMostPlayedGames` | no |

The achievement rates are the most interesting one here: the unlock rate of a game's ending achievement is a real "how many people finished it" number, and the rate of its first achievement shows how many buyers ever started.

## 6. Steam Web API, with your key: you and a game

| Characteristic | Method | Used |
|---|---|---|
| Games you own | `IPlayerService/GetOwnedGames` | yes |
| Total playtime per game | `playtime_forever` | yes |
| Playtime in the last two weeks | `playtime_2weeks` | yes |
| When you last played | `rtime_last_played` | read, not shown |
| Playtime split by Windows / Mac / Linux / Steam Deck | `playtime_*_forever` | no |
| Your wishlist: game, your ranking, date added | `IWishlistService/GetWishlist` | yes |
| Which achievements you unlocked and when, per game | `ISteamUserStats/GetPlayerAchievements` | no (untested: needs a key) |
| Recently played games | `IPlayerService/GetRecentlyPlayedGames` | no |

Everything here requires your profile's Game details to be Public.

## 7. SteamCharts (third party)

No key, one small page per game, fast.

| Characteristic | Used |
|---|---|
| All-time peak players at one time | yes |
| 24-hour peak, players right now | no |
| Player-count history since launch (or since mid-2012) | no |

Limits: tracking started in mid-2012, so an older game's true peak may be missing; games with almost no players aren't tracked at all and show "no peak data".

## 8. SteamSpy (third party)

No key, one game per call, about one call per second. Its per-tag lists stopped working in December 2026; per-game details still answer.

| Characteristic | Note |
|---|---|
| Estimated owners | A wide range ("200,000 .. 500,000"), an estimate |
| Average and median playtime of owners | In minutes. Median is the useful one |
| Yesterday's peak players | |
| Tag vote counts | Raw votes per tag, where Steam only gives weights |

Not used today. Median playtime is the only source of "how long do people actually play this" short of HowLongToBeat.

## What isn't available

- **Adding to a wishlist.** Only the Steam store can, signed in. The key can read a wishlist but not change it.
- **Sales, revenue, exact owner counts.** Steam doesn't publish them. SteamSpy's ranges are the nearest thing.
- **Individual reviews and reviewer playtime.** The old `appreviews` endpoint now redirects to the store front page.
- **Price history and historical lows.** Steam only reports the current price and discount.
- **SteamDB.** It forbids automated reading, so its lifetime peaks and price history are off limits. SteamCharts covers the peak.
- **How long to beat.** HowLongToBeat has no public API.
- **Your ratings.** Steam has no per-game rating by you, only whether you wrote a review, which this key can't read.

## Candidates for the retool

Cheapest first: everything in the first group rides on a call the app already makes.

1. **Steam Deck rating, controller support, player modes (single-player / co-op / online).** New filters at no cost.
2. **Platforms and languages.** Same.
3. **Last played.** Split the backlog into "never started" and "dropped years ago".
4. **English-only review count.** A second popularity signal for English-speaking tastes.
5. **Finish rate from global achievements.** One call per game, so for short lists only.
6. **Median playtime from SteamSpy.** Hours per dollar. One slow call per game.
7. **Your own achievements per game.** How far you got in a backlog game, not just hours.
8. **Metacritic.** One rate-limited call per game.
