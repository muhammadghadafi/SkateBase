# SkateBase API

The Express + PostgreSQL backend for [SkateBase](../README.md).

## Setup

You need Node.js 20+ and PostgreSQL 15+.

```bash
npm install
cp .env.example .env      # fill in the keys
npm run db:setup          # migrate + seed categories (and spots, once a user exists)
npm run dev               # http://localhost:3000
```

In development and test, the database settings come from [src/config/config.json](src/config/config.json). By default these are `skatebase_dev_fresh` and `skatebase_test` on `127.0.0.1`. In production the API connects with `DATABASE_URL`, using SSL.

| Script | What it does |
|---|---|
| `npm run dev` | Start with nodemon |
| `npm start` | Start with node |
| `npm test` | Jest + Supertest, with a 90% coverage threshold |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed categories and spots |
| `npm run db:setup` | Migrate, then seed |

## Authentication

Protected endpoints expect `Authorization: Bearer <access_token>`. You get the token from `/auth/register`, `/auth/login` or `/auth/google`. Each of these returns `{ access_token, user }`.

## Endpoints

Every endpoint is prefixed with `/api`. 🔒 means a token is required.

### Auth
| Method | Path | Notes |
|---|---|---|
| POST | `/auth/register` | `{ fullName, email, password }` |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/google` | `{ idToken }` from Google Identity Services |
| GET | `/auth/me` 🔒 | Current user |
| PUT | `/auth/profile` 🔒 | `{ displayName, skillLevel, preferredTricks, avatarUrl }` |
| POST | `/auth/profile/avatar` 🔒 | Multipart `avatar` image upload, served from `/uploads/avatars` |

### Categories
| Method | Path |
|---|---|
| GET | `/categories` |
| GET | `/categories/:id` |

### Spots
| Method | Path | Notes |
|---|---|---|
| GET | `/spots` | Query: `search`, `categoryId`, `page`, `limit`. Includes `favoriteCount`, plus `isFavorited` when signed in |
| GET | `/spots/:id` | |
| POST | `/spots` 🔒 | |
| PUT | `/spots/:id` 🔒 | Owner or admin |
| DELETE | `/spots/:id` 🔒 | Owner or admin |

### Favorites 🔒
| Method | Path |
|---|---|
| GET | `/favorites` |
| POST | `/favorites` (`{ spotId }`) |
| DELETE | `/favorites/:spotId` |
| GET | `/favorite-tutorials` |
| POST | `/favorite-tutorials` (`{ videoId, title, thumbnailUrl, channelTitle, videoUrl, duration }`) |
| DELETE | `/favorite-tutorials/:videoId` |

### Sessions (activities) 🔒
| Method | Path | Notes |
|---|---|---|
| GET | `/activities` | Query: `dateFrom`, `dateTo`, `trick`, `page`, `limit` |
| GET | `/activities/:id` | |
| POST | `/activities` | `{ date, trickName, durationMinutes, rating, notes, videoUrl, categoryId }` |
| PUT | `/activities/:id` | Owner or admin |
| DELETE | `/activities/:id` | Owner or admin |

### AI Coach 🔒
| Method | Path | Notes |
|---|---|---|
| POST | `/recommendations/chat` | `{ message, history, conversationId }` (optional `goals`, `plan` for context). Gemini reply, saved to the conversation |
| POST | `/recommendations/training` | `{ goals, daysPerWeek, sessionMinutes, conversationId }`. Training plan |
| GET | `/conversations` | Chat history list |
| POST | `/conversations` | `{ title }` |
| GET | `/conversations/:id` | Conversation with its messages |
| DELETE | `/conversations/:id` | |

### Tutorials
| Method | Path | Notes |
|---|---|---|
| GET | `/tutorials/search` | Query: `q`, `maxResults`, `pageToken` (YouTube Data API) |
| GET | `/tutorials/:videoId` | Video details |

Errors always come back as `{ message }` with a matching status code (400, 401, 403, 404, 429 or 500).

A Postman collection and environment are in [postman/](postman/).

## Deployment (AWS EC2)

The production API runs on Ubuntu, with PM2 keeping the process alive and Nginx forwarding port 80 to port 3000.

```bash
# first time
sudo apt install -y nginx
npm ci
NODE_ENV=production npm run db:migrate
pm2 start src/server.js --name skatebase-api && pm2 save

# every update
git pull && npm ci && pm2 restart skatebase-api
```

Avatars are stored on disk in `uploads/avatars`. Keep that folder when you redeploy.

## Project structure

```
src/
├── app.js            Express app (CORS, JSON, static uploads, routes, error handler)
├── server.js         Entry point
├── config/           DB, Gemini, YouTube and Google OAuth clients
├── controllers/      Request handlers
├── routes/           Route definitions
├── middlewares/      authentication, authorization, validation, errorHandler, upload
├── models/           Sequelize models
├── migrations/       Schema
├── seeders/          Categories and sample spots
├── services/         Gemini and YouTube wrappers
└── utils/            JWT, bcrypt, helpers
tests/                Jest + Supertest suites
```
