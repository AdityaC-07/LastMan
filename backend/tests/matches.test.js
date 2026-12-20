import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough';
let mongod;
let app;
let hostToken;
let playerTokens;
const matchInput = () => ({ sport: 'Football', title: 'Evening game', venueName: 'City Ground', area: 'Central', startTime: new Date(Date.now() + 86400000).toISOString(), totalSlots: 2, pricePerPlayer: 10, skillLevel: 'Intermediate', description: 'Bring boots' });
const register = async (email) => (await request(app).post('/api/auth/register').send({ name: email.split('@')[0], email, password: 'password123' })).body.token;
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const create = (token = hostToken, data = matchInput()) => request(app).post('/api/matches').set(bearer(token)).send(data);

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});
beforeEach(async () => {
  await Match.deleteMany({});
  await User.deleteMany({});
  hostToken = await register('host@example.com');
  playerTokens = await Promise.all(['one@example.com', 'two@example.com', 'three@example.com'].map(register));
});
after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('creates a match and lists filtered upcoming open matches', async () => {
  const created = await create();
  assert.equal(created.status, 201);
  assert.equal(created.body.match.status, 'open');
  assert.equal(created.body.match.participants.length, 0);
  const listed = await request(app).get('/api/matches?sport=Football&area=Central&sortBy=soonest');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.matches.length, 1);
});

test('joins then leaves and rejects duplicate joins', async () => {
  const match = (await create()).body.match;
  const join = () => request(app).post(`/api/matches/${match._id}/join`).set(bearer(playerTokens[0]));
  assert.equal((await join()).status, 200);
  assert.equal((await join()).status, 409);
  const left = await request(app).post(`/api/matches/${match._id}/leave`).set(bearer(playerTokens[0]));
  assert.equal(left.status, 200);
  assert.equal(left.body.match.participants.length, 0);
});

test('prevents joining a full match and atomically blocks concurrent overbooking', async () => {
  const match = (await create()).body.match;
  const responses = await Promise.all(playerTokens.map((token) => request(app).post(`/api/matches/${match._id}/join`).set(bearer(token))));
  assert.equal(responses.filter((response) => response.status === 200).length, 2);
  assert.equal(responses.filter((response) => response.status === 409).length, 1);
  const stored = await Match.findById(match._id);
  assert.equal(stored.participants.length, 2);
  assert.equal(stored.status, 'full');
  const leaveResponse = await request(app).post(`/api/matches/${match._id}/leave`).set(bearer(playerTokens[0]));
  assert.equal(leaveResponse.body.match.status, 'open');
  const extraToken = await register('extra@example.com');
  const extraMatch = (await create(hostToken, { ...matchInput(), totalSlots: 2 })).body.match;
  await request(app).post(`/api/matches/${extraMatch._id}/join`).set(bearer(playerTokens[0]));
  await request(app).post(`/api/matches/${extraMatch._id}/join`).set(bearer(playerTokens[1]));
  assert.equal((await request(app).post(`/api/matches/${extraMatch._id}/join`).set(bearer(extraToken))).status, 409);
});

test('rejects anonymous writes and restricts edits and cancellation to host', async () => {
  const match = (await create()).body.match;
  assert.equal((await request(app).post('/api/matches').send(matchInput())).status, 401);
  assert.equal((await request(app).post(`/api/matches/${match._id}/join`)).status, 401);
  assert.equal((await request(app).patch(`/api/matches/${match._id}`).set(bearer(playerTokens[0])).send({ title: 'Edited' })).status, 403);
  assert.equal((await request(app).delete(`/api/matches/${match._id}`).set(bearer(playerTokens[0]))).status, 403);
  assert.equal((await request(app).patch(`/api/matches/${match._id}`).set(bearer(hostToken)).send({ title: 'Updated' })).status, 200);
  const cancelled = await request(app).delete(`/api/matches/${match._id}`).set(bearer(hostToken));
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.match.status, 'cancelled');
});

test('rejects past dates and hosts joining their own match', async () => {
  assert.equal((await create(hostToken, { ...matchInput(), startTime: new Date(Date.now() - 1000).toISOString() })).status, 400);
  const match = (await create()).body.match;
  assert.equal((await request(app).post(`/api/matches/${match._id}/join`).set(bearer(hostToken))).status, 403);
});
