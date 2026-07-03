import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { redis } from '../config/redis';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
}

declare global {
  namespace Express {
    interface Request { user?: AuthUser; }
  }
}

// ── Verify Access Token ───────────────────────────────────
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if token is blacklisted (after logout)
    const blacklisted = await redis.get(`blacklist:${token}`);
    if (blacklisted) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser & { iat: number };

    // Verify user still exists and is active
    const { rows } = await pool.query(
      'SELECT id, email, role, first_name, last_name, is_active FROM users WHERE id = $1',
      [decoded.id]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ error: 'User account not found or deactivated' });
    }

    req.user = {
      id: rows[0].id,
      email: rows[0].email,
      role: rows[0].role,
      firstName: rows[0].first_name,
      lastName: rows[0].last_name,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    if (err instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    next(err);
  }
};

// ── Optional Auth (does not fail if no token) ────────────
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.slice(7);
    if (!token) return next();
    const blacklisted = await redis.get(`blacklist:${token}`);
    if (blacklisted) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser;
    const { rows } = await pool.query('SELECT id, email, role, first_name, last_name FROM users WHERE id = $1 AND is_active = true', [decoded.id]);
    if (rows.length) {
      req.user = { id: rows[0].id, email: rows[0].email, role: rows[0].role, firstName: rows[0].first_name, lastName: rows[0].last_name };
    }
  } catch { /* silent */ }
  next();
};

// ── Role Guard Factory ───────────────────────────────────
const ROLE_HIERARCHY: Record<string, number> = {
  customer: 1, staff: 2, manager: 3, admin: 4, super_admin: 5,
};

export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
    const hasAccess = roles.some(r => userLevel >= (ROLE_HIERARCHY[r] || 99));
    if (!hasAccess) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

export const isAdmin = requireRole('admin', 'super_admin');
export const isManagerOrAbove = requireRole('manager', 'admin', 'super_admin');
export const isStaffOrAbove = requireRole('staff', 'manager', 'admin', 'super_admin');

// ── Own Resource Guard ───────────────────────────────────
// Ensures user can only access their own resources unless admin
export const ownOrAdmin = (paramName = 'userId') => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
    if (userLevel >= ROLE_HIERARCHY.admin) return next(); // admins bypass
    if (req.params[paramName] !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
};
