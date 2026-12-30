#!/usr/bin/env node
// @nx-target-name: serve
import { app } from './app.ts';
import { config } from './config.ts';
import { prisma } from './db.ts';

const host = process.env.HOST ?? 'localhost';

async function start(): Promise<void> {
  await prisma.$connect();

  const server = app.listen(config.port, host, async (error?: Error) => {
    if (error) {
      throw error;
    }
    console.log(`[ ready ] http://${host}:${config.port}`);
    if (process.env.NX_READY_SIGNAL_SOCKET) {
      try {
        const load = new Function('s', 'return import(s)') as (
          s: string,
        ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
        (await load('@nx/js/ready-signal')).emitReadySignal(server);
      } catch {
        // Nx readiness signaling is optional outside an Nx task.
      }
    }
  });

  const shutdown = (): void => {
    server.close(() => {
      void prisma.$disconnect().then(() => process.exit(0));
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(async (error: unknown) => {
  console.error('Failed to start API', error);
  await prisma.$disconnect();
  process.exitCode = 1;
});
