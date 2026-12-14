import { Router } from 'express';
import { createExpense } from '../controllers/expenseController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, authorize(['Cashier', 'Admin']), createExpense);

export default router;
