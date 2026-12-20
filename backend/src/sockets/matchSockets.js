import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { matchIdSchema } from '../validators/matches.js';
import { Match } from '../models/Match.js';

export function attachSockets(httpServer, { origin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' } = {}) {
  const io = new Server(httpServer, { cors: { origin, methods: ['GET', 'POST'] } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token ?? socket.handshake.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.data.auth = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('match:join-room', async (payload, acknowledge = () => {}) => {
      const result = matchIdSchema.safeParse(payload?.matchId);
      if (!result.success) return acknowledge({ ok: false, error: 'Invalid match id' });
      try {
        if (!(await Match.exists({ _id: result.data }))) return acknowledge({ ok: false, error: 'Match not found' });
        await socket.join(`match:${result.data}`);
        acknowledge({ ok: true, matchId: result.data });
      } catch {
        acknowledge({ ok: false, error: 'Unable to join match room' });
      }
    });

    socket.on('match:leave-room', async (payload, acknowledge = () => {}) => {
      const result = matchIdSchema.safeParse(payload?.matchId);
      if (!result.success) return acknowledge({ ok: false, error: 'Invalid match id' });
      await socket.leave(`match:${result.data}`);
      acknowledge({ ok: true, matchId: result.data });
    });
  });

  return io;
}

export function emitMatchEvent(io, event, match) {
  if (!io) return;
  const payload = { match };
  io.to(`match:${match._id}`).emit(event, payload);
}
