
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import noteRoutes from './routes/notes.js';

// Create the Express application
const app = express();

// When deployed behind a proxy (Render, Heroku, nginx...), set TRUST_PROXY=1
// so rate limiting sees each client's real IP instead of the proxy's.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

// Security middleware
app.use(helmet());

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  })
);

// Parse JSON request bodies
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

// Handle unknown routes
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  // Handle invalid JSON sent by the client
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON body',
    });
  }

  // Log unexpected errors on the server
  console.error('Server error:', err.message);

  // Send a generic response to the client
  res.status(500).json({
    error: 'Something went wrong on the server',
  });
});

export default app;

