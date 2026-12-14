
import { z } from 'zod';

// Validation when creating a note
export const createNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must not exceed 200 characters'),

  body: z
    .string()
    .max(10000, 'Note body must not exceed 10000 characters')
    .optional()
    .default(''),
});

// Validation when updating a note
export const updateNoteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title cannot be empty')
      .max(200, 'Title must not exceed 200 characters')
      .optional(),

    body: z
      .string()
      .max(10000, 'Note body must not exceed 10000 characters')
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    'At least one field must be provided'
  );

  // Validate note ID in URL parameters
export const noteIdSchema = z.object({
  id: z.string().uuid('Note ID must be a valid UUID'),
});