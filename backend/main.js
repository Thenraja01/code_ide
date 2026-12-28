import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';

import authRoutes from './src/Router/auth.route.js';
import dsaRoutes from './src/Router/dsa.route.js';
import aiTutorRoutes from './src/Router/aiTutor.route.js';

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      return res.redirect(`https://${req.header('host')}${req.url}`);
    }
    next();
  });
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: process.env.NODE_ENV === 'production' ? '1mb' : '5mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.NODE_ENV === 'production' ? '1mb' : '5mb' }));
app.use(compression());
app.use(morgan('dev'));

const apiLimiter = rateLimit({
  max: 200,
  windowMs: 15 * 60 * 1000,
  message: { error: 'Too many requests, please try again shortly.' },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'codespace-dsa-api', timestamp: new Date().toISOString() });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api', dsaRoutes);
app.use('/api/ai', aiTutorRoutes);

// GitHub OAuth popup callback
app.get('/auth/github/callback', (req, res) => {
  const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Signing in with GitHub…</title></head>
<body>
<script>
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');
  if (window.opener) {
    window.opener.postMessage(
      { source: 'codespace-github-oauth', code, state, error },
      '${allowedOrigin}'
    );
  }
  window.close();
</script>
</body>
</html>`);
});

// Google OAuth popup callback
app.get('/auth/google/callback', (req, res) => {
  const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Signing in with Google…</title></head>
<body>
<script>
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');
  if (window.opener) {
    window.opener.postMessage(
      { source: 'codespace-google-oauth', code, state, error },
      '${allowedOrigin}'
    );
  }
  window.close();
</script>
</body>
</html>`);
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack || err.message);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
  });
});

export default app;
