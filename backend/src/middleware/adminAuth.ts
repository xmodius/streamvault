import { Response, NextFunction } from 'express';
import { AuthRequest, requireAuth } from './auth';
import { db } from '../db';

/**
 * Middleware that extends requireAuth to also verify the user has is_admin = true.
 * Usage: router.use(requireAdmin);
 */
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  // First, run the standard JWT auth check
  requireAuth(req, res, async () => {
    try {
      if (!req.user?.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const result = await db.query(
        "SELECT role FROM users WHERE id = $1 AND is_active = true",
        [req.user.userId]
      );

      if (!result.rowCount || result.rows[0].role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }

      next();
    } catch (err) {
      console.error('[AdminAuth] Error checking admin status:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  });
};
