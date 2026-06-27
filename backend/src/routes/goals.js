import { Router } from 'express';
import db from '../db/database.js';
import { authRequired } from '../middleware/auth.js';
import { isValidDate } from '../utils.js';

const router = Router();
router.use(authRequired);

router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.userId);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, targetAmount, currentAmount, deadline } = req.body || {};
  const target = Number(targetAmount);
  if (!name || !Number.isFinite(target) || target <= 0) {
    return res.status(400).json({ error: 'Укажите название и положительную целевую сумму' });
  }
  const current = Number(currentAmount) || 0;
  if (deadline && !isValidDate(deadline)) {
    return res.status(400).json({ error: 'Некорректный срок (ожидается формат ГГГГ-ММ-ДД)' });
  }

  const info = db
    .prepare(
      'INSERT INTO goals (user_id, name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.userId, name, target, current < 0 ? 0 : current, deadline || null);
  const created = db.prepare('SELECT * FROM goals WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const goal = db
    .prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);
  if (!goal) return res.status(404).json({ error: 'Цель не найдена' });

  const { name, targetAmount, currentAmount, deadline } = req.body || {};
  db.prepare(
    'UPDATE goals SET name = ?, target_amount = ?, current_amount = ?, deadline = ? WHERE id = ?'
  ).run(
    name ?? goal.name,
    targetAmount !== undefined ? Number(targetAmount) : goal.target_amount,
    currentAmount !== undefined ? Math.max(0, Number(currentAmount)) : goal.current_amount,
    deadline !== undefined ? deadline : goal.deadline,
    goal.id
  );
  const updated = db.prepare('SELECT * FROM goals WHERE id = ?').get(goal.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM goals WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'Цель не найдена' });
  res.status(204).end();
});

export default router;
