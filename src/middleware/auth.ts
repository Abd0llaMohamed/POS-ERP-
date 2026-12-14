import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: 'Admin' | 'Cashier' | 'Viewer';
      };
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_development';

/**
 * Middleware to verify JWT token
 */
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'Access Denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token.' });
  }
};

/**
 * Middleware for Role-Based Access Control
 * @param roles Array of allowed roles
 */
export const authorize = (roles: ('Admin' | 'Cashier' | 'Viewer')[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Forbidden. You do not have permission to perform this action.' 
      });
    }
    next();
  };
};

/**
 * Reusable Audit Logger for sensitive actions
 */
import { query } from '../../db';

export const verifyRole = authorize;

export const logAudit = async (
  userId: string | undefined,
  action: string, 
  entityType: string, 
  entityId: string | null = null,
  oldValue: any = null,
  newValue: any = null
) => {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        userId || null, 
        action, 
        entityType, 
        entityId, 
        oldValue ? JSON.stringify(oldValue) : null, 
        newValue ? JSON.stringify(newValue) : null
      ]
    );
  } catch (err) {
    console.error('Audit Log Failed:', err);
    // Don't throw, we don't want to crash the main request if audit fails (usually), 
    // but in a strict banking system we might. For POS, logging failure should be monitored.
  }
};
