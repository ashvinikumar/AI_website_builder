import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import Project from './models/Project.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import userRoutes from './routes/userRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import { stripeWebhook } from './controllers/userController.js';

const app = express();
const PORT = process.env.PORT || 4000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../client/dist');

// Trust reverse proxies (Nginx / AWS ALB) so req.secure & X-Forwarded-Proto work accurately.
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use((req, res, next) => {
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, '');
      const selfOrigin = `${req.protocol}://${req.get('host')}`;
      if (clean === selfOrigin || allowedOrigins.includes(clean)) return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })(req, res, next);
});
// Stripe webhook requires the raw unparsed body to verify signatures.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/user', userRoutes);
app.use('/api/community', communityRoutes);

// In production, if client/dist exists, serve the built React SPA directly as fallback.
if (process.env.NODE_ENV === 'production' && fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.send('AI Website Builder API is running 🚀'));
}

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler (Express 5 forwards async errors here automatically)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'CastError') return res.status(404).json({ message: 'Resource not found' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const start = async () => {
  await connectDB();

  // Any generation that was running when the server stopped can never finish – unlock those projects.
  await Project.updateMany(
    { isGenerating: true },
    {
      $set: { isGenerating: false },
      $push: {
        conversation: {
          role: 'assistant',
          content: 'The previous generation was interrupted because the server restarted. Please try again.',
        },
      },
    }
  );

  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
