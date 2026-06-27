import { useEffect, useState } from 'react';
import { X, Plus } from 'lucide-react';
import api from '../api/client.js';
import Modal from '../components/Modal.jsx';
import CategoryIcon, { CATEGORY_ICONS } from '../components/Icon.jsx';

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899'];

export default function Categories() {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'expense', color: COLORS[7], icon: CATEGORY_ICONS[0].key });
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api.get('/categories').then((r) => setCats(r.data)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/categories', form);
      setOpen(false);
      setForm({ name: '', type: 'expense', color: COLORS[7], icon: CATEGORY_ICONS[0].key });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось создать категорию');
    }
  }

  async function remove(id) {
    if (!confirm('Удалить категорию? Операции этой категории останутся без неё.')) return;
    await api.delete(`/categories/${id}`);
    load();
  }

  const income = cats.filter((c) => c.type === 'income');
  const expense = cats.filter((c) => c.type === 'expense');

  function Group({ title, list }) {
    return (
      <div className="card">
        <h2 className="card-title">{title}</h2>
        {list.length === 0 ? (
          <div className="empty">Нет категорий</div>
        ) : (
          <div className="cat-grid">
            {list.map((c) => (
              <div key={c.id} className="cat-tile" style={{ borderColor: c.color + '55' }}>
                <span className="cat-emoji" style={{ background: c.color + '22' }}>
                  <CategoryIcon value={c.icon} size={18} color={c.color} />
                </span>
                <span className="cat-tile-name">{c.name}</span>
                <button className="icon-btn cat-del" onClick={() => remove(c.id)} title="Удалить">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Категории</h1>
          <p className="page-sub">Группировка операций для анализа</p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={() => setOpen(true)}>
          <Plus size={16} /> Новая категория
        </button>
      </div>

      {loading ? (
        <div className="muted" style={{ padding: 40 }}>Загрузка…</div>
      ) : (
        <div className="grid-2">
          <Group title="Расходы" list={expense} />
          <Group title="Доходы" list={income} />
        </div>
      )}

      {open && (
        <Modal title="Новая категория" onClose={() => setOpen(false)}>
          <form onSubmit={create} className="form">
            <div className="type-toggle">
              <button type="button" className={'type-opt' + (form.type === 'expense' ? ' active neg' : '')}
                onClick={() => setForm({ ...form, type: 'expense' })}>Расход</button>
              <button type="button" className={'type-opt' + (form.type === 'income' ? ' active pos' : '')}
                onClick={() => setForm({ ...form, type: 'income' })}>Доход</button>
            </div>

            <label className="field">
              <span>Название</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Например, Спорт" required />
            </label>

            <div className="field">
              <span>Иконка</span>
              <div className="picker">
                {CATEGORY_ICONS.map(({ key, label, Comp }) => (
                  <button type="button" key={key} title={label}
                    className={'picker-emoji' + (form.icon === key ? ' active' : '')}
                    onClick={() => setForm({ ...form, icon: key })}>
                    <Comp size={18} />
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span>Цвет</span>
              <div className="picker">
                {COLORS.map((c) => (
                  <button type="button" key={c} className={'picker-color' + (form.color === c ? ' active' : '')}
                    style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
                ))}
              </div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
              <button className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
