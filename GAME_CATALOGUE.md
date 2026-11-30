# Game catalogue

The selection page reads `public/games.json`. Add cover files to `public/covers/`.

## Current games

| ID | Display name | Cover file |
|---|---|---|
| `minecraft` | Minecraft | `minecraft.jpg` |
| `team-fortress-2` | Team Fortress 2 | `team-fortress-2.jpg` |
| `roblox` | Roblox | `roblox.jpg` |
| `howtofish` | How To Fish | `howtofish.jpg` |
| `ssbu` | Super Smash Bros Ultimate | `ssbu.jpg` |
| `muck` | muck | `muck.jpg` |
| `repo` | R.E.P.O. | `repo.jpg` |
| `straftat` | Straftat | `straftat.jpg` |

## Add a game

1. Upload its cover image into `public/covers/`. A 600 × 900 image (2:3 portrait) is recommended.
2. Add an object to the JSON array in `public/games.json`:

   ```json
   {
     "id": "elden-ring",
     "name": "Elden Ring",
     "cover": "/covers/elden-ring.jpg"
   }
   ```

3. Keep the ID unique and use lowercase letters, numbers, or hyphens.
4. Make the cover path match the uploaded file exactly.
5. Commit both changes.

## Notes

- Keep IDs stable after people have voted. Stored votes are associated with game IDs.
- JPG, PNG, WebP, and SVG covers are supported.
- Use compressed images to keep the page quick to load.
- If an image cannot be loaded, the page displays `public/covers/placeholder.svg`.
