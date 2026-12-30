# Kenpath Assignment

Nx integrated workspace with an Express API and a React frontend.

## API setup

Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` to a local PostgreSQL database, `REDIS_URL` to a Redis instance, and `JWT_SECRET` to a random value of at least 32 characters. The API requires both PostgreSQL and Redis to be available at startup. Then install dependencies and prepare the Prisma client and database:

```sh
npm install
npm run db:generate --workspace=@org/api
npm run db:migrate --workspace=@org/api
```

To create a demo account and sample readings, set `SEED_USER_NAME`, `SEED_USER_EMAIL`, and `SEED_USER_PASSWORD` in `api/.env`, then run:

```sh
npm run db:seed --workspace=@org/api
```

The seed password must be at least 8 characters and no more than 72 UTF-8 bytes. The seed command is safe to rerun: it updates the demo account and upserts its sample readings.

## Run the projects

```sh
npx nx serve @org/api
npx nx serve frontend
```

The API listens on `http://localhost:3000/`. Authentication routes are under `/api/auth`; the frontend runs on the Vite development server.

Reading and report dates use `YYYY-MM-DD` calendar dates. The API stores date-only values at UTC midnight and determines whether a date is in the future using the current UTC date.

`GET /readings` supports `page` and `limit` query parameters. They default to `1` and `20`; `limit` is capped at `100`. The response includes the requested readings and pagination metadata (`page`, `limit`, `total`, and `totalPages`). An optional `date` filter can be combined with pagination.

The dashboard includes a month-to-date line chart of daily average glucose readings for the selected date's month.

Report responses are cached in Redis for five minutes. Successful reading creation, update, and deletion invalidate all cached reports for that user.

## Build and typecheck

```sh
npx nx run-many -t build typecheck
```

## Tests

Run the backend validation tests and frontend component tests independently:

```sh
npm run test:api
npm run test:frontend
```
