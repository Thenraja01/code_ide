import 'dotenv/config';
import connectDB from './src/config/db.js';
import app from './main.js';

const requiredEnvVars = ['JWT_SECRET'];
if (process.env.NODE_ENV === 'production') {
  requiredEnvVars.push('CORS_ORIGIN');
}

const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);
if (missingVars.length > 0) {
  console.error(`[Fatal Error] Missing required environment variables: ${missingVars.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

process.on('uncaughtException', (err) => {
  console.error('[Fatal Error]', err);
});

process.on('unhandledRejection', (err) => {
  console.error('[Promise Error]', err);
});

connectDB().then(() => {
  app
    .listen(PORT, () => {
      console.log(`Code Space DSA API running on http://localhost:${PORT}`);
    })
    .on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[Fatal Error] Port ${PORT} already in use.`);
        process.exit(1);
      }
      throw err;
    });
});
