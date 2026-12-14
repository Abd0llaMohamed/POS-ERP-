sed -i 's/SELECT s.\*, u.email as user_email/SELECT s.*, u.email as user_email, COALESCE((SELECT SUM(amount) FROM expenses e WHERE e.cashier_id = s.cashier_id AND e.expense_date >= s.start_time AND (s.end_time IS NULL OR e.expense_date <= s.end_time)), 0) as total_expenses/g' src/controllers/shiftController.ts
cat << 'INNER_EOF' >> src/controllers/shiftController.ts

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
INNER_EOF
bash update_shifts.sh
