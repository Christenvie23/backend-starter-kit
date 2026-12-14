import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { query, pool } from '../src/db.js';

const stamp = Date.now();
const emails = [`notes-a-${stamp}@example.com`, `notes-b-${stamp}@example.com`];

async function signup(email) {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email, password: 'SecurePassword123', name: 'Notes Tester' });
  assert.equal(res.status, 201);
  return { token: res.body.token, auth: { Authorization: `Bearer ${res.body.token}` } };
}

// Users (and their notes, via ON DELETE CASCADE) are removed after the file runs.
after(async () => {
  await query('DELETE FROM users WHERE email = ANY($1)', [emails]);
  await pool.end();
});

test('notes: full create / list / get / update / delete flow', async () => {
  const { auth } = await signup(emails[0]);

  const created = await request(app).post('/api/notes').set(auth).send({ title: 'First', body: 'Hello' });
  assert.equal(created.status, 201);
  const id = created.body.note.id;
  assert.equal(created.body.note.title, 'First');

  const list = await request(app).get('/api/notes').set(auth);
  assert.equal(list.status, 200);
  assert.equal(list.body.notes.length, 1);

  const one = await request(app).get(`/api/notes/${id}`).set(auth);
  assert.equal(one.status, 200);
  assert.equal(one.body.note.id, id);
  assert.equal(one.body.notes, undefined);

  const updated = await request(app).put(`/api/notes/${id}`).set(auth).send({ title: 'Renamed' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.note.title, 'Renamed');
  assert.equal(updated.body.note.body, 'Hello'); // untouched field is preserved

  const deleted = await request(app).delete(`/api/notes/${id}`).set(auth);
  assert.equal(deleted.status, 204);

  const gone = await request(app).get(`/api/notes/${id}`).set(auth);
  assert.equal(gone.status, 404);
});

test("notes: a user cannot see, edit, or delete another user's note", async () => {
  const owner = await signup(emails[0].replace('notes-a', 'notes-a2'));
  const intruder = await signup(emails[1]);
  emails.push(emails[0].replace('notes-a', 'notes-a2'));

  const created = await request(app).post('/api/notes').set(owner.auth).send({ title: 'Private' });
  const id = created.body.note.id;

  assert.equal((await request(app).get(`/api/notes/${id}`).set(intruder.auth)).status, 404);
  assert.equal((await request(app).put(`/api/notes/${id}`).set(intruder.auth).send({ title: 'Hacked' })).status, 404);
  assert.equal((await request(app).delete(`/api/notes/${id}`).set(intruder.auth)).status, 404);

  const intruderList = await request(app).get('/api/notes').set(intruder.auth);
  assert.equal(intruderList.body.notes.length, 0);

  // Owner's note is untouched
  const still = await request(app).get(`/api/notes/${id}`).set(owner.auth);
  assert.equal(still.body.note.title, 'Private');
});
