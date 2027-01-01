# Sunhold Keep

A playable third-person medieval village prototype. Walk the gate road, inspect the keep and workshops, gather timber and stone, and raise the Timber Lodge.

This folder is a standalone TypeScript + Vite + Babylon.js app. The rest of the repository is the Babylon.js engine.

## Start

```bash
cd game
npm install
npm start
```

Then open `http://127.0.0.1:5173`.

The models, textures, and sky are served from `public/__cursor/assets`. That folder is kept out of git because of its size, and a published build serves the same files at `/__cursor/assets/`.

## Controls

- `WASD` move
- `Shift` run
- Mouse look (click the village to capture the pointer)
- Mouse wheel adjusts camera distance
- `Space` jump
- `E` interact with a nearby building or resource pile
- `Esc` close a panel or release the mouse

Low, Medium, and High change bloom, shadow resolution, fog, and grass.

## Production build

```bash
cd game
npm run build
npm run preview
```

Asset licenses are listed in `ASSETS.md`.
