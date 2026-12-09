# Grid Commander

A playable 3D electrical-grid command and rescue vertical slice built with Three.js and TypeScript.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite.

## Controls

- **WASD / Arrow keys:** move the camera
- **Mouse:** orbit/inspect where supported
- **R:** reset the scenario
- **Dispatch panel:** change generator output

## Scripts

- `npm run dev` — start the development server
- `npm run build` — type-check and create a production build
- `npm test` — run simulation tests

## Vertical slice

The starting scenario includes a regional 3D grid, three dispatchable sources, live demand and frequency, reserve telemetry, storm-induced solar loss, and a score that rewards stable operation.
