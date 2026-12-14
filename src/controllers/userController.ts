import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { query } from '../../db/index';

export const getUsers = async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT user_id, email, role, is_active, created_at 
      FROM users 
      ORDER BY created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    const existing = await query('SELECT user_id FROM users WHERE email = $1', [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(400).json({ error: 'البريد الإلكتروني مسجل بالفعل' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const result = await query(
      `INSERT INTO users (email, password_hash, role, is_active) 
       VALUES ($1, $2, $3, true) RETURNING user_id, email, role, is_active, created_at`,
      [email, password_hash, role]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
};

export const toggleUserStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    
    // Prevent deactivating oneself
    if (id === req.user?.userId && !is_active) {
      return res.status(400).json({ error: 'لا يمكنك إيقاف حسابك الخاص' });
    }

    await query('UPDATE users SET is_active = $1 WHERE user_id = $2', [is_active, id]);
    res.json({ message: 'User status updated' });
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
};
