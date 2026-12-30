# Kenpath Assignment

Nx integrated workspace with an Express API and a React frontend.

## API setup

Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` to a local PostgreSQL database and `JWT_SECRET` to a random value of at least 32 characters. Then install dependencies and prepare the Prisma client and database:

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
