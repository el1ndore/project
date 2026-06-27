import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import api from '../api/client.js';
import Modal from '../components/Modal.jsx';
import CategoryIcon from '../components/Icon.jsx';
import { formatMoney } from '../utils/format.js';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [expenseCats, setExpenseCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ categoryId: '', limitAmount: '' });
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    Promise.all([api.get('/budgets'), api.get('/categories?type=expense')])
      .then(([b, c]) => {
        setBudgets(b.data);
        setExpenseCats(c.data);
      })
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/budgets', { categoryId: Number(form.categoryId), limitAmount: Number(form.limitAmount) });
      setOpen(false);
      setForm({ categoryId: '', limitAmount: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось сохранить лимит');
    }
  }

  async function remove(id) {
    if (!confirm('Удалить лимит?')) return;
    await api.delete(`/budgets/${id}`);
    load();
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Бюджеты</h1>
          <p className="page-sub">Месячные лимиты по категориям расходов</p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={() => setOpen(true)}>
          <Plus size={16} /> Задать лимит
        </button>
      </div>

      {loading ? (
        <div className="muted" style={{ padding: 40 }}>Загрузка…</div>
      ) : budgets.length === 0 ? (
        <div className="card"><div className="empty" style={{ padding: 30 }}>
          Лимиты не заданы. Установите бюджет на категорию, чтобы контролировать траты.
        </div></div>
      ) : (
        <div className="card">
          <div className="budget-list">
            {budgets.map((b) => {
              const ratio = b.limit_amount ? b.spent / b.limit_amount : 0;
              const pct = Math.min(100, Math.round(ratio * 100));
              const over = b.spent > b.limit_amount;
              const left = b.limit_amount - b.spent;
              return (
                <div key={b.id} className="budget-row">
                  <div className="budget-info">
                    <span className="budget-name">
                      <CategoryIcon value={b.category_icon} size={15} color={b.category_color} />
                      {' '}{b.category_name}
                    </span>
                    <span className="budget-actions">
                      <span className={'budget-nums' + (over ? ' neg' : '')}>
                        {formatMoney(b.spent)} / {formatMoney(b.limit_amount)}
                      </span>
                      <button className="icon-btn" onClick={() => remove(b.id)} title="Удалить"><Trash2 size={15} /></button>
                    </span>
                  </div>
                  <div className="progress">
                    <div className={'progress-bar' + (over ? ' over' : ratio > 0.8 ? ' warn' : '')}
                      style={{ width: `${pct}%`, background: over ? undefined : b.category_color }} />
                  </div>
                  <div className={'budget-hint' + (over ? ' neg' : '')}>
                    {over ? `Превышение на ${formatMoney(-left)}` : `Осталось ${formatMoney(left)} · ${pct}% использовано`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {open && (
        <Modal title="Лимит по категории" onClose={() => setOpen(false)}>
          <form onSubmit={save} className="form">
            <label className="field">
              <span>Категория расходов</span>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
                <option value="">Выберите категорию</option>
                {expenseCats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Лимит на месяц, ₽</span>
              <input type="number" min="1" step="1" value={form.limitAmount}
                onChange={(e) => setForm({ ...form, limitAmount: e.target.value })} placeholder="0" required />
            </label>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
              <button className="btn btn-primary">Сохранить</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
