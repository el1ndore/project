import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_SECRET = 'change_me_to_a_long_random_secret_string';

export const NODE_ENV = process.env.NODE_ENV || 'development';
export const PORT = process.env.PORT || 4000;
export const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN;

export function assertSecret() {
  const weak = !process.env.JWT_SECRET || process.env.JWT_SECRET === DEFAULT_SECRET;
  if (!weak) return;
  if (NODE_ENV === 'production') {
    console.error(
      'Ошибка: JWT_SECRET не задан или используется значение по умолчанию. ' +
        'Укажите длинную случайную строку в .env перед запуском в продакшене.'
    );
    process.exit(1);
  }
  console.warn(
    '⚠️  JWT_SECRET не задан или используется значение по умолчанию — допустимо только для разработки.'
  );
}
