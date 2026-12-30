# Kenpath Assignment

Nx integrated workspace with an Express API and a React frontend.

## API setup

Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` to a local PostgreSQL database and `JWT_SECRET` to a random value of at least 32 characters. Then install dependencies and prepare the Prisma client and database:

```sh
npm install
npm run db:generate --workspace=@org/api
npm run db:migrate --workspace=@org/api
```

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
