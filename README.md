# Kenpath Assignment

Nx integrated workspace with an Express API and a React frontend.

## Run the projects

```sh
npx nx serve @org/api
npx nx serve frontend
```

The API listens on `http://localhost:3000/` and responds with a JSON greeting. The frontend runs on the Vite development server.

## Build

```sh
npx nx run-many -t build
```
