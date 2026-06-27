import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

function dateRange(req) {
  const { from, to } = req.query;
  const where = ['user_id = ?'];
  const params = [req.userId];
  if (from) {
    where.push('date >= ?');
    params.push(from);
  }
  if (to) {
    where.push('date <= ?');
    params.push(to);
  }
  return { clause: where.join(' AND '), params };
}

router.get('/summary', (req, res) => {
  const { clause, params } = dateRange(req);
  const row = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income'  THEN amount END), 0) AS income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense,
         COUNT(*) AS count
       FROM transactions WHERE ${clause}`
    )
    .get(...params);
  res.json({
    income: row.income,
    expense: row.expense,
    balance: row.income - row.expense,
    count: row.count,
  });
});

router.get('/by-category', (req, res) => {
  const type = req.query.type === 'income' ? 'income' : 'expense';
  const { clause, params } = dateRange(req);
  const rows = db
    .prepare(
      `SELECT c.id AS category_id, c.name, c.color, c.icon,
              SUM(t.amount) AS total
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${clause.replace(/(\buser_id\b|\bdate\b)/g, 't.$1')} AND t.type = ?
       GROUP BY t.category_id
       ORDER BY total DESC`
    )
    .all(...params, type);
  res.json(
    rows.map((r) => ({
      categoryId: r.category_id,
      name: r.name || 'Без категории',
      color: r.color || '#94a3b8',
      icon: r.icon || '❓',
      total: r.total,
    }))
  );
});

router.get('/timeline', (req, res) => {
  const { clause, params } = dateRange(req);
  const rows = db
    .prepare(
      `SELECT substr(date, 1, 7) AS period,
              COALESCE(SUM(CASE WHEN type = 'income'  THEN amount END), 0) AS income,
              COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
       FROM transactions WHERE ${clause}
       GROUP BY period
       ORDER BY period`
    )
    .all(...params);
  res.json(rows);
});

export default router;
