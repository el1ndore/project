import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';
import { isValidDate, advanceDate } from '../utils.js';

const router = Router();
router.use(authRequired);

const FREQ = ['daily', 'weekly', 'monthly'];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function ownsCategory(categoryId, userId) {
  if (!categoryId) return true;
  return !!db
    .prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
    .get(categoryId, userId);
}

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM recurring r LEFT JOIN categories c ON c.id = r.category_id
       WHERE r.user_id = ?
       ORDER BY r.active DESC, r.next_date ASC`
    )
    .all(req.userId);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { type, amount, categoryId, note, frequency, nextDate } = req.body || {};
  if (!['income', 'expense'].includes(type)) {
    return res.status(400).json({ error: 'Некорректный тип операции' });
  }
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    return res.status(400).json({ error: 'Сумма должна быть положительным числом' });
  }
  if (!FREQ.includes(frequency)) {
    return res.status(400).json({ error: 'Некорректная периодичность' });
  }
  const start = nextDate || today();
  if (!isValidDate(start)) {
    return res.status(400).json({ error: 'Некорректная дата начала (ГГГГ-ММ-ДД)' });
  }
  if (!ownsCategory(categoryId, req.userId)) {
    return res.status(400).json({ error: 'Категория не принадлежит пользователю' });
  }

  const info = db
    .prepare(
      `INSERT INTO recurring (user_id, category_id, type, amount, note, frequency, next_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.userId, categoryId || null, type, num, note || '', frequency, start);
  const created = db.prepare('SELECT * FROM recurring WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const rec = db
    .prepare('SELECT * FROM recurring WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);
  if (!rec) return res.status(404).json({ error: 'Шаблон не найден' });

  const { type, amount, categoryId, note, frequency, nextDate, active } = req.body || {};
  const newType = ['income', 'expense'].includes(type) ? type : rec.type;
  const newAmount = amount !== undefined ? Number(amount) : rec.amount;
  if (!Number.isFinite(newAmount) || newAmount <= 0) {
    return res.status(400).json({ error: 'Сумма должна быть положительным числом' });
  }
  const newFreq = FREQ.includes(frequency) ? frequency : rec.frequency;
  const newNext = nextDate !== undefined ? nextDate : rec.next_date;
  if (!isValidDate(newNext)) {
    return res.status(400).json({ error: 'Некорректная дата (ГГГГ-ММ-ДД)' });
  }
  const newCat = categoryId !== undefined ? categoryId || null : rec.category_id;
  if (!ownsCategory(newCat, req.userId)) {
    return res.status(400).json({ error: 'Категория не принадлежит пользователю' });
  }
  const newActive = active !== undefined ? (active ? 1 : 0) : rec.active;

  db.prepare(
    `UPDATE recurring SET type = ?, amount = ?, category_id = ?, note = ?,
       frequency = ?, next_date = ?, active = ? WHERE id = ?`
  ).run(newType, newAmount, newCat, note ?? rec.note, newFreq, newNext, newActive, rec.id);

  const updated = db.prepare('SELECT * FROM recurring WHERE id = ?').get(rec.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM recurring WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'Шаблон не найден' });
  res.status(204).end();
});

router.post('/process', (req, res) => {
  const now = today();
  const due = db
    .prepare(
      "SELECT * FROM recurring WHERE user_id = ? AND active = 1 AND next_date <= ?"
    )
    .all(req.userId, now);

  const insertTx = db.prepare(
    `INSERT INTO transactions (user_id, category_id, type, amount, note, date)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const updateNext = db.prepare('UPDATE recurring SET next_date = ? WHERE id = ?');

  let created = 0;
  const run = db.transaction(() => {
    for (const rec of due) {
      let next = rec.next_date;
      let guard = 0;
      while (next <= now && guard < 1000) {
        insertTx.run(rec.user_id, rec.category_id, rec.type, rec.amount, rec.note, next);
        created += 1;
        next = advanceDate(next, rec.frequency);
        guard += 1;
      }
      updateNext.run(next, rec.id);
    }
  });
  run();

  res.json({ created });
});

export default router;
