import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', (req, res) => {
  const { type } = req.query;
  let rows;
  if (type === 'income' || type === 'expense') {
    rows = db
      .prepare('SELECT * FROM categories WHERE user_id = ? AND type = ? ORDER BY name')
      .all(req.userId, type);
  } else {
    rows = db
      .prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY type, name')
      .all(req.userId);
  }
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, type, color, icon } = req.body || {};
  if (!name || !['income', 'expense'].includes(type)) {
    return res.status(400).json({ error: 'Укажите название и корректный тип категории' });
  }
  const info = db
    .prepare(
      'INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.userId, name, type, color || '#6366f1', icon || 'wallet');
  const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const { name, color, icon } = req.body || {};
  const cat = db
    .prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);
  if (!cat) return res.status(404).json({ error: 'Категория не найдена' });

  db.prepare('UPDATE categories SET name = ?, color = ?, icon = ? WHERE id = ?').run(
    name ?? cat.name,
    color ?? cat.color,
    icon ?? cat.icon,
    cat.id
  );
  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(cat.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM categories WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'Категория не найдена' });
  res.status(204).end();
});

export default router;
