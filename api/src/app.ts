import express from 'express';
import type { ErrorRequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config } from './config.ts';
import authRoutes from './auth/auth.routes.ts';
import { readingsRouter, reportsRouter } from './readings/readings.routes.ts';

export const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use('/readings', readingsRouter);
app.use('/reports', reportsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Invalid JSON request body' });
    return;
  }

  console.error('Request failed', error);
  res.status(500).json({ error: 'Internal server error' });
};

app.use(errorHandler);
