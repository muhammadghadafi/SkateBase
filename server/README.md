# SkateBase Backend

Backend API for SkateBase - A skateboard discovery and learning platform.

## Features

- **Skate Spots**: CRUD for skateboard locations with categories
- **Favorites**: Save/remove favorite spots
- **Skate Activities**: Track practice sessions
- **AI Recommendations**: Personalized training plans via Google Gemini
- **YouTube Tutorials**: Search skateboard tutorials via YouTube Data API
- **Google OAuth**: Secure authentication with JWT

## Tech Stack

- Node.js + Express.js
- PostgreSQL + Sequelize ORM
- Jest + Supertest (Testing)
- Google Auth Library, Gemini AI, YouTube Data API

## Setup

### Prerequisites

- Node.js 20+
- PostgreSQL 15+

### Installation

```bash
cd server
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:
- `SECRET_KEY` - JWT secret (generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `GOOGLE_CLIENT_ID` - From Google Cloud Console
- `GEMINI_API_KEY` - From Google AI Studio
- `YOUTUBE_API_KEY` - From Google Cloud Console (YouTube Data API v3)

### Database

Create databases:
```sql
CREATE DATABASE skatebase_dev;
CREATE DATABASE skatebase_test;
```

Run migrations and seeders:
```bash
npm run db:setup
```

### Development

```bash
npm run dev
```

Server runs on `http://localhost:3000`

### Testing

```bash
npm test
```

Target: ≥90% coverage

### API Endpoints

All endpoints prefixed with `/api`

#### Auth
- `POST /auth/google` - Google login (ID Token → JWT)
- `GET /auth/me` - Get current user profile

#### Categories (Public)
- `GET /categories` - List all categories
- `GET /categories/:id` - Get category detail

#### Spots
- `GET /spots` - List spots (query: search, categoryId, page, limit)
- `GET /spots/:id` - Get spot detail
- `POST /spots` - Create spot (auth)
- `PUT /spots/:id` - Update spot (owner/admin)
- `DELETE /spots/:id` - Delete spot (owner/admin)

#### Favorites (Auth)
- `GET /favorites` - List user's favorite spots
- `POST /favorites` - Add spot to favorites
- `DELETE /favorites/:spotId` - Remove spot from favorites

#### Activities (Auth, Owner Only)
- `GET /activities` - List activities (query: dateFrom, dateTo, trick, page, limit)
- `GET /activities/:id` - Get activity detail
- `POST /activities` - Create activity
- `PUT /activities/:id` - Update activity
- `DELETE /activities/:id` - Delete activity

#### AI Recommendations (Auth)
- `POST /recommendations/training` - Get training plan

#### YouTube Tutorials (Public)
- `GET /tutorials/search` - Search tutorials (query: q, maxResults, pageToken)
- `GET /tutorials/:videoId` - Get video details

## Google OAuth Setup

1. Go to Google Cloud Console
2. Create OAuth 2.0 Client ID (Web application)
3. Add `GOOGLE_CLIENT_ID` to `.env`
4. No redirect URI needed (ID Token flow)

## Deployment

### Render/Railway

1. Connect GitHub repository
2. Add PostgreSQL addon
3. Set environment variables
4. Deploy

Build command: `npm install`
Start command: `npm start`

## Project Structure

```
server/
├── src/
│   ├── app.js              # Express app
│   ├── server.js           # Entry point
│   ├── config/             # Configuration
│   ├── models/             # Sequelize models
│   ├── migrations/         # DB migrations
│   ├── seeders/            # Seed data
│   ├── controllers/        # Route handlers
│   ├── routes/             # Route definitions
│   ├── middlewares/        # Custom middlewares
│   ├── utils/              # Helper functions
│   └── services/           # External API services
├── tests/                  # Test files
├── postman/                # API documentation
├── .env.example
├── package.json
├── jest.config.js
└── README.md
```

## License

ISC