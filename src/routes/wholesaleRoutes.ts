import { Router } from 'express';
import { createWholesaleRequest, getWholesaleRequests, approveWholesaleRequest, rejectWholesaleRequest } from '../controllers/customerController';
import { authenticate, verifyRole } from '../middleware/auth';

const router = Router();

// Cashier requests
router.post('/', authenticate, verifyRole(['Admin', 'Cashier']), createWholesaleRequest);

// Admin controls
router.get('/', authenticate, verifyRole(['Admin', 'Viewer']), getWholesaleRequests);
router.post('/:id/approve', authenticate, verifyRole(['Admin']), approveWholesaleRequest);
router.post('/:id/reject', authenticate, verifyRole(['Admin']), rejectWholesaleRequest);

export default router;
