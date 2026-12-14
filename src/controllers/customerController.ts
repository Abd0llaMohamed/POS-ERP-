import { Request, Response } from 'express';
import { query } from '../../db/index';

export const getCustomerByPhone = async (req: Request, res: Response) => {
  try {
    const { phone } = req.params;
    const result = await query('SELECT * FROM customers WHERE phone = $1', [phone]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
};

export const createWholesaleRequest = async (req: Request, res: Response) => {
  try {
    const { phone, name } = req.body;
    const cashierId = req.user?.userId;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Check if there is already a pending request for this phone
    const existing = await query('SELECT id FROM wholesale_requests WHERE phone = $1 AND status = $2', [phone, 'Pending']);
    if (existing.rowCount > 0) {
      return res.status(400).json({ error: 'يوجد طلب معلق بالفعل لهذا الرقم.' });
    }

    await query(
      `INSERT INTO wholesale_requests (cashier_id, phone, name, status) VALUES ($1, $2, $3, 'Pending')`,
      [cashierId, phone, name || null]
    );

    res.status(201).json({ message: 'Request submitted successfully' });
  } catch (error) {
    console.error('Error creating wholesale request:', error);
    res.status(500).json({ error: 'Failed to submit request' });
  }
};

export const getWholesaleRequests = async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT wr.*, u.email as cashier_email 
      FROM wholesale_requests wr
      JOIN users u ON wr.cashier_id = u.user_id
      ORDER BY wr.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching wholesale requests:', error);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
};

export const approveWholesaleRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    await query('BEGIN');
    
    const reqRes = await query('SELECT * FROM wholesale_requests WHERE id = $1 AND status = $2', [id, 'Pending']);
    if (reqRes.rowCount === 0) {
      await query('ROLLBACK');
      return res.status(404).json({ error: 'Request not found or already processed' });
    }
    const request = reqRes.rows[0];

    // Check if customer exists
    const custRes = await query('SELECT customer_id FROM customers WHERE phone = $1', [request.phone]);
    
    if (custRes.rowCount > 0) {
      // Update existing customer
      await query("UPDATE customers SET type = 'Wholesale' WHERE phone = $1", [request.phone]);
    } else {
      // Create new customer
      await query(
        "INSERT INTO customers (name, phone, type) VALUES ($1, $2, 'Wholesale')",
        [request.name || 'عميل جملة جديد', request.phone]
      );
    }

    // Update request status
    await query("UPDATE wholesale_requests SET status = 'Approved' WHERE id = $1", [id]);

    await query('COMMIT');
    res.json({ message: 'Request approved successfully' });
  } catch (error) {
    await query('ROLLBACK');
    console.error('Error approving wholesale request:', error);
    res.status(500).json({ error: 'Failed to approve request' });
  }
};

export const rejectWholesaleRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await query("UPDATE wholesale_requests SET status = 'Rejected' WHERE id = $1", [id]);
    res.json({ message: 'Request rejected successfully' });
  } catch (error) {
    console.error('Error rejecting wholesale request:', error);
    res.status(500).json({ error: 'Failed to reject request' });
  }
};
