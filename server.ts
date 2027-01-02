import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { createAiRouter } from './src/server/aiRoutes';
import { createOdinosRouter } from './src/server/odinosRoutes';
import { attachLiveVoiceBridge } from './src/server/liveBridge';

const APP_DIR = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.use('/api/odinos', createOdinosRouter());
  app.use(createAiRouter());

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(APP_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  attachLiveVoiceBridge(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OdinOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
