import { Request, Response } from 'express';
import { query } from '../../db/index';

export const startShift = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    
    // Check for an existing open shift
    const existing = await query('SELECT shift_id FROM shifts WHERE cashier_id = $1 AND end_time IS NULL', [userId]);
    if (existing.rowCount > 0) {
      return res.status(200).json({ message: 'Shift already open', shift_id: existing.rows[0].shift_id });
    }

    // Start a new shift (assuming 0 starting cash for simplicity, can be expanded later)
    const result = await query(
      `INSERT INTO shifts (cashier_id, start_time, starting_cash) VALUES ($1, NOW(), 0) RETURNING shift_id`,
      [userId]
    );

    res.status(201).json({ message: 'Shift started', shift_id: result.rows[0].shift_id });
  } catch (error: any) {
    console.error('Error starting shift:', error);
    res.status(500).json({ error: 'Failed to start shift' });
  }
};

export const endShift = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { actual_cash } = req.body;

    if (actual_cash === undefined) {
      return res.status(400).json({ error: 'Actual cash amount is required' });
    }

    // 1. Get the open shift
    const shiftRes = await query('SELECT shift_id, start_time FROM shifts WHERE cashier_id = $1 AND end_time IS NULL ORDER BY start_time DESC LIMIT 1', [userId]);
    
    if (shiftRes.rowCount === 0) {
      return res.status(400).json({ error: 'No open shift found to close' });
    }

    const shiftId = shiftRes.rows[0].shift_id;
    const startTime = shiftRes.rows[0].start_time;

    // 2. Calculate Expected Cash (Sales - Expenses)
    // Get Cash Sales during this shift
    const salesRes = await query(
      `SELECT COALESCE(SUM(total_amount), 0) as total_sales 
       FROM sales 
       WHERE cashier_id = $1 AND created_at >= $2 AND payment_method = 'Cash'`,
      [userId, startTime]
    );
    const totalCashSales = parseFloat(salesRes.rows[0].total_sales) || 0;

    // Get Expenses during this shift
    const expRes = await query(
      `SELECT COALESCE(SUM(amount), 0) as total_expenses 
       FROM expenses 
       WHERE cashier_id = $1 AND expense_date >= $2`,
      [userId, startTime]
    );
    const totalExpenses = parseFloat(expRes.rows[0].total_expenses) || 0;

    const startingCash = 0; // Assuming 0 for now
    const expectedCash = startingCash + totalCashSales - totalExpenses;
    const shortage = parseFloat(actual_cash) - expectedCash;

    // 3. Close the shift
    await query(
      `UPDATE shifts 
       SET end_time = NOW(), expected_cash = $1, actual_cash = $2, shortage = $3 
       WHERE shift_id = $4`,
      [expectedCash, actual_cash, shortage, shiftId]
    );

    res.json({ message: 'Shift closed successfully', expectedCash, actual_cash, shortage });
  } catch (error: any) {
    console.error('Error closing shift:', error);
    res.status(500).json({ error: 'Failed to close shift' });
  }
};

export const getShifts = async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT s.*, u.email as user_email, COALESCE((SELECT SUM(amount) FROM expenses e WHERE e.cashier_id = s.cashier_id AND e.expense_date >= s.start_time AND (s.end_time IS NULL OR e.expense_date <= s.end_time)), 0) as total_expenses 
      FROM shifts s 
      JOIN users u ON s.cashier_id = u.user_id 
      ORDER BY s.start_time DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch shifts' });
  }
};

export const getShiftDetails = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Get shift basic info
    const shiftRes = await query('SELECT start_time, end_time, cashier_id FROM shifts WHERE shift_id = $1', [id]);
    if (shiftRes.rowCount === 0) {
      return res.status(404).json({ error: 'Shift not found' });
    }
    
    const { start_time, end_time, cashier_id } = shiftRes.rows[0];
    
    // Get sales during this shift
    let salesQuery = `SELECT sale_id, invoice_number, total, payment_method, created_at FROM sales WHERE cashier_id = $1 AND created_at >= $2`;
    let queryParams: any[] = [cashier_id, start_time];
    if (end_time) {
      salesQuery += ` AND created_at <= $3`;
      queryParams.push(end_time);
    }
    salesQuery += ` ORDER BY created_at DESC`;
    const salesRes = await query(salesQuery, queryParams);
    
    // Get expenses during this shift
    let expensesQuery = `SELECT expense_id, description, amount, expense_date FROM expenses WHERE cashier_id = $1 AND expense_date >= $2`;
    let expParams: any[] = [cashier_id, start_time];
    if (end_time) {
      expensesQuery += ` AND expense_date <= $3`;
      expParams.push(end_time);
    }
    expensesQuery += ` ORDER BY expense_date DESC`;
    const expensesRes = await query(expensesQuery, expParams);
    
    res.json({
      sales: salesRes.rows,
      expenses: expensesRes.rows
    });
  } catch (error) {
    console.error('Error fetching shift details:', error);
    res.status(500).json({ error: 'Failed to fetch shift details' });
  }
};
