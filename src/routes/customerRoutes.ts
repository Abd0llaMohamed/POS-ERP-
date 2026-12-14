import { Router } from 'express';
import { getCustomerByPhone } from '../controllers/customerController';
import { authenticate, verifyRole } from '../middleware/auth';

const router = Router();

router.get('/:phone', authenticate, verifyRole(['Admin', 'Cashier']), getCustomerByPhone);

export default router;
