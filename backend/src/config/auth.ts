const DEFAULT_SECRET = 'dev-secret-change-in-production';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET is required in production');
}

export const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_SECRET;
