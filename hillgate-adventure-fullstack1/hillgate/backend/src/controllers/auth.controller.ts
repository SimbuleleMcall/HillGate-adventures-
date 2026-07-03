import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../config/database';
import { redis } from '../config/redis';
import { emailService } from '../services/email.service';
import { auditLog } from '../services/audit.service';
import { RegisterDto, LoginDto } from '../dto/schemas';

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');
import { SignOptions } from 'jsonwebtoken';

const ACCESS_EXPIRES  = (process.env.JWT_EXPIRES_IN || '15m') as SignOptions['expiresIn'];
const REFRESH_EXPIRES = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'];
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function generateTokens(userId: string, email: string, role: string) {
  const payload = { id: userId, email, role };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: ACCESS_EXPIRES });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, { expiresIn: REFRESH_EXPIRES });
  return { accessToken, refreshToken };
}

// ── REGISTER ─────────────────────────────────────────────
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { firstName, lastName, email, phone, password } = req.body as RegisterDto;

    // Check duplicate
    const { rows: exists } = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists.length) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Email verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const verifyTokenHash = crypto.createHash('sha256').update(verifyToken).digest('hex');

    const { rows } = await pool.query(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash, email_verify_token)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, role, first_name, last_name`,
      [firstName.trim(), lastName.trim(), email.toLowerCase().trim(), phone?.trim(), passwordHash, verifyTokenHash]
    );

    const user = rows[0];

    // Send verification email (non-blocking)
    emailService.sendVerificationEmail(email, firstName, verifyToken).catch(() => {});

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user.id, user.email, user.role);

    // Store refresh token hash in DB
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await pool.query('UPDATE users SET refresh_token_hash = $1 WHERE id = $2', [refreshHash, user.id]);

    // Set refresh token as httpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_COOKIE_MAX_AGE,
      path: '/api/v1/auth/refresh',
    });

    await auditLog(user.id, 'auth.register', 'user', user.id, null, { email: user.email }, req);

    // Send welcome notification
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, body) VALUES ($1, 'system', $2, $3)`,
      [user.id, 'Welcome to Hill Gate Adventure!', 'Your account is ready. Start exploring activities and book your first adventure!']
    );

    res.status(201).json({
      message: 'Account created successfully. Please verify your email.',
      accessToken,
      user: { id: user.id, email: user.email, role: user.role, firstName: user.first_name, lastName: user.last_name },
    });
  } catch (err) { next(err); }
}

// ── LOGIN ────────────────────────────────────────────────
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body as LoginDto;

    const { rows } = await pool.query(
      'SELECT id, email, password_hash, role, first_name, last_name, is_active, email_verified FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (!rows.length) {
      // Timing-safe: still hash a dummy value to prevent timing attacks
      await bcrypt.hash('dummy_timing_safe_string', BCRYPT_ROUNDS);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    if (!user.is_active) {
      return res.status(401).json({ error: 'Your account has been deactivated. Please contact support.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      await auditLog(null, 'auth.login.failed', 'user', user.id, null, { email }, req);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = generateTokens(user.id, user.email, user.role);
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    await pool.query(
      'UPDATE users SET refresh_token_hash = $1, last_login = NOW() WHERE id = $2',
      [refreshHash, user.id]
    );

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_COOKIE_MAX_AGE,
      path: '/api/v1/auth/refresh',
    });

    await auditLog(user.id, 'auth.login', 'user', user.id, null, { email }, req);

    res.json({
      accessToken,
      user: { id: user.id, email: user.email, role: user.role, firstName: user.first_name, lastName: user.last_name, emailVerified: user.email_verified },
    });
  } catch (err) { next(err); }
}

// ── REFRESH TOKEN ────────────────────────────────────────
export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ error: 'Refresh token not found' });

    let decoded: any;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET!);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Verify stored hash matches
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { rows } = await pool.query(
      'SELECT id, email, role, first_name, last_name, is_active, refresh_token_hash FROM users WHERE id = $1',
      [decoded.id]
    );

    if (!rows.length || !rows[0].is_active || rows[0].refresh_token_hash !== tokenHash) {
      res.clearCookie('refreshToken');
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const user = rows[0];
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user.id, user.email, user.role);
    const newHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');

    await pool.query('UPDATE users SET refresh_token_hash = $1 WHERE id = $2', [newHash, user.id]);

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_COOKIE_MAX_AGE,
      path: '/api/v1/auth/refresh',
    });

    res.json({ accessToken, user: { id: user.id, email: user.email, role: user.role, firstName: user.first_name, lastName: user.last_name } });
  } catch (err) { next(err); }
}

// ── LOGOUT ───────────────────────────────────────────────
export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.slice(7);
    if (token) {
      // Blacklist the access token for its remaining TTL
      const decoded = jwt.decode(token) as any;
      if (decoded?.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) await redis.setex(`blacklist:${token}`, ttl, '1');
      }
    }
    // Clear refresh token
    if (req.user) {
      await pool.query('UPDATE users SET refresh_token_hash = NULL WHERE id = $1', [req.user.id]);
    }
    res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
    res.json({ message: 'Logged out successfully' });
  } catch (err) { next(err); }
}

// ── FORGOT PASSWORD ──────────────────────────────────────
export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    const { rows } = await pool.query('SELECT id, first_name FROM users WHERE email = $1', [email.toLowerCase()]);

    // Always return success to prevent user enumeration
    if (rows.length) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await pool.query(
        'UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3',
        [tokenHash, expires, rows[0].id]
      );
      await emailService.sendPasswordResetEmail(email, rows[0].first_name, token);
    }

    res.json({ message: 'If an account exists with that email, a reset link has been sent.' });
  } catch (err) { next(err); }
}

// ── RESET PASSWORD ───────────────────────────────────────
export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, password } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const { rows } = await pool.query(
      'SELECT id FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()',
      [tokenHash]
    );
    if (!rows.length) return res.status(400).json({ error: 'Invalid or expired reset token' });

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await pool.query(
      'UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL, refresh_token_hash = NULL WHERE id = $2',
      [passwordHash, rows[0].id]
    );

    res.json({ message: 'Password updated successfully. Please log in.' });
  } catch (err) { next(err); }
}

// ── VERIFY EMAIL ─────────────────────────────────────────
export async function verifyEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const { rows } = await pool.query(
      'UPDATE users SET email_verified = TRUE, email_verify_token = NULL WHERE email_verify_token = $1 RETURNING id',
      [tokenHash]
    );
    if (!rows.length) return res.status(400).json({ error: 'Invalid verification token' });

    res.json({ message: 'Email verified successfully!' });
  } catch (err) { next(err); }
}

// ── GET PROFILE ──────────────────────────────────────────
export async function getProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role,
              u.email_verified, u.loyalty_points, u.avatar_url, u.created_at,
              s.job_title, s.department
       FROM users u LEFT JOIN staff s ON s.user_id = u.id
       WHERE u.id = $1`,
      [req.user!.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
}

// ── CHANGE PASSWORD (authenticated) ─────────────────────
export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body;
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);
    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) return res.status(400).json({ error: 'Current password is incorrect' });

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user!.id]);
    await auditLog(req.user!.id, 'auth.password_change', 'user', req.user!.id, null, null, req);
    res.json({ message: 'Password updated successfully' });
  } catch (err) { next(err); }
}
