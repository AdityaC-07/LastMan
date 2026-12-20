import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import mongoose from 'mongoose';
import request from 'supertest';
import { io as createClient } from 'socket.io-client';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { attachSockets } from '../src/sockets/matchSockets.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough';
let mongod;
let app;
let server;
let io;
let baseUrl;
let hostToken;
let playerToken;
const input = () => ({ sport: 'Football', title: 'Socket game', venueName: 'Ground', area: 'West', startTime: new Date(Date.now() + 86400000).toISOString(), totalSlots: 4, pricePerPlayer: 0, skillLevel: 'Beginner' });
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const register = async (email) => (await request(app).post('/api/auth/register').send({ name: email, email, password: 'password123' })).body.token;
const createMatch = async () => (await request(app).post('/api/matches').set(auth(hostToken)).send(input())).body.match;
const connectClient = (token) => new Promise((resolve, reject) => {
  const client = createClient(baseUrl, { auth: token ? { token } : {}, reconnection: false, timeout: 3000 });
  client.once('connect', () => resolve(client));
  client.once('connect_error', (error) => reject(Object.assign(error, { client })));
});
const waitEvent = (client, name) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${name}`)), 3000);
  client.once(name, (payload) => { clearTimeout(timer); resolve(payload); });
});
const roomAck = (client, event, matchId) => new Promise((resolve) => client.emit(event, { matchId }, resolve));

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
  server = createServer(app);
  io = attachSockets(server);
  app.set('io', io);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(async () => {
  await Match.deleteMany({});
  await User.deleteMany({});
  hostToken = await register('host-socket@example.com');
  playerToken = await register('player-socket@example.com');
});
after(async () => {
  io.close();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongod.stop();
});

test('accepts authenticated sockets and rejects missing or invalid JWTs', async () => {
  const client = await connectClient(hostToken);
  client.disconnect();
  await assert.rejects(connectClient('invalid.jwt.token'), /Invalid or expired token/);
  await assert.rejects(connectClient(null), /Authentication required/);
});

test('joins and leaves existing match rooms and rejects invalid or missing matches', async () => {
  const client = await connectClient(hostToken);
  const match = await createMatch();
  assert.deepEqual(await roomAck(client, 'match:join-room', match._id), { ok: true, matchId: match._id });
  assert.deepEqual(await roomAck(client, 'match:leave-room', match._id), { ok: true, matchId: match._id });
  assert.equal((await roomAck(client, 'match:join-room', 'bad-id')).ok, false);
  assert.equal((await roomAck(client, 'match:join-room', new mongoose.Types.ObjectId().toString())).error, 'Match not found');
  client.disconnect();
});

test('receives participant join and leave events with updated database match state', async () => {
  const match = await createMatch();
  const subscriber = await connectClient(hostToken);
  await roomAck(subscriber, 'match:join-room', match._id);
  const joinedEvent = waitEvent(subscriber, 'participant:joined');
  const joined = await request(app).post(`/api/matches/${match._id}/join`).set(auth(playerToken));
  assert.equal(joined.status, 200);
  const joinedPayload = await joinedEvent;
  assert.equal(joinedPayload.match.participants.length, 1);
  const leftEvent = waitEvent(subscriber, 'participant:left');
  const left = await request(app).post(`/api/matches/${match._id}/leave`).set(auth(playerToken));
  assert.equal(left.status, 200);
  assert.equal((await leftEvent).match.participants.length, 0);
  subscriber.disconnect();
});

test('receives update and cancellation events; failed REST operations emit nothing', async () => {
  const match = await createMatch();
  const subscriber = await connectClient(hostToken);
  const player = await connectClient(playerToken);
  await roomAck(subscriber, 'match:join-room', match._id);
  const failedEvent = waitEvent(subscriber, 'participant:joined').then(() => 'received', () => 'timeout');
  assert.equal((await request(app).post(`/api/matches/${match._id}/join`).set(auth(hostToken))).status, 403);
  assert.equal(await Promise.race([failedEvent, new Promise((resolve) => setTimeout(() => resolve('none'), 100))]), 'none');
  const updatedEvent = waitEvent(subscriber, 'match:updated');
  assert.equal((await request(app).patch(`/api/matches/${match._id}`).set(auth(hostToken)).send({ title: 'Changed' })).status, 200);
  assert.equal((await updatedEvent).match.title, 'Changed');
  const cancelledEvent = waitEvent(subscriber, 'match:cancelled');
  assert.equal((await request(app).delete(`/api/matches/${match._id}`).set(auth(hostToken))).status, 200);
  assert.equal((await cancelledEvent).match.status, 'cancelled');
  player.disconnect();
  subscriber.disconnect();
});
