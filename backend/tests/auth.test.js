import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough';
let mongod;
let app;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});
after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('registration hashes password and returns a token', async () => {
  const response = await request(app).post('/api/auth/register').send({ name: 'Alex', email: 'ALEX@example.com', password: 'password123', preferredSports: ['football'], area: 'North' });
  assert.equal(response.status, 201);
  assert.ok(response.body.token);
  assert.equal(response.body.user.email, 'alex@example.com');
  assert.equal('passwordHash' in response.body.user, false);
  const stored = await User.findOne({ email: 'alex@example.com' }).select('+passwordHash');
  assert.notEqual(stored.passwordHash, 'password123');
});

test('login accepts valid credentials and rejects invalid credentials', async () => {
  await request(app).post('/api/auth/register').send({ name: 'Sam', email: 'sam@example.com', password: 'password123' });
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'password123' })).status, 200);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'wrongpass' })).status, 401);
});

test('protected profile returns safe user and rejects anonymous requests', async () => {
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  const login = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'password123' });
  const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.user.email, 'sam@example.com');
  assert.equal('passwordHash' in response.body.user, false);
});

test('registration validates request input', async () => {
  assert.equal((await request(app).post('/api/auth/register').send({ name: '', email: 'bad', password: 'short' })).status, 400);
});
