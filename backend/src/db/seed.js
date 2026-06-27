import db from './database.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Зарплата', type: 'income', color: '#22c55e', icon: 'banknote' },
  { name: 'Подработка', type: 'income', color: '#10b981', icon: 'wrench' },
  { name: 'Подарки', type: 'income', color: '#84cc16', icon: 'gift' },
  { name: 'Продукты', type: 'expense', color: '#ef4444', icon: 'shopping-cart' },
  { name: 'Кафе и рестораны', type: 'expense', color: '#f97316', icon: 'utensils' },
  { name: 'Транспорт', type: 'expense', color: '#3b82f6', icon: 'bus' },
  { name: 'Жильё и ЖКХ', type: 'expense', color: '#8b5cf6', icon: 'home' },
  { name: 'Развлечения', type: 'expense', color: '#ec4899', icon: 'film' },
  { name: 'Здоровье', type: 'expense', color: '#06b6d4', icon: 'pill' },
  { name: 'Одежда', type: 'expense', color: '#f59e0b', icon: 'shirt' },
];

export function seedCategoriesForUser(userId) {
  const insert = db.prepare(
    'INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)'
  );
  const insertMany = db.transaction((cats) => {
    for (const c of cats) insert.run(userId, c.name, c.type, c.color, c.icon);
  });
  insertMany(DEFAULT_CATEGORIES);
}
