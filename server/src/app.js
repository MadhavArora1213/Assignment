import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { mongoSanitize } from './middleware/sanitize.js';
import morgan from 'morgan';
import { env, isTest } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import router from './routes/index.js';

/**
 * Express app assembly — kept separate from the listener so Supertest can
 * import the app without binding a port or connecting to a real database.
 */
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // behind a proxy in deployment; rate limits read client IPs

app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: false,
  }),
);
app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(mongoSanitize()); // strips $ / . operator keys from body, params, queries
if (!isTest) app.use(morgan('tiny'));

app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
});

app.use('/api', apiLimiter, router);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
