
import { rateLimit } from 'express-rate-limit';

// Tests make many signup/login calls; set RATE_LIMIT_DISABLED=true in .env.test
const skip = () => process.env.RATE_LIMIT_DISABLED === 'true';

// Limit login attempts to 10 per 15 minutes
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip,
  message: {
    error: 'Too many login attempts. Please try again in 15 minutes.',
  },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

// Limit account creation to 5 per 15 minutes
export const signupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skip,
  message: {
    error: 'Too many signup attempts. Please try again in 15 minutes.',
  },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
