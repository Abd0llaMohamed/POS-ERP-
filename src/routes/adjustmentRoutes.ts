import { Router } from 'express';
import { 
  getAdjustments, 
  createAdjustment, 
  approveAdjustment, 
  rejectAdjustment 
} from '../controllers/adjustmentController';
import { authenticate, authorize, verifyRole } from '../middleware/auth';

const router = Router();

// Everyone can view their requests, we will just let authenticated users view them (filtered on frontend if needed)
router.get('/', authenticate, getAdjustments);
// Cashier/Viewer can create request
router.post('/', authenticate, createAdjustment);
// Only Admin can approve/reject
router.put('/:id/approve', authenticate, verifyRole(['Admin']), approveAdjustment);
router.put('/:id/reject', authenticate, verifyRole(['Admin']), rejectAdjustment);

export default router;
