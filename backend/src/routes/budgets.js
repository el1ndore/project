import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

function monthStart() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

router.get('/', (req, res) => {
  const start = monthStart();
  const rows = db
    .prepare(
      `SELECT b.id, b.category_id, b.limit_amount,
              c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              COALESCE((
                SELECT SUM(t.amount) FROM transactions t
                WHERE t.user_id = b.user_id
                  AND t.category_id = b.category_id
                  AND t.type = 'expense'
                  AND t.date >= ?
              ), 0) AS spent
       FROM budgets b
       JOIN categories c ON c.id = b.category_id
       WHERE b.user_id = ?
       ORDER BY c.name`
    )
    .all(start, req.userId);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { categoryId, limitAmount } = req.body || {};
  const limit = Number(limitAmount);
  if (!categoryId || !Number.isFinite(limit) || limit <= 0) {
    return res.status(400).json({ error: 'Укажите категорию и положительный лимит' });
  }

  const cat = db
    .prepare("SELECT * FROM categories WHERE id = ? AND user_id = ? AND type = 'expense'")
    .get(categoryId, req.userId);
  if (!cat) {
    return res.status(400).json({ error: 'Лимит можно задать только для категории расходов' });
  }

  db.prepare(
    `INSERT INTO budgets (user_id, category_id, limit_amount) VALUES (?, ?, ?)
     ON CONFLICT(user_id, category_id) DO UPDATE SET limit_amount = excluded.limit_amount`
  ).run(req.userId, categoryId, limit);

  res.status(201).json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'Лимит не найден' });
  res.status(204).end();
});

export default router;
