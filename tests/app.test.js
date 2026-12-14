
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { query } from '../src/db.js';
import bcrypt from 'bcryptjs';

test('GET /api/health should return API status', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);

  assert.deepEqual(response.body, {
    status: 'ok',
  });
});



test('Unknown routes should return 404', async () => {
  const response = await request(app).get('/api/unknown');

  assert.equal(response.status, 404);

  assert.deepEqual(response.body, {
    error: 'Route not found',
  });
});


test('Invalid JSON should return 400', async () => {
  const response = await request(app)
    .post('/api/auth/signup')
    .set('Content-Type', 'application/json')
    .send('{"email": "test@example.com", "password":');

  assert.equal(response.status, 400);

  assert.deepEqual(response.body, {
    error: 'Invalid JSON body',
  });
});


test('GET /api/notes should reject unauthenticated requests', async () => {
  const response = await request(app).get('/api/notes');

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    error: 'Missing or malformed Authorization header',
  });
});


test('GET /api/notes should reject an invalid JWT', async () => {
  const response = await request(app)
    .get('/api/notes')
    .set('Authorization', 'Bearer invalid.fake.token');

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    error: 'Invalid or expired token',
  });
});


test('GET /api/notes should reject an expired JWT', async () => {
  const expiredToken = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: -1,
    }
  );

  const response = await request(app)
    .get('/api/notes')
    .set('Authorization', `Bearer ${expiredToken}`);

  assert.equal(response.status, 401);

  assert.deepEqual(response.body, {
    error: 'Invalid or expired token',
  });
});


test('POST /api/auth/signup should reject invalid registration data', async () => {
  const response = await request(app)
    .post('/api/auth/signup')
    .send({
      email: 'not-an-email',
      password: '123',
    });

  assert.equal(response.status, 400);

  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'email'
    )
  );

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'password'
    )
  );
});


test('POST /api/auth/signup should reject passwords exceeding 72 UTF-8 bytes', async () => {
  const longPassword = 'é'.repeat(40);

  const response = await request(app)
    .post('/api/auth/signup')
    .send({
      email: 'bytes-test@example.com',
      password: longPassword,
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'password'
    )
  );
});


test('GET /api/notes/:id should reject an invalid UUID', async () => {
  const token = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: '15m',
    }
  );

  const response = await request(app)
    .get('/api/notes/not-a-uuid')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid URL parameters');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'id'
    )
  );
});

test('POST /api/notes should reject an empty title', async () => {
  const token = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: '15m',
    }
  );

  const response = await request(app)
    .post('/api/notes')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: '   ', body: 'Test note' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'title'
    )
  );
});

test('PUT /api/notes/:id should reject an empty title', async () => {
  const token = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: '15m',
    }
  );

  const response = await request(app)
    .put('/api/notes/00000000-0000-4000-8000-000000000002')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: '   ' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'title'
    )
  );
});

test('PUT /api/notes/:id should reject an empty update', async () => {
  const token = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: '15m',
    }
  );

  const response = await request(app)
    .put('/api/notes/00000000-0000-4000-8000-000000000002')
    .set('Authorization', `Bearer ${token}`)
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.message === 'At least one field must be provided'
    )
  );
});

test('POST /api/auth/login should reject an invalid email', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'not-an-email',
      password: 'ValidPassword123',
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'email'
    )
  );
});

test('POST /api/auth/login should reject a missing password', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'test@example.com',
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');

  assert.ok(
    response.body.details.some(
      (detail) => detail.field === 'password'
    )
  );
});

test('GET /api/auth/me should reject unauthenticated requests', async () => {
  const response = await request(app)
    .get('/api/auth/me');

  assert.equal(response.status, 401);
  assert.equal(
    response.body.error,
    'Missing or malformed Authorization header'
  );
});

test('GET /api/auth/me should reject an invalid JWT', async () => {
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.fake.token');

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Invalid or expired token');
});

test('GET /api/auth/me should reject an expired JWT', async () => {
  const token = jwt.sign(
    { role: 'user' },
    process.env.JWT_SECRET,
    {
      subject: '00000000-0000-4000-8000-000000000001',
      expiresIn: -1,
    }
  );

  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Invalid or expired token');
});

test('POST /api/auth/signup should accept an omitted name during validation', async () => {
  const { signupSchema } = await import('../src/validation/authSchemas.js');

  const result = signupSchema.safeParse({
    email: 'test@example.com',
    password: 'ValidPassword123',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.name, null);
});

test('Signup schema should convert a whitespace-only name to null', async () => {
  const { signupSchema } = await import('../src/validation/authSchemas.js');

  const result = signupSchema.safeParse({
    email: 'test@example.com',
    password: 'ValidPassword123',
    name: '   ',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.name, null);
});

test('Signup schema should trim and lowercase email addresses', async () => {
  const { signupSchema } = await import('../src/validation/authSchemas.js');

  const result = signupSchema.safeParse({
    email: '  CHRIS@EXAMPLE.COM  ',
    password: 'ValidPassword123',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, 'chris@example.com');
});

test('Login schema should trim and lowercase email addresses', async () => {
  const { loginSchema } = await import('../src/validation/authSchemas.js');

  const result = loginSchema.safeParse({
    email: '  CHRIS@EXAMPLE.COM  ',
    password: 'ValidPassword123',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, 'chris@example.com');
});

test('Create note schema should default an omitted body to an empty string', async () => {
  const { createNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = createNoteSchema.safeParse({
    title: 'My first note',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.title, 'My first note');
  assert.equal(result.data.body, '');
});

test('Create note schema should trim whitespace from the title', async () => {
  const { createNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = createNoteSchema.safeParse({
    title: '   My first note   ',
    body: 'Some content',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.title, 'My first note');
});

test('Create note schema should reject titles exceeding 200 characters', async () => {
  const { createNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = createNoteSchema.safeParse({
    title: 'A'.repeat(201),
    body: 'Some content',
  });

  assert.equal(result.success, false);

  assert.ok(
    result.error.issues.some(
      (issue) => issue.message === 'Title must not exceed 200 characters'
    )
  );
});

test('Create note schema should reject bodies exceeding 10000 characters', async () => {
  const { createNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = createNoteSchema.safeParse({
    title: 'My first note',
    body: 'A'.repeat(10001),
  });

  assert.equal(result.success, false);

  assert.ok(
    result.error.issues.some(
      (issue) => issue.message === 'Note body must not exceed 10000 characters'
    )
  );
});

test('Update note schema should accept a title without a body', async () => {
  const { updateNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = updateNoteSchema.safeParse({
    title: 'Updated note title',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.title, 'Updated note title');
  assert.equal(result.data.body, undefined);
});

test('Update note schema should accept a body without a title', async () => {
  const { updateNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = updateNoteSchema.safeParse({
    body: 'This is the updated body.',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.body, 'This is the updated body.');
  assert.equal(result.data.title, undefined);
});

test('Update note schema should reject bodies exceeding 10000 characters', async () => {
  const { updateNoteSchema } = await import('../src/validation/noteSchemas.js');

  const result = updateNoteSchema.safeParse({
    body: 'A'.repeat(10001),
  });

  assert.equal(result.success, false);

  assert.ok(
    result.error.issues.some(
      (issue) => issue.message === 'Note body must not exceed 10000 characters'
    )
  );
});

test('POST /api/auth/signup should create a user in the database', async () => {
  const email = `test-${Date.now()}@example.com`;

  try {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({
        email,
        password: 'SecurePassword123',
        name: 'Test User',
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.user.email, email);
    assert.equal(response.body.user.name, 'Test User');
    assert.equal(response.body.user.role, 'user');
    assert.ok(response.body.user.id);
    assert.ok(response.body.token);
    assert.equal(response.body.user.password_hash, undefined);
  } finally {
    await query('DELETE FROM users WHERE email = $1', [email]);
  }
});

test('POST /api/auth/signup should reject duplicate email addresses', async () => {
  const email = `duplicate-${Date.now()}@example.com`;

  try {
    const firstResponse = await request(app)
      .post('/api/auth/signup')
      .send({
        email,
        password: 'SecurePassword123',
        name: 'First User',
      });

    assert.equal(firstResponse.status, 201);

    const secondResponse = await request(app)
      .post('/api/auth/signup')
      .send({
        email,
        password: 'AnotherPassword123',
        name: 'Second User',
      });

    assert.equal(secondResponse.status, 409);
    assert.deepEqual(secondResponse.body, {
      error: 'That email is already registered',
    });
  } finally {
    await query('DELETE FROM users WHERE email = $1', [email]);
  }
});

test('POST /api/auth/login should authenticate an existing user', async () => {
  const email = `login-${Date.now()}@example.com`;
  const password = 'SecurePassword123';

  try {
    // Create a test account.
    const signupResponse = await request(app)
      .post('/api/auth/signup')
      .send({
        email,
        password,
        name: 'Login Test User',
      });

    assert.equal(signupResponse.status, 201);

    // Log in using the same credentials.
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email,
        password,
      });

    assert.equal(loginResponse.status, 200);
    assert.equal(loginResponse.body.user.email, email);
    assert.equal(loginResponse.body.user.name, 'Login Test User');
    assert.ok(loginResponse.body.token);

    // Verify that the returned JWT is valid.
    const decodedToken = jwt.verify(
      loginResponse.body.token,
      process.env.JWT_SECRET
    );

    assert.equal(decodedToken.sub, signupResponse.body.user.id);
    assert.equal(decodedToken.role, 'user');
  } finally {
    await query('DELETE FROM users WHERE email = $1', [email]);
  }
});