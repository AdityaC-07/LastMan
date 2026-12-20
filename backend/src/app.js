import cors from 'cors';
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import matchRoutes from './routes/matchRoutes.js';

export const createApp = ({ getDatabaseStatus = () => 'disconnected', io = null } = {}) => {
  const app = express();
  app.set('io', io);

  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }));
  app.use(express.json());
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: getDatabaseStatus() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/matches', matchRoutes);
  app.use(errorHandler);

  return app;
};
