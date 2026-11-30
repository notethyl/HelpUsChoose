# Managing the game list

The catalogue has two parts:

- `public/games.json` contains the game IDs, display titles, and cover image paths.
- `public/covers/` contains the actual cover image files.

## Add a game

1. Open `public/covers/` and upload the cover image. Recommended dimensions are **600 × 900 pixels**.
2. Open `public/games.json` and add a new object inside the JSON array:

   ```json
   {
     "id": "elden-ring",
     "name": "Elden Ring",
     "cover": "/covers/elden-ring.jpg"
   }
   ```

3. Save both files in the same commit.

The `id` must be unique and should not be changed after votes have been submitted. Use lowercase letters, numbers, and hyphens. The `cover` value is a path from the website root, so it must start with `/covers/`.

## Example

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
  },
  {
    "id": "elden-ring",
    "name": "Elden Ring",
    "cover": "/covers/elden-ring.jpg"
  }
]
```

## Image guidelines

- Recommended: 600 × 900 pixels (2:3 portrait).
- Formats: JPG, PNG, WebP, or SVG.
- Use a descriptive filename that matches the game ID.
- Keep file names lowercase and use hyphens instead of spaces.
- Large images can slow down the page; compress them before uploading.

After the files are committed, the connected Cloudflare deployment will publish the updated catalogue and images.
