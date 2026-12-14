import { Request, Response } from 'express';
import { query } from '../../db/index';

export const createSale = async (req: Request, res: Response) => {
  try {
    const { items, payment_method, subtotal, discount, rounding, total, customer_id } = req.body;
    const cashier_id = req.user?.userId;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Start Transaction
    await query('BEGIN');

    // 1. Generate unique invoice number (e.g. INV-TIMESTAMP-RANDOM)
    const invoice_number = `INV-\${Date.now()}-\${Math.floor(Math.random() * 1000)}`;

    // 2. Insert into sales table
    // Required schema columns: invoice_number, cashier_id, customer_id, subtotal, discount, rounding, total, cogs_total, payment_method, status
    const saleResult = await query(
      `INSERT INTO sales (invoice_number, cashier_id, customer_id, subtotal, discount, rounding, total, payment_method, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Completed') RETURNING sale_id`,
      [invoice_number, cashier_id, customer_id, subtotal || 0, discount || 0, rounding || 0, total || 0, payment_method]
    );
    const saleId = saleResult.rows[0].sale_id;

    let cogs_total = 0;

    // 3. Process each item in the cart
    for (const item of items) {
      // Get current product state
      const prodRes = await query('SELECT quantity, cost_price FROM products WHERE product_id = $1', [item.product_id]);
      if (prodRes.rowCount === 0) {
        throw new Error(`Product \${item.product_id} not found`);
      }
      
      const currentQty = parseFloat(prodRes.rows[0].quantity);
      const cost_price = parseFloat(prodRes.rows[0].cost_price);
      const deduction = parseFloat(item.quantity);
      
      cogs_total += (deduction * cost_price);
      
      // 4. Insert sale_item
      await query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, cost_price)
         VALUES ($1, $2, $3, $4, $5)`,
        [saleId, item.product_id, deduction, item.unit_price, cost_price]
      );

      // 5. Deduct quantity from products table
      await query(
        `UPDATE products SET quantity = quantity - $1 WHERE product_id = $2`,
        [deduction, item.product_id]
      );

      // 6. Record deduction in inventory ledger
      await query(
        `INSERT INTO inventory_ledger 
         (product_id, user_id, transaction_type, quantity_before, quantity_change, quantity_after, reference_id, notes) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [item.product_id, cashier_id, 'SALE', currentQty, -deduction, currentQty - deduction, saleId, `Sale transaction \${saleId}`]
      );
    }

    // 7. Update COGS total on sale
    await query(`UPDATE sales SET cogs_total = $1 WHERE sale_id = $2`, [cogs_total, saleId]);

    // Commit Transaction
    await query('COMMIT');
    res.status(201).json({ message: 'Sale completed successfully', sale_id: saleId });

  } catch (error: any) {
    // Rollback on error
    await query('ROLLBACK');
    console.error('Checkout error:', error);
    res.status(500).json({ error: error.message || 'Server error during checkout' });
  }
};
