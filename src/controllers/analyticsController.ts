import { Request, Response } from 'express';
import { query } from '../../db/index';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Sales Today
    const salesTodayRes = await query(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM sales 
      WHERE DATE(created_at) = CURRENT_DATE
    `);
    
    // Sales and COGS this Month
    const monthRes = await query(`
      SELECT 
        COALESCE(SUM(total), 0) as total_sales,
        COALESCE(SUM(cogs_total), 0) as total_cogs
      FROM sales 
      WHERE EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
    `);

    // Expenses this Month
    const expMonthRes = await query(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
    `);
    
    // Low stock items count
    const lowStockRes = await query(`
      SELECT product_id, name, barcode, quantity, min_stock_level
      FROM products 
      WHERE quantity <= min_stock_level
      ORDER BY quantity ASC
    `);

    
    // Expiring products (within 2 months)
    const expiringRes = await query(`
      SELECT product_id, name, barcode, expiry_date, quantity
      FROM products
      WHERE expiry_date IS NOT NULL 
        AND expiry_date <= CURRENT_DATE + INTERVAL '2 months'
        AND quantity > 0
      ORDER BY expiry_date ASC
    `);

    res.json({
      salesToday: parseFloat(salesTodayRes.rows[0].total) || 0,
      salesMonth: parseFloat(monthRes.rows[0].total_sales) || 0,
      cogsMonth: parseFloat(monthRes.rows[0].total_cogs) || 0,
      expensesMonth: parseFloat(expMonthRes.rows[0].total) || 0,
      lowStockProducts: lowStockRes.rows,
      expiringProducts: expiringRes.rows
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};
