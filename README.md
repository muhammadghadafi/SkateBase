<div align="center">

# SkateBase

**Find skate spots, learn tricks, and train with an AI coach.**

A full-stack web app for skateboarders, built with React, Express, PostgreSQL, Google Gemini and the YouTube Data API.

[**Live demo →**](https://skate-base.vercel.app)

![SkateBase home page](docs/screenshots/home.png)

</div>

## Features

- **Skate spots.** Browse, search and filter community-mapped spots by style (park, street, vert, transition, flatground). Each spot has a detail page with a map and directions. Signed-in users can add, edit and delete their own spots.
- **Tutorials.** Search YouTube for any trick, use quick picks for common tricks, and watch the video in the app. The page opens on a fresh mix of trick tutorials.
- **AI Coach.** Chat with a coach powered by Google Gemini. It knows your skill level and favourite tricks, and your conversation history is saved.
- **Sessions.** Log practice sessions (date, trick, duration, 1–5 rating, notes, video link), filter them by trick, and see your totals add up.
- **Favorites.** Save spots and tutorials to your own collection.
- **Crew chat (realtime).** Chat with every skater who is online, using Socket.IO. The navbar shows how many skaters are online, and the spot list refreshes, with a toast, when someone adds a new spot.
- **Accounts.** Sign up with email and password or with Google. Your profile includes an avatar, skill level and preferred tricks.
- **Motion design.** Split-text reveals, a parallax hero, shared-layout transitions and hover effects. All of them turn off automatically when the user prefers reduced motion.

## Screenshots

| Spots | Spot detail |
|---|---|
| ![Spots](docs/screenshots/spots.png) | ![Spot detail](docs/screenshots/detail.png) |

| Tutorials | AI Coach |
|---|---|
| ![Tutorials](docs/screenshots/tutorials.png) | ![AI Coach](docs/screenshots/coach.png) |

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Zustand, Motion, Axios, Socket.IO client, React Markdown |
| Backend | Node.js, Express, Socket.IO, Sequelize, PostgreSQL, JWT, bcrypt, Multer |
| Integrations | Google Gemini (AI coach), YouTube Data API v3 (tutorials), Google Identity Services (sign-in) |
| Testing | Jest and Supertest, with a 90% coverage threshold |
| Hosting | Vercel (client), AWS EC2 with Nginx and PM2 (API), Supabase Postgres (database) |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| V[Vercel<br/>React SPA]
  V -->|/api and /uploads proxy| N[Nginx on AWS EC2]
  N --> E[Express API<br/>PM2]
  B -. WebSocket .-> N
  E --> D[(Supabase<br/>PostgreSQL)]
  E --> G[Google Gemini]
  E --> Y[YouTube Data API]
```

Vercel rewrites `/api/*` and `/uploads/*` to the API server (see [client/vercel.json](client/vercel.json)). The browser only ever talks to one HTTPS origin, so the app needs no CORS setup and has no mixed-content issues.

Realtime features use Socket.IO on the same Express server. Vercel rewrites cannot carry WebSockets, so in production the client connects straight to the API through `VITE_SOCKET_URL`, which must be an HTTPS address. The steps are in [docs/BLUEPRINT.md](docs/BLUEPRINT.md#realtime-di-production).

## Project structure

```
SkateBase/
├── client/          React app (Vite)
│   └── src/
│       ├── components/   UI building blocks (Button, Field, SpotCard, Motion helpers…)
│       ├── views/        One file per page, plus BaseLayout (navbar + outlet)
│       ├── stores/       Zustand stores: useAuth, useSpots, useFavorites (devtools, immer)
│       ├── contexts/     initialContext + SocketProvider (connection status, online count)
│       ├── socket/       Socket.IO client instance
│       ├── constants/    baseUrl
│       └── helpers/      Axios instance, helpers, toasts
├── server/          Express API
│   ├── src/              controllers, routes, models, migrations, seeders, services, socket
│   ├── tests/            Jest + Supertest suites
│   └── postman/          API collection
└── docs/             BLUEPRINT.md (how this project is built) and screenshots
```

The patterns used here (Zustand stores, Context, Socket.IO, data fetching and route guards) are explained step by step in [docs/BLUEPRINT.md](docs/BLUEPRINT.md), written in Indonesian, as a starting point for new projects.

## Run it locally

You need Node.js 20+ and PostgreSQL.

**1. API**

```bash
cd server
npm install
cp .env.example .env        # then fill in the keys
npm run db:setup            # create tables and seed categories
npm run dev                 # http://localhost:3000
```

The spot seeder needs at least one user, because every spot has a creator. Register an account in the app first, then run `npx sequelize-cli db:seed --seed 20261203000002-seed-spots.js`.

**2. Client**

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api`, `/uploads` and `/socket.io` to `localhost:3000`, so you don't need to configure the client. To enable Google sign-in, put your OAuth Client ID in the `google-client-id` meta tag in [client/index.html](client/index.html).

### Environment variables (server)

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | API port (default `3000`) |
| `DATABASE_URL` | Postgres connection string, used when `NODE_ENV=production` |
| `SECRET_KEY` | JWT signing secret |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID, used to verify Google sign-in |
| `GEMINI_API_KEY` | Google AI Studio key for the AI coach |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key for tutorials |
| `CORS_ORIGIN` | Allowed browser origins, comma-separated |

In development and test, the database settings come from [server/src/config/config.json](server/src/config/config.json).

### Environment variables (client, optional)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE` | API base URL (default `/api`) |
| `VITE_SOCKET_URL` | Socket.IO server URL. Leave it empty locally; in production, use the API's HTTPS address |

## Tests

```bash
cd server
npm test
```

The suite covers the REST API and the Socket.IO events (chat, online count, guests who can't send messages, and `spot:created`).

## Deployment

- **Client (Vercel).** Set the root directory to `client`. Vercel builds with `npm run build` and serves `dist`. [client/vercel.json](client/vercel.json) proxies the API and handles SPA routing.
- **API (AWS EC2).** Nginx forwards port 80 to the Express app, which [PM2](https://pm2.keymetrics.io/) keeps running. To update the server:

  ```bash
  cd ~/SkateBase/server && git pull && npm ci && pm2 restart skatebase-api
  ```

  For realtime features, nginx must also forward WebSocket upgrades (`Upgrade` and `Connection` headers).
- **Database.** Supabase Postgres. Run migrations with `NODE_ENV=production npm run db:migrate`.

The full API reference is in [server/README.md](server/README.md).

## Author

**Muhammad Ghadafi** · [GitHub](https://github.com/muhammadghadafi)

Built as the individual project for Hacktiv8 Phase 2.
