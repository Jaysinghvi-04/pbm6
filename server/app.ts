import express, { type Request, type Response } from 'express';

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  const healthHandler = (_req: Request, res: Response) => {
    res.json({ ok: true });
  };

  // Support both direct Express paths (/api/...) and Netlify Function rewrite paths
  app.get('/api/health', healthHandler);
  app.get('/.netlify/functions/api/health', healthHandler);
  app.get('/.netlify/functions/api/api/health', healthHandler);
  app.get('/health', healthHandler);

  return app;
}
