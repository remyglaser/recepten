# recepten.remyglaser.nl

Recipe website: a small Node/TypeScript server that renders recipes from a separate content folder.
Code lives in this repo. Recipes live elsewhere (e.g. their own git repo) and are read at runtime, so adding or
editing a recipe needs no build or release, just save the file (or `git pull` on the server).

## Stack

- [Hono](https://hono.dev) + Hono JSX (server-side rendering), Node ≥ 22, TypeScript (strict)
- Bootstrap 5.3 (Sass), compiled to `dist/client/style.css`
- esbuild for the small client scripts (servings scaling, live search)
- markdown-it + gray-matter + zod for parsing recipes
- ESLint (typescript-eslint), Vitest

## Development

```sh
npm install
RECIPES_DIR=./recepten-content npm run dev   # http://127.0.0.1:3000
npm run lint
npm run typecheck
npm test
```

Environment variables:

| Variable      | Default              | Meaning                                     |
| ------------- | -------------------- | ------------------------------------------- |
| `RECIPES_DIR` | `./recepten-content` | Folder with the recipe files                |
| `PORT`        | `3000`               | HTTP port                                   |
| `HOST`        | `127.0.0.1`          | Bind address (use a reverse proxy in front) |

## Recipe format

Each recipe is a Markdown file with YAML frontmatter, anywhere in `RECIPES_DIR` (subfolders allowed).

```markdown
---
title: Mandu, Koreaanse knoedels
servings: 4 # number of servings the amounts are written for
categories: [Overig, Koreaans] # optional; defaults to the top-level folder name
description: Korte omschrijving # optional, shown on the overview card
image: mandu.jpg # optional, relative to the .md file
source: https://example.com # optional
tags: [knoedels] # optional, used by search
---

## Ingrediënten

- {250 g} gemengd gehakt
- {3} lente-uien
- zout

## Bereidingswijze

### De vulling

1. Doe het gehakt in een schaal en voeg {1 tl} zout en {½ el} sesamolie toe.
```

- `{amount unit}` marks an amount that scales with the number of servings. It works anywhere, including in the steps.
  Amounts can be written as `250`, `.5`, `1,5`, `3/5`, `½` or `1½`. The unit is optional.
- Units that get converted: `g`, `kg`/`kilo`, `ounces`/`oz`, `ml`, `cl`, `dl`, `l`, `tl`/`theelepel(s)`,
  `el`/`eetlepel(s)`, `dessertlepel`, `cups`, `kopje`, `borrelglas`, `sherryglas`, `wijnglas`, `druppels`,
  `mespunt`, `snufje`. Other units (`blikken`, `teentjes`, …) are scaled but left as they are.
- Images (`.jpg`, `.png`, `.webp`, …) and PDFs next to a recipe are served under `/media/…`, so
  `![](foto.jpg)` in a recipe works.
- Files with invalid frontmatter are skipped and logged; they never break the site.
- The URL is derived from the path: `Sauzen/Pesto Genovese.md` → `/recept/sauzen/pesto-genovese`.

## Migrating the old HTML recipes

```sh
npm run migrate -- ./recepten-content
```

Converts every old `.html` recipe that used `recept.js` into Markdown (keeping the folder as the category).
Existing `.md` files in the target are never overwritten.

## Deployment

```sh
npm ci
npm run build
RECIPES_DIR=/srv/recepten-content node dist/server/index.js
```

Example systemd unit (`/etc/systemd/system/recepten.service`):

```ini
[Unit]
Description=Recepten
After=network.target

[Service]
WorkingDirectory=/srv/recepten.remyglaser.nl
Environment=RECIPES_DIR=/srv/recepten-content
Environment=PORT=3000
ExecStart=/usr/bin/node dist/server/index.js
Restart=on-failure
User=www-data

[Install]
WantedBy=multi-user.target
```

To update recipes: `git -C /srv/recepten-content pull`. Changes show up on the next page load.
Code changes only need `git pull && npm ci && npm run build && systemctl restart recepten`.

## JSON API

- `GET /api/recipes`: all recipes (metadata)
- `GET /api/recipes/<slug>`: one recipe including rendered HTML

## License

The code is licensed under the [MIT License](LICENSE). This does not cover the recipes and their images.
