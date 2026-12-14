
import { z } from 'zod';

// Reusable email validation
const emailSchema = z
  .string()
  .trim()
  .email('A valid email is required')
  .transform((email) => email.toLowerCase());

// Signup validation
export const signupSchema = z.object({
  email: emailSchema,

password: z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must not exceed 72 bytes'
  ),

  name: z
    .string()
    .trim()
    .max(100, 'Name must not exceed 100 characters')
    .optional()
    .transform((name) => name || null),
});

// Login validation
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});
