import { Request, Response } from 'express';
import { query } from '../../db/index';

export const createExpense = async (req: Request, res: Response) => {
  try {
    const { amount, description } = req.body;
    const userId = req.user?.userId;

    if (!amount || !description) {
      return res.status(400).json({ error: 'Amount and description are required' });
    }

    const result = await query(
      `INSERT INTO expenses (user_id, amount, description) VALUES ($1, $2, $3) RETURNING *`,
      [userId, amount, description]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ error: 'Failed to record expense' });
  }
};
