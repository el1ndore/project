import { useEffect, useMemo, useState } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts';
import { ArrowUp, ArrowDown } from 'lucide-react';
import api from '../api/client.js';
import { useTheme } from '../context/ThemeContext.jsx';
import CategoryIcon from '../components/Icon.jsx';
import { formatMoney, formatMonth } from '../utils/format.js';

function periodPresets() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const iso = (d) => d.toISOString().slice(0, 10);
  return {
    month: { label: 'Текущий месяц', from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) },
    quarter: { label: '3 месяца', from: iso(new Date(y, m - 2, 1)), to: iso(new Date(y, m + 1, 0)) },
    year: { label: 'Год', from: iso(new Date(y, 0, 1)), to: iso(new Date(y, 11, 31)) },
    all: { label: 'Всё время', from: '', to: '' },
  };
}

function periodDays(from, to) {
  if (!from || !to) return null;
  const ms = new Date(to) - new Date(from);
  return Math.round(ms / 86400000) + 1;
}

function previousRange(from, to) {
  const len = periodDays(from, to);
  if (!len) return null;
  const iso = (d) => d.toISOString().slice(0, 10);
  const prevTo = new Date(from);
  prevTo.setDate(prevTo.getDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - (len - 1));
  return { from: iso(prevFrom), to: iso(prevTo) };
}

export default function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#27324c' : '#eef1f6';
  const axisColor = isDark ? '#8b95ab' : '#6b7689';
  const tooltipStyle = isDark
    ? { background: '#161f33', border: '1px solid #27324c', borderRadius: 10, color: '#f1f5fb' }
    : { background: '#ffffff', border: '1px solid #e6e9f0', borderRadius: 10 };

  const presets = useMemo(periodPresets, []);
  const [periodKey, setPeriodKey] = useState('month');
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0, count: 0 });
  const [prevSummary, setPrevSummary] = useState(null);
  const [byCategory, setByCategory] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const period = presets[periodKey];

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    const q = [];
    if (period.from) q.push(`from=${period.from}`);
    if (period.to) q.push(`to=${period.to}`);
    const qs = q.length ? `?${q.join('&')}` : '';

    const prev = previousRange(period.from, period.to);
    const prevReq = prev
      ? api.get(`/analytics/summary?from=${prev.from}&to=${prev.to}`)
      : Promise.resolve(null);

    Promise.all([
      api.get(`/analytics/summary${qs}`),
      api.get(`/analytics/by-category${qs ? qs + '&' : '?'}type=expense`),
      api.get(`/analytics/timeline${qs}`),
      api.get('/budgets'),
      prevReq,
    ])
      .then(([s, c, t, b, p]) => {
        setSummary(s.data);
        setByCategory(c.data);
        let running = 0;
        setTimeline(
          t.data.map((r) => {
            running += r.income - r.expense;
            return { ...r, label: formatMonth(r.period), cumulative: running };
          })
        );
        setBudgets(b.data);
        setPrevSummary(p ? p.data : null);
      })
      .catch(() => setLoadError('Не удалось загрузить данные. Проверьте, что сервер запущен.'))
      .finally(() => setLoading(false));
  }, [periodKey]);

  const days = periodDays(period.from, period.to);
  const avgPerDay = days ? summary.expense / days : null;
  const topCategory = byCategory[0] || null;

  const pctChange = (now, prev) =>
    prev != null && prev > 0 ? Math.round(((now - prev) / prev) * 100) : null;
  const expenseChange = pctChange(summary.expense, prevSummary?.expense);
  const incomeChange = pctChange(summary.income, prevSummary?.income);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Дашборд</h1>
          <p className="page-sub">Обзор доходов, расходов и накоплений</p>
        </div>
        <div className="segmented">
          {Object.entries(presets).map(([key, p]) => (
            <button
              key={key}
              className={'segment' + (periodKey === key ? ' active' : '')}
              onClick={() => setPeriodKey(key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && <div className="alert alert-error" style={{ marginBottom: 16 }}>{loadError}</div>}

      {loading ? (
        <div className="muted" style={{ padding: 40 }}>Загрузка данных…</div>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Доходы</div>
              <div className="stat-value pos">{formatMoney(summary.income)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Расходы</div>
              <div className="stat-value neg">{formatMoney(summary.expense)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Баланс</div>
              <div className={'stat-value ' + (summary.balance >= 0 ? 'pos' : 'neg')}>
                {formatMoney(summary.balance)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Операций</div>
              <div className="stat-value">{summary.count}</div>
            </div>
          </div>

          <div className="insights">
            <div className="insight">
              <div className="insight-label">Расходы к прошлому периоду</div>
              {expenseChange == null ? (
                <div className="insight-value muted">—</div>
              ) : (
                <div className={'insight-value insight-trend ' + (expenseChange > 0 ? 'neg' : 'pos')}>
                  {expenseChange > 0 ? <ArrowUp size={16} /> : expenseChange < 0 ? <ArrowDown size={16} /> : null}
                  {Math.abs(expenseChange)}%
                </div>
              )}
            </div>
            <div className="insight">
              <div className="insight-label">Доходы к прошлому периоду</div>
              {incomeChange == null ? (
                <div className="insight-value muted">—</div>
              ) : (
                <div className={'insight-value insight-trend ' + (incomeChange >= 0 ? 'pos' : 'neg')}>
                  {incomeChange > 0 ? <ArrowUp size={16} /> : incomeChange < 0 ? <ArrowDown size={16} /> : null}
                  {Math.abs(incomeChange)}%
                </div>
              )}
            </div>
            <div className="insight">
              <div className="insight-label">Главная статья расходов</div>
              {topCategory ? (
                <div className="insight-value">
                  <span className="insight-cat">
                    <CategoryIcon value={topCategory.icon} size={16} color={topCategory.color} />
                    {' '}{topCategory.name}
                  </span>
                  <span className="muted"> · {formatMoney(topCategory.total)}</span>
                </div>
              ) : (
                <div className="insight-value muted">—</div>
              )}
            </div>
            <div className="insight">
              <div className="insight-label">Средний расход в день</div>
              <div className="insight-value">
                {avgPerDay == null ? '—' : formatMoney(avgPerDay)}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h2 className="card-title">Структура расходов</h2>
              {byCategory.length === 0 ? (
                <div className="empty">За период нет расходов. Добавьте первую операцию.</div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={byCategory}
                      dataKey="total"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={104}
                      paddingAngle={2}
                    >
                      {byCategory.map((c) => (
                        <Cell key={c.categoryId} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatMoney(v)} contentStyle={tooltipStyle} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card">
              <h2 className="card-title">Доходы и расходы по месяцам</h2>
              {timeline.length === 0 ? (
                <div className="empty">Недостаточно данных для графика.</div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={timeline} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke={axisColor} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} width={70} stroke={axisColor}
                      tickFormatter={(v) => (v >= 1000 ? `${v / 1000}т` : v)} />
                    <Tooltip formatter={(v) => formatMoney(v)} contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
                    <Legend />
                    <Bar dataKey="income" name="Доходы" fill={isDark ? '#2dd4bf' : '#0fb6a0'} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name="Расходы" fill="#ff5c7a" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Динамика баланса (нарастающим итогом)</h2>
            {timeline.length < 2 ? (
              <div className="empty">Недостаточно данных — нужно минимум два месяца операций.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke={axisColor} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={70} stroke={axisColor}
                    tickFormatter={(v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}т` : v)} />
                  <Tooltip formatter={(v) => formatMoney(v)} contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="cumulative" name="Накопленный баланс"
                    stroke={isDark ? '#6ea8fe' : '#4f7df0'} strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">Бюджеты на текущий месяц</h2>
            {budgets.length === 0 ? (
              <div className="empty">Лимиты пока не заданы. Установите их в разделе «Бюджеты».</div>
            ) : (
              <div className="budget-list">
                {budgets.map((b) => {
                  const ratio = Math.min(1, b.spent / b.limit_amount);
                  const over = b.spent > b.limit_amount;
                  return (
                    <div key={b.id} className="budget-row">
                      <div className="budget-info">
                        <span className="budget-name">
                          <CategoryIcon value={b.category_icon} size={15} color={b.category_color} />
                          {' '}{b.category_name}
                        </span>
                        <span className={'budget-nums' + (over ? ' neg' : '')}>
                          {formatMoney(b.spent)} / {formatMoney(b.limit_amount)}
                        </span>
                      </div>
                      <div className="progress">
                        <div
                          className={'progress-bar' + (over ? ' over' : ratio > 0.8 ? ' warn' : '')}
                          style={{ width: `${ratio * 100}%`, background: over ? undefined : b.category_color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
