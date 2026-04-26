import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/auth';

type TokenPayload = {
  userId: string;
  email: string;
  subscriptionTier: string;
};

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    subscriptionTier: string;
  };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as Partial<TokenPayload>;
    if (!decoded.userId || !decoded.email || !decoded.subscriptionTier) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token payload' });
    }
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      subscriptionTier: decoded.subscriptionTier,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Token expired or invalid' });
  }
};
