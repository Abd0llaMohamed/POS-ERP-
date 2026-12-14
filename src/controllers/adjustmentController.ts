import { Request, Response } from 'express';
import { query } from '../../db/index';

export const getAdjustments = async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT * FROM adjustments ORDER BY created_at DESC');
    // For mock, join with products
    const adjustments = result.rows;
    const productsResult = await query('SELECT * FROM products');
    const products = productsResult.rows;
    
    const enriched = adjustments.map((adj: any) => {
       const p = products.find((prod: any) => prod.product_id === adj.product_id);
       return { ...adj, product_name: p?.name || 'Unknown', cost_price: p?.cost_price || 0 };
    });
    
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch adjustments' });
  }
};

export const createAdjustment = async (req: Request, res: Response) => {
  try {
    const { product_id, quantity, store, reason } = req.body;
    const userId = req.user?.userId;
    
    if (!product_id || !quantity || !store || !reason) {
      return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
    }
    
    const result = await query(
      'INSERT INTO adjustments (product_id, quantity, store, reason, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [product_id, quantity, store, reason, userId]
    );
    
    res.status(201).json({ message: 'تم إرسال طلب التسوية للمدير بنجاح', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create adjustment' });
  }
};

export const approveAdjustment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const adjResult = await query('SELECT * FROM adjustments WHERE id = $1', [id]);
    if (adjResult.rowCount === 0) return res.status(404).json({ error: 'Adjustment not found' });
    
    const adj = adjResult.rows[0];
    if (adj.status !== 'Pending') {
      return res.status(400).json({ error: 'تمت معالجة هذا الطلب مسبقاً' });
    }
    
    // Deduct stock
    const pResult = await query('SELECT * FROM products WHERE product_id = $1', [adj.product_id]);
    const product = pResult.rows[0];
    if (product.quantity < adj.quantity) {
       return res.status(400).json({ error: 'الكمية في المخزن أقل من الكمية التالفة' });
    }
    
    await query('UPDATE products SET quantity = quantity - $1 WHERE product_id = $2', [adj.quantity, adj.product_id]);
    
    // Create expense entry based on cost_price
    const totalLoss = product.cost_price * adj.quantity;
    await query(
      'INSERT INTO expenses (category, amount, description, recorded_by) VALUES ($1, $2, $3, $4)',
      ['خسائر هالك وتوالف', totalLoss, `إعدام مخزون: ${adj.reason} - ${product.name} (${adj.quantity})`, req.user?.userId]
    );
    
    // Update status
    await query('UPDATE adjustments SET status = $1 WHERE id = $2', ['Approved', id]);
    
    res.json({ message: 'تم الاعتماد وخصم المخزون بنجاح' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve adjustment' });
  }
};

export const rejectAdjustment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await query('UPDATE adjustments SET status = $1 WHERE id = $2', ['Rejected', id]);
    res.json({ message: 'تم رفض طلب التسوية' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject adjustment' });
  }
};
