import { Router } from 'express';
import { addRequest } from '../controllers/requestsController';
import { authenticate, verifyRole } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, verifyRole(['Admin', 'Cashier']), addRequest);

export default router;
