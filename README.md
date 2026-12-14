# Backend Starter Kit

A reusable backend starter built with **Node.js, Express.js, and PostgreSQL**.

Includes email/password authentication, JWT-based authorization, role-based access control, and a protected CRUD template with user data isolation.

Clone it, configure your environment, and use it as the foundation for your next application instead of rebuilding the same backend features from scratch.

## Features

- User registration and login.
- Secure password hashing with bcryptjs.
- JWT-based authentication.
- Role-based authorization (user/admin).
- Protected API routes.
- User-owned CRUD operations.
- PostgreSQL database integration.
- Environment-based configuration.
- Security headers with Helmet.
- CORS configuration.
- Centralized error handling.
- Request validation with Zod (body and URL params).
- Rate limiting on signup and login.
- Automated tests (Node's built-in test runner + Supertest).
- Database schema initialization.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| PostgreSQL | Relational database |
| node-postgres (`pg`) | Database connectivity |
| bcryptjs | Password hashing |
| JSON Web Token (`jsonwebtoken`) | Authentication |
| Helmet | HTTP security headers |
| CORS | Cross-origin request configuration |
| Zod | Request validation |
| express-rate-limit | Signup/login rate limiting |
| Supertest | HTTP integration tests |

## Project Structure

```text
backend-starter-kit/
│
├── src/
│   ├── middleware/
│   │   ├── auth.js          # requireAuth, requireRole
│   │   ├── rateLimit.js     # signup/login limiters
│   │   └── validate.js      # validateBody, validateParams
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   └── notes.js         # template resource
│   │
│   ├── validation/
│   │   ├── authSchemas.js
│   │   └── noteSchemas.js
│   │
│   ├── app.js               # Express app (exported for tests)
│   ├── server.js            # starts the server
│   ├── db.js
│   └── initDb.js
│
├── tests/
│   ├── app.test.js
│   └── notes.test.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── schema.sql
└── README.md
```

## Requirements

Before getting started, make sure you have:

- Node.js 20 or later.
- npm.
- PostgreSQL, either locally or through a hosted provider such as Neon.
- Git (optional, for cloning the repository).

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Christenvie23/backend-starter-kit.git
cd backend-starter-kit
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create your local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the following variables:

```env
PORT=3000

DATABASE_URL=postgres://postgres:password@localhost:5432/starter

DB_SSL=false

JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://127.0.0.1:5500,http://localhost:5173

# Optional: set to 1 when deployed behind a reverse proxy (Render, Heroku, nginx)
# TRUST_PROXY=1
```

**Important:**

- Replace the database connection string with your actual PostgreSQL credentials.
- Generate a strong, random JWT secret of at least 32 characters.
- Set `DB_SSL=true` when using a hosted database that requires SSL. Configure certificate verification according to your database provider.
- Add your frontend's origin to `CORS_ORIGIN`.
- Never commit your `.env` file or share your credentials.
- Behind a reverse proxy, set `TRUST_PROXY=1` so rate limiting uses each client's real IP.

### 4. Initialize the database

Make sure your PostgreSQL database already exists, then run:

```bash
npm run db:init
```

This creates the required tables and indexes.

### 5. Start the development server

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:3000
```

Check the health endpoint:

```text
http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

## API Endpoints

### Authentication

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Authenticate a user |
| GET | `/api/auth/me` | Required | Get the current user |

Signup request:

```json
{
  "email": "me@example.com",
  "password": "password123",
  "name": "Me"
}
```

Login request:

```json
{
  "email": "me@example.com",
  "password": "password123"
}
```

Successful signup and login return a user object and JWT.

### Notes CRUD

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/api/notes` | Required | Get your notes |
| GET | `/api/notes/:id` | Required | Get one note |
| POST | `/api/notes` | Required | Create a note |
| PUT | `/api/notes/:id` | Required | Update a note |
| DELETE | `/api/notes/:id` | Required | Delete a note |

Example note request:

```json
{
  "title": "My first note",
  "body": "This is my first note."
}
```

### Authentication Header

All protected routes require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 204 | Resource deleted successfully |
| 400 | Invalid request |
| 401 | Authentication required or invalid |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Resource conflict |
| 500 | Internal server error |

## Trying the API

You can test the API using curl, Postman, or another API client.

### Register a user

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"me@example.com","password":"password123","name":"Me"}'
```

Copy the JWT returned in the response.

### Get your notes

```bash
curl http://localhost:3000/api/notes \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Create a note

```bash
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"title":"My first note","body":"Testing the API"}'
```

## Using the Backend from a Frontend

Example using JavaScript's Fetch API:

```javascript
const API = 'http://localhost:3000/api';

// Login
const response = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email,
    password
  })
});

const data = await response.json();

if (!response.ok) {
  throw new Error(data.error || 'Login failed');
}

const { token } = data;

// Example authenticated request
const notesResponse = await fetch(`${API}/notes`, {
  headers: {
    Authorization: `Bearer ${token}`
  }
});

const notes = await notesResponse.json();
```

**Token storage note:** This example keeps the token in memory. For a browser application, avoid assuming that `localStorage` is safe for sensitive authentication tokens because JavaScript can access it. For production, consider secure, HttpOnly cookies with appropriate CSRF protection.

Make sure your frontend's address is included in `CORS_ORIGIN`.

## Testing

Tests run against a **separate** test database so they never touch your development data.

1. Create a database for tests (for example `backend_starter_test`) and run the schema against it.
2. Create `.env.test` with `DATABASE_URL` pointing at that test database, plus `DB_SSL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `RATE_LIMIT_DISABLED=true` (the limiters would otherwise block the many signup calls the tests make).
3. Run:

```bash
npm test
```

The suite covers validation, JWT handling, signup/login, the notes CRUD flow, and that one user cannot access another user's notes.

## Adding a New Resource

The notes module serves as a template for adding other resources such as projects, tasks, bookings, or products.

### 1. Create a database table

Add a table to `schema.sql` with a `user_id` foreign key referencing the `users` table.

Example:

```sql
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Then initialize the database:

```bash
npm run db:init
```

### 2. Create a route file

Copy:

```text
src/routes/notes.js
```

Rename it to:

```text
src/routes/projects.js
```

Adapt the SQL queries, fields, and response names to your new resource. Also copy `src/validation/noteSchemas.js` and adapt the schemas.

Keep user ownership checks in every query that accesses user-owned records.

### 3. Register the route

In `src/app.js`:

```javascript
import projectRoutes from './routes/projects.js';

app.use('/api/projects', projectRoutes);
```

Your new resource is now available through `/api/projects`.

## Role-Based Authorization

The starter supports two roles:

- `user`
- `admin`

Use the `requireRole` middleware to protect administrative endpoints.

Example:

```javascript
import { requireAuth, requireRole } from '../middleware/auth.js';

router.delete(
  '/admin/resource/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res, next) => {
    // Administrative operation
  }
);
```

### Promoting a user to admin

Run the following SQL using a trusted database administration connection:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'me@example.com';
```

The user must log in again to receive a JWT containing the updated role.

**Security warning:** Never allow public signup or ordinary profile-update endpoints to assign administrative privileges. Only trusted administrators should manage user roles.

## Security Considerations

The starter includes several foundational security measures:

- Passwords are hashed rather than stored as plain text.
- JWTs are verified before protected routes are accessed.
- Role-based middleware restricts administrative access.
- Database queries use parameterized values.
- User-owned records are filtered by authenticated user ID.
- Request bodies and URL parameters are validated with Zod.
- Signup and login are rate limited.
- JWTs are signed and verified with an explicit algorithm (HS256).
- Helmet adds security-related HTTP headers.
- CORS controls which browser origins can access the API.
- Environment variables keep credentials outside the source code.

This is a development foundation, not a fully production-hardened authentication platform. Before deploying a real application, review and implement additional protections such as:

- Stronger abuse protection (account lockout, a shared rate-limit store such as Redis if you run multiple instances).
- Production database SSL and certificate verification.
- Secure token storage and lifecycle management.
- Password reset and account recovery.
- Logging and monitoring.
- Production environment configuration.

## Future Improvements

Planned enhancements:

- Refresh-token management.
- Forgot-password and password-reset workflows.
- File uploads.
- Docker support.
- Continuous integration (run `npm test` on every push).

## License

This project is open source. Add a license file if you intend to grant others explicit permission to use, modify, and distribute the project.
