import { Request, Response } from 'express';
import { query } from '../../db/index';

export const addRequest = async (req: Request, res: Response) => {
  try {
    const { product_name, quantity, notes } = req.body;
    const userId = req.user?.userId;

    if (!product_name) {
      return res.status(400).json({ error: 'اسم المنتج مطلوب' });
    }

    const result = await query(
      `INSERT INTO missing_requests (product_name, quantity, notes, requested_by) VALUES ($1, $2, $3, $4) RETURNING *`,
      [product_name, quantity || 1, notes || '', userId]
    );

    res.status(201).json({ message: 'تم حفظ طلب النواقص بنجاح' });
  } catch (error) {
    console.error('Error adding request:', error);
    res.status(500).json({ error: 'فشل حفظ الطلب' });
  }
};
