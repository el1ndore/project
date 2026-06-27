import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';
import { isValidDate, escapeLike, parsePaging } from '../utils.js';

const router = Router();
router.use(authRequired);

router.get('/', (req, res) => {
  const { type, categoryId, from, to, q } = req.query;
  const { limit, offset } = parsePaging(req.query);

  const where = ['t.user_id = ?'];
  const params = [req.userId];

  if (type === 'income' || type === 'expense') {
    where.push('t.type = ?');
    params.push(type);
  }
  if (categoryId) {
    where.push('t.category_id = ?');
    params.push(categoryId);
  }
  if (from && isValidDate(from)) {
    where.push('t.date >= ?');
    params.push(from);
  }
  if (to && isValidDate(to)) {
    where.push('t.date <= ?');
    params.push(to);
  }
  if (q && q.trim()) {
    where.push("t.note LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(q.trim())}%`);
  }

  const whereSql = where.join(' AND ');

  const SORT_COLUMNS = { date: 't.date', amount: 't.amount' };
  const sortCol = SORT_COLUMNS[req.query.sort] || 't.date';
  const order = String(req.query.order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM transactions t WHERE ${whereSql}`)
    .get(...params).n;

  const sql = `
    SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE ${whereSql}
    ORDER BY ${sortCol} ${order}, t.id DESC
    LIMIT ? OFFSET ?`;

  const rows = db.prepare(sql).all(...params, limit, offset);
  res.set('X-Total-Count', String(total));
  res.set('Access-Control-Expose-Headers', 'X-Total-Count');
  res.json(rows);
});

router.post('/', (req, res) => {
  const { type, amount, categoryId, note, date } = req.body || {};

  if (!['income', 'expense'].includes(type)) {
    return res.status(400).json({ error: 'Некорректный тип операции' });
  }
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    return res.status(400).json({ error: 'Сумма должна быть положительным числом' });
  }
  const txDate = date || new Date().toISOString().slice(0, 10);
  if (!isValidDate(txDate)) {
    return res.status(400).json({ error: 'Некорректная дата (ожидается формат ГГГГ-ММ-ДД)' });
  }

  if (categoryId) {
    const cat = db
      .prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
      .get(categoryId, req.userId);
    if (!cat) return res.status(400).json({ error: 'Категория не принадлежит пользователю' });
  }

  const info = db
    .prepare(
      'INSERT INTO transactions (user_id, category_id, type, amount, note, date) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(req.userId, categoryId || null, type, num, note || '', txDate);

  const created = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM transactions t LEFT JOIN categories c ON c.id = t.category_id WHERE t.id = ?`
    )
    .get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const tx = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);
  if (!tx) return res.status(404).json({ error: 'Операция не найдена' });

  const { type, amount, categoryId, note, date } = req.body || {};
  const newType = ['income', 'expense'].includes(type) ? type : tx.type;
  const newAmount = amount !== undefined ? Number(amount) : tx.amount;
  if (!Number.isFinite(newAmount) || newAmount <= 0) {
    return res.status(400).json({ error: 'Сумма должна быть положительным числом' });
  }
  if (date !== undefined && !isValidDate(date)) {
    return res.status(400).json({ error: 'Некорректная дата (ожидается формат ГГГГ-ММ-ДД)' });
  }
  if (categoryId) {
    const cat = db
      .prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
      .get(categoryId, req.userId);
    if (!cat) return res.status(400).json({ error: 'Категория не принадлежит пользователю' });
  }

  db.prepare(
    'UPDATE transactions SET type = ?, amount = ?, category_id = ?, note = ?, date = ? WHERE id = ?'
  ).run(
    newType,
    newAmount,
    categoryId !== undefined ? categoryId || null : tx.category_id,
    note ?? tx.note,
    date ?? tx.date,
    tx.id
  );

  const updated = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM transactions t LEFT JOIN categories c ON c.id = t.category_id WHERE t.id = ?`
    )
    .get(tx.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'Операция не найдена' });
  res.status(204).end();
});

export default router;
