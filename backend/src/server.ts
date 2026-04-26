import dotenv from 'dotenv';
dotenv.config();
import app from './app';
import { initializeDatabase } from './database';

const PORT = process.env.PORT || 4000;
const ENABLE_TRANSCODE_WORKER = process.env.ENABLE_TRANSCODE_WORKER !== 'false';

const startServer = async () => {
  try {
    if (ENABLE_TRANSCODE_WORKER) {
      try {
        await import('./workers/transcode.worker');
        console.log('[Worker] Transcode worker started');
      } catch (workerErr) {
        console.warn('[Worker] Failed to start transcode worker, continuing without it:', workerErr);
      }
    } else {
      console.log('[Worker] Transcode worker disabled by configuration');
    }

    const dataSource = await initializeDatabase();
    console.log(`Database is ready: ${dataSource.options.type}`);

    app.listen(PORT, () => {
      console.log(`[Server] API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  }
};

startServer();
