import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { registerApiRoutes } from './server/index.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';
const WEB_PORT = Number(process.env.WEB_PORT) || 3000;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  registerApiRoutes(app);

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(WEB_PORT, () => {
    console.log(`[Pochta Zero Web] Ready on http://localhost:${WEB_PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Pochta Zero Web] Failed to start server:', err);
  process.exit(1);
});
