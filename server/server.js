import 'dotenv/config';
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
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(cors({ origin: allowedOrigins, credentials: true }));
// Stripe webhook requires the raw unparsed body to verify signatures.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

app.get('/', (req, res) => res.send('AI Website Builder API is running 🚀'));
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/user', userRoutes);
app.use('/api/community', communityRoutes);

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
