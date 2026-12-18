# Together

A polished watch-party website: share a browser tab **with audio**, see each other on camera, chat, and invite friends with one link. Built with React + TypeScript and a LiveKit SFU so quality stays high as more people join.

## Why this design

- **Website, not an app:** anyone can join from a link on any device — no install, no app store.
- **SFU, not peer-to-peer mesh:** the sharer uploads one stream and the server forwards it. Quality holds past 3–4 people, and latency stays low (typically 100–300 ms end-to-end).
- **Prejoin screen:** check camera, mic and name before entering.
- **Great on mobile:** viewers use any modern browser; the host shares from Chrome or Edge for tab audio.

> Browser reality check: only Chromium browsers (Chrome/Edge/Opera) can capture **tab audio**. Firefox and Safari can share video but not tab audio. Chrome/Firefox on Android can't share the screen at all. Viewers on any device are fine.

## Run locally

Requires Node.js 18+ (Node 20/22/26 recommended).

```powershell
npm install
Copy-Item .env.example .env
# edit .env with your LiveKit Cloud URL, API key and secret
npm run dev
```

Open <http://localhost:5173>.

1. Create a free project at [cloud.livekit.io](https://cloud.livekit.io).
2. In the project, copy the **URL**, **API key** and **API secret** into `.env`.
3. Restart `npm run dev` and reload the page.

The app will show a setup screen until those three values are present.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the API server (:5174) and Vite (:5173) together |
| `npm run build` | Type-checks and builds the production site into `dist/` |
| `npm start` | Serves the built site plus the API on `PORT` (default 5174) |
| `npm run typecheck` | Type-check only |

## Go live on Render

This project is ready for [Render](https://render.com) as a single Node web service: Express serves the built Vite site and the token API on the same URL. `render.yaml` is a Blueprint that configures everything.

### 1. Push the project to GitHub

```powershell
git init -b main
git add .
git commit -m "Together watch-party site"
gh repo create together --public --source=. --push
```

(`gh` is the GitHub CLI; run `gh auth login` first if needed.)

### 2. Create the Render Blueprint

1. Open <https://dashboard.render.com> and sign in (GitHub works).
2. Click **New → Blueprint** and pick your `together` repository.
3. Render reads `render.yaml`: free plan, Singapore region, Node 22, build `npm ci && npm run build`, start `npm start`, health check `/api/health`.
4. When prompted, paste these three secrets from your local `.env`:
   - `LIVEKIT_URL`
   - `LIVEKIT_API_KEY`
   - `LIVEKIT_API_SECRET`
5. Click **Apply / Deploy**. In a couple of minutes your site is live at `https://together-xxxx.onrender.com`.

Every push to `main` redeploys automatically.

### Render notes

- **Free plan sleeps after ~15 minutes of no traffic.** The next visitor waits ~30–60 seconds for it to wake up. Upgrade to a paid instance to keep it always warm.
- LiveKit media still flows browser ↔ LiveKit Cloud directly; Render only serves the site and mints tokens, so latency is unaffected.
- To deploy manually instead of a Blueprint: Web Service → Runtime **Node** → Build `npm ci && npm run build` → Start `npm start` → Health check `/api/health` → add the three `LIVEKIT_*` env vars.

Keep `.env` and your LiveKit secret private; never commit `.env`. Tokens are short-lived (2 hours) and scoped to a single room.

## Stack

- React 19 + TypeScript + Vite
- `@livekit/components-react` for the room, prejoin, controls, chat and grid
- `livekit-server-sdk` for short-lived room tokens
- Express for the token endpoint

## Project layout

```
server/index.mjs        Token API + production static server
src/App.tsx             Flow: landing -> prejoin -> room
src/components/         Landing, Preflight, Room, SetupCard, icons
src/styles.css          Design system + LiveKit theme overrides
```

## Future upgrades

- Native apps (React Native / Flutter) if you need phone-based or background sharing.
- Recording / playback with LiveKit Egress.
- Custom SFU (mediasoup) if you want to self-host media and avoid cloud costs.
