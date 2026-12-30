import { buildServer } from './server';

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '0.0.0.0';

const app = buildServer();

app
  .listen({ port, host })
  .then(() => {
    app.log.info(`Puro API running on http://${host}:${port}`);
  })
  .catch((err: unknown) => {
    app.log.error(err);
    process.exit(1);
  });
