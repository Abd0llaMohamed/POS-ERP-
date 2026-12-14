import { Router } from 'express';
import { createSale } from '../controllers/salesController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Both Admins and Cashiers can create sales
router.post('/', authenticate, authorize(['Admin', 'Cashier']), createSale);

export default router;
