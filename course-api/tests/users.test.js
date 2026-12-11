const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.equal(res.body.length, 2);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
});

test('POST /users creates a user', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Grace Hopper');
  assert.ok(res.body.id);
});

test('PUT /users/:id updates an existing user', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada L.');
});

test('PUT /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
});

test('GET /users/:id returns the user when the id exists', async () => {
  const res = await request(app).get('/users/1');

  assert.equal(res.status, 200);
  assert.equal(res.body.id, 1);
  assert.equal(res.body.name, 'Ada Lovelace');
  assert.equal(res.body.email, 'ada@example.com');
});

test('POST /users returns 400 when name is missing', async () => {
  const res = await request(app).post('/users').send({ email: 'x@example.com' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'name and email are required');
});

test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'No Email' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'name and email are required');
});

test('PUT /users/:id returns 400 when body has neither name nor email', async () => {
  const res = await request(app).put('/users/1').send({});

  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'name or email is required');
});

// ---- Known bugs: these assert the CORRECT behavior and fail until the code is fixed ----

test('BUG PUT /users/:id rejects name null with 400 and leaves user unchanged', async () => {
  const res = await request(app).put('/users/1').send({ name: null });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
  const after = await request(app).get('/users/1');
  assert.equal(after.body.name, 'Ada Lovelace');
});

test('BUG PUT /users/:id rejects empty email with 400 and leaves user unchanged', async () => {
  const res = await request(app).put('/users/1').send({ email: '' });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
  const after = await request(app).get('/users/1');
  assert.equal(after.body.email, 'ada@example.com');
});

test('BUG POST /users rejects non-string name and email with 400', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: { a: 1 }, email: ['x'] });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('BUG POST /users rejects whitespace-only name and email with 400', async () => {
  const res = await request(app).post('/users').send({ name: '   ', email: '   ' });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('BUG PUT /users/:id rejects non-string name and email with 400', async () => {
  const res = await request(app).put('/users/1').send({ name: 123, email: { x: 1 } });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('BUG POST /users returns 400 JSON error for malformed JSON body', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'application/json')
    .send('{bad');

  assert.equal(res.status, 400);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.ok(res.body.error);
});
