import {
  Wallet, ShoppingCart, Utensils, Bus, Home, Film, Pill, Shirt,
  Briefcase, Gift, BookOpen, Plane, Dog, Gamepad2, Banknote, Landmark,
  Car, Coffee, Heart, Smartphone, Zap, GraduationCap, Dumbbell, Baby,
  PiggyBank, TrendingUp, Wrench, Tag, CircleHelp,
} from 'lucide-react';

export const CATEGORY_ICONS = [
  { key: 'wallet', label: 'Кошелёк', Comp: Wallet },
  { key: 'shopping-cart', label: 'Покупки', Comp: ShoppingCart },
  { key: 'utensils', label: 'Еда', Comp: Utensils },
  { key: 'coffee', label: 'Кафе', Comp: Coffee },
  { key: 'bus', label: 'Транспорт', Comp: Bus },
  { key: 'car', label: 'Авто', Comp: Car },
  { key: 'home', label: 'Дом', Comp: Home },
  { key: 'zap', label: 'Коммуналка', Comp: Zap },
  { key: 'film', label: 'Развлечения', Comp: Film },
  { key: 'gamepad', label: 'Игры', Comp: Gamepad2 },
  { key: 'pill', label: 'Здоровье', Comp: Pill },
  { key: 'dumbbell', label: 'Спорт', Comp: Dumbbell },
  { key: 'shirt', label: 'Одежда', Comp: Shirt },
  { key: 'briefcase', label: 'Работа', Comp: Briefcase },
  { key: 'gift', label: 'Подарки', Comp: Gift },
  { key: 'book', label: 'Образование', Comp: BookOpen },
  { key: 'graduation', label: 'Учёба', Comp: GraduationCap },
  { key: 'plane', label: 'Путешествия', Comp: Plane },
  { key: 'dog', label: 'Питомцы', Comp: Dog },
  { key: 'baby', label: 'Дети', Comp: Baby },
  { key: 'smartphone', label: 'Связь', Comp: Smartphone },
  { key: 'wrench', label: 'Услуги', Comp: Wrench },
  { key: 'heart', label: 'Прочее', Comp: Heart },
  { key: 'banknote', label: 'Зарплата', Comp: Banknote },
  { key: 'landmark', label: 'Банк', Comp: Landmark },
  { key: 'piggy-bank', label: 'Накопления', Comp: PiggyBank },
  { key: 'trending-up', label: 'Доход', Comp: TrendingUp },
];

const BY_KEY = Object.fromEntries(CATEGORY_ICONS.map((i) => [i.key, i.Comp]));

const EMOJI_TO_KEY = {
  '💸': 'wallet', '🛒': 'shopping-cart', '🍽️': 'utensils', '☕': 'coffee',
  '🚌': 'bus', '🚗': 'car', '🏠': 'home', '⚡': 'zap', '🎬': 'film',
  '🎮': 'gamepad', '💊': 'pill', '🏋️': 'dumbbell', '👕': 'shirt',
  '💼': 'briefcase', '🎁': 'gift', '📚': 'book', '🎓': 'graduation',
  '✈️': 'plane', '🐶': 'dog', '🍼': 'baby', '📱': 'smartphone',
  '🧰': 'wrench', '❤️': 'heart', '💰': 'banknote', '🏦': 'landmark',
  '🐷': 'piggy-bank', '📈': 'trending-up',
};

export function resolveIconKey(value) {
  if (!value) return 'tag';
  if (BY_KEY[value]) return value;
  if (EMOJI_TO_KEY[value]) return EMOJI_TO_KEY[value];
  return 'tag';
}

export default function CategoryIcon({ value, size = 18, color, strokeWidth = 2, className }) {
  const key = resolveIconKey(value);
  const Comp = BY_KEY[key] || (key === 'tag' ? Tag : CircleHelp);
  return <Comp size={size} color={color} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
