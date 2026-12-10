# Infinite Ammo

A silly single-player action story: everyone calls the F-rank Gunslinger trash, but he has infinite ammo.
TypeScript + Phaser 4 + Vite. Plays on desktop (mouse + keyboard) and phones (touch sticks), and installs as an app from the GitHub Pages site.

- `npm ci && npm run dev` to play locally, `npx vitest run` for tests, `npx vite build` for the static site in `dist/`.
- **VR story edition** at `/vr/` (e.g. https://mostafa-clique.github.io/infinte-ammo/vr/): Book One retold slowly in WebXR (three.js). Open it in a headset browser (Quest Browser, Pico, Vision Pro Safari) and press Enter VR, or play it on any screen with drag-to-look. Code in `src/vr/`, logic in `src/systems/StoryDirector.ts` and `src/systems/Encounter.ts`, tunables in the `VR` blocks of `src/config/balance.ts`.
- Every push to `main` builds and deploys to GitHub Pages (`.github/workflows/pages.yml`).
- All tunable numbers: `src/config/balance.ts`. Art: Dungeon Crawl Stone Soup tiles and Kenney (CC0), see `public/assets/CREDITS.txt`.
