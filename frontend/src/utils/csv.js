function cell(value) {
  const s = value == null ? '' : String(value);
  if (/[";\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

const TYPE_LABEL = { income: 'Доход', expense: 'Расход' };

export function exportTransactionsCSV(items, filename) {
  const header = ['Дата', 'Тип', 'Категория', 'Комментарий', 'Сумма'];

  const rows = items.map((t) => [
    t.date,
    TYPE_LABEL[t.type] || t.type,
    t.category_name || 'Без категории',
    t.note || '',
    Number(t.amount).toFixed(2).replace('.', ','),
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map(cell).join(';'))
    .join('\r\n');

  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `operations_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
