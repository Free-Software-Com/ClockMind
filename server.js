import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
]);

app.use((req, res, next) => {
  const normalized = path.posix.normalize(req.path);
  if (BLOCKED_FILES.has(normalized) || normalized.startsWith('/node_modules/')) {
    return res.status(404).end();
  }
  return next();
});

app.use(express.static(__dirname, {
  extensions: ['html'],
  index: 'index.html',
  dotfiles: 'ignore',
}));

app.use((req, res, next) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`ClockMind server listening on http://${HOST}:${PORT}`);
});
