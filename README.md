# Tier2 Games

Find the hidden gems of Steam based on your play style and the games you already own. Filter out all the "good" games you already passed on, and skip the algorithm that's never accurate.

Tier2 Games ranks a developer, a genre or decade, or your own taste by how many people actually reviewed each game, then rebuilds it from the tier just below the games everyone already knows, checked against the Steam library you own and play.

It's the Steam edition of [Tier2](https://github.com/plaxerx/spotifytier2), built the same way: one `index.html`, no framework, no build step. The one addition is a small read-only proxy, because Steam doesn't let browsers call it directly.

**Personal use.** Bring your own Steam Web API key. Your profile's Game details must be public for Steam to share your library.

Live: add your Vercel URL here once it's deployed.

| Tab | Start from | What you get |
|---|---|---|
| **Developer** | One studio or publisher | Their catalog split into tiers: the most-reviewed hits removed, fan favorites, deeper cuts, obscure. Or skip the top X and take the next Y, or list the full catalog |
| **Discover** | A few games you love | Lesser-known games from Steam's own "More like this" lists, grouped by the game they came from, with a slider for how obscure |
| **Mix** | A tag and optionally a decade | The next 50 below the obvious picks for that genre or era (`2010s metroidvania`, `90s strategy`, `cozy farming`) |
| **Sommelier** | Your playtime | Ten games you don't own, poured from what you actually play. Keep the good ones in your Cellar, which sharpens future pours |
| **Library** | The games you own | An analysis: your heavy rotation, a backlog ranked by how well each unplayed game fits your taste, deeper cuts from the developers you play most, and similar games you don't own |
| **Inventory** | Any tab | A staging list that survives reloads. Collect games from every tab, then copy the list or download a CSV |

Every result row has Play (games you own, through the Steam app) or Store, plus Keep / Add. Every section has Keep all / Drop all, and long sections collapse behind Show all. Whatever you keep can be rolled with **Pick one for me**, exported, or sent to the Inventory.

## How it maps to Tier2 for Spotify

| Spotify build | Steam build |
|---|---|
| Spotify: login, library, playback, saving | Steam Web API: your profile, owned games, playtime. Play launches `steam://run/<appid>` |
| Last.fm play counts decide hits vs. deep cuts | Steam review counts (all languages) decide hits vs. deep cuts |
| Last.fm similar artists / tracks | Steam's "More like this" for each game |
| Last.fm tags for Mix | Steam's user tags, with Steam's store query ranking a whole tag by reviews |
| Artist / Discover / Mix / Sommelier / Manage Playlists | Developer / Discover / Mix / Sommelier / Library |
| Save to Spotify, Shuffle All | Export (copy or CSV), Pick one for me. Steam has no API to write wishlists or collections |

## Filters

Filters live above the tabs and apply to every result on every tab.

- Hide games you already own (on by default), Early Access, free-to-play, and adult-only games.
- Minimum share of positive reviews, and a price cap in USD.
- Release-year range, plus specific years or ranges to exclude (`2007, 2016-2018`). The year is the game's original release where Steam knows it.
- Blacklisted developers or publishers, comma-separated. **Verify on Steam** shows what each name matched and offers the exact spelling.
- Blacklisted tags (`Horror, Souls-like`), checked live against Steam's tag list, with the closest real tag offered for typos.

All filter settings are saved in your browser.

## Mix takes loose input

Type `90s strategy`, `2015 metroidvania`, `rougelike deckbuilder` or `cozy farming`. Tier2 matches your words to Steam's real tags, maps common shorthand (deckbuilder → Deckbuilding, soulslike → Souls-like), and fixes small typos (rougelike → Roguelike). Several tags narrow the mix to games carrying all of them. With **Rank by review count** on, Tier2 pulls Steam's full listing for the tag (up to 11,000 games for a decade, including the oldest on Steam) and ranks it by reviews, which is what reaches older games; with it off, you get Steam's own relevance order. The tags it used are shown above the results.

## Requirements

- A Steam account. Your library and playtime are only readable when your profile's **Game details** are Public.
- A free **Steam Web API key** from [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey).
- Developer, Discover and Mix work without either: use **Browse without a library**. Library and Sommelier need both.

## Setup

1. **Get a Steam Web API key.** Go to [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey) and sign in. Steam asks for a domain name: any value works (your Vercel domain, or `localhost`); it isn't checked. Agree to the terms, Register, and copy the 32-character **Key**. Keep it private: it's tied to your account. Steam only issues keys to accounts that have spent at least $5 and aren't limited.
2. **Make your games visible.** On Steam, open your profile → **Edit Profile** → **Privacy Settings**. Set **My profile** and **Game details** to **Public**. Leave "Always keep my total playtime private" unticked, or every game reads as unplayed. Changes can take a few minutes to reach the API.
3. **Find your profile.** Your profile URL works as-is: `https://steamcommunity.com/id/yourname/` or `https://steamcommunity.com/profiles/7656119…/`. So does the custom name on its own, or the 17-digit SteamID64.
4. **Connect.** Open Tier2 Games, paste the key and your profile, Save Keys, then **Connect Steam**. The header shows your name and game count once the library loads. Keys → **Reload my Steam library** picks up new purchases and playtime.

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

Free. Your key, profile, filters, Inventory, Cellar and tasting memory live in this browser's localStorage, per site. The key goes to this site's proxy with each library request, which forwards it to Steam and stores nothing. Store data (catalogs, tags, reviews) needs no key and is cached by Vercel for a few hours.

## How it's put together

| File | Role |
|---|---|
| `index.html` | The whole app: markup, CSS and JavaScript |
| `api/steam.js` | The proxy: an allowlist of read-only Steam calls. Parses the store's search and "More like this" pages into JSON, and trims Steam's tag listings to what Mix needs |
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
| `assignTiers()` | Hits vs. Tier 2–4 by review count, scaled to catalog size |
| `gameLi()` | Every result row: art, Play / Store, Keep / Add |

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
- Library and Sommelier read playtime only. Steam doesn't expose per-game ratings or your wishlist order to this key.

## Planning notes

[docs/tier2-games-project-scope.md](docs/tier2-games-project-scope.md) and [docs/tier2-games-codex-handoff.md](docs/tier2-games-codex-handoff.md) are the original product brainstorm and the scope of an earlier demo-data prototype. They describe ideas beyond what's built (predicted playtime, pricing history, community summaries), not the current app.

## Credits

Made by [plaxerx](https://github.com/plaxerx), with development assistance from [Claude](https://claude.ai).

Game data from Steam. Not affiliated with or endorsed by Valve.

## License

GPL-3.0, see [LICENSE](LICENSE).
