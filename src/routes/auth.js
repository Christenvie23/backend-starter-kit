
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter, signupLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { signupSchema, loginSchema } from '../validation/authSchemas.js';

const router = Router();

const signToken = (user) =>
  jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const publicUser = ({ id, email, name, role, created_at }) => ({
  id,
  email,
  name,
  role,
  created_at,
});

// POST /api/auth/signup
router.post(
  '/signup',
  signupLimiter,
  validateBody(signupSchema),
  async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    const hash = await bcrypt.hash(password, 12);

    const { rows } = await query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, role, created_at`,
      [email, hash, name]
    );

    res.status(201).json({
      user: publicUser(rows[0]),
      token: signToken(rows[0]),
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'That email is already registered',
      });
    }

    next(err);
  }
});

// POST /api/auth/login
router.post(
  '/login',
  loginLimiter,
  validateBody(loginSchema),
  async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    const user = rows[0];

    // Use the same message for unknown emails and incorrect passwords.
    const ok = user && (await bcrypt.compare(password, user.password_hash));

    if (!ok) {
      return res.status(401).json({
        error: 'Incorrect email or password',
      });
    }

    res.json({
      user: publicUser(user),
      token: signToken(user),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me (protected)
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
