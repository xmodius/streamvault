import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../database';
import { User } from '../entities/User';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-change-this';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'refresh-secret-change-this';

const signToken = (user: User) =>
  jwt.sign(
    { userId: String(user.id), email: user.email, subscriptionTier: user.subscriptionTier || 'free' },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

const userPayload = (user: User) => ({
  id: String(user.id),
  email: user.email,
  displayName: user.displayName || user.email.split('@')[0],
  avatarUrl: user.avatarUrl || null,
  subscriptionTier: (user.subscriptionTier || 'free') as 'free' | 'basic' | 'standard' | 'premium',
  isActive: user.isActive ?? true,
  createdAt: user.createdAt?.toISOString() ?? new Date().toISOString(),
});

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userRepo = AppDataSource.getRepository(User);
    const existing = await userRepo.findOne({ where: { email } });
    if (existing) return res.status(400).json({ error: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const user = userRepo.create({
      email,
      password: hashed,
      displayName: displayName?.trim() || email.split('@')[0],
    });
    await userRepo.save(user);

    const token = signToken(user);
    const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
    user.refreshToken = refreshToken;
    await userRepo.save(user);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
    });

    res.json({ token, user: userPayload(user) });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user);
    const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
    user.refreshToken = refreshToken;
    await userRepo.save(user);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
    });

    res.json({ token, user: userPayload(user) });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get current user — session restore on page refresh
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token' });
    }

    const token = authHeader.split(' ')[1];
    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }

    const userId = decoded.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized: Bad token payload' });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(userPayload(user));
  } catch (err: any) {
    console.error('Auth /me error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        if (decoded?.userId) {
          const userRepo = AppDataSource.getRepository(User);
          await userRepo.update({ id: decoded.userId }, { refreshToken: '' });
        }
      } catch {
        // Token already invalid — ignore
      }
    }
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

export default router;
