import { Request, Response } from 'express';
import { query } from '../../db/index';
import { logAudit } from '../middleware/auth';
import { recordLedgerTransaction } from '../services/inventoryService';

export const getProducts = async (req: Request, res: Response) => {
  try {
    const result = await query(
      `SELECT p.*, c.name as category_name, s.name as supplier_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.category_id 
       LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
       ORDER BY p.name ASC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Server error fetching products' });
  }
};

export const createProduct = async (req: Request, res: Response) => {
  try {
    const { barcode, name, category_id, supplier_id, cost_price, wholesale_price, retail_price, quantity, min_stock_level, expiry_date } = req.body;
    
    if (!barcode || !name || cost_price === undefined || wholesale_price === undefined || retail_price === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const initialQuantity = parseFloat(quantity) || 0;

    const result = await query(
      `INSERT INTO products (barcode, name, category_id, supplier_id, cost_price, wholesale_price, retail_price, quantity, min_stock_level, expiry_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [barcode, name, category_id || null, supplier_id || null, cost_price, wholesale_price, retail_price, initialQuantity, min_stock_level || 5, expiry_date || null]
    );

    const newProduct = result.rows[0];
    await logAudit(req.user?.userId, 'CREATE', 'products', newProduct.product_id, null, newProduct);

    // If initial quantity is greater than 0, log it in the inventory ledger
    if (initialQuantity > 0 && req.user?.userId) {
      await recordLedgerTransaction(
        newProduct.product_id,
        req.user.userId,
        'PURCHASE', // Or 'ADJUSTMENT' depending on business logic for initial stock
        0,
        initialQuantity,
        null,
        'Initial stock on product creation'
      );
    }

    res.status(201).json(newProduct);
  } catch (error: any) {
    console.error('Error creating product:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Barcode already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
};


export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { barcode, name, category_id, supplier_id, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date, quantity } = req.body;
    
    // User requested full edit capability including quantity.
    
    const oldProductResult = await query('SELECT * FROM products WHERE product_id = $1', [id]);
    if (oldProductResult.rowCount === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const result = await query(
      `UPDATE products 
       SET barcode = $1, name = $2, category_id = $3, supplier_id = $4, cost_price = $5, wholesale_price = $6, retail_price = $7, min_stock_level = $8, expiry_date = $9, quantity = COALESCE($11, quantity), updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $10 RETURNING *`,
      [barcode, name, category_id || null, supplier_id || null, cost_price, wholesale_price, retail_price, min_stock_level, expiry_date || null, id, quantity]
    );

    const updatedProduct = result.rows[0];
    await logAudit(req.user?.userId, 'UPDATE', 'products', id, oldProductResult.rows[0], updatedProduct);

    res.json(updatedProduct);
  } catch (error: any) {
    console.error('Error updating product:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Barcode already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const oldProductResult = await query('SELECT * FROM products WHERE product_id = $1', [id]);
    if (oldProductResult.rowCount === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Try deleting. May fail if foreign key constraints exist (e.g., product has sales)
    await query('DELETE FROM products WHERE product_id = $1', [id]);
    
    await logAudit(req.user?.userId, 'DELETE', 'products', id, oldProductResult.rows[0], null);

    res.json({ message: 'Product deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    if (error.code === '23503') { // Foreign key violation
      return res.status(400).json({ error: 'Cannot delete product. It has associated sales or ledger records. Consider archiving instead.' });
    }
    res.status(500).json({ error: 'Server error' });
  }
};
