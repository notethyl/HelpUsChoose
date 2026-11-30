# HelpUsChoose

A shared game-night voting site. The game catalogue is kept separate from the voting code so titles and cover art can be changed without editing the interface.

## Game catalogue

**Add games in `public/games.json` and put their cover images in `public/covers/`.**

1. Upload a portrait cover image to `public/covers/`. Use 600 × 900 pixels (2:3 ratio) for best results. JPG, PNG, WebP, and SVG are suitable.
2. Add one object to the array in `public/games.json`:

   ```json
   {
     "id": "short-game-id",
     "name": "Game Title",
     "cover": "/covers/short-game-id.jpg"
   }
   ```

3. Use a unique, lowercase ID with hyphens. The cover path must match the uploaded filename exactly.
4. Save and commit the changes. Once Cloudflare is connected to this repository, a push to the production branch will redeploy the site.

Example catalogue:

```json
[
  {
    "id": "minecraft",
    "name": "Minecraft",
    "cover": "/covers/minecraft.jpg"
  },
  {
    "id": "team-fortress-2",
    "name": "Team Fortress 2",
    "cover": "/covers/team-fortress-2.jpg"
  }
]
```

See [GAME_CATALOGUE.md](GAME_CATALOGUE.md) for the full editing guide. The `public/covers/` directory is where all game artwork belongs. Keep game IDs stable after votes have been submitted.

## Voting behaviour

- Left-click a game to vote for it. Left-click again to clear the vote.
- Right-click a game to vote against it. Right-click again to clear the vote. Touch users can press and hold.
- Each browser profile has one active submission. Submitting again replaces that profile's previous submission.
- Results show positive and negative votes and who cast them.
- The results toggle can include or exclude negative votes. When included, the chart score is `max(0, positive - negative)`.
- Games with a displayed score of zero are omitted from the pie chart.
- Reset removes the current browser profile's submission.

## Cloudflare deployment

The application uses a Cloudflare Worker for the API and Cloudflare D1 for shared vote storage. The static site is served from `public/`.

1. Create a D1 database with `npx wrangler d1 create game-night-votes`.
2. Put its ID in `wrangler.jsonc`.
3. Apply the database migration with `npm run db:remote`.
4. Connect this repository to a Cloudflare Worker and deploy using `npm run deploy`.

See the project setup instructions in the repository once the application files have been added.
