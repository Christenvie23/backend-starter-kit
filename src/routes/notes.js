import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

// COPY THIS FILE for each new resource (projects, tasks, bookings...).
// Every query filters by user_id, which is your own version of Row Level Security.

const router = Router();
router.use(requireAuth); // every route below is protected

// GET /api/notes
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM notes WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ notes: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/notes/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM notes WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Note not found' });
    res.json({ note: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/notes
router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const body = String(req.body.body || '');
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const { rows } = await query(
      'INSERT INTO notes (user_id, title, body) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, title, body]
    );
    res.status(201).json({ note: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notes/:id
router.put('/:id', async (req, res, next) => {
  try {
    const title = req.body.title !== undefined ? String(req.body.title).trim() : null;
    const body = req.body.body !== undefined ? String(req.body.body) : null;
    if (title === '') return res.status(400).json({ error: 'Title cannot be empty' });

    const { rows } = await query(
      `UPDATE notes
       SET title = COALESCE($1, title),
           body = COALESCE($2, body),
           updated_at = now()
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [title, body, req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Note not found' });
    res.json({ note: rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notes/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(
      'DELETE FROM notes WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Note not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
