# Backend Starter

Node + Express + Postgres with email/password auth (JWT) and a protected CRUD template.
Copy it for each new project and you have a backend in minutes.

## Setup

1. Install Node 20+ and have a Postgres database ready (local, or a free one from Neon).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your env file and fill it in:
   ```bash
   cp .env.example .env
   ```
   Use a real random value for `JWT_SECRET`. For Neon, set `DB_SSL=true`.
4. Create the tables:
   ```bash
   npm run db:init
   ```
5. Start the server:
   ```bash
   npm run dev
   ```
   Check http://localhost:3000/api/health

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/signup | no | `{ email, password, name? }` returns `{ user, token }` |
| POST | /api/auth/login | no | `{ email, password }` returns `{ user, token }` |
| GET | /api/auth/me | yes | current user |
| GET | /api/notes | yes | list your notes |
| GET | /api/notes/:id | yes | one note |
| POST | /api/notes | yes | `{ title, body? }` |
| PUT | /api/notes/:id | yes | `{ title?, body? }` |
| DELETE | /api/notes/:id | yes | delete |

Protected routes need the header `Authorization: Bearer <token>`.

## Try it

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"me@example.com","password":"password123","name":"Me"}'

curl http://localhost:3000/api/notes -H "Authorization: Bearer YOUR_TOKEN"
```

## Using it from a front end

```js
const API = 'http://localhost:3000/api';

const res = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const { token } = await res.json();
localStorage.setItem('token', token);

const notes = await fetch(`${API}/notes`, {
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
}).then((r) => r.json());
```

Add your front end's address to `CORS_ORIGIN` in `.env`.

## Adding a new resource

1. Add a table to `schema.sql` with a `user_id` column, then run `npm run db:init`.
2. Copy `src/routes/notes.js` to `src/routes/<thing>.js` and rename the table and fields.
3. Register it in `src/server.js`: `app.use('/api/<thing>', thingRoutes);`

## Making someone an admin

```sql
UPDATE users SET role = 'admin' WHERE email = 'me@example.com';
```
Then guard routes with `requireRole('admin')` from `src/middleware/auth.js`.

## Next (the "proper version")

Refresh tokens, forgot password, file upload, input validation (zod), rate limiting on login, Docker.
