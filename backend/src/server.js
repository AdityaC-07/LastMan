import 'dotenv/config';
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import mongoose from 'mongoose';
import { attachSockets } from './sockets/matchSockets.js';

const port = Number(process.env.PORT ?? 5000);
const app = createApp({ getDatabaseStatus: () => mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
const server = createServer(app);
const io = attachSockets(server);
app.set('io', io);

connectDatabase()
  .then(() => server.listen(port, () => console.log(`LastMan API listening on port ${port}`)))
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exitCode = 1;
  });
