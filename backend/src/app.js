import express from 'express';
import cors from 'cors';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';

// Import Routes
import authRoutes from './routes/auth.routes.js';
import aiRoutes from './routes/ai.routes.js';
import userRoutes from './routes/user.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import teamRoutes from './routes/team.routes.js';
import templateRoutes from './routes/template.routes.js';
import favoriteRoutes from './routes/favorite.routes.js';
import feedbackRoutes from './routes/feedback.routes.js';
import passwordResetRoutes from './routes/passwordReset.routes.js';
import mediaRoutes from './routes/media.routes.js';

// Initialize Express App
const app = express();

// 1. General Middlewares
// Support multiple allowed frontend origins via env var FRONTEND_URL (comma-separated)
const rawFrontends = process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:5174';
const allowedOrigins = rawFrontends.split(',').map(s => s.trim()).filter(Boolean);
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

const isAllowedOrigin = (origin) => {
  if (allowedOrigins.includes(origin)) return true;

  let requestUrl;
  try {
    requestUrl = new URL(origin);
  } catch {
    return false;
  }

  return allowedOrigins.some((allowedOrigin) => {
    try {
      const allowedUrl = new URL(allowedOrigin);
      const requestPort = requestUrl.port || (requestUrl.protocol === 'https:' ? '443' : '80');
      const allowedPort = allowedUrl.port || (allowedUrl.protocol === 'https:' ? '443' : '80');

      return requestUrl.protocol === allowedUrl.protocol
        && requestPort === allowedPort
        && loopbackHosts.has(requestUrl.hostname)
        && loopbackHosts.has(allowedUrl.hostname);
    } catch {
      return false;
    }
  });
};

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error('CORS policy: Origin not allowed'), false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply general rate limiter to all API requests
app.use('/api/', apiLimiter);

// 2. Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SynthoAI Backend is up and running smoothly 🚀',
    timestamp: new Date().toISOString(),
  });
});

// 3. API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/users', userRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/auth/password', passwordResetRoutes);
app.use('/api/media', mediaRoutes);

// 4. Not Found (404) Route Handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found`,
  });
});

// 5. Global Error Handler Middleware (Must be last)
app.use(errorHandler);

export default app;