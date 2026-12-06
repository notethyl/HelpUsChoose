# Help Us Choose

A shared game-night voting site built with a Cloudflare Worker, D1, and plain HTML, CSS, and JavaScript.

## Current game list

The selection page reads the catalogue in `public/games.json`. The current list contains:

- Minecraft
- Team Fortress 2
- Roblox
- How To Fish
- Super Smash Bros Ultimate
- Muck
- R.E.P.O.
- Straftat

The cover art is stored in `public/covers/`. The catalogue and images already in those folders are the source of truth for the game grid.

## Add or update games

1. Upload the cover image to `public/covers/`. Use a portrait image at 600 × 900 pixels (2:3) where possible.
2. Add an object to the array in `public/games.json`:

   ```json
   {
     "id": "short-game-id",
     "name": "Game Title",
     "cover": "/covers/short-game-id.jpg"
   }
   ```

3. Keep each ID unique and stable. Use lowercase letters, numbers, and hyphens. The cover path must match the image filename.
4. Commit the image and JSON edit. Cloudflare can publish the update when a commit reaches the connected branch.

See [GAME_CATALOGUE.md](GAME_CATALOGUE.md) for the editing guide. Missing images use `public/covers/placeholder.svg`.

## December advent calendar

The hidden calendar is available by clicking the site logo, or directly at `/advent.html`.

All 31 days are defined in `public/advent.json`. Days remain locked until manually edited. To publish a reward, edit that day's entry and set `unlocked` to `true`, then provide non-empty `icon`, `title`, and `description` values. The icon can be an emoji or a short symbol. Commit the change to deploy it. Set `unlocked` back to `false` to reseal a day.

Example entry:

```json
{
  "day": 1,
  "unlocked": true,
  "icon": "★",
  "title": "First reward",
  "description": "A small surprise for the first day."
}
```

The calendar does not unlock days based on the current date. Locked days respond with `Patience.`.

### Optional trivia challenges

A day can omit the `challenge` property (or set it to `null`) to use the normal reveal flow. To require a trivia answer before its reward is revealed, add a challenge object:

```json
{
  "day": 2,
  "unlocked": true,
  "icon": "★",
  "title": "Second reward",
  "description": "A reward behind a question.",
  "challenge": {
    "question": "What is the capital of Canada?",
    "answer": "Ottawa",
    "acceptedAnswers": ["ottawa, ontario", "the city of Ottawa"]
  }
}
```

- `question` is the prompt shown to the user.
- `answer` is the main correct answer.
- `acceptedAnswers` is an optional array of additional correct answers.
- Answers are checked without regard to capitalization, and repeated spaces are normalized.
- Users can retry incorrect answers. A correct answer reveals the reward and saves that reveal in their browser.

Challenges are a casual puzzle gate, not secure authentication: the challenge answers are included in the public calendar JSON and can be inspected by anyone who knows how to view the site's files.

### Day 12 runner and global high scores

- The first Day 12 run ends when the player reaches the configured target score and reveals the reward.
- The revealed reward includes **Play Again?**, which starts an endless high-score run.
- Endless runs continue until Scout hits an obstacle. The player enters a leaderboard name after their first run; the name is remembered in that browser.
- Each browser has a persistent player ID. The server stores that player's best score in D1, and the game displays the global high-score list.
- The high-score table is shared across visitors. Clearing browser storage or switching browsers creates a new player identity.
- The leaderboard is a casual public scoreboard, not cheat-proof authentication.

The `runner_highscores` table is created by the `0002_runner_highscores.sql` migration. The `0003_runner_seed_highscores.sql` migration permits zero-point entries and inserts the initial fictional leaderboard characters. Scout is pinned above the score-sorted entries and displays **Still going** instead of a numeric score. The other entries are sorted from highest to lowest score. The deploy script applies pending remote D1 migrations before publishing the Worker.

## Site icon and font

Upload these two files directly into the **`public/`** folder:

- `public/icon.png` — used for the browser tab icon and the small logo in the site header.
- `public/font.woff2` — used for both headings and regular page text.

The filenames and paths are case-sensitive. No HTML or CSS edits are needed after uploading the files. The font file is registered as a regular-weight font; the browser will synthesize bold for headings and labels where the design requests it.

## Voting

- Left-click a game to vote for it. Left-click it again to clear the vote.
- Right-click a game to vote against it. Right-click it again to clear the vote. Touch users can press and hold.
- Each browser profile has one active submission. Submitting again replaces that profile's previous submission.
- Results show the collected submissions and who voted for or against each visible game.
- The results toggle controls whether opposing votes are subtracted. With it enabled, the chart score is `max(0, positive votes - negative votes)`.
- Games with a displayed score of zero are omitted from the chart.
- Reset on the results page removes only the current browser profile's submission.
- The **Reset all votes** control on the main selection page clears every saved submission for everyone after a confirmation. It is available to anyone who can visit the page, so use it only when the group is ready to start a fresh round.

The browser ID is stored in local storage. This is suitable for a casual group poll, but it is not account authentication: clearing browser storage or using another browser profile creates another voting identity. Names and votes are visible to anyone who can open the results page.

## Local development

Install Node.js, then run:

```sh
npm install
npm run db:local
npm run dev
```

Wrangler prints the local address, usually `http://localhost:8787`. Local development uses a local D1 database and does not change production votes.

## Cloudflare setup

The Worker serves the files in `public/`, handles the voting API in `src/index.js`, and stores submissions in D1.

1. Create a D1 database named `game-night-votes` in Cloudflare, or run `npx wrangler d1 create game-night-votes`.
2. Copy the database ID into `wrangler.jsonc`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
3. Install dependencies with `npm install`.
4. In Cloudflare Workers & Pages, create a Worker from the GitHub repository `notethyl/HelpUsChoose`.
5. Set the Worker name to `help-us-choose` to match `wrangler.jsonc`. Set the deploy command to `npm run deploy`. No frontend build step is required.
6. The deploy script applies pending remote D1 migrations before publishing the Worker. Subsequent pushes to the connected branch can trigger automatic deployments.

Cloudflare's current guides: [GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) and [D1 setup](https://developers.cloudflare.com/d1/get-started/).
