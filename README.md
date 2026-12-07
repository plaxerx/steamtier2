# Tier2 Games

Find the hidden gems of Steam based on your play style and the games you already own. Filter out all the "good" games you already passed on, and skip the algorithm that's never accurate.

Tier2 Games ranks a genre, a decade, or your own taste by how many people actually reviewed each game, then rebuilds it from the tier just below the games everyone already knows, checked against the Steam library you own and play.

It's the Steam edition of [Tier2](https://github.com/plaxerx/spotifytier2), built the same way: one `index.html`, no framework, no build step. The one addition is a small read-only proxy, because Steam doesn't let browsers call it directly. The tabs have drifted from the Spotify build where games call for it.

**Personal use.** Bring your own Steam Web API key. Your profile's Game details must be public for Steam to share your library.

Live: add your Vercel URL here once it's deployed.

| Tab | Start from | What you get |
|---|---|---|
| **Discover** | A few games you love | Lesser-known games from Steam's own "More like this" lists, grouped by the game they came from, with a slider for how obscure |
| **Genre** | A tag and optionally a decade | The next 50 below the obvious picks for that genre or era (`2010s metroidvania`, `90s strategy`, `cozy farming`) |
| **Sommelier** | Your playtime and Wish List | Ten games you don't own, poured from what you actually play. Poured games don't repeat |
| **Library** | The games you own | **Backlog worth a real try**: your barely played games that best fit your taste. **Recommended new games**: ones you don't own, from the developers you play most, from the publishers you play most, or with no restriction |
| **Wish List** | Any tab | Your Steam wishlist plus the games you pick here, with a link to add each pick on Steam |

Every result row has **Play** (games you own, through the Steam app) or **Store Page**, plus **＋ Wish List**. On the right it shows the review count and, under it, the most players the game ever had at one time. Every section is sorted by review count, then by that peak. Long sections collapse behind Show all.

### Wish List and Steam

Tier2 reads your Steam wishlist when your library loads. Steam's Web API can't add to a wishlist (only the signed-in Steam store can), so a pick waits under **Not on Steam yet**: click **Add on Steam**, press Steam's own **Add to your wishlist**, then **Refresh from Steam**. Tier2 never removes anything from your Steam wishlist. By default, games already on it are hidden from results.

## How it maps to Tier2 for Spotify

| Spotify build | Steam build |
|---|---|
| Spotify: login, library, playback, saving | Steam Web API: your profile, owned games, playtime. Play launches `steam://run/<appid>` |
| Last.fm play counts decide hits vs. deep cuts | Steam review counts (all languages) decide hits vs. deep cuts |
| Last.fm similar artists / tracks | Steam's "More like this" for each game |
| Last.fm tags for Mix | Steam's user tags, with Steam's store query ranking a whole tag by reviews |
| Artist / Discover / Mix / Sommelier / Manage Playlists | Discover / Genre / Sommelier / Library. Developer and publisher digging lives inside Library |
| Save to Spotify, Shuffle All | Wish List, with one click per game to add it on Steam. Steam has no API to write wishlists or collections |
| Inventory | Wish List |

## Filters

Filters live above the tabs and apply to every result on every tab, with one exception: in Library, **New Games to Recommend** beats the % positive filter. Games that pass come first; if there aren't enough, the list is filled with games that fail only that test, and their percentage is shown in yellow.

- Hide games you already own and games already on your Steam wishlist (both on by default), Early Access, free-to-play, and adult-only games.
- Minimum share of positive reviews, and a price cap in USD.
- Release-year range, plus specific years or ranges to exclude (`2007, 2016-2018`). The year is the game's original release where Steam knows it.
- Blacklisted developers or publishers, comma-separated. **Verify on Steam** shows what each name matched and offers the exact spelling.
- Blacklisted tags (`Horror, Souls-like`), checked live against Steam's tag list, with the closest real tag offered for typos.

All filter settings are saved in your browser.

## Genre takes loose input

Type `90s strategy`, `2015 metroidvania`, `rougelike deckbuilder` or `cozy farming`. Tier2 matches your words to Steam's real tags, maps common shorthand (deckbuilder → Deckbuilding, soulslike → Souls-like), and fixes small typos (rougelike → Roguelike). Several tags narrow it to games carrying all of them. With **Skip the most-reviewed games** on, Tier2 pulls Steam's full listing for the tag (up to 11,000 games for a decade, including the oldest on Steam) and ranks it by reviews, which is what reaches older games; with it off, the top of Steam's own relevance order is skipped instead. The tags it used are shown above the results.

## Requirements

- A Steam account. Your library and playtime are only readable when your profile's **Game details** are Public.
- A free **Steam Web API key** from [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey).
- Discover and Genre work without either: use **Browse without a library**. Library, Sommelier and the Steam side of the Wish List need both.

## Setup

1. **Get a Steam Web API key.** Go to [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey) and sign in. Steam asks for a domain name: any value works (your Vercel domain, or `localhost`); it isn't checked. Agree to the terms, Register, and copy the 32-character **Key**. Keep it private: it's tied to your account. Steam only issues keys to accounts that have spent at least $5 and aren't limited.
2. **Make your games visible.** On Steam, open your profile → **Edit Profile** → **Privacy Settings**. Set **My profile** and **Game details** to **Public**. Leave "Always keep my total playtime private" unticked, or every game reads as unplayed. Changes can take a few minutes to reach the API.
3. **Find your profile.** Your profile URL works as-is: `https://steamcommunity.com/id/yourname/` or `https://steamcommunity.com/profiles/7656119…/`. So does the custom name on its own, or the 17-digit SteamID64.
4. **Connect.** Open Tier2 Games, paste the key and your profile, Save Keys, then **Connect Steam**. The header shows your name and game count once the library loads, and the Wish List button counts your Steam wishlist. Keys → **Reload my Steam library** picks up new purchases and playtime.

If Connect fails, the message says why (bad key, private game details, unknown profile), and the Request log at the bottom of the app shows the exact Steam response.

To run locally, with Node 20 or newer:

```bash
node dev-server.mjs
```

Then open `http://127.0.0.1:8888/`. The dev server serves the page and runs the same proxy Vercel runs. There are no dependencies to install. A plain static server (like `python -m http.server`) won't work, because the page needs `/api/steam`.

## Deploying

1. In Vercel, **Add New → Project** and import `plaxerx/steamtier2`.
2. Keep the defaults: framework preset **Other**, no build command, no output directory, no environment variables.
3. Deploy. Vercel serves `index.html` as a static page and `api/steam.js` as a serverless function at `/api/steam`.
4. Optional: add a custom domain under **Settings → Domains**. Nothing in the app depends on the domain, and the Steam key doesn't need updating.

Pushing to `main` redeploys. Check the build stamp next to the logo to confirm a deploy landed.

## Cost and privacy

Free. Your key, profile, filters, Wish List picks and tasting memory live in this browser's localStorage, per site. The key goes to this site's proxy with each library request, which forwards it to Steam and stores nothing. Store data (catalogs, tags, reviews) needs no key and is cached by Vercel for a few hours.

## How it's put together

| File | Role |
|---|---|
| `index.html` | The whole app: markup, CSS and JavaScript |
| `api/steam.js` | The proxy: an allowlist of read-only Steam calls. Parses the store's search and "More like this" pages into JSON, trims Steam's tag listings to what Genre needs, and reads all-time peak players from SteamCharts |
| `dev-server.mjs` | Local stand-in for Vercel, no dependencies |
| `scripts/check.mjs` | Syntax check for the page script and the proxy |

Inside `index.html`:

| Piece | Role |
|---|---|
| `proxy()` / `steamApi()` | Fetch wrapper. Store calls are spaced 350 ms apart; a second 429 starts a cooldown and the run keeps whatever it already found |
| `getItems()` | Store metadata for up to 100 games per call (reviews, tags, developers, release, price), cached per session |
| `catalogOf()` / `moreLike()` | A studio's catalog and Steam's similar-games list, cached per session |
| `filterReason()` / `filterFns()` | The Filters card, read once per edit rather than per game |
| `buildTaste()` / `fitScore()` | Playtime-weighted tag profile (log hours, so 500 h doesn't drown out everything) and a 0–100 fit for any game |
| `hitCount()` | How many of a studio's most-reviewed games count as its hits, scaled to catalog size |
| `loadPeaks()` / `sortByPop()` | All-time peak players, cached in the browser for 30 days; reviews first, peak as the tie-break |
| `loadSteamWishlist()` / `wishBtn()` | Your Steam wishlist, merged with the picks made here |
| `gameLi()` | Every result row: art, reviews and peak players, Play / Store Page, Wish List |

## Development

- **Bump the build stamp** (`const BUILD` near the top of the script) on every change. It shows in the header and is how you confirm a deploy landed.
- **Syntax-check before pushing.** A broken edit takes the whole app down:
  ```bash
  node scripts/check.mjs
  ```
- **Restart `dev-server.mjs` after editing `api/steam.js`.** The page reloads on refresh; the proxy doesn't.
- **New Steam calls go on the proxy's allowlist** (`API_METHODS` in `api/steam.js`). Mark whether each needs the user's key.
- **Errors should say why.** Status code, which key, what to do next. The Request log at the bottom of the app records every call with its status and full error body. The key never appears in it.

## Known limits

- Prices and store search use the US store (`cc=us`).
- Decade mixes scan up to 8,000 of a tag's most popular games plus the 3,000 oldest on Steam. Very obscure games in very large tags (Strategy, Action) can fall outside that scan.
- Games originally released before Steam often carry their re-release date, so they can land in a later decade.
- "More like this" and the store search are store pages, not documented APIs, so Steam can change them. The proxy parses them in one place (`parseRows`, `moreLike`) to keep fixes small.
- Peak players come from SteamCharts, which has tracked Steam since mid-2012 and skips games almost nobody plays. Older games can show a lower peak than they really had, and tiny ones show "no peak data".
- The Wish List can't write to Steam. Each pick needs one click on its store page.
- Library and Sommelier read playtime only. Steam doesn't expose per-game ratings to this key.

## Planning notes

[docs/steam-game-data.md](docs/steam-game-data.md) lists every characteristic of a game the app can read, by source, with what each costs and what's still unused.

[docs/tier2-games-project-scope.md](docs/tier2-games-project-scope.md) and [docs/tier2-games-codex-handoff.md](docs/tier2-games-codex-handoff.md) are the original product brainstorm and the scope of an earlier demo-data prototype. They describe ideas beyond what's built (predicted playtime, pricing history, community summaries), not the current app.

## Credits

Made by [plaxerx](https://github.com/plaxerx), with development assistance from [Claude](https://claude.ai).

Game data from Steam; all-time peak players from [SteamCharts](https://steamcharts.com). Not affiliated with or endorsed by Valve.

## License

GPL-3.0, see [LICENSE](LICENSE).
