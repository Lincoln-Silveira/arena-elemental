# Arena Elemental

You are a material in a shrinking arena. Eight elements fight over the map in matches of about 75 seconds. Drag to aim the current, tap to surge, and use two skills. Whoever holds the most territory at the end — or is the last one standing — wins.

Crystals are the in-game currency. They are not real money.

## Stack

TypeScript, Vite, Phaser and Vitest. The game runs in the browser first. The same web build is wrapped for desktop with Tauri and for Android with Capacitor. An optional Cloudflare Worker can serve the static site.

## Run locally

You need [Node.js](https://nodejs.org/) 20 or newer and npm.

```bash
npm install
npm run dev
```

The game opens at [http://localhost:5173](http://localhost:5173).

```bash
npm test          # rules and simulation
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

## License

MIT
