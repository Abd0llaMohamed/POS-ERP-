import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../../db/index';
import { logAudit } from '../middleware/auth';

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان' });
    }

    const result = await query('SELECT user_id, email, password_hash, role, is_active FROM users WHERE email = $1', [email]);
    
    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
       return res.status(403).json({ error: 'هذا الحساب موقوف' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    
    if (!isMatch) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }

    // Generate JWT Token
    const token = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret_for_development',
      { expiresIn: '12h' }
    );

    // Record Audit Log (we await this non-critical step, or we can fire and forget)
    await logAudit(user.user_id, 'LOGIN', 'users', user.user_id);

    // Auto-start a shift if none is open
    const existingShift = await query('SELECT shift_id FROM shifts WHERE cashier_id = $1 AND end_time IS NULL', [user.user_id]);
    if (existingShift.rowCount === 0) {
      await query(
        `INSERT INTO shifts (cashier_id, start_time, starting_cash) VALUES ($1, NOW(), 0)`,
        [user.user_id]
      );
    }

    res.json({
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: user.user_id,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'حدث خطأ في الخادم' });
  }
};

