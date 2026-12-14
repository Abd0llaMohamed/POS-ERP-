import { Request, Response } from 'express';
import { query } from '../../db/index';

// Suppliers
export const getSuppliers = async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT * FROM suppliers ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch suppliers' });
  }
};

export const createSupplier = async (req: Request, res: Response) => {
  try {
    const { name, phone, company } = req.body;
    
    // Check if supplier exists by name
    const existing = await query('SELECT * FROM suppliers WHERE name = $1', [name]);
    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(400).json({ error: 'يوجد مورد مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }

    const result = await query(
      'INSERT INTO suppliers (name, phone, company) VALUES ($1, $2, $3) RETURNING *',
      [name, phone, company]
    );
    res.json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
       return res.status(400).json({ error: 'يوجد مورد مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }
    res.status(500).json({ error: 'Failed to create supplier' });
  }
};

export const updateSupplier = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, phone, company } = req.body;
    
    // Check if name is taken by ANOTHER supplier
    const existing = await query('SELECT * FROM suppliers WHERE name = $1 AND supplier_id != $2', [name, id]);
    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(400).json({ error: 'يوجد مورد آخر مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }

    const result = await query(
      'UPDATE suppliers SET name = $1, phone = $2, company = $3 WHERE supplier_id = $4 RETURNING *',
      [name, phone, company, id]
    );
    
    if (result.rowCount === 0) {
       return res.status(404).json({ error: 'Supplier not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
       return res.status(400).json({ error: 'يوجد مورد آخر مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }
    res.status(500).json({ error: 'Failed to update supplier' });
  }
};

// Purchase Orders
export const getPurchaseOrders = async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT po.*, s.name as supplier_name, u.email as created_by_email 
      FROM purchase_orders po
      JOIN suppliers s ON po.supplier_id = s.supplier_id
      JOIN users u ON po.created_by = u.user_id
      ORDER BY po.created_at DESC
    `);
    
    const itemsRes = await query(`
      SELECT poi.*, p.name as product_name, p.barcode 
      FROM purchase_order_items poi
      JOIN products p ON poi.product_id = p.product_id
    `);

    // Group items by PO
    const pos = result.rows.map(po => ({
      ...po,
      items: itemsRes.rows.filter(item => item.po_id === po.po_id)
    }));

    res.json(pos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch purchase orders' });
  }
};

export const createPurchaseOrder = async (req: Request, res: Response) => {
  try {
    const { supplier_id, expected_cost, items, notes } = req.body;
    const userId = req.user?.userId;

    await query('BEGIN');
    
    const poRes = await query(
      `INSERT INTO purchase_orders (supplier_id, created_by, expected_cost, notes, status) 
       VALUES ($1, $2, $3, $4, 'Pending') RETURNING po_id`,
      [supplier_id, userId, expected_cost || 0, notes]
    );
    
    const poId = poRes.rows[0].po_id;

    for (const item of items) {
      await query(
        `INSERT INTO purchase_order_items (po_id, product_id, ordered_quantity, unit_cost) 
         VALUES ($1, $2, $3, $4)`,
        [poId, item.product_id, item.ordered_quantity, item.unit_cost]
      );
    }

    await query('COMMIT');
    res.json({ message: 'Purchase order created successfully', po_id: poId });
  } catch (error) {
    await query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Failed to create PO' });
  }
};

export const receivePurchaseOrder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { items } = req.body; // Array of { po_item_id, received_quantity }
    const userId = req.user?.userId;

    await query('BEGIN');

    // Update PO status
    await query(`UPDATE purchase_orders SET status = 'Received', received_at = NOW() WHERE po_id = $1`, [id]);

    for (const item of items) {
      // Update PO Item
      await query(
        `UPDATE purchase_order_items SET received_quantity = $1 WHERE po_item_id = $2`,
        [item.received_quantity, item.po_item_id]
      );

      if (item.received_quantity > 0) {
        // Get product details
        const prodRes = await query(`
          SELECT p.product_id, p.quantity, poi.unit_cost 
          FROM purchase_order_items poi
          JOIN products p ON poi.product_id = p.product_id
          WHERE poi.po_item_id = $1
        `, [item.po_item_id]);

        if (prodRes.rowCount > 0) {
          const { product_id, quantity, unit_cost } = prodRes.rows[0];
          const newQty = parseFloat(quantity) + parseFloat(item.received_quantity);

          // Update Product Qty
          await query(`UPDATE products SET quantity = $1 WHERE product_id = $2`, [newQty, product_id]);

          // Inventory Ledger
          await query(`
            INSERT INTO inventory_ledger 
            (product_id, user_id, transaction_type, quantity_before, quantity_change, quantity_after, reference_id, notes)
            VALUES ($1, $2, 'PURCHASE', $3, $4, $5, $6, $7)
          `, [product_id, userId, quantity, item.received_quantity, newQty, id, `PO Received`]);
        }
      }
    }

    await query('COMMIT');
    res.json({ message: 'PO Received successfully' });
  } catch (error) {
    await query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Failed to receive PO' });
  }
};
