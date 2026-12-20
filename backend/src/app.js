import cors from 'cors';
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export const createApp = ({ getDatabaseStatus = () => 'disconnected' } = {}) => {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }));
  app.use(express.json());
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: getDatabaseStatus() }));
  app.use('/api/auth', authRoutes);
  app.use(errorHandler);

  return app;
};
