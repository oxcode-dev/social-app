# Social Node API

A TypeScript/Express social networking backend built with MongoDB, Mongoose, JWT sessions, and Socket.IO. The project demonstrates account and profile management, posts, comments, follows, private accounts, messaging, notifications, media uploads, and moderation workflows.

## Stack

- Node.js 22, TypeScript, Express 5
- MongoDB 8 and Mongoose
- JWT access tokens with rotating, revocable refresh sessions
- Socket.IO for authenticated realtime messaging and notifications
- Vitest, Supertest, and an in-memory MongoDB test database
- Docker Compose for local containerized development/deployment

## Run locally

1. Install Node.js 22 and MongoDB 8.
2. Copy `.env.example` to `.env` and set `JWT_SECRET` to a random secret of at least 32 characters. Configure mail and S3 credentials only when using those features.
3. Install dependencies with `npm ci`.
4. Run `npm run dev`.

The server defaults to port `8800`. OpenAPI/Swagger UI is available at `/api/docs`; liveness is `/health`, readiness is `/readyz`, and Prometheus metrics are exposed at `/metrics`.

To run in containers, set up `.env` as above, then run `docker compose up --build`. The Compose app uses MongoDB on the private Compose network and waits for the database health check. The container runs the compiled server as a non-root user.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | HTTP port; defaults to `8800` |
| `MONGO_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | At least 32 characters; use a unique secret per environment |
| `CLIENT_URL` | No | Allowed web client origin(s), comma-separated |
| `REDIS_URL` | No | Redis connection; cache adapter is currently optional/not used by the main feed |
| `EMAIL_SMTP_USERNAME`, `EMAIL_SMTP_PASSWORD` | Feature-dependent | SMTP credentials for password reset emails |
| `AWS_REGION`, `AWS_S3_BUCKET` | Feature-dependent | Configure S3 media storage; otherwise local uploads are used |

Never commit `.env` or production credentials. In production, provision moderator/admin roles through a controlled operator process; do not grant roles from public registration.

## API overview

All HTTP endpoints are under `/api`. Most social operations require `Authorization: Bearer <access-token>`.

- `/api/auth`: register, login, refresh, logout, revoke sessions
- `/api/password`: request and complete a password reset
- `/api/profile`, `/api/users`: account settings, profile lookup, search, suggestions
- `/api/posts`, `/api/comments`, `/api/followings`: core social graph and content
- `/api/conversations`, `/api/notifications`: private messaging and activity
- `/api/media`: authenticated image/video upload
- `/api/moderation`: blocks, mutes, reports; report review is moderator/admin-only

Socket.IO clients authenticate with `auth: { token: '<access-token>' }`. The server assigns the authenticated connection to its own user room. Clients must not send a user ID to join another user's room. Send `send-message` with `{ recipientId, content }`; the server persists and authorizes the message before acknowledging and delivering it.

Detailed endpoint schemas and examples are being expanded in the OpenAPI document. Treat the live routes and validation schemas as authoritative.

## Quality checks

- `npm run build` — strict TypeScript compile
- `npm run test:run` — run the test suite once
- `npm run test:coverage` — run tests with coverage reporting

GitHub Actions runs the build and tests for pushes and pull requests. MongoDB is started as a service for integration tests where needed.

## Security and operational notes

Refresh tokens are stored as hashes and rotated; reset codes are random six-digit codes stored as hashes and rate-limited. Password reset and change revoke active refresh sessions. HTTP pagination is capped at 100 items. Private-profile and block checks are applied to profile/content and messaging access.

This remains a portfolio/MVP service, not a claim of production scale. Before handling real users, complete high-volume feed/relationship data modeling and cursor pagination, add durable queue/outbox delivery, audit trails for moderation, media content sniffing/scanning, distributed rate-limit storage, deployment secrets management, backups/restore drills, and load/security testing. Socket.IO rooms are process-local unless a shared adapter is configured, so multi-instance realtime deployment requires a Redis adapter.
