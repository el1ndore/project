import { useEffect, useState } from 'react';
import { Pencil, Trash2, Pause, Play, Plus } from 'lucide-react';
import api from '../api/client.js';
import Modal from '../components/Modal.jsx';
import CategoryIcon from '../components/Icon.jsx';
import { formatMoney, formatDate, todayISO } from '../utils/format.js';

const EMPTY = {
  type: 'expense',
  amount: '',
  categoryId: '',
  note: '',
  frequency: 'monthly',
  nextDate: todayISO(),
};

const FREQ_LABEL = { daily: 'Ежедневно', weekly: 'Еженедельно', monthly: 'Ежемесячно' };

export default function Recurring() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    setLoadError('');
    Promise.all([api.get('/recurring'), api.get('/categories')])
      .then(([r, c]) => {
        setItems(r.data);
        setCategories(c.data);
      })
      .catch(() => setLoadError('Не удалось загрузить регулярные операции. Проверьте, что сервер запущен.'))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setModalOpen(true);
  }

  function openEdit(r) {
    setEditing(r);
    setForm({
      type: r.type,
      amount: r.amount,
      categoryId: r.category_id || '',
      note: r.note || '',
      frequency: r.frequency,
      nextDate: r.next_date,
    });
    setError('');
    setModalOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    const payload = {
      type: form.type,
      amount: Number(form.amount),
      categoryId: form.categoryId || null,
      note: form.note,
      frequency: form.frequency,
      nextDate: form.nextDate,
    };
    try {
      if (editing) await api.put(`/recurring/${editing.id}`, payload);
      else await api.post('/recurring', payload);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось сохранить шаблон');
    }
  }

  async function toggle(r) {
    await api.put(`/recurring/${r.id}`, { active: r.active ? 0 : 1 });
    load();
  }

  async function remove(id) {
    if (!confirm('Удалить регулярную операцию?')) return;
    await api.delete(`/recurring/${id}`);
    load();
  }

  const visibleCats = categories.filter((c) => c.type === form.type);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Регулярные операции</h1>
          <p className="page-sub">Шаблоны для зарплаты, подписок, аренды — создаются автоматически по графику</p>
        </div>
        <button className="btn btn-primary btn-icon" onClick={openCreate}>
          <Plus size={16} /> Добавить шаблон
        </button>
      </div>

      {loadError && <div className="alert alert-error" style={{ marginBottom: 16 }}>{loadError}</div>}

      <div className="card no-pad">
        {loading ? (
          <div className="muted" style={{ padding: 28 }}>Загрузка…</div>
        ) : items.length === 0 ? (
          <div className="empty" style={{ padding: 40 }}>
            Шаблонов пока нет. Добавьте, например, ежемесячную зарплату или подписку.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Периодичность</th>
                <th>Категория</th>
                <th>Комментарий</th>
                <th>Следующая</th>
                <th className="right">Сумма</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} style={r.active ? undefined : { opacity: 0.5 }}>
                  <td className="nowrap">{FREQ_LABEL[r.frequency]}</td>
                  <td>
                    <span className="cat-chip" style={{ background: (r.category_color || '#94a3b8') + '22', color: r.category_color || '#64748b' }}>
                      <CategoryIcon value={r.category_icon} size={14} />
                      {r.category_name || 'Без категории'}
                    </span>
                  </td>
                  <td className="muted">{r.note || '—'}</td>
                  <td className="nowrap">{r.active ? formatDate(r.next_date) : 'на паузе'}</td>
                  <td className={'right num ' + (r.type === 'income' ? 'pos' : 'neg')}>
                    {r.type === 'income' ? '+' : '−'}{formatMoney(r.amount)}
                  </td>
                  <td className="right nowrap">
                    <button className="icon-btn" onClick={() => toggle(r)} title={r.active ? 'Поставить на паузу' : 'Возобновить'}>
                      {r.active ? <Pause size={15} /> : <Play size={15} />}
                    </button>
                    <button className="icon-btn" onClick={() => openEdit(r)} title="Изменить"><Pencil size={15} /></button>
                    <button className="icon-btn" onClick={() => remove(r.id)} title="Удалить"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <Modal title={editing ? 'Изменить шаблон' : 'Новый шаблон'} onClose={() => setModalOpen(false)}>
          <form onSubmit={save} className="form">
            <div className="type-toggle">
              <button type="button" className={'type-opt' + (form.type === 'expense' ? ' active neg' : '')}
                onClick={() => setForm({ ...form, type: 'expense', categoryId: '' })}>Расход</button>
              <button type="button" className={'type-opt' + (form.type === 'income' ? ' active pos' : '')}
                onClick={() => setForm({ ...form, type: 'income', categoryId: '' })}>Доход</button>
            </div>

            <label className="field">
              <span>Сумма, ₽</span>
              <input type="number" min="0.01" step="0.01" value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" required />
            </label>

            <label className="field">
              <span>Периодичность</span>
              <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                <option value="daily">Ежедневно</option>
                <option value="weekly">Еженедельно</option>
                <option value="monthly">Ежемесячно</option>
              </select>
            </label>

            <label className="field">
              <span>Категория</span>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Без категории</option>
                {visibleCats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Дата следующего создания</span>
              <input type="date" value={form.nextDate} onChange={(e) => setForm({ ...form, nextDate: e.target.value })} required />
            </label>

            <label className="field">
              <span>Комментарий</span>
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Необязательно" />
            </label>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Отмена</button>
              <button className="btn btn-primary">{editing ? 'Сохранить' : 'Добавить'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
