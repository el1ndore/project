import { useEffect, useState } from 'react';
import { Pencil, Trash2, Download, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/client.js';
import Modal from '../components/Modal.jsx';
import CategoryIcon from '../components/Icon.jsx';
import { formatMoney, formatDate, todayISO } from '../utils/format.js';
import { exportTransactionsCSV } from '../utils/csv.js';

const EMPTY = { type: 'expense', amount: '', categoryId: '', note: '', date: todayISO() };

const EMPTY_FILTERS = { categoryId: '', from: '', to: '', q: '' };

const PAGE_SIZE = 20;

const SORTS = [
  { key: 'date-desc', label: 'Дата ↓', sort: 'date', order: 'desc' },
  { key: 'date-asc', label: 'Дата ↑', sort: 'date', order: 'asc' },
  { key: 'amount-desc', label: 'Сумма ↓', sort: 'amount', order: 'desc' },
  { key: 'amount-asc', label: 'Сумма ↑', sort: 'amount', order: 'asc' },
];

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState('all');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortKey, setSortKey] = useState('date-desc');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    setLoadError('');
    const sortOpt = SORTS.find((s) => s.key === sortKey) || SORTS[0];
    const params = new URLSearchParams();
    if (filter !== 'all') params.set('type', filter);
    if (filters.categoryId) params.set('categoryId', filters.categoryId);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    params.set('sort', sortOpt.sort);
    params.set('order', sortOpt.order);
    params.set('limit', String(PAGE_SIZE));
    params.set('offset', String(page * PAGE_SIZE));

    Promise.all([api.get(`/transactions?${params.toString()}`), api.get('/categories')])
      .then(([t, c]) => {
        setItems(t.data);
        setTotal(Number(t.headers['x-total-count']) || t.data.length);
        setCategories(c.data);
      })
      .catch(() => setLoadError('Не удалось загрузить операции. Проверьте, что сервер запущен.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setPage(0);
  }, [filter, filters, sortKey]);

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 300 : 0);
    return () => clearTimeout(t);
  }, [filter, filters, sortKey, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filtersActive =
    filters.categoryId || filters.from || filters.to || filters.q.trim();

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setModalOpen(true);
  }

  function openEdit(tx) {
    setEditing(tx);
    setForm({
      type: tx.type,
      amount: tx.amount,
      categoryId: tx.category_id || '',
      note: tx.note || '',
      date: tx.date,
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
      date: form.date,
    };
    try {
      if (editing) await api.put(`/transactions/${editing.id}`, payload);
      else await api.post('/transactions', payload);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось сохранить операцию');
    }
  }

  async function remove(id) {
    if (!confirm('Удалить операцию?')) return;
    await api.delete(`/transactions/${id}`);
    load();
  }

  const visibleCats = categories.filter((c) => c.type === form.type);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Операции</h1>
          <p className="page-sub">История доходов и расходов</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-soft"
            onClick={() => exportTransactionsCSV(items)}
            disabled={items.length === 0}
            title="Скачать список операций в CSV"
          >
            <Download size={16} /> Экспорт CSV
          </button>
          <button className="btn btn-primary btn-icon" onClick={openCreate}>
            <Plus size={16} /> Добавить операцию
          </button>
        </div>
      </div>

      <div className="segmented" style={{ marginBottom: 14 }}>
        {[['all', 'Все'], ['income', 'Доходы'], ['expense', 'Расходы']].map(([k, l]) => (
          <button key={k} className={'segment' + (filter === k ? ' active' : '')} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <input
          className="filter-search"
          type="search"
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          placeholder="Поиск по комментарию"
        />
        <select
          value={filters.categoryId}
          onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          title="Дата с"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          title="Дата по"
        />
        <select value={sortKey} onChange={(e) => setSortKey(e.target.value)} title="Сортировка">
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
        {filtersActive && (
          <button className="btn btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
            Сбросить
          </button>
        )}
      </div>

      {loadError && <div className="alert alert-error" style={{ marginBottom: 16 }}>{loadError}</div>}

      <div className="card no-pad">
        {loading ? (
          <div className="muted" style={{ padding: 28 }}>Загрузка…</div>
        ) : items.length === 0 ? (
          <div className="empty" style={{ padding: 40 }}>
            Операций пока нет. Нажмите «Добавить операцию», чтобы начать.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Категория</th>
                <th>Комментарий</th>
                <th className="right">Сумма</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td className="nowrap">{formatDate(t.date)}</td>
                  <td>
                    <span className="cat-chip" style={{ background: (t.category_color || '#94a3b8') + '22', color: t.category_color || '#64748b' }}>
                      <CategoryIcon value={t.category_icon} size={14} />
                      {t.category_name || 'Без категории'}
                    </span>
                  </td>
                  <td className="muted">{t.note || '—'}</td>
                  <td className={'right num ' + (t.type === 'income' ? 'pos' : 'neg')}>
                    {t.type === 'income' ? '+' : '−'}{formatMoney(t.amount)}
                  </td>
                  <td className="right nowrap">
                    <button className="icon-btn" onClick={() => openEdit(t)} title="Изменить"><Pencil size={15} /></button>
                    <button className="icon-btn" onClick={() => remove(t.id)} title="Удалить"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && total > 0 && (
        <div className="pagination">
          <span className="muted">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} из {total}
          </span>
          <div className="pagination-controls">
            <button
              className="btn btn-ghost"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              <ChevronLeft size={16} /> Назад
            </button>
            <span className="muted">Стр. {page + 1} из {totalPages}</span>
            <button
              className="btn btn-ghost"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
            >
              Вперёд <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? 'Изменить операцию' : 'Новая операция'} onClose={() => setModalOpen(false)}>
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
              <span>Категория</span>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Без категории</option>
                {visibleCats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Дата</span>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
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
