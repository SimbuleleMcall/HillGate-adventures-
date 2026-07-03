import express, { Application, Request, Response, NextFunction } from 'express';
import helmet   from 'helmet';
import cors     from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan   from 'morgan';
import rateLimit from 'express-rate-limit';
import logger   from './config/logger';

// Route imports
import authRoutes     from './routes/auth.routes';
import activityRoutes from './routes/activity.routes';
import {
  bookingRouter, paymentRouter, reviewRouter,
  slotRouter, promoRouter, packageRouter, galleryRouter,
  reportRouter, notifRouter, adminRouter, userRouter,
} from './routes/routes';

const app: Application = express();

app.set('trust proxy', 1);

// ── Security ─────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // handled by nginx
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// ── CORS ─────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://hillgateadventure.co.za',
  'https://www.hillgateadventure.co.za',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

// ── Body + cookies ────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(compression());

// ── Logging ───────────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: (req) => req.url === '/health',
}));

// ── Rate limiting ─────────────────────────────────────────
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.url === '/health',
  message: { error: 'Too many requests — please try again later.' },
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Too many login attempts — please try again later.' },
});

// ── Health ────────────────────────────────────────────────
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Routes ────────────────────────────────────────────────
const API = '/api/v1';
app.use(`${API}/auth`,          authLimiter, authRoutes);
app.use(`${API}/activities`,    activityRoutes);
app.use(`${API}/bookings`,      bookingRouter);
app.use(`${API}/payments`,      paymentRouter);
app.use(`${API}/reviews`,       reviewRouter);
app.use(`${API}/slots`,         slotRouter);
app.use(`${API}/promos`,        promoRouter);
app.use(`${API}/packages`,      packageRouter);
app.use(`${API}/gallery`,       galleryRouter);
app.use(`${API}/reports`,       reportRouter);
app.use(`${API}/notifications`, notifRouter);
app.use(`${API}/admin`,         adminRouter);
app.use(`${API}/users`,         userRouter);

// ── 404 ───────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handler ─────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(`${err.message}\n${err.stack}`);
  if (err.message === 'Not allowed by CORS') return res.status(403).json({ error: 'CORS policy violation' });
  const status  = err.status || 500;
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'An internal server error occurred'
    : err.message;
  res.status(status).json({ error: message });
});

export default app;
