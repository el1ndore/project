import { useEffect, useState } from 'react';
import { Trash2, Plus, PartyPopper } from 'lucide-react';
import api from '../api/client.js';
import Modal from '../components/Modal.jsx';
import { formatMoney, formatDate } from '../utils/format.js';

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', currentAmount: '', deadline: '' });
  const [topUp, setTopUp] = useState(null);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api.get('/goals').then((r) => setGoals(r.data)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/goals', {
        name: form.name,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount) || 0,
        deadline: form.deadline || null,
      });
      setOpen(false);
      setForm({ name: '', targetAmount: '', currentAmount: '', deadline: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось создать цель');
    }
  }

  async function doTopUp(e) {
    e.preventDefault();
    const add = Number(topUp.amount) || 0;
    const next = Math.min(topUp.goal.target_amount, topUp.goal.current_amount + add);
    await api.put(`/goals/${topUp.goal.id}`, { currentAmount: next });
    setTopUp(null);
    load();
  }

  async function remove(id) {
    if (!confirm('Удалить цель?')) return;
    await api.delete(`/goals/${id}`);
    load();
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Цели накоплений</h1>
          <p className="page-sub">Копите на крупные покупки и отслеживайте прогресс</p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={() => setOpen(true)}>
          <Plus size={16} /> Новая цель
        </button>
      </div>

      {loading ? (
        <div className="muted" style={{ padding: 40 }}>Загрузка…</div>
      ) : goals.length === 0 ? (
        <div className="card"><div className="empty" style={{ padding: 30 }}>
          Целей пока нет. Создайте первую — например, «Отпуск» или «Подушка безопасности».
        </div></div>
      ) : (
        <div className="goal-grid">
          {goals.map((g) => {
            const ratio = Math.min(1, g.current_amount / g.target_amount);
            const pct = Math.round(ratio * 100);
            const done = g.current_amount >= g.target_amount;
            return (
              <div key={g.id} className="card goal-card">
                <div className="goal-head">
                  <h3 className="goal-name">{g.name}</h3>
                  <button className="icon-btn" onClick={() => remove(g.id)} title="Удалить"><Trash2 size={15} /></button>
                </div>
                <div className="goal-amounts">
                  <span className="num goal-current">{formatMoney(g.current_amount)}</span>
                  <span className="muted"> из {formatMoney(g.target_amount)}</span>
                </div>
                <div className="progress">
                  <div className={'progress-bar' + (done ? ' done' : '')} style={{ width: `${pct}%` }} />
                </div>
                <div className="goal-foot">
                  <span className={done ? 'pos goal-done' : 'muted'}>
                    {done ? (<><PartyPopper size={15} /> Цель достигнута</>) : `${pct}%`}
                  </span>
                  {g.deadline && <span className="muted">до {formatDate(g.deadline)}</span>}
                </div>
                {!done && (
                  <button className="btn btn-soft btn-block" onClick={() => setTopUp({ goal: g, amount: '' })}>
                    Пополнить
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <Modal title="Новая цель" onClose={() => setOpen(false)}>
          <form onSubmit={create} className="form">
            <label className="field">
              <span>Название</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Отпуск" required />
            </label>
            <label className="field">
              <span>Целевая сумма, ₽</span>
              <input type="number" min="1" value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} placeholder="150000" required />
            </label>
            <label className="field">
              <span>Уже накоплено, ₽</span>
              <input type="number" min="0" value={form.currentAmount}
                onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} placeholder="0" />
            </label>
            <label className="field">
              <span>Срок (необязательно)</span>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </label>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
              <button className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}

      {topUp && (
        <Modal title={`Пополнить: ${topUp.goal.name}`} onClose={() => setTopUp(null)}>
          <form onSubmit={doTopUp} className="form">
            <label className="field">
              <span>Сумма пополнения, ₽</span>
              <input type="number" min="1" value={topUp.amount} autoFocus
                onChange={(e) => setTopUp({ ...topUp, amount: e.target.value })} placeholder="5000" required />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTopUp(null)}>Отмена</button>
              <button className="btn btn-primary">Пополнить</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
